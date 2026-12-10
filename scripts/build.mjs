#!/usr/bin/env node
/**
 * BattleLingo Learn — static site generator.
 *
 * Reads data/site.json + data/lessons.json, copies public/ assets, and writes
 * a fully static site to dist/:
 *   dist/index.html
 *   dist/<slug>/index.html
 *   dist/sitemap.xml, dist/robots.txt, dist/404.html, dist/.nojekyll
 *
 * No dependencies. Run: node scripts/build.mjs
 */

import { readFile, writeFile, mkdir, rm, cp } from "node:fs/promises";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const DIST = path.join(ROOT, "dist");

const site = JSON.parse(await readFile(path.join(ROOT, "data/site.json"), "utf8"));
const { lessons } = JSON.parse(await readFile(path.join(ROOT, "data/lessons.json"), "utf8"));
const levelTestData = JSON.parse(await readFile(path.join(ROOT, "data/level-test.json"), "utf8"));
const dailyData = JSON.parse(await readFile(path.join(ROOT, "data/daily-questions.json"), "utf8"));

const BASE = site.basePath || "";

/** Cache-busting query from the asset's own bytes, so a changed file is always re-fetched. */
async function assetVersion(file) {
  try {
    const body = await readFile(path.join(ROOT, "public", file));
    return createHash("sha1").update(body).digest("hex").slice(0, 8);
  } catch {
    return "1";
  }
}
const STYLE_V = await assetVersion("styles.css");
const SCRIPT_V = await assetVersion("app.js");
const LT_STYLE_V = await assetVersion("level-test.css");
const LT_SCRIPT_V = await assetVersion("level-test.js");
const DAILY_STYLE_V = await assetVersion("daily.css");
const DAILY_SCRIPT_V = await assetVersion("daily.js");                      // "/battlelingo-learn" on project pages, "" on a custom domain
const rel = (p) => `${BASE}${p}`;                      // in-site link
const abs = (p) => `${site.baseUrl}${p}`;              // canonical / OG

/* ------------------------------------------------------------------ utils */

const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ESC[c]);

const jsonLd = (data) =>
  `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;

const slugIndex = new Map(lessons.map((lesson, i) => [lesson.slug, i]));

function getLesson(slug) {
  return lessons.find((lesson) => lesson.slug === slug);
}

function lessonPath(lesson) {
  return `/${lesson.slug}/`;
}

/* ------------------------------------------------------------------ icons */

const markSvg = `<svg class="brand-mark" viewBox="0 0 40 40" aria-hidden="true" focusable="false">
<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
<stop offset="0" stop-color="#2b4bff"/><stop offset="1" stop-color="#ff3b5c"/></linearGradient></defs>
<rect width="40" height="40" rx="11" fill="url(#bg)"/>
<path d="M12 27V13h6.4a4.3 4.3 0 0 1 1.1 8.4 4.6 4.6 0 0 1-.6 9H12Z" fill="#fff" opacity=".95"/>
<path d="M16.2 16.8h2.3a1.7 1.7 0 0 1 0 3.4h-2.3Zm0 6.3h2.8a1.9 1.9 0 0 1 0 3.8h-2.8Z" fill="#0a0b0f"/>
<circle cx="28" cy="16" r="2.4" fill="#fff" opacity=".85"/>
<circle cx="28" cy="24" r="2.4" fill="#fff" opacity=".55"/>
</svg>`;

const searchIcon = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/></svg>`;

// one small line icon per level-test rank, so the card and page share a badge
const rankIcons = {
  luggage: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="7" width="14" height="12" rx="2.5"/><path d="M9 7V5.2A1.2 1.2 0 0 1 10.2 4h3.6A1.2 1.2 0 0 1 15 5.2V7M9.5 11v4M14.5 11v4M9 19v1.5M15 19v1.5"/></svg>`,
  train: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="3.5" width="14" height="12.5" rx="3"/><path d="M5 9.5h14M8.5 16.5 6.5 20M15.5 16.5 17.5 20"/><circle cx="9" cy="12.7" r=".9" fill="currentColor" stroke="none"/><circle cx="15" cy="12.7" r=".9" fill="currentColor" stroke="none"/></svg>`,
  screen: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.8" y="4.5" width="18.4" height="12.5" rx="2.6"/><path d="m10 8.4 4.6 2.3-4.6 2.3z" fill="currentColor" stroke="none"/><path d="M8 20.5h8"/></svg>`,
  crown: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.4 18.4h17.2M3.8 7.2l4.6 3.8L12 5l3.6 6 4.6-3.8-1.5 9.9H5.3Z"/></svg>`,
};

/* ------------------------------------------------------------------ layout */

function head({ title, description, canonical, og = {}, jsonld = [], css = [] }) {
  const ogImage = abs("/og.png");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(canonical)}">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta name="theme-color" content="#0a0b0f">
<meta property="og:type" content="${esc(og.type || "website")}">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:title" content="${esc(og.title || title)}">
<meta property="og:description" content="${esc(og.description || description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(og.image || ogImage)}">
<meta property="og:locale" content="en_US">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(og.title || title)}">
<meta name="twitter:description" content="${esc(og.description || description)}">
<meta name="twitter:image" content="${esc(og.image || ogImage)}">
<link rel="icon" href="${rel("/favicon.svg")}" type="image/svg+xml">
<link rel="stylesheet" href="${rel("/styles.css")}?v=${STYLE_V}">
${css.map(([href, version]) => `<link rel="stylesheet" href="${rel(href)}?v=${version}">`).join("\n")}
${jsonld.map(jsonLd).join("\n")}
</head>`;
}

function header() {
  return `<a class="skip" href="#main">Skip to content</a>
