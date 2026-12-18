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
import { readQuizDates, renderQuizArchive } from "./generate-daily-quiz.mjs";
import { readColumnDates, renderColumnArchive } from "./generate-academy-columns.mjs";
import { seoulToday } from "./seo-layout.mjs";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const DIST = path.join(ROOT, "dist");

const site = JSON.parse(await readFile(path.join(ROOT, "data/site.json"), "utf8"));
const { lessons } = JSON.parse(await readFile(path.join(ROOT, "data/lessons.json"), "utf8"));
const levelTestData = JSON.parse(await readFile(path.join(ROOT, "data/level-test.json"), "utf8"));
const dailyData = JSON.parse(await readFile(path.join(ROOT, "data/daily-questions.json"), "utf8"));
// Localized landing pages (/ja/, /vi/, /id/, /zh/) that send international visitors into the game app.
const landingData = JSON.parse(await readFile(path.join(ROOT, "data/landing.json"), "utf8"));

const BASE = site.basePath || "";

/* ------------------------------------------------------------------ i18n */
// One JSON file per interface language in data/i18n/. English is the master: its
// keys are the source text every page is written in, and every other language has
// to carry the same keys (scripts/check.mjs fails the build if one is missing).
const i18nDir = path.join(ROOT, "data/i18n");
const localeIndex = JSON.parse(await readFile(path.join(i18nDir, "locales.json"), "utf8"));
const localeFiles = [];
for (const code of localeIndex.order) {
  localeFiles.push(JSON.parse(await readFile(path.join(i18nDir, `${code}.json`), "utf8")));
}
const locales = localeFiles.map((file) => ({
  code: file.code,
  label: file.label,
  short: file.short || file.code.toUpperCase(),
  htmlLang: file.htmlLang || file.code,
}));
const EN = localeFiles.find((file) => file.code === "en");
if (!EN) throw new Error("data/i18n/en.json is missing");
const EN_UI = EN.ui;

function uiString(key) {
  if (EN_UI[key] === undefined) throw new Error(`data/i18n/en.json has no key "${key}"`);
  return EN_UI[key];
}
/** Build-time English text, escaped, with {placeholders} filled. */
const T = (key, vars) => esc(fill(uiString(key), vars));
/** Same, but the value may contain markup (rendered with data-i18n-html). */
const TH = (key, vars) => fill(uiString(key), vars);
const tAttr = (key) => `data-i18n-attr="aria-label:${key}"`;

const i18nPayload = {
  default: localeIndex.default,
  locales,
  ui: Object.fromEntries(localeFiles.map((file) => [file.code, file.ui])),
  levelTest: Object.fromEntries(localeFiles.map((file) => [file.code, file.levelTest || {}])),
  daily: Object.fromEntries(localeFiles.map((file) => [file.code, file.daily || { questions: {} }])),
};

/** Numbers and URLs the translations can use, so a phrase never hard-codes them. */
function i18nVarsJson() {
  return JSON.stringify({
    date: site.updated,
    play: esc(site.playUrl),
    lessons: lessons.length,
    total: levelTestData.questions.length,
    dailyTotal: dailyData.questions.length,
  }).replace(/</g, "\\u003c");
}

// i18n.js = the dictionary for every page + the small runtime in public/i18n.js
const i18nRuntime = await readFile(path.join(ROOT, "public/i18n.js"), "utf8");
const i18nBundle = `window.BLI18N_DATA=${JSON.stringify(i18nPayload).replace(/</g, "\\u003c")};\n${i18nRuntime}`;
const I18N_V = createHash("sha1").update(i18nBundle).digest("hex").slice(0, 8);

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
const DAILY_SCRIPT_V = await assetVersion("daily.js");
const LANDING_STYLE_V = await assetVersion("landing.css");                      // "/battlelingo-learn" on project pages, "" on a custom domain
const rel = (p) => `${BASE}${p}`;                      // in-site link
const abs = (p) => `${site.baseUrl}${p}`;              // canonical / OG

/* ------------------------------------------------------------------ utils */

const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ESC[c]);
const fill = (text, vars) =>
  vars ? String(text).replace(/\{(\w+)\}/g, (match, name) => (vars[name] === undefined ? match : String(vars[name]))) : text;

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

function head({ title, description, canonical, og = {}, jsonld = [], css = [], alternates = [] }) {
  const ogImage = abs("/og.png");
  return `<!doctype html>
<html lang="en" translate="no" data-lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="google" content="notranslate">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(canonical)}">
${alternates.map((alt) => `<link rel="alternate" hreflang="${esc(alt.hreflang)}" href="${esc(alt.href)}">`).join("\n")}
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
<script>window.BLI18N_VARS=${i18nVarsJson()}</script>
<script src="${rel("/i18n.js")}?v=${I18N_V}" defer></script>
<link rel="stylesheet" href="${rel("/styles.css")}?v=${STYLE_V}">
${css.map(([href, version]) => `<link rel="stylesheet" href="${rel(href)}?v=${version}">`).join("\n")}
${jsonld.map(jsonLd).join("\n")}
</head>`;
}

function languagePicker() {
  const items = locales
    .map(
      (locale) =>
        `        <li><button type="button" class="lang-opt" role="option" aria-selected="false" data-lang-option="${esc(locale.code)}"><span class="lang-code">${esc(locale.short)}</span><span class="lang-name">${esc(locale.label)}</span></button></li>`
    )
    .join("\n");
  return `<div class="lang-pick">
      <button type="button" class="lang-btn" data-lang-button aria-haspopup="listbox" aria-expanded="false" aria-label="${T("lang.label")}" ${tAttr("lang.label")}>
        <span class="lang-globe" aria-hidden="true">🌐</span><span class="lang-current" data-lang-current>EN</span><span class="lang-caret" aria-hidden="true">▾</span>
      </button>
      <ul class="lang-menu" role="listbox" aria-label="${T("lang.menu")}" ${tAttr("lang.menu")} data-lang-menu hidden>
${items}
      </ul>
    </div>`;
}

