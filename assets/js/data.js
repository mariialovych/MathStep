/**
 * data.js — завантаження даних MathStep з локального файлу data.json
 * (тарифи, відгуки, дані особистого кабінету) та їх виведення на сторінку.
 *
 *  - fetch + async/await: дані читаються асинхронно, сторінка не «зависає»;
 *  - обробка помилок: якщо файл не завантажився або має неправильний формат,
 *    користувач бачить зрозуміле повідомлення і кнопку «Спробувати ще раз»;
 *  - безпека: текст із JSON вставляється лише через textContent (захист від XSS).
 *
 * Спільні функції доступні іншим скриптам через window.MathStep
 * (наприклад, cabinet.js використовує MathStep.loadData()).
 */
(() => {
  'use strict';

  const MS = (window.MathStep = window.MathStep || {});
  const DATA_URL = 'assets/data/data.json';
  let cache = null; // дані завантажуються один раз на сторінку

  /* ---------- 1. Завантаження data.json ---------- */
  async function loadData() {
    if (cache) return cache;
    let response;
    try {
      response = await fetch(DATA_URL, { cache: 'no-cache' });
    } catch (networkError) {
      throw new Error('Немає з’єднання з сервером. Перевірте інтернет і спробуйте ще раз.');
    }
    if (!response.ok) {
      throw new Error(`Не вдалося завантажити дані (помилка ${response.status}).`);
    }
    let data;
    try {
      data = await response.json();
    } catch (parseError) {
      throw new Error('Файл даних пошкоджений або має неправильний формат.');
    }
    if (!data || !Array.isArray(data.tariffs) || !Array.isArray(data.reviews) || !data.cabinet) {
      throw new Error('У файлі даних бракує потрібних розділів.');
    }
    cache = data;
    return data;
  }

  /* ---------- 2. Допоміжні функції ---------- */
  const money = new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 0 });
  const formatUAH = (value) => `${money.format(value)} грн`;

  const dateFormat = new Intl.DateTimeFormat('uk-UA', { day: 'numeric', month: 'long' });
  function formatDate(isoDate) {
    const d = new Date(`${isoDate}T00:00:00`);
    return Number.isNaN(d.getTime()) ? isoDate : dateFormat.format(d);
  }

  /** Створює елемент із класами й текстом (текст — лише через textContent). */
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  /** Блок «Не вдалося завантажити» з кнопкою повторної спроби. */
  function showError(container, message, onRetry) {
    container.replaceChildren();
    const box = el('div', 'col-span-full rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-red-800 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300');
    box.setAttribute('role', 'alert');
    box.append(el('p', 'font-semibold', message));
    if (onRetry) {
      const btn = el('button', 'mt-4 inline-flex min-h-[44px] items-center rounded-lg bg-brand-navy px-5 text-sm font-semibold text-white hover:bg-brand-navyHover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange', 'Спробувати ще раз');
      btn.type = 'button';
      btn.addEventListener('click', () => { cache = null; onRetry(); });
      box.append(btn);
    }
    container.append(box);
  }

  function showLoading(container, text) {
    container.replaceChildren(el('p', 'col-span-full py-8 text-center text-slate-500 dark:text-slate-400', text));
    container.setAttribute('aria-busy', 'true');
  }

  /* ---------- 3. Тарифи (courses.html) ---------- */
  function tariffCard(t) {
    const card = el('article', t.popular
      ? 'relative flex flex-col justify-between rounded-2xl border-2 border-brand-orange bg-white p-6 shadow-md transition-all duration-300 hover:-translate-y-1 hover:shadow-xl dark:bg-slate-900'
      : 'flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg dark:border-slate-700 dark:bg-slate-900');

    if (t.popular) {
      card.append(el('span', 'absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-brand-orange px-3 py-0.5 text-xs font-bold text-brand-navy shadow-sm', 'Популярний'));
    }

    const top = el('div');
    const label = el('div', 'flex items-center gap-2');
    const icon = el('span', 'inline-flex h-7 w-7 items-center justify-center rounded bg-blue-50 text-xs text-brand-navy dark:bg-slate-800 dark:text-slate-100', t.format === 'group' ? '👥' : '👤');
    icon.setAttribute('aria-hidden', 'true');
    label.append(icon, el('span', 'text-xs font-semibold text-brand-orangeText dark:text-orange-400', t.formatLabel));

    const price = el('p', 'mt-4 text-2xl font-extrabold text-brand-navy dark:text-slate-100');
    price.append(formatUAH(t.price), el('span', 'text-sm font-semibold text-slate-500 dark:text-slate-400', ' / міс'));

    const meta = el('div', 'mt-6 flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400');
    const cal = el('span', '', '📅');
    cal.setAttribute('aria-hidden', 'true');
    meta.append(cal, el('span', '', `${t.lessonsPerMonth} занять на місяць / ${t.lessonMinutes} хвилин кожне`));

    top.append(label, el('h3', 'mt-3 text-lg font-bold text-brand-navy dark:text-slate-100', t.title), price,
      el('p', 'mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300', t.description), meta);

    const bottom = el('div', 'mt-8');
    const link = el('a', 'inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-lg bg-brand-navy px-4 py-2.5 text-sm font-semibold text-white transition-all duration-200 hover:bg-brand-navyHover active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950');
    link.href = 'contacts.html#enroll';
    link.append(el('span', '', '→'), el('span', '', 'Обрати тариф'));
    link.firstChild.setAttribute('aria-hidden', 'true');
    bottom.append(link);

    card.append(top, bottom);
    return card;
  }

  async function renderTariffs(container) {
    showLoading(container, 'Завантажуємо тарифи…');
    try {
      const { tariffs } = await loadData();
      if (!tariffs.length) throw new Error('Тарифи тимчасово недоступні.');
      container.replaceChildren(...tariffs.map(tariffCard));
    } catch (err) {
      showError(container, err.message, () => renderTariffs(container));
    } finally {
      container.removeAttribute('aria-busy');
    }
  }

  /* ---------- 4. Відгуки (index.html) ---------- */
  const STAR = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" class="star-icon" aria-hidden="true" focusable="false"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>';

  function reviewSlide(r) {
    const slide = el('div', 'swiper-slide');
    const card = el('article', 'review-card');

    const rating = Math.min(5, Math.max(1, Number(r.rating) || 5));
    const stars = el('div', 'review-stars');
    stars.setAttribute('role', 'img');
    stars.setAttribute('aria-label', `Оцінка ${rating} з 5`);
    stars.innerHTML = STAR.repeat(rating); // статичний SVG, без даних користувача

    const author = el('div', 'review-author');
    const img = el('img', 'review-avatar');
    img.src = r.avatar;
    img.width = 56;
    img.height = 56;
    img.loading = 'lazy';
    img.alt = `Аватар: ${r.name}`;
    const who = el('div');
    who.append(el('p', 'review-name', r.name), el('p', 'review-role', r.role));
    author.append(img, who);

    card.append(stars, el('blockquote', 'review-text', `«${r.text}»`), author);
    slide.append(card);
    return slide;
  }

  async function renderReviews(wrapper) {
    const errorBox = document.querySelector('[data-reviews-error]');
    try {
      const { reviews } = await loadData();
      wrapper.replaceChildren(...reviews.map(reviewSlide));
      if (errorBox) errorBox.replaceChildren();
      if (typeof MS.initReviewsSwiper === 'function') MS.initReviewsSwiper();
    } catch (err) {
      if (errorBox) showError(errorBox, err.message, () => renderReviews(wrapper));
    }
  }

  /* ---------- 5. Сесія демо-кабінету (localStorage) ---------- */
  const SESSION_KEY = 'mathstep-session';

  function storageGet(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
  }
  function storageSet(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
  }

  function getSession() {
    const s = storageGet(SESSION_KEY);
    return s && (s.role === 'student' || s.role === 'teacher') ? s : null;
  }
  function setSession(role) {
    return storageSet(SESSION_KEY, { role, loggedInAt: new Date().toISOString() });
  }
  function clearSession() {
    try { localStorage.removeItem(SESSION_KEY); } catch { /* недоступне сховище */ }
  }

  /* ---------- 6. Публічні функції та запуск ---------- */
  Object.assign(MS, { loadData, formatUAH, formatDate, el, showError, showLoading, storageGet, storageSet, getSession, setSession, clearSession });

  document.addEventListener('DOMContentLoaded', () => {
    const tariffs = document.querySelector('[data-tariffs]');
    if (tariffs) renderTariffs(tariffs);

    const reviews = document.querySelector('[data-reviews]');
    if (reviews) renderReviews(reviews);
  });
})();
