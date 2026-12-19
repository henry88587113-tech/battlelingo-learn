/* ==========================================================================
   BattleLingo × 영고 — Academy Arena · data layer
   One code base, many academies: school + theme + question set come from
   the URL (?school=&theme=) and from this browser's saved settings.
   Prototype storage: localStorage (the real service moves this to a server).
   ========================================================================== */
(function (global) {
  "use strict";

  var KEY = "bl_academy_v1";
  var REC_KEY = "bl_academy_records_v1";
  var MUTE_KEY = "bl_academy_mute_v1";

  /* ---------------------------------------------------------------- themes */

  var THEMES = [
    {
      id: "tactical",
      name: "전술 아레나",
      label: "TACTICAL HUD",
      desc: "배틀그라운드풍 다크 전술 UI · 네온 오렌지 · 콤보 킬피드",
      swatch: ["#07090c", "#ff8a00", "#ffd166"],
      tagline: "10초 안에 정답을 쏘고, 콤보로 몰아쳐라.",
      cta: "1:1 배틀 시작",
      art: "assets/arena-tactical.jpg"
    },
    {
      id: "epic",
      name: "에픽 아레나",
      label: "EPIC ARENA",
      desc: "보라 + 금빛 왕실 아레나 · 웅장한 판타지 연출",
      swatch: ["#1b0f33", "#f0c76a", "#8b5cf6"],
      tagline: "지식의 왕좌에 오를 자, 지금 아레나로.",
      cta: "왕좌에 도전하기",
      art: "assets/arena-epic.jpg"
    },
    {
      id: "academy",
      name: "명문 아카데미",
      label: "CLASSIC ACADEMY",
      desc: "네이비 + 골드 · 학교·학부모용 깔끔한 신뢰형 디자인",
      swatch: ["#f6f3ea", "#13243d", "#b08a3e"],
      tagline: "매일 10분, 영어 실력을 겨루는 교실 아레나.",
      cta: "오늘의 아카데미 시작",
      art: ""
    }
  ];

  var THEME_IDS = THEMES.map(function (t) {
    return t.id;
  });

  function themeOf(id) {
    for (var i = 0; i < THEMES.length; i += 1) if (THEMES[i].id === id) return THEMES[i];
    return THEMES[0];
  }

  /* ------------------------------------------------------------- sentences */

  var BASE_SENTENCES = [
    "I go to school by bus every day.",
    "She likes to read books at night.",
    "My brother plays soccer after school.",
    "We should finish our homework before dinner.",
    "The weather is colder than yesterday.",
    "He wants to become a good teacher.",
    "They are studying English in the library.",
    "I have never seen such a beautiful sky.",
    "Our team won the game last Friday.",
    "Please turn off the lights when you leave."
  ];

  var BASE_QUESTIONS = [
    ["사과", "apple", "orange", "grape", "melon"],
    ["학교", "school", "station", "market", "library"],
    ["선생님", "teacher", "doctor", "driver", "singer"],
    ["행복한", "happy", "angry", "tired", "hungry"],
    ["시작하다", "start", "finish", "close", "forget"],
    ["도서관", "library", "cafeteria", "gym", "office"],
    ["숙제", "homework", "housework", "house", "workroom"],
    ["정직한", "honest", "clever", "funny", "quiet"],
    ["환경", "environment", "entertainment", "equipment", "experiment"],
    ["참여하다", "participate", "separate", "celebrate", "translate"],
    ["필요한", "necessary", "national", "natural", "nervous"],
    ["결정하다", "decide", "describe", "deliver", "develop"]
  ];

  function toQuestions(rows) {
    return rows.map(function (r) {
      return { q: r[0], a: r[1], w: [r[2], r[3], r[4]] };
    });
  }

  /* --------------------------------------------------------------- schools */

  function school(o) {
    return {
      id: o.id,
      slug: o.slug,
      name: o.name,
      nameEn: o.nameEn || "",
      theme: o.theme,
      mark: o.mark || o.name.slice(0, 1),
      logoUrl: o.logoUrl || "",
      status: o.status || "active",
      createdAt: o.createdAt || "2026-12-09",
      tagline: o.tagline || "",
      questions: o.questions,
      sentences: o.sentences || BASE_SENTENCES.slice()
    };
  }

  var DEFAULT_SCHOOLS = [
    school({
      id: "sch_hangyeore",
      slug: "hangyeore",
      name: "한겨레고등학교 영어반",
      nameEn: "Hangyeore High School · English Class",
      theme: "tactical",
      mark: "한",
      tagline: "수업 시간에 외운 단어, 오늘 아레나에서 증명한다.",
      questions: toQuestions([
        ["급식실", "cafeteria", "classroom", "laboratory", "auditorium"],
        ["동아리 활동", "club activity", "class activity", "group project", "field trip"],
        ["지원하다", "apply", "reply", "attend", "borrow"],
        ["성적", "grade", "degree", "license", "ticket"],
        ["발표하다", "present", "prevent", "pretend", "protect"],
        ["진로", "career", "carrier", "cargo", "carpet"],
        ["규칙을 지키다", "follow the rules", "break the rules", "make the rules", "write the rules"],
        ["체육관", "gymnasium", "greenhouse", "gallery", "garage"],
        ["입학하다", "enter", "exit", "escape", "enroll"],
        ["자원봉사", "volunteer work", "part-time job", "team project", "school trip"],
        ["충분한", "enough", "though", "tough", "through"],
        ["실험", "experiment", "experience", "expert", "expression"]
      ]),
      sentences: [
        "I have to hand in my report by Friday.",
        "Our class is preparing for the school festival.",
        "She wants to study science in high school.",
        "We learned how to write a formal letter.",
        "The teacher explained the rule one more time.",
        "I will apply for the volunteer program this week.",
        "Our team should finish the project before the exam.",
        "He practices speaking English every single morning."
      ]
    }),
    school({
      id: "sch_cheongdam",
      slug: "cheongdam-ace",
      name: "에이스 영어학원",
      nameEn: "ACE English Academy",
      theme: "epic",
      mark: "A",
      logoUrl: "./assets/ace-logo.png",
      tagline: "한 단어의 차이가 점수가 된다. 어휘의 왕좌를 차지하라.",
      questions: toQuestions([
        ["풍부한", "abundant", "absent", "abrupt", "absurd"],
        ["꺼리는", "reluctant", "relevant", "reliable", "remarkable"],
        ["강화하다", "reinforce", "release", "replace", "reserve"],
        ["명백한", "obvious", "obscure", "obedient", "occasional"],
        ["가설", "hypothesis", "hierarchy", "heritage", "hesitation"],
        ["완화하다", "alleviate", "allocate", "alter", "allege"],
        ["지속적인", "persistent", "persuasive", "personal", "precious"],
        ["대체하다", "substitute", "subtract", "submit", "succeed"],
        ["인내심", "patience", "pattern", "patent", "panel"],
        ["종합적인", "comprehensive", "competitive", "compulsory", "complicated"],
        ["촉진하다", "promote", "prohibit", "propose", "provoke"],
        ["불가피한", "inevitable", "invisible", "invincible", "incredible"]
      ]),
      sentences: [
        "The research suggests a strong link between sleep and memory.",
        "She was reluctant to accept the offer at first.",
        "Our goal is to provide equal access to education.",
        "The report highlights the need for immediate action.",
        "He managed to solve the problem without any help.",
        "This method is far more effective than the previous one.",
        "The results were consistent across all three experiments.",
        "Students should be encouraged to ask better questions."
      ]
    }),
    school({
      id: "sch_gangnam",
      slug: "gangnam-battle",
      name: "강남 배틀 영고",
      nameEn: "Gangnam Battle Younggo",
      theme: "academy",
      mark: "B",
      tagline: "처음 시작하는 영어도, 게임처럼 즐겁게.",
      questions: toQuestions([
        ["안녕하세요", "hello", "goodbye", "sorry", "thanks"],
        ["고양이", "cat", "dog", "bird", "fish"],
        ["물", "water", "milk", "juice", "tea"],
        ["빨간색", "red", "blue", "green", "yellow"],
        ["달리다", "run", "walk", "jump", "swim"],
        ["아침", "morning", "evening", "afternoon", "midnight"],
        ["가족", "family", "friend", "teacher", "neighbor"],
        ["좋아하다", "like", "hate", "want", "need"],
        ["날씨", "weather", "season", "time", "day"],
        ["사다", "buy", "sell", "give", "take"],
        ["어렵다", "difficult", "different", "delicious", "dangerous"],
        ["행복", "happiness", "health", "hobby", "history"]
      ]),
      sentences: [
        "I like to play with my friends.",
        "My mom makes breakfast every morning.",
        "The cat is sleeping under the table.",
        "We go to the park on Sunday.",
        "This book is very easy to read.",
        "She has a red bag and a blue hat.",
        "I want to be a teacher someday.",
        "It is sunny and warm today."
      ]
    })
  ];

  /* --------------------------------------------------------------- storage */

  var memory = {};
  function read(key) {
    try {
      var raw = global.localStorage.getItem(key);
      return raw === null ? null : raw;
    } catch (e) {
      return Object.prototype.hasOwnProperty.call(memory, key) ? memory[key] : null;
    }
  }
  function write(key, value) {
    try {
      global.localStorage.setItem(key, value);
    } catch (e) {
      memory[key] = value;
    }
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function getSchools() {
    var raw = read(KEY);
    if (raw) {
      try {
        var list = JSON.parse(raw);
        if (Array.isArray(list) && list.length) {
          if (upgradeSchools(list)) write(KEY, JSON.stringify(list));
          return list;
        }
      } catch (e) {
        /* corrupted — reseed below */
      }
    }
    var seeded = clone(DEFAULT_SCHOOLS);
    write(KEY, JSON.stringify(seeded));
    return seeded;
  }

  /**
   * Browsers that opened the prototype before a sample school got a logo keep
   * their old copy in localStorage, so fill in what the seed now provides.
   */
  function upgradeSchools(list) {
    var changed = false;
    var byslug = {};
    DEFAULT_SCHOOLS.forEach(function (s) {
      byslug[s.slug] = s;
    });
    list.forEach(function (s) {
      var seed = s && byslug[s.slug];
      if (!seed) return;
      if (!s.logoUrl && seed.logoUrl) {
        s.logoUrl = seed.logoUrl;
        changed = true;
      }
      // the old sample name, only when nobody edited it
      if (s.slug === "cheongdam-ace" && s.name === "청담 에이스 어학원") {
        s.name = seed.name;
        s.nameEn = seed.nameEn;
        changed = true;
      }
    });
    return changed;
  }

  function saveSchools(list) {
    write(KEY, JSON.stringify(list));
    return list;
  }

  function getSchool(slug) {
    var list = getSchools();
    for (var i = 0; i < list.length; i += 1) if (list[i].slug === slug) return list[i];
    return null;
  }

  function activeSchools() {
    return getSchools().filter(function (s) {
      return s.status === "active";
    });
  }

  // Hangul → Revised-Romanization-ish, good enough for readable URL slugs.
  var CHO = ["g", "kk", "n", "d", "tt", "r", "m", "b", "pp", "s", "ss", "", "j", "jj", "ch", "k", "t", "p", "h"];
  var JUNG = ["a", "ae", "ya", "yae", "eo", "e", "yeo", "ye", "o", "wa", "wae", "oe", "yo", "u", "wo", "we", "wi", "yu", "eu", "ui", "i"];
  var JONG = ["", "k", "k", "k", "n", "n", "n", "t", "l", "l", "l", "l", "l", "l", "l", "l", "m", "p", "p", "t", "t", "ng", "t", "t", "k", "t", "p", "t"];

  function romanizeHangul(text) {
    var out = "";
    for (var i = 0; i < text.length; i += 1) {
      var code = text.charCodeAt(i) - 0xac00;
      if (code < 0 || code > 11171) {
        out += text.charAt(i);
        continue;
      }
      out += CHO[Math.floor(code / 588)] + JUNG[Math.floor((code % 588) / 28)] + JONG[code % 28];
    }
    return out;
  }

  function slugify(text) {
    var source = romanizeHangul(String(text || ""));
    var out = source
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, " ")
      .trim()
      .split(/[\s-]+/)
      .filter(Boolean)
      .join("-")
      .slice(0, 40)
      .replace(/^-+|-+$/g, "");
    return out || "academy-" + Math.random().toString(36).slice(2, 6);
  }

  function uniqueSlug(base, list, keepId) {
    var slug = base || "academy";
    var taken = function (candidate) {
      return list.some(function (s) {
        return s.slug === candidate && s.id !== keepId;
      });
    };
    if (!taken(slug)) return slug;
    var n = 2;
    while (taken(slug + "-" + n)) n += 1;
    return slug + "-" + n;
  }

  /* ---------------------------------------------------------- question text */

  /**
   * Parse the director's paste format, one question per line:
   *   문제 | 정답 | 오답1 | 오답2 | 오답3
   */
  function parseQuestionLines(text) {
    var questions = [];
    var errors = [];
    String(text || "")
      .split(/\r?\n/)
      .forEach(function (raw, i) {
        var line = raw.trim();
        if (!line || line.charAt(0) === "#") return;
        var parts = line.split("|").map(function (s) {
          return s.trim();
        });
        if (parts.length !== 5) {
          errors.push({ line: i + 1, message: "칸이 " + parts.length + "개입니다. 문제 | 정답 | 오답1 | 오답2 | 오답3 (5칸)로 적어 주세요." });
          return;
        }
        var q = parts[0];
        var a = parts[1];
        var w = [parts[2], parts[3], parts[4]];
        if (!q || !a || w.some(function (x) { return !x; })) {
          errors.push({ line: i + 1, message: "빈 칸이 있습니다. 5칸을 모두 채워 주세요." });
          return;
        }
        var set = [a].concat(w).map(function (x) { return x.toLowerCase(); });
        if (new Set(set).size !== 4) {
          errors.push({ line: i + 1, message: "정답과 오답이 겹칩니다. 서로 다른 보기를 적어 주세요." });
          return;
        }
        questions.push({ q: q, a: a, w: w });
      });
    if (!questions.length && !errors.length) errors.push({ line: 0, message: "문제가 비어 있습니다." });
    return { questions: questions, errors: errors };
  }

  function questionsToText(questions) {
    return (questions || [])
      .map(function (item) {
        return [item.q, item.a].concat(item.w).join(" | ");
      })
      .join("\n");
  }

  /* --------------------------------------------------------------- context */

  function basePathFrom(loc) {
    var path = (loc && loc.pathname) || "/";
    path = path.replace(/index\.html$/, "");
    path = path.replace(/admin\/?$/, "");
    if (path.charAt(path.length - 1) !== "/") path += "/";
    return path;
  }

  function param(name) {
    try {
      return new URLSearchParams(global.location.search).get(name);
    } catch (e) {
      return null;
    }
  }

  function resolve() {
    var list = getSchools();
    var requestedSlug = param("school");
    var last = read("bl_academy_last_school") || "";
    var school = null;
    if (requestedSlug) school = getSchool(requestedSlug);
    if (!school && last) school = getSchool(last);
    if (!school) {
      school = list.filter(function (s) { return s.status === "active"; })[0] || list[0];
    }
    var requestedTheme = param("theme");
    var themeId = THEME_IDS.indexOf(requestedTheme) >= 0 ? requestedTheme : school.theme;
    if (THEME_IDS.indexOf(themeId) < 0) themeId = "tactical";
    return {
      school: school,
      schools: list,
      theme: themeOf(themeId),
      themeId: themeId,
      unknownSchool: Boolean(requestedSlug) && !getSchool(requestedSlug)
    };
  }

  function rememberSchool(slug) {
    write("bl_academy_last_school", slug);
  }

  function shareUrl(school, themeId, loc) {
    var base = basePathFrom(loc || global.location);
    var url = base + "?school=" + encodeURIComponent(school.slug);
    if (themeId) url += "&theme=" + encodeURIComponent(themeId);
    return (loc || global.location).origin + url;
  }

  /* --------------------------------------------------------------- records */

  function getRecords() {
    var raw = read(REC_KEY);
    if (!raw) return {};
    try {
      return JSON.parse(raw) || {};
    } catch (e) {
      return {};
    }
  }

  function getRecord(slug) {
    return getRecords()[slug] || {};
  }

  function putRecord(slug, mode, record) {
    var all = getRecords();
    var forSchool = all[slug] || {};
    var prev = forSchool[mode] || {};
    if (!prev.best || record.best > prev.best) {
      forSchool[mode] = {
        best: record.best,
        detail: record.detail || "",
        at: new Date().toISOString().slice(0, 10)
      };
      all[slug] = forSchool;
      write(REC_KEY, JSON.stringify(all));
      return true;
    }
    return false;
  }

  /* ------------------------------------------------------------------ sound */

  function muted() {
    return read(MUTE_KEY) === "1";
  }
  function setMuted(value) {
    write(MUTE_KEY, value ? "1" : "0");
  }

  var audio = null;
  function beep(kind) {
    if (muted()) return;
    try {
      var Ctx = global.AudioContext || global.webkitAudioContext;
      if (!Ctx) return;
      if (!audio) audio = new Ctx();
      if (audio.state === "suspended") audio.resume();
      var now = audio.currentTime;
      var tones = {
        tap: [[520, 0.05, "square", 0.03]],
        correct: [[660, 0.08, "triangle", 0.06], [990, 0.12, "triangle", 0.05]],
        wrong: [[190, 0.16, "sawtooth", 0.05], [120, 0.2, "sawtooth", 0.04]],
        round: [[440, 0.06, "sine", 0.04], [660, 0.1, "sine", 0.04]],
        win: [[523, 0.1, "triangle", 0.05], [659, 0.1, "triangle", 0.05], [784, 0.14, "triangle", 0.05], [1046, 0.22, "triangle", 0.05]],
        lose: [[330, 0.14, "sine", 0.05], [262, 0.18, "sine", 0.045], [196, 0.24, "sine", 0.04]]
      };
      var list = tones[kind] || tones.tap;
      list.forEach(function (t, i) {
        var osc = audio.createOscillator();
        var gain = audio.createGain();
        var start = now + i * 0.09;
        osc.type = t[2];
        osc.frequency.setValueAtTime(t[0], start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(t[3], start + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + t[1]);
        osc.connect(gain).connect(audio.destination);
        osc.start(start);
        osc.stop(start + t[1] + 0.02);
      });
    } catch (e) {
      /* sound is optional */
    }
  }

  /* ------------------------------------------------------------------ utils */

  function shuffle(list) {
    var out = list.slice();
    for (var i = out.length - 1; i > 0; i -= 1) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /** Relay pool: the academy's own sentences + multi-word answers from its questions. */
  function sentencePool(school) {
    var derived = (school.questions || [])
      .map(function (item) { return item.a; })
      .filter(function (answer) { return answer.split(/\s+/).length >= 3; });
    var own = (school.sentences && school.sentences.length ? school.sentences : BASE_SENTENCES);
    var seen = {};
    return own.concat(derived).filter(function (sentence) {
      var k = sentence.toLowerCase();
      if (seen[k]) return false;
      seen[k] = true;
      return true;
    });
  }

  global.BLA = {
    THEMES: THEMES,
    THEME_IDS: THEME_IDS,
    themeOf: themeOf,
    BASE_SENTENCES: BASE_SENTENCES,
    BASE_QUESTIONS: toQuestions(BASE_QUESTIONS),
    DEFAULT_SCHOOLS: DEFAULT_SCHOOLS,
    getSchools: getSchools,
    saveSchools: saveSchools,
    getSchool: getSchool,
    activeSchools: activeSchools,
    slugify: slugify,
    uniqueSlug: uniqueSlug,
    parseQuestionLines: parseQuestionLines,
    questionsToText: questionsToText,
    resolve: resolve,
    rememberSchool: rememberSchool,
    basePathFrom: basePathFrom,
    shareUrl: shareUrl,
    getRecord: getRecord,
    putRecord: putRecord,
    sentencePool: sentencePool,
    muted: muted,
    setMuted: setMuted,
    beep: beep,
    shuffle: shuffle,
    esc: esc
  };
})(typeof window !== "undefined" ? window : globalThis);
