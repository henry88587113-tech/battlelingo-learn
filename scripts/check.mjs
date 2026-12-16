/**
 * Post-build checks for dist/. Fails loudly on anything that would hurt SEO,
 * accessibility or the quiz, so a bad build never reaches GitHub Pages.
 *
 * Usage: node scripts/check.mjs
 */
import { readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST = path.join(ROOT, "dist");

const site = JSON.parse(await readFile(path.join(ROOT, "data/site.json"), "utf8"));
const { lessons } = JSON.parse(await readFile(path.join(ROOT, "data/lessons.json"), "utf8"));
const base = site.basePath || "";

const problems = [];
const fail = (msg) => problems.push(msg);

const exists = async (p) => {
  try {
    return (await stat(p)).isFile();
  } catch {
    return false;
  }
};

const count = (haystack, needle) => haystack.split(needle).length - 1;

function textOf(html, tag) {
  const m = html.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "i"));
  return m ? m[1].replace(/<[^>]+>/g, "").trim() : "";
}

async function checkPage(file, { expectH1, expectQuiz }) {
  const html = await readFile(file, "utf8");
  const label = path.relative(DIST, file);

  if (count(html, "<title>") !== 1) fail(`${label}: expected exactly one <title>`);
  if (count(html, "<h1") !== 1) fail(`${label}: expected exactly one <h1>, found ${count(html, "<h1")}`);
  if (!html.includes('rel="canonical"')) fail(`${label}: missing canonical`);
  if (!html.includes('property="og:title"')) fail(`${label}: missing og:title`);
  if (!html.includes('property="og:image"')) fail(`${label}: missing og:image`);
  if (!html.includes('name="viewport"')) fail(`${label}: missing viewport meta`);

  const description = (html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || "";
  if (!description) fail(`${label}: missing meta description`);
  if (description.length > 160) fail(`${label}: meta description is ${description.length} chars (max 160)`);

  const title = textOf(html, "title");
  if (title.length > 70) fail(`${label}: <title> is ${title.length} chars (aim for <= 70)`);

  if (expectH1 && !html.includes(expectH1)) fail(`${label}: h1 text mismatch`);

  const ctaNeedle = site.ctaUrl.replace(/&/g, "&amp;");
  if (!html.includes(ctaNeedle)) fail(`${label}: CTA link to battlelingo.com/q missing`);

  // JSON-LD parses and carries a type
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  if (!blocks.length) fail(`${label}: no JSON-LD`);
  for (const [, body] of blocks) {
    let data;
    try {
      data = JSON.parse(body);
    } catch (error) {
      fail(`${label}: invalid JSON-LD (${error.message})`);
      continue;
    }
    const graph = data["@graph"] || [data];
    if (!graph.some((node) => node["@type"])) fail(`${label}: JSON-LD node without @type`);
  }

  // internal links resolve
  const hrefs = [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
  for (const href of hrefs) {
    if (!href.startsWith("/")) continue;
    const hashless = href.split("#")[0].split("?")[0] || "/";
    if (!hashless.startsWith(base)) {
      fail(`${label}: internal link outside base path: ${href}`);
      continue;
    }
    const relPath = hashless.slice(base.length) || "/";
    const target = relPath.endsWith("/")
      ? path.join(DIST, relPath, "index.html")
      : path.join(DIST, relPath);
    if (!(await exists(target))) fail(`${label}: broken internal link ${href}`);
  }

  // asset references resolve
  const srcs = [...html.matchAll(/(?:src|href)="(\/[^"?]*\.(?:css|js|svg|png))[^"]*"/g)].map((m) => m[1]);
  for (const src of srcs) {
    const target = path.join(DIST, src.slice(base.length));
    if (!(await exists(target))) fail(`${label}: missing asset ${src}`);
  }

  if (expectQuiz) {
    if (!html.includes("data-quiz")) fail(`${label}: quiz block missing`);
    if (!html.includes('aria-live="polite"')) fail(`${label}: quiz feedback lacks aria-live`);
    const opts = count(html, 'class="opt"');
    if (opts < 3) fail(`${label}: quiz has ${opts} options`);
    if (count(html, 'data-correct="true"') !== 1) fail(`${label}: quiz must have exactly one correct option`);
  }

  if (html.includes("undefined") || html.includes("[object Object]")) fail(`${label}: template leaked "undefined"`);
}

// index
await checkPage(path.join(DIST, "index.html"), { expectQuiz: false });

/* ---------------------------------------------------------------- landing pages */
// Four localized entrances (/ja/, /vi/, /id/, /zh/) that send search visitors into the game app.
const landingData = JSON.parse(await readFile(path.join(ROOT, "data/landing.json"), "utf8"));
const landingCodes = landingData.order || [];
if (landingCodes.join(",") !== "ja,vi,id,zh") fail(`landing: unexpected language order "${landingCodes.join(",")}"`);
const expectedAlternates = [
  ...landingCodes.map((code) => ({ hreflang: landingData.pages[code].hreflang, href: `${site.baseUrl}/${code}/` })),
  { hreflang: "en", href: `${site.baseUrl}/` },
  { hreflang: "x-default", href: `${site.baseUrl}/` },
];
for (const code of landingCodes) {
  const page = landingData.pages[code];
  const file = path.join(DIST, code, "index.html");
  const label = `${code}/index.html`;
  if (!(await exists(file))) {
    fail(`missing landing page ${label}`);
    continue;
  }
  const html = await readFile(file, "utf8");

  if (!html.includes(`<html lang="${page.htmlLang}"`)) fail(`${label}: <html lang> is not ${page.htmlLang}`);
  if (!/<html[^>]*translate="no"/.test(html)) fail(`${label}: <html> does not disable auto-translation`);
  if (!html.includes('name="google" content="notranslate"')) fail(`${label}: missing the notranslate meta`);
  if (count(html, "<title>") !== 1) fail(`${label}: expected exactly one <title>`);
  if (textOf(html, "title") !== page.title) fail(`${label}: <title> does not match data/landing.json`);
  if (textOf(html, "title").length > 70) fail(`${label}: <title> is longer than 70 chars`);
  if (count(html, "<h1") !== 1) fail(`${label}: expected exactly one <h1>, found ${count(html, "<h1")}`);
  if (!html.includes('name="viewport"')) fail(`${label}: missing viewport meta`);
  if (!html.includes(`rel="canonical" href="${site.baseUrl}/${code}/"`)) fail(`${label}: canonical does not point at this page`);
  if (!html.includes('property="og:title"')) fail(`${label}: missing og:title`);
  if (!html.includes('property="og:description"')) fail(`${label}: missing og:description`);
  if (!html.includes('property="og:image"')) fail(`${label}: missing og:image`);
  if (!html.includes(`property="og:url" content="${site.baseUrl}/${code}/"`)) fail(`${label}: og:url does not point at this page`);
  if (!html.includes(`property="og:locale" content="${page.ogLocale}"`)) fail(`${label}: og:locale is not ${page.ogLocale}`);
  if (!html.includes('name="twitter:card"')) fail(`${label}: missing twitter card`);

  const description = (html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || "";
  if (!description) fail(`${label}: missing meta description`);
  if (description.length > 160) fail(`${label}: meta description is ${description.length} chars (max 160)`);

  for (const alt of expectedAlternates) {
    if (!html.includes(`<link rel="alternate" hreflang="${alt.hreflang}" href="${alt.href}">`))
      fail(`${label}: missing hreflang ${alt.hreflang} -> ${alt.href}`);
  }

  // JSON-LD parses and carries the expected types
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  if (!blocks.length) fail(`${label}: no JSON-LD`);
  let types = new Set();
  for (const [, body] of blocks) {
    let data;
    try {
      data = JSON.parse(body);
    } catch (error) {
      fail(`${label}: invalid JSON-LD (${error.message})`);
      continue;
    }
    const graph = data["@graph"] || [data];
    for (const node of graph) {
      if (!node["@type"]) fail(`${label}: JSON-LD node without @type`);
      else types.add(node["@type"]);
    }
    const webPage = graph.find((node) => node["@type"] === "WebPage");
    if (webPage && webPage.inLanguage !== page.htmlLang) fail(`${label}: JSON-LD inLanguage is not ${page.htmlLang}`);
    const faq = graph.find((node) => node["@type"] === "FAQPage");
    if (faq && (faq.mainEntity || []).length !== page.faq.items.length)
      fail(`${label}: FAQ JSON-LD has ${(faq.mainEntity || []).length} questions, expected ${page.faq.items.length}`);
  }
  for (const want of ["WebPage", "SoftwareApplication", "FAQPage", "BreadcrumbList"]) {
    if (!types.has(want)) fail(`${label}: JSON-LD has no ${want}`);
  }

  // call-to-action buttons reach the game app (root and escape) with campaign tracking
  for (const [cta, target] of [
    ["hero_play", landingData.appUrl],
    ["hero_escape", landingData.escapeUrl],
    ["escape_section", landingData.escapeUrl],
  ]) {
    const re = new RegExp(`<a[^>]*href="${target.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\?[^"]*"[^>]*data-cta="${cta}"`);
    if (!re.test(html)) fail(`${label}: missing ${cta} button to ${target}`);
  }
  if (!html.includes("utm_source=seo_learn")) fail(`${label}: app links carry no utm_source=seo_learn`);
  if (!html.includes(`utm_campaign=multilang_${code}`)) fail(`${label}: app links carry no multilang_${code} campaign`);

  // internal links and assets resolve
  for (const [, href] of html.matchAll(/href="([^"]+)"/g)) {
    if (!href.startsWith("/")) continue;
    const hashless = href.split("#")[0].split("?")[0] || "/";
    if (!hashless.startsWith(base)) {
      fail(`${label}: internal link outside base path: ${href}`);
      continue;
    }
    const relPath = hashless.slice(base.length) || "/";
    const target = relPath.endsWith("/") ? path.join(DIST, relPath, "index.html") : path.join(DIST, relPath);
    if (!(await exists(target))) fail(`${label}: broken internal link ${href}`);
  }
  for (const [, src] of html.matchAll(/(?:src|href)="(\/[^"?]*\.(?:css|js|svg|png))[^"]*"/g)) {
    const target = path.join(DIST, src.slice(base.length));
    if (!(await exists(target))) fail(`${label}: missing asset ${src}`);
  }

  if (html.includes("undefined") || html.includes("[object Object]")) fail(`${label}: template leaked "undefined"`);
  for (const leftover of ["{date}", "{n}"]) {
    if (html.includes(leftover)) fail(`${label}: placeholder ${leftover} was rendered as text`);
  }
  // The only Hangul allowed on a localized landing page is the Korean quiz word.
  const strayHangul = html.replace(/감사합니다/g, "").match(/[\uac00-\ud7af]/g);
  if (strayHangul) fail(`${label}: stray Korean text in ${code} copy (${strayHangul.length} chars)`);
}
// the English home page should advertise the localized pages too (footer links + hreflang)
{
  const home = await readFile(path.join(DIST, "index.html"), "utf8");
  for (const code of landingCodes) {
    if (!home.includes(`href="${base}/${code}/"`)) fail(`index: no link to /${code}/`);
    if (!home.includes(`hreflang="${landingData.pages[code].hreflang}" href="${site.baseUrl}/${code}/"`))
      fail(`index: missing hreflang ${code}`);
  }
}

