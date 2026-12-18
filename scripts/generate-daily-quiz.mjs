#!/usr/bin/env node
/**
 * Daily SEO quiz pages — track 1 of the daily SEO generator.
 *
 * Writes one complete HTML page per calendar date (Asia/Seoul):
 *   content/daily/YYYY-MM-DD.html   → published at /daily/YYYY-MM-DD.html
 * plus the archive index at /daily/archive/.
 *
 * Everything is self-contained: the question pool lives in this file, the page
 * carries its own CSS and JS, and nothing calls an external API — so a scheduled
 * run cannot fail because of a rate limit, a key or an outage.
 *
 * The date, not chance, picks the questions: `planFor(date)` is a pure function of
 * the date, so the same day always shows the same three questions, and 60+ days in
 * a row never repeat one (the pool is far larger than 3 × 64).
 *
 * Usage:
 *   node scripts/generate-daily-quiz.mjs                    # today
 *   node scripts/generate-daily-quiz.mjs --date 2026-12-20  # one date
 *   node scripts/generate-daily-quiz.mjs --backfill 60      # yesterday-59 .. today
 *   node scripts/generate-daily-quiz.mjs --from 2026-11-17 --to 2027-01-15
 *   node scripts/generate-daily-quiz.mjs --list             # what is already written
 */

