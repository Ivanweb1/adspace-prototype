/* =========================================================
   ADSPACE Group — эффекты блока «Акции / Афиша»
   (правки 29, 32, 33, 37, 39):
   Атрибут data-promofx на <html>:
     base   — базовая журнальная сетка (разворот по 4 акции)
     drum   — А · горизонтальный барабан во весь экран с превью
              слева и справа, колесом, свайпом, перетаскиванием
              и нижней направляющей (правка 33)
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

    // порядковый номер внутри разворота и общий индекс (для 8-карточной вырезки и барабана)
    pages.forEach(function (page) {
      page.querySelectorAll(".pr-card").forEach(function (card, i) {
        card.style.setProperty("--n", i);
      });
    });
    cards.forEach(function (card, idx) {
      card.dataset.prIdx = String(idx);
      var col4 = idx % 4;
      card.dataset.cutoutEdge = col4 === 0 ? "left" : col4 === 3 ? "right" : "mid";
    });

    function fx() {
      return root.getAttribute("data-promofx") || "base";
    }

    /* ── В · вылет: проигрываем заново при каждом показе разворота ── */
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

    /* ── А · горизонтальный барабан во весь экран (правка 33) ──
       Превью соседних акций органично проглядывают слева и справа.
       Прокрутка: колесо (горизонтальное и вертикальное с мягким выходом
       на краях), клик по соседней карточке, перетаскивание мышью/пальцем,
       стрелки клавиатуры и нижняя направляющая. */
    var drumIndex = 0;
    var pos = 0;
    var target = 0;
    var running = false;
    var snapTimer = null;
    var last = Math.max(0, cards.length - 1);

    // нижняя направляющая барабана: стрелки, шкала по акциям, счётчик и название
    var rail = stage.querySelector(".pr-drum-rail");
    if (!rail) {
      rail = document.createElement("div");
      rail.className = "pr-drum-rail";
      rail.setAttribute("aria-label", "Навигация по акциям");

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
            '<span class="pr-drum-count" data-drum-count><b>01</b> / ' + pad(cards.length) + "</span>" +
            '<span class="pr-drum-title" data-drum-title></span>' +
          "</div>" +
          '<div class="pr-drum-dots">' + dotsHtml + "</div>" +
          '<div class="pr-drum-arrows">' +
            '<button type="button" class="pr-drum-btn" data-drum-prev aria-label="Предыдущая акция">←</button>' +
            '<button type="button" class="pr-drum-btn" data-drum-next aria-label="Следующая акция">→</button>' +
          "</div>" +
        "</div>";
      stage.appendChild(rail);
    }

    var railCount = rail.querySelector("[data-drum-count]");
    var railTitle = rail.querySelector("[data-drum-title]");
    var railDots = Array.prototype.slice.call(rail.querySelectorAll("[data-drum-jump]"));
    var btnPrev = rail.querySelector("[data-drum-prev]");
    var btnNext = rail.querySelector("[data-drum-next]");

    function spin() {
      running = false;
      if (fx() !== "drum") return;
      pos += (target - pos) * 0.14;
      if (Math.abs(target - pos) < 0.0015) pos = target;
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

    // колесо мыши / трекпад: горизонтальный свайп крутит по кругу бесконечно,
    // вертикальное колесо проходит по акциям и мягко отдаёт прокрутку странице на краях
    var wheelSteps = 0;
    stage.addEventListener("wheel", function (e) {
      if (fx() !== "drum") return;
      var absX = Math.abs(e.deltaX);
      var absY = Math.abs(e.deltaY);
      var delta = absX > absY ? e.deltaX : e.deltaY;
      if (e.deltaMode === 1) delta *= 32;
      if (absY >= absX) {
        var mod = ((Math.round(target) % cards.length) + cards.length) % cards.length;
        if ((delta < 0 && mod === 0 && wheelSteps <= 0) || (delta > 0 && mod === last && wheelSteps >= last)) {
          return;
        }
        wheelSteps = Math.max(0, Math.min(last, wheelSteps + delta / 340));
      }
      e.preventDefault();
      go(target + delta / 340);
      snapLater(140);
    }, { passive: false });

    // перетаскивание мышью и свайп пальцем
    var dragStartX = null;
    var dragStartY = null;
    var dragOrigin = 0;
    var dragMoved = false;
    var dragLocked = null; // "x" | "y"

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
      // лёгкий «перелив» света на активной карточке при движении курсора (в духе prevent-bureau)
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
      var cardW = cards[0] ? cards[0].offsetWidth : 700;
      go(dragOrigin - dx / Math.max(280, cardW * 0.72));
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

    // клик по боковой карточке плавно подкатывает её в центр по кратчайшей дуге
    function shortestDelta(fromPos, toIdx) {
      var n = cards.length;
      var cur = ((fromPos % n) + n) % n;
      var d = toIdx - cur;
      if (d > n / 2) d -= n;
      if (d < -n / 2) d += n;
      return d;
    }

    cards.forEach(function (card, i) {
      card.addEventListener("click", function (e) {
        if (fx() !== "drum") return;
        if (dragMoved) {
          e.preventDefault();
          e.stopPropagation();
          return;
        }
        var d = shortestDelta(pos, i);
        if (Math.abs(d) >= 0.42) {
          e.preventDefault();
          e.stopPropagation();
          go(Math.round(pos + d));
        }
      }, true);
    });

    // нижняя направляющая + кнопки в заголовке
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
      var n = cards.length;
      var sw = stage.clientWidth || window.innerWidth;
      var cw = cards[0] ? cards[0].offsetWidth : Math.min(820, sw * 0.64);
      var mobile = sw <= 760;
      // шаг по горизонтали: соседние карточки красиво выглядывают слева и справа (по кругу!)
      var stepX = mobile ? cw * 0.92 : Math.min(cw * 0.85, sw * 0.45);
      var rotDeg = mobile ? 10 : 18;
      var depthZ = mobile ? 80 : 175;

      cards.forEach(function (card, i) {
        var raw = ((i - p) % n + n) % n;
        var d = raw > n / 2 ? raw - n : raw;
        var ad = Math.abs(d);
        var clamped = Math.max(-2.6, Math.min(2.6, d));
        var tx = clamped * stepX - Math.sign(clamped) * Math.pow(Math.min(ad, 2.2), 1.6) * (mobile ? 12 : 40);
        var tz = -Math.min(ad, 2.4) * depthZ;
        var ry = -clamped * rotDeg;
        var sc = Math.max(0.76, 1 - Math.min(ad, 2.2) * 0.11);

        card.style.transform =
          "translate3d(calc(-50% + " + tx.toFixed(1) + "px), -50%, " + tz.toFixed(1) + "px) " +
          "rotateY(" + ry.toFixed(2) + "deg) scale(" + sc.toFixed(3) + ")";

        var op = ad <= 1.25 ? 1 - ad * 0.16 : Math.max(0, 0.8 - (ad - 1.25) * 0.85);
        card.style.opacity = op.toFixed(3);
        card.style.filter = ad < 0.08 ? "none" : "brightness(" + (1 - Math.min(ad, 2) * 0.14).toFixed(3) + ") saturate(" + (1 - Math.min(ad, 2) * 0.12).toFixed(3) + ")";
        card.style.zIndex = String(100 - Math.round(ad * 20));
        card.style.pointerEvents = ad < 1.65 ? "auto" : "none";
        card.classList.toggle("is-drum-active", ad < 0.42);
        card.classList.toggle("is-drum-side", ad >= 0.42 && ad < 1.65);
      });

      drumIndex = ((Math.round(p) % n) + n) % n;
      var activeCard = cards[drumIndex];
      var h3 = activeCard && activeCard.querySelector("h3");
      var activeTitle = h3 ? h3.textContent.trim() : "";
      var label = "Акция <b>" + pad(drumIndex + 1) + "</b> / " + pad(cards.length);
      if (flipLabel) flipLabel.innerHTML = label;
      if (railCount) railCount.innerHTML = "<b>" + pad(drumIndex + 1) + "</b> / " + pad(cards.length);
      if (railTitle) railTitle.textContent = activeTitle;
      railDots.forEach(function (dot, i) {
        dot.classList.toggle("is-active", i === drumIndex);
        dot.setAttribute("aria-current", i === drumIndex ? "true" : "false");
      });
      if (btnPrev) btnPrev.disabled = false;
      if (btnNext) btnNext.disabled = false;
    }

    window.addEventListener("resize", function () {
      if (fx() === "drum") drawDrum();
    });

    function leaveDrum() {
      cards.forEach(function (card) {
        ["transform", "opacity", "filter", "zIndex", "pointerEvents"].forEach(function (k) {
          card.style[k] = "";
        });
        card.classList.remove("is-drum-active", "is-drum-side");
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
      if (name === "drum") requestAnimationFrame(drawDrum);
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

    /* ── правка 32: название блока — «Афиша акций и спецпредложений» или «Афиша» ── */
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
