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
const SCRIPT_V = await assetVersion("app.js");                      // "/battlelingo-learn" on project pages, "" on a custom domain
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

/* ------------------------------------------------------------------ layout */

function head({ title, description, canonical, og = {}, jsonld = [] }) {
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
      <a class="hide-sm" href="${rel("/#how")}">How it works</a>
      <a class="btn btn-sm" href="${esc(site.playUrl)}" rel="noopener">Play a Korean quiz</a>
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
        <a class="btn" href="${rel(lessonPath(lessons[0]))}">Start with 은/는 vs 이/가</a>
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
for (const file of ["styles.css", "app.js", "favicon.svg", "og.png"]) {
  const from = path.join(publicDir, file);
  if (existsSync(from)) await cp(from, path.join(DIST, file));
}

const pages = lessons.length + 2;
console.log(`Built ${pages} pages (1 index, ${lessons.length} lessons, 1 404) into dist/`);
console.log(`  base path: ${BASE || "(root)"}`);
console.log(`  canonical: ${abs("/")}`);