import { readFile, writeFile, mkdir, readdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import {
  abs,
  rel,
  esc,
  site,
  head,
  header,
  footer,
  page,
  siteNode,
  breadcrumbNode,
  seoulToday,
  assertDate,
  addDays,
  dateRange,
  dayIndex,
  formatEn,
  formatEnLong,
  hash32,
  rng,
  shuffle,
  distractors,
  truncate,
} from "./seo-layout.mjs";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
export const OUT_DIR = path.join(ROOT, "content", "daily");
export const POOL_ORIGIN = "2026-12-01"; // challenge #1 of the rotation
const PER_DAY = 3;

/* ================================================================== the pool */

const GROUPS = {
  particles: { label: "Particles", level: "Beginner" },
  endings: { label: "Verb endings", level: "Beginner" },
  vocab: { label: "Vocabulary", level: "Beginner", q: "What does this Korean word mean?" },
  expressions: { label: "Everyday phrases", level: "Elementary", q: "When do you use this phrase?" },
  counters: { label: "Counting words", level: "Elementary", q: "Which counting word fits the blank?" },
  honorifics: { label: "Honorifics", level: "Intermediate" },
  spelling: { label: "Spelling", level: "Elementary" },
  numbers: { label: "Numbers", level: "Beginner" },
  nativeNumbers: { label: "Native numbers", level: "Elementary" },
};

/** Hand-written questions. Every one has exactly one defensible answer. */
const ITEMS = {
  particles: [
    { ko: "저___ 학생이에요.", ro: "jeo___ haksaeng-ieyo.", hint: "I am a student.", q: "Which particle fills the blank?", a: "는", w: ["가", "를", "에"], why: "저 ends in a vowel, so the topic marker 는 follows directly: 저는 학생이에요." },
    { ko: "고양이___ 귀여워요.", ro: "goyang-i___ gwiyeowoyo.", hint: "The cat is cute.", q: "Which particle fills the blank?", a: "가", w: ["이", "를", "에"], why: "고양이 ends in a vowel, so the subject marker is 가: 고양이가 귀여워요." },
    { ko: "책___ 책상 위에 있어요.", ro: "chaek___ chaeksang wie isseoyo.", hint: "The book is on the desk.", q: "Which particle fills the blank?", a: "이", w: ["가", "를", "에"], why: "책 ends in a consonant (ㄱ), so the subject marker is 이: 책이." },
    { ko: "사과___ 먹어요.", ro: "sagwa___ meogeoyo.", hint: "I eat an apple.", q: "Which particle fills the blank?", a: "를", w: ["을", "에", "가"], why: "The object marker is 을 after a consonant and 를 after a vowel. 사과 ends in a vowel → 를." },
    { ko: "물___ 주세요.", ro: "mul___ juseyo.", hint: "Please give me some water.", q: "Which particle fills the blank?", a: "을", w: ["를", "에", "이"], why: "물 ends in ㄹ, a consonant, so the object marker is 을: 물을 주세요." },
    { ko: "학교___ 있어요.", ro: "hakgyo___ isseoyo.", hint: "I am at school.", q: "Which particle fills the blank?", a: "에", w: ["에서", "를", "이"], why: "Where something is sitting or standing takes 에. 에서 marks where an action happens: 학교에서 공부해요." },
    { ko: "학교___ 공부해요.", ro: "hakgyo___ gongbuhaeyo.", hint: "I study at school.", q: "Which particle fills the blank?", a: "에서", w: ["에", "를", "이"], why: "An action that happens somewhere takes 에서. 에 alone would only mark a location, not the activity." },
    { ko: "일요일___ 쉬어요.", ro: "iryoil___ swieoyo.", hint: "I rest on Sunday.", q: "Which particle fills the blank?", a: "에", w: ["에서", "부터", "을"], why: "Days and times take 에: 일요일에 쉬어요." },
    { ko: "친구___ 만나요.", ro: "chingu___ mannayo.", hint: "I meet a friend.", q: "Which particle fills the blank?", a: "를", w: ["을", "에", "에서"], why: "친구 ends in a vowel → 를. The person you meet is the object of 만나다." },
    { ko: "우유___ 마셔요.", ro: "uyu___ masyeoyo.", hint: "I drink milk.", q: "Which particle fills the blank?", a: "를", w: ["을", "에", "가"], why: "우유 ends in a vowel, so the object marker is 를." },
    { ko: "빵___ 좋아해요.", ro: "ppang___ joahaeyo.", hint: "I like bread.", q: "Which particle fills the blank?", a: "을", w: ["를", "에", "이"], why: "빵 ends in ㅇ, a consonant, so the object marker is 을: 빵을 좋아해요." },
    { ko: "저___ 커피를 좋아해요.", ro: "jeo___ keopireul joahaeyo.", hint: "I like coffee.", q: "Which particle fills the blank?", a: "는", w: ["가", "를", "에"], why: "The speaker is the topic of the sentence, so 저 takes 는: 저는." },
    { ko: "이것___ 뭐예요?", ro: "igeot___ mwoyeyo?", hint: "What is this?", q: "Which particle fills the blank?", a: "은", w: ["는", "이", "을"], why: "것 ends in ㅅ → 은. 이것은 뭐예요? is the standard form." },
    { ko: "버스___ 가요.", ro: "beoseu___ gayo.", hint: "I go by bus.", q: "Which particle fills the blank?", a: "로", w: ["으로", "에", "에서"], why: "The means of transport takes (으)로. 버스 ends in a vowel, so 로: 버스로 가요." },
    { ko: "사과___ 바나나를 샀어요.", ro: "sagwa___ bananareul sasseoyo.", hint: "I bought apples and bananas.", q: "Which particle fills the blank?", a: "와", w: ["과", "를", "에"], why: "와/과 lists two nouns ('and'). Use 와 after a vowel and 과 after a consonant: 사과와 바나나." },
    { ko: "빵___ 우유를 샀어요.", ro: "ppang___ uyureul sasseoyo.", hint: "I bought bread and milk.", q: "Which particle fills the blank?", a: "과", w: ["와", "을", "에"], why: "빵 ends in a consonant, so it is 과: 빵과 우유." },
    { ko: "물___ 마셔요.", ro: "mul___ masyeoyo.", hint: "I drink only water.", q: "Which particle fills the blank?", a: "만", w: ["도", "를", "에"], why: "만 means 'only': 물만 마셔요 = I drink only water." },
    { ko: "우리___ 같이 가요.", ro: "uri___ gachi gayo.", hint: "We are going too.", q: "Which particle fills the blank?", a: "도", w: ["만", "를", "에"], why: "도 means 'also/too': 우리도 같이 가요 = we are going too." },
    { ko: "친구___ 이름이 뭐예요?", ro: "chingu___ ireumi mwoyeyo?", hint: "What is your friend's name?", q: "Which particle fills the blank?", a: "의", w: ["에", "를", "에서"], why: "의 marks possession: 친구의 이름 = your friend's name." },
    { ko: "9시___ 6시까지 일해요.", ro: "ahop si___ yeoseot si-kkaji ilhaeyo.", hint: "I work from nine to six.", q: "Which particle fills the blank?", a: "부터", w: ["까지", "에서", "에"], why: "부터 is the starting point and 까지 the end point: 9시부터 6시까지." },
    { ko: "한국어___ 배워요.", ro: "hangugeo___ baewoyo.", hint: "I learn Korean.", q: "Which particle fills the blank?", a: "를", w: ["을", "에", "가"], why: "한국어 ends in a vowel, so the object marker is 를: 한국어를 배워요." },
    { ko: "여기___ 앉으세요.", ro: "yeogi___ anjeuseyo.", hint: "Please sit here.", q: "Which particle fills the blank?", a: "에", w: ["에서", "를", "이"], why: "The place you sit down takes 에: 여기에 앉으세요." },
  ],

  endings: [
    { ko: "매일 한국어를 공부___.", ro: "maeil hangugeoreul gongbu___.", hint: "I study Korean every day.", q: "Which ending means \"I study (present, polite)\"?", a: "해요", w: ["했어요", "할 거예요", "하세요"], why: "The polite present of 하다 is 해요: 공부해요." },
    { ko: "어제 영화를 봤___.", ro: "eoje yeonghwareul bwat___.", hint: "I watched a movie yesterday.", q: "Which ending completes the past tense?", a: "어요", w: ["을 거예요", "고 싶어요", "으세요"], why: "봤- is already past (보- + -았-), so the polite ending is 어요: 봤어요." },
    { ko: "내일 비가 올 ___.", ro: "naeil biga ol ___.", hint: "It will rain tomorrow.", q: "Which ending means \"will\" (a guess about the future)?", a: "거예요", w: ["어요", "었어요", "고 싶어요"], why: "(으)ㄹ 거예요 is the future: 올 거예요 = it will rain." },
    { ko: "물을 마시고 ___.", ro: "mureul masigo ___.", hint: "I want to drink water.", q: "Which ending means \"want to\"?", a: "싶어요", w: ["거예요", "었어요", "으세요"], why: "고 싶어요 after a verb stem means 'want to': 마시고 싶어요." },
    { ko: "여기 앉___.", ro: "yeogi an___.", hint: "Please sit here.", q: "Which ending is the polite imperative?", a: "으세요", w: ["아요", "었어요", "을 거예요"], why: "앉다 drops 다 and takes 으세요 after a consonant: 앉으세요. It is the everyday 'please do' form." },
    { ko: "이거 얼마___?", ro: "igeo eolma___?", hint: "How much is this?", q: "Which form of 이다 fits a vowel-final word?", a: "예요", w: ["이에요", "이어요", "이다"], why: "After a vowel, 이다 contracts to 예요: 얼마예요? After a consonant it stays 이에요: 학생이에요." },
    { ko: "저는 학생___.", ro: "jeoneun haksaeng___.", hint: "I am a student.", q: "Which form of 이다 fits a consonant-final word?", a: "이에요", w: ["예요", "이어요", "이다"], why: "학생 ends in ㅇ, so 이다 keeps its 이: 학생이에요." },
    { ko: "밥을 먹___ 이를 닦아요.", ro: "babeul meok___ ireul dakayo.", hint: "I eat and then brush my teeth.", q: "Which ending links two actions in order?", a: "고", w: ["서", "지만", "으면"], why: "고 simply lists actions in order: 먹고 = eat and (then)." },
    { ko: "비가 와___ 우산을 써요.", ro: "biga wa___ usaneul sseoyo.", hint: "It is raining, so I use an umbrella.", q: "Which ending means \"because / so\"?", a: "서", w: ["고", "지만", "으면"], why: "아/어서 gives the reason: 비가 와서 우산을 써요." },
    { ko: "한국어는 어렵___ 재미있어요.", ro: "hangugeoneun eoryeop___ jaemiisseoyo.", hint: "Korean is difficult but interesting.", q: "Which ending means \"but\"?", a: "지만", w: ["고", "서", "으면"], why: "지만 contrasts two clauses: 어렵지만 재미있어요." },
    { ko: "시간이 있___ 같이 가요.", ro: "sigani it___ gachi gayo.", hint: "If you have time, let's go together.", q: "Which ending means \"if\"?", a: "으면", w: ["어서", "지만", "고"], why: "있- ends in a consonant → 으면: 있으면 = if (you) have." },
    { ko: "같이 먹___.", ro: "gachi meok___.", hint: "Let's eat together.", q: "Which ending is the formal \"let's\"?", a: "읍시다", w: ["어요", "을 거예요", "고 싶어요"], why: "-(으)ㅂ시다 is the formal 'let's': 먹읍시다, 갑시다." },
    { ko: "저는 수영___ 수 있어요.", ro: "jeoneun suyeong___ su isseoyo.", hint: "I can swim.", q: "Which form completes \"can do\"?", a: "할", w: ["하", "해", "하고"], why: "수영하다 becomes 수영할 before 수 있어요: 수영할 수 있어요 = I can swim." },
    { ko: "내일부터 운동___.", ro: "naeilbuteo undong___.", hint: "I will exercise from tomorrow.", q: "Which ending means \"I will\"?", a: "할 거예요", w: ["했어요", "해요", "하세요"], why: "(으)ㄹ 거예요 is the future plan: 운동할 거예요." },
    { ko: "어제 뭐 ___?", ro: "eoje mwo ___?", hint: "What did you do yesterday?", q: "Which ending asks about the past politely?", a: "했어요", w: ["해요", "할 거예요", "하세요"], why: "어제 sets the past, so the polite past 했어요 fits: 뭐 했어요?" },
    { ko: "이 책 재미있___.", ro: "i chaek jaemiit___.", hint: "This book is interesting, isn't it?", q: "Which ending shows you just noticed and expect agreement?", a: "네요", w: ["어요", "었어요", "을 거예요"], why: "네요 invites the listener to agree: 재미있네요 = it's interesting, isn't it." },
    { ko: "지금 뭐 ___?", ro: "jigeum mwo ___?", hint: "What are you doing now?", q: "Which ending asks about right now, politely?", a: "해요", w: ["했어요", "할 거예요", "하세요"], why: "지금 asks about the present, so 해요 fits: 뭐 해요?" },
    { ko: "한국에 가___ 싶어요.", ro: "hanguge ga___ sipeoyo.", hint: "I want to go to Korea.", q: "Which ending pairs with 싶어요?", a: "고", w: ["서", "면", "지만"], why: "The 'want to' pattern is fixed: verb stem + 고 싶어요 → 가고 싶어요." },
    { ko: "주말에 친구를 만났___.", ro: "jumare chingureul mannat___.", hint: "I met a friend on the weekend.", q: "Which ending completes the past tense?", a: "어요", w: ["아요", "을 거예요", "고 싶어요"], why: "만났- already carries the past, so the polite ending is 어요: 만났어요." },
    { ko: "한국어를 배운 ___ 1년 됐어요.", ro: "hangugeoreul baeun ___ ilnyeon dwaesseoyo.", hint: "It has been a year since I started learning Korean.", q: "Which ending means \"since\"?", a: "지", w: ["고", "서", "면"], why: "(으)ㄴ 지 + time means 'it has been … since': 배운 지 1년 됐어요." },
    { ko: "내일 시간이 없___ 오늘 만나요.", ro: "naeil sigani eop___ oneul mannayo.", hint: "Since I have no time tomorrow, let's meet today.", q: "Which ending means \"since (a reason)\"?", a: "으니까", w: ["지만", "고", "으면"], why: "(으)니까 gives a reason the other person should act on: 없으니까." },
    { ko: "저는 아침을 안 ___.", ro: "jeoneun achimeul an ___.", hint: "I do not eat breakfast.", q: "Which ending makes the polite negative?", a: "먹어요", w: ["먹었어요", "먹을 거예요", "먹으세요"], why: "안 + verb + 어요 is the ordinary negative: 안 먹어요." },
  ],

  vocab: [
    { ko: "사과", ro: "sagwa", hint: "noun · fruit", a: "apple", w: ["pear", "peach", "potato"], why: "사과 is an apple. 배 is a pear, 복숭아 a peach." },
    { ko: "물", ro: "mul", hint: "noun · drink", a: "water", w: ["fire", "milk", "wind"], why: "물 is water. 불 is fire — one sound apart, so listen for the final ㄹ." },
    { ko: "책", ro: "chaek", hint: "noun · school", a: "book", w: ["desk", "bag", "letter"], why: "책 is a book; 책상 is a desk (book + table)." },
    { ko: "학교", ro: "hakgyo", hint: "noun · place", a: "school", w: ["hospital", "market", "station"], why: "학교 is school (학 = study, 교 = school building)." },
    { ko: "친구", ro: "chingu", hint: "noun · people", a: "friend", w: ["teacher", "brother", "neighbor"], why: "친구 is a friend of any age; 선생님 is a teacher." },
    { ko: "밥", ro: "bap", hint: "noun · food", a: "rice / a meal", w: ["soup", "bread", "noodles"], why: "밥 means both cooked rice and a meal: 밥 먹었어요? = have you eaten?" },
    { ko: "집", ro: "jip", hint: "noun · place", a: "house / home", w: ["office", "car", "garden"], why: "집 is a house or your home. 회사 is the office." },
    { ko: "시간", ro: "sigan", hint: "noun · abstract", a: "time", w: ["weather", "money", "place"], why: "시간 is time; 시간이 없어요 = I have no time." },
    { ko: "사람", ro: "saram", hint: "noun · people", a: "person", w: ["animal", "child", "name"], why: "사람 is a person. 이름 is a name." },
    { ko: "돈", ro: "don", hint: "noun · money", a: "money", w: ["time", "gold", "price"], why: "돈 is money; 값 is a price." },
    { ko: "아침", ro: "achim", hint: "noun · time of day", a: "morning", w: ["evening", "noon", "night"], why: "아침 is morning, and also breakfast: 아침을 먹어요." },
    { ko: "저녁", ro: "jeonyeok", hint: "noun · time of day", a: "evening / dinner", w: ["morning", "lunch", "midnight"], why: "저녁 covers the evening and the evening meal. 점심 is lunch." },
    { ko: "날씨", ro: "nalssi", hint: "noun · weather", a: "weather", w: ["season", "temperature", "wind"], why: "날씨 is the weather: 날씨가 좋아요 = the weather is nice." },
    { ko: "가방", ro: "gabang", hint: "noun · everyday object", a: "bag", w: ["shoe", "hat", "coat"], why: "가방 is a bag. 신발 is shoes." },
    { ko: "의자", ro: "uija", hint: "noun · furniture", a: "chair", w: ["table", "door", "window"], why: "의자 is a chair; 책상 is a desk, 탁자 a table." },
    { ko: "창문", ro: "changmun", hint: "noun · house part", a: "window", w: ["wall", "floor", "roof"], why: "창문 is a window (창 + 문, a door for light)." },
    { ko: "병원", ro: "byeongwon", hint: "noun · place", a: "hospital", w: ["pharmacy", "school", "bank"], why: "병원 is a hospital or clinic. 약국 is a pharmacy." },
    { ko: "시장", ro: "sijang", hint: "noun · place", a: "market", w: ["museum", "library", "park"], why: "시장 is a traditional market; 마트 is a supermarket." },
    { ko: "지하철", ro: "jihacheol", hint: "noun · transport", a: "subway", w: ["bus", "taxi", "bicycle"], why: "지하철 is the subway (지하 = underground, 철 = rail)." },
    { ko: "비행기", ro: "bihaenggi", hint: "noun · transport", a: "airplane", w: ["train", "ship", "car"], why: "비행기 is an airplane. 기차 is a train." },
    { ko: "여행", ro: "yeohaeng", hint: "noun · activity", a: "travel", w: ["homework", "shopping", "exercise"], why: "여행 is travel: 여행을 좋아해요 = I like travelling." },
    { ko: "숙제", ro: "sukje", hint: "noun · school", a: "homework", w: ["exam", "lesson", "letter"], why: "숙제 is homework. 시험 is an exam." },
    { ko: "시험", ro: "siheom", hint: "noun · school", a: "exam", w: ["homework", "holiday", "meeting"], why: "시험 is an exam: 시험을 봐요 = I take an exam." },
    { ko: "약속", ro: "yaksok", hint: "noun · everyday", a: "a promise / an appointment", w: ["present", "question", "story"], why: "약속 covers both a promise and a plan to meet: 약속이 있어요." },
    { ko: "선물", ro: "seonmul", hint: "noun · everyday", a: "gift", w: ["letter", "money", "ticket"], why: "선물 is a gift you give; 편지 is a letter." },
    { ko: "기분", ro: "gibun", hint: "noun · feeling", a: "mood / how you feel", w: ["health", "dream", "voice"], why: "기분 is your mood at the moment: 기분이 좋아요." },
    { ko: "계획", ro: "gyehoek", hint: "noun · abstract", a: "plan", w: ["result", "reason", "habit"], why: "계획 is a plan: 주말 계획이 뭐예요?" },
    { ko: "경험", ro: "gyeongheom", hint: "noun · abstract", a: "experience", w: ["opinion", "example", "memory"], why: "경험 is experience: 경험이 있어요 = I have experience." },
    { ko: "준비", ro: "junbi", hint: "noun · abstract", a: "preparation", w: ["finish", "change", "choice"], why: "준비 is preparation: 준비했어요? = are you ready?" },
    { ko: "걱정", ro: "geokjeong", hint: "noun · feeling", a: "worry", w: ["surprise", "anger", "hope"], why: "걱정 is worry: 걱정하지 마세요 = don't worry." },
  ],

  expressions: [
    { ko: "잘 먹겠습니다", ro: "jal meokgetseumnida", hint: "said at a table", a: "Before eating: \"I will eat well.\"", w: ["After eating: \"I ate well.\"", "When leaving someone's house", "When you meet someone for the first time"], why: "Say it as you pick up your spoon. The answer, 잘 먹었습니다, comes after the meal." },
    { ko: "잘 먹었습니다", ro: "jal meogeotseumnida", hint: "said at a table", a: "After eating: \"I ate well, thank you.\"", w: ["Before eating, to say grace", "When you meet a teacher", "When you answer the phone"], why: "The past form marks the end of the meal. It also thanks the person who paid." },
    { ko: "안녕히 계세요", ro: "annyeonghi gyeseyo", hint: "goodbye", a: "You leave; the other person stays.", w: ["You stay; the other person leaves.", "You meet someone at 9 a.m.", "You answer a phone call"], why: "계세요 comes from 있다 (to stay), so you say it to the person remaining." },
    { ko: "안녕히 가세요", ro: "annyeonghi gaseyo", hint: "goodbye", a: "The other person leaves; you stay.", w: ["You leave; the other person stays.", "You greet a shop owner", "You thank someone for a gift"], why: "가세요 comes from 가다 (to go) — you say it to the person who is leaving." },
    { ko: "처음 뵙겠습니다", ro: "cheoeum boepgetseumnida", hint: "introductions", a: "When you meet someone for the first time (formal).", w: ["When you meet a friend you see every day", "When you say goodbye to a teacher", "When you apologise for being late"], why: "뵙다 is the humble 'to meet a superior'. Pair it with 잘 부탁드립니다." },
    { ko: "수고하셨습니다", ro: "sugohasyeotseumnida", hint: "at work", a: "To a colleague after a job well done.", w: ["To a customer who just bought something", "To a child who is crying", "To someone who is eating"], why: "It thanks someone for their effort at the end of a task or a shift." },
    { ko: "실례합니다", ro: "sillyehamnida", hint: "in public", a: "Excuse me — to get attention or pass through.", w: ["I am sorry for a serious mistake", "Nice to meet you", "See you tomorrow"], why: "Use it lightly for small interruptions. A real apology is 죄송합니다." },
    { ko: "잠시만요", ro: "jamsimanyo", hint: "on the phone / in a queue", a: "Just a second, please wait.", w: ["Please speak more slowly", "I do not understand", "Please come back tomorrow"], why: "Literally 'a short while'. It holds the other person for a moment." },
    { ko: "괜찮아요", ro: "gwaenchanayo", hint: "reassurance", a: "It is okay / I am fine.", w: ["I am angry", "I do not know", "Please help me"], why: "One phrase covers 'no thanks', 'I'm fine' and 'never mind' — the tone decides." },
    { ko: "잘 부탁드립니다", ro: "jal butakdeurimnida", hint: "introductions / requests", a: "Please look after this / I am counting on you.", w: ["Please forgive me", "I will do it myself", "Thank you for the meal"], why: "Said after an introduction or when handing work over. A polite all-purpose closing." },
    { ko: "축하합니다", ro: "chukhahamnida", hint: "good news", a: "Congratulations.", w: ["I am sorry to hear that", "Good luck next time", "Please sit down"], why: "For graduations, promotions, weddings. 생일 축하해요 is for birthdays." },
    { ko: "힘내세요", ro: "himnaeseyo", hint: "encouragement", a: "Cheer up / hang in there.", w: ["Please be quiet", "Hurry up", "Well done, that was perfect"], why: "Literally 'give strength'. Said to someone tired or worried." },
    { ko: "맛있게 드세요", ro: "masitge deuseyo", hint: "at a table", a: "Enjoy your meal (said to the person eating).", w: ["I will eat well (said by the eater)", "This tastes bad", "Please pay the bill"], why: "The eater says 잘 먹겠습니다; the host or server says 맛있게 드세요." },
    { ko: "어서 오세요", ro: "eoseo oseyo", hint: "shop / home", a: "Welcome — come on in.", w: ["Please leave now", "Sorry, we are closed", "Please wait outside"], why: "The standard greeting of a shop owner or host. 어서 means 'quickly/gladly'." },
    { ko: "조심하세요", ro: "josimhaseyo", hint: "warning / goodbye", a: "Be careful / take care.", w: ["Please hurry", "Do not touch that again", "Have a nice dream"], why: "Said on slippery roads, with hot food, or as a warm goodbye." },
    { ko: "다음에 봐요", ro: "daeume bwayo", hint: "goodbye", a: "See you next time.", w: ["Nice to meet you", "I am busy right now", "Long time no see"], why: "다음에 = next time. Friendly and casual-polite." },
    { ko: "생일 축하해요", ro: "saengil chukhahaeyo", hint: "celebration", a: "Happy birthday.", w: ["Happy new year", "Congratulations on your wedding", "Get well soon"], why: "생일 = birthday, 축하 = celebration." },
    { ko: "말씀 많이 들었습니다", ro: "malsseum mani deureotseumnida", hint: "meeting a senior", a: "I have heard a lot about you.", w: ["I did not hear what you said", "Please say it again", "I will tell everyone about you"], why: "Pleasant politeness when meeting a senior or a friend's family." },
  ],

  counters: [
    { ko: "책 세 ___.", ro: "chaek se ___.", hint: "three books", a: "권", w: ["개", "명", "마리"], why: "Books, notebooks and magazines count with 권: 세 권." },
    { ko: "사과 두 ___.", ro: "sagwa du ___.", hint: "two apples", a: "개", w: ["권", "마리", "잔"], why: "개 counts general objects: 두 개." },
    { ko: "고양이 한 ___.", ro: "goyangi han ___.", hint: "one cat", a: "마리", w: ["개", "명", "권"], why: "Animals and fish count with 마리: 한 마리." },
    { ko: "학생 세 ___.", ro: "haksaeng se ___.", hint: "three students", a: "명", w: ["마리", "권", "잔"], why: "People count with 명 (honorific 분): 세 명." },
    { ko: "커피 한 ___.", ro: "keopi han ___.", hint: "one cup of coffee", a: "잔", w: ["개", "병", "권"], why: "Cups and glasses use 잔: 커피 한 잔." },
    { ko: "물 한 ___.", ro: "mul han ___.", hint: "one bottle of water", a: "병", w: ["잔", "개", "명"], why: "Bottles use 병: 물 한 병." },
    { ko: "자동차 한 ___.", ro: "jadongcha han ___.", hint: "one car", a: "대", w: ["개", "마리", "권"], why: "Machines and vehicles use 대: 차 한 대." },
    { ko: "종이 두 ___.", ro: "jongi du ___.", hint: "two sheets of paper", a: "장", w: ["개", "권", "명"], why: "Flat sheets — paper, tickets, photos — use 장: 두 장." },
    { ko: "우리 집은 3___이에요.", ro: "uri jibeun sam ___ieyo.", hint: "My home is on the third floor.", a: "층", w: ["개", "명", "번"], why: "Floor numbers use 층: 3층 = the third floor." },
    { ko: "한 ___ 더 해 주세요.", ro: "han ___ deo hae juseyo.", hint: "Please do it one more time.", a: "번", w: ["개", "층", "명"], why: "번 counts occurrences: 한 번 = one time." },
  ],

  honorifics: [
    { ko: "선생님___ 오셨어요.", ro: "seonsaengnim___ osyeosseoyo.", hint: "The teacher has arrived.", q: "Which particle honours the subject?", a: "께서", w: ["이", "가", "는"], why: "께서 is the honorific subject marker, and the verb becomes 오시다: 선생님께서 오셨어요." },
    { ko: "선생님은 지금 사무실에 ___.", ro: "seonsaengnimeun jigeum samusire ___.", hint: "The teacher is in the office now.", q: "Which verb is the honorific form of 있다?", a: "계세요", w: ["있어요", "없어요", "가세요"], why: "For a person you honour, 있다 becomes 계시다: 계세요." },
    { ko: "할머니께 선물을 ___.", ro: "halmeonikke seonmureul ___.", hint: "I gave my grandmother a gift.", q: "Which verb is the humble form of 주다 (to give)?", a: "드렸어요", w: ["줬어요", "받았어요", "보냈어요"], why: "When you give to someone above you, 주다 becomes 드리다: 드렸어요." },
    { ko: "어른께서 진지를 ___.", ro: "eoreunkkeseo jinjireul ___.", hint: "The elder is eating.", q: "Which verb is the honorific form of 먹다?", a: "드세요", w: ["먹어요", "마셔요", "자세요"], why: "A superior eats 진지 and the verb is 드시다: 진지를 드세요." },
    { ko: "부모님은 벌써 ___.", ro: "bumonimeun beolsseo ___.", hint: "My parents are already asleep.", q: "Which verb is the honorific form of 자다?", a: "주무세요", w: ["자요", "쉬세요", "일어나세요"], why: "For a superior, 자다 becomes 주무시다: 주무세요." },
    { ko: "선생님, 성함이 어떻게 ___?", ro: "seonsaengnim, seonghami eotteoke ___?", hint: "Teacher, what is your name?", q: "Which ending makes the question polite?", a: "되세요", w: ["돼요", "이에요", "있어요"], why: "성함 (honorific 이름) with 어떻게 되세요? is the polite way to ask a name." },
    { ko: "어머니, 이거 ___.", ro: "eomeoni, igeo ___.", hint: "Mother, please eat this.", q: "Which form is right for a parent?", a: "드세요", w: ["먹어", "먹어요", "먹자"], why: "To a parent you use the honorific 드세요, not 먹어요." },
    { ko: "할아버지, ___ 앉으세요.", ro: "harabeoji, ___ anjeuseyo.", hint: "Grandfather, please sit here.", q: "Which word is the honorific for 'meal'?", a: "진지", w: ["밥", "간식", "음료"], why: "The honorific word for a meal is 진지; the honorific for age is 연세, for a name 성함." },
  ],

  spelling: [
    { ko: "시간이 ___.", ro: "sigani ___", hint: "\"I have no time.\"", q: "Which spelling is correct?", a: "없어요", w: ["업서요", "없서요", "업써요"], why: "없 is written 없 (ㅄ) even though it sounds like 업: 없어요." },
    { ko: "이렇게 하면 ___.", ro: "ireoke hamyeon ___", hint: "\"You can do it this way.\"", q: "Which form of 되다 is correct here?", a: "돼요", w: ["되요", "되오", "돼오"], why: "돼 is a contraction of 되어, so 되어요 → 돼요. 되요 is always wrong." },
    { ko: "___ 기분이 좋아요.", ro: "___ gibuni joayo", hint: "\"For some reason I feel good.\"", q: "Which spelling is correct?", a: "왠지", w: ["웬지", "왠제", "웬제"], why: "왠지 is short for 왜인지 (because of what). 웬 (= what kind of) is a different word." },
    { ko: "___?", ro: "___?", hint: "\"What brings you here?\" (surprised greeting)", q: "Which spelling is correct?", a: "웬일이야?", w: ["왠일이야?", "웬닐이야?", "왠닐이야?"], why: "웬일 = what kind of happening, from 웬 + 일. 왠 is only short for 왜인." },
    { ko: "이거 정말 ___.", ro: "igeo jeongmal ___", hint: "\"This is really delicious.\"", q: "Which spelling is correct?", a: "맛있어요", w: ["마싰어요", "맛잇어요", "맛이써요"], why: "It is 맛 (taste) + 있 (to exist) + 어요: 맛있어요." },
    { ko: "선생님, ___.", ro: "seonsaengnim, ___", hint: "\"Thank you\", said to a teacher", q: "Which spelling is correct?", a: "감사합니다", w: ["감사햅니다", "감사함니다", "감사합니당"], why: "The ending is -ㅂ니다, written 합니다: 감사합니다." },
    { ko: "이거 ___?", ro: "igeo ___?", hint: "\"How much is this?\"", q: "Which spelling is correct?", a: "얼마예요?", w: ["얼마에요?", "얼마이에요?", "얼만가요?"], why: "After a vowel, 이에요 becomes 예요: 얼마예요?" },
    { ko: "늦어서 ___.", ro: "neujeoseo ___", hint: "\"I am sorry for being late.\"", q: "Which spelling is correct?", a: "죄송합니다", w: ["죄송햅니다", "죄송함니다", "쥐송합니다"], why: "Same ending as 감사합니다: -ㅂ니다 → 합니다." },
  ],
};

/* ---------------------------------------------------------------- numbers (generated) */

const SINO = [
  [1, "일", "il"], [2, "이", "i"], [3, "삼", "sam"], [4, "사", "sa"], [5, "오", "o"],
  [6, "육", "yuk"], [7, "칠", "chil"], [8, "팔", "pal"], [9, "구", "gu"], [10, "십", "sip"],
  [11, "십일", "sibil"], [12, "십이", "sibi"], [13, "십삼", "sipsam"], [14, "십사", "sipsa"],
  [15, "십오", "sibo"], [16, "십육", "simnyuk"], [17, "십칠", "sipchil"], [18, "십팔", "sippal"],
  [19, "십구", "sipgu"], [20, "이십", "isip"], [21, "이십일", "isibil"], [30, "삼십", "samsip"],
  [40, "사십", "sasip"], [50, "오십", "osip"], [60, "육십", "yuksip"], [70, "칠십", "chilsip"],
  [80, "팔십", "palsip"], [90, "구십", "gusip"], [100, "백", "baek"], [200, "이백", "ibaek"],
  [1000, "천", "cheon"], [3000, "삼천", "samcheon"], [5000, "오천", "ocheon"], [10000, "만", "man"],
];

const NATIVE = [
  [1, "한", "han"], [2, "두", "du"], [3, "세", "se"], [4, "네", "ne"], [5, "다섯", "daseot"],
  [6, "여섯", "yeoseot"], [7, "일곱", "ilgop"], [8, "여덟", "yeodeol"], [9, "아홉", "ahop"],
  [10, "열", "yeol"], [11, "열한", "yeolhan"], [12, "열두", "yeoldu"],
];

const EN_NUMBER = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
  "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"];

