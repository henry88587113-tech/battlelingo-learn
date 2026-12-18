// Dokdo 3D Adventure — procedural cartoon world: sky, ocean, clouds, gulls,
// and the four stages (Incheon Airport, Seoul, East Sea Port, Dokdo) + Dokdo Ferry.
import * as THREE from "../vendor/three.module.min.js";
import {
  makeSignTexture, makeSignMesh, makeNameTagSprite, makeMarkerTexture,
  makeFlagTexture, makeFerrySideTexture, makePlankTexture, makeGlowTexture,
  KFONT, EFONT,
} from "./textures.js";
import { createAvatar, OUTFITS } from "./avatar.js";

export const AREA_X = { airport: -420, seoul: 0, port: 420, dokdo: 840 };
export const WALK_Y = 1.2; // island surface height above the sea (sea level = 0)

/* ------------------------------------------------------------------ utils */

const mat = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.84, metalness: 0, ...opts });

function mgeo(geo, material, cast = true, receive = true) {
  const m = new THREE.Mesh(geo, material);
  m.castShadow = cast; m.receiveShadow = receive;
  return m;
}
const box = (w, h, d, color, opts) => mgeo(new THREE.BoxGeometry(w, h, d), color.isMaterial ? color : mat(color, opts));
const cyl = (rt, rb, h, seg, color, opts) => mgeo(new THREE.CylinderGeometry(rt, rb, h, seg), color.isMaterial ? color : mat(color, opts));
const cone = (r, h, seg, color, opts) => mgeo(new THREE.ConeGeometry(r, h, seg), color.isMaterial ? color : mat(color, opts));
const sph = (r, color, opts, ws = 16, hs = 12) => mgeo(new THREE.SphereGeometry(r, ws, hs), color.isMaterial ? color : mat(color, opts));

function put(parent, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  parent.add(m);
  return m;
}

function makeFoamTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0.0, "rgba(255,255,255,0)");
  grad.addColorStop(0.6, "rgba(255,255,255,0)");
  grad.addColorStop(0.76, "rgba(255,255,255,0.85)");
  grad.addColorStop(0.86, "rgba(255,255,255,0.45)");
  grad.addColorStop(1.0, "rgba(255,255,255,0)");
  g.fillStyle = grad; g.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function addFoamRing(parent, x, z, radius, phase = 0) {
  const tex = makeFoamTexture();
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry((radius + 5) * 2, (radius + 5) * 2),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, 0.08, z);
  m.renderOrder = 2;
  parent.add(m);
  return { mesh: m, phase };
}

function glowSprite(color = 0xffffff, size = 4, opacity = 0.8) {
  const tex = makeGlowTexture();
  const mat = new THREE.SpriteMaterial({ map: tex, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const s = new THREE.Sprite(mat);
  s.scale.set(size, size, 1);
  return s;
}

/* --------------------------------------------------------------- hanok roofs */

/** Curved Korean tiled roof (hip roof) — extruded concave profile. */
function makeHanokRoof(width, depth, height, color = 0x2f7d6e) {
  const d = depth / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-d, 0.32);                                    // upturned eave tip
  shape.quadraticCurveTo(-d * 0.62, -0.08, -d * 0.34, height * 0.52);
  shape.quadraticCurveTo(-d * 0.14, height * 0.95, 0, height);
  shape.quadraticCurveTo(d * 0.14, height * 0.95, d * 0.34, height * 0.52);
  shape.quadraticCurveTo(d * 0.62, -0.08, d, 0.32);
  shape.lineTo(d * 0.96, 0.02);
  shape.quadraticCurveTo(d * 0.55, -0.3, d * 0.3, height * 0.42);
  shape.quadraticCurveTo(0, height * 0.62, -d * 0.3, height * 0.42);
  shape.quadraticCurveTo(-d * 0.55, -0.3, -d * 0.96, 0.02);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false, curveSegments: 8 });
  geo.translate(0, 0, -width / 2);
  geo.rotateY(Math.PI / 2); // extrusion now runs along X (roof width), profile depth along Z
  geo.computeVertexNormals();
  const m = mgeo(geo, mat(color, { flatShading: true, roughness: 0.7 }));
  return m;
}

function addRidge(roofGroup, width, y, color = 0x1d5c52) {
  const ridge = box(width * 0.99, 0.28, 0.3, color, { flatShading: true });
  ridge.position.set(0, y, 0);
  roofGroup.add(ridge);
}

/* ------------------------------------------------------------------ portal */

function makePortal({ sign, sub, accent = 0x2563eb, accentHex = "#2563eb", accent2 = "#1d4ed8" }) {
  const g = new THREE.Group();
  const postMat = mat(0xf1f5f9, { roughness: 0.6 });
  const capMat = mat(accent, { roughness: 0.5 });
  for (const sx of [-3.1, 3.1]) {
    put(g, box(0.8, 5.0, 0.8, postMat), sx, 2.5, 0);
    put(g, box(1.05, 0.4, 1.05, capMat), sx, 5.15, 0);
    put(g, box(1.2, 0.5, 1.2, mat(0xcbd5e1)), sx, 0.25, 0);
  }
  put(g, box(7.8, 0.85, 1.05, accent), 0, 5.55, 0);
  const signTex = makeSignTexture({ text: sign, sub, bg: [accentHex, accent2], w: 768, h: 200, fontPx: 72, subPx: 36 });
  const signMesh = makeSignMesh(signTex, 6.6);
  signMesh.position.set(0, 5.55, 0.58);
  g.add(signMesh);

  // glowing ring + swirling orbs
  const ringGroup = new THREE.Group();
  ringGroup.position.set(0, 2.85, 0);
  const ringMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, emissive: 0x334155, emissiveIntensity: 0.4, roughness: 0.4, metalness: 0.3 });
  const ring = mgeo(new THREE.TorusGeometry(2.05, 0.17, 10, 40), ringMat);
  ringGroup.add(ring);
  const orbMat = new THREE.MeshBasicMaterial({ color: 0xcbd5e1, toneMapped: false });
  const orbs = [];
  for (let i = 0; i < 4; i++) {
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), orbMat);
    orb.position.set(Math.cos(i * Math.PI / 2) * 2.05, Math.sin(i * Math.PI / 2) * 2.05, 0);
    ringGroup.add(orb);
    orbs.push(orb);
  }
  g.add(ringGroup);

  // portal film disc
  const discMat = new THREE.MeshBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.95, 36), discMat);
  disc.position.set(0, 2.85, 0);
  g.add(disc);

  // floor halo
  const floorMat = new THREE.MeshBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
  const floor = new THREE.Mesh(new THREE.RingGeometry(1.5, 2.8, 40), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0.05, 0);
  g.add(floor);

  // floating arrow (unlocked only)
  const arrow = cone(0.55, 1.0, 4, 0xffd43b, { emissive: 0x7a4d00, emissiveIntensity: 0.35, flatShading: true });
  arrow.rotation.x = Math.PI;
  arrow.position.set(0, 6.9, 0);
  arrow.visible = false;
  g.add(arrow);

  const halo = glowSprite(0xffe08a, 7, 0);
  halo.position.set(0, 2.85, 0.1);
  g.add(halo);

  const portal = {
    group: g, ringGroup, ring, disc, discMat, floor, floorMat, arrow, halo, orbMat, unlocked: false,
    setUnlocked(on) {
      portal.unlocked = on;
      ringMat.color.setHex(on ? 0xffc107 : 0x94a3b8);
      ringMat.emissive.setHex(on ? 0xff8f00 : 0x334155);
      ringMat.emissiveIntensity = on ? 0.85 : 0.4;
      orbMat.color.setHex(on ? 0xfff176 : 0xcbd5e1);
      discMat.color.setHex(on ? 0x67e8f9 : 0x94a3b8);
      discMat.opacity = on ? 0.42 : 0.22;
      floorMat.color.setHex(on ? 0xfde047 : 0x94a3b8);
      floorMat.opacity = on ? 0.65 : 0.3;
      arrow.visible = on;
      halo.material.opacity = on ? 0.36 : 0;
    },
    update(t, dt) {
      if (portal.unlocked) ringGroup.rotation.z += dt * 1.4;
      disc.scale.setScalar(1 + Math.sin(t * 3) * 0.03);
      const s = 1 + Math.sin(t * 2.2) * 0.03;
      floor.scale.set(s, s, 1);
      if (arrow.visible) arrow.position.y = 6.9 + Math.sin(t * 3.4) * 0.28;
      halo.scale.setScalar(7 + Math.sin(t * 4) * 0.8);
    },
  };
  return portal;
}

/* -------------------------------------------------------------------- NPCs */

function makeNpc({ id, name, emoji, outfit }) {
  const g = new THREE.Group();
  const avatar = createAvatar({ ...OUTFITS[outfit] });
  avatar.group.scale.setScalar(1.06);
  g.add(avatar.group);
  const tag = makeNameTagSprite(name, { accent: "#1f3f8f" });
  tag.position.set(0, 3.28, 0);
  tag.scale.set(2.75, 0.69, 1);
  g.add(tag);
  const markerMat = new THREE.SpriteMaterial({ map: makeMarkerTexture("todo"), transparent: true, depthWrite: false, toneMapped: false });
  const marker = new THREE.Sprite(markerMat);
  marker.position.set(0, 4.1, 0);
  marker.scale.set(1.05, 1.05, 1);
  g.add(marker);
  return { id, group: g, avatar, tag, marker, markerMat, emoji };
}

/* ------------------------------------------------------------------ ocean */

