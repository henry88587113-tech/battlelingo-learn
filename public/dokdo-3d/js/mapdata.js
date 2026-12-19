// Top-down map specs + canvas renderer for the Dokdo 3D Adventure minimap
// and the expandable full-route map modal (Incheon → Seoul → East Sea → Dokdo).
//
// All coordinates are the stage-local (x, z) world coordinates used by world.js
// (north = −z = up on the map, east = +x = right).

export const MAP_SPECS = {
  airport: {
    bounds: { x1: -68, z1: -44, x2: 34, z2: 36 },
    shapes: [
      { type: "circle", x: 0, z: 0, r: 30, fill: "#dfe7f2", stroke: "#a9b8ce" },
      { type: "rotrect", x: -42.5, z: -13.5, w: 20, d: 40, rot: 0.61, fill: "#b8c4d4", stroke: "#8a9bb0" },
      { type: "rotrect", x: -43.64, z: -15.14, w: 10, d: 40, rot: 0.61, fill: "#4b5563", stroke: "#e2e8f0", dash: true },
      { type: "rotrect", x: -38.07, z: -20.25, w: 3.2, d: 32, rot: 0.61, fill: "#6b7280" },
      { type: "line", pts: [[0, 16], [0, -14]], color: "#f5b301", width: 1.1, dash: true },
      { type: "rect", x: 0, z: -20, w: 34, d: 10, fill: "#ffffff", stroke: "#3b82f6" },
      { type: "circle", x: 22.5, z: -17, r: 2.4, fill: "#dbeafe", stroke: "#3b82f6" },
      { type: "circle", x: -12.5, z: -2, r: 2.6, fill: "#e2e8f0", stroke: "#94a3b8" },
      { type: "circle", x: 12.5, z: 1.5, r: 2.0, fill: "#fde68a", stroke: "#f59e0b" },
    ],
    labels: [
      { x: 0, z: -20.5, text: "Terminal ✈", big: true },
      { x: 22.5, z: -12.5, text: "Tower" },
      { x: -35, z: -29, text: "Runway" },
      { x: -27.6, z: -8.7, text: "✈", big: true },
    ],
    npc: { x: 0, z: 8 },
    gate: { x: 0, z: -8 },
    spawn: { x: 0, z: 15 },
  },

  seoul: {
    bounds: { x1: -37, z1: -57, x2: 37, z2: 37 },
    shapes: [
      { type: "circle", x: 0, z: 0, r: 34, fill: "#efe5cd", stroke: "#c7b48c" },
      { type: "rect", x: 0, z: -36, w: 44, d: 30, fill: "#e7dcc2" },
      { type: "rect", x: -18.5, z: 0, w: 9, d: 48, fill: "#556070" },
      { type: "rect", x: 18.5, z: 0, w: 9, d: 48, fill: "#556070" },
      { type: "rect", x: 0, z: 3, w: 28, d: 52, fill: "#f8f2e2" },
      { type: "rect", x: -8.6, z: 2, w: 4.2, d: 36, fill: "#a8dc8c" },
      { type: "rect", x: 8.6, z: 2, w: 4.2, d: 36, fill: "#a8dc8c" },
      { type: "rect", x: 0, z: -25, w: 26, d: 6.4, fill: "#c2410c" },
      { type: "rect", x: -18.2, z: -25, w: 9.5, d: 2.4, fill: "#d6c9ac" },
      { type: "rect", x: 18.2, z: -25, w: 9.5, d: 2.4, fill: "#d6c9ac" },
      { type: "rect", x: 0, z: -41, w: 22, d: 9, fill: "#f5efe0", stroke: "#b45309" },
      { type: "circle", x: -5.0, z: 16.5, r: 2.6, fill: "#5c7068" },
      { type: "circle", x: 0, z: -3.5, r: 2.6, fill: "#f2b705" },
      { type: "circle", x: 30, z: -52, r: 4.4, fill: "#58b368" },
    ],
    labels: [
      { x: 0, z: -29.6, text: "Gwanghwamun", big: true },
      { x: 0, z: -41, text: "Gyeongbokgung" },
      { x: -5.0, z: 11.6, text: "Yi Sun-sin", big: true },
      { x: 0, z: -8.4, text: "King Sejong", big: true },
      { x: 30, z: -45.0, text: "Namsan Tower" },
    ],
    npc: { x: 0, z: 6.5 },
    gate: { x: 6.5, z: -15 },
    spawn: { x: 0, z: 26 },
  },

  port: {
    bounds: { x1: -28, z1: -27, x2: 28, z2: 28 },
    shapes: [
      { type: "circle", x: 0, z: 0, r: 25, fill: "#e9d5aa", stroke: "#bda57a" },
      { type: "circle", x: -7, z: 6, r: 10, fill: "#a8dc8c" },
      { type: "rect", x: 0, z: -1.9, w: 7, d: 15.2, fill: "#c99a5b", stroke: "#8a6a3c" },
      { type: "rect", x: -13.5, z: 1.5, w: 8, d: 6, fill: "#ffffff", stroke: "#3b82f6" },
      { type: "circle", x: 13, z: -2.5, r: 3.4, fill: "#f8fafc", stroke: "#ef4444" },
      { type: "rect", x: 9, z: 5.5, w: 2.6, d: 2.2, fill: "#fef3c7", stroke: "#ef4444" },
    ],
    labels: [
      { x: -13.5, z: 1.5, text: "Terminal" },
      { x: 13, z: -2.5, text: "Lighthouse" },
      { x: 2, z: -12.5, text: "🚢 Dokdo Ferry", big: true },
    ],
    npc: { x: 0, z: 8 },
    gate: { x: 1.5, z: -8.4 },
    spawn: { x: 0, z: 15 },
  },

  dokdo: {
    bounds: { x1: -33, z1: -31, x2: 31, z2: 23 },
    shapes: [
      { type: "circle", x: 18.5, z: -18.5, r: 10.5, fill: "#7f858e", stroke: "#646a73" },
      { type: "circle", x: 18.2, z: -18.8, r: 6.2, fill: "#9aa0a8" },
      { type: "circle", x: 0, z: 0, r: 12.6, fill: "#8d939c", stroke: "#6b7280" },
      { type: "circle", x: 0, z: 0, r: 10.4, fill: "#8fd474", stroke: "#6cc85f" },
      { type: "rect", x: -18.4, z: 0, w: 17.4, d: 4.8, fill: "#c99a5b", stroke: "#8a6a3c" },
      { type: "circle", x: 4.8, z: -4.6, r: 4.4, fill: "#9aa2ad" },
      { type: "circle", x: 4.8, z: -4.6, r: 1.3, fill: "#ffffff", stroke: "#ef4444" },
      { type: "circle", x: 0.5, z: 5.4, r: 1.0, fill: "#ef4444" },
      { type: "rect", x: -4.4, z: 4.9, w: 2.2, d: 1.4, fill: "#d7d3c8", stroke: "#64748b" },
      { type: "rect", x: -2, z: -6.4, w: 3.4, d: 2.6, fill: "#ffffff", stroke: "#3b82f6" },
      { type: "circle", x: -11.0, z: 0, r: 1.5, fill: "#f59e0b" },
    ],
    labels: [
      { x: 3.2, z: 1.6, text: "Dongdo", big: true },
      { x: 18.5, z: -18.5, text: "Seodo", big: true },
      { x: 4.8, z: -10.4, text: "Lighthouse" },
      { x: -18.4, z: 4.4, text: "Dock" },
    ],
    npc: { x: -5.5, z: 0 },
    gate: { x: -20, z: 0 },
    spawn: { x: -20, z: 0 },
    final: true,
  },
};