<header class="site-head">
  <div class="wrap bar">
    <a class="brand" href="${rel("/")}" aria-label="${esc(site.name)} home">
      ${markSvg}
      <span class="brand-name">BattleLingo <span>Learn</span></span>
    </a>
    <nav class="head-nav" aria-label="Main">
      <a class="hide-sm" href="${rel("/#lessons")}">All lessons</a>
      <a class="nav-daily" href="${rel("/daily/")}">Daily</a>
      <a href="${rel("/level-test/")}">Level test</a>
      <a class="btn btn-sm" href="${esc(site.playUrl)}" rel="noopener">Play<span class="hide-sm"> a Korean quiz</span></a>
    </nav>
  </div>
</header>`;
}

function footer() {
  return `<footer class="site-foot">
  <div class="wrap">
    <div class="cols">
      <div>
        <a class="brand" href="${rel("/")}">${markSvg}<span class="brand-name">BattleLingo <span>Learn</span></span></a>
        <p style="margin:10px 0 0;max-width:34ch">${esc(site.tagline)}</p>
      </div>
      <nav aria-label="Footer">
        <a href="${rel("/")}">Lessons</a>
        <a href="${rel("/daily/")}">Daily challenge</a>
        <a href="${rel("/level-test/")}">Level test</a>
        <a href="${esc(site.mainSite)}" rel="noopener">battlelingo.com</a>
        <a href="${esc(site.playUrl)}" rel="noopener">Play the quiz</a>
        <a href="${esc(site.repoUrl)}" rel="noopener">Source</a>
      </nav>
    </div>
    <p class="legal">BattleLingo Learn is the study library of BattleLingo, a live Korean learning arena.
      Lessons are written for English-speaking learners of Korean and reviewed against standard Korean grammar.
      Romanization follows the Revised Romanization system. Last updated ${esc(site.updated)}.</p>
  </div>
</footer>
<script src="${rel("/app.js")}?v=${SCRIPT_V}" defer></script>
</body>
</html>`;
}

/* ------------------------------------------------------------------ pieces */

function lessonCard(lesson) {
  return `<a class="card" href="${rel(lessonPath(lesson))}" data-lesson-card data-keywords="${esc(lesson.keyword)} ${esc(lesson.slug)} ${esc((lesson.tags || []).join(" "))}">
  <div class="chip-row">
    <span class="chip chip-level">${esc(lesson.level)}</span>
    <span class="chip chip-quiz">1-question quiz</span>
  </div>
  <h3>${esc(lesson.h1)}</h3>
  <p>${esc(lesson.summary)}</p>
  <span class="go">Read the lesson</span>
</a>`;
}

function relatedCard(lesson) {
  return `<a class="card" href="${rel(lessonPath(lesson))}">
  <div class="chip-row"><span class="chip chip-level">${esc(lesson.level)}</span></div>
  <h3>${esc(lesson.h1)}</h3>
  <span class="go">Open</span>
</a>`;
}

function comparisonTable(table) {
  const head = table.headers.map((h) => `<th scope="col">${esc(h)}</th>`).join("");
  const rows = table.rows
    .map((row) => `<tr>${row.map((cell, i) => (i === 0 ? `<th scope="row">${esc(cell)}</th>` : `<td>${esc(cell)}</td>`)).join("")}</tr>`)
    .join("\n        ");
  return `<div class="table-wrap">
      <table>
        <thead><tr>${head}</tr></thead>
        <tbody>
        ${rows}
        </tbody>
      </table>
    </div>`;
}

function examplesList(examples) {
  return `<ol class="examples">
${examples
  .map(
    (ex, i) => `  <li>
    <span class="ko" lang="ko">${esc(ex.ko)}</span>
    <span class="ro">${esc(ex.ro)}</span>
    <span class="en">${esc(ex.en)}</span>
    ${ex.note ? `<span class="note">${esc(ex.note)}</span>` : ""}
  </li>`
  )
  .join("\n")}
</ol>`;
}

function quizBlock(lesson) {
  const letters = ["A", "B", "C", "D", "E"];
  const options = lesson.quiz.choices
    .map(
      (choice, i) => `<button class="opt" type="button" data-correct="${choice.correct ? "true" : "false"}" data-feedback="${esc(choice.feedback)}">
        <span class="mark" aria-hidden="true"></span><span>${esc(choice.text)}</span>
      </button>`
    )
    .join("\n      ");
  return `<section class="quiz" id="quiz" data-quiz aria-labelledby="quiz-title">
    <span class="eyebrow">15-second quiz</span>
    <h2 id="quiz-title">Try it yourself</h2>
    <p class="quiz-sub">One question. Pick the answer, get the reason.</p>
    <p class="quiz-q" lang="ko">${esc(lesson.quiz.question)}</p>
    <div class="quiz-opts" role="group" aria-label="Answer choices" data-letters="${letters.slice(0, lesson.quiz.choices.length).join("")}">
      ${options}
    </div>
    <p class="quiz-feedback" role="status" aria-live="polite">Pick the answer you think fits.</p>
    <p class="quiz-explain" hidden data-text="${esc(lesson.quiz.explanation)}"></p>
    <div class="quiz-foot">
      <button class="btn btn-ghost btn-sm" type="button" data-quiz-reset hidden>Try again</button>
      <span class="quiz-note">Prefer real opponents? <a href="${esc(site.playUrl)}" rel="noopener">Battle this topic live</a>.</span>
    </div>
  </section>`;
}

function ctaBand({ heading, body, label }) {
  return `<aside class="cta-band">
    <h2>${esc(heading)}</h2>
    <p>${esc(body)}</p>
    <a class="btn" href="${esc(site.playUrl)}" rel="noopener">${esc(label)}</a>
  </aside>`;
}

function faqSection(lesson) {
  return `<section class="prose" aria-labelledby="faq-title" style="margin-top:44px">
  <h2 id="faq-title">Questions learners ask</h2>
  <div class="faq">
${lesson.faq
  .map((item) => `    <details>
      <summary>${esc(item.q)}</summary>
      <div class="answer">${esc(item.a)}</div>
    </details>`)
  .join("\n")}
  </div>
