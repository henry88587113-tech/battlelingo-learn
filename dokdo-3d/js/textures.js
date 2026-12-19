// Procedural canvas textures & text signs — no image assets, everything is drawn at runtime.
import * as THREE from "../vendor/three.module.min.js";

const KFONT = `'Noto Sans CJK KR', 'Noto Sans KR', 'Malgun Gothic', 'Apple SD Gothic Neo', 'Noto Sans', sans-serif`;
const EFONT = `'Trebuchet MS', 'Segoe UI', 'Helvetica Neue', Arial, sans-serif`;

function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return c;
}

function roundedRect(g, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + rr, y);
  g.arcTo(x + w, y, x + w, y + h, rr);
  g.arcTo(x + w, y + h, x, y + h, rr);
  g.arcTo(x, y + h, x, y, rr);
  g.arcTo(x, y, x + w, y, rr);
  g.closePath();
}

function toTexture(canvas, { repeat = false } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeat) { tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping; }
  return tex;
}

/** Big rounded sign board with a main line and optional subtitle. */
export function makeSignTexture({
  text, sub = "", w = 640, h = 180,
  bg = ["#2563eb", "#1d4ed8"], color = "#ffffff", subColor = "#dbeafe",
  border = "#ffffff", fontPx = 70, subPx = 34, weight = 900,
}) {
  const c = makeCanvas(w, h);
  const g = c.getContext("2d");
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, bg[0]); grad.addColorStop(1, bg[1]);
  g.fillStyle = grad;
  roundedRect(g, 6, 6, w - 12, h - 12, 30);
  g.fill();
  if (border) {
    g.lineWidth = 8; g.strokeStyle = border;
    roundedRect(g, 10, 10, w - 20, h - 20, 26);
    g.stroke();
  }
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillStyle = color;
  g.font = `${weight} ${fontPx}px ${EFONT}, ${KFONT}`;
  const mainY = sub ? h * 0.41 : h * 0.52;
  g.fillText(text, w / 2, mainY);
  if (sub) {
    g.fillStyle = subColor;
    g.font = `700 ${subPx}px ${KFONT}`;
    g.fillText(sub, w / 2, h * 0.76);
  }
  return toTexture(c);
}

/** Turn a sign texture into a bright, unlit plane mesh (aspect matches the texture). */
export function makeSignMesh(tex, width) {
  const img = tex.image;
  const height = width * (img.height / img.width);
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
  return mesh;
}

/** White pill name tag (sprite) for NPCs and the player. */
export function makeNameTagTexture(text, { accent = "#2563eb", icon = "" } = {}) {
  const w = 512, h = 128;
  const c = makeCanvas(w, h);
  const g = c.getContext("2d");
  g.clearRect(0, 0, w, h);
  // soft shadow
  g.fillStyle = "rgba(15, 35, 70, 0.22)";
  roundedRect(g, 14, 20, w - 28, h - 36, 52); g.fill();
  g.fillStyle = "rgba(255,255,255,0.96)";
  roundedRect(g, 14, 12, w - 28, h - 36, 52); g.fill();
  g.lineWidth = 8; g.strokeStyle = accent;
  roundedRect(g, 14, 12, w - 28, h - 36, 52); g.stroke();
  g.fillStyle = "#14284a";
  g.textAlign = "center"; g.textBaseline = "middle";
  const label = `${icon ? icon + " " : ""}${text}`;
  let size = 58;
  g.font = `900 ${size}px ${KFONT}`;
  while (g.measureText(label).width > w - 90 && size > 26) {
    size -= 4;
    g.font = `900 ${size}px ${KFONT}`;
  }
  g.fillText(label, w / 2, h / 2 - 4);
  return toTexture(c);
}

export function makeNameTagSprite(text, opts = {}) {
  const tex = makeNameTagTexture(text, opts);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.9, 0.725, 1);
  return sprite;
}

