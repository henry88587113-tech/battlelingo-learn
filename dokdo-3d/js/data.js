// Dokdo 3D Adventure — story, NPC dialogue and quiz data (v2: 10 missions, 5 question types).
// Every text field is bilingual: { en, ko }.
// Question types (all with exactly ONE correct answer):
//   "choice"  — 4-choice multiple choice
//   "image"   — picture click (4 picture cards)
//   "order"   — sentence order (tap word chips in order)
//   "blank"   — fill in the blank (4 word options)
//   "speak"   — voice speaking (Korean TTS listen + mic; 4-choice fallback in `options`)

export const STAGES = [
  {
    id: "airport",
    name: { en: "Incheon Airport", ko: "인천국제공항" },
    short: { en: "Airport", ko: "공항" },
    kicker: { en: "STAGE 1 · ARRIVAL", ko: "1단계 · 입국" },
    title: { en: "Incheon International Airport", ko: "인천국제공항" },
    subtitle: { en: "Welcome to Korea! Say hello in Korean.", ko: "한국에 오신 걸 환영해요! 한국어로 인사해 볼까요?" },
    stampIcon: "🛂",
    spawn: { x: 0, z: 15, yaw: 0 },
    npc: {
      id: "min",
      name: { en: "Officer Min", ko: "민 장교" },
      emoji: "👮",
      outfit: "officer",
      intro: {
        en: "Welcome to Korea! I'm Officer Min. Let's check your Korean before you enter — greet me in Korean, then one quick question!",
        ko: "환영합니다! 저는 민 장교입니다. 입국 전에 한국어를 확인해 볼까요? 저에게 한국어로 인사해 보고, 문제 하나만 풀면 됩니다!",
      },
      done: {
        en: "Perfect! The gate to Seoul is open. Have a wonderful trip!",
        ko: "완벽해요! 서울로 가는 문이 열렸어요. 즐거운 여행 되세요!",
      },
      again: {
        en: "You already passed! Walk through the glowing gate to Seoul.",
        ko: "이미 통과했어요! 빛나는 문으로 걸어가 서울로 가세요.",
      },
    },
    rewardBody: {
      en: "Officer Min stamped your passport! The gate to Seoul is now open.",
      ko: "민 장교가 여권에 도장을 찍었어요! 이제 서울로 가는 문이 열립니다.",
    },
    gate: {
      sign: "TO SEOUL →",
      sub: { en: "Gate to Seoul", ko: "서울로 가는 문" },
      lockedToast: "Talk to Officer Min first to unlock the gate!",
      lockedToastKo: "먼저 민 장교와 대화해 문을 여세요!",
      unlockedToast: { en: "Gate unlocked! Walk through the glowing gate →", ko: "문이 열렸어요! 빛나는 문으로 걸어가세요 →" },
    },
    questions: [
      // Q1 · VOICE SPEAKING
      {
        type: "speak",
        phrase: "안녕하세요!",
        ro: "annyeonghaseyo",
        listen: "안녕하세요!",
        speak: {
          prompt: {
            en: "Officer Min smiles and bows: “안녕하세요!” Now it's your turn — tap the mic and greet him back in Korean!",
            ko: "민 장교가 웃으며 인사해요: “안녕하세요!” 이제 직접 말해 볼까요? 마이크를 누르고 한국어로 인사해 보세요!",
          },
          tip: { en: "Say: 안녕하세요! (an-nyeong-ha-se-yo)", ko: "따라 말해 보세요: 안녕하세요!" },
          accept: [
            "안녕하세요", "안녕하세여", "안녕하새요", "안녕하세용", "안녕하세염", "안녕하십니까", "안녕하세",
            "안녕", "annyeonghaseyo", "annyeong", "anyong", "annyong",
          ],
          success: { en: "You said it! Perfect Korean greeting!", ko: "잘했어요! 완벽한 한국어 인사예요!" },
        },
        prompt: {
          en: "Officer Min smiles and says “안녕하세요!” What does it mean?",
          ko: "민 장교가 웃으며 “안녕하세요!”라고 말해요. 무슨 뜻일까요?",
        },
        options: [
          { text: { en: "Hello / Hi", ko: "안녕하세요 / 안녕" }, correct: true },
          { text: { en: "Thank you", ko: "고마워요" } },
          { text: { en: "Goodbye", ko: "잘 가요" } },
          { text: { en: "I'm sorry", ko: "미안해요" } },
        ],
        explain: {
          en: "안녕하세요 (annyeonghaseyo) is the polite way to say “Hello” in Korean.",
          ko: "안녕하세요 (annyeonghaseyo)는 한국어로 가장 많이 쓰는 정중한 인사말이에요.",
        },
      },
      // Q2 · FILL IN THE BLANK
      {
        type: "blank",
        sentence: "도와주셔서 ___.",
        sentenceRo: "dowajusyeoseo ___.",
        answerWord: "감사합니다",
        listen: "도와주셔서 감사합니다.",
        prompt: {
          en: "You want to thank Officer Min for his help. Which word fills the blank?",
          ko: "민 장교의 도움에 고마움을 표현하려고 해요. 빈칸에 알맞은 말은?",
        },
        options: [
          { text: { en: "감사합니다 (gamsahamnida)", ko: "감사합니다 (gamsahamnida)" }, correct: true },
          { text: { en: "미안합니다 (mianhamnida)", ko: "미안합니다 (mianhamnida)" } },
          { text: { en: "안녕하세요 (annyeonghaseyo)", ko: "안녕하세요 (annyeonghaseyo)" } },
          { text: { en: "잘 자요 (jal jayo)", ko: "잘 자요 (jal jayo)" } },
        ],
        explain: {
          en: "도와주셔서 감사합니다 (dowajusyeoseo gamsahamnida) = “Thank you for your help.” 미안합니다 means “I'm sorry” and 잘 자요 means “Good night.”",
          ko: "‘도와주셔서 감사합니다’는 ‘Thank you for your help’라는 뜻이에요. 미안합니다는 'I'm sorry', 잘 자요는 'Good night'이에요.",
        },
      },
    ],
  },
  {
    id: "seoul",
    name: { en: "Seoul", ko: "서울" },
    short: { en: "Seoul", ko: "서울" },
    kicker: { en: "STAGE 2 · CAPITAL", ko: "2단계 · 수도" },
    title: { en: "Seoul · Gwanghwamun & Gyeongbokgung", ko: "서울 · 광화문과 경복궁" },
    subtitle: { en: "Palaces, two great statues and Namsan Tower. Three Korean missions await!", ko: "궁궐, 두 위인 동상, 남산타워! 한국어 미션 세 개가 기다려요!" },
    stampIcon: "🏯",
    spawn: { x: 0, z: 26, yaw: 0 },
    npc: {
      id: "jiyeon",
      name: { en: "Jiyeon", ko: "지연" },
      emoji: "👩‍🎓",
      outfit: "hanbok",
      intro: {
        en: "Annyeong! Welcome to Gwanghwamun Square. Gwanghwamun Gate is right behind me — look at those curved tiled roofs! Ready for three quick Korean missions?",
        ko: "안녕! 광화문 광장에 온 걸 환영해. 내 뒤에 광화문이 있어 — 저 멋진 기와지붕 좀 봐! 한국어 미션 세 개 도전해 볼까?",
      },
      done: {
        en: "You're a natural! The road to the East Sea Port is open. Let's go see the sea!",
        ko: "정말 잘하는데요! 동해 항구로 가는 길이 열렸어요. 바다 보러 가요!",
      },
      again: {
        en: "You already have the Seoul stamp! Head through the glowing gate to the East Sea Port.",
        ko: "서울 스탬프는 이미 받았어요! 빛나는 문으로 동해 항구에 가 보세요.",
      },
    },
    rewardBody: {
      en: "Jiyeon stamped your travel book! The gate to the East Sea Port is now open.",
      ko: "지연이 여행 수첩에 도장을 찍었어요! 이제 동해 항구로 가는 문이 열립니다.",
    },
    gate: {
      sign: "TO EAST SEA →",
      sub: { en: "Gate to East Sea Port", ko: "동해 항구로 가는 문" },
      lockedToast: "Talk to Jiyeon first to unlock the gate!",
      lockedToastKo: "먼저 지연과 대화해 문을 여세요!",
      unlockedToast: { en: "Gate unlocked! Walk through the glowing gate →", ko: "문이 열렸어요! 빛나는 문으로 걸어가세요 →" },
    },
    questions: [
      // Q1 · 4-CHOICE
      {
        type: "choice",
        phrase: "광화문",
        ro: "Gwanghwamun",
        listen: "광화문",
        prompt: {
          en: "The palace gate behind Jiyeon is called 광화문 (Gwanghwamun). What does 문 (mun) mean?",
          ko: "지연 뒤의 궁궐 문은 광화문(光化門)이에요. 여기서 문(門)은 무슨 뜻일까요?",
        },
        options: [
          { text: { en: "Mountain", ko: "산" } },
          { text: { en: "Door / Gate", ko: "문 / 대문" }, correct: true },
          { text: { en: "River", ko: "강" } },
          { text: { en: "King", ko: "왕" } },
        ],
        explain: {
          en: "문 (mun) means “door” or “gate.” 광화문 is the main gate of Gyeongbokgung Palace.",
          ko: "문(門)은 'door / gate', 즉 문이나 대문을 뜻해요. 광화문은 경복궁의 정문입니다.",
        },
      },
      // Q2 · PICTURE CLICK
      {
        type: "image",
        phrase: "물",
        ro: "mul",
        listen: "물",
        prompt: {
          en: "Tap the picture that means 물 (mul) — “water”!",
          ko: "‘물(mul)’은 어느 그림일까요? 알맞은 그림을 눌러 보세요!",
        },
        options: [
          { icon: "💧", label: { en: "물 (mul) · water", ko: "물 (mul) · 물" }, correct: true },
          { icon: "🔥", label: { en: "불 (bul) · fire", ko: "불 (bul) · 불" } },
          { icon: "🍚", label: { en: "밥 (bap) · rice", ko: "밥 (bap) · 밥" } },
          { icon: "⛰️", label: { en: "산 (san) · mountain", ko: "산 (san) · 산" } },
        ],
        explain: {
          en: "물 (mul) is “water.” Listen closely: 불 (bul) is “fire” — just one letter different!",
          ko: "물(mul)은 'water'예요. 불(bul)은 'fire' — 한 글자만 다르니 조심하세요!",
        },
      },
      // Q3 · SENTENCE ORDER
      {
        type: "order",
        listen: "저는 광화문에서 사진을 찍어요.",
        prompt: {
          en: "Tap the word chips in order to say: “I take a photo at Gwanghwamun.”",
          ko: "단어 칩을 순서대로 눌러 “나는 광화문에서 사진을 찍어요.”라는 뜻의 올바른 문장을 만드세요.",
        },
        tokens: [
          { word: "저는", gloss: { en: "I", ko: "나" } },
          { word: "광화문에서", gloss: { en: "at Gwanghwamun", ko: "장소 + 에서" } },
          { word: "사진을", gloss: { en: "a photo", ko: "목적어 + 을" } },
          { word: "찍어요", gloss: { en: "take (a photo)", ko: "동사" } },
        ],
        answer: ["저는", "광화문에서", "사진을", "찍어요"],
        shuffle: [2, 0, 3, 1],
        explain: {
          en: "저는 (I) + 광화문에서 (at Gwanghwamun) + 사진을 (a photo) + 찍어요 (take) = “I take a photo at Gwanghwamun.”",
          ko: "‘저는 광화문에서 사진을 찍어요’ = ‘I take a photo at Gwanghwamun.’ 한국어 어순은 주어 → 장소 → 목적어 → 동사예요.",
        },
      },
    ],
  },
  {
    id: "port",
    name: { en: "East Sea Port", ko: "동해 항구" },
    short: { en: "East Sea", ko: "동해" },
    kicker: { en: "STAGE 3 · SEA", ko: "3단계 · 바다" },
    title: { en: "East Sea Port & the Dokdo Ferry", ko: "동해 항구와 독도호" },
    subtitle: { en: "Meet Captain Park, answer two questions and board the Dokdo Ferry!", ko: "박 선장을 만나 두 문제를 풀고 독도호에 올라타세요!" },
    stampIcon: "⛴️",
    spawn: { x: 0, z: 15, yaw: 0 },
    npc: {
      id: "park",
      name: { en: "Captain Park", ko: "박 선장" },
      emoji: "🧑‍✈️",
      outfit: "captain",
      intro: {
        en: "Ahoy there! I'm Captain Park of the Dokdo Ferry. Two quick sea-themed questions, and we set sail for Dokdo!",
        ko: "안녕하세요! 독도호의 박 선장입니다. 바다에 관한 두 문제만 맞히면 독도로 출항합니다!",
      },
      done: {
        en: "All aboard! Tap the 🚢 Board Dokdo Ferry button and let's sail to Dokdo!",
        ko: "출항 준비 완료! 🚢 독도호 타기 버튼을 누르고 독도로 출발해요!",
      },
      again: {
        en: "The ferry is waiting! Tap 🚢 Board Dokdo Ferry to set sail.",
        ko: "배가 기다리고 있어요! 🚢 독도호 타기를 눌러 출항하세요.",
      },
    },
    rewardBody: {
      en: "Captain Park stamped your ticket! The Dokdo Ferry is ready to board.",
      ko: "박 선장이 승선권에 도장을 찍었어요! 이제 독도호에 탈 수 있습니다.",
    },
    gate: {
      sign: "DOKDO FERRY",
      sub: { en: "Dokdo Ferry", ko: "독도호" },
      lockedToast: "Talk to Captain Park first to get your boarding pass!",
      lockedToastKo: "먼저 박 선장과 대화해 승선권을 받으세요!",
      unlockedToast: { en: "All aboard! Tap 🚢 Board Dokdo Ferry to set sail →", ko: "출항합니다! 🚢 독도호 타기를 눌러 출발하세요 →" },
    },
    questions: [
      // Q1 · 4-CHOICE
      {
        type: "choice",
        phrase: "배",
        ro: "bae",
        listen: "배",
        prompt: {
          en: "Captain Park points at his ship and says “배” (bae). What does 배 mean?",
          ko: "박 선장이 배를 가리키며 “배”라고 말합니다. 무슨 뜻일까요?",
        },
        options: [
          { text: { en: "Bird", ko: "새" } },
          { text: { en: "Train", ko: "기차" } },
          { text: { en: "Ship / Boat", ko: "배 / 배 (ship)" }, correct: true },
          { text: { en: "Mountain", ko: "산" } },
        ],
        explain: {
          en: "배 (bae) means “ship” or “boat.” 독도호 (Dokdoho) is “Ship Dokdo” — the Dokdo Ferry!",
          ko: "배(bae)는 'ship / boat'예요. 독도호(Dokdoho)는 '독도로 가는 배'라는 뜻이죠!",
        },
      },
      // Q2 · FILL IN THE BLANK
      {
        type: "blank",
        sentence: "배를 타고 넓은 ___를 건너요.",
        sentenceRo: "baereul tago neolbeun ___reul geonneoyo.",
        answerWord: "바다",
        listen: "배를 타고 넓은 바다를 건너요.",
        prompt: {
          en: "Captain Park sails across the wide sea. Which word fills the blank?",
          ko: "박 선장이 넓은 바다를 건너요. 빈칸에 알맞은 말은?",
        },
        options: [
          { text: { en: "하늘 (haneul)", ko: "하늘 (haneul)" } },
          { text: { en: "바다 (bada)", ko: "바다 (bada)" }, correct: true },
          { text: { en: "산 (san)", ko: "산 (san)" } },
          { text: { en: "집 (jip)", ko: "집 (jip)" } },
        ],
        explain: {
          en: "배를 타고 넓은 바다를 건너요 = “We cross the wide sea by ship.” 바다 (bada) is the sea; 하늘 is the sky, 산 is a mountain and 집 is a house.",
          ko: "‘배를 타고 넓은 바다를 건너요’는 ‘We cross the wide sea by ship’이라는 뜻이에요. 바다(bada)는 sea, 하늘은 sky, 산은 mountain, 집은 house입니다.",
        },
      },
    ],
  },
  {
    id: "dokdo",
    name: { en: "Dokdo", ko: "독도" },
    short: { en: "Dokdo", ko: "독도" },
    kicker: { en: "STAGE 4 · DOKDO", ko: "4단계 · 독도" },
    title: { en: "Dokdo · Korea's Eastern Treasure", ko: "독도 · 대한민국의 동쪽 보물" },
    subtitle: { en: "You made it! Three final missions to earn your certificate.", ko: "드디어 도착! 마지막 미션 세 개를 통과하고 인증서를 받으세요." },
    stampIcon: "🏝️",
    spawn: { x: -20, z: 0, yaw: -Math.PI / 2 },
    npc: {
      id: "kim",
      name: { en: "Guard Kim", ko: "김 경위" },
      emoji: "💂",
      outfit: "guard",
      intro: {
        en: "You made it all the way to Dokdo! I'm Guard Kim. Answer three final questions and I'll make you an official Dokdo Honorary Explorer!",
        ko: "여기까지 오셨네요! 독도입니다. 저는 김 경위입니다. 마지막 세 문제를 맞히면 '독도 명예 탐험가'로 임명해 드리죠!",
      },
      done: {
        en: "Amazing! Welcome to Dokdo — you are now a Dokdo Honorary Explorer!",
        ko: "대단해요! 독도에 오신 걸 환영합니다 — 이제 당신은 '독도 명예 탐험가'입니다!",
      },
      again: {
        en: "You're already a Dokdo Honorary Explorer! Enjoy the view of our beautiful island.",
        ko: "이미 독도 명예 탐험가예요! 아름다운 독도를 마음껏 둘러보세요.",
      },
    },
    rewardBody: {
      en: "You did it! All four stamps collected.",
      ko: "해냈어요! 스탬프 네 개를 모두 모았습니다.",
    },
    gate: null,
    questions: [
      // Q1 · PICTURE CLICK
      {
        type: "image",
        phrase: "태극기",
        ro: "Taegeukgi",
        listen: "태극기",
        prompt: {
          en: "The Korean flag is called 태극기 (Taegeukgi). Tap the picture of 태극기!",
          ko: "대한민국 국기는 ‘태극기(Taegeukgi)’예요. 태극기가 그려진 그림을 눌러 보세요!",
        },
        options: [
          { icon: "🇰🇷", label: { en: "태극기 (Taegeukgi) · Korean flag", ko: "태극기 (Taegeukgi) · 대한민국 국기" }, correct: true },
          { icon: "🏝️", label: { en: "섬 (seom) · island", ko: "섬 (seom) · 섬" } },
          { icon: "🐦", label: { en: "갈매기 (galmaegi) · seagull", ko: "갈매기 (galmaegi) · 갈매기" } },
          { icon: "🚢", label: { en: "배 (bae) · ship", ko: "배 (bae) · 배" } },
        ],
        explain: {
          en: "태극기 (Taegeukgi) is the Korean national flag — the red-and-blue taegeuk circle with four black trigrams. 기 (gi) means “flag.”",
          ko: "태극기(Taegeukgi)는 대한민국의 국기예요. 빨간색과 파란색 태극 문양과 네 개의 검은 괘로 이루어져 있죠. 기(旗)는 '깃발(flag)'이라는 뜻이에요.",
        },
      },
      // Q2 · SENTENCE ORDER
      {
        type: "order",
        listen: "독도는 대한민국의 아름다운 섬입니다.",
        prompt: {
          en: "Tap the word chips in order to say: “Dokdo is a beautiful island of Korea.”",
          ko: "단어 칩을 순서대로 눌러 “독도는 대한민국의 아름다운 섬입니다.”라는 뜻의 올바른 문장을 만드세요.",
        },
        tokens: [
          { word: "독도는", gloss: { en: "Dokdo", ko: "독도 + 는(주제)" } },
          { word: "대한민국의", gloss: { en: "of Korea", ko: "대한민국 + 의" } },
          { word: "아름다운", gloss: { en: "beautiful", ko: "아름답다" } },
          { word: "섬입니다", gloss: { en: "is an island", ko: "섬 + 입니다" } },
        ],
        answer: ["독도는", "대한민국의", "아름다운", "섬입니다"],
        shuffle: [2, 0, 3, 1],
        explain: {
          en: "독도는 (Dokdo) + 대한민국의 (of Korea) + 아름다운 (beautiful) + 섬입니다 (is an island) = “Dokdo is a beautiful island of Korea.”",
          ko: "‘독도는 대한민국의 아름다운 섬입니다’ = 독도는 대한민국의 아름다운 섬이에요. ‘아름다운’은 명사 ‘섬’ 앞에서 꾸며 주는 말이에요.",
        },
      },
      // Q3 · 4-CHOICE
      {
        type: "choice",
        phrase: "한국 땅",
        ro: "hanguk ttang",
        listen: "독도는 한국 땅입니다.",
        prompt: {
          en: "Guard Kim declares: “독도는 한국 땅입니다!” What does 땅 (ttang) mean?",
          ko: "김 경위가 외칩니다: “독도는 한국 땅입니다!” 여기서 땅(ttang)은 무슨 뜻일까요?",
        },
        options: [
          { text: { en: "Sea", ko: "바다" } },
          { text: { en: "Sky", ko: "하늘" } },
          { text: { en: "Land / Territory", ko: "땅 / 영토" }, correct: true },
          { text: { en: "Flag", ko: "깃발" } },
        ],
        explain: {
          en: "땅 (ttang) means “land” or “territory.” 독도는 한국 땅입니다 = “Dokdo is Korean territory.”",
          ko: "땅(ttang)은 'land / territory', 즉 땅이나 영토를 뜻해요. ‘독도는 한국 땅입니다’는 ‘Dokdo is Korean territory’예요.",
        },
      },
    ],
  },
];

export const TOTAL_QUESTIONS = STAGES.reduce((n, s) => n + s.questions.length, 0);

/** The single correct option index of a question (guaranteed exactly one in data). */
export function correctIndexOf(q) {
  return q.options.findIndex((o) => o.correct === true);
}
