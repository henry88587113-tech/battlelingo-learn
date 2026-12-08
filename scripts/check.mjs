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
for (const file of ["sitemap.xml", "robots.txt", "404.html", ".nojekyll", "styles.css", "app.js", "favicon.svg", "og.png"]) {
  if (!(await exists(path.join(DIST, file)))) fail(`missing dist/${file}`);
}

const sitemap = await readFile(path.join(DIST, "sitemap.xml"), "utf8");
for (const lesson of lessons) {
  if (!sitemap.includes(`${site.baseUrl}/${lesson.slug}/`)) fail(`sitemap missing ${lesson.slug}`);
}

const slugs = new Set(lessons.map((l) => l.slug));
if (slugs.size !== lessons.length) fail("duplicate lesson slugs");
for (const lesson of lessons) {
  for (const related of lesson.related || []) {
    if (!slugs.has(related)) fail(`${lesson.slug}: related slug "${related}" does not exist`);
  }
}

const distEntries = await readdir(DIST);
console.log(`Checked ${lessons.length} lesson pages + index (dist entries: ${distEntries.length})`);

if (problems.length) {
  console.error(`\n${problems.length} problem(s):`);
  for (const problem of problems) console.error(`  ✗ ${problem}`);
  process.exit(1);
}
console.log("All checks passed.");
