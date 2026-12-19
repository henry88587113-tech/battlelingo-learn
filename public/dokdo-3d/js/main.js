// Dokdo 3D Adventure — game loop, controls, quiz, sailing cutscene & certificate.
import * as THREE from "../vendor/three.module.min.js";
import { STAGES, TOTAL_QUESTIONS, correctIndexOf } from "./data.js";
import { translate, pick } from "./i18n.js";
import { buildWorld, AREA_X, WALK_Y } from "./world.js";
import { createAvatar, OUTFITS } from "./avatar.js";
import { SoundKit } from "./audio.js";
import { makeNameTagSprite, makeNameTagTexture, makeMarkerTexture } from "./textures.js";
import { speakKorean, stopSpeaking, createRecognizer, isRecognitionSupported, matchSpoken } from "./speech.js";
import { drawStageMap, drawLegendDot } from "./mapdata.js";

const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;

const isTouch = (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) || (navigator.maxTouchPoints || 0) > 0;
if (isTouch) document.body.classList.add("touch");

/* ------------------------------------------------------------ renderer */
// Detect software WebGL (SwiftShader / llvmpipe) so slow CPU renderers get a lighter profile.
function detectSoftwareGL() {
  try {
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl2") || c.getContext("webgl");
    if (!gl) return false;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const name = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    return /swiftshader|llvmpipe|software|basic render/i.test(name);
  } catch { return false; }
}
const softGL = detectSoftwareGL();
const pixelRatio = () => (softGL ? 1 : Math.min(window.devicePixelRatio || 1, isTouch ? 1.6 : 2));

const canvas = $("scene");
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: !isTouch && !softGL, powerPreference: "high-performance" });
} catch (err) {
  $("loading-text").textContent = "WebGL is not available on this device :(";
  throw err;
}
renderer.setPixelRatio(pixelRatio());
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = softGL ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
// Software GL is slow: refresh the shadow map every few frames instead of every frame.
if (softGL) renderer.shadowMap.autoUpdate = false;
let shadowTick = 0;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); showToast("3D paused — restoring graphics…", 2500); });
canvas.addEventListener("webglcontextrestored", () => {
  // Re-upload every texture & material after a context restore: textures that were being
  // uploaded right as the context dropped would otherwise come back blank.
  try {
    const seenMat = new Set();
    const seenTex = new Set();
    scene.traverse((o) => {
      if (!o.material) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        if (seenMat.has(m)) continue;
        seenMat.add(m);
        for (const k of Object.keys(m)) {
          const v = m[k];
          if (v && v.isTexture && !seenTex.has(v)) { seenTex.add(v); v.needsUpdate = true; }
        }
        m.needsUpdate = true;
      }
    });
  } catch { /* ignore */ }
  showToast("3D graphics restored! ✨", 1500);
});

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 1400);
camera.position.set(0, 9, 24);

const hemi = new THREE.HemisphereLight(0xe6f6ff, 0xa8d8b0, 1.0);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff2d8, 2.25);
sun.castShadow = true;
sun.shadow.mapSize.set(isTouch || softGL ? 1024 : 2048, isTouch || softGL ? 1024 : 2048);
sun.shadow.camera.left = -48; sun.shadow.camera.right = 48;
sun.shadow.camera.top = 48; sun.shadow.camera.bottom = -48;
sun.shadow.camera.near = 1; sun.shadow.camera.far = 190;
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.03;
scene.add(sun);
scene.add(sun.target);

/* ------------------------------------------------------------- world */
const world = buildWorld(scene);
const sound = new SoundKit();

/* ------------------------------------------------------------ player */
const player = {
  x: 0, z: 0, yaw: Math.PI, vy: 0, jumpY: 0, grounded: true, speed: 0, walkPhase: 0,
  control: true,
};
const playerAvatar = createAvatar({ ...OUTFITS.player });
scene.add(playerAvatar.group);
playerAvatar.group.traverse((o) => { if (o.isMesh) o.castShadow = true; });
player.tag = makeNameTagSprite("Explorer", { accent: "#ff6b4a" });
player.tag.position.set(0, 3.32, 0);
player.tag.scale.set(2.15, 0.54, 1);
playerAvatar.group.add(player.tag);
playerAvatar.baseY = WALK_Y;

const cam = { yaw: 0, pitch: 0.24, dist: 12.2 };
// Portrait phones have a narrow horizontal field of view — pull the camera back a bit.
const camDistance = () => (isTouch ? cam.dist * 1.44 : cam.dist);
const camLook = new THREE.Vector3();
const _desired = new THREE.Vector3();
const _look = new THREE.Vector3();

/* ------------------------------------------------------------- state */
const state = {
  stageIndex: 0,
  stamps: [false, false, false, false],
  nickname: "Explorer",
  lang: "en",
  muted: false,
  sailingProgress: 0,
  locOverride: null,
  listenCount: 0,
  qSolved: new Set(),
};
let phase = "play"; // play | quiz | map | boarding | sailing | arrivingHop | transition | certificate
let quiz = null;
let near = null;
let transitioning = false;
let bannerTimer = null;
let toastTimer = null;
let sailState = null;
let sailResolve = null;
let wakeTimer = 0;
let forceActionRefresh = false;

/* ------------------------------------------------------------- i18n */
const t = (key, vars) => translate(state.lang, key, vars);
const pk = (field) => pick(state.lang, field);
const txt = (el, s) => { if (el && el.textContent !== s) el.textContent = s; };

/* ------------------------------------------------------------- DOM refs */
const locName = $("loc-name");
const nickText = $("nick-text");
const stampRow = $("stamp-row");
const stampCount = $("stamp-count");
const langBtn = $("lang-btn");
const soundBtn = $("sound-btn");
const guideText = $("guide-text");
const banner = $("banner");
const bannerKicker = $("banner-kicker");
const bannerTitle = $("banner-title");
const bannerSub = $("banner-sub");
const sailUi = $("sail-ui");
const sailText = $("sail-text");
const sailPct = $("sail-pct");
const sailFill = $("sail-fill");
const sailNote = $("sail-note");
const sailShip = document.querySelector(".sail-ship");
const toastEl = $("toast");
const joystick = $("joystick");
const joyKnob = $("joy-knob");
const btnAction = $("btn-action");
const actionIcon = $("action-icon");
const actionLabel = $("action-label");
const btnJump = $("btn-jump");
const jumpLabel = $("jump-label");
const btnFerry = $("btn-ferry");
const ferryLabel = $("ferry-label");
const fadeEl = $("fade");
const loading = $("loading");
const quizModal = $("quiz-modal");
const quizClose = $("quiz-close");
const quizNpcEmoji = $("quiz-npc-emoji");
const quizNpcName = $("quiz-npc-name");
const quizTag = $("quiz-tag");
const quizProgress = $("quiz-progress");
const quizDialogue = $("quiz-dialogue");
const quizBody = $("quiz-body");
const quizPhrase = $("quiz-phrase");
const quizRo = $("quiz-ro");
const quizQuestion = $("quiz-question");
const quizOptions = $("quiz-options");
const quizFeedback = $("quiz-feedback");
const quizExplain = $("quiz-explain");
const quizNext = $("quiz-next");
const quizReward = $("quiz-reward");
const nameModal = $("name-modal");
const nameInput = $("name-input");
const nameTitle = $("name-title");
const nameLabel = $("name-label");
const nameSave = $("name-save");
const nameCancel = $("name-cancel");
const nameClose = $("name-close");
const certModal = $("cert-modal");
const certRibbon = $("cert-ribbon");
const certTitle = $("cert-title");
const certSub = $("cert-sub");
const certIntro = $("cert-intro");
const certName = $("cert-name");
const certBody = $("cert-body");
const certStamps = $("cert-stamps");
const certDate = $("cert-date");
const certSeal = $("cert-seal");
const certClose = $("cert-close");
const confettiCanvas = $("confetti");

const markerTexTodo = makeMarkerTexture("todo");
const markerTexDone = makeMarkerTexture("done");

