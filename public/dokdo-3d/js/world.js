// Dokdo 3D Adventure — procedural cartoon world: sky, ocean, clouds, gulls,
// and the four stages (Incheon Airport, Seoul, East Sea Port, Dokdo) + Dokdo Ferry.
import * as THREE from "../vendor/three.module.min.js";
import {
  makeSignTexture, makeSignMesh, makeNameTagSprite, makeMarkerTexture,
  makeFlagTexture, makeFerrySideTexture, makePlankTexture, makeGlowTexture, makeRunwayTexture,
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

/** Curved barrel-vault roof (extruded parabolic arch) running along X — Incheon T1's signature roof. */
function makeArchRoofGeometry(widthX, depthZ, rise, thickness = 0) {
  const d = depthZ / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-d, 0);
  shape.quadraticCurveTo(0, rise * 2.0, d, 0);
  if (thickness > 0) {
    shape.lineTo(d - thickness, thickness * 0.6);
    shape.quadraticCurveTo(0, (rise - thickness * 0.6) * 2.0, -d + thickness, thickness * 0.6);
    shape.closePath();
  } else {
    shape.lineTo(-d, 0);
  }
  const geo = new THREE.ExtrudeGeometry(shape, { depth: widthX, bevelEnabled: false, curveSegments: 16 });
  geo.translate(0, 0, -widthX / 2);
  geo.rotateY(Math.PI / 2); // extrusion now runs along X
  geo.computeVertexNormals();
  return geo;
}

/** Low-poly airliner — nose points toward local +Z. */
function makeAirplane({ scale = 1, tail = 0x2563eb, stripe = 0x38bdf8 } = {}) {
  const plane = new THREE.Group();
  const white = mat(0xf8fafc, { roughness: 0.55 });
  const grey = mat(0xdbe3ec, { roughness: 0.6 });
  const dark = mat(0x1e293b, { roughness: 0.4 });
  // fuselage
  const fus = cyl(0.95, 0.95, 9.2, 12, white); fus.rotation.x = Math.PI / 2; plane.add(fus);
  const nose = cone(0.95, 2.1, 12, white); nose.rotation.x = Math.PI / 2; nose.position.z = 5.65; plane.add(nose);
  const tailCone = cone(0.95, 2.4, 12, white); tailCone.rotation.x = -Math.PI / 2; tailCone.position.z = -5.8; tailCone.scale.set(0.72, 1, 0.72); plane.add(tailCone);
  // cockpit windows
  put(plane, box(1.1, 0.34, 0.7, dark), 0, 0.42, 4.15, -0.25, 0, 0);
  // cabin window strips
  put(plane, box(0.12, 0.22, 6.4, dark, { roughness: 0.35 }), 0.93, 0.22, -0.4);
  put(plane, box(0.12, 0.22, 6.4, dark, { roughness: 0.35 }), -0.93, 0.22, -0.4);
  // livery stripe
  put(plane, box(1.96, 0.26, 7.4, stripe, { roughness: 0.5 }), 0, -0.18, -0.2);
  // wings + winglets
  put(plane, box(13.6, 0.26, 2.5, grey, { roughness: 0.55 }), 0, -0.12, -0.6);
  put(plane, box(0.24, 0.85, 1.3, tail, { roughness: 0.5 }), 6.7, 0.32, -1.5);
  put(plane, box(0.24, 0.85, 1.3, tail, { roughness: 0.5 }), -6.7, 0.32, -1.5);
  // engines
  for (const sx of [-3.3, 3.3]) {
    const eng = cyl(0.5, 0.56, 2.1, 10, 0x94a3b8); eng.rotation.x = Math.PI / 2; put(plane, eng, sx, -0.62, 0.2);
    put(plane, cyl(0.42, 0.42, 0.2, 10, 0x1e293b), sx, -0.62, 1.35, Math.PI / 2, 0, 0);
  }
  // tail fin + horizontal stabilisers
  put(plane, box(0.26, 2.3, 1.9, tail), 0, 1.35, -4.1);
  put(plane, box(4.9, 0.22, 1.3, grey), 0, 0.25, -4.6);
  // landing gear
  put(plane, cyl(0.26, 0.26, 0.2, 8, dark), -1.1, -0.95, 0.6, 0, 0, Math.PI / 2);
  put(plane, cyl(0.26, 0.26, 0.2, 8, dark), 1.1, -0.95, 0.6, 0, 0, Math.PI / 2);
  put(plane, cyl(0.26, 0.26, 0.2, 8, dark), 0, -0.95, 3.9, 0, 0, Math.PI / 2);
  plane.scale.setScalar(scale);
  plane.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
  return plane;
}