// level test
const ltFile = path.join(DIST, "level-test", "index.html");
if (!(await exists(ltFile))) {
  fail("missing level-test page");
} else {
  await checkPage(ltFile, { expectQuiz: false });
  const html = await readFile(ltFile, "utf8");
  if (!html.includes('id="lt-canvas"')) fail("level-test: result canvas missing");
  if (!html.includes('data-lt-download')) fail("level-test: download image button missing");
  if (!html.includes('data-lt-copy')) fail("level-test: copy share link button missing");
  if (!html.includes('data-lt-start')) fail("level-test: start button missing");
  if (!html.includes('data-lt-share')) fail("level-test: share button missing");
  if (!html.includes(site.levelTestUrl.replace(/&/g, "&amp;"))) fail("level-test: CTA with the level_test campaign is missing");
  if (html.indexOf('href="/level-test/"') === -1 && html.indexOf(`href="${base}/level-test/"`) === -1)
    fail("level-test: page is not linked from the header");

  const payloadMatch = html.match(/<script type="application\/json" id="lt-data">([\s\S]*?)<\/script>/);
  if (!payloadMatch) {
    fail("level-test: quiz data payload missing");
  } else {
    let payload;
    try {
      payload = JSON.parse(payloadMatch[1]);
    } catch (error) {
      fail(`level-test: quiz data is not valid JSON (${error.message})`);
    }
    if (payload) {
      if (!Array.isArray(payload.questions) || payload.questions.length !== 5)
        fail(`level-test: expected 5 questions, found ${payload.questions ? payload.questions.length : 0}`);
      for (const question of payload.questions || []) {
        if (!question.choices || question.choices.length < 3) fail(`level-test: ${question.id} has too few choices`);
        if ((question.choices || []).filter((choice) => choice.correct).length !== 1)
          fail(`level-test: ${question.id} must have exactly one correct choice`);
        if (!question.explain) fail(`level-test: ${question.id} has no answer note`);
        if (!question.lesson || !lessons.some((lesson) => lesson.slug === question.lesson.slug))
          fail(`level-test: ${question.id} points at a missing lesson`);
      }
      const tiers = payload.tiers || [];
      if (tiers.length < 4) fail(`level-test: expected at least 4 ranks, found ${tiers.length}`);
      for (let score = 0; score <= 5; score += 1) {
        if (!tiers.some((tier) => score >= tier.min && score <= tier.max))
          fail(`level-test: no rank covers a score of ${score}/5`);
      }
      for (const tier of tiers) {
        if (!tier.title || !tier.ko || !tier.share) fail("level-test: a rank is missing its title, Korean name or share line");
        if (!payload.icons || !payload.icons[tier.icon]) fail(`level-test: no icon for rank "${tier.title}"`);
      }
    }
  }
}