function buildOcean() {
  const W = 1800, D = 900, SX = 150, SZ = 75;
  const geo = new THREE.PlaneGeometry(W, D, SX, SZ);
  const uniforms = {
    uTime: { value: 0 },
    uFogColor: { value: new THREE.Color(0xcdeeff) },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */`
      uniform float uTime;
      varying float vH;
      varying vec3 vWorld;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        float t = uTime;
        float h = sin(wp.x * 0.075 + t * 1.15) * 0.42
                + sin(wp.z * 0.095 + t * 1.45) * 0.34
                + sin((wp.x + wp.z) * 0.045 + t * 0.8) * 0.36;
        wp.y += h;
        vH = h;
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */`
      uniform float uTime;
      uniform vec3 uFogColor;
      varying float vH;
      varying vec3 vWorld;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        float h = vH;
        vec3 deep = vec3(0.04, 0.38, 0.78);
        vec3 mid  = vec3(0.07, 0.58, 0.87);
        vec3 lite = vec3(0.34, 0.85, 0.94);
        float k = smoothstep(-0.75, 0.85, h);
        vec3 col = mix(deep, mid, k);
        col = mix(col, lite, smoothstep(0.3, 0.95, h) * 0.78);
        // foam-crested cartoon waves
        float crest = smoothstep(0.72, 0.99, h + sin(vWorld.x * 0.55 + uTime * 2.1) * 0.09);
        col = mix(col, vec3(0.95, 0.99, 1.0), crest * 0.82);
        // twinkling sparkles (cells of water catching the sun)
        vec2 uv = vWorld.xz * 0.62;
        vec2 cell = floor(uv);
        vec2 f = fract(uv) - 0.5;
        float rnd = hash(cell);
        float tw = 0.5 + 0.5 * sin(uTime * 2.6 + rnd * 6.2831);
        float star = smoothstep(0.16, 0.0, length(f)) * step(0.9, rnd) * smoothstep(0.55, 1.0, tw);
        col += vec3(0.95, 0.98, 1.0) * star * 1.6;
        // distance fog to match the scene fog
        float dist = distance(cameraPosition, vWorld);
        float fogF = smoothstep(140.0, 420.0, dist);
        col = mix(col, uFogColor, fogF);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    fog: false,
  });
  const mesh = new THREE.Mesh(geo, material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(210, 0, 0);
  mesh.receiveShadow = false;
  return { mesh, uniforms };
}

function buildSky() {
  const geo = new THREE.SphereGeometry(600, 32, 16);
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      uTop: { value: new THREE.Color(0x4fb4ff) },
      uMid: { value: new THREE.Color(0x9edcff) },
      uHorizon: { value: new THREE.Color(0xe8f8ff) },
    },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform vec3 uTop, uMid, uHorizon; varying vec3 vDir;
      void main(){
        float h = clamp(vDir.y * 1.05 + 0.02, -1.0, 1.0);
        vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.22, h));
        col = mix(col, uTop, smoothstep(0.22, 0.75, h));
        // warm sun glow
        float sun = pow(max(dot(normalize(vDir), normalize(vec3(0.45, 0.55, 0.4))), 0.0), 18.0);
        col += vec3(1.0, 0.92, 0.72) * sun * 0.5;
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(geo, material);
  mesh.renderOrder = -10;
  return mesh;
}

/* ------------------------------------------------------------------ clouds */

function buildClouds() {
  const group = new THREE.Group();
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, flatShading: true });
  const clouds = [];
  const rng = (() => { let s = 1234567; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  for (let i = 0; i < 16; i++) {
    const c = new THREE.Group();
    const n = 4 + Math.floor(rng() * 3);
    for (let j = 0; j < n; j++) {
      const r = 3.2 + rng() * 3.2;
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), cloudMat);
      m.position.set((j - n / 2) * 3.6 + rng() * 1.6, rng() * 1.8, (rng() - 0.5) * 3.2);
      m.scale.y = 0.72;
      c.add(m);
    }
    c.position.set(-560 + rng() * 1600, 42 + rng() * 26, -200 + rng() * 380);
    c.scale.setScalar(0.9 + rng() * 0.9);
    group.add(c);
    clouds.push({ g: c, speed: 0.8 + rng() * 1.1 });
  }
  return { group, clouds };
}

/* ------------------------------------------------------------------ gulls */

function makeGull() {
  const g = new THREE.Group();
  const white = mat(0xffffff, { roughness: 0.7 });
  const body = mgeo(new THREE.SphereGeometry(0.24, 10, 8), white);
  body.scale.set(0.6, 0.55, 1.5);
  g.add(body);
  const head = mgeo(new THREE.SphereGeometry(0.15, 8, 8), white);
  head.position.set(0, 0.12, 0.38);
  g.add(head);
  const beak = cone(0.06, 0.2, 6, 0xff9f1c);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.11, 0.58);
  g.add(beak);
  const wingGeo = new THREE.BoxGeometry(0.95, 0.05, 0.34);
  wingGeo.translate(0.475, 0, 0);
  const wingL = mgeo(wingGeo, mat(0xf1f5f9, { roughness: 0.7 }));
  wingL.position.set(-0.1, 0.05, 0);
  g.add(wingL);
  const wingR = mgeo(wingGeo.clone(), mat(0xf1f5f9, { roughness: 0.7 }));
  wingR.position.set(0.1, 0.05, 0);
  wingR.scale.x = -1;
  g.add(wingR);
  g.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  g.userData = { wingL, wingR };
  return g;
}

function addGullFlock(scene, { cx, cy = 12, cz = 0, count = 2, radius = 18, spread = 0, speed = 0.35, follow = null }) {
  const gulls = [];
  for (let i = 0; i < count; i++) {
    const mesh = makeGull();
    mesh.scale.setScalar(1.5);
    scene.add(mesh);
    gulls.push({
      mesh,
      cx, cy: cy + i * 2.4, cz,
      radius: radius + i * 3.5 + spread,
      speed: speed * (0.85 + i * 0.18) * (i % 2 === 0 ? 1 : -1),
      phase: i * 2.1 + cx * 0.01,
      follow,
    });
  }
  return gulls;
}

/* ================================================================== STAGES */

function addIsland(group, radius, topColor, sideColor, topRough = 0.95) {
  const side = cyl(radius, radius * 0.965, 2.7, 64, sideColor, { flatShading: true, roughness: 0.9 });
  side.position.y = -0.15; // top at y = 1.2
  side.castShadow = false;
  group.add(side);
  const top = mgeo(new THREE.CircleGeometry(radius - 0.25, 64), mat(topColor, { roughness: topRough }), false, true);
  top.rotation.x = -Math.PI / 2;
  top.position.y = 1.205;
  group.add(top);
  return top;
}

/* ------------------------------------------------------- STAGE 1: AIRPORT */