function enNumber(n) {
  if (n < 20) return EN_NUMBER[n];
  const tens = { 20: "twenty", 21: "twenty-one", 30: "thirty", 40: "forty", 50: "fifty", 60: "sixty", 70: "seventy", 80: "eighty", 90: "ninety", 100: "one hundred", 200: "two hundred", 1000: "one thousand", 3000: "three thousand", 5000: "five thousand", 10000: "ten thousand" };
  return tens[n] || String(n);
}

function numberItems() {
  const sino = [];
  const native = [];
  for (const [n, ko, ro] of SINO) {
    sino.push({
      g: "numbers",
      ko: String(n),
      ro,
      hint: `${enNumber(n)} · Sino-Korean (money, minutes, phone numbers)`,
      q: "How do you say this number in Sino-Korean?",
      a: ko,
      w: SINO.filter(([m]) => m !== n).slice(0, 40).map(([, k]) => k).filter((k, i, all) => all.indexOf(k) === i).slice(0, 30),
      why: `${n} in Sino-Korean is ${ko} (${ro}). Sino-Korean numbers are used for money, minutes and phone numbers.`,
    });
  }
  const units = [
    { unit: "개", ro: "gae", en: (n) => `${enNumber(n)} ${n === 1 ? "thing" : "things"}`, fill: (k) => `${k} 개`, rof: (r) => `${r} gae`, ko: (n) => `사과가 ___ 있어요.`, roSentence: "sagwa-ga ___ isseoyo.", hint: (n) => `There ${n === 1 ? "is" : "are"} ${enNumber(n)} apple${n === 1 ? "" : "s"}.` },
    { unit: "명", ro: "myeong", en: (n) => `${enNumber(n)} people`, fill: (k) => `${k} 명`, rof: (r) => `${r} myeong`, ko: () => `학생이 ___ 있어요.`, roSentence: "haksaeng-i ___ isseoyo.", hint: (n) => `There ${n === 1 ? "is" : "are"} ${enNumber(n)} student${n === 1 ? "" : "s"}.` },
    { unit: "시", ro: "si", en: (n) => `${enNumber(n)} o'clock`, fill: (k) => `${k} 시`, rof: (r) => `${r} si`, ko: () => `지금은 ___예요.`, roSentence: "jigeumeun ___yeyo.", hint: (n) => `It is ${enNumber(n)} o'clock.` },
  ];

  for (const spec of units) {
    const forms = NATIVE.filter(([n]) => (spec.unit === "시" ? n <= 12 : n <= 11));
    for (const [n, ko, ro] of forms) {
      native.push({
        g: "nativeNumbers",
        ko: spec.ko(n),
        ro: spec.roSentence,
        hint: spec.hint(n),
        q: "Which counting form fits the blank?",
        a: spec.fill(ko),
        w: forms.filter(([m]) => m !== n).map(([, k]) => spec.fill(k)),
        why: `${enNumber(n)} before a counting word is ${spec.fill(ko)} (${spec.rof(ro)}). Native numbers change shape in front of a counter: 하나 → 한, 둘 → 두, 셋 → 세.`,
      });
    }
  }

  // age uses 살 and the bare number
  for (const [n, ko, ro] of NATIVE.filter(([n]) => n <= 11)) {
    native.push({
      g: "nativeNumbers",
      ko: "동생은 ___ 살이에요.",
      ro: "dongsaengeun ___ sarieyo.",
      hint: `My younger sibling is ${enNumber(n)} years old.`,
      q: "Which number fits the blank?",
      a: ko,
      w: NATIVE.filter(([m]) => m !== n).map(([, k]) => k),
      why: `${enNumber(n)} years old is ${ko} 살 (${ro} sal). Age always uses native numbers with 살.`,
    });
  }
  return [...sino, ...native];
}