/** Floating "!" (todo) / "✓" (done) marker sprite above an NPC. */
export function makeMarkerTexture(kind = "todo") {
  const s = 128;
  const c = makeCanvas(s, s);
  const g = c.getContext("2d");
  g.clearRect(0, 0, s, s);
  g.beginPath(); g.arc(s / 2, s / 2, 52, 0, Math.PI * 2);
  g.fillStyle = kind === "todo" ? "#ffcc00" : "#22c55e";
  g.fill();
  g.lineWidth = 8; g.strokeStyle = "#ffffff"; g.stroke();
  if (kind === "todo") {
    g.fillStyle = "#1f2a44";
    g.font = `900 78px ${EFONT}`;
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("!", s / 2, s / 2 + 4);
  } else {
    g.strokeStyle = "#ffffff"; g.lineWidth = 14; g.lineCap = "round"; g.lineJoin = "round";
    g.beginPath(); g.moveTo(36, 66); g.lineTo(56, 86); g.lineTo(94, 42); g.stroke();
  }
  return toTexture(c);
}

/** Korean flag (Taegeukgi). */
export function makeFlagTexture() {
  const w = 768, h = 512;
  const c = makeCanvas(w, h);
  const g = c.getContext("2d");
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h);
  // thin warm border so the white flag reads against the sky
  g.strokeStyle = "#dbe6f5"; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);

  const cx = w / 2, cy = h / 2, R = h * 0.25;
  g.save();
  g.translate(cx, cy);
  g.rotate(-Math.PI / 6);
  g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.clip();
  g.fillStyle = "#cd2e3a"; g.fillRect(-R, -R, 2 * R, R);       // red top
  g.fillStyle = "#0047a0"; g.fillRect(-R, 0, 2 * R, R);        // blue bottom
  g.beginPath(); g.arc(-R / 2, 0, R / 2, 0, Math.PI * 2); g.fillStyle = "#cd2e3a"; g.fill();
  g.beginPath(); g.arc(R / 2, 0, R / 2, 0, Math.PI * 2); g.fillStyle = "#0047a0"; g.fill();
  g.restore();

  // Trigrams: [solid? x3]
  const trigram = (px, py, rot, bars) => {
    g.save();
    g.translate(px, py);
    g.rotate(rot);
    const L = h * 0.21, th = h * 0.036, gap = h * 0.038, sp = th + gap * 0.75;
    g.fillStyle = "#101820";
    bars.forEach((solid, i) => {
      const y = (i - 1) * sp - th / 2;
      if (solid) g.fillRect(-L / 2, y, L, th);
      else {
        g.fillRect(-L / 2, y, L / 2 - gap * 0.45, th);
        g.fillRect(gap * 0.45, y, L / 2 - gap * 0.45, th);
      }
    });
    g.restore();
  };
  const dx = w * 0.205, dy = h * 0.235;
  trigram(w - dx, dy, -Math.PI / 4, [1, 1, 1]);        // top-left  ☰ geon
  trigram(w - dx, h - dy, -Math.PI / 4, [1, 0, 1]);    // bottom-left ☲ ri
  trigram(dx, dy, Math.PI / 4, [0, 1, 0]);             // top-right ☵ gam
  trigram(dx, h - dy, Math.PI / 4, [0, 0, 0]);         // bottom-right ☷ gon
  return toTexture(c);
}

/** Ship hull side artwork. */
export function makeFerrySideTexture() {
  const w = 1024, h = 256;
  const c = makeCanvas(w, h);
  const g = c.getContext("2d");
  g.clearRect(0, 0, w, h);
  // blue wave stripe
  g.fillStyle = "#1d6fe0";
  g.beginPath();
  g.moveTo(0, 178);
  for (let x = 0; x <= w; x += 32) g.lineTo(x, 178 + Math.sin(x * 0.03) * 10);
  g.lineTo(w, 256); g.lineTo(0, 256); g.closePath(); g.fill();
  g.fillStyle = "#5ec8ff";
  g.beginPath();
  g.moveTo(0, 204);
  for (let x = 0; x <= w; x += 32) g.lineTo(x, 204 + Math.sin(x * 0.035 + 1.4) * 9);
  g.lineTo(w, 256); g.lineTo(0, 256); g.closePath(); g.fill();
  g.fillStyle = "#ffffff";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.font = `900 104px ${KFONT}`;
  g.fillText("독도호", w * 0.42, 86);
  g.font = `900 54px ${EFONT}`;
  g.fillStyle = "#0f3d91";
  g.fillText("DOKDO", w * 0.7, 62);
  g.font = `800 44px ${EFONT}`;
  g.fillText("FERRY", w * 0.7, 114);
  return toTexture(c);
}

