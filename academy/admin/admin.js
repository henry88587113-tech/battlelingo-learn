/* ==========================================================================
   Academy Console — owner/admin prototype controller
   Schools · ON/PAUSE · new academy + link · director question upload
   ========================================================================== */
(function () {
  "use strict";

  var BLA = window.BLA;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var toastTimer = 0;
  var editorSlug = "";
  var createdSlug = "";

  /* ------------------------------------------------------------------ utils */

  function toast(message) {
    var el = $("[data-toast]");
    el.textContent = message;
    el.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove("is-on");
    }, 3000);
  }

  function copyText(text, done) {
    var fallback = function () {
      var area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      var ok = false;
      try {
        ok = document.execCommand("copy");
      } catch (e) {
        ok = false;
      }
      document.body.removeChild(area);
      done(ok);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        done(true);
      }).catch(fallback);
    } else {
      fallback();
    }
  }

  function themeClass(id) {
    return "theme-" + id;
  }

  /* ------------------------------------------------------------------ stats */

  function renderStats() {
    var list = BLA.getSchools();
    var active = list.filter(function (s) { return s.status === "active"; }).length;
    var questions = list.reduce(function (total, s) { return total + (s.questions || []).length; }, 0);
    $("[data-stat-schools]").textContent = String(list.length);
    $("[data-stat-active]").textContent = String(active);
    $("[data-stat-paused]").textContent = String(list.length - active);
    $("[data-stat-questions]").textContent = String(questions);
  }

  /* ------------------------------------------------------------------- list */

  function rowHtml(school) {
    var url = BLA.shareUrl(school, school.theme).replace(/^https?:\/\/[^/]+/, "");
    var theme = BLA.themeOf(school.theme);
    return (
      '<div class="school-row' + (school.status === "active" ? "" : " is-paused") + '" data-row="' + BLA.esc(school.slug) + '">' +
        '<span class="school-mark" aria-hidden="true">' + BLA.esc(school.mark || school.name.slice(0, 1)) + "</span>" +
        '<div class="school-meta"><b>' + BLA.esc(school.name) + "</b><span>" + BLA.esc(url) + "</span></div>" +
        '<div class="row-badges">' +
          '<span class="badge ' + themeClass(school.theme) + '">' + BLA.esc(theme.name) + "</span>" +
          '<span class="badge">' + (school.questions || []).length + "문항</span>" +
        "</div>" +
        '<label class="switch" title="사용 ON/일시정지">' +
          '<input type="checkbox" data-toggle ' + (school.status === "active" ? "checked" : "") + ' aria-label="' + BLA.esc(school.name) + ' 사용 상태">' +
          "<i></i><span>" + (school.status === "active" ? "사용 중" : "일시정지") + "</span>" +
        "</label>" +
        '<div class="row-ops">' +
          '<button type="button" data-copy>링크 복사</button>' +
          '<a data-open href="' + BLA.shareUrl(school, school.theme) + '" target="_blank" rel="noopener">열기 ↗</a>' +
          '<button type="button" data-edit>문제 편집</button>' +
        "</div>" +
      "</div>"
    );
  }

  function renderList(filter) {
    var list = BLA.getSchools();
    var needle = (filter || "").trim().toLowerCase();
    var shown = needle
      ? list.filter(function (s) {
          return (s.name + " " + s.slug).toLowerCase().indexOf(needle) >= 0;
        })
      : list;
    var box = $("[data-list]");
    box.innerHTML = shown.map(rowHtml).join("");
    $("[data-empty]").hidden = shown.length > 0;
    $$("[data-row]").forEach(function (row) {
      var slug = row.getAttribute("data-row");
      var toggle = row.querySelector("[data-toggle]");
      toggle.addEventListener("change", function () {
        toggleSchool(slug, toggle.checked, row);
      });
      row.querySelector("[data-copy]").addEventListener("click", function () {
        var school = BLA.getSchool(slug);
        var url = BLA.shareUrl(school, school.theme);
        copyText(url, function (ok) {
          toast(ok ? "링크를 복사했습니다 · " + url : "복사가 막혔습니다. 주소를 길게 눌러 복사해 주세요.");
        });
      });
      row.querySelector("[data-edit]").addEventListener("click", function () {
        selectEditor(slug);
        document.getElementById("questions").scrollIntoView({ behavior: "smooth", block: "start" });
        $("[data-editor-ta]").focus({ preventScroll: true });
      });
    });
  }

  function toggleSchool(slug, active, row) {
    var list = BLA.getSchools();
    var school = null;
    list.forEach(function (s) {
      if (s.slug === slug) {
        s.status = active ? "active" : "paused";
        school = s;
      }
    });
    if (!school) return;
    BLA.saveSchools(list);
    row.classList.toggle("is-paused", !active);
    row.querySelector(".switch span").textContent = active ? "사용 중" : "일시정지";
    renderStats();
    toast(school.name + " · " + (active ? "사용 ON" : "일시정지되었습니다"));
  }

  /* ----------------------------------------------------------------- editor */

  function renderEditorOptions() {
    var select = $("[data-editor-select]");
    var list = BLA.getSchools();
    select.innerHTML = list
      .map(function (s) {
        return '<option value="' + BLA.esc(s.slug) + '">' + BLA.esc(s.name) + "</option>";
      })
      .join("");
    if (editorSlug && BLA.getSchool(editorSlug)) select.value = editorSlug;
    else if (list.length) select.value = list[0].slug;
    editorSlug = select.value;
  }

  function previewHtml(questions) {
    if (!questions.length) {
      return '<p class="preview-empty">아직 문제가 없습니다. 왼쪽에 붙여넣고 저장해 주세요.</p>';
    }
    return questions
      .map(function (item, i) {
        return (
          '<div class="preview-row">' +
            '<span class="n">' + (i + 1) + "</span>" +
            "<div><b>" + BLA.esc(item.q) + '</b><span class="a">' + BLA.esc(item.a) + "</span>" +
            '<span class="w">오답 · ' + BLA.esc(item.w.join(" / ")) + "</span></div>" +
          "</div>"
        );
      })
      .join("");
  }

  function fillEditor(slug) {
    var school = BLA.getSchool(slug);
    if (!school) return;
    editorSlug = school.slug;
    $("[data-editor-select]").value = school.slug;
    $("[data-editor-name]").textContent = school.name;
    $("[data-editor-count]").textContent = school.questions.length + "문항 등록됨";
    $("[data-editor-ta]").value = BLA.questionsToText(school.questions);
    $("[data-preview]").innerHTML = previewHtml(school.questions);
    $("[data-preview-count]").textContent = school.questions.length + "문항";
    $("[data-errors]").hidden = true;
    $("[data-errors]").innerHTML = "";
    $("[data-saved]").hidden = true;
    var base = BLA.shareUrl(school, school.theme);
    $("[data-saved]").innerHTML = "";
    $("[data-saved]").setAttribute("data-url", base);
  }

  function selectEditor(slug) {
    fillEditor(slug);
  }

  function saveQuestions() {
    var school = BLA.getSchool(editorSlug);
    if (!school) return;
    var parsed = BLA.parseQuestionLines($("[data-editor-ta]").value);
    var errorsBox = $("[data-errors]");
    if (parsed.errors.length) {
      errorsBox.hidden = false;
      errorsBox.innerHTML = parsed.errors
        .map(function (err) {
          return "<li><b>" + (err.line ? err.line + "행" : "안내") + "</b><span>" + BLA.esc(err.message) + "</span></li>";
        })
        .join("");
      toast("저장하지 않았습니다 · " + parsed.errors.length + "곳을 확인해 주세요");
      return;
    }
    if (!parsed.questions.length) {
      errorsBox.hidden = false;
      errorsBox.innerHTML = "<li><b>안내</b><span>문제가 비어 있습니다.</span></li>";
      return;
    }
    var list = BLA.getSchools();
    var saved = null;
    list.forEach(function (s) {
      if (s.slug === school.slug) {
        s.questions = parsed.questions;
        saved = s;
      }
    });
    BLA.saveSchools(list);
    errorsBox.hidden = true;
    fillEditor(school.slug);
    var savedBox = $("[data-saved]");
    var url = BLA.shareUrl(saved, saved.theme);
    savedBox.hidden = false;
    savedBox.innerHTML =
      parsed.questions.length + "문항을 저장했고 세 게임에 바로 반영했습니다. " +
      '<a href="' + url + '" target="_blank" rel="noopener">학생 화면에서 확인 ↗</a>';
    renderStats();
    renderList($("[data-search]").value);
    toast(parsed.questions.length + "문항 저장 완료 · " + saved.name);
  }

  /* -------------------------------------------------------------------- add */

  var chosenTheme = "tactical";

  function renderThemeCards() {
    $("[data-theme-cards]").innerHTML = BLA.THEMES.map(function (theme) {
      return (
        '<label class="theme-card">' +
          '<input type="radio" name="theme" value="' + theme.id + '"' + (theme.id === chosenTheme ? " checked" : "") + ">" +
          '<span class="sw" aria-hidden="true">' + theme.swatch.map(function (c) {
            return '<i style="background:' + c + '"></i>';
          }).join("") + "</span>" +
          "<b>" + BLA.esc(theme.name) + "</b>" +
          '<span class="d">' + BLA.esc(theme.desc) + "</span>" +
        "</label>"
      );
    }).join("");
    $$("[data-theme-cards] input").forEach(function (input) {
      input.addEventListener("change", function () {
        chosenTheme = input.value;
        renderSlugPreview();
      });
    });
  }

  function openSheet() {
    var sheet = $("[data-sheet]");
    sheet.hidden = false;
    $("[data-form-error]").hidden = true;
    $("[data-form]").reset();
    chosenTheme = "tactical";
    renderThemeCards();
    renderSlugPreview();
    setTimeout(function () {
      $("[data-name]").focus();
    }, 40);
  }

  function closeSheet() {
    $("[data-sheet]").hidden = true;
  }

  function renderSlugPreview() {
    var name = $("[data-name]").value.trim();
    var typed = $("[data-slug]").value.trim();
    var slug = typed || (/[a-z0-9가-힣]/i.test(name) ? BLA.slugify(name) : "");
    var base = location.origin + BLA.basePathFrom(location);
    $("[data-slug-preview]").textContent = base + "?school=" + (slug || "…") + "&theme=" + chosenTheme;
  }

  function createSchool(event) {
    event.preventDefault();
    var name = $("[data-name]").value.trim();
    var errorBox = $("[data-form-error]");
    if (name.length < 2) {
      errorBox.hidden = false;
      errorBox.textContent = "학원 이름을 2글자 이상 적어 주세요.";
      $("[data-name]").focus();
      return;
    }
    var list = BLA.getSchools();
    var typedSlug = $("[data-slug]").value.trim();
    if (typedSlug && !/^[a-z0-9-]+$/.test(typedSlug)) {
      errorBox.hidden = false;
      errorBox.textContent = "슬러그는 영문 소문자, 숫자, 하이픈(-)만 쓸 수 있습니다.";
      $("[data-slug]").focus();
      return;
    }
    var slug = BLA.uniqueSlug(BLA.slugify(typedSlug || name), list);
    var school = {
      id: "sch_" + Date.now().toString(36),
      slug: slug,
      name: name,
      nameEn: /^[A-Za-z0-9 .&'-]+$/.test(name) ? name : "Academy Arena",
      theme: chosenTheme,
      mark: name.slice(0, 1),
      status: "active",
      createdAt: new Date().toISOString().slice(0, 10),
      tagline: "",
      questions: JSON.parse(JSON.stringify(BLA.BASE_QUESTIONS)),
      sentences: BLA.BASE_SENTENCES.slice()
    };
    list.push(school);
    BLA.saveSchools(list);
    createdSlug = slug;

    var url = BLA.shareUrl(school, school.theme);
    $("[data-created]").hidden = false;
    $("[data-created-url]").textContent = url;
    $("[data-open-created]").href = url;
    closeSheet();
    renderStats();
    renderList($("[data-search]").value);
    renderEditorOptions();
    fillEditor(slug);
    toast(name + " 생성 완료 · 전용 링크가 만들어졌습니다");
    $("[data-created]").scrollIntoView({ behavior: "smooth", block: "center" });
  }

  /* ------------------------------------------------------------------- wire */

  $$("[data-add]").forEach(function (button) {
    button.addEventListener("click", openSheet);
  });
  $$("[data-close]").forEach(function (button) {
    button.addEventListener("click", closeSheet);
  });
  $("[data-sheet]").addEventListener("click", function (event) {
    if (event.target === $("[data-sheet]")) closeSheet();
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && !$("[data-sheet]").hidden) closeSheet();
  });
  $("[data-form]").addEventListener("submit", createSchool);
  $("[data-name]").addEventListener("input", renderSlugPreview);
  $("[data-slug]").addEventListener("input", renderSlugPreview);
  $("[data-auto-slug]").addEventListener("click", function () {
    $("[data-slug]").value = BLA.slugify($("[data-name]").value.trim());
    renderSlugPreview();
  });

  $("[data-editor-select]").addEventListener("change", function (event) {
    fillEditor(event.target.value);
  });

  $("[data-sample]").addEventListener("click", function () {
    var rows = BLA.BASE_QUESTIONS.slice(0, 6);
    $("[data-editor-ta]").value = BLA.questionsToText(rows);
    $("[data-errors]").hidden = true;
    toast("샘플 6문항을 불러왔습니다 · 저장을 눌러야 반영됩니다");
  });

  $("[data-save]").addEventListener("click", saveQuestions);

  $("[data-reset]").addEventListener("click", function () {
    var school = BLA.getSchool(editorSlug);
    if (!school) return;
    if (!window.confirm(school.name + "의 문제를 기본 12문항으로 되돌릴까요?")) return;
    var list = BLA.getSchools();
    list.forEach(function (s) {
      if (s.slug === editorSlug) s.questions = JSON.parse(JSON.stringify(BLA.BASE_QUESTIONS));
    });
    BLA.saveSchools(list);
    fillEditor(editorSlug);
    renderStats();
    renderList($("[data-search]").value);
    toast("기본 12문항으로 되돌렸습니다");
  });

  $("[data-copy-created]").addEventListener("click", function () {
    var url = $("[data-created-url]").textContent;
    copyText(url, function (ok) {
      toast(ok ? "링크를 복사했습니다" : "복사가 막혔습니다. 주소를 길게 눌러 복사해 주세요.");
    });
  });

  $("[data-search]").addEventListener("input", function (event) {
    renderList(event.target.value);
  });

  window.addEventListener("storage", function (event) {
    if (event.key !== "bl_academy_v1") return;
    renderStats();
    renderList($("[data-search]").value);
    renderEditorOptions();
  });

  /* ------------------------------------------------------------------- boot */

  renderStats();
  renderList("");
  renderEditorOptions();
  renderThemeCards();
  fillEditor($("[data-editor-select]").value);
  $("[data-year]").textContent = String(new Date().getFullYear());

  if (location.hash === "#questions") {
    selectEditor(editorSlug);
    setTimeout(function () {
      document.getElementById("questions").scrollIntoView({ block: "start" });
    }, 60);
  }

  window.__blAdmin = { ready: true };
  document.documentElement.setAttribute("data-ready", "1");
})();