/** Airfield west of the terminal: asphalt runway (with markings + edge lights), taxiway, apron, parked & moving planes. */
function buildAirfield() {
  const grp = new THREE.Group();
  grp.position.set(-42.5, 0, -13.5);
  grp.rotation.y = 0.61; // runway runs NW–SE (≈ runway 17/35)

  // reclaimed concrete platform deck (local x −8..+12, z −22..+18)
  put(grp, box(20, 0.42, 40, 0xa9b6c6, { roughness: 0.95 }), 2, 1.02, -2); // top at 1.23
  put(grp, box(20.6, 0.9, 40.6, 0x7f8fa4, { roughness: 0.95 }), 2, 0.3, -2);

  // runway: asphalt strip + painted markings (x −5..+5, z −22..+18)
  const rwTex = makeRunwayTexture();
  const runway = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 40),
    new THREE.MeshStandardMaterial({ map: rwTex, roughness: 0.92 })
  );
  runway.rotation.x = -Math.PI / 2;
  runway.position.set(0, 1.245, -2);
  runway.receiveShadow = true;
  grp.add(runway);

  // parallel taxiway + yellow centreline + two exits
  put(grp, mgeo(new THREE.BoxGeometry(3.4, 0.03, 34), mat(0x6b7280, { roughness: 0.95 }), false, true), 7.4, 1.238, -3);
  put(grp, mgeo(new THREE.BoxGeometry(0.26, 0.035, 34), mat(0xfbbf24, { roughness: 0.7 }), false, true), 7.4, 1.255, -3);
  for (const ez of [12, -14]) put(grp, mgeo(new THREE.BoxGeometry(3.0, 0.03, 2.6), mat(0x6b7280, { roughness: 0.95 }), false, true), 6.1, 1.238, ez);
  // apron pad (parked plane)
  put(grp, mgeo(new THREE.BoxGeometry(5.6, 0.03, 12), mat(0xb8c4d4, { roughness: 0.95 }), false, true), 9.2, 1.238, 11.4);

  // runway edge lights + green/red threshold lights (instanced: 3 draw calls instead of ~40)
  const dotGeo = new THREE.SphereGeometry(0.14, 6, 5);
  const mkLights = (color, pts) => {
    const inst = new THREE.InstancedMesh(dotGeo, new THREE.MeshBasicMaterial({ color, toneMapped: false }), pts.length);
    const m4 = new THREE.Matrix4();
    pts.forEach(([x, y, z], i) => { m4.makeTranslation(x, y, z); inst.setMatrixAt(i, m4); });
    inst.instanceMatrix.needsUpdate = true;
    inst.castShadow = false; inst.receiveShadow = false;
    grp.add(inst);
  };
  const whitePts = [], greenPts = [], redPts = [];
  for (let z = -20; z <= 16; z += 4) for (const sx of [-5.55, 5.55]) whitePts.push([sx, 1.3, z]);
  for (let x = -4.4; x <= 4.5; x += 1.75) { greenPts.push([x, 1.3, -22.2]); redPts.push([x, 1.3, 18.2]); }
  for (let i = -2; i <= 2; i++) (i < 0 ? redPts : whitePts).push([i * 1.6, 1.3, 19.6]); // PAPI / approach bar
  mkLights(0xfff7c2, whitePts);
  mkLights(0x4ade80, greenPts);
  mkLights(0xef4444, redPts);

  // parked airplane on the apron
  const parked = makeAirplane({ scale: 1.0, tail: 0x0ea5e9, stripe: 0x7dd3fc });
  parked.position.set(9.3, 2.42, 11.2);
  parked.rotation.y = 0.5;
  grp.add(parked);

  // ---- moving planes: takeoff (heading −Z / north-west) and landing (heading +Z / south-east)
  const GROUND_Y = 2.42; // fuselage centre height when the wheels are on the runway
  const T = 40; // 40 s loop, no overlap between the two planes
  const takeoffWrap = new THREE.Group();
  takeoffWrap.rotation.y = Math.PI; // nose toward −Z
  const takeoff = makeAirplane({ scale: 1.05, tail: 0x2563eb });
  takeoffWrap.add(takeoff);
  grp.add(takeoffWrap);
  const landingWrap = new THREE.Group();
  const landing = makeAirplane({ scale: 1.05, tail: 0xf97316, stripe: 0xfed7aa });
  landingWrap.add(landing);
  grp.add(landingWrap);
  takeoffWrap.visible = false;
  landingWrap.visible = false;

  function updatePlanes(t) {
    const cyc = ((t % T) + T) % T;
    // takeoff: roll 0–7.5 s, lift-off at z=−11, climb 7.5–14 s
    if (cyc < 14) {
      takeoffWrap.visible = true;
      let z, y, pitch;
      if (cyc < 7.5) {
        const k = cyc / 7.5;
        z = 15 - k * k * 26;
        y = GROUND_Y;
        pitch = 0;
      } else {
        const tau = cyc - 7.5;
        z = -11 - tau * 17.5;
        y = GROUND_Y + 1.2 * tau + 0.62 * tau * tau;
        pitch = Math.min(0.34, 0.18 + tau * 0.05);
      }
      takeoffWrap.position.set(0, y, z);
      takeoff.rotation.x = -pitch;
    } else {
      takeoffWrap.visible = false;
    }

    // landing: approach 20–26.5 s (z −70 → −22), touchdown, decel roll 26.5–35 s (z −22 → +14), then hold
    if (cyc >= 20 && cyc < 37.5) {
      landingWrap.visible = true;
      if (cyc < 26.5) {
        const k = (cyc - 20) / 6.5;
        const z = -70 + k * 48;
        const y = GROUND_Y + 12.5 * (1 - k) + 1.1;
        landingWrap.position.set(0, y, z);
        landing.rotation.x = -0.07;
      } else if (cyc < 35) {
        const k = (cyc - 26.5) / 8.5;
        const e = 1 - (1 - k) * (1 - k);
        const z = -22 + e * 36;
        const settle = Math.min(1, k / 0.07);
        const y = GROUND_Y + 1.1 * (1 - settle);
        landingWrap.position.set(0, y, z);
        landing.rotation.x = k < 0.07 ? 0.1 * (1 - k / 0.07) : 0.02;
      } else {
        landingWrap.position.set(0, GROUND_Y, 14);
        landing.rotation.x = 0;
      }
    } else {
      landingWrap.visible = false;
    }
  }

  return { group: grp, updatePlanes };
}

