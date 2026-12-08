/**
 * Reddit Korean Learner Question Radar
 * ====================================
 * Reads fresh r/Korean and r/TOPIK posts *and comments*, finds learner
 * questions that a BattleLingo Learn lesson already answers, and drafts a
 * short, helpful, human-sounding English reply for a person to review and
 * post by hand.
 *
 * It never posts, votes, messages or votes on Reddit. Read-only collection.
 *
 * Why comments: r/Korean's moderators remove most beginner "simple question"
 * posts and push learners into comment threads, so a post-only radar sees
 * almost nothing. Comment scanning is what makes this useful.
 *
 * Data source: Reddit blocks direct JSON/RSS from datacenter IPs (403/429),
 * so the radar reads the Arctic Shift archive of Reddit, which is updated
 * within minutes to a couple of hours. Reddit's own JSON endpoint is still
 * attempted when the archive returns nothing, so the script keeps working
 * if run from an allowed network.
 *
 * Usage
 *   node scripts/reddit-radar.mjs                        # human-readable report
 *   node scripts/reddit-radar.mjs --format json
 *   node scripts/reddit-radar.mjs --format md --out out.md
 *   node scripts/reddit-radar.mjs --hours 72 --limit 60 --comments 200
 *   node scripts/reddit-radar.mjs --state state/seen-reddit.json --mark-seen
 *   node scripts/reddit-radar.mjs --require-match         # exit 1 when nothing new
 *
 * Exit codes: 0 = data collected, 1 = collected but nothing new matched
 * (only with --require-match), 2 = Reddit could not be observed at all.
 */

import { readFile, writeFile, mkdir, rename } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const UA =
  "BattleLingoLearnRadar/1.0 (read-only Korean-learner question radar; +https://henry88587113-tech.github.io/battlelingo-learn/)";

const POLICY = {
  subreddit: "r/Korean",
  rule: "AI-written posts and comments are banned. A moderator notice (pinned, 589 votes) says content that clearly uses AI is removed and the account banned 'even if it's been reviewed by a human'.",
  url: "https://www.reddit.com/r/Korean/comments/1pmtuxf/if_you_use_ai_to_post_or_comment_you_will_be/",
  note: "The drafts below are research notes for a person to write up in their own words, not text to paste.",
};

const STARTED = Date.now();
const BUDGET_MS = Number(process.env.RADAR_BUDGET_MS || 45000); // keep inside check.sh's 60s cap

/* ------------------------------------------------------------------ */
/* CLI                                                                 */
/* ------------------------------------------------------------------ */

const HELP = `Reddit Korean Learner Question Radar

  --subs Korean,TOPIK   subreddits to scan (default: Korean,TOPIK)
  --limit N             posts per subreddit (default 60, max 100)
  --comments N          comments per subreddit, 0 disables (default 200)
  --hours N             only items newer than N hours (default 48)
  --max-items N         at most N matches in the report (default 8)
  --min-score N         score cut-off for a match (default 4)
  --state PATH          seen-item state file
  --pending PATH        where matched items are saved for the scheduled run
  --format text|json|md|brief   output format (default text; brief is one line per item)
  --out PATH            also write the report to this file
  --mark-seen           record the reported items as seen
  --require-match       exit 1 when there is no new match
  --include-seen        do not hide items already seen
  --no-comments         posts only
  --explain             list every fresh item with its score (tuning aid)
  --verbose             scan notes on stderr`;

function parseArgs(argv) {
  const opts = {
    subs: ["Korean", "TOPIK"],
    limit: 60,
    comments: 200,
    hours: 48,
    maxItems: 8,
    minScore: 4,
    state: path.join(ROOT, "state/seen-reddit.json"),
    pending: null,
    format: "text",
    out: null,
    markSeen: false,
    requireMatch: false,
    includeSeen: false,
    verbose: false,
    explain: false,
  };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    const next = () => argv[++i];
    switch (a) {
      case "--subs": opts.subs = next().split(",").map((s) => s.trim()).filter(Boolean); break;
      case "--limit": opts.limit = Number(next()); break;
      case "--comments": opts.comments = Number(next()); break;
      case "--hours": opts.hours = Number(next()); break;
      case "--max-items": opts.maxItems = Number(next()); break;
      case "--min-score": opts.minScore = Number(next()); break;
      case "--state": opts.state = path.resolve(next()); break;
      case "--pending": opts.pending = path.resolve(next()); break;
      case "--format": opts.format = next(); break;
      case "--out": opts.out = path.resolve(next()); break;
      case "--mark-seen": opts.markSeen = true; break;
      case "--require-match": opts.requireMatch = true; break;
      case "--include-seen": opts.includeSeen = true; break;
      case "--no-comments": opts.comments = 0; break;
      case "--explain": opts.explain = true; opts.verbose = true; break;
      case "--verbose": opts.verbose = true; break;
      case "--help":
      case "-h":
        console.log(HELP);
        process.exit(0);
        break;
      default:
        console.error(`Unknown option: ${a}\n\n${HELP}`);
        process.exit(2);
    }
  }
  if (!opts.pending) opts.pending = path.join(path.dirname(opts.state), "pending-reddit.json");
  return opts;
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const elapsed = () => Date.now() - STARTED;
const timeLeft = () => BUDGET_MS - elapsed();