/* ---------------------------------------------------------------- pool assembly */

/**
 * Spread every group evenly across the whole list (normalised position), so any
 * three consecutive questions almost always come from three different topics —
 * even when one group is five times larger than another.
 */
function buildPool() {
  const byGroup = Object.keys(GROUPS).map((key) =>
    key === "numbers" || key === "nativeNumbers"
      ? numberItems().filter((item) => item.g === key)
      : ITEMS[key].map((item) => ({ ...item, g: key }))
  );
  const tagged = [];
  byGroup.forEach((list, groupOrder) => {
    list.forEach((item, i) => tagged.push({ item, key: (i + 0.5) / list.length, groupOrder, i }));
  });
  const ordered = tagged
    .sort((a, b) => a.key - b.key || a.groupOrder - b.groupOrder || a.i - b.i)
    .map((entry) => entry.item);
  return ordered.map((item, index) => ({
    ...item,
    id: `q${String(index + 1).padStart(3, "0")}`,
    group: GROUPS[item.g].label,
    level: GROUPS[item.g].level,
    ask: item.q || GROUPS[item.g].q || "Choose the right answer.",
  }));
}

export const POOL = buildPool();
export const CYCLE_DAYS = Math.floor(POOL.length / PER_DAY);

/** The three questions of a date, with their four choices in a fixed order. */
export function planFor(date) {
  assertDate(date);
  const n = POOL.length;
  const index = dayIndex(date, POOL_ORIGIN);
  // Within each cycle the pool is walked once, so no question repeats for
  // CYCLE_DAYS days. After that the pool is re-shuffled per cycle, so the next
  // pass pairs the questions differently instead of repeating the same trios.
  const block = Math.floor(index / CYCLE_DAYS);
  const posInBlock = ((index % CYCLE_DAYS) + CYCLE_DAYS) % CYCLE_DAYS;
  const order = block === 0 ? POOL : shuffle(POOL, rng(hash32(`block:${block}`)));
  const start = posInBlock * PER_DAY;
  const picked = [0, 1, 2].map((i) => order[(start + i) % n]);
  return picked.map((item, i) => {
    const next = rng(hash32(`${date}:${item.id}:${i}`));
    const wrong = distractors(item.w, item.a, 3, next);
    if (wrong.length < 3) throw new Error(`question ${item.id} needs three distinct wrong answers`);
    const choices = shuffle([item.a, ...wrong], next);
    return { ...item, choices, correct: choices.indexOf(item.a), number: i + 1 };
  });
}