function buildAirport() {
  const g = new THREE.Group();
  g.position.set(AREA_X.airport, 0, 0);
  const R = 30;
  addIsland(g, R, 0xcbd5e1, 0x8b9bb4);

  // centre walkway + yellow guide dashes (terminal doors → arrivals plaza)
  const path = mgeo(new THREE.BoxGeometry(6.4, 0.05, 30), mat(0xdfe7f2, { roughness: 0.95 }), false, true);
  put(g, path, 0, 1.235, 1);
  const dashMat = mat(0xfbbf24, { roughness: 0.6 });
  for (let z = 13; z >= -7; z -= 2.4) put(g, mgeo(new THREE.BoxGeometry(0.3, 0.04, 1.25), dashMat, false, true), 0, 1.265, z);

  // forecourt apron paving in front of the terminal
  put(g, mgeo(new THREE.BoxGeometry(39, 0.04, 8.5), mat(0xc8d3e2, { roughness: 0.95 }), false, true), 0, 1.232, -11);

  // ================= Terminal 1 — glass curtain wall + arched roof =================
  const term = new THREE.Group();
  g.add(term);

  // inner building core (behind the glass) + plinth
  put(term, box(33.4, 4.9, 9.0, 0xeef3f9, { roughness: 0.9 }), 0, 1.2 + 2.45, -20.4);
  put(term, box(35.4, 0.5, 10.6, 0xd7e0ec), 0, 1.2 + 0.25, -20.0);

  // glass curtain wall (front, facing the plaza)
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x7cc6ff, emissive: 0x1d6fd0, emissiveIntensity: 0.4, roughness: 0.12, metalness: 0.25 });
  const glass = box(33.6, 4.9, 0.22, glassMat);
  glass.castShadow = false;
  put(term, glass, 0, 1.2 + 0.5 + 2.45, -14.95);
  // curtain-wall grid: vertical mullions + horizontal rails
  const frameMat = mat(0xf8fafc, { roughness: 0.4, metalness: 0.2 });
  for (let i = 0; i <= 15; i++) put(term, box(0.16, 4.9, 0.32, frameMat), -15.4 + i * 2.2, 1.2 + 0.5 + 2.45, -14.82);
  for (const fy of [2.05, 3.75, 5.45]) put(term, box(33.6, 0.14, 0.3, frameMat), 0, fy, -14.82);
  put(term, box(33.9, 0.22, 0.42, frameMat), 0, 6.68, -14.82);
  // glass side walls
  for (const sx of [-16.75, 16.75]) {
    const sg = box(0.22, 4.9, 8.8, glassMat);
    sg.castShadow = false;
    put(term, sg, sx, 1.2 + 0.5 + 2.45, -19.5);
    put(term, box(0.3, 4.9, 0.16, frameMat), sx, 1.2 + 0.5 + 2.45, -15.1);
    put(term, box(0.3, 4.9, 0.16, frameMat), sx, 1.2 + 0.5 + 2.45, -19.5);
    put(term, box(0.3, 4.9, 0.16, frameMat), sx, 1.2 + 0.5 + 2.45, -23.9);
  }

  // fascia band above the glass (holds the main sign)
  put(term, box(35.6, 0.95, 0.7, 0xf8fafc), 0, 7.2, -14.7);
  put(term, box(35.6, 0.16, 0.74, 0x2563eb), 0, 7.72, -14.7);

  // entrance doors (4 glass panels + frames)
  for (const dx of [-2.7, -0.9, 0.9, 2.7]) {
    const door = box(1.6, 3.5, 0.14, mat(0x2463c9, { emissive: 0x1e3a8a, emissiveIntensity: 0.35, roughness: 0.2 }));
    door.castShadow = false;
    put(term, door, dx, 1.2 + 1.75, -14.78);
  }
  put(term, box(7.0, 0.2, 0.34, frameMat), 0, 1.2 + 3.58, -14.78);
  for (const dx of [-3.5, -1.8, 0, 1.8, 3.5]) put(term, box(0.12, 3.5, 0.3, frameMat), dx, 1.2 + 1.75, -14.78);

  // ARRIVALS sign above the doors + INCHEON AIRPORT sign on the fascia
  const arrTex = makeSignTexture({ text: "ARRIVALS", sub: "입국장", bg: ["#0ea5e9", "#0369a1"], w: 640, h: 180, fontPx: 70, subPx: 40 });
  const arrSign = makeSignMesh(arrTex, 4.8);
  arrSign.position.set(0, 5.62, -14.62); term.add(arrSign);
  // rooftop main sign standing above the arch ridge
  const mainTex = makeSignTexture({ text: "INCHEON AIRPORT", sub: "인천국제공항", bg: ["#2563eb", "#1e3a8a"], w: 1024, h: 200, fontPx: 86, subPx: 46 });
  const mainSign = makeSignMesh(mainTex, 21);
  mainSign.position.set(0, 12.95, -19.7); term.add(mainSign);
  for (const sx of [-8, 0, 8]) put(term, box(0.3, 1.5, 0.3, 0x1e3a8a), sx, 12.2, -19.85);

  // ---------- curved arched roof (T1's signature vault) ----------
  const roofMat = mat(0xeaf2fb, { roughness: 0.5, metalness: 0.15, side: THREE.DoubleSide });
  const roof = mgeo(makeArchRoofGeometry(37.6, 12.6, 3.9), roofMat);
  roof.position.set(0, 7.66, -20.2);
  term.add(roof);
  // roof ribs (steel arches)
  const ribMat = mat(0xb9cde6, { roughness: 0.45, metalness: 0.3 });
  for (const rx of [-16, -10.6, -5.3, 0, 5.3, 10.6, 16]) {
    const rib = mgeo(makeArchRoofGeometry(0.42, 12.95, 4.03), ribMat);
    rib.position.set(rx, 7.62, -20.2);
    term.add(rib);
  }
  // ridge beam along the top
  put(term, box(37.9, 0.2, 0.5, ribMat), 0, 7.66 + 3.9 + 0.05, -20.2);
  // skylight strips following the arch
  for (const sz of [-18.3, -22.1]) {
    const dz = sz - (-20.2);
    const h = 3.9 * (1 - Math.pow(dz / 6.3, 2));
    const sky = mgeo(new THREE.BoxGeometry(34, 0.1, 1.1), new THREE.MeshStandardMaterial({ color: 0x8fd4ff, emissive: 0x3b9dff, emissiveIntensity: 0.5, roughness: 0.2 }), false, false);
    sky.position.set(0, 7.66 + h + 0.07, sz);
    sky.rotation.x = dz < 0 ? -0.52 : 0.52;
    term.add(sky);
  }

  // ---- control tower (right of the terminal)
  const tower = new THREE.Group(); tower.position.set(22.5, 0, -17); g.add(tower);
  put(tower, cyl(1.25, 1.9, 11.5, 14, 0xe2e8f0), 0, 1.2 + 5.75, 0);
  put(tower, cyl(1.38, 1.38, 1.1, 14, 0x2563eb), 0, 1.2 + 8.6, 0);
  put(tower, cyl(2.9, 2.1, 2.4, 16, 0x38bdf8, { roughness: 0.2, emissive: 0x0284c7, emissiveIntensity: 0.3 }), 0, 1.2 + 12.6, 0);
  put(tower, cyl(3.05, 3.05, 0.4, 16, 0x1d4ed8), 0, 1.2 + 14.0, 0);
  put(tower, cone(2.6, 1.5, 16, 0x1d4ed8), 0, 1.2 + 14.9, 0);
  put(tower, cyl(0.1, 0.1, 4.2, 8, 0xef4444), 0, 1.2 + 17.6, 0);
  put(tower, sph(0.24, 0xef4444, null, 10, 8), 0, 1.2 + 19.8, 0);

  // ---- baggage carousel (animated suitcases)
  const bag = new THREE.Group(); bag.position.set(-12.5, 1.2, -2.0); g.add(bag);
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
  const info = new THREE.Group(); info.position.set(12.5, 1.2, 1.5); g.add(info);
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
  bench(8.2, 9.5, -0.25); bench(-8.2, 9.5, 0.25);
  const plant = (x, z, s = 1) => {
    const p = new THREE.Group(); p.position.set(x, 1.2, z); p.scale.setScalar(s); g.add(p);
    put(p, cyl(0.55, 0.42, 0.7, 10, 0xb45309), 0, 0.35, 0);
    put(p, sph(0.72, 0x22c55e, { flatShading: true }, 10, 8), 0, 1.25, 0);
    put(p, sph(0.5, 0x4ade80, { flatShading: true }, 10, 8), 0.35, 1.55, 0.15);
    put(p, sph(0.42, 0x16a34a, { flatShading: true }, 10, 8), -0.35, 1.5, -0.1);
  };
  plant(7.8, 3.2); plant(-6.8, 12.6); plant(-13, 12); plant(13.5, 10.5, 0.9); plant(-20, 6, 1.1); plant(21, 1.0);

  // ---- portal to Seoul (in front of the terminal)
  const portal = makePortal({
    sign: "TO SEOUL →", sub: "서울로 가는 문", accentHex: "#2563eb", accent2: "#1d4ed8",
  });
  portal.group.position.set(0, 1.2, -8);
  g.add(portal.group);

  // ---- NPC Officer Min
  const npc = makeNpc({ id: "min", name: "Officer Min", emoji: "👮", outfit: "officer" });
  npc.group.position.set(0, 1.2, 8);
  g.add(npc.group);

  // ---- airfield (runway / taxiway / apron / planes) to the west
  const airfield = buildAirfield();
  g.add(airfield.group);

  const gullSpecs = { cx: 0, cy: 15, cz: -8, count: 2, radius: 22, speed: 0.3 };

  return {
    id: "airport", group: g, walkY: WALK_Y,
    walkRadius: R - 1.6,
    colliders: [
      { x: -12, z: -18, r: 5.0 }, { x: -4, z: -18, r: 5.0 }, { x: 4, z: -18, r: 5.0 }, { x: 12, z: -18, r: 5.0 },
      { x: 22.5, z: -17, r: 2.6 },
      { x: -12.5, z: -2, r: 4.2 }, { x: 12.5, z: 1.5, r: 2.9 },
      { x: 8.2, z: 9.5, r: 1.5 }, { x: -8.2, z: 9.5, r: 1.5 },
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
      airfield.updatePlanes(t);
    },
  };
}

/* --------------------------------------------------------- STAGE 2: SEOUL */

