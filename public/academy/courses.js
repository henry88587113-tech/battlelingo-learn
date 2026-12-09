/* ==========================================================================
   BattleLingo × 영고 — Academy Arena · course packs
   Four course tabs share one engine:
     school  — the academy's own questions (the director's upload)
     suneung — 수능 영어: vocabulary, blanks, grammar
     topik   — TOPIK 한국어: vocabulary, grammar
     battle  — 배틀링고 릴레이: the two sets merged for team play
   Each pack feeds every game: words → duel/match/team, sentences →
   relay/cloze, derived pairs → OX, curated sets → synonym/grammar.
   ========================================================================== */
(function (global) {
  "use strict";

  function Q(rows) {
    return rows.map(function (r) {
      return { q: r[0], a: r[1], w: [r[2], r[3], r[4]] };
    });
  }

  var COURSES = [
    {
      id: "school",
      name: "학원 내신·기초 영어",
      short: "학원 문제",
      label: "ACADEMY SET",
      desc: "원장님이 올린 우리 학원 단어·문장"
    },
    {
      id: "suneung",
      name: "수능 영어",
      short: "수능 영어",
      label: "CSAT",
      desc: "어휘·빈칸·어법 실전 세트"
    },
    {
      id: "topik",
      name: "TOPIK 한국어",
      short: "TOPIK",
      label: "TOPIK",
      desc: "TOPIK 어휘·문법 세트"
    },
    {
      id: "battle",
      name: "배틀링고 릴레이",
      short: "배틀링고",
      label: "BATTLE RELAY",
      desc: "학원 + 수능 세트를 합친 팀 릴레이"
    }
  ];

  /* ------------------------------------------------------------------ 수능 */

  var CSAT_WORDS = Q([
    ["포기하다", "abandon", "accept", "admire", "afford"],
    ["명백한", "evident", "elegant", "earnest", "eager"],
    ["줄이다", "reduce", "refuse", "reflect", "regard"],
    ["유지하다", "maintain", "mention", "measure", "manage"],
    ["예측하다", "predict", "prevent", "prefer", "pretend"],
    ["충분한", "sufficient", "stubborn", "suitable", "subtle"],
    ["기여하다", "contribute", "conclude", "confuse", "consume"],
    ["인상적인", "impressive", "impossible", "impolite", "impatient"],
    ["필수적인", "essential", "especial", "eventual", "external"],
    ["대체로", "largely", "lately", "likely", "lightly"],
    ["설득하다", "persuade", "pursue", "protect", "produce"],
    ["뚜렷한", "distinct", "distant", "diligent", "delicate"]
  ]);

  var CSAT_SENTENCES = [
    "The study found that sleep improves memory.",
    "Many students give up when the problem looks too hard.",
    "Reading widely helps you understand unfamiliar contexts.",
    "The city plans to reduce traffic in the downtown area.",
    "Her explanation was clear enough for everyone to follow.",
    "Scientists predict that sea levels will keep rising.",
    "The more you practice, the more confident you become.",
    "A small habit repeated daily can change the result."
  ];

  var CSAT_SYNONYM = [
    { q: "abundant", a: "plentiful", w: ["scarce", "sudden", "narrow"], kind: "syn" },
    { q: "quit", a: "give up", w: ["continue", "improve", "borrow"], kind: "syn" },
    { q: "huge", a: "enormous", w: ["tiny", "quiet", "certain"], kind: "syn" },
    { q: "obvious", a: "clear", w: ["hidden", "rare", "polite"], kind: "syn" },
    { q: "ancient", a: "modern", w: ["old", "historic", "past"], kind: "ant" },
    { q: "expand", a: "shrink", w: ["grow", "widen", "extend"], kind: "ant" },
    { q: "rare", a: "common", w: ["unusual", "scarce", "strange"], kind: "ant" },
    { q: "refuse", a: "accept", w: ["decline", "reject", "ignore"], kind: "ant" }
  ];

  var CSAT_GRAMMAR = Q([
    [
      "다음 중 어법상 올바른 문장은?",
      "She suggested that he take a rest.",
      "She suggested that he takes a rest.",
      "She suggested that he taking a rest.",
      "She suggested that he took a rest."
    ],
    [
      "다음 중 어법상 올바른 문장은?",
      "The number of students is increasing.",
      "The number of students are increasing.",
      "A number of students is increasing.",
      "The number of students were increasing."
    ],
    [
      "다음 중 어법상 올바른 문장은?",
      "I look forward to hearing from you.",
      "I look forward to hear from you.",
      "I look forward hearing from you.",
      "I look forward to heard from you."
    ],
    [
      "다음 중 어법상 올바른 문장은?",
      "Hardly had he arrived when it started to rain.",
      "Hardly he had arrived when it started to rain.",
      "Hardly had he arrived than it started to rain.",
      "Hardly he arrived when it started raining."
    ],
    [
      "다음 중 어법상 올바른 문장은?",
      "Neither of the answers was correct.",
      "Neither of the answers were correct.",
      "Neither of the answers are correct.",
      "Neither of the answer was correct."
    ],
    [
      "다음 중 어법상 올바른 문장은?",
      "If I were you, I would apply now.",
      "If I was you, I would apply now.",
      "If I were you, I will apply now.",
      "If I am you, I would apply now."
    ]
  ]);

  /* ------------------------------------------------------------------ TOPIK */

  var TOPIK_WORDS = Q([
    ["물건을 넣어 들고 다니는 것", "가방", "신발", "우산", "지갑"],
    ["밥을 먹을 때 쓰는 도구", "숟가락", "거울", "이불", "베개"],
    ["하루 중 해가 뜨는 때", "아침", "저녁", "낮", "밤"],
    ["다른 사람의 말을 듣고 이해하는 것", "듣기", "읽기", "쓰기", "말하기"],
    ["시간이 언제인지 묻는 말", "언제", "어디", "누구", "무엇"],
    ["값을 깎아 달라고 부탁하는 말", "깎아 주세요", "세워 주세요", "불러 주세요", "데려다 주세요"],
    ["윗사람에게 정중하게 부탁하는 말", "해 주세요", "해 줘", "해라", "한다"],
    ["병원에서 증상을 말하는 표현", "머리가 아파요", "머리가 예뻐요", "머리가 길어요", "머리가 짧아요"],
    ["‘먹다’의 높임 표현", "드시다", "먹이다", "먹히다", "먹었다"],
    ["반대말이 ‘비싸다’인 말", "싸다", "많다", "작다", "짧다"],
    ["반대말이 ‘시작하다’인 말", "끝내다", "출발하다", "계속하다", "도착하다"],
    ["‘아프다’의 반대말", "건강하다", "피곤하다", "배고프다", "졸리다"]
  ]);

  var TOPIK_SENTENCES = [
    "저는 매일 아침에 한국어를 공부합니다.",
    "주말에 친구들과 영화를 보러 갔어요.",
    "이번 시험은 지난번보다 어려웠습니다.",
    "날씨가 추우니까 따뜻하게 입으세요.",
    "그 식당은 음식이 맛있어서 사람이 많아요.",
    "버스를 타고 학교까지 삼십 분쯤 걸려요.",
    "한국어를 잘하려면 매일 말해 보는 것이 좋습니다."
  ];

  var TOPIK_SYNONYM = [
    { q: "행복하다", a: "기쁘다", w: ["슬프다", "화나다", "지루하다"], kind: "syn" },
    { q: "어렵다", a: "힘들다", w: ["쉽다", "가볍다", "조용하다"], kind: "syn" },
    { q: "빠르다", a: "신속하다", w: ["느리다", "무겁다", "넓다"], kind: "syn" },
    { q: "재미있다", a: "흥미롭다", w: ["지루하다", "어둡다", "차갑다"], kind: "syn" },
    { q: "많다", a: "적다", w: ["넓다", "길다", "높다"], kind: "ant" },
    { q: "시작하다", a: "끝내다", w: ["출발하다", "계속하다", "도착하다"], kind: "ant" },
    { q: "밝다", a: "어둡다", w: ["환하다", "맑다", "따뜻하다"], kind: "ant" },
    { q: "간단하다", a: "복잡하다", w: ["단순하다", "쉽다", "작다"], kind: "ant" }
  ];

  var TOPIK_GRAMMAR = Q([
    [
      "다음 중 올바른 한국어 문장은?",
      "물을 마십니다.",
      "물이 마십니다.",
      "물에 마십니다.",
      "물로 마십니다."
    ],
    [
      "다음 중 올바른 한국어 문장은?",
      "책이 책상 위에 있어요.",
      "책을 책상 위에 있어요.",
      "책이 책상 위를 있어요.",
      "책이 책상 위로 있어요."
    ],
    [
      "다음 중 올바른 한국어 문장은?",
      "어제 비가 왔어요.",
      "어제 비를 왔어요.",
      "어제 비가 오았어요.",
      "어제 비가 와었어요."
    ],
    [
      "다음 중 올바른 한국어 문장은?",
      "아침에 빵을 먹었어요.",
      "아침가 빵이 먹었어요.",
      "아침을 빵을 먹었어요.",
      "아침에 빵이 먹었어요."
    ],
    [
      "다음 중 올바른 한국어 문장은?",
      "동생에게 선물을 주었어요.",
      "동생에서 선물을 주었어요.",
      "동생로 선물을 주었어요.",
      "동생에 선물을 주었어요."
    ],
    [
      "다음 중 올바른 한국어 문장은?",
      "저는 내일 회사에 갑니다.",
      "저는 내일 회사가 갑니다.",
      "저는 내일 회사를 갑니다.",
      "저는 내일 회사에서 갑니다."
    ]
  ]);

  /* --------------------------------------------------- school-level extras */

  var SCHOOL_SYNONYM = [
    { q: "big", a: "large", w: ["small", "fast", "new"], kind: "syn" },
    { q: "happy", a: "glad", w: ["sad", "angry", "tired"], kind: "syn" },
    { q: "begin", a: "start", w: ["finish", "close", "forget"], kind: "syn" },
    { q: "smart", a: "clever", w: ["slow", "weak", "loud"], kind: "syn" },
    { q: "hot", a: "cold", w: ["warm", "cool", "sweet"], kind: "ant" },
    { q: "easy", a: "difficult", w: ["simple", "quick", "quiet"], kind: "ant" },
    { q: "buy", a: "sell", w: ["give", "take", "make"], kind: "ant" }
  ];

  var SCHOOL_GRAMMAR = Q([
    [
      "다음 중 올바른 영어 문장은?",
      "She goes to school every day.",
      "She go to school every day.",
      "She going to school every day.",
      "She gone to school every day."
    ],
    [
      "다음 중 올바른 영어 문장은?",
      "I have two brothers.",
      "I has two brothers.",
      "I am have two brothers.",
      "I having two brothers."
    ],
    [
      "다음 중 올바른 영어 문장은?",
      "He does not like coffee.",
      "He do not like coffee.",
      "He not like coffee.",
      "He does not likes coffee."
    ],
    [
      "다음 중 올바른 영어 문장은?",
      "They were watching TV.",
      "They was watching TV.",
      "They were watch TV.",
      "They watching TV."
    ],
    [
      "다음 중 올바른 영어 문장은?",
      "This is the book I bought yesterday.",
      "This is the book I buyed yesterday.",
      "This is the book I have buy yesterday.",
      "This is the book I buying yesterday."
    ]
  ]);

  /* ------------------------------------------------------------- assembly */

  function dedupeWords(list) {
    var seen = {};
    return list.filter(function (item) {
      var key = item.q + "|" + item.a;
      if (seen[key]) return false;
      seen[key] = true;
      return true;
    });
  }

  function dedupeSentences(list) {
    var seen = {};
    return list.filter(function (sentence) {
      var key = sentence.replace(/\s+/g, " ").toLowerCase();
      if (seen[key]) return false;
      seen[key] = true;
      return true;
    });
  }

  function buildOx(words) {
    var items = [];
    words.forEach(function (word, i) {
      if (!word.a || !word.q) return;
      items.push({
        text: "‘" + word.a + "’의 뜻은 ‘" + word.q + "’이다.",
        answer: true,
        why: word.a + " = " + word.q
      });
      var other = words[(i + 3) % words.length];
      if (other && other.a !== word.a && other.q !== word.q) {
        items.push({
          text: "‘" + word.a + "’의 뜻은 ‘" + other.q + "’이다.",
          answer: false,
          why: word.a + " = " + word.q
        });
      }
    });
    return items;
  }

  function courseData(school, courseId) {
    var id = courseId;
    if (!COURSES.some(function (c) { return c.id === id; })) id = "school";
    var words;
    var sentences;
    var synonym;
    var grammar;
    if (id === "suneung") {
      words = CSAT_WORDS.slice();
      sentences = CSAT_SENTENCES.slice();
      synonym = CSAT_SYNONYM.slice();
      grammar = CSAT_GRAMMAR.slice();
    } else if (id === "topik") {
      words = TOPIK_WORDS.slice();
      sentences = TOPIK_SENTENCES.slice();
      synonym = TOPIK_SYNONYM.slice();
      grammar = TOPIK_GRAMMAR.slice();
    } else if (id === "battle") {
      words = dedupeWords((school.questions || []).concat(CSAT_WORDS));
      sentences = dedupeSentences((school.sentences || []).concat(CSAT_SENTENCES));
      synonym = SCHOOL_SYNONYM.concat(CSAT_SYNONYM);
      grammar = (school.questions ? SCHOOL_GRAMMAR : []).concat(CSAT_GRAMMAR);
    } else {
      words = (school.questions || []).slice();
      sentences = (school.sentences && school.sentences.length ? school.sentences : []).slice();
      synonym = SCHOOL_SYNONYM.slice();
      grammar = SCHOOL_GRAMMAR.slice();
    }
    var meta = COURSES.filter(function (c) { return c.id === id; })[0];
    return {
      id: id,
      name: meta.name,
      short: meta.short,
      label: meta.label,
      desc: meta.desc,
      words: words,
      sentences: sentences,
      synonym: synonym,
      grammar: grammar,
      ox: buildOx(words)
    };
  }

  global.BLAC = {
    COURSES: COURSES,
    courseData: courseData,
    buildOx: buildOx
  };
})(window);
