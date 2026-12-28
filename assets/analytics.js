(function () {
  "use strict";

  /**
   * Конфигурация счётчиков аналитики dplus24.ru.
   * После создания счётчиков в Яндекс Метрике и Google Analytics 4
   * достаточно вписать их ID ниже — отслеживание и все 4 цели заработают
   * автоматически на всех страницах сайта.
   */
  window.DPLUS_ANALYTICS = window.DPLUS_ANALYTICS || {
    ymId: 116071985,  // Яндекс.Метрика ДИЗАЙН ПЛЮС (dplus24.ru)
    ga4Id: "G-2MY0WPQKEQ"  // Например: "G-XXXXXXXXXX" (строка)
  };

  var cfg = window.DPLUS_ANALYTICS;
  var ymId = cfg && cfg.ymId ? Number(cfg.ymId) : null;
  var ga4Id = cfg && typeof cfg.ga4Id === "string" && cfg.ga4Id.trim() ? cfg.ga4Id.trim() : null;

  window.dataLayer = window.dataLayer || [];

  // Инициализация Яндекс Метрики (только если задан ymId)
  if (ymId && !Number.isNaN(ymId)) {
    (function (m, e, t, r, i, k, a) {
      m[i] = m[i] || function () { (m[i].a = m[i].a || []).push(arguments); };
      m[i].l = 1 * new Date();
      for (var j = 0; j < document.scripts.length; j++) {
        if (document.scripts[j].src === r) return;
      }
      k = e.createElement(t);
      a = e.getElementsByTagName(t)[0];
      k.async = 1;
      k.src = r;
      if (a && a.parentNode) a.parentNode.insertBefore(k, a);
      else e.head.appendChild(k);
    })(window, document, "script", "https://mc.yandex.ru/metrika/tag.js", "ym");

    window.ym(ymId, "init", {
      clickmap: true,
      trackLinks: true,
      accurateTrackBounce: true,
      webvisor: true
    });
  }

  // Инициализация Google Analytics 4 (только если задан ga4Id)
  if (ga4Id) {
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    var gaScript = document.createElement("script");
    gaScript.async = true;
    gaScript.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(ga4Id);
    document.head.appendChild(gaScript);
    window.gtag("js", new Date());
    window.gtag("config", ga4Id, { anonymize_ip: true });
  }

  /**
   * Унифицированная отправка целей:
   * - form_submit       — успешная отправка формы обратной связи
   * - phone_click       — клик по номеру телефона (tel:)
   * - pdf_download      — скачивание PDF-карточки предприятия или иных PDF
   * - requisites_copy   — клик по кнопке копирования реквизитов
   */
  function trackGoal(goalName, params) {
    if (!goalName) return;
    var payload = params && typeof params === "object" ? params : {};

    try {
      var dlEvent = { event: goalName, page_path: window.location.pathname };
      for (var k in payload) {
        if (Object.prototype.hasOwnProperty.call(payload, k)) dlEvent[k] = payload[k];
      }
      window.dataLayer.push(dlEvent);
    } catch (_) {}

    if (ymId && !Number.isNaN(ymId) && typeof window.ym === "function") {
      try {
        window.ym(ymId, "reachGoal", goalName, payload);
      } catch (_) {}
    }

    if (ga4Id && typeof window.gtag === "function") {
      try {
        window.gtag("event", goalName, payload);
      } catch (_) {}
    }
  }

  window.dplusTrackGoal = trackGoal;

  // Делегированное отслеживание кликов по телефону, PDF и копированию реквизитов
  document.addEventListener("click", function (ev) {
    var target = ev.target && ev.target.closest ? ev.target.closest("a, button") : null;
    if (!target) return;

    var tag = target.tagName;
    if (tag === "A") {
      var href = target.getAttribute("href") || "";
      if (href.indexOf("tel:") === 0) {
        trackGoal("phone_click", { phone: href.slice(4), location: window.location.pathname });
        return;
      }
      if (/\.pdf(?:\?|#|$)/i.test(href) || target.id === "download-card") {
        trackGoal("pdf_download", { file: href, location: window.location.pathname });
        return;
      }
    }

    if (target.id === "copy-requisites" || target.getAttribute("data-goal") === "requisites_copy") {
      trackGoal("requisites_copy", { location: window.location.pathname });
    }
  }, true);

  // Резервное отслеживание кастомного события для форм на внутренних страницах
  document.addEventListener("dplus:form_submit", function (ev) {
    trackGoal("form_submit", (ev && ev.detail) || { location: window.location.pathname });
  });
})();
