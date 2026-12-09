/**
 * main.js — ініціалізація JS-плагінів MathStep (ЛР №10).
 * Бібліотеки Swiper, Fancybox і Typed.js підключені через CDN.
 *
 * Самостійна робота: відгуки тепер завантажуються з data.json (data.js),
 * тому слайдер запускається функцією initReviewsSwiper() ПІСЛЯ того,
 * як картки відгуків з'явилися на сторінці.
 */
window.MathStep = window.MathStep || {};

// ===== Swiper — слайдер відгуків =====
window.MathStep.initReviewsSwiper = function initReviewsSwiper() {
  const reviewsEl = document.querySelector(".reviews-swiper");
  // Слайдер створюємо лише один раз і лише коли в ньому вже є слайди
  if (typeof Swiper === "undefined" || !reviewsEl || reviewsEl.swiper) return;
  if (!reviewsEl.querySelector(".swiper-slide")) return;
  const reviewsSwiper = new Swiper(reviewsEl, {
    slidesPerView: 1,
    spaceBetween: 24,
    loop: true,
    grabCursor: true,
    keyboard: { enabled: true },
    autoplay: {
      delay: 3500,
      disableOnInteraction: false,
      pauseOnMouseEnter: true, // зупинка при наведенні миші
    },
    pagination: {
      el: ".reviews-pagination",
      clickable: true,
    },
    navigation: {
      nextEl: ".reviews-nav-next",
      prevEl: ".reviews-nav-prev",
    },
    breakpoints: {
      640: { slidesPerView: 2, spaceBetween: 20 },  // планшети
      1024: { slidesPerView: 3, spaceBetween: 24 }, // десктопи
    },
  });

  // Доступність (ЛР №12): зупиняємо автогортання,
  // коли фокус з клавіатури всередині слайдера,
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  reviewsEl.addEventListener("focusin", () => reviewsSwiper.autoplay.stop());
  reviewsEl.addEventListener("focusout", (e) => {
    if (!reduceMotion && !reviewsEl.contains(e.relatedTarget)) reviewsSwiper.autoplay.start();
  });
  // і зовсім вимикаємо, якщо в системі ввімкнено «Зменшити рух».
  if (reduceMotion) {
    reviewsSwiper.autoplay.stop();
  }
};

document.addEventListener("DOMContentLoaded", function () {
  // Якщо слайди вже є в HTML — запускаємо слайдер одразу
  window.MathStep.initReviewsSwiper();

  // ===== Fancybox — галерея =====
  if (typeof Fancybox !== "undefined") {
    Fancybox.bind('[data-fancybox="mathstep-gallery"]', {
      showClass: "f-fadeIn",
      hideClass: "f-fadeOut",
      Carousel: {
        transition: "fade", // плавний перехід між фото
      },
      Images: {
        zoom: true,
      },
      Toolbar: {
        display: {
          left: [],
          middle: [],
          right: ["slideshow", "fullscreen", "thumbs", "close"],
        },
      },
      Thumbs: {
        type: "classic",
      },
    });
  }

  // ===== Typed.js — ефект друкування тексту в Hero =====
  if (typeof Typed !== "undefined" && document.querySelector("#typed-text")) {
    new Typed("#typed-text", {
      strings: [
        "Індивідуальні заняття онлайн.",
        "Підготовка до контрольних і НМТ.",
        "Перше заняття — безкоштовно!",
      ],
      typeSpeed: 50,   // швидкість друкування (мс на символ)
      backSpeed: 30,   // швидкість стирання
      backDelay: 1500, // пауза перед стиранням
      loop: true,      // зациклення
    });
  }
});

// ===== Відео YouTube: завантаження лише після натискання (фасад) =====
// Поки користувач не натиснув «▶», показуємо лише картинку-превʼю,
// тому сторінка не завантажує важкий плеєр і не отримує сторонніх cookie.
document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-video-play]");
  if (!button) return;
  const box = button.closest("[data-video-id]");
  const id = box.dataset.videoId;
  if (!/^[\w-]{11}$/.test(id)) return; // перевірка ID відео

  const iframe = document.createElement("iframe");
  iframe.className = "h-full w-full border-0";
  iframe.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1`;
  iframe.title = "Відеопрезентація онлайн-уроку в MathStep";
  iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
  iframe.allowFullscreen = true;
  box.replaceChildren(iframe);
  iframe.focus();
});