</section>`;
}

/* ------------------------------------------------------------------ lesson page */

function renderLesson(lesson, index) {
  const canonical = abs(lessonPath(lesson));
  const title = `${lesson.title} | ${site.name}`;
  const related = lesson.related.map(getLesson).filter(Boolean);
  const prev = lessons[index - 1];
  const next = lessons[index + 1];

  const structured = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "LearningResource",
        "@id": `${canonical}#lesson`,
        name: lesson.h1,
        headline: lesson.title,
        description: lesson.summary,
        url: canonical,
        inLanguage: "en",
        teaches: lesson.keyword.replace(/\s+/g, " "),
        educationalLevel: lesson.level,
        learningResourceType: "Lesson",
        about: { "@type": "Language", name: "Korean", alternateName: "한국어" },
        timeRequired: `PT${lesson.readTime}M`,
        isPartOf: { "@type": "CollectionPage", name: site.name, url: abs("/") },
        publisher: { "@type": "Organization", name: "BattleLingo", url: site.mainSite },
        isAccessibleForFree: true,
      },
      {
        "@type": "FAQPage",
        "@id": `${canonical}#faq`,
        mainEntity: lesson.faq.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: { "@type": "Answer", text: item.a },
        })),
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${canonical}#breadcrumbs`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: site.name, item: abs("/") },
          { "@type": "ListItem", position: 2, name: lesson.h1, item: canonical },
        ],
      },
    ],
  };

  return `${head({
    title,
    description: lesson.summary,
    canonical,
    og: { type: "article", title: lesson.title, description: lesson.summary },
    jsonld: [structured],
  })}
<body>
${header()}
<main id="main">
  <div class="narrow">
    <nav class="breadcrumbs" aria-label="Breadcrumb">
      <a href="${rel("/")}">${esc(site.name)}</a><span class="sep">/</span><span>${esc(lesson.h1)}</span>
    </nav>
    <header class="lesson-head">
      <div class="meta-row">
        <span class="chip chip-level">${esc(lesson.level)}</span>
        <span class="chip">Korean grammar</span>
        <span class="chip">${esc(lesson.readTime)} min read</span>
      </div>
      <h1>${esc(lesson.h1)}</h1>
      <p class="lede">${esc(lesson.summary)}</p>
    </header>

    <div class="quick">
      <span class="eyebrow">Quick answer</span>
      <p>${esc(lesson.quickAnswer)}</p>
      <ul>
${lesson.bullets.map((b) => `        <li>${esc(b)}</li>`).join("\n")}
      </ul>
    </div>

    <div class="prose">
      <h2>Side by side</h2>
      ${comparisonTable(lesson.table)}
${lesson.sections
  .map(
    (section) => `      <h2>${esc(section.heading)}</h2>
${section.paragraphs.map((p) => `      <p>${esc(p)}</p>`).join("\n")}`
  )
  .join("\n")}

      <h2>Examples you can say today</h2>
      ${examplesList(lesson.examples)}

      <h2>The mistake to avoid</h2>
      <div class="mistake-box">
        <div class="row wrong"><span class="tag">✕ Not this</span><span class="line" lang="ko">${esc(lesson.mistake.wrong)}</span></div>
        <div class="row right"><span class="tag">✓ This</span><span class="line" lang="ko">${esc(lesson.mistake.right)}</span></div>
        <p class="why">${esc(lesson.mistake.why)}</p>
      </div>
    </div>

    ${quizBlock(lesson)}

    ${ctaBand({
      heading: "Ready to use it under pressure?",
      body: "BattleLingo turns Korean grammar into 15-second rounds against another player — typing, sentence order, fill in the blank, listening and more. Free to play, no download.",
      label: "Play a live Korean battle",
    })}

    <section class="prose" aria-labelledby="related-title" style="margin-top:44px">
      <h2 id="related-title">Keep going</h2>
      <div class="related-cards">
${related.map((item) => relatedCard(item)).join("\n")}
      </div>
    </section>

    ${faqSection(lesson)}

    <nav class="pager" aria-label="Lesson navigation">
      ${prev ? `<a href="${rel(lessonPath(prev))}"><span class="lbl">← Previous</span><span class="t" style="display:block">${esc(prev.h1)}</span></a>` : `<span></span>`}
      ${next ? `<a href="${rel(lessonPath(next))}" style="text-align:right"><span class="lbl">Next →</span><span class="t" style="display:block">${esc(next.h1)}</span></a>` : `<span></span>`}
    </nav>
  </div>
</main>
${footer()}
`;
}

/* ------------------------------------------------------------------ index page */

