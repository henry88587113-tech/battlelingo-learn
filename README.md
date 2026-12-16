# BattleLingo Learn

Static lesson hub for [BattleLingo](https://battlelingo.com) — short Korean grammar guides for English-speaking learners, each ending with a one-question quiz.

- **Live site:** https://henry88587113-tech.github.io/battlelingo-learn/
- **Ten lessons (pilot):** 은/는 vs 이/가 · 을/를 · 에 vs 에서 · 안 vs 못 · 아/어요 · 와/과·하고·(이)랑 · (으)로 · 좋아요 vs 좋아해요 · 있어요/없어요 · 았어요/었어요

## How it is built

```
data/site.json          site name, canonical base URL, base path, CTA links
data/lessons.json       every lesson: slug, title, summary, quick answer, table,
                        sections, examples (Korean + romanization + English), mistake,
                        quiz (4 choices, one correct), FAQ, related slugs
data/level-test.json    5-question level test: questions (4 choices, one correct, why,
                        lesson slug) and the four ranks (score range, Korean name, level)
data/daily-questions.json   the daily challenge pool: 45 questions (4 choices, one correct,
                        a reason per wrong choice, romanization, English, explanation,
                        lesson slug) that rotate one per calendar day
public/                 styles.css, app.js (quiz + search), level-test.css,
                        level-test.js (test + canvas share card), daily.css,
                        daily.js (daily challenge + streak + share line), favicon.svg, og.png
scripts/build.mjs       generates dist/ — index, level-test/, <slug>/index.html, sitemap, robots, 404
scripts/check.mjs       post-build validation (titles, meta, JSON-LD, links, quiz)
scripts/make-og.py      redraws public/og.png (Pillow, no network)
scripts/serve.mjs       local preview of dist/ at the same base path as Pages
scripts/publish.sh      build → check → push dist/ to the gh-pages branch
scripts/reddit-radar.mjs  read-only radar: fresh r/Korean and r/TOPIK learner questions
                        that one of these lessons answers, with answer notes (no posting)
ci/github-actions-deploy.yml   optional Actions workflow (see Deployment)
```

No dependencies, no framework, no client-side rendering: every page is complete HTML.

```bash
node scripts/build.mjs     # writes dist/
node scripts/check.mjs     # validates dist/
node scripts/serve.mjs     # http://localhost:4173/battlelingo-learn/
bash scripts/publish.sh    # build + check + publish to GitHub Pages
```

## Reddit question radar

`scripts/reddit-radar.mjs` reads public r/Korean and r/TOPIK posts and comments, finds
learner questions the lessons already answer, and writes answer notes for a person to
write up in their own words. It never posts, comments, votes or messages — posting is a
person's decision, and r/Korean bans AI-written comments outright.

Reddit blocks its own JSON from datacenter IPs (403/429), so the radar reads the
Arctic Shift archive of Reddit, which is updated within minutes to a couple of hours
(Reddit's JSON is still tried as a fallback).

```bash
node scripts/reddit-radar.mjs                    # human-readable report (last 48h)
node scripts/reddit-radar.mjs --format md --out radar.md
node scripts/reddit-radar.mjs --hours 72 --comments 100 --limit 60
node scripts/reddit-radar.mjs --state state/seen-reddit.json --mark-seen --require-match
```

Seen ids live in `state/` (gitignored). `--require-match` makes the exit code 1 when
nothing new matched, so the command can gate a scheduled run; exit 2 means Reddit could
not be read.

## Deployment

GitHub Pages serves this repository from the **`gh-pages` branch** (Settings → Pages →
Deploy from a branch → `gh-pages` / root). `scripts/publish.sh` builds, verifies, and force-pushes
`dist/` there; Pages rebuilds within a minute.

`ci/github-actions-deploy.yml` is the same pipeline as a GitHub Actions workflow. It sits outside
`.github/workflows/` because the GitHub account used here has no permission to push workflow files —
move it into `.github/workflows/deploy.yml` if that permission is granted, and remove the branch
publishing step.

## The level test (/level-test/)

Five questions from polite endings to 은/는 vs 이/가, about a minute, no sign-up. The score picks
one of four ranks (Hangul Tourist 0–1, Seoul Subway Explorer 2–3, K-Drama Subtitle Breaker 4,
Honorifics Master 5). The result screen draws a 1080×1350 PNG on `<canvas>` — rank, score ring,
strengths, and what to work on — with **Download image**, **Copy share link** (`?score=N`, which
greets the next visitor with the sender's score) and the native share sheet when the browser has one.

Every question and rank lives in `data/level-test.json`. A question's `lesson` slug must exist in
`data/lessons.json`; `scripts/check.mjs` fails the build otherwise, and also checks that one rank
covers each score from 0 to 5 and that the page carries the download/copy/share controls.

## The daily challenge (/daily/)

One Korean question a day, Wordle-style: a 15-second clock, four choices, instant feedback with
the reason, a streak kept in `localStorage`, and a one-line result you can paste into X, Discord
or KakaoTalk.

- **The question rotates from the date, not from chance.** Challenge #1 is `startDate` in
  `data/daily-questions.json`; each calendar day adds one, so every visitor on the same day gets
  the same question with no backend and no database. With 45 questions a learner sees a different
  one for six weeks before the pool repeats.
- **The clock starts on the button**, after a 3-2-1 countdown. Running out of time still counts as
  the day played, which is what the streak counts — days shown up, not days won.
- **The streak lives in the browser** under the key `bl-daily-v1` (`days` keyed by `YYYY-MM-DD`,
  plus `best`). No account, no cookie, no request leaves the page; clearing site data resets it.
- **The share line** is `BattleLingo Daily #N · ⚡ 3.4s · 🔥 3-day streak` plus the page URL, copied
  with the Clipboard API and falling back to `execCommand`.

Adding a question is a matter of appending to `data/daily-questions.json`; `scripts/build.mjs`
refuses to build unless every entry has four choices, exactly one without a `why`, a romanization,
an explanation and an existing lesson slug (or `null`), and `scripts/check.mjs` re-checks the
rendered payload.

## The academy prototype (/academy/)

One engine that becomes any academy's game site: the school name, template and question set
come from `?school=&theme=` (or from the owner console's saved data).

- `/academy/` — the student arena. Three templates (`tactical`, `epic`, `academy`), four course
  tabs (학원 내신·기초 영어 · 수능 영어 · TOPIK 한국어 · 배틀링고 릴레이) and eight playable
  games: 1:1 speed duel, word-match blitz, cloze sniper, synonym/antonym duel, grammar hunt,
  sentence relay, OX blitz and a 3:3 team relay against AI teammates.
- `/academy/admin/` — the owner console: school list with ON / pause, `+ 새 학원` (name, slug,
  template → shareable link), and the director's question upload
  (`문제 | 정답 | 오답1 | 오답2 | 오답3`, one per line) that reaches all three games at once.
- `public/academy/` holds the bundle (`courses.js` packs, `store.js` data layer, `games.js`
  engine, `app.js` page, `admin/`), copied as-is to `dist/academy/` with one cache-busting stamp.
- Prototype storage is `localStorage`; the real service moves schools and questions to a server
  so every device sees the same data.

## The daily SEO pages (two tracks, generated by GitHub Actions)

Two English/Korean tracks are generated every morning with no external API, no
server and no cost. Both generators are pure functions of the date in `Asia/Seoul`,
so the same day always produces the same page, and nothing can fail from a rate
limit or an expired key.

```
scripts/generate-daily-quiz.mjs      → content/daily/YYYY-MM-DD.html     (English, Korean learners)
scripts/generate-academy-columns.mjs → content/academy/YYYY-MM-DD.html   (Korean, academy owners)
scripts/academy-column-topics.mjs    the column topic pool (40 topics)
scripts/seo-layout.mjs               shared head/JSON-LD/CSS/header/footer for both tracks
content/                             the generated pages, committed so a rebuild never loses one
```

| Track | URL | What it carries |
| --- | --- | --- |
| Daily quiz | `/daily/YYYY-MM-DD.html` and `/daily/archive/` | 3 questions (197-question pool, 65 days without a repeat), 4 choices, an answer note, `Quiz` + `LearningResource` JSON-LD, CTAs to BattleLingo · Malmun Click · Younggo |
| Academy column | `/academy/YYYY-MM-DD.html` and `/academy/columns/` | Korean column for English-academy owners, `BlogPosting` + `FAQPage` JSON-LD, Naver meta, a one-tap 「네이버 블로그용 글 복사」 button, PlayOn · Younggo CTAs |

`/academy/index.html` is the academy game prototype — the column hub deliberately
lives at `/academy/columns/` so nothing there is overwritten.

```bash
node scripts/generate-daily-quiz.mjs                     # today
node scripts/generate-daily-quiz.mjs --date 2026-12-20   # one date
node scripts/generate-daily-quiz.mjs --backfill 30       # last 30 days
node scripts/generate-daily-quiz.mjs --from 2026-12-01 --to 2026-12-31
node scripts/generate-daily-quiz.mjs --list              # what is on disk
node scripts/generate-academy-columns.mjs --ahead 7      # today .. today+7
node scripts/build.mjs && node scripts/check.mjs         # hooks the pages into dist/ + sitemap
```

`scripts/build.mjs` copies `content/` into `dist/`, regenerates both hub pages, and adds
every date to `sitemap.xml` (daily quiz `.7`, academy column `.8`). `scripts/check.mjs`
validates every generated page — title/description caps, canonical pointing at itself,
JSON-LD types, three questions with exactly three correct answers, the Naver copy
button, and every internal link — so a broken page never reaches Pages.

### Schedule

`ci/daily-seo-quiz.yml` is the workflow: every day at 00:00 UTC (09:00 KST) it generates
both pages for today, commits them to `main`, then runs `scripts/publish.sh` to deploy
`dist/` to `gh-pages`. It stays outside `.github/workflows/` because the GitHub account
used here has no permission to push workflow files; copy it to
`.github/workflows/daily-seo-quiz.yml` once that permission exists.

### Naver Search Advisor

Add the verification code from Naver Search Advisor to `data/site.json` as
`"naverVerification": "..."`; every generated page then carries the
`naver-site-verification` meta tag. `robots.txt` allows Yeti explicitly and points at
`sitemap.xml`.

## Multilingual landing pages (/ja/, /vi/, /id/, /zh/)

Four localized entrances for search visitors from Japan, Vietnam, Indonesia and mainland China.
Each is one static, light, mobile-first page with its own title/description, OG tags,
`hreflang` alternates (ja · vi · id · zh-Hans · en · x-default), JSON-LD (WebPage,
SoftwareApplication, FAQPage, BreadcrumbList) and buttons straight into the game app
(`https://henry88587113-tech.github.io/battlelingo-app/` and `…/battlelingo-app/escape`).
They are generated by `scripts/build.mjs` from `data/landing.json` and styled by
`public/landing.css`.

- **URLs:** `/ja/` (日本語) · `/vi/` (Tiếng Việt) · `/id/` (Bahasa Indonesia) · `/zh/` (简体中文) — listed in `sitemap.xml`
  with `xhtml:link` alternates, and linked from the footer of every page plus the English home.
- **App links:** carry `utm_source=seo_learn&utm_medium=organic&utm_campaign=multilang_<code>`.
- **Editing copy:** change the strings in `data/landing.json` (keep meta descriptions ≤ 160 chars
  and titles ≤ 70 chars — `scripts/check.mjs` fails otherwise), then rebuild.
- **App deep link:** `/battlelingo-app/escape` is served on GitHub Pages by `escape.html`
  (a copy of the SPA shell) so the link answers HTTP 200 instead of the 404 fallback.

## Adding a lesson

1. Append an object to `data/lessons.json` (copy an existing one; every field is required by the build and the checks).
2. Use a keyword-style slug: `eun-neun-vs-i-ga`, `e-vs-eseo`.
3. Write 3 sections, 4–6 examples with romanization, one common mistake, and a quiz with four choices and exactly one `"correct": true`.
4. Link to at least two other lessons in `related` — internal links are what make a programmatic set work as a set.
5. `node scripts/build.mjs && node scripts/check.mjs`, then commit and push. GitHub Actions rebuilds and deploys.

The index page, sitemap, internal links, prev/next pager and JSON-LD all come from the data file, so ten pages become a hundred without touching the generator.

## Moving to a custom domain

`data/site.json` holds `baseUrl` and `basePath`. When `learn.battlelingo.com` is connected to this repository, set:

```json
"baseUrl": "https://learn.battlelingo.com",
"basePath": ""
```

…add the domain in **Settings → Pages**, and push. All canonical URLs, asset paths and the sitemap follow.

## Content rules

- Written for learners whose first language is English; Korean examples always carry Revised Romanization and an English translation.
- One answer per quiz question. The explanation matters as much as the answer.
- Nothing on this site touches the live BattleLingo app; the CTA links carry `utm_source=seo_learn` so traffic from here is measurable in the quiz funnel.