export const STAGE_ORDER = ["airport", "seoul", "port", "dokdo"];

/* --------------------------------------------------------------- drawing */

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function drawMarker(ctx, x, y, r, done) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = done ? "#22c55e" : "#facc15";
  ctx.fill();
  ctx.lineWidth = Math.max(1.2, r * 0.26);
  ctx.strokeStyle = "#ffffff";
  ctx.stroke();
  if (done) {
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = Math.max(1.4, r * 0.32);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x - r * 0.42, y + r * 0.02);
    ctx.lineTo(x - r * 0.1, y + r * 0.34);
    ctx.lineTo(x + r * 0.46, y - r * 0.3);
    ctx.stroke();
  } else {
    ctx.fillStyle = "#1f2a44";
    ctx.font = `900 ${Math.round(r * 1.45)}px Arial, Helvetica, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("!", x, y + r * 0.06);
  }
  ctx.restore();
}

function drawPlayer(ctx, x, y, r, yaw) {
  ctx.save();
  // heading wedge
  const dx = Math.sin(yaw || 0), dz = Math.cos(yaw || 0);
  const a = Math.atan2(dz, dx);
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.beginPath();
  ctx.moveTo(r * 1.9, 0);
  ctx.lineTo(-r * 0.2, r * 1.15);
  ctx.lineTo(-r * 0.2, -r * 1.15);
  ctx.closePath();
  ctx.fillStyle = "rgba(37, 99, 235, 0.35)";
  ctx.fill();
  ctx.rotate(-a);
  // blue dot with white ring (pulse halo)
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.45, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(59, 130, 246, 0.28)";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = "#2563eb";
  ctx.fill();
  ctx.lineWidth = Math.max(1.3, r * 0.32);
  ctx.strokeStyle = "#ffffff";
  ctx.stroke();
  ctx.restore();
}

/**
 * Draw one stage map into a canvas.
 * @param canvas   target <canvas>
 * @param cssW/cssH layout size in CSS px
 * @param stageId  "airport" | "seoul" | "port" | "dokdo"
 * @param opts     { labels, player:{x,z,yaw}|null, npcDone, gateDone, dim, highlight }
 */
export function drawStageMap(canvas, cssW, cssH, stageId, opts = {}) {
  const spec = MAP_SPECS[stageId];
  if (!spec) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  const pw = Math.max(1, Math.round(cssW * dpr)), ph = Math.max(1, Math.round(cssH * dpr));
  if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cssW, cssH);

  // sea
  ctx.fillStyle = opts.sea || "#a9dcff";
  ctx.fillRect(0, 0, cssW, cssH);

  const b = spec.bounds;
  const pad = opts.pad ?? 5;
  const s = Math.min((cssW - pad * 2) / (b.x2 - b.x1), (cssH - pad * 2) / (b.z2 - b.z1));
  const ox = (cssW - (b.x2 - b.x1) * s) / 2 - b.x1 * s;
  const oz = (cssH - (b.z2 - b.z1) * s) / 2 - b.z1 * s;
  const X = (x) => ox + x * s;
  const Y = (z) => oz + z * s;

  // land shapes
  for (const sh of spec.shapes) {
    ctx.save();
    ctx.fillStyle = sh.fill || "#e5e7eb";
    if (sh.type === "circle") {
      ctx.beginPath();
      ctx.arc(X(sh.x), Y(sh.z), Math.max(1, sh.r * s), 0, Math.PI * 2);
      ctx.fill();
      if (sh.stroke) { ctx.lineWidth = Math.max(0.8, s * 0.5); ctx.strokeStyle = sh.stroke; ctx.stroke(); }
    } else if (sh.type === "rect") {
      const w = sh.w * s, d = sh.d * s;
      roundRect(ctx, X(sh.x) - w / 2, Y(sh.z) - d / 2, w, d, Math.min(3, w * 0.2, d * 0.2));
      ctx.fill();
      if (sh.stroke) { ctx.lineWidth = Math.max(0.8, s * 0.5); ctx.strokeStyle = sh.stroke; ctx.stroke(); }
    } else if (sh.type === "rotrect") {
      ctx.translate(X(sh.x), Y(sh.z));
      ctx.rotate(-(sh.rot || 0));
      const w = sh.w * s, d = sh.d * s;
      roundRect(ctx, -w / 2, -d / 2, w, d, Math.min(2.5, w * 0.15, d * 0.15));
      ctx.fill();
      if (sh.stroke) {
        ctx.lineWidth = Math.max(0.8, s * 0.45);
        ctx.strokeStyle = sh.stroke;
        if (sh.dash) { ctx.setLineDash([Math.max(2, s * 2.2), Math.max(1.5, s * 1.6)]); }
        ctx.stroke();
      }
    } else if (sh.type === "line") {
      ctx.strokeStyle = sh.color || "#f5b301";
      ctx.lineWidth = Math.max(1, (sh.width || 1) * s);
      ctx.lineCap = "round";
      if (sh.dash) ctx.setLineDash([Math.max(2, s * 1.6), Math.max(2, s * 1.6)]);
      ctx.beginPath();
      sh.pts.forEach(([px, pz], i) => { if (i === 0) ctx.moveTo(X(px), Y(pz)); else ctx.lineTo(X(px), Y(pz)); });
      ctx.stroke();
    }
    ctx.restore();
  }

  // labels (full map only)
  if (opts.labels) {
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const base = Math.max(8, Math.min(12, cssW * 0.052));
    for (const lb of spec.labels) {
      const px = X(lb.x), py = Y(lb.z) + (lb.above ? -11 : 0);
      const size = lb.big ? base * 1.05 : base * 0.88;
      ctx.font = `${lb.big ? 900 : 800} ${size}px 'Baloo 2', 'Trebuchet MS', 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif`;
      ctx.lineWidth = Math.max(2, size * 0.3);
      ctx.strokeStyle = "rgba(255,255,255,0.92)";
      ctx.lineJoin = "round";
      ctx.strokeText(lb.text, px, py);
      ctx.fillStyle = lb.big ? "#12284a" : "#4a5f80";
      ctx.fillText(lb.text, px, py);
    }
    ctx.restore();
  }

  // markers: quiz NPC (❗ / ✅) and the gate / ferry (❗ / ✅)
  const mk = Math.max(opts.markerR ?? 6.5, cssW * 0.045);
  if (spec.npc) drawMarker(ctx, X(spec.npc.x), Y(spec.npc.z), mk, !!opts.npcDone);
  if (spec.gate && !(spec.final && opts.npcDone)) {
    drawMarker(ctx, X(spec.gate.x), Y(spec.gate.z), mk * 0.86, !!opts.gateDone);
  }

  // player dot
  if (opts.player) {
    drawPlayer(ctx, X(opts.player.x), Y(opts.player.z), Math.max(4, mk * 0.72), opts.player.yaw);
  }
}

/** Little legend swatches drawn next to the legend text in the modal. */
export function drawLegendDot(canvas, kind) {
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  const size = 22;
  canvas.width = size * dpr; canvas.height = size * dpr;
  canvas.style.width = size + "px"; canvas.style.height = size + "px";
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, size, size);
  if (kind === "player") drawPlayer(ctx, size / 2, size / 2, 5.5, 0);
  else drawMarker(ctx, size / 2, size / 2, 7.5, kind === "done");
}