function renderIndex() {
  const canonical = abs("/");
  const structured = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${canonical}#website`,
        name: site.name,
        url: canonical,
        inLanguage: "en",
        description: site.description,
        publisher: { "@type": "Organization", name: "BattleLingo", url: site.mainSite },
      },
      {
        "@type": "CollectionPage",
        "@id": `${canonical}#collection`,
        name: `${site.name} — Korean grammar lessons`,
        url: canonical,
        description: site.description,
        hasPart: lessons.map((lesson) => ({
          "@type": "LearningResource",
          name: lesson.h1,
          url: abs(lessonPath(lesson)),
          educationalLevel: lesson.level,
          about: "Korean grammar",
        })),
      },
    ],
  };

  const description =
    "Ten short Korean grammar lessons — particles, negation, polite endings and the pairs learners mix up most. Each one ends with a fifteen-second quiz.";

  return `${head({ title: `${site.name} — ${site.tagline}`, description, canonical, jsonld: [structured] })}
<body>
${header()}
<main id="main">
  <section class="hero">
    <div class="wrap inner">
      <span class="kicker"><span class="dot"></span>BattleLingo Learn · Korean</span>
      <h1>Korean grammar, <em>one confusing pair</em> at a time.</h1>
      <p class="lede">Short, clear lessons on the parts of Korean that trip up every learner — 은/는 or 이/가, 에 or 에서, 안 or 못. Five minutes to read, one question to prove it stuck.</p>
      <div class="hero-actions">
        <a class="btn" href="${rel("/level-test/")}">Take the 5-question level test</a>
        <a class="btn btn-line" href="${rel(lessonPath(lessons[0]))}">Start with 은/는 vs 이/가</a>
        <a class="btn btn-line" href="${esc(site.playUrl)}" rel="noopener">Take a live quiz</a>
      </div>
      <div class="hero-stats">
        <div><strong>${lessons.length}</strong><span>Lessons</span></div>
        <div><strong>60</strong><span>Example sentences</span></div>
        <div><strong>15s</strong><span>Quiz per lesson</span></div>
        <div><strong>Free</strong><span>No sign-up</span></div>
      </div>
    </div>
  </section>

  <section class="section tight" id="daily">
    <div class="wrap">
      <a class="daily-band" href="${rel("/daily/")}">
        <div>
          <span class="eyebrow">New · every day · 15 seconds</span>
          <h2>Today's Korean challenge</h2>
          <p>One sentence, four choices, fifteen seconds — the same challenge for every learner today. Keep your streak, then post your time.</p>
        </div>
        <span class="daily-band-go">Play today's challenge →</span>
      </a>
    </div>
  </section>

  <section class="section surface" id="level-test">
    <div class="wrap">
      <div class="level-band">
        <div>
          <span class="eyebrow">New · 60 seconds · no sign-up</span>
          <h2>Not sure where to start? Find your Korean level.</h2>
          <p>Five questions take you from polite endings to 은/는 vs 이/가. You leave with a rank, a share card for your story, and the exact lessons for whatever you missed.</p>
          <a class="btn" href="${rel("/level-test/")}">Take the level test →</a>
        </div>
        <ul class="level-ranks">
${levelTestData.tiers
  .map(
    (tier) => `          <li><span class="ico">${rankIcons[tier.icon] || ""}</span><span>${esc(tier.title)}</span><span class="lv">${esc(tier.level)}</span></li>`
  )
  .join("\n")}
        </ul>
      </div>
    </div>
  </section>

  <section class="section" id="lessons">
    <div class="wrap">
      <div class="section-head">
        <h2>All lessons</h2>
        <p>Every lesson follows the same shape: a quick answer, a comparison table, real examples with romanization, the mistake to avoid, and a quiz.</p>
      </div>
      <div class="search-row">
        <label class="search">
          ${searchIcon}
          <input id="lesson-search" type="search" placeholder="Search: particle, negation, past tense…" autocomplete="off" aria-label="Search lessons">
        </label>
        <span class="search-count" id="lesson-count">${lessons.length} lessons</span>
      </div>
      <div class="cards">
${lessons.map((lesson) => lessonCard(lesson)).join("\n")}
      </div>
      <p class="empty" id="lesson-empty" hidden>No lesson matches that word yet. Try “particle”, “negation”, “past” or “polite”.</p>
    </div>
  </section>

  <section class="section surface" id="how">
    <div class="wrap">
      <div class="section-head">
        <h2>How a lesson works</h2>
        <p>Built to be finished in one sitting and remembered the next day.</p>
      </div>
      <div class="cards">
        <div class="card"><div class="chip-row"><span class="chip chip-level">01</span></div><h3>Get the rule in one box</h3><p>The quick answer tells you which form to use before any explanation, so you can start speaking immediately.</p></div>
        <div class="card"><div class="chip-row"><span class="chip chip-level">02</span></div><h3>See it in real sentences</h3><p>Six examples per lesson, each with the Korean, romanization, English and a note on why that form is there.</p></div>
        <div class="card"><div class="chip-row"><span class="chip chip-level">03</span></div><h3>Answer one question</h3><p>A single quiz question with instant feedback explains the reasoning — right or wrong — so the rule sticks.</p></div>
        <div class="card"><div class="chip-row"><span class="chip chip-level">04</span></div><h3>Then go play it</h3><p>BattleLingo turns the same grammar into timed rounds against a real opponent: typing, sentence order, fill in the blank and listening.</p></div>
      </div>
    </div>
  </section>

  <section class="section" id="about">
    <div class="wrap">
      <div class="section-head">
        <h2>What is BattleLingo?</h2>
        <p>BattleLingo is a live Korean learning arena: 1v1, 2v2 and 3v3 battles across eight game types, with brackets from qualifiers to the final. These lessons are the study notes behind it.</p>
      </div>
      ${ctaBand({
        heading: "Learn it here, then win with it there.",
        body: "The quiz page gives you three questions at eight seconds each — the same pace as a battle round. No account needed to try.",
        label: "Open the Korean quiz",
      })}
    </div>
  </section>
</main>
${footer()}
`;
}

/* ------------------------------------------------------------------ level test page */

const ltQuestions = levelTestData.questions.map((question) => {
  const lesson = getLesson(question.lesson);
  if (!lesson) throw new Error(`level-test: question "${question.id}" points at unknown lesson "${question.lesson}"`);
  if (question.choices.filter((choice) => choice.correct).length !== 1)
    throw new Error(`level-test: question "${question.id}" must have exactly one correct choice`);
  return { ...question, lesson: { slug: lesson.slug, h1: lesson.h1 }, path: rel(lessonPath(lesson)) };
});