/* ---------------------------------------------------------------- rendering */

const CTA = [
  { t: "BattleLingo — Korean battle", d: "Answer Korean questions against other learners in 15 seconds.", href: "https://battlelingo.com/q?utm_source=seo_daily&utm_medium=organic&utm_campaign=daily_quiz&utm_content=quiz_page", go: "Play a battle →" },
  { t: "Malmun Click — learn Korean", d: "Speak Korean from the first lesson: short, spoken, real-life Korean.", href: "https://henry88587113-tech.github.io/korean-click-flow/?utm_source=seo_daily&utm_medium=organic&utm_campaign=daily_quiz", go: "Try Malmun Click →" },
  { t: "Younggo — speak English", d: "For Korean learners of English: daily speaking practice with an AI partner.", href: "https://henry88587113-tech.github.io/speak-young-go/?utm_source=seo_daily&utm_medium=organic&utm_campaign=daily_quiz", go: "Open Younggo →" },
];

function blankKo(ko) {
  if (!ko.includes("___")) return esc(ko);
  return ko
    .split("___")
    .map((part) => esc(part))
    .join('<span class="blank" aria-label="blank"></span>');
}

function blankRo(ro) {
  return esc(ro).replace(/___/g, '<span class="blank-ro" aria-hidden="true"></span>');
}

