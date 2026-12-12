/* ==========================================================================
   BattleLingo × 영고 — Academy Arena · game engine
   Three real games on one engine:
     1) 1:1 스피드 배틀  — 8 rounds, 10s clock, combo + speed bonus vs an AI bot
     2) 단어 짝짓기 블리츠 — tap an English word and its Korean meaning
     3) 문장 완성 릴레이 — tap scrambled word blocks into the right order
   ========================================================================== */
(function (global) {
  "use strict";

  var BLA = global.BLA;

  var META = {
    duel: {
      name: "1:1 스피드 배틀",
      short: "1:1 배틀",
      kicker: "1 : 1 · SPEED DUEL",
      blurb: "10초 안에 정답을 고르면 AI 봇보다 먼저 제압. 콤보 × 빠른 정답 가산점.",
      rounds: "8라운드 · 문제당 10초",
      glyph:
        '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 14h11l14 20H42"/><path d="M42 14H31L17 34H6"/><circle cx="24" cy="24" r="3.4" fill="currentColor" stroke="none"/><path d="m12 8 2.5 3L12 14M36 34l-2.5 3 2.5 3"/></svg>'
    },
    match: {
      name: "단어 짝짓기 블리츠",
      short: "단어 블리츠",
      kicker: "BLITZ · WORD MATCH",
      blurb: "영어 단어와 한글 뜻을 최대한 빨리 짝짓기. 콤보가 끊기면 시간을 잃는다.",
      rounds: "75초 · 6쌍 × 여러 세트",
      glyph:
        '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="8" width="16" height="11" rx="2.6"/><rect x="27" y="8" width="16" height="11" rx="2.6"/><rect x="5" y="29" width="16" height="11" rx="2.6"/><rect x="27" y="29" width="16" height="11" rx="2.6"/><path d="M21 13.5h6M21 34.5h6M13 19v10M35 19v10"/></svg>'
    },
    cloze: {
      name: "빈칸 스나이퍼",
      short: "빈칸",
      kicker: "CLOZE · SNIPER",
      blurb: "문장의 빈칸에 들어갈 말을 저격. 12초 안에 정확히 맞히면 보너스.",
      rounds: "5문장 · 문장당 12초",
      glyph:
        '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="24" cy="24" r="13"/><path d="M24 3v8M24 37v8M3 24h8M37 24h8"/><circle cx="24" cy="24" r="3.2" fill="currentColor" stroke="none"/></svg>'
    },
    synonym: {
      name: "동의어·반의어 듀얼",
      short: "유의어",
      kicker: "VOCAB · DUEL",
      blurb: "주어진 단어의 동의어와 반의어를 번갈아 고르는 어휘 대결.",
      rounds: "5라운드 · 라운드당 12초",
      glyph:
        '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 17h30l-7-7M42 31H12l7 7"/><circle cx="14" cy="17" r="2.4" fill="currentColor" stroke="none"/><circle cx="34" cy="31" r="2.4" fill="currentColor" stroke="none"/></svg>'
    },
    grammar: {
      name: "어법·오류 찾기",
      short: "어법",
      kicker: "GRAMMAR · HUNT",
      blurb: "수능·내신 단골 어법 함정. 올바른 문장 하나를 골라내는 정밀 모드.",
      rounds: "4문항 · 문항당 14초",
      glyph:
        '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7 25 6 6L24 16"/><path d="M29 15h13M29 24h13M29 33h9"/></svg>'
    },
    ox: {
      name: "OX 타임어택",
      short: "OX",
      kicker: "OX · BLITZ",
      blurb: "25초 동안 최대한 많은 참·거짓 판정. 연속 정답이 점수를 키운다.",
      rounds: "25초 · 무제한 문항",
      glyph:
        '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="16" cy="24" r="9"/><path d="m33 16 10 16M43 16 33 32"/></svg>'
    },
    team: {
      name: "3:3 팀 대항전",
      short: "3:3 팀전",
      kicker: "3 : 3 · TEAM RELAY",
      blurb: "AI 팀원과 한 팀이 되어 3:3 릴레이. 내 정답이 팀 점수로 바로 붙는다.",
      rounds: "5라운드 · 3인 1팀",
      glyph:
        '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="16" cy="16" r="6"/><circle cx="32" cy="16" r="6"/><circle cx="24" cy="33" r="6"/><path d="M20.8 18.8 22.6 29M27.2 18.8 25.4 29M22 16h4"/></svg>'
    },
    relay: {
      name: "문장 완성 릴레이",
      short: "문장 릴레이",
      kicker: "RELAY · SENTENCE BUILD",
      blurb: "섞인 단어 블록을 순서대로 탭해 문장을 완성. 5문장을 가장 빠르게.",
      rounds: "5문장 · 100초",
      glyph:
        '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="13" height="9" rx="2.4"/><rect x="31" y="11" width="13" height="9" rx="2.4"/><rect x="17.5" y="28" width="13" height="9" rx="2.4"/><path d="M17 15.5h14M10.5 20v12h7M37.5 20v12h-7"/><path d="m20 32.5 3 3 6-7"/></svg>'
    }
  };

  var CIRC = 2 * Math.PI * 52;

  function pad(n) {
    return n < 10 ? "0" + n : String(n);
  }

  /* ------------------------------------------------------------------ Arena */

  function Arena(options) {
    this.root = options.root;
    this.hud = {
      mark: this.root.querySelector("[data-hud-mark]"),
      name: this.root.querySelector("[data-hud-name]"),
      mode: this.root.querySelector("[data-hud-mode]"),
      round: this.root.querySelector("[data-hud-round]"),
      feed: this.root.querySelector("[data-killfeed]"),
      body: this.root.querySelector("[data-arena-body]"),
      sound: this.root.querySelector("[data-sfx]")
    };
    this.school = options.school;
    this.course = options.course || null;
    this.themeId = options.themeId;
    this.onRecord = options.onRecord || function () {};
    this.onExit = options.onExit || function () {};
    this.mode = null;
    this.state = null;
    this.timers = [];
    this.raf = 0;
    this.boundKey = this.handleKey.bind(this);
    this.root.querySelector("[data-arena-exit]").addEventListener("click", this.exit.bind(this));
    this.hud.sound.addEventListener("click", this.toggleSound.bind(this));
    this.syncSound();
  }

  Arena.prototype.syncSound = function () {
    var off = BLA.muted();
    this.hud.sound.setAttribute("aria-pressed", off ? "false" : "true");
    this.hud.sound.setAttribute("aria-label", off ? "소리 켜기" : "소리 끄기");
    this.hud.sound.classList.toggle("is-off", off);
    this.hud.sound.innerHTML = off ? "🔇" : "🔊";
  };

  Arena.prototype.toggleSound = function () {
    BLA.setMuted(!BLA.muted());
    this.syncSound();
    if (!BLA.muted()) BLA.beep("tap");
  };

  Arena.prototype.paintMark = function () {
    var el = this.hud.mark;
    var logo = this.school.logoUrl;
    if (!logo) {
      el.classList.remove("has-logo");
      el.textContent = this.school.mark || this.school.name.slice(0, 1);
      return;
    }
    el.classList.add("has-logo");
    el.innerHTML = '<img src="' + BLA.esc(logo) + '" alt="" decoding="async">';
    var self = this;
    var img = el.querySelector("img");
    if (img) {
      img.addEventListener("error", function () {
        el.classList.remove("has-logo");
        el.textContent = self.school.mark || self.school.name.slice(0, 1);
      });
    }
  };

  Arena.prototype.open = function (mode) {
    this.mode = mode;
    this.root.hidden = false;
    this.root.setAttribute("aria-hidden", "false");
    document.body.classList.add("is-arena");
    document.documentElement.classList.add("is-arena");
    this.paintMark();
    this.hud.name.textContent = this.school.name;
    this.hud.mode.textContent = META[mode].kicker;
    this.hud.round.textContent = "";
    this.clearFeed();
    document.addEventListener("keydown", this.boundKey);
    if (mode === "duel") this.startDuel();
    else if (mode === "match") this.startMatch();
    else if (mode === "relay") this.startRelay();
    else if (mode === "ox") this.startOx();
    else if (mode === "team") this.startTeam();
    else this.startQuiz(mode);
  };

  Arena.prototype.exit = function () {
    this.stopTimers();
    this.root.hidden = true;
    this.root.setAttribute("aria-hidden", "true");
    document.body.classList.remove("is-arena");
    document.documentElement.classList.remove("is-arena");
    this.hud.body.innerHTML = "";
    this.mode = null;
    this.state = null;
    document.removeEventListener("keydown", this.boundKey);
    this.onExit();
  };

  Arena.prototype.stopTimers = function () {
    this.timers.forEach(function (id) {
      clearInterval(id);
      clearTimeout(id);
    });
    this.timers = [];
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
  };

  Arena.prototype.every = function (ms, fn) {
    var id = setInterval(fn, ms);
    this.timers.push(id);
    return id;
  };

  Arena.prototype.after = function (ms, fn) {
    var id = setTimeout(fn, ms);
    this.timers.push(id);
    return id;
  };

  /* -------------------------------------------------------------- kill feed */

  Arena.prototype.clearFeed = function () {
    this.hud.feed.innerHTML = "";
  };

  Arena.prototype.feed = function (html, tone) {
    var row = document.createElement("div");
    row.className = "feed-row" + (tone ? " is-" + tone : "");
    row.innerHTML = html;
    this.hud.feed.appendChild(row);
    var box = this.hud.feed;
    while (box.children.length > 4) box.removeChild(box.firstChild);
    this.after(3200, function () {
      row.classList.add("out");
      setTimeout(function () {
        if (row.parentNode) row.parentNode.removeChild(row);
      }, 400);
    });
  };

  Arena.prototype.shake = function (strong) {
    var el = this.root;
    el.classList.remove("shake", "shake-hard");
    void el.offsetWidth;
    el.classList.add(strong ? "shake-hard" : "shake");
    this.after(420, function () {
      el.classList.remove("shake", "shake-hard");
    });
  };

  Arena.prototype.handleKey = function (event) {
    if (event.key === "Escape") {
      this.exit();
      return;
    }
    if (this.mode !== "duel" || !this.state) return;
    var n = parseInt(event.key, 10);
    if (n >= 1 && n <= 4) {
      var buttons = this.hud.body.querySelectorAll("[data-opt]");
      if (buttons[n - 1]) buttons[n - 1].click();
    }
  };

  /* ================================================================== DUEL */

  Arena.prototype.startDuel = function () {
    var pool = (this.course ? this.course.words : this.school.questions) || [];
    if (pool.length < 4) {
      this.renderNotice("문제가 부족합니다", "관리자에서 문제를 4개 이상 올려 주세요.");
      return;
    }
    var rounds = Math.min(8, pool.length);
    this.state = {
      mode: "duel",
      rounds: rounds,
      idx: 0,
      you: 0,
      bot: 0,
      combo: 0,
      bestCombo: 0,
      correct: 0,
      log: [],
      picked: BLA.shuffle(pool).slice(0, rounds)
    };
    this.hud.round.textContent = "0 / " + rounds;
    this.renderDuelShell();
    this.nextDuelRound();
  };

  Arena.prototype.renderDuelShell = function () {
    var st = this.state;
    this.hud.body.innerHTML =
      '<div class="duel">' +
        '<div class="duel-top">' +
          '<div class="fighter you">' +
            '<span class="fighter-tag">YOU · 생존자</span>' +
            '<b class="fighter-score" data-you>0</b>' +
            '<div class="fighter-pips" data-you-pips></div>' +
          '</div>' +
          '<div class="duel-clock">' +
            '<svg viewBox="0 0 120 120" aria-hidden="true">' +
              '<circle class="clock-track" cx="60" cy="60" r="52"/>' +
              '<circle class="clock-ring" cx="60" cy="60" r="52" stroke-dasharray="' + CIRC.toFixed(1) + '" stroke-dashoffset="0"/>' +
            '</svg>' +
            '<b data-clock>10</b>' +
            '<span class="clock-label">SEC</span>' +
          '</div>' +
          '<div class="fighter bot">' +
            '<span class="fighter-tag">AI BOT · 추격자</span>' +
            '<b class="fighter-score" data-bot>0</b>' +
            '<div class="fighter-pips" data-bot-pips></div>' +
          '</div>' +
        '</div>' +
        '<div class="combo-chip" data-combo hidden>COMBO <b>×1</b></div>' +
        '<div class="q-panel">' +
          '<div class="q-head"><span class="q-idx" data-qidx>Q1</span><span class="q-tip">뜻에 맞는 단어 · 1~4 키</span></div>' +
          '<p class="q-text" data-qtext></p>' +
          '<div class="opts" data-opts></div>' +
          '<p class="q-feedback" role="status" aria-live="polite" data-qfb></p>' +
        '</div>' +
        '<div class="duel-vs"><span>ROUND <b data-round-now>1</b> / ' + st.rounds + '</span><span data-bot-status>봇 대기 중</span></div>' +
      '</div>';
    this.duelEls = {
      you: this.hud.body.querySelector("[data-you]"),
      bot: this.hud.body.querySelector("[data-bot]"),
      youPips: this.hud.body.querySelector("[data-you-pips]"),
      botPips: this.hud.body.querySelector("[data-bot-pips]"),
      clock: this.hud.body.querySelector("[data-clock]"),
      ring: this.hud.body.querySelector(".clock-ring"),
      combo: this.hud.body.querySelector("[data-combo]"),
      qidx: this.hud.body.querySelector("[data-qidx]"),
      qtext: this.hud.body.querySelector("[data-qtext]"),
      opts: this.hud.body.querySelector("[data-opts]"),
      fb: this.hud.body.querySelector("[data-qfb]"),
      roundNow: this.hud.body.querySelector("[data-round-now]"),
      botStatus: this.hud.body.querySelector("[data-bot-status]"),
      panel: this.hud.body.querySelector(".q-panel")
    };
  };

  Arena.prototype.nextDuelRound = function () {
    var st = this.state;
    if (st.idx >= st.rounds) {
      this.finishDuel();
      return;
    }
    var item = st.picked[st.idx];
    var options = BLA.shuffle([{ text: item.a, correct: true }].concat(item.w.map(function (w) {
      return { text: w, correct: false };
    })));
    st.item = item;
    st.options = options;
    st.answered = false;
    st.botAnswered = false;
    st.roundOver = false;
    st.remaining = 10000;
    st.botPlan = {
      at: 2400 + Math.random() * 5600,
      correct: Math.random() < 0.58,
      index: 0
    };
    var wrongs = [0, 1, 2, 3].filter(function (i) { return !options[i].correct; });
    st.botPlan.index = st.botPlan.correct
      ? options.findIndex(function (o) { return o.correct; })
      : wrongs[Math.floor(Math.random() * wrongs.length)];

    var els = this.duelEls;
    els.qidx.textContent = "Q" + (st.idx + 1);
    els.qtext.textContent = item.q;
    els.fb.textContent = "\u00a0";
    els.fb.className = "q-feedback";
    els.botStatus.textContent = "봇 탐색 중…";
    els.roundNow.textContent = String(st.idx + 1);
    this.hud.round.textContent = st.idx + 1 + " / " + st.rounds;
    els.combo.hidden = st.combo < 2;
    if (!els.combo.hidden) els.combo.innerHTML = "COMBO <b>×" + st.combo + "</b>";

    els.opts.innerHTML = options
      .map(function (o, i) {
        return '<button class="opt" type="button" data-opt="' + i + '"><b>' + (i + 1) + "</b><span>" + BLA.esc(o.text) + "</span></button>";
      })
      .join("");
    els.opts.classList.remove("is-locked");

    var self = this;
    els.opts.querySelectorAll("[data-opt]").forEach(function (button) {
      button.addEventListener("click", function () {
        self.answerDuel(parseInt(button.getAttribute("data-opt"), 10));
      });
    });

    var start = performance.now();
    var limit = 10000;
    var tick = function () {
      var left = Math.max(0, limit - (performance.now() - start));
      st.remaining = left;
      if (!st.roundOver) {
        els.clock.textContent = left > 0 ? Math.ceil(left / 1000) : "0";
        els.ring.style.strokeDashoffset = String(CIRC * (1 - left / limit));
        els.clock.classList.toggle("is-low", left <= 3000);
      }
      if (!st.botAnswered && !st.roundOver && performance.now() - start >= st.botPlan.at) {
        self.botAnswer();
      }
      if (left <= 0 && !st.roundOver) {
        self.endDuelRound();
      }
      if (!st.roundOver) self.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  };

  Arena.prototype.answerDuel = function (index) {
    var st = this.state;
    if (!st || st.roundOver || st.answered) return;
    st.answered = true;
    var option = st.options[index];
    var buttons = this.duelEls.opts.querySelectorAll("[data-opt]");
    this.duelEls.opts.classList.add("is-locked");
    buttons.forEach(function (b, i) {
      if (st.options[i].correct) b.classList.add("is-correct");
    });

    if (option.correct) {
      st.combo += 1;
      st.bestCombo = Math.max(st.bestCombo, st.combo);
      st.correct += 1;
      var speed = Math.round((st.remaining / 10000) * 60);
      var mult = 1 + Math.min(st.combo - 1, 5) * 0.1;
      var points = Math.round((100 + speed) * mult);
      st.you += points;
      buttons[index].classList.add("is-picked", "is-good");
      this.popScore(points, "you");
      var blocked = !st.botAnswered;
      this.feed('YOU · 정답 <b>+' + points + "</b>" + (speed > 20 ? " ⚡속도" : "") + (st.combo > 1 ? " · COMBO ×" + st.combo : ""), "good");
      if (blocked) this.feed("YOU ⚡ 봇 제압 <span>응답 차단</span>", "hot");
      this.duelEls.fb.textContent = "+" + points + "점" + (blocked ? " · 봇 제압!" : "");
      this.duelEls.fb.className = "q-feedback is-good";
      BLA.beep("correct");
      if (st.combo >= 2) {
        this.duelEls.combo.hidden = false;
        this.duelEls.combo.innerHTML = "COMBO <b>×" + st.combo + "</b>";
      }
      this.shake(false);
      this.endDuelRound();
    } else {
      st.combo = 0;
      buttons[index].classList.add("is-picked", "is-bad");
      this.duelEls.fb.textContent = "오답 · 정답은 " + st.item.a;
      this.duelEls.fb.className = "q-feedback is-bad";
      this.feed("YOU · 오답 <span>" + BLA.esc(option.text) + "</span>", "bad");
      BLA.beep("wrong");
      this.shake(true);
      this.endDuelRound();
    }
  };

  Arena.prototype.botAnswer = function () {
    var st = this.state;
    st.botAnswered = true;
    var option = st.options[st.botPlan.index];
    if (option.correct) {
      var speed = Math.round((1 - st.botPlan.at / 10000) * 60);
      var points = 100 + speed;
      st.bot += points;
      this.feed("AI BOT · 정답 <b>+" + points + "</b>", "bot");
      this.duelEls.botStatus.textContent = "봇 정답 처리";
    } else {
      this.feed("AI BOT · 오답 <span>" + BLA.esc(option.text) + "</span>", "bot");
      this.duelEls.botStatus.textContent = "봇 오답";
    }
    this.duelEls.you.textContent = String(st.you);
    this.duelEls.bot.textContent = String(st.bot);
  };

  Arena.prototype.endDuelRound = function () {
    var st = this.state;
    if (!st || st.roundOver) return;
    st.roundOver = true;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.hud.round.textContent = st.idx + 1 + " / " + st.rounds;
    if (!st.answered) {
      this.duelEls.fb.textContent = "시간 초과 · 정답은 " + st.item.a;
      this.duelEls.fb.className = "q-feedback is-bad";
      this.feed("TIME OUT · <span>무응답</span>", "bad");
      var self0 = this;
      this.duelEls.opts.querySelectorAll("[data-opt]").forEach(function (b, i) {
        if (self0.state.options[i].correct) b.classList.add("is-correct");
      });
    }
    var you = st.answered && st.options && st.options.findIndex(function (o) { return o.correct; }) >= 0
      ? this.lastPlayerCorrect()
      : false;
    st.log.push({ you: you, bot: st.botAnswered && st.options[st.botPlan.index].correct, combo: st.combo });
    this.duelEls.you.textContent = String(st.you);
    this.duelEls.bot.textContent = String(st.bot);
    this.renderPips();
    var self = this;
    this.after(1050, function () {
      st.idx += 1;
      self.nextDuelRound();
    });
  };

  Arena.prototype.lastPlayerCorrect = function () {
    var st = this.state;
    var picked = this.duelEls.opts.querySelector(".opt.is-picked");
    if (!picked) return false;
    var index = parseInt(picked.getAttribute("data-opt"), 10);
    return Boolean(st.options[index] && st.options[index].correct);
  };

  Arena.prototype.renderPips = function () {
    var st = this.state;
    var you = "";
    var bot = "";
    for (var i = 0; i < st.rounds; i += 1) {
      var entry = st.log[i];
      you += '<i class="' + (entry && entry.you ? "on" : "") + '"></i>';
      bot += '<i class="' + (entry && entry.bot ? "on" : "") + '"></i>';
    }
    this.duelEls.youPips.innerHTML = you;
    this.duelEls.botPips.innerHTML = bot;
  };

  Arena.prototype.popScore = function (points, who) {
    var el = who === "bot" ? this.duelEls.bot : this.duelEls.you;
    var float = document.createElement("span");
    float.className = "float-score";
    float.textContent = "+" + points;
    el.parentNode.appendChild(float);
    this.after(900, function () {
      if (float.parentNode) float.parentNode.removeChild(float);
    });
    this.duelEls.you.textContent = String(this.state.you);
    this.duelEls.bot.textContent = String(this.state.bot);
  };

  Arena.prototype.finishDuel = function () {
    var st = this.state;
    if (!st || st.over) return;
    st.over = true;
    this.stopTimers();
    var win = st.you > st.bot;
    var draw = st.you === st.bot;
    var accuracy = Math.round((st.correct / st.rounds) * 100);
    this.onRecord("duel", {
      best: st.you,
      detail: "정답률 " + accuracy + "% · 최고 콤보 ×" + st.bestCombo
    });
    this.renderResult({
      mode: "duel",
      tone: draw ? "draw" : win ? "win" : "lose",
      title: draw ? "무승부" : win ? "생존자 승리" : "봇에게 제압당했습니다",
      sub: draw ? "막상막하였습니다. 한 라운드만 더!" : win ? "아레나의 마지막 생존자는 당신입니다." : "콤보를 살리면 다음 판은 다릅니다.",
      score: st.you,
      scoreLabel: "내 점수",
      stats: [
        ["봇 점수", st.bot],
        ["정답", st.correct + " / " + st.rounds],
        ["정답률", accuracy + "%"],
        ["최고 콤보", "×" + st.bestCombo]
      ]
    });
    BLA.beep(win ? "win" : "lose");
  };

  /* ================================================================= MATCH */

  Arena.prototype.startMatch = function () {
    var pool = (this.course ? this.course.words : this.school.questions) || [];
    if (pool.length < 4) {
      this.renderNotice("문제가 부족합니다", "관리자에서 문제를 4개 이상 올려 주세요.");
      return;
    }
    this.state = {
      mode: "match",
      time: 75000,
      left: 75000,
      score: 0,
      combo: 0,
      bestCombo: 0,
      set: 0,
      matched: 0,
      pairs: [],
      sel: { left: null, right: null },
      locked: false,
      pool: BLA.shuffle(pool),
      poolAt: 0
    };
    this.hud.round.textContent = "75초";
    this.renderMatchShell();
    this.buildMatchSet();
    this.startMatchClock();
  };

  Arena.prototype.renderMatchShell = function () {
    this.hud.body.innerHTML =
      '<div class="match">' +
        '<div class="match-head">' +
          '<div class="match-stat"><span>세트</span><b data-set>1</b></div>' +
          '<div class="match-clock"><i data-bar></i></div>' +
          '<div class="match-stat right"><span>점수</span><b data-score>0</b></div>' +
        "</div>" +
        '<div class="match-timer"><span data-time>75</span>s <em data-combo-note></em></div>' +
        '<div class="match-board" data-board>' +
          '<div class="match-col" data-col-left></div>' +
          '<div class="match-col" data-col-right></div>' +
        "</div>" +
        '<p class="match-hint">영어 단어와 한글 뜻을 차례로 누르면 짝이 맞춰집니다. 틀리면 콤보가 끊깁니다.</p>' +
      "</div>";
    this.matchEls = {
      set: this.hud.body.querySelector("[data-set]"),
      score: this.hud.body.querySelector("[data-score]"),
      time: this.hud.body.querySelector("[data-time]"),
      bar: this.hud.body.querySelector("[data-bar]"),
      note: this.hud.body.querySelector("[data-combo-note]"),
      left: this.hud.body.querySelector("[data-col-left]"),
      right: this.hud.body.querySelector("[data-col-right]"),
      board: this.hud.body.querySelector("[data-board]")
    };
  };

  Arena.prototype.buildMatchSet = function () {
    var st = this.state;
    var size = Math.min(6, st.pool.length);
    var picked = [];
    for (var i = 0; i < size; i += 1) {
      picked.push(st.pool[(st.poolAt + i) % st.pool.length]);
    }
    st.poolAt = (st.poolAt + size) % st.pool.length;
    st.pairs = BLA.shuffle(picked).map(function (item, index) {
      return { id: "p" + st.set + "_" + index, word: item.a, meaning: item.q };
    });
    st.matched = 0;
    st.sel = { left: null, right: null };
    st.locked = false;
    this.matchEls.set.textContent = String(st.set + 1);
    var left = BLA.shuffle(st.pairs);
    var right = BLA.shuffle(st.pairs);
    var self = this;
    this.matchEls.left.innerHTML = left
      .map(function (pair) {
        return '<button class="tile tile-word" type="button" data-side="left" data-id="' + pair.id + '"><span>' + BLA.esc(pair.word) + "</span></button>";
      })
      .join("");
    this.matchEls.right.innerHTML = right
      .map(function (pair) {
        return '<button class="tile tile-mean" type="button" data-side="right" data-id="' + pair.id + '"><span>' + BLA.esc(pair.meaning) + "</span></button>";
      })
      .join("");
    this.matchEls.board.querySelectorAll(".tile").forEach(function (tile) {
      tile.addEventListener("click", function () {
        self.tapTile(tile);
      });
    });
  };

  Arena.prototype.startMatchClock = function () {
    var st = this.state;
    var self = this;
    var last = performance.now();
    this.every(100, function () {
      var now = performance.now();
      st.left = Math.max(0, st.left - (now - last));
      last = now;
      var seconds = Math.ceil(st.left / 1000);
      self.matchEls.time.textContent = String(seconds);
      self.matchEls.bar.style.width = (st.left / st.time) * 100 + "%";
      self.hud.round.textContent = seconds + "s";
      if (st.left <= 0) self.finishMatch();
    });
  };

  Arena.prototype.tapTile = function (tile) {
    var st = this.state;
    if (!st || st.locked || tile.classList.contains("is-done")) return;
    var side = tile.getAttribute("data-side");
    var id = tile.getAttribute("data-id");
    var column = side === "left" ? this.matchEls.left : this.matchEls.right;
    if (st.sel[side] === id) {
      st.sel[side] = null;
      tile.classList.remove("is-sel");
      return;
    }
    st.sel[side] = id;
    column.querySelectorAll(".tile.is-sel").forEach(function (t) {
      t.classList.remove("is-sel");
    });
    tile.classList.add("is-sel");
    BLA.beep("tap");
    if (st.sel.left && st.sel.right) this.checkPair();
  };

  Arena.prototype.checkPair = function () {
    var st = this.state;
    var self = this;
    var leftEl = this.matchEls.left.querySelector('.tile[data-id="' + st.sel.left + '"]');
    var rightEl = this.matchEls.right.querySelector('.tile[data-id="' + st.sel.right + '"]');
    if (!leftEl || !rightEl) return;
    var match = st.sel.left === st.sel.right;
    st.locked = true;
    if (match) {
      st.combo += 1;
      st.bestCombo = Math.max(st.bestCombo, st.combo);
      var points = 100 + Math.min(st.combo - 1, 5) * 20;
      st.score += points;
      st.matched += 1;
      leftEl.classList.add("is-done", "is-good");
      rightEl.classList.add("is-done", "is-good");
      this.matchEls.score.textContent = String(st.score);
      this.matchEls.note.textContent = st.combo > 1 ? "COMBO ×" + st.combo + " · +" + points : "+" + points;
      this.feed("MATCH · +" + points + (st.combo > 1 ? " · COMBO ×" + st.combo : ""), "good");
      BLA.beep("correct");
      st.sel = { left: null, right: null };
      st.locked = false;
      if (st.matched >= st.pairs.length) {
        st.score += 250;
        st.set += 1;
        this.matchEls.score.textContent = String(st.score);
        this.feed("SET CLEAR · <b>+250</b> 보너스", "hot");
        this.matchEls.note.textContent = "세트 클리어 +250!";
        BLA.beep("round");
        this.after(520, function () {
          self.buildMatchSet();
        });
      }
    } else {
      st.combo = 0;
      st.left = Math.max(0, st.left - 1500);
      leftEl.classList.add("is-bad");
      rightEl.classList.add("is-bad");
      this.matchEls.note.textContent = "짝이 아닙니다 · -1.5초";
      this.feed("MISS · 콤보 리셋 <span>-1.5s</span>", "bad");
      BLA.beep("wrong");
      this.shake(true);
      this.after(420, function () {
        leftEl.classList.remove("is-bad", "is-sel");
        rightEl.classList.remove("is-bad", "is-sel");
        st.sel = { left: null, right: null };
        st.locked = false;
      });
    }
  };

  Arena.prototype.finishMatch = function () {
    var st = this.state;
    if (!st || st.over) return;
    st.over = true;
    this.stopTimers();
    this.onRecord("match", { best: st.score, detail: st.set + "세트 · 최고 콤보 ×" + st.bestCombo });
    this.renderResult({
      mode: "match",
      tone: st.score > 0 ? "win" : "lose",
      verdict: "TIME UP",
      title: "블리츠 종료",
      sub: st.set + "세트를 클리어했습니다. 콤보를 이어 가면 점수가 두 배로 붙습니다.",
      score: st.score,
      scoreLabel: "획득 점수",
      stats: [
        ["클리어 세트", st.set],
        ["최고 콤보", "×" + st.bestCombo],
        ["매칭 성공", st.matched + "쌍"],
        ["남은 시간", "0s"]
      ]
    });
    BLA.beep("round");
  };

  /* ================================================================= RELAY */

  Arena.prototype.startRelay = function () {
    var pool = this.course && this.course.sentences && this.course.sentences.length
      ? this.course.sentences
      : BLA.sentencePool(this.school);
    var sentences = BLA.shuffle(pool).slice(0, 5);
    if (!sentences.length) {
      this.renderNotice("문장이 없습니다", "관리자에서 문제를 올리면 문장 릴레이가 채워집니다.");
      return;
    }
    this.state = {
      mode: "relay",
      sentences: sentences,
      idx: 0,
      score: 0,
      done: 0,
      time: 100000,
      left: 100000,
      words: [],
      placed: [],
      locked: false,
      streak: 0
    };
    this.hud.round.textContent = "0 / " + sentences.length;
    this.renderRelayShell();
    this.loadSentence(0);
    this.startRelayClock();
  };

  Arena.prototype.renderRelayShell = function () {
    this.hud.body.innerHTML =
      '<div class="relay">' +
        '<div class="relay-head">' +
          '<div class="relay-progress"><span data-done>0</span> / <span data-total>5</span> 문장</div>' +
          '<div class="relay-clock"><i data-bar></i></div>' +
          '<div class="relay-score"><span>점수</span><b data-score>0</b></div>' +
        "</div>" +
        '<p class="relay-kicker">단어를 순서대로 탭해 문장을 완성하세요</p>' +
        '<div class="relay-slots" data-slots></div>' +
        '<div class="relay-pool" data-pool></div>' +
        '<div class="relay-actions">' +
          '<button class="relay-reset" type="button" data-reset>다시 놓기</button>' +
          '<span class="relay-time"><b data-time>100</b>초</span>' +
        "</div>" +
        '<p class="relay-feedback" role="status" aria-live="polite" data-fb></p>' +
      "</div>";
    this.relayEls = {
      done: this.hud.body.querySelector("[data-done]"),
      total: this.hud.body.querySelector("[data-total]"),
      bar: this.hud.body.querySelector("[data-bar]"),
      score: this.hud.body.querySelector("[data-score]"),
      slots: this.hud.body.querySelector("[data-slots]"),
      pool: this.hud.body.querySelector("[data-pool]"),
      time: this.hud.body.querySelector("[data-time]"),
      fb: this.hud.body.querySelector("[data-fb]")
    };
    this.relayEls.total.textContent = String(this.state.sentences.length);
    var self = this;
    this.hud.body.querySelector("[data-reset]").addEventListener("click", function () {
      if (!self.state || self.state.locked) return;
      self.resetPlacement();
    });
  };

  Arena.prototype.startRelayClock = function () {
    var st = this.state;
    var self = this;
    var last = performance.now();
    this.every(100, function () {
      var now = performance.now();
      st.left = Math.max(0, st.left - (now - last));
      last = now;
      self.relayEls.time.textContent = String(Math.ceil(st.left / 1000));
      self.relayEls.bar.style.width = (st.left / st.time) * 100 + "%";
      if (st.left <= 0) self.finishRelay();
    });
  };

  Arena.prototype.loadSentence = function (index) {
    var st = this.state;
    if (index >= st.sentences.length) {
      this.finishRelay(true);
      return;
    }
    var sentence = st.sentences[index];
    var clean = sentence.replace(/\s+/g, " ").trim();
    var words = clean.split(" ");
    st.words = words;
    st.placed = [];
    st.locked = false;
    st.idx = index;
    this.relayEls.fb.textContent = "\u00a0";
    this.relayEls.fb.className = "relay-feedback";
    this.hud.round.textContent = index + 1 + " / " + st.sentences.length;
    this.relayEls.done.textContent = String(index);
    var order = BLA.shuffle(words.map(function (w, i) { return { w: w, i: i }; }));
    if (words.length > 2 && order.every(function (o, i) { return o.i === i; })) {
      order = order.slice(1).concat(order.slice(0, 1));
    }
    st.order = order;
    this.renderRelayBoard();
  };

  Arena.prototype.renderRelayBoard = function () {
    var st = this.state;
    var slots = st.words
      .map(function (word, i) {
        var placed = st.placed[i];
        return '<button class="slot' + (placed ? " is-filled" : "") + '" type="button" data-slot="' + i + '">' +
          (placed ? BLA.esc(placed.w) : "<i>" + (i + 1) + "</i>") +
          "</button>";
      })
      .join("");
    this.relayEls.slots.innerHTML = slots;
    var used = st.placed.map(function (p) { return p.key; });
    this.relayEls.pool.innerHTML = st.order
      .filter(function (o) { return used.indexOf(o.i) < 0; })
      .map(function (o) {
        return '<button class="chip" type="button" data-chip="' + o.i + '">' + BLA.esc(o.w) + "</button>";
      })
      .join("") || '<span class="pool-empty">모든 단어를 놓았습니다</span>';
    var self = this;
    this.relayEls.pool.querySelectorAll("[data-chip]").forEach(function (button) {
      button.addEventListener("click", function () {
        self.placeWord(parseInt(button.getAttribute("data-chip"), 10));
      });
    });
    this.relayEls.slots.querySelectorAll("[data-slot]").forEach(function (button) {
      button.addEventListener("click", function () {
        self.removeWord(parseInt(button.getAttribute("data-slot"), 10));
      });
    });
  };

  Arena.prototype.placeWord = function (index) {
    var st = this.state;
    if (!st || st.locked) return;
    var word = st.order.filter(function (o) { return o.i === index; })[0];
    if (!word) return;
    st.placed.push({ w: word.w, key: index });
    BLA.beep("tap");
    this.renderRelayBoard();
    if (st.placed.length === st.words.length) this.checkSentence();
  };

  Arena.prototype.removeWord = function (slotIndex) {
    var st = this.state;
    if (!st || st.locked || slotIndex >= st.placed.length) return;
    st.placed.splice(slotIndex, 1);
    this.renderRelayBoard();
  };

  Arena.prototype.resetPlacement = function () {
    var st = this.state;
    st.placed = [];
    this.relayEls.fb.textContent = "다시 놓았습니다.";
    this.relayEls.fb.className = "relay-feedback";
    this.renderRelayBoard();
  };

  Arena.prototype.checkSentence = function () {
    var st = this.state;
    var self = this;
    st.locked = true;
    var assembled = st.placed.map(function (p) { return p.w; }).join(" ");
    var norm = function (text) {
      return text.toLowerCase().replace(/[.,!?;:]/g, "").replace(/\s+/g, " ").trim();
    };
    if (norm(assembled) === norm(st.words.join(" "))) {
      var speed = Math.round((st.left / st.time) * 60);
      var points = 150 + speed;
      st.score += points;
      st.done += 1;
      st.streak += 1;
      this.relayEls.score.textContent = String(st.score);
      this.relayEls.done.textContent = String(st.done);
      this.relayEls.fb.textContent = "정답! +" + points + "점";
      this.relayEls.fb.className = "relay-feedback is-good";
      this.relayEls.slots.classList.add("is-good");
      this.feed("SENTENCE " + st.done + " · <b>+" + points + "</b>", "good");
      BLA.beep("correct");
      this.after(720, function () {
        self.relayEls.slots.classList.remove("is-good");
        self.loadSentence(st.idx + 1);
      });
    } else {
      st.streak = 0;
      st.left = Math.max(0, st.left - 4000);
      this.relayEls.fb.textContent = "순서가 다릅니다. -4초 후 다시 도전!";
      this.relayEls.fb.className = "relay-feedback is-bad";
      this.relayEls.slots.classList.add("is-bad");
      this.feed("RELAY MISS · <span>-4s</span>", "bad");
      BLA.beep("wrong");
      this.shake(true);
      this.after(760, function () {
        self.relayEls.slots.classList.remove("is-bad");
        st.placed = [];
        st.locked = false;
        self.renderRelayBoard();
        self.relayEls.fb.textContent = "\u00a0";
        self.relayEls.fb.className = "relay-feedback";
      });
    }
  };

  Arena.prototype.finishRelay = function (allDone) {
    var st = this.state;
    if (!st || st.over) return;
    st.over = true;
    this.stopTimers();
    var total = st.sentences.length;
    if (allDone) {
      st.score += 300;
      this.feed("RELAY COMPLETE · <b>+300</b>", "hot");
    }
    this.onRecord("relay", { best: st.score, detail: st.done + "/" + total + " 문장" });
    this.renderResult({
      mode: "relay",
      tone: st.done === total ? "win" : st.done > 0 ? "draw" : "lose",
      verdict: st.done === total ? "CLEAR" : "TIME UP",
      title: st.done === total ? "릴레이 완주" : "시간 종료",
      sub: st.done + "문장을 완성했습니다. 문장이 길어질수록 점수가 크게 붙습니다.",
      score: st.score,
      scoreLabel: "획득 점수",
      stats: [
        ["완성 문장", st.done + " / " + total],
        ["연속 정답", st.streak],
        ["남은 시간", Math.ceil(st.left / 1000) + "s"],
        ["보너스", allDone ? "+300" : "—"]
      ]
    });
    BLA.beep(st.done ? "win" : "lose");
  };

  /* ================================================================ shared */

  Arena.prototype.renderNotice = function (title, body) {
    this.hud.body.innerHTML =
      '<div class="notice"><h2>' + BLA.esc(title) + "</h2><p>" + BLA.esc(body) + "</p>" +
      '<button class="btn btn-primary" type="button" data-arena-exit>돌아가기</button></div>';
    this.hud.body.querySelector("[data-arena-exit]").addEventListener("click", this.exit.bind(this));
  };

  Arena.prototype.renderResult = function (data) {
    var mode = META[data.mode];
    var stats = data.stats
      .map(function (s) {
        return '<div class="result-stat"><span>' + BLA.esc(s[0]) + "</span><b>" + BLA.esc(String(s[1])) + "</b></div>";
      })
      .join("");
    var verdict = data.verdict || { win: "VICTORY", lose: "DEFEAT", draw: "DRAW" }[data.tone] || "RESULT";
    this.hud.body.innerHTML =
      '<div class="result is-' + data.tone + '">' +
        '<span class="result-verdict">' + verdict + "</span>" +
        '<h2 class="result-title">' + BLA.esc(data.title) + "</h2>" +
        '<p class="result-sub">' + BLA.esc(data.sub) + "</p>" +
        '<div class="result-score"><span>' + BLA.esc(data.scoreLabel) + "</span><b>" + data.score + "</b><em>점</em></div>" +
        '<div class="result-stats">' + stats + "</div>" +
        '<div class="result-actions">' +
          '<button class="btn btn-primary" type="button" data-again>다시 도전</button>' +
          '<button class="btn btn-ghost" type="button" data-pick>다른 게임 고르기</button>' +
          '<button class="btn btn-ghost" type="button" data-arena-exit>나가기</button>' +
        "</div>" +
        '<p class="result-foot">' + BLA.esc(mode.name) + " · " + BLA.esc(this.school.name) + "</p>" +
      "</div>";
    var self = this;
    this.hud.body.querySelector("[data-again]").addEventListener("click", function () {
      self.open(data.mode);
    });
    this.hud.body.querySelector("[data-pick]").addEventListener("click", function () {
      self.exit();
    });
    this.hud.body.querySelector("[data-arena-exit]").addEventListener("click", function () {
      self.exit();
    });
  };


  /* ============================================================ QUIZ MODES
     빈칸 스나이퍼 · 동의어·반의어 듀얼 · 어법·오류 찾기
     One 12–14s round loop: prompt, body, four options, combo + speed bonus. */

  function clozeItems(sentences) {
    var stop = {
      the: 1, a: 1, an: 1, to: 1, of: 1, and: 1, in: 1, for: 1, is: 1, are: 1, was: 1, were: 1,
      my: 1, by: 1, on: 1, at: 1, it: 1, that: 1, this: 1, with: 1, as: 1, be: 1, we: 1, i: 1,
      you: 1, they: 1, he: 1, she: 1, our: 1, their: 1, his: 1, her: 1, from: 1, when: 1, than: 1
    };
    var pool = [];
    sentences.forEach(function (sentence) {
      sentence.replace(/[.,!?;:]/g, "").split(/\s+/).forEach(function (word) {
        if (word.length >= 4 && !stop[word.toLowerCase()]) pool.push(word);
      });
    });
    return sentences.map(function (sentence) {
      var words = sentence.split(" ");
      var best = 0;
      words.forEach(function (word, i) {
        var clean = word.replace(/[.,!?;:]/g, "").length;
        var bestClean = words[best].replace(/[.,!?;:]/g, "").length;
        if (clean > bestClean) best = i;
      });
      var raw = words[best];
      var answer = raw.replace(/[.,!?;:]+$/, "");
      var wrongs = [];
      BLA.shuffle(pool).forEach(function (candidate) {
        if (wrongs.length >= 3) return;
        if (candidate.toLowerCase() === answer.toLowerCase()) return;
        if (wrongs.some(function (x) { return x.toLowerCase() === candidate.toLowerCase(); })) return;
        wrongs.push(candidate);
      });
      while (wrongs.length < 3) wrongs.push(["another", "sentence", "option"][wrongs.length]);
      var body = words
        .map(function (word, i) {
          if (i !== best) return BLA.esc(word);
          return '<span class="blank" aria-label="빈칸"></span>';
        })
        .join(" ");
      return {
        tag: "빈칸",
        prompt: "빈칸에 알맞은 말은?",
        body: body,
        big: false,
        long: false,
        options: BLA.shuffle(
          [{ text: answer, correct: true }].concat(wrongs.map(function (w) { return { text: w, correct: false }; }))
        )
      };
    });
  }

  function synonymItems(list) {
    return list.map(function (item) {
      var near = item.kind !== "ant";
      return {
        tag: near ? "동의어" : "반의어",
        prompt: near ? "다음 단어와 뜻이 가장 가까운 것은?" : "다음 단어와 뜻이 가장 먼 것은?",
        body: BLA.esc(item.q),
        big: true,
        long: false,
        options: BLA.shuffle(
          [{ text: item.a, correct: true }].concat(item.w.map(function (w) { return { text: w, correct: false }; }))
        )
      };
    });
  }

  function grammarItems(list) {
    return list.map(function (item) {
      return {
        tag: "어법",
        prompt: item.q,
        body: "",
        big: false,
        long: true,
        options: BLA.shuffle(
          [{ text: item.a, correct: true }].concat(item.w.map(function (w) { return { text: w, correct: false }; }))
        )
      };
    });
  }

  Arena.prototype.startQuiz = function (mode) {
    var course = this.course || { sentences: [], synonym: [], grammar: [] };
    var items = [];
    var timeLimit = 12000;
    if (mode === "cloze") {
      items = clozeItems(course.sentences || []).slice(0, 5);
    } else if (mode === "synonym") {
      items = synonymItems(course.synonym || []).slice(0, 5);
    } else {
      items = grammarItems(course.grammar || []).slice(0, 4);
      timeLimit = 14000;
    }
    if (!items.length) {
      this.renderNotice("문제가 부족합니다", "이 코스에는 아직 문제가 없습니다. 다른 코스를 고르거나 관리자에서 문제를 올려 주세요.");
      return;
    }
    this.state = {
      mode: mode,
      items: items,
      idx: 0,
      score: 0,
      combo: 0,
      bestCombo: 0,
      correct: 0,
      timeLimit: timeLimit,
      left: timeLimit,
      answered: false,
      over: false
    };
    this.renderQuizShell(mode);
    this.nextQuizRound();
    this.startQuizClock();
  };

  Arena.prototype.renderQuizShell = function (mode) {
    this.hud.body.innerHTML =
      '<div class="qmode">' +
        '<div class="qm-head">' +
          '<span class="qm-kicker">' + BLA.esc(META[mode].kicker) + "</span>" +
          '<div class="qm-bar"><i data-qm-bar></i></div>' +
          '<span class="qm-score"><b data-qm-score>0</b><em>점</em></span>' +
        "</div>" +
        '<div class="qm-panel">' +
          '<div class="qm-row">' +
            '<span class="q-idx" data-qm-tag>Q1</span>' +
            '<span class="qm-tag" data-qm-kind>빈칸</span>' +
            '<span class="qm-clock"><b data-qm-time>12s</b></span>' +
          "</div>" +
          '<p class="qm-prompt" data-qm-prompt></p>' +
          '<p class="qm-body" data-qm-body></p>' +
          '<div class="opts" data-qm-opts></div>' +
          '<p class="q-feedback" data-qm-fb></p>' +
        "</div>" +
        '<div class="qm-foot"><span data-qm-index>1 / 5</span><span data-qm-combo>COMBO ×1</span></div>' +
      "</div>";
    this.qmEls = {
      bar: this.hud.body.querySelector("[data-qm-bar]"),
      score: this.hud.body.querySelector("[data-qm-score]"),
      tag: this.hud.body.querySelector("[data-qm-tag]"),
      kind: this.hud.body.querySelector("[data-qm-kind]"),
      time: this.hud.body.querySelector("[data-qm-time]"),
      prompt: this.hud.body.querySelector("[data-qm-prompt]"),
      body: this.hud.body.querySelector("[data-qm-body]"),
      opts: this.hud.body.querySelector("[data-qm-opts]"),
      fb: this.hud.body.querySelector("[data-qm-fb]"),
      index: this.hud.body.querySelector("[data-qm-index]"),
      combo: this.hud.body.querySelector("[data-qm-combo]"),
      panel: this.hud.body.querySelector(".qm-panel")
    };
  };

  Arena.prototype.startQuizClock = function () {
    var st = this.state;
    var self = this;
    var last = performance.now();
    this.every(100, function () {
      var now = performance.now();
      if (!st || st.over) return;
      if (st.answered) {
        last = now;
        return;
      }
      st.left = Math.max(0, st.left - (now - last));
      last = now;
      if (self.qmEls) {
        self.qmEls.time.textContent = Math.ceil(st.left / 1000) + "s";
        self.qmEls.bar.style.width = (st.left / st.timeLimit) * 100 + "%";
        self.qmEls.time.classList.toggle("is-low", st.left <= 3000);
      }
      if (st.left <= 0) self.timeoutQuiz();
    });
  };

  Arena.prototype.nextQuizRound = function () {
    var st = this.state;
    if (!st) return;
    if (st.idx >= st.items.length) {
      this.finishQuiz();
      return;
    }
    var item = st.items[st.idx];
    st.current = item;
    st.answered = false;
    st.left = st.timeLimit;
    var els = this.qmEls;
    els.tag.textContent = "Q" + (st.idx + 1);
    els.kind.textContent = item.tag;
    els.prompt.textContent = item.prompt;
    els.body.className = "qm-body" + (item.big ? " is-word" : "");
    if (item.big) els.body.textContent = item.body;
    else els.body.innerHTML = item.body || "";
    els.fb.textContent = "\u00a0";
    els.fb.className = "q-feedback";
    els.index.textContent = st.idx + 1 + " / " + st.items.length;
    els.combo.textContent = st.combo > 1 ? "COMBO ×" + st.combo : "";
    els.time.textContent = Math.ceil(st.timeLimit / 1000) + "s";
    els.bar.style.width = "100%";
    els.opts.className = "opts" + (item.long ? " is-long" : "");
    els.opts.innerHTML = item.options
      .map(function (option, i) {
        return '<button class="opt" type="button" data-qopt="' + i + '"><b>' + (i + 1) + "</b><span>" + BLA.esc(option.text) + "</span></button>";
      })
      .join("");
    var self = this;
    els.opts.querySelectorAll("[data-qopt]").forEach(function (button) {
      button.addEventListener("click", function () {
        self.answerQuiz(parseInt(button.getAttribute("data-qopt"), 10));
      });
    });
    this.hud.round.textContent = st.idx + 1 + " / " + st.items.length;
  };

  Arena.prototype.answerQuiz = function (index) {
    var st = this.state;
    if (!st || st.answered || st.over) return;
    st.answered = true;
    var item = st.current;
    var option = item.options[index];
    var buttons = this.qmEls.opts.querySelectorAll("[data-qopt]");
    buttons.forEach(function (button, i) {
      if (item.options[i].correct) button.classList.add("is-correct");
    });
    if (option.correct) {
      st.combo += 1;
      st.bestCombo = Math.max(st.bestCombo, st.combo);
      st.correct += 1;
      var speed = Math.round((st.left / st.timeLimit) * 40);
      var mult = 1 + Math.min(st.combo - 1, 5) * 0.1;
      var points = Math.round((100 + speed) * mult);
      st.score += points;
      buttons[index].classList.add("is-picked", "is-good");
      this.qmEls.score.textContent = String(st.score);
      this.qmEls.fb.textContent = "정답 +" + points + (st.combo > 1 ? " · COMBO ×" + st.combo : "");
      this.qmEls.fb.className = "q-feedback is-good";
      this.qmEls.combo.textContent = st.combo > 1 ? "COMBO ×" + st.combo : "";
      this.feed("HIT · <b>+" + points + "</b>" + (speed > 20 ? " ⚡속도" : ""), "good");
      BLA.beep("correct");
      this.shake(false);
      var self = this;
      this.after(900, function () {
        st.idx += 1;
        self.nextQuizRound();
      });
    } else {
      st.combo = 0;
      buttons[index].classList.add("is-picked", "is-bad");
      this.qmEls.fb.textContent = "오답 · 정답은 " + item.options.filter(function (o) { return o.correct; })[0].text;
      this.qmEls.fb.className = "q-feedback is-bad";
      this.qmEls.combo.textContent = "";
      this.feed("MISS · <span>" + BLA.esc(option.text) + "</span>", "bad");
      BLA.beep("wrong");
      this.shake(true);
      var self2 = this;
      this.after(1100, function () {
        st.idx += 1;
        self2.nextQuizRound();
      });
    }
  };

  Arena.prototype.timeoutQuiz = function () {
    var st = this.state;
    if (!st || st.answered || st.over) return;
    st.answered = true;
    var item = st.current;
    this.qmEls.opts.querySelectorAll("[data-qopt]").forEach(function (button, i) {
      if (item.options[i].correct) button.classList.add("is-correct");
    });
    this.qmEls.fb.textContent = "시간 초과 · 정답은 " + item.options.filter(function (o) { return o.correct; })[0].text;
    this.qmEls.fb.className = "q-feedback is-bad";
    this.feed("TIME OUT · <span>무응답</span>", "bad");
    BLA.beep("wrong");
    var self = this;
    this.after(1200, function () {
      st.idx += 1;
      self.nextQuizRound();
    });
  };

  Arena.prototype.finishQuiz = function () {
    var st = this.state;
    if (!st || st.over) return;
    st.over = true;
    this.stopTimers();
    var total = st.items.length;
    var accuracy = Math.round((st.correct / total) * 100);
    this.onRecord(st.mode, {
      best: st.score,
      detail: st.correct + "/" + total + " 정답 · 최고 콤보 ×" + st.bestCombo
    });
    this.renderResult({
      mode: st.mode,
      tone: accuracy >= 70 ? "win" : accuracy > 0 ? "draw" : "lose",
      verdict: accuracy === 100 ? "PERFECT" : accuracy >= 70 ? "CLEAR" : accuracy > 0 ? "CLOSE" : "MISS",
      title: accuracy === 100 ? "완벽한 라운드" : accuracy >= 70 ? "목표 달성" : "다시 조준",
      sub: accuracy === 100 ? "모든 문항을 정확히 맞혔습니다." : "콤보를 이어 가면 점수가 크게 붙습니다.",
      score: st.score,
      scoreLabel: "획득 점수",
      stats: [
        ["정답", st.correct + " / " + total],
        ["정답률", accuracy + "%"],
        ["최고 콤보", "×" + st.bestCombo],
        ["코스", this.course ? this.course.short : "학원"]
      ]
    });
    BLA.beep(accuracy >= 70 ? "win" : "lose");
  };

  /* ================================================================== OX */

  Arena.prototype.startOx = function () {
    var course = this.course || {};
    var items = (course.ox || []).slice();
    if (items.length < 4) {
      this.renderNotice("문제가 부족합니다", "이 코스에는 OX 문항을 만들 단어가 부족합니다.");
      return;
    }
    this.state = {
      mode: "ox",
      items: BLA.shuffle(items).concat(BLA.shuffle(items)),
      idx: 0,
      score: 0,
      streak: 0,
      best: 0,
      correct: 0,
      total: 0,
      left: 25000,
      locked: false,
      over: false
    };
    this.hud.body.innerHTML =
      '<div class="oxmode">' +
        '<div class="qm-head">' +
          '<span class="qm-kicker">OX · BLITZ</span>' +
          '<div class="qm-bar"><i data-ox-bar></i></div>' +
          '<span class="qm-score"><b data-ox-score>0</b><em>점</em></span>' +
        "</div>" +
        '<div class="ox-panel">' +
          '<span class="ox-time"><b data-ox-time>25</b>초</span>' +
          '<p class="ox-statement" data-ox-text></p>' +
          '<div class="ox-answers">' +
            '<button class="ox-btn is-o" type="button" data-ox="true"><span>O</span><em>맞다</em></button>' +
            '<button class="ox-btn is-x" type="button" data-ox="false"><span>X</span><em>틀리다</em></button>' +
          "</div>" +
          '<p class="ox-feedback" data-ox-fb></p>' +
        "</div>" +
        '<div class="qm-foot"><span data-ox-streak>연속 정답 0</span><span data-ox-count>0문항 판정</span></div>' +
      "</div>";
    this.oxEls = {
      bar: this.hud.body.querySelector("[data-ox-bar]"),
      score: this.hud.body.querySelector("[data-ox-score]"),
      time: this.hud.body.querySelector("[data-ox-time]"),
      text: this.hud.body.querySelector("[data-ox-text]"),
      fb: this.hud.body.querySelector("[data-ox-fb]"),
      streak: this.hud.body.querySelector("[data-ox-streak]"),
      count: this.hud.body.querySelector("[data-ox-count]"),
      o: this.hud.body.querySelector('[data-ox="true"]'),
      x: this.hud.body.querySelector('[data-ox="false"]')
    };
    var self = this;
    [this.oxEls.o, this.oxEls.x].forEach(function (button) {
      button.addEventListener("click", function () {
        self.answerOx(button.getAttribute("data-ox") === "true");
      });
    });
    this.nextOx();
    this.startOxClock();
  };

  Arena.prototype.nextOx = function () {
    var st = this.state;
    if (!st || st.over) return;
    if (st.idx >= st.items.length) st.idx = 0;
    st.current = st.items[st.idx];
    st.locked = false;
    this.oxEls.text.textContent = st.current.text;
    this.oxEls.fb.textContent = "\u00a0";
    this.oxEls.fb.className = "ox-feedback";
    this.oxEls.o.classList.remove("is-correct", "is-bad");
    this.oxEls.x.classList.remove("is-correct", "is-bad");
    this.oxEls.count.textContent = st.total + "문항 판정";
    this.hud.round.textContent = "";
  };

  Arena.prototype.answerOx = function (value) {
    var st = this.state;
    if (!st || st.locked || st.over) return;
    st.locked = true;
    var item = st.current;
    st.total += 1;
    var correct = item.answer === value;
    (value ? this.oxEls.o : this.oxEls.x).classList.add(correct ? "is-correct" : "is-bad");
    if (correct) {
      st.correct += 1;
      st.streak += 1;
      st.best = Math.max(st.best, st.streak);
      var points = 100 + Math.min(st.streak, 10) * 20;
      st.score += points;
      this.oxEls.score.textContent = String(st.score);
      this.oxEls.fb.textContent = "정답 +" + points;
      this.oxEls.fb.className = "ox-feedback is-good";
      this.oxEls.streak.textContent = "연속 정답 " + st.streak;
      this.feed("O/X HIT · <b>+" + points + "</b>", "good");
      BLA.beep("correct");
    } else {
      st.streak = 0;
      this.oxEls.fb.textContent = "오답 · " + item.why;
      this.oxEls.fb.className = "ox-feedback is-bad";
      this.oxEls.streak.textContent = "연속 정답 0";
      this.feed("O/X MISS · <span>" + BLA.esc(item.why) + "</span>", "bad");
      BLA.beep("wrong");
      this.shake(true);
    }
    this.oxEls.count.textContent = st.total + "문항 판정";
    var self = this;
    this.after(correct ? 380 : 760, function () {
      st.idx += 1;
      self.nextOx();
    });
  };

  Arena.prototype.startOxClock = function () {
    var st = this.state;
    var self = this;
    var last = performance.now();
    this.every(100, function () {
      if (!st || st.over) return;
      var now = performance.now();
      st.left = Math.max(0, st.left - (now - last));
      last = now;
      self.oxEls.time.textContent = String(Math.ceil(st.left / 1000));
      self.oxEls.bar.style.width = (st.left / 25000) * 100 + "%";
      if (st.left <= 0) self.finishOx();
    });
  };

  Arena.prototype.finishOx = function () {
    var st = this.state;
    if (!st || st.over) return;
    st.over = true;
    this.stopTimers();
    this.onRecord("ox", { best: st.score, detail: st.total + "문항 · 최고 연속 " + st.best });
    this.renderResult({
      mode: "ox",
      tone: st.score > 0 ? "win" : "lose",
      verdict: "TIME UP",
      title: "OX 종료",
      sub: st.total + "문항을 판정했습니다. 연속 정답이 길어질수록 점수가 커집니다.",
      score: st.score,
      scoreLabel: "획득 점수",
      stats: [
        ["판정", st.total + "문항"],
        ["정답", st.correct],
        ["최고 연속", st.best],
        ["코스", this.course ? this.course.short : "학원"]
      ]
    });
    BLA.beep("round");
  };

  /* ============================================================== 3 : 3 */

  Arena.prototype.startTeam = function () {
    var pool = (this.course ? this.course.words : this.school.questions) || [];
    if (pool.length < 4) {
      this.renderNotice("문제가 부족합니다", "관리자에서 문제를 4개 이상 올려 주세요.");
      return;
    }
    var rounds = Math.min(5, pool.length);
    this.state = {
      mode: "team",
      rounds: rounds,
      idx: 0,
      items: BLA.shuffle(pool).slice(0, rounds),
      a: [{ name: "나", you: true, pts: 0 }, { name: "지수", pts: 0 }, { name: "민준", pts: 0 }],
      b: [{ name: "서연", pts: 0 }, { name: "도윤", pts: 0 }, { name: "하은", pts: 0 }],
      scoreA: 0,
      scoreB: 0,
      correct: 0,
      answered: false,
      left: 12000,
      timeLimit: 12000,
      over: false
    };
    this.teamEls = null;
    this.hud.body.innerHTML =
      '<div class="teammode">' +
        '<div class="team-top">' +
          '<div class="team-side a"><div class="team-label"><span>A팀</span><b data-team-a>0</b></div><div class="team-members" data-team-am></div></div>' +
          '<div class="team-vs"><span>VS</span><em data-team-round>1 / ' + rounds + "</em></div>" +
          '<div class="team-side b"><div class="team-label"><span>B팀</span><b data-team-b>0</b></div><div class="team-members" data-team-bm></div></div>' +
        "</div>" +
        '<div class="qm-panel">' +
          '<div class="qm-row"><span class="q-idx" data-team-qidx>Q1</span><span class="qm-tag">TEAM</span><span class="qm-clock"><b data-team-time>12s</b></span></div>' +
          '<p class="qm-prompt">뜻에 맞는 단어를 고르면 우리 팀 점수로 바로 붙습니다</p>' +
          '<p class="qm-body" data-team-q></p>' +
          '<div class="opts" data-team-opts></div>' +
          '<p class="q-feedback" data-team-fb></p>' +
        "</div>" +
      "</div>";
    this.teamEls = {
      a: this.hud.body.querySelector("[data-team-a]"),
      b: this.hud.body.querySelector("[data-team-b]"),
      am: this.hud.body.querySelector("[data-team-am]"),
      bm: this.hud.body.querySelector("[data-team-bm]"),
      round: this.hud.body.querySelector("[data-team-round]"),
      qidx: this.hud.body.querySelector("[data-team-qidx]"),
      time: this.hud.body.querySelector("[data-team-time]"),
      q: this.hud.body.querySelector("[data-team-q]"),
      opts: this.hud.body.querySelector("[data-team-opts]"),
      fb: this.hud.body.querySelector("[data-team-fb]")
    };
    this.renderTeamMembers();
    this.nextTeamRound();
    this.startTeamClock();
  };

  Arena.prototype.renderTeamMembers = function () {
    var st = this.state;
    var self = this;
    var chip = function (member, side, index) {
      return (
        '<span class="member' + (member.lit ? " is-lit" : "") + (member.you ? " is-you" : "") + '">' +
          "<i>" + BLA.esc(member.name) + "</i><b>" + member.pts + "</b></span>"
      );
    };
    this.teamEls.am.innerHTML = st.a.map(function (m, i) { return chip(m, "a", i); }).join("");
    this.teamEls.bm.innerHTML = st.b.map(function (m, i) { return chip(m, "b", i); }).join("");
    this.teamEls.a.textContent = String(st.scoreA);
    this.teamEls.b.textContent = String(st.scoreB);
  };

  Arena.prototype.nextTeamRound = function () {
    var st = this.state;
    if (!st) return;
    if (st.idx >= st.rounds) {
      this.finishTeam();
      return;
    }
    var item = st.items[st.idx];
    st.current = item;
    st.answered = false;
    st.left = st.timeLimit;
    st.a.concat(st.b).forEach(function (m) { m.lit = false; });
    this.renderTeamMembers();
    this.teamEls.round.textContent = st.idx + 1 + " / " + st.rounds;
    this.teamEls.qidx.textContent = "Q" + (st.idx + 1);
    this.teamEls.q.textContent = item.q;
    this.teamEls.fb.textContent = "\u00a0";
    this.teamEls.fb.className = "q-feedback";
    this.teamEls.time.textContent = Math.ceil(st.timeLimit / 1000) + "s";
    var options = BLA.shuffle([{ text: item.a, correct: true }].concat(item.w.map(function (w) {
      return { text: w, correct: false };
    })));
    st.options = options;
    this.teamEls.opts.innerHTML = options
      .map(function (option, i) {
        return '<button class="opt" type="button" data-topt="' + i + '"><b>' + (i + 1) + "</b><span>" + BLA.esc(option.text) + "</span></button>";
      })
      .join("");
    var self = this;
    this.teamEls.opts.querySelectorAll("[data-topt]").forEach(function (button) {
      button.addEventListener("click", function () {
        self.answerTeam(parseInt(button.getAttribute("data-topt"), 10));
      });
    });
    this.hud.round.textContent = st.idx + 1 + " / " + st.rounds;
  };

  Arena.prototype.answerTeam = function (index) {
    var st = this.state;
    if (!st || st.answered || st.over) return;
    st.answered = true;
    var option = st.options[index];
    this.teamEls.opts.querySelectorAll("[data-topt]").forEach(function (button, i) {
      if (st.options[i].correct) button.classList.add("is-correct");
    });
    if (option.correct) {
      st.correct += 1;
      st.a[0].pts += 120;
      st.a[0].lit = true;
      st.scoreA += 120;
      this.feed("A팀 · 나 <b>+120</b>", "good");
      this.teamEls.fb.textContent = "정답! 우리 팀 +120";
      this.teamEls.fb.className = "q-feedback is-good";
      BLA.beep("correct");
    } else {
      this.teamEls.opts.querySelectorAll("[data-topt]")[index].classList.add("is-picked", "is-bad");
      this.feed("A팀 · 나 <span>오답</span>", "bad");
      this.teamEls.fb.textContent = "오답 · 정답은 " + st.options.filter(function (o) { return o.correct; })[0].text;
      this.teamEls.fb.className = "q-feedback is-bad";
      BLA.beep("wrong");
      this.shake(true);
    }
    this.resolveTeammates();
    var self = this;
    this.after(1300, function () {
      st.idx += 1;
      self.nextTeamRound();
    });
  };

  Arena.prototype.resolveTeammates = function () {
    var st = this.state;
    st.a.slice(1).forEach(function (member) {
      if (Math.random() < 0.6) {
        member.pts += 60;
        member.lit = true;
        st.scoreA += 60;
      }
    });
    st.b.forEach(function (member) {
      if (Math.random() < 0.62) {
        member.pts += 60;
        member.lit = true;
        st.scoreB += 60;
      }
    });
    this.renderTeamMembers();
    if (st.a[1].lit || st.a[2].lit) this.feed("A팀 · 팀원 지원 사격", "good");
    if (st.b.some(function (m) { return m.lit; })) this.feed("B팀 반격", "bot");
  };

  Arena.prototype.startTeamClock = function () {
    var st = this.state;
    var self = this;
    var last = performance.now();
    this.every(100, function () {
      var now = performance.now();
      if (!st || st.over) return;
      if (st.answered) {
        last = now;
        return;
      }
      st.left = Math.max(0, st.left - (now - last));
      last = now;
      self.teamEls.time.textContent = Math.ceil(st.left / 1000) + "s";
      if (st.left <= 0) {
        st.answered = true;
        self.teamEls.fb.textContent = "시간 초과 · 팀원들이 버텼습니다";
        self.teamEls.fb.className = "q-feedback is-bad";
        self.resolveTeammates();
        self.after(900, function () {
          st.idx += 1;
          self.nextTeamRound();
        });
      }
    });
  };

  Arena.prototype.finishTeam = function () {
    var st = this.state;
    if (!st || st.over) return;
    st.over = true;
    this.stopTimers();
    var win = st.scoreA > st.scoreB;
    var draw = st.scoreA === st.scoreB;
    this.onRecord("team", { best: st.scoreA, detail: "A " + st.scoreA + " : " + st.scoreB + " B · 내 정답 " + st.correct });
    this.renderResult({
      mode: "team",
      tone: draw ? "draw" : win ? "win" : "lose",
      verdict: draw ? "TEAM DRAW" : win ? "TEAM WIN" : "TEAM LOSE",
      title: draw ? "무승부" : win ? "A팀 승리" : "B팀에 밀렸습니다",
      sub: "A팀 " + st.scoreA + "점 · B팀 " + st.scoreB + "점",
      score: st.scoreA,
      scoreLabel: "A팀 점수",
      stats: [
        ["B팀", st.scoreB],
        ["내 정답", st.correct + " / " + st.rounds],
        ["A팀", st.a.map(function (m) { return m.pts; }).join(" · ")],
        ["B팀", st.b.map(function (m) { return m.pts; }).join(" · ")]
      ]
    });
    BLA.beep(win ? "win" : "lose");
  };

  global.AcademyArena = { Arena: Arena, META: META };
})(window);
