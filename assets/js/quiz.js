/**
 * quiz.js — квіз «Підбір курсу» (courses.html).
 *
 * Вимога теми «Освіта без меж»: квіз за інтересами, який рекомендує курс,
 * разом із калькулятором вартості. Питання беруться з data.json (розділ quiz),
 * рекомендація рахується в функції recommend(), а кнопка «Розрахувати вартість»
 * переносить обраний тариф, тривалість і модулі в калькулятор (widget.js).
 */
(() => {
  'use strict';

  const MS = window.MathStep;
  if (!MS) return;
  const { el } = MS;

  /* ---------- Логіка рекомендації ---------- */
  // Відповіді → тариф, напрям, тривалість і додаткові модулі калькулятора
  function recommend(a, tariffs) {
    const byId = (id) => tariffs.find((t) => t.id === id);

    // 1) Тариф: груповий формат або індивідуальний за кількістю занять на тиждень
    let tariffId = 'group';
    let upgraded = false;
    if (a.format === 'individual') {
      tariffId = { 1: 'start', 2: 'comfort', 3: 'intensive' }[a.frequency] || 'comfort';
      // НМТ і поглиблене вивчення потребують щонайменше 2 занять на тиждень
      if ((a.goal === 'nmt' || a.goal === 'deep') && tariffId === 'start') {
        tariffId = 'comfort';
        upgraded = true;
      }
    }

    // 2) Напрям навчання
    const direction = {
      gaps: 'Допомога зі шкільною програмою',
      tests: 'Підготовка до контрольних',
      nmt: 'Підготовка до НМТ',
      deep: 'Індивідуальні заняття (поглиблена програма)',
    }[a.goal];

    // 3) Тривалість курсу (місяці) і модулі
    const months = { gaps: 3, tests: 3, nmt: 6, deep: 6 }[a.goal];
    const modules = {
      nmt: a.goal === 'nmt' || (a.goal === 'deep' && a.grade === '10-11'),
      homework: a.goal === 'gaps' || a.grade === '5-6',
    };

    // 4) Пояснення, чому саме так
    const reasons = [];
    if (a.format === 'group') {
      reasons.push('Ви обрали навчання в групі — це дешевше й додає мотивації від однолітків.');
    } else if (upgraded) {
      reasons.push(`Для цієї мети радимо щонайменше 2 заняття на тиждень, тому пропонуємо тариф із ${byId(tariffId).lessonsPerMonth} уроками на місяць.`);
    } else {
      reasons.push(`${a.frequency} заняття на тиждень відповідає тарифу з ${byId(tariffId).lessonsPerMonth} уроками на місяць.`);
    }
    if (modules.nmt) reasons.push('Додаємо модуль «Підготовка до НМТ»: тренування тестових завдань.');
    if (modules.homework) reasons.push('Додаємо «Перевірку домашніх завдань», щоб закріплювати тему між уроками.');
    if (a.goal === 'nmt' && a.grade !== '10-11') reasons.push('До НМТ ще є час — почнемо з основ, а інтенсивність збільшимо ближче до іспиту.');

    return { tariff: byId(tariffId), direction, months, modules, reasons };
  }

  /* ---------- Побудова форми з data.json ---------- */
  function renderQuestions(form, quiz) {
    const list = el('div', 'space-y-6');
    quiz.questions.forEach((q, qi) => {
      const fs = el('fieldset');
      fs.append(el('legend', 'mb-3 text-base font-bold text-brand-navy dark:text-slate-100', `${qi + 1}. ${q.text}`));
      const grid = el('div', 'grid grid-cols-1 gap-3 sm:grid-cols-2');
      q.options.forEach((o) => {
        const label = el('label', 'flex min-h-[48px] cursor-pointer items-center gap-3 rounded-xl border-2 border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 transition hover:border-brand-navy has-[:checked]:border-brand-orange has-[:checked]:bg-orange-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-400 dark:has-[:checked]:bg-orange-500/10');
        const input = el('input', 'h-5 w-5 shrink-0 accent-brand-orange');
        input.type = 'radio';
        input.name = q.id;
        input.value = o.value;
        label.append(input, el('span', '', o.label));
        grid.append(label);
      });
      fs.append(grid);
      list.append(fs);
    });
    form.prepend(list);
  }

  /* ---------- Результат ---------- */
  function renderResult(box, r) {
    const card = el('div', 'rounded-2xl border-2 border-brand-orange bg-orange-50 p-6 dark:bg-orange-500/10');
    card.append(
      el('p', 'text-sm font-bold text-brand-orangeText dark:text-orange-400', 'Наша рекомендація'),
      el('h3', 'mt-1 text-2xl font-extrabold text-brand-navy dark:text-slate-100', r.tariff.title),
      el('p', 'mt-1 text-base font-semibold text-slate-700 dark:text-slate-300', `Напрям: ${r.direction} · тривалість: ${r.months} міс.`)
    );
    const ul = el('ul', 'mt-4 list-disc space-y-1 pl-5 text-sm text-slate-700 dark:text-slate-300');
    r.reasons.forEach((t) => ul.append(el('li', '', t)));

    const btn = el('button', 'mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-brand-navy px-5 text-sm font-semibold text-white hover:bg-brand-navyHover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950', 'Розрахувати вартість у калькуляторі →');
    btn.type = 'button';
    btn.addEventListener('click', () => applyToCalculator(r));
    card.append(ul, btn);
    box.replaceChildren(card);
    box.hidden = false;
  }

  // Переносимо рекомендацію в калькулятор і запускаємо його перерахунок
  function applyToCalculator(r) {
    const set = (id, prop, value) => {
      const field = document.getElementById(id);
      if (!field) return;
      field[prop] = value;
      field.dispatchEvent(new Event(field.type === 'checkbox' || field.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
    };
    set('calc-tariff', 'value', String(r.tariff.price));
    set('calc-months', 'value', String(r.months));
    set('calc-nmt', 'checked', r.modules.nmt);
    set('calc-homework', 'checked', r.modules.homework);
    const calc = document.getElementById('calculator');
    calc?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    document.getElementById('calc-tariff')?.focus({ preventScroll: true });
  }

  /* ---------- Запуск ---------- */
  async function init() {
    const form = document.getElementById('quiz-form');
    if (!form) return;
    const error = document.getElementById('quiz-error');
    const result = document.getElementById('quiz-result');
    const holder = document.getElementById('quiz-questions');

    let data;
    try {
      data = await MS.loadData();
      if (!data.quiz || !Array.isArray(data.quiz.questions)) throw new Error('Питання квізу тимчасово недоступні.');
    } catch (err) {
      MS.showError(holder, err.message, init);
      return;
    }
    holder.replaceChildren();
    renderQuestions(holder, data.quiz);
    form.querySelector('[type="submit"]').disabled = false;

    form.addEventListener('change', () => { error.hidden = true; });
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const fd = new FormData(form);
      const answers = {};
      const missing = [];
      data.quiz.questions.forEach((q, i) => {
        const v = fd.get(q.id);
        if (v && q.options.some((o) => o.value === v)) answers[q.id] = v; // лише значення зі списку
        else missing.push(i + 1);
      });
      if (missing.length) {
        error.textContent = `Дайте відповідь на питання № ${missing.join(', ')}.`;
        error.hidden = false;
        form.querySelector(`input[name="${data.quiz.questions[missing[0] - 1].id}"]`)?.focus();
        return;
      }
      renderResult(result, recommend(answers, data.tariffs));
      result.focus();
    });

    form.addEventListener('reset', () => { result.hidden = true; error.hidden = true; });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