function header() {
  return `<a class="skip" href="#main" data-i18n="nav.skip">${T("nav.skip")}</a>
<header class="site-head">
  <div class="wrap bar">
    <a class="brand" href="${rel("/")}" aria-label="${esc(site.name)} home" ${tAttr("nav.home")}>
      ${markSvg}
      <span class="brand-name">BattleLingo <span>Learn</span></span>
    </a>
    <nav class="head-nav" aria-label="Main">
      <a class="hide-sm" href="${rel("/#lessons")}" data-i18n="nav.allLessons">${T("nav.allLessons")}</a>
      <a class="nav-daily" href="${rel("/daily/")}" data-i18n="nav.daily">${T("nav.daily")}</a>
      <a href="${rel("/level-test/")}" data-i18n="nav.levelTest">${T("nav.levelTest")}</a>
      <a class="btn btn-sm" href="${esc(site.playUrl)}" rel="noopener"><span data-i18n="nav.playShort">${T("nav.playShort")}</span><span class="hide-sm" data-i18n="nav.playLong">${T("nav.playLong")}</span></a>
      ${languagePicker()}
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
        <p style="margin:10px 0 0;max-width:34ch" data-i18n="footer.tagline">${T("footer.tagline")}</p>
      </div>
      <nav aria-label="Footer" ${tAttr("nav.footerLabel")}>
        <a href="${rel("/")}" data-i18n="footer.lessons">${T("footer.lessons")}</a>
        <a href="${rel("/daily/")}" data-i18n="footer.daily">${T("footer.daily")}</a>
        <a href="${rel("/daily/archive/")}">Daily quiz archive</a>
        <a href="${rel("/academy/columns/")}">원장님 칼럼</a>
        <a href="${rel("/level-test/")}" data-i18n="footer.levelTest">${T("footer.levelTest")}</a>
        <a href="${rel("/ja/")}" hreflang="ja" lang="ja">日本語</a>
        <a href="${rel("/vi/")}" hreflang="vi" lang="vi">Tiếng Việt</a>
        <a href="${rel("/id/")}" hreflang="id" lang="id">Bahasa Indonesia</a>
        <a href="${rel("/zh/")}" hreflang="zh-Hans" lang="zh-Hans">简体中文</a>
        <a href="${esc(site.mainSite)}" rel="noopener">battlelingo.com</a>
        <a href="${esc(site.playUrl)}" rel="noopener" data-i18n="footer.play">${T("footer.play")}</a>
        <a href="${esc(site.repoUrl)}" rel="noopener" data-i18n="footer.source">${T("footer.source")}</a>
      </nav>
    </div>
    <p class="legal" data-i18n-html="footer.legal">${TH("footer.legal", { date: esc(site.updated) })}</p>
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
    <span class="chip chip-level" data-i18n="level.${esc(lesson.level)}">${esc(lesson.level)}</span>
    <span class="chip chip-quiz" data-i18n="index.chipQuiz">${T("index.chipQuiz")}</span>
  </div>
  <h3>${esc(lesson.h1)}</h3>
  <p>${esc(lesson.summary)}</p>
  <span class="go" data-i18n="index.readLesson">${T("index.readLesson")}</span>
</a>`;
}

function relatedCard(lesson) {
  return `<a class="card" href="${rel(lessonPath(lesson))}">
  <div class="chip-row"><span class="chip chip-level" data-i18n="level.${esc(lesson.level)}">${esc(lesson.level)}</span></div>
  <h3>${esc(lesson.h1)}</h3>
  <span class="go" data-i18n="lesson.open">${T("lesson.open")}</span>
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
    <span class="ko" lang="ko" translate="no">${esc(ex.ko)}</span>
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
    <span class="eyebrow" data-i18n="lesson.quizEyebrow">${T("lesson.quizEyebrow")}</span>
    <h2 id="quiz-title" data-i18n="lesson.quizTitle">${T("lesson.quizTitle")}</h2>
    <p class="quiz-sub" data-i18n="lesson.quizSub">${T("lesson.quizSub")}</p>
    <p class="quiz-q" lang="ko" translate="no">${esc(lesson.quiz.question)}</p>
    <div class="quiz-opts" role="group" aria-label="${T("lesson.quizChoices")}" ${tAttr("lesson.quizChoices")} data-letters="${letters.slice(0, lesson.quiz.choices.length).join("")}">
      ${options}
    </div>
    <p class="quiz-feedback" role="status" aria-live="polite" data-quiz-feedback data-i18n="lesson.quizPrompt">${T("lesson.quizPrompt")}</p>
    <p class="quiz-explain" hidden data-text="${esc(lesson.quiz.explanation)}"></p>
    <div class="quiz-foot">
      <button class="btn btn-ghost btn-sm" type="button" data-quiz-reset hidden data-i18n="lesson.quizReset">${T("lesson.quizReset")}</button>
      <span class="quiz-note" data-i18n-html="lesson.quizNote">${TH("lesson.quizNote", { play: esc(site.playUrl) })}</span>
    </div>
  </section>`;
}

function ctaBand({ headingKey, bodyKey, labelKey }) {
  return `<aside class="cta-band">
    <h2 data-i18n="${headingKey}">${T(headingKey)}</h2>
    <p data-i18n="${bodyKey}">${T(bodyKey)}</p>
    <a class="btn" href="${esc(site.playUrl)}" rel="noopener" data-i18n="${labelKey}">${T(labelKey)}</a>
  </aside>`;
}

