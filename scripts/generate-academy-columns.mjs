#!/usr/bin/env node
/**
 * Daily SEO column pages — track 2 of the daily SEO generator.
 *
 * Writes one Korean column per calendar date (Asia/Seoul) for English-academy owners:
 *   content/academy/YYYY-MM-DD.html   → published at /academy/YYYY-MM-DD.html
 * plus the hub at /academy/columns/.
 *
 * Each page carries what a Korean reader and Naver/Google need: title/description,
 * OpenGraph, canonical, BlogPosting + FAQPage JSON-LD, a Naver Search Advisor
 * verification tag when `data/site.json` has one, and a one-tap
 * 「네이버 블로그용 글 복사」 button that copies the whole column as plain text.
 *
 * The existing /academy/ prototype keeps its index.html — the column hub therefore
 * lives at /academy/columns/ so nothing on the old page is overwritten.
 *
 * Usage:
 *   node scripts/generate-academy-columns.mjs                     # today
 *   node scripts/generate-academy-columns.mjs --date 2026-12-20
 *   node scripts/generate-academy-columns.mjs --from 2026-12-01 --to 2027-01-05
 *   node scripts/generate-academy-columns.mjs --backfill 15
 *   node scripts/generate-academy-columns.mjs --list
 */

import { writeFile, mkdir, readdir } from "node:fs/promises";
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
  formatKo,
  hash32,
  truncate,
} from "./seo-layout.mjs";
import { COLUMNS } from "./academy-column-topics.mjs";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
export const OUT_DIR = path.join(ROOT, "content", "academy");
export const COLUMN_ORIGIN = "2026-12-01";

const SALES_URL = "https://henry88587113-tech.github.io/younggo-academy/sales/";
const WEBZINE_URL = "https://henry88587113-tech.github.io/younggo-academy/webzine/academy/";
const YOUNGO_URL = "https://younggo.kr/";
const DEMO_URL = "https://henry88587113-tech.github.io/battlelingo-learn/academy/";

export const CYCLE_DAYS = COLUMNS.length;

/** Which column belongs to a date. Same date, same column, always. */
export function columnFor(date) {
  assertDate(date);
  const n = COLUMNS.length;
  const index = ((dayIndex(date, COLUMN_ORIGIN) % n) + n) % n;
  return { ...COLUMNS[index], index };
}

function readingMinutes(column) {
  const text = [
    column.lede,
    ...column.sections.flatMap((s) => [s.h, ...s.p]),
    ...column.checklist,
    ...column.faq.flatMap((f) => [f.q, f.a]),
    column.close,
  ].join(" ");
  return Math.max(2, Math.round(text.replace(/\s+/g, "").length / 450));
}

function hashTags(column) {
  return [...new Set([...column.keywords, "영어학원", "학원운영", "학원원장"])]
    .map((word) => `#${word.replace(/\s+/g, "")}`)
    .join(" ");
}

/* ---------------------------------------------------------------- copying to Naver */

