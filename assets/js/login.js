/**
 * login.js — демо-вхід до особистого кабінету MathStep (login.html).
 *
 * Це навчальний прототип без сервера, тому справжньої перевірки пароля немає:
 * користувач обирає роль (учень або викладач), а вибір зберігається
 * в localStorage браузера. Справжня авторизація потребує backend-сервера
 * (зберігання паролів у вигляді хешів, сесії, захищені cookie).
 */
(() => {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const MS = window.MathStep;
    const form = document.getElementById('login-form');
    const error = document.getElementById('login-error');
    const current = document.getElementById('login-current');
    if (!MS || !form) return;

    const ROLE_NAMES = { student: 'учень', teacher: 'викладач' };

    // Якщо вже увійшли — показуємо підказку з посиланням у кабінет
    const session = MS.getSession();
    if (session && current) {
      current.querySelector('[data-role-name]').textContent = ROLE_NAMES[session.role];
      current.hidden = false;
      current.querySelector('[data-logout]').addEventListener('click', () => {
        MS.clearSession();
        current.hidden = true;
      });
    }

    function showError(message) {
      error.textContent = message;
      error.hidden = false;
    }

    // Обрали роль — ховаємо повідомлення про помилку
    form.addEventListener('change', () => { error.hidden = true; });

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const role = new FormData(form).get('role');

      if (role !== 'student' && role !== 'teacher') {
        showError('Оберіть роль, щоб увійти до кабінету.');
        form.querySelector('input[name="role"]').focus();
        return;
      }
      if (!MS.setSession(role)) {
        showError('Браузер заблокував збереження даних (наприклад, приватний режим). Дозвольте сховище сайту й спробуйте ще раз.');
        return;
      }
      window.location.href = 'cabinet.html';
    });
  });
})();
