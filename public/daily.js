// BattleLingo Learn — /daily/ behaviour: the daily question, the 15-second clock,
// the local streak and the share line.
//
// No framework, no network call, no cookie: the question comes from today's date
// and the streak lives in localStorage on this device.
(function () {
  "use strict";

  var dataEl = document.getElementById("daily-data");
  if (!dataEl) return;

  var DATA;
  try {
    DATA = JSON.parse(dataEl.textContent);
  } catch (e) {
    return;
  }

  var QUESTIONS = DATA.questions || [];
  if (!QUESTIONS.length) return;

  var START = DATA.startDate || "2026-12-09";
  var SHARE_URL = DATA.shareUrl || location.href.split("?")[0];
  var STORE_KEY = "bl-daily-v1";
  var LIMIT = 15000;
  var LETTERS = ["A", "B", "C", "D"];
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July",
    "August", "September", "October", "November", "December"];
  var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  var app = document.querySelector("[data-daily]");
  if (!app) return;

  var el = {
    num: document.querySelector("[data-daily-num]"),
    date: document.querySelector("[data-daily-date]"),
    level: document.querySelector("[data-daily-level]"),
    topic: document.querySelector("[data-daily-topic]"),
    timer: document.querySelector("[data-daily-timer]"),
    bar: document.querySelector("[data-daily-bar]"),
    clock: document.querySelector("[data-daily-clock]"),
    clockWrap: document.querySelector(".daily-clock"),
    prompt: document.querySelector("[data-daily-prompt]"),
    sentence: document.querySelector("[data-daily-sentence]"),
    opts: document.querySelector("[data-daily-opts]"),
    startBox: document.querySelector("[data-daily-startbox]"),
    start: document.querySelector("[data-daily-start]"),
    feedback: document.querySelector("[data-daily-feedback]"),
    explain: document.querySelector("[data-daily-explain]"),
    ko: document.querySelector("[data-daily-ko]"),
    ro: document.querySelector("[data-daily-ro]"),
    en: document.querySelector("[data-daily-en]"),
    why: document.querySelector("[data-daily-why]"),
    lesson: document.querySelector("[data-daily-lesson]"),
    result: document.querySelector("[data-daily-result]"),
    verdict: document.querySelector("[data-daily-verdict]"),
    resultTitle: document.querySelector("[data-daily-result-title]"),
    resultSub: document.querySelector("[data-daily-result-sub]"),
    rTime: document.querySelector("[data-daily-rtime]"),
    rStreak: document.querySelector("[data-daily-rstreak]"),
    rNext: document.querySelector("[data-daily-rnext]"),
    shareText: document.querySelector("[data-daily-sharetext]"),
    copy: document.querySelector("[data-daily-copy]"),
    native: document.querySelector("[data-daily-share]"),
    played: document.querySelector("[data-daily-played]"),
    streak: document.querySelector("[data-daily-streak]"),
    best: document.querySelector("[data-daily-best]"),
    today: document.querySelector("[data-daily-today]"),
  };

  var state = { phase: "ready", chosen: -1, t0: 0, raf: 0, ms: 0 };

  /* ------------------------------------------------------------------ dates */

  function pad(n) {
    return (n < 10 ? "0" : "") + n;
  }

  function dayKey(date) {
    return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate());
  }

  function shiftKey(key, days) {
    var parts = key.split("-");
    var d = new Date(Date.UTC(+parts[0], +parts[1] - 1, +parts[2] + days));
    return d.toISOString().slice(0, 10);
  }

  function numberFor(key) {
    var start = Date.parse(START + "T00:00:00Z");
    var day = Date.parse(key + "T00:00:00Z");
    var n = Math.floor((day - start) / 86400000) + 1;
    return n < 1 ? 1 : n;
  }

  function msUntilMidnight() {
    var now = new Date();
    var next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
    return next.getTime() - now.getTime();
  }

  function clockText(ms) {
    var total = Math.max(0, Math.floor(ms / 1000));
    var h = Math.floor(total / 3600);
    var m = Math.floor((total % 3600) / 60);
    var s = total % 60;
    return (h ? h + ":" + pad(m) : pad(m)) + ":" + pad(s);
  }

  function seconds(ms) {
    return (ms / 1000).toFixed(1) + "s";
  }

  /* ------------------------------------------------------------------ store */

  function load() {
    try {
      var raw = window.localStorage.getItem(STORE_KEY);
      if (!raw) return { v: 1, days: {}, best: 0 };
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object" || !parsed.days || typeof parsed.days !== "object") {
        return { v: 1, days: {}, best: 0 };
      }
      return { v: 1, days: parsed.days, best: typeof parsed.best === "number" ? parsed.best : 0 };
    } catch (e) {
      return { v: 1, days: {}, best: 0 };
    }
  }

  function save(store) {
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify(store));
    } catch (e) {
      /* private mode or a full quota — the page still works, the streak just won't persist */
    }
  }

  function streakEndingAt(store, key) {
    var count = 0;
    var cursor = key;
    while (store.days[cursor]) {
      count += 1;
      cursor = shiftKey(cursor, -1);
      if (count > 10000) break;
    }
    return count;
  }

  function prune(store) {
    var keys = Object.keys(store.days).sort();
    var limit = 180;
    while (keys.length > limit) {
      delete store.days[keys.shift()];
    }
    return store;
  }

  /* ------------------------------------------------------------------ render */

  var todayKey = dayKey(new Date());
  var challengeNo = numberFor(todayKey);
  var question = QUESTIONS[(challengeNo - 1) % QUESTIONS.length];

  function renderSentence(filled) {
    el.sentence.textContent = "";
    var parts = String(question.ko).split("___");
    parts.forEach(function (part, index) {
      if (part) el.sentence.appendChild(document.createTextNode(part));
      if (index < parts.length - 1) {
        var blank = document.createElement("span");
        blank.className = "blank";
        blank.textContent = filled || "___";
        el.sentence.appendChild(blank);
      }
    });
  }

  function renderHead() {
    var now = new Date();
    el.num.textContent = String(challengeNo);
    el.date.textContent = DAYS[now.getDay()] + ", " + now.getDate() + " " + MONTHS[now.getMonth()] + " " + now.getFullYear();
    el.level.textContent = question.level;
    el.topic.textContent = question.topic;
    el.prompt.textContent = question.prompt;
    renderSentence();

    el.opts.textContent = "";
    question.choices.forEach(function (text, index) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "dopt";
      btn.dataset.index = String(index);
      btn.setAttribute("aria-disabled", "true");

      var key = document.createElement("span");
      key.className = "k";
      key.setAttribute("aria-hidden", "true");
      key.textContent = LETTERS[index];

      var label = document.createElement("span");
      label.className = "tx";
      label.lang = /[가-힣]/.test(text) ? "ko" : "en";
      label.textContent = text;

      var mark = document.createElement("span");
      mark.className = "mark";
      mark.setAttribute("aria-hidden", "true");

      btn.appendChild(key);
      btn.appendChild(label);
      btn.appendChild(mark);
      btn.addEventListener("click", function () {
        answer(index);
      });
      el.opts.appendChild(btn);
    });
  }

  function currentStreak(store) {
    // The streak you are on right now: today if you have played it, otherwise the run
    // that ended yesterday — which today's attempt can still extend.
    return streakEndingAt(store, store.days[todayKey] ? todayKey : shiftKey(todayKey, -1));
  }

  function paintStats() {
    var store = load();
    var streak = currentStreak(store);
    var played = Object.keys(store.days).length;
    if (el.played) el.played.textContent = String(played);
    if (el.streak) el.streak.textContent = String(streak);
    if (el.best) el.best.textContent = String(Math.max(store.best || 0, streak));
    var today = store.days[todayKey];
    if (el.today) {
      el.today.textContent = today ? seconds(today.ms) : "—";
      el.today.title = today ? (today.correct ? "Solved today" : "Attempted today") : "Not played yet";
    }
    return { store: store, streak: streak };
  }

  /* ------------------------------------------------------------------ timer */

  function paintClock(remaining) {
    var ratio = Math.max(0, Math.min(1, remaining / LIMIT));
    el.bar.style.width = (ratio * 100).toFixed(2) + "%";
    el.clock.textContent = seconds(remaining);
    el.timer.setAttribute("aria-valuenow", String(Math.ceil(remaining / 1000)));
    var low = remaining <= 5000;
    el.timer.classList.toggle("low", low);
    el.clockWrap.classList.toggle("low", low);
  }

  function startClock() {
    state.phase = "playing";
    var value = 3;
    el.startBox.textContent = "";
    var count = document.createElement("div");
    count.className = "daily-countdown";
    count.textContent = String(value);
    el.startBox.appendChild(count);

    var tickDown = setInterval(function () {
      value -= 1;
      if (value > 0) {
        count.textContent = String(value);
        count.style.animation = "none";
        void count.offsetWidth;
        count.style.animation = "";
        return;
      }
      clearInterval(tickDown);
      el.startBox.hidden = true;
      begin();
    }, 700);
  }

  function begin() {
    state.t0 = (window.performance && performance.now) ? performance.now() : Date.now();
    Array.prototype.forEach.call(el.opts.children, function (btn) {
      btn.setAttribute("aria-disabled", "false");
    });
    paintClock(LIMIT);
    var frame = function (now) {
      var elapsed = (now || Date.now()) - state.t0;
      var remaining = LIMIT - elapsed;
      if (remaining <= 0) {
        paintClock(0);
        finish(-1, LIMIT);
        return;
      }
      paintClock(remaining);
      state.raf = window.requestAnimationFrame(frame);
    };
    state.raf = window.requestAnimationFrame(frame);
  }

  function stopClock() {
    if (state.raf) window.cancelAnimationFrame(state.raf);
    state.raf = 0;
  }

  /* ------------------------------------------------------------------ answer */

  function answer(index) {
    if (state.phase === "ready") {
      startClock();
      return;
    }
    if (state.phase !== "playing" || state.chosen !== -1) return;
    var now = (window.performance && performance.now) ? performance.now() : Date.now();
    finish(index, Math.min(LIMIT, now - state.t0));
  }

  function finish(index, ms) {
    state.phase = "done";
    state.chosen = index;
    state.ms = Math.round(ms);
    stopClock();
    paintClock(Math.max(0, LIMIT - state.ms));

    var correct = index === question.answer;
    var record = { n: challengeNo, correct: correct ? 1 : 0, ms: state.ms };

    var loaded = load();
    var already = loaded.days[todayKey];
    if (!already) {
      loaded.days[todayKey] = record;
    } else {
      record = already;
      correct = !!already.correct;
    }
    var streak = streakEndingAt(loaded, todayKey);
    loaded.best = Math.max(loaded.best || 0, streak);
    prune(loaded);
    save(loaded);

    reveal(index, correct, !!already);
    showResult(correct, record, streak, !!already);
    paintStats();
  }

  function reveal(index, correct, replay) {
    el.sentence.classList.add("solved");
    renderSentence(question.choices[question.answer]);

    Array.prototype.forEach.call(el.opts.children, function (btn, position) {
      btn.setAttribute("aria-disabled", "true");
      var mark = btn.querySelector(".mark");
      if (btn instanceof HTMLButtonElement) btn.disabled = true;
      if (position === question.answer) {
        btn.classList.add("is-correct");
        if (mark) mark.textContent = "✓";
      } else if (position === index) {
        btn.classList.add("is-wrong");
        if (mark) mark.textContent = "✕";
      } else {
        btn.classList.add("is-dim");
      }
    });

    var answerText = question.choices[question.answer];
    var line;
    if (replay) {
      line = correct
        ? "You already answered this one — " + seconds(state.ms) + ". Come back at midnight for the next challenge."
        : "You already played today. The answer is " + answerText + " — read the reason once, it sticks.";
    } else if (correct) {
      line = "맞았어요! " + seconds(state.ms) + " — " + question.topic + ".";
    } else if (index === -1) {
      line = "시간 초과! The answer was " + answerText + ".";
    } else {
      line = "Not quite — “" + question.choices[index] + "” doesn't fit here. The answer is " + answerText + ".";
    }

    el.feedback.className = "daily-feedback " + (correct ? "ok" : "bad");
    el.feedback.textContent = line;

    el.ko.textContent = String(question.ko).split("___").join(question.choices[question.answer]);
    el.ro.textContent = question.romanization;
    el.en.textContent = question.en;
    el.why.textContent = question.explain;
    if (question.lesson && question.lesson.path) {
      el.lesson.href = question.lesson.path;
      el.lesson.textContent = "";
      el.lesson.appendChild(document.createTextNode("Read the lesson: " + question.lesson.h1));
      var arrow = document.createElement("span");
      arrow.setAttribute("aria-hidden", "true");
      arrow.textContent = " →";
      el.lesson.appendChild(arrow);
      el.lesson.hidden = false;
    }
    el.explain.hidden = false;
  }

  function shareLine(correct, record, streak) {
    var head = "BattleLingo Daily #" + record.n;
    var time = seconds(record.ms);
    var speed;
    if (correct) {
      speed = "⚡ " + time;
    } else if (record.ms >= LIMIT) {
      speed = "❌ out of time";
    } else {
      speed = "❌ " + time;
    }
    return head + " · " + speed + " · 🔥 " + streak + "-day streak\n" + SHARE_URL;
  }

  function showResult(correct, record, streak, already) {
    el.result.hidden = false;
    el.result.classList.toggle("is-bad", !correct);

    if (already) {
      el.verdict.textContent = correct ? "Already solved today" : "Already played today";
      el.resultTitle.textContent = correct ? "Your result for challenge #" + record.n : "Come back for #" + (record.n + 1);
      el.resultSub.textContent = correct
        ? "You played today's challenge in " + seconds(record.ms) + ". A new one lands at midnight."
        : "Today's attempt is used up — read the explanation above, then try tomorrow's challenge.";
    } else if (correct) {
      el.verdict.textContent = "Correct";
      el.resultTitle.textContent = streak > 1 ? streak + " days in a row 🔥" : "Streak started 🔥";
      el.resultSub.textContent = "You answered in " + seconds(record.ms) + ". Post it, then come back tomorrow to keep the run alive.";
    } else {
      el.verdict.textContent = record.ms >= LIMIT ? "Out of time" : "Missed";
      el.resultTitle.textContent = "Streak still alive at " + streak;
      el.resultSub.textContent = "Showing up is the hard part. The answer and the reason are above — read them once and it sticks.";
    }

    el.rTime.textContent = seconds(record.ms);
    el.rStreak.textContent = String(streak);
    el.rNext.textContent = clockText(msUntilMidnight());
    el.shareText.textContent = shareLine(correct, record, streak);
    if (el.native && navigator.share) el.native.hidden = false;
  }

  /* ------------------------------------------------------------------ share */

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      try {
        var area = document.createElement("textarea");
        area.value = text;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.top = "-1000px";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        var ok = document.execCommand("copy");
        document.body.removeChild(area);
        ok ? resolve() : reject(new Error("copy failed"));
      } catch (error) {
        reject(error);
      }
    });
  }

  function flashCopy(message) {
    var original = "Copy share result";
    el.copy.textContent = message;
    el.copy.classList.add("copied");
    window.setTimeout(function () {
      el.copy.textContent = original;
      el.copy.classList.remove("copied");
    }, 2200);
  }

  el.copy.addEventListener("click", function () {
    copyText(el.shareText.textContent).then(
      function () {
        flashCopy("Copied!");
      },
      function () {
        flashCopy("Select the text above");
      }
    );
  });

  if (el.native) {
    el.native.addEventListener("click", function () {
      navigator.share({
        title: "BattleLingo Daily #" + challengeNo,
        text: el.shareText.textContent,
        url: SHARE_URL,
      }).catch(function () {});
    });
  }

  /* ------------------------------------------------------------------ keys */

  document.addEventListener("keydown", function (event) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    var key = event.key;
    if (state.phase === "ready" && (key === "Enter" || key === " ")) {
      event.preventDefault();
      startClock();
      return;
    }
    if (state.phase !== "playing") return;
    var index = -1;
    var letters = LETTERS.slice(0, question.choices.length);
    var upper = String(key).toUpperCase();
    if (letters.indexOf(upper) !== -1) index = letters.indexOf(upper);
    else if (/^[1-4]$/.test(key)) index = Number(key) - 1;
    if (index >= 0 && index < question.choices.length) {
      event.preventDefault();
      answer(index);
    }
  });

  /* ------------------------------------------------------------------ boot */

  renderHead();
  paintClock(LIMIT);
  el.start.addEventListener("click", startClock);

  var boot = paintStats();
  var playedToday = boot.store.days[todayKey];
  if (playedToday) {
    state.phase = "done";
    state.chosen = -1;
    state.ms = playedToday.ms;
    el.startBox.hidden = true;
    reveal(-1, !!playedToday.correct, true);
    paintClock(Math.max(0, LIMIT - playedToday.ms));
    showResult(!!playedToday.correct, playedToday, boot.streak, true);
  }

  window.setInterval(function () {
    if (el.result.hidden) return;
    el.rNext.textContent = clockText(msUntilMidnight());
  }, 1000);
})();