function buildGwanghwamun() {
  const gate = new THREE.Group();
  const stone = mat(0xcfc8ba, { roughness: 0.92 });
  const stoneLight = mat(0xe6e0d2, { roughness: 0.9 });
  const W = 26; // gate width
  // stone base + top slab
  put(gate, box(W, 5.0, 6.4, stone), 0, 2.5, 0);
  put(gate, box(W + 1.4, 0.5, 7.2, stoneLight), 0, 5.25, 0);
  // three arched openings — the centre arch is the largest
  const archDefs = [[-7.4, 1.45, 3.0], [0, 1.95, 3.6], [7.4, 1.45, 3.0]];
  for (const [ax, ar, ah] of archDefs) {
    put(gate, box(ar * 2, ah, 0.3, 0x14313a), ax, ah / 2 + 0.05, 3.16);
    const top = mgeo(new THREE.CircleGeometry(ar, 22, 0, Math.PI), mat(0x14313a));
    top.position.set(ax, ah + 0.05, 3.16);
    gate.add(top);
    // wooden door leaves inside the opening
    for (const s of [-1, 1]) put(gate, box(ar * 0.9, ah * 0.86, 0.14, 0x6f2b28, { roughness: 0.8 }), ax + s * ar * 0.47, ah * 0.45, 3.32);
    // stone arch frame
    const frame = mgeo(new THREE.TorusGeometry(ar + 0.22, 0.2, 6, 26, Math.PI), stoneLight);
    frame.position.set(ax, ah + 0.05, 3.22);
    gate.add(frame);
    for (const s of [-1, 1]) put(gate, box(0.4, ah, 0.44, stoneLight), ax + s * (ar + 0.22), ah / 2 + 0.05, 3.22);
  }
  // stone balustrade on the slab
  for (const sz of [-3.35, 3.35]) put(gate, box(W - 0.6, 0.75, 0.28, stoneLight), 0, 5.85, sz);
  // pavilion floor + red columns
  put(gate, box(W - 2.4, 0.45, 4.6, 0xe9dfc7), 0, 5.7, 0);
  const red = mat(0xc0392b, { roughness: 0.7 });
  for (const cx of [-10.4, -7.2, -3.6, 0, 3.6, 7.2, 10.4]) {
    for (const cz of [-1.9, 1.9]) put(gate, cyl(0.34, 0.38, 3.3, 10, red), cx, 7.55, cz);
  }
  // dancheong wall (white panel + painted beams)
  put(gate, box(20.8, 2.9, 0.42, 0xf5efe0), 0, 7.45, 0);
  put(gate, box(21.0, 0.46, 0.56, 0x1f9d8b), 0, 8.65, 0);
  put(gate, box(21.0, 0.3, 0.56, 0xd94f3d), 0, 8.16, 0);
  put(gate, box(21.0, 0.2, 0.56, 0x2563eb), 0, 8.41, 0);
  put(gate, box(21.0, 0.4, 0.56, 0x2f7d6e), 0, 6.22, 0);
  // dancheong colour blocks along the beam
  const dancheong = [0x1f9d8b, 0xfacc15, 0xd94f3d, 0x2563eb, 0x14b8a6, 0xf97316];
  for (let i = 0; i < 10; i++) put(gate, box(1.2, 0.34, 0.6, dancheong[i % dancheong.length]), -9.9 + i * 2.2, 8.42, 0.12);
  for (const bx of [-7.2, -3.6, 0, 3.6, 7.2]) put(gate, box(0.36, 2.5, 0.54, 0x1f9d8b), bx, 7.4, 0.16);

  // giwa (dark slate tiled) roofs
  const tile = 0x3e4e66, tileDark = 0x2b3648;
  const lower = makeHanokRoof(W + 3.2, 8.4, 2.3, tile);
  lower.position.set(0, 8.9, 0);
  gate.add(lower);
  addRidge(lower, W + 3.2, 2.3, tileDark);
  // eave underside trim (warm cream) + white eave-edge tiles
  put(gate, box(W + 3.6, 0.3, 0.55, 0xf3e2b3), 0, 8.97, 4.05);
  put(gate, box(W + 3.6, 0.3, 0.55, 0xf3e2b3), 0, 8.97, -4.05);
  for (let i = 0; i < 7; i++) {
    put(gate, box(0.9, 0.3, 0.2, 0xf8fafc), -12 + i * 4, 8.99, 4.36);
    put(gate, box(0.9, 0.3, 0.2, 0xf8fafc), -12 + i * 4, 8.99, -4.36);
  }

  // upper storey
  put(gate, box(15.0, 1.9, 2.9, 0xf5efe0), 0, 10.75, 0);
  put(gate, box(15.2, 0.4, 0.5, 0x1f9d8b), 0, 11.15, 1.42);
  put(gate, box(15.2, 0.3, 0.5, 0xd94f3d), 0, 10.78, 1.42);
  for (const cx of [-6.4, -3.2, 0, 3.2, 6.4]) put(gate, cyl(0.28, 0.3, 1.9, 8, red), cx, 10.75, 1.5);
  const upper = makeHanokRoof(19.6, 6.2, 2.1, tile);
  upper.position.set(0, 11.65, 0);
  gate.add(upper);
  addRidge(upper, 19.6, 2.1, tileDark);
  put(gate, box(19.9, 0.28, 0.5, 0xf3e2b3), 0, 11.72, 3.05);
  put(gate, box(19.9, 0.28, 0.5, 0xf3e2b3), 0, 11.72, -3.05);

  // name plaque 광화문
  const plaqueTex = makeSignTexture({
    text: "광화문", bg: ["#1e293b", "#0f172a"], color: "#fde68a", border: "#f59e0b",
    w: 512, h: 190, fontPx: 92, weight: 900,
  });
  const plaque = makeSignMesh(plaqueTex, 3.8);
  plaque.position.set(0, 10.8, 2.05);
  gate.add(plaque);
  return gate;
}

/** Palace wall segment (runs along X) — stone base, white/red wall, giwa coping. */
function buildPalaceWall(length = 9.5) {
  const wall = new THREE.Group();
  const stone = mat(0xcfc8ba, { roughness: 0.92 });
  put(wall, box(length, 1.5, 1.6, stone), 0, 0.75, 0);
  put(wall, box(length, 1.9, 0.9, 0xe9dfc7), 0, 2.45, 0);
  for (let x = -length / 2 + 1; x <= length / 2 - 1; x += 2.3) put(wall, box(0.34, 1.9, 1.0, 0xc0392b), x, 2.45, 0);
  const tile = mat(0x3e4e66, { roughness: 0.7, flatShading: true });
  put(wall, box(length + 0.4, 0.24, 1.5, tile), 0, 3.72, 0.52, 0.5, 0, 0);
  put(wall, box(length + 0.4, 0.24, 1.5, tile), 0, 3.72, -0.52, -0.5, 0, 0);
  put(wall, box(length + 0.5, 0.26, 0.36, 0x2b3648), 0, 4.1, 0);
  return wall;
}

