/* =========================================================
   ADSPACE Group — IV итерация + пункт 31 (III итерация)
   Общий контроллер для design/index.html и design/hero-photo.html:
     - 36: Полное переключение тёмной (по умолчанию) и светлой темы
           (шапка, логотип, все секции, сохранённое состояние, ?theme=)
     - 38: Переключатель полосы под первым экраном:
           both (Направления + Цифры) | channels (Только направления) | numbers (Цифры)
     - 31: Интерактивная карта «География присутствия» — 18 городов,
           ховер и клик по пину или чипу → карточка с данными инвентаря
           и переходом к подбору в этом городе.
   ========================================================= */
(function () {
  function init() {
    var root = document.documentElement;
    var params = new URLSearchParams(location.search);
    var panel = document.querySelector("[data-fontpick]");

    /* ── Единые геометрические стрелки по всему сайту ───────── */
    var ARR_PATHS = {
      ne: "M2.5 11.5L11 3M4.8 3H11V9.2",
      r: "M1.8 7H11.5M7.2 2.6L11.6 7L7.2 11.4",
      l: "M12.2 7H2.5M6.8 2.6L2.4 7L6.8 11.4",
      d: "M7 1.8V11.5M2.6 7.2L7 11.6L11.4 7.2",
      u: "M7 12.2V2.5M2.6 6.8L7 2.4L11.4 6.8",
    };
    function arrSvg(dir) {
      var d = ARR_PATHS[dir] || ARR_PATHS.ne;
      return (
        '<svg class="dz-arr dz-arr--' + dir + '" viewBox="0 0 14 14" fill="none" aria-hidden="true">' +
        '<path d="' + d + '" stroke="currentColor" stroke-width="2.1" stroke-linecap="square" stroke-linejoin="miter"/>' +
        "</svg>"
      );
    }
    var CHAR_DIR = { "↗": "ne", "→": "r", "←": "l", "↓": "d", "↑": "u" };
    function unifyArrows(scope) {
      var rootEl = scope || document;
      rootEl.querySelectorAll("span, i, button").forEach(function (el) {
        if (el.closest && el.closest("[data-fontpick]")) return;
        if (el.children.length > 0) return;
        var txt = (el.textContent || "").trim();
        if (el.classList.contains("btn-arrow-ne")) {
          el.innerHTML = arrSvg("ne");
          return;
        }
        if (CHAR_DIR[txt]) {
          el.innerHTML = arrSvg(CHAR_DIR[txt]);
        }
      });
      // встроенный текст «Забронировать →» в мини-корзине первого экрана
      rootEl.querySelectorAll(".dz-book-cart b").forEach(function (el) {
        if (el.querySelector(".dz-arr")) return;
        if (el.textContent.indexOf("→") > -1) {
          el.innerHTML = el.textContent.replace("→", "").trim() + " " + arrSvg("r");
        }
      });
    }
    unifyArrows(document);
    // на случай если promo-fx.js добавил кнопки барабана чуть позже
    window.setTimeout(function () { unifyArrows(document); }, 80);

    /* ── 36 · ТЕМА СТРАНИЦЫ (Тёмная основная ↔ Светлая) ────────── */
    var themeToggles = Array.prototype.slice.call(document.querySelectorAll("[data-theme-toggle]"));
    var themePanelBtns = panel ? Array.prototype.slice.call(panel.querySelectorAll("[data-theme-set]")) : [];
    var headerLogo = document.querySelector(".site-header .brand img");
    var themeColorMeta = document.querySelector('meta[name="theme-color"]');

    function applyTheme(mode) {
      var isDark = mode !== "light";
      var norm = isDark ? "dark" : "light";
      root.setAttribute("data-theme", norm);
      // синхронизируем legacy data-hero для совместимости со старыми правилами
      root.setAttribute("data-hero", norm);

      themeToggles.forEach(function (btn) {
        btn.setAttribute("aria-pressed", String(isDark));
        btn.setAttribute("aria-label", isDark ? "Переключить на светлую тему" : "Переключить на тёмную тему");
        btn.setAttribute("title", isDark ? "Тёмная тема · переключить на светлую" : "Светлая тема · переключить на тёмную");
        var lbl = btn.querySelector(":scope > span:not(.theme-toggle-track)");
        if (lbl) lbl.textContent = isDark ? "Тёмная тема" : "Светлая тема";
      });
      themePanelBtns.forEach(function (btn) {
        btn.setAttribute("aria-pressed", String(btn.dataset.themeSet === norm));
      });
      if (headerLogo) {
        headerLogo.setAttribute(
          "src",
          isDark ? "assets/logo-adspace-group-on-dark.svg" : "assets/logo-adspace-group.svg"
        );
      }
      if (themeColorMeta) {
        themeColorMeta.setAttribute("content", isDark ? "#1d1f27" : "#eeece6");
      }
    }

    var savedTheme = null;
    try { savedTheme = localStorage.getItem("dz-theme-v4"); } catch (e) {}
    var themeUrl = params.get("theme");
    // Тёмная тема — основная по умолчанию (правка 36)
    var initialTheme =
      themeUrl === "light" || themeUrl === "dark"
        ? themeUrl
        : savedTheme === "light" || savedTheme === "dark"
          ? savedTheme
          : "dark";
    applyTheme(initialTheme);

    themeToggles.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
        applyTheme(next);
        try { localStorage.setItem("dz-theme-v4", next); } catch (e) {}
      });
    });
    themePanelBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var next = btn.dataset.themeSet === "light" ? "light" : "dark";
        applyTheme(next);
        try { localStorage.setItem("dz-theme-v4", next); } catch (e) {}
      });
    });

    /* ── 38 · ПОЛОСА НАПРАВЛЕНИЙ (OOH/DOOH, Indoor, Transit, Sport, Radio, Aero, VIP Ads) ── */
    var STATS_MODES = ["both", "channels", "numbers"];
    var statsBtns = panel ? Array.prototype.slice.call(panel.querySelectorAll("[data-stats-set]")) : [];

    function applyStats(mode) {
      var m = STATS_MODES.indexOf(mode) > -1 ? mode : "both";
      root.setAttribute("data-stats-mode", m);
      statsBtns.forEach(function (b) {
        b.setAttribute("aria-pressed", String(b.dataset.statsSet === m));
      });
    }

    var savedStats = null;
    try { savedStats = localStorage.getItem("dz-stats-v4"); } catch (e) {}
    var statsUrl = params.get("stats");
    applyStats(STATS_MODES.indexOf(statsUrl) > -1 ? statsUrl : STATS_MODES.indexOf(savedStats) > -1 ? savedStats : "both");

    statsBtns.forEach(function (b) {
      b.addEventListener("click", function () {
        applyStats(b.dataset.statsSet);
        try { localStorage.setItem("dz-stats-v4", b.dataset.statsSet); } catch (e) {}
      });
    });

    // клик по направлению в полосе прокручивает к «Рекламным решениям» и активирует вкладку
    document.querySelectorAll("[data-channel-target]").forEach(function (link) {
      link.addEventListener("click", function (e) {
        var kind = link.dataset.channelTarget;
        var solBtn = document.querySelector('[data-solution="' + kind + '"]');
        if (solBtn) {
          e.preventDefault();
          solBtn.click();
          var sec = document.getElementById("solutions");
          if (sec) sec.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      });
    });

    // спокойная пошаговая подсветка направлений более чётким фоном (пауза при наведении/фокусе)
    var channelStrip = document.querySelector(".channel-strip");
    var channelPills = channelStrip ? Array.prototype.slice.call(channelStrip.querySelectorAll(".channel-pill")) : [];
    if (channelStrip && channelPills.length > 1) {
      var ambIdx = -1;
      var ambPaused = false;
      var ambTimer = null;

      function clearAmbient() {
        channelPills.forEach(function (p) { p.classList.remove("is-ambient"); });
      }
      function stepAmbient() {
        if (ambPaused) return;
        ambIdx = (ambIdx + 1) % channelPills.length;
        channelPills.forEach(function (p, i) {
          p.classList.toggle("is-ambient", i === ambIdx);
        });
      }
      function startAmbient() {
        if (ambTimer) window.clearInterval(ambTimer);
        ambTimer = window.setInterval(stepAmbient, 2200);
      }

      channelStrip.addEventListener("mouseenter", function () {
        ambPaused = true;
        clearAmbient();
      });
      channelStrip.addEventListener("mouseleave", function () {
        ambPaused = false;
        stepAmbient();
      });
      channelStrip.addEventListener("focusin", function () {
        ambPaused = true;
        clearAmbient();
      });
      channelStrip.addEventListener("focusout", function () {
        ambPaused = false;
      });

      // запускаем мягкий цикл через 1.2с после старта
      window.setTimeout(function () {
        if (!ambPaused) stepAmbient();
        startAmbient();
      }, 1200);
    }

    /* ── 31 · ГЕОГРАФИЯ ПРИСУТСТВИЯ: ИНТЕРАКТИВНЫЕ КАРТОЧКИ ГОРОДОВ ── */
    var GEO_CITIES = [
      // ЮФО (10 городов)
      { id: "krd", builderId: "krd", name: "Краснодар", region: "ЮФО", south: true, coords: [45.0355, 38.9753], fb: [34, 62], total: "1 180", ops: 8, ooh: 540, dooh: 210, indoor: 310, radio: 120 },
      { id: "rnd", builderId: "rnd", name: "Ростов-на-Дону", region: "ЮФО", south: true, coords: [47.2357, 39.7015], fb: [42, 34], total: "960", ops: 7, ooh: 460, dooh: 165, indoor: 245, radio: 90 },
      { id: "sci", builderId: "sci", name: "Сочи", region: "ЮФО", south: true, coords: [43.5855, 39.7231], fb: [44, 82], total: "540", ops: 5, ooh: 210, dooh: 135, indoor: 145, radio: 50 },
      { id: "vlg", builderId: "vlg", name: "Волгоград", region: "ЮФО", south: true, coords: [48.708, 44.5133], fb: [68, 22], total: "480", ops: 4, ooh: 240, dooh: 75, indoor: 120, radio: 45 },
      { id: "nvr", builderId: "krd", name: "Новороссийск", region: "ЮФО", south: true, coords: [44.7239, 37.7708], fb: [22, 68], total: "210", ops: 3, ooh: 105, dooh: 32, indoor: 55, radio: 18 },
      { id: "ast", builderId: "vlg", name: "Астрахань", region: "ЮФО", south: true, coords: [46.3497, 48.0408], fb: [84, 48], total: "190", ops: 3, ooh: 95, dooh: 28, indoor: 48, radio: 19 },
      { id: "mkp", builderId: "krd", name: "Майкоп", region: "ЮФО", south: true, coords: [44.6098, 40.1006], fb: [48, 69], total: "95", ops: 2, ooh: 48, dooh: 14, indoor: 25, radio: 8 },
      { id: "anp", builderId: "krd", name: "Анапа", region: "ЮФО", south: true, coords: [44.8946, 37.3163], fb: [16, 61], total: "110", ops: 2, ooh: 54, dooh: 18, indoor: 28, radio: 10 },
      { id: "tgn", builderId: "rnd", name: "Таганрог", region: "ЮФО", south: true, coords: [47.2362, 38.8969], fb: [31, 35], total: "135", ops: 2, ooh: 68, dooh: 22, indoor: 34, radio: 11 },
      { id: "stv", builderId: "stv", name: "Ставрополь", region: "СКФО / Юг", south: true, coords: [45.0428, 41.9734], fb: [60, 62], total: "310", ops: 4, ooh: 145, dooh: 54, indoor: 82, radio: 29 },
      // Федеральные города (8)
      { id: "msk", builderId: "msk", name: "Москва", region: "ЦФО", south: false, coords: [55.7558, 37.6173], fb: [36, 40], total: "3 420", ops: 18, ooh: 1420, dooh: 860, indoor: 820, radio: 320 },
      { id: "spb", builderId: "spb", name: "Санкт-Петербург", region: "СЗФО", south: false, coords: [59.9343, 30.3351], fb: [24, 22], total: "1 940", ops: 12, ooh: 810, dooh: 430, indoor: 510, radio: 190 },
      { id: "vrn", builderId: "vrn", name: "Воронеж", region: "ЦФО", south: false, coords: [51.672, 39.1843], fb: [40, 56], total: "520", ops: 5, ooh: 250, dooh: 90, indoor: 130, radio: 50 },
      { id: "kzn", builderId: "msk", name: "Казань", region: "ПФО", south: false, coords: [55.7963, 49.1088], fb: [58, 42], total: "680", ops: 6, ooh: 310, dooh: 140, indoor: 175, radio: 55 },
      { id: "nnv", builderId: "msk", name: "Нижний Новгород", region: "ПФО", south: false, coords: [56.3269, 44.0059], fb: [48, 38], total: "590", ops: 5, ooh: 280, dooh: 110, indoor: 150, radio: 50 },
      { id: "ekb", builderId: "msk", name: "Екатеринбург", region: "УрФО", south: false, coords: [56.8389, 60.6057], fb: [80, 36], total: "740", ops: 7, ooh: 340, dooh: 165, indoor: 175, radio: 60 },
      { id: "smr", builderId: "msk", name: "Самара", region: "ПФО", south: false, coords: [53.1959, 50.1002], fb: [62, 54], total: "490", ops: 5, ooh: 235, dooh: 95, indoor: 118, radio: 42 },
      { id: "ufa", builderId: "msk", name: "Уфа", region: "ПФО", south: false, coords: [54.7388, 55.9721], fb: [72, 48], total: "440", ops: 4, ooh: 215, dooh: 80, indoor: 105, radio: 40 },
    ];

    var geoBlock = document.getElementById("geo");
    if (!geoBlock) return;
    var geoFrame = geoBlock.querySelector(".geo-frame");
    var geoMapWrap = geoBlock.querySelector(".geo-map");
    var geoMapEl = geoBlock.querySelector("[data-dz-geo-map]");
    var geoBody = geoBlock.querySelector(".geo-body");

    if (!geoFrame || !geoMapWrap || !geoMapEl) return;

    // 1. Панель быстрого выбора городов прямо над картой
    var bar = document.createElement("div");
    bar.className = "geo-cities-bar";
    bar.setAttribute("role", "list");
    bar.setAttribute("aria-label", "Города присутствия — наведите для просмотра инвентаря");
    geoBlock.insertBefore(bar, geoBody);

    // 2. Кнопка возврата к общему масштабу карты после приближения к городу
    var zoomResetBtn = document.createElement("button");
    zoomResetBtn.type = "button";
    zoomResetBtn.className = "geo-zoom-reset";
    zoomResetBtn.innerHTML = arrSvg("l") + " Вся карта";
    geoFrame.appendChild(zoomResetBtn);

    var card = document.createElement("div");
    card.className = "geo-city-card";
    card.setAttribute("aria-live", "polite");
    card.innerHTML =
      '<div class="geo-card-top">' +
        '<div><span class="geo-card-region" data-gc-region>ЮФО</span><h4 class="geo-card-name" data-gc-name>Краснодар</h4></div>' +
        '<button type="button" class="geo-card-close" data-gc-close aria-label="Закрыть карточку">×</button>' +
      "</div>" +
      '<div class="geo-card-total"><strong data-gc-total>1 180</strong><span data-gc-ops>поверхностей · 8 операторов</span></div>' +
      '<ul class="geo-card-bars" data-gc-bars></ul>' +
      '<a class="geo-card-cta" href="#builder" data-gc-cta>Подобрать в этом городе ' + arrSvg("ne") + "</a>";
    geoFrame.appendChild(card);

    // 3. Запасной интерактивный слой (работает мгновенно даже без загрузки тайлов Яндекса)
    var fbLayer = document.createElement("div");
    fbLayer.className = "geo-fallback-pins";
    var fbCanvas = document.createElement("div");
    fbCanvas.className = "geo-fallback-canvas";
    fbLayer.appendChild(fbCanvas);
    geoMapWrap.appendChild(fbLayer);

    // 4. Правая колонка с цифрами (.geo-stats): обновляется при наведении/выборе города
    var geoStatsEl = geoBlock.querySelector(".geo-stats");
    var geoCapEl = geoStatsEl ? geoStatsEl.querySelector("[data-geo-caption]") : null;
    var geoStatRows = geoStatsEl
      ? Array.prototype.slice.call(geoStatsEl.querySelectorAll(":scope > div")).map(function (row) {
          return {
            val: row.querySelector("b"),
            lbl: row.querySelector("span"),
            defaultLabel: row.querySelector("span") ? row.querySelector("span").textContent : "",
          };
        })
      : [];
    var statsResetBtn = null;
    if (geoStatsEl && geoCapEl && geoCapEl.parentNode) {
      statsResetBtn = document.createElement("button");
      statsResetBtn.type = "button";
      statsResetBtn.className = "geo-stats-reset";
      statsResetBtn.textContent = "Сбросить";
      statsResetBtn.hidden = true;
      geoCapEl.parentNode.appendChild(statsResetBtn);
    }

    function declOfNum(n, forms) {
      var abs = Math.abs(Number(n) || 0) % 100;
      var rem = abs % 10;
      if (abs > 10 && abs < 20) return forms[2];
      if (rem > 1 && rem < 5) return forms[1];
      if (rem === 1) return forms[0];
      return forms[2];
    }

    var currentView = "south";
    var activeCityId = null;
    var lockedCityId = null;
    var isZoomed = false;
    var geoMap = null;
    var pinNodes = {};

    function citiesForView(view) {
      return view === "south"
        ? GEO_CITIES.filter(function (c) { return c.south; })
        : GEO_CITIES;
    }

    function updateGeoStats(city) {
      if (!geoStatsEl || geoStatRows.length < 3) return;
      if (city) {
        geoStatsEl.classList.add("is-city");
        if (geoCapEl) geoCapEl.textContent = city.name;
        if (statsResetBtn) statsResetBtn.hidden = !lockedCityId;
        // «городов» заменяем на показатель конкретного города — DOOH-экраны
        if (geoStatRows[0].val) geoStatRows[0].val.textContent = String(city.dooh);
        if (geoStatRows[0].lbl) {
          geoStatRows[0].lbl.textContent = declOfNum(city.dooh, ["DOOH-экран", "DOOH-экрана", "DOOH-экранов"]);
        }
        if (geoStatRows[1].val) geoStatRows[1].val.textContent = city.total;
        if (geoStatRows[1].lbl) geoStatRows[1].lbl.textContent = "поверхностей";
        if (geoStatRows[2].val) geoStatRows[2].val.textContent = String(city.ops);
        if (geoStatRows[2].lbl) {
          geoStatRows[2].lbl.textContent = declOfNum(city.ops, ["оператор", "оператора", "операторов"]);
        }
      } else {
        geoStatsEl.classList.remove("is-city");
        if (geoCapEl) geoCapEl.textContent = currentView === "south" ? "ЮФО" : "Россия";
        if (statsResetBtn) statsResetBtn.hidden = true;
        geoStatRows.forEach(function (r) {
          if (r.val) {
            r.val.textContent = currentView === "south" ? r.val.dataset.geoSouth : r.val.dataset.geoRussia;
          }
          if (r.lbl) r.lbl.textContent = r.defaultLabel;
        });
      }
    }

    function resetMapZoom(animate) {
      isZoomed = false;
      zoomResetBtn.classList.remove("is-visible");
      fbCanvas.style.transformOrigin = "50% 50%";
      fbCanvas.style.transform = "scale(1)";
      if (geoMap && window.ymaps) {
        var pts = citiesForView(currentView).map(function (c) { return c.coords; });
        geoMap.setBounds(ymaps.util.bounds.fromPoints(pts), {
          checkZoomRange: true,
          zoomMargin: 44,
          duration: animate ? 500 : 0,
        }).then(function () {
          if (geoMap.getZoom() > 8) geoMap.setZoom(8);
        });
      }
    }

    function zoomToCity(city) {
      if (!city) return;
      isZoomed = true;
      zoomResetBtn.classList.add("is-visible");
      // приближение для запасного слоя (если тайлы Яндекса недоступны)
      fbCanvas.style.transformOrigin = city.fb[0] + "% " + city.fb[1] + "%";
      fbCanvas.style.transform = "scale(2.15)";
      // приближение для интерактивной Яндекс.Карты
      if (geoMap) {
        geoMap.setCenter(city.coords, 11, {
          duration: 550,
          timingFunction: "ease-in-out",
        });
      }
    }

    function openCity(city, focusMap) {
      if (!city) return;
      activeCityId = city.id;
      if (focusMap) lockedCityId = city.id;

      card.querySelector("[data-gc-region]").textContent = city.region;
      card.querySelector("[data-gc-name]").textContent = city.name;
      card.querySelector("[data-gc-total]").textContent = city.total;
      card.querySelector("[data-gc-ops]").textContent =
        "поверхностей · " + city.ops + " " + declOfNum(city.ops, ["оператор", "оператора", "операторов"]);

      var maxVal = Math.max(city.ooh, city.dooh, city.indoor, city.radio, 1);
      var rows = [
        ["Outdoor", city.ooh],
        ["DOOH", city.dooh],
        ["Indoor / Лифты", city.indoor],
        ["Radio & Transit", city.radio],
      ];
      card.querySelector("[data-gc-bars]").innerHTML = rows.map(function (r) {
        var pct = Math.max(12, Math.round((r[1] / maxVal) * 100));
        return '<li><span>' + r[0] + '</span><i><em style="--p:' + pct + '%"></em></i><b>' + r[1] + "</b></li>";
      }).join("");

      var cta = card.querySelector("[data-gc-cta]");
      cta.dataset.builderCity = city.builderId || "";
      cta.innerHTML = "Подобрать в г. " + city.name + " " + arrSvg("ne");
      card.classList.add("is-open");

      // обновляем правую колонку цифр под выбранный/наведённый город
      updateGeoStats(city);

      bar.querySelectorAll(".geo-city-chip").forEach(function (ch) {
        ch.classList.toggle("is-active", ch.dataset.cityId === city.id);
      });
      fbCanvas.querySelectorAll(".geo-fb-dot").forEach(function (dot) {
        dot.classList.toggle("is-active", dot.dataset.cityId === city.id);
      });
      Object.keys(pinNodes).forEach(function (id) {
        if (pinNodes[id]) pinNodes[id].classList.toggle("is-active", id === city.id);
      });

      if (focusMap) {
        zoomToCity(city);
      }
    }

    function closeCity(resetZoom) {
      activeCityId = null;
      lockedCityId = null;
      card.classList.remove("is-open");
      updateGeoStats(null);
      bar.querySelectorAll(".geo-city-chip").forEach(function (ch) { ch.classList.remove("is-active"); });
      fbCanvas.querySelectorAll(".geo-fb-dot").forEach(function (dot) { dot.classList.remove("is-active"); });
      Object.keys(pinNodes).forEach(function (id) {
        if (pinNodes[id]) pinNodes[id].classList.remove("is-active");
      });
      if (resetZoom && isZoomed) {
        resetMapZoom(true);
      }
    }

    card.querySelector("[data-gc-close]").addEventListener("click", function () {
      closeCity(true);
    });
    zoomResetBtn.addEventListener("click", function () {
      closeCity(true);
    });
    if (statsResetBtn) {
      statsResetBtn.addEventListener("click", function () {
        closeCity(true);
      });
    }

    // при уходе курсора из блока карты возвращаем сводные показатели (если город не закреплён кликом)
    geoBlock.addEventListener("mouseleave", function () {
      if (lockedCityId) {
        var locked = GEO_CITIES.find(function (c) { return c.id === lockedCityId; });
        if (locked && activeCityId !== lockedCityId) openCity(locked, false);
      } else if (activeCityId) {
        closeCity(false);
      }
    });

    // кнопка в карточке выбирает этот город в конструкторе и плавно скроллит туда
    card.querySelector("[data-gc-cta]").addEventListener("click", function () {
      var targetId = this.dataset.builderCity;
      if (!targetId) return;
      var cb = document.querySelector('[data-city-check][value="' + targetId + '"]');
      if (cb && !cb.checked) {
        cb.checked = true;
        cb.dispatchEvent(new Event("change", { bubbles: true }));
      }
    });

    function renderChipsAndFallback(view) {
      var list = citiesForView(view);
      var chipList = view === "south" ? list.slice(0, 8) : [
        "msk", "spb", "krd", "rnd", "sci", "ekb", "kzn", "vrn", "vlg", "stv"
      ].map(function (id) {
        return GEO_CITIES.find(function (c) { return c.id === id; });
      }).filter(Boolean);

      bar.innerHTML = chipList.map(function (c) {
        return (
          '<button type="button" class="geo-city-chip" data-city-id="' + c.id + '">' +
          c.name + " <b>" + c.total + "</b></button>"
        );
      }).join("");

      bar.querySelectorAll(".geo-city-chip").forEach(function (btn) {
        var city = GEO_CITIES.find(function (c) { return c.id === btn.dataset.cityId; });
        btn.addEventListener("mouseenter", function () { openCity(city, false); });
        btn.addEventListener("click", function () { openCity(city, true); });
      });

      fbCanvas.innerHTML = list.map(function (c) {
        return (
          '<button type="button" class="geo-fb-dot" data-city-id="' + c.id + '" style="--x:' + c.fb[0] + '%;--y:' + c.fb[1] + '%">' +
          c.name + "</button>"
        );
      }).join("");

      fbCanvas.querySelectorAll(".geo-fb-dot").forEach(function (dot) {
        var city = GEO_CITIES.find(function (c) { return c.id === dot.dataset.cityId; });
        dot.addEventListener("mouseenter", function () { openCity(city, false); });
        dot.addEventListener("click", function () { openCity(city, true); });
      });
    }

    // интерактивная Яндекс.Карта для блока «География присутствия»
    var ymapsWaitBound = false;
    function drawGeoInteractive(animate) {
      var list = citiesForView(currentView);
      if (!window.ymaps) {
        if (!ymapsWaitBound) {
          ymapsWaitBound = true;
          var ymScript = document.querySelector('script[src*="api-maps.yandex.ru"]');
          if (ymScript) {
            ymScript.addEventListener("load", function () {
              drawGeoInteractive(animate);
            }, { once: true });
          }
        }
        return;
      }
      ymaps.ready(function () {
        if (!geoMap) {
          geoMapEl.innerHTML = "";
          geoMap = new ymaps.Map(
            geoMapEl,
            { center: [46.0, 40.5], zoom: 6, controls: [] },
            { suppressMapOpenBlock: true, yandexMapDisablePoiInteractivity: true }
          );
          geoMap.controls.add(
            new ymaps.control.ZoomControl({ options: { size: "small", position: { right: 10, top: 10 } } })
          );
          geoMap.behaviors.disable("scrollZoom");
          geoMapWrap.classList.add("has-map");
        }
        geoMap.container.fitToViewport();
        geoMap.geoObjects.removeAll();
        pinNodes = {};

        list.forEach(function (city) {
          var layout = ymaps.templateLayoutFactory.createClass(
            '<div class="dz-pin dz-pin--geo" data-geo-pin="' + city.id + '" title="' + city.name + '"></div>'
          );
          var pm = new ymaps.Placemark(
            city.coords,
            { hintContent: city.name + " · " + city.total + " пов." },
            {
              iconLayout: layout,
              iconShape: { type: "Rectangle", coordinates: [[-12, -12], [12, 12]] },
            }
          );
          pm.events.add("mouseenter", function () { openCity(city, false); });
          pm.events.add("click", function () { openCity(city, true); });
          geoMap.geoObjects.add(pm);
        });

        var pts = list.map(function (c) { return c.coords; });
        geoMap.setBounds(ymaps.util.bounds.fromPoints(pts), {
          checkZoomRange: true,
          zoomMargin: 44,
          duration: animate ? 550 : 0,
        }).then(function () {
          if (geoMap.getZoom() > 8) geoMap.setZoom(8);
          // кешируем DOM-узлы пинов для подсветки
          list.forEach(function (c) {
            pinNodes[c.id] = geoMapEl.querySelector('[data-geo-pin="' + c.id + '"]');
          });
        });
      });
    }

    // переключатель ЮФО ↔ Россия
    document.querySelectorAll("[data-geo-view]").forEach(function (b) {
      b.addEventListener("click", function () {
        currentView = b.dataset.geoView === "russia" ? "russia" : "south";
        document.querySelectorAll("[data-geo-view]").forEach(function (x) {
          x.setAttribute("aria-pressed", String(x === b));
        });
        closeCity(false);
        isZoomed = false;
        zoomResetBtn.classList.remove("is-visible");
        fbCanvas.style.transformOrigin = "50% 50%";
        fbCanvas.style.transform = "scale(1)";
        renderChipsAndFallback(currentView);
        drawGeoInteractive(true);
      });
    });

    renderChipsAndFallback(currentView);
    if ("IntersectionObserver" in window) {
      var geoIo = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) {
          drawGeoInteractive(false);
          geoIo.disconnect();
        }
      });
      geoIo.observe(geoMapEl);
    } else {
      drawGeoInteractive(false);
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