/* ------------------------------------------------------------- tiny tweens */
const tweens = [];
const easeInOut = (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
const easeOut = (k) => 1 - Math.pow(1 - k, 3);
function tween(duration, fn, ease = easeInOut) {
  return new Promise((resolve) => tweens.push({ t: 0, d: duration, fn, ease, resolve }));
}
function updateTweens(dt) {
  for (let i = tweens.length - 1; i >= 0; i--) {
    const tw = tweens[i];
    tw.t += dt;
    const k = Math.min(1, tw.t / tw.d);
    tw.fn(tw.ease(k), k);
    if (k >= 1) { tweens.splice(i, 1); tw.resolve(); }
  }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ------------------------------------------------------------- stage helpers */
const getArea = (idx = state.stageIndex) => world.areas[STAGES[idx].id];

function canStand(area, lx, lz) {
  const r = area.walkRadius;
  let walk = lx * lx + lz * lz <= r * r;
  if (!walk && area.rects) {
    for (const rc of area.rects) if (lx >= rc.x1 && lx <= rc.x2 && lz >= rc.z1 && lz <= rc.z2) { walk = true; break; }
  }
  if (!walk) return false;
  const rad = 0.42;
  for (const c of area.colliders) {
    const dx = lx - c.x, dz = lz - c.z;
    if (dx * dx + dz * dz < (c.r + rad) * (c.r + rad)) return false;
  }
  const n = area.npcCollider;
  if (n && n.r > 0) {
    const dx = lx - n.x, dz = lz - n.z;
    if (dx * dx + dz * dz < (n.r + rad) * (n.r + rad)) return false;
  }
  return true;
}

function snapCamera() {
  const gy = WALK_Y + player.jumpY;
  _look.set(player.x, gy + 2.7, player.z);
  const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  const dist = camDistance();
  camera.position.set(player.x + Math.sin(cam.yaw) * cp * dist, gy + 2.7 + sp * dist, player.z + Math.cos(cam.yaw) * cp * dist);
  camLook.copy(_look);
  camera.lookAt(camLook);
}

function enterStage(idx) {
  state.stageIndex = idx;
  state.sailingProgress = 0;
  state.locOverride = null;
  const stage = STAGES[idx];
  const area = getArea(idx);
  for (const id of Object.keys(world.areas)) world.areas[id].group.visible = id === stage.id;

  const ox = AREA_X[stage.id];
  player.x = ox + stage.spawn.x;
  player.z = stage.spawn.z;
  player.jumpY = 0; player.vy = 0; player.grounded = true; player.speed = 0;
  player.yaw = stage.spawn.yaw + Math.PI;
  cam.yaw = stage.spawn.yaw;
  cam.pitch = 0.24;

  // make sure the avatar lives in the scene
  if (playerAvatar.group.parent !== scene) {
    world.ferry.body.remove(playerAvatar.group);
    scene.add(playerAvatar.group);
  }
  playerAvatar.setWave(false);
  playerAvatar.baseY = WALK_Y;
  playerAvatar.group.visible = true;
  snapCamera();

  // NPC reset
  const done = state.stamps[idx];
  area.npc.group.position.set(area.npcPos.x, WALK_Y, area.npcPos.z);
  area.npc.group.rotation.y = stage.id === "dokdo" ? -Math.PI / 2 : 0;
  area.npcCollider.x = done ? area.sidePos.x : area.npcPos.x;
  area.npcCollider.z = done ? area.sidePos.z : area.npcPos.z;
  if (done) area.npc.group.position.set(area.sidePos.x, WALK_Y, area.sidePos.z);
  updateNpcMarker(idx);
  if (area.portal) area.portal.setUnlocked(!!state.stamps[idx]); // restored stage: gate already open

  near = null;
  updateHUD();
  updateActionButton(true);
  updateFerryButton();
  showBanner(stage);
  saveProgress();
}

function updateNpcMarker(idx) {
  const area = getArea(idx);
  area.npc.markerMat.map = state.stamps[idx] ? markerTexDone : markerTexTodo;
  area.npc.markerMat.needsUpdate = true;
}

function showBanner(stage) {
  bannerKicker.textContent = pk(stage.kicker);
  bannerTitle.textContent = pk(stage.title);
  bannerSub.textContent = pk(stage.subtitle);
  banner.classList.add("show");
  document.body.classList.add("banner-on");
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => { banner.classList.remove("show"); document.body.classList.remove("banner-on"); }, 3200);
}

function renderStamps(popIndex = -1) {
  stampRow.innerHTML = "";
  STAGES.forEach((s, i) => {
    const slot = document.createElement("span");
    slot.className = "stamp-slot" + (state.stamps[i] ? " got" : "") + (i === popIndex ? " pop" : "");
    slot.textContent = s.stampIcon;
    slot.title = pick(state.lang, s.name);
    stampRow.appendChild(slot);
  });
  stampCount.textContent = `${state.stamps.filter(Boolean).length}/${STAGES.length}`;
}

function updateHUD() {
  const stage = STAGES[state.stageIndex];
  txt(locName, state.locOverride ?? pk(stage.name));
  txt(nickText, state.nickname);
  renderStamps();
  txt(langBtn, t("hud.langButton"));
  txt(soundBtn, state.muted ? "🔇" : "🔊");
  soundBtn.title = t(state.muted ? "hud.soundOff" : "hud.soundOn");
  txt(guideText, isTouch ? t("hud.guideTouch") : t("hud.guideDesktop"));
  txt(jumpLabel, t("jump"));
  txt(ferryLabel, t("ferry.board"));
  $("nick-chip").title = t("hud.nickTitle");
}

function updateActionButton(force = false) {
  let icon = "", label = "";
  if (phase === "play" && near) {
    const idx = state.stageIndex;
    if (near.type === "npc") {
      icon = "💬";
      label = state.stamps[idx] ? t("action.talk") : t("action.quiz");
    } else if (near.type === "portal") {
      if (state.stamps[idx]) { icon = "🚪"; label = t("action.enter"); }
      else { icon = "🔒"; label = t("action.locked"); }
    } else if (near.type === "ferry") {
      if (state.stamps[2]) { icon = "🚢"; label = t("action.board"); }
      else { icon = "🔒"; label = t("action.locked"); }
    }
  }
  if (!label) {
    if (!btnAction.hidden) btnAction.hidden = true;
    return;
  }
  if (btnAction.hidden || force || actionLabel.textContent !== label) {
    btnAction.hidden = false;
    txt(actionIcon, icon);
    txt(actionLabel, label);
  }
}

function updateFerryButton() {
  const show = phase === "play" && state.stageIndex === 2 && state.stamps[2];
  if (btnFerry.hidden === show) btnFerry.hidden = !show;
}

function showToast(text, ms = 3000) {
  toastEl.textContent = text;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), ms);
}

/* ------------------------------------------------------------- progress save (session resume) */
const SAVE_KEY = "dokdo3d.v2.progress";
function saveProgress() {
  try {
    sessionStorage.setItem(SAVE_KEY, JSON.stringify({
      v: 2,
      stage: state.stageIndex,
      stamps: state.stamps.map(Boolean),
      qSolved: [...state.qSolved],
      nickname: state.nickname,
      lang: state.lang,
    }));
  } catch { /* storage may be unavailable (private mode) */ }
}
function loadProgress() {
  try {
    const raw = sessionStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw);
    if (!d || d.v !== 2) return null;
    return d;
  } catch { return null; }
}
window.addEventListener("beforeunload", () => { if (phase !== "transition") saveProgress(); });

/* ------------------------------------------------------------- input */
const keys = new Set();
const joy = { x: 0, y: 0 };

window.addEventListener("keydown", (e) => {
  const tag = e.target && e.target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA") {
    if (e.code === "Enter" || e.code === "Escape") {
      if (!nameModal.hidden) { e.preventDefault(); if (e.code === "Enter") saveName(); else closeName(); }
      else if (!certModal.hidden) { if (e.code === "Escape") closeCertificate(); }
    }
    return;
  }
  if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault();
  sound.unlock();
  if (e.repeat) { keys.add(e.code); return; }
  keys.add(e.code);

  if (e.code === "Space") {
    if (phase === "play") doJump();
  } else if (e.code === "KeyE") {
    if (!quizModal.hidden) {
      if (!quizNext.hidden) quizNext.click();
      else if (!quizReward.hidden) { const b = quizReward.querySelector("button"); if (b) b.click(); }
    } else if (certModal.hidden && nameModal.hidden) {
      triggerAction();
    }
  } else if (e.code === "KeyM") {
    if (!mapModal.hidden) closeMap();
    else if (quizModal.hidden && certModal.hidden && nameModal.hidden && phase === "play") openMap();
  } else if (e.code === "Escape") {
    if (!mapModal.hidden) closeMap();
    else if (!quizModal.hidden) closeQuiz();
    else if (!nameModal.hidden) closeName();
  }
});
window.addEventListener("keyup", (e) => keys.delete(e.code));
window.addEventListener("blur", () => { keys.clear(); resetJoy(); });

function doJump() {
  if (phase !== "play" || !player.control || !player.grounded) return;
  player.vy = 7.6;
  player.grounded = false;
  sound.unlock();
  sound.jump();
}
btnJump.addEventListener("click", (e) => { e.preventDefault(); doJump(); });
btnJump.addEventListener("pointerdown", (e) => e.preventDefault());

/* ---- virtual joystick (pointer events cover both touch & mouse) */
const joyState = { id: null };
function resetJoy() {
  joy.x = 0; joy.y = 0; joyState.id = null;
  joyKnob.style.transform = "translate(0px, 0px)";
}
function updateJoy(e) {
  const r = joystick.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const max = r.width * 0.33;
  let dx = e.clientX - cx, dy = e.clientY - cy;
  const len = Math.hypot(dx, dy);
  if (len > max) { dx = dx / len * max; dy = dy / len * max; }
  joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
  let jx = dx / max, jy = dy / max;
  if (Math.hypot(jx, jy) < 0.14) { jx = 0; jy = 0; }
  joy.x = jx; joy.y = jy;
}
joystick.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  sound.unlock();
  joyState.id = e.pointerId;
  try { joystick.setPointerCapture(e.pointerId); } catch { /* ignore */ }
  updateJoy(e);
});
joystick.addEventListener("pointermove", (e) => {
  if (joyState.id !== e.pointerId) return;
  e.preventDefault();
  updateJoy(e);
});
const endJoy = (e) => { if (joyState.id === e.pointerId) resetJoy(); };
joystick.addEventListener("pointerup", endJoy);
joystick.addEventListener("pointercancel", endJoy);

