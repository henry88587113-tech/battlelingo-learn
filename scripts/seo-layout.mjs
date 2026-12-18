/**
 * Shared pieces for the generated SEO pages (two tracks):
 *   - daily/YYYY-MM-DD.html      English quiz pages for Korean learners
 *   - academy/YYYY-MM-DD.html    Korean columns for English-academy owners
 *
 * No dependencies, no external requests: every page is complete HTML with its own
 * inline CSS and JS, so a generated page never depends on the site build's assets.
 */

import { readFile } from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");

export const site = JSON.parse(await readFile(path.join(ROOT, "data/site.json"), "utf8"));
export const BASE = site.basePath || "";
export const abs = (p) => `${site.baseUrl}${p}`;
export const rel = (p) => `${BASE}${p}`;

const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ESC[c]);
export const jsonld = (data) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;

/* ---------------------------------------------------------------- dates (Asia/Seoul) */

const SEOUL = "Asia/Seoul";

/** Today's calendar date in Seoul as YYYY-MM-DD, whatever the machine's timezone is. */
export function seoulToday(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: SEOUL,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  return parts;
}

const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;
export function assertDate(value) {
  if (!ISO_RE.test(value)) throw new Error(`date must be YYYY-MM-DD, got "${value}"`);
  const d = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) throw new Error(`invalid date "${value}"`);
  return value;
}

