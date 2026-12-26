(function () {
  "use strict";
  var ENDPOINT = "https://formsubmit.co/ajax/dplus77@mail.ru";
  var EMAIL = "dplus77@mail.ru";
  var MIN_FILL_MS = 3000;
  var ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"; // без 0/O и 1/I
  var SUCCESS_TEXT = "Заявка отправлена на dplus77@mail.ru. Обычно отвечаем в течение 1 рабочего дня.";

  function ready(fn) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn);
    else fn();
  }

  ready(function () {
    var oldForm = document.getElementById("request-form");
    if (!oldForm) return;
    // Снимаем прежний обработчик (показ текста для копирования), заменяя форму её копией.
    var form = oldForm.cloneNode(true);
    oldForm.parentNode.replaceChild(form, oldForm);

    var status = document.getElementById("form-status");
    var confirmation = document.getElementById("form-confirmation");
    var confirmationTitle = document.getElementById("confirmation-title");
    var confirmationText = document.getElementById("confirmation-text");
    var mailtoFallback = document.getElementById("mailto-fallback");
    var resetBtn = document.getElementById("reset-form");
    var submitBtn = form.querySelector('button[type="submit"]');
    var submitLabel = submitBtn ? submitBtn.textContent : "Отправить заявку";
    var canvas = document.getElementById("captcha-canvas");
    var refreshBtn = document.getElementById("captcha-refresh");
    var captchaInput = form.elements.namedItem("captcha");
    var honey = form.elements.namedItem("_honey");

    var captchaCode = "";
    var openedAt = Date.now();
    var sending = false;

    function field(name) { return form.elements.namedItem(name); }

    function setError(el, msg) {
      if (!el) return;
      var wrap = el.closest(".field");
      var err = wrap ? wrap.querySelector(".field-error") : null;
      if (wrap) wrap.classList.toggle("has-error", !!msg);
      el.setAttribute("aria-invalid", msg ? "true" : "false");
      if (err) err.textContent = msg || "";
    }

    function randomInt(n) {
      if (window.crypto && window.crypto.getRandomValues) {
        var a = new Uint32Array(1);
        window.crypto.getRandomValues(a);
        return a[0] % n;
      }
      return Math.floor(Math.random() * n);
    }

    function drawCaptcha() {
      var code = "";
      for (var i = 0; i < 5; i++) code += ALPHABET.charAt(randomInt(ALPHABET.length));
      captchaCode = code;
      if (!canvas || !canvas.getContext) return;
      var ctx = canvas.getContext("2d");
      var w = canvas.width, h = canvas.height;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#EEF0F2";
      ctx.fillRect(0, 0, w, h);
      // линии-помехи в фирменных цветах
      for (var l = 0; l < 3; l++) {
        ctx.strokeStyle = l % 2 === 0 ? "#1D2B3A" : "#F26A21";
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, 8 + randomInt(h - 16));
        ctx.bezierCurveTo(w * 0.33, randomInt(h), w * 0.66, randomInt(h), w, 8 + randomInt(h - 16));
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      var step = w / 6;
      for (var c = 0; c < code.length; c++) {
        ctx.save();
        var x = step * (c + 1);
        var y = h / 2 + (randomInt(7) - 3);
        var angle = ((randomInt(31) - 15) * Math.PI) / 180; // лёгкий наклон
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.font = "700 34px Montserrat, Arial, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = c % 2 === 0 ? "#1D2B3A" : "#24384c";
        ctx.fillText(code.charAt(c), 0, 0);
        ctx.restore();
      }
      // несколько точек-помех
      for (var d = 0; d < 18; d++) {
        ctx.fillStyle = d % 2 ? "#F26A21" : "#1D2B3A";
        ctx.globalAlpha = 0.35;
        ctx.fillRect(randomInt(w), randomInt(h), 2, 2);
      }
      ctx.globalAlpha = 1;
    }

    function refreshCaptcha(clearInput) {
      drawCaptcha();
      if (clearInput && captchaInput) captchaInput.value = "";
    }

    function isEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }
    function isPhone(v) {
      var dg = v.replace(/\D/g, "");
      return dg.length === 10 || (dg.length === 11 && (dg.charAt(0) === "7" || dg.charAt(0) === "8"));
    }

    function validate() {
      var first = null;
      var name = field("name"), contact = field("contact"), workType = field("workType"),
          comment = field("comment"), consent = field("consent");
      if (name.value.trim().length < 2) { setError(name, "Укажите имя — не короче двух символов."); first = first || name; }
      else setError(name, "");
      var cv = contact.value.trim();
      if (!cv) { setError(contact, "Укажите телефон или e-mail."); first = first || contact; }
      else if (!isEmail(cv) && !isPhone(cv)) { setError(contact, "Введите корректный телефон или e-mail."); first = first || contact; }
      else setError(contact, "");
      if (!workType.value) { setError(workType, "Выберите тип работ."); first = first || workType; }
      else setError(workType, "");
      if (comment.value.trim().length > 2000) { setError(comment, "Комментарий не должен превышать 2000 символов."); first = first || comment; }
      else setError(comment, "");
      if (consent && !consent.checked) { setError(consent, "Нужно согласие на обработку персональных данных."); first = first || consent; }
      else if (consent) setError(consent, "");
      var entered = (captchaInput.value || "").replace(/\s+/g, "").toUpperCase();
      if (!entered) { setError(captchaInput, "Введите код с картинки."); first = first || captchaInput; }
      else if (entered !== captchaCode) {
        setError(captchaInput, "Неверный код с картинки");
        refreshCaptcha(true);
        first = first || captchaInput;
      } else setError(captchaInput, "");
      return first;
    }

    function buildMailto(data) {
      var body = ["Заявка с сайта dplus24.ru", "", "Имя: " + data.name, "Телефон или e-mail: " + data.contact,
        "Тип работ: " + data.workType, "Комментарий: " + (data.comment || "—")].join("\n");
      return "mailto:" + EMAIL + "?subject=" + encodeURIComponent("Заявка с сайта dplus24.ru") + "&body=" + encodeURIComponent(body);
    }

    function showConfirmation(kind, text, data) {
      if (kind === "success" && data && typeof window.dplusTrackGoal === "function") { window.dplusTrackGoal("form_submit", { work_type: data.workType || "", location: window.location.pathname }); }
      if (confirmationTitle) confirmationTitle.textContent = kind === "success" ? "Заявка отправлена" : "Заявка не отправлена";
      confirmationText.textContent = text;
      if (mailtoFallback) {
        if (kind === "success") mailtoFallback.hidden = true;
        else {
          mailtoFallback.hidden = false;
          mailtoFallback.setAttribute("href", data ? buildMailto(data) : "mailto:" + EMAIL);
        }
      }
      form.hidden = true;
      confirmation.hidden = false;
      confirmation.focus({ preventScroll: true });
      confirmation.scrollIntoView({ block: "start" });
    }

    function setSending(on) {
      sending = on;
      if (submitBtn) {
        submitBtn.disabled = on;
        submitBtn.textContent = on ? "Отправляем заявку…" : submitLabel;
        submitBtn.setAttribute("aria-busy", on ? "true" : "false");
      }
    }

    function clearErrors() {
      form.querySelectorAll(".field").forEach(function (f) { f.classList.remove("has-error"); });
      form.querySelectorAll(".field-error").forEach(function (e) { e.textContent = ""; });
      form.querySelectorAll("[aria-invalid]").forEach(function (e) { e.setAttribute("aria-invalid", "false"); });
    }

    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (sending) return;
      status.textContent = "";
      status.classList.remove("is-ok");

      // Ловушка для ботов: скрытое поле заполнено — ничего не отправляем.
      if (honey && honey.value) {
        form.reset();
        refreshCaptcha(true);
        showConfirmation("success", SUCCESS_TEXT, null);
        return;
      }

      var bad = validate();
      if (bad) {
        status.textContent = "Проверьте поля формы и отправьте заявку ещё раз.";
        bad.focus();
        return;
      }

      if (Date.now() - openedAt < MIN_FILL_MS) {
        status.textContent = "Форма заполнена слишком быстро. Проверьте данные и нажмите «Отправить заявку» ещё раз.";
        return;
      }

      var data = {
        name: field("name").value.trim(),
        contact: field("contact").value.trim(),
        workType: field("workType").value,
        comment: field("comment").value.trim()
      };
      var payload = {
        "Имя": data.name,
        "Телефон или e-mail": data.contact,
        "Тип работ": data.workType,
        "Комментарий": data.comment || "—",
        "Согласие на обработку персональных данных": "да",
        "_subject": "Новая заявка с сайта dplus24.ru",
        "_template": "table",
        "_captcha": "false",
        "_honey": ""
      };
      if (isEmail(data.contact)) payload._replyto = data.contact;

      setSending(true);
      status.textContent = "Отправляем заявку…";

      var controller = window.AbortController ? new AbortController() : null;
      var timer = controller ? window.setTimeout(function () { controller.abort(); }, 20000) : null;

      fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(payload),
        signal: controller ? controller.signal : undefined
      }).then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (json) {
          return { ok: res.ok, json: json || {} };
        });
      }).then(function (r) {
        var s = r.json.success;
        var success = r.ok && (s === true || s === "true");
        if (!success) {
          var msg = String(r.json.message || "");
          var err = new Error(msg || "bad response");
          err.service = true;
          throw err;
        }
        form.reset();
        clearErrors();
        refreshCaptcha(true);
        status.textContent = "";
        showConfirmation("success", SUCCESS_TEXT, null);
      }).catch(function () {
        // Форму оставляем на странице, чтобы можно было повторить отправку.
        status.textContent =
          "Не удалось отправить заявку: нет связи или сервис отправки не ответил. Попробуйте ещё раз чуть позже или отправьте заявку письмом на dplus77@mail.ru.";
        if (mailtoFallback) {
          mailtoFallback.hidden = false;
          mailtoFallback.setAttribute("href", buildMailto(data));
          if (!document.getElementById("mailto-inline")) {
            var inline = mailtoFallback.cloneNode(true);
            inline.id = "mailto-inline";
            inline.hidden = false;
            status.insertAdjacentElement("afterend", inline);
          } else {
            var ex = document.getElementById("mailto-inline");
            ex.hidden = false;
            ex.setAttribute("href", buildMailto(data));
          }
        }
        refreshCaptcha(true);
        return;
        showConfirmation("error",
          "Не удалось отправить заявку: нет связи или сервис отправки не ответил. Попробуйте ещё раз чуть позже или отправьте заявку письмом на dplus77@mail.ru — данные заявки уже подставлены в письмо по кнопке ниже.",
          data);
      }).then(function () {
        if (timer) window.clearTimeout(timer);
        setSending(false);
      });
    });

    if (refreshBtn) refreshBtn.addEventListener("click", function () {
      refreshCaptcha(true);
      setError(captchaInput, "");
    });

    if (resetBtn) {
      var freshReset = resetBtn.cloneNode(true);
      resetBtn.parentNode.replaceChild(freshReset, resetBtn);
      freshReset.addEventListener("click", function () {
        form.reset();
        clearErrors();
        refreshCaptcha(true);
        form.hidden = false;
        confirmation.hidden = true;
        status.textContent = "";
        if (mailtoFallback) mailtoFallback.hidden = true;
        var inl = document.getElementById("mailto-inline");
        if (inl) inl.hidden = true;
        openedAt = Date.now();
        field("name").focus();
      });
    }

    ["name", "contact", "workType", "comment", "consent", "captcha"].forEach(function (n) {
      var el = field(n);
      if (!el) return;
      el.addEventListener("input", function () { setError(el, ""); });
      el.addEventListener("change", function () { setError(el, ""); });
    });

    drawCaptcha();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { drawCaptcha(); });
  });
})();