/* ---- camera drag on canvas + click-to-talk */
let drag = null;
canvas.addEventListener("pointerdown", (e) => {
  sound.unlock();
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0, type: e.pointerType };
  try { canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
});
canvas.addEventListener("pointermove", (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  drag.x = e.clientX; drag.y = e.clientY;
  drag.moved += Math.abs(dx) + Math.abs(dy);
  if (phase === "play" || phase === "certificate") {
    if (!state.certificateOpen) {
      cam.yaw -= dx * 0.0055;
      cam.pitch = clamp(cam.pitch + dy * 0.004, 0.14, 1.02);
    }
  }
});
const endDrag = (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  const wasClick = drag.moved < 6 && drag.type === "mouse";
  drag = null;
  if (wasClick && phase === "play" && near && quizModal.hidden && certModal.hidden && nameModal.hidden) triggerAction();
};
canvas.addEventListener("pointerup", endDrag);
canvas.addEventListener("pointercancel", () => { drag = null; });

/* ------------------------------------------------------------- actions */
function triggerAction() {
  if (phase !== "play" || !near) return;
  if (!quizModal.hidden || !nameModal.hidden || !certModal.hidden) return;
  const idx = state.stageIndex;
  const stage = STAGES[idx];
  const area = getArea(idx);
  sound.unlock();
  if (near.type === "npc") {
    if (state.stamps[idx]) {
      sound.click();
      if (idx === 3) openCertificate(); // show your Dokdo Honorary Explorer certificate again
      else showToast(pk(stage.npc.done), 2800);
    } else {
      openQuiz();
    }
  } else if (near.type === "portal") {
    if (state.stamps[idx]) goNextStage();
    else { sound.wrong(); showToast(state.lang === "ko" ? stage.gate.lockedToastKo : stage.gate.lockedToast); }
  } else if (near.type === "ferry") {
    if (state.stamps[2]) boardFerry();
    else { sound.wrong(); showToast(t("toast.ferryLocked")); }
  }
}
btnAction.addEventListener("click", (e) => { e.preventDefault(); triggerAction(); });
btnFerry.addEventListener("click", (e) => { e.preventDefault(); boardFerry(); });

/* ------------------------------------------------------------- quiz UI (v2: 5 question types) */
const TYPE_ICON = { choice: "🔤", image: "🖼️", order: "🧩", blank: "✏️", speak: "🎤" };
const quizPhraseBox = $("quiz-phrase-box");
const quizListen = $("quiz-listen");
const quizListenLabel = $("quiz-listen-label");
const quizExtra = $("quiz-extra");
const speakPanel = $("speak-panel");
const speakTip = $("speak-tip");
const speakBtn = $("speak-btn");
const speakMic = $("speak-mic");
const speakBtnLabel = $("speak-btn-label");
const speakStatus = $("speak-status");
const speakHearing = $("speak-hearing");
const speakFallback = $("speak-fallback");

function qType(q) {
  return q.type || (q.speak ? "speak" : "choice");
}

function openQuiz() {
  const idx = state.stageIndex;
  quiz = {
    idx, qIdx: 0, wrong: new Set(), solved: false, mode: "choice", forcedChoice: false,
    fails: 0, listening: false, lastHeard: "", speechGotResult: false, speechError: false,
    solvedHeard: "", recognizer: null, recToken: 0, autoplay: -1, order: null, orderTimer: null,
  };
  phase = "quiz";
  keys.clear(); resetJoy();
  updateActionButton();
  updateFerryButton();
  quizReward.hidden = true;
  quizReward.innerHTML = "";
  quizBody.hidden = false;
  renderQuiz();
  quizModal.hidden = false;
  sound.click();
}

function resetQuestionState() {
  stopListening(true);
  stopSpeaking();
  listenSeq += 1;
  if (quizListen) { quizListen.classList.remove("playing"); txt(quizListenLabel, t("quiz.listen")); }
  if (quiz.orderTimer) { clearTimeout(quiz.orderTimer); quiz.orderTimer = null; }
  document.body.classList.remove("speak-solved");
  quiz.wrong.clear();
  quiz.solved = false;
  quiz.forcedChoice = false;
  quiz.fails = 0;
  quiz.lastHeard = "";
  quiz.solvedHeard = "";
  quiz.speechGotResult = false;
  quiz.speechError = false;
  quiz.order = null;
}

function renderQuiz() {
  if (!quiz) return;
  stopListening(true);
  const stage = STAGES[quiz.idx];
  const q = stage.questions[quiz.qIdx];
  const type = qType(q);
  const speakMode = type === "speak" && !quiz.forcedChoice;
  quiz.mode = speakMode ? "speak" : "choice";

  txt(quizNpcEmoji, stage.npc.emoji);
  txt(quizNpcName, pk(stage.npc.name));
  txt(quizTag, t("quiz.type." + (speakMode ? "speak" : type === "speak" ? "choice" : type)));

  // progress dots
  quizProgress.innerHTML = "";
  stage.questions.forEach((_, i) => {
    const d = document.createElement("span");
    d.className = "q-dot" + (i === quiz.qIdx ? " on" : i < quiz.qIdx ? " done" : "");
    quizProgress.appendChild(d);
  });
  const pTxt = document.createElement("span");
  pTxt.textContent = t("quiz.progress", { n: quiz.qIdx + 1, total: stage.questions.length });
  pTxt.style.marginLeft = "4px";
  quizProgress.appendChild(pTxt);

  txt(quizDialogue, quiz.qIdx === 0
    ? pk(stage.npc.intro)
    : (state.lang === "ko" ? "좋아요! 다음 미션이에요." : "Great! Here's the next mission."));

  // ---- phrase box (focus Korean text; hidden for sentence-order)
  const hasPhraseBox = type !== "order";
  quizPhraseBox.hidden = !hasPhraseBox;
  quizPhrase.textContent = "";
  quizRo.textContent = "";
  if (hasPhraseBox) {
    if (type === "blank") {
      renderBlankSentence(q, quiz.solved ? q.answerWord : null);
      txt(quizRo, q.sentenceRo || "");
    } else {
      txt(quizPhrase, q.phrase || "");
      txt(quizRo, q.ro || "");
    }
  }

  txt(quizQuestion, speakMode ? pk(q.speak.prompt) : pk(q.prompt));

  // ---- Listen button (every Korean question)
  quizListen.dataset.text = q.listen || q.phrase || "";
  quizListen.classList.remove("playing");
  quizListen.disabled = false;
  txt(quizListenLabel, t("quiz.listen"));

  // ---- type specific body
  quizExtra.innerHTML = "";
  quizExtra.hidden = true;
  if (speakMode) {
    speakPanel.hidden = false;
    resetSpeakUi(q);
    if (quiz.solved) markSpeakSolved(q);
    else if (quiz.fails > 0) emphasizeSpeakFallback();
  } else {
    stopListening(true);
    speakPanel.hidden = true;
    document.body.classList.remove("speak-solved");
  }

  // ---- options / extra
  quizOptions.innerHTML = "";
  quizOptions.className = "quiz-options";
  quizOptions.hidden = false;
  if (speakMode) {
    quizOptions.hidden = true;
  } else if (type === "order") {
    quizOptions.hidden = true;
    buildOrderUI(q);
  } else if (type === "image") {
    quizOptions.classList.add("image-grid");
    renderImageOptions(q);
  } else {
    renderTextOptions(q);
  }

  quizExplain.hidden = true;
  quizExplain.textContent = "";
  quizNext.hidden = true;
  quizNext.textContent = t("quiz.next");
  quizFeedback.className = "quiz-feedback";
  quizFeedback.textContent = "";

  if (quiz.solved) applySolvedVisuals();

  // Autoplay the Korean line once for the speaking mission (a "model pronunciation").
  if (speakMode && quiz.autoplay !== quiz.qIdx && !state.muted && !quiz.solved) {
    quiz.autoplay = quiz.qIdx;
    const qIdx0 = quiz.qIdx;
    setTimeout(() => {
      if (quiz && quiz.idx === stageIdxSafe() && quiz.qIdx === qIdx0 && quiz.mode === "speak" && !quiz.solved) {
        playListen(q.listen || q.phrase);
      }
    }, 420);
  }
}
function stageIdxSafe() { return quiz ? quiz.idx : -1; }

function renderBlankSentence(q, filled) {
  quizPhrase.textContent = "";
  const parts = String(q.sentence || "").split("___");
  const before = document.createElement("span");
  before.textContent = parts[0] || "";
  const slot = document.createElement("span");
  slot.className = "blank-slot" + (filled ? " filled" : "");
  slot.id = "blank-slot";
  slot.textContent = filled || "___";
  const after = document.createElement("span");
  after.textContent = parts[1] || "";
  quizPhrase.append(before, slot, after);
}

function renderTextOptions(q) {
  const letters = ["A", "B", "C", "D"];
  quizOptions.innerHTML = "";
  q.options.forEach((opt, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "opt";
    btn.dataset.index = String(i);
    const letter = document.createElement("span");
    letter.className = "letter";
    letter.textContent = letters[i];
    const label = document.createElement("span");
    label.textContent = pk(opt.text);
    btn.append(letter, label);
    btn.addEventListener("click", () => onOptionClick(i));
    quizOptions.appendChild(btn);
  });
  quiz.wrong.forEach((i) => {
    const b = quizOptions.querySelector(`[data-index="${i}"]`);
    if (b) { b.classList.add("wrong"); b.disabled = true; }
  });
  if (quiz.solved) markSolvedOptions(q);
}