function questionCard(q) {
  const letters = ["A", "B", "C", "D"];
  const opts = q.choices
    .map(
      (choice, i) =>
        `      <button type="button" class="opt" data-opt data-correct="${choice === q.a}" data-answer="${esc(choice)}"><span class="k">${letters[i]}</span><span>${esc(choice)}</span></button>`
    )
    .join("\n");
  return `<article class="qcard" data-q data-answer="${esc(q.a)}" id="q${q.number}">
  <div class="qhead">
    <span class="qnum">${q.number}</span>
    <span class="chip brand">${esc(q.group)}</span>
    <span class="chip">${esc(q.level)}</span>
  </div>
  <p class="qask">${esc(q.ask)}</p>
  <p class="qko" lang="ko">${blankKo(q.ko)}</p>
  <p class="qro">${blankRo(q.ro)}</p>
  <p class="qhint">${esc(q.hint)}</p>
  <div class="opts" role="group" aria-label="Answer choices">
${opts}
  </div>
  <p class="fb" role="status" aria-live="polite"></p>
  <div class="reveal" hidden>
    <span class="lbl">Answer</span>
    <p class="ans"><span class="good">${esc(q.a)}</span></p>
    <p>${esc(q.why)}</p>
  </div>
</article>`;
}

const QUIZ_JS = `
(function(){
  var cards=[].slice.call(document.querySelectorAll('[data-q]'));
  var answered=0, right=0, total=cards.length;
  var bar=document.querySelector('[data-bar]');
  var count=document.querySelector('[data-count]');
  var box=document.querySelector('[data-score]');
  function refresh(){
    if(bar) bar.style.width=Math.round(answered/total*100)+'%';
    if(count) count.textContent=answered+' / '+total+' answered';
    if(answered===total && box){
      box.hidden=false;
      var score=document.querySelector('[data-score-num]');
      if(score) score.textContent=right+' / '+total;
      var line=document.querySelector('[data-score-line]');
      if(line) line.textContent=right===total?'Perfect — three for three. Come back tomorrow for new ones.':(right>0?'Good. Read the answer notes and try tomorrow\\'s three.':'Read the notes under each question — tomorrow\\'s set is different.');
      var share=document.querySelector('[data-share-text]');
      if(share) share.textContent='BattleLingo Korean quiz '+document.body.getAttribute('data-date')+' · '+right+'/'+total+' · '+location.href;
    }
  }
  cards.forEach(function(card){
    var opts=[].slice.call(card.querySelectorAll('[data-opt]'));
    var fb=card.querySelector('.fb');
    var reveal=card.querySelector('.reveal');
    opts.forEach(function(btn){
      btn.addEventListener('click',function(){
        if(card.getAttribute('data-done')) return;
        card.setAttribute('data-done','1');
        var correct=btn.getAttribute('data-correct')==='true';
        opts.forEach(function(other){
          other.disabled=true;
          if(other.getAttribute('data-correct')==='true') other.classList.add('right');
        });
        if(!correct) btn.classList.add('wrong');
        fb.textContent=correct?'Correct.':'Not quite — the answer is highlighted.';
        reveal.hidden=false;
        answered+=1;
        if(correct) right+=1;
        refresh();
      });
    });
  });
  var copy=document.querySelector('[data-copy]');
  if(copy) copy.addEventListener('click',function(){
    var text=(document.querySelector('[data-share-text]')||{}).textContent||'';
    var done=function(){copy.textContent='Copied';setTimeout(function(){copy.textContent='Copy my result'},1800)};
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(done,done);}
    else{var t=document.createElement('textarea');t.value=text;document.body.appendChild(t);t.select();try{document.execCommand('copy')}catch(e){}document.body.removeChild(t);done();}
  });
})();
`;