// daily challenge
const dailyFile = path.join(DIST, "daily", "index.html");
if (!(await exists(dailyFile))) {
  fail("missing daily challenge page");
} else {
  await checkPage(dailyFile, { expectQuiz: false });
  const html = await readFile(dailyFile, "utf8");
  if (!html.includes("data-daily")) fail("daily: challenge card missing");
  if (!html.includes("data-daily-timer")) fail("daily: countdown bar missing");
  if (!html.includes("data-daily-start")) fail("daily: start button missing");
  if (!html.includes("data-daily-copy")) fail("daily: copy share result button missing");
  if (!html.includes('aria-live="polite"')) fail("daily: feedback lacks aria-live");
  if (!html.includes(site.dailyUrl.replace(/&/g, "&amp;"))) fail("daily: CTA with the daily_challenge campaign is missing");
  if (html.indexOf(`href="${base}/daily/"`) === -1) fail("daily: page is not linked from the header");

  const payloadMatch = html.match(/<script type="application\/json" id="daily-data">([\s\S]*?)<\/script>/);
  if (!payloadMatch) {
    fail("daily: question payload missing");
  } else {
    let payload;
    try {
      payload = JSON.parse(payloadMatch[1]);
    } catch (error) {
      fail(`daily: question payload is not valid JSON (${error.message})`);
    }
    if (payload) {
      const questions = payload.questions || [];
      if (questions.length < 30) fail(`daily: only ${questions.length} questions in the pool (need 30+)`);
      const ids = new Set();
      if (!payload.startDate || !/^\d{4}-\d{2}-\d{2}$/.test(payload.startDate)) fail("daily: startDate is missing or malformed");
      if (!payload.shareUrl || !payload.shareUrl.endsWith("/daily/")) fail("daily: shareUrl is not the daily URL");
      for (const question of questions) {
        if (!question.id) fail("daily: a question has no id");
        if (ids.has(question.id)) fail(`daily: duplicate question id ${question.id}`);
        ids.add(question.id);
        if (!Array.isArray(question.choices) || question.choices.length !== 4)
          fail(`daily: ${question.id} does not have 4 choices`);
        if (new Set(question.choices || []).size !== (question.choices || []).length)
          fail(`daily: ${question.id} repeats a choice`);
        if (typeof question.answer !== "number" || question.answer < 0 || question.answer >= (question.choices || []).length)
          fail(`daily: ${question.id} has an out-of-range answer`);
        if ((question.whys || []).filter((why) => !why).length !== 1)
          fail(`daily: ${question.id} must fill a reason for every wrong choice and none for the right one`);
        if (!question.romanization) fail(`daily: ${question.id} has no romanization`);
        if (!question.explain) fail(`daily: ${question.id} has no explanation`);
        if (!question.prompt || !question.ko) fail(`daily: ${question.id} has no prompt or Korean sentence`);
        if (question.lesson && !lessons.some((lesson) => lesson.slug && question.lesson.path.endsWith(`/${lesson.slug}/`)))
          fail(`daily: ${question.id} links to a lesson that does not exist`);
      }
    }
  }
}