const COPY_JS = `
(function(){
  var btn=document.querySelector('[data-blog-copy]');
  if(!btn) return;
  var status=document.querySelector('[data-copy-status]');
  function say(text){ if(status){ status.textContent=text; setTimeout(function(){ status.textContent=''; },4000); } }
  function build(){
    var root=document.querySelector('[data-article]');
    var lines=[];
    var title=document.querySelector('[data-blog-title]');
    if(title) lines.push(title.textContent.trim(),'');
    var lede=document.querySelector('[data-blog-lede]');
    if(lede) lines.push(lede.textContent.trim(),'');
    var blocks=root.querySelectorAll('[data-blog-part]');
    [].forEach.call(blocks,function(node){
      var tag=node.tagName.toLowerCase();
      var text=node.textContent.replace(/\\s+/g,' ').trim();
      if(!text) return;
      if(tag==='h2'){ lines.push('', '['+text+']'); }
      else if(tag==='h3'){ lines.push('', '· '+text); }
      else if(tag==='li'){ lines.push('- '+text); }
      else if(tag==='p'){ lines.push(text); }
    });
    var faq=document.querySelectorAll('[data-blog-faq]');
    if(faq.length){ lines.push('', '[자주 묻는 질문]'); }
    [].forEach.call(faq,function(node){
      var q=node.getAttribute('data-q')||'';
      var a=node.getAttribute('data-a')||'';
      lines.push('Q. '+q); lines.push('A. '+a); lines.push('');
    });
    var close=document.querySelector('[data-blog-close]');
    if(close) lines.push('', close.textContent.trim());
    var links=document.querySelector('[data-blog-links]');
    if(links) lines.push('', links.textContent.trim());
    var tags=document.querySelector('[data-blog-tags]');
    if(tags) lines.push('', tags.textContent.trim());
    return lines.join('\\n').replace(/\\n{3,}/g,'\\n\\n').trim();
  }
  btn.addEventListener('click',function(){
    var text=build();
    var done=function(){ btn.textContent='📋 복사 완료 — 네이버 블로그에 붙여넣으세요'; setTimeout(function(){ btn.textContent='📋 네이버 블로그용 글 복사'; },4000); };
    if(navigator.clipboard&&navigator.clipboard.writeText){
      navigator.clipboard.writeText(text).then(done,function(){ say('복사가 막혔습니다. 본문을 길게 눌러 직접 복사해 주세요.'); });
    } else {
      var area=document.createElement('textarea');
      area.value=text; area.style.position='fixed'; area.style.left='-9999px';
      document.body.appendChild(area); area.select();
      try{ document.execCommand('copy'); done(); }catch(e){ say('복사가 막혔습니다. 본문을 길게 눌러 직접 복사해 주세요.'); }
      document.body.removeChild(area);
    }
  });
})();
`;

/* ---------------------------------------------------------------- rendering */

function ctaCards() {
  return [
    { t: "플레이온 도입 상담", d: "출결·숙제·리포트·수납을 한 화면에서. 가맹·도입 문의를 받습니다.", href: SALES_URL, go: "도입 안내 보기 →" },
    { t: "학원 웹진", d: "원장님이 바로 쓰는 운영 자료와 사례를 모아 두었습니다.", href: WEBZINE_URL, go: "웹진 열기 →" },
    { t: "영고 체험", d: "학생이 직접 말해 보는 영어 회화 — 5분이면 체험됩니다.", href: YOUNGO_URL, go: "체험해 보기 →" },
  ];
}

