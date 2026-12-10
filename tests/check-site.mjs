/**
 * check-site.mjs — автоматичні перевірки сайту MathStep перед деплоєм.
 * Запускається в GitHub Actions (CI) при кожному push у main, а також локально:
 *     node tests/check-site.mjs
 * Якщо хоч одна перевірка не пройшла — скрипт завершується з кодом 1,
 * і GitHub Actions НЕ публікує сайт на Vercel.
 * Без зовнішніх бібліотек: лише вбудовані модулі Node.js.
 */
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PAGES = ['index.html', 'courses.html', 'about.html', 'contacts.html', 'login.html', 'cabinet.html'];
const errors = [];
let checks = 0;

function check(condition, message) {
  checks++;
  if (!condition) errors.push(message);
}

// 1. Усі сторінки існують і мають базову SEO-структуру
for (const page of PAGES) {
  const path = join(ROOT, page);
  check(existsSync(path), `Немає сторінки ${page}`);
  if (!existsSync(path)) continue;
  const html = readFileSync(path, 'utf8');

  check(/^<!DOCTYPE html>/i.test(html.trim()), `${page}: немає <!DOCTYPE html>`);
  check(/<html lang="uk"/.test(html), `${page}: немає lang="uk"`);
  check(/<title>[^<]{10,}<\/title>/.test(html), `${page}: порожній або короткий <title>`);
  check(/<meta name="description" content="[^"]{50,}"/.test(html), `${page}: немає meta description`);
  check((html.match(/<h1[\s>]/g) || []).length === 1, `${page}: має бути рівно один <h1>`);
  check(/property="og:title"/.test(html), `${page}: немає Open Graph`);
  check(!/images\.unsplash\.com/.test(html), `${page}: знайдено стокове фото (Unsplash)`);

  // усі <img> мають alt
  for (const img of html.match(/<img\b[^>]*>/g) || []) {
    check(/\salt="/.test(img), `${page}: <img> без alt → ${img.slice(0, 60)}`);
  }

  // id не повторюються
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
  check(dup.length === 0, `${page}: повторюються id: ${[...new Set(dup)].join(', ')}`);

  // локальні посилання й файли існують
  for (const [, ref] of html.matchAll(/(?:href|src)="([^"#?:]+\.(?:html|css|js|webp|png|svg|json))"/g)) {
    check(existsSync(join(ROOT, ref)), `${page}: посилання на неіснуючий файл ${ref}`);
  }

  // у коді немає секретів
  check(!/(VERCEL_TOKEN|api[_-]?key|password\s*=)/i.test(html), `${page}: схоже на секрет у коді`);
}

// 2. data.json валідний і містить потрібні розділи
const dataPath = join(ROOT, 'assets/data/data.json');
try {
  const data = JSON.parse(readFileSync(dataPath, 'utf8'));
  check(Array.isArray(data.tariffs) && data.tariffs.length >= 1, 'data.json: немає тарифів');
  check(Array.isArray(data.reviews) && data.reviews.length >= 1, 'data.json: немає відгуків');
  check(data.cabinet && data.cabinet.student && data.cabinet.teacher, 'data.json: немає даних кабінету');
  check(data.quiz && Array.isArray(data.quiz.questions) && data.quiz.questions.every((q) => q.options.length >= 2), 'data.json: некоректний квіз');
  for (const t of data.tariffs || []) {
    check(Number.isFinite(t.price) && t.price > 0, `data.json: некоректна ціна тарифу ${t.id}`);
  }
  for (const r of data.reviews || []) {
    check(existsSync(join(ROOT, r.avatar)), `data.json: немає аватара ${r.avatar}`);
  }
} catch (e) {
  check(false, `data.json не читається: ${e.message}`);
}

// 3. JS-файли без забутих console.log
for (const file of readdirSync(join(ROOT, 'assets/js'))) {
  const js = readFileSync(join(ROOT, 'assets/js', file), 'utf8');
  check(!/console\.log\(/.test(js), `assets/js/${file}: залишився console.log`);
}

// Підсумок
if (errors.length) {
  console.error(`❌ Перевірок не пройдено: ${errors.length} з ${checks}`);
  errors.forEach((e) => console.error('  - ' + e));
  process.exit(1);
}
console.log(`✅ Усі перевірки пройдено: ${checks}`);