function buildAirport() {
  const g = new THREE.Group();
  g.position.set(AREA_X.airport, 0, 0);
  const R = 30;
  addIsland(g, R, 0xcbd5e1, 0x8b9bb4);

  // centre walkway + yellow guide dashes
  const path = mgeo(new THREE.BoxGeometry(6.4, 0.05, 36), mat(0xdfe7f2, { roughness: 0.95 }), false, true);
  put(g, path, 0, 1.235, 3);
  const dashMat = mat(0xfbbf24, { roughness: 0.6 });
  for (let z = 13; z >= -6; z -= 2.4) {
    put(g, mgeo(new THREE.BoxGeometry(0.3, 0.04, 1.25), dashMat, false, true), 0, 1.265, z);
  }

  // runway strip (decor) on the left
  put(g, mgeo(new THREE.BoxGeometry(9, 0.05, 40), mat(0x475569), false, true), -17, 1.235, -4, 0, 0.12, 0);
  for (let i = 0; i < 7; i++) {
    put(g, mgeo(new THREE.BoxGeometry(0.4, 0.04, 2.0), mat(0xf8fafc), false, true), -17 + Math.sin(0.12) * (i * 5 - 15) * -1, 1.265, -22 + i * 5.8, 0, 0.12, 0);
  }

  // ---- terminal building
  const term = new THREE.Group(); term.position.set(0, 0, -19); g.add(term);
  put(term, box(28, 9.4, 10, 0xf1f5fb), 0, 1.2 + 4.7, 0);
  put(term, box(24.4, 5.4, 0.3, 0x5bb8ff, { roughness: 0.15, metalness: 0.15, emissive: 0x1b7fd6, emissiveIntensity: 0.22 }), 0, 5.4, 5.02);
  for (let i = -4; i <= 4; i++) put(term, box(0.28, 5.4, 0.36, 0xf8fafc), i * 3, 5.4, 5.06);
  put(term, box(22, 1.4, 0.36, 0x93c5fd, { emissive: 0x3b82f6, emissiveIntensity: 0.18 }), 0, 8.8, 5.04);
  put(term, box(29.8, 0.85, 11.6, 0x2563eb), 0, 1.2 + 9.8, 0);
  put(term, box(29.8, 0.4, 1.2, 0xfbbf24), 0, 1.2 + 9.35, 5.8);
  // entrance doors
  put(term, box(5.4, 4.2, 0.4, 0x1e40af, { roughness: 0.3 }), 0, 3.3, 5.08);
  put(term, box(0.25, 4.2, 0.45, 0x93c5fd), 0, 3.3, 5.1);
  // Arrivals sign
  const arrTex = makeSignTexture({ text: "ARRIVALS", sub: "입국장", bg: ["#0ea5e9", "#0369a1"], w: 640, h: 180, fontPx: 70, subPx: 40 });
  const arrSign = makeSignMesh(arrTex, 5.2);
  arrSign.position.set(0, 6.35, 5.2); term.add(arrSign);
  // Rooftop main sign
  const mainTex = makeSignTexture({ text: "INCHEON AIRPORT", sub: "인천국제공항", bg: ["#2563eb", "#1e3a8a"], w: 1024, h: 200, fontPx: 86, subPx: 46 });
  const mainSign = makeSignMesh(mainTex, 17);
  mainSign.position.set(0, 1.2 + 11.2, 4.4); term.add(mainSign);
  // supports for the rooftop sign
  for (const sx of [-6, 0, 6]) put(term, box(0.25, 1.2, 0.25, 0x1e3a8a), sx, 1.2 + 10.5, 4.3);

  // ---- control tower
  const tower = new THREE.Group(); tower.position.set(16.5, 0, -18); g.add(tower);
  put(tower, cyl(1.3, 1.6, 10.5, 14, 0xe2e8f0), 0, 1.2 + 5.25, 0);
  put(tower, cyl(1.36, 1.36, 1.2, 14, 0x2563eb), 0, 1.2 + 8.2, 0);
  put(tower, cyl(2.4, 2.0, 2.2, 14, 0x38bdf8, { roughness: 0.2, emissive: 0x0284c7, emissiveIntensity: 0.25 }), 0, 1.2 + 11.8, 0);
  put(tower, cyl(2.55, 2.55, 0.35, 14, 0x1d4ed8), 0, 1.2 + 13.0, 0);
  put(tower, cone(2.2, 1.3, 14, 0x1d4ed8), 0, 1.2 + 13.8, 0);
  put(tower, cyl(0.09, 0.09, 3.2, 8, 0xef4444), 0, 1.2 + 15.9, 0);
  put(tower, sph(0.22, 0xef4444, null, 10, 8), 0, 1.2 + 17.5, 0);

  // ---- baggage carousel (animated suitcases)
  const bag = new THREE.Group(); bag.position.set(-10, 1.2, 1); g.add(bag);
  put(bag, box(7.2, 0.5, 3.6, 0x64748b), 0, 0.3, 0);
  put(bag, box(6.6, 0.22, 3.0, 0x334155, { roughness: 0.5 }), 0, 0.68, 0);
  for (const sx of [-3.0, 3.0]) put(bag, cyl(0.12, 0.12, 3.4, 8, 0x94a3b8), sx, 1.7, 0);
  put(bag, box(6.8, 0.18, 0.5, 0x94a3b8), 0, 3.4, 0);
  const beltTex = makeSignTexture({ text: "BAGGAGE CLAIM", sub: "수하물 찾는 곳", bg: ["#0f766e", "#115e59"], w: 768, h: 180, fontPx: 66, subPx: 40 });
  const beltSign = makeSignMesh(beltTex, 5.2);
  beltSign.position.set(-0.2, 3.75, 0); bag.add(beltSign);
  const suitcaseColors = [0xf87171, 0xfbbf24, 0x34d399, 0x60a5fa];
  const suitcases = [];
  suitcaseColors.forEach((col, i) => {
    const s = new THREE.Group();
    put(s, box(0.72, 0.55, 0.34, col, { roughness: 0.6 }), 0, 0, 0);
    put(s, box(0.2, 0.1, 0.06, 0x334155), 0, 0.32, 0);
    bag.add(s);
    suitcases.push({ g: s, i });
  });

  // ---- info desk
  const info = new THREE.Group(); info.position.set(10.5, 1.2, 4.5); g.add(info);
  put(info, box(4.4, 1.35, 1.5, 0x2563eb), 0, 0.7, 0);
  put(info, box(4.7, 0.16, 1.8, 0xf8fafc), 0, 1.44, 0);
  put(info, cyl(0.08, 0.08, 3.2, 8, 0x64748b), 1.9, 2.6, -0.5);
  const infoTex = makeSignTexture({ text: "i  INFORMATION", sub: "안내 데스크", bg: ["#facc15", "#f59e0b"], color: "#1f2937", subColor: "#1f2937", w: 768, h: 190, fontPx: 66, subPx: 40 });
  const infoSign = makeSignMesh(infoTex, 4.4);
  infoSign.position.set(1.9, 4.5, -0.45); info.add(infoSign);

  // ---- benches & plants
  const bench = (x, z, ry) => {
    const b = new THREE.Group(); b.position.set(x, 1.2, z); b.rotation.y = ry; g.add(b);
    put(b, box(3.0, 0.16, 0.85, 0x3b82f6), 0, 0.62, 0);
    put(b, box(3.0, 0.62, 0.14, 0x3b82f6), 0, 1.0, -0.4);
    for (const sx of [-1.2, 1.2]) put(b, box(0.14, 0.55, 0.8, 0x334155), sx, 0.3, 0);
  };
  bench(8.2, 11.5, -0.25); bench(-8.2, 11.5, 0.25);
  const plant = (x, z, s = 1) => {
    const p = new THREE.Group(); p.position.set(x, 1.2, z); p.scale.setScalar(s); g.add(p);
    put(p, cyl(0.55, 0.42, 0.7, 10, 0xb45309), 0, 0.35, 0);
    put(p, sph(0.72, 0x22c55e, { flatShading: true }, 10, 8), 0, 1.25, 0);
    put(p, sph(0.5, 0x4ade80, { flatShading: true }, 10, 8), 0.35, 1.55, 0.15);
    put(p, sph(0.42, 0x16a34a, { flatShading: true }, 10, 8), -0.35, 1.5, -0.1);
  };
  plant(7.8, 3.2); plant(-6.8, 12.6); plant(-13, 12); plant(13.5, 10.5, 0.9); plant(-20, 6, 1.1); plant(21, 1.0);

  // ---- portal to Seoul
  const portal = makePortal({
    sign: "TO SEOUL →", sub: "서울로 가는 문", accentHex: "#2563eb", accent2: "#1d4ed8",
  });
  portal.group.position.set(0, 1.2, -8);
  g.add(portal.group);

  // ---- NPC Officer Min
  const npc = makeNpc({ id: "min", name: "Officer Min", emoji: "👮", outfit: "officer" });
  npc.group.position.set(0, 1.2, 8);
  g.add(npc.group);

  // ---- flying airplane (orbit)
  const plane = new THREE.Group();
  const fuselage = cyl(0.9, 0.9, 8, 12, 0xf8fafc); fuselage.rotation.x = Math.PI / 2; plane.add(fuselage);
  const nose = cone(0.9, 1.8, 12, 0xf8fafc); nose.rotation.x = Math.PI / 2; nose.position.set(0, 0, 4.9); plane.add(nose);
  plane.add(put(plane, box(11, 0.3, 2.0, 0xe2e8f0), 0, 0.1, -0.2));
  put(plane, box(0.3, 2.2, 1.6, 0x2563eb), 0, 1.2, -3.4);
  put(plane, box(4.2, 0.25, 1.2, 0xe2e8f0), 0, 0.15, -3.6);
  for (const sx of [-3.2, 3.2]) {
    const eng = cyl(0.42, 0.42, 1.6, 10, 0x94a3b8); eng.rotation.x = Math.PI / 2; put(plane, eng, sx, -0.35, 0.4);
  }
  put(plane, box(8.2, 0.2, 0.7, 0x3b82f6), 0, 0.34, -1.4);
  plane.scale.setScalar(1.15);
  plane.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  g.add(plane);

  // ---- floating deposit: bank of 2 gulls near the airport
  const gullSpecs = { cx: 0, cy: 13, cz: 2, count: 2, radius: 20, speed: 0.3 };

  return {
    id: "airport", group: g, walkY: WALK_Y,
    walkRadius: R - 1.6,
    colliders: [
      { x: -9, z: -19, r: 5.6 }, { x: 0, z: -19, r: 5.6 }, { x: 9, z: -19, r: 5.6 },
      { x: 16.5, z: -18, r: 2.3 },
      { x: -10, z: 1, r: 4.2 }, { x: 10.5, z: 4.5, r: 2.9 },
      { x: 8.2, z: 11.5, r: 1.5 }, { x: -8.2, z: 11.5, r: 1.5 },
      { x: 7.8, z: 3.2, r: 0.8 }, { x: -6.8, z: 12.6, r: 0.8 }, { x: -13, z: 12, r: 0.8 },
      { x: 13.5, z: 10.5, r: 0.8 }, { x: -20, z: 6, r: 0.9 }, { x: 21, z: 1, r: 0.9 },
      { x: -3.1, z: -8, r: 0.85 }, { x: 3.1, z: -8, r: 0.85 },
    ],
    npc, npcPos: { x: 0, z: 8 }, sidePos: { x: 3.8, z: 8 },
    npcCollider: { x: 0, z: 8, r: 1.15 },
    portal, portalPos: { x: 0, z: -8 },
    gullSpecs,
    animate(t, dt) {
      // suitcases loop around the carousel
      for (const s of suitcases) {
        const a = t * 0.85 + s.i * (Math.PI / 2);
        s.g.position.set(Math.cos(a) * 2.35, 1.02, Math.sin(a) * 0.95);
        s.g.rotation.y = -a + Math.PI / 2;
      }
      // airplane circles the airport
      const a = t * 0.14;
      plane.position.set(Math.cos(a) * 75, 40 + Math.sin(a * 2) * 2, Math.sin(a) * 75);
      plane.rotation.y = -a + 0.0; // nose (+z local) faces the tangent
      plane.rotation.z = 0.22;
    },
  };
}

/* --------------------------------------------------------- STAGE 2: SEOUL */

function buildGwanghwamun() {
  const gate = new THREE.Group();
  const stone = mat(0xcfc8ba, { roughness: 0.92 });
  const stoneLight = mat(0xe6e0d2, { roughness: 0.9 });
  // stone base + top slab
  put(gate, box(22, 4.4, 5.6, stone), 0, 2.2, 0);
  put(gate, box(23.2, 0.45, 6.4, stoneLight), 0, 4.6, 0);
  // three arched openings (dark shape on the front face + arch frame)
  for (const ax of [-6.2, 0, 6.2]) {
    put(gate, box(2.9, 3.3, 0.26, 0x16323a), ax, 2.05, 2.78);
    const arch = mgeo(new THREE.CircleGeometry(1.45, 20, 0, Math.PI), mat(0x16323a));
    arch.position.set(ax, 3.7, 2.78);
    gate.add(arch);
    const frame = mgeo(new THREE.TorusGeometry(1.55, 0.16, 6, 24, Math.PI), stoneLight);
    frame.position.set(ax, 3.7, 2.86);
    gate.add(frame);
  }
  // stone balustrade on the slab
  for (const sz of [-2.9, 2.9]) {
    put(gate, box(21.5, 0.7, 0.24, stoneLight), 0, 5.15, sz);
  }
  // pavilion floor + columns
  put(gate, box(17.5, 0.4, 4.4, 0xe9dfc7), 0, 5.0, 0);
  const red = mat(0xc0392b, { roughness: 0.7 });
  for (const cx of [-7.2, -3.6, 0, 3.6, 7.2]) {
    for (const cz of [-1.75, 1.75]) {
      put(gate, cyl(0.3, 0.34, 2.9, 10, red), cx, 6.65, cz);
    }
  }
  // dancheong wall (white panel with green/red beams)
  put(gate, box(15.2, 2.5, 0.4, 0xf5efe0), 0, 6.55, 0);
  put(gate, box(15.4, 0.42, 0.52, 0x1f9d8b), 0, 7.6, 0);
  put(gate, box(15.4, 0.3, 0.52, 0xd94f3d), 0, 7.18, 0);
  put(gate, box(15.4, 0.34, 0.52, 0x2f7d6e), 0, 5.56, 0);
  for (const bx of [-5.2, -1.8, 1.8, 5.2]) put(gate, box(0.32, 2.2, 0.5, 0x1f9d8b), bx, 6.4, 0.15);

  // lower roof
  const lower = makeHanokRoof(21.5, 7.4, 2.0, 0x2f7d6e);
  lower.position.set(0, 7.75, 0);
  gate.add(lower);
  addRidge(lower, 21.5, 2.0, 0x1d5c52);
  // eave trim (warm cream underside strip)
  put(gate, box(21.9, 0.28, 0.5, 0xf3e2b3), 0, 7.82, 3.55);
  put(gate, box(21.9, 0.28, 0.5, 0xf3e2b3), 0, 7.82, -3.55);

  // upper storey
  put(gate, box(12.4, 1.7, 2.6, 0xf5efe0), 0, 9.55, 0);
  put(gate, box(12.6, 0.34, 0.4, 0x1f9d8b), 0, 9.9, 1.3);
  for (const cx of [-5.2, -1.7, 1.7, 5.2]) put(gate, cyl(0.26, 0.28, 1.7, 8, red), cx, 9.55, 1.35);
  const upper = makeHanokRoof(16.5, 5.6, 1.9, 0x2f7d6e);
  upper.position.set(0, 10.35, 0);
  gate.add(upper);
  addRidge(upper, 16.5, 1.9, 0x1d5c52);

  // name plaque 광화문
  const plaqueTex = makeSignTexture({
    text: "광화문", bg: ["#1e293b", "#0f172a"], color: "#fde68a", border: "#f59e0b",
    w: 512, h: 190, fontPx: 92, weight: 900,
  });
  const plaque = makeSignMesh(plaqueTex, 3.4);
  plaque.position.set(0, 9.55, 1.9);
  gate.add(plaque);
  return gate;
}

