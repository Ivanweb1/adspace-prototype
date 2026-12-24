/* =========================================================
   ADSPACE Group — логика прототипа главной страницы
   ========================================================= */
(() => {
  "use strict";

  const $ = (sel, scope = document) => scope.querySelector(sel);
  const $$ = (sel, scope = document) => [...scope.querySelectorAll(sel)];
  // Анимации работают у всех, даже если в системе включено «уменьшить движение».
  const reduceMotion = { matches: false };
  const isMobile = () => window.matchMedia("(max-width: 720px)").matches;
  const money = (value) => `${new Intl.NumberFormat("ru-RU").format(Math.round(value))} ₽`;

  /* ── согласие на обработку персональных данных ──────
     Галочка в каждой форме. Без неё заявка не уходит: рамка
     подсвечивается, фокус переходит на чекбокс. */
  const CONSENT_MSG = "Подтвердите согласие на обработку персональных данных.";
  const consentOk = (form) => {
    const box = $('input[name="consent"]', form);
    if (!box) return true;
    box.closest(".dz-consent").classList.toggle("is-invalid", !box.checked);
    if (!box.checked) box.focus();
    return box.checked;
  };
  document.addEventListener("change", (event) => {
    if (event.target.matches?.('input[name="consent"]') && event.target.checked) {
      event.target.closest(".dz-consent").classList.remove("is-invalid");
    }
  });
  // ссылки на документы внутри подписи не переключают галочку
  $$(".dz-consent [data-doc]").forEach((link) =>
    link.addEventListener("click", (event) => event.preventDefault())
  );

  // Блоки прячутся до появления только при работающем JS
  document.documentElement.classList.add("has-js");

  /* ── мобильное меню ─────────────────────────────────── */
  const menuButton = $(".menu-button");
  const mobileMenu = $("#mobile-menu");

  const setMenu = (open) => {
    menuButton.setAttribute("aria-expanded", String(open));
    mobileMenu.hidden = !open;
  };

  menuButton?.addEventListener("click", () => {
    setMenu(menuButton.getAttribute("aria-expanded") !== "true");
  });
  $$("#mobile-menu a").forEach((link) => link.addEventListener("click", () => setMenu(false)));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setMenu(false);
  });

  /* ── переключатель темы: логика вынесена в iter4.js (правка 36) ── */

  /* ── первый экран: смена сюжетов ────────────────────── */
  const stage = $("[data-stage]");
  if (stage) {
    const titles = {
      outdoor: "Наружная реклама",
      indoor: "Реклама в лифтах",
      broadcast: "Радио и ТВ",
      calc: "Калькулятор кампании",
      plan: "Готовый медиаплан",
      booking: "Онлайн-бронирование",
    };
    // правка 34: что клиент делает сам — крупная строка в шапке окна
    const ctas = {
      outdoor: "Вы сами выбираете поверхности",
      indoor: "Вы сами выбираете место на стенде в лифте",
      broadcast: "Вы сами считаете радио и выбираете дикторов",
      calc: "Вы сразу видите точный расчёт",
      plan: "Вы получаете готовый медиаплан",
      booking: "Вы сами бронируете онлайн",
    };
    const scenes = $$("[data-scene]", stage);
    const dots = $$("[data-stage-dot]", stage);
    const caption = $("[data-stage-title]", stage);
    const cta = $("[data-stage-cta]", stage);
    let index = 0;
    let timer = null;
    let outdoorIntroTimer = null;
    let outdoorWipeTimer = null;
    let outdoorWipeEndTimer = null;
    let outdoorHovered = false;
    let outdoorTransitioning = false;
    const stageScreen = $("[data-stage-screen]", stage);
    const stageWipe = $("[data-stage-wipe]", stage);

    const clearOutdoorTimers = () => {
      if (outdoorIntroTimer) window.clearTimeout(outdoorIntroTimer);
      if (outdoorWipeTimer) window.clearTimeout(outdoorWipeTimer);
      if (outdoorWipeEndTimer) window.clearTimeout(outdoorWipeEndTimer);
      outdoorIntroTimer = null;
      outdoorWipeTimer = null;
      outdoorWipeEndTimer = null;
      outdoorTransitioning = false;
      if (stageWipe) {
        stageWipe.classList.remove("is-in", "is-out");
      }
      scenes.forEach((sc) => sc.classList.remove("is-wiping", "is-wipe-enter"));
    };

    const plain = (value) => new Intl.NumberFormat("ru-RU").format(Math.round(value));
    const countUp = (node, format = money) => {
      const target = Number(node.dataset.countTo || node.dataset.countNum);
      if (reduceMotion.matches) {
        node.textContent = format(target);
        return;
      }
      const start = performance.now();
      const step = (now) => {
        const progress = Math.min((now - start) / 900, 1);
        node.textContent = format(target * (1 - Math.pow(1 - progress, 3)));
        if (progress < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };

    const setOutdoorPhase = (scene, phase) => {
      if (!scene) return;
      scene.dataset.outdoorPhase = phase;
      scene.classList.toggle("is-phase-photo", phase === "photo");
      scene.classList.toggle("is-phase-video", phase === "video");
      scene.classList.toggle("is-phase-order", phase === "order");
    };

    let introObserver = null;
    const clearIntroObserver = () => {
      if (introObserver) {
        introObserver.disconnect();
        introObserver = null;
      }
    };

    const startOutdoorSequence = (scene) => {
      clearOutdoorTimers();
      clearIntroObserver();
      const v = $("[data-scene-video]", scene);
      if (!v) return;
      v.pause();
      try { v.currentTime = 0; } catch (e) {}
      setOutdoorPhase(scene, "photo");

      const runPhotoToVideo = () => {
        if (!scene.classList.contains("is-active")) return;
        // Правка 34: сначала 2,4 с показываем DOOH медиафасад, затем плавно переходим на ролик
        outdoorIntroTimer = window.setTimeout(() => {
          if (!scene.classList.contains("is-active")) return;
          setOutdoorPhase(scene, "video");
          try { v.currentTime = 0; } catch (e) {}
          v.play().catch(() => {});
        }, 2400);
      };

      // Если сейчас открыт прелоадер — ждём его ухода, чтобы пользователь точно увидел DOOH-фасад и переход
      if (document.documentElement.classList.contains("is-intro") && "MutationObserver" in window) {
        introObserver = new MutationObserver(() => {
          if (!document.documentElement.classList.contains("is-intro")) {
            clearIntroObserver();
            runPhotoToVideo();
          }
        });
        introObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
      } else {
        runPhotoToVideo();
      }
    };

    const positionWipeOrigin = (scene) => {
      if (!stageWipe || !stageScreen) return;
      const box = $(".dooh-video-box", scene);
      if (!box) {
        stageWipe.style.setProperty("--wx", "45.08%");
        stageWipe.style.setProperty("--wy", "59.1%");
        return;
      }
      const scrRect = stageScreen.getBoundingClientRect();
      const boxRect = box.getBoundingClientRect();
      if (scrRect.width > 0 && scrRect.height > 0 && boxRect.width > 0 && boxRect.height > 0) {
        const bx = boxRect.left - scrRect.left + boxRect.width * 0.4508;
        const by = boxRect.top - scrRect.top + boxRect.height * 0.591;
        stageWipe.style.setProperty("--wx", `${((bx / scrRect.width) * 100).toFixed(2)}%`);
        stageWipe.style.setProperty("--wy", `${((by / scrRect.height) * 100).toFixed(2)}%`);
      } else {
        stageWipe.style.setProperty("--wx", "45.08%");
        stageWipe.style.setProperty("--wy", "59.1%");
      }
    };

    const triggerOutdoorTransition = (scene, v) => {
      if (!scene.classList.contains("is-active") || outdoorTransitioning) return;
      outdoorTransitioning = true;
      v.pause();
      setOutdoorPhase(scene, "order");

      const nextIndex = (index + 1) % scenes.length;
      if (!stageWipe || reduceMotion.matches) {
        outdoorTransitioning = false;
        showScene(nextIndex);
        if (!outdoorHovered) play();
        return;
      }

      positionWipeOrigin(scene);
      stageWipe.classList.remove("is-in", "is-out");
      void stageWipe.offsetWidth;
      scene.classList.add("is-wiping");
      stageWipe.classList.add("is-in");

      // В пике красного кругового раскрытия подменяем сцену на «Лифты» и динамично уводим шторку
      outdoorWipeTimer = window.setTimeout(() => {
        if (!outdoorTransitioning) return;
        outdoorWipeTimer = null;
        index = nextIndex;
        scenes.forEach((sc, i) => {
          const active = i === index;
          sc.classList.toggle("is-active", active);
          sc.classList.remove("is-wiping");
          sc.classList.toggle("is-wipe-enter", active);
        });
        dots.forEach((dot, i) => dot.setAttribute("aria-selected", String(i === index)));
        caption.textContent = titles[scenes[index].dataset.scene] || "";
        if (cta) {
          cta.textContent = ctas[scenes[index].dataset.scene] || "";
          cta.classList.remove("is-in");
          void cta.offsetWidth;
          cta.classList.add("is-in");
        }
        v.pause();
        setOutdoorPhase(scene, "photo");

        const counter = $("[data-count-to]", scenes[index]);
        if (counter) countUp(counter);
        $$("[data-count-num]", scenes[index]).forEach((node) => countUp(node, plain));

        stageWipe.classList.add("is-out");

        outdoorWipeEndTimer = window.setTimeout(() => {
          outdoorWipeEndTimer = null;
          outdoorTransitioning = false;
          stageWipe.classList.remove("is-in", "is-out");
          scenes.forEach((sc) => sc.classList.remove("is-wipe-enter"));
          if (!outdoorHovered) play();
        }, 460);
      }, 410);
    };

    const showScene = (next) => {
      clearOutdoorTimers();
      index = (next + scenes.length) % scenes.length;
      scenes.forEach((scene, i) => scene.classList.toggle("is-active", i === index));
      dots.forEach((dot, i) => dot.setAttribute("aria-selected", String(i === index)));
      caption.textContent = titles[scenes[index].dataset.scene] || "";
      if (cta) {
        cta.textContent = ctas[scenes[index].dataset.scene] || "";
        cta.classList.remove("is-in");
        void cta.offsetWidth;
        cta.classList.add("is-in");
      }
      // правка 34: сцена «Наружка» — DOOH-визуал → ролик → после клика «Заказать» динамический переход на «Лифты»
      $$("[data-scene-video]", stage).forEach((v) => {
        const sc = v.closest("[data-scene]");
        if (sc === scenes[index]) {
          startOutdoorSequence(sc);
        } else {
          v.pause();
          setOutdoorPhase(sc, "photo");
        }
      });
      const counter = $("[data-count-to]", scenes[index]);
      if (counter) countUp(counter);
      // числа без ₽ — в сценах «Лифты» и «Радио и ТВ»
      $$("[data-count-num]", scenes[index]).forEach((node) => countUp(node, plain));
    };

    const play = () => {
      if (reduceMotion.matches) return;
      stop();
      // слайд с роликом не листаем по таймеру — ждём клика «Заказать» в ролике
      if ($("[data-scene-video]", scenes[index])) return;
      timer = window.setInterval(() => {
        showScene(index + 1);
        if ($("[data-scene-video]", scenes[index])) stop();
      }, 4200);
    };

    $$("[data-scene-video]", stage).forEach((v) => {
      const sc = v.closest("[data-scene]");
      v.addEventListener("timeupdate", () => {
        if (!sc.classList.contains("is-active") || outdoorTransitioning) return;
        // подсвечиваем шаг «03 Заказать», когда курсор подходит к кнопке
        if (v.currentTime >= 18.4 && sc.dataset.outdoorPhase === "video") {
          setOutdoorPhase(sc, "order");
        }
        // сразу после клика по кнопке «Заказать» (~20.22s) запускаем динамический переход на «Лифты»
        if (v.currentTime >= 20.22 && (sc.dataset.outdoorPhase === "video" || sc.dataset.outdoorPhase === "order")) {
          triggerOutdoorTransition(sc, v);
        }
      });
      v.addEventListener("ended", () => triggerOutdoorTransition(sc, v));
    });

    // клик по шагам на сцене DOOH позволяет вручную переключить DOOH / ролик / момент клика «Заказать» → переход
    stage.addEventListener("click", (e) => {
      const stepBtn = e.target.closest?.("[data-outdoor-step]");
      if (!stepBtn) return;
      const sc = stepBtn.closest("[data-scene]");
      const v = sc && $("[data-scene-video]", sc);
      if (!sc || !v) return;
      const step = stepBtn.dataset.outdoorStep;
      clearOutdoorTimers();
      if (step === "photo") {
        startOutdoorSequence(sc);
      } else if (step === "video") {
        setOutdoorPhase(sc, "video");
        try { v.currentTime = 0; } catch (err) {}
        v.play().catch(() => {});
      } else if (step === "order") {
        // перематываем к моменту наведения и клика по кнопке «Заказать», чтобы сразу увидеть переход на «Лифты»
        setOutdoorPhase(sc, "order");
        try { v.currentTime = 18.5; } catch (err) {}
        v.play().catch(() => {
          triggerOutdoorTransition(sc, v);
        });
      }
    });

    const stop = () => {
      if (timer) window.clearInterval(timer);
      timer = null;
    };

    dots.forEach((dot, i) =>
      dot.addEventListener("click", () => {
        showScene(i);
        play();
      })
    );
    stage.addEventListener("mouseenter", () => {
      outdoorHovered = true;
      stop();
    });
    stage.addEventListener("mouseleave", () => {
      outdoorHovered = false;
      if (!outdoorTransitioning) play();
    });
    stage.addEventListener("focusin", stop);
    stage.addEventListener("focusout", play);

    showScene(0);
    play();
  }

  /* Акции: разворот листается страницами, а не каруселью */
  const cxPages = $$("[data-cx-page]");
  const cxNum = $("[data-cx-num]");
  if (cxPages.length > 1 && cxNum) {
    let cxIndex = 0;
    const showSpread = (next) => {
      cxIndex = (next + cxPages.length) % cxPages.length;
      cxPages.forEach((page, index) => {
        page.hidden = index !== cxIndex;
      });
      cxNum.textContent = String(cxIndex + 1);
    };
    const cxPrev = $("[data-cx-prev]");
    const cxNext = $("[data-cx-next]");
    if (cxPrev) cxPrev.addEventListener("click", () => showSpread(cxIndex - 1));
    if (cxNext) cxNext.addEventListener("click", () => showSpread(cxIndex + 1));
  }

  /* ── витрина с лентой выбора (акции, позже — кейсы) ────
     На десктопе кадр меняется на наведении, на мобильном — по
     нажатию. Скрипт общий: каждый [data-showcase] живёт сам по себе. */
  $$("[data-showcase]").forEach((showcase) => {
    const tabs = $$("[data-show-tab]", showcase);
    const panels = $$("[data-show-panel]", showcase);
    const index = $("[data-show-index]", showcase);
    const pad = (value) => String(value).padStart(2, "0");

    const show = (tab) => {
      if (tab.classList.contains("is-active")) return;
      const id = tab.dataset.showTab;

      tabs.forEach((item) => {
        const active = item === tab;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-selected", String(active));
      });
      panels.forEach((panel) => panel.classList.toggle("is-shown", panel.dataset.showPanel === id));
      if (index) index.textContent = `${pad(tabs.indexOf(tab) + 1)} / ${pad(tabs.length)}`;
    };

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => show(tab));
      tab.addEventListener("mouseenter", () => {
        if (!isMobile()) show(tab);
      });
      tab.addEventListener("focus", () => {
        if (!isMobile()) show(tab);
      });
    });

    /* автолистание (кейсы): идёт, пока витрина на экране и под
       курсором её нет; полоса прогресса — CSS по классу is-playing */
    const delay = Number(showcase.dataset.showAutoplay);
    if (!delay || reduceMotion.matches) return;
    showcase.style.setProperty("--show-autoplay", `${delay}ms`);
    let timer = null;
    let inView = false;
    let hovered = false;
    const next = () => {
      const current = tabs.findIndex((tab) => tab.classList.contains("is-active"));
      show(tabs[(current + 1) % tabs.length]);
    };
    /* на телефоне и планшете карточки разной высоты — без автолистания,
       чтобы страница не прыгала под пальцем */
    const sync = () => {
      const run = inView && !hovered && !window.matchMedia("(max-width: 1180px)").matches;
      showcase.classList.toggle("is-playing", run);
      if (timer) window.clearInterval(timer);
      timer = run ? window.setInterval(next, delay) : null;
    };
    showcase.addEventListener("mouseenter", () => {
      hovered = true;
      sync();
    });
    showcase.addEventListener("mouseleave", () => {
      hovered = false;
      sync();
    });
    /* нажатие на мобильном — начинаем отсчёт заново с выбранного */
    tabs.forEach((tab) => tab.addEventListener("click", () => isMobile() && sync()));
    new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        sync();
      },
      { threshold: 0.4 }
    ).observe(showcase);
  });

  /* ── конструктор кампании ───────────────────────────── */
  const builderForm = $("[data-builder-form]");
  const builderResult = $("[data-builder-result]");

  if (builderForm && builderResult) {
    const CHANNELS = {
      outdoor: "Outdoor",
      dooh: "Digital / DOOH",
      radio: "Radio",
      tv: "TV",
      transit: "Transit",
      indoor: "Indoor",
      lift: "Реклама в лифтах",
      production: "Production",
    };

    /* Города, локации внутри города и количество поверхностей —
       демонстрационные: реальный инвентарь заказчик передаёт отдельно.
       Структура та, которая нужна по правке: несколько городов сразу
       и уточнение до районов и адресов внутри каждого. */
    const CITIES = [
      {
        id: "msk",
        name: "Москва",
        surfaces: 1240,
        spots: ["Центр", "Север", "Юго-Запад", "Восток", "Вдоль ТТК"],
      },
      {
        id: "spb",
        name: "Санкт-Петербург",
        surfaces: 860,
        spots: ["Центральный", "Приморский", "Московский", "Невский"],
      },
      { id: "krd", name: "Краснодар", surfaces: 410, spots: ["Центр", "ФМР", "ЗИП", "Музыкальный"] },
      {
        id: "rnd",
        name: "Ростов-на-Дону",
        surfaces: 380,
        spots: ["Центр", "Западный", "Северный", "Левенцовка"],
      },
      {
        id: "sci",
        name: "Сочи",
        surfaces: 240,
        spots: ["Центр", "Адлер", "Хоста", "Красная Поляна"],
      },
      {
        id: "vlg",
        name: "Волгоград",
        surfaces: 210,
        spots: ["Центр", "Дзержинский", "Красноармейский"],
      },
      { id: "vrn", name: "Воронеж", surfaces: 195, spots: ["Центр", "Северный", "Левый берег"] },
      { id: "stv", name: "Ставрополь", surfaces: 160, spots: ["Центр", "Юго-Запад", "Северо-Запад"] },
    ];

    // Виды рекламы: ключи совпадают с каналами медиамикса
    const FORMATS = [
      { id: "outdoor", name: "Наружная реклама", note: "щиты, суперсайты, ситиборды" },
      { id: "dooh", name: "Digital / DOOH", note: "экраны и медиафасады" },
      { id: "lift", name: "Реклама в лифтах", note: "стенды в жилых домах" },
      { id: "indoor", name: "Indoor", note: "ТЦ, бизнес-центры, фитнес" },
      { id: "radio", name: "Радио", note: "городские и сетевые станции" },
      { id: "tv", name: "ТВ", note: "региональные врезки" },
      { id: "transit", name: "Транспорт", note: "борта, салоны, метро" },
      { id: "production", name: "Production", note: "печать, монтаж, ролики" },
    ];

    // Поверхности по каналам — для списка точек на карте
    const SURFACES = {
      outdoor: ["Щит 3×6", "Суперсайт", "Ситиборд"],
      dooh: ["Медиафасад", "Цифровой экран"],
      lift: ["Стенды в лифтах, 40 домов", "Стенды в лифтах, 25 домов"],
      indoor: ["Стойка в ТЦ", "Экран в бизнес-центре"],
      radio: ["Эфир на городской станции"],
      tv: ["Региональная врезка"],
      transit: ["Борта автобусов", "Экран в метро"],
      production: ["Печать и монтаж"],
    };

    /* Масштаб кампании система выводит из выбора: уточнили локации внутри
       города — это район, один город — городская, несколько — мультигород,
       пять и больше — широкая география. */
    const SCOPE_BASE = {
      district: { lift: 42, indoor: 28, dooh: 16, production: 10 },
      city: { outdoor: 34, radio: 22, dooh: 20, indoor: 14, production: 8 },
      cities: { outdoor: 30, dooh: 24, radio: 22, indoor: 12, production: 8 },
      russia: { outdoor: 26, tv: 22, radio: 20, dooh: 16, transit: 8, production: 8 },
    };

    // Поправка на тип бизнеса
    const BUSINESS_BONUS = {
      local: { lift: 16, indoor: 12, dooh: 4 },
      developer: { outdoor: 18, radio: 10, lift: 8 },
      network: { dooh: 12, indoor: 10, radio: 6 },
      fmcg: { tv: 16, outdoor: 12, radio: 8 },
      auto: { transit: 16, dooh: 10, radio: 6 },
      mall: { indoor: 16, dooh: 10, radio: 4 },
    };

    // Поправка на период: короткий — быстрые каналы, длинный — постоянные
    const PERIOD_BONUS = {
      14: { dooh: 8, radio: 6 },
      30: {},
      45: { outdoor: 6, lift: 4 },
      60: { outdoor: 8, lift: 6 },
      90: { outdoor: 10, tv: 6, lift: 4 },
    };

    const SCOPE_REACH_K = { district: 2.2, city: 3.0, cities: 3.4, russia: 4.1 };

    const DESCRIPTIONS = {
      district:
        "Плотное покрытие выбранных локаций: контакт рядом с домом и точкой продаж, каждый день.",
      city: "Городская кампания: заметный охват плюс повторный контакт по дороге и в эфире.",
      cities: "Мультигород: один медиаплан, синхронный запуск и общий отчёт по всем городам.",
      russia: "Широкая география: единый план с адаптацией сообщения по регионам.",
    };

    const plural = (count, one, few, many) => {
      const mod10 = count % 10;
      const mod100 = count % 100;
      if (mod10 === 1 && mod100 !== 11) return `${count} ${one}`;
      if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return `${count} ${few}`;
      return `${count} ${many}`;
    };

    /* ── состояние выбора ────────────────────────────────
       Города и локации живут в наборах, а не в <select>: выбор
       множественный и двухуровневый. Локация хранится как «город:район». */
    const picked = { cities: new Set(["msk"]), spots: new Set(), formats: new Set() };
    let autoMix = true;

    const cityById = (id) => CITIES.find((city) => city.id === id);
    const cityNames = () => [...picked.cities].map((id) => cityById(id).name);

    const scopeOf = () => {
      if (picked.spots.size) return "district";
      const count = picked.cities.size;
      if (count <= 1) return "city";
      if (count <= 4) return "cities";
      return "russia";
    };

    /* ── выпадашки: город и вид рекламы ─────────────────── */
    const pickers = $$("[data-picker]", builderForm);
    const closePickers = (except) =>
      pickers.forEach((picker) => {
        if (picker === except) return;
        $("[data-picker-pop]", picker).hidden = true;
        $("[data-picker-toggle]", picker).setAttribute("aria-expanded", "false");
      });

    pickers.forEach((picker) => {
      const toggle = $("[data-picker-toggle]", picker);
      const pop = $("[data-picker-pop]", picker);
      toggle.addEventListener("click", () => {
        const open = pop.hidden;
        closePickers(picker);
        pop.hidden = !open;
        toggle.setAttribute("aria-expanded", String(open));
        // на телефоне подсказка о карте стоит ровно там, где разворачивается
        // список: просим её убраться. Через событие, а не нажатие крестика —
        // синтетический клик всплыл бы до документа и тут же закрыл выпадашку.
        if (open) document.dispatchEvent(new CustomEvent("nudge:hide"));
      });
      $$("[data-picker-close]", picker).forEach((button) =>
        button.addEventListener("click", () => {
          pop.hidden = true;
          toggle.setAttribute("aria-expanded", "false");
        })
      );
    });

    document.addEventListener("click", (event) => {
      if (!event.target.closest("[data-picker]")) closePickers(null);
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closePickers(null);
    });

    /* ── список городов с локациями ─────────────────────── */
    const citiesList = $("[data-cities-list]", builderForm);
    const citiesHint = $('[data-picker="cities"] .picker-hint', builderForm);
    const citiesHintText = citiesHint.textContent.trim();

    citiesList.innerHTML = CITIES.map(
      (city) => `
        <div class="picker-city" data-city="${city.id}">
          <label class="picker-row">
            <input type="checkbox" data-city-check value="${city.id}" />
            <span class="picker-name">${city.name}</span>
            <span class="picker-meta">${city.surfaces} пов.</span>
          </label>
          <div class="picker-spots" hidden>
            ${city.spots
              .map(
                (spot) => `
              <label class="picker-chip">
                <input type="checkbox" data-spot-check value="${city.id}:${spot}" />
                <span>${spot}</span>
              </label>`
              )
              .join("")}
          </div>
        </div>`
    ).join("");

    const syncCities = () => {
      $$("[data-city-check]", citiesList).forEach((input) => {
        const on = picked.cities.has(input.value);
        input.checked = on;
        $(".picker-spots", input.closest(".picker-city")).hidden = !on;
      });
      $$("[data-spot-check]", citiesList).forEach((input) => {
        input.checked = picked.spots.has(input.value);
      });
    };

    /* ── список видов рекламы ───────────────────────────── */
    const formatsList = $("[data-formats-list]", builderForm);
    const autoInput = $("[data-formats-auto]", builderForm);

    formatsList.innerHTML = FORMATS.map(
      (format) => `
        <label class="picker-row picker-row--format">
          <input type="checkbox" data-format-check value="${format.id}" />
          <span class="picker-name">${format.name}<i>${format.note}</i></span>
        </label>`
    ).join("");

    const syncFormats = () => {
      autoInput.checked = autoMix;
      formatsList.classList.toggle("is-muted", autoMix);
      $$("[data-format-check]", formatsList).forEach((input) => {
        input.checked = picked.formats.has(input.value);
      });
    };

    /* ── подписи на кнопках и в сводке ──────────────────── */
    const businessLabel = () =>
      $('[name="business"]', builderForm).selectedOptions[0].textContent.trim();
    const periodValue = () => Number($('[name="period"]', builderForm).value);
    const periodLabel = () =>
      $('[name="period"]', builderForm).selectedOptions[0].textContent.trim();
    const budgetValue = () => Number($('[name="budget"]', builderForm).value);

    const geoLabel = () => {
      const names = cityNames();
      if (!names.length) return "Город не выбран";
      let text =
        names.length <= 2
          ? names.join(", ")
          : `${names[0]} и ещё ${plural(names.length - 1, "город", "города", "городов")}`;
      if (picked.spots.size) {
        text += ` · ${plural(picked.spots.size, "локация", "локации", "локаций")}`;
      }
      return text;
    };

    const formatsLabel = () => {
      if (autoMix || !picked.formats.size) return "Медиамикс от системы";
      const names = [...picked.formats].map(
        (id) => FORMATS.find((format) => format.id === id).name
      );
      return names.length <= 2 ? names.join(", ") : `${names[0]} и ещё ${names.length - 1}`;
    };

    const updateLabels = () => {
      const names = cityNames();
      let cityText = "Выберите город";
      if (names.length === 1) cityText = names[0];
      if (names.length > 1) cityText = `${names[0]} +${names.length - 1}`;
      if (names.length && picked.spots.size) cityText += ` · ${picked.spots.size} лок.`;
      $('[data-picker="cities"] [data-picker-label]', builderForm).textContent = cityText;

      let formatText = "Собрать медиамикс";
      if (!autoMix && picked.formats.size) {
        formatText =
          picked.formats.size === 1
            ? FORMATS.find((format) => format.id === [...picked.formats][0]).name
            : `Выбрано ${picked.formats.size}`;
      }
      $('[data-picker="formats"] [data-picker-label]', builderForm).textContent = formatText;
    };

    /* ── медиамикс ──────────────────────────────────────── */
    const addWeights = (target, source = {}) => {
      Object.entries(source).forEach(([key, value]) => {
        target[key] = (target[key] || 0) + value;
      });
      return target;
    };

    const normalize = (items) => {
      const sorted = [...items].sort((a, b) => b[1] - a[1]);
      const total = sorted.reduce((sum, [, value]) => sum + value, 0) || 1;
      const shares = sorted.map(([key, value]) => [key, Math.round((value / total) * 100)]);
      // добираем округление до ровных 100%
      const diff = 100 - shares.reduce((sum, [, share]) => sum + share, 0);
      if (shares.length) shares[0][1] += diff;
      return shares;
    };

    const buildMix = ({ business, scope, period, budget }) => {
      const weights = addWeights({}, SCOPE_BASE[scope]);
      addWeights(weights, BUSINESS_BONUS[business]);
      addWeights(weights, PERIOD_BONUS[period]);

      // Виды рекламы выбраны руками: система ничего не добавляет сверху,
      // только расставляет доли внутри отмеченных каналов.
      if (!autoMix && picked.formats.size) {
        return normalize([...picked.formats].map((key) => [key, Math.max(weights[key] || 0, 10)]));
      }

      // Бюджет: ТВ и большая наружка не имеют смысла на малых суммах
      if (budget < 400000) {
        delete weights.tv;
        weights.outdoor = (weights.outdoor || 0) * 0.5;
        weights.lift = (weights.lift || 0) + 8;
      }
      if (budget >= 2000000) {
        weights.tv = (weights.tv || 0) + 10;
        weights.production = (weights.production || 0) + 4;
      }

      const items = Object.entries(weights)
        .filter(([, value]) => value > 0)
        .sort((a, b) => b[1] - a[1])
        .slice(0, budget < 400000 ? 3 : 4);

      return normalize(items);
    };

    const reachFor = (budget, scope, period) => {
      // период тянет охват мягко: 30 дней — точка отсчёта
      const contacts = budget * SCOPE_REACH_K[scope] * (0.55 + (0.45 * period) / 30);
      if (contacts >= 1000000) {
        return `${(contacts / 1000000).toFixed(1).replace(".", ",")} млн`;
      }
      return `${Math.round(contacts / 1000)} тыс.`;
    };

    let lastMix = [];

    const renderResult = () => {
      const params = {
        business: $('[name="business"]', builderForm).value,
        scope: scopeOf(),
        period: periodValue(),
        budget: budgetValue(),
      };

      const mix = buildMix(params);
      lastMix = mix;

      $("[data-result-title]").textContent = mix
        .slice(0, 3)
        .map(([key]) => CHANNELS[key])
        .join(" + ");
      $("[data-result-desc]").textContent = DESCRIPTIONS[params.scope];

      // один тон на канал: им же красятся полоса, сектор кольца и метка кадра
      const TONES = ["var(--ink)", "var(--tone-1)", "var(--tone-2)", "var(--tone-3)"];
      const tone = (index) => TONES[index % TONES.length];

      $("[data-result-mix]").innerHTML = mix
        .map(
          ([key, share], index) => `
            <li class="mix-item" style="--c:${tone(index)}">
              <b>${CHANNELS[key]}</b>
              <span class="mix-bar"><i style="--w:${share}%"></i></span>
              <span class="mix-share">${share}%</span>
            </li>`
        )
        .join("");

      $("[data-result-visuals]").innerHTML = mix
        .map(
          ([key, share], index) => `
            <figure class="result-shot" style="--c:${tone(index)}">
              <div class="photo-slot" data-photo-label="Фото · ${CHANNELS[key]}"></div>
              <figcaption><b>${CHANNELS[key]}</b><span>${share}%</span></figcaption>
            </figure>`
        )
        .join("");

      let angle = 0;
      const stops = mix.map(([, share], index) => {
        const from = angle;
        angle += share * 3.6;
        return `${tone(index)} ${from}deg ${angle}deg`;
      });
      $("[data-result-donut]").style.setProperty("--donut", `conic-gradient(${stops.join(", ")})`);
      $("[data-result-count]").textContent = mix.length;

      $("[data-result-budget]").textContent = money(params.budget);
      $("[data-result-period]").textContent = periodLabel();
      $("[data-result-geo]").textContent = geoLabel();
      $("[data-result-reach]").textContent = reachFor(params.budget, params.scope, params.period);
    };

    const budgetInput = $('input[name="budget"]', builderForm);
    const budgetOutput = $("[data-budget-output]", builderForm);
    budgetInput?.addEventListener("input", () => {
      budgetOutput.textContent = money(Number(budgetInput.value));
    });

    // Результат — только после контакта, но сразу, без ожидания менеджера.
    // Контакт спрашиваем один раз: дальше параметры можно менять свободно.
    const gate = $("[data-builder-gate]");
    const gateStatus = $("[data-gate-status]", gate);
    const gateSummary = $("[data-gate-summary]", gate);
    let lead = null;

    const scrollTo = (element, block = "nearest") =>
      element.scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth", block });

    const renderSummary = () => {
      gateSummary.innerHTML = [
        businessLabel(),
        geoLabel(),
        periodLabel(),
        money(budgetValue()),
        formatsLabel(),
      ]
        .map((item) => `<li>${item}</li>`)
        .join("");
    };

    // Пока результат или шаг контакта открыт — они пересчитываются на лету
    const syncLive = () => {
      updateLabels();
      if (!builderResult.hidden) renderResult();
      if (!gate.hidden) renderSummary();
    };

    citiesList.addEventListener("change", (event) => {
      const cityCheck = event.target.closest("[data-city-check]");
      if (cityCheck) {
        if (cityCheck.checked) {
          picked.cities.add(cityCheck.value);
        } else {
          picked.cities.delete(cityCheck.value);
          // локации без города не живут
          [...picked.spots]
            .filter((spot) => spot.startsWith(`${cityCheck.value}:`))
            .forEach((spot) => picked.spots.delete(spot));
        }
      }
      const spotCheck = event.target.closest("[data-spot-check]");
      if (spotCheck) {
        if (spotCheck.checked) picked.spots.add(spotCheck.value);
        else picked.spots.delete(spotCheck.value);
      }
      if (picked.cities.size) {
        citiesHint.textContent = citiesHintText;
        citiesHint.classList.remove("is-warning");
      }
      syncCities();
      syncLive();
    });

    $("[data-cities-reset]", builderForm)?.addEventListener("click", () => {
      picked.cities = new Set(["msk"]);
      picked.spots.clear();
      citiesHint.textContent = citiesHintText;
      citiesHint.classList.remove("is-warning");
      syncCities();
      syncLive();
    });

    formatsList.addEventListener("change", (event) => {
      const check = event.target.closest("[data-format-check]");
      if (!check) return;
      if (check.checked) picked.formats.add(check.value);
      else picked.formats.delete(check.value);
      // отметили канал руками — автоподбор выключается сам
      autoMix = picked.formats.size === 0;
      syncFormats();
      syncLive();
    });

    autoInput.addEventListener("change", () => {
      autoMix = autoInput.checked;
      if (autoMix) picked.formats.clear();
      syncFormats();
      syncLive();
    });

    $("[data-formats-reset]", builderForm)?.addEventListener("click", () => {
      picked.formats.clear();
      autoMix = true;
      syncFormats();
      syncLive();
    });

    const openResult = () => {
      renderResult();
      $("[data-result-lead]").textContent = lead.contact;
      builderResult.hidden = false;
      scrollTo(builderResult);
    };

    builderForm.addEventListener("submit", (event) => {
      event.preventDefault();

      // без города считать нечего: открываем выпадашку и говорим об этом
      if (!picked.cities.size) {
        const picker = $('[data-picker="cities"]', builderForm);
        closePickers(picker);
        $("[data-picker-pop]", picker).hidden = false;
        $("[data-picker-toggle]", picker).setAttribute("aria-expanded", "true");
        citiesHint.textContent = "Выберите хотя бы один город.";
        citiesHint.classList.add("is-warning");
        scrollTo(picker, "center");
        return;
      }

      if (lead) {
        openResult();
        return;
      }
      renderSummary();
      builderResult.hidden = true;
      gate.hidden = false;
      scrollTo(gate);
      $('input[name="name"]', gate).focus({ preventScroll: true });
    });

    gate.addEventListener("submit", (event) => {
      event.preventDefault();
      const name = $('input[name="name"]', gate);
      const contact = $('input[name="contact"]', gate);
      // телефон — хотя бы 10 цифр, Telegram — @ и ник
      const value = contact.value.trim();
      const contactOk = value.replace(/\D/g, "").length >= 10 || /^@\w{4,}$/.test(value);
      name.classList.toggle("is-invalid", !name.value.trim());
      contact.classList.toggle("is-invalid", !contactOk);

      if (!name.value.trim()) {
        gateStatus.textContent = "Как к вам обращаться?";
        name.focus();
        return;
      }
      if (!contactOk) {
        gateStatus.textContent = "Укажите телефон (10+ цифр) или ник в Telegram через @.";
        contact.focus();
        return;
      }
      if (!consentOk(gate)) {
        gateStatus.textContent = CONSENT_MSG;
        return;
      }

      lead = { name: name.value.trim(), contact: value };
      gateStatus.textContent = "";
      gate.hidden = true;
      openResult();
    });

    $("[data-gate-close]")?.addEventListener("click", () => {
      gate.hidden = true;
      scrollTo(builderForm, "center");
    });

    $$("[data-builder-input]", builderForm).forEach((input) =>
      input.addEventListener("change", syncLive)
    );

    $("[data-result-close]")?.addEventListener("click", () => {
      builderResult.hidden = true;
      scrollTo(builderForm, "center");
    });

    /* ── карта размещений из результата ──────────────────
       Заказчик: из медиаплана нужно сразу попадать на карту, где дальше
       выбирается точка и идёт бронирование. Панель выезжает справа,
       страница под ней остаётся на месте. */
    const mapDrawer = $("[data-map-drawer]");
    if (mapDrawer) {
      const mapStatus = $("[data-map-status]", mapDrawer);
      const mapPoints = $("[data-map-points]", mapDrawer);

      const buildPoints = () => {
        // точки раскладываются по выбранным локациям, а если локации
        // не уточняли — по городам; поверхность берётся из медиамикса
        const places = [];
        [...picked.cities].forEach((id) => {
          const city = cityById(id);
          const spots = [...picked.spots]
            .filter((spot) => spot.startsWith(`${id}:`))
            .map((spot) => spot.split(":")[1]);
          if (spots.length) spots.forEach((spot) => places.push(`${city.name} · ${spot}`));
          else places.push(city.name);
        });
        if (!places.length) places.push("Город не выбран");

        // по одной поверхности на пару «локация + канал», города чередуются,
        // чтобы в коротком списке не было повторов и перекоса в один город
        const channels = lastMix.length ? lastMix.map(([key]) => key) : ["outdoor"];
        const depth = Math.max(...channels.map((key) => (SURFACES[key] || []).length || 1));
        const points = [];
        for (let level = 0; level < depth; level += 1) {
          places.forEach((place) => {
            channels.forEach((key) => {
              const list = SURFACES[key] || ["Поверхность"];
              if (level >= list.length || points.length >= 6) return;
              points.push({ place, surface: list[level], channel: CHANNELS[key] });
            });
          });
        }
        return points;
      };

      const openMap = () => {
        $("[data-map-scope]", mapDrawer).textContent = `${geoLabel()} · ${periodLabel()} · ${money(
          budgetValue()
        )}`;
        mapPoints.innerHTML = buildPoints()
          .map(
            (point) => `
              <li>
                <div>
                  <b>${point.surface}</b>
                  <span>${point.place} · ${point.channel}</span>
                </div>
                <button type="button" data-map-pick>Выбрать</button>
              </li>`
          )
          .join("");
        mapStatus.textContent = "";
        mapDrawer.hidden = false;
        // перерисовка кадра, иначе переход от hidden срабатывает мгновенно;
        // таймер — страховка для вкладки, которая в этот момент не рисует
        window.requestAnimationFrame(() => mapDrawer.classList.add("is-open"));
        window.setTimeout(() => mapDrawer.classList.add("is-open"), 60);
      };

      const closeMap = () => {
        mapDrawer.classList.remove("is-open");
        window.setTimeout(() => {
          mapDrawer.hidden = true;
        }, 320);
      };

      $("[data-result-map]")?.addEventListener("click", openMap);
      $$("[data-map-close]", mapDrawer).forEach((button) =>
        button.addEventListener("click", closeMap)
      );
      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && !mapDrawer.hidden) closeMap();
      });

      mapPoints.addEventListener("click", (event) => {
        const button = event.target.closest("[data-map-pick]");
        if (!button) return;
        button.closest("li").classList.add("is-picked");
        button.textContent = "В заявке";
        button.disabled = true;
        mapStatus.textContent = "";
      });
    }

    // Подробный разбор — по желанию: параметры и контакт уже есть,
    // переспрашивать ничего не нужно
    const reviewButton = $("[data-result-review]");
    reviewButton?.addEventListener("click", () => {
      const title = $("[data-result-title]").textContent;
      $("[data-result-review-status]").textContent = `Передали «${title}» менеджеру вместе с параметрами — он свяжется по контакту ${lead.contact}.`;
      reviewButton.disabled = true;
    });

    syncCities();
    syncFormats();
    updateLabels();
  }

  /* ── рекламные решения: смена визуала ───────────────── */
  const solutionList = $("[data-solution-list]");
  if (solutionList) {
    const buttons = $$("button", solutionList);
    const canvas = $("[data-preview-canvas]");
    const indexLabel = $("[data-preview-index]");
    const titleLabel = $("[data-preview-title]");
    const descLabel = $("[data-preview-desc]");

    const activate = (button) => {
      buttons.forEach((item) => {
        const active = item === button;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-expanded", String(active));
      });
      canvas.dataset.kind = button.dataset.solution;
      indexLabel.textContent = `${String(buttons.indexOf(button) + 1).padStart(2, "0")} / ${String(
        buttons.length
      ).padStart(2, "0")}`;
      titleLabel.textContent = button.dataset.title;
      descLabel.textContent = button.dataset.desc;
    };

    buttons.forEach((button) => {
      button.addEventListener("mouseenter", () => {
        if (!isMobile()) activate(button);
      });
      button.addEventListener("focus", () => {
        if (!isMobile()) activate(button);
      });
      button.addEventListener("click", () => {
        // на мобильном повторное нажатие сворачивает описание
        if (isMobile() && button.classList.contains("is-active")) {
          button.classList.remove("is-active");
          button.setAttribute("aria-expanded", "false");
          return;
        }
        activate(button);
      });
    });
  }


  /* ── презентация ────────────────────────────────────── */
  $("[data-presentation]")?.addEventListener("click", () => {
    $("[data-presentation-status]").textContent =
      "Оставьте контакт в форме ниже — пришлём презентацию.";
    $("#contact")?.scrollIntoView({
      behavior: reduceMotion.matches ? "auto" : "smooth",
      block: "start",
    });
  });

  /* ── финальная форма ────────────────────────────────── */
  const contactForm = $("[data-contact-form]");
  contactForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    const status = $("[data-form-status]", contactForm);
    const required = $$("input[required]", contactForm);
    const empty = required.filter((input) => !input.value.trim());

    required.forEach((input) => input.classList.toggle("is-invalid", !input.value.trim()));

    if (empty.length) {
      status.textContent = "Заполните имя и контакт — так мы сможем ответить.";
      empty[0].focus();
      return;
    }
    if (!consentOk(contactForm)) {
      status.textContent = CONSENT_MSG;
      return;
    }

    status.textContent = "Спасибо! Заявка принята — свяжемся с вами в ближайшее время.";
    contactForm.reset();
  });

  /* ── попап «Стать партнёром» — своя форма, без перехода на страницу ── */
  const partnerModal = $("[data-partner-modal]");
  if (partnerModal) {
    const partnerForm = $("[data-partner-form]", partnerModal);
    const partnerStatus = $("[data-partner-status]", partnerModal);
    let lastFocused = null;

    const openPartnerModal = () => {
      lastFocused = document.activeElement;
      partnerModal.hidden = false;
      document.body.classList.add("modal-open");
      // синхронный reflow — чтобы переход по opacity сработал сразу,
      // не полагаясь на requestAnimationFrame
      void partnerModal.offsetHeight;
      partnerModal.classList.add("is-visible");
      $('input[name="name"]', partnerForm)?.focus();
    };

    const closePartnerModal = () => {
      partnerModal.classList.remove("is-visible");
      document.body.classList.remove("modal-open");
      window.setTimeout(() => {
        partnerModal.hidden = true;
      }, 200);
      lastFocused?.focus();
    };

    $$('[data-open-partner-modal]').forEach((trigger) =>
      trigger.addEventListener("click", (event) => {
        event.preventDefault();
        openPartnerModal();
      })
    );
    $$("[data-partner-close]", partnerModal).forEach((btn) =>
      btn.addEventListener("click", closePartnerModal)
    );
    partnerModal.addEventListener("click", (event) => {
      if (event.target === partnerModal) closePartnerModal();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !partnerModal.hidden) closePartnerModal();
    });

    partnerForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const required = $$("input[required]", partnerForm);
      const empty = required.filter((input) => !input.value.trim());
      required.forEach((input) => input.classList.toggle("is-invalid", !input.value.trim()));

      if (empty.length) {
        partnerStatus.textContent = "Заполните имя и контакт — так мы сможем ответить.";
        empty[0].focus();
        return;
      }
      if (!consentOk(partnerForm)) {
        partnerStatus.textContent = CONSENT_MSG;
        return;
      }

      partnerStatus.textContent =
        "Заявка принята — менеджер свяжется с вами, чтобы подключить инвентарь.";
      partnerForm.reset();
    });
  }

  /* ── попап акции «Подробнее» ────────────────────────────
     Один диалог на все акции: карточка передаёт свой id, скрипт
     подставляет условия, локацию, подпись к фото и обе цены.
     Содержимое демонстрационное — реальные условия и прайс
     заказчик передаёт отдельно. */
  const PROMOS = {
    hotels: {
      tag: "Спецразмещение",
      title: "Реклама в отелях 5 звёзд",
      lead: "Контакт с платёжеспособной аудиторией в точках спокойного внимания.",
      terms: [
        "Пакет на 3 месяца: сентябрь — ноябрь, оплата помесячно.",
        "12 отелей: лифтовые холлы, лобби и зоны ресепшена.",
        "Дизайн макета и печать — за наш счёт при брони до конца месяца.",
      ],
      place: "Москва · Тверская, Пресня, Арбат, Сити",
      map: "Здесь будет карта отелей с точками размещения",
      photo: "Фото: стенд в лобби отеля",
      old: "420 000 ₽",
      now: "310 000 ₽",
      unit: "за месяц, все 12 отелей",
    },
    stadium: {
      tag: "Событийная реклама",
      title: "Бренд на стадионе",
      lead: "Размещение в событиях с высокой эмоциональной вовлечённостью.",
      terms: [
        "Сезон 26/27: 18 домашних матчей.",
        "Статичные борта по периметру поля плюс экран в перерыве.",
        "90 секунд бренда в каждом матче, ролик делаем мы.",
      ],
      place: "ЮФО · Краснодар, Ростов-на-Дону, Сочи",
      map: "Здесь будет карта стадионов",
      photo: "Фото: борт у кромки поля",
      old: "1 250 000 ₽",
      now: "890 000 ₽",
      unit: "за сезон, три стадиона",
    },
    launch: {
      tag: "Для девелоперов",
      title: "Пакет на старт продаж",
      lead: "Наружная у объекта, лифты в радиусе и радио на весь город.",
      terms: [
        "Минимальный срок — 2 месяца, старт в любую дату.",
        "4 щита 3×6 у объекта, 120 лифтов в радиусе 2 км, 3 радиостанции.",
        "Замена макета внутри периода — без доплаты.",
      ],
      place: "Краснодар · ФМР, ЗИП, Музыкальный",
      map: "Здесь будет карта поверхностей вокруг объекта",
      photo: "Фото: щит у строительной площадки",
      old: "760 000 ₽",
      now: "590 000 ₽",
      unit: "за 2 месяца, весь пакет",
    },
    boards: {
      tag: "Осенний тариф",
      title: "Осенний тариф на щиты 3×6",
      lead: "Скидка за длительный период при бронировании до конца месяца.",
      terms: [
        "−15% к прайсу при периоде от 3 месяцев.",
        "Стороны А и Б на выбор, приоритетные адреса — по наличию.",
        "Печать и монтаж включены, дальше — только аренда.",
      ],
      place: "Москва и область · вдоль ТТК, Ленинградское и Каширское шоссе",
      map: "Здесь будет карта щитов с точками размещения",
      photo: "Фото: щит 3×6 на трассе",
      old: "78 000 ₽",
      now: "66 300 ₽",
      unit: "за щит в месяц",
    },
    federal: {
      tag: "Федеральный пакет",
      title: "Одна кампания — вся страна",
      lead: "Единый медиаплан, один договор и управляемый запуск по регионам.",
      terms: [
        "Регионы включаются волнами — платите за те, что уже в эфире.",
        "8 городов присутствия, 12 400 поверхностей в общем пуле.",
        "Отчёт с фотофиксацией по каждому городу раз в две недели.",
      ],
      place: "Россия · Москва, Петербург, Краснодар, Ростов, Сочи, Волгоград, Воронеж, Ставрополь",
      map: "Здесь будет карта присутствия по городам",
      photo: "Фото: сводка кампании по регионам",
      old: "4 800 000 ₽",
      now: "3 900 000 ₽",
      unit: "за волну, 8 городов",
    },
    lifts: {
      tag: "Indoor",
      title: "Лифты в жилых кварталах",
      lead: "Ежедневный контакт в замкнутом пространстве, без конкуренции за внимание.",
      terms: [
        "Минимальный объём — 100 подъездов, шаг 50.",
        "Формат А3 в рамах, замена макета раз в месяц.",
        "При брони от 3 месяцев четвёртый — в подарок.",
      ],
      place: "Санкт-Петербург · Приморский, Московский, Невский районы",
      map: "Здесь будет карта домов с лифтовыми стендами",
      photo: "Фото: стенд в кабине лифта",
      old: "240 000 ₽",
      now: "185 000 ₽",
      unit: "за месяц, 100 подъездов",
    },
    radio: {
      tag: "Радио",
      title: "Радио на утренний трафик",
      lead: "Пакет роликов в часы, когда город стоит в пробках.",
      terms: [
        "Минимальный период — 2 недели.",
        "40 выходов в неделю в окне 07:00 — 10:00.",
        "Производство ролика и голос диктора включены.",
      ],
      place: "Ростов-на-Дону · городские и сетевые станции",
      map: "Здесь будет карта покрытия станций",
      photo: "Фото: студия и эфирный пульт",
      old: "310 000 ₽",
      now: "248 000 ₽",
      unit: "за 2 недели, все выходы",
    },
    transit: {
      tag: "Транспорт",
      title: "Транзит: борта и салоны",
      lead: "Маршруты подбираются под район, где нужен охват, а не «по остаточному».",
      terms: [
        "Период от 1 месяца, маршруты согласуем до старта.",
        "30 бортов и 200 стикеров в салонах.",
        "Оклейка и снятие — за наш счёт.",
      ],
      place: "Воронеж · маршруты через центр и левый берег",
      map: "Здесь будет карта маршрутов",
      photo: "Фото: борт автобуса с макетом",
      old: "520 000 ₽",
      now: "415 000 ₽",
      unit: "за месяц, 30 бортов",
    },
  };

  const promoModal = $("[data-promo-modal]");
  if (promoModal) {
    const promoFields = {
      tag: $("[data-promo-tag]", promoModal),
      title: $("[data-promo-title]", promoModal),
      lead: $("[data-promo-lead]", promoModal),
      terms: $("[data-promo-terms]", promoModal),
      place: $("[data-promo-place]", promoModal),
      map: $("[data-promo-map]", promoModal),
      photo: $("[data-promo-photo]", promoModal),
      old: $("[data-promo-old]", promoModal),
      now: $("[data-promo-new]", promoModal),
      unit: $("[data-promo-unit]", promoModal),
    };
    const promoClose = $("[data-promo-close]", promoModal);
    let promoLastFocused = null;

    const fillPromo = (promo) => {
      promoFields.tag.textContent = promo.tag;
      promoFields.title.textContent = promo.title;
      promoFields.lead.textContent = promo.lead;
      promoFields.place.textContent = promo.place;
      promoFields.map.textContent = promo.map;
      promoFields.photo.setAttribute("data-photo-label", promo.photo);
      promoFields.old.textContent = promo.old;
      promoFields.now.textContent = promo.now;
      promoFields.unit.textContent = promo.unit;

      promoFields.terms.replaceChildren(
        ...promo.terms.map((text) => {
          const item = document.createElement("li");
          item.textContent = text;
          return item;
        })
      );
    };

    const openPromoModal = (id) => {
      const promo = PROMOS[id];
      if (!promo) return;
      promoLastFocused = document.activeElement;
      fillPromo(promo);
      promoModal.hidden = false;
      document.body.classList.add("modal-open");
      // тот же приём, что и в попапе партнёра: синхронный reflow,
      // иначе переход по opacity не успевает включиться
      void promoModal.offsetHeight;
      promoModal.classList.add("is-visible");
      promoClose?.focus();
    };

    const closePromoModal = () => {
      promoModal.classList.remove("is-visible");
      document.body.classList.remove("modal-open");
      window.setTimeout(() => {
        promoModal.hidden = true;
      }, 200);
      promoLastFocused?.focus();
    };

    $$("[data-promo-open]").forEach((trigger) =>
      trigger.addEventListener("click", () => openPromoModal(trigger.dataset.promoOpen))
    );
    promoClose?.addEventListener("click", closePromoModal);
    promoModal.addEventListener("click", (event) => {
      if (event.target === promoModal) closePromoModal();
    });
    // кнопка «Забронировать» ведёт к форме — попап при этом закрывается
    $("[data-promo-cta]", promoModal)?.addEventListener("click", closePromoModal);
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !promoModal.hidden) closePromoModal();
    });
  }

  /* ── «напоминашка» о карте присутствия ──────────────────
     Появляется сразу после первого экрана, остаётся видимой
     вплоть до блока карты (#geo) и снова появляется при
     прокрутке обратно вверх к началу сайта. */
  const nudge = $("[data-nudge]");
  const heroSection = $(".hero");
  const geoSection = $("#geo");
  if (nudge && geoSection) {
    let dismissed = false;
    let visibleWant = false;
    let hideTimer = null;
    let rafId = null;

    const setNudgeVisible = (show) => {
      if (visibleWant === show && (show ? nudge.classList.contains("is-shown") && !nudge.hidden : nudge.hidden)) {
        return;
      }
      visibleWant = show;
      if (hideTimer) {
        window.clearTimeout(hideTimer);
        hideTimer = null;
      }
      if (show) {
        if (nudge.hidden) {
          nudge.hidden = false;
          window.requestAnimationFrame(() =>
            window.requestAnimationFrame(() => {
              if (visibleWant) nudge.classList.add("is-shown");
            })
          );
        } else {
          nudge.classList.add("is-shown");
        }
      } else {
        nudge.classList.remove("is-shown");
        hideTimer = window.setTimeout(() => {
          hideTimer = null;
          if (!visibleWant) nudge.hidden = true;
        }, 440);
      }
    };

    const syncNudgeBottomOffset = () => {
      const vh = window.innerHeight || 800;
      const vw = window.innerWidth || 1440;
      const nudgeRightZoneLeft = vw - 310;
      let offset = 0;
      $$(".dz-fontpick, [data-cookie]").forEach((bar) => {
        if (!bar || bar.hidden) return;
        const cs = window.getComputedStyle(bar);
        if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0) return;
        const r = bar.getBoundingClientRect();
        if (r.height < 4 || r.right < nudgeRightZoneLeft) return;
        const topFromBottom = Math.max(0, vh - r.top);
        if (topFromBottom > offset) offset = topFromBottom;
      });
      nudge.style.setProperty("--nudge-bottom", offset > 0 ? `${Math.round(offset)}px` : "0px");
    };

    const updateNudge = () => {
      rafId = null;
      if (dismissed) {
        setNudgeVisible(false);
        return;
      }
      // на телефоне не перекрываем раскрытую выпадашку конструктора
      const mobilePickerOpen = isMobile() && Boolean($("[data-picker-pop]:not([hidden])"));
      if (mobilePickerOpen) {
        setNudgeVisible(false);
        return;
      }
      syncNudgeBottomOffset();
      const vh = window.innerHeight || 800;
      const heroRect = heroSection ? heroSection.getBoundingClientRect() : null;
      const geoRect = geoSection.getBoundingClientRect();
      // Появляется сразу после первого экрана, скрывается только на самом блоке карты
      // и снова появляется ниже карты (со стрелкой вверх к карте) и при прокрутке обратно вверх
      const pastHero = heroRect ? heroRect.bottom <= vh * 0.35 : window.scrollY > vh * 0.6;
      const geoInView = geoRect.top < vh * 0.8 && geoRect.bottom > vh * 0.15;
      const belowMap = geoRect.bottom <= vh * 0.15;
      nudge.classList.toggle("is-above", belowMap);
      setNudgeVisible(pastHero && !geoInView);
    };

    const scheduleNudgeUpdate = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(updateNudge);
    };

    const closeBtn = $("[data-nudge-close]", nudge);
    if (closeBtn) {
      closeBtn.addEventListener("click", () => {
        dismissed = true;
        setNudgeVisible(false);
      });
    }

    // При переходе к карте плашка скроется сама, когда #geo попадёт в кадр,
    // а при уходе с карты вверх или вниз — снова появится
    const goBtn = $("[data-nudge-go]", nudge);
    if (goBtn) {
      goBtn.addEventListener("click", () => {
        window.setTimeout(scheduleNudgeUpdate, 60);
      });
    }

    // При открытии/закрытии выпадашки на мобильном пересчитываем видимость
    document.addEventListener("nudge:hide", scheduleNudgeUpdate);
    document.addEventListener("click", () => window.setTimeout(scheduleNudgeUpdate, 0));
    window.addEventListener("scroll", scheduleNudgeUpdate, { passive: true });
    window.addEventListener("resize", scheduleNudgeUpdate, { passive: true });
    window.addEventListener("load", scheduleNudgeUpdate);
    updateNudge();
  }

  /* ── появление блоков при скролле ───────────────────── */
  const revealTargets = $$(".reveal");
  if (reduceMotion.matches || !("IntersectionObserver" in window)) {
    revealTargets.forEach((element) => element.classList.add("is-visible"));
  } else {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );
    revealTargets.forEach((element) => observer.observe(element));

    // страховка: если наблюдатель почему-то не сработал — показываем всё
    window.setTimeout(() => {
      revealTargets
        .filter((element) => element.getBoundingClientRect().top < window.innerHeight)
        .forEach((element) => element.classList.add("is-visible"));
    }, 2500);
  }

  /* ── подгонка под выбранный шрифт заголовков ──────────
     Шрифты разной ширины: заголовок «Решений» держим в одну
     строку, только пока он влезает, а цифру результата кейса
     ужимаем по ширине колонки. Пересчёт — при смене шрифта
     (атрибут data-font на <html>), загрузке шрифтов и ресайзе. */
  const fitOneLine = () => {
    $$(".solutions .section-heading h2").forEach((h2) => {
      h2.classList.remove("is-wrapped");
      if (h2.scrollWidth > h2.clientWidth + 1) h2.classList.add("is-wrapped");
    });
  };
  const fitWidth = () => {
    const sideBySide = window.matchMedia("(min-width: 1181px)").matches;
    $$(".cases .show-result strong" + (sideBySide ? ", .platform .platform-role" : "")).forEach((el) => {
      el.style.fontSize = "";
      const panel = el.closest(".show-panel");
      const hidden = panel && !panel.classList.contains("is-shown");
      if (hidden) panel.style.visibility = "visible";
      let size = parseFloat(getComputedStyle(el).fontSize);
      while (el.scrollWidth > el.clientWidth + 1 && size > 16) {
        size -= 2;
        el.style.fontSize = `${size}px`;
      }
      if (hidden) panel.style.visibility = "";
    });
  };
  /* у сторон платформы кегль общий — по самому длинному названию */
  const evenRoles = () => {
    const roles = $$(".platform .platform-role");
    if (!window.matchMedia("(min-width: 1181px)").matches) {
      roles.forEach((el) => {
        el.style.fontSize = "";
      });
      return;
    }
    if (roles.length < 2) return;
    const min = Math.min(...roles.map((el) => parseFloat(getComputedStyle(el).fontSize)));
    roles.forEach((el) => {
      el.style.fontSize = `${min}px`;
    });
  };
  const fitAll = () => {
    fitOneLine();
    fitWidth();
    evenRoles();
  };
  let fitTimer = null;
  const fitSoon = () => {
    window.clearTimeout(fitTimer);
    fitTimer = window.setTimeout(fitAll, 120);
  };
  new MutationObserver(() => {
    if (document.fonts) document.fonts.ready.then(fitSoon);
    fitSoon();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-font"] });
  window.addEventListener("resize", fitSoon);
  if (document.fonts) document.fonts.ready.then(fitAll);
  fitAll();

  /* ── плашка о cookie ──────────────────────────────────
     Принять всё, только необходимые или выбрать категории.
     Выбор хранится в localStorage; без хранилища плашка просто
     показывается при каждом заходе. */
  const cookie = $("[data-cookie]");
  if (cookie) {
    const KEY = "adspace-cookie-consent";
    const prefs = $("[data-cookie-prefs]", cookie);
    const settingsBtn = $("[data-cookie-settings]", cookie);
    const saveBtn = $("[data-cookie-save]", cookie);
    const optional = $$('input[name]', prefs);

    const read = () => {
      try {
        return JSON.parse(localStorage.getItem(KEY));
      } catch {
        return null;
      }
    };
    const setPrefsOpen = (open) => {
      prefs.hidden = !open;
      saveBtn.hidden = !open;
      settingsBtn.hidden = open;
      settingsBtn.setAttribute("aria-expanded", String(open));
      cookie.classList.toggle("is-custom", open);
    };
    const show = () => {
      const saved = read();
      optional.forEach((box) => (box.checked = Boolean(saved?.[box.name])));
      setPrefsOpen(false);
      cookie.hidden = false;
    };
    const save = (choice) => {
      try {
        localStorage.setItem(KEY, JSON.stringify({ ...choice, date: new Date().toISOString() }));
      } catch {
        /* хранилище недоступно — выбор действует до перезагрузки */
      }
      cookie.hidden = true;
    };

    $("[data-cookie-accept]", cookie).addEventListener("click", () =>
      save({ analytics: true, marketing: true })
    );
    $("[data-cookie-necessary]", cookie).addEventListener("click", () =>
      save({ analytics: false, marketing: false })
    );
    settingsBtn.addEventListener("click", () => {
      setPrefsOpen(true);
      optional[0]?.focus();
    });
    saveBtn.addEventListener("click", () =>
      save(Object.fromEntries(optional.map((box) => [box.name, box.checked])))
    );
    $$("[data-cookie-open]").forEach((btn) => btn.addEventListener("click", show));

    if (!read()) show();
  }
})();