function faqSection(lesson, titleKey) {
  return `<section class="prose" aria-labelledby="faq-title" style="margin-top:44px">
  <h2 id="faq-title" data-i18n="${titleKey}">${T(titleKey)}</h2>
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
    <nav class="breadcrumbs" aria-label="Breadcrumb" ${tAttr("lesson.breadcrumb")}>
      <a href="${rel("/")}">${esc(site.name)}</a><span class="sep">/</span><span>${esc(lesson.h1)}</span>
    </nav>
    <header class="lesson-head">
      <div class="meta-row">
        <span class="chip chip-level" data-i18n="level.${esc(lesson.level)}">${esc(lesson.level)}</span>
        <span class="chip" data-i18n="lesson.chipGrammar">${T("lesson.chipGrammar")}</span>
        <span class="chip" data-i18n="lesson.readTime" data-i18n-vars='{"n":${lesson.readTime}}'>${T("lesson.readTime", { n: lesson.readTime })}</span>
      </div>
      <h1>${esc(lesson.h1)}</h1>
      <p class="lede">${esc(lesson.summary)}</p>
    </header>

    <div class="quick">
      <span class="eyebrow" data-i18n="lesson.quickAnswer">${T("lesson.quickAnswer")}</span>
      <p>${esc(lesson.quickAnswer)}</p>
      <ul>
${lesson.bullets.map((b) => `        <li>${esc(b)}</li>`).join("\n")}
      </ul>
    </div>

    <div class="prose">
      <h2 data-i18n="lesson.sideBySide">${T("lesson.sideBySide")}</h2>
      ${comparisonTable(lesson.table)}
${lesson.sections
  .map(
    (section) => `      <h2>${esc(section.heading)}</h2>
${section.paragraphs.map((p) => `      <p>${esc(p)}</p>`).join("\n")}`
  )
  .join("\n")}

      <h2 data-i18n="lesson.examplesHeading">${T("lesson.examplesHeading")}</h2>
      ${examplesList(lesson.examples)}

      <h2 data-i18n="lesson.mistakeHeading">${T("lesson.mistakeHeading")}</h2>
      <div class="mistake-box">
        <div class="row wrong"><span class="tag" data-i18n="lesson.notThis">${T("lesson.notThis")}</span><span class="line" lang="ko" translate="no">${esc(lesson.mistake.wrong)}</span></div>
        <div class="row right"><span class="tag" data-i18n="lesson.thisIs">${T("lesson.thisIs")}</span><span class="line" lang="ko" translate="no">${esc(lesson.mistake.right)}</span></div>
        <p class="why">${esc(lesson.mistake.why)}</p>
      </div>
    </div>

    ${quizBlock(lesson)}

    ${ctaBand({
      headingKey: "lesson.ctaTitle",
      bodyKey: "lesson.ctaBody",
      labelKey: "lesson.ctaLabel",
    })}

    <section class="prose" aria-labelledby="related-title" style="margin-top:44px">
      <h2 id="related-title" data-i18n="lesson.keepGoing">${T("lesson.keepGoing")}</h2>
      <div class="related-cards">
${related.map((item) => relatedCard(item)).join("\n")}
      </div>
    </section>

    ${faqSection(lesson, "lesson.faqTitle")}

    <nav class="pager" aria-label="Lesson navigation">
      ${prev ? `<a href="${rel(lessonPath(prev))}"><span class="lbl" data-i18n="lesson.prev">${T("lesson.prev")}</span><span class="t" style="display:block">${esc(prev.h1)}</span></a>` : `<span></span>`}
      ${next ? `<a href="${rel(lessonPath(next))}" style="text-align:right"><span class="lbl" data-i18n="lesson.next">${T("lesson.next")}</span><span class="t" style="display:block">${esc(next.h1)}</span></a>` : `<span></span>`}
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

  return `${head({ title: `${site.name} — ${site.tagline}`, description, canonical, jsonld: [structured], alternates: landingAlternates() })}
<body>
${header()}
<main id="main">
  <section class="hero">
    <div class="wrap inner">
      <span class="kicker"><span class="dot"></span><span data-i18n="index.kicker">${T("index.kicker")}</span></span>
      <h1 data-i18n-html="index.heroTitle">${TH("index.heroTitle")}</h1>
      <p class="lede" data-i18n="index.heroLede">${T("index.heroLede")}</p>
      <div class="hero-actions">
        <a class="btn" href="${rel("/level-test/")}" data-i18n="index.ctaLevelTest">${T("index.ctaLevelTest")}</a>
        <a class="btn btn-line" href="${rel(lessonPath(lessons[0]))}" data-i18n="index.ctaStart">${T("index.ctaStart")}</a>
        <a class="btn btn-line" href="${esc(site.playUrl)}" rel="noopener" data-i18n="index.ctaLive">${T("index.ctaLive")}</a>
      </div>
      <div class="hero-stats">
        <div><strong>${lessons.length}</strong><span data-i18n="index.stat.lessons">${T("index.stat.lessons")}</span></div>
        <div><strong>60</strong><span data-i18n="index.stat.examples">${T("index.stat.examples")}</span></div>
        <div><strong>15s</strong><span data-i18n="index.stat.quiz">${T("index.stat.quiz")}</span></div>
        <div><strong data-i18n="index.stat.freeValue">${T("index.stat.freeValue")}</strong><span data-i18n="index.stat.free">${T("index.stat.free")}</span></div>
      </div>
    </div>
  </section>

  <section class="section tight" id="daily">
    <div class="wrap">
      <a class="daily-band" href="${rel("/daily/")}">
        <div>
          <span class="eyebrow" data-i18n="index.daily.eyebrow">${T("index.daily.eyebrow")}</span>
          <h2 data-i18n="index.daily.title">${T("index.daily.title")}</h2>
          <p data-i18n="index.daily.body">${T("index.daily.body")}</p>
        </div>
        <span class="daily-band-go" data-i18n="index.daily.go">${T("index.daily.go")}</span>
      </a>
    </div>
  </section>

  <section class="section surface" id="level-test">
    <div class="wrap">
      <div class="level-band">
        <div>
          <span class="eyebrow" data-i18n="index.level.eyebrow">${T("index.level.eyebrow")}</span>
          <h2 data-i18n="index.level.title">${T("index.level.title")}</h2>
          <p data-i18n="index.level.body">${T("index.level.body")}</p>
          <a class="btn" href="${rel("/level-test/")}" data-i18n="index.level.cta">${T("index.level.cta")}</a>
        </div>
        <ul class="level-ranks">
${levelTestData.tiers
  .map(
    (tier) => `          <li><span class="ico">${rankIcons[tier.icon] || ""}</span><span data-i18n-data="levelTest:${tier.id}:title">${esc(tier.title)}</span><span class="lv">${esc(tier.level)}</span></li>`
  )
  .join("\n")}
        </ul>
      </div>
    </div>
  </section>

  <section class="section" id="lessons">
    <div class="wrap">
      <div class="section-head">
        <h2 data-i18n="index.allLessons">${T("index.allLessons")}</h2>
        <p data-i18n="index.allLessonsBody">${T("index.allLessonsBody")}</p>
      </div>
      <div class="search-row">
        <label class="search">
          ${searchIcon}
          <input id="lesson-search" type="search" placeholder="${T("index.searchPlaceholder")}" autocomplete="off" aria-label="${T("index.searchLabel")}" data-i18n-attr="placeholder:index.searchPlaceholder,aria-label:index.searchLabel">
        </label>
        <span class="search-count" id="lesson-count" data-count-total="${lessons.length}" data-i18n-vars='{"n":${lessons.length}}'>${T("index.lessonCount", { n: lessons.length })}</span>
      </div>
      <div class="cards">
${lessons.map((lesson) => lessonCard(lesson)).join("\n")}
      </div>
      <p class="empty" id="lesson-empty" hidden data-i18n="index.empty">${T("index.empty")}</p>
    </div>
  </section>

  <section class="section surface" id="how">
    <div class="wrap">
      <div class="section-head">
        <h2 data-i18n="index.how.title">${T("index.how.title")}</h2>
        <p data-i18n="index.how.body">${T("index.how.body")}</p>
      </div>
      <div class="cards">
        <div class="card"><div class="chip-row"><span class="chip chip-level">01</span></div><h3 data-i18n="index.how.1.title">${T("index.how.1.title")}</h3><p data-i18n="index.how.1.body">${T("index.how.1.body")}</p></div>
        <div class="card"><div class="chip-row"><span class="chip chip-level">02</span></div><h3 data-i18n="index.how.2.title">${T("index.how.2.title")}</h3><p data-i18n="index.how.2.body">${T("index.how.2.body")}</p></div>
        <div class="card"><div class="chip-row"><span class="chip chip-level">03</span></div><h3 data-i18n="index.how.3.title">${T("index.how.3.title")}</h3><p data-i18n="index.how.3.body">${T("index.how.3.body")}</p></div>
        <div class="card"><div class="chip-row"><span class="chip chip-level">04</span></div><h3 data-i18n="index.how.4.title">${T("index.how.4.title")}</h3><p data-i18n="index.how.4.body">${T("index.how.4.body")}</p></div>
      </div>
    </div>
  </section>

  <section class="section" id="about">
    <div class="wrap">
      <div class="section-head">
        <h2 data-i18n="index.about.title">${T("index.about.title")}</h2>
        <p data-i18n="index.about.body">${T("index.about.body")}</p>
      </div>
      ${ctaBand({
        headingKey: "index.ctaTitle",
        bodyKey: "index.ctaBody",
        labelKey: "index.ctaLabel",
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
      (tier) => `          <li><span class="ico">${rankIcons[tier.icon] || ""}</span><span class="t"><span data-i18n-data="levelTest:${tier.id}:title">${esc(
        tier.title
      )}</span><span class="lv">${esc(tier.level)} · <span data-i18n-data="levelTest:${tier.id}:levelLabel">${esc(tier.levelLabel)}</span></span></span></li>`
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
        <span class="kicker"><span class="dot"></span><span data-i18n="lt.kicker">${T("lt.kicker")}</span></span>
        <h1 data-i18n-html="lt.heroTitle">${TH("lt.heroTitle")}</h1>
        <p class="lt-lede" data-i18n="lt.lede">${T("lt.lede")}</p>
        <p class="lt-beat" data-lt-beat hidden></p>
        <div class="lt-start">
          <button class="btn btn-lg" type="button" data-lt-start data-i18n="lt.start">${T("lt.start")}</button>
          <span class="lt-meta" data-i18n="lt.meta">${T("lt.meta")}</span>
        </div>
        <ul class="lt-ranks" aria-label="${T("lt.ranksLabel")}" ${tAttr("lt.ranksLabel")}>
${rankList}
        </ul>
        </div>
        <div class="lt-preview" aria-hidden="true">
          <span class="lt-preview-tag" data-i18n="lt.previewTag">${T("lt.previewTag")}</span>
          <div class="lt-mock">
            <div class="lt-mock-head">
              <span class="lt-mock-b">B</span>
              <span class="lt-mock-brand">BattleLingo <i>Learn</i></span>
              <span class="lt-mock-kicker" data-i18n="lt.mockKicker">${T("lt.mockKicker")}</span>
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
            <p class="lt-mock-rank" data-i18n-data="levelTest:breaker:title">${esc(levelTestData.tiers[2].title)}</p>
            <p class="lt-mock-ko" lang="ko" translate="no">${esc(levelTestData.tiers[2].ko)}</p>
            <span class="lt-mock-pill">${esc(levelTestData.tiers[2].level)} · <span data-i18n-data="levelTest:breaker:levelLabel">${esc(levelTestData.tiers[2].levelLabel)}</span></span>
            <p class="lt-mock-tag" data-i18n-data="levelTest:breaker:tagline">${esc(levelTestData.tiers[2].tagline)}</p>
            <div class="lt-mock-foot">
              <span data-i18n="lt.canvasStrong">${T("lt.canvasStrong")}</span><b data-i18n="lt.mockStrong">${T("lt.mockStrong")}</b>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="section lt-stage" data-lt-step="quiz" hidden>
      <div class="lt-narrow">
        <div class="lt-top">
          <span class="lt-count"><b data-lt-num>1</b> / ${ltQuestions.length}</span>
          <div class="lt-bar" role="progressbar" aria-label="${T("lt.progress")}" ${tAttr("lt.progress")} aria-valuemin="0" aria-valuemax="${ltQuestions.length}" aria-valuenow="1"><i data-lt-bar></i></div>
          <button class="lt-quit" type="button" data-lt-quit data-i18n="lt.restart">${T("lt.restart")}</button>
        </div>
        <div class="lt-panel">
          <div class="lt-qlevel">
            <span class="chip chip-level" data-lt-level>${esc(ltQuestions[0].level)}</span>
            <span class="chip" data-lt-topic>${esc(ltQuestions[0].topic)}</span>
          </div>
          <p class="lt-prompt" data-lt-prompt></p>
          <p class="lt-sentence" lang="ko" translate="no" data-lt-sentence></p>
          <div class="lt-opts" role="group" aria-label="${T("lt.choicesLabel")}" ${tAttr("lt.choicesLabel")} data-lt-opts></div>
          <p class="lt-fb" role="status" aria-live="polite" data-lt-feedback hidden></p>
          <div class="lt-after" data-lt-after hidden>
            <button class="btn" type="button" data-lt-next>${T("lt.next")}</button>
            <span class="lt-keyhint" data-i18n-html="lt.keyHint">${TH("lt.keyHint")}</span>
          </div>
        </div>
      </div>
    </section>

    <section data-lt-step="result" hidden>
      <div class="hero lt-hero lt-rank">
        <div class="lt-narrow">
          <span class="lt-eyebrow" data-i18n="lt.resultEyebrow">${T("lt.resultEyebrow")}</span>
          <span class="lt-badge" data-lt-rank-icon aria-hidden="true">${rankIcons[levelTestData.tiers[0].icon] || ""}</span>
          <h2 data-lt-title></h2>
          <p class="ko-name" lang="ko" translate="no" data-lt-koname></p>
          <div class="lt-facts">
            <span class="lt-scoreline"><b data-lt-score>0 / ${ltQuestions.length}</b><span data-i18n="lt.answersCorrect">${T("lt.answersCorrect")}</span></span>
            <span class="lt-lvl" data-lt-level-pill></span>
          </div>
          <p class="tagline" data-lt-tagline></p>
        </div>
      </div>

      <div class="section lt-body">
        <div class="lt-narrow">
          <div class="lt-cardbox">
            <h3 data-i18n="lt.cardTitle">${T("lt.cardTitle")}</h3>
            <p class="sub" data-i18n="lt.cardSub">${T("lt.cardSub")}</p>
            <div class="lt-canvas-wrap">
              <canvas id="lt-canvas" width="1080" height="1350" role="img" aria-label="Your BattleLingo Korean level result card"></canvas>
            </div>
            <div class="lt-share">
              <button class="btn" type="button" data-lt-download data-i18n="lt.download">${T("lt.download")}</button>
              <button class="btn btn-ghost" type="button" data-lt-copy data-i18n="lt.copyLink">${T("lt.copyLink")}</button>
              <button class="btn btn-ghost" type="button" data-lt-share hidden data-i18n="lt.share">${T("lt.share")}</button>
            </div>
            <p class="lt-note" data-lt-note data-i18n="lt.cardNote">${T("lt.cardNote")}</p>
            <noscript><p class="lt-note" data-i18n="lt.noscript">${T("lt.noscript")}</p></noscript>
          </div>

          <div class="lt-bd">
            <section>
              <h3 data-i18n="lt.strongAt">${T("lt.strongAt")}</h3>
              <ul class="strong" data-lt-strong></ul>
            </section>
            <section>
              <h3 data-i18n="lt.workOn">${T("lt.workOn")}</h3>
              <ul class="weak" data-lt-weak></ul>
            </section>
          </div>

          <a class="lt-cta" href="${esc(site.levelTestUrl)}" rel="noopener">
            <span data-i18n="lt.cta">${T("lt.cta")}</span><span class="arrow" aria-hidden="true">→</span>
          </a>

          <p class="lt-again"><button type="button" data-lt-retry data-i18n="lt.retry">${T("lt.retry")}</button><span aria-hidden="true">·</span><a href="${rel("/#lessons")}" data-i18n="lt.browseLessons" data-i18n-vars='{"n":${lessons.length}}'>${T("lt.browseLessons", { n: lessons.length })}</a></p>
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

const dailyFaq = [1, 2, 3, 4].map((n) => ({ qKey: `daily.faq.${n}.q`, aKey: `daily.faq.${n}.a`, q: uiString(`daily.faq.${n}.q`), a: uiString(`daily.faq.${n}.a`) }));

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

  // The "Read the full lesson" link is hidden until the answer is revealed in JS, but it
  // still gets today's real lesson path in the static HTML (never href="#").
  const todayKey = seoulToday();
  const dailyStartMs = Date.parse(`${dailyData.startDate}T00:00:00Z`);
  const todayMs = Date.parse(`${todayKey}T00:00:00Z`);
  const todayChallenge = Math.max(1, Math.floor((todayMs - dailyStartMs) / 86400000) + 1);
  const todayQuestion = dailyQuestions[(todayChallenge - 1) % dailyQuestions.length];
  const todayLesson = todayQuestion.lesson ? getLesson(todayQuestion.lesson) : lessons[0];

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
      <span class="kicker"><span class="dot"></span><span data-i18n="daily.kicker">${T("daily.kicker")}</span></span>
      <h1 data-i18n="daily.title">${T("daily.title")}</h1>
      <p class="lede" data-i18n="daily.lede">${T("daily.lede")}</p>
      <div class="hero-stats daily-stats">
        <div><strong data-daily-played>0</strong><span><i class="lg" data-i18n="daily.stat.playedLg">${T("daily.stat.playedLg")}</i><i class="sm" data-i18n="daily.stat.playedSm">${T("daily.stat.playedSm")}</i></span></div>
        <div><strong data-daily-streak>0</strong><span><i class="lg" data-i18n="daily.stat.streakLg">${T("daily.stat.streakLg")}</i><i class="sm" data-i18n="daily.stat.streakSm">${T("daily.stat.streakSm")}</i></span></div>
        <div><strong data-daily-best>0</strong><span><i class="lg" data-i18n="daily.stat.bestLg">${T("daily.stat.bestLg")}</i><i class="sm" data-i18n="daily.stat.bestSm">${T("daily.stat.bestSm")}</i></span></div>
        <div><strong data-daily-today>—</strong><span><i class="lg" data-i18n="daily.stat.today">${T("daily.stat.today")}</i><i class="sm" data-i18n="daily.stat.today">${T("daily.stat.today")}</i></span></div>
      </div>
    </div>
  </section>

  <section class="section daily-section">
    <div class="wrap">
      <div class="daily-shell">
        <div class="daily-card" data-daily>
          <div class="daily-card-head">
            <span class="daily-num"><span data-i18n="daily.challengeLabel">${T("daily.challengeLabel")}</span> <b data-daily-num>1</b></span>
            <span class="daily-date" data-daily-date></span>
          </div>

          <div class="daily-meta">
            <span class="chip chip-level" data-daily-level>Beginner</span>
            <span class="chip" data-daily-topic>Korean</span>
          </div>

          <div class="daily-timer" role="progressbar" aria-label="${T("daily.timerLabel")}" ${tAttr("daily.timerLabel")} aria-valuemin="0" aria-valuemax="15" aria-valuenow="15" data-daily-timer>
            <i data-daily-bar></i>
          </div>
          <p class="daily-clock"><span data-daily-clock>15.0</span><span data-i18n="daily.secondsLeft">${T("daily.secondsLeft")}</span></p>

          <p class="daily-prompt" data-daily-prompt></p>
          <p class="daily-sentence" lang="ko" translate="no" data-daily-sentence></p>

          <div class="daily-opts" role="group" aria-label="${T("daily.choicesLabel")}" ${tAttr("daily.choicesLabel")} data-daily-opts></div>

          <div class="daily-startbox" data-daily-startbox>
            <button class="btn daily-start" type="button" data-daily-start data-i18n="daily.start">${T("daily.start")}</button>
            <p class="daily-hint" data-i18n-html="daily.hint">${TH("daily.hint")}</p>
          </div>

          <p class="daily-feedback" role="status" aria-live="polite" data-daily-feedback></p>

          <div class="daily-explain" hidden data-daily-explain>
            <p class="daily-ko" lang="ko" translate="no" data-daily-ko></p>
            <p class="daily-ro" data-daily-ro></p>
            <p class="daily-en" data-daily-en></p>
            <p class="daily-why" data-daily-why></p>
            <a class="daily-lesson" href="${rel(lessonPath(todayLesson))}" hidden data-daily-lesson><span data-i18n="daily.readLesson">${T("daily.readLesson")}</span> <span aria-hidden="true">→</span></a>
          </div>
        </div>

        <div class="daily-result" hidden data-daily-result>
          <span class="daily-verdict" data-daily-verdict></span>
          <h2 class="daily-result-title" data-daily-result-title></h2>
          <p class="daily-result-sub" data-daily-result-sub></p>
          <div class="daily-result-stats">
            <div><strong data-daily-rtime>0.0s</strong><span data-i18n="daily.yourTime">${T("daily.yourTime")}</span></div>
            <div><strong data-daily-rstreak>0</strong><span data-i18n="daily.dayStreak">${T("daily.dayStreak")}</span></div>
            <div><strong data-daily-rnext>00:00:00</strong><span data-i18n="daily.nextChallenge">${T("daily.nextChallenge")}</span></div>
          </div>
          <pre class="daily-share-text" data-daily-sharetext></pre>
          <div class="daily-share-row">
            <button class="btn daily-copy" type="button" data-daily-copy data-i18n="daily.copy">${T("daily.copy")}</button>
            <button class="btn btn-ghost daily-native" type="button" data-daily-share hidden data-i18n="daily.shareNative">${T("daily.shareNative")}</button>
          </div>
          <p class="daily-share-note" data-i18n="daily.shareNote">${T("daily.shareNote")}</p>
          <a class="daily-cta" href="${esc(site.dailyUrl)}" rel="noopener"><span data-i18n="daily.cta">${T("daily.cta")}</span> <span aria-hidden="true">→</span></a>
        </div>

        <aside class="cta-band">
          <h2 data-i18n="daily.aside.title">${T("daily.aside.title")}</h2>
          <p data-i18n="daily.aside.body">${T("daily.aside.body")}</p>
          <a class="btn" href="${esc(site.dailyUrl)}" rel="noopener" data-i18n="daily.aside.cta">${T("daily.aside.cta")}</a>
        </aside>
      </div>
    </div>
  </section>

  <section class="section surface" id="how">
    <div class="wrap">
      <div class="section-head">
        <h2 data-i18n="daily.how.title">${T("daily.how.title")}</h2>
        <p data-i18n="daily.how.body">${T("daily.how.body")}</p>
      </div>
      <div class="cards">
        <div class="card"><div class="chip-row"><span class="chip chip-level">01</span></div><h3 data-i18n="daily.how.1.title">${T("daily.how.1.title")}</h3><p data-i18n="daily.how.1.body">${T("daily.how.1.body")}</p></div>
        <div class="card"><div class="chip-row"><span class="chip chip-level">02</span></div><h3 data-i18n="daily.how.2.title">${T("daily.how.2.title")}</h3><p data-i18n="daily.how.2.body">${T("daily.how.2.body")}</p></div>
        <div class="card"><div class="chip-row"><span class="chip chip-level">03</span></div><h3 data-i18n="daily.how.3.title">${T("daily.how.3.title")}</h3><p data-i18n="daily.how.3.body">${T("daily.how.3.body")}</p></div>
        <div class="card"><div class="chip-row"><span class="chip chip-level">04</span></div><h3 data-i18n="daily.how.4.title">${T("daily.how.4.title")}</h3><p data-i18n="daily.how.4.body">${T("daily.how.4.body")}</p></div>
      </div>
    </div>
  </section>

  <section class="section" id="faq">
    <div class="narrow">
      <div class="prose">
        <h2 data-i18n="daily.faq.title">${T("daily.faq.title")}</h2>
        <div class="faq">
${dailyFaq
  .map(
    (item) => `          <details>
            <summary data-i18n="${item.qKey}">${T(item.qKey)}</summary>
            <div class="answer" data-i18n="${item.aKey}">${T(item.aKey)}</div>
          </details>`
  )
  .join("\n")}
        </div>
        <p style="margin-top:30px"><a class="btn btn-ghost" href="${rel("/level-test/")}" data-i18n="daily.btnLevelTest">${T("daily.btnLevelTest")}</a> <a class="btn btn-ghost" href="${rel("/#lessons")}" data-i18n="daily.btnLessons">${T("daily.btnLessons")}</a></p>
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
<html lang="en" translate="no" data-lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="google" content="notranslate">
<title>Page not found | ${esc(site.name)}</title>
<meta name="robots" content="noindex">
<script>window.BLI18N_VARS=${i18nVarsJson()}</script>
<script src="${rel("/i18n.js")}?v=${I18N_V}" defer></script>
<link rel="stylesheet" href="${rel("/styles.css")}?v=${STYLE_V}">
</head>
<body>
${header()}
<main id="main">
  <div class="narrow" style="padding:80px 0 60px">
    <span class="eyebrow">404</span>
    <h1 data-i18n="index.notFound.title" style="font-size:clamp(1.8rem,4vw,2.6rem);letter-spacing:-.03em;margin:8px 0 14px">${T("index.notFound.title")}</h1>
    <p style="color:var(--muted);max-width:52ch" data-i18n="index.notFound.body">${T("index.notFound.body")}</p>
    <p style="margin-top:26px"><a class="btn" href="${rel("/")}" data-i18n="index.notFound.cta">${T("index.notFound.cta")}</a></p>
  </div>
</main>
${footer()}
`;
}

/* ------------------------------------------------------------ landing pages */
// Four localized entrances (/ja/, /vi/, /id/, /zh/) for search visitors from Japan, Vietnam,
// Indonesia and China. Each one is a single static page in its own language, light and
// mobile-first, with hreflang alternates and buttons straight into the game app (battlelingo-app).

const LANDING_ORDER = landingData.order;
const LANDING_SKIP = { ja: "本文へスキップ", vi: "Chuyển đến nội dung", id: "Lewati ke konten", zh: "跳到正文内容" };

function landingAlternates() {
  return [
    ...LANDING_ORDER.map((code) => ({ hreflang: landingData.pages[code].hreflang, href: abs(`/${code}/`) })),
    { hreflang: "en", href: abs("/") },
    { hreflang: "x-default", href: abs("/") },
  ];
}

/** Link into the game app with the same UTM naming the rest of the site uses. */
function appLink(page, content, escape = false) {
  const url = new URL(escape ? landingData.escapeUrl : landingData.appUrl);
  url.searchParams.set("utm_source", "seo_learn");
  url.searchParams.set("utm_medium", "organic");
  url.searchParams.set("utm_campaign", `multilang_${page.code}`);
  url.searchParams.set("utm_content", content);
  return url.toString();
}

function landingMark(suffix) {
  return markSvg.replace('class="brand-mark"', 'class="lp-mark"').replace(/bg/g, `bg${suffix}`);
}

function renderLanding(page) {
  const canonical = abs(`/${page.code}/`);
  const alternates = landingAlternates();
  const ogImage = abs("/og.png");
  const appRoot = appLink(page, "play", false);
  const appEscape = appLink(page, "escape", true);

  const langLinks = [
    ...LANDING_ORDER.map((code) => {
      const p = landingData.pages[code];
      const current = code === page.code ? ' aria-current="page"' : "";
      return `<a href="${rel(`/${code}/`)}" lang="${esc(p.htmlLang)}" hreflang="${esc(p.hreflang)}"${current}>${esc(p.label)}</a>`;
    }),
    `<a href="${rel("/")}" lang="en" hreflang="en">English</a>`,
  ].join("\n        ");

  const structured = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Organization", "@id": `${site.mainSite}/#organization`, name: "BattleLingo", url: site.mainSite },
      {
        "@type": "WebSite",
        "@id": `${abs("/")}#website`,
        name: "BattleLingo",
        url: abs("/"),
        inLanguage: ["en", ...LANDING_ORDER.map((code) => landingData.pages[code].htmlLang)],
      },
      {
        "@type": "WebPage",
        "@id": `${canonical}#webpage`,
        url: canonical,
        name: page.title,
        description: page.description,
        inLanguage: page.htmlLang,
        isPartOf: { "@id": `${abs("/")}#website` },
        about: { "@id": `${landingData.appUrl}#app` },
        primaryImageOfPage: ogImage,
        breadcrumb: { "@id": `${canonical}#breadcrumb` },
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${landingData.appUrl}#app`,
        name: "BattleLingo",
        url: landingData.appUrl,
        applicationCategory: "GameApplication",
        operatingSystem: "Web browser",
        inLanguage: page.htmlLang,
        isAccessibleForFree: true,
        description: page.description,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        publisher: { "@id": `${site.mainSite}/#organization` },
      },
      {
        "@type": "FAQPage",
        "@id": `${canonical}#faq`,
        inLanguage: page.htmlLang,
        mainEntity: page.faq.items.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: { "@type": "Answer", text: item.a },
        })),
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${canonical}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "BattleLingo Learn", item: abs("/") },
          { "@type": "ListItem", position: 2, name: page.title, item: canonical },
        ],
      },
    ],
  };

  const quizOptions = page.hero.quiz.options
    .map(
      (opt, i) =>
        `<li${i === page.hero.quiz.answer ? ' class="is-right"' : ""}><span class="key" aria-hidden="true">${"ABCD"[i]}</span>${esc(opt)}</li>`
    )
    .join("\n          ");

  const featureCards = page.features.items
    .map(
      (item) => `<article class="lp-card">
        <span class="lp-icon" aria-hidden="true">${esc(item.icon)}</span>
        <h3>${esc(item.title)}</h3>
        <p>${esc(item.body)}</p>
      </article>`
    )
    .join("\n      ");

  const steps = page.steps.items
    .map(
      (item, i) => `<li class="lp-step">
        <span class="num" aria-hidden="true">${i + 1}</span>
        <h3>${esc(item.title)}</h3>
        <p>${esc(item.body)}</p>
      </li>`
    )
    .join("\n      ");

  const faqItems = page.faq.items
    .map(
      (item) => `<details>
        <summary>${esc(item.q)}</summary>
        <div class="answer">${esc(item.a)}</div>
      </details>`
    )
    .join("\n      ");

  const alternativeLocales = [
    ...LANDING_ORDER.filter((code) => code !== page.code).map((code) => landingData.pages[code].ogLocale),
    "en_US",
  ];

  return `<!doctype html>
<html lang="${esc(page.htmlLang)}" translate="no" data-lang="${esc(page.code)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="google" content="notranslate">
<title>${esc(page.title)}</title>
<meta name="description" content="${esc(page.description)}">
<meta name="keywords" content="${esc(page.keywords)}">
<link rel="canonical" href="${esc(canonical)}">
${alternates.map((alt) => `<link rel="alternate" hreflang="${esc(alt.hreflang)}" href="${esc(alt.href)}">`).join("\n")}
<meta name="robots" content="index, follow, max-image-preview:large">
<meta name="theme-color" content="#2b4bff">
<meta property="og:type" content="website">
<meta property="og:site_name" content="BattleLingo">
<meta property="og:title" content="${esc(page.title)}">
<meta property="og:description" content="${esc(page.description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(ogImage)}">
<meta property="og:image:alt" content="${esc(page.title)}">
<meta property="og:locale" content="${esc(page.ogLocale)}">
${alternativeLocales.map((locale) => `<meta property="og:locale:alternate" content="${esc(locale)}">`).join("\n")}
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(page.title)}">
<meta name="twitter:description" content="${esc(page.description)}">
<meta name="twitter:image" content="${esc(ogImage)}">
<link rel="icon" href="${rel("/favicon.svg")}" type="image/svg+xml">
<link rel="stylesheet" href="${rel("/landing.css")}?v=${LANDING_STYLE_V}">
${jsonLd(structured)}
</head>
<body>
<a class="lp-skip" href="#main">${esc(LANDING_SKIP[page.code] || "Skip to content")}</a>
<header class="lp-head">
  <div class="lp-wrap lp-bar">
    <a class="lp-brand" href="${rel(`/${page.code}/`)}" aria-label="BattleLingo">
      ${landingMark("H")}
      <span>BattleLingo</span>
    </a>
    <nav class="lp-lang" aria-label="${esc(page.nav.langAria)}">
        ${langLinks}
    </nav>
    <a class="lp-btn lp-btn-primary lp-btn-sm" href="${esc(appRoot)}" rel="noopener" data-cta="header_play">${esc(page.nav.play)}</a>
  </div>
</header>
<main id="main">
  <section class="lp-hero">
    <div class="lp-wrap lp-hero-grid">
      <div>
        <span class="lp-kicker">${esc(page.hero.kicker)}</span>
        <h1>${page.hero.h1Html}</h1>
        <p class="lp-lede">${esc(page.hero.lede)}</p>
        <div class="lp-actions">
          <a class="lp-btn lp-btn-primary lp-btn-lg" href="${esc(appRoot)}" rel="noopener" data-cta="hero_play">${esc(page.hero.primary)}</a>
          <a class="lp-btn lp-btn-ghost lp-btn-lg" href="${esc(appEscape)}" rel="noopener" data-cta="hero_escape">${esc(page.hero.secondary)}</a>
        </div>
        <p class="lp-note">${esc(page.hero.note)}</p>
        <ul class="lp-badges">
          ${page.hero.badges.map((badge) => `<li>${esc(badge)}</li>`).join("\n          ")}
        </ul>
      </div>
      <aside class="lp-quiz" aria-hidden="true">
        <div class="lp-quiz-top"><span class="lp-quiz-tag">${esc(page.hero.quiz.kicker)}</span><span class="lp-quiz-time">${esc(page.hero.quiz.time)}</span></div>
        <p class="lp-quiz-q">${esc(page.hero.quiz.question)}</p>
        <ol class="lp-quiz-opts">
          ${quizOptions}
        </ol>
        <p class="lp-quiz-foot">${esc(page.hero.quiz.foot)}</p>
      </aside>
    </div>
  </section>

  <section class="lp-section" id="features">
    <div class="lp-wrap">
      <span class="lp-eyebrow">${esc(page.features.eyebrow)}</span>
      <h2>${esc(page.features.title)}</h2>
      <p class="lp-sub">${esc(page.features.sub)}</p>
      <div class="lp-grid">
      ${featureCards}
      </div>
      <div class="lp-strip">
        <div class="lp-strip-copy">
          <span class="lp-eyebrow">${esc(page.topik.eyebrow)}</span>
          <h3>${esc(page.topik.title)}</h3>
          <p>${esc(page.topik.body)}</p>
        </div>
        <ul class="lp-strip-badges">
          ${page.topik.badges.map((badge) => `<li>${esc(badge)}</li>`).join("\n          ")}
        </ul>
      </div>
    </div>
  </section>

  <section class="lp-section lp-escape" id="escape">
    <div class="lp-wrap lp-escape-grid">
      <div>
        <span class="lp-eyebrow">${esc(page.escape.eyebrow)}</span>
        <h2>${esc(page.escape.title)}</h2>
        <p class="lp-body">${esc(page.escape.body)}</p>
        <a class="lp-btn lp-btn-primary lp-btn-lg" href="${esc(appEscape)}" rel="noopener" data-cta="escape_section">${esc(page.escape.cta)}</a>
      </div>
      <ul class="lp-bullets">
        ${page.escape.bullets.map((bullet) => `<li>${esc(bullet)}</li>`).join("\n        ")}
      </ul>
    </div>
  </section>

  <section class="lp-section soft" id="how">
    <div class="lp-wrap">
      <span class="lp-eyebrow">${esc(page.steps.eyebrow)}</span>
      <h2>${esc(page.steps.title)}</h2>
      <ol class="lp-steps">
      ${steps}
      </ol>
    </div>
  </section>

  <section class="lp-section" id="faq">
    <div class="lp-wrap-sm">
      <span class="lp-eyebrow">${esc(page.faq.eyebrow)}</span>
      <h2>${esc(page.faq.title)}</h2>
      <div class="lp-faq">
      ${faqItems}
      </div>
    </div>
  </section>

  <section class="lp-cta">
    <div class="lp-wrap">
      <div class="lp-cta-inner">
        <div>
          <h2>${esc(page.ctaBand.title)}</h2>
          <p>${esc(page.ctaBand.body)}</p>
        </div>
        <div class="lp-cta-actions">
          <a class="lp-btn lp-btn-white lp-btn-lg" href="${esc(appLink(page, "cta_play", false))}" rel="noopener" data-cta="cta_play">${esc(page.ctaBand.primary)}</a>
          <a class="lp-btn lp-btn-outline-white lp-btn-lg" href="${esc(appLink(page, "cta_escape", true))}" rel="noopener" data-cta="cta_escape">${esc(page.ctaBand.secondary)}</a>
        </div>
      </div>
    </div>
  </section>
</main>
<footer class="lp-foot">
  <div class="lp-wrap">
    <div class="lp-foot-grid">
      <div>
        <a class="lp-foot-brand" href="${rel(`/${page.code}/`)}">${landingMark("F")}<span>BattleLingo</span></a>
        <p>${esc(page.footer.tagline)}</p>
      </div>
      <nav aria-label="Footer">
        <a href="${rel("/")}">${esc(page.footer.learn)}</a>
        <a href="${esc(appLink(page, "footer_app", false))}" rel="noopener">${esc(page.footer.app)}</a>
        <a href="${esc(appLink(page, "footer_escape", true))}" rel="noopener">${esc(page.footer.escape)}</a>
        <a href="${esc(site.mainSite)}" rel="noopener">${esc(page.footer.mainSite)}</a>
      </nav>
    </div>
    <p class="lp-legal">${esc(page.footer.legal.replace("{date}", landingData.updated || site.updated))}</p>
  </div>
</footer>
</body>
</html>
`;
}