function renderImageOptions(q) {
  const letters = ["A", "B", "C", "D"];
  quizOptions.innerHTML = "";
  q.options.forEach((opt, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "img-opt";
    btn.dataset.index = String(i);
    const letter = document.createElement("span");
    letter.className = "letter";
    letter.textContent = letters[i];
    const emo = document.createElement("span");
    emo.className = "img-emoji";
    emo.textContent = opt.icon;
    const lab = document.createElement("span");
    lab.className = "img-label";
    lab.textContent = (quiz.solved || quiz.wrong.has(i)) ? pk(opt.label) : "";
    btn.append(letter, emo, lab);
    btn.addEventListener("click", () => onImageClick(i));
    quizOptions.appendChild(btn);
  });
  quiz.wrong.forEach((i) => {
    const b = quizOptions.querySelector(`[data-index="${i}"]`);
    if (b) { b.classList.add("wrong"); b.disabled = true; }
  });
  if (quiz.solved) markSolvedImage(q);
}

function markSolvedOptions(q) {
  const ci = correctIndexOf(q);
  quizOptions.querySelectorAll(".opt").forEach((btn, i) => {
    btn.disabled = true;
    btn.classList.remove("wrong");
    if (i === ci) btn.classList.add("correct");
    else btn.classList.add("dim");
  });
}

function markSolvedImage(q) {
  const ci = correctIndexOf(q);
  quizOptions.querySelectorAll(".img-opt").forEach((btn, i) => {
    btn.disabled = true;
    btn.classList.remove("wrong");
    const lab = btn.querySelector(".img-label");
    if (lab) lab.textContent = pk(q.options[i].label);
    if (i === ci) btn.classList.add("correct");
    else btn.classList.add("dim");
  });
}

function applySolvedVisuals() {
  if (!quiz) return;
  const stage = STAGES[quiz.idx];
  const q = stage.questions[quiz.qIdx];
  const type = qType(q);
  if (quiz.mode === "speak" && type === "speak") {
    markSpeakSolved(q);
  } else if (type === "order") {
    renderOrderUI(q);
  } else if (type === "image") {
    markSolvedImage(q);
  } else {
    markSolvedOptions(q);
    if (type === "blank") renderBlankSentence(q, q.answerWord);
  }
  quizFeedback.className = "quiz-feedback good";
  quizFeedback.textContent = t("quiz.correct");
  quizExplain.hidden = false;
  quizExplain.textContent = pk(q.explain);
  quizNext.hidden = false;
  quizNext.textContent = t("quiz.next");
}

function solveCurrent() {
  if (!quiz || quiz.solved) return;
  quiz.solved = true;
  state.qSolved.add(`${quiz.idx}:${quiz.qIdx}`);
  saveProgress();
  sound.ding();
  applySolvedVisuals();
}

function onOptionClick(i) {
  if (!quiz || quiz.solved) return;
  const q = STAGES[quiz.idx].questions[quiz.qIdx];
  const btn = quizOptions.querySelector(`[data-index="${i}"]`);
  if (!btn || btn.disabled) return;
  if (q.options[i].correct) {
    solveCurrent();
    btn.classList.add("shake");
    setTimeout(() => btn.classList.remove("shake"), 400);
  } else {
    quiz.wrong.add(i);
    btn.classList.add("wrong", "shake");
    btn.disabled = true;
    setTimeout(() => btn.classList.remove("shake"), 400);
    quizFeedback.className = "quiz-feedback bad";
    quizFeedback.textContent = t("quiz.tryAgain");
    sound.wrong();
  }
}

function onImageClick(i) {
  if (!quiz || quiz.solved) return;
  const q = STAGES[quiz.idx].questions[quiz.qIdx];
  const btn = quizOptions.querySelector(`[data-index="${i}"]`);
  if (!btn || btn.disabled) return;
  const lab = btn.querySelector(".img-label");
  if (lab) lab.textContent = pk(q.options[i].label);
  if (q.options[i].correct) {
    solveCurrent();
    btn.classList.add("shake");
    setTimeout(() => btn.classList.remove("shake"), 400);
  } else {
    quiz.wrong.add(i);
    btn.classList.add("wrong", "shake");
    btn.disabled = true;
    setTimeout(() => btn.classList.remove("shake"), 400);
    quizFeedback.className = "quiz-feedback bad";
    quizFeedback.textContent = t("quiz.tryAgain");
    sound.wrong();
  }
}

/* ---- sentence order (문장 나열) ---- */
function buildOrderUI(q) {
  if (!quiz.order) quiz.order = { placed: [] };
  quizExtra.hidden = false;
  renderOrderUI(q);
}

function renderOrderUI(q) {
  if (!quiz.order) quiz.order = { placed: [] };
  const placed = quiz.order.placed;
  quizExtra.innerHTML = "";
  const panel = document.createElement("div");
  panel.id = "order-panel";

  const ans = document.createElement("div");
  ans.id = "order-answer";
  ans.className = "order-box" + (quiz.solved ? " good" : "");
  if (!placed.length) {
    const hint = document.createElement("span");
    hint.className = "order-hint";
    hint.textContent = t("order.hint");
    ans.appendChild(hint);
  }
  placed.forEach((ti) => {
    const tk = q.tokens[ti];
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "chip placed" + (quiz.solved ? " correct" : "");
    chip.dataset.token = String(ti);
    const w = document.createElement("span");
    w.textContent = tk.word;
    const g = document.createElement("small");
    g.textContent = pk(tk.gloss);
    chip.append(w, g);
    chip.addEventListener("click", () => {
      if (!quiz || quiz.solved) return;
      const k = quiz.order.placed.indexOf(ti);
      if (k >= 0) { quiz.order.placed.splice(k, 1); sound.click(); renderOrderUI(q); }
    });
    ans.appendChild(chip);
  });

  const pool = document.createElement("div");
  pool.className = "order-pool";
  pool.id = "order-pool";
  const pl = document.createElement("div");
  pl.className = "order-pool-label";
  pl.textContent = t("order.pool");
  pool.appendChild(pl);
  q.shuffle.forEach((ti) => {
    if (placed.includes(ti) || quiz.solved) return;
    const tk = q.tokens[ti];
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "chip";
    chip.dataset.token = String(ti);
    const w = document.createElement("span");
    w.textContent = tk.word;
    const g = document.createElement("small");
    g.textContent = pk(tk.gloss);
    chip.append(w, g);
    chip.addEventListener("click", () => {
      if (!quiz || quiz.solved) return;
      quiz.order.placed.push(ti);
      sound.click();
      renderOrderUI(q);
      if (quiz.order.placed.length === q.answer.length) checkOrder(q);
    });
    pool.appendChild(chip);
  });

  panel.append(ans, pool);
  quizExtra.appendChild(panel);
}

function checkOrder(q) {
  const said = quiz.order.placed.map((ti) => q.tokens[ti].word).join(" ");
  if (said === q.answer.join(" ")) {
    solveCurrent();
    return;
  }
  sound.wrong();
  quizFeedback.className = "quiz-feedback bad";
  quizFeedback.textContent = t("order.wrong");
  const ans = document.getElementById("order-answer");
  if (ans) ans.classList.add("wrong");
  if (quiz.orderTimer) clearTimeout(quiz.orderTimer);
  quiz.orderTimer = setTimeout(() => {
    quiz.orderTimer = null;
    if (quiz && quiz.order && !quiz.solved) {
      quiz.order.placed = [];
      renderOrderUI(STAGES[quiz.idx].questions[quiz.qIdx]);
    }
  }, 750);
}

/* ---- voice speaking mission (음성 말하기) ---- */
function setSpeakStatus(text, kind = "") {
  txt(speakStatus, text);
  speakStatus.className = "speak-status" + (kind ? " " + kind : "");
}

function emphasizeSpeakFallback() {
  if (!quiz) return;
  speakFallback.classList.add("attention");
  speakFallback.textContent = quiz.fails >= 2 ? t("speak.fallbackStrong") : t("speak.fallback");
}

function resetSpeakUi(q) {
  document.body.classList.remove("speak-solved");
  speakBtn.classList.remove("listening", "done");
  speakBtn.disabled = false;
  speakBtn.hidden = false;
  txt(speakMic, "🎤");
  txt(speakBtnLabel, t("speak.tap"));
  txt(speakTip, pk(q.speak.tip));
  setSpeakStatus("");
  txt(speakHearing, "");
  speakFallback.classList.remove("attention");
  speakFallback.textContent = t("speak.fallback");
  if (!isRecognitionSupported()) {
    speakBtn.hidden = true;
    setSpeakStatus(t("speak.unsupported"), "bad");
    speakFallback.classList.add("attention");
    speakFallback.textContent = t("speak.fallbackStrong");
  }
}

function markSpeakSolved(q) {
  stopListening(true);
  document.body.classList.add("speak-solved");
  speakBtn.classList.remove("listening");
  speakBtn.classList.add("done");
  speakBtn.disabled = true;
  txt(speakMic, "✓");
  txt(speakBtnLabel, state.lang === "ko" ? "통과!" : "Passed!");
  setSpeakStatus(pk(q.speak.success), "good");
  if (quiz.solvedHeard) txt(speakHearing, t("speak.heard", { text: quiz.solvedHeard }));
  speakFallback.classList.remove("attention");
}

