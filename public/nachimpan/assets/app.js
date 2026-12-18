/* 🧭 나침반 · Compass — app */
(function () {
  'use strict';

  var I18N = window.COMPASS_I18N || {};
  var LANGS = ['ko', 'en', 'zh', 'ja', 'es', 'vi'];
  var AXES = window.Compass.AXES;
  var ITEMS = window.Compass.ITEMS;
  var Store = window.Compass.Store;

  var el = {
    screen: document.getElementById('screen'),
    brandName: document.getElementById('brandName'),
    brandSub: document.getElementById('brandSub'),
    brandBtn: document.getElementById('brandBtn'),
    langBtn: document.getElementById('langBtn'),
    langLabel: document.getElementById('langLabel'),
    footNote: document.getElementById('footNote'),
    sheet: document.getElementById('langSheet'),
    backdrop: document.getElementById('sheetBackdrop'),
    sheetTitle: document.getElementById('sheetTitle'),
    langList: document.getElementById('langList')
  };

  var state = {
    lang: 'ko',
    view: 'intro',
    i: 0,
    answers: new Array(ITEMS.length).fill(0),
    record: null,
    fresh: false,
    lock: false
  };

  /* ── helpers ── */
  var ICONS = {
    code: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 7 4 12l4.5 5M15.5 7 20 12l-4.5 5"/></svg>',
    flask: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6M10 3v6l-5.2 9.3A2 2 0 0 0 6.6 21h10.8a2 2 0 0 0 1.8-2.7L14 9V3"/><path d="M7.2 15h9.6"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.6"/><path d="M8.2 12.4l2.6 2.6 5-5.4"/></svg>',
    calendar: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.6" y="5.4" width="16.8" height="15" rx="2.6"/><path d="M8 2.8v4.4M16 2.8v4.4M3.6 10.2h16.8"/></svg>'
  };
  function icon(k) { return ICONS[k] || ''; }

  function dict() { return I18N[state.lang] || I18N.ko; }
  function ui(k) { var d = dict().ui; return d[k] != null ? d[k] : (I18N.ko.ui[k] || ''); }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function fill(tpl, vars) {
    return String(tpl).replace(/\{(\w+)\}/g, function (_, k) {
      return vars[k] != null ? vars[k] : '';
    });
  }
  function fmtDate(iso) {
    try {
      return new Intl.DateTimeFormat(dict().locale, { year: 'numeric', month: 'long', day: 'numeric' }).format(new Date(iso));
    } catch (e) { return String(iso).slice(0, 10); }
  }
  function addDays(iso, days) {
    var d = new Date(iso);
    d.setDate(d.getDate() + days);
    return d.toISOString();
  }
  /** Korean copula after a code: letters read with a final consonant (L 엘, M 엠, N 엔, R 알)
   *  take 이었습니다, the rest (…S 에스 etc.) take 였습니다 — RAOL이었습니다 / DPOS였습니다. */
  function copulaPast(code) {
    var last = String(code || '').trim().slice(-1);
    if (/[가-힣]/.test(last)) {
      return (last.charCodeAt(0) - 0xAC00) % 28 ? '이었습니다' : '였습니다';
    }
    return 'LMNR'.indexOf(last.toUpperCase()) !== -1 ? '이었습니다' : '였습니다';
  }

  /* ── language ── */
  function detectLang() {
    var stored = Store.lang();
    if (stored && I18N[stored]) return stored;
    try {
      var q = new URLSearchParams(location.search).get('lang');
      if (q && I18N[q]) return q;
    } catch (e) { /* ignore */ }
    var nav = (navigator.language || 'ko').toLowerCase();
    if (nav.indexOf('ko') === 0) return 'ko';
    if (nav.indexOf('zh') === 0) return 'zh';
    if (nav.indexOf('ja') === 0) return 'ja';
    if (nav.indexOf('es') === 0) return 'es';
    if (nav.indexOf('vi') === 0) return 'vi';
    if (nav.indexOf('en') === 0) return 'en';
    return 'en';
  }

  function applyLang(code, keepView) {
    if (!I18N[code]) code = 'ko';
    state.lang = code;
    Store.setLang(code);
    var d = dict();
    document.documentElement.lang = d.htmlLang;
    document.title = d.brand + ' · Compass';
    el.brandName.textContent = d.brand;
    el.brandSub.textContent = (d.brand === 'Compass') ? '' : 'Compass';
    el.brandSub.style.display = el.brandSub.textContent ? '' : 'none';
    el.langLabel.textContent = d.native;
    el.footNote.textContent = ui('foot');
    el.sheetTitle.textContent = ui('langTitle') || 'Language';
    if (!keepView) renderIntro();
    else if (state.view === 'quiz') renderQuiz(state.i, true);
    else if (state.view === 'result' && state.record) renderResult(state.record, state.fresh);
    else renderIntro();
  }

  /* ── intro ── */
  function renderIntro() {
    state.view = 'intro';
    var chips = ui('chips').map(function (c) { return '<span class="chip">' + esc(c) + '</span>'; }).join('');
    var feats = ui('feats').map(function (f) {
      return '<div class="feat"><span class="feat-ico">' + icon(f.ico) + '</span><span class="feat-tx">' + f.tx + '</span></div>';
    }).join('');
    var d0 = dict();
    var ap = AXES.map(function (a) {
      return '<div class="ap"><b>' + esc(d0.axes[a.n].plus) + '</b><i>↔</i>' + esc(d0.axes[a.n].minus) + '</div>';
    }).join('');
    el.screen.innerHTML =
      '<div class="screen-in">' +
        '<section class="hero">' +
          '<h1 class="hero-h1">' + ui('heroH') + '</h1>' +
          '<p class="hero-p">' + ui('tagline') + '</p>' +
          '<div class="chips">' + chips + '</div>' +
        '</section>' +
        '<div class="feats">' + feats + '</div>' +
        '<div class="ap-grid">' + ap + '</div>' +
        '<div class="cta">' +
          '<button class="btn-primary" data-act="start" type="button">' + esc(ui('start')) + '</button>' +
          (Store.latest() ? '<button class="btn-ghost" data-act="latest" type="button">' + esc(ui('histTitle')) + ' · ' + esc(Store.latest().code) + '</button>' : '') +
          '<p class="mini">' + esc(ui('mini')) + '</p>' +
        '</div>' +
      '</div>';
  }

  /* ── quiz ── */
  function renderQuiz(index, soft) {
    state.view = 'quiz';
    var item = ITEMS[index];
    var isBeh = !!item.kind;
    var total = ITEMS.length;
    var n = index + 1;
    var pct = Math.round((index / total) * 100);
    var pTpl = String(ui('progress')).split('{n}');
    var counterTail = fill(pTpl.length > 1 ? pTpl[1] : ' / {total}', { total: total });
    var scale = isBeh ? ui('scaleFreq') : ui('scaleAgree');
    var cur = state.answers[index];

    var opts = scale.map(function (label, k) {
      var v = k + 1;
      return '<button class="opt' + (cur === v ? ' on' : '') + '" data-act="pick" data-v="' + v + '" type="button">' +
        '<span class="num">' + v + '</span><span>' + esc(label) + '</span></button>';
    }).join('');

    var html =
      '<div class="quiz' + (soft ? '' : ' screen-in') + '">' +
        '<div class="quiz-top">' +
          '<button class="qback" data-act="back" type="button"' + (index === 0 ? ' disabled' : '') + '>‹ ' + esc(ui('back')) + '</button>' +
          '<div class="counter"><b>' + n + '</b>' + esc(counterTail) + '</div>' +
        '</div>' +
        '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
        '<div class="qwrap">' +
          (isBeh ? '<span class="qtag">' + esc(ui('qtag')) + '</span>' : '') +
          '<h1 class="qtext">' + esc(dict().items[item.id]) + '</h1>' +
          '<div class="opts">' + opts + '</div>' +
          '<p class="qhint">' + esc(isBeh ? ui('hintFreq') : ui('hintAgree')) + '</p>' +
        '</div>' +
      '</div>';
    el.screen.innerHTML = html;
  }

  function pick(v) {
    if (state.lock) return;
    state.answers[state.i] = v;
    var cur = el.screen.querySelector('.opt.on');
    if (cur) cur.classList.remove('on');
    var btn = el.screen.querySelector('.opt[data-v="' + v + '"]');
    if (btn) btn.classList.add('on');
    state.lock = true;
    setTimeout(function () {
      state.lock = false;
      if (state.i + 1 < ITEMS.length) {
        state.i++;
        renderQuiz(state.i);
      } else {
        finish();
      }
    }, 170);
  }

  function finish() {
    var res = window.Compass.score(state.answers);
    var rec = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      at: new Date().toISOString(),
      lang: state.lang,
      code: res.code,
      letters: res.letters,
      scores: res.scores,
      trial: res.trial,
      stall: res.stall,
      mode: res.mode,
      answers: state.answers.slice(),
      v: Store.VERSION
    };
    Store.save(rec);
    state.record = rec;
    state.fresh = true;
    window.scrollTo(0, 0);
    renderResult(rec, true);
  }

  /* ── result ── */
  function renderResult(rec, justSaved) {
    state.view = 'result';
    var d = dict();
    var name = d.types[rec.code] || rec.code;
    var m = d.modes[rec.mode];

    var axesHtml = AXES.map(function (a) {
      var p = rec.scores[a.n];
      var q = 100 - p;
      var plusWin = p >= 50;
      var left = plusWin ? 50 : p;
      var w = Math.abs(p - 50);
      return '<div class="axis">' +
        '<div class="axis-head">' +
          '<span class="' + (plusWin ? 'win' : '') + '">' + esc(d.axes[a.n].plus) + ' ' + p + '</span>' +
          '<span class="' + (plusWin ? '' : 'win') + '">' + q + ' ' + esc(d.axes[a.n].minus) + '</span>' +
        '</div>' +
        '<div class="axis-track"><span class="axis-fill" style="left:' + left + '%;width:' + Math.max(w, 1) + '%"></span><span class="axis-mid"></span></div>' +
      '</div>';
    }).join('');

    var diag = ui('diag').replace('{name}', esc(name)) + ' ' +
      esc(d.pole[rec.letters[0]]) + ' ' + esc(d.pole[rec.letters[1]]);

    var checks = Store.checks(rec.id);
    var acts = m.actions.map(function (a, k) {
      return '<button class="act' + (checks[k] ? ' on' : '') + '" data-act="check" data-k="' + k + '" type="button">' +
        '<span class="box">✓</span><span class="tx">' + esc(a) + '</span></button>';
    }).join('');

    // previous result comparison
    var cmp = '';
    var all = Store.list();
    var idx = -1;
    for (var i = 0; i < all.length; i++) if (all[i].id === rec.id) idx = i;
    var prev = idx > 0 ? all[idx - 1] : null;
    if (prev) {
      cmp = '<span class="cmp">' + esc(prev.code === rec.code
        ? fill(ui('cmpSame'), { date: fmtDate(prev.at) })
        : fill(ui('cmpDiff'), { date: fmtDate(prev.at), prev: prev.code, josa: state.lang === 'ko' ? copulaPast(prev.code) : '' })) + '</span>';
    }

    var hist = '';
    if (all.length > 1) {
      var past = all.slice(0, idx).reverse().slice(0, 5);
      if (past.length) {
        hist = '<div class="card"><div class="card-h"><h2 class="card-t">' + esc(ui('histTitle')) + '</h2></div><div class="hist">' +
          past.map(function (r) {
            return '<div class="hrow"><span>' + esc(fmtDate(r.at)) + '</span><b>' + esc(r.code) + '</b></div>';
          }).join('') + '</div></div>';
      }
    }

    el.screen.innerHTML =
      '<div class="res screen-in">' +
        '<p class="eyebrow">' + esc(ui('eyebrow')) + '</p>' +
        '<h1 class="res-code">' + esc(rec.code) + '</h1>' +
        '<h2 class="res-name">' + esc(name) + '</h2>' +
        '<p class="res-diag">' + diag + '</p>' +
        cmp +

        '<section class="card">' +
          '<div class="card-h"><h2 class="card-t">' + esc(ui('axesTitle')) + '</h2><span class="card-s">' + esc(ui('axesSub')) + '</span></div>' +
          axesHtml +
        '</section>' +

        '<section class="card mode">' +
          '<span class="mode-badge">' + esc(ui('modeBadge')) + '</span>' +
          '<h2 class="mode-t">' + esc(m.title) + '</h2>' +
          '<p class="mode-b">' + esc(fill(m.body, { trial: rec.trial, stall: rec.stall })) + '</p>' +
          '<div class="idx">' +
            '<div class="idx-box idx-trial"><p class="idx-l">' + esc(ui('trialLabel')) + '</p>' +
              '<p class="idx-v">' + rec.trial + '<small>/100</small></p>' +
              '<div class="idx-bar"><i style="width:' + rec.trial + '%"></i></div></div>' +
            '<div class="idx-box idx-stall"><p class="idx-l">' + esc(ui('stallLabel')) + '</p>' +
              '<p class="idx-v">' + rec.stall + '<small>/100</small></p>' +
              '<div class="idx-bar"><i style="width:' + rec.stall + '%"></i></div></div>' +
          '</div>' +
        '</section>' +

        '<section class="card">' +
          '<div class="card-h"><h2 class="card-t">' + esc(ui('actionsTitle')) + '</h2><span class="card-s">' + esc(ui('actionsSub')) + '</span></div>' +
          '<div class="acts">' + acts + '</div>' +
          '<p class="mini" style="text-align:left;margin-top:11px">' + esc(ui('actionsHint')) + '</p>' +
        '</section>' +

        '<section class="card retest">' +
          '<span class="retest-ico">' + icon('calendar') + '</span>' +
          '<div><p class="retest-t">' + esc(ui('retestTitle')) + '</p>' +
            '<p class="retest-d">' + esc(ui('retestBody')) + '</p>' +
            '<span class="retest-date">' + esc(ui('retestDateLabel')) + ' · ' + esc(fmtDate(addDays(rec.at, 42))) + '</span>' +
          '</div>' +
        '</section>' +

        hist +

        '<div class="res-foot">' +
          '<button class="btn-ghost" data-act="share" type="button">' + esc(ui('share')) + '</button>' +
          '<button class="btn-ghost" data-act="restart" type="button">' + esc(ui('restart')) + '</button>' +
        '</div>' +
        (justSaved ? '<p class="saved">' + esc(ui('saved')) + '</p>' : '') +
        '<p class="mini" style="text-align:left;margin-top:16px">' + esc(ui('note')) + '</p>' +
      '</div>';
  }

  /* ── actions ── */
  function share() {
    var rec = state.record;
    if (!rec) return;
    var d = dict();
    var name = d.types[rec.code] || rec.code;
    var text = '🧭 ' + d.brand + ' · Compass\n' + rec.code + ' · ' + name + '\n' +
      d.modes[rec.mode].title + '\n' +
      ui('trialLabel') + ' ' + rec.trial + ' · ' + ui('stallLabel') + ' ' + rec.stall + '\n' +
      location.href.split('?')[0];
    if (navigator.share) {
      navigator.share({ title: d.brand + ' · Compass', text: text }).catch(function () {});
      return;
    }
    var done = function () {
      var btn = el.screen.querySelector('[data-act="share"]');
      if (btn) { btn.textContent = ui('copied'); setTimeout(function () { btn.textContent = ui('share'); }, 1600); }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, done);
    } else {
      var ta = document.createElement('textarea');
      ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta); done();
    }
  }

  el.screen.addEventListener('click', function (e) {
    var t = e.target.closest('[data-act]');
    if (!t) return;
    var act = t.getAttribute('data-act');
    if (act === 'start') {
      state.answers = new Array(ITEMS.length).fill(0);
      state.i = 0; state.record = null; state.fresh = false;
      renderQuiz(0);
    } else if (act === 'latest') {
      var last = Store.latest();
      if (last) { state.fresh = false; state.record = last; renderResult(last, false); window.scrollTo(0, 0); }
    } else if (act === 'pick') {
      pick(Number(t.getAttribute('data-v')));
    } else if (act === 'back') {
      if (state.i > 0) { state.i--; renderQuiz(state.i); }
      else { state.view = 'intro'; renderIntro(); }
    } else if (act === 'check') {
      var k = Number(t.getAttribute('data-k'));
      var c = Store.checks(state.record.id);
      c[k] = !c[k];
      Store.setChecks(state.record.id, c);
      t.classList.toggle('on', !!c[k]);
    } else if (act === 'restart') {
      state.answers = new Array(ITEMS.length).fill(0);
      state.i = 0; state.record = null; state.fresh = false;
      window.scrollTo(0, 0);
      renderQuiz(0);
    } else if (act === 'share') {
      share();
    }
  });

  document.addEventListener('keydown', function (e) {
    if (state.view !== 'quiz') return;
    var n = Number(e.key);
    if (n >= 1 && n <= 5) pick(n);
    if (e.key === 'Backspace' && state.i > 0) { e.preventDefault(); state.i--; renderQuiz(state.i); }
  });

  /* ── language sheet ── */
  function openSheet() {
    el.langList.innerHTML = LANGS.map(function (code) {
      var d = I18N[code];
      if (!d) return '';
      return '<button class="lang-row' + (code === state.lang ? ' on' : '') + '" data-lang="' + code + '" type="button">' +
        '<span class="n">' + esc(d.native) + '</span>' +
        '<span class="e">' + esc(d.english) + '</span>' +
        '<span class="tick">' + (code === state.lang ? '✓' : '') + '</span></button>';
    }).join('');
    el.sheet.hidden = false;
    el.backdrop.hidden = false;
  }
  function closeSheet() { el.sheet.hidden = true; el.backdrop.hidden = true; }

  el.langBtn.addEventListener('click', openSheet);
  el.backdrop.addEventListener('click', closeSheet);
  el.langList.addEventListener('click', function (e) {
    var row = e.target.closest('[data-lang]');
    if (!row) return;
    var code = row.getAttribute('data-lang');
    closeSheet();
    applyLang(code, true);
  });
  el.brandBtn.addEventListener('click', function () {
    if (state.view === 'quiz') return;
    window.scrollTo(0, 0);
    renderIntro();
  });
  window.addEventListener('hashchange', function () {
    if (location.hash === '#/run') { state.i = 0; renderQuiz(0); }
  });

  /* ── boot ── */
  applyLang(detectLang(), true);
  renderIntro();
  if (location.hash === '#/run') { state.i = 0; renderQuiz(0); }
})();