// lessons
for (const lesson of lessons) {
  const file = path.join(DIST, lesson.slug, "index.html");
  if (!(await exists(file))) {
    fail(`missing page for ${lesson.slug}`);
    continue;
  }
  await checkPage(file, { expectQuiz: true });
  if (lesson.faq?.length < 2) fail(`${lesson.slug}: needs at least 2 FAQ entries`);
  if (lesson.examples?.length < 4) fail(`${lesson.slug}: needs at least 4 examples`);
  if (lesson.related?.length < 2) fail(`${lesson.slug}: needs at least 2 related lessons`);
  if (!lesson.tags?.length) fail(`${lesson.slug}: needs search tags`);
}

// supporting files
for (const file of ["sitemap.xml", "robots.txt", "404.html", ".nojekyll", "styles.css", "app.js", "favicon.svg", "og.png", "level-test.css", "level-test.js", "daily.css", "daily.js", "i18n.js", "google13864eac9ac9738f.html"]) {
  if (!(await exists(path.join(DIST, file)))) fail(`missing dist/${file}`);
}

/* ---------------------------------------------------------------- i18n */
// Every language has to carry the full interface: a missing key would silently
// fall back to English, which is exactly the half-translated page we must not ship.
const localeOrder = JSON.parse(await readFile(path.join(ROOT, "data/i18n/locales.json"), "utf8"));
const localeData = new Map();
for (const code of localeOrder.order) {
  const file = path.join(ROOT, "data/i18n", `${code}.json`);
  if (!(await exists(file))) {
    fail(`i18n: data/i18n/${code}.json is missing`);
    continue;
  }
  localeData.set(code, JSON.parse(await readFile(file, "utf8")));
}
const en = localeData.get("en");
if (!en) fail("i18n: English dictionary missing");
else {
  const enKeys = Object.keys(en.ui || {});
  for (const [code, data] of localeData) {
    const keys = new Set(Object.keys(data.ui || {}));
    const missing = enKeys.filter((key) => !keys.has(key));
    const extra = [...keys].filter((key) => !enKeys.includes(key));
    if (missing.length) fail(`i18n/${code}: ${missing.length} missing key(s): ${missing.slice(0, 6).join(", ")}`);
    if (extra.length) fail(`i18n/${code}: ${extra.length} unknown key(s): ${extra.slice(0, 6).join(", ")}`);
    for (const key of enKeys) {
      if (typeof data.ui[key] !== "string" || !data.ui[key].trim()) fail(`i18n/${code}: "${key}" is empty`);
    }
    if (code !== "en") {
      // the same markup hooks as the English text, or the page breaks when swapped
      for (const key of enKeys) {
        const want = (en.ui[key].match(/<(\w+)/g) || []).join(",");
        const got = (data.ui[key].match(/<(\w+)/g) || []).join(",");
        if (want !== got) fail(`i18n/${code}: "${key}" markup differs from English (${want || "none"} vs ${got || "none"})`);
      }
    }
  }

  // level-test translations must cover every rank and every question
  const ltData = JSON.parse(await readFile(path.join(ROOT, "data/level-test.json"), "utf8"));
  for (const [code, data] of localeData) {
    if (code === "en") continue;
    const tiers = (data.levelTest || {}).tiers || {};
    const questions = (data.levelTest || {}).questions || {};
    for (const tier of ltData.tiers) {
      const copy = tiers[tier.id];
      if (!copy) fail(`i18n/${code}: rank "${tier.id}" is not translated`);
      else for (const field of ["title", "levelLabel", "tagline", "share"]) {
        if (!copy[field]) fail(`i18n/${code}: rank "${tier.id}" has no ${field}`);
      }
    }
    for (const question of ltData.questions) {
      const copy = questions[question.id];
      if (!copy) fail(`i18n/${code}: level-test question "${question.id}" is not translated`);
      else {
        for (const field of ["topic", "prompt", "explain"]) {
          if (!copy[field]) fail(`i18n/${code}: question "${question.id}" has no ${field}`);
        }
        if (!Array.isArray(copy.whys) || copy.whys.length !== question.choices.length)
          fail(`i18n/${code}: question "${question.id}" needs one reason per choice`);
      }
    }
  }

  // the runtime bundle the pages load
  const bundle = await readFile(path.join(DIST, "i18n.js"), "utf8");
  const payload = bundle.match(/^window\.BLI18N_DATA=(\{[\s\S]*?\});\n/);
  if (!payload) fail("i18n.js: data payload missing");
  else {
    try {
      const parsed = JSON.parse(payload[1]);
      for (const code of localeOrder.order) {
        if (!parsed.ui[code]) fail(`i18n.js: "${code}" is missing from the bundle`);
      }
      if (parsed.default !== localeOrder.default) fail("i18n.js: default language mismatch");
    } catch (error) {
      fail(`i18n.js: payload is not valid JSON (${error.message})`);
    }
  }

  // every page must be hard-wired against browser auto-translation, carry the picker,
  // and only use keys that exist
  const pages = [
    path.join(DIST, "index.html"),
    path.join(DIST, "level-test", "index.html"),
    path.join(DIST, "daily", "index.html"),
    path.join(DIST, "404.html"),
    ...lessons.map((lesson) => path.join(DIST, lesson.slug, "index.html")),
  ];
  for (const file of pages) {
    const html = await readFile(file, "utf8");
    const label = path.relative(DIST, file);
    if (!/<html[^>]*translate="no"/.test(html)) fail(`${label}: <html> does not disable auto-translation`);
    if (!html.includes('name="google" content="notranslate"')) fail(`${label}: missing the notranslate meta that stops Chrome's banner`);
    if (!html.includes("data-lang-button")) fail(`${label}: language picker missing from the header`);
    for (const code of localeOrder.order) {
      if (!html.includes(`data-lang-option="${code}"`)) fail(`${label}: language option "${code}" missing`);
    }
    const used = [...html.matchAll(/data-i18n(?:-html|-attr)?="([^"]+)"/g)].flatMap((match) => match[1].split(",").map((part) => part.split(":").pop()));
    for (const key of used) {
      if (!enKeys.includes(key)) fail(`${label}: unknown i18n key "${key}"`);
    }
    for (const match of html.matchAll(/data-i18n-data="([^"]+)"/g)) {
      const [section, id, field] = match[1].split(":");
      const bucket = section === "levelTest" ? en.levelTest || {} : en.daily || {};
      const table = section === "levelTest" ? (bucket.tiers || {})[id] || (bucket.questions || {})[id] : (bucket.questions || {})[id];
      if (!table) fail(`${label}: data-i18n-data points at a missing record "${match[1]}"`);
      else if (!table[field]) fail(`${label}: data-i18n-data field "${match[1]}" has no English value`);
    }
    if (!html.includes("i18n.js?v=")) fail(`${label}: i18n.js is not wired`);
    for (const leftover of ["{date}", "{n}"]) {
      if (html.includes(leftover)) fail(`${label}: placeholder ${leftover} was rendered as text`);
    }
  }

  // the Korean a learner studies is never machine-translated
  for (const lesson of lessons) {
    const html = await readFile(path.join(DIST, lesson.slug, "index.html"), "utf8");
    const koSpans = [...html.matchAll(/<span class="ko"([^>]*)>/g)];
    if (!koSpans.length) fail(`${lesson.slug}: no Korean example spans`);
    for (const [, attrs] of koSpans) {
      if (!attrs.includes('translate="no"')) fail(`${lesson.slug}: a Korean example is not protected from translation`);
    }
  }
}