function recentList(dates, current, limit = 8) {
  // Only days that have already happened: a page for tomorrow exists (it is
  // pre-generated), but it is not "recent" and would confuse the reader.
  const today = seoulToday();
  const others = dates
    .filter((d) => d !== current && d <= today)
    .slice(-limit)
    .reverse();
  if (!others.length) return "";
  return `<h2 style="font-size:1.1rem;margin:26px 0 0">Recent daily quizzes</h2>
<ul class="datelist">
${others.map((d) => `  <li><a href="${rel(`/daily/${d}.html`)}"><span class="d">${esc(d.slice(5))}</span><span class="t">${esc(formatEn(d))} — three questions</span></a></li>`).join("\n")}
</ul>`;
}

export function renderQuizPage(date, questions, dates) {
  const canonical = abs(`/daily/${date}.html`);
  const title = `Korean quiz for ${formatEn(date)} — 3 questions, 15 seconds each`;
  const description = `Today's three Korean questions: ${questions.map((q) => q.group.toLowerCase()).join(", ")}. Answer in the page, read the notes, and take a longer quiz at BattleLingo. Free, no sign-up.`;
  const prev = dates.filter((d) => d < date).slice(-1)[0];
  const next = dates.filter((d) => d > date)[0];

  const graph = [
    {
      "@type": "WebPage",
      "@id": `${canonical}#page`,
      url: canonical,
      name: title,
      description: truncate(description, 155),
      inLanguage: "en",
      isPartOf: { "@id": `${abs("/")}#website` },
      breadcrumb: { "@id": `${canonical}#breadcrumb` },
      datePublished: date,
      dateModified: date,
    },
    siteNode(),
    {
      "@type": "Quiz",
      "@id": `${canonical}#quiz`,
      name: `Korean quiz for ${formatEn(date)}`,
      description: `Three Korean questions for ${formatEn(date)}: particles, numbers and everyday phrases.`,
      educationalLevel: "Beginner",
      learningResourceType: "Quiz",
      inLanguage: "ko",
      about: { "@type": "Language", name: "Korean" },
      numberOfQuestions: questions.length,
      hasPart: questions.map((q) => ({
        "@type": "Question",
        name: `${q.ask} ${q.ko}`,
        text: `${q.ask} — ${q.ko} (${q.ro})`,
        acceptedAnswer: { "@type": "Answer", text: q.a },
        suggestedAnswer: q.choices.filter((c) => c !== q.a).map((c) => ({ "@type": "Answer", text: c })),
      })),
    },
    {
      "@type": "LearningResource",
      "@id": `${canonical}#resource`,
      name: `Korean quiz for ${formatEn(date)}`,
      description: truncate(description, 155),
      learningResourceType: "Quiz",
      educationalUse: "practice",
      educationalLevel: "Beginner",
      inLanguage: "ko",
      teaches: questions.map((q) => q.group),
      isPartOf: { "@id": `${abs("/daily/archive/")}#collection` },
    },
    breadcrumbNode([
      { name: "BattleLingo Learn", url: abs("/") },
      { name: "Daily quiz archive", url: abs("/daily/archive/") },
      { name: formatEn(date), url: canonical },
    ]),
  ];

  const body = `${header("/daily/archive/")}
<main id="main">
  <div class="narrow">
    <section class="hero">
      <span class="kicker"><span class="dot"></span>Daily Korean quiz · ${esc(formatEnLong(date))}</span>
      <h1>Korean quiz for ${esc(formatEn(date))}</h1>
      <p class="lede">Three questions, about fifteen seconds each: ${esc(questions.map((q) => q.group.toLowerCase()).join(", "))}. Answer them right here — the note under each one explains why.</p>
      <div class="meta-row">
        <span class="chip brand">3 questions</span>
        <span class="chip">No sign-up</span>
        <span class="chip">${esc(questions[0].level)} level</span>
        <span class="chip">Updated daily</span>
      </div>
    </section>

    <section class="section" style="padding-top:18px">
      <div class="progress">
        <span data-count>0 / 3 answered</span>
        <span class="bar"><i data-bar></i></span>
      </div>
${questions.map(questionCard).join("\n")}
      <div class="score" data-score hidden>
        <h2>Today's result</h2>
        <p class="big" data-score-num>0 / 3</p>
        <p class="muted" data-score-line style="margin:8px 0 0"></p>
        <p class="tiny muted" data-share-text style="margin:12px 0 0;word-break:break-all"></p>
        <p style="margin:14px 0 0"><button class="btn ghost" type="button" data-copy>Copy my result</button></p>
      </div>

      <h2 style="font-size:1.15rem;margin:30px 0 6px">Keep going</h2>
      <p class="muted small">These three are a warm-up. BattleLingo gives you unlimited Korean questions in a 15-second battle; Malmun Click and Younggo go deeper on speaking.</p>
      <div class="cta-grid">
${CTA.map((c) => `        <a class="cta" href="${esc(c.href)}" rel="noopener"><p class="t">${esc(c.t)}</p><p class="d">${esc(c.d)}</p><span class="go">${esc(c.go)}</span></a>`).join("\n")}
      </div>

      <div class="pager">
        ${prev ? `<a href="${rel(`/daily/${prev}.html`)}">← ${esc(formatEn(prev))}</a>` : "<span></span>"}
        <a href="${rel("/daily/archive/")}">All daily quizzes</a>
        ${next ? `<a href="${rel(`/daily/${next}.html`)}">${esc(formatEn(next))} →</a>` : "<span></span>"}
      </div>
${recentList(dates, date)}
    </section>
  </div>
</main>
${footer("en")}
<script>${QUIZ_JS}</script>`;

  return page({
    lang: "en",
    headHtml: head({
      lang: "en",
      title,
      description,
      canonical,
      ogType: "article",
      keywords: ["Korean quiz", "learn Korean daily", "Korean grammar quiz", "TOPIK practice", `Korean quiz ${date}`],
      jsonldGraph: graph,
      naverVerification: site.naverVerification || "",
    }),
    body,
    styleExtra: "",
  }).replace('<body>', `<body data-date="${date}">`);
}