function buildHall(width = 18, depth = 7, wallH = 3.4) {
  const hall = new THREE.Group();
  put(hall, box(width + 2, 0.6, depth + 1.6, 0xe6e0d2), 0, 0.3, 0);
  put(hall, box(width - 2, wallH, depth - 1, 0xf5efe0), 0, 0.6 + wallH / 2, 0);
  put(hall, box(width - 1.6, 0.45, depth - 0.7, 0x1f9d8b), 0, 0.6 + wallH - 0.25, 0);
  const red = mat(0xc0392b);
  for (const cx of [-width / 2 + 1.4, -width / 4, 0, width / 4, width / 2 - 1.4]) {
    put(hall, cyl(0.28, 0.3, wallH, 8, red), cx, 0.6 + wallH / 2, depth / 2 - 0.5);
  }
  const r1 = makeHanokRoof(width + 3, depth + 2.2, 2.3, 0x2f7d6e);
  r1.position.set(0, 0.6 + wallH + 0.1, 0); hall.add(r1);
  addRidge(r1, width + 3, 2.3, 0x1d5c52);
  put(hall, box(width - 3, 1.4, depth - 3, 0xf5efe0), 0, 0.6 + wallH + 1.5, 0);
  const r2 = makeHanokRoof(width - 1, depth + 0.2, 2.0, 0x2f7d6e);
  r2.position.set(0, 0.6 + wallH + 2.2, 0); hall.add(r2);
  addRidge(r2, width - 1, 2.0, 0x1d5c52);
  return hall;
}

function buildSejong() {
  const g = new THREE.Group();
  const stone = mat(0xb6b0a4, { roughness: 0.92 });
  put(g, box(3.4, 0.5, 3.4, mat(0x9c968a)), 0, 0.25, 0);
  put(g, box(2.8, 2.4, 2.8, stone), 0, 1.7, 0);
  put(g, box(3.2, 0.3, 3.2, mat(0xdcd6c8)), 0, 3.05, 0);
  const plTex = makeSignTexture({ text: "세종대왕", sub: "KING SEJONG THE GREAT", bg: ["#3b2f2f", "#1f1818"], color: "#fcd34d", border: "#b45309", w: 640, h: 220, fontPx: 74, subPx: 30 });
  const pl = makeSignMesh(plTex, 2.3);
  pl.position.set(0, 1.75, 1.45); g.add(pl);

  const gold = mat(0xf2b705, { roughness: 0.32, metalness: 0.55, emissive: 0x6b4300, emissiveIntensity: 0.22 });
  const goldLite = mat(0xffd84d, { roughness: 0.3, metalness: 0.5, emissive: 0x7a5200, emissiveIntensity: 0.25 });
  // throne
  put(g, box(1.9, 1.7, 0.5, gold), 0, 4.05, -1.05);
  put(g, box(2.3, 0.4, 0.6, gold), 0, 5.0, -1.05);
  // seated robe
  const robe = cyl(0.95, 1.4, 1.6, 14, gold); put(g, robe, 0, 4.0, 0);
  // torso + arms
  put(g, cyl(0.62, 0.82, 1.15, 12, gold), 0, 5.15, 0);
  const armL = cyl(0.24, 0.26, 1.0, 8, gold); put(g, armL, -0.72, 5.1, 0.25, 0.9, 0, 0.3);
  const armR = cyl(0.24, 0.26, 1.0, 8, gold); put(g, armR, 0.72, 5.1, 0.25, 0.9, 0, -0.3);
  // open book
  const book = box(0.95, 0.12, 0.62, goldLite); put(g, book, 0, 4.88, 0.78, 0.35, 0, 0);
  // head + crown
  put(g, sph(0.45, gold, null, 18, 14), 0, 6.05, 0);
  put(g, box(0.95, 0.3, 0.72, goldLite), 0, 6.45, -0.03);
  put(g, box(0.55, 0.28, 0.5, goldLite), 0, 6.68, -0.05);
  put(g, box(0.16, 0.5, 0.9, goldLite), -0.58, 6.34, -0.05);
  put(g, box(0.16, 0.5, 0.9, goldLite), 0.58, 6.34, -0.05);
  // beard
  put(g, cone(0.24, 0.5, 8, gold), 0, 5.72, 0.36, Math.PI, 0, 0);
  return g;
}

function buildNamsanTower() {
  const g = new THREE.Group();
  // green hill
  const hill = cone(12, 11, 12, 0x58b368, { flatShading: true });
  put(g, hill, 0, 5.5 + 1.2, 0);
  const hill2 = cone(8, 8, 12, 0x64bd72, { flatShading: true });
  put(g, hill2, 2.5, 4.0 + 1.2, 1.0);
  // tower
  const baseY = 1.2 + 10.4;
  put(g, cyl(0.75, 1.05, 14, 12, 0xf8fafc), 0, baseY + 7, 0);
  put(g, cyl(0.82, 0.86, 1.6, 12, 0xef4444), 0, baseY + 8.5, 0);
  put(g, cyl(2.05, 1.6, 2.2, 16, 0xf1f5f9), 0, baseY + 15.4, 0);
  put(g, cyl(2.1, 2.1, 0.75, 16, 0x38bdf8, { emissive: 0x0ea5e9, emissiveIntensity: 0.35 }), 0, baseY + 15.9, 0);
  put(g, cyl(2.0, 2.0, 0.28, 16, 0xef4444), 0, baseY + 16.7, 0);
  put(g, cyl(0.7, 0.9, 1.2, 10, 0xe2e8f0), 0, baseY + 17.5, 0);
  put(g, cyl(0.1, 0.12, 5.5, 8, 0xef4444), 0, baseY + 21.0, 0);
  return g;
}

function makeCherryTree(scale = 1, green = false) {
  const g = new THREE.Group();
  put(g, cyl(0.22, 0.34, 2.6, 8, 0x8b5a2b, { flatShading: true }), 0, 1.3, 0);
  const cols = green ? [0x4ade80, 0x22c55e, 0x16a34a] : [0xffb3d1, 0xff8fbc, 0xffc9de];
  const puffs = [[0, 3.4, 0, 1.35], [-0.9, 3.0, 0.3, 0.95], [0.9, 3.0, -0.2, 0.95], [0.2, 4.2, 0.2, 0.9], [-0.3, 3.1, -0.8, 0.85]];
  puffs.forEach(([x, y, z, r], i) => {
    put(g, sph(r, cols[i % cols.length], { flatShading: true }, 12, 10), x, y, z);
  });
  g.scale.setScalar(scale);
  return g;
}

function makeLampPost() {
  const g = new THREE.Group();
  put(g, cyl(0.1, 0.15, 3.2, 8, 0x6b4a2b), 0, 1.6, 0);
  put(g, box(0.7, 0.12, 0.7, 0x6b4a2b), 0, 3.2, 0);
  const lamp = put(g, box(0.55, 0.7, 0.55, 0xffe08a, { emissive: 0xffb703, emissiveIntensity: 0.7, roughness: 0.5 }), 0, 3.62, 0);
  put(g, cone(0.62, 0.42, 4, 0x8b3a3a, { flatShading: true }), 0, 4.18, 0, 0, Math.PI / 4, 0);
  return { g, lamp };
}

