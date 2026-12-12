/* ==========================================================================
   BattleLingo × 영고 — Academy Arena · page controller
   School + theme + course come from the URL (?school=&theme=&course=) or from
   this browser's saved console/choices. One engine, every course, every game.
   ========================================================================== */
(function () {
  "use strict";

  var BLA = window.BLA;
  var BLAC = window.BLAC;
  var META = window.AcademyArena.META;
  var COURSES = BLAC.COURSES;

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
  var COURSE_KEY = "bl_academy_course_v1";

  if (!school) {
    document.body.innerHTML =
      '<div class="paused"><span class="badge">NO SCHOOL</span><h1>학원을 찾을 수 없습니다</h1>' +
      '<p>관리자 콘솔에서 학원을 추가한 뒤 다시 열어 주세요.</p></div>';
    return;
  }

  var GAME_ORDER = ["duel", "match", "cloze", "synonym", "grammar", "relay", "ox", "team"];
  var GAME_MIN = { duel: 4, match: 4, team: 4, relay: 3, cloze: 3, synonym: 4, grammar: 3, ox: 4 };
  var GAME_CHIPS = {
    duel: ["8라운드", "문제당 10초", "콤보 가산점"],
    match: ["75초", "6쌍 세트", "콤보 보너스"],
    cloze: ["5문장", "문장당 12초", "빈칸 저격"],
    synonym: ["5라운드", "동의어·반의어", "12초"],
    grammar: ["4라운드", "어법 함정", "14초"],
    relay: ["5문장", "100초", "문장 조립"],
    ox: ["25초", "연속 정답", "무제한 판정"],
    team: ["5라운드", "3인 1팀", "AI 팀원"]
  };

  /* ------------------------------------------------------------------ course */

  function readCourseId() {
    var fromUrl = null;
    try {
      fromUrl = new URLSearchParams(location.search).get("course");
    } catch (e) {
      fromUrl = null;
    }
    if (fromUrl && COURSES.some(function (c) { return c.id === fromUrl; })) return fromUrl;
    var saved = null;
    try {
      saved = localStorage.getItem(COURSE_KEY);
    } catch (e) {
      saved = null;
    }
    if (saved && COURSES.some(function (c) { return c.id === saved; })) return saved;
    return "school";
  }

  var courseId = readCourseId();
  var course = BLAC.courseData(school, courseId);

  function gameCount(mode) {
    if (mode === "duel" || mode === "match" || mode === "team") return course.words.length;
    if (mode === "relay" || mode === "cloze") return course.sentences.length;
    if (mode === "synonym") return course.synonym.length;
    if (mode === "grammar") return course.grammar.length;
    return course.ox.length;
  }

  /* ------------------------------------------------------------------ theme */

  var THEME_COLORS = { tactical: "#07090c", epic: "#120826", academy: "#f7f4ec" };

  function syncUrl() {
    try {
      history.replaceState(
        null,
        "",
        "?school=" + encodeURIComponent(school.slug) + "&theme=" + themeId + "&course=" + courseId
      );
    } catch (e) {
      /* file:// or blocked history — selects still work */
    }
  }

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
    $$("[data-hero-cta]").forEach(function (el) {
      el.textContent = theme.cta;
    });
    var headline = document.querySelector(".hero h1");
    if (headline) headline.setAttribute("aria-label", school.name + " — " + (school.tagline || theme.tagline));
    if (arena) arena.themeId = themeId;
    document.title = school.name + " · " + theme.name + " | 영고 × BattleLingo";
    if (remember) {
      syncUrl();
    }
  }

  /* ------------------------------------------------------------------ paint */

  function paintCrest(el) {
    var logo = school.logoUrl;
    if (logo) {
      el.classList.add("has-logo");
      el.innerHTML = '<img src="' + BLA.esc(logo) + '" alt="" decoding="async">';
      var img = el.querySelector("img");
      if (img) {
        img.addEventListener("error", function () {
          el.classList.remove("has-logo");
          el.textContent = school.mark || school.name.slice(0, 1);
        });
      }
      return;
    }
    el.classList.remove("has-logo");
    el.textContent = school.mark || school.name.slice(0, 1);
  }

  function paintBriefing() {
    $$("[data-hud-emblem]").forEach(function (el) {
      var logo = school.logoUrl;
      var img = el.querySelector("img");
      if (logo) {
        el.classList.add("has-logo");
        if (!img) {
          img = document.createElement("img");
          img.alt = "";
          img.decoding = "async";
          el.insertBefore(img, el.firstChild);
        }
        img.src = logo;
      } else if (img) {
        img.parentNode.removeChild(img);
        el.classList.remove("has-logo");
      }
      var title = el.querySelector("[data-emblem-title]");
      if (title) title.textContent = logo ? school.name : "영고 × BattleLingo";
      var note = el.querySelector("[data-emblem-note]");
      if (note) {
        note.textContent = logo
          ? "학원 로고 적용 · 템플릿 3종 · 게임 8종"
          : "학원 전용 학습 아레나 · 템플릿 3종 · 게임 8종";
      }
    });
  }

  function paintBrand() {
    $$("[data-crest]").forEach(paintCrest);
    $$("[data-school-name]").forEach(function (el) {
      el.textContent = school.name;
    });
    $$("[data-school-en]").forEach(function (el) {
      el.textContent = school.nameEn || "Academy Arena";
    });
    $$("[data-qcount]").forEach(function (el) {
      el.textContent = String(course.words.length);
    });
    $$("[data-hud-count]").forEach(function (el) {
      el.textContent = course.words.length + "문항";
    });
    $$("[data-game-count]").forEach(function (el) {
      el.textContent = "8";
    });
    $$("[data-year]").forEach(function (el) {
      el.textContent = String(new Date().getFullYear());
    });
    paintBriefing();
    BLA.rememberSchool(school.slug);
  }

  function renderCourseTabs() {
    var bar = $("[data-course-bar]");
    if (!bar) return;
    bar.innerHTML = COURSES.map(function (item) {
      var data = BLAC.courseData(school, item.id);
      return (
        '<button class="course-tab' + (item.id === courseId ? " is-on" : "") + '" type="button" role="tab" aria-selected="' +
        (item.id === courseId ? "true" : "false") + '" data-course="' + item.id + '">' +
          '<span class="ct-label">' + BLA.esc(item.label) + "</span>" +
          '<span class="ct-name">' + BLA.esc(item.name) + "</span>" +
          '<span class="ct-count">' + data.words.length + "어휘 · " + data.sentences.length + "문장</span>" +
        "</button>"
      );
    }).join("");
  }

  function renderGames() {
    var grid = $("[data-game-grid]");
    if (!grid) return;
    grid.innerHTML = GAME_ORDER.map(function (key) {
      var meta = META[key];
      var count = gameCount(key);
      var enough = count >= GAME_MIN[key];
      return (
        '<article class="game-card' + (enough ? "" : " is-off") + '">' +
          '<div class="game-top">' +
            '<span class="game-glyph" aria-hidden="true">' + meta.glyph + "</span>" +
            '<span class="game-side"><span class="game-chip">' + meta.kicker + "</span>" +
            '<span class="game-count">' + count + "문항</span></span>" +
          "</div>" +
          "<h3>" + BLA.esc(meta.name) + "</h3>" +
          "<p>" + BLA.esc(meta.blurb) + "</p>" +
          '<ul class="game-meta">' +
            GAME_CHIPS[key].map(function (chip) { return "<li>" + BLA.esc(chip) + "</li>"; }).join("") +
          "</ul>" +
          (enough
            ? '<button class="game-play" type="button" data-play="' + key + '">플레이 <span>→</span></button>'
            : '<button class="game-play" type="button" disabled>문제 준비 중</button>') +
        "</article>"
      );
    }).join("");
  }

  function renderCourseCopy() {
    var title = $("[data-course-title]");
    var desc = $("[data-course-desc]");
    var note = $("[data-course-note]");
    if (title) title.textContent = course.name + " 세트";
    if (desc) {
      desc.textContent =
        course.desc + " — 어휘 " + course.words.length + "개, 문장 " + course.sentences.length +
        "개, 유의어 " + course.synonym.length + "쌍, 어법 " + course.grammar.length +
        "문항이 여덟 게임에 나뉘어 들어갑니다.";
    }
    if (note) note.textContent = course.id === "school" ? "원장님이 올린 문제 = 이 코스" : "관리자에서 학원 문제를 관리합니다";
  }

  function renderQuestions() {
    var list = $("[data-q-list]");
    if (!list) return;
    var words = course.words || [];
    if (!words.length) {
      list.innerHTML = '<p class="q-empty">아직 문제가 없습니다. 관리자 콘솔에서 첫 문제를 올려 주세요.</p>';
      return;
    }
    list.innerHTML = words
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

  var RECORD_TARGET = { duel: 1300, match: 3200, relay: 1600, cloze: 900, synonym: 900, grammar: 800, ox: 1800, team: 1200 };

  function recordKey(mode) {
    return courseId + "|" + mode;
  }

  function renderRecords() {
    var box = $("[data-records]");
    if (!box) return;
    var records = BLA.getRecord(school.slug);
    box.innerHTML = GAME_ORDER.map(function (key) {
      var meta = META[key];
      var rec = records[recordKey(key)];
      if (!rec) {
        return (
          '<article class="record-card is-empty">' +
            '<div class="rc-top"><span>' + BLA.esc(meta.short) + "</span></div>" +
            '<p class="rc-empty">기록 없음</p>' +
            '<button class="rc-go" type="button" data-play="' + key + '">첫 판 <span>→</span></button>' +
          "</article>"
        );
      }
      var pct = Math.min(100, Math.round((rec.best / RECORD_TARGET[key]) * 100));
      return (
        '<article class="record-card">' +
          '<div class="rc-top"><span>' + BLA.esc(meta.short) + "</span><b>BEST</b></div>" +
          '<p class="rc-score">' + rec.best + "<span>점</span></p>" +
          '<p class="rc-detail">' + BLA.esc(rec.detail || "") + "</p>" +
          '<i class="rc-bar" style="--pct:' + pct + '%"></i>' +
        "</article>"
      );
    }).join("");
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
    var count = gameCount(mode);
    if (count < GAME_MIN[mode]) {
      toast("이 코스에는 " + META[mode].name + " 문항이 부족합니다. 다른 코스를 골라 주세요.");
      return;
    }
    if (!arena) {
      arena = new window.AcademyArena.Arena({
        root: $("#arena"),
        school: school,
        course: course,
        themeId: themeId,
        onRecord: function (modeKey, record) {
          var isBest = record.best > 0 ? BLA.putRecord(school.slug, recordKey(modeKey), record) : false;
          renderRecords();
          if (isBest) toast("🎉 새 최고 기록! " + record.best + "점 · " + META[modeKey].short);
        },
        onExit: function () {
          renderRecords();
        }
      });
    }
    arena.school = school;
    arena.course = course;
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

  /* ------------------------------------------------------------------ events */

  document.addEventListener("click", function (event) {
    var courseBtn = event.target.closest("[data-course]");
    if (courseBtn) {
      courseId = courseBtn.getAttribute("data-course");
      course = BLAC.courseData(school, courseId);
      try {
        localStorage.setItem(COURSE_KEY, courseId);
      } catch (e) {
        /* private mode: the tab still switches */
      }
      syncUrl();
      renderCourseTabs();
      renderGames();
      renderCourseCopy();
      renderQuestions();
      renderRecords();
      paintBrand();
      BLA.beep("tap");
      return;
    }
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
    course = BLAC.courseData(school, courseId);
    paintBrand();
    renderCourseTabs();
    renderGames();
    renderCourseCopy();
    renderQuestions();
    renderRecords();
    if (school.status !== "active") renderPaused();
  });

  /* -------------------------------------------------------------------- boot */

  applyTheme(themeId, false);
  paintBrand();
  renderCourseTabs();
  renderGames();
  renderCourseCopy();
  renderQuestions();
  renderRecords();
  syncUrl();

  if (school.status !== "active") {
    renderPaused();
  } else if (ctx.unknownSchool) {
    toast("요청한 학원 주소를 찾지 못해 기본 학원으로 열었습니다.");
  }

  window.__blAcademy = { school: school, themeId: themeId, course: courseId };
  window.__blReady = true;
  document.documentElement.setAttribute("data-ready", "1");
})();
