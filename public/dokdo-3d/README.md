# 🏝️ Dokdo 3D Adventure (독도 3D 어드벤처) — v2

A 0-cost, self-contained Three.js sample for international learners: arrive at Incheon Airport,
explore Seoul, sail the East Sea on the Dokdo Ferry, and reach Dokdo — completing **10 Korean
missions in 5 question types** (4-choice · picture click · sentence order · fill in the blank ·
voice speaking) to earn stamps and a **Dokdo Honorary Explorer** certificate.

- **Live:** https://henry88587113-tech.github.io/battlelingo-learn/dokdo-3d/
- **Source folder:** `public/dokdo-3d/` (copied to `dist/dokdo-3d/` by `scripts/build.mjs`)
- **Standalone sample:** it is not linked from the 말문클릭 (korean-click-flow) site menu; it stays its own page under `battlelingo-learn/dokdo-3d/`.
- **No build step, no server, no paid assets:** Three.js r160 is vendored (`vendor/three.module.min.js`),
  all models/textures are procedural (geometry + canvas textures), sounds are synthesized with Web Audio,
  the UI font (Baloo 2, OFL) is bundled as a 33 KB woff2.

## v2 highlights

### 🎙️ Korean voice: listen + speak
- **🔊 Listen on every question** — reads the Korean word / sentence with the studio voice from
  `https://younggo-voice-api.vercel.app/api/tts` (edge-tts MP3, 0-cost) and falls back to the browser's
  `speechSynthesis` (ko-KR) if the request fails. The clip is cached per text.
- **Speaking mission (Stage 1 · Q1)** — “안녕하세요!” with Web Speech API recognition
  (`SpeechRecognition` / `webkitSpeechRecognition`, `lang: ko-KR`, 5 alternatives, fuzzy Korean match on
  `speak.accept`). Tap 🎤 to start/stop; live interim transcript is shown. The NPC line auto-plays once as a model pronunciation.
- **Never blocked:** if the mic is unsupported, permission is denied, nothing is heard, the speech service
  fails, or recognition silently hangs (watchdog timers at 3.5 s / 9.5 s), a big
  **[⌨️ Can't use mic? Switch to 4-choice quiz]** button appears and switches the same question to a 4-choice quiz.
  No copy of the question has two correct answers.

### 🗺️ Minimap + full route map
- A small live **minimap** (top-right on desktop, above the Jump button on phones) draws the current stage with
  your 🔵 position + heading, ❗ quest/gate markers and ✅ cleared markers.
- **Click / tap the minimap (or press `M`)** to open the **Korea Route Map**: all four stages in order
  (Incheon Airport → Seoul → East Sea Port → Dokdo), with landmarks, your position on the current stage,
  ❗ unsolved / ✅ solved gates and a “n / 10 missions solved” counter.

### 🧩 10 missions · 5 question types
| Stage | Missions |
|-------|----------|
| 1 · Incheon Airport (Officer Min) | 🎤 Speaking “안녕하세요!” · ✏️ Fill in the blank (도와주셔서 ___.) |
| 2 · Seoul (Jiyeon) | 4-choice (문) · 🖼️ Picture click (물) · 🧩 Sentence order (저는 광화문에서 사진을 찍어요.) |
| 3 · East Sea Port (Captain Park) | 4-choice (배) · ✏️ Fill in the blank (배를 타고 넓은 ___를 건너요.) |
| 4 · Dokdo (Guard Kim) | 🖼️ Picture click (태극기) · 🧩 Sentence order (독도는 대한민국의 아름다운 섬입니다.) · 4-choice (땅) |

### 🏞️ Real-landmark compositions (low-poly, 0-cost)
- **Stage 1 Incheon Airport T1** — barrel-vault **arched roof** with steel ribs & skylights, blue **glass curtain-wall**
  facade with mullions/doors/signs, control tower, a west **airfield**: painted 17/35 **runway** with edge/threshold
  lights, parallel **taxiway** with yellow centreline, apron with a parked airliner, and two **planes taking off and landing** on a 40 s loop.
- **Stage 2 Gwanghwamun Square** — wide central pedestrian plaza with lawn strips, lamps, cherry trees, twin roads with
  moving traffic and crosswalks; along the axis (far → near): **Namsan Seoul Tower** on its green mountain →
  **Gyeongbokgung Geunjeongjeon** on a two-tier terrace → **Gwanghwamun** (3 arches, dancheong, giwa tiled double roof,
  palace walls) → **King Sejong the Great** → **Admiral Yi Sun-sin** (long sword point-down) → distant Bugaksan-like mountains.
- **Stage 4 Dokdo** — twin islands: **Dongdo** (grassy plateau on sea cliffs, lighthouse hill, Taegeukgi flagpole,
  guard post, `독도 DOKDO` stone marker, wooden pier with **docking facility** — dock gate sign, bollards, life rings, tire fenders) and
  **Seodo** (sharp rocky peaks) across a visible blue strait; sea stacks, gulls, foam rings.

## Controls

- **Desktop:** `WASD` / Arrow keys move · `Space` jump · drag to rotate the camera · `E` or click to talk / answer · `M` map · `Esc` close.
- **Mobile / touch:** bottom-left virtual joystick · one-finger drag to look · big context `Talk / Quiz / Enter` button +
  `Jump` button · `🚢 Board Dokdo Ferry` after the captain's quiz · tap the minimap for the full map.
- **UI:** English by default with a `한국어` / `EN` toggle (top-right), sound mute toggle, HUD with location,
  nickname (editable), 4 stamps and a one-line control guide.

## Files

```
public/dokdo-3d/
  index.html            UI markup (HUD, minimap, quiz modal w/ 5 type containers, map modal, name, certificate, controls)
  css/dokdo.css         bright cartoon UI (responsive; desktop + 390px phones)
  js/main.js            game loop, input, 5-type quiz engine, speech mission, minimap + route map, sailing cutscene, certificate
  js/world.js           procedural world: sky, ocean shader, clouds, gulls, 4 stage areas (v2 landmarks), Dokdo Ferry, Ulleungdo
  js/mapdata.js         top-down map specs for the 4 stages + canvas renderer (minimap & route map modal)
  js/speech.js          Korean TTS (younggo-voice-api → speechSynthesis fallback) + SpeechRecognition wrapper & fuzzy match
  js/avatar.js          low-poly avatar builder + outfits + walk/jump/wave animation
  js/textures.js        canvas signs/name tags/Taegeukgi/ferry art/planks/runway markings
  js/data.js            4 stages, NPC dialogue, 10 bilingual missions (5 types, exactly one correct answer each)
  js/i18n.js            EN / KO UI strings
  js/audio.js           Web Audio synth: ding, buzzer, stamp, ship horn, fanfare, portal chime
  vendor/three.module.min.js   Three.js r160 (MIT)
  vendor/fonts/baloo2-latin.woff2  Baloo 2 latin subset (OFL)
```

## Performance & robustness

- Software WebGL (SwiftShader / llvmpipe) is detected and gets a lighter profile (pixel ratio 1, no MSAA, 1024 shadow map, PCF shadows).
- Only the current stage group is visible; the minimap redraws ~8 fps; speech clips are cached per text.
- WebGL context loss is handled (toast + texture/material re-upload).
- Debug/QA hooks: `window.dokdo.getState()` (incl. `quizType`, `quizMode`, `quizFails`, `listening`, `listenCount`, `mapOpen`,
  `solvedCount`, `missionCount`), `window.__dokdoVoice` (TTS method/status) and
  `window.dokdo._qa.{enterStage, completeStage, boardFerry, openMap, closeMap, openQuiz, playListen, drawMinimap}`.