function buildSeoul() {
  const g = new THREE.Group();
  g.position.set(AREA_X.seoul, 0, 0);
  const R = 32;
  addIsland(g, R, 0xefe5cd, 0xc7b48c);

  // plaza walkway + guide dashes
  put(g, mgeo(new THREE.BoxGeometry(7.4, 0.05, 42), mat(0xf8f2e2, { roughness: 0.95 }), false, true), 0, 1.235, 1);
  const dashMat = mat(0xeab308, { roughness: 0.6 });
  for (let z = 14; z >= -8; z -= 2.4) put(g, mgeo(new THREE.BoxGeometry(0.3, 0.04, 1.25), dashMat, false, true), 0, 1.265, z);

  // decorative flower beds / grass patches
  for (const [x, z, col] of [[-13, 6, 0x86efac], [13, 6, 0x86efac], [-16, -4, 0xbef264], [16, -4, 0xbef264]]) {
    const bed = mgeo(new THREE.CircleGeometry(4.6, 20), mat(col, { roughness: 1 }), false, true);
    bed.rotation.x = -Math.PI / 2; bed.position.set(x, 1.225, z); g.add(bed);
  }
  // tiny flowers
  const flowerCols = [0xff6b9a, 0xffd166, 0xffffff, 0xc084fc];
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4, rr = 1.5 + (i % 5) * 0.6;
    const cx = (i % 2 === 0 ? -13 : 13) + Math.cos(a) * rr * 0.6;
    const cz = 6 + Math.sin(a) * rr * 0.55;
    const f = sph(0.17, flowerCols[i % 4], { roughness: 0.6 }, 8, 6);
    f.position.set(cx, 1.42, cz); f.castShadow = false; g.add(f);
    put(g, cyl(0.03, 0.03, 0.25, 5, 0x22c55e), cx, 1.3, cz);
  }

  // Gwanghwamun gate (hero landmark) + Gyeongbokgung hall behind
  const gate = buildGwanghwamun();
  gate.position.set(0, 1.2, -22);
  g.add(gate);
  const hall = buildHall(20, 8, 3.6);
  hall.position.set(0, 1.2, -33);
  hall.scale.setScalar(1.08);
  g.add(hall);

  // Sejong the Great statue
  const sejong = buildSejong();
  sejong.position.set(-9.5, 1.2, -3);
  g.add(sejong);

  // Namsan Seoul Tower in the distance
  const namsan = buildNamsanTower();
  namsan.position.set(30, 0, -34);
  g.add(namsan);

  // trees, lamps
  const trees = [
    [-15, 4, 1.0, false], [15, 4, 1.05, false], [-19, -9, 1.1, false], [19, -9, 1.1, false],
    [-20, 12, 0.9, true], [20, 13, 0.95, true], [-24, -1, 0.8, true], [24, 0, 0.85, true],
  ];
  for (const [x, z, s, green] of trees) {
    const t = makeCherryTree(s, green);
    t.position.set(x, 1.2, z);
    t.rotation.y = x * 0.7;
    g.add(t);
  }
  const lamps = [];
  for (const [x, z] of [[-4.6, 2.5], [4.6, 2.5], [-4.6, -6], [4.6, -6], [-4.6, 11], [4.6, 11]]) {
    const lp = makeLampPost();
    lp.g.position.set(x, 1.2, z);
    g.add(lp.g);
    lamps.push(lp);
  }

  // portal to East Sea Port
  const portal = makePortal({ sign: "TO EAST SEA →", sub: "동해 항구로 가는 문", accentHex: "#0d9488", accent2: "#0f766e" });
  portal.group.position.set(0, 1.2, -10);
  g.add(portal.group);

  // NPC Jiyeon
  const npc = makeNpc({ id: "jiyeon", name: "Jiyeon", emoji: "👩‍🎓", outfit: "hanbok" });
  npc.group.position.set(0, 1.2, 8);
  g.add(npc.group);

  const gullSpecs = { cx: 0, cy: 22, cz: -14, count: 1, radius: 26, speed: 0.22 };

  return {
    id: "seoul", group: g, walkY: WALK_Y,
    walkRadius: R - 1.8,
    colliders: [
      { x: -8, z: -22, r: 4.6 }, { x: 0, z: -22, r: 4.6 }, { x: 8, z: -22, r: 4.6 },
      { x: 0, z: -33, r: 9 },
      { x: -9.5, z: -3, r: 3.0 },
      { x: 30, z: -34, r: 12.5 },
      ...trees.map(([x, z]) => ({ x, z, r: 1.15 })),
      ...lamps.map((lp) => ({ x: lp.g.position.x, z: lp.g.position.z, r: 0.55 })),
      { x: -3.1, z: -10, r: 0.85 }, { x: 3.1, z: -10, r: 0.85 },
    ],
    npc, npcPos: { x: 0, z: 8 }, sidePos: { x: 3.8, z: 8 },
    npcCollider: { x: 0, z: 8, r: 1.15 },
    portal, portalPos: { x: 0, z: -10 },
    gullSpecs,
    animate(t) {
      // gentle lamp flicker
      for (let i = 0; i < lamps.length; i++) {
        lamps[i].lamp.material.emissiveIntensity = 0.62 + Math.sin(t * 2.4 + i) * 0.1;
      }
    },
  };
}

/* --------------------------------------------------- STAGE 3: EAST SEA PORT */

function buildFerry() {
  const group = new THREE.Group(); // moved by the game
  const body = new THREE.Group();  // bobs on the waves
  group.add(body);

  // Hull plan-view shape (x = length, y = width), extruded upward
  const hullShape = new THREE.Shape();
  hullShape.moveTo(8, 0);
  hullShape.quadraticCurveTo(6.4, 1.65, 3.6, 2.15);
  hullShape.lineTo(-5.4, 2.25);
  hullShape.quadraticCurveTo(-7.4, 2.1, -7.9, 0);
  hullShape.quadraticCurveTo(-7.4, -2.1, -5.4, -2.25);
  hullShape.lineTo(3.6, -2.15);
  hullShape.quadraticCurveTo(6.4, -1.65, 8, 0);
  const hullGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 1.5, bevelEnabled: false, curveSegments: 10 });
  hullGeo.rotateX(-Math.PI / 2); // extrude → +Y, shape y → -Z
  const hull = mgeo(hullGeo, mat(0xf8fafc, { roughness: 0.55 }));
  hull.position.y = -0.5; // hull spans y -0.5 .. 1.0
  body.add(hull);

  // blue waterline band (slightly larger copy)
  const bandGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 0.45, bevelEnabled: false, curveSegments: 10 });
  bandGeo.rotateX(-Math.PI / 2);
  const band = mgeo(bandGeo, mat(0x1d4ed8, { roughness: 0.55 }));
  band.scale.set(1.015, 1, 1.03);
  band.position.y = -0.5;
  body.add(band);
  // red keel hint
  const keel = box(13.5, 0.28, 3.2, 0xb91c1c);
  keel.position.set(-0.4, -0.52, 0);
  body.add(keel);

  // main deck
  put(body, box(13.4, 0.2, 3.85, 0xf1e3c6), -0.6, 1.02, 0);

  // ship name art on both sides
  const sideTex = makeFerrySideTexture();
  const sideMat = new THREE.MeshBasicMaterial({ map: sideTex, transparent: true, toneMapped: false });
  const sideGeo = new THREE.PlaneGeometry(8.2, 2.05);
  const sideR = new THREE.Mesh(sideGeo, sideMat);
  sideR.position.set(-0.6, 0.42, 2.27);
  body.add(sideR);
  const sideL = new THREE.Mesh(sideGeo, sideMat);
  sideL.position.set(-0.6, 0.42, -2.27);
  sideL.rotation.y = Math.PI;
  body.add(sideL);

  // cabin (lower)
  put(body, box(6.4, 2.0, 3.4, 0xf8fafc), 1.7, 2.1, 0);
  put(body, box(6.5, 0.24, 3.5, 0x2563eb), 1.7, 3.12, 0);
  const winMat = mat(0x38bdf8, { roughness: 0.15, emissive: 0x0284c7, emissiveIntensity: 0.35 });
  put(body, box(5.4, 0.8, 0.12, winMat), 1.7, 2.45, 1.72);
  put(body, box(5.4, 0.8, 0.12, winMat), 1.7, 2.45, -1.72);
  for (const wx of [-0.2, 1.2, 2.6, 3.9]) {
    put(body, box(0.14, 0.9, 0.16, 0xf8fafc), wx, 2.45, 1.73);
    put(body, box(0.14, 0.9, 0.16, 0xf8fafc), wx, 2.45, -1.73);
  }
  // cabin rear door (facing the stern deck)
  put(body, box(0.12, 1.55, 0.95, 0x1e3a8a), -1.55, 1.88, 0);
  put(body, box(0.16, 0.2, 1.05, 0xffd43b), -1.55, 2.72, 0);

  // upper bridge
  put(body, box(3.2, 1.3, 2.7, 0xf8fafc), 3.1, 3.85, 0);
  put(body, box(2.5, 0.55, 0.12, winMat), 3.3, 4.0, 1.37);
  put(body, box(2.5, 0.55, 0.12, winMat), 3.3, 4.0, -1.37);
  put(body, box(0.12, 0.55, 1.9, winMat), 4.72, 4.0, 0);
  put(body, box(3.7, 0.22, 3.1, 0x1d4ed8), 3.1, 4.6, 0);

  // funnel
  put(body, cyl(0.52, 0.62, 2.0, 12, 0x2563eb), 1.3, 5.3, 0);
  put(body, cyl(0.55, 0.55, 0.42, 12, 0xef4444), 1.3, 6.3, 0);
  put(body, cyl(0.5, 0.55, 0.22, 12, 0x1f2937), 1.3, 6.62, 0);
  // mast + radar
  put(body, cyl(0.08, 0.1, 3.0, 8, 0xf8fafc), 4.2, 6.0, 0);
  put(body, sph(0.18, 0xef4444, null, 8, 8), 4.2, 7.55, 0);
  const radar = box(1.4, 0.12, 0.22, 0xe2e8f0);
  put(body, radar, 4.2, 6.55, 0);

  // railings (posts + top rail)
  const railMat = mat(0xf8fafc, { roughness: 0.5 });
  for (let x = -7.2; x <= 6.8; x += 1.6) {
    for (const sz of [-1.95, 1.95]) put(body, cyl(0.055, 0.055, 0.78, 6, railMat), x, 1.52, sz);
  }
  for (const sz of [-1.95, 1.95]) put(body, box(14.2, 0.09, 0.09, railMat), -0.2, 1.92, sz);
  for (let z = -1.6; z <= 1.6; z += 0.8) put(body, cyl(0.055, 0.055, 0.78, 6, railMat), -7.3, 1.52, z);
  put(body, box(0.09, 0.09, 3.9, railMat), -7.3, 1.92, 0);
  // bow rail
  for (let z = -1.2; z <= 1.2; z += 0.8) put(body, cyl(0.055, 0.055, 0.78, 6, railMat), 7.0, 1.52, z * 0.8);
  put(body, box(0.09, 0.09, 2.1, railMat), 7.0, 1.92, 0);

  // orange life rings
  for (const [lx, lz] of [[-0.6, 1.98], [3.4, -1.98], [-5.4, -1.98]]) {
    const ring = mgeo(new THREE.TorusGeometry(0.27, 0.09, 8, 16), mat(0xff7f11, { roughness: 0.5 }));
    ring.position.set(lx, 1.45, lz);
    body.add(ring);
  }

  // stern flag (small Taegeukgi)
  put(body, cyl(0.05, 0.05, 2.6, 6, 0xf8fafc), -7.2, 3.0, 0.6);
  const flagTex = makeFlagTexture();
  const flagGeo = new THREE.PlaneGeometry(1.35, 0.9, 8, 5);
  flagGeo.translate(0.675, 0, 0);
  const flag = new THREE.Mesh(flagGeo, new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide, roughness: 0.85 }));
  flag.position.set(-7.18, 3.85, 0.6);
  flag.rotation.y = Math.PI / 2;
  body.add(flag);

  body.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });
  sideR.castShadow = false; sideL.castShadow = false; flag.castShadow = false;

  return {
    group, body, flag, radar,
    flagBase: flagGeo.attributes.position.array.slice(),
    deckY: 1.12,        // where the avatar's feet stand on the main deck
    deckSpot: { x: -4.7, y: 1.12, z: 0.0 }, // open stern deck
  };
}