function clearSpeechTimers() {
  if (!quiz) return;
  if (quiz.startTimer) { clearTimeout(quiz.startTimer); quiz.startTimer = null; }
  if (quiz.resultTimer) { clearTimeout(quiz.resultTimer); quiz.resultTimer = null; }
}

function stopListening(quiet = false) {
  if (!quiz) return;
  quiz.recToken = (quiz.recToken || 0) + 1;
  clearSpeechTimers();
  const rec = quiz.recognizer;
  quiz.recognizer = null;
  const was = quiz.listening;
  quiz.listening = false;
  if (rec) { try { rec.abort(); } catch { /* ignore */ } }
  if (!quiet && was) {
    speakBtn.classList.remove("listening");
    txt(speakBtnLabel, t("speak.tap"));
  }
}

function startListening() {
  if (!quiz || quiz.solved) return;
  const q = STAGES[quiz.idx].questions[quiz.qIdx];
  if (!isRecognitionSupported()) {
    resetSpeakUi(q);
    emphasizeSpeakFallback();
    return;
  }
  stopListening(true);
  quiz.speechGotResult = false;
  quiz.speechError = false;
  const token = quiz.recToken;
  const alive = () => quiz && quiz.recToken === token;
  const rec = createRecognizer({
    lang: "ko-KR",
    onStart: () => {
      if (!alive()) return;
      quiz.listening = true;
      speakBtn.classList.add("listening");
      txt(speakBtnLabel, t("speak.stop"));
      setSpeakStatus(t("speak.listening"));
    },
    onInterim: (text) => {
      if (!alive()) return;
      quiz.lastHeard = text;
      txt(speakHearing, t("speak.hearing", { text }));
    },
    onResult: (alts) => {
      if (!alive()) return;
      handleSpeechResult(alts);
    },
    onError: (code) => {
      if (!alive()) return;
      handleSpeechError(code);
    },
    onEnd: () => {
      if (!alive()) return;
      handleSpeechEnd();
    },
  });
  if (!rec) {
    resetSpeakUi(q);
    emphasizeSpeakFallback();
    return;
  }
  quiz.recognizer = rec;
  sound.click();
  rec.start();
  // Watchdogs: some browsers silently block the microphone (no onstart / no error at all)
  quiz.startTimer = setTimeout(() => {
    if (!alive() || !quiz || quiz.solved || quiz.listening) return;
    quiz.fails += 1;
    quiz.speechError = true;
    stopListening(true);
    setSpeakStatus(t("speak.error"), "bad");
    emphasizeSpeakFallback();
  }, 3500);
  quiz.resultTimer = setTimeout(() => {
    if (!alive() || !quiz || quiz.solved || !quiz.listening) return;
    quiz.fails += 1;
    stopListening(false);
    setSpeakStatus(t("speak.noSpeech"), "bad");
    emphasizeSpeakFallback();
  }, 9500);
}

function handleSpeechResult(alts) {
  if (!quiz || quiz.solved) return;
  const q = STAGES[quiz.idx].questions[quiz.qIdx];
  clearSpeechTimers();
  quiz.speechGotResult = true;
  quiz.listening = false;
  const heard = (alts && alts[0]) || "";
  quiz.lastHeard = heard;
  txt(speakHearing, t("speak.heard", { text: heard }));
  const m = matchSpoken(alts, q.speak.accept);
  if (m) {
    quiz.solvedHeard = heard;
    solveCurrent();
  } else {
    quiz.fails += 1;
    setSpeakStatus(t("speak.tryAgain", { text: heard }), "bad");
    emphasizeSpeakFallback();
  }
}

function handleSpeechError(code) {
  if (!quiz || quiz.solved) return;
  if (code === "aborted") { quiz.listening = false; return; }
  clearSpeechTimers();
  quiz.speechError = true;
  quiz.listening = false;
  quiz.fails += 1;
  if (code === "no-speech") setSpeakStatus(t("speak.noSpeech"), "bad");
  else if (code === "not-allowed" || code === "service-not-allowed") setSpeakStatus(t("speak.denied"), "bad");
  else if (code === "audio-capture") setSpeakStatus(t("speak.noMic"), "bad");
  else if (code === "network") setSpeakStatus(t("speak.network"), "bad");
  else setSpeakStatus(t("speak.error"), "bad");
  emphasizeSpeakFallback();
}

function handleSpeechEnd() {
  if (!quiz) return;
  clearSpeechTimers();
  const was = quiz.listening;
  quiz.listening = false;
  quiz.recognizer = null;
  speakBtn.classList.remove("listening");
  txt(speakBtnLabel, t("speak.tap"));
  if (!quiz.solved && was && !quiz.speechGotResult && !quiz.speechError) {
    quiz.fails += 1;
    setSpeakStatus(t("speak.noSpeech"), "bad");
    emphasizeSpeakFallback();
  }
}

function switchToChoice() {
  if (!quiz) return;
  stopListening(true);
  quiz.forcedChoice = true;
  quiz.mode = "choice";
  sound.click();
  renderQuiz();
}

speakBtn.addEventListener("click", (e) => {
  e.preventDefault();
  if (!quiz || quiz.solved) return;
  if (quiz.listening) {
    stopListening(false);
    setSpeakStatus("");
  } else {
    startListening();
  }
});
speakFallback.addEventListener("click", (e) => { e.preventDefault(); switchToChoice(); });

/* ---- Listen (studio TTS → Web SpeechSynthesis fallback) ---- */
let listenSeq = 0;
async function playListen(text) {
  if (!text) return;
  const my = ++listenSeq;
  quizListen.classList.add("playing");
  txt(quizListenLabel, t("quiz.listening"));
  const method = await speakKorean(text, {});
  if (my !== listenSeq) return;
  quizListen.classList.remove("playing");
  txt(quizListenLabel, t("quiz.listen"));
  if (method === "unsupported" || method === "error" || method === "webspeech-error") {
    showToast(t("quiz.listenUnsupported"), 2200);
  }
  state.listenCount += 1;
}
quizListen.addEventListener("click", (e) => {
  e.preventDefault();
  const text = quizListen.dataset.text || "";
  if (text) playListen(text);
});

quizNext.addEventListener("click", () => {
  if (!quiz) return;
  const stage = STAGES[quiz.idx];
  if (quiz.qIdx < stage.questions.length - 1) {
    resetQuestionState();
    quiz.qIdx += 1;
    sound.click();
    renderQuiz();
  } else {
    showReward();
  }
});

function showReward() {
  stopListening(true);
  stopSpeaking();
  const idx = quiz.idx;
  const stage = STAGES[idx];
  quizBody.hidden = true;
  quizReward.hidden = false;
  quizReward.innerHTML = "";
  txt(quizDialogue, pk(stage.npc.done));
  const wrap = document.createElement("div");
  wrap.className = "reward";
  const stamp = document.createElement("div");
  stamp.className = "reward-stamp";
  stamp.textContent = stage.stampIcon;
  const title = document.createElement("div");
  title.className = "reward-title";
  title.textContent = t("quiz.stampTitle");
  const body = document.createElement("div");
  body.className = "reward-body";
  body.textContent = pk(stage.rewardBody);
  const dots = document.createElement("div");
  dots.className = "reward-dots";
  STAGES.forEach((s, i) => {
    const d = document.createElement("span");
    d.className = "stamp-slot" + (state.stamps[i] || i === idx ? " got" : "");
    d.textContent = s.stampIcon;
    dots.appendChild(d);
  });
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "btn-primary";
  btn.textContent = t("quiz.continue");
  btn.addEventListener("click", () => finishQuiz(idx));
  wrap.append(stamp, title, body, dots, btn);
  quizReward.appendChild(wrap);
  sound.stamp();
}

function hideQuizModal() {
  stopListening(true);
  stopSpeaking();
  listenSeq += 1;
  if (quiz && quiz.orderTimer) clearTimeout(quiz.orderTimer);
  document.body.classList.remove("speak-solved");
  quizModal.hidden = true;
  quiz = null;
  phase = "play";
  updateActionButton(true);
  updateFerryButton();
}

function closeQuiz() {
  hideQuizModal();
  quizModal.hidden = true;
}

function finishQuiz(idx) {
  hideQuizModal();
  completeStage(idx);
}

/* ------------------------------------------------------------- minimap & full route map */
const minimapBtn = $("minimap-btn");
const minimapCanvas = $("minimap");
const mapModal = $("map-modal");
const mapGrid = $("map-grid");
const mapProgress = $("map-progress");
const mapTitle = $("map-title");
const mapSub = $("map-sub");
const mapCloseBtn = $("map-close");
const mapCloseBtn2 = $("map-close2");

function localPlayer() {
  const id = STAGES[state.stageIndex].id;
  return { x: player.x - AREA_X[id], z: player.z, yaw: player.yaw };
}

function drawMinimap() {
  if (!minimapCanvas) return;
  const w = minimapCanvas.clientWidth || 168;
  const h = minimapCanvas.clientHeight || 168;
  const id = STAGES[state.stageIndex].id;
  const done = !!state.stamps[state.stageIndex];
  drawStageMap(minimapCanvas, w, h, id, {
    labels: false, pad: 4, markerR: 6.2,
    player: localPlayer(),
    npcDone: done, gateDone: done,
  });
}

