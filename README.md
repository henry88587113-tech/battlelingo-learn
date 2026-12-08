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
ci/github-actions-deploy.yml   optional Actions workflow (see Deployment)
```

No dependencies, no framework, no client-side rendering: every page is complete HTML.

```bash
node scripts/build.mjs     # writes dist/
node scripts/check.mjs     # validates dist/
node scripts/serve.mjs     # http://localhost:4173/battlelingo-learn/
bash scripts/publish.sh    # build + check + publish to GitHub Pages
```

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