function buildPort(ferry) {
  const g = new THREE.Group();
  g.position.set(AREA_X.port, 0, 0);
  const R = 25;
  addIsland(g, R, 0xe9d5aa, 0xbda57a);

  // grassy patch + promenade
  const grass = mgeo(new THREE.CircleGeometry(11.5, 32), mat(0x8ed36f, { roughness: 1 }), false, true);
  grass.rotation.x = -Math.PI / 2; grass.position.set(-7, 1.222, 6); g.add(grass);
  const promenade = mgeo(new THREE.CircleGeometry(9.5, 32), mat(0xe6e8e3, { roughness: 0.95 }), false, true);
  promenade.rotation.x = -Math.PI / 2; promenade.position.set(1, 1.23, 6.5); g.add(promenade);

  // guide dashes from spawn to the pier
  const dashMat = mat(0xfbbf24, { roughness: 0.6 });
  for (let z = 13; z >= 4.2; z -= 2.2) put(g, mgeo(new THREE.BoxGeometry(0.3, 0.04, 1.2), dashMat, false, true), 0, 1.265, z);

  // ---- wooden pier (z from 5.5 to -9.3) deck top at y 1.2
  const plankTex = makePlankTexture();
  plankTex.repeat.set(2, 4);
  const deck = mgeo(new THREE.BoxGeometry(7, 0.34, 15.2), mat(0xffffff, { map: plankTex, roughness: 0.85 }));
  put(g, deck, 0, 1.03, -1.9); // top at 1.2
  // support posts
  for (const px of [-3.2, 3.2]) {
    for (const pz of [5.2, 2.2, -0.8, -3.8, -6.8, -9.0]) {
      put(g, cyl(0.2, 0.24, 2.8, 8, 0x7a5a32, { roughness: 0.9 }), px, 0.0, pz);
    }
  }
  // railings (leave the ferry side open at the end)
  for (const sx of [-3.35, 3.35]) {
    put(g, box(0.12, 0.12, 14.6, 0xd6b483), sx, 1.98, -1.9);
    for (let pz = 5.0; pz >= -8.8; pz -= 1.6) put(g, cyl(0.07, 0.07, 0.8, 6, 0xd6b483), sx, 1.6, pz);
  }
  // end cap rail on left only
  put(g, box(6.6, 0.12, 0.12, 0xd6b483), 0, 1.98, -9.05);

  // ---- harbor terminal house
  const house = new THREE.Group(); house.position.set(-13.5, 1.2, 1.5); g.add(house);
  put(house, box(8, 4.2, 6, 0xf8fafc), 0, 2.1, 0);
  put(house, box(8.2, 0.5, 6.2, 0xbfdbfe), 0, 0.25, 0);
  // gable roof: two slanted slabs
  put(house, box(9.2, 0.34, 4.3, 0x2563eb), 0, 5.15, 1.75, 0.62, 0, 0);
  put(house, box(9.2, 0.34, 4.3, 0x1d4ed8), 0, 5.15, -1.75, -0.62, 0, 0);
  put(house, box(9.3, 0.36, 0.5, 0x1e40af), 0, 6.55, 0);
  // windows & door
  put(house, box(1.8, 1.4, 0.14, 0x7dd3fc), -2.2, 2.6, 3.02);
  put(house, box(1.8, 1.4, 0.14, 0x7dd3fc), 2.2, 2.6, 3.02);
  put(house, box(1.3, 2.2, 0.16, 0x1e3a8a), 0, 1.35, 3.03);
  const portTex = makeSignTexture({ text: "EAST SEA PORT", sub: "동해 항구 · 독도호 선착장", bg: ["#0ea5e9", "#0369a1"], w: 900, h: 200, fontPx: 78, subPx: 42 });
  const portSign = makeSignMesh(portTex, 8.2);
  portSign.position.set(0, 4.75, 3.45); portSign.rotation.x = -0.1; house.add(portSign);

  // ---- lighthouse on a rock outcrop (right side)
  const lh = new THREE.Group(); lh.position.set(13, 1.2, -2.5); g.add(lh);
  put(lh, cyl(3.6, 4.3, 1.4, 12, 0x8b93a1, { flatShading: true }), 0, 0.5, 0);
  const white = mat(0xf8fafc, { roughness: 0.7 });
  const redM = mat(0xef4444, { roughness: 0.7 });
  put(lh, cyl(1.45, 1.7, 2.6, 16, white), 0, 2.5, 0);
  put(lh, cyl(1.28, 1.45, 1.5, 16, redM), 0, 4.55, 0);
  put(lh, cyl(1.08, 1.28, 2.6, 16, white), 0, 6.6, 0);
  put(lh, cyl(1.45, 1.45, 0.28, 16, 0x334155), 0, 8.05, 0);
  put(lh, cyl(0.95, 0.95, 1.25, 12, 0xfff59d, { emissive: 0xfbbf24, emissiveIntensity: 1.1, roughness: 0.3 }), 0, 8.82, 0);
  put(lh, cone(1.15, 1.0, 14, 0xdc2626, { flatShading: true }), 0, 9.9, 0);
  put(lh, sph(0.2, 0xffd43b, { emissive: 0xf59e0b, emissiveIntensity: 0.6 }, 10, 8), 0, 10.6, 0);
  put(lh, box(1.1, 2.0, 0.2, 0x1e3a8a), 0, 2.4, 1.62); // door facing pier
  const lhGlow = glowSprite(0xfff3b0, 6, 0.55);
  lhGlow.position.set(0, 8.82, 0); lh.add(lhGlow);

  // ---- ticket booth
  const booth = new THREE.Group(); booth.position.set(9, 1.2, 5.5); g.add(booth);
  put(booth, box(2.6, 2.4, 2.2, 0xfef3c7), 0, 1.2, 0);
  put(booth, box(3.1, 0.32, 2.7, 0xef4444), 0, 2.55, 0);
  put(booth, box(1.5, 0.9, 0.12, 0x7dd3fc), 0, 1.75, 1.12);
  const tkTex = makeSignTexture({ text: "TICKETS", sub: "매표소", bg: ["#ef4444", "#b91c1c"], w: 480, h: 170, fontPx: 64, subPx: 38 });
  const tkSign = makeSignMesh(tkTex, 2.4);
  tkSign.position.set(0, 3.1, 0.4); booth.add(tkSign);

  // ---- crates & barrels, plant, lamp
  put(g, box(1.1, 1.0, 1.1, 0xc98a4b, { flatShading: true }), -2.2, 1.7, 2.9, 0, 0.3, 0);
  put(g, box(0.9, 0.8, 0.9, 0xb0763a, { flatShading: true }), -1.2, 1.6, 3.3, 0, -0.2, 0);
  put(g, cyl(0.5, 0.5, 1.1, 10, 0x60a5fa), 2.3, 1.75, 2.6);
  put(g, cyl(0.5, 0.5, 1.1, 10, 0xf97316), 2.3, 2.85, 2.6);
  const plant = makeCherryTree(0.8, true); plant.position.set(-17, 1.2, 9); g.add(plant);
  const plant2 = makeCherryTree(0.75, true); plant2.position.set(18, 1.2, 8); g.add(plant2);
  const lamp = makeLampPost(); lamp.g.position.set(4.6, 1.2, 9.5); g.add(lamp.g);

  // NPC Captain Park on the promenade
  const npc = makeNpc({ id: "park", name: "Captain Park", emoji: "🧑‍✈️", outfit: "captain" });
  npc.group.position.set(0, 1.2, 8);
  g.add(npc.group);

  // distant floating rock islets
  for (const [rx, rz, s] of [[-12, -18, 1.5], [20, -14, 1.1], [-20, -8, 0.9]]) {
    const rock = cone(2.4 * s, 3.2 * s, 7, 0x8b93a1, { flatShading: true });
    put(g, rock, rx, 0.9 * s, rz, 0, rx, 0);
  }

  const gullSpecs = { cx: 0, cy: 12, cz: -6, count: 3, radius: 20, speed: 0.42 };

  return {
    id: "port", group: g, walkY: WALK_Y,
    walkRadius: R - 1.5,
    rects: [{ x1: -3.25, x2: 3.25, z1: -9.3, z2: 5.6 }],
    colliders: [
      { x: -16.5, z: 1.5, r: 4.4 }, { x: -10.5, z: 1.5, r: 4.4 },
      { x: 13, z: -2.5, r: 4.0 },
      { x: 9, z: 5.5, r: 2.1 },
      { x: -1.7, z: 3.1, r: 1.2 }, { x: 2.3, z: 2.6, r: 1.0 },
      { x: -17, z: 9, r: 0.9 }, { x: 18, z: 8, r: 0.9 }, { x: 4.6, z: 9.5, r: 0.5 },
    ],
    npc, npcPos: { x: 0, z: 8 }, sidePos: { x: 3.8, z: 8 },
    npcCollider: { x: 0, z: 8, r: 1.15 },
    portal: null, portalPos: null,
    ferry, boardPoint: { x: 1.5, z: -8.4 },
    gullSpecs, lhGlow,
    animate(t) {
      lhGlow.material.opacity = 0.4 + Math.sin(t * 2.6) * 0.18;
      lhGlow.scale.setScalar(5.6 + Math.sin(t * 2.6) * 0.9);
    },
  };
}