function articleHtml(column, date) {
  const sections = column.sections
    .map(
      (section, i) => `      <h2 id="s${i + 1}" data-blog-part>${esc(section.h)}</h2>
${section.p.map((p) => `      <p data-blog-part>${esc(p)}</p>`).join("\n")}`
    )
    .join("\n");

  const checklist = column.checklist.map((item) => `        <li data-blog-part>${esc(item)}</li>`).join("\n");
  const faq = column.faq
    .map(
      (item) => `        <details data-blog-faq data-q="${esc(item.q)}" data-a="${esc(item.a)}">
          <summary>Q. ${esc(item.q)}</summary>
          <p>${esc(item.a)}</p>
        </details>`
    )
    .join("\n");

  return `    <article class="article narrow" data-article>
      <h1 data-blog-title>${esc(column.title)}</h1>
      <p class="lede" data-blog-lede>${esc(column.lede)}</p>
      <div class="meta-row">
        <span class="chip brand">${esc(formatKo(date))}</span>
        <span class="chip">약 ${readingMinutes(column)}분</span>
        <span class="chip">학원 운영</span>
      </div>

      <div class="copybar">
        <button class="btn" type="button" data-blog-copy>📋 네이버 블로그용 글 복사</button>
        <p class="hint">버튼을 누르면 제목·본문·체크리스트·Q&amp;A·해시태그까지 한 번에 복사됩니다. 네이버 블로그 글쓰기에 붙여넣고 사진만 더하면 됩니다.</p>
        <p class="hint" data-copy-status role="status" aria-live="polite"></p>
      </div>

      <nav class="toc" aria-label="목차">
        <strong>이 글에서 다루는 것</strong>
        <ol>
${column.sections.map((s, i) => `          <li><a href="#s${i + 1}">${esc(s.h)}</a></li>`).join("\n")}
          <li><a href="#checklist">오늘 바로 해볼 체크리스트</a></li>
          <li><a href="#faq">자주 묻는 질문</a></li>
        </ol>
      </nav>

${sections}

      <h2 id="checklist">오늘 바로 해볼 체크리스트</h2>
      <div class="callout">
        <strong>원장님이 오늘 10분 안에 할 수 있는 것</strong>
        <p style="margin:0">아래 다섯 가지 중 두 개만 오늘 끝내 보세요. 나머지는 이번 주 안에 하면 충분합니다.</p>
      </div>
      <ul class="checklist">
${checklist}
      </ul>

      <div class="faq" id="faq">
        <h2>자주 묻는 질문</h2>
${faq}
      </div>

      <p style="margin:26px 0 0" data-blog-close>${esc(column.close)}</p>

      <div class="callout" style="margin-top:26px">
        <strong>이번 주 운영 도구</strong>
        <p style="margin:0">출결·숙제·리포트를 한 화면에서 보고 싶다면 플레이온을, 학생이 말할 시간을 늘리고 싶다면 영고를 확인해 보세요. 상담은 부담 없이 <a href="${esc(SALES_URL)}" rel="noopener">도입 안내</a>에서 받습니다.</p>
      </div>
      <p class="tiny muted" data-blog-links>▶ 플레이온 도입 안내: ${esc(SALES_URL)} ｜ 영고 체험: ${esc(YOUNGO_URL)}</p>
      <p class="tiny muted" data-blog-tags>${esc(hashTags(column))}</p>
    </article>`;
}

