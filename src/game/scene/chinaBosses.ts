// REVISI v4 Lantai 51-75 — BOSS HUMANOID HD TIONGKOK (ukuran humanoid tinggi, tubuh anime HD yang sama dengan hero)
//  55 Ming (kesatria wanita, 7 pedang terbang) · 60 Sun Tzu (ahli strategi) · 65 Lu Bu (jenderal perang) · 70 Guan Yu (berkuda)
//  75 WORLD BOSS Qin Shi Huang (Kaisar Pertama) — 3 fase: penutup mata (Chi You) → Star Eyes → Pedang Goujian.
// Semua dirakit di atas tubuh anime HD (heroKit) yang sama dengan hero, dengan sendi bahu/pinggul/kepala yang bergerak hidup.
import * as THREE from "three";
import type { Enemy } from "../engine";
import { PB, box, cone, cyl, glowSprite, outline, sph, type V3 } from "./builders";
import { animeBody, animeFace, animeSkull, cloth, lathe, plate, ring as hring, taper } from "./heroKit";
import type { BossRig } from "./bosses";
import { QIN } from "../rules";

const PI = Math.PI, TAU = PI * 2;
const Z: V3 = [0, 0, 0];
const grp = (p: THREE.Object3D, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
const at = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number) => { o.position.set(x, y, z); return o; };
const ease = (v: number, w: number, k: number, dt: number) => v + (w - v) * (1 - Math.exp(-k * dt));
const busy = (e: Enemy) => e.wind > 0 && e.freezeT <= 0;
function caster() { let last = 0, t = 99; return (e: Enemy, dt: number) => { if (e.wind > last + 0.25) t = 0; else t += dt; last = e.wind; return t; }; }
function mover() {
  let lx = 0, lz = 0, m = 0, init = false;
  return (e: Enemy, dt: number) => {
    if (!init) { lx = e.x; lz = e.z; init = true; }
    const sp = dt > 0 ? Math.hypot(e.x - lx, e.z - lz) / dt : 0;
    lx = e.x; lz = e.z;
    m += ((sp > 0.6 ? Math.min(1.8, sp / 4) : 0) - m) * (1 - Math.exp(-8 * dt));
    return m;
  };
}
/** Kerangka manusia anime HD + sendi tangan kanan/kiri untuk memegang senjata. */
function human(c: Parameters<typeof animeBody>[1], shoulder = 0.17) {
  const root = new THREE.Group();
  const lift = grp(root);
  const hips = grp(lift, 0, 0.92, 0);
  const torso = grp(hips);
  const head = grp(torso, 0, 0.62, 0);
  const armL = grp(torso, shoulder, 0.42, 0), armR = grp(torso, -shoulder, 0.42, 0);
  const legL = grp(hips, 0.085, 0, 0), legR = grp(hips, -0.085, 0, 0);
  animeBody({ torso, armL, armR, legL, legR }, c);
  const handR = grp(armR, 0, -0.6, 0.02), handL = grp(armL, 0, -0.6, 0.02);
  return { root, lift, hips, torso, head, armL, armR, legL, legR, handR, handL };
}
type Rig = ReturnType<typeof human>;
/** Langkah kaki & ayunan lengan dasar (dipakai semua boss humanoid). */
function walk(r: Rig, m: number, ph: number, dt: number, stance = 0) {
  const sw = Math.sin(ph);
  r.legL.rotation.x = ease(r.legL.rotation.x, -sw * 0.7 * m - stance * 0.35, 14, dt);
  r.legR.rotation.x = ease(r.legR.rotation.x, sw * 0.7 * m + stance * 0.1, 14, dt);
  r.legL.rotation.z = ease(r.legL.rotation.z, stance * 0.22, 10, dt);
  r.legR.rotation.z = ease(r.legR.rotation.z, -stance * 0.22, 10, dt);
  r.hips.position.y = 0.92 - stance * 0.1 + Math.abs(sw) * 0.04 * m;
}

// =====================================================================================
/** QIN SHI HUANG (World Boss Lantai 75) — REVISI v4, akurat dengan desain Record of Ragnarok (vs Hades):
 *  rambut hitam pendek berantakan + helai merah gelap di poni kanan, PENUTUP MATA putih bermotif merah (ekor kain di kiri),
 *  bekas luka jahitan vertikal di pipi kanan, anting rumbai merah di telinga kiri. Baju halter hitam tanpa lengan berkerah
 *  tinggi berkancing emas, bahu & lengan berotot terbuka, PUNGGUNG TERBUKA dengan rantai tulang punggung hitam-emas.
 *  Sabuk naga emas + selempang krem-kuning + rok pendek sisik merah bertepi emas. Haori krem-emas bermotif awan yang
 *  MELOROT dari bahu, kerah lipat merah marun & tepi peach, ekor belakang terbelah dua dengan bros INFINITY (∞) emas.
 *  Sarung tangan hitam siku–telapak dengan 4 CAKAR NAGA EMAS melengkung. Celana putih bersegmen, pelindung lutut emas
 *  berumbai putih, sepatu bot navy berujung emas melengkung ke atas.
 *  Fase 1: mata tertutup. Fase 2: penutup mata dilepas — STAR EYES. Fase 3: cakar menyatu jadi PEDANG GOUJIAN (emas).
 *  Ukuran humanoid seperti hero playable (QIN.modelScale). */