export function addDays(date, days) {
  const d = new Date(`${assertDate(date)}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function dayIndex(date, origin) {
  const a = Date.parse(`${assertDate(date)}T00:00:00Z`);
  const b = Date.parse(`${assertDate(origin)}T00:00:00Z`);
  return Math.round((a - b) / 86400000);
}

/** Inclusive list of dates. */
export function dateRange(from, to) {
  const out = [];
  for (let d = assertDate(from); d <= to; d = addDays(d, 1)) out.push(d);
  return out;
}

const WEEKDAY_EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const WEEKDAY_KO = ["일", "월", "화", "수", "목", "금", "토"];

function utcDate(iso) {
  return new Date(`${assertDate(iso)}T00:00:00Z`);
}
export function weekdayEn(iso) {
  return WEEKDAY_EN[utcDate(iso).getUTCDay()];
}
export function formatEn(iso) {
  return utcDate(iso).toLocaleDateString("en-US", { timeZone: "UTC", year: "numeric", month: "long", day: "numeric" });
}
export function formatEnLong(iso) {
  return `${weekdayEn(iso)}, ${formatEn(iso)}`;
}
export function formatKo(iso) {
  const d = utcDate(iso);
  return `${d.getUTCFullYear()}년 ${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 (${WEEKDAY_KO[d.getUTCDay()]})`;
}
export function shortKo(iso) {
  const d = utcDate(iso);
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`;
}

/* ---------------------------------------------------------------- deterministic randomness */

export function hash32(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** mulberry32 — small, fast, repeatable. Same seed, same page, forever. */
export function rng(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(list, next) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(next() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** n distinct distractors from a pool, never the answer itself. */
export function distractors(pool, answer, n, next) {
  const seen = new Set([answer]);
  const usable = pool.filter((item) => {
    if (seen.has(item)) return false;
    seen.add(item);
    return true;
  });
  return shuffle(usable, next).slice(0, n);
}

export function truncate(text, max) {
  const value = String(text).replace(/\s+/g, " ").trim();
  if (value.length <= max) return value;
  const cut = value.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).trim()}…`;
}

/* ---------------------------------------------------------------- shared page CSS */

export const css = `
:root{
  --ink:#0a0b0f;--ink2:#23262f;--muted:#5b6070;--paper:#fff;--surface:#f6f7fa;--surface2:#eef0f6;
  --line:#e3e6ee;--brand:#2b4bff;--brand-ink:#1b34d4;--brand-soft:#e8ecff;--accent:#ff3b5c;
  --ok:#0b8f62;--ok-soft:#e6f7f0;--bad:#c2263f;--bad-soft:#fdecef;--warn:#8a5a00;--warn-soft:#fff6e0;
  --radius:18px;--shadow:0 1px 2px rgba(10,11,15,.05),0 18px 40px -22px rgba(10,11,15,.35);
  --font:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif;
}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;scroll-behavior:smooth}
body{margin:0;background:var(--paper);color:var(--ink);font-family:var(--font);font-size:17px;line-height:1.65;-webkit-font-smoothing:antialiased;word-break:keep-all;overflow-wrap:break-word}
:lang(ko),.ko{word-break:keep-all;overflow-wrap:break-word}
.nowrap{white-space:nowrap}
a{color:var(--brand-ink);text-decoration-thickness:1px;text-underline-offset:2px}
a:hover{color:var(--brand)}
h1,h2,h3{line-height:1.25;letter-spacing:-.02em;margin:0;text-wrap:balance}
p{margin:0 0 14px}
img,svg{max-width:100%}
[hidden]{display:none!important}
.wrap{width:min(1080px,100% - 32px);margin-inline:auto}
.narrow{width:min(760px,100% - 32px);margin-inline:auto}
.skip{position:absolute;left:-9999px;top:0;background:var(--ink);color:#fff;padding:10px 16px;border-radius:0 0 10px 0;z-index:60}
.skip:focus{left:0}
/* header — same bar as the main/lesson/Daily pages */
.hd{position:sticky;top:0;z-index:40;background:rgba(255,255,255,.86);backdrop-filter:saturate(140%) blur(12px);border-bottom:1px solid var(--line)}
.hd-in{display:flex;align-items:center;gap:16px;min-height:64px}
.brand{display:inline-flex;align-items:center;gap:10px;font-weight:750;letter-spacing:-.02em;color:var(--ink);text-decoration:none;white-space:nowrap}
.brand:hover{color:var(--ink)}
.brand-mark{width:30px;height:30px;flex:none;border-radius:9px}
.brand-name{font-size:1.02rem}
.brand-name span{color:var(--muted);font-weight:600}
.hd nav{display:flex;align-items:center;gap:22px;margin-left:auto}
.hd nav a{color:var(--ink2);text-decoration:none;font-size:.93rem;font-weight:600;white-space:nowrap}
.hd nav a:hover,.hd nav a[aria-current]{color:var(--brand)}
.hd nav a.btn{display:inline-flex;align-items:center;justify-content:center;gap:.34em;background:var(--ink);color:#fff;border-radius:999px;padding:8px 15px;font-size:.88rem;font-weight:700;line-height:normal}
.hd nav a.btn:hover{background:var(--brand-ink);color:#fff}
.hd .nav-daily{display:inline-flex;align-items:center;gap:7px}
.hd .nav-daily::before{content:"";width:6px;height:6px;border-radius:50%;background:var(--accent);box-shadow:0 0 0 3px rgba(255,59,92,.13)}
@media(max-width:720px){.hd .hide-sm{display:none}.hd .brand-name span{display:none}.hd nav{gap:13px}.hd nav a{font-size:.88rem}}
@media(max-width:480px){.hd-in{gap:8px;min-height:58px}.hd .brand-name{display:none}.hd nav{gap:9px}.hd nav a{font-size:.82rem}.hd nav a.btn{padding:7px 12px;font-size:.8rem}}
/* layout blocks */
.hero{padding:34px 0 8px}
.kicker{display:inline-flex;align-items:center;gap:8px;background:var(--brand-soft);color:var(--brand-ink);font-size:.75rem;font-weight:800;letter-spacing:.08em;text-transform:uppercase;padding:6px 12px;border-radius:999px}
.kicker .dot{width:7px;height:7px;border-radius:50%;background:var(--accent);display:inline-block}
h1{font-size:clamp(1.7rem,5.2vw,2.6rem);margin:14px 0 10px}
.lede{color:var(--muted);font-size:1.02rem;max-width:60ch}
.meta-row{display:flex;flex-wrap:wrap;gap:8px;margin:16px 0 0}
.chip{display:inline-flex;align-items:center;gap:6px;background:var(--surface);border:1px solid var(--line);color:var(--ink2);font-size:.76rem;font-weight:700;padding:5px 11px;border-radius:999px}
.chip.brand{background:var(--brand-soft);border-color:transparent;color:var(--brand-ink)}
.section{padding:26px 0}
.card{background:var(--paper);border:1px solid var(--line);border-radius:var(--radius);box-shadow:var(--shadow)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;background:var(--brand);color:#fff;border:0;border-radius:12px;padding:12px 20px;font:inherit;font-weight:800;font-size:.95rem;cursor:pointer;text-decoration:none}
.btn:hover{background:var(--brand-ink);color:#fff}
.btn.ghost{background:var(--paper);color:var(--ink);border:1px solid var(--line)}
.btn.ghost:hover{background:var(--surface);color:var(--ink)}
.btn.accent{background:var(--accent)}
.muted{color:var(--muted)}
.small{font-size:.86rem}
.tiny{font-size:.78rem}
/* quiz */
.qcard{background:var(--paper);border:1px solid var(--line);border-radius:var(--radius);box-shadow:var(--shadow);padding:20px;margin:0 0 18px}
.qhead{display:flex;align-items:center;gap:10px;margin-bottom:12px;flex-wrap:wrap}
.qnum{width:30px;height:30px;border-radius:9px;background:var(--ink);color:#fff;display:grid;place-items:center;font-weight:900;font-size:.9rem}
.qask{font-weight:800;font-size:1.02rem;margin:0 0 4px}
.qko{font-size:1.34rem;font-weight:800;letter-spacing:-.01em;margin:8px 0 2px;line-height:1.5}
.qko .blank{border-bottom:2px dashed var(--brand);padding:0 14px;margin:0 2px}
.qro{color:var(--muted);font-size:.9rem;font-style:italic;margin:0 0 4px}
.blank-ro{display:inline-block;min-width:2.2em;border-bottom:1.5px dashed var(--muted);vertical-align:-.12em}
.qhint{color:var(--ink2);font-size:.92rem;margin:6px 0 0}
.opts{display:grid;gap:10px;margin:16px 0 0}
@media(min-width:560px){.opts{grid-template-columns:1fr 1fr}}
.opt{display:flex;align-items:center;gap:10px;width:100%;text-align:left;background:var(--paper);border:1.5px solid var(--line);border-radius:13px;padding:12px 14px;font:inherit;font-size:1rem;font-weight:700;color:var(--ink);cursor:pointer;min-height:52px;transition:border-color .12s,background .12s}
.opt:hover:not(:disabled){border-color:var(--brand);background:var(--brand-soft)}
.opt:disabled{cursor:default}
.opt .k{width:22px;height:22px;border-radius:50%;border:1.5px solid var(--line);display:grid;place-items:center;font-size:.72rem;font-weight:900;color:var(--muted);flex:0 0 auto}
.opt.right{border-color:var(--ok);background:var(--ok-soft);color:#08543a}
.opt.right .k{border-color:var(--ok);background:var(--ok);color:#fff}
.opt.wrong{border-color:var(--bad);background:var(--bad-soft);color:#8a1b2d}
.opt.wrong .k{border-color:var(--bad);background:var(--bad);color:#fff}
.fb{min-height:0;margin:14px 0 0;font-size:.94rem}
.fb:empty{margin:0}
.reveal{margin:14px 0 0;border-top:1px dashed var(--line);padding-top:14px}
.reveal .lbl{font-size:.72rem;font-weight:900;letter-spacing:.1em;text-transform:uppercase;color:var(--muted)}
.reveal .ans{font-weight:800;font-size:1.02rem;margin:6px 0 8px}
.reveal .ans .good{color:var(--ok)}
.reveal p{margin:0 0 8px;font-size:.94rem;color:var(--ink2)}
.progress{position:sticky;top:56px;z-index:20;background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:12px 16px;display:flex;align-items:center;gap:12px;font-size:.88rem;font-weight:700;margin:0 0 18px}
.progress .bar{flex:1;height:8px;border-radius:99px;background:var(--surface2);overflow:hidden}
.progress .bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#2b4bff,#ff3b5c);transition:width .3s}
.score{border:1px solid var(--line);border-radius:var(--radius);background:linear-gradient(180deg,var(--brand-soft),var(--paper));padding:22px;margin:6px 0 22px}
.score h2{font-size:1.25rem;margin:0 0 6px}
.score .big{font-size:2.2rem;font-weight:900;letter-spacing:-.03em;line-height:1}
/* CTA */
.cta-grid{display:grid;gap:12px;margin:16px 0 0}
@media(min-width:680px){.cta-grid{grid-template-columns:repeat(3,1fr)}}
.cta{display:block;border:1px solid var(--line);border-radius:16px;padding:16px;background:var(--paper);text-decoration:none;color:var(--ink);box-shadow:var(--shadow)}
.cta:hover{border-color:var(--brand);color:var(--ink)}
.cta .t{font-weight:800;font-size:1rem;display:flex;align-items:center;gap:8px;margin:0 0 4px}
.cta .d{color:var(--muted);font-size:.85rem;margin:0}
.cta .go{color:var(--brand);font-weight:800;font-size:.85rem;margin-top:10px;display:block}
/* lists */
.datelist{list-style:none;padding:0;margin:16px 0 0;display:grid;gap:10px}
@media(min-width:640px){.datelist{grid-template-columns:1fr 1fr}}
.datelist li a{display:flex;gap:12px;align-items:flex-start;border:1px solid var(--line);border-radius:14px;padding:12px 14px;text-decoration:none;color:var(--ink);background:var(--paper)}
.datelist li a:hover{border-color:var(--brand);background:var(--surface)}
.datelist .d{font-variant-numeric:tabular-nums;font-weight:900;font-size:.82rem;color:var(--brand-ink);background:var(--brand-soft);border-radius:8px;padding:4px 8px;white-space:nowrap}
.datelist .t{font-size:.92rem;font-weight:600;line-height:1.45}
/* article */
.article{padding:8px 0 0}
.article h2{font-size:1.24rem;margin:30px 0 10px}
.article h3{font-size:1.04rem;margin:20px 0 6px}
.article p{color:var(--ink2)}
.article ul,.article ol{padding-left:22px;margin:0 0 14px}
.article li{margin:0 0 6px}
.callout{background:var(--surface);border-left:4px solid var(--brand);border-radius:0 14px 14px 0;padding:14px 16px;margin:18px 0}
.callout strong{display:block;margin-bottom:4px}
.checklist{list-style:none;padding:0;margin:0 0 16px}
.checklist li{position:relative;padding-left:30px;margin:0 0 8px}
.checklist li::before{content:"";position:absolute;left:0;top:5px;width:18px;height:18px;border-radius:5px;border:1.6px solid var(--brand);background:var(--brand-soft)}
.faq{margin:26px 0 0}
.faq details{border:1px solid var(--line);border-radius:12px;padding:12px 14px;margin:0 0 10px;background:var(--paper)}
.faq summary{font-weight:800;cursor:pointer;font-size:.98rem}
.faq p{margin:10px 0 0;font-size:.94rem}
.toc{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:14px 18px;margin:18px 0}
.toc ol{margin:8px 0 0;padding-left:20px}
.toc a{text-decoration:none;font-weight:600;font-size:.93rem}
.copybar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:var(--surface);border:1px dashed var(--brand);border-radius:14px;padding:12px 14px;margin:16px 0}
.copybar .hint{font-size:.82rem;color:var(--muted);margin:0}
/* footer */
.ft{border-top:1px solid var(--line);background:var(--surface);margin-top:40px;padding:28px 0 34px;font-size:.85rem;color:var(--muted)}
.ft .cols{display:grid;gap:18px}
@media(min-width:720px){.ft .cols{grid-template-columns:1.2fr 1fr}}
.ft nav{display:flex;flex-wrap:wrap;gap:10px 16px}
.ft a{color:var(--ink2);text-decoration:none}
.ft a:hover{color:var(--brand)}
.ft .legal{margin:18px 0 0;font-size:.78rem}
.pager{display:flex;gap:10px;justify-content:space-between;flex-wrap:wrap;margin:24px 0 0}
.pager a{font-weight:700;font-size:.9rem;text-decoration:none}
`;

/* ---------------------------------------------------------------- page shell */

export function head({
  lang = "en",
  title,
  description,
  canonical,
  ogImage = abs("/og.png"),
  ogType = "website",
  keywords = [],
  jsonldGraph = [],
  naverVerification = "",
  noindex = false,
}) {
  const desc = truncate(description, 155);
  const graph = Array.isArray(jsonldGraph) ? jsonldGraph : [jsonldGraph];
  return `<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#2b4bff">
<meta name="google" content="notranslate">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(canonical)}">
<meta name="robots" content="${noindex ? "noindex, follow" : "index, follow, max-image-preview:large, max-snippet:-1"}">
${keywords.length ? `<meta name="keywords" content="${esc(keywords.join(", "))}">` : ""}
${naverVerification ? `<meta name="naver-site-verification" content="${esc(naverVerification)}">` : ""}
<meta property="og:type" content="${esc(ogType)}">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(ogImage)}">
<meta property="og:locale" content="${lang === "ko" ? "ko_KR" : "en_US"}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${esc(ogImage)}">
<link rel="icon" href="${rel("/favicon.svg")}" type="image/svg+xml">
<link rel="sitemap" type="application/xml" href="${rel("/sitemap.xml")}">${graph.length ? `\n${graph.map(jsonld).join("\n")}` : ""}`;
}

const NAV = [
  ["/#lessons", "All lessons"],
  ["/daily/", "Daily"],
  ["/level-test/", "Level test"],
];

const NAV_KO = [
  ["/#lessons", "전체 레슨"],
  ["/daily/", "오늘의 문제"],
  ["/level-test/", "레벨 테스트"],
];

// Same 40×40 gradient mark the main/lesson/Daily header uses.
const markSvg = `<svg class="brand-mark" viewBox="0 0 40 40" aria-hidden="true" focusable="false">
<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
<stop offset="0" stop-color="#2b4bff"/><stop offset="1" stop-color="#ff3b5c"/></linearGradient></defs>
<rect width="40" height="40" rx="11" fill="url(#bg)"/>
<path d="M12 27V13h6.4a4.3 4.3 0 0 1 1.1 8.4 4.6 4.6 0 0 1-.6 9H12Z" fill="#fff" opacity=".95"/>
<path d="M16.2 16.8h2.3a1.7 1.7 0 0 1 0 3.4h-2.3Zm0 6.3h2.8a1.9 1.9 0 0 1 0 3.8h-2.8Z" fill="#0a0b0f"/>
<circle cx="28" cy="16" r="2.4" fill="#fff" opacity=".85"/>
<circle cx="28" cy="24" r="2.4" fill="#fff" opacity=".55"/>
</svg>`;

export function header(active = "", lang = "en") {
  const kr = lang === "ko";
  const items = kr ? NAV_KO : NAV;
  const label = kr ? "주요 메뉴" : "Main";
  return `<a class="skip" href="#main">${kr ? "본문으로" : "Skip to content"}</a>
<header class="hd">
  <div class="wrap hd-in">
    <a class="brand" href="${rel("/")}">${markSvg}<span class="brand-name">BattleLingo <span>Learn</span></span></a>
    <nav aria-label="${label}">
${items
      .map(([href, text]) => {
        const url = /^https?:/.test(href) ? href : rel(href);
        const cls = href === "/daily/" ? ' class="nav-daily"' : "";
        return `      <a${cls} href="${url}"${active === href ? ' aria-current="page"' : ""}${/^https?:/.test(href) ? ' rel="noopener"' : ""}>${esc(text)}</a>`;
      })
      .join("\n")}
      <a class="btn" href="${esc(site.playUrl)}" rel="noopener"><span>${kr ? "플레이" : "Play"}</span><span class="hide-sm">${kr ? "한국어 퀴즈" : "a Korean quiz"}</span></a>
    </nav>
  </div>
</header>`;
}

export function footer(lang = "en") {
  const kr = lang === "ko";
  return `<footer class="ft">
  <div class="wrap">
    <div class="cols">
      <div>
        <a class="brand" href="${rel("/")}">${markSvg}<span class="brand-name">BattleLingo <span>Learn</span></span></a>
        <p style="margin:10px 0 0;max-width:44ch">${kr
          ? "배움누리 · 플레이온 — 영어학원 운영에 바로 쓰는 실무 칼럼. 매일 아침 새 글이 올라옵니다."
          : "Short Korean lessons and a three-question quiz every day, from the team behind BattleLingo."}</p>
      </div>
      <nav aria-label="${kr ? "바닥글" : "Footer"}">
        <a href="${rel("/")}">${kr ? "레슨" : "Lessons"}</a>
        <a href="${rel("/daily/")}">${kr ? "오늘의 퀴즈" : "Daily quiz"}</a>
        <a href="${rel("/daily/archive/")}">${kr ? "퀴즈 지난 편" : "Quiz archive"}</a>
        <a href="${rel("/academy/columns/")}">원장님 칼럼</a>
        <a href="${rel("/level-test/")}">${kr ? "레벨 테스트" : "Level test"}</a>
        <a href="${esc(site.mainSite)}" rel="noopener">battlelingo.com</a>
        <a href="https://henry88587113-tech.github.io/younggo-academy/sales/" rel="noopener">${kr ? "도입 문의" : "PlayOn / Younggo"}</a>
        <a href="${rel("/sitemap.xml")}">Sitemap</a>
      </nav>
    </div>
    <p class="legal">© ${new Date().getUTCFullYear()} BattleLingo Learn · ${kr ? "배움누리 · 코리언클릭 국제교육원" : "Korean lessons, free to use"}</p>
  </div>
</footer>`;
}

export function page({ lang = "en", headHtml, body, styleExtra = "" }) {
  return `<!doctype html>
<html lang="${esc(lang)}" translate="no" class="notranslate">
<head>
${headHtml}
<style>${css}${styleExtra}</style>
</head>
<body>
${body}
</body>
</html>
`;
}

/** Site/Organization node reused in every page's JSON-LD graph. */
export function siteNode() {
  return {
    "@type": "WebSite",
    "@id": `${abs("/")}#website`,
    url: abs("/"),
    name: site.name,
    inLanguage: "en",
  };
}

export function breadcrumbNode(items) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: item.url,
    })),
  };
}