function renderMapModal() {
  if (mapModal.hidden) return;
  txt(mapTitle, t("map.title"));
  txt(mapSub, t("map.subtitle"));
  txt(mapProgress, t("map.progress", { n: state.qSolved.size, total: TOTAL_QUESTIONS }));
  mapGrid.innerHTML = "";
  const cur = localPlayer();
  STAGES.forEach((stage, idx) => {
    const done = !!state.stamps[idx];
    const qDone = stage.questions.filter((_, qi) => state.qSolved.has(`${idx}:${qi}`)).length;
    const card = document.createElement("div");
    card.className = "map-stage" + (idx === state.stageIndex ? " current" : "");
    card.dataset.stage = stage.id;
    const head = document.createElement("div");
    head.className = "map-stage-head";
    const name = document.createElement("span");
    name.className = "map-stage-name";
    name.textContent = `${idx + 1}. ${pick(state.lang, stage.short)}`;
    const status = document.createElement("span");
    status.className = "map-stage-status " + (done ? "done" : "todo");
    status.textContent = done ? t("map.stageDone") : t("map.stageTodo");
    head.append(name, status);
    const cv = document.createElement("canvas");
    cv.className = "map-canvas";
    const foot = document.createElement("div");
    foot.className = "map-stage-foot";
    const qTxt = document.createElement("span");
    qTxt.textContent = `${qDone} / ${stage.questions.length}`;
    const icons = document.createElement("span");
    icons.textContent = stage.questions.map((q) => TYPE_ICON[qType(q)] || "").join(" ");
    foot.append(qTxt, icons);
    card.append(head, cv, foot);
    if (idx < STAGES.length - 1) {
      const arrow = document.createElement("span");
      arrow.className = "map-stage-arrow";
      arrow.textContent = "→";
      card.append(arrow);
    }
    mapGrid.appendChild(card);
  });
  mapGrid.querySelectorAll(".map-stage").forEach((card, idx) => {
    const cv = card.querySelector("canvas");
    const w = cv.clientWidth || 210;
    const done = !!state.stamps[idx];
    drawStageMap(cv, w, w, STAGES[idx].id, {
      labels: true, pad: 8, markerR: 7,
      player: idx === state.stageIndex ? cur : null,
      npcDone: done, gateDone: done,
    });
  });
  document.querySelectorAll(".legend-cv").forEach((cv) => drawLegendDot(cv, cv.dataset.kind));
  // a11y / QA: remember what was drawn
  mapModal.dataset.stages = STAGES.map((s) => s.id).join(",");
  mapModal.dataset.current = STAGES[state.stageIndex].id;
}

function openMap() {
  if (phase !== "play") return;
  phase = "map";
  keys.clear(); resetJoy();
  sound.unlock(); sound.click();
  updateActionButton(true);
  updateFerryButton();
  mapModal.hidden = false;
  renderMapModal();
}

function closeMap() {
  if (mapModal.hidden) return;
  mapModal.hidden = true;
  if (phase === "map") phase = "play";
  sound.click();
  updateActionButton(true);
  updateFerryButton();
}

minimapBtn.addEventListener("click", (e) => { e.preventDefault(); openMap(); });
mapCloseBtn.addEventListener("click", closeMap);
mapCloseBtn2.addEventListener("click", closeMap);
mapModal.addEventListener("click", (e) => { if (e.target === mapModal) closeMap(); });

async function completeStage(idx) {
  const stage = STAGES[idx];
  const area = getArea(idx);
  state.stamps[idx] = true;
  saveProgress();
  renderStamps(idx);
  updateNpcMarker(idx);
  updateActionButton(true);
  updateFerryButton();

  // NPC hops aside, opening the way
  const from = { x: area.npc.group.position.x, z: area.npc.group.position.z };
  const to = area.sidePos;
  const c0 = { x: area.npcCollider.x, z: area.npcCollider.z };
  tween(0.85, (k) => {
    const x = lerp(from.x, to.x, k), z = lerp(from.z, to.z, k);
    area.npc.group.position.set(x, WALK_Y + Math.sin(k * Math.PI) * 0.55, z);
    area.npcCollider.x = lerp(c0.x, to.x, k);
    area.npcCollider.z = lerp(c0.z, to.z, k);
  }, easeOut);

  if (area.portal) {
    area.portal.setUnlocked(true);
    setTimeout(() => sound.portal(), 180);
    showToast(state.lang === "ko" ? stage.gate.unlockedToast.ko : stage.gate.unlockedToast.en, 3400);
  } else if (idx === 2) {
    // ferry unlocked
    showToast(pk(stage.npc.done), 3400);
    updateFerryButton();
  } else if (idx === 3) {
    showToast(pk(stage.npc.done), 3200);
    updateFerryButton();
    setTimeout(() => startCeremony(), 900);
  }
  if (idx < 3) updateFerryButton();
}

/* ------------------------------------------------------------- stage change */
async function goNextStage() {
  if (transitioning) return;
  transitioning = true;
  phase = "transition";
  updateActionButton(true);
  updateFerryButton();
  sound.portal();
  fadeEl.classList.add("on");
  await sleep(430);
  enterStage(state.stageIndex + 1);
  await sleep(180);
  fadeEl.classList.remove("on");
  await sleep(320);
  phase = "play";
  transitioning = false;
}

/* ------------------------------------------------------------- sailing */
const easeSail = (p) => p * p * (3 - 2 * p);

async function boardFerry() {
  if (phase !== "play" || state.stageIndex !== 2 || !state.stamps[2]) return;
  phase = "boarding";
  keys.clear(); resetJoy();
  updateActionButton(true);
  updateFerryButton();
  sound.click();

  const area = world.areas.port;
  const ox = AREA_X.port;

  // 1) walk to the gangway at the end of the pier
  const bp = { x: ox + area.boardPoint.x, z: area.boardPoint.z };
  const sx = player.x, sz = player.z;
  const dist = Math.hypot(bp.x - sx, bp.z - sz);
  player.yaw = Math.atan2(bp.x - sx, bp.z - sz);
  await tween(Math.max(0.4, dist / 8.5), (k) => {
    player.x = lerp(sx, bp.x, k);
    player.z = lerp(sz, bp.z, k);
    player.speed = 7.5;
    player.walkPhase += 0.24;
  });

  // 2) hop from the pier onto the stern deck
  const ferry = world.ferry;
  const deckWorld = new THREE.Vector3();
  ferry.body.localToWorld(deckWorld.set(ferry.deckSpot.x, ferry.deckSpot.y, ferry.deckSpot.z));
  const jx = player.x, jz = player.z;
  const startJump = player.jumpY;
  const endJump = WALK_Y - deckWorld.y; // relative to WALK_Y → negative (deck slightly lower)
  player.yaw = Math.atan2(deckWorld.x - jx, deckWorld.z - jz);
  await tween(0.8, (k) => {
    player.x = lerp(jx, deckWorld.x, k);
    player.z = lerp(jz, deckWorld.z, k);
    player.jumpY = lerp(startJump, -endJump, k) + Math.sin(k * Math.PI) * 1.7;
    player.speed = 3;
    player.walkPhase += 0.2;
  });
  player.jumpY = 0; player.speed = 0;

  // attach the avatar to the ferry deck
  scene.remove(playerAvatar.group);
  ferry.body.add(playerAvatar.group);
  playerAvatar.group.position.set(ferry.deckSpot.x, ferry.deckSpot.y, ferry.deckSpot.z);
  playerAvatar.group.rotation.y = Math.PI / 2; // face the bow (+X)
  playerAvatar.baseY = ferry.deckSpot.y;
  playerAvatar.setWave(true);
  player.yaw = Math.PI / 2;

  // 3) set sail!
  phase = "sailing";
  state.locOverride = state.lang === "ko" ? "동해 → 독도" : "East Sea → Dokdo";
  updateHUD();
  sailUi.hidden = false;
  sailNote.textContent = "";
  sailNote.classList.remove("pop");
  txt(sailText, t("sail.text"));
  sailPct.textContent = "0%";
  sailFill.style.width = "0%";
  sailShip.style.left = "0%";
  sound.horn();

  const start = ferry.group.position.clone();
  const end = new THREE.Vector3(AREA_X.dokdo - 23, 0, -4.5);
  sailState = { start, end, t: 0, dur: 11.5, ulShot: false, done: false };
  world.areas.dokdo.group.visible = true;
  world.areas.port.group.visible = true;
  await new Promise((resolve) => { sailResolve = resolve; });

  // 4) arrival: hop from the stern deck onto the Dokdo pier
  phase = "arrivingHop";
  sailUi.hidden = true;
  state.locOverride = null;
  cam.yaw = STAGES[3].spawn.yaw; // camera starts gliding behind the avatar toward the island
  cam.pitch = 0.24;
  world.areas.dokdo.group.visible = true;
  world.areas.port.group.visible = false;
  sound.portal();

  const deckNow = new THREE.Vector3();
  ferry.body.localToWorld(deckNow.set(ferry.deckSpot.x, ferry.deckSpot.y, ferry.deckSpot.z));
  ferry.body.remove(playerAvatar.group);
  scene.add(playerAvatar.group);
  // snap avatar to its current world spot before the hop
  player.x = deckNow.x; player.z = deckNow.z;
  player.jumpY = deckNow.y - WALK_Y;
  playerAvatar.baseY = WALK_Y;
  playerAvatar.setWave(false);
  playerAvatar.group.rotation.y = Math.PI / 2;

  const spawnX = AREA_X.dokdo + STAGES[3].spawn.x;
  const spawnZ = AREA_X.dokdo + STAGES[3].spawn.z;
  const hopFrom = { x: player.x, z: player.z, j: player.jumpY };
  player.yaw = Math.PI / 2;
  await tween(1.05, (k) => {
    player.x = lerp(hopFrom.x, spawnX, k);
    player.z = lerp(hopFrom.z, spawnZ, k);
    player.jumpY = lerp(hopFrom.j, 0, k) + Math.sin(k * Math.PI) * 2.6;
    player.walkPhase += 0.18;
  });
  player.jumpY = 0; player.vy = 0; player.grounded = true; player.speed = 0;

  enterStage(3);
  phase = "play";
  sound.ding();
  showToast(t("sail.arrived"), 3000);
  updateActionButton(true);
}