export function renderColumnPage(date, column, dates) {
  const canonical = abs(`/academy/${date}.html`);
  const title = truncate(`${column.title} | 학원 운영 칼럼`, 70);
  const description = truncate(column.lede, 155);
  const prev = dates.filter((d) => d < date).slice(-1)[0];
  const next = dates.filter((d) => d > date)[0];
  // Only link to columns that actually exist, never to a page that has not been
  // generated yet (a broken internal link is worse than one link fewer).
  const related = [];
  for (let step = 1; step <= 6 && related.length < 3; step += 1) {
    const d = addDays(date, step);
    if (dates.includes(d)) related.push({ date: d, column: columnFor(d) });
  }

  const graph = [
    {
      "@type": "BlogPosting",
      "@id": `${canonical}#post`,
      headline: title,
      description,
      inLanguage: "ko",
      datePublished: date,
      dateModified: date,
      mainEntityOfPage: { "@id": `${canonical}#page` },
      keywords: column.keywords.join(", "),
      articleSection: "학원 운영",
      author: { "@type": "Organization", name: "배움누리 운영팀", url: SALES_URL },
      publisher: { "@type": "Organization", name: "배움누리 · 플레이온", url: "https://henry88587113-tech.github.io/younggo-academy/" },
    },
    {
      "@type": "WebPage",
      "@id": `${canonical}#page`,
      url: canonical,
      name: title,
      description,
      inLanguage: "ko",
      isPartOf: { "@id": `${abs("/")}#website` },
      breadcrumb: { "@id": `${canonical}#breadcrumb` },
    },
    siteNode(),
    {
      "@type": "FAQPage",
      "@id": `${canonical}#faq`,
      inLanguage: "ko",
      mainEntity: column.faq.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: { "@type": "Answer", text: item.a },
      })),
    },
    breadcrumbNode([
      { name: "배틀링고 학습", url: abs("/") },
      { name: "원장님 칼럼", url: abs("/academy/columns/") },
      { name: column.title, url: canonical },
    ]),
  ];

  const body = `${header("/academy/columns/", "ko")}
<main id="main">
  <div class="narrow" style="padding-top:22px">
    <nav class="tiny muted" aria-label="위치">
      <a href="${rel("/academy/columns/")}">원장님 칼럼</a> · <span>${esc(formatKo(date))}</span>
    </nav>
  </div>
${articleHtml(column, date)}
  <div class="narrow">
    <div class="pager">
      ${prev ? `<a href="${rel(`/academy/${prev}.html`)}">← ${esc(formatKo(prev))} 칼럼</a>` : "<span></span>"}
      <a href="${rel("/academy/columns/")}">전체 칼럼 보기</a>
      ${next ? `<a href="${rel(`/academy/${next}.html`)}">${esc(formatKo(next))} 칼럼 →</a>` : "<span></span>"}
    </div>

    <section class="section">
      <h2 style="font-size:1.15rem">플레이온 · 영고, 학원에서 이렇게 씁니다</h2>
      <p class="muted small">학원 운영에 바로 붙일 수 있는 도구입니다. 필요한 것만 골라 보세요.</p>
      <div class="cta-grid">
${ctaCards().map((c) => `        <a class="cta" href="${esc(c.href)}" rel="noopener"><p class="t">${esc(c.t)}</p><p class="d">${esc(c.d)}</p><span class="go">${esc(c.go)}</span></a>`).join("\n")}
      </div>
    </section>

    <section class="section">
      <h2 style="font-size:1.15rem">이어서 읽을 칼럼</h2>
      <ul class="datelist">
${related.map((r) => `        <li><a href="${rel(`/academy/${r.date}.html`)}"><span class="d">${esc(r.date.slice(5))}</span><span class="t">${esc(r.column.title)}</span></a></li>`).join("\n")}
      </ul>
      <p class="tiny muted" style="margin-top:14px">학원 게임 데모가 궁금하면 <a href="${esc(DEMO_URL)}" rel="noopener">배틀링고 학원 데모</a>를 열어 보세요.</p>
    </section>
  </div>
</main>
${footer("ko")}
<script>${COPY_JS}</script>`;

  return page({
    lang: "ko",
    headHtml: head({
      lang: "ko",
      title,
      description,
      canonical,
      ogType: "article",
      keywords: [...column.keywords, "학원 운영", "영어학원 원장"],
      jsonldGraph: graph,
      naverVerification: site.naverVerification || "",
    }).replace("</title>", `</title>\n<meta property="article:published_time" content="${date}">\n<meta property="article:section" content="학원 운영">`),
    body,
  });
}