// academy prototype (school template + owner console)
const academyIndex = path.join(DIST, "academy", "index.html");
if (!(await exists(academyIndex))) {
  fail("missing dist/academy/index.html");
} else {
  const html = await readFile(academyIndex, "utf8");
  for (const asset of ["academy.css", "arena.css", "courses.js", "store.js", "games.js", "app.js", "assets/arena-tactical.jpg", "assets/arena-epic.jpg", "assets/ace-logo.png"]) {
    if (!(await exists(path.join(DIST, "academy", asset)))) fail(`missing dist/academy/${asset}`);
  }
  if (!html.includes('data-play="duel"')) fail("academy: no game entry points");
  if (!html.includes('src="app.js?v=')) fail("academy: app.js is not wired with a version stamp");
  if (!html.includes('data-course-bar')) fail("academy: course tabs are missing");
  if (!html.includes('src="courses.js?v=')) fail("academy: courses.js is not wired");
  if (html.includes("__V__")) fail("academy: version placeholder was not replaced");
  if (html.includes("undefined")) fail("academy: template leaked undefined");
}
const academyAdmin = path.join(DIST, "academy", "admin", "index.html");
if (!(await exists(academyAdmin))) fail("missing dist/academy/admin/index.html");
else {
  const html = await readFile(academyAdmin, "utf8");
  if (!html.includes('data-list')) fail("academy admin: school list mount missing");
  if (!html.includes('data-editor-ta')) fail("academy admin: question editor missing");
  if (!html.includes('src="admin.js?v=')) fail("academy admin: admin.js is not wired with a version stamp");
  if (!(await exists(path.join(DIST, "academy", "admin", "admin.js")))) fail("missing dist/academy/admin/admin.js");
}