function renderLevelTest() {
  const canonical = abs("/level-test/");
  const title = "Korean Level Test: 5 Questions, Your Rank | BattleLingo Learn";
  const description =
    "Five questions, sixty seconds: find your Korean level, get a shareable rank card and the exact lessons that fix what you missed.";

  const structured = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${canonical}#page`,
        name: "The 5-Question Korean Level Test",
        url: canonical,
        inLanguage: "en",
        description,
        isPartOf: { "@type": "WebSite", name: site.name, url: abs("/") },
      },
      {
        "@type": "LearningResource",
        "@id": `${canonical}#quiz`,
        name: "Korean level test in five questions",
        description,
        url: canonical,
        learningResourceType: "Quiz",
        educationalLevel: "A0 to B2",
        teaches: "Korean grammar and vocabulary",
        about: { "@type": "Language", name: "Korean", alternateName: "한국어" },
        inLanguage: "en",
        isAccessibleForFree: true,
        typicalAgeRange: "13-",
        publisher: { "@type": "Organization", name: "BattleLingo", url: site.mainSite },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${canonical}#breadcrumbs`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: site.name, item: abs("/") },
          { "@type": "ListItem", position: 2, name: "Korean level test", item: canonical },
        ],
      },
    ],
  };

  const payload = {
    questions: ltQuestions,
    tiers: levelTestData.tiers,
    icons: rankIcons,
    ctaUrl: site.levelTestUrl,
    lessonBase: BASE,
  };

  const rankList = levelTestData.tiers
    .map(
      (tier) => `          <li><span class="ico">${rankIcons[tier.icon] || ""}</span><span class="t">${esc(
        tier.title
      )}<span class="lv">${esc(tier.level)} · ${esc(tier.levelLabel)}</span></span></li>`
    )
    .join("\n");

  return `${head({
    title,
    description,
    canonical,
    og: {
      type: "website",
      title: "The 5-Question Korean Level Test",
      description: "Answer five questions, get your Korean level and a share card you can post.",
    },
    jsonld: [structured],
    css: [["/level-test.css", LT_STYLE_V]],
  })}
<body>
${header()}
<main id="main">
  <div data-lt>
    <section class="hero lt-hero" data-lt-step="intro">
      <div class="lt-inner">
        <div class="lt-copy">
        <span class="kicker"><span class="dot"></span>Korean level test · 5 questions</span>
        <h1>How good is your Korean, <em>really?</em></h1>
        <p class="lt-lede">Five questions, about a minute — from “I eat” to a sentence a drama character would actually say. Finish and you get a level, a rank card you can post, and the lessons that close the gap.</p>
        <p class="lt-beat" data-lt-beat hidden></p>
        <div class="lt-start">
          <button class="btn btn-lg" type="button" data-lt-start>Start the test</button>
          <span class="lt-meta">5 questions · 60 seconds · no sign-up</span>
        </div>
        <ul class="lt-ranks" aria-label="The four ranks you can earn">
${rankList}
        </ul>
        </div>
        <div class="lt-preview" aria-hidden="true">
          <span class="lt-preview-tag">The card you walk away with</span>
          <div class="lt-mock">
            <div class="lt-mock-head">
              <span class="lt-mock-b">B</span>
              <span class="lt-mock-brand">BattleLingo <i>Learn</i></span>
              <span class="lt-mock-kicker">LEVEL TEST</span>
            </div>
            <div class="lt-mock-ring">
              <svg viewBox="0 0 120 120" aria-hidden="true">
                <defs><linearGradient id="ltMockGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stop-color="#2b4bff"/><stop offset=".55" stop-color="#7b5bff"/><stop offset="1" stop-color="#ff3b5c"/>
                </linearGradient></defs>
                <circle class="track" cx="60" cy="60" r="50"/>
                <circle class="prog" cx="60" cy="60" r="50" transform="rotate(-90 60 60)"/>
              </svg>
              <span><b>4</b><em>/5</em></span>
            </div>
            <p class="lt-mock-rank">K-Drama Subtitle Breaker</p>
            <p class="lt-mock-ko" lang="ko">드라마 자막 돌파자</p>
            <span class="lt-mock-pill">B1 · Following the plot</span>
            <p class="lt-mock-tag">You caught almost everything. Time to drop the subtitles.</p>
            <div class="lt-mock-foot">
              <span>STRONG AT</span><b>Polite endings · Past tense</b>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="section lt-stage" data-lt-step="quiz" hidden>
      <div class="lt-narrow">
        <div class="lt-top">
          <span class="lt-count"><b data-lt-num>1</b> / ${ltQuestions.length}</span>
          <div class="lt-bar" role="progressbar" aria-label="Test progress" aria-valuemin="0" aria-valuemax="${ltQuestions.length}" aria-valuenow="1"><i data-lt-bar></i></div>
          <button class="lt-quit" type="button" data-lt-quit>Restart</button>
        </div>
        <div class="lt-panel">
          <div class="lt-qlevel">
            <span class="chip chip-level" data-lt-level>Beginner</span>
            <span class="chip" data-lt-topic>Polite endings</span>
          </div>
          <p class="lt-prompt" data-lt-prompt></p>
          <p class="lt-sentence" lang="ko" data-lt-sentence></p>
          <div class="lt-opts" role="group" aria-label="Answer choices" data-lt-opts></div>
          <p class="lt-fb" role="status" aria-live="polite" data-lt-feedback hidden></p>
          <div class="lt-after" data-lt-after hidden>
            <button class="btn" type="button" data-lt-next>Next question →</button>
            <span class="lt-keyhint">Press <kbd>Enter</kbd> to continue</span>
          </div>
        </div>
      </div>
    </section>

    <section data-lt-step="result" hidden>
      <div class="hero lt-hero lt-rank">
        <div class="lt-narrow">
          <span class="lt-eyebrow">Your result</span>
          <span class="lt-badge" data-lt-rank-icon aria-hidden="true">${rankIcons[levelTestData.tiers[0].icon] || ""}</span>
          <h2 data-lt-title></h2>
          <p class="ko-name" lang="ko" data-lt-koname></p>
          <div class="lt-facts">
            <span class="lt-scoreline"><b data-lt-score>0 / ${ltQuestions.length}</b><span>answers correct</span></span>
            <span class="lt-lvl" data-lt-level-pill></span>
          </div>
          <p class="tagline" data-lt-tagline></p>
        </div>
      </div>

      <div class="section lt-body">
        <div class="lt-narrow">
          <div class="lt-cardbox">
            <h3>Your share card</h3>
            <p class="sub">1080 × 1350 — ready for an Instagram Story, a KakaoTalk room or X.</p>
            <div class="lt-canvas-wrap">
              <canvas id="lt-canvas" width="1080" height="1350" role="img" aria-label="Your BattleLingo Korean level result card"></canvas>
            </div>
            <div class="lt-share">
              <button class="btn" type="button" data-lt-download>Download image</button>
              <button class="btn btn-ghost" type="button" data-lt-copy>Copy share link</button>
              <button class="btn btn-ghost" type="button" data-lt-share hidden>Share</button>
            </div>
            <p class="lt-note" data-lt-note>The card you post is yours — no watermark, no sign-up.</p>
            <noscript><p class="lt-note">The test and the card need JavaScript. The ten lessons below work without it.</p></noscript>
          </div>

          <div class="lt-bd">
            <section>
              <h3>Strong at</h3>
              <ul class="strong" data-lt-strong></ul>
            </section>
            <section>
              <h3>Work on</h3>
              <ul class="weak" data-lt-weak></ul>
            </section>
          </div>

          <a class="lt-cta" href="${esc(site.levelTestUrl)}" rel="noopener">
            <span>Challenge a real opponent on BattleLingo</span><span class="arrow" aria-hidden="true">→</span>
          </a>

          <p class="lt-again"><button type="button" data-lt-retry>Take the test again</button><span aria-hidden="true">·</span><a href="${rel("/#lessons")}">Browse all ${lessons.length} lessons</a></p>
        </div>
      </div>
    </section>
  </div>
</main>
<script type="application/json" id="lt-data">${JSON.stringify(payload).replace(/</g, "\\u003c")}</script>
<script src="${rel("/level-test.js")}?v=${LT_SCRIPT_V}" defer></script>
${footer()}
`;
}

