/* =========================================================
   ADSPACE Group — эффекты блока «Акции / Афиша»
   (правки 29, 32, 33, 37, 39):
   Атрибут data-promofx на <html>:
     base   — базовая журнальная сетка (разворот по 4 акции)
     drum   — А · настоящий 3D горизонтальный барабан (8-гранный
              цилиндр во весь экран: соседние грани состыкованы
              край-в-край без зазоров, реалистичное затенение граней,
              прокрутка колесом, перетаскиванием, кликом по боковой
              грани, стрелками и нижней направляющей) (правка 33)
     cutout — Б · вырезка из газеты: 8 компактных карточек на одном
              экране, при наведении вылетают вперёд поверх остальных
              как газетные вырезки на ТВ (правка 39)
     fly    — В · вылет: карточки влетают по очереди
   ========================================================= */
(function () {
  function init() {
    var root = document.documentElement;
    var promos = document.querySelector(".promos");
    var wrap = document.querySelector("[data-pr-wrap]");
    var stage = document.querySelector("[data-pr-stage]");
    if (!promos || !wrap || !stage) return;

    var FX = ["base", "drum", "cutout", "fly"];
    var pages = Array.prototype.slice.call(promos.querySelectorAll("[data-cx-page]"));
    var cards = Array.prototype.slice.call(promos.querySelectorAll(".pr-card"));
    var flipLabel = promos.querySelector(".pr-flip > span");
    var flipLabelHtml = flipLabel ? flipLabel.innerHTML : "";
    var panel = document.querySelector("[data-fontpick]");
    var buttons = panel ? panel.querySelectorAll("[data-promofx-set]") : [];
    var pad = function (n) { return String(n).padStart(2, "0"); };

    pages.forEach(function (page) {
      page.querySelectorAll(".pr-card").forEach(function (card, i) {
        card.style.setProperty("--n", i);
      });
    });

    // краткие условия и спеццена для граней 3D-барабана (совпадают с попапом «Подробнее» в script.js)
    var DRUM_OFFERS = {
      hotels: { now: "310 000 ₽", old: "420 000 ₽", unit: "за месяц · 12 отелей 5★" },
      stadium: { now: "890 000 ₽", old: "1 250 000 ₽", unit: "за сезон · 3 стадиона ЮФО" },
      launch: { now: "590 000 ₽", old: "760 000 ₽", unit: "за 2 мес. · щиты + лифты + радио" },
      boards: { now: "66 300 ₽", old: "78 000 ₽", unit: "за щит 3×6 / мес. · печать и монтаж" },
      federal: { now: "3 900 000 ₽", old: "4 800 000 ₽", unit: "за волну · 8 городов России" },
      lifts: { now: "185 000 ₽", old: "240 000 ₽", unit: "за месяц · 100 подъездов А3" },
      radio: { now: "248 000 ₽", old: "310 000 ₽", unit: "за 2 недели · 40 выходов/нед." },
      transit: { now: "415 000 ₽", old: "520 000 ₽", unit: "за месяц · 30 бортов и салоны" },
    };

    // индекс карточки + слой объёмного цилиндрического затенения грани + номер + плашка цены
    cards.forEach(function (card, idx) {
      card.dataset.prIdx = String(idx);
      card.dataset.prNum = pad(idx + 1);
      var col4 = idx % 4;
      card.dataset.cutoutEdge = col4 === 0 ? "left" : col4 === 3 ? "right" : "mid";
      if (!card.querySelector(".pr-drum-shade")) {
        var shade = document.createElement("span");
        shade.className = "pr-drum-shade";
        shade.setAttribute("aria-hidden", "true");
        card.appendChild(shade);
      }
      var body = card.querySelector(".pr-body");
      if (body && !body.querySelector(".pr-drum-idx")) {
        var badge = document.createElement("span");
        badge.className = "pr-drum-idx";
        badge.setAttribute("aria-hidden", "true");
        badge.innerHTML = "<b>" + pad(idx + 1) + "</b> / " + pad(cards.length);
        body.insertBefore(badge, body.firstChild);
      }
      var openBtn = card.querySelector("[data-promo-open]");
      var pid = openBtn && openBtn.dataset.promoOpen;
      var offer = pid && DRUM_OFFERS[pid];
      if (body && offer && !body.querySelector(".pr-drum-price")) {
        var priceEl = document.createElement("div");
        priceEl.className = "pr-drum-price";
        priceEl.innerHTML =
          '<div class="pr-drum-price-nums"><strong>' + offer.now + "</strong><s>" + offer.old + "</s></div>" +
          "<span>" + offer.unit + "</span>";
        var meta = body.querySelector(".pr-meta") || openBtn;
        body.insertBefore(priceEl, meta);
      }
    });

    function fx() {
      return root.getAttribute("data-promofx") || "base";
    }

    /* ── В · вылет ────────────────────────────────────────── */
    function replay(page) {
      if (fx() !== "fly" || !page || page.hidden) return;
      page.classList.remove("is-enter");
      void page.offsetWidth;
      page.classList.add("is-enter");
    }
    if ("MutationObserver" in window) {
      pages.forEach(function (page) {
        new MutationObserver(function () { if (!page.hidden) replay(page); })
          .observe(page, { attributes: true, attributeFilter: ["hidden"] });
      });
    }
    if ("IntersectionObserver" in window) {
      var seen = new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting) return;
        pages.forEach(replay);
      }, { threshold: 0.25 });
      seen.observe(stage);
    }

    /* ── Б · вырезка: окно «Подробнее» вылетает из карточки ── */
    document.addEventListener("click", function (e) {
      if (fx() !== "cutout") return;
      var btn = e.target.closest && e.target.closest("[data-promo-open]");
      if (!btn) return;
      var card = btn.closest(".pr-card");
      var modalPanel = document.querySelector(".promo-modal-panel");
      if (!card || !modalPanel || !modalPanel.animate) return;
      requestAnimationFrame(function () {
        var from = card.getBoundingClientRect();
        var to = modalPanel.getBoundingClientRect();
        var dx = from.left + from.width / 2 - (to.left + to.width / 2);
        var dy = from.top + from.height / 2 - (to.top + to.height / 2);
        var s = Math.min(from.width / to.width, from.height / to.height);
        modalPanel.animate(
          [
            { transform: "translate(" + dx + "px," + dy + "px) scale(" + s + ") rotate(-2.2deg)", opacity: 0.45 },
            { transform: "translate(0,0) scale(1.03) rotate(0.5deg)", opacity: 1, offset: 0.72 },
            { transform: "none", opacity: 1 },
          ],
          { duration: 640, easing: "cubic-bezier(0.18, 0.88, 0.24, 1.05)" }
        );
      });
    });

    /* ── А · НАСТОЯЩИЙ 3D ГОРИЗОНТАЛЬНЫЙ БАРАБАН (правка 33) ──
       8-гранный цилиндр вокруг вертикальной оси Y:
         STEP = 360 / N (= 45° для 8 акций)
         R = (W / 2) / tan(STEP / 2)
       Каждая грань физически стыкуется с соседней край-в-край (0 px зазора)
       и сгибается в 3D-перспективе с направленным цилиндрическим светом. */
    var N = cards.length;
    var STEP = 360 / N; // 45° для 8 граней
    var drumIndex = 0;
    var pos = 0;
    var target = 0;
    var running = false;
    var snapTimer = null;
    var last = Math.max(0, N - 1);

    // нижняя направляющая барабана
    var rail = stage.querySelector(".pr-drum-rail");
    if (!rail) {
      rail = document.createElement("div");
      rail.className = "pr-drum-rail";
      rail.setAttribute("aria-label", "Навигация по барабану акций");

      var dotsHtml = cards.map(function (c, i) {
        var h3 = c.querySelector("h3");
        var t = h3 ? h3.textContent.trim() : "Акция " + (i + 1);
        return (
          '<button type="button" class="pr-drum-dot" data-drum-jump="' + i + '" aria-label="' + t.replace(/"/g, "&quot;") + '" title="' + t.replace(/"/g, "&quot;") + '">' +
          "<i></i></button>"
        );
      }).join("");

      rail.innerHTML =
        '<div class="pr-drum-rail-inner">' +
          '<div class="pr-drum-meta">' +
            '<span class="pr-drum-count" data-drum-count><b>01</b> / ' + pad(N) + "</span>" +
            '<span class="pr-drum-title" data-drum-title></span>' +
          "</div>" +
          '<div class="pr-drum-dots">' + dotsHtml + "</div>" +
          '<div class="pr-drum-arrows">' +
            '<button type="button" class="pr-drum-btn" data-drum-prev aria-label="Повернуть барабан влево">←</button>' +
            '<button type="button" class="pr-drum-btn" data-drum-next aria-label="Повернуть барабан вправо">→</button>' +
          "</div>" +
        "</div>";
      stage.appendChild(rail);
    }

    var railCount = rail.querySelector("[data-drum-count]");
    var railTitle = rail.querySelector("[data-drum-title]");
    var railDots = Array.prototype.slice.call(rail.querySelectorAll("[data-drum-jump]"));
    var btnPrev = rail.querySelector("[data-drum-prev]");
    var btnNext = rail.querySelector("[data-drum-next]");

    function shortestDelta(fromPos, toIdx) {
      var cur = ((fromPos % N) + N) % N;
      var d = toIdx - cur;
      if (d > N / 2) d -= N;
      if (d < -N / 2) d += N;
      return d;
    }

    function spin() {
      running = false;
      if (fx() !== "drum") return;
      pos += (target - pos) * 0.14;
      if (Math.abs(target - pos) < 0.0012) pos = target;
      drawDrum();
      if (pos !== target) {
        running = true;
        requestAnimationFrame(spin);
      }
    }

    function go(next) {
      target = next;
      if (!running) {
        running = true;
        requestAnimationFrame(spin);
      }
    }

    function snapLater(delay) {
      clearTimeout(snapTimer);
      snapTimer = setTimeout(function () {
        go(Math.round(target));
      }, delay || 150);
    }

    // колесо мыши / трекпад
    var wheelSteps = 0;
    stage.addEventListener("wheel", function (e) {
      if (fx() !== "drum") return;
      var absX = Math.abs(e.deltaX);
      var absY = Math.abs(e.deltaY);
      var delta = absX > absY ? e.deltaX : e.deltaY;
      if (e.deltaMode === 1) delta *= 32;
      // при вертикальном колесе после прохода всех граней отдаём скролл странице
      if (absY >= absX) {
        var mod = ((Math.round(target) % N) + N) % N;
        if ((delta < 0 && mod === 0 && wheelSteps <= 0) || (delta > 0 && mod === last && wheelSteps >= last)) {
          return;
        }
        wheelSteps = Math.max(0, Math.min(last, wheelSteps + delta / 320));
      }
      e.preventDefault();
      go(target + delta / 320);
      snapLater(150);
    }, { passive: false });

    // физическое вращение барабана перетаскиванием мышью / свайпом пальцем
    var dragStartX = null;
    var dragStartY = null;
    var dragOrigin = 0;
    var dragMoved = false;
    var dragLocked = null;

    stage.addEventListener("pointerdown", function (e) {
      if (fx() !== "drum") return;
      if (e.target.closest && (e.target.closest("button") || e.target.closest("a") || e.target.closest(".pr-drum-rail"))) return;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      dragOrigin = target;
      dragMoved = false;
      dragLocked = null;
      stage.classList.add("is-dragging");
    });

    window.addEventListener("pointermove", function (e) {
      if (fx() !== "drum") return;
      var activeCard = cards[drumIndex];
      if (activeCard && dragStartX === null) {
        var r = activeCard.getBoundingClientRect();
        if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
          var rx = ((e.clientX - r.left) / r.width) * 100;
          var ry = ((e.clientY - r.top) / r.height) * 100;
          activeCard.style.setProperty("--mx", rx.toFixed(1) + "%");
          activeCard.style.setProperty("--my", ry.toFixed(1) + "%");
        }
      }
      if (dragStartX === null) return;
      var dx = e.clientX - dragStartX;
      var dy = e.clientY - dragStartY;
      if (!dragLocked && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
        dragLocked = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
      }
      if (dragLocked !== "x") return;
      dragMoved = true;
      var cardW = cards[0] ? cards[0].offsetWidth : 780;
      go(dragOrigin - dx / Math.max(260, cardW * 0.85));
    });

    window.addEventListener("pointerup", function () {
      if (dragStartX === null) return;
      dragStartX = null;
      dragStartY = null;
      stage.classList.remove("is-dragging");
      if (dragMoved) {
        go(Math.round(target));
        setTimeout(function () { dragMoved = false; }, 60);
      }
    });

    // клик по боковой грани поворачивает её в центр по кратчайшей дуге
    cards.forEach(function (card, i) {
      card.addEventListener("click", function (e) {
        if (fx() !== "drum") return;
        if (dragMoved) {
          e.preventDefault();
          e.stopPropagation();
          return;
        }
        var d = shortestDelta(pos, i);
        if (Math.abs(d) >= 0.35) {
          e.preventDefault();
          e.stopPropagation();
          go(Math.round(pos + d));
        }
      }, true);
    });

    railDots.forEach(function (dot) {
      dot.addEventListener("click", function () {
        var idx = Number(dot.dataset.drumJump);
        go(Math.round(pos + shortestDelta(pos, idx)));
      });
    });
    if (btnPrev) btnPrev.addEventListener("click", function () { go(Math.round(target) - 1); });
    if (btnNext) btnNext.addEventListener("click", function () { go(Math.round(target) + 1); });

    promos.addEventListener("click", function (e) {
      if (fx() !== "drum") return;
      var prev = e.target.closest && e.target.closest("[data-cx-prev]");
      var next = e.target.closest && e.target.closest("[data-cx-next]");
      if (!prev && !next) return;
      e.stopPropagation();
      go(Math.round(target) + (next ? 1 : -1));
    }, true);

    document.addEventListener("keydown", function (e) {
      if (fx() !== "drum") return;
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      var rect = promos.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > window.innerHeight) return;
      if (document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) return;
      go(Math.round(target) + (e.key === "ArrowRight" ? 1 : -1));
    });

    function drawDrum() {
      if (fx() !== "drum") return;
      var p = pos;
      var w = cards[0] ? cards[0].offsetWidth : 800;
      // точный радиус вписанного 8-гранника: грани стыкуются край-в-край без щелей!
      var halfRad = (STEP / 2) * (Math.PI / 180);
      var radius = (w / 2) / Math.tan(halfRad);
      // адаптивная перспектива пропорционально ширине грани: барабан
      // занимает весь экран и даёт выразительный 3D-изгиб на любой диагонали
      stage.style.perspective = Math.round(w * 1.78) + "px";

      cards.forEach(function (card, i) {
        var raw = ((i - p) % N + N) % N;
        var d = raw > N / 2 ? raw - N : raw;
        var ad = Math.abs(d);
        var deg = d * STEP;
        var visible = Math.abs(deg) < 98;

        if (!visible) {
          card.style.visibility = "hidden";
          card.style.pointerEvents = "none";
          card.classList.remove("is-drum-active", "is-drum-side", "is-drum-left", "is-drum-right");
          return;
        }

        card.style.visibility = "visible";
        card.style.transform =
          "translate(-50%, -50%) translateZ(" + (-radius).toFixed(2) + "px) rotateY(" + deg.toFixed(3) + "deg) translateZ(" + radius.toFixed(2) + "px)";

        // физическое цилиндрическое затенение грани по углу поворота от камеры
        var rad = Math.min(Math.PI / 2, Math.abs(deg) * Math.PI / 180);
        var shade = Math.sin(rad) * 0.44;
        var edgeShade = Math.min(0.62, Math.sin(rad) * 0.62);
        card.style.setProperty("--drum-shade", shade.toFixed(3));
        card.style.setProperty("--drum-shade-far", edgeShade.toFixed(3));
        card.style.setProperty("--drum-angle-dir", d >= 0 ? "90deg" : "270deg");

        // плавное угасание только на самом краю полуцилиндра (>72°),
        // чтобы соседние грани (-45° и +45°) были плотными, чёткими и без просветов
        var op = Math.abs(deg) <= 72 ? 1 : Math.max(0, 1 - (Math.abs(deg) - 72) / 26);
        card.style.opacity = op.toFixed(3);
        card.style.zIndex = String(100 - Math.round(ad * 24));
        card.style.pointerEvents = Math.abs(deg) < 76 ? "auto" : "none";

        card.classList.toggle("is-drum-active", ad < 0.35);
        card.classList.toggle("is-drum-side", ad >= 0.35 && Math.abs(deg) < 76);
        card.classList.toggle("is-drum-left", d < -0.15);
        card.classList.toggle("is-drum-right", d > 0.15);
      });

      drumIndex = ((Math.round(p) % N) + N) % N;
      var activeCard = cards[drumIndex];
      var h3 = activeCard && activeCard.querySelector("h3");
      var activeTitle = h3 ? h3.textContent.trim() : "";
      var label = "Акция <b>" + pad(drumIndex + 1) + "</b> / " + pad(N);
      if (flipLabel) flipLabel.innerHTML = label;
      if (railCount) railCount.innerHTML = "<b>" + pad(drumIndex + 1) + "</b> / " + pad(N);
      if (railTitle) railTitle.textContent = activeTitle;
      railDots.forEach(function (dot, i) {
        dot.classList.toggle("is-active", i === drumIndex);
        dot.setAttribute("aria-current", i === drumIndex ? "true" : "false");
      });
    }

    // точная ширина вертикального скроллбара: чтобы full-bleed сцена барабана
    // была идеально по центру видимой области и не давала белой полоски у правого края
    function syncScrollbarWidth() {
      var sbw = Math.max(0, window.innerWidth - document.documentElement.clientWidth);
      root.style.setProperty("--sbw", sbw + "px");
    }
    syncScrollbarWidth();

    window.addEventListener("resize", function () {
      syncScrollbarWidth();
      if (fx() === "drum") drawDrum();
    });

    function leaveDrum() {
      stage.style.perspective = "";
      cards.forEach(function (card) {
        ["transform", "opacity", "visibility", "zIndex", "pointerEvents"].forEach(function (k) {
          card.style[k] = "";
        });
        card.style.removeProperty("--drum-shade");
        card.style.removeProperty("--drum-shade-far");
        card.style.removeProperty("--drum-angle-dir");
        card.classList.remove("is-drum-active", "is-drum-side", "is-drum-left", "is-drum-right");
      });
      if (flipLabel) flipLabel.innerHTML = flipLabelHtml;
    }

    /* ── переключатель эффектов акций ────────────────────── */
    function apply(name) {
      var was = fx();
      root.setAttribute("data-promofx", name);
      buttons.forEach(function (b) {
        b.setAttribute("aria-pressed", String(b.dataset.promofxSet === name));
      });
      if (was === "drum" && name !== "drum") leaveDrum();
      if (name === "drum") {
        // параметр ?drum=0.35 позволяет отлаживать/смотреть барабан прямо в повороте
        var drumPos = parseFloat(new URLSearchParams(location.search).get("drum"));
        if (!isNaN(drumPos)) {
          pos = drumPos;
          target = drumPos;
        }
        requestAnimationFrame(drawDrum);
      }
      if (name === "fly") pages.forEach(replay);
    }

    var saved;
    try { saved = localStorage.getItem("dz-promofx"); } catch (e) {}
    var fromUrl = new URLSearchParams(location.search).get("promofx");
    apply(FX.indexOf(fromUrl) > -1 ? fromUrl : FX.indexOf(saved) > -1 ? saved : "drum");
    buttons.forEach(function (b) {
      b.addEventListener("click", function () {
        apply(b.dataset.promofxSet);
        try { localStorage.setItem("dz-promofx", b.dataset.promofxSet); } catch (e) {}
      });
    });

    /* ── правка 32: видео-сторис в главной карточке ─────────── */
    var story = promos.querySelector("[data-story]");
    var video = story && story.querySelector("video");
    var bars = story ? story.querySelectorAll("[data-story-bars] i") : [];
    var CUTS = [0, 3.25, 6.25, 9.5];
    function paintBars() {
      if (!video) return;
      var t = video.currentTime;
      bars.forEach(function (bar, i) {
        var p = (t - CUTS[i]) / (CUTS[i + 1] - CUTS[i]);
        bar.style.setProperty("--p", Math.min(1, Math.max(0, p)));
      });
      if (!video.paused) requestAnimationFrame(paintBars);
    }
    if (video) {
      video.addEventListener("play", paintBars);
      var playVid = function () { var r = video.play(); if (r && r.catch) r.catch(function () {}); };
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (entries) {
          if (entries[0].isIntersecting) playVid(); else video.pause();
        }, { threshold: 0.15 }).observe(story);
      } else {
        playVid();
      }
    }

    /* ── правка 32: название блока ─────────────────────────── */
    var TITLES = { long: "Афиша акций и спецпредложений", short: "Афиша" };
    var titleEl = promos.querySelector("[data-promos-title]");
    var titleButtons = panel ? panel.querySelectorAll("[data-ptitle-set]") : [];
    function applyTitle(name) {
      if (titleEl) titleEl.textContent = TITLES[name];
      titleButtons.forEach(function (b) {
        b.setAttribute("aria-pressed", String(b.dataset.ptitleSet === name));
      });
    }
    var savedTitle;
    try { savedTitle = localStorage.getItem("dz-ptitle"); } catch (e) {}
    var titleUrl = new URLSearchParams(location.search).get("ptitle");
    applyTitle(TITLES[titleUrl] ? titleUrl : TITLES[savedTitle] ? savedTitle : "long");
    titleButtons.forEach(function (b) {
      b.addEventListener("click", function () {
        applyTitle(b.dataset.ptitleSet);
        try { localStorage.setItem("dz-ptitle", b.dataset.ptitleSet); } catch (e) {}
      });
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