function updateSailing(dt) {
  if (!sailState) return;
  sailState.t += dt;
  const p = Math.min(1, sailState.t / sailState.dur);
  const f = easeSail(p);
  const ferry = world.ferry;
  ferry.group.position.x = lerp(sailState.start.x, sailState.end.x, f);
  ferry.group.position.z = lerp(sailState.start.z, sailState.end.z, f);
  state.sailingProgress = p;
  const pct = Math.round(p * 100);
  sailPct.textContent = `${pct}%`;
  sailFill.style.width = `${pct}%`;
  sailShip.style.left = `${pct}%`;

  if (!sailState.ulShot && p > 0.42) {
    sailState.ulShot = true;
    sailNote.textContent = t("sail.ulleungdo");
    sailNote.classList.remove("pop");
    void sailNote.offsetWidth;
    sailNote.classList.add("pop");
  }
  // wake
  wakeTimer -= dt;
  if (wakeTimer <= 0 && p > 0.02 && p < 0.985) {
    wakeTimer = 0.065;
    world.spawnWake(ferry.group.position.x - 7.4, ferry.group.position.z, 1);
  }
  if (p >= 1 && !sailState.done) {
    sailState.done = true;
    const res = sailResolve;
    sailResolve = null;
    sailState = null;
    if (res) res();
  }
}

/* ------------------------------------------------------------- movement */
function updatePlayerMovement(dt) {
  let ix = 0, iz = 0;
  if (keys.has("KeyA") || keys.has("ArrowLeft")) ix -= 1;
  if (keys.has("KeyD") || keys.has("ArrowRight")) ix += 1;
  if (keys.has("KeyW") || keys.has("ArrowUp")) iz -= 1;
  if (keys.has("KeyS") || keys.has("ArrowDown")) iz += 1;
  ix += joy.x; iz += joy.y;
  const mag = Math.hypot(ix, iz);
  if (mag > 1) { ix /= mag; iz /= mag; }
  const moving = mag > 0.08;
  const RUN = 7.2;
  const target = moving ? RUN * Math.min(1, mag) : 0;
  player.speed += (target - player.speed) * Math.min(1, dt * 10);

  if (moving) {
    const s = Math.sin(cam.yaw), c = Math.cos(cam.yaw);
    const dx = c * ix + s * iz;
    const dz = -s * ix + c * iz;
    const dl = Math.hypot(dx, dz) || 1;
    const area = getArea();
    const ox = area.group.position.x;
    const nx = player.x + (dx / dl) * player.speed * dt;
    const nz = player.z + (dz / dl) * player.speed * dt;
    if (canStand(area, nx - ox, nz)) { player.x = nx; player.z = nz; }
    else if (canStand(area, nx - ox, player.z)) { player.x = nx; }
    else if (canStand(area, player.x - ox, nz)) { player.z = nz; }

    const targetYaw = Math.atan2(dx, dz);
    let diff = targetYaw - player.yaw;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    player.yaw += diff * Math.min(1, dt * 12);
  }
  if (player.speed > 0.25) player.walkPhase += dt * (3.2 + player.speed * 1.35);
}

function computeNear() {
  if (phase !== "play") return null;
  const idx = state.stageIndex;
  const area = getArea(idx);
  const ox = area.group.position.x;
  let best = null;
  const dn = Math.hypot(player.x - (ox + area.npcPos.x), player.z - area.npcPos.z);
  if (dn < 3.2) best = { type: "npc", dist: dn };
  if (area.portal && area.portalPos) {
    const dp = Math.hypot(player.x - (ox + area.portalPos.x), player.z - area.portalPos.z);
    if (dp < 3.0 && (!best || dp < best.dist)) best = { type: "portal", dist: dp };
  }
  if (idx === 2 && area.boardPoint) {
    const db = Math.hypot(player.x - (ox + area.boardPoint.x), player.z - area.boardPoint.z);
    if (db < 3.4 && (!best || db < best.dist)) best = { type: "ferry", dist: db };
  }
  return best;
}

/* ------------------------------------------------------------- language */
function applyLanguage() {
  document.documentElement.lang = state.lang === "ko" ? "ko" : "en";
  document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
  txt($("name-title"), t("name.title"));
  txt($("name-label"), t("name.label"));
  txt(nameSave, t("name.save"));
  txt(nameCancel, t("name.cancel"));
  nameInput.placeholder = t("name.placeholder");
  txt($("loading-text"), t("loading"));
  updateHUD();
  updateActionButton(true);
  if (quiz && !quizModal.hidden && !quizBody.hidden) renderQuiz();
  if (quiz && !quizReward.hidden) {
    const btn = quizReward.querySelector(".btn-primary");
    if (btn) btn.textContent = t("quiz.continue");
  }
  if (state.certificateOpen) fillCertificate();
  if (!mapModal.hidden) renderMapModal();
}
function setLang(lang) {
  state.lang = lang;
  saveProgress();
  applyLanguage();
  sound.click();
}
langBtn.addEventListener("click", () => setLang(state.lang === "en" ? "ko" : "en"));

/* ------------------------------------------------------------- sound */
soundBtn.addEventListener("click", () => {
  state.muted = !state.muted;
  sound.unlock();
  sound.setMuted(state.muted);
  updateHUD();
  if (!state.muted) sound.click();
});

/* ------------------------------------------------------------- nickname */
function updateNameTag() {
  const tex = makeNameTagTexture(state.nickname, { accent: "#ff6b4a" });
  const old = player.tag.material.map;
  player.tag.material.map = tex;
  player.tag.material.needsUpdate = true;
  if (old && old.dispose) old.dispose();
  txt(nickText, state.nickname);
  certName.value = state.nickname;
}
function openName() {
  nameInput.value = state.nickname;
  nameModal.hidden = false;
  sound.click();
  setTimeout(() => { nameInput.focus(); nameInput.select(); }, 60);
}
function closeName() { nameModal.hidden = true; }
function saveName() {
  const v = nameInput.value.trim().slice(0, 16) || (state.lang === "ko" ? "탐험가" : "Explorer");
  state.nickname = v;
  updateNameTag();
  saveProgress();
  closeName();
  sound.ding();
  showToast(t("toast.nameSaved"), 1800);
}
$("nick-chip").addEventListener("click", openName);
nameSave.addEventListener("click", saveName);
nameCancel.addEventListener("click", closeName);
nameClose.addEventListener("click", closeName);
nameInput.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); saveName(); } if (e.key === "Escape") closeName(); });

