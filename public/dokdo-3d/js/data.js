// Dokdo 3D Adventure — story, NPC dialogue and quiz data.
// Every text field is bilingual: { en, ko }. Quizzes always have exactly ONE correct option.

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
        en: "Welcome to Korea! I'm Officer Min. Let's check your Korean before you enter — two quick questions!",
        ko: "환영합니다! 저는 민 장교입니다. 입국 전에 한국어를 확인해 볼까요? 두 문제만 풀면 됩니다!",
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
      {
        phrase: "안녕하세요!",
        ro: "annyeonghaseyo",
        prompt: {
          en: "Officer Min smiles and says this. What does it mean?",
          ko: "민 장교가 웃으며 이렇게 말합니다. 무슨 뜻일까요?",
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
      {
        phrase: "감사합니다",
        ro: "gamsahamnida",
        prompt: {
          en: "How do you say “Thank you” in Korean?",
          ko: "한국어로 “고맙습니다”는 어떻게 말할까요?",
        },
        options: [
          { text: { en: "사랑해요 (saranghaeyo)", ko: "사랑해요 (saranghaeyo)" } },
          { text: { en: "안녕히 가세요 (annyeonghi gaseyo)", ko: "안녕히 가세요 (annyeonghi gaseyo)" } },
          { text: { en: "감사합니다 (gamsahamnida)", ko: "감사합니다 (gamsahamnida)" }, correct: true },
          { text: { en: "죄송합니다 (joesonghamnida)", ko: "죄송합니다 (joesonghamnida)" } },
        ],
        explain: {
          en: "감사합니다 (gamsahamnida) means “Thank you.” 사랑해요 means “I love you” and 죄송합니다 means “I'm sorry.”",
          ko: "감사합니다 (gamsahamnida)는 '고맙습니다'라는 뜻이에요. 사랑해요는 'I love you', 죄송합니다는 '미안합니다'예요.",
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
    subtitle: { en: "Palaces, a golden king and Namsan Tower. Learn two Korean words!", ko: "궁궐, 세종대왕상, 남산타워! 한국어 단어 두 개를 배워 볼까요?" },
    stampIcon: "🏯",
    spawn: { x: 0, z: 16, yaw: 0 },
    npc: {
      id: "jiyeon",
      name: { en: "Jiyeon", ko: "지연" },
      emoji: "👩‍🎓",
      outfit: "hanbok",
      intro: {
        en: "Annyeong! Welcome to Seoul. Gwanghwamun Gate is right behind me — look at those curved roofs! Ready for two quick Korean questions?",
        ko: "안녕! 서울에 온 걸 환영해. 내 뒤에 광화문이 있어 — 저 멋진 기와지붕 좀 봐! 한국어 문제 두 개 풀어 볼까?",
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
      {
        phrase: "광화문",
        ro: "Gwanghwamun",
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
      {
        phrase: "물",
        ro: "mul",
        prompt: {
          en: "Which Korean word means “water”?",
          ko: "한국어로 '물(water)'은 무엇일까요?",
        },
        options: [
          { text: { en: "물 (mul)", ko: "물 (mul)" }, correct: true },
          { text: { en: "불 (bul)", ko: "불 (bul)" } },
          { text: { en: "밥 (bap)", ko: "밥 (bap)" } },
          { text: { en: "산 (san)", ko: "산 (san)" } },
        ],
        explain: {
          en: "물 (mul) is “water.” Listen closely: 불 (bul) is “fire” — just one letter different!",
          ko: "물(mul)은 'water'예요. 불(bul)은 'fire' — 한 글자만 다르니 조심하세요!",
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
      {
        phrase: "배",
        ro: "bae",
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
      {
        phrase: "바다",
        ro: "bada",
        prompt: {
          en: "Which Korean word means “sea / ocean”?",
          ko: "한국어로 '바다(sea / ocean)'는 무엇일까요?",
        },
        options: [
          { text: { en: "하늘 (haneul)", ko: "하늘 (haneul)" } },
          { text: { en: "바다 (bada)", ko: "바다 (bada)" }, correct: true },
          { text: { en: "산 (san)", ko: "산 (san)" } },
          { text: { en: "집 (jip)", ko: "집 (jip)" } },
        ],
        explain: {
          en: "바다 (bada) is the sea. 하늘 is the sky, 산 is a mountain and 집 is a house.",
          ko: "바다(bada)는 'sea'예요. 하늘은 sky, 산은 mountain, 집은 house입니다.",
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
    subtitle: { en: "You made it! One last quiz to earn your certificate.", ko: "드디어 도착! 마지막 퀴즈를 통과하고 인증서를 받으세요." },
    stampIcon: "🏝️",
    spawn: { x: -20, z: 0, yaw: -Math.PI / 2 },
    npc: {
      id: "kim",
      name: { en: "Guard Kim", ko: "김 경위" },
      emoji: "💂",
      outfit: "guard",
      intro: {
        en: "You made it all the way to Dokdo! I'm Guard Kim. Answer two final questions and I'll make you an official Dokdo Honorary Explorer!",
        ko: "여기까지 오셨네요! 독도입니다. 저는 김 경위입니다. 마지막 두 문제를 맞히면 '독도 명예 탐험가'로 임명해 드리죠!",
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
      {
        phrase: "독도",
        ro: "Dokdo",
        prompt: {
          en: "You reached this beautiful island at the eastern edge of Korea. What is its Korean name?",
          ko: "대한민국 동쪽 끝, 이 아름다운 섬에 도착했어요. 이 섬의 한국어 이름은 무엇일까요?",
        },
        options: [
          { text: { en: "제주도 (Jejudo)", ko: "제주도 (Jejudo)" } },
          { text: { en: "독도 (Dokdo)", ko: "독도 (Dokdo)" }, correct: true },
          { text: { en: "남산 (Namsan)", ko: "남산 (Namsan)" } },
          { text: { en: "부산 (Busan)", ko: "부산 (Busan)" } },
        ],
        explain: {
          en: "This is 독도 (Dokdo), Korea's easternmost island, home to sea lions, seagulls and a bright lighthouse!",
          ko: "여기는 대한민국 동쪽 끝의 섬, 독도(Dokdo)예요. 갈매기와 등대가 반겨 주는 대한민국 최동단 섬입니다!",
        },
      },
      {
        phrase: "태극기",
        ro: "Taegeukgi",
        prompt: {
          en: "The Korean flag flying over the lighthouse is called 태극기 (Taegeukgi). What does 기 (gi) mean?",
          ko: "등대 위에 펄럭이는 대한민국 국기는 태극기(Taegeukgi)입니다. 여기서 기(旗)는 무슨 뜻일까요?",
        },
        options: [
          { text: { en: "Flag", ko: "깃발" }, correct: true },
          { text: { en: "King", ko: "왕" } },
          { text: { en: "Sea", ko: "바다" } },
          { text: { en: "Light", ko: "빛" } },
        ],
        explain: {
          en: "기 (gi) means “flag.” 태극기 (Taegeukgi) is the Korean national flag.",
          ko: "기(旗)는 'flag', 즉 깃발을 뜻해요. 태극기(Taegeukgi)는 대한민국의 국기입니다.",
        },
      },
    ],
  },
];

export const TOTAL_QUESTIONS = STAGES.reduce((n, s) => n + s.questions.length, 0);