export function renderQuizArchive(dates, { today = seoulToday() } = {}) {
  const canonical = abs("/daily/archive/");
  // Pages for the coming days are generated ahead so a missed run never leaves a gap,
  // but the archive only lists days that have arrived.
  const past = dates.filter((d) => d <= today);
  const listed = past.length ? past : dates;
  const latest = listed[listed.length - 1];
  const title = "Daily Korean quiz archive — every day's three questions";
  const description = `${dates.length} daily Korean quizzes, one page per day: particles, numbers, phrases and a note on every answer. Pick any date and practice in the page.`;
  const graph = [
    {
      "@type": "CollectionPage",
      "@id": `${canonical}#collection`,
      url: canonical,
      name: title,
      description: truncate(description, 155),
      inLanguage: "en",
      isPartOf: { "@id": `${abs("/")}#website` },
      hasPart: listed.slice(-30).map((d) => ({ "@type": "Quiz", name: `Korean quiz for ${formatEn(d)}`, url: abs(`/daily/${d}.html`) })),
    },
    siteNode(),
    breadcrumbNode([
      { name: "BattleLingo Learn", url: abs("/") },
      { name: "Daily quiz archive", url: canonical },
    ]),
  ];
  const body = `${header("/daily/archive/")}
<main id="main">
  <div class="narrow">
    <section class="hero">
      <span class="kicker"><span class="dot"></span>Archive · ${listed.length} days</span>
      <h1>Daily Korean quiz archive</h1>
      <p class="lede">One page per day, three questions each. Every page stays up, so you can practice today's set or catch up on the ones you missed.</p>
      <p style="margin:18px 0 0"><a class="btn" href="${rel(`/daily/${latest}.html`)}">Take today's quiz (${esc(formatEn(latest))}) →</a></p>
      <p class="tiny muted" style="margin:12px 0 0">A new page is generated every morning. The live 15-second battle is at <a href="${esc(site.mainSite)}" rel="noopener">battlelingo.com</a>.</p>
    </section>
    <section class="section">
      <h2 style="font-size:1.15rem">All dates</h2>
      <ul class="datelist">
${[...listed].reverse().map((d) => `        <li><a href="${rel(`/daily/${d}.html`)}"><span class="d">${esc(d)}</span><span class="t">${esc(formatEnLong(d))}${d === today ? " · today" : ""}</span></a></li>`).join("\n")}
      </ul>
      <div class="pager"><a href="${rel("/daily/")}">The 15-second daily challenge →</a><a href="${rel("/academy/columns/")}">원장님 칼럼 →</a></div>
    </section>
  </div>
</main>
${footer("en")}`;
  return page({
    lang: "en",
    headHtml: head({ lang: "en", title, description, canonical, keywords: ["Korean quiz archive", "daily Korean questions", "learn Korean"], jsonldGraph: graph, naverVerification: site.naverVerification || "" }),
    body,
  });
}

/* ---------------------------------------------------------------- files & CLI */

export async function readQuizDates() {
  if (!existsSync(OUT_DIR)) return [];
  const files = await readdir(OUT_DIR);
  return files
    .filter((name) => /^\d{4}-\d{2}-\d{2}\.html$/.test(name))
    .map((name) => name.replace(".html", ""))
    .sort();
}

export async function writeQuizPage(date, dates) {
  await mkdir(OUT_DIR, { recursive: true });
  const html = renderQuizPage(date, planFor(date), dates);
  await writeFile(path.join(OUT_DIR, `${date}.html`), html);
  return html;
}

async function main(argv) {
  const arg = (name) => {
    const i = argv.indexOf(`--${name}`);
    return i === -1 ? null : argv[i + 1] ?? "";
  };
  const outArg = arg("out");
  const outDir = outArg ? path.resolve(ROOT, outArg) : OUT_DIR;

  if (argv.includes("--list")) {
    const dates = await readQuizDates();
    console.log(`${dates.length} daily quiz pages (${dates[0] || "-"} … ${dates[dates.length - 1] || "-"})`);
    console.log(`pool: ${POOL.length} questions, ${CYCLE_DAYS} days without a repeat`);
    return;
  }

  const today = arg("date") ? arg("date") : seoulToday();
  assertDate(today);
  let dates;
  if (arg("from") || arg("to")) {
    dates = dateRange(arg("from") || today, arg("to") || today);
  } else if (arg("backfill")) {
    const days = Number(arg("backfill"));
    if (!Number.isFinite(days) || days < 1) throw new Error("--backfill needs a number of days");
    dates = dateRange(addDays(today, -(days - 1)), today);
  } else if (arg("ahead")) {
    const days = Number(arg("ahead"));
    dates = dateRange(today, addDays(today, days));
  } else {
    dates = [today];
  }

  // The page list for prev/next links: everything written before plus this batch.
  const existing = await readQuizDates();
  const all = [...new Set([...existing, ...dates])].sort();

  await mkdir(outDir, { recursive: true });
  for (const date of dates) {
    const html = renderQuizPage(date, planFor(date), all);
    await writeFile(path.join(outDir, `${date}.html`), html);
  }

  const archive = renderQuizArchive(all, { today });
  await mkdir(path.join(outDir, "archive"), { recursive: true });
  await writeFile(path.join(outDir, "archive", "index.html"), archive);

  console.log(`daily quiz: wrote ${dates.length} page(s) for ${dates[0]} … ${dates[dates.length - 1]} (+ archive of ${all.length})`);
  console.log(`  pool ${POOL.length} questions · ${CYCLE_DAYS} days without a repeat`);
  if (outArg) console.log(`  out: ${outArg}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(`daily quiz failed: ${error.message}`);
    process.exit(1);
  });
}