/* ------------------------------------------------------------------ daily challenge */

const dailyQuestions = dailyData.questions;

for (const question of dailyQuestions) {
  if (!Array.isArray(question.choices) || question.choices.length !== 4)
    throw new Error(`daily: ${question.id} needs exactly 4 choices`);
  if (question.choices.filter((choice) => !choice.why).length !== 1 || question.choices[question.answer].why)
    throw new Error(`daily: ${question.id} must mark exactly one correct choice`);
  if (!question.romanization || !question.explain || !question.ko || !question.prompt)
    throw new Error(`daily: ${question.id} is missing its sentence, romanization or explanation`);
  if (question.lesson && !getLesson(question.lesson))
    throw new Error(`daily: ${question.id} points at unknown lesson "${question.lesson}"`);
}
if (dailyQuestions.length < 30) throw new Error(`daily: only ${dailyQuestions.length} questions, 30 or more needed`);

const dailyFaq = [
  {
    q: "Is today's challenge the same for everyone?",
    a: "Yes. The question comes from today's date, not from chance, so every learner who opens this page today gets the same sentence and the same four choices. A new one appears at midnight, your time.",
  },
  {
    q: "What happens when the fifteen seconds run out?",
    a: "The clock stops, the answer is revealed, and you can still read the explanation and share your result. Your streak counts the days you showed up, so today still counts.",
  },
  {
    q: "Where is my streak saved?",
    a: "In this browser only — no account, no cookie, no server. Clear your site data or switch devices and the streak starts again from one.",
  },
  {
    q: "Can I replay today's question?",
    a: "One attempt a day is what makes the number mean something. For unlimited practice, take the 5-question level test or play a live battle on BattleLingo.",
  },
];