/** Wooden plank texture for piers / dock deck. */
export function makePlankTexture(base = "#c99a5b", dark = "#a97a41") {
  const w = 256, h = 256;
  const c = makeCanvas(w, h);
  const g = c.getContext("2d");
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  g.fillStyle = dark;
  for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 4, h);
  g.strokeStyle = dark; g.lineWidth = 3;
  for (let x = 16; x < w; x += 32) {
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke();
  }
  g.globalAlpha = 0.18; g.fillStyle = "#6b4a22";
  for (let i = 0; i < 18; i++) {
    g.fillRect((i * 73) % w, (i * 41) % 24 + Math.floor(i / 6) * 128, 48, 3);
  }
  return toTexture(c, { repeat: true });
}

/** Radial soft alpha texture used for foam rings & glowing halos. */
export function makeGlowTexture(inner = "rgba(255,255,255,0.95)", outer = "rgba(255,255,255,0)") {
  const s = 256;
  const c = makeCanvas(s, s);
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(s / 2, s / 2, s * 0.12, s / 2, s / 2, s * 0.5);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.55, inner.replace(/[\d.]+\)$/, "0.45)"));
  grad.addColorStop(1, outer);
  g.fillStyle = grad;
  g.fillRect(0, 0, s, s);
  return toTexture(c);
}

/** Airport runway top-down texture: asphalt, edge lines, centreline, threshold piano keys, numbers. */
export function makeRunwayTexture() {
  const w = 256, h = 1024;
  const c = makeCanvas(w, h);
  const g = c.getContext("2d");
  g.fillStyle = "#3d4653"; g.fillRect(0, 0, w, h);
  // subtle asphalt speckle
  g.globalAlpha = 0.09;
  for (let i = 0; i < 800; i++) {
    g.fillStyle = i % 2 ? "#ffffff" : "#000000";
    g.fillRect((i * 53) % w, (i * 97) % h, 3, 3);
  }
  g.globalAlpha = 1;
  // side edge lines
  g.fillStyle = "#f1f5f9";
  g.fillRect(14, 26, 8, h - 52);
  g.fillRect(w - 22, 26, 8, h - 52);
  // dashed centreline
  for (let y = 150; y < h - 150; y += 64) g.fillRect(w / 2 - 4, y, 8, 40);
  // threshold piano keys at both ends
  g.fillStyle = "#f8fafc";
  for (let i = 0; i < 6; i++) {
    const x = 40 + i * 30;
    g.fillRect(x, 40, 16, 58);
    g.fillRect(x, h - 40 - 58, 16, 58);
  }
  // aiming point blocks
  g.fillRect(w / 2 - 46, 196, 22, 68); g.fillRect(w / 2 + 24, 196, 22, 68);
  g.fillRect(w / 2 - 46, h - 264, 22, 68); g.fillRect(w / 2 + 24, h - 264, 22, 68);
  // runway numbers: far (north-west) end = 17, near (south-east) end = 35
  g.font = `900 92px ${EFONT}`;
  g.textAlign = "center"; g.textBaseline = "middle";
  g.save();
  g.translate(w / 2, 148);
  g.rotate(Math.PI);
  g.fillText("17", 0, 0);
  g.restore();
  g.save();
  g.translate(w / 2, h - 148);
  g.fillText("35", 0, 0);
  g.restore();
  return toTexture(c);
}

export { KFONT, EFONT };
