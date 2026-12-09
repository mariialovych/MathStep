/**
 * cabinet.js — особистий кабінет MathStep (cabinet.html).
 *
 *  - Без входу кабінет недоступний: скрипт перенаправляє на login.html.
 *  - Дані учня й викладача завантажуються з data.json (MathStep.loadData).
 *  - Учень: розклад, прогрес за темами, домашні завдання (позначки зберігаються
 *    в localStorage), оцінки й середній бал.
 *  - Викладач: список учнів із пошуком, фільтром за класом і сортуванням,
 *    позначка відвідування на сьогодні (теж у localStorage).
 *  - Увесь текст із даних вставляється через textContent (захист від XSS).
 */
(() => {
  'use strict';

  const MS = window.MathStep;
  if (!MS) return;
  const { el } = MS;

  // Без входу — одразу на сторінку входу
  const session = MS.getSession();
  if (!session) {
    window.location.replace('login.html');
    return;
  }

  const todayISO = new Date().toISOString().slice(0, 10);

  /* ---------- Спільні елементи ---------- */
  function sectionBlock(title, id) {
    const section = el('section', 'rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900');
    section.setAttribute('aria-labelledby', id);
    const h = el('h2', 'text-xl font-bold text-brand-navy dark:text-slate-100', title);
    h.id = id;
    section.append(h);
    return section;
  }

  function statCard(label, value, hint) {
    const card = el('div', 'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900');
    card.append(el('p', 'text-sm font-semibold text-slate-600 dark:text-slate-300', label), el('p', 'mt-2 text-2xl font-extrabold text-brand-navy dark:text-slate-100', value));
    if (hint) card.append(el('p', 'mt-1 text-sm text-slate-600 dark:text-slate-300', hint));
    return card;
  }

  function progressBar(percent, label) {
    const value = Math.min(100, Math.max(0, Number(percent) || 0));
    const track = el('div', 'h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700');
    track.setAttribute('role', 'progressbar');
    track.setAttribute('aria-valuemin', '0');
    track.setAttribute('aria-valuemax', '100');
    track.setAttribute('aria-valuenow', String(value));
    track.setAttribute('aria-label', label);
    // колір смужки: зелений — добре, помаранчевий — середньо, червоний — потрібна увага
    const color = value >= 75 ? 'bg-emerald-500' : value >= 50 ? 'bg-brand-orange' : 'bg-red-400';
    const fill = el('div', 'h-full rounded-full ' + color);
    fill.style.width = `${value}%`;
    track.append(fill);
    return track;
  }

  /* ================= КАБІНЕТ УЧНЯ ================= */
  function renderStudent(root, data) {
    const HW_KEY = 'mathstep-homework-done';
    const done = new Set(MS.storageGet(HW_KEY) || []);

    const grades = data.grades.map((g) => Number(g.grade)).filter((n) => Number.isFinite(n));
    const avg = grades.length ? (grades.reduce((a, b) => a + b, 0) / grades.length).toFixed(1).replace('.', ',') : '—';
    const next = data.lessons.find((l) => l.date >= todayISO) || data.lessons[0];

    // Підсумкові картки
    const stats = el('div', 'grid grid-cols-1 gap-4 sm:grid-cols-3');
    const hwStat = statCard('Домашні завдання', '', 'виконано');
    stats.append(
      statCard('Наступний урок', next ? `${MS.formatDate(next.date)}, ${next.time}` : 'Немає запланованих', next ? next.topic : ''),
      statCard('Середній бал', avg, `за ${grades.length} оцінки`),
      hwStat
    );
    const hwValue = hwStat.children[1];
    const updateHwStat = () => { hwValue.textContent = `${data.homework.filter((h) => done.has(h.id)).length} з ${data.homework.length}`; };
    updateHwStat();

    // Прогрес за темами
    const progress = sectionBlock('Прогрес за темами', 'progress-title');
    const pList = el('ul', 'mt-5 space-y-4');
    data.progress.forEach((p) => {
      const li = el('li');
      const row = el('div', 'mb-1.5 flex justify-between gap-4 text-sm');
      row.append(el('span', 'font-semibold text-slate-700 dark:text-slate-300', p.topic), el('span', 'font-bold text-brand-navy dark:text-slate-100', `${p.percent}%`));
      li.append(row, progressBar(p.percent, `Прогрес теми «${p.topic}»`));
      pList.append(li);
    });
    progress.append(pList);

    // Домашні завдання з позначками
    const homework = sectionBlock('Домашні завдання', 'homework-title');
    const hList = el('ul', 'mt-5 space-y-3');
    data.homework.forEach((h) => {
      const li = el('li');
      const label = el('label', 'flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3 hover:border-brand-navy dark:border-slate-700 dark:hover:border-slate-400');
      const box = el('input', 'mt-0.5 h-5 w-5 shrink-0 accent-brand-orange');
      box.type = 'checkbox';
      box.checked = done.has(h.id);
      const text = el('span', 'text-sm');
      const title = el('span', 'block font-semibold text-slate-800 dark:text-slate-200', h.title);
      const due = el('span', 'block text-slate-600 dark:text-slate-300');
      const paint = () => {
        const isDone = box.checked;
        const overdue = !isDone && h.due < todayISO;
        title.classList.toggle('line-through', isDone);
        title.classList.toggle('text-slate-500', isDone);
        title.classList.toggle('dark:text-slate-400', isDone);
        due.textContent = isDone ? 'Виконано ✓' : overdue ? `Прострочено (до ${MS.formatDate(h.due)})` : `Здати до ${MS.formatDate(h.due)}`;
        const dueColor = overdue ? 'font-semibold text-red-700 dark:text-red-300' : isDone ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-600 dark:text-slate-300';
        due.className = 'block ' + dueColor;
      };
      box.addEventListener('change', () => {
        box.checked ? done.add(h.id) : done.delete(h.id);
        MS.storageSet(HW_KEY, [...done]);
        paint();
        updateHwStat();
      });
      paint();
      text.append(title, due);
      label.append(box, text);
      li.append(label);
      hList.append(li);
    });
    homework.append(hList);

    // Розклад
    const schedule = sectionBlock('Розклад уроків', 'schedule-title');
    const sList = el('ul', 'mt-5 divide-y divide-slate-100 dark:divide-slate-800');
    data.lessons.forEach((l) => {
      const li = el('li', 'flex flex-wrap items-baseline justify-between gap-2 py-3 text-sm');
      li.append(el('span', 'font-semibold text-brand-navy dark:text-slate-100', `${MS.formatDate(l.date)}, ${l.time}`), el('span', 'text-slate-700 dark:text-slate-300', l.topic));
      sList.append(li);
    });
    schedule.append(sList);

    // Оцінки
    const marks = sectionBlock('Оцінки', 'grades-title');
    const wrap = el('div', 'mt-5 overflow-x-auto');
    const table = el('table', 'w-full min-w-[320px] text-left text-sm');
    const thead = el('thead', 'border-b border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300');
    const hr = el('tr');
    ['Дата', 'Тема', 'Оцінка'].forEach((t) => { const th = el('th', 'py-2 pr-4 font-semibold', t); th.scope = 'col'; hr.append(th); });
    thead.append(hr);
    const tbody = el('tbody', 'divide-y divide-slate-100 dark:divide-slate-800');
    data.grades.forEach((g) => {
      const tr = el('tr');
      tr.append(el('td', 'py-2 pr-4 text-slate-600 dark:text-slate-300', MS.formatDate(g.date)), el('td', 'py-2 pr-4 text-slate-800 dark:text-slate-200', g.topic), el('td', 'py-2 font-bold text-brand-navy dark:text-slate-100', g.grade));
      tbody.append(tr);
    });
    table.append(thead, tbody);
    wrap.append(table);
    marks.append(wrap);

    const grid = el('div', 'grid grid-cols-1 gap-6 lg:grid-cols-2');
    grid.append(progress, homework, schedule, marks);
    root.replaceChildren(stats, grid);
    return `Вітаємо, ${data.name}! ${data.grade} клас · викладач ${data.teacher} · тариф ${data.tariff}`;
  }

  /* ================= КАБІНЕТ ВИКЛАДАЧА ================= */
  function renderTeacher(root, data) {
    const ATT_KEY = `mathstep-attendance-${todayISO}`;
    const attended = new Set(MS.storageGet(ATT_KEY) || []);
    const students = data.students;
    const avgProgress = students.length ? Math.round(students.reduce((a, s) => a + s.progress, 0) / students.length) : 0;

    const stats = el('div', 'grid grid-cols-1 gap-4 sm:grid-cols-3');
    const attStat = statCard('Відвідали сьогодні', '', 'позначте в таблиці');
    stats.append(statCard('Учнів', String(students.length), 'активних'), statCard('Середній прогрес', `${avgProgress}%`, 'по всіх учнях'), attStat);
    const attValue = attStat.children[1];
    const updateAtt = () => { attValue.textContent = `${attended.size} з ${students.length}`; };
    updateAtt();

    // Уроки сьогодні
    const today = sectionBlock('Уроки сьогодні', 'today-title');
    const tList = el('ul', 'mt-5 divide-y divide-slate-100 dark:divide-slate-800');
    data.lessonsToday.forEach((l) => {
      const li = el('li', 'flex flex-wrap items-baseline gap-x-4 gap-y-1 py-3 text-sm');
      li.append(el('span', 'w-12 font-bold text-brand-navy dark:text-slate-100', l.time), el('span', 'font-semibold text-slate-800 dark:text-slate-200', l.student), el('span', 'text-slate-600 dark:text-slate-300', l.topic));
      tList.append(li);
    });
    today.append(tList);

    // Учні: пошук, фільтр, сортування
    const list = sectionBlock('Мої учні', 'students-title');
    const controls = el('div', 'mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3');
    const field = (labelText, control, id) => {
      const wrap = el('div');
      const label = el('label', 'mb-1 block text-sm font-semibold text-slate-700 dark:text-slate-300', labelText);
      label.htmlFor = id;
      control.id = id;
      control.className = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base text-slate-800 focus:border-brand-navy focus:outline-none focus:ring-2 focus:ring-brand-navy dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:focus:border-orange-400 dark:focus:ring-orange-400';
      wrap.append(label, control);
      return wrap;
    };
    const search = el('input');
    search.type = 'search';
    search.maxLength = 50;
    search.placeholder = 'Ім’я або прізвище';
    search.autocomplete = 'off';
    const gradeSel = el('select');
    gradeSel.append(new Option('Усі класи', ''));
    [...new Set(students.map((s) => s.grade))].sort((a, b) => a - b).forEach((g) => gradeSel.append(new Option(`${g} клас`, String(g))));
    const sortSel = el('select');
    [['name', 'За ім’ям'], ['progress-desc', 'Прогрес: спочатку вищий'], ['progress-asc', 'Прогрес: спочатку нижчий']].forEach(([v, t]) => sortSel.append(new Option(t, v)));
    controls.append(field('Пошук учня', search, 'student-search'), field('Клас', gradeSel, 'student-grade'), field('Сортування', sortSel, 'student-sort'));

    const counter = el('p', 'mt-4 text-sm text-slate-600 dark:text-slate-300');
    counter.setAttribute('aria-live', 'polite');

    const wrap = el('div', 'mt-3 overflow-x-auto');
    const table = el('table', 'w-full min-w-[640px] text-left text-sm');
    const thead = el('thead', 'border-b border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300');
    const hr = el('tr');
    ['Учень', 'Клас', 'Тариф', 'Прогрес', 'Остання оцінка', 'Був сьогодні'].forEach((t) => { const th = el('th', 'py-2 pr-4 font-semibold', t); th.scope = 'col'; hr.append(th); });
    thead.append(hr);
    const tbody = el('tbody', 'divide-y divide-slate-100 dark:divide-slate-800');
    table.append(thead, tbody);
    wrap.append(table);
    const empty = el('p', 'hidden rounded-xl bg-slate-50 p-4 text-center text-sm text-slate-600 dark:bg-slate-900 dark:text-slate-300', 'Нікого не знайдено. Змініть пошук або фільтр.');

    function row(s) {
      const tr = el('tr');
      const progressCell = el('td', 'py-3 pr-4');
      const pWrap = el('div', 'flex items-center gap-2');
      const bar = progressBar(s.progress, `Прогрес: ${s.name}`);
      bar.classList.add('w-24');
      pWrap.append(bar, el('span', 'font-semibold text-slate-700 dark:text-slate-300', `${s.progress}%`));
      progressCell.append(pWrap);

      const attCell = el('td', 'py-3');
      const box = el('input', 'h-5 w-5 accent-brand-orange');
      box.type = 'checkbox';
      box.checked = attended.has(s.id);
      box.setAttribute('aria-label', `${s.name} був(ла) на уроці сьогодні`);
      box.addEventListener('change', () => {
        box.checked ? attended.add(s.id) : attended.delete(s.id);
        MS.storageSet(ATT_KEY, [...attended]);
        updateAtt();
      });
      attCell.append(box);

      tr.append(el('td', 'py-3 pr-4 font-semibold text-slate-800 dark:text-slate-200', s.name), el('td', 'py-3 pr-4 text-slate-700 dark:text-slate-300', s.grade),
        el('td', 'py-3 pr-4 text-slate-700 dark:text-slate-300', s.tariff), progressCell, el('td', 'py-3 pr-4 font-bold text-brand-navy dark:text-slate-100', s.lastGrade), attCell);
      return tr;
    }

    function update() {
      const q = search.value.trim().toLocaleLowerCase('uk');
      const g = gradeSel.value;
      let result = students.filter((s) => (!q || s.name.toLocaleLowerCase('uk').includes(q)) && (!g || String(s.grade) === g));
      const sort = sortSel.value;
      result = [...result].sort((a, b) => sort === 'name' ? a.name.localeCompare(b.name, 'uk')
        : sort === 'progress-desc' ? b.progress - a.progress : a.progress - b.progress);
      tbody.replaceChildren(...result.map(row));
      empty.classList.toggle('hidden', result.length > 0);
      wrap.classList.toggle('hidden', result.length === 0);
      counter.textContent = `Показано ${result.length} з ${students.length} учнів`;
    }
    search.addEventListener('input', update);
    gradeSel.addEventListener('change', update);
    sortSel.addEventListener('change', update);
    update();

    list.append(controls, counter, wrap, empty);
    root.replaceChildren(stats, today, list);
    return `Вітаємо, ${data.name}! ${data.subject}`;
  }

  /* ---------- Запуск ---------- */
  async function init() {
    const root = document.getElementById('cabinet-root');
    const greeting = document.getElementById('cabinet-greeting');
    const roleBadge = document.getElementById('cabinet-role');
    if (!root) return;

    roleBadge.textContent = session.role === 'teacher' ? 'Кабінет викладача' : 'Кабінет учня';
    MS.showLoading(root, 'Завантажуємо дані кабінету…');
    try {
      const data = await MS.loadData();
      const part = data.cabinet[session.role];
      if (!part) throw new Error('Дані для цього кабінету не знайдено.');
      greeting.textContent = session.role === 'teacher' ? renderTeacher(root, part) : renderStudent(root, part);
    } catch (err) {
      MS.showError(root, err.message, init);
    } finally {
      root.removeAttribute('aria-busy');
    }

    document.getElementById('logout-btn')?.addEventListener('click', () => {
      MS.clearSession();
      window.location.href = 'login.html';
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