function buildHall(width = 20, depth = 8, wallH = 3.6) {
  const hall = new THREE.Group();
  const tile = 0x3e4e66, tileDark = 0x2b3648;
  // two-tier stone terrace (월대)
  put(hall, box(width + 10, 0.9, depth + 9, 0xd8d2c4), 0, 0.45, 0);
  put(hall, box(width + 5, 0.9, depth + 5, 0xe4dfd2), 0, 1.35, 0);
  // front stairs
  for (let i = 0; i < 3; i++) put(hall, box(6 - i * 0.8, 0.3, 1.0, 0xe9e3d5), 0, 0.15 + i * 0.4, (depth + 9) / 2 + 1.7 - i * 0.45);
  // hall body on the terrace (terrace top at 1.8)
  const by = 1.8;
  put(hall, box(width, wallH, depth, 0xf5efe0), 0, by + wallH / 2, 0);
  put(hall, box(width + 0.4, 0.5, depth + 0.4, 0x1f9d8b), 0, by + wallH - 0.3, 0);
  put(hall, box(width + 0.4, 0.3, depth + 0.4, 0xd94f3d), 0, by + wallH - 0.72, 0);
  const red = mat(0xc0392b);
  for (const cx of [-width / 2 + 0.8, -width / 4, 0, width / 4, width / 2 - 0.8]) {
    for (const cz of [-depth / 2 + 0.5, depth / 2 - 0.5]) put(hall, cyl(0.32, 0.36, wallH, 8, red), cx, by + wallH / 2, cz);
  }
  const r1 = makeHanokRoof(width + 5.5, depth + 4.4, 2.5, tile);
  r1.position.set(0, by + wallH, 0); hall.add(r1);
  addRidge(r1, width + 5.5, 2.5, tileDark);
  put(hall, box(width - 2, 1.5, depth - 3.2, 0xf5efe0), 0, by + wallH + 1.5, 0);
  const r2 = makeHanokRoof(width + 1, depth + 0.6, 2.2, tile);
  r2.position.set(0, by + wallH + 2.2, 0); hall.add(r2);
  addRidge(r2, width + 1, 2.2, tileDark);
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

/** Admiral Yi Sun-sin — standing bronze figure, long sword point-down at his right side. */
function buildYiSunsin() {
  const g = new THREE.Group();
  const stone = mat(0xb6b0a4, { roughness: 0.92 });
  // pedestal
  put(g, box(4.8, 0.5, 4.4, mat(0x9c968a)), 0, 0.25, 0);
  put(g, box(3.5, 2.9, 3.1, stone), 0, 1.95, 0);
  put(g, box(4.0, 0.35, 3.6, mat(0xdcd6c8)), 0, 3.58, 0);
  const plTex = makeSignTexture({ text: "이순신 장군", sub: "ADMIRAL YI SUN-SIN", bg: ["#3b2f2f", "#1f1818"], color: "#fcd34d", border: "#b45309", w: 720, h: 220, fontPx: 70, subPx: 28 });
  const pl = makeSignMesh(plTex, 2.5);
  pl.position.set(0, 2.05, 1.62); g.add(pl);

  const bronze = mat(0x5c7068, { roughness: 0.42, metalness: 0.55, emissive: 0x1e2b28, emissiveIntensity: 0.28 });
  const bronzeLite = mat(0x74897f, { roughness: 0.4, metalness: 0.5, emissive: 0x223330, emissiveIntensity: 0.3 });
  const y0 = 3.75; // top of pedestal
  // armoured skirt
  put(g, cyl(0.62, 0.86, 1.9, 12, bronze), 0, y0 + 0.95, 0);
  // torso + chest armour
  put(g, cyl(0.74, 0.62, 1.55, 12, bronze), 0, y0 + 2.65, 0);
  put(g, box(0.9, 0.8, 0.14, bronzeLite), 0, y0 + 2.75, 0.64);
  // shoulder guards
  put(g, box(0.62, 0.26, 0.8, bronzeLite), -0.86, y0 + 3.28, 0, 0, 0, -0.35);
  put(g, box(0.62, 0.26, 0.8, bronzeLite), 0.86, y0 + 3.28, 0, 0, 0, 0.35);
  // arms
  put(g, cyl(0.2, 0.22, 1.4, 8, bronze), -1.02, y0 + 2.62, 0.12, 0, 0, 0.14);
  put(g, cyl(0.2, 0.22, 1.35, 8, bronze), 1.02, y0 + 2.6, 0.12, 0.28, 0, -0.12);
  // long sword held point-down on his right side
  put(g, box(0.14, 4.1, 0.36, bronzeLite), -1.22, y0 + 2.05, 0.2);
  put(g, box(0.5, 0.16, 0.5, bronzeLite), -1.22, y0 + 4.18, 0.2);
  put(g, cyl(0.09, 0.09, 0.45, 8, bronze), -1.22, y0 + 4.48, 0.2);
  // head + helmet
  put(g, sph(0.42, bronze, null, 16, 12), 0, y0 + 3.98, 0);
  put(g, sph(0.5, bronzeLite, { roughness: 0.4 }, 16, 10), 0, y0 + 4.16, -0.03).scale.set(1, 0.72, 1.05);
  put(g, cyl(0.66, 0.7, 0.12, 16, bronzeLite), 0, y0 + 4.0, 0);
  put(g, cone(0.2, 0.42, 10, bronzeLite), 0, y0 + 4.68, 0);
  // beard
  put(g, cone(0.22, 0.5, 8, bronze), 0, y0 + 3.62, 0.3, Math.PI, 0, 0);
  return g;
}

function buildNamsanTower() {
  const g = new THREE.Group();
  // green hill rising from the sea
  const hill = cone(13, 12, 12, 0x58b368, { flatShading: true });
  put(g, hill, 0, 6, 0);
  const hill2 = cone(8.5, 8.5, 12, 0x64bd72, { flatShading: true });
  put(g, hill2, 3.0, 4.2, 1.4);
  // tower
  const baseY = 11.2;
  put(g, cyl(0.8, 1.1, 15, 12, 0xf8fafc), 0, baseY + 7.5, 0);
  put(g, cyl(0.86, 0.9, 1.7, 12, 0xef4444), 0, baseY + 9.2, 0);
  put(g, cyl(2.4, 1.7, 2.6, 16, 0xf1f5f9), 0, baseY + 16.2, 0);
  put(g, cyl(2.46, 2.46, 0.9, 16, 0x38bdf8, { emissive: 0x0ea5e9, emissiveIntensity: 0.4 }), 0, baseY + 16.7, 0);
  put(g, cyl(2.3, 2.3, 0.3, 16, 0xef4444), 0, baseY + 17.75, 0);
  put(g, cyl(0.75, 0.95, 1.4, 10, 0xe2e8f0), 0, baseY + 18.5, 0);
  put(g, cyl(0.1, 0.13, 6.2, 8, 0xef4444), 0, baseY + 22.4, 0);
  put(g, sph(0.18, 0xef4444, null, 8, 6), 0, baseY + 25.6, 0);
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

/** Tiny low-poly city car (nose toward +Z). */
function makeCar(color) {
  const g = new THREE.Group();
  put(g, box(1.8, 0.32, 3.7, 0x1f2937, { roughness: 0.8 }), 0, 0.3, 0);
  put(g, box(1.72, 0.55, 3.5, color, { roughness: 0.45, metalness: 0.2 }), 0, 0.72, 0);
  put(g, box(1.5, 0.5, 1.9, color, { roughness: 0.45, metalness: 0.2 }), 0, 1.2, -0.25);
  put(g, box(1.54, 0.34, 0.1, 0xbfe3ff, { emissive: 0x60a5fa, emissiveIntensity: 0.4, roughness: 0.2 }), 0, 1.2, 0.72);
  return g;
}

function buildSeoul() {
  const g = new THREE.Group();
  g.position.set(AREA_X.seoul, 0, 0);
  const R = 34;
  addIsland(g, R, 0xefe5cd, 0xc7b48c);

  // palace grounds platform north of the plaza (slightly raised, extends past the island edge)
  put(g, mgeo(new THREE.BoxGeometry(44, 0.62, 30), mat(0xe7dcc2, { roughness: 0.95 }), false, true), 0, 0.95, -36);

  // ---- plaza paving along the central axis + lawn strips with flowers
  put(g, mgeo(new THREE.BoxGeometry(28, 0.05, 52), mat(0xf8f2e2, { roughness: 0.95 }), false, true), 0, 1.235, 3);
  put(g, mgeo(new THREE.BoxGeometry(4.0, 0.04, 51.6), mat(0xe9dfc7, { roughness: 0.95 }), false, true), 0, 1.25, 3);
  for (const sx of [-8.6, 8.6]) {
    put(g, mgeo(new THREE.BoxGeometry(4.6, 0.07, 38), mat(0x8fd474, { roughness: 1 }), false, true), sx, 1.24, 2);
  }
  const flowerCols = [0xff6b9a, 0xffd166, 0xffffff, 0xc084fc];
  for (let i = 0; i < 16; i++) {
    const side = i % 2 === 0 ? -8.6 : 8.6;
    const cx = side + Math.cos(i * 2.4) * 1.6;
    const cz = 2 + Math.sin(i * 2.4) * (10 + (i % 5) * 2.6);
    const f = sph(0.19, flowerCols[i % 4], { roughness: 0.6 }, 8, 6);
    f.position.set(cx, 1.42, cz); f.castShadow = false; g.add(f);
  }

  // guide dashes: two lanes flanking the statues on the axis
  const dashMat = mat(0xeab308, { roughness: 0.6 });
  for (let z = 24; z >= -13; z -= 3.0) {
    if (Math.abs(z + 3.5) < 3.6) continue;
    for (const sx of [-3.3, 3.3]) {
      if (sx < 0 && z > 11.5 && z < 21.5) continue; // leave room for the Yi Sun-sin statue
      put(g, mgeo(new THREE.BoxGeometry(0.32, 0.04, 1.6), dashMat, false, true), sx, 1.27, z);
    }
  }

  // ---- roads on both sides: asphalt, lane markings, crosswalks
  const laneMat = mat(0xf8fafc);
  for (const sx of [-18.5, 18.5]) {
    put(g, mgeo(new THREE.BoxGeometry(9, 0.06, 48), mat(0x4b5563, { roughness: 0.95 }), false, true), sx, 1.235, 0);
    for (const lx of [sx - 2.1, sx + 2.1]) {
      for (let z = -22; z <= 22; z += 5.2) put(g, mgeo(new THREE.BoxGeometry(0.2, 0.04, 2.6), laneMat, false, true), lx, 1.27, z);
    }
    for (let i = 0; i < 5; i++) put(g, mgeo(new THREE.BoxGeometry(0.62, 0.04, 3.0), laneMat, false, true), sx - 2.64 + i * 1.32, 1.27, 20);
  }

  // ---- landmarks along the central axis, from far (north) to near (south) ----
  // Gyeongbokgung · Geunjeongjeon hall on the palace terrace
  const hall = buildHall(20, 8, 3.6);
  hall.position.set(0, 1.26, -41);
  g.add(hall);
  // Gwanghwamun gate + palace walls
  const gate = buildGwanghwamun();
  gate.position.set(0, 1.2, -25);
  g.add(gate);
  for (const s of [-1, 1]) {
    const wall = buildPalaceWall(9.5);
    wall.position.set(s * 18.2, 1.26, -25);
    g.add(wall);
  }
  // King Sejong the Great statue
  const sejong = buildSejong();
  sejong.position.set(0, 1.2, -3.5);
  sejong.scale.setScalar(1.16);
  g.add(sejong);
  // Admiral Yi Sun-sin statue (closest to the arriving visitor)
  const yi = buildYiSunsin();
  yi.position.set(-5.0, 1.2, 16.5);
  g.add(yi);
  // Namsan Seoul Tower on its green mountain in the distance
  const namsan = buildNamsanTower();
  namsan.position.set(30, 0, -52);
  namsan.scale.setScalar(1.25);
  g.add(namsan);
  // distant mountains behind the palace (fogged)
  for (const [mx, mz, mr, mh, mc] of [[-10, -158, 40, 28, 0x86b8a2], [46, -146, 32, 24, 0x8fc4a2], [-58, -140, 30, 20, 0x8bbda0]]) {
    const m = cone(mr, mh, 9, mc, { flatShading: true, roughness: 1 });
    m.position.set(mx, mh / 2 - 1, mz); m.castShadow = false; m.receiveShadow = false; g.add(m);
  }

  // trees, lamps
  const trees = [
    [-12.2, 22, 1.0, false], [12.2, 22, 1.05, false], [-12.2, 12, 1.0, false], [12.2, 12, 1.02, false],
    [-12.2, 2, 1.05, false], [12.2, 2, 1.0, false], [-12.2, -8, 1.0, false], [12.2, -8, 1.05, false],
    [-12.2, -17, 0.95, false], [12.2, -17, 0.95, false],
  ];
  for (const [x, z, s, green] of trees) {
    const t = makeCherryTree(s, green);
    t.position.set(x, 1.2, z);
    t.rotation.y = x * 0.7;
    g.add(t);
  }
  const lamps = [];
  for (const [x, z] of [[-5.6, 20], [5.6, 20], [-5.6, 8], [5.6, 8], [-5.6, -10], [5.6, -10]]) {
    const lp = makeLampPost();
    lp.g.position.set(x, 1.2, z);
    g.add(lp.g);
    lamps.push(lp);
  }

  // ---- traffic: low-poly cars looping along both roads
  const cars = [];
  const carCols = [0xef4444, 0x3b82f6, 0xf59e0b, 0x10b981, 0xffffff, 0x8b5cf6, 0xec4899, 0x64748b];
  const laneX = [-20.6, -16.4, 16.4, 20.6];
  const laneDir = [1, -1, -1, 1]; // +1 travels toward +z (south), −1 toward −z (north)
  for (let i = 0; i < 6; i++) {
    const c = makeCar(carCols[i % carCols.length]);
    g.add(c);
    cars.push({ g: c, x: laneX[i % 4], dir: laneDir[i % 4], speed: 5.5 + (i % 3) * 1.6, phase: (i * 13.7) % 52 });
  }

  // portal to East Sea Port (in front of Gwanghwamun)
  const portal = makePortal({ sign: "TO EAST SEA →", sub: "동해 항구로 가는 문", accentHex: "#0d9488", accent2: "#0f766e" });
  portal.group.position.set(6.5, 1.2, -15);
  g.add(portal.group);

  // NPC Jiyeon
  const npc = makeNpc({ id: "jiyeon", name: "Jiyeon", emoji: "👩‍🎓", outfit: "hanbok" });
  npc.group.position.set(0, 1.2, 6.5);
  g.add(npc.group);

  const gullSpecs = { cx: 0, cy: 26, cz: -20, count: 2, radius: 30, speed: 0.22 };

  return {
    id: "seoul", group: g, walkY: WALK_Y,
    walkRadius: R - 2.0,
    colliders: [
      // Gwanghwamun gate + palace walls
      { x: -8.5, z: -25, r: 5.2 }, { x: 0, z: -25, r: 5.2 }, { x: 8.5, z: -25, r: 5.2 },
      { x: -15.5, z: -25, r: 3.0 }, { x: -20.5, z: -25, r: 3.0 }, { x: 15.5, z: -25, r: 3.0 }, { x: 20.5, z: -25, r: 3.0 },
      // palace hall
      { x: -8, z: -41, r: 9 }, { x: 0, z: -41, r: 9 }, { x: 8, z: -41, r: 9 },
      // statues
      { x: -5.0, z: 16.5, r: 3.1 },
      { x: 0, z: -3.5, r: 3.2 },
      // trees + lamps + portal posts
      ...trees.map(([x, z]) => ({ x, z, r: 1.15 })),
      ...lamps.map((lp) => ({ x: lp.g.position.x, z: lp.g.position.z, r: 0.55 })),
      { x: 3.4, z: -15, r: 0.85 }, { x: 9.6, z: -15, r: 0.85 },
    ],
    npc, npcPos: { x: 0, z: 6.5 }, sidePos: { x: 3.8, z: 6.5 },
    npcCollider: { x: 0, z: 6.5, r: 1.15 },
    portal, portalPos: { x: 6.5, z: -15 },
    gullSpecs,
    animate(t, dt) {
      for (let i = 0; i < lamps.length; i++) {
        lamps[i].lamp.material.emissiveIntensity = 0.62 + Math.sin(t * 2.4 + i) * 0.1;
      }
      for (const c of cars) {
        const span = 52;
        const zz = ((c.phase + t * c.speed) % span) - span / 2; // −26..26
        const z = c.dir > 0 ? zz : -zz;
        c.g.position.set(c.x, 1.24, z);
        c.g.rotation.y = c.dir > 0 ? 0 : Math.PI;
        const edge = Math.min(zz + span / 2, span / 2 - zz);
        const sc = Math.max(0, Math.min(1, edge / 2.5));
        c.g.scale.setScalar(sc);
        c.g.visible = sc > 0.02;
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
  const rng = (() => { let s = 987654321; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const rockCols = [0x9aa2ad, 0x8a929e, 0xa7a396, 0x7f8794, 0x939aa4];

  // ================= Dongdo (동도) — the walkable island =================
  // cliff skirt going down into the sea
  const cliff = mgeo(new THREE.CylinderGeometry(10.4, 13.0, 4.4, 16, 1, false), mat(0x8a8f98, { flatShading: true, roughness: 0.95 }), false, true);
  cliff.position.set(0, 1.2 - 2.2, 0);
  g.add(cliff);
  // craggy boulders around the rim (leave a gap on the west side for the pier / dock)
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2 + 0.18;
    const deg = Math.abs(Math.atan2(Math.sin(ang - Math.PI), Math.cos(ang - Math.PI)));
    if (deg < 0.38) continue;
    const rr = 11.3 + rng() * 1.1;
    const rk = mgeo(new THREE.DodecahedronGeometry(1.3 + rng() * 1.1, 0), mat(rockCols[i % rockCols.length], { flatShading: true, roughness: 0.95 }));
    rk.position.set(Math.cos(ang) * rr + 0.6, 0.1 + rng() * 0.9, Math.sin(ang) * rr);
    rk.scale.set(1, 0.75 + rng() * 0.5, 1);
    rk.rotation.set(rng() * 1.2, rng() * 3, rng() * 1.2);
    g.add(rk);
  }
  // walkable grassy plateau
  const top = mgeo(new THREE.CircleGeometry(10.4, 56), mat(0x86cf6a, { roughness: 0.95 }), false, true);
  top.rotation.x = -Math.PI / 2; top.position.y = 1.205; g.add(top);
  // rocky ground patches
  const patchMat = mat(0xb3ada0, { roughness: 1 });
  for (const [px, pz, pr] of [[5.5, -3.5, 4.6], [6.5, 4, 2.6], [-3.6, 4.5, 2.0], [-1.5, -5.6, 1.8]]) {
    const p = mgeo(new THREE.CircleGeometry(pr, 20), patchMat, false, true);
    p.rotation.x = -Math.PI / 2; p.position.set(px, 1.226, pz); g.add(p);
  }

  // ---- lighthouse hill on Dongdo (동도 등대)
  const east = new THREE.Group(); east.position.set(4.8, 1.2, -4.6); g.add(east);
  const spine = [
    [0, 0, 5.4, 6.6, 10], [1.7, 0.9, 3.6, 4.6, 8], [-2.1, 1.5, 3.4, 4.0, 8], [0.5, -1.9, 2.6, 3.2, 7], [2.9, -1.6, 2.4, 2.7, 7],
  ];
  spine.forEach(([x, z, r, h, seg], i) => {
    const m = cone(r, h, seg, rockCols[i % 4], { flatShading: true, roughness: 0.95 });
    put(east, m, x, h / 2, z, 0, i * 0.7, 0);
  });
  const gcap = cone(2.5, 1.7, 9, 0x6cc85f, { flatShading: true });
  put(east, gcap, 0, 6.6 + 0.4, 0);
  const lh = new THREE.Group(); lh.position.set(0, 6.85, 0); lh.scale.setScalar(0.92); east.add(lh);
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
  lhGlow.scale.setScalar(6.4);

  // ---- Dokdo guard post (독도경비대 초소) on the north edge of the plateau
  const hut = new THREE.Group(); hut.position.set(-2.0, 1.2, -6.4); hut.rotation.y = 0.5; g.add(hut);
  put(hut, box(3.6, 2.2, 2.8, 0xf8fafc), 0, 1.1, 0);
  put(hut, box(4.0, 0.3, 3.2, 0x2563eb), 0, 2.3, 0);
  put(hut, box(4.5, 0.22, 3.7, 0x1d4ed8), 0, 2.56, 0);
  put(hut, box(1.1, 1.7, 0.12, 0x1e3a8a), 0, 0.85, 1.42);
  put(hut, box(0.9, 0.7, 0.12, 0x93c5fd), 1.15, 1.5, 1.42);
  const hutTex = makeSignTexture({ text: "독도경비대", sub: "DOKDO GUARD POST", bg: ["#1e3a8a", "#1e40af"], w: 640, h: 190, fontPx: 68, subPx: 28 });
  const hutSign = makeSignMesh(hutTex, 3.0);
  hutSign.position.set(0, 2.95, 1.55); hut.add(hutSign);

  // ---- giant Taegeukgi flagpole
  const flagRoot = new THREE.Group(); flagRoot.position.set(0.5, 1.2, 5.4); g.add(flagRoot);
  put(flagRoot, cyl(0.5, 0.7, 0.7, 12, 0xd6d3c8), 0, 0.35, 0);
  put(flagRoot, cyl(0.13, 0.17, 10.4, 10, 0xf8fafc), 0, 5.2, 0);
  put(flagRoot, sph(0.26, 0xffc83d, { metalness: 0.5, roughness: 0.3, emissive: 0x7a5200, emissiveIntensity: 0.3 }, 12, 10), 0, 10.55, 0);
  const flagTex = makeFlagTexture();
  const flagW = 4.8, flagH = 3.15;
  const flagGeo = new THREE.PlaneGeometry(flagW, flagH, 18, 10);
  flagGeo.translate(flagW / 2, 0, 0); // pivot on the left edge = flagpole
  const flag = new THREE.Mesh(flagGeo, new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide, roughness: 0.9 }));
  flag.position.set(0, 8.5, 0);
  flag.rotation.y = Math.PI / 2;
  flag.castShadow = false;
  flagRoot.add(flag);
  const flagBase = flagGeo.attributes.position.array.slice();

  // ---- 독도 DOKDO stone marker (표지석) facing the arriving visitor
  const mon = new THREE.Group(); mon.position.set(-4.4, 1.2, 4.9); mon.rotation.y = -1.27; g.add(mon);
  put(mon, box(4.6, 0.55, 1.8, 0xb8b2a6), 0, 0.27, 0);
  put(mon, box(3.9, 2.5, 0.9, 0xd7d3c8), 0, 1.75, 0);
  put(mon, box(4.15, 0.3, 1.1, 0xece8dd), 0, 3.1, 0);
  put(mon, sph(0.9, 0xcac4b6, { flatShading: true }, 8, 6), -1.4, 3.25, 0).scale.set(1.3, 0.6, 0.8);
  put(mon, sph(0.75, 0xcac4b6, { flatShading: true }, 8, 6), 1.5, 3.25, 0).scale.set(1.2, 0.6, 0.8);
  const monTex = makeSignTexture({ text: "독도 DOKDO", sub: "대한민국 동쪽 끝 · Korea's Eastern Edge", bg: ["#ece7da", "#d9d3c4"], color: "#1e3a8a", subColor: "#475569", border: "#1e3a8a", w: 860, h: 300, fontPx: 92, subPx: 34 });
  const monSign = makeSignMesh(monTex, 3.4);
  monSign.position.set(0, 1.8, 0.47); mon.add(monSign);

  // ---- pier / dock facility (접안시설): x −27 .. −9.6, z ±2.4
  const plankTex = makePlankTexture();
  plankTex.repeat.set(1.6, 4.4);
  const pierLen = 17.4, pierCx = -18.3;
  const deck = mgeo(new THREE.BoxGeometry(pierLen, 0.34, 4.8), mat(0xffffff, { map: plankTex, roughness: 0.85 }));
  put(g, deck, pierCx, 1.03, 0); // top 1.2
  put(g, box(pierLen + 0.4, 0.2, 0.3, 0xb8b2a6), pierCx, 1.0, 2.35);
  put(g, box(pierLen + 0.4, 0.2, 0.3, 0xb8b2a6), pierCx, 1.0, -2.35);
  for (const px of [-26.5, -22.8, -19, -15.2, -11.4, -9.8]) for (const pz of [-1.9, 1.9]) put(g, cyl(0.2, 0.24, 2.8, 8, 0x7a5a32, { roughness: 0.9 }), px, 0.0, pz);
  const railMat = mat(0xd6b483, { roughness: 0.8 });
  for (const pz of [-2.3, 2.3]) {
    put(g, box(pierLen, 0.12, 0.12, railMat), pierCx, 2.0, pz);
    for (let px = -26.6; px <= -9.8; px += 1.7) put(g, cyl(0.07, 0.07, 0.85, 6, railMat), px, 1.6, pz);
  }
  // bollards, life rings, tire fenders
  for (const bx of [-26.2, -22.5, -18.8, -15, -11.2]) {
    put(g, cyl(0.22, 0.26, 0.55, 8, 0x334155), bx, 1.5, 2.05);
    put(g, cyl(0.22, 0.26, 0.55, 8, 0x334155), bx, 1.5, -2.05);
  }
  for (const [lx, lz] of [[-24.6, 2.44], [-17.2, 2.44], [-13.4, -2.44]]) {
    const ring = mgeo(new THREE.TorusGeometry(0.28, 0.09, 8, 16), mat(0xff7f11, { roughness: 0.5 }));
    ring.position.set(lx, 1.55, lz); g.add(ring);
  }
  for (const fx of [-25, -21.5, -18, -14.5, -11]) {
    const tire = mgeo(new THREE.TorusGeometry(0.34, 0.14, 6, 12), mat(0x1f2937, { roughness: 0.9 }));
    tire.position.set(fx, 0.85, -2.62); g.add(tire);
  }
  // dock gate (gantry) + "독도 선착장 DOKDO DOCK" sign facing the arriving ferry
  const dock = new THREE.Group(); dock.position.set(-11.0, 1.2, 0); g.add(dock);
  for (const dz of [-2.05, 2.05]) put(dock, cyl(0.12, 0.14, 3.7, 8, 0xf8fafc), 0, 1.85, dz);
  put(dock, box(0.32, 0.3, 4.7, 0x2563eb), 0, 3.72, 0);
  put(dock, box(0.4, 0.16, 4.8, 0x1d4ed8), 0, 3.92, 0);
  const dockTex = makeSignTexture({ text: "독도 선착장", sub: "DOKDO DOCK · 동도", bg: ["#0ea5e9", "#1d4ed8"], w: 760, h: 200, fontPx: 74, subPx: 38 });
  const dockSign = makeSignMesh(dockTex, 3.4);
  dockSign.position.set(-0.24, 2.72, 0); dockSign.rotation.y = -Math.PI / 2; dock.add(dockSign);

  // ================= Seodo (서도) — twin sharp rocky peaks across the strait =================
  const west = new THREE.Group(); west.position.set(18.5, 0, -18.5); g.add(west);
  const westCols = [0x7f858e, 0x8d939c, 0x9aa0a8, 0x858b94, 0x767c86];
  const wbase = mgeo(new THREE.CylinderGeometry(8.0, 10.5, 6.2, 15, 1, false), mat(0x7f858e, { flatShading: true, roughness: 0.95 }), false, true);
  wbase.position.set(0, 1.4, 0); wbase.rotation.y = 0.3; west.add(wbase);
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2 + 0.11;
    const rr = 8.4 + rng() * 1.4;
    const rk = mgeo(new THREE.DodecahedronGeometry(1.5 + rng() * 1.3, 0), mat(westCols[i % westCols.length], { flatShading: true, roughness: 0.95 }));
    rk.position.set(Math.cos(ang) * rr, 1.9 + rng() * 1.5, Math.sin(ang) * rr);
    rk.scale.set(1, 0.9 + rng() * 0.6, 1);
    rk.rotation.set(rng() * 2, rng() * 3, rng() * 2);
    west.add(rk);
  }
  const peaks = [
    [0, -0.6, 6.4, 17.5, 7, 0],      // main peak → summit ≈ 21
    [-2.6, 1.9, 4.8, 13.2, 7, 1.0],
    [3.2, -1.8, 3.9, 10.4, 6, 2.1],
    [2.6, 2.4, 3.2, 8.2, 6, 0.5],
    [-3.8, -2.0, 2.9, 7.0, 6, 1.6],
  ];
  peaks.forEach(([px, pz, r, h, seg, ry], i) => {
    const m = cone(r, h, seg, westCols[(i + 1) % westCols.length], { flatShading: true, roughness: 0.95 });
    put(west, m, px, 4.4 + h / 2, pz, 0, ry, 0);
  });
  for (const [gx, gy, gz, gr] of [[-1.2, 9.0, 1.0, 1.9], [1.6, 6.8, 1.8, 1.5], [3.4, 6.0, -0.4, 1.2], [-3.2, 7.2, 0.6, 1.2]]) {
    put(west, cone(gr, 1.2, 7, 0x5faf55, { flatShading: true }), gx, gy, gz);
  }

  // ---- sea stacks around the islands
  for (const [rx, rz, s, c] of [[-6, 18, 1.5, 0x8a929e], [21, 2, 1.3, 0x99a1ab], [-17, -9, 1.0, 0x7f8794], [24, -5, 1.2, 0x9aa2ad], [3, 16, 1.0, 0x8a929e]]) {
    const r = cone(2.0 * s, 3.6 * s, 7, c, { flatShading: true });
    put(g, r, rx, 0.7 * s, rz, 0, rx * 0.4, 0);
  }

  // ---- Guard Kim
  const npc = makeNpc({ id: "kim", name: "Guard Kim", emoji: "💂", outfit: "guard" });
  npc.group.position.set(-5.5, 1.2, 0);
  npc.group.rotation.y = -Math.PI / 2; // face the arriving explorer (west)
  g.add(npc.group);

  // small bushes on the plateau for detail
  for (const [bx, bz, s] of [[-7.6, 3.6, 0.8], [-8.6, -3.4, 0.7], [7.4, 3.8, 0.7], [0.8, -8.6, 0.6]]) {
    const b = new THREE.Group(); b.position.set(bx, 1.2, bz); b.scale.setScalar(s); g.add(b);
    put(b, sph(0.55, 0x4ade80, { flatShading: true }, 10, 8), 0, 0.4, 0);
    put(b, sph(0.4, 0x22c55e, { flatShading: true }, 10, 8), 0.45, 0.3, 0.15);
  }

  const gullSpecs = { cx: 2, cy: 20, cz: -4, count: 3, radius: 24, speed: 0.34 };

  return {
    id: "dokdo", group: g, walkY: WALK_Y,
    walkRadius: 9.7,
    rects: [{ x1: -27.2, x2: -9.0, z1: -2.55, z2: 2.55 }],
    colliders: [
      { x: 4.8, z: -4.6, r: 4.8 },   // lighthouse hill
      { x: 0.5, z: 5.4, r: 0.75 },   // flagpole
      { x: -4.4, z: 4.9, r: 2.3 },   // stone marker
      { x: -2.0, z: -6.4, r: 2.2 },  // guard post
      { x: -11.0, z: -2.05, r: 0.25 }, { x: -11.0, z: 2.05, r: 0.25 },
    ],
    npc, npcPos: { x: -5.5, z: 0 }, sidePos: { x: -5.5, z: 3.4 },
    npcCollider: { x: -5.5, z: 0, r: 1.15 },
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
    addFoamRing(areas.seoul.group, 0, 0, 33.4, 1.3),
    addFoamRing(areas.port.group, 0, 0, 24.6, 2.1),
    addFoamRing(areas.dokdo.group, 0, 0, 12.6, 0.7),      // Dongdo cliff
    addFoamRing(areas.dokdo.group, 18.5, -18.5, 10.0, 2.0), // Seodo cliff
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