function renderSitemap({ quizDates = [], columnDates = [] } = {}) {
  const today = seoulToday();
  const lastmod = (date) => (date > today ? today : date);
  const landingLastmod = landingData.updated || site.updated;
  const landingUrls = LANDING_ORDER.map((code) => {
    const loc = abs(`/${code}/`);
    const links = landingAlternates()
      .map((alt) => `<xhtml:link rel="alternate" hreflang="${esc(alt.hreflang)}" href="${esc(alt.href)}"/>`)
      .join("");
    return `<url><loc>${loc}</loc><lastmod>${landingLastmod}</lastmod><changefreq>monthly</changefreq><priority>0.9</priority>${links}</url>`;
  });
  const urls = [
    `<url><loc>${abs("/")}</loc><lastmod>${site.updated}</lastmod><changefreq>weekly</changefreq><priority>1.0</priority></url>`,
    ...landingUrls,
    `<url><loc>${abs("/daily/")}</loc><lastmod>${site.updated}</lastmod><changefreq>daily</changefreq><priority>0.9</priority></url>`,
    `<url><loc>${abs("/level-test/")}</loc><lastmod>${site.updated}</lastmod><changefreq>monthly</changefreq><priority>0.9</priority></url>`,
    `<url><loc>${abs("/webzine/battlelingo/")}</loc><lastmod>${site.updated}</lastmod><changefreq>monthly</changefreq><priority>0.7</priority></url>`,
    ...lessons.map(
      (lesson) =>
        `<url><loc>${abs(lessonPath(lesson))}</loc><lastmod>${site.updated}</lastmod><changefreq>monthly</changefreq><priority>0.8</priority></url>`
    ),
    // daily quiz pages (one per date, generated by scripts/generate-daily-quiz.mjs)
    `<url><loc>${abs("/daily/archive/")}</loc><lastmod>${today}</lastmod><changefreq>daily</changefreq><priority>0.8</priority></url>`,
    ...quizDates.map(
      (date) =>
        `<url><loc>${abs(`/daily/${date}.html`)}</loc><lastmod>${lastmod(date)}</lastmod><changefreq>monthly</changefreq><priority>0.7</priority></url>`
    ),
    // academy columns (one per date, generated by scripts/generate-academy-columns.mjs)
    `<url><loc>${abs("/academy/columns/")}</loc><lastmod>${today}</lastmod><changefreq>daily</changefreq><priority>0.8</priority></url>`,
    ...columnDates.map(
      (date) =>
        `<url><loc>${abs(`/academy/${date}.html`)}</loc><lastmod>${lastmod(date)}</lastmod><changefreq>monthly</changefreq><priority>0.8</priority></url>`
    ),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join("\n")}
</urlset>
`;
}

const robots = `User-agent: *
Allow: /

User-agent: Yeti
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
// Localized landing pages: /ja/, /vi/, /id/, /zh/
for (const code of LANDING_ORDER) {
  const dir = path.join(DIST, code);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, "index.html"), renderLanding(landingData.pages[code]));
}