function renderDaily() {
  const canonical = abs("/daily/");
  const title = "Daily Korean Challenge: One Question, 15 Seconds | BattleLingo Learn";
  const description =
    "A new Korean question every day: one sentence, four choices, fifteen seconds. Keep your streak and share your result in one tap.";

  const structured = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${canonical}#page`,
        name: "Today's Korean challenge",
        url: canonical,
        inLanguage: "en",
        description,
        dateModified: dailyData.updated,
        isPartOf: { "@type": "WebSite", name: site.name, url: abs("/") },
      },
      {
        "@type": "LearningResource",
        "@id": `${canonical}#challenge`,
        name: "BattleLingo Daily — one Korean question a day",
        description,
        url: canonical,
        learningResourceType: "Quiz",
        educationalLevel: "A1 to B2",
        teaches: "Korean grammar and everyday expressions",
        about: { "@type": "Language", name: "Korean", alternateName: "한국어" },
        inLanguage: "en",
        isAccessibleForFree: true,
        typicalAgeRange: "13-",
        publisher: { "@type": "Organization", name: "BattleLingo", url: site.mainSite },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${canonical}#breadcrumbs`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: site.name, item: abs("/") },
          { "@type": "ListItem", position: 2, name: "Daily Korean challenge", item: canonical },
        ],
      },
      {
        "@type": "FAQPage",
        "@id": `${canonical}#faq`,
        mainEntity: dailyFaq.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: { "@type": "Answer", text: item.a },
        })),
      },
    ],
  };

  const payload = {
    startDate: dailyData.startDate,
    total: dailyQuestions.length,
    shareUrl: canonical,
    ctaUrl: site.dailyUrl,
    lessonBase: BASE,
    questions: dailyQuestions.map((question) => {
      const lesson = question.lesson ? getLesson(question.lesson) : null;
      return {
        id: question.id,
        level: question.level,
        topic: question.topic,
        prompt: question.prompt,
        ko: question.ko,
        choices: question.choices.map((choice) => choice.text),
        whys: question.choices.map((choice) => choice.why || ""),
        answer: question.answer,
        romanization: question.romanization,
        en: question.en,
        explain: question.explain,
        lesson: lesson ? { h1: lesson.h1, path: rel(lessonPath(lesson)) } : null,
      };
    }),
  };

  return `${head({
    title,
    description,
    canonical,
    og: {
      type: "website",
      title: "Today's Korean challenge — BattleLingo Daily",
      description: "One Korean sentence, four choices, fifteen seconds. The same challenge for every learner today.",
    },
    jsonld: [structured],
    css: [["/daily.css", DAILY_STYLE_V]],
  })}
<body>
${header()}
<main id="main">
  <section class="hero daily-hero">
    <div class="wrap inner">
      <span class="kicker"><span class="dot"></span>Daily challenge · one question</span>
      <h1>Today's Korean challenge</h1>
      <p class="lede">One sentence, four choices, fifteen seconds — the same challenge for every learner today. Answer it, keep your streak, post your time.</p>
      <div class="hero-stats daily-stats">
        <div><strong data-daily-played>0</strong><span><i class="lg">Days played</i><i class="sm">Played</i></span></div>
        <div><strong data-daily-streak>0</strong><span><i class="lg">Current streak</i><i class="sm">Streak</i></span></div>
        <div><strong data-daily-best>0</strong><span><i class="lg">Best streak</i><i class="sm">Best</i></span></div>
        <div><strong data-daily-today>—</strong><span><i class="lg">Today</i><i class="sm">Today</i></span></div>
      </div>
    </div>
  </section>

  <section class="section daily-section">
    <div class="wrap">
      <div class="daily-shell">
        <div class="daily-card" data-daily>
          <div class="daily-card-head">
            <span class="daily-num">Challenge <b data-daily-num>1</b></span>
            <span class="daily-date" data-daily-date></span>
          </div>

          <div class="daily-meta">
            <span class="chip chip-level" data-daily-level>Beginner</span>
            <span class="chip" data-daily-topic>Korean</span>
          </div>

          <div class="daily-timer" role="progressbar" aria-label="Seconds left" aria-valuemin="0" aria-valuemax="15" aria-valuenow="15" data-daily-timer>
            <i data-daily-bar></i>
          </div>
          <p class="daily-clock"><span data-daily-clock>15.0</span>s left</p>

          <p class="daily-prompt" data-daily-prompt></p>
          <p class="daily-sentence" lang="ko" data-daily-sentence></p>

          <div class="daily-opts" role="group" aria-label="Answer choices" data-daily-opts></div>

          <div class="daily-startbox" data-daily-startbox>
            <button class="btn daily-start" type="button" data-daily-start>Start the 15-second clock</button>
            <p class="daily-hint">Press <kbd>Enter</kbd> to start, then <kbd>A</kbd>–<kbd>D</kbd> to answer.</p>
          </div>

          <p class="daily-feedback" role="status" aria-live="polite" data-daily-feedback></p>

          <div class="daily-explain" hidden data-daily-explain>
            <p class="daily-ko" lang="ko" data-daily-ko></p>
            <p class="daily-ro" data-daily-ro></p>
            <p class="daily-en" data-daily-en></p>
            <p class="daily-why" data-daily-why></p>
            <a class="daily-lesson" href="#" hidden data-daily-lesson>Read the full lesson <span aria-hidden="true">→</span></a>
          </div>
        </div>

        <div class="daily-result" hidden data-daily-result>
          <span class="daily-verdict" data-daily-verdict></span>
          <h2 class="daily-result-title" data-daily-result-title></h2>
          <p class="daily-result-sub" data-daily-result-sub></p>
          <div class="daily-result-stats">
            <div><strong data-daily-rtime>0.0s</strong><span>Your time</span></div>
            <div><strong data-daily-rstreak>0</strong><span>Day streak</span></div>
            <div><strong data-daily-rnext>00:00:00</strong><span>Next challenge</span></div>
          </div>
          <pre class="daily-share-text" data-daily-sharetext></pre>
          <div class="daily-share-row">
            <button class="btn daily-copy" type="button" data-daily-copy>Copy share result</button>
            <button class="btn btn-ghost daily-native" type="button" data-daily-share hidden>Share…</button>
          </div>
          <p class="daily-share-note">Paste it into X, Discord or a KakaoTalk room — the link opens the same challenge for them.</p>
          <a class="daily-cta" href="${esc(site.dailyUrl)}" rel="noopener">Play full 15s battles on BattleLingo <span aria-hidden="true">→</span></a>
        </div>

        <aside class="cta-band">
          <h2>Fifteen seconds here. Eight seconds there.</h2>
          <p>On BattleLingo the same grammar comes at you against a real opponent: 1v1, 2v2 and 3v3 rounds of typing, sentence order, fill in the blank and listening.</p>
          <a class="btn" href="${esc(site.dailyUrl)}" rel="noopener">Play full 15s battles on BattleLingo →</a>
        </aside>
      </div>
    </div>
  </section>

  <section class="section surface" id="how">
    <div class="wrap">
      <div class="section-head">
        <h2>How the daily challenge works</h2>
        <p>No sign-up, no download, no reminder email — just one question waiting when you open the page.</p>
      </div>
      <div class="cards">
        <div class="card"><div class="chip-row"><span class="chip chip-level">01</span></div><h3>Same question for everyone</h3><p>The sentence is chosen from today's date, not at random, so two learners comparing results answered the identical question.</p></div>
        <div class="card"><div class="chip-row"><span class="chip chip-level">02</span></div><h3>Fifteen seconds, one shot</h3><p>A battle-length clock, then the answer and the reason why. Running out of time still counts as showing up.</p></div>
        <div class="card"><div class="chip-row"><span class="chip chip-level">03</span></div><h3>Your streak stays on your device</h3><p>Days played, current streak, best streak and today's time live in your browser. No account, nothing to sign up for.</p></div>
        <div class="card"><div class="chip-row"><span class="chip chip-level">04</span></div><h3>One tap to share</h3><p>Copy a Wordle-style line — challenge number, your time, your streak — and drop it anywhere your Korean friends are.</p></div>
      </div>
    </div>
  </section>

  <section class="section" id="faq">
    <div class="narrow">
      <div class="prose">
        <h2>Questions learners ask</h2>
        <div class="faq">
${dailyFaq
  .map(
    (item) => `          <details>
            <summary>${esc(item.q)}</summary>
            <div class="answer">${esc(item.a)}</div>
          </details>`
  )
  .join("\n")}
        </div>
        <p style="margin-top:30px"><a class="btn btn-ghost" href="${rel("/level-test/")}">Take the 5-question level test</a> <a class="btn btn-ghost" href="${rel("/#lessons")}">Browse the lessons</a></p>
      </div>
    </div>
  </section>
</main>
<script type="application/json" id="daily-data">${JSON.stringify(payload).replace(/</g, "\\u003c")}</script>
<script src="${rel("/daily.js")}?v=${DAILY_SCRIPT_V}" defer></script>
${footer()}
`;
}

