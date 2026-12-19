/* 🧭 나침반 · Compass — item metadata, scoring, local storage
 *
 * Language-independent data lives here. The wording of every item lives in
 * assets/data/<lang>.js under the same id (q1..q30), so a new language only
 * needs a data file.
 *
 * Axes (letter order of the code):
 *   1  D / R   drive      ↔ reserve (caution)
 *   2  A / P   act        ↔ plan
 *   3  O / G   optimist   ↔ guard
 *   4  S / L   social     ↔ solo
 *
 * sign +1  agreement with the statement supports the "+" pole of the axis
 * sign -1  agreement supports the "-" pole
 */
(function () {
  'use strict';

  var AXES = [
    { n: 1, plus: 'D', minus: 'R' },
    { n: 2, plus: 'A', minus: 'P' },
    { n: 3, plus: 'O', minus: 'G' },
    { n: 4, plus: 'S', minus: 'L' }
  ];

  // Presentation order: four axis items, then one behaviour check, six times.
  // Behaviour items sit at positions 5,10,15,20,25,30.
  var ITEMS = [
    { id: 'q1',  axis: 1, sign: +1 },
    { id: 'q2',  axis: 2, sign: +1 },
    { id: 'q3',  axis: 3, sign: +1 },
    { id: 'q4',  axis: 4, sign: +1 },
    { id: 'q5',  kind: 'trial' },

    { id: 'q6',  axis: 1, sign: +1 },
    { id: 'q7',  axis: 2, sign: -1 },
    { id: 'q8',  axis: 3, sign: -1 },
    { id: 'q9',  axis: 4, sign: -1 },
    { id: 'q10', kind: 'stall' },

    { id: 'q11', axis: 1, sign: +1 },
    { id: 'q12', axis: 2, sign: +1 },
    { id: 'q13', axis: 3, sign: +1 },
    { id: 'q14', axis: 4, sign: +1 },
    { id: 'q15', kind: 'trial' },

    { id: 'q16', axis: 1, sign: -1 },
    { id: 'q17', axis: 2, sign: -1 },
    { id: 'q18', axis: 3, sign: -1 },
    { id: 'q19', axis: 4, sign: -1 },
    { id: 'q20', kind: 'stall' },

    { id: 'q21', axis: 1, sign: -1 },
    { id: 'q22', axis: 2, sign: +1 },
    { id: 'q23', axis: 3, sign: +1 },
    { id: 'q24', axis: 4, sign: +1 },
    { id: 'q25', kind: 'trial' },

    { id: 'q26', axis: 1, sign: -1 },
    { id: 'q27', axis: 2, sign: -1 },
    { id: 'q28', axis: 3, sign: -1 },
    { id: 'q29', axis: 4, sign: -1 },
    { id: 'q30', kind: 'stall' }
  ];

  function pct(points, max) {
    if (!max) return 0;
    return Math.max(0, Math.min(100, Math.round((points / max) * 100)));
  }

  /** answers: array of 30 values 1..5 in presentation order */
  function score(answers) {
    var axisSum = { 1: 0, 2: 0, 3: 0, 4: 0 };
    var trialSum = 0, trialN = 0, stallSum = 0, stallN = 0;

    ITEMS.forEach(function (it, i) {
      var v = answers[i];
      if (!v) return;
      if (it.kind === 'trial') { trialSum += v - 1; trialN++; return; }
      if (it.kind === 'stall') { stallSum += v - 1; stallN++; return; }
      axisSum[it.axis] += it.sign * (v - 1);
    });

    var scores = {}, letters = [];
    AXES.forEach(function (a) {
      // range -24..+24 → 0..100 (50 is neutral)
      var p = pct(axisSum[a.n] + 24, 48);
      scores[a.n] = p;
      letters.push(p >= 50 ? a.plus : a.minus);
    });

    var trial = pct(trialSum, Math.max(1, trialN) * 4);
    var stall = pct(stallSum, Math.max(1, stallN) * 4);

    return {
      code: letters.join(''),
      letters: letters,
      scores: scores,
      trial: trial,
      stall: stall,
      mode: pickMode(letters, trial, stall)
    };
  }

  /**
   * The point of the app: the same words ("it won't work") mean different
   * things depending on whether the person actually tried.
   */
  function pickMode(letters, trial, stall) {
    var cautious = letters[0] === 'R' || letters[2] === 'G';
    var tried = trial >= 55;
    if (cautious) return tried ? 'verified' : 'stalled';
    return stall >= 55 ? 'impulsive' : 'momentum';
  }

  /* ── storage ───────────────────────────────────────────────────────────
   * Records are flat objects with primitive fields so that moving them to
   * Firebase later is one write: db.collection('assessments').doc(rec.id).set(rec)
   */
  var K_RECORDS = 'compass.v1.records';
  var K_CHECKS = 'compass.v1.checks';
  var K_LANG = 'compass.v1.lang';

  function read(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      var v = JSON.parse(raw);
      return v == null ? fallback : v;
    } catch (e) { return fallback; }
  }
  function write(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); return true; }
    catch (e) { return false; }
  }

  var Store = {
    VERSION: 1,

    /* Replace with a Firebase function to sync: Store.onSave = rec => {...} */
    onSave: null,

    list: function () {
      var all = read(K_RECORDS, []);
      return Array.isArray(all) ? all : [];
    },
    latest: function () {
      var all = this.list();
      return all.length ? all[all.length - 1] : null;
    },
    save: function (rec) {
      var all = this.list();
      all.push(rec);
      if (all.length > 30) all = all.slice(-30);
      var ok = write(K_RECORDS, all);
      if (ok && typeof this.onSave === 'function') {
        try { this.onSave(rec); } catch (e) { /* the hook must never break a save */ }
      }
      return ok;
    },
    clear: function () { write(K_RECORDS, []); },

    checks: function (recordId) {
      var all = read(K_CHECKS, {});
      var a = all && all[recordId];
      return Array.isArray(a) ? a : [];
    },
    setChecks: function (recordId, arr) {
      var all = read(K_CHECKS, {}) || {};
      all[recordId] = arr;
      write(K_CHECKS, all);
    },

    lang: function () { return read(K_LANG, null); },
    setLang: function (code) { write(K_LANG, code); }
  };

  window.Compass = window.Compass || {};
  window.Compass.AXES = AXES;
  window.Compass.ITEMS = ITEMS;
  window.Compass.score = score;
  window.Compass.pickMode = pickMode;
  window.Compass.Store = Store;
})();
