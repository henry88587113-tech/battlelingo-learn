# 🏝️ Dokdo 3D Adventure (독도 3D 어드벤처)

A 0-cost, self-contained Three.js prototype for international learners: arrive at Incheon Airport,
explore Seoul, sail the East Sea on the Dokdo Ferry, and reach Dokdo — answering short Korean
quizzes (2 per stage, 4-choice, exactly one correct answer) to earn stamps and a
**Dokdo Honorary Explorer** certificate.

- **Live:** https://henry88587113-tech.github.io/battlelingo-learn/dokdo-3d/
- **Source folder:** `public/dokdo-3d/` (copied to `dist/dokdo-3d/` by `scripts/build.mjs`)
- **No build step, no server, no paid assets:** Three.js r160 is vendored (`vendor/three.module.min.js`),
  all models/textures are procedural (geometry + canvas textures), sounds are synthesized with Web Audio,
  the UI font (Baloo 2, OFL) is bundled as a 33 KB woff2.

## Stages

| # | Stage | NPC | Korean quiz theme | Reward |
|---|-------|-----|-------------------|--------|
| 1 | Incheon Airport (터미널·수하물·ICN 관제탑) | Officer Min | Greetings (안녕하세요, 감사합니다) | 🛂 Entry stamp → gate to Seoul |
| 2 | Seoul (광화문·경복궁·세종대왕상·남산타워) | Jiyeon | Basic words (문, 물) | 🏯 Stamp → gate to East Sea Port |
| 3 | East Sea Port (등대·여객선 독도호) | Captain Park | Sea words (배, 바다) | ⛴️ Stamp → board the Dokdo Ferry & sail past Ulleungdo |
| 4 | Dokdo (동도 등대·서도·태극기·독도 표지석) | Guard Kim | Culture (독도, 태극기) | 🏝️ Confetti + fanfare + certificate + funnel links (말문클릭 / 배틀링고) |

## Controls

- **Desktop:** `WASD` / Arrow keys move · `Space` jump · drag to rotate the camera · `E` or click to talk / quiz / enter.
- **Mobile / touch:** bottom-left virtual joystick · one-finger drag on the scene to look around ·
  big context `Talk / Quiz / Enter` button + `Jump` button · `🚢 Board Dokdo Ferry` button after the captain's quiz.
- **UI:** English by default with a `한국어` / `EN` toggle (top-right), sound mute toggle, HUD with
  location, nickname (editable), 4 stamps and a one-line control guide.

## Files

```
public/dokdo-3d/
  index.html            UI markup (HUD, quiz modal, name modal, certificate, controls)
  css/dokdo.css         bright cartoon UI (responsive; desktop + 390px phones)
  js/main.js            game loop, input (keyboard/joystick/camera drag), quiz flow, sailing cutscene, certificate, confetti
  js/world.js           procedural world: sky, ocean shader, clouds, gulls, 4 stage areas, Dokdo Ferry, Ulleungdo
  js/avatar.js          cute low-poly avatar builder + outfits (player, officer, hanbok, captain, guard) + walk/jump/wave animation
  js/textures.js        canvas-drawn signs, name tags, Taegeukgi, ferry hull art, wooden planks
  js/data.js            bilingual stage/NPC dialogue + 8 quiz questions (one correct option each)
  js/i18n.js            EN / KO UI strings
  js/audio.js           Web Audio synth: ding, buzzer, stamp, ship horn, fanfare, portal chime
  vendor/three.module.min.js   Three.js r160 (MIT)
  vendor/fonts/baloo2-latin.woff2  Baloo 2 latin subset (OFL)
```

## Performance & robustness

- Software WebGL (SwiftShader / llvmpipe) is detected and gets a lighter profile (pixel ratio 1,
  no MSAA, 1024 shadow map, PCF shadows).
- Instanced/merged-free low-poly geometry: ~40k triangles, ~150–180 draw calls per frame;
  only the current stage group is visible (other areas & far props are hidden / outside the fog).
- WebGL context loss is handled: a toast appears and the scene re-renders after the context is restored
  (textures & materials are re-uploaded).
- Debug/QA hooks: `window.dokdo.getState()` and `window.dokdo._qa.{enterStage,completeStage,boardFerry}`.