/* ---------------------------------------------------------------- generated SEO pages */
// content/ holds pages written by the two daily generators (one quiz + one academy
// column per date). They are copied as-is so a rebuild never alters a published page,
// and the two hub pages are regenerated here so they always list what is on disk.
const dailySeoDir = path.join(ROOT, "content", "daily");
const academySeoDir = path.join(ROOT, "content", "academy");
if (existsSync(dailySeoDir)) await cp(dailySeoDir, path.join(DIST, "daily"), { recursive: true, force: true });
if (existsSync(academySeoDir)) await cp(academySeoDir, path.join(DIST, "academy"), { recursive: true, force: true });

const quizDates = existsSync(dailySeoDir) ? await readQuizDates() : [];
if (quizDates.length) {
  await mkdir(path.join(DIST, "daily", "archive"), { recursive: true });
  await writeFile(path.join(DIST, "daily", "archive", "index.html"), renderQuizArchive(quizDates));
}
const columnDates = existsSync(academySeoDir) ? await readColumnDates() : [];
if (columnDates.length) {
  await mkdir(path.join(DIST, "academy", "columns"), { recursive: true });
  await writeFile(path.join(DIST, "academy", "columns", "index.html"), renderColumnArchive(columnDates));
}

await writeFile(path.join(DIST, "sitemap.xml"), renderSitemap({ quizDates, columnDates }));
await writeFile(path.join(DIST, "robots.txt"), robots);
await writeFile(path.join(DIST, "404.html"), render404());
await writeFile(path.join(DIST, ".nojekyll"), "");
await writeFile(path.join(DIST, "i18n.js"), i18nBundle);