async function fetchJson(url, { attempts = 3, timeout = 12000, backoff = 2000 } = {}) {
  let lastErr = "";
  for (let i = 0; i < attempts; i++) {
    if (timeLeft() < 4000) throw new Error(`out of time budget (${lastErr || "no attempt"})`);
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": UA, Accept: "application/json" },
        signal: AbortSignal.timeout(Math.min(timeout, Math.max(3000, timeLeft() - 1000))),
      });
      const text = await res.text();
      if (res.status === 429 || res.status === 422 || /slow down/i.test(text.slice(0, 200))) {
        lastErr = `HTTP ${res.status} rate limited`;
        await sleep(backoff * (i + 1));
        continue;
      }
      if (!res.ok) {
        lastErr = `HTTP ${res.status} ${text.slice(0, 140)}`;
        await sleep(backoff);
        continue;
      }
      return JSON.parse(text);
    } catch (e) {
      lastErr = e.message;
      await sleep(backoff);
    }
  }
  throw new Error(lastErr || "request failed");
}

async function writeAtomic(file, data) {
  await mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  await writeFile(tmp, data);
  await rename(tmp, file);
}

const norm = (s) =>
  (s || "")
    .toLowerCase()
    .replace(/[\u2018\u2019\u02bc']/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\s+/g, " ")
    .trim();

const hash = (s) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
};

const pick = (arr, seed) => arr[hash(String(seed)) % arr.length];

/** English-dominant text? Drops Korean-native posts that are not for learners. */
function englishDominant(text) {
  const latin = (text.match(/[a-z]/g) || []).length;
  const hangul = (text.match(/[\uac00-\ud7a3]/g) || []).length;
  if (latin === 0) return false;
  return latin >= hangul * 0.8;
}

/* ------------------------------------------------------------------ */
/* Matching rules                                                      */
/* ------------------------------------------------------------------ */

/** Each rule points at a lesson in data/lessons.json. */
const LESSON_RULES = [
  {
    slug: "eun-neun-vs-i-ga",
    weight: 5,
    re: [
      /\beun\s*(?:\/|vs\.?|and|or)\s*neun\b/,
      /\bneun\s*(?:\/|vs\.?)\s*eun\b/,
      /\bi\s*(?:\/|vs\.?)\s*ga\b/,
      /\bga\s*(?:\/|vs\.?)\s*i\b/,
      /은\s*(?:\/|vs\.?|와|과)\s*는/,
      /는\s*(?:\/|vs\.?)\s*은/,
      /이\s*(?:\/|vs\.?)\s*가/,
      /가\s*(?:\/|vs\.?)\s*이/,
      /\btopic (?:marker|particle)\b/,
      /\bsubject (?:marker|particle)\b/,
      /\bwhen (?:do|should|would) i use (?:은|는|이|가)\b/,
      /\bparticle (?:confusion|confused|mix)\b/,
      /\bmarkers? (?:은|는|이|가)\b/,
    ],
  },
  {
    slug: "eul-reul-object-particle",
    weight: 5,
    re: [
      /을\s*(?:\/|vs\.?|and)\s*를/,
      /를\s*(?:\/|vs\.?)\s*을/,
      /\beul\s*(?:\/|vs\.?|and)\s*reul\b/,
      /\bobject (?:marker|particle)\b/,
      /\bwhen (?:do|should) i use (?:을|를)\b/,
    ],
  },
  {
    slug: "e-vs-eseo",
    weight: 5,
    re: [
      /에\s*(?:\/|vs\.?|and)\s*에서/,
      /에서\s*(?:\/|vs\.?)\s*에(?!서)/,
      /\be\s*(?:\/|vs\.?)\s*eseo\b/,
      /\blocation (?:marker|particle)s?\b/,
      /\bwhen (?:do|should) i use (?:에서|에)\b/,
      /\bdifference\b[^?.]{0,30}\b(?:에서|에)\b/,
    ],
  },
  {
    slug: "an-vs-mot",
    weight: 5,
    re: [
      /안\s*(?:\/|vs\.?|and)\s*못/,
      /못\s*(?:\/|vs\.?)\s*안/,
      /\ban\s*(?:\/|vs\.?)\s*mot\b/,
      /\b(don't|do not|doesn't)\s*(?:\/|vs\.?|and)\s*(can't|cannot|can not)\b/,
      /\bcan'?t\s*(?:\/|vs\.?)\s*(don't|do not)\b/,
      /\b(?:안|못)\s*(?:하|되|가|먹|보)/,
      /\b지\s*(?:못|않)/,
    ],
  },
  {
    slug: "a-eo-yeoyo-polite-speech",
    weight: 4,
    re: [
      /아\s*(?:\/|vs\.?)\s*어요/,
      /어요\s*(?:\/|vs\.?)\s*아요/,
      /\ba\s*(?:\/|vs\.?)\s*eo\s*yo\b/,
      /\bpolite (?:ending|form|speech)\b/,
      /\b해요체\b/,
      /\bconjugat(?:e|ion|ing)\b/,
      /\b(?:verb|adjective) ending/,
      /\b요\s*form\b/,
      /\bpresent tense\b[^?.]{0,30}\b(?:ending|conjugat|form)\b/,
    ],
  },
  {
    slug: "gwa-wa-hago-and-with",
    weight: 5,
    re: [
      /와\s*(?:\/|vs\.?|and)\s*과/,
      /과\s*(?:\/|vs\.?)\s*와/,
      /하고\s*(?:\/|vs\.?|and)\s*(?:랑|이랑|와|과)/,
      /\(?이\)?랑\s*(?:\/|vs\.?|and)\s*(?:하고|와|과)/,
      /\bwa\s*(?:\/|vs\.?)\s*gwa\b/,
      /\b(?:and|with) (?:particle|marker)\b/,
      /\bwhen (?:do|should) i use (?:하고|랑|이랑|와|과)\b/,
    ],
  },
  {
    slug: "euro-direction-particle",
    weight: 5,
    re: [
      /\(?으\)?\s*로\s*(?:\/|vs\.?|and)\s*로/,
      /\beuro\s*(?:\/|vs\.?)\s*ro\b/,
      /\b(?:direction|method) particle\b/,
      /\bwhen (?:do|should) i use (?:으로|로)\b/,
      /\b(?:does|why)\b[^?.]{0,25}\b(?:으로|로)\s*(?:mean|work)\b/,
    ],
  },
  {
    slug: "joayo-vs-joahaeyo",
    weight: 5,
    re: [
      /좋아요\s*(?:\/|vs\.?|and)\s*좋아해요/,
      /좋아해요\s*(?:\/|vs\.?)\s*좋아요/,
      /\bjoayo\s*(?:\/|vs\.?)\s*joahaeyo\b/,
      /\b(?:like|good)\b[^?.]{0,25}\b(?:좋아요|좋아해요)\b/,
      /\b(?:좋아요|좋아해요)\b[^?.]{0,25}\b(?:difference|차이)\b/,
    ],
  },
  {
    slug: "isseoyo-eopseoyo-have-and-exist",
    weight: 5,
    re: [
      /있어요\s*(?:\/|vs\.?|and)\s*없어요/,
      /없어요\s*(?:\/|vs\.?)\s*있어요/,
      /\bisseoyo\s*(?:\/|vs\.?)\s*eopseoyo\b/,
      /\b있다\s*(?:\/|vs\.?)\s*없다/,
      /\b(?:there is|there isn't|have|don't have)\b[^?.]{0,30}\b(?:있어요|없어요)\b/,
      /\b(?:있어요|없어요)\b[^?.]{0,25}\b(?:difference|차이)\b/,
    ],
  },
  {
    slug: "past-tense-ass-eoss-eoyo",
    weight: 4,
    re: [
      /았\s*(?:\/|vs\.?|and)\s*었/,
      /았어요\s*(?:\/|vs\.?|and)\s*었어요/,
      /\bass\s*(?:\/|vs\.?)\s*eoss\b/,
      /\bpast tense\b/,
      /과거\s*형?/,
      /\bhow (?:do|did) i say\b[^?.]{0,60}\b(?:yesterday|last week|last night)\b/,
      /\b(?:했어요|갔어요|먹었어요|봤어요|왔어요)\b[^?.]{0,40}\b(?:correct|right|natural|wrong)\b/,
    ],
  },
];

/** Generic "where do I stand / where do I start" questions only. */
const LEVEL_TEST_RULES = {
  weight: 3,
  re: [
    /\b(?:what|which) (?:korean )?level am i\b/,
    /\bam i (?:a )?(?:beginner|intermediate|advanced)\b/,
    /\blevel test\b/,
    /\bplacement (?:test|exam)\b/,
    /\bwhere (?:do|should) i (?:start|begin)\b/,
    /\bhow (?:do|should) i (?:start|begin) (?:learning )?korean\b/,
    /\bwhich topik level\b/,
    /\btopik level (?:should|do|can|would)\b/,
    // an app or quiz asked about *level / starting out / the basics*
    /\b(?:app|apps|quiz|quizzes|website|site)\b[^?.]{0,25}\b(?:beginner|beginners|starting|the basics|my level|to start)\b/,
    /\b(?:beginner|new to korean|just started|just starting)\b[^?.]{0,40}\b(?:quiz|quizzes|practice|test|level)\b/,
    /\bquiz\b[^?.]{0,30}\b(?:beginner|practice|daily|each day)\b/,
  ],
};

const QUESTION_HINTS = [
  /\?/,
  /\bhow (?:do|can|should|would) (?:i|you)\b/,
  /\bhow (?:to|do you) (?:say|use|write)\b/,
  /\bwhat(?:'s| is) the difference\b/,
  /\bdifference between\b/,
  /\bwhat does\b[^?.]{1,40}\bmean\b/,
  /\bwhy (?:is|do|does|did|are|would|can)\b/,
  /\bwhen (?:do|should|would|to) (?:i|you|we)\b/,
  /\bwhen to use\b/,
  /\b(?:confused|confusing|struggl\w*|stuck)\b/,
  /\b(?:is|am|are) (?:this|it|my|these)\b[^?.]{0,40}\b(?:correct|right|natural|ok|okay|wrong)\b/,
  /\bcorrect me\b/,
  /\bcan (?:someone|anyone|you|i)\b/,
  /\bshould i (?:use|say|write)\b/,
  /\bwhich (?:one|is|particle)\b/,
  /\b(?:i|we) (?:don't|do not|cant|can't) (?:know|figure out|understand)\b/,
  /\bhelp\b/,
];

/** Items that are not learner questions we should answer. */
const SKIP_RULES = [
  { re: /\bauto-?moderator\b/, why: "automoderator" },
  { re: /\b(?:i|we) (?:built|created|launched|developed|released)\b/, why: "self-promotion" },
  { re: /\b(?:i|we) (?:just )?(?:made|launched|released) (?:a|an|my|this|our)\b/, why: "self-promotion" },
  { re: /\b(?:built|launched)\b[^.]{0,40}\b(?:app|tool|decks?|website|bot|extension|game)\b/, why: "self-promotion" },
  { re: /\[(?:free|update|tool|resource|app|promo|self-promo|affiliated|affiliate)\]/i, why: "self-promotion tag" },
  { re: /\b(?:check out|try out) my\b/, why: "self-promotion" },
  { re: /\bmy (?:app|tool|website|site|extension|channel|workbook|deck)\b/, why: "self-promotion" },
  { re: /\b(?:solo founder|indie hacker|beta testers?|looking for testers)\b/, why: "self-promotion" },
  { re: /\b(?:tutor|tutoring|classes|lessons)\b[^.]{0,40}\b(?:available|offer|hmu|dm|1:1|1 on 1|1 v 1|preply|italki)\b/, why: "tutor ad" },
  { re: /\b(?:selling|for sale)\b[^.]{0,30}\b(?:book|textbook|set)\b/, why: "sale" },
  { re: /\bnot safe for work\b/, why: "nsfw" },
];

const REMOVED_RE = /^\[(?:removed|deleted)\]$/i;
const JUNK_BODY_RE = /^(?:\[deleted\]|\[removed\]|\[ Removed by moderator \]|thanks?!?|thank you|thx|lol+|nice|great)\W*$/i;

function matchRules(text, re) {
  const hits = [];
  for (const r of re) {
    const m = text.match(r);
    if (m) hits.push(m[0].slice(0, 40));
  }
  return hits;
}

const Q_WORD_START =
  /^(?:what|how|why|when|which|who|where|can|could|should|would|do|does|did|is|are|am|was|were|will|may|might|any)\b/i;
const Q_PHRASE = /\b(?:difference between|when to use|is it (?:ok|okay|correct|wrong|right|natural)|does .{1,30} mean|what does)\b/i;

/** Sentences, keeping the terminator so we can tell questions apart. */
function sentences(text) {
  return String(text || "")
    .split(/(?<=[.!?])[\s\n]+|\n+/)
    .map((x) => x.trim())
    .filter(Boolean);
}

/**
 * Is this genuinely a question, rather than an answer that happens to contain
 * a question mark at the end? True when the title asks, or the opening
 * sentence asks, or most sentences ask.
 */
function looksLikeQuestion(text, { isPost, title = "" }) {
  if (isPost && /\?/.test(title)) return true;
  const sents = sentences(text);
  if (!sents.length) return false;
  const isQ = (s) => /\?$/.test(s) || Q_WORD_START.test(s) || Q_PHRASE.test(s);
  const qs = sents.filter(isQ);
  if (!qs.length) return false;
  const firstTwo = sents.slice(0, 2);
  if (firstTwo.some(isQ)) return true;
  if (sents.length <= 2) return true;
  return qs.length / sents.length >= 0.5;
}

function scoreItem(text, { isPost, title = "" }) {
  const reasons = [];
  let score = 0;

  const lessonHits = [];
  for (const rule of LESSON_RULES) {
    const hits = matchRules(text, rule.re);
    if (hits.length) {
      const pts = rule.weight + (hits.length > 1 ? 1 : 0);
      lessonHits.push({ slug: rule.slug, hits, pts });
      score += pts;
      reasons.push(`${rule.slug}(${hits.join("|")})`);
    }
  }

  let levelHits = null;
  const lh = matchRules(text, LEVEL_TEST_RULES.re);
  if (lh.length) {
    levelHits = lh;
    score += LEVEL_TEST_RULES.weight;
    reasons.push(`level-test(${lh.join("|")})`);
  }

  if (!lessonHits.length && !levelHits) return { score: 0, reasons, lessonHits, levelHits, asks: false };

  const asks = looksLikeQuestion(text, { isPost, title }) && QUESTION_HINTS.some((r) => r.test(text) || (isPost && /\?/.test(title)));
  if (isPost && /\?/.test(title)) { score += 2; reasons.push("title asks"); }
  if (asks) { score += 1; reasons.push("asks"); }
  if (/\b(?:confused|confusing|struggl|stuck)\b/.test(text)) { score += 1; reasons.push("stuck"); }
  if (/\b(?:difference|vs\.?|차이)\b/.test(text)) { score += 1; reasons.push("contrast"); }

  lessonHits.sort((a, b) => b.pts - a.pts);
  return { score, reasons, lessonHits, levelHits, asks };
}

/* ------------------------------------------------------------------ */
/* Reply drafts                                                        */
/* ------------------------------------------------------------------ */

const OPENERS = ["Short answer:", "Quick difference:", "The short version:", "Here's the rule of thumb:"];
const LEAD_INS = [
  "I put the full explanation with examples and a 15-second quiz here:",
  "There's a one-page version with the examples and a quick quiz here:",
  "I wrote this up as a short lesson with a one-question quiz (no signup):",
  "If it helps, the same rule with more examples and a 15-second quiz is here:",
];
const EXTRAS = [
  "If you want a quick sense of where you are overall, the 5-question level test takes about a minute.",
  "There's also a free level test, if you're curious which level to start at.",
  "The daily question there is a low-effort way to keep the endings fresh.",
];

function firstSentences(text, count = 1, maxLen = 250) {
  const parts = String(text || "").replace(/\s+/g, " ").split(/(?<=[.!?])\s+/);
  let out = parts.slice(0, count).join(" ").trim();
  if (out.length > maxLen) out = out.slice(0, maxLen).replace(/[,;\s]+\S*$/, "") + "…";
  return out;
}

function draftReply({ lesson, tier, seed, site }) {
  const base = (site.baseUrl || "").replace(/\/$/, "");
  const levelUrl = `${base}/level-test/`;
  const dailyUrl = `${base}/daily/`;
  const lines = [];

  if (tier === "level") {
    lines.push(
      pick(
        [
          "Easiest way to find out is a short test rather than a guess.",
          "You can get a real answer in about a minute with a 5-question level test.",
          "A quick 5-question test will tell you more than guessing will.",
        ],
        seed
      )
    );
    lines.push(
      `It asks the things that actually separate beginner from intermediate (particles, endings, tense) and tells you what to practise next: ${levelUrl}`
    );
    lines.push(
      `There's also one fresh question a day with a 15-second clock, and each one links to the grammar behind it: ${dailyUrl}`
    );
    return lines.join(" ");
  }

  lines.push(`${pick(OPENERS, seed)} ${firstSentences(lesson.quickAnswer, 1, 230)}`);

  const ex = Array.isArray(lesson.examples) && lesson.examples.length ? lesson.examples[0] : null;
  if (ex) lines.push(`For example: ${ex.ko} (${ex.ro}) — ${ex.en}`);
  else if (Array.isArray(lesson.bullets) && lesson.bullets.length)
    lines.push(`Key points: ${lesson.bullets.slice(0, 2).join("; ")}.`);

  lines.push(`${pick(LEAD_INS, seed)} ${base}/${lesson.slug}/`);

  if (hash(String(seed)) % 2 === 0) {
    const extra = pick(EXTRAS, seed + "x");
    lines.push(`${extra} ${/level test/.test(extra) ? levelUrl : dailyUrl}`);
  }
  return lines.join(" ");
}

/* ------------------------------------------------------------------ */
/* Collection                                                          */
/* ------------------------------------------------------------------ */

const POST_FIELDS = "id,title,author,created_utc,selftext,url,score,num_comments,link_flair_text,over_18,subreddit";
const COMMENT_FIELDS = "id,body,author,created_utc,link_id,parent_id,score,subreddit";

const redditPostUrl = (sub, id, slugTitle = "") =>
  `https://www.reddit.com/r/${sub}/comments/${id}/${slugTitle}`.replace(/\/$/, "/");

async function fetchArcticPosts(sub, limit) {
  const url =
    `https://arctic-shift.photon-reddit.com/api/posts/search?subreddit=${encodeURIComponent(sub)}` +
    `&limit=${Math.min(limit, 100)}&sort=desc&fields=${POST_FIELDS}`;
  const json = await fetchJson(url);
  if (!Array.isArray(json?.data)) throw new Error(json?.error || "unexpected archive response");
  return json.data.map((p) => ({
    kind: "post",
    id: p.id,
    subreddit: p.subreddit || sub,
    title: p.title || "",
    body: p.selftext || "",
    author: p.author || "",
    createdUtc: p.created_utc,
    url: p.url || redditPostUrl(sub, p.id),
    score: p.score ?? 0,
    numComments: p.num_comments ?? 0,
    flair: p.link_flair_text || "",
    nsfw: !!p.over_18,
  }));
}

async function fetchArcticComments(sub, limit) {
  const url =
    `https://arctic-shift.photon-reddit.com/api/comments/search?subreddit=${encodeURIComponent(sub)}` +
    `&limit=${Math.min(limit, 100)}&sort=desc&fields=${COMMENT_FIELDS}`;
  const json = await fetchJson(url);
  if (!Array.isArray(json?.data)) throw new Error(json?.error || "unexpected archive response");
  return json.data.map((c) => {
    const linkId = String(c.link_id || "").replace(/^t3_/, "");
    return {
      kind: "comment",
      id: c.id,
      subreddit: c.subreddit || sub,
      title: "",
      body: c.body || "",
      author: c.author || "",
      createdUtc: c.created_utc,
      url: `https://www.reddit.com/r/${c.subreddit || sub}/comments/${linkId}/_/${c.id}/`,
      linkId,
      score: c.score ?? 0,
      numComments: 0,
      flair: "",
      nsfw: false,
    };
  });
}

async function fetchPostTitles(ids) {
  const out = new Map();
  const uniq = [...new Set(ids)].filter(Boolean);
  for (let i = 0; i < uniq.length; i += 40) {
    const chunk = uniq.slice(i, i + 40);
    try {
      const json = await fetchJson(
        `https://arctic-shift.photon-reddit.com/api/posts/ids?ids=${chunk.join(",")}&fields=id,title,url,subreddit`,
        { attempts: 2, timeout: 10000, backoff: 1500 }
      );
      for (const p of json?.data || []) out.set(p.id, p.title || "");
    } catch (e) {
      if (process.env.RADAR_DEBUG) console.error(`context titles failed: ${e.message}`);
    }
    await sleep(1000);
  }
  return out;
}

async function fetchRedditDirect(sub, limit) {
  const json = await fetchJson(
    `https://www.reddit.com/r/${encodeURIComponent(sub)}/new.json?limit=${Math.min(limit, 100)}&raw_json=1`,
    { attempts: 1, timeout: 7000, backoff: 1000 }
  );
  const children = json?.data?.children;
  if (!Array.isArray(children)) throw new Error("unexpected reddit response");
  return children.map(({ data: p }) => ({
    kind: "post",
    id: p.id,
    subreddit: p.subreddit || sub,
    title: p.title || "",
    body: p.selftext || "",
    author: p.author || "",
    createdUtc: p.created_utc,
    url: `https://www.reddit.com${p.permalink}`,
    score: p.score ?? 0,
    numComments: p.num_comments ?? 0,
    flair: p.link_flair_text || "",
    nsfw: !!p.over_18,
  }));
}

async function loadState(file) {
  try {
    const raw = JSON.parse(await readFile(file, "utf8"));
    return { version: 1, seen: raw.seen || {}, lastRun: raw.lastRun || null };
  } catch {
    return { version: 1, seen: {}, lastRun: null };
  }
}

function pruneSeen(seen, keep = 4000) {
  const ids = Object.keys(seen);
  if (ids.length <= keep) return seen;
  ids.sort((a, b) => (seen[b].seenAt || "").localeCompare(seen[a].seenAt || ""));
  const out = {};
  for (const id of ids.slice(0, keep)) out[id] = seen[id];
  return out;
}

/* ------------------------------------------------------------------ */
/* Main                                                                */
/* ------------------------------------------------------------------ */

async function main() {
  const opts = parseArgs(process.argv);
  const site = JSON.parse(await readFile(path.join(ROOT, "data/site.json"), "utf8"));
  const { lessons } = JSON.parse(await readFile(path.join(ROOT, "data/lessons.json"), "utf8"));
  const lessonBySlug = new Map(lessons.map((l) => [l.slug, l]));

  const state = await loadState(opts.state);
  const nowSec = Math.floor(Date.now() / 1000);
  const windowSec = opts.hours * 3600;

  // ---- collect
  const collected = [];
  const sourceErrors = [];
  const sources = new Set();
  const perSub = {};

  for (const sub of opts.subs) {
    perSub[sub] = { posts: 0, comments: 0 };
    let posts = [];
    try {
      posts = await fetchArcticPosts(sub, opts.limit);
      sources.add("archive");
    } catch (e) {
      sourceErrors.push(`archive posts r/${sub}: ${e.message}`);
    }
    if (!posts.length) {
      try {
        posts = await fetchRedditDirect(sub, opts.limit);
        sources.add("reddit-json");
      } catch (e) {
        sourceErrors.push(`reddit posts r/${sub}: ${e.message}`);
      }
    }
    perSub[sub].posts = posts.length;
    collected.push(...posts);
    await sleep(1200);

    if (opts.comments > 0 && timeLeft() > 12000) {
      try {
        const comments = await fetchArcticComments(sub, opts.comments);
        perSub[sub].comments = comments.length;
        collected.push(...comments);
        sources.add("archive-comments");
      } catch (e) {
        sourceErrors.push(`archive comments r/${sub}: ${e.message}`);
      }
      await sleep(1200);
    }
  }

  if (!collected.length) {
    console.error(`Reddit could not be read: ${sourceErrors.join(" | ") || "no items returned"}`);
    process.exit(2);
  }

  // ---- dedupe
  const byId = new Map();
  const seenTitles = new Set();
  const seenBodies = new Set();
  let duplicates = 0;
  for (const it of collected) {
    if (byId.has(it.id)) continue;
    if (it.kind === "post") {
      const key = norm(it.title).replace(/[^a-z0-9가-힣 ]/g, "");
      if (key && seenTitles.has(key)) { duplicates++; continue; }
      seenTitles.add(key);
    } else {
      const key = norm(it.body).slice(0, 180);
      if (key && seenBodies.has(key)) { duplicates++; continue; }
      seenBodies.add(key);
    }
    byId.set(it.id, it);
  }

  // ---- filter, score, match
  const stats = {
    collected: collected.length,
    unique: byId.size,
    posts: 0,
    comments: 0,
    fresh: 0,
    alreadySeen: 0,
    skipped: 0,
    unmatched: 0,
    matched: 0,
  };
  const candidates = [];
  const debug = [];
  const note = (it, why, score = null) => {
    if (opts.explain)
      debug.push({ why, score, kind: it.kind, sub: it.subreddit, title: (it.title || it.body || "").slice(0, 90) });
  };

  for (const it of byId.values()) {
    const ageSec = nowSec - (it.createdUtc || 0);
    if (ageSec > windowSec) continue;
    stats.fresh++;
    if (it.kind === "post") stats.posts++; else stats.comments++;

    if (!opts.includeSeen && state.seen[it.id]) { stats.alreadySeen++; continue; }
    if (it.nsfw) { stats.skipped++; note(it, "nsfw"); continue; }
    if (it.author === "AutoModerator" || it.author === "[deleted]") { stats.skipped++; note(it, "bot/deleted author"); continue; }
    if (it.flair && /moderator|announcement/i.test(it.flair)) { stats.skipped++; note(it, "mod flair"); continue; }

    const body = (it.body || "").trim();
    if (!body && !it.title) { stats.skipped++; note(it, "empty"); continue; }
    if (REMOVED_RE.test(it.title.trim()) || REMOVED_RE.test(body)) { stats.skipped++; note(it, "removed"); continue; }
    if (it.kind === "comment" && (JUNK_BODY_RE.test(body) || body.length < 12)) { stats.skipped++; note(it, "junk comment"); continue; }

    const text = norm(`${it.title}\n${body}`);
    if (it.kind === "comment" && !englishDominant(body)) { stats.skipped++; note(it, "not english"); continue; }
    if (it.kind === "post" && !englishDominant(`${it.title} ${body}`)) { stats.skipped++; note(it, "not english"); continue; }

    const skip = SKIP_RULES.find((r) => r.re.test(text));
    if (skip) { stats.skipped++; note(it, `skip:${skip.why}`); continue; }

    const s = scoreItem(text, { isPost: it.kind === "post", title: it.title });
    if (!s.asks) {
      stats.unmatched++;
      note(it, "not a question", s.score);
      continue;
    }
    if (s.score < opts.minScore || (!s.lessonHits.length && !s.levelHits)) {
      stats.unmatched++;
      note(it, "no match", s.score);
      continue;
    }

    const tier = s.lessonHits.length ? "lesson" : "level";
    const lesson = s.lessonHits.length ? lessonBySlug.get(s.lessonHits[0].slug) : null;
    candidates.push({ it, s, tier, lesson, ageSec });
    stats.matched++;
  }

  candidates.sort((a, b) => b.s.score - a.s.score || a.ageSec - b.ageSec);
  // At most one generic "what level am I" item per report: lesson matches are the point.
  let levelQuota = 1;
  const ranked = candidates.filter((c) => {
    if (c.tier === "level") {
      if (levelQuota <= 0) return false;
      levelQuota--;
    }
    return true;
  });
  const chosen = ranked.slice(0, opts.maxItems);

  // ---- context (parent post title) for comment matches
  let contextTitles = new Map();
  const linkIds = chosen.filter((c) => c.it.kind === "comment" && c.it.linkId).map((c) => c.it.linkId);
  if (linkIds.length && timeLeft() > 6000) contextTitles = await fetchPostTitles(linkIds);

  const items = chosen.map(({ it, s, tier, lesson }) => {
    const base = (site.baseUrl || "").replace(/\/$/, "");
    const lessonUrl = lesson ? `${base}/${lesson.slug}/` : `${base}/level-test/`;
    return {
      kind: it.kind,
      id: it.id,
      subreddit: it.subreddit,
      title: it.kind === "post" ? it.title : contextTitles.get(it.linkId) || "(comment)",
      commentQuote: it.kind === "comment" ? firstSentences(it.body, 2, 300) : null,
      author: it.author,
      url: it.url,
      createdUtc: it.createdUtc,
      ageHours: Math.round((it.ageSec ?? 0) / 36) / 100 || Math.round((nowSec - it.createdUtc) / 360) / 10,
      rank: s.score,
      tier,
      targetUrl: lessonUrl,
      lesson: lesson
        ? { slug: lesson.slug, title: lesson.title, level: lesson.level, url: lessonUrl }
        : { slug: null, title: "Level test / daily question", level: "any", url: lessonUrl },
      otherLessons: s.lessonHits.slice(1, 3).map((h) => h.slug),
      reasons: s.reasons,
      excerpt: it.kind === "post" ? firstSentences(it.body, 2, 320) : null,
      draft: draftReply({ lesson, tier, seed: it.id, site }),
    };
  });

  const newestSec = Math.max(...[...byId.values()].map((it) => it.createdUtc || 0));
  const report = {
    generatedAt: new Date().toISOString(),
    sources: [...sources],
    perSub,
    subreddits: opts.subs,
    windowHours: opts.hours,
    newestAgeHours: Math.round(((nowSec - newestSec) / 360) / 10),
    stats,
    duplicates,
    sourceErrors,
    elapsedMs: elapsed(),
    policy: POLICY,
    items,
  };
  if (opts.explain) report.debug = debug;

  // ---- persist
  const nowIso = new Date().toISOString();
  if (opts.markSeen && items.length) {
    for (const it of items) {
      state.seen[it.id] = { title: (it.title || "").slice(0, 140), kind: it.kind, seenAt: nowIso };
    }
    state.seen = pruneSeen(state.seen);
  }
  if (opts.markSeen) {
    state.lastRun = {
      at: report.generatedAt,
      sources: report.sources,
      fresh: stats.fresh,
      matched: stats.matched,
      newestAgeHours: report.newestAgeHours,
    };
    await writeAtomic(opts.state, JSON.stringify(state, null, 1) + "\n");
  }
  if (items.length) {
    await writeAtomic(
      opts.pending,
      JSON.stringify({ generatedAt: report.generatedAt, count: items.length, items }, null, 1) + "\n"
    );
  }

  // ---- output
  const rendered =
    opts.format === "json" ? JSON.stringify(report, null, 1) + "\n"
      : opts.format === "md" ? renderMarkdown(report)
        : opts.format === "brief" ? renderBrief(report, opts)
          : renderText(report);
  process.stdout.write(rendered);
  if (opts.out) await writeAtomic(opts.out, rendered);

  if (opts.requireMatch && items.length === 0) process.exit(1);
  process.exit(0);
}

/* ------------------------------------------------------------------ */
/* Rendering                                                           */
/* ------------------------------------------------------------------ */

function renderBrief(r, opts) {
  const L = [];
  L.push(
    `${r.items.length} new Korean-learner question${r.items.length === 1 ? "" : "s"} matched (${r.generatedAt}, ${r.subreddits.map((s) => "r/" + s).join("+")}, window ${r.windowHours}h, ${r.stats.comments} comments / ${r.stats.posts} posts in window)`
  );
  for (const it of r.items) {
    L.push(
      `- [${it.kind}] r/${it.subreddit} ${it.ageHours}h u/${it.author} · ${it.lesson.slug || "level-test"} · ${it.title || ""}`
    );
    if (it.commentQuote) L.push(`  says: ${it.commentQuote}`);
    L.push(`  ${it.url}`);
  }
  L.push("");
  L.push(`full items with answer notes: ${path.relative(process.cwd(), opts.pending)}`);
  L.push(`policy: ${POLICY.subreddit} bans AI-written comments — notes only, write your own words (${POLICY.url})`);
  return L.join("\n") + "\n";
}

function renderText(r) {
  const L = [];
  L.push(
    `Reddit Korean question radar — ${r.generatedAt} · ${r.sources.join("+")} · ${r.subreddits.map((s) => "r/" + s).join(" + ")}`
  );
  L.push(
    `collected ${r.stats.collected} (unique ${r.stats.unique}) · fresh ${r.stats.fresh}h<${r.windowHours} · seen ${r.stats.alreadySeen} · skipped ${r.stats.skipped} · unmatched ${r.stats.unmatched} · MATCHED ${r.stats.matched} · newest ${r.newestAgeHours}h old · ${r.elapsedMs}ms`
  );
  if (r.sourceErrors.length) L.push(`source notes: ${r.sourceErrors.join(" | ")}`);
  L.push(`POLICY: ${POLICY.subreddit} bans AI-written posts and comments, even human-reviewed. ${POLICY.note}`);

  if (r.debug) {
    L.push("", "fresh items and decisions:");
    for (const d of r.debug) L.push(`  [${d.why}${d.score !== null ? " " + d.score : ""}] ${d.kind} r/${d.sub} ${d.title}`);
  }

  if (!r.items.length) {
    L.push("", "No new learner question matched a lesson in this window.");
    return L.join("\n") + "\n";
  }

  for (const it of r.items) {
    L.push("");
    L.push(`## ${it.title}`);
    L.push(
      `   ${it.kind === "comment" ? "COMMENT" : "POST"} · r/${it.subreddit} · u/${it.author} · ${it.ageHours}h ago · rank ${it.rank}`
    );
    L.push(`   ${it.url}`);
    if (it.commentQuote) L.push(`   says: ${it.commentQuote}`);
    if (it.excerpt) L.push(`   post: ${it.excerpt}`);
    L.push(
      `   match: ${it.lesson.slug ? `lesson "${it.lesson.title}" (${it.lesson.level})` : "level test"} → ${it.targetUrl}`
    );
    L.push(`   why: ${it.reasons.join("; ")}`);
    L.push("");
    L.push("   ANSWER NOTES — points for YOU to write in your own words (do not paste):");
    L.push(`   ${it.draft}`);
  }
  return L.join("\n") + "\n";
}

function renderMarkdown(r) {
  const L = [];
  L.push("# Reddit Korean learner question radar", "");
  L.push(
    `${r.generatedAt} · sources: ${r.sources.join(", ")} · ${r.subreddits.map((s) => "r/" + s).join(" + ")} · window ${r.windowHours}h`, ""
  );
  L.push(`> **Policy:** ${POLICY.subreddit} bans AI-written posts and comments, even human-reviewed. ${POLICY.note} — [mod notice](${POLICY.url})`, "");
  L.push(
    `Collected **${r.stats.collected}** items (**${r.stats.posts}** posts, **${r.stats.comments}** comments in window), **${r.stats.matched}** matched. Newest item is ${r.newestAgeHours}h old.`
  );
  if (!r.items.length) {
    L.push("", "_No new learner question matched a lesson in this window._");
    return L.join("\n") + "\n";
  }
  for (const it of r.items) {
    L.push("", `## [${it.title}](${it.url})`, "");
    L.push(`- ${it.kind} · r/${it.subreddit} · u/${it.author} · ${it.ageHours}h ago`);
    if (it.commentQuote) L.push(`- Comment: ${it.commentQuote}`);
    if (it.excerpt) L.push(`- Post: ${it.excerpt}`);
    L.push(`- Lesson: [${it.lesson.title}](${it.targetUrl})`);
    L.push(`- Matched on: ${it.reasons.join(", ")}`, "");
    L.push("**Answer notes (write in your own words — do not paste):**", "");
    for (const line of it.draft.split(/(?<=[.!?])\s+/)) L.push(`> ${line}`);
  }
  return L.join("\n") + "\n";
}

// Exported for tuning and for tests; the CLI runs only when executed directly.
export { LESSON_RULES, LEVEL_TEST_RULES, SKIP_RULES, POLICY, scoreItem, looksLikeQuestion, norm, englishDominant, draftReply };

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => {
    console.error(`reddit-radar failed: ${e.stack || e.message}`);
    process.exit(2);
  });
}
