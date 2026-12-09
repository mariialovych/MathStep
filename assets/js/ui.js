/**
 * ui.js — спільні елементи інтерфейсу для всіх сторінок MathStep:
 *  1) мобільне меню;
 *  2) AI-помічник (модальне вікно з чатом).
 * Раніше цей код був вбудований в index.html; після розбиття сайту на кілька
 * сторінок його винесено в окремий файл, щоб не дублювати на кожній сторінці.
 */
// 1. Мобільне меню
const btn = document.getElementById('mobile-menu-btn');
const menu = document.getElementById('mobile-menu');
const links = document.querySelectorAll('.mobile-nav-link');

btn?.addEventListener('click', () => {
  const isExpanded = btn.getAttribute('aria-expanded') === 'true';
  btn.setAttribute('aria-expanded', !isExpanded);
  menu.classList.toggle('hidden');
});

links.forEach(link => {
  link.addEventListener('click', () => {
    menu.classList.add('hidden');
    btn?.setAttribute('aria-expanded', 'false');
  });
});

// 2. Робота AI Помічника
const openAiBtn = document.getElementById('open-ai-chat');
const closeAiBtn = document.getElementById('close-ai-chat');
const aiModal = document.getElementById('ai-modal');
const aiForm = document.getElementById('ai-form');
const aiInput = document.getElementById('ai-input');
const aiMessages = document.getElementById('ai-messages');
const quickBtns = document.querySelectorAll('.ai-quick-btn');

// Доступність: фокус у вікно при відкритті, Esc закриває, фокус повертається на кнопку
function onAiKeydown(e) {
  if (e.key === 'Escape') toggleAiModal(false);
}

function toggleAiModal(show) {
  if (show) {
    aiModal.classList.remove('hidden');
    aiModal.classList.add('flex');
    openAiBtn?.setAttribute('aria-expanded', 'true');
    document.addEventListener('keydown', onAiKeydown);
    aiInput?.focus();
  } else {
    aiModal.classList.add('hidden');
    aiModal.classList.remove('flex');
    openAiBtn?.setAttribute('aria-expanded', 'false');
    document.removeEventListener('keydown', onAiKeydown);
    openAiBtn?.focus();
  }
}

openAiBtn?.addEventListener('click', () => toggleAiModal(true));
closeAiBtn?.addEventListener('click', () => toggleAiModal(false));
aiModal?.addEventListener('click', (e) => {
  if (e.target === aiModal) toggleAiModal(false);
});

// Безпечний вивід: текст повідомлення вставляється через textContent,
// тому HTML-теги з чату показуються як звичайний текст (захист від XSS)
function addMessage(sender, text) {
  const msgDiv = document.createElement('div');
  const bubble = document.createElement('div');
  bubble.textContent = text;

  if (sender === 'user') {
    msgDiv.className = 'flex items-start justify-end gap-2.5';
    bubble.className = 'rounded-2xl rounded-tr-none bg-brand-orange p-3 text-brand-navy break-words';
  } else {
    msgDiv.className = 'flex items-start gap-2.5';
    const avatar = document.createElement('div');
    avatar.className = 'flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-100 text-brand-navy dark:bg-slate-800 dark:text-slate-100';
    avatar.innerHTML = '<i class="fa-solid fa-robot text-xs" aria-hidden="true"></i>'; // статична іконка, без даних користувача
    msgDiv.appendChild(avatar);
    bubble.className = 'rounded-2xl rounded-tl-none bg-slate-100 p-3 text-slate-700 break-words dark:bg-slate-800 dark:text-slate-300';
  }

  msgDiv.appendChild(bubble);
  aiMessages.appendChild(msgDiv);
  aiMessages.scrollTop = aiMessages.scrollHeight;
}

function processAiAnswer(query) {
  addMessage('user', query);
  const lower = query.toLowerCase();
  setTimeout(() => {
    if (lower.includes('перш') || lower.includes('проход')) {
      addMessage('ai', 'Перше заняття в MathStep триває 30 хвилин і є безкоштовним! Викладач знайомиться з дитиною та визначає поточний рівень знань.');
    } else if (lower.includes('трива') || lower.includes('хвилин') || lower.includes('час')) {
      addMessage('ai', 'Стандартний урок триває 60 хвилин: цього вистачає для розбору теми та практики без перевтоми.');
    } else if (lower.includes('знижк') || lower.includes('вартіст') || lower.includes('цін')) {
      addMessage('ai', 'У нас діють знижки: -5% при оплаті за 3 місяці та -10% за 6 місяців. Розрахуйте точну суму в калькуляторі на сторінці!');
    } else {
      addMessage('ai', 'Дякую за запитання! Ви можете записатися на безкоштовне пробне заняття через форму нижче, щоб обговорити всі деталі особисто.');
    }
  }, 500);
}

aiForm?.addEventListener('submit', (e) => {
  e.preventDefault();
  const val = aiInput.value.trim();
  if (!val) return;
  aiInput.value = '';
  processAiAnswer(val);
});

quickBtns.forEach(b => {
  b.addEventListener('click', () => processAiAnswer(b.innerText.trim()));
});

// 3. Перемикач світлої/темної теми (самостійна робота)
//    Тема — це клас "dark" на <html>; Tailwind вмикає всі класи dark:...
//    Вибір зберігається в localStorage і застосовується на всіх сторінках.
const themeBtn = document.getElementById('theme-toggle');

function syncThemeButton() {
  const isDark = document.documentElement.classList.contains('dark');
  themeBtn?.setAttribute('aria-pressed', String(isDark));
}

themeBtn?.addEventListener('click', () => {
  const isDark = document.documentElement.classList.toggle('dark');
  try {
    localStorage.setItem('mathstep-theme', isDark ? 'dark' : 'light');
  } catch (e) {
    // сховище недоступне (приватний режим) — тема працює до перезавантаження
  }
  syncThemeButton();
});

syncThemeButton();

// 4. Карта Google: завантажується лише після натискання «Показати карту»
//    (до цього сторінка не звертається до Google і не отримує сторонніх cookie).
document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-map-show]');
  if (!button) return;
  const box = button.closest('[data-map-src]');
  const src = box.dataset.mapSrc;
  if (!src.startsWith('https://www.google.com/maps/embed')) return; // лише карти Google

  const iframe = document.createElement('iframe');
  iframe.className = 'h-full w-full border-0';
  iframe.src = src;
  iframe.title = 'Регіон обслуговування онлайн-школи MathStep';
  iframe.referrerPolicy = 'no-referrer-when-downgrade';
  box.replaceChildren(iframe);
});