/* ---------------------------------------------------------- STAGE 4: DOKDO */

function buildUlleungdo() {
  const g = new THREE.Group();
  const rock = (x, z, r, h, color = 0x6f8794, seg = 9) => {
    const m = cone(r, h, seg, color, { flatShading: true, roughness: 0.95 });
    m.position.set(x, h / 2 - 0.4, z);
    m.rotation.y = x;
    m.castShadow = false;
    g.add(m);
  };
  // main island (north of the ferry lane)
  rock(615, -30, 15, 26, 0x5f9a6b);
  rock(607, -24, 9, 17, 0x6aa776);
  rock(624, -25, 8, 14, 0x8a9ba8);
  rock(620, -30, 6, 30, 0x5a9166);
  // second islet (south of the lane)
  rock(642, 21, 9, 14, 0x649c70);
  rock(649, 18, 5, 9, 0x8a9ba8);
  rock(636, 17, 3.5, 6, 0x7f93a1);
  return g;
}

function buildDokdo() {
  const g = new THREE.Group();
  g.position.set(AREA_X.dokdo, 0, 0);
  const R = 15.5;
  addIsland(g, R, 0x8fd474, 0x9d9384, 0.95);

  // rocky ground patches
  const patchMat = mat(0xb3ada0, { roughness: 1 });
  for (const [px, pz, pr] of [[5, -3, 6.5], [9, 6, 5], [-10, 1, 2.6], [-6, -2.5, 2.0]]) {
    const p = mgeo(new THREE.CircleGeometry(pr, 20), patchMat, false, true);
    p.rotation.x = -Math.PI / 2; p.position.set(px, 1.228, pz); g.add(p);
  }

  // ---- pier (west side, x -24.5 .. -13.5)
  const plankTex = makePlankTexture();
  plankTex.repeat.set(1, 3);
  const deck = mgeo(new THREE.BoxGeometry(11.2, 0.34, 5.2), mat(0xffffff, { map: plankTex, roughness: 0.85 }));
  put(g, deck, -19, 1.03, 0); // top 1.2
  for (const px of [-24, -19, -14]) for (const pz of [-2.3, 2.3]) put(g, cyl(0.2, 0.24, 2.8, 8, 0x7a5a32, { roughness: 0.9 }), px, 0.0, pz);
  for (const sz of [-2.6, 2.6]) {
    put(g, box(11.2, 0.12, 0.12, 0xd6b483), -19, 1.98, sz);
    for (let px = -24; px <= -14; px += 1.7) put(g, cyl(0.07, 0.07, 0.8, 6, 0xd6b483), px, 1.6, sz);
  }
  // welcome sign at the island entrance (posts + board in one aligned group)
  const wTex = makeSignTexture({ text: "독도 DOKDO", sub: "대한민국 동쪽 끝 · Korea's Eastern Edge", bg: ["#0ea5e9", "#1d4ed8"], w: 900, h: 220, fontPx: 82, subPx: 34 });
  const wGroup = new THREE.Group();
  wGroup.position.set(-13.4, 0, 4.7);
  wGroup.rotation.y = -Math.PI / 2 - 0.25;
  g.add(wGroup);
  for (const px of [-2.1, 2.1]) put(wGroup, cyl(0.11, 0.14, 3.2, 8, 0x7a5a32), px, 1.7 + 1.2, 0);
  const wSign = makeSignMesh(wTex, 5.2);
  wSign.position.set(0, 4.2, 0.08);
  wGroup.add(wSign);

  // ---- East Islet (동도) with lighthouse — the hero landmark
  const east = new THREE.Group(); east.position.set(5.5, 1.2, -4.5); g.add(east);
  const rockCols = [0x9aa2ad, 0x8a929e, 0xa7a396, 0x7f8794];
  const spine = [
    [0, 0, 6.4, 6.6, 9], [1.8, 0.8, 4.2, 4.8, 8], [-2.2, 1.4, 4.0, 4.2, 8], [0.6, -2.0, 3.2, 3.6, 7],
  ];
  spine.forEach(([x, z, r, h, seg], i) => {
    const m = cone(r, h, seg, rockCols[i % 4], { flatShading: true, roughness: 0.95 });
    put(east, m, x, h / 2, z, 0, i * 0.7, 0);
  });
  // grassy tops
  const gcap = cone(2.6, 1.8, 9, 0x6cc85f, { flatShading: true });
  put(east, gcap, 0, 6.6 + 0.45, 0);
  // lighthouse on the summit
  const lh = new THREE.Group(); lh.position.set(0, 6.9, 0); lh.scale.setScalar(0.86); east.add(lh);
  const white = mat(0xf8fafc, { roughness: 0.65 });
  const redM = mat(0xef4444, { roughness: 0.65 });
  put(lh, cyl(1.25, 1.55, 2.8, 16, white), 0, 1.4, 0);
  put(lh, cyl(1.1, 1.25, 1.35, 16, redM), 0, 3.45, 0);
  put(lh, cyl(0.88, 1.1, 2.0, 16, white), 0, 5.1, 0);
  put(lh, cyl(1.25, 1.25, 0.26, 16, 0x334155), 0, 6.2, 0);
  put(lh, cyl(0.8, 0.8, 1.05, 12, 0xfff59d, { emissive: 0xfbbf24, emissiveIntensity: 1.2, roughness: 0.3 }), 0, 6.86, 0);
  put(lh, cone(0.98, 0.9, 14, 0xdc2626, { flatShading: true }), 0, 7.8, 0);
  put(lh, sph(0.17, 0xffd43b, { emissive: 0xf59e0b, emissiveIntensity: 0.6 }, 10, 8), 0, 8.4, 0);
  put(lh, box(0.8, 1.5, 0.16, 0x1e3a8a), -1.0, 0.9, 0.9, 0, -0.7, 0);
  const lhGlow = glowSprite(0xfff3b0, 5.5, 0.55);
  lhGlow.position.set(0, 6.86, 0); lh.add(lhGlow);
  // keep the glow readable on screen even though the tower is scaled
  lhGlow.scale.setScalar(6.4);

  // ---- West Islet (서도) — twin rocky peaks on the right
  const west = new THREE.Group(); west.position.set(11, 1.2, 7.5); g.add(west);
  const w1 = cone(5.2, 8.2, 8, 0x99a1ab, { flatShading: true, roughness: 0.95 }); put(west, w1, 0, 4.1, 0, 0, 0.4, 0);
  const w2 = cone(3.4, 6.0, 8, 0x8a929e, { flatShading: true, roughness: 0.95 }); put(west, w2, 2.6, 3.0, 1.4, 0, 1.1, 0);
  const w3 = cone(2.4, 4.6, 7, 0xa7a396, { flatShading: true, roughness: 0.95 }); put(west, w3, -2.4, 2.3, 0.9, 0, 0.2, 0);
  put(west, cone(2.2, 1.8, 8, 0x6cc85f, { flatShading: true }), 0, 8.2, 0);
  put(west, cone(1.3, 1.2, 7, 0x6cc85f, { flatShading: true }), 2.6, 5.9, 1.4);

  // ---- giant Taegeukgi flagpole
  const flagRoot = new THREE.Group(); flagRoot.position.set(1.0, 1.2, 5.2); g.add(flagRoot);
  put(flagRoot, cyl(0.5, 0.7, 0.7, 12, 0xd6d3c8), 0, 0.35, 0);
  put(flagRoot, cyl(0.13, 0.17, 10.4, 10, 0xf8fafc), 0, 5.2, 0);
  put(flagRoot, sph(0.26, 0xffc83d, { metalness: 0.5, roughness: 0.3, emissive: 0x7a5200, emissiveIntensity: 0.3 }, 12, 10), 0, 10.55, 0);
  const flagTex = makeFlagTexture();
  const flagW = 4.8, flagH = 3.15;
  const flagGeo = new THREE.PlaneGeometry(flagW, flagH, 18, 10);
  flagGeo.translate(flagW / 2, 0, 0); // pivot on the left edge = flagpole
  const flag = new THREE.Mesh(flagGeo, new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide, roughness: 0.9 }));
  flag.position.set(0, 8.5, 0);
  flag.rotation.y = Math.PI / 2; // cloth extends toward -Z (screen-left from the arrival camera)
  flag.castShadow = false;
  flagRoot.add(flag);
  const flagBase = flagGeo.attributes.position.array.slice();

  // ---- stone monument
  const mon = new THREE.Group(); mon.position.set(-4.5, 1.2, 5.6); mon.rotation.y = -Math.PI / 2 + 0.25; g.add(mon);
  put(mon, box(4.2, 0.5, 1.3, 0xb8b2a6), 0, 0.25, 0);
  put(mon, box(3.6, 2.0, 0.8, 0xd7d3c8), 0, 1.45, 0);
  put(mon, box(3.9, 0.22, 1.0, 0xece8dd), 0, 2.55, 0);
  const monTex = makeSignTexture({ text: "대한민국 독도", sub: "DOKDO · REPUBLIC OF KOREA", bg: ["#e7e2d4", "#d7d1c1"], color: "#1e3a8a", subColor: "#475569", border: "#1e3a8a", w: 700, h: 260, fontPx: 78, subPx: 32 });
  const monSign = makeSignMesh(monTex, 3.1);
  monSign.position.set(0, 1.45, 0.42); mon.add(monSign);

  // ---- sea stacks around the island
  for (const [rx, rz, s, c] of [[-3, 19, 1.6, 0x8a929e], [17, -12, 1.9, 0x99a1ab], [-22, -9, 1.1, 0x7f8794], [21, 3, 1.2, 0x9aa2ad], [7, 24, 1.3, 0x8a929e]]) {
    const r = cone(2.0 * s, 3.4 * s, 7, c, { flatShading: true });
    put(g, r, rx, 0.7 * s, rz, 0, rx * 0.4, 0);
  }

  // ---- Guard Kim
  const npc = makeNpc({ id: "kim", name: "Guard Kim", emoji: "💂", outfit: "guard" });
  npc.group.position.set(-9, 1.2, 0);
  npc.group.rotation.y = -Math.PI / 2; // face the arriving explorer (-x)
  g.add(npc.group);

  // small rocks / bushes on the island for detail
  for (const [bx, bz, s] of [[-10, -4, 1], [3, 8.5, 0.8], [-13, 3.8, 0.7], [6, 2, 0.6]]) {
    const b = new THREE.Group(); b.position.set(bx, 1.2, bz); b.scale.setScalar(s); g.add(b);
    put(b, sph(0.55, 0x4ade80, { flatShading: true }, 10, 8), 0, 0.4, 0);
    put(b, sph(0.4, 0x22c55e, { flatShading: true }, 10, 8), 0.45, 0.3, 0.15);
  }

  const gullSpecs = { cx: 2, cy: 15, cz: 0, count: 3, radius: 19, speed: 0.36 };

  return {
    id: "dokdo", group: g, walkY: WALK_Y,
    walkRadius: R - 0.9,
    rects: [{ x1: -24.6, x2: -13, z1: -2.3, z2: 2.3 }],
    colliders: [
      { x: 5.5, z: -4.5, r: 6.6 },
      { x: 11, z: 7.5, r: 5.4 },
      { x: 1.0, z: 5.2, r: 0.7 },
      { x: -4.5, z: 5.6, r: 2.3 },
      { x: 2.5, z: -10, r: 0.8 },
    ],
    npc, npcPos: { x: -9, z: 0 }, sidePos: { x: -9, z: 3.6 },
    npcCollider: { x: -9, z: 0, r: 1.15 },
    portal: null, portalPos: null,
    flag, flagBase, flagW, flagH, lhGlow, gullSpecs,
    animate(t, dt) {
      // waving flag (vertex ripple, stronger toward the free edge)
      const pos = flag.geometry.attributes.position;
      const arr = pos.array;
      for (let i = 0; i < arr.length; i += 3) {
        const x = flagBase[i]; // 0 .. flagW (pivot → free end)
        const k = x / flagW;
        arr[i + 2] = (Math.sin(x * 1.55 - t * 4.4 + flagBase[i + 1] * 0.7) * 0.34 + Math.sin(x * 3.3 - t * 7.2) * 0.08) * k;
      }
      pos.needsUpdate = true;
      flag.geometry.computeVertexNormals();
      lhGlow.material.opacity = 0.42 + Math.sin(t * 2.8) * 0.2;
      lhGlow.scale.setScalar(5.2 + Math.sin(t * 2.8) * 0.8);
    },
  };
}