/* ------------------------------------------------------------- certificate */
function fillCertificate() {
  txt(certRibbon, t("cert.ribbon"));
  txt(certTitle, t("cert.title"));
  txt(certSub, t("cert.sub"));
  txt(certIntro, t("cert.intro"));
  txt(certBody, t("cert.body"));
  txt(certSeal, t("cert.seal"));
  certName.value = state.nickname;
  const now = new Date();
  const dateStr = now.toLocaleDateString(state.lang === "ko" ? "ko-KR" : "en-US", { year: "numeric", month: "long", day: "numeric" });
  txt(certDate, t("cert.date", { date: dateStr }));
  certStamps.innerHTML = "";
  STAGES.forEach((s) => {
    const d = document.createElement("span");
    d.className = "stamp-slot got";
    d.textContent = s.stampIcon;
    d.title = pk(s.name);
    certStamps.appendChild(d);
  });
  document.querySelectorAll("#cert-modal [data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
}
function openCertificate() {
  state.certificateOpen = true;
  phase = "certificate";
  keys.clear(); resetJoy();
  updateActionButton(true);
  updateFerryButton();
  fillCertificate();
  certModal.hidden = false;
}
function closeCertificate() {
  certModal.hidden = true;
  state.certificateOpen = false;
  phase = "play";
  sound.click();
  updateActionButton(true);
}
certName.addEventListener("input", () => {
  const v = certName.value.trim().slice(0, 16) || (state.lang === "ko" ? "탐험가" : "Explorer");
  state.nickname = v;
  updateNameTag();
});
certClose.addEventListener("click", closeCertificate);

function startCeremony() {
  sound.fanfare();
  launchConfetti(5600);
  setTimeout(() => { if (!state.certificateOpen) openCertificate(); }, 650);
}

/* ------------------------------------------------------------- confetti */
let confettiRaf = 0;
function launchConfetti(duration = 5200) {
  const c = confettiCanvas;
  const ctx = c.getContext("2d");
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  c.width = Math.floor(window.innerWidth * dpr);
  c.height = Math.floor(window.innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = window.innerWidth, H = window.innerHeight;
  const colors = ["#ff6b4a", "#fbbf24", "#22c55e", "#38bdf8", "#a855f7", "#ec4899", "#ffffff", "#f97316"];
  const pieces = [];
  for (let i = 0; i < 230; i++) {
    pieces.push({
      x: Math.random() * W,
      y: -30 - Math.random() * H * 0.7,
      w: 7 + Math.random() * 8, h: 9 + Math.random() * 10,
      color: colors[i % colors.length],
      vy: 110 + Math.random() * 190,
      vx: -70 + Math.random() * 140,
      rot: Math.random() * Math.PI * 2,
      vr: -5 + Math.random() * 10,
      sway: Math.random() * Math.PI * 2,
      swayAmp: 20 + Math.random() * 50,
    });
  }
  cancelAnimationFrame(confettiRaf);
  let lastT = performance.now();
  const t0 = lastT;
  function step(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    const life = (now - t0) / 1000;
    ctx.clearRect(0, 0, W, H);
    if (life > duration / 1000 + 1.2) { confettiRaf = 0; return; }
    for (const p of pieces) {
      p.y += p.vy * dt;
      p.x += (p.vx + Math.sin(p.sway + now * 0.004) * p.swayAmp) * dt;
      p.rot += p.vr * dt;
      if (p.y > H + 30) { p.y = -20; p.x = Math.random() * W; }
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = life > duration / 1000 ? Math.max(0, 1 - (life - duration / 1000) / 1.2) : 1;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    confettiRaf = requestAnimationFrame(step);
  }
  confettiRaf = requestAnimationFrame(step);
}

/* ------------------------------------------------------------- resize */
function onResize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setPixelRatio(pixelRatio());
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  if (confettiCanvas && confettiCanvas.width) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    confettiCanvas.width = Math.floor(w * dpr);
    confettiCanvas.height = Math.floor(h * dpr);
  }
  if (!mapModal.hidden) setTimeout(renderMapModal, 60);
  setTimeout(drawMinimap, 60);
}
window.addEventListener("resize", onResize);
window.addEventListener("orientationchange", () => setTimeout(onResize, 200));

/* ------------------------------------------------------------- main loop */
let elapsed = 0;
let lastNow = performance.now() / 1000;
let started = false;
let lastMiniDraw = -1;

function frame() {
  requestAnimationFrame(frame);
  const now = performance.now() / 1000;
  const dt = Math.min(0.1, Math.max(0.001, now - lastNow)); // cap 0.1 s so slow software GL still moves at ~real speed
  lastNow = now;
  elapsed += dt;

  updateTweens(dt);

  if (phase === "play" && player.control) {
    updatePlayerMovement(dt);
  } else if (phase !== "boarding" && player.speed > 0) {
    player.speed = Math.max(0, player.speed - dt * 40);
  }

  // jump physics
  if (!player.grounded) {
    player.vy -= 21 * dt;
    player.jumpY += player.vy * dt;
    if (player.jumpY <= 0) { player.jumpY = 0; player.vy = 0; player.grounded = true; }
  }

  if (phase === "sailing") updateSailing(dt);

  // avatar placement & animation
  if (playerAvatar.group.parent === scene) {
    playerAvatar.baseY = WALK_Y + (phase === "certificate" ? 0 : player.jumpY);
    playerAvatar.group.position.set(player.x, playerAvatar.baseY, player.z);
    playerAvatar.group.rotation.y = player.yaw;
    const amt = clamp(player.speed / 7.2, 0, 1);
    playerAvatar.animate(elapsed, amt, !player.grounded && phase === "play", player.walkPhase);
  } else {
    // standing on the ferry deck
    playerAvatar.animate(elapsed, 0, false, 0);
  }

  // near detection & portal auto-enter
  const newNear = computeNear();
  const nearKey = newNear ? newNear.type : null;
  const oldKey = near ? near.type : null;
  near = newNear;
  if (nearKey !== oldKey || forceActionRefresh) { forceActionRefresh = false; updateActionButton(); }
  if (near && near.type === "portal" && state.stamps[state.stageIndex] && phase === "play" && near.dist < 1.75) {
    goNextStage();
  }

  // camera
  if (phase === "sailing") {
    const fp = world.ferry.group.position;
    _desired.set(fp.x - 15.5, 8.8, fp.z + 12.5);
    _look.set(fp.x + 1.4, 2.6, fp.z);
    camera.position.lerp(_desired, 1 - Math.exp(-dt * 3.0));
    camLook.lerp(_look, 1 - Math.exp(-dt * 4.5));
    camera.lookAt(camLook);
  } else {
    const gy = WALK_Y + (phase === "arrivingHop" ? player.jumpY : (playerAvatar.group.parent === scene ? player.jumpY : 0));
    _look.set(player.x, gy + 2.7, player.z);
    const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    const dist = camDistance();
    _desired.set(player.x + Math.sin(cam.yaw) * cp * dist, gy + 2.7 + sp * dist, player.z + Math.cos(cam.yaw) * cp * dist);
    camera.position.lerp(_desired, 1 - Math.exp(-dt * 8.5));
    camLook.lerp(_look, 1 - Math.exp(-dt * 11));
    camera.lookAt(camLook);
  }

  // sun & shadow follow the action
  const fx = phase === "sailing" || phase === "arrivingHop" ? world.ferry.group.position.x : player.x;
  const fz = phase === "sailing" || phase === "arrivingHop" ? world.ferry.group.position.z : player.z;
  sun.position.set(fx + 34, 66, fz + 42);
  sun.target.position.set(fx, WALK_Y, fz - 4);
  sun.target.updateMatrixWorld();

  world.update(elapsed, dt, camera, phase === "sailing");
  if (softGL) {
    shadowTick = (shadowTick + 1) % 4;
    if (shadowTick === 0) renderer.shadowMap.needsUpdate = true;
  }
  renderer.render(scene, camera);

  // minimap (throttled to ~8 fps; it only shows the current stage + player dot)
  if (elapsed - lastMiniDraw > 0.12) {
    lastMiniDraw = elapsed;
    drawMinimap();
  }

  if (!started) {
    started = true;
    window.__DOKDO_READY__ = true;
    loading.classList.add("hide");
    setTimeout(() => { loading.style.display = "none"; }, 650);
  }
}
/* ------------------------------------------------------------- boot */
const savedProgress = loadProgress();
let bootStage = 0;
if (savedProgress) {
  for (let i = 0; i < 4; i++) state.stamps[i] = !!(savedProgress.stamps && savedProgress.stamps[i]);
  if (Array.isArray(savedProgress.qSolved)) savedProgress.qSolved.forEach((k) => state.qSolved.add(String(k)));
  if (savedProgress.nickname) state.nickname = String(savedProgress.nickname).slice(0, 16);
  if (savedProgress.lang === "ko" || savedProgress.lang === "en") state.lang = savedProgress.lang;
  bootStage = Math.max(0, Math.min(3, Number(savedProgress.stage) || 0));
  // never resume into a stage whose previous stage is not actually cleared
  while (bootStage > 0 && !state.stamps[bootStage - 1]) bootStage -= 1;
  bootStage = Math.min(bootStage + (state.stamps[bootStage] ? 1 : 0), 3);
}
renderStamps();
if (state.nickname !== "Explorer") updateNameTag();
applyLanguage();
enterStage(bootStage);
requestAnimationFrame(frame);

/* ------------------------------------------------------------- QA / debug API */
window.dokdo = {
  getState() {
    return {
      stageIndex: state.stageIndex,
      stageId: STAGES[state.stageIndex].id,
      stamps: state.stamps.slice(),
      stampCount: state.stamps.filter(Boolean).length,
      nickname: state.nickname,
      lang: state.lang,
      muted: state.muted,
      phase,
      quizOpen: !!quiz && !quizModal.hidden,
      quizIndex: quiz ? quiz.qIdx : -1,
      quizSolved: quiz ? quiz.solved : false,
      quizType: quiz ? qType(STAGES[quiz.idx].questions[quiz.qIdx]) : null,
      quizMode: quiz ? quiz.mode : null,
      quizFails: quiz ? quiz.fails : 0,
      listening: quiz ? !!quiz.listening : false,
      lastHeard: quiz ? quiz.lastHeard : "",
      speakSolved: quiz ? (quiz.mode === "speak" && quiz.solved) : false,
      mapOpen: !mapModal.hidden,
      listenCount: state.listenCount,
      solvedCount: state.qSolved.size,
      missionCount: TOTAL_QUESTIONS,
      certificateOpen: !certModal.hidden,
      sailing: +state.sailingProgress.toFixed(3),
      loc: locName.textContent,
      player: { x: +player.x.toFixed(2), z: +player.z.toFixed(2), yaw: +player.yaw.toFixed(2), jumpY: +player.jumpY.toFixed(2) },
      near: near ? near.type : null,
      ferry: { x: +world.ferry.group.position.x.toFixed(2), z: +world.ferry.group.position.z.toFixed(2) },
      camYaw: +cam.yaw.toFixed(2),
      camPitch: +cam.pitch.toFixed(2),
      triangles: renderer.info.render.triangles,
      calls: renderer.info.render.calls,
      softGL,
    };
  },
  get renderer() { return renderer; },
  get camera() { return camera; },
  get world() { return world; },
  get playerAvatar() { return playerAvatar; },
  _qa: { enterStage, completeStage, boardFerry, openMap, closeMap, openQuiz, playListen, drawMinimap },
  reset() { location.reload(); },
};
