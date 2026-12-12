// BattleLingo Learn — /level-test/ behaviour: 5-question test, rank, canvas share card.
// No frameworks, no network calls. Everything it needs is in the page itself.
(function () {
  "use strict";

  var dataEl = document.getElementById("lt-data");
  if (!dataEl) return;

  var DATA;
  try {
    DATA = JSON.parse(dataEl.textContent);
  } catch (e) {
    return;
  }

  var QUESTIONS = DATA.questions;
  var TOTAL = QUESTIONS.length;
  var TIERS = DATA.tiers;
  var ICONS = DATA.icons || {};
  var CTA_URL = DATA.ctaUrl;
  var LESSON_BASE = DATA.lessonBase || "";

  var app = document.querySelector("[data-lt]");
  var intro = app.querySelector('[data-lt-step="intro"]');
  var quiz = app.querySelector('[data-lt-step="quiz"]');
  var result = app.querySelector('[data-lt-step="result"]');

  var el = {
    num: app.querySelector("[data-lt-num]"),
    bar: app.querySelector("[data-lt-bar]"),
    level: app.querySelector("[data-lt-level]"),
    topic: app.querySelector("[data-lt-topic]"),
    prompt: app.querySelector("[data-lt-prompt]"),
    sentence: app.querySelector("[data-lt-sentence]"),
    opts: app.querySelector("[data-lt-opts]"),
    feedback: app.querySelector("[data-lt-feedback]"),
    next: app.querySelector("[data-lt-next]"),
    after: app.querySelector("[data-lt-after]"),
    rankIcon: app.querySelector("[data-lt-rank-icon]"),
    title: app.querySelector("[data-lt-title]"),
    koName: app.querySelector("[data-lt-koname]"),
    score: app.querySelector("[data-lt-score]"),
    levelPill: app.querySelector("[data-lt-level-pill]"),
    tagline: app.querySelector("[data-lt-tagline]"),
    strong: app.querySelector("[data-lt-strong]"),
    weak: app.querySelector("[data-lt-weak]"),
    canvas: document.getElementById("lt-canvas"),
    dl: app.querySelector("[data-lt-download]"),
    copy: app.querySelector("[data-lt-copy]"),
    share: app.querySelector("[data-lt-share]"),
    note: app.querySelector("[data-lt-note]"),
    beat: app.querySelector("[data-lt-beat]"),
  };

  var state = { i: 0, answers: [], locked: false, picked: -1, step: "intro", tier: null, score: 0 };
  var LETTERS = ["A", "B", "C", "D", "E"];
  var FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans CJK KR", "Noto Sans KR", Arial, sans-serif';

  /* ------------------------------------------------------------- language */

  function t(key, vars) {
    return window.BLI18N ? window.BLI18N.t(key, vars) : "";
  }

  function tOr(key, fallback, vars) {
    var value = t(key, vars);
    return value || fallback;
  }

  /** The translated copy of a level-test question, when the language has one. */
  function localized(question) {
    var record = window.BLI18N ? window.BLI18N.record("levelTest", question.id) : null;
    return record || {};
  }

  function field(question, name) {
    var record = localized(question);
    return record[name] || question[name];
  }

  function reasonFor(question, index) {
    var record = localized(question);
    if (record.whys && record.whys[index]) return record.whys[index];
    return question.choices[index].why;
  }

  function tierText(tier, name) {
    var record = window.BLI18N ? window.BLI18N.record("levelTest", tier.id) : null;
    return (record && record[name]) || tier[name];
  }

  /* ------------------------------------------------------------------ helpers */

  function show(step) {
    state.step = step;
    intro.hidden = step !== "intro";
    quiz.hidden = step !== "quiz";
    result.hidden = step !== "result";
    intro.classList.remove("lt-anim");
    result.classList.remove("lt-anim");
    void intro.offsetWidth;
    if (step === "intro") intro.classList.add("lt-anim");
    if (step === "result") result.classList.add("lt-anim");
  }

  function tierFor(score) {
    for (var i = 0; i < TIERS.length; i += 1) {
      if (score >= TIERS[i].min && score <= TIERS[i].max) return TIERS[i];
    }
    return TIERS[TIERS.length - 1];
  }

  function fill(template, score) {
    return String(template).replace(/\{score\}/g, score);
  }

  function shareUrl() {
    var link = document.querySelector('link[rel="canonical"]');
    var base = link ? link.href : location.href;
    return base.split("?")[0].split("#")[0];
  }

  /* ------------------------------------------------------------------ quiz */
  function paintSentence(question) {
    // keep the blank visible, highlight it in brand colour
    el.sentence.textContent = "";
    var parts = question.ko.split("___");
    parts.forEach(function (part, idx) {
      if (part) el.sentence.appendChild(document.createTextNode(part));
      if (idx < parts.length - 1) {
        var blank = document.createElement("span");
        blank.className = "blank";
        blank.textContent = "___";
        el.sentence.appendChild(blank);
      }
    });
  }

  function paintOptions(question) {
    el.opts.textContent = "";
    question.choices.forEach(function (choice, idx) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "lt-opt";
      btn.dataset.index = String(idx);
      btn.setAttribute("translate", "no");

      var key = document.createElement("span");
      key.className = "k";
      key.setAttribute("aria-hidden", "true");
      key.textContent = LETTERS[idx];

      var text = document.createElement("span");
      text.className = "tx";
      text.lang = "ko";
      text.setAttribute("translate", "no");
      text.textContent = choice.text;

      var verdict = document.createElement("span");
      verdict.className = "verdict";
      verdict.setAttribute("aria-hidden", "true");

      btn.appendChild(key);
      btn.appendChild(text);
      btn.appendChild(verdict);
      btn.addEventListener("click", function () {
        answer(idx);
      });
      el.opts.appendChild(btn);
    });
  }

  function paintQuestion() {
    var q = QUESTIONS[state.i];
    el.num.textContent = String(state.i + 1);
    el.bar.style.width = (state.i / TOTAL) * 100 + "%";
    el.bar.parentElement.setAttribute("aria-valuenow", String(state.i + 1));
    el.level.textContent = tOr("level." + q.level, q.level);
    el.topic.textContent = field(q, "topic");
    el.prompt.textContent = field(q, "prompt");
    paintSentence(q);
    paintOptions(q);
    el.next.textContent = state.i === TOTAL - 1 ? t("lt.seeResult") : t("lt.next");
    el.feedback.hidden = true;
    el.feedback.textContent = "";
    el.feedback.className = "lt-fb";
    el.next.hidden = true;
    el.after.hidden = true;
    if (state.locked) paintAnswer();
  }

  function renderQuestion() {
    var q = QUESTIONS[state.i];
    state.locked = false;
    state.picked = -1;
    paintQuestion();

    var panel = quiz.querySelector(".lt-panel");
    panel.classList.remove("lt-anim");
    void panel.offsetWidth;
    panel.classList.add("lt-anim");

    // move focus to the question sentence so a screen reader reads it out
    el.prompt.setAttribute("tabindex", "-1");
    el.prompt.focus({ preventScroll: true });
    void q;
  }

  function paintAnswer() {
    var q = QUESTIONS[state.i];
    var picked = state.picked;
    var right = picked >= 0 && !!q.choices[picked].correct;

    Array.prototype.forEach.call(el.opts.querySelectorAll(".lt-opt"), function (btn, idx) {
      btn.disabled = true;
      var isRight = !!q.choices[idx].correct;
      if (isRight) {
        btn.classList.add("is-right");
        btn.querySelector(".verdict").textContent = t("lt.correct");
      } else if (idx === picked) {
        btn.classList.add("is-wrong");
        btn.querySelector(".verdict").textContent = t("lt.yourPick");
      } else {
        btn.classList.add("is-dim");
      }
    });

    el.feedback.textContent = "";
    el.feedback.className = "lt-fb " + (right ? "ok" : "bad");
    var head = document.createElement("span");
    head.className = "verdict-word";
    head.textContent = right ? t("lt.correctFlag") : t("lt.notQuiteFlag");
    el.feedback.appendChild(head);
    el.feedback.appendChild(document.createTextNode(reasonFor(q, picked)));

    if (!right && q.explain) {
      var more = document.createElement("span");
      more.className = "more";
      more.textContent = field(q, "explain");
      el.feedback.appendChild(more);
    }

    el.feedback.hidden = false;
    el.bar.style.width = ((state.i + 1) / TOTAL) * 100 + "%";
    el.next.hidden = false;
    el.after.hidden = false;
  }

  function answer(picked) {
    if (state.locked) return;
    state.locked = true;
    state.picked = picked;

    var q = QUESTIONS[state.i];
    state.answers[state.i] = !!q.choices[picked].correct;
    paintAnswer();
    el.next.focus({ preventScroll: true });

    // on a phone the feedback can push the next button below the fold
    window.requestAnimationFrame(function () {
      var box = el.next.getBoundingClientRect();
      if (box.bottom > window.innerHeight - 16) {
        el.next.scrollIntoView({ block: "end", behavior: "smooth" });
      }
    });
  }

  function next() {
    if (state.step !== "quiz" || !state.locked) return;
    if (state.i === TOTAL - 1) {
      finish();
      return;
    }
    state.i += 1;
    renderQuestion();
    quiz.querySelector(".lt-top").scrollIntoView({ block: "start", behavior: "smooth" });
  }

  /* ------------------------------------------------------------------ result */

  function finish() {
    var score = state.answers.filter(Boolean).length;
    var tier = tierFor(score);
    state.score = score;
    state.tier = tier;

    paintResult();

    try {
      history.replaceState(null, "", "?score=" + score);
    } catch (e) {
      /* file:// or a locked-down browser — the test still works */
    }

    window.scrollTo({ top: 0, behavior: "auto" });
    el.title.setAttribute("tabindex", "-1");
    el.title.focus({ preventScroll: true });
  }

  /** Everything on the result screen, drawn from state — also used when the language changes. */
  function paintResult() {
    var score = state.score;
    var tier = state.tier;
    if (!tier) return;

    var strong = [];
    var weak = [];
    QUESTIONS.forEach(function (q, idx) {
      (state.answers[idx] ? strong : weak).push(q);
    });

    el.rankIcon.innerHTML = ICONS[tier.icon] || "";
    el.title.textContent = tierText(tier, "title");
    el.koName.textContent = tier.ko;
    // in Korean the rank name is already Korean: one line is enough
    el.koName.hidden = tier.ko === el.title.textContent;
    el.score.textContent = score + " / " + TOTAL;
    el.levelPill.textContent = tier.level + " · " + tierText(tier, "levelLabel");
    el.tagline.textContent = tierText(tier, "tagline");

    buildBreakdown(strong, weak);
    show("result");
    drawCard(el.canvas, {
      score: score,
      total: TOTAL,
      tier: {
        title: tierText(tier, "title"),
        ko: tier.ko,
        level: tier.level,
        levelLabel: tierText(tier, "levelLabel"),
        tagline: tierText(tier, "tagline"),
      },
      strong: strong.map(function (q) {
        return field(q, "topic");
      }),
      weak: weak.map(function (q) {
        return field(q, "topic");
      }),
    });
  }

  function buildBreakdown(strong, weak) {
    el.strong.textContent = "";
    el.weak.textContent = "";

    if (!strong.length) {
      var none = document.createElement("li");
      none.textContent = t("lt.strongNone");
      el.strong.appendChild(none);
    }
    strong.forEach(function (q) {
      var li = document.createElement("li");
      li.appendChild(document.createTextNode(field(q, "topic") + " — "));
      var a = document.createElement("a");
      a.href = LESSON_BASE + "/" + q.lesson.slug + "/";
      a.textContent = t("lt.reviewIt");
      li.appendChild(a);
      el.strong.appendChild(li);
    });

    if (!weak.length) {
      var win = document.createElement("li");
      win.textContent = t("lt.weakNone");
      el.weak.appendChild(win);
      return;
    }
    weak.forEach(function (q) {
      var li = document.createElement("li");
      li.appendChild(document.createTextNode(field(q, "topic") + " — "));
      var a = document.createElement("a");
      a.href = LESSON_BASE + "/" + q.lesson.slug + "/";
      a.textContent = t("lt.readLessonLink", { title: q.lesson.h1 });
      li.appendChild(a);
      el.weak.appendChild(li);
    });
  }

  /* ------------------------------------------------------------------ card */

  function roundRect(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function glow(ctx, x, y, radius, rgb, alpha) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, "rgba(" + rgb + "," + alpha + ")");
    g.addColorStop(1, "rgba(" + rgb + ",0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  function wrap(ctx, text, maxWidth) {
    var words = String(text).split(/\s+/);
    var lines = [];
    var line = "";
    words.forEach(function (word) {
      var probe = line ? line + " " + word : word;
      if (ctx.measureText(probe).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else {
        line = probe;
      }
    });
    if (line) lines.push(line);
    return lines;
  }

  function spaced(ctx, value) {
    try {
      ctx.letterSpacing = value;
    } catch (e) {
      /* older browsers just draw it tighter */
    }
  }

  function drawCard(canvas, m) {
    var W = 1080;
    var H = 1350;
    var M = 84;
    var ctx = canvas.getContext("2d");
    canvas.width = W;
    canvas.height = H;

    // background
    ctx.fillStyle = "#0a0b0f";
    ctx.fillRect(0, 0, W, H);
    glow(ctx, W - 60, 80, 700, "43,75,255", 0.62);
    glow(ctx, 40, H - 40, 760, "255,59,92", 0.42);
    glow(ctx, W / 2, H / 2, 520, "43,75,255", 0.10);

    // faint grid
    ctx.strokeStyle = "rgba(255,255,255,.045)";
    ctx.lineWidth = 1;
    for (var gx = 0; gx <= W; gx += 90) {
      ctx.beginPath();
      ctx.moveTo(gx + 0.5, 0);
      ctx.lineTo(gx + 0.5, H);
      ctx.stroke();
    }
    for (var gy = 0; gy <= H; gy += 90) {
      ctx.beginPath();
      ctx.moveTo(0, gy + 0.5);
      ctx.lineTo(W, gy + 0.5);
      ctx.stroke();
    }

    ctx.textBaseline = "top";

    /* header */
    var grad = ctx.createLinearGradient(M, 84, M + 56, 140);
    grad.addColorStop(0, "#2b4bff");
    grad.addColorStop(1, "#ff3b5c");
    ctx.fillStyle = grad;
    roundRect(ctx, M, 84, 56, 56, 15);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = "800 32px " + FONT;
    ctx.textAlign = "center";
    ctx.fillText("B", M + 28, 96);
    ctx.textAlign = "left";

    ctx.font = "700 27px " + FONT;
    ctx.fillStyle = "#ffffff";
    ctx.fillText("BattleLingo", M + 72, 100);
    var brandW = ctx.measureText("BattleLingo").width;
    ctx.fillStyle = "rgba(255,255,255,.55)";
    ctx.font = "600 27px " + FONT;
    ctx.fillText("Learn", M + 72 + brandW + 10, 100);

    ctx.textAlign = "right";
    ctx.font = "700 17px " + FONT;
    spaced(ctx, "3.2px");
    ctx.fillStyle = "rgba(255,255,255,.55)";
    ctx.fillText(t("lt.canvasKicker") || "KOREAN LEVEL TEST", W - M, 106);
    spaced(ctx, "0px");
    ctx.textAlign = "left";

    ctx.strokeStyle = "rgba(255,255,255,.14)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(M, 184);
    ctx.lineTo(W - M, 184);
    ctx.stroke();

    /* eyebrow */
    ctx.textAlign = "center";
    ctx.font = "800 18px " + FONT;
    spaced(ctx, "7px");
    ctx.fillStyle = "rgba(255,255,255,.52)";
    ctx.fillText(t("lt.canvasEyebrow") || "YOUR KOREAN LEVEL", W / 2, 246);
    spaced(ctx, "0px");

    /* score ring */
    var cx = W / 2;
    var cy = 430;
    var r = 116;
    var lw = 26;
    ctx.lineWidth = lw;
    ctx.strokeStyle = "rgba(255,255,255,.13)";
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    var frac = m.total ? m.score / m.total : 0;
    if (frac > 0) {
      var ringGrad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
      ringGrad.addColorStop(0, "#2b4bff");
      ringGrad.addColorStop(0.55, "#7b5bff");
      ringGrad.addColorStop(1, "#ff3b5c");
      ctx.strokeStyle = ringGrad;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
      ctx.stroke();
      ctx.lineCap = "butt";
    }

    var scoreMain = String(m.score);
    var scoreSmall = "/" + m.total;
    var gap = 8;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.font = "800 96px " + FONT;
    var wScore = ctx.measureText(scoreMain).width;
    ctx.font = "700 40px " + FONT;
    var wTotal = ctx.measureText(scoreSmall).width;
    var startX = cx - (wScore + gap + wTotal) / 2;
    var baseline = cy + 34;
    ctx.font = "800 96px " + FONT;
    ctx.fillStyle = "#ffffff";
    ctx.fillText(scoreMain, startX, baseline);
    ctx.font = "700 40px " + FONT;
    ctx.fillStyle = "rgba(255,255,255,.62)";
    ctx.fillText(scoreSmall, startX + wScore + gap, baseline);
    ctx.textBaseline = "top";

    /* rank title */
    var titleTop = 585;
    ctx.textAlign = "center";
    var titleSize = 62;
    ctx.font = "800 " + titleSize + "px " + FONT;
    var titleLines = wrap(ctx, m.tier.title, W - M * 2 - 40);
    if (titleLines.length > 1) {
      titleSize = 56;
      ctx.font = "800 " + titleSize + "px " + FONT;
      titleLines = wrap(ctx, m.tier.title, W - M * 2 - 40);
    }
    var titleLh = titleSize + 10;
    ctx.fillStyle = "#ffffff";
    titleLines.forEach(function (line, i) {
      ctx.fillText(line, W / 2, titleTop + i * titleLh);
    });
    var y = titleTop + titleLines.length * titleLh;

    /* korean name — skipped when the rank title is already Korean */
    if (m.tier.ko && m.tier.ko !== m.tier.title) {
      ctx.font = "600 34px " + FONT;
      ctx.fillStyle = "rgba(255,255,255,.66)";
      ctx.fillText(m.tier.ko, W / 2, y + 4);
      y += 4 + 42;
    }

    /* level pill */
    var pillText = m.tier.level + "  ·  " + m.tier.levelLabel;
    var pillH = 50;
    ctx.font = "700 23px " + FONT;
    var pillW = ctx.measureText(pillText).width + 52;
    roundRect(ctx, W / 2 - pillW / 2, y + 14, pillW, pillH, pillH / 2);
    ctx.fillStyle = "rgba(255,255,255,.1)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.22)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.fillText(pillText, W / 2, y + 26);
    y += 14 + pillH;

    /* tagline */
    ctx.font = "500 30px " + FONT;
    ctx.fillStyle = "rgba(255,255,255,.74)";
    var tagLines = wrap(ctx, m.tier.tagline, W - M * 2 - 140).slice(0, 2);
    var tagTop = y + 30;
    tagLines.forEach(function (line, i) {
      ctx.fillText(line, W / 2, tagTop + i * 40);
    });
    y = tagTop + tagLines.length * 40;


    /* breakdown — three topics at most keeps the card readable */
    ctx.textAlign = "left";
    var maxW = W - M * 2;

    function topicLine(list, fallback) {
      if (!list.length) return fallback;
      var shown = list.slice(0, 3);
      var extra = list.length - shown.length;
      return shown.join("  ·  ") + (extra > 0 ? "  ·  " + t("lt.canvasMore", { n: extra }) : "");
    }

    function lines(text) {
      return wrap(ctx, text, maxW).slice(0, 2);
    }

    var strongText = topicLine(m.strong, t("lt.canvasShowingUp"));
    var weakText = topicLine(m.weak, t("lt.canvasNothing"));

    ctx.font = "600 27px " + FONT;
    var strongLines = lines(strongText);
    var weakLines = lines(weakText);

    var blockH = 34 + strongLines.length * 35 + 34 + 34 + weakLines.length * 35;
    var footerLimit = H - 132 - 46;
    var slack = footerLimit - (y + 44 + 34 + blockH);
    var blockY = y + 44 + 34 + (slack > 0 ? Math.round(slack * 0.55) : 0);

    function label(text, top) {
      ctx.font = "800 16px " + FONT;
      spaced(ctx, "4.5px");
      ctx.fillStyle = "rgba(255,255,255,.5)";
      ctx.fillText(text, M, top);
      spaced(ctx, "0px");
      ctx.font = "600 27px " + FONT;
      ctx.fillStyle = "rgba(255,255,255,.94)";
    }

    ctx.strokeStyle = "rgba(255,255,255,.14)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(M, blockY - 34);
    ctx.lineTo(W - M, blockY - 34);
    ctx.stroke();

    label(t("lt.canvasStrong") || "STRONG AT", blockY);
    blockY += 34;
    strongLines.forEach(function (line, i) {
      ctx.fillText(line, M, blockY + i * 35);
    });
    blockY += strongLines.length * 35 + 34;

    label(t("lt.canvasWorkOn") || "WORK ON", blockY);
    blockY += 34;
    weakLines.forEach(function (line, i) {
      ctx.fillText(line, M, blockY + i * 35);
    });

    /* footer */
    ctx.strokeStyle = "rgba(255,255,255,.14)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(M, H - 132);
    ctx.lineTo(W - M, H - 132);
    ctx.stroke();

    ctx.font = "800 28px " + FONT;
    ctx.fillStyle = "#ffffff";
    ctx.fillText("battlelingo.com", M, H - 104);

    ctx.textAlign = "right";
    ctx.font = "600 22px " + FONT;
    ctx.fillStyle = "rgba(255,255,255,.6)";
    ctx.fillText(t("lt.canvasFooter") || "5 questions  ·  60 seconds", W - M, H - 100);
    ctx.textAlign = "left";
  }

  /* ------------------------------------------------------------------ share */

  function canvasBlob(callback) {
    if (el.canvas.toBlob) {
      el.canvas.toBlob(function (blob) {
        callback(blob);
      }, "image/png");
      return;
    }
    callback(null);
  }

  function fileName() {
    return "battlelingo-korean-level-" + state.score + "of" + TOTAL + ".png";
  }

  function note(text, tone) {
    if (!el.note) return;
    el.note.textContent = text;
    el.note.className = "lt-note" + (tone ? " " + tone : "");
  }

  function download() {
    canvasBlob(function (blob) {
      if (!blob) {
        note(t("lt.noteBlocked"), "bad");
        return;
      }
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = fileName();
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () {
        URL.revokeObjectURL(url);
      }, 4000);
      note(t("lt.noteSaved"), "ok");
    });
  }

  function copyLink() {
    var link = shareUrl() + "?score=" + state.score;
    var done = function () {
      note(t("lt.noteCopied", { score: state.score, total: TOTAL }), "ok");
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(link).then(done, fallbackCopy);
      return;
    }
    fallbackCopy();

    function fallbackCopy() {
      var ta = document.createElement("textarea");
      ta.value = link;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try {
        ok = document.execCommand("copy");
      } catch (e) {
        ok = false;
      }
      document.body.removeChild(ta);
      if (ok) {
        done();
      } else {
        note(t("lt.noteCopyThis", { url: link }), "");
      }
    }
  }

  function shareCard() {
    var text = fill(tierText(state.tier, "share"), state.score + "/" + TOTAL);
    var url = shareUrl() + "?score=" + state.score;
    canvasBlob(function (blob) {
      var file = null;
      try {
        file = blob ? new File([blob], fileName(), { type: "image/png" }) : null;
      } catch (e) {
        file = null;
      }
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator
          .share({ files: [file], title: t("lt.shareTitle"), text: text })
          .catch(function () {});
      } else if (navigator.share) {
        navigator.share({ title: t("lt.shareTitle"), text: text, url: url }).catch(function () {});
      } else {
        copyLink();
      }
    });
  }

  /* ------------------------------------------------------------------ wiring */

  app.querySelectorAll("[data-lt-start]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      state.i = 0;
      state.answers = [];
      show("quiz");
      renderQuestion();
      window.scrollTo({ top: 0, behavior: "auto" });
    });
  });

  app.querySelectorAll("[data-lt-retry]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      state.i = 0;
      state.answers = [];
      show("quiz");
      renderQuestion();
      window.scrollTo({ top: 0, behavior: "auto" });
    });
  });

  var quit = app.querySelector("[data-lt-quit]");
  if (quit) {
    quit.addEventListener("click", function () {
      show("intro");
      window.scrollTo({ top: 0, behavior: "auto" });
    });
  }

  el.next.addEventListener("click", next);
  el.dl.addEventListener("click", download);
  el.copy.addEventListener("click", copyLink);
  if (el.share) {
    if (navigator.share) {
      el.share.hidden = false;
      el.share.addEventListener("click", shareCard);
    } else {
      el.share.hidden = true;
    }
  }

  document.addEventListener("keydown", function (e) {
    if (state.step !== "quiz") return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (!state.locked) {
      var n = parseInt(e.key, 10);
      if (n >= 1 && n <= QUESTIONS[state.i].choices.length) {
        answer(n - 1);
        e.preventDefault();
        return;
      }
      var letter = LETTERS.indexOf(String(e.key).toUpperCase());
      if (letter !== -1 && letter < QUESTIONS[state.i].choices.length) {
        answer(letter);
        e.preventDefault();
      }
      return;
    }
    if (e.key === "Enter" || e.key === " " || e.key === "ArrowRight") {
      e.preventDefault();
      next();
    }
  });

  /* a shared link carries the sender's score: taunt the visitor with it */
  function paintBeat() {
    var param = /[?&]score=(\d)/.exec(location.search);
    if (!param || !el.beat) return;
    var s = Math.max(0, Math.min(TOTAL, parseInt(param[1], 10)));
    var t2 = tierFor(s);
    el.beat.innerHTML = t("lt.beat", { score: s, total: TOTAL, rank: tierText(t2, "title") });
    el.beat.hidden = false;
  }
  paintBeat();

  /* the sample card in the intro repeats the rank's Korean name only when it differs */
  function paintMock() {
    var title = document.querySelector(".lt-mock-rank");
    var ko = document.querySelector(".lt-mock-ko");
    if (title && ko) ko.hidden = title.textContent.trim() === ko.textContent.trim();
  }
  paintMock();

  /* a language switch redraws everything this file wrote */
  document.addEventListener("bl:lang", function () {
    if (state.step === "quiz") paintQuestion();
    if (state.step === "result") paintResult();
    paintBeat();
    paintMock();
  });
})();