/* ============================================================ buildWorld */

export function buildWorld(scene) {
  // --- sky & fog
  scene.fog = new THREE.Fog(0xcdeeff, 150, 430);
  const sky = buildSky();
  scene.add(sky);

  // --- ocean
  const ocean = buildOcean();
  scene.add(ocean.mesh);

  // --- clouds
  const { group: cloudGroup, clouds } = buildClouds();
  scene.add(cloudGroup);

  // --- areas
  const areas = {
    airport: buildAirport(),
    seoul: buildSeoul(),
    port: buildPort(buildFerry()),
  };
  const ferry = areas.port.ferry;
  areas.dokdo = buildDokdo();
  for (const key of Object.keys(areas)) scene.add(areas[key].group);

  // --- Ulleungdo islets (mid-voyage) + its label
  const ulleungdo = buildUlleungdo();
  scene.add(ulleungdo);
  const ulleungdoTag = makeNameTagSprite("Ulleungdo", { accent: "#0d9488" });
  ulleungdoTag.position.set(618, 31, -27);
  ulleungdoTag.scale.set(7, 1.75, 1);
  scene.add(ulleungdoTag);

  // --- ferry at its home dock (port local (2, -11.6) → world)
  const FERRY_START = new THREE.Vector3(AREA_X.port + 2, 0, -11.6);
  ferry.group.position.copy(FERRY_START);
  scene.add(ferry.group);

  // --- foam rings around each island
  const foams = [
    addFoamRing(areas.airport.group, 0, 0, 29.6, 0),
    addFoamRing(areas.seoul.group, 0, 0, 31.6, 1.3),
    addFoamRing(areas.port.group, 0, 0, 24.6, 2.1),
    addFoamRing(areas.dokdo.group, 0, 0, 15.2, 0.7),
  ];

  // --- gulls per area
  const allGulls = [];
  for (const key of Object.keys(areas)) {
    const spec = areas[key].gullSpecs;
    const ox = AREA_X[key];
    allGulls.push(...addGullFlock(scene, { cx: ox + spec.cx, cy: spec.cy, cz: spec.cz, count: spec.count, radius: spec.radius, speed: spec.speed }));
  }
  // gulls that follow the ferry during the voyage
  const ferryGulls = addGullFlock(scene, { cx: 0, cy: 8, cz: 0, count: 3, radius: 9, speed: 0.5, follow: ferry.group });

  // --- wake particle pool
  const wakeMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false });
  const wakePool = [];
  for (let i = 0; i < 26; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.8, 8, 6), wakeMat.clone());
    m.visible = false;
    m.scale.set(1.4, 0.22, 1.0);
    scene.add(m);
    wakePool.push({ mesh: m, life: 0, maxLife: 1, vx: 0, vz: 0, grow: 1 });
  }
  let wakeCursor = 0;
  function spawnWake(x, z, spread = 1) {
    const p = wakePool[wakeCursor];
    wakeCursor = (wakeCursor + 1) % wakePool.length;
    p.mesh.position.set(x + (Math.random() - 0.5) * 0.8, 0.14, z + (Math.random() - 0.5) * spread * 3.2);
    p.mesh.visible = true;
    p.life = 0; p.maxLife = 1.5 + Math.random() * 0.5;
    p.vx = -1.2 - Math.random() * 0.8;
    p.vz = (Math.random() - 0.5) * 0.9;
    p.grow = 0.9 + Math.random() * 0.6;
    p.mesh.scale.set(1.2, 0.2, 0.9);
    p.mesh.material.opacity = 0.85;
  }
  function updateWake(dt) {
    for (const p of wakePool) {
      if (p.life >= p.maxLife) { if (p.mesh.visible) p.mesh.visible = false; continue; }
      p.life += dt;
      const k = p.life / p.maxLife;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.z += p.vz * dt;
      const s = 1.2 + k * 2.2 * p.grow;
      p.mesh.scale.set(s, 0.2, s * 0.75);
      p.mesh.material.opacity = 0.85 * (1 - k) * (1 - k);
    }
  }

  /* ---------------- per-frame world update ---------------- */
  function update(t, dt, camera, sailing = false) {
    ocean.uniforms.uTime.value = t;
    sky.position.copy(camera.position);

    for (const c of clouds) {
      c.g.position.x += c.speed * dt;
      if (c.g.position.x > 1120) c.g.position.x = -620;
    }
    for (let i = 0; i < foams.length; i++) {
      const f = foams[i];
      const s = 1 + Math.sin(t * 1.3 + f.phase) * 0.015;
      f.mesh.scale.set(s, s, 1);
      f.mesh.material.opacity = 0.72 + Math.sin(t * 1.6 + f.phase) * 0.12;
    }
    // gulls
    for (const gl of allGulls) {
      const a = t * gl.speed + gl.phase;
      const x = gl.cx + Math.cos(a) * gl.radius;
      const z = gl.cz + Math.sin(a) * gl.radius;
      const y = gl.cy + Math.sin(t * 1.7 + gl.phase) * 1.2;
      const vx = -Math.sin(a) * gl.speed * gl.radius;
      const vz = Math.cos(a) * gl.speed * gl.radius;
      gl.mesh.position.set(x, y, z);
      gl.mesh.rotation.y = Math.atan2(vx, vz);
      gl.mesh.rotation.z = Math.sign(gl.speed) * 0.22;
      const flap = Math.sin(t * 8 + gl.phase) * 0.6;
      gl.mesh.userData.wingL.rotation.z = flap;
      gl.mesh.userData.wingR.rotation.z = -flap;
    }
    // ferry-following gulls appear only on the voyage
    for (const gl of ferryGulls) {
      gl.mesh.visible = sailing;
      if (!sailing) continue;
      const a = t * gl.speed + gl.phase;
      const cx = ferry.group.position.x - 4, cz = ferry.group.position.z;
      gl.mesh.position.set(cx + Math.cos(a) * gl.radius, gl.cy + 4 + Math.sin(t * 1.9 + gl.phase) * 1.0, cz + Math.sin(a) * gl.radius);
      gl.mesh.rotation.y = -a;
      const flap = Math.sin(t * 9 + gl.phase) * 0.65;
      gl.mesh.userData.wingL.rotation.z = flap;
      gl.mesh.userData.wingR.rotation.z = -flap;
    }

    // area animations (skip hidden areas)
    areas.airport.animate(t, dt);
    areas.seoul.animate(t, dt);
    areas.port.animate(t, dt);
    areas.dokdo.animate(t, dt);

    // ferry bobbing (inner body) + small flag ripple
    const bobY = Math.sin(t * 1.25) * 0.09;
    const bobR = Math.sin(t * 0.9) * 0.022;
    ferry.body.position.y = bobY;
    ferry.body.rotation.z = bobR;
    ferry.body.rotation.x = Math.sin(t * 0.72) * 0.014;
    ferry.radar.rotation.y = t * 2.2;
    {
      const pos = ferry.flag.geometry.attributes.position;
      const arr = pos.array;
      for (let i = 0; i < arr.length; i += 3) {
        const x = ferry.flagBase[i];
        arr[i + 2] = Math.sin(x * 3.2 - t * 6.5) * 0.12 * (x / 1.35);
      }
      pos.needsUpdate = true;
    }

    // portal animations
    for (const key of ["airport", "seoul"]) {
      const p = areas[key].portal;
      if (p) p.update(t, dt);
    }
    // NPC markers bob
    for (const key of Object.keys(areas)) {
      const npc = areas[key].npc;
      npc.marker.position.y = 4.05 + Math.sin(t * 3 + key.length) * 0.14;
      npc.avatar.animate(t, 0, false, 0);
    }
    updateWake(dt);
  }

  return {
    areas, ferry, FERRY_START,
    ulleungdo, ulleungdoTag,
    spawnWake, updateWake, update,
    sky, ocean, allGulls,
  };
}