const sitemap = await readFile(path.join(DIST, "sitemap.xml"), "utf8");
if (!sitemap.includes(`${site.baseUrl}/daily/`)) fail("sitemap missing daily challenge");
if (!sitemap.includes(`${site.baseUrl}/level-test/`)) fail("sitemap missing level-test");
for (const code of landingCodes) {
  if (!sitemap.includes(`<loc>${site.baseUrl}/${code}/</loc>`)) fail(`sitemap missing the /${code}/ landing page`);
  if (!sitemap.includes(`hreflang="${landingData.pages[code].hreflang}" href="${site.baseUrl}/${code}/"`))
    fail(`sitemap missing the /${code}/ hreflang alternate`);
}
for (const lesson of lessons) {
  if (!sitemap.includes(`${site.baseUrl}/${lesson.slug}/`)) fail(`sitemap missing ${lesson.slug}`);
}

/* ------------------------------------------------------- generated daily SEO pages */
// One quiz page per date under /daily/, one Korean column per date under /academy/,
// written by scripts/generate-daily-quiz.mjs and scripts/generate-academy-columns.mjs.
// They are validated here so a broken page can never reach GitHub Pages.

async function checkSeoPage(file, { track, date, hub = false }) {
  const html = await readFile(file, "utf8");
  const label = path.relative(DIST, file).replace(/\\/g, "/");

  if (count(html, "<title>") !== 1) fail(`${label}: expected exactly one <title>`);
  if (count(html, "<h1") !== 1) fail(`${label}: expected exactly one <h1>, found ${count(html, "<h1")}`);
  if (!html.includes('rel="canonical"')) fail(`${label}: missing canonical`);
  if (!html.includes(`rel="canonical" href="${site.baseUrl}/`)) fail(`${label}: canonical is not on ${site.baseUrl}`);
  if (date && !html.includes(`rel="canonical" href="${site.baseUrl}/${track === "quiz" ? "daily" : "academy"}/${date}.html"`))
    fail(`${label}: canonical does not point at this page`);
  if (!html.includes('property="og:title"')) fail(`${label}: missing og:title`);
  if (!html.includes('property="og:description"')) fail(`${label}: missing og:description`);
  if (!html.includes('name="viewport"')) fail(`${label}: missing viewport meta`);

  const description = (html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || "";
  if (!description) fail(`${label}: missing meta description`);
  if (description.length > 160) fail(`${label}: meta description is ${description.length} chars (max 160)`);
  const title = textOf(html, "title");
  if (title.length > 70) fail(`${label}: <title> is ${title.length} chars (aim for <= 70)`);

  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  if (!blocks.length) fail(`${label}: no JSON-LD`);
  const types = new Set();
  for (const [, body] of blocks) {
    let data;
    try {
      data = JSON.parse(body);
    } catch (error) {
      fail(`${label}: invalid JSON-LD (${error.message})`);
      continue;
    }
    const graph = data["@graph"] || [data];
    for (const node of graph) {
      if (!node["@type"]) fail(`${label}: JSON-LD node without @type`);
      else types.add(node["@type"]);
    }
  }
  if (track === "quiz" && !hub) {
    if (!types.has("Quiz")) fail(`${label}: JSON-LD has no Quiz`);
    if (!types.has("LearningResource")) fail(`${label}: JSON-LD has no LearningResource`);
    const cards = count(html, "data-q data-answer=");
    if (cards !== 3) fail(`${label}: expected 3 questions, found ${cards}`);
    if (count(html, 'data-correct="true"') !== 3) fail(`${label}: expected exactly 3 correct answers`);
    if (count(html, 'class="opt" data-opt') !== 12) fail(`${label}: expected 12 answer buttons, found ${count(html, 'class="opt" data-opt')}`);
    if (!html.includes('aria-live="polite"')) fail(`${label}: quiz feedback lacks aria-live`);
    if (!html.includes(site.ctaUrl.split("?")[0])) fail(`${label}: CTA to battlelingo.com missing`);
  } else if (track === "quiz" && hub) {
    if (!types.has("CollectionPage")) fail(`${label}: JSON-LD has no CollectionPage`);
  } else if (!hub) {
    if (!types.has("BlogPosting")) fail(`${label}: JSON-LD has no BlogPosting`);
    if (!types.has("FAQPage")) fail(`${label}: JSON-LD has no FAQPage`);
    if (!html.includes("data-blog-copy")) fail(`${label}: 네이버 블로그 복사 버튼 missing`);
    if (!html.includes('lang="ko"')) fail(`${label}: page is not marked as Korean`);
    if (!html.includes("younggo-academy/sales")) fail(`${label}: PlayOn/Younggo CTA missing`);
  }

  // internal links and assets resolve
  for (const [, href] of html.matchAll(/href="([^"]+)"/g)) {
    if (!href.startsWith("/")) continue;
    const hashless = href.split("#")[0].split("?")[0] || "/";
    if (!hashless.startsWith(base)) {
      fail(`${label}: internal link outside base path: ${href}`);
      continue;
    }
    const relPath = hashless.slice(base.length) || "/";
    const target = relPath.endsWith("/") ? path.join(DIST, relPath, "index.html") : path.join(DIST, relPath);
    if (!(await exists(target))) fail(`${label}: broken internal link ${href}`);
  }
  for (const [, src] of html.matchAll(/(?:src|href)="(\/[^"?]*\.(?:css|js|svg|png))[^"]*"/g)) {
    const target = path.join(DIST, src.slice(base.length));
    if (!(await exists(target))) fail(`${label}: missing asset ${src}`);
  }

  if (html.includes("undefined") || html.includes("[object Object]")) fail(`${label}: template leaked "undefined"`);
}