// assets
const publicDir = path.join(ROOT, "public");
for (const file of ["styles.css", "app.js", "favicon.svg", "og.png", "level-test.css", "level-test.js", "daily.css", "daily.js", "landing.css", "google13864eac9ac9738f.html"]) {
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

// nachimpan — 나침반(성격·행동 진단 앱). 자체 CSS/JS/언어 데이터를 쓰는 폴더라 그대로 복사한다.
// 예전에는 gh-pages 브랜치에만 올라가 있어서 다음 publish(이 빌드)가 덮어쓰며 사라졌다 → 이제 빌드에 포함.
const nachimpanDir = path.join(publicDir, "nachimpan");
if (existsSync(nachimpanDir)) {
  await cp(nachimpanDir, path.join(DIST, "nachimpan"), { recursive: true });
}

// compass — 나침반의 영어 주소. /compass/ 로 들어와도 /nachimpan/ 으로 바로 보낸다.
const compassDir = path.join(publicDir, "compass");
if (existsSync(compassDir)) {
  await cp(compassDir, path.join(DIST, "compass"), { recursive: true });
}

// dokdo-3d — 3D 독도 어드벤처 프로토타입(Three.js, 자체 완결형 폴더). 그대로 복사한다.
const dokdoDir = path.join(publicDir, "dokdo-3d");
if (existsSync(dokdoDir)) {
  await cp(dokdoDir, path.join(DIST, "dokdo-3d"), { recursive: true });
}

const pages = lessons.length + 4;
console.log(`Built ${pages} pages (1 index, 1 daily challenge, 1 level test, ${lessons.length} lessons, 1 404) + ${LANDING_ORDER.length} landing pages (${LANDING_ORDER.map((c) => `/${c}/`).join(", ")}) into dist/`);
console.log(`  academy: ${existsSync(academyDir) ? "dist/academy/ (school + admin)" : "skipped"}`);
console.log(`  webzine: ${existsSync(webzineDir) ? "dist/webzine/battlelingo/" : "skipped"}`);
console.log(`  nachimpan: ${existsSync(nachimpanDir) ? "dist/nachimpan/ + dist/compass/" : "skipped"}`);
console.log(`  dokdo-3d: ${existsSync(dokdoDir) ? "dist/dokdo-3d/" : "skipped"}`);
console.log(`  daily SEO: ${quizDates.length} quiz pages (dist/daily/) + ${columnDates.length} academy columns (dist/academy/)`);
console.log(`  base path: ${BASE || "(root)"}`);
console.log(`  canonical: ${abs("/")}`);
