// Cute low-poly cartoon avatar builder + walk / jump / wave animation.
import * as THREE from "../vendor/three.module.min.js";

const std = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.82, metalness: 0, ...opts });

export const OUTFITS = {
  player: {
    shirt: 0xff7b54, pants: 0x3474e0, hair: 0x3a2a22, shoe: 0x263248, backpack: 0xfbbf24,
  },
  officer: {
    shirt: 0x1f3f8f, pants: 0x1e293b, hair: 0x2b2118, shoe: 0x111827, cap: "officer", badge: true, tie: 0x111827,
  },
  hanbok: {
    shirt: 0xff9bb8, pants: 0xffffff, hair: 0x2a1f1a, shoe: 0xffd6e2, skirt: 0x1fa79b, bun: true, ribbon: 0xe11d48,
  },
  captain: {
    shirt: 0xf8fafc, pants: 0x1e3a5f, hair: 0x777777, shoe: 0x111827, cap: "captain", badge: true, tie: 0x1d4ed8,
  },
  guard: {
    shirt: 0x4d6b2f, pants: 0x3f4d2a, hair: 0x2b2118, shoe: 0x1f2937, beret: 0x2f4020, badge: true,
  },
};

export function createAvatar(profile = {}) {
  const cfg = { ...OUTFITS.player, ...profile };
  const root = new THREE.Group();
  const skin = 0xffd7b5;
  const matSkin = std(skin);
  const matShirt = std(cfg.shirt);
  const matPants = std(cfg.pants);
  const matHair = std(cfg.hair);
  const matShoe = std(cfg.shoe);

  // ----- legs (pivot at hips)
  const makeLeg = (x) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.82, 0);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.36, 4, 10), matPants);
    leg.position.y = -0.32;
    pivot.add(leg);
    const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.23, 12, 10), matShoe);
    shoe.scale.set(1, 0.62, 1.25);
    shoe.position.set(0, -0.68, 0.08);
    pivot.add(shoe);
    return pivot;
  };
  const legL = makeLeg(-0.24);
  const legR = makeLeg(0.24);
  root.add(legL, legR);

  // ----- body
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.45, 0.52, 6, 16), matShirt);
  body.position.y = 1.2;
  body.scale.z = 0.86;
  root.add(body);

  // ----- skirt (hanbok)
  if (cfg.skirt != null) {
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.88, 1.05, 18), std(cfg.skirt));
    skirt.position.y = 0.78;
    root.add(skirt);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.16, 18), std(0xfde68a));
    band.position.y = 1.28;
    root.add(band);
  }

  // ----- arms (pivot at shoulders)
  const makeArm = (x) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 1.46, 0);
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.38, 4, 10), matShirt);
    sleeve.position.y = -0.26;
    pivot.add(sleeve);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), matSkin);
    hand.position.y = -0.56;
    pivot.add(hand);
    return pivot;
  };
  const armL = makeArm(-0.6);
  const armR = makeArm(0.6);
  root.add(armL, armR);

  // ----- head group
  const head = new THREE.Group();
  head.position.y = 2.03;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.47, 24, 18), matSkin);
  skull.scale.set(1, 0.95, 0.96);
  head.add(skull);

  // hair cap
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.5, 22, 16), matHair);
  hair.scale.set(1.02, 0.82, 1.0);
  hair.position.set(0, 0.1, -0.05);
  // keep the face open: shift the hair backward slightly
  head.add(hair);

  // eyes
  const eyeMat = std(0x1b1b1b, { roughness: 0.3 });
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 10), eyeMat);
    eye.position.set(0.16 * sx, 0.03, 0.43);
    head.add(eye);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    glint.position.set(0.16 * sx + 0.025, 0.065, 0.475);
    head.add(glint);
    // blush
    const blush = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff9aa8, transparent: true, opacity: 0.75 }));
    blush.scale.set(1, 0.55, 0.3);
    blush.position.set(0.29 * sx, -0.09, 0.35);
    head.add(blush);
  }
  // smile
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.024, 6, 14, Math.PI), eyeMat);
  smile.position.set(0, -0.1, 0.435);
  smile.rotation.z = Math.PI;
  head.add(smile);

  // accessories
  if (cfg.bun) {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), matHair);
    bun.position.set(0, 0.42, -0.28);
    head.add(bun);
  }
  if (cfg.cap === "officer" || cfg.cap === "captain") {
    const capColor = cfg.cap === "officer" ? 0x16306e : 0xf8fafc;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.46, 0.26, 20), std(capColor));
    cap.position.y = 0.38;
    head.add(cap);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.52, 0.1, 20), std(capColor));
    top.position.y = 0.54;
    head.add(top);
    const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 16, 1, false, -Math.PI / 2, Math.PI), std(cfg.cap === "officer" ? 0x0f1f4a : 0x1e3a5f));
    visor.scale.set(1, 1, 1.1);
    visor.position.set(0, 0.3, 0.36);
    visor.rotation.y = 0;
    head.add(visor);
    const emblem = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), std(0xffcc33, { metalness: 0.5, roughness: 0.3 }));
    emblem.position.set(0, 0.44, 0.47);
    head.add(emblem);
  }
  if (cfg.beret != null) {
    const beret = new THREE.Mesh(new THREE.SphereGeometry(0.5, 18, 12), std(cfg.beret));
    beret.scale.set(1.05, 0.36, 1.05);
    beret.position.set(0.05, 0.44, -0.02);
    beret.rotation.z = -0.12;
    head.add(beret);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), std(0xfacc15));
    dot.position.set(0.05, 0.6, 0.1);
    head.add(dot);
  }
  root.add(head);

  // chest details
  if (cfg.tie != null) {
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.44, 0.06), std(cfg.tie));
    tie.position.set(0, 1.3, 0.42);
    root.add(tie);
  }
  if (cfg.badge) {
    const badge = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), std(0xffcc33, { metalness: 0.5, roughness: 0.3 }));
    badge.position.set(-0.22, 1.42, 0.4);
    root.add(badge);
  }
  if (cfg.ribbon != null) {
    const bow = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.08), std(cfg.ribbon));
    bow.position.set(0, 1.5, 0.41);
    root.add(bow);
  }
  if (cfg.backpack != null) {
    const pack = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 12), std(cfg.backpack));
    pack.scale.set(1, 1.05, 0.62);
    pack.position.set(0, 1.26, -0.5);
    root.add(pack);
    const pocket = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), std(0xf59e0b));
    pocket.scale.set(1, 0.9, 0.5);
    pocket.position.set(0, 1.12, -0.72);
    root.add(pocket);
  }

  root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });

  let wave = false;

  const api = {
    group: root,
    parts: { legL, legR, armL, armR, head, body },
    height: 2.7,
    setWave(on) { wave = !!on; },
    /** t: elapsed seconds, amt: 0..1 how fast walking, airborne: bool, phase: walk cycle phase */
    animate(t, amt, airborne, phase) {
      const s = Math.sin(phase);
      const c = Math.cos(phase);
      if (airborne) {
        legL.rotation.x = -0.45; legR.rotation.x = 0.35;
        armL.rotation.x = -2.3; armR.rotation.x = -2.3; armL.rotation.z = -0.25; armR.rotation.z = 0.25;
        head.rotation.x = -0.08;
      } else {
        legL.rotation.x = s * 0.72 * amt;
        legR.rotation.x = -s * 0.72 * amt;
        armL.rotation.z = 0;
        armR.rotation.z = 0;
        if (wave) {
          armR.rotation.x = 0;
          armR.rotation.z = Math.PI * 0.82 + Math.sin(t * 9) * 0.28;
          armL.rotation.x = -s * 0.4 * amt;
        } else {
          armL.rotation.x = -s * 0.62 * amt + Math.sin(t * 1.8) * 0.04 * (1 - amt);
          armR.rotation.x = s * 0.62 * amt - Math.sin(t * 1.8) * 0.04 * (1 - amt);
        }
        head.rotation.x = 0;
      }
      // cute idle bounce + tiny tilt while walking
      root.position.y = (api.baseY || 0) + Math.abs(Math.sin(phase)) * 0.09 * amt + Math.sin(t * 2.2) * 0.025 * (1 - amt);
      body.position.y = 1.2 + (airborne ? 0 : Math.abs(c) * 0.03 * amt);
      head.rotation.z = s * 0.04 * amt;
    },
  };
  api.baseY = 0;
  return api;
}