/* ------------------------------------------------------------------ other files */

function render404() {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Page not found | ${esc(site.name)}</title>
<meta name="robots" content="noindex">
<link rel="stylesheet" href="${rel("/styles.css")}?v=${STYLE_V}">
</head>
<body>
${header()}
<main id="main">
  <div class="narrow" style="padding:80px 0 60px">
    <span class="eyebrow">404</span>
    <h1 style="font-size:clamp(1.8rem,4vw,2.6rem);letter-spacing:-.03em;margin:8px 0 14px">That lesson moved or never existed.</h1>
    <p style="color:var(--muted);max-width:52ch">All ten lessons are listed on the home page — start there, or jump straight into a Korean quiz.</p>
    <p style="margin-top:26px"><a class="btn" href="${rel("/")}">See all lessons</a></p>
  </div>
</main>
${footer()}
`;
}

function renderSitemap() {
  const urls = [
    `<url><loc>${abs("/")}</loc><lastmod>${site.updated}</lastmod><changefreq>weekly</changefreq><priority>1.0</priority></url>`,
    `<url><loc>${abs("/daily/")}</loc><lastmod>${site.updated}</lastmod><changefreq>daily</changefreq><priority>0.9</priority></url>`,
    `<url><loc>${abs("/level-test/")}</loc><lastmod>${site.updated}</lastmod><changefreq>monthly</changefreq><priority>0.9</priority></url>`,
    `<url><loc>${abs("/webzine/battlelingo/")}</loc><lastmod>${site.updated}</lastmod><changefreq>monthly</changefreq><priority>0.7</priority></url>`,
    ...lessons.map(
      (lesson) =>
        `<url><loc>${abs(lessonPath(lesson))}</loc><lastmod>${site.updated}</lastmod><changefreq>monthly</changefreq><priority>0.8</priority></url>`
    ),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>
`;
}

const robots = `User-agent: *
Allow: /

Sitemap: ${abs("/sitemap.xml")}
`;

/* ------------------------------------------------------------------ build */

await rm(DIST, { recursive: true, force: true });
await mkdir(DIST, { recursive: true });

await writeFile(path.join(DIST, "index.html"), renderIndex());
await mkdir(path.join(DIST, "daily"), { recursive: true });
await writeFile(path.join(DIST, "daily", "index.html"), renderDaily());
await mkdir(path.join(DIST, "level-test"), { recursive: true });
await writeFile(path.join(DIST, "level-test", "index.html"), renderLevelTest());
for (const [i, lesson] of lessons.entries()) {
  const dir = path.join(DIST, lesson.slug);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, "index.html"), renderLesson(lesson, i));
}

await writeFile(path.join(DIST, "sitemap.xml"), renderSitemap());
await writeFile(path.join(DIST, "robots.txt"), robots);
await writeFile(path.join(DIST, "404.html"), render404());
await writeFile(path.join(DIST, ".nojekyll"), "");

// assets
const publicDir = path.join(ROOT, "public");
for (const file of ["styles.css", "app.js", "favicon.svg", "og.png", "level-test.css", "level-test.js", "daily.css", "daily.js", "google13864eac9ac9738f.html"]) {
  const from = path.join(publicDir, file);
  if (existsSync(from)) await cp(from, path.join(DIST, file));
}

// academy prototype — one self-contained bundle (index, admin, engine, art),
// copied as-is so the school template never fights the lesson generator.
const academyDir = path.join(publicDir, "academy");
if (existsSync(academyDir)) {
  await cp(academyDir, path.join(DIST, "academy"), { recursive: true });
  // one stamp for the whole academy bundle: a fixed file is never served from cache
  const academyFiles = ["courses.js", "store.js", "games.js", "app.js", "academy.css", "arena.css", "admin/admin.js", "admin/admin.css"];
  const stamp = createHash("sha1");
  for (const file of academyFiles) {
    const from = path.join(academyDir, file);
    if (existsSync(from)) stamp.update(await readFile(from));
  }
  const AV = stamp.digest("hex").slice(0, 8);
  for (const page of ["index.html", "admin/index.html"]) {
    const target = path.join(DIST, "academy", page);
    if (!existsSync(target)) continue;
    const html = await readFile(target, "utf8");
    await writeFile(target, html.replace(/__V__/g, AV));
  }
}

// webzine — hand-built magazine page, copied as-is so its own inline CSS/JS stays self-contained.
const webzineDir = path.join(publicDir, "webzine");
if (existsSync(webzineDir)) {
  await cp(webzineDir, path.join(DIST, "webzine"), { recursive: true });
}

const pages = lessons.length + 4;
console.log(`Built ${pages} pages (1 index, 1 daily challenge, 1 level test, ${lessons.length} lessons, 1 404) into dist/`);
console.log(`  academy: ${existsSync(academyDir) ? "dist/academy/ (school + admin)" : "skipped"}`);
console.log(`  webzine: ${existsSync(webzineDir) ? "dist/webzine/battlelingo/" : "skipped"}`);
console.log(`  base path: ${BASE || "(root)"}`);
console.log(`  canonical: ${abs("/")}`);