export function qinShiHuangHD(): BossRig {
  const SKIN = 0xf3d2b8, HAIR = 0x121018, HAIR2 = 0x24202e, STREAK = 0x8a1a26, BLACK = 0x17151c, BLACK2 = 0x2c2834,
    GOLD = 0xe8b440, GOLD2 = 0xffe08a, CREAM = 0xf2dc9c, CREAM2 = 0xdcbc6a, MAROON = 0x921a34, MAROON2 = 0x6a1026, PEACH = 0xf6ac94,
    RED = 0xc0262c, SCALE = 0x9a1c2a, WHITE = 0xf6f6f2, WHITE2 = 0xd4d8e2, NAVY = 0x1f2b5e, NAVY2 = 0x3a4c94, SCAR = 0x7a2a2c;
  const W = 1.2;
  const r = human({ skin: SKIN, top: BLACK, arm: SKIN, hand: BLACK, leg: WHITE, boot: NAVY, w: W }, 0.185);
  // ── TORSO: halter hitam, kerah tinggi, kancing emas, punggung terbuka + rantai tulang punggung ──
  const prof: [number, number][] = [[0.112, 0.08], [0.125 * W, 0.2], [0.145 * W, 0.32], [0.148 * W, 0.4], [0.125 * W, 0.45]];
  const tp = new PB()
    // kulit punggung terbuka (lathe di sisi belakang saja)
    .add(lathe(prof.map(([rr, y]) => [rr * 1.02, y] as [number, number]), 24, PI - 0.62, 1.24), SKIN, Z, Z, [1, 1, 0.72])
    // trapezius & bahu terbuka (potongan halter)
    .add(sph(0.075, 16, 12), SKIN, [0.105, 0.452, -0.012], [0, 0, -0.35], [1.35, 0.55, 1])
    .add(sph(0.075, 16, 12), SKIN, [-0.105, 0.452, -0.012], [0, 0, 0.35], [1.35, 0.55, 1])
    // kerah tinggi (mandarin) hitam berlis emas
    .add(lathe([[0.058, 0.465], [0.063, 0.53], [0.058, 0.585]], 22), BLACK2)
    .add(lathe([[0.059, 0.578], [0.062, 0.6]], 22), GOLD)
    // kancing katak emas & lis emas diagonal halter
    .add(sph(0.012, 8, 6), GOLD2, [0, 0.555, 0.062]).add(sph(0.012, 8, 6), GOLD2, [0, 0.51, 0.064])
    .add(hring(0.012, 0.004, TAU, 12), GOLD, [0.018, 0.53, 0.064]).add(hring(0.012, 0.004, TAU, 12), GOLD, [-0.018, 0.53, 0.064])
    .add(taper([[0.03, 0.5, 0.075], [-0.06, 0.44, 0.105], [-0.15, 0.36, 0.09]], 0.006, 0.005, 10, 5), GOLD)
    .add(taper([[0.02, 0.49, 0.075], [0.07, 0.43, 0.105], [0.15, 0.36, 0.09]], 0.006, 0.005, 10, 5), GOLD)
    // otot dada & perut di balik kain ketat
    .add(sph(0.06, 14, 10), BLACK2, [0.055, 0.33, 0.085], Z, [1.2, 0.8, 0.45]).add(sph(0.06, 14, 10), BLACK2, [-0.055, 0.33, 0.085], Z, [1.2, 0.8, 0.45])
    // ornamen naga emas di perut bawah
    .add(sph(0.05, 14, 10), GOLD, [0, 0.13, 0.1], Z, [1.5, 0.9, 0.45]).add(sph(0.026, 10, 8), GOLD2, [0, 0.14, 0.118], Z, [1, 1, 0.5])
    .add(taper([[-0.07, 0.12, 0.1], [-0.03, 0.17, 0.115], [0.03, 0.11, 0.115], [0.07, 0.16, 0.1]], 0.01, 0.006, 12, 5), GOLD);
  for (let i = 0; i < 11; i++) {
    // rantai tulang punggung hitam-emas dari leher sampai pinggang
    const y = 0.47 - i * 0.04, rr = y > 0.36 ? 0.13 : y > 0.2 ? 0.16 : 0.13;
    tp.add(sph(i % 2 ? 0.018 : 0.022, 10, 8), i % 2 ? GOLD : BLACK, [0, y, -rr * 0.74], Z, [1, 1.2, 0.8]);
  }
  tp.build(r.torso);
  // ── PINGGANG: sabuk marun, selempang krem-kuning berlipat, rok pendek sisik merah bertepi emas ──
  const hp = new PB()
    .add(lathe([[0.142, 0.05], [0.146, 0.1]], 28), MAROON2, Z, Z, [1, 1, 0.8])
    .add(lathe([[0.15, -0.06], [0.162, 0.0], [0.156, 0.055]], 28), CREAM, Z, Z, [1, 1, 0.82])
    .add(lathe([[0.158, -0.02], [0.18, -0.12], [0.2, -0.2]], 28, 0.55, TAU - 1.1), CREAM2, Z, Z, [1, 1, 0.84])
    .add(taper([[-0.14, 0.04, 0.1], [0, -0.02, 0.14], [0.14, 0.03, 0.1]], 0.016, 0.016, 10, 5), CREAM2)
    .add(taper([[-0.13, -0.03, 0.11], [0, 0.03, 0.14], [0.13, -0.04, 0.11]], 0.014, 0.014, 10, 5), CREAM)
    .add(plate([[-0.115, 0], [0.115, 0], [0.09, -0.2], [0, -0.25], [-0.09, -0.2]], 0.014, 0.004), GOLD, [0, -0.05, 0.128], [0.14, 0, 0])
    .add(plate([[-0.105, 0], [0.105, 0], [0.08, -0.185], [0, -0.23], [-0.08, -0.185]], 0.016, 0.004), SCALE, [0, -0.052, 0.134], [0.14, 0, 0]);
  for (let row = 0; row < 4; row++) for (let i = 0; i < 6 - row; i++) hp.add(sph(0.014, 8, 6), row % 2 ? RED : 0x7a1420, [(i - (5 - row) / 2) * 0.03, -0.08 - row * 0.042, 0.146 - row * 0.006], Z, [1, 0.8, 0.35]);
  hp.build(r.hips);
  // ── LENGAN: otot terbuka, sarung tangan hitam siku–telapak, 4 cakar naga emas ──
  const claws: THREE.Group[] = [];
  for (const [arm, hand] of [[r.armL, r.handL], [r.armR, r.handR]] as const) {
    new PB()
      .add(sph(0.05, 14, 10), SKIN, [0, -0.13, 0.018], Z, [1, 1.35, 0.95])                     // bisep
      .add(new THREE.CylinderGeometry(0.054, 0.044, 0.31, 16), BLACK, [0, -0.45, 0])         // sarung tangan panjang
      .add(lathe([[0.05, -0.3], [0.06, -0.27], [0.055, -0.25]], 16), BLACK2)
      .add(lathe([[0.056, -0.31], [0.058, -0.29]], 16), GOLD)
      .build(arm);
    const cg = grp(hand);
    const pb = new PB().add(sph(0.034, 10, 8), GOLD, [0, -0.02, 0.03], Z, [1.1, 0.7, 0.45]);
    for (let f = 0; f < 4; f++) {
      const x = (f - 1.5) * 0.018;
      pb.add(taper([[x, -0.03, 0.025], [x * 1.1, -0.08, 0.055], [x * 1.2, -0.11, 0.1], [x * 1.25, -0.105, 0.14]], 0.011, 0.0015, 12, 6), GOLD2);
      pb.add(sph(0.009, 6, 5), GOLD, [x, -0.03, 0.03]);
    }
    pb.add(taper([[0.03, -0.01, 0.02], [0.05, -0.05, 0.06], [0.05, -0.06, 0.1]], 0.009, 0.0015, 8, 5), GOLD2);
    pb.build(cg);
    claws.push(cg);
  }
  // ── LENGAN HAORI krem-emas bermotif awan (melorot di lengan bawah, terbuka ke depan) ──
  for (const arm of [r.armL, r.armR]) {
    const sp = new PB()
      .add(lathe([[0.08, -0.26], [0.12, -0.36], [0.17, -0.52], [0.19, -0.62]], 22, 0.75, TAU - 1.5), CREAM, [0, 0, -0.03], Z, [1, 1, 0.9])
      .add(lathe([[0.075, -0.27], [0.115, -0.37], [0.163, -0.52], [0.183, -0.61]], 22, 0.75, TAU - 1.5), PEACH, [0, 0, -0.03], Z, [1, 1, 0.9])
      .add(lathe([[0.186, -0.6], [0.195, -0.66]], 22, 0.75, TAU - 1.5), MAROON, [0, 0, -0.03], Z, [1, 1, 0.9]);
    for (let k = 0; k < 7; k++) { const a = 1.1 + k * 0.62, y = -0.38 - (k % 3) * 0.07, rr = 0.13 + (k % 3) * 0.025; sp.add(sph(0.022, 8, 6), CREAM2, [Math.sin(a) * rr * 1.04, y, Math.cos(a) * rr * 0.94 - 0.03], Z, [1.6, 0.8, 0.5]); }
    sp.build(arm);
  }
  // ── HAORI badan: kerah lipat marun yang melorot di lengan atas & punggung, panel depan, ekor belakang terbelah dua ──
  new PB()
    .add(lathe([[0.235, 0.21], [0.255, 0.27], [0.245, 0.32]], 34, 0.95, TAU - 1.9), MAROON, Z, Z, [1, 1, 0.82])
    .add(lathe([[0.232, 0.17], [0.248, 0.215]], 34, 0.95, TAU - 1.9), PEACH, Z, Z, [1, 1, 0.82])
    .add(lathe([[0.226, 0.1], [0.242, 0.175]], 34, 0.95, TAU - 1.9), CREAM, Z, Z, [1, 1, 0.82])
    // panel depan jubah (tepi marun & peach) jatuh sampai lutut
    .add(cloth(0.07, 0.1, 1.1, 0.01, 0.03), MAROON, [0.215, 0.27, 0.07], [0.05, 0.35, 0.05])
    .add(cloth(0.07, 0.1, 1.1, 0.01, 0.03), MAROON, [-0.215, 0.27, 0.07], [0.05, -0.35, -0.05])
    .add(cloth(0.05, 0.07, 1.05, 0.01, 0.03), PEACH, [0.19, 0.25, 0.082], [0.05, 0.35, 0.05])
    .add(cloth(0.05, 0.07, 1.05, 0.01, 0.03), PEACH, [-0.19, 0.25, 0.082], [0.05, -0.35, -0.05])
    .add(cloth(0.12, 0.2, 1.2, 0.03, 0.05), CREAM, [0.24, 0.2, -0.02], [0.03, PI / 2 + 0.2, 0.04])
    .add(cloth(0.12, 0.2, 1.2, 0.03, 0.05), CREAM, [-0.24, 0.2, -0.02], [0.03, -PI / 2 - 0.2, -0.04])
    .build(r.torso);
  const tails = [1, -1].map((s) => {
    const g = grp(r.torso, s * 0.085, 0.2, -0.13);
    new PB()
      .add(cloth(0.11, 0.17, 1.42, -0.02, -0.08), MAROON, Z, [0, PI, s * -0.04])
      .add(cloth(0.05, 0.08, 1.4, -0.02, -0.08), PEACH, [s * 0.1, -0.01, 0.01], [0, PI, s * -0.04])
      .add(cloth(0.06, 0.1, 1.36, -0.02, -0.08), CREAM, [s * 0.16, -0.03, 0.02], [0, PI, s * -0.06])
      .build(g);
    return { g, s };
  });
  // bros INFINITY (∞) emas di punggung bawah
  new PB().add(hring(0.032, 0.008, TAU, 18), GOLD, [0.03, 0.17, -0.155], [0, 0, 0], [1.3, 0.8, 1]).add(hring(0.032, 0.008, TAU, 18), GOLD, [-0.03, 0.17, -0.155], Z, [1.3, 0.8, 1])
    .add(sph(0.014, 8, 6), GOLD2, [0.075, 0.17, -0.155]).add(sph(0.014, 8, 6), GOLD2, [-0.075, 0.17, -0.155]).build(r.torso);
  // ── KAKI: segmen celana putih, pelindung lutut emas berumbai putih, lilitan merah betis, bot navy ujung emas ──
  for (const leg of [r.legL, r.legR]) {
    const lp = new PB();
    for (const y of [-0.12, -0.27, -0.56, -0.7]) lp.add(lathe([[0.072 * W * (y < -0.4 ? 0.78 : 1), y], [0.074 * W * (y < -0.4 ? 0.78 : 1), y + 0.012]], 16), WHITE2);
    lp.add(sph(0.068, 14, 10), GOLD, [0, -0.43, 0.05], Z, [1, 1.15, 0.6]).add(sph(0.034, 10, 8), GOLD2, [0, -0.43, 0.088], Z, [1, 1.2, 0.5])
      .add(plate([[0, 0.05], [0.04, 0], [0, -0.05], [-0.04, 0]], 0.01, 0.003), GOLD2, [0, -0.43, 0.1])
      .add(cloth(0.1, 0.13, 0.26, 0.03, 0.03), WHITE, [0, -0.48, 0.07]).add(cloth(0.07, 0.09, 0.22, 0.02, 0.03), WHITE2, [0.06, -0.49, 0.03], [0, 0.9, 0])
      .add(cloth(0.07, 0.09, 0.22, 0.02, 0.03), WHITE2, [-0.06, -0.49, 0.03], [0, -0.9, 0])
      .add(taper([[-0.045, -0.6, 0.045], [0.045, -0.7, 0.045]], 0.006, 0.006, 6, 4), MAROON).add(taper([[0.045, -0.6, 0.045], [-0.045, -0.7, 0.045]], 0.006, 0.006, 6, 4), MAROON)
      // bot navy: lipatan pergelangan, cincin emas, ujung emas melengkung ke atas
      .add(lathe([[0.056, -0.79], [0.068, -0.75], [0.062, -0.72]], 16), NAVY2).add(lathe([[0.058, -0.775], [0.06, -0.765]], 16), GOLD)
      .add(sph(0.052, 12, 8), NAVY, [0, -0.875, 0.075], Z, [1, 0.62, 1.7])
      .add(taper([[0, -0.885, 0.13], [0, -0.875, 0.17], [0, -0.835, 0.185], [0, -0.81, 0.17]], 0.024, 0.006, 10, 6), GOLD);
    lp.build(leg);
  }
  // ── KEPALA: rambut pendek berantakan, helai merah gelap, luka jahitan, anting rumbai merah ──
  const hd = animeSkull(new PB(), SKIN, false, 1.02);
  hd.add(sph(0.165, 28, 20), HAIR, [0, 0.04, -0.028], Z, [1.04, 0.98, 1.05]);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU, el = 0.35 + (i % 3) * 0.28, rr = 0.15;
    const px = Math.sin(a) * Math.cos(el) * rr, py = 0.05 + Math.sin(el) * rr, pz = Math.cos(a) * Math.cos(el) * rr - 0.03;
    if (pz > 0.08 && py < 0.16) continue;                                         // wajah tetap terlihat
    hd.aim(cone(0.036, 0.13 + (i % 4) * 0.025, 5), i % 2 ? HAIR2 : HAIR, [px, py, pz], [Math.sin(a) * 0.8, 0.9 + (i % 2) * 0.3, Math.cos(a) * 0.6 - 0.5]);
  }
  for (let i = 0; i < 6; i++) {
    const x = -0.1 + i * 0.04, streak = i === 1;
    hd.add(plate([[-0.026, 0], [0.026, 0], [0.012, -0.1], [0, -0.13]], 0.02, 0.005), streak ? STREAK : i % 2 ? HAIR2 : HAIR, [x, 0.135, 0.11 - Math.abs(x) * 0.3], [0.45, x * 1.4, x * 2.2 + (i % 2 ? 0.15 : -0.15)]);
  }
  hd.add(plate([[-0.02, 0], [0.02, 0], [0.008, -0.17], [0, -0.2]], 0.018, 0.005), STREAK, [-0.085, 0.11, 0.11], [0.15, -0.3, 0.25]);
  for (const s of [-1, 1]) hd.add(plate([[-0.016, 0], [0.016, 0], [0.008, -0.1]], 0.014, 0.004), HAIR, [s * 0.135, 0.04, 0.05], [0, s * 0.4, s * 0.1]);
  // luka jahitan vertikal di pipi kanan (−X) dari bawah mata sampai rahang
  hd.add(box(0.005, 0.1, 0.004), SCAR, [-0.074, -0.068, 0.118], [0.15, -0.55, 0.06]);
  for (let k = 0; k < 5; k++) hd.add(box(0.022, 0.0045, 0.004), 0x3a1416, [-0.074 + Math.sin(0.06) * (k - 2) * 0.02, -0.03 - k * 0.019, 0.12 - k * 0.002], [0.1, -0.55, 0]);
  hd.build(r.head);
  // anting rumbai merah di telinga kiri (+X)
  const ear = grp(r.head, 0.152, -0.035, 0.0);
  new PB().add(hring(0.011, 0.003, TAU, 10), GOLD, Z, [0, PI / 2, 0]).add(sph(0.016, 10, 8), RED, [0, -0.025, 0], Z, 1, "glow")
    .add(cyl(0.009, 0.02, 0.07, 8), RED, [0, -0.07, 0]).add(sph(0.01, 6, 5), GOLD, [0, -0.04, 0]).build(ear);
  // STAR EYES (fase 2-3) — mata abu-biru tajam, eyeliner merah, pupil bintang emas
  const eyesOpen = grp(r.head);
  animeFace(new PB(), { eye: 0x5a6e9e, eye2: 0xc8d8f4, lash: 0x0c0a10, brow: HAIR, sharp: 0.95, lip: 0xb27c74, pupil: 0x1a1430 }).build(eyesOpen);
  {
    const sp = new PB();
    for (const s of [-1, 1]) {
      for (let k = 0; k < 4; k++) sp.add(box(0.026, 0.0045, 0.004), 0xffe9a0, [s * 0.056, -0.006, 0.153], [0, s * 0.36, (k / 4) * PI], 1, "glow");
      sp.add(box(0.032, 0.006, 0.004), RED, [s * 0.075, 0.018, 0.142], [0, s * 0.5, s * -0.3]);
    }
    sp.build(eyesOpen);
  }
  const starGlow = [-1, 1].map((s) => { const g = at(glowSprite(0xffd860, 0.14, 0.8), s * 0.056, -0.006, 0.17); r.head.add(g); return g; });
  const eyeRed = [-1, 1].map((s) => { const g = at(glowSprite(0xff2a1a, 0.22, 0.9), s * 0.056, -0.006, 0.17); r.head.add(g); return g; });
  // PENUTUP MATA (fase 1): kain putih bermotif sisik/meander merah, simpul di kiri, ekor kain menjuntai di kiri
  const blind = grp(r.head);
  {
    const bp = new PB().add(lathe([[0.166, -0.042], [0.169, 0.0], [0.166, 0.034]], 34), WHITE, Z, Z, [1, 1, 0.99]);
    for (let i = 0; i < 9; i++) {
      const a = -0.75 + i * 0.19;
      bp.add(box(0.016, 0.03, 0.004), RED, [Math.sin(a) * 0.171, -0.004, Math.cos(a) * 0.169], [0, a, 0])
        .add(box(0.03, 0.006, 0.004), RED, [Math.sin(a + 0.08) * 0.171, 0.016 * (i % 2 ? 1 : -1), Math.cos(a + 0.08) * 0.169], [0, a, 0]);
    }
    bp.add(sph(0.032, 12, 10), WHITE, [0.13, -0.004, -0.09]).build(blind);
  }
  const blTails = [0, 1].map((i) => {
    const g = grp(blind, 0.14, -0.01, -0.1);
    new PB().add(cloth(0.05, 0.04, i ? 0.62 : 0.85, 0.01, 0.03), WHITE, Z, [0, PI / 2 + 0.3, 0])
      .add(cloth(0.03, 0.025, 0.08, 0.012, 0.02), RED, [0.004, -0.3 - i * 0.1, 0], [0, PI / 2 + 0.3, 0])
      .build(g);
    return g;
  });
  // ── PEDANG GOUJIAN (fase 3): bilah perunggu-emas bermotif belah ketupat, inti bercahaya EMAS ──
  const sword = grp(r.handR, 0, -0.02, 0.02);
  {
    const pb = new PB();
    pb.add(plate([[-0.034, 0], [0.034, 0], [0.03, 1.1], [0, 1.24], [-0.03, 1.1]], 0.012, 0.004), 0xc8963c, [0, 0, 0.07], [PI / 2, 0, 0])
      .add(box(0.012, 0.018, 1.12), 0xfff0b0, [0, 0, 0.64], Z, 1, "glow");
    for (let k = 0; k < 10; k++) pb.add(box(0.026, 0.02, 0.026), 0x4a3412, [0, 0, 0.14 + k * 0.1], [0, PI / 4, 0]);
    pb.add(plate([[-0.1, 0], [-0.04, -0.03], [0, -0.04], [0.04, -0.03], [0.1, 0], [0.08, 0.04], [0.03, 0.025], [0, 0.05], [-0.03, 0.025], [-0.08, 0.04]], 0.036, 0.008), GOLD, [0, 0, 0.06], [PI / 2, 0, 0])
      .add(sph(0.02, 10, 8), 0x40c0ff, [0, 0.02, 0.06], Z, 1, "glow").add(sph(0.02, 10, 8), 0x40c0ff, [0, -0.02, 0.06], Z, 1, "glow")
      .add(cyl(0.016, 0.018, 0.18, 10), 0x2a1a10, [0, 0, -0.04], [PI / 2, 0, 0]);
    for (let k = 0; k < 5; k++) pb.add(hring(0.019, 0.004, TAU, 12), GOLD, [0, 0, -0.11 + k * 0.035]);
    pb.add(hring(0.026, 0.007, TAU, 14), GOLD, [0, 0, -0.15], [0, PI / 2, 0]).aim(cone(0.022, 0.16, 6), RED, [0, -0.07, -0.17], [0, -1, -0.3]);
    pb.build(sword);
    sword.add(at(glowSprite(0xffc040, 1.5, 0.55), 0, 0, 0.7));
  }
  // kubah aura kuda-kuda & aura fase
  const shield = new THREE.Mesh(new THREE.SphereGeometry(1.15, 28, 18), new THREE.MeshBasicMaterial({ color: 0xffd060, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  shield.position.y = 1.0; r.root.add(shield);
  const auraGold = at(glowSprite(0xffd060, 2.8, 0), 0, 1.0, 0); r.root.add(auraGold);
  const auraRed = at(glowSprite(0xff3018, 3.2, 0), 0, 1.0, 0); r.root.add(auraRed);
  outline(r.root, 150);
  const cast = caster(), move = mover();
  return {
    root: r.root, scale: QIN.modelScale,
    update(e, t, dt) {
      const m = move(e, dt), ct = cast(e, dt), b = busy(e), a = e.attack, ph = e.anim * 8, phase = e.phase;
      const trans = b && a === 9, pre = trans && ct < QIN.trans.blast;
      const parry = b && (a === 0 || (a === 7 && ct < QIN.riposte.dur));
      const air = e.y > 0.3, tired = b && a === 10;
      r.root.position.y = e.y;
      // ── tampilan per fase (dengan animasi transisi) ──
      blind.visible = phase === 1 || (phase === 2 && pre);
      eyesOpen.visible = !blind.visible;
      sword.visible = phase === 3 && !pre;
      claws[1]!.visible = !sword.visible;
      claws[0]!.visible = true;
      starGlow.forEach((g) => { g.visible = eyesOpen.visible && !tired; g.scale.setScalar(0.12 + Math.sin(t * 9) * 0.03); });
      eyeRed.forEach((g) => { g.visible = tired; g.scale.setScalar(0.2 + Math.sin(t * 14) * 0.05); });
      (auraGold.material as THREE.SpriteMaterial).opacity = phase === 1 ? 0.1 + Math.sin(t * 3) * 0.03 : phase === 2 ? 0.3 + Math.sin(t * 5) * 0.08 : 0.22;
      (auraRed.material as THREE.SpriteMaterial).opacity = phase === 2 ? 0.14 : phase === 3 ? 0.36 + Math.sin(t * 7) * 0.1 : 0;
      const sm = shield.material as THREE.MeshBasicMaterial;
      sm.color.setHex(a === 7 ? 0xff7a30 : 0xffd060);
      sm.opacity = ease(sm.opacity, parry ? 0.24 + Math.sin(t * 10) * 0.05 : 0, 12, dt);
      shield.scale.setScalar(1 + Math.sin(t * 4) * 0.03);
      // ── tubuh ──
      const spin = b && a === 3 && ct > 0.35 && ct < 0.85;
      r.lift.rotation.y = spin ? r.lift.rotation.y + dt * 19 : ease(((r.lift.rotation.y + PI) % TAU) - PI, 0, 12, dt);
      const stance = parry || tired ? 1 : b ? 0.7 : phase >= 2 ? 0.45 : 0.2;
      walk(r, air ? 0 : m, ph, dt, stance);
      if (air) { r.legL.rotation.x = ease(r.legL.rotation.x, -1.1, 10, dt); r.legR.rotation.x = ease(r.legR.rotation.x, 0.4, 10, dt); }
      if (b && a === 3) { r.legR.rotation.x = ease(r.legR.rotation.x, ct > 0.3 && ct < 0.95 ? -1.9 : -0.2, 18, dt); r.legR.rotation.z = ease(r.legR.rotation.z, -0.5, 12, dt); }
      let tx = 0.04 + 0.12 * m + (phase >= 2 ? 0.08 : 0), ty = 0;
      if (b && a === 4) tx = ct < QIN.crossbow.tele ? 0.2 : 0.5;
      else if (b && a === 5) tx = air ? -0.2 : 0.55;
      else if (b && a === 6) { tx = ct < QIN.yan.charge ? 0.25 : 0.4; ty = ct < QIN.yan.charge ? -1.0 : 0.95; }
      else if (b && a === 8) tx = air ? -0.1 + Math.sin(ct * 22) * 0.2 : 0.5;
      else if (b && a === 2) ty = Math.sin(ct * 12) * 0.5;
      else if (tired) tx = 0.42;
      else if (trans) tx = pre ? 0.15 : -0.25;
      else if (parry) ty = -0.35;
      r.torso.rotation.x = ease(r.torso.rotation.x, tx, 9, dt);
      r.torso.rotation.y = ease(r.torso.rotation.y, ty, 10, dt);
      r.head.rotation.set(ease(r.head.rotation.x, tired ? 0.35 : trans && !pre ? -0.3 : phase === 1 ? 0.05 : -0.06, 8, dt), phase === 1 && !b ? Math.sin(t * 0.5) * 0.25 : Math.sin(t * 0.8) * 0.08, trans && pre && phase === 2 ? 0.25 : 0);
      // lengan: fase 1 tenang (tangan kiri terangkat memamerkan cakar), fase 2-3 kuda-kuda agresif
      let rx = phase === 1 ? -0.2 - Math.sin(ph) * 0.25 * m : -0.75, rz = phase === 1 ? 0.12 : 0.3;
      let lx = phase === 1 ? -0.9 : -0.65, lz = phase === 1 ? -0.55 : -0.3;
      if (parry && a === 0) { rx = -1.5; rz = 0.2; lx = -0.5; lz = -0.9; }                                 // telapak kanan terbuka ke depan
      else if (parry) { rx = -1.25; rz = -0.35; lx = -1.15; lz = 0.35; }                                     // jian tegak di depan wajah
      else if (b && a === 11) { const u = Math.min(1, ct / 0.15); rx = -0.6 - u * 1.0; lx = -0.6 - u * 1.0; rz = 0.05; lz = -0.05; }
      else if (b && a === 7) { const k = Math.floor((ct - QIN.riposte.dur) / 0.14) % 2; rx = k ? -2.4 : -0.5; rz = k ? 0.8 : -0.6; }
      else if (b && a === 1) { const k = Math.floor(Math.max(0, ct - 0.55) / 0.18) % 2; rx = ct > 0.5 ? (k ? -1.6 : -0.6) : -0.4; lx = ct > 0.5 ? (k ? -0.6 : -1.6) : -0.4; rz = 0.1; lz = -0.1; }
      else if (b && a === 2) { const u = ((ct - 0.25) % 0.5) / 0.5, k = Math.floor((ct - 0.25) / 0.5) % 2; rx = k ? -0.5 : -2.6 + u * 2.4; lx = k ? -2.6 + u * 2.4 : -0.5; rz = k ? 0.3 : 0.9 - u; lz = k ? -0.9 + u : -0.3; }
      else if (b && a === 3) { rx = -1.4; rz = 1.3; lx = -1.4; lz = -1.3; }
      else if (b && a === 4) { if (ct < QIN.crossbow.tele) { rx = 0.5; rz = 0.2; lx = -1.55; lz = -0.1; } else { rx = -1.62; rz = 0; lx = 0.3; lz = -0.3; } }
      else if (b && a === 5) { if (air) { rx = -3.0; lx = -3.0; rz = -0.15; lz = 0.15; } else { rx = -0.8; lx = -0.8; rz = 0.2; lz = -0.2; } }
      else if (b && a === 6) { if (ct < QIN.yan.charge) { rx = -0.7; rz = 1.15; lx = -1.2; lz = 0.6; } else { rx = -1.4; rz = -1.0; lx = -0.4; lz = -0.6; } }
      else if (b && a === 8) { if (air) { const k = Math.floor(ct / 0.27) % 2; rx = k ? -2.6 : -0.6; rz = k ? 0.9 : -0.7; lx = -1.0; lz = -0.6; } else { rx = -0.4; lx = -0.4; rz = 0; lz = 0; } }
      else if (tired) { rx = -0.25; rz = 0.2; lx = -2.35; lz = -0.55; }                                     // tangan kiri menutup mata (recoil Star Eyes)
      else if (trans && phase === 2) { if (pre) { lx = -2.75; lz = -0.75; rx = -0.4; } else { lx = -1.5; lz = -1.5; rx = -1.5; rz = 1.5; } }
      else if (trans) { if (pre) { rx = -1.35; rz = -0.45; lx = -1.35; lz = 0.45; } else { rx = -3.0; rz = 0.1; lx = -0.8; lz = -0.9; } }
      r.armR.rotation.x = ease(r.armR.rotation.x, rx, 13, dt); r.armR.rotation.z = ease(r.armR.rotation.z, rz, 13, dt);
      r.armL.rotation.x = ease(r.armL.rotation.x, lx, 13, dt); r.armL.rotation.z = ease(r.armL.rotation.z, lz, 13, dt);
      // kain: ekor haori, ekor penutup mata (terlempar saat dilepas), anting
      const wind = m * 0.5 + (air ? 0.7 : 0) + (spin ? 0.6 : 0) + (trans && !pre ? 0.5 : 0);
      tails.forEach(({ g, s }) => { g.rotation.x = 0.06 + wind + Math.sin(t * 1.8 + s) * 0.05; g.rotation.z = s * (0.04 + Math.sin(t * 1.3 + s) * 0.03); });
      blTails.forEach((g, i) => { g.rotation.x = 0.35 + m * 0.6 + Math.sin(t * 2.6 + i) * 0.2; g.rotation.z = -0.25 - i * 0.15 + Math.sin(t * 1.9 + i) * 0.12; });
      ear.rotation.x = Math.sin(t * 3) * 0.15 + m * 0.3; ear.rotation.z = Math.sin(t * 2.2) * 0.1;
    },
  };
}