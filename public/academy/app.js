/* ==========================================================================
   BattleLingo × 영고 — Academy Arena · page controller
   Reads ?school= & ?theme= (or this browser's saved settings), paints the
   academy's branding, renders the game cards, questions and local records,
   and hands play over to the game engine (games.js).
   ========================================================================== */
(function () {
  "use strict";

  var BLA = window.BLA;
  var META = window.AcademyArena.META;

  var $ = function (selector, root) {
    return (root || document).querySelector(selector);
  };
  var $$ = function (selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  };

  var ctx = BLA.resolve();
  var school = ctx.school;
  var themeId = ctx.themeId;
  var arena = null;
  var toastTimer = 0;

  if (!school) {
    document.body.innerHTML =
      '<div class="paused"><span class="badge">NO SCHOOL</span><h1>학원을 찾을 수 없습니다</h1>' +
      '<p>관리자 콘솔에서 학원을 추가한 뒤 다시 열어 주세요.</p></div>';
    return;
  }

  /* ------------------------------------------------------------------ theme */

  var THEME_COLORS = { tactical: "#07090c", epic: "#120826", academy: "#f7f4ec" };

  function applyTheme(id, remember) {
    themeId = BLA.THEME_IDS.indexOf(id) >= 0 ? id : "tactical";
    var theme = BLA.themeOf(themeId);
    document.documentElement.setAttribute("data-theme", themeId);
    $("#themeSelect").value = themeId;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", THEME_COLORS[themeId]);
    $$("[data-theme-label]").forEach(function (el) {
      el.textContent = theme.label;
    });
    $$("[data-tagline]").forEach(function (el) {
      el.textContent = school.tagline || theme.tagline;
    });
    var headline = document.querySelector(".hero h1");
    if (headline) headline.setAttribute("aria-label", school.name + " — " + (school.tagline || theme.tagline));
    $$("[data-hero-cta]").forEach(function (el) {
      el.textContent = theme.cta;
    });
    if (arena) arena.themeId = themeId;
    document.title = school.name + " · " + theme.name + " | 영고 × BattleLingo";
    if (remember) {
      try {
        history.replaceState(null, "", "?school=" + encodeURIComponent(school.slug) + "&theme=" + themeId);
      } catch (e) {
        /* file:// or blocked history — the SELECT still works */
      }
    }
  }

  /* ------------------------------------------------------------------ paint */

  function paintBrand() {
    var initials = school.mark || school.name.slice(0, 1);
    $$("[data-crest]").forEach(function (el) {
      el.textContent = initials;
    });
    $$("[data-school-name]").forEach(function (el) {
      el.textContent = school.name;
    });
    $$("[data-school-en]").forEach(function (el) {
      el.textContent = school.nameEn || "Academy Arena";
    });
    $$("[data-qcount]").forEach(function (el) {
      el.textContent = String(school.questions.length);
    });
    $$("[data-qcount2]").forEach(function (el) {
      el.textContent = String(school.questions.length);
    });
    $$("[data-hud-count]").forEach(function (el) {
      el.textContent = school.questions.length + "문항";
    });
    $$("[data-year]").forEach(function (el) {
      el.textContent = String(new Date().getFullYear());
    });
    BLA.rememberSchool(school.slug);
  }

  function renderGames() {
    var grid = $("[data-game-grid]");
    if (!grid) return;
    var cards = ["duel", "match", "relay"]
      .map(function (key) {
        var meta = META[key];
        var chips = {
          duel: ["8라운드", "문제당 10초", "콤보 가산점"],
          match: ["75초", "6쌍 세트", "콤보 보너스"],
          relay: ["5문장", "100초", "3단어 이상 정답"]
        }[key];
        return (
          '<article class="game-card">' +
            '<div class="game-top">' +
              '<span class="game-glyph" aria-hidden="true">' + meta.glyph + "</span>" +
              '<span class="game-chip">' + meta.kicker + "</span>" +
            "</div>" +
            "<h3>" + BLA.esc(meta.name) + "</h3>" +
            "<p>" + BLA.esc(meta.blurb) + "</p>" +
            '<ul class="game-meta">' + chips.map(function (c) { return "<li>" + BLA.esc(c) + "</li>"; }).join("") + "</ul>" +
            '<button class="game-play" type="button" data-play="' + key + '">플레이 <span>→</span></button>' +
          "</article>"
        );
      })
      .join("");
    grid.innerHTML = cards +
      '<article class="game-card is-soon">' +
        '<span class="soon-tag">NEXT</span>' +
        '<div class="game-top">' +
          '<span class="game-glyph" aria-hidden="true">' +
            '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="16" cy="16" r="6"/><circle cx="32" cy="16" r="6"/><circle cx="24" cy="32" r="6"/><path d="M20.8 18.8 22.6 28M27.2 18.8 25.4 28M22 16h4"/></svg>' +
          "</span>" +
          '<span class="game-chip">3 : 3</span>' +
        "</div>" +
        "<h3>3:3 팀 대항전 릴레이</h3>" +
        "<p>학급·반 대항 릴레이는 12/19 리허설 이후 순차로 엽니다. 지금은 규칙 미리보기로 흐름을 확인하세요.</p>" +
        '<ul class="game-meta"><li>3인 1팀</li><li>5게임 릴레이</li><li>60초 마감</li></ul>' +
        '<button class="game-play" type="button" data-soon>미리보기 <span>→</span></button>' +
      "</article>";
  }

  function renderQuestions() {
    var list = $("[data-q-list]");
    if (!list) return;
    var questions = school.questions || [];
    if (!questions.length) {
      list.innerHTML = '<p class="q-empty">아직 문제가 없습니다. 관리자 콘솔에서 첫 문제를 올려 주세요.</p>';
      return;
    }
    list.innerHTML = questions
      .slice(0, 5)
      .map(function (item, i) {
        return (
          '<div class="q-item">' +
            '<span class="num">Q' + (i + 1) + "</span>" +
            '<span class="qq">' + BLA.esc(item.q) + "</span>" +
            '<span class="qa">' + BLA.esc(item.a) + "</span>" +
          "</div>"
        );
      })
      .join("");
  }

  var RECORD_TARGET = { duel: 1300, match: 3200, relay: 1600 };

  function renderRecords() {
    var box = $("[data-records]");
    if (!box) return;
    var records = BLA.getRecord(school.slug);
    box.innerHTML = ["duel", "match", "relay"]
      .map(function (key) {
        var meta = META[key];
        var rec = records[key];
        if (!rec) {
          return (
            '<article class="record-card">' +
              '<div class="rc-top"><span>' + BLA.esc(meta.kicker) + "</span></div>" +
              '<p class="rc-empty">아직 기록이 없습니다.<br>첫 판을 시작해 학원 기록을 세워 보세요.</p>' +
              '<button class="game-play" type="button" data-play="' + key + '">' + BLA.esc(meta.short) + ' 시작 <span>→</span></button>' +
            "</article>"
          );
        }
        var pct = Math.min(100, Math.round((rec.best / RECORD_TARGET[key]) * 100));
        return (
          '<article class="record-card">' +
            '<div class="rc-top"><span>' + BLA.esc(meta.short) + "</span><b>BEST</b></div>" +
            '<p class="rc-score">' + rec.best + "<span>점</span></p>" +
            '<p class="rc-detail">' + BLA.esc(rec.detail || "") + "</p>" +
            '<p class="rc-detail">' + BLA.esc(rec.at || "") + " 기록</p>" +
            '<i class="rc-bar" style="--pct:' + pct + '%"></i>' +
          "</article>"
        );
      })
      .join("");
  }

  /* ------------------------------------------------------------------ toast */

  function toast(message) {
    var el = $("#toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove("is-on");
    }, 3200);
  }

  /* ------------------------------------------------------------------- play */

  function play(mode) {
    if (!school) return;
    if (school.status !== "active") {
      toast("이 학원은 지금 일시정지 상태입니다. 관리자 콘솔에서 다시 켜 주세요.");
      return;
    }
    if (!arena) {
      arena = new window.AcademyArena.Arena({
        root: $("#arena"),
        school: school,
        themeId: themeId,
        onRecord: function (modeKey, record) {
          var isBest = record.best > 0 ? BLA.putRecord(school.slug, modeKey, record) : false;
          renderRecords();
          if (isBest) toast("🎉 새 최고 기록! " + record.best + "점 · " + META[modeKey].short);
        },
        onExit: function () {
          renderRecords();
        }
      });
    }
    arena.school = school;
    arena.themeId = themeId;
    arena.open(mode);
  }

  /* ----------------------------------------------------------------- paused */

  function renderPaused() {
    var main = $("#main");
    main.innerHTML =
      '<section class="paused wrap">' +
        '<span class="badge">PAUSED · ' + BLA.esc(school.name) + "</span>" +
        "<h1>지금은 사용이 잠시 멈춰 있습니다</h1>" +
        "<p>학원 계약 상태가 ‘일시정지’로 바뀌었습니다. 관리자 콘솔에서 사용을 다시 켜면 학생들이 바로 플레이할 수 있습니다.</p>" +
        '<div class="hero-actions">' +
          '<a class="btn btn-primary" href="admin/">관리자 콘솔로 가기</a>' +
          '<a class="btn btn-line" href="?school=' + encodeURIComponent(school.slug) + '">다시 확인</a>' +
        "</div>" +
      "</section>";
    $$(".top-nav a:not(.admin-link), .foot-links a[href^='#']").forEach(function (a) {
      a.removeAttribute("href");
    });
  }

  /* ------------------------------------------------------------------ modal */

  var modal = $("#teamModal");

  function openModal() {
    if (!modal) return;
    modal.hidden = false;
    document.body.classList.add("is-arena");
    var close = modal.querySelector("[data-close]");
    if (close) close.focus();
  }

  function closeModal() {
    if (!modal) return;
    modal.hidden = true;
    if (!($("#arena") && !$("#arena").hidden)) document.body.classList.remove("is-arena");
  }

  document.addEventListener("click", function (event) {
    var playBtn = event.target.closest("[data-play]");
    if (playBtn) {
      play(playBtn.getAttribute("data-play"));
      return;
    }
    if (event.target.closest("[data-soon]")) {
      openModal();
      return;
    }
    if (event.target.closest("[data-close]")) {
      closeModal();
      return;
    }
    if (modal && !modal.hidden && event.target === modal) {
      closeModal();
    }
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && modal && !modal.hidden) closeModal();
  });

  $("#themeSelect").addEventListener("change", function (event) {
    applyTheme(event.target.value, true);
    BLA.beep("tap");
  });

  // another tab (the admin console) changed this academy — follow along
  window.addEventListener("storage", function (event) {
    if (event.key !== "bl_academy_v1") return;
    var fresh = BLA.getSchool(school.slug);
    if (!fresh) return;
    school = fresh;
    paintBrand();
    renderQuestions();
    renderRecords();
    if (school.status !== "active") renderPaused();
  });

  /* -------------------------------------------------------------------- boot */

  applyTheme(themeId, false);
  paintBrand();
  renderGames();
  renderQuestions();
  renderRecords();

  if (school.status !== "active") {
    renderPaused();
  } else if (ctx.unknownSchool) {
    toast("요청한 학원 주소를 찾지 못해 기본 학원으로 열었습니다.");
  }

  window.__blAcademy = { school: school, themeId: themeId };
  window.__blReady = true;
  document.documentElement.setAttribute("data-ready", "1");
})();