const quizDir = path.join(DIST, "daily");
const quizDates = (await readdir(quizDir)).filter((name) => /^\d{4}-\d{2}-\d{2}\.html$/.test(name)).map((n) => n.slice(0, -5)).sort();
for (const date of quizDates) await checkSeoPage(path.join(quizDir, `${date}.html`), { track: "quiz", date });
if (!quizDates.length) fail("no generated daily quiz pages in dist/daily/");
if (!(await exists(path.join(DIST, "daily", "archive", "index.html")))) fail("missing dist/daily/archive/index.html");
else await checkSeoPage(path.join(DIST, "daily", "archive", "index.html"), { track: "quiz", hub: true });
if (!sitemap.includes(`${site.baseUrl}/daily/${quizDates[0]}.html`)) fail("sitemap missing the daily quiz pages");
if (!sitemap.includes(`${site.baseUrl}/daily/archive/`)) fail("sitemap missing the daily quiz archive");

const columnDir = path.join(DIST, "academy");
const columnDates = (await readdir(columnDir)).filter((name) => /^\d{4}-\d{2}-\d{2}\.html$/.test(name)).map((n) => n.slice(0, -5)).sort();
for (const date of columnDates) await checkSeoPage(path.join(columnDir, `${date}.html`), { track: "column", date });
if (!columnDates.length) fail("no generated academy columns in dist/academy/");
if (!(await exists(path.join(DIST, "academy", "columns", "index.html")))) fail("missing dist/academy/columns/index.html");
else await checkSeoPage(path.join(DIST, "academy", "columns", "index.html"), { track: "column", hub: true });
if (!sitemap.includes(`${site.baseUrl}/academy/${columnDates[0]}.html`)) fail("sitemap missing the academy columns");
if (!sitemap.includes(`${site.baseUrl}/academy/columns/`)) fail("sitemap missing the academy column hub");

// the two hubs must be reachable from the site itself, not only from the sitemap
{
  const home = await readFile(path.join(DIST, "index.html"), "utf8");
  if (!home.includes(`${base}/daily/archive/`)) fail("index: no link to the daily quiz archive");
  if (!home.includes(`${base}/academy/columns/`)) fail("index: no link to the academy column hub");
}

const slugs = new Set(lessons.map((l) => l.slug));
if (slugs.size !== lessons.length) fail("duplicate lesson slugs");
for (const lesson of lessons) {
  for (const related of lesson.related || []) {
    if (!slugs.has(related)) fail(`${lesson.slug}: related slug "${related}" does not exist`);
  }
}

const distEntries = await readdir(DIST);
console.log(`Checked ${lessons.length} lesson pages + index + daily + level test + ${quizDates.length} quiz pages + ${columnDates.length} academy columns (dist entries: ${distEntries.length})`);

if (problems.length) {
  console.error(`\n${problems.length} problem(s):`);
  for (const problem of problems) console.error(`  ✗ ${problem}`);
  process.exit(1);
}
console.log("All checks passed.");