export function renderColumnArchive(dates, { today = seoulToday() } = {}) {
  const canonical = abs("/academy/columns/");
  const listed = dates.filter((d) => d <= today);
  const latest = listed.slice(-1)[0] || dates[dates.length - 1];
  const title = "영어학원 운영 칼럼 — 원장님이 매일 읽는 실무 글";
  const description = "초등·중등 영어학원 운영에 바로 쓰는 실무 칼럼. 원생 이탈 방지, 학부모 상담, 숙제·결석 관리, AI 수업 도입까지 매일 한 편씩 올라옵니다.";
  const graph = [
    {
      "@type": "CollectionPage",
      "@id": `${canonical}#collection`,
      url: canonical,
      name: title,
      description,
      inLanguage: "ko",
      isPartOf: { "@id": `${abs("/")}#website` },
      hasPart: listed.slice(-30).map((d) => ({ "@type": "BlogPosting", headline: columnFor(d).title, url: abs(`/academy/${d}.html`), datePublished: d })),
    },
    siteNode(),
    breadcrumbNode([
      { name: "배틀링고 학습", url: abs("/") },
      { name: "원장님 칼럼", url: canonical },
    ]),
  ];
  const body = `${header("/academy/columns/", "ko")}
<main id="main">
  <div class="narrow">
    <section class="hero">
      <span class="kicker"><span class="dot"></span>학원 운영 칼럼 · ${listed.length}편</span>
      <h1>영어학원 운영 칼럼</h1>
      <p class="lede">초등·중등 영어학원 원장님이 매일 아침 읽는 실무 글입니다. 원생 이탈, 학부모 상담, 숙제·결석 관리, AI 수업 도입처럼 오늘 바로 쓸 수 있는 것만 다룹니다.</p>
      <p style="margin:18px 0 0"><a class="btn" href="${rel(`/academy/${latest}.html`)}">오늘의 칼럼 읽기 · ${esc(formatKo(latest))} →</a></p>
      <p class="tiny muted" style="margin:12px 0 0">각 글에는 <strong>네이버 블로그용 글 복사</strong> 버튼이 있습니다. 학원 블로그에 그대로 붙여넣고 사진만 더하세요.</p>
    </section>
    <section class="section">
      <h2 style="font-size:1.15rem">전체 칼럼</h2>
      <ul class="datelist">
${[...listed].reverse().map((d) => `        <li><a href="${rel(`/academy/${d}.html`)}"><span class="d">${esc(d.slice(5))}</span><span class="t">${esc(columnFor(d).title)}${d === today ? " · 오늘" : ""}</span></a></li>`).join("\n")}
      </ul>
      <div class="cta-grid" style="margin-top:26px">
${ctaCards().map((c) => `        <a class="cta" href="${esc(c.href)}" rel="noopener"><p class="t">${esc(c.t)}</p><p class="d">${esc(c.d)}</p><span class="go">${esc(c.go)}</span></a>`).join("\n")}
      </div>
    </section>
  </div>
</main>
${footer("ko")}`;
  return page({
    lang: "ko",
    headHtml: head({
      lang: "ko",
      title,
      description,
      canonical,
      keywords: ["영어학원 운영", "학원 원장 칼럼", "학원 학부모 상담", "학원 원생 관리", "학원 관리 프로그램"],
      jsonldGraph: graph,
      naverVerification: site.naverVerification || "",
    }),
    body,
  });
}

/* ---------------------------------------------------------------- files & CLI */

export async function readColumnDates() {
  if (!existsSync(OUT_DIR)) return [];
  const files = await readdir(OUT_DIR);
  return files
    .filter((name) => /^\d{4}-\d{2}-\d{2}\.html$/.test(name))
    .map((name) => name.replace(".html", ""))
    .sort();
}

async function main(argv) {
  const arg = (name) => {
    const i = argv.indexOf(`--${name}`);
    return i === -1 ? null : argv[i + 1] ?? "";
  };
  const outDir = arg("out") ? path.resolve(ROOT, arg("out")) : OUT_DIR;

  if (argv.includes("--list")) {
    const dates = await readColumnDates();
    console.log(`${dates.length} column pages (${dates[0] || "-"} … ${dates[dates.length - 1] || "-"}), topic pool ${COLUMNS.length}`);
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
    dates = dateRange(today, addDays(today, Number(arg("ahead"))));
  } else {
    dates = [today];
  }

  if (dates.length > COLUMNS.length) {
    throw new Error(`asked for ${dates.length} days but the topic pool has ${COLUMNS.length} columns — add topics to scripts/academy-column-topics.mjs`);
  }

  const existing = await readColumnDates();
  const all = [...new Set([...existing, ...dates])].sort();

  await mkdir(outDir, { recursive: true });
  for (const date of dates) {
    await writeFile(path.join(outDir, `${date}.html`), renderColumnPage(date, columnFor(date), all));
  }
  await mkdir(path.join(outDir, "columns"), { recursive: true });
  await writeFile(path.join(outDir, "columns", "index.html"), renderColumnArchive(all, { today }));

  console.log(`academy columns: wrote ${dates.length} page(s) for ${dates[0]} … ${dates[dates.length - 1]} (+ hub of ${all.length})`);
  console.log(`  topic pool ${COLUMNS.length} · ${hash32("ok") ? "deterministic rotation" : ""}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(`academy columns failed: ${error.message}`);
    process.exit(1);
  });
}
