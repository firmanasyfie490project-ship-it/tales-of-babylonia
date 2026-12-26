// REGION BARU — BOSS HD NUSANTARA (Lantai 21-30) & JEPANG (Lantai 31-40).
//  Nusantara: mini/elite Nyi Roro Kidul · Gatotkaca · Calon Arang · Lembu Sura, WORLD BOSS Mahapatih Gajah Mada (Lantai 30)
//  Jepang   : mini/elite Tamamo-no-Mae · Susanoo · Ibaraki-Doji · Yamata-no-Orochi, WORLD BOSS Oda Nobunaga (Lantai 40)
// REVISI HD (setara Tiongkok/Persia): semua model dirombak lebih detail — rambut helai demi helai, pakaian berlapis,
//  aksesori emas berukir, dan animasi tidak kaku lagi (ancang-ancang → hentakan → follow-through yang halus,
//  napas, pergeseran bobot, kain & rambut bergoyang). Tamamo-no-Mae kini gadis cantik berekor LIMA yang mengembang,
//  Orochi berleher berbuku-buku yang meliuk dengan rahang membuka, Lembu Sura berkepala kerbau sungguhan,
//  Nyi Roro Kidul ratu laut yang anggun. Gajah Mada ber-elemen TANAH (zirah batu retak bercahaya amber).
import * as THREE from "three";
import type { Enemy } from "../engine";
import { PB, box, cone, cyl, glowSprite, outline, sph, tor, type V3 } from "./builders";
import { animeBody, animeFace, animeSkull, cloth, lathe, plate, taper } from "./heroKit";
import type { BossRig } from "./bosses";
import { GAJAH, ODA } from "../rules";

const PI = Math.PI, TAU = PI * 2;
const Z: V3 = [0, 0, 0];
const grp = (p: THREE.Object3D, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
const ease = (v: number, w: number, k: number, dt: number) => v + (w - v) * (1 - Math.exp(-k * dt));
const sm = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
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
  return { root, lift, hips, torso, head, armL, armR, legL, legR, handR, handL, st: { m: 0, ph: 0, t: 0, tw: 0, lean: 0 } };
}
type Rig = ReturnType<typeof human>;
function walk(r: Rig, m: number, ph: number, dt: number, stance = 0) {
  const sw = Math.sin(ph);
  r.legL.rotation.x = ease(r.legL.rotation.x, -sw * 0.7 * m - stance * 0.35, 14, dt);
  r.legR.rotation.x = ease(r.legR.rotation.x, sw * 0.7 * m + stance * 0.1, 14, dt);
  r.legL.rotation.z = ease(r.legL.rotation.z, stance * 0.22, 10, dt);
  r.legR.rotation.z = ease(r.legR.rotation.z, -stance * 0.22, 10, dt);
  r.st.m = m; r.st.ph = ph; r.st.t += dt;
  // REVISI HD: bobot tubuh hidup — pergeseran berat badan saat diam, pinggul bergoyang, badan condong saat berlari, napas.
  const shift = Math.sin(r.st.t * 0.9) * (1 - Math.min(1, m));
  r.hips.position.y = 0.92 - stance * 0.1 + Math.abs(sw) * 0.04 * m - Math.abs(shift) * 0.012;
  r.hips.position.x = ease(r.hips.position.x, shift * 0.025, 4, dt);
  r.hips.rotation.y = ease(r.hips.rotation.y, sw * 0.14 * m, 10, dt);
  r.hips.rotation.z = ease(r.hips.rotation.z, Math.cos(ph) * 0.05 * m + shift * 0.03, 10, dt);
  r.torso.rotation.x = ease(r.torso.rotation.x, 0.1 * Math.min(1, m) + stance * 0.12 + r.st.lean, 8, dt);
  r.torso.rotation.z = ease(r.torso.rotation.z, -shift * 0.035, 5, dt);
  const br = 1 + Math.sin(r.st.t * 1.7) * 0.014 * (1 - Math.min(1, m));
  r.torso.scale.set(br, 1 + (br - 1) * 0.6, br);
}
function arms(r: Rig, dt: number, rx: number, rz: number, lx: number, lz: number, k = 10) {
  r.armR.rotation.x = ease(r.armR.rotation.x, rx, k, dt); r.armR.rotation.z = ease(r.armR.rotation.z, rz, k, dt);
  r.armL.rotation.x = ease(r.armL.rotation.x, lx, k, dt); r.armL.rotation.z = ease(r.armL.rotation.z, lz, k, dt);
}
function head(r: Rig, skin: number, hair: number, eye: number, o: { female?: boolean; long?: boolean; beard?: boolean; sharp?: number; noCap?: boolean; lip?: number } = {}) {
  const hd = animeSkull(new PB(), skin, false, o.female ? 0.95 : 1.05);
  if (!o.noCap) hd.add(sph(0.162, 24, 18), hair, [0, 0.04, -0.04], Z, [1.03, 1, 1.03]);
  if (o.long) for (const s of [-1, 1, 0]) hd.add(taper([[s * 0.11, 0.02, -0.07], [s * 0.15, -0.3, -0.1], [s * 0.12, -0.62, -0.12]], 0.055, 0.02, 10, 8), hair);
  if (o.beard) { hd.add(box(0.13, 0.014, 0.02), hair, [0, -0.05, 0.14]); for (let i = 0; i < 5; i++) hd.add(sph(0.022, 8, 6), hair, [(i - 2) * 0.03, -0.11 - Math.abs(i - 2) * -0.01, 0.12]); }
  hd.build(r.head);
  animeFace(new PB(), { eye, eye2: o.female ? 0xffe0a0 : 0x6a4020, lash: 0x0c0806, brow: hair, sharp: o.sharp ?? (o.female ? 0.25 : 0.85), female: !!o.female, lip: o.lip ?? (o.female ? 0xd0606a : 0x8a4a3a) }).build(r.head);
}
/** Jarik/kain batik bermotif parang + sabuk emas (Nusantara). */
function jarik(hips: THREE.Object3D, col: number, motif: number, gold: number, len = 0.6) {
  const pb = new PB().add(lathe([[0.14, 0.06], [0.17, -0.12], [0.2, -len * 0.6], [0.22, -len]], 30), col, Z, Z, [1, 1, 0.9])
    .add(lathe([[0.15, 0.03], [0.152, 0.1]], 30), gold, Z, Z, [1, 1, 0.9]);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; pb.add(box(0.035, 0.07, 0.006), motif, [Math.sin(a) * (0.18 + r * 0.012), -0.1 - r * 0.12, Math.cos(a) * (0.16 + r * 0.011)], [0, a, PI / 4]); }
  pb.add(cloth(0.12, 0.14, len * 0.95, 0, 0), gold, [0, 0.0, 0.16], [0.05, 0, 0]).build(hips);
}
/** Keris pusaka berluk 7 sepanjang +Z, warangka gagang kayu. */
function keris(pb: PB, len: number, blade = 0xbfc4cc, glow = 0) {
  for (let i = 0; i < 9; i++) pb.add(box(0.04, 0.014, len / 8.5), blade, [Math.sin(i * 1.3) * 0.018, 0, 0.08 + i * (len / 9)], Z, 1);
  pb.add(cone(0.02, 0.08, 6), blade, [0, 0, 0.08 + len], [PI / 2, 0, 0]).add(box(0.12, 0.035, 0.05), 0xe0b040, [0, 0, 0.05], [0, 0, 0.2]).add(cyl(0.022, 0.018, 0.13, 8), 0x5a3a20, [0, 0, -0.04], [PI / 2, 0.5, 0]);
  if (glow) pb.add(box(0.05, 0.02, len), glow, [0, 0, 0.08 + len / 2], Z, [0.5, 0.5, 1], "glow");
}
/** Katana sepanjang +Z dengan tsuba bundar. */
function katana(pb: PB, len: number, blade = 0xe4e8ee, glow = 0) {
  pb.add(taper([[0, 0, 0.08], [0, 0.02, 0.08 + len * 0.5], [0, 0.07, 0.08 + len]], 0.03, 0.008, 14, 4), blade, Z, Z, [0.45, 1, 1])
    .add(cyl(0.055, 0.055, 0.014, 16), 0x1a1612, [0, 0, 0.07], [PI / 2, 0, 0]).add(cyl(0.02, 0.02, 0.28, 8), 0x1a1a1e, [0, 0, -0.07], [PI / 2, 0, 0]);
  for (let i = 0; i < 5; i++) pb.add(box(0.044, 0.012, 0.012), 0xe8dcc0, [0, 0, -0.17 + i * 0.05], [0, 0, i % 2 ? 0.6 : -0.6]);
  if (glow) pb.add(taper([[0, 0, 0.1], [0, 0.02, 0.08 + len * 0.5], [0, 0.07, 0.08 + len]], 0.04, 0.012, 14, 4), glow, Z, Z, [0.6, 1.3, 1], "glow");
}
function aura(root: THREE.Object3D, col: number, s: number, y = 1.2) { const a = glowSprite(col, s, 0); a.position.set(0, y, 0); root.add(a); return a.material as THREE.SpriteMaterial; }
/** Selendang/pita kain melayang yang bisa dianimasikan (rantai segmen). */
function sash(parent: THREE.Object3D, x: number, y: number, z: number, col: number, edge: number, n = 6, segLen = 0.18, w = 0.09) {
  const segs: THREE.Group[] = []; let p: THREE.Object3D = parent;
  for (let i = 0; i < n; i++) {
    const g = grp(p, i === 0 ? x : 0, i === 0 ? y : -segLen, i === 0 ? z : 0);
    new PB().add(cloth(w * (1 - i * 0.05), w * (1 - (i + 1) * 0.05), segLen + 0.01, 0.01, 0, 3, 2), col).add(box(0.006, segLen, 0.006), edge, [w * 0.5 * (1 - i * 0.05), -segLen / 2, 0]).build(g);
    segs.push(g); p = g;
  }
  return segs;
}
function waveSash(segs: THREE.Group[], t: number, amp: number, ph = 0, back = 0.25) {
  segs.forEach((g, i) => { g.rotation.x = back * (i === 0 ? 1 : 0.35) + Math.sin(t * 2.4 - i * 0.7 + ph) * amp; g.rotation.z = Math.sin(t * 1.7 - i * 0.6 + ph) * amp * 0.6; });
}

/** REVISI: waktu dampak lokal relatif terhadap daftar waktu pukulan (detik sejak jurus dimulai). */
function nearestHit(ct: number, hits: readonly number[], pre: number, post: number) {
  let best = -1, loc = 0;
  for (let i = 0; i < hits.length; i++) { const l = ct - hits[i]!; if (l >= -pre && l <= post) { best = i; loc = l; if (l < 0) break; } }
  return { i: best, l: loc };
}
/** Kurva hantaman berat: w = ancang-ancang (0→1), s = hentakan & tahan (0→1→0). */
function heavy(l: number, pre = 0.5, hold = 0.45) {
  // ayunan turun dimulai 0.12 dtk SEBELUM dampak, sehingga gada tepat menghantam tanah saat damage terjadi
  const w = l < -0.12 ? sm((l + pre + 0.12) / pre) : l < 0 ? 1 - sm((l + 0.12) / 0.12) : 0;
  const s2 = l < -0.12 ? 0 : l < 0 ? sm((l + 0.12) / 0.12) : l < 0.14 ? 1 : 1 - sm((l - 0.14) / hold);
  return { w, s: s2 };
}

// ══════════════════════════════ WORLD BOSS: MAHAPATIH GAJAH MADA ══════════════════════════════
/** REVISI HD — Mahapatih Majapahit ber-elemen TANAH: tubuh kekar, kumis tebal, gelung rambut bermahkota jamang emas,
 *  praba (lingkaran keagungan) di punggung, zirah bahu dari BATU retak bercahaya amber, kalung susun & sabuk kepala kala,
 *  kain dodot batik bersampur melambai, gada batu-emas, dan bongkah batu yang mengorbit. */
export function gajahMadaHD(): BossRig {
  const SKIN = 0xa8724a, HAIR = 0x120c08, GOLD = 0xe2b33c, GOLD2 = 0xffd870, RED = 0x9a1f1f, RED2 = 0x6a1414, BATIK = 0x4a2e18, SUN = 0xffa030;
  const ROCK = 0x6e5a44, ROCK2 = 0x8a7458, AMBER = 0xffb040;
  const r = human({ skin: SKIN, top: SKIN, arm: SKIN, hand: SKIN, leg: SKIN, boot: 0x3a2414, w: 1.34 }, 0.2);
  // dada: zirah emas berukir + sabuk perut merah + kalung susun tiga + upawita (selempang emas)
  const tp = new PB().add(lathe([[0.168, 0.1], [0.193, 0.24], [0.203, 0.36], [0.17, 0.46]], 30, -1.3, 2.6), GOLD, [0, 0, 0.002], Z, [1.05, 1, 0.86])
    .add(lathe([[0.17, -0.03], [0.178, 0.12]], 30), RED, Z, Z, [1.06, 1, 0.86]).add(lathe([[0.18, 0.115], [0.182, 0.135]], 30), GOLD2, Z, Z, [1.06, 1, 0.86]);
  for (let k = 0; k < 3; k++) tp.add(tor(0.13 + k * 0.03, 0.016, PI, 24), k % 2 ? GOLD2 : GOLD, [0, 0.5 - k * 0.035, 0.05], [PI * 0.55, 0, 0]);
  for (let i = 0; i < 9; i++) { const a = PI * 0.15 + (i / 8) * PI * 0.7; tp.add(cone(0.014, 0.05, 4), GOLD2, [Math.cos(a) * 0.19, 0.41 - Math.sin(a) * 0.06, 0.08 + Math.sin(a) * 0.06], [PI, 0, 0]); }
  tp.add(sph(0.06, 14, 10), SUN, [0, 0.3, 0.17], Z, [1, 1, 0.4], "glow");
  for (let i = 0; i < 12; i++) tp.add(plate([[-0.01, 0], [0.01, 0], [0, 0.07]], 0.008, 0.002), GOLD2, [0, 0.3, 0.17], [0, 0, (i / 12) * TAU]);
  tp.add(box(0.05, 0.7, 0.02), GOLD, [0.03, 0.22, 0.175], [0, 0, 0.62]);
  // zirah bahu BATU (elemen tanah) — lempeng batu bertumpuk dengan retakan amber menyala
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) tp.add(new THREE.DodecahedronGeometry(0.1 - k * 0.012, 0), k % 2 ? ROCK2 : ROCK, [s * (0.24 + k * 0.035), 0.47 - k * 0.06, 0], [k, s * k, 0.4 * s], [1.3, 0.55, 1.1]);
    for (let k = 0; k < 3; k++) tp.add(box(0.1, 0.008, 0.008), AMBER, [s * (0.26 + k * 0.02), 0.5 - k * 0.06, 0.06], [0, 0, s * (0.3 + k * 0.5)], 1, "glow");
    tp.add(sph(0.03, 10, 8), GOLD2, [s * 0.25, 0.53, 0.06]);
  }
  // praba: lingkaran keagungan emas di punggung + jubah merah dua lapis
  tp.add(tor(0.36, 0.022, TAU, 40), GOLD, [0, 0.62, -0.26]).add(tor(0.3, 0.012, TAU, 40), GOLD2, [0, 0.62, -0.25]);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; tp.add(cone(0.025, 0.11, 4), i % 2 ? GOLD2 : GOLD, [Math.cos(a) * 0.41, 0.62 + Math.sin(a) * 0.41, -0.26], [0, 0, a - PI / 2]); }
  tp.add(cloth(0.46, 0.74, 1.3, -0.07, -0.14), RED2, [0, 0.47, -0.17], [0.07, PI, 0]).add(cloth(0.42, 0.68, 1.24, -0.06, -0.12), RED, [0, 0.46, -0.18], [0.07, PI, 0]);
  tp.build(r.torso);
  for (const arm of [r.armL, r.armR]) new PB().add(tor(0.078, 0.02, TAU, 18), GOLD, [0, -0.12, 0], [PI / 2, 0, 0]).add(plate([[-0.05, 0], [0.05, 0], [0, 0.09]], 0.012, 0.003), GOLD2, [0, -0.08, 0.075]).add(tor(0.062, 0.018, TAU, 18), GOLD2, [0, -0.5, 0.01], [PI / 2, 0, 0]).add(tor(0.058, 0.01, TAU, 18), GOLD, [0, -0.54, 0.01], [PI / 2, 0, 0]).build(arm);
  // pinggang: sabuk kepala kala + kain dodot batik + sampur (selendang) di depan & samping
  jarik(r.hips, BATIK, 0x8a5a2a, GOLD, 0.68);
  new PB().add(lathe([[0.175, 0.0], [0.18, 0.06]], 30), GOLD, Z, Z, [1.06, 1, 0.9]).add(sph(0.05, 14, 10), GOLD2, [0, 0.03, 0.17], Z, [1.2, 1, 0.5]).add(sph(0.018, 8, 6), 0xe03a2a, [0, 0.035, 0.195], Z, 1, "glow")
    .add(lathe([[0.2, -0.05], [0.25, -0.25], [0.27, -0.32]], 30, PI * 0.6, PI * 0.8), RED, Z, Z, [1, 1, 0.9]).build(r.hips);
  const sampur = [sash(r.hips, 0.13, -0.02, 0.15, 0xc8a038, RED, 5, 0.13, 0.06), sash(r.hips, -0.13, -0.02, 0.15, 0xc8a038, RED, 5, 0.13, 0.06)];
  // kepala: wajah tegas berkumis tebal, gelung rambut + jamang/mahkota emas, sumping & anting
  head(r, SKIN, HAIR, 0x2a1408, { sharp: 1 });
  const hb = new PB();
  hb.add(sph(0.075, 16, 12), HAIR, [0, 0.2, -0.06], Z, [1.1, 0.9, 1]).add(tor(0.07, 0.014, TAU, 20), GOLD, [0, 0.2, -0.06], [PI / 2, 0, 0]);
  for (const s of [-1, 1]) { hb.add(taper([[0, -0.04, 0.155], [s * 0.05, -0.055, 0.155], [s * 0.09, -0.08, 0.13]], 0.016, 0.004, 8, 6), HAIR); hb.add(sph(0.026, 10, 8), GOLD2, [s * 0.165, -0.08, 0.0]); hb.add(cyl(0.012, 0.004, 0.06, 6), GOLD, [s * 0.165, -0.12, 0.0]); }
  hb.add(box(0.03, 0.03, 0.02), HAIR, [0, -0.115, 0.13]);
  hb.add(lathe([[0.172, 0], [0.177, 0.06], [0.163, 0.1]], 30), GOLD, [0, 0.07, -0.01]);
  for (let i = 0; i < 9; i++) { const a = -PI * 0.5 + (i / 8) * PI; hb.add(plate([[-0.03, 0], [0.03, 0], [0, i === 4 ? 0.2 : 0.11]], 0.01, 0.003), i % 2 ? GOLD : GOLD2, [Math.sin(a) * 0.172, 0.16, Math.cos(a) * 0.172], [0, a, 0]); }
  for (const s of [-1, 1]) hb.add(plate([[0, 0], [0.09, 0.05], [0.11, -0.06], [0.02, -0.09]], 0.012, 0.004), GOLD, [s * 0.165, 0.06, -0.02], [0, s * PI / 2, 0]);
  hb.add(sph(0.026, 10, 8), 0xe03a2a, [0, 0.13, 0.175], Z, 1, "glow").build(r.head);
  // GADA batu-emas berhias api surya
  const mace = grp(r.handR); mace.scale.setScalar(1.3);
  { const pb = new PB().add(cyl(0.03, 0.03, 1.1, 10), 0x3a2414, [0, 0, 0.45], [PI / 2, 0, 0]).add(cyl(0.042, 0.042, 0.06, 12), GOLD, [0, 0, 0.0], [PI / 2, 0, 0]).add(cyl(0.04, 0.04, 0.05, 12), GOLD, [0, 0, 0.7], [PI / 2, 0, 0])
      .add(lathe([[0, 0], [0.11, 0.05], [0.15, 0.2], [0.13, 0.34], [0, 0.42]], 20), GOLD, [0, 0, 0.95], [PI / 2, 0, 0]);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; pb.add(new THREE.DodecahedronGeometry(0.05, 0), ROCK2, [Math.cos(a) * 0.14, Math.sin(a) * 0.14, 1.12], [a, a, 0]); pb.add(cone(0.028, 0.12, 5), GOLD2, [Math.cos(a + 0.4) * 0.15, Math.sin(a + 0.4) * 0.15, 1.2], [0, PI / 2, a + 0.4]); }
    pb.add(sph(0.09, 14, 10), SUN, [0, 0, 1.15], Z, 1, "glow").build(mace); }
  const flame = glowSprite(SUN, 1.1, 0); flame.position.set(0, 0, 1.15); mace.add(flame);
  new PB().add(plate([[-0.05, 0], [0.12, 0.02], [0.12, -0.03], [-0.05, -0.02]], 0.03, 0.006), 0x6a4020, [0.16, 0.0, 0.08], [0, 0.3, -0.9]).build(r.hips);
  const kerisL = grp(r.handL); { const pb = new PB(); keris(pb, 0.52, 0xcfd4dc, 0xffcf60); pb.build(kerisL); }
  const am = aura(r.root, 0xd89a40, 3.6, 1.4);
  // elemen TANAH — bongkah batu & debu emas mengorbit + lingkaran retakan amber di kaki saat berjurus
  const rocks = grp(r.root, 0, 1.1, 0);
  { const pb = new PB();
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; pb.add(new THREE.DodecahedronGeometry(0.09 + (i % 3) * 0.04, 0), i % 2 ? ROCK : ROCK2, [Math.cos(a) * 1.05, Math.sin(i * 1.7) * 0.35, Math.sin(a) * 1.05], [i, i * 2, 0], [1.2, 0.8, 1]); pb.add(box(0.12, 0.01, 0.01), AMBER, [Math.cos(a) * 1.05, Math.sin(i * 1.7) * 0.35 + 0.02, Math.sin(a) * 1.05], [0, a, 0.5], 1, "glow"); }
    for (let i = 0; i < 9; i++) { const a = (i / 9 + 0.05) * TAU; pb.add(sph(0.035, 6, 4), 0xffc860, [Math.cos(a) * 1.25, Math.sin(i * 2.3) * 0.4, Math.sin(a) * 1.25], Z, 1, "glow"); }
    pb.build(rocks); }
  const crack = new THREE.Mesh(new THREE.RingGeometry(0.6, 1.4, 40), new THREE.MeshBasicMaterial({ color: AMBER, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  crack.rotation.x = -PI / 2; crack.position.y = 0.03; r.root.add(crack);
  let rk = 0;
  outline(r.root, 150);
  const cast = caster(), move = mover();
  return {
    root: r.root, scale: GAJAH.modelScale,
    update(e, t, dt) {
      const m = move(e, dt), ct = cast(e, dt), b = busy(e), a = e.attack;
      r.root.position.y = e.y;
      // REVISI: gada GAHAR — ancang-ancang dua tangan di atas kepala (gada di balik punggung), badan melenting ke belakang,
      //  lalu dihantam ke tanah dengan seluruh berat badan: pinggul turun, badan membungkuk, follow-through berat.
      //  Waktu hantaman mengikuti waktu dampak skill di engine (bukan siklus acak) sehingga tidak kaku/terlambat.
      const SLAM: Record<number, readonly number[]> = { 3: [0.95], 4: [0.4], 5: [0.5], 6: [2.5], 9: [0.7], 10: [0.8], 11: [0.6], 12: [1.3], 14: [3.2], 15: [0.55, 1.3, 2.05], 16: [0.9], 17: [2.9], 8: [0.8, 7.1] };
      const SWING6 = [0.52, 0.97, 1.42, 1.87];
      const hits = b ? SLAM[a] : undefined, hn = hits ? nearestHit(ct, hits, 0.65, 0.6) : { i: -1, l: 0 };
      const hv = hn.i >= 0 ? heavy(hn.l) : { w: 0, s: 0 };
      const channel = b && hits && hn.i < 0 && ct < hits[0]! - 0.6;          // sebelum hantaman (jurus panjang): gada diangkat menyalurkan tenaga bumi
      const sw6 = b && a === 6 && ct < 2.0 ? nearestHit(ct, SWING6, 0.22, 0.2) : { i: -1, l: 0 };
      const spin = b && a === 0 ? sm((ct - 0.6) / 0.3) : 0;
      const stance = b ? (hv.s > 0 ? 1.3 : a === 1 || a === 8 ? 1 : 0.6) : 0;
      walk(r, m, e.anim * 6, dt, stance);
      const idle = Math.sin(r.st.t * 1.6) * 0.05, swg = Math.sin(r.st.ph) * Math.min(1, r.st.m);
      let rx = -0.55 + swg * 0.25 + idle, rz = 0.28, lx = -0.25 - swg * 0.4, lz = -0.22, tw = -swg * 0.1, lean = 0, k = 9;
      if (b) {
        k = hv.s > 0 || hv.w > 0 ? 34 : 18;
        if (a === 7 || a === 13) { rx = -0.4; rz = 0.2; lx = -1.6; lz = -0.05; lean = 0.15; }
        else if (a === 0) { rx = -1.3 - 0.3 * (1 - spin); rz = 1.1; lx = -1.1; lz = -0.6; tw = 0.9 * (1 - spin); lean = 0.15; }
        else if (a === 1) { rx = -0.9; rz = 0.15; lx = -1.3; lz = -0.25; lean = 0.42; }
        else if (a === 2) { const u = sm(ct / 0.4); rx = -0.5 - 1.4 * u; rz = 0.15; lx = -0.4 - 0.6 * u; lz = -0.5; lean = -0.15 * u; }
        else if (sw6.i >= 0) { const dir = sw6.i % 2 ? -1 : 1, l = sw6.l, w = l < 0 ? sm(1 + l / 0.22) : 0, f = l >= 0 ? 1 - sm(l / 0.2) : 0; rx = -1.3 - 0.6 * w + 0.5 * f; rz = 0.2 + dir * (1.0 * w - 1.2 * f); lx = -0.9; lz = -0.3; tw = dir * (0.7 * w - 0.8 * f); lean = 0.2 * f; }
        else if (channel) { const pulse = Math.sin(ct * 6) * 0.08; rx = -2.0 + pulse; rz = 0.2; lx = -1.4 - pulse; lz = -0.55; lean = -0.12; }
        else if (hits) {
          // hantaman berat: gada ke belakang kepala (rx ≈ -3) → menghantam ke depan bawah (rx ≈ +0.25)
          const S = hv.s, Wd = hv.w;
          rx = -0.55 - 2.55 * Wd + (0.8 + 0.25) * S * (1 - Wd); lx = rx + 0.05; rz = 0.12 + 0.1 * Wd; lz = -0.12 - 0.1 * Wd;
          tw = 0.25 * Wd - 0.15 * S; lean = -0.32 * Wd + 0.62 * S;
        } else { rx = -1.0; lx = -0.9; }
      }
      arms(r, dt, rx, rz, lx, lz, k);
      r.st.tw = ease(r.st.tw, tw, b ? 16 : 6, dt); r.torso.rotation.y = r.st.tw;
      r.st.lean = ease(r.st.lean, lean, b ? 16 : 5, dt);
      r.head.rotation.y = ease(r.head.rotation.y, -r.st.tw * 0.5 + Math.sin(r.st.t * 0.4) * 0.12, 6, dt);
      r.head.rotation.x = ease(r.head.rotation.x, -r.st.lean * 0.45, 8, dt);
      r.hips.position.y -= hv.s * 0.12;                                         // pinggul ambles saat menghantam
      r.lift.rotation.y = -spin * TAU;                                          // sapuan gada: berputar penuh (tanpa putar-balik)
      kerisL.visible = b && (a === 7 || a === 13 || e.phase === 3) && !(hits && hv.w > 0.1);
      flame.scale.setScalar(1 + Math.sin(t * 9) * 0.12 + (b ? 0.5 : 0) + hv.s * 1.6 + hv.w * 0.5);
      am.opacity = b ? (a === 8 ? 0.55 : 0.28) + Math.sin(t * 6) * 0.06 + hv.s * 0.3 : 0.1;
      rk = ease(rk, b || e.phase >= 2 ? 1 : 0, 4, dt);
      rocks.visible = rk > 0.02; rocks.scale.setScalar((0.4 + rk * 0.6) * (1 + hv.s * 0.35)); rocks.rotation.y += dt * (0.8 + (b ? 1.6 : 0) + hv.w * 3);
      rocks.position.y = 1.1 + Math.sin(t * 1.3) * 0.12 - hv.s * 0.5 + hv.w * 0.4;
      (crack.material as THREE.MeshBasicMaterial).opacity = b ? 0.3 + Math.sin(t * 10) * 0.1 + hv.s * 0.6 : rk * 0.08;
      crack.scale.setScalar(1 + hv.s * 1.6 + (channel ? Math.sin(ct * 3) * 0.15 : 0));
      sampur.forEach((s, i) => waveSash(s, t + i, 0.18 + m * 0.25 + hv.s * 0.4, i * 1.3, 0.1 + m * 0.4 + hv.w * 0.3));
    },
  };
}

// ══════════════════════════════ WORLD BOSS: ODA NOBUNAGA ══════════════════════════════
/** REVISI HD v2 — Raja Iblis Keenam: KATANA di tangan kanan, PISTOL TANEGASHIMA pendek di tangan kiri.
 *  Zirah dada nanban hitam mengilap berlis emas, kerah tinggi menjulang, jinbaori hitam berlapis merah beludru dengan
 *  ujung bermotif lidah api & mon Oda emas besar di punggung, kote (pelindung lengan) berpelat, suneate (pelindung tulang
 *  kering), sabuk obi merah bersimpul, kabuto bersabit emas + tanduk iblis, kumis tipis khas, kuncir rambut.
 *  Animasi baru (tidak kaku): kuda-kuda katana yang hidup, tebasan beruntun kiri-kanan dengan putaran pinggang,
 *  bidikan pistol satu tangan + hentakan mundur (recoil), iaido, tusukan pedang ke tanah, jubah & api iblis bergerak. */
export function odaNobunagaHD(): BossRig {
  const SKIN = 0xe0b896, HAIR = 0x0e0a08, BLACK = 0x18161a, LACQ = 0x2a2026, RED = 0xa01818, RED2 = 0x6a0e0e, GOLD = 0xe0aa40, GOLD2 = 0xffd870, FIRE = 0xff3a2a, VIO = 0xb04aff, IRON = 0x3a3a40;
  const r = human({ skin: SKIN, top: BLACK, arm: BLACK, hand: 0x1a1a1a, leg: BLACK, boot: 0x141414, w: 1.24 }, 0.19);
  const tp = new PB();
  // dada nanban (cuirass Eropa) — kubah hitam mengilap, punggung tengah, lis & paku emas, mon Oda di dada
  tp.add(lathe([[0.168, 0.04], [0.19, 0.16], [0.2, 0.3], [0.19, 0.4], [0.16, 0.47]], 30), LACQ, Z, Z, [1.08, 1, 0.9]);
  tp.add(box(0.016, 0.42, 0.02), GOLD, [0, 0.25, 0.185]);
  for (let k = 0; k < 4; k++) tp.add(lathe([[0.195, 0.08 + k * 0.1], [0.197, 0.09 + k * 0.1]], 30, -1.2, 2.4), GOLD, Z, Z, [1.08, 1, 0.9]);
  for (let i = 0; i < 6; i++) tp.add(sph(0.012, 8, 6), GOLD2, [(i % 2 ? 1 : -1) * 0.1, 0.12 + Math.floor(i / 2) * 0.12, 0.165]);
  tp.add(sph(0.05, 14, 10), FIRE, [0, 0.3, 0.19], Z, [1, 1, 0.3], "glow");
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; tp.add(sph(0.032, 10, 8), GOLD, [Math.sin(a) * 0.045, 0.3 + Math.cos(a) * 0.045, 0.19], Z, [1, 1, 0.3]); }
  // obi merah bersimpul + tali zirah
  tp.add(lathe([[0.172, -0.02], [0.176, 0.06]], 30), RED, Z, Z, [1.08, 1, 0.9]).add(sph(0.04, 10, 8), RED, [0.08, 0.02, 0.17], Z, [1.3, 0.8, 0.6]);
  for (const sd of [-1, 1]) tp.add(cloth(0.035, 0.03, 0.22, 0, 0, 2, 3), RED2, [0.08 + sd * 0.03, -0.02, 0.18], [0.1, 0, sd * 0.2]);
  // sode (pelat bahu) berlapis 5 bertali merah + lis emas
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) {
    tp.add(plate([[-0.11, 0], [0.11, 0], [0.12, -0.055], [-0.12, -0.055]], 0.018, 0.004), k % 2 ? RED : BLACK, [s * (0.26 + k * 0.012), 0.5 - k * 0.055, 0], [0, s * PI / 2, s * 0.32]);
    if (k === 4) tp.add(box(0.005, 0.008, 0.24), GOLD, [s * (0.27 + k * 0.012), 0.5 - k * 0.055 - 0.05, 0], [0, 0, s * 0.32]);
  }
  // kerah tinggi menjulang (gaya raja iblis)
  for (let i = 0; i < 9; i++) { const a = PI * 0.25 + (i / 8) * PI * 1.5; tp.add(plate([[-0.04, 0], [0.04, 0], [0.05, 0.2], [-0.03, 0.24]], 0.012, 0.003), i % 2 ? BLACK : LACQ, [Math.sin(a) * 0.12, 0.5, Math.cos(a) * 0.12 - 0.02], [-0.35 * Math.cos(a), a, 0]); }
  tp.add(lathe([[0.13, 0.5], [0.135, 0.52]], 24, PI * 0.25, PI * 1.5), GOLD, [0, 0, -0.02]);
  tp.build(r.torso);
  // jinbaori: luar hitam + dalam merah + ujung bermotif lidah api + mon Oda emas besar di punggung
  const cape = grp(r.torso, 0, 0.48, -0.19);
  { const pb = new PB().add(cloth(0.52, 1.0, 1.58, -0.08, -0.2, 12, 10), BLACK, Z, [0.06, PI, 0]).add(cloth(0.5, 0.96, 1.54, -0.075, -0.18, 12, 10), RED, [0, -0.01, 0.012], [0.06, PI, 0]);
    pb.add(cloth(0.53, 1.01, 0.05, -0.08, -0.2, 12, 1), GOLD, [0, -1.55, -0.02], [0.06, PI, 0]);
    for (let i = 0; i < 11; i++) { const u = (i - 5) / 5, x = u * 0.46; pb.add(plate([[-0.045, 0], [0.045, 0], [0.01 * Math.sign(u || 1), 0.12 + (i % 3) * 0.05]], 0.006, 0.002), i % 2 ? 0xff7a2a : FIRE, [x, -1.5, -0.13 - Math.abs(u) * 0.05], [0.06, PI, 0]); }
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; pb.add(sph(0.075, 12, 8), GOLD, [Math.sin(a) * 0.1, -0.42 + Math.cos(a) * 0.1, -0.12], Z, [1, 1, 0.3]); }
    pb.add(sph(0.05, 10, 8), GOLD2, [0, -0.42, -0.125], Z, [1, 1, 0.3]).add(tor(0.17, 0.01, TAU, 30), GOLD, [0, -0.42, -0.125]).build(cape); }
  // kusazuri (rok pelat) + hakama + saya (sarung) di pinggang kiri
  { const pb = new PB().add(lathe([[0.15, 0.04], [0.2, -0.2], [0.27, -0.72]], 30), BLACK, Z, Z, [1, 1, 0.9]);
    for (let i = 0; i < 8; i++) { const a = -PI * 0.8 + (i / 7) * PI * 1.6; for (let k = 0; k < 4; k++) pb.add(box(0.12, 0.08, 0.02), k % 2 ? RED : LACQ, [Math.sin(a) * (0.2 + k * 0.02), -0.05 - k * 0.085, Math.cos(a) * (0.17 + k * 0.02)], [0.12, a, 0]); }
    pb.add(cyl(0.03, 0.026, 1.1, 10), 0x141014, [0.2, -0.15, 0.05], [1.2, 0, -0.25]).add(tor(0.032, 0.008, TAU, 12), GOLD, [0.2, -0.04, -0.15], [1.2 + PI / 2, 0, -0.25]);
    for (let i = 0; i < 6; i++) pb.add(box(0.38, 0.008, 0.006), GOLD, [0, -0.08 - i * 0.1, 0.205 + i * 0.012], [0.12, 0, 0]);
    pb.build(r.hips); }
  // kote (pelindung lengan berpelat) & suneate (pelindung tulang kering)
  for (const arm of [r.armL, r.armR]) {
    const pb = new PB().add(lathe([[0.066, -0.2], [0.072, -0.5]], 16), LACQ, Z).add(tor(0.07, 0.012, TAU, 16), GOLD, [0, -0.5, 0], [PI / 2, 0, 0]).add(tor(0.068, 0.01, TAU, 16), GOLD, [0, -0.3, 0], [PI / 2, 0, 0]);
    for (let k = 0; k < 4; k++) pb.add(box(0.06, 0.05, 0.012), IRON, [0, -0.25 - k * 0.065, 0.068]);
    pb.add(sph(0.075, 12, 8), LACQ, [0, -0.02, 0], Z, [1.1, 0.8, 1.1]).build(arm);
  }
  for (const leg of [r.legL, r.legR]) { const pb = new PB(); for (let k = 0; k < 5; k++) pb.add(box(0.03, 0.26, 0.012), k % 2 ? IRON : LACQ, [(k - 2) * 0.032, -0.62, 0.075], [0, (k - 2) * 0.25, 0]); pb.add(box(0.17, 0.012, 0.012), GOLD, [0, -0.5, 0.08]).add(box(0.17, 0.012, 0.012), GOLD, [0, -0.74, 0.08]).build(leg); }
  head(r, SKIN, HAIR, 0x7a0a0a, { sharp: 1 });
  // kumis tipis khas + jenggot dagu + kuncir rambut di belakang kabuto
  { const pb = new PB(); for (const s of [-1, 1]) pb.add(taper([[s * 0.01, -0.052, 0.152], [s * 0.05, -0.058, 0.15], [s * 0.1, -0.04, 0.12]], 0.008, 0.002, 8, 5), HAIR);
    pb.add(taper([[0, -0.115, 0.125], [0, -0.15, 0.13], [0, -0.18, 0.11]], 0.012, 0.003, 6, 5), HAIR);
    pb.add(taper([[0, 0.05, -0.16], [0, -0.06, -0.22], [0, -0.28, -0.24], [0, -0.46, -0.2]], 0.04, 0.008, 12, 8), HAIR).add(tor(0.03, 0.01, TAU, 12), RED, [0, 0.0, -0.19], [0.5, 0, 0]).build(r.head); }
  // kabuto hitam + maedate bulan sabit emas besar + tanduk iblis + fukigaeshi
  const hb = new PB().add(sph(0.18, 22, 14), BLACK, [0, 0.08, -0.01], Z, [1.05, 0.85, 1.05]).add(lathe([[0.27, -0.02], [0.2, 0.06]], 30), BLACK, [0, 0.0, -0.02]);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; hb.add(box(0.008, 0.12, 0.008), GOLD, [Math.sin(a) * 0.18, 0.1, Math.cos(a) * 0.18 - 0.01], [0, a, 0]); }
  for (let k = 0; k < 3; k++) hb.add(lathe([[0.22 + k * 0.025, -0.04 - k * 0.05], [0.24 + k * 0.025, -0.09 - k * 0.05]], 30, -PI * 0.75, PI * 1.5), k % 2 ? RED : LACQ, [0, 0, -0.02]);
  hb.add(tor(0.3, 0.028, PI * 1.05, 40), GOLD2, [0, 0.42, 0.16], [0, 0, PI - PI * 0.025], [1, 1, 0.55]);
  hb.add(tor(0.29, 0.012, PI * 1.0, 40), GOLD, [0, 0.42, 0.175], [0, 0, PI], [1, 1, 0.5]);
  for (const s of [-1, 1]) hb.add(taper([[s * 0.1, 0.16, 0.02], [s * 0.18, 0.3, -0.02], [s * 0.16, 0.42, -0.1]], 0.03, 0.005, 10, 6), 0x2a1416);
  for (const s of [-1, 1]) hb.add(plate([[0, 0], [0.12, 0.03], [0.13, -0.08], [0.01, -0.07]], 0.014, 0.004), LACQ, [s * 0.2, 0.05, 0.08], [0, s * 1.1, 0]).add(box(0.12, 0.012, 0.012), GOLD, [s * 0.24, 0.07, 0.11], [0, s * 1.1, 0]);
  hb.add(sph(0.04, 12, 8), GOLD, [0, 0.15, 0.18], Z, [1, 1, 0.5]);
  for (const s of [-1, 1]) hb.add(box(0.035, 0.012, 0.01), FIRE, [s * 0.05, 0.0, 0.16], Z, 1, "glow");
  hb.build(r.head);
  // KATANA di tangan kanan (bilah +Z dari genggaman)
  const blade = grp(r.handR); { const pb = new PB(); katana(pb, 1.15, 0xe4e8ee, 0xff2040); pb.build(blade); }
  const bladeFire = glowSprite(0xff2a48, 0.9, 0); bladeFire.position.set(0, 0.04, 0.75); blade.add(bladeFire);
  // REVISI FASE 3: ODACHI RAJA IBLIS — bilah hitam-merah 2.1 m bergagang panjang, api neraka menjalar di sepanjang bilah
  const odachi = grp(r.handR); odachi.visible = false;
  { const pb = new PB(); katana(pb, 2.1, 0x2a2228, 0xff1838);
    pb.add(cyl(0.022, 0.022, 0.5, 8), 0x1a0e12, [0, 0, -0.3], [PI / 2, 0, 0]).add(cyl(0.075, 0.075, 0.02, 18), GOLD, [0, 0, 0.075], [PI / 2, 0, 0]);
    for (let i = 0; i < 9; i++) pb.add(box(0.05, 0.014, 0.014), RED, [0, 0, -0.5 + i * 0.05], [0, 0, i % 2 ? 0.6 : -0.6]);
    pb.add(taper([[0, 0.012, 0.15], [0, 0.03, 1.1], [0, 0.07, 2.15]], 0.006, 0.002, 12, 4), 0xff4a70, Z, Z, 1, "glow");
    pb.build(odachi); }
  const odaFire: THREE.Sprite[] = [];
  for (let i = 0; i < 4; i++) { const f = glowSprite(i % 2 ? VIO : 0xff1838, 0.9, 0); f.position.set(0, 0.05, 0.5 + i * 0.45); odachi.add(f); odaFire.push(f); }
  let odT = 0;
  // PISTOL TANEGASHIMA PENDEK di tangan kiri: laras mengikuti arah lengan (−Y tangan), gagang kayu ke telapak
  const gun = grp(r.handL); gun.rotation.x = PI / 2;
  { const pb = new PB()
      .add(cyl(0.024, 0.026, 0.46, 10), 0x2a2a2e, [0, 0.03, 0.25], [PI / 2, 0, 0])
      .add(box(0.05, 0.06, 0.34), 0x5a3a22, [0, 0.0, 0.14])
      .add(box(0.045, 0.16, 0.06), 0x4a2e1a, [0, -0.08, -0.03], [-0.35, 0, 0])
      .add(sph(0.03, 8, 6), GOLD, [0, -0.15, -0.06])
      .add(tor(0.028, 0.006, TAU, 12), GOLD, [0, 0.03, 0.12]).add(tor(0.028, 0.006, TAU, 12), GOLD, [0, 0.03, 0.3]).add(tor(0.03, 0.007, TAU, 12), GOLD, [0, 0.03, 0.47])
      .add(box(0.012, 0.05, 0.03), 0x8a6a30, [0.03, 0.06, 0.02], [0.4, 0, 0])
      .add(tor(0.02, 0.004, PI, 8), 0x8a6a30, [0, -0.04, 0.06], [0, PI / 2, 0]);
    pb.build(gun); }
  const muzzle = glowSprite(0xff5a6a, 0.9, 0); muzzle.position.set(0, 0.03, 0.52); gun.add(muzzle);
  const am = aura(r.root, 0xc02a4a, 4.0, 1.4);
  // api iblis ungu-merah melayang di kedua bahu
  const demon: THREE.Sprite[] = [];
  for (let i = 0; i < 4; i++) { const s = glowSprite(i % 2 ? VIO : FIRE, 0.45, 0); s.position.set((i < 2 ? 1 : -1) * 0.32, 0.55 + (i % 2) * 0.12, -0.05); r.torso.add(s); demon.push(s); }
  outline(r.root, 150);
  const cast = caster(), move = mover();
  // waktu dampak (detik sejak jurus dimulai) — selaras dengan odaAI di engine.ts
  // REVISI ROMBAK: tabel waktu disesuaikan dengan jurus baru odaAI (Hiki-uchi, Kurenai Tsuki, Shukuchi, Odachi, Kaeshi-giri…)
  // REVISI ODA v2: waktu dampak selaras kit baru (Heshikiri→Shisouka, Kurogane Battou, Tsuki Kuro, Odachi…)
  const SLASH: Record<number, readonly number[]> = { 0: [0.34, 0.74, 1.09], 4: [0.4], 9: [0.32, 0.7, 1.08], 15: [0.45, 0.7], 13: [0.54, 1.24, 1.94], 6: [0.7], 7: [0.95, 2.0, 2.6], 10: [0.52, 1.27], 19: [0.08, 0.24, 0.4], 2: [1.4] };
  const SHOT: Record<number, readonly number[]> = { 0: [1.6], 2: [0.62, 0.92], 4: [0.92], 13: [2.5], 18: [0.38], 19: [0.62] };
  let recoil = 0, lastShot = -1, flash = 0;
  return {
    root: r.root, scale: ODA.modelScale,
    update(e, t, dt) {
      const m = move(e, dt), ct = cast(e, dt), b = busy(e), a = e.attack;
      r.root.position.y = e.y;
      const sl = b && SLASH[a] ? nearestHit(ct, SLASH[a]!, 0.32, 0.35) : { i: -1, l: 0 };
      const shots = b ? SHOT[a] : undefined;
      const aiming = !!shots && ct > shots[0]! - 0.45 && ct < shots[shots.length - 1]! + 0.3 && sl.i < 0;
      if (shots) { const si = nearestHit(ct, shots, 0, 0.05); if (si.i >= 0 && si.i !== lastShot) { lastShot = si.i; recoil = 1; flash = 1; } } else lastShot = -1;
      recoil = Math.max(0, recoil - dt * 6); flash = Math.max(0, flash - dt * 9);
      walk(r, m, e.anim * 8, dt, b ? (a === 7 && ct < 1.5 ? 1.3 : sl.i >= 0 || a === 8 || a === 6 ? 1 : 0.5) : 0.25);
      const idle = Math.sin(r.st.t * 1.8) * 0.05, swg = Math.sin(r.st.ph) * Math.min(1, r.st.m);
      // kuda-kuda: katana terangkat serong di depan (seigan), pistol rendah di pinggul kiri
      let rx = -0.95 + idle + swg * 0.15, rz = 0.12, lx = -0.25 - swg * 0.45, lz = -0.18, tw = -0.15 - swg * 0.1, lean = 0.05, k = 9;
      if (b) {
        k = sl.i >= 0 ? 34 : 20;
        if (sl.i >= 0) {
          const dir = sl.i % 2 ? -1 : 1, l = sl.l, w = l < -0.08 ? sm((l + 0.4) / 0.32) : l < 0 ? 1 - sm((l + 0.08) / 0.08) : 0, f = l < -0.08 ? 0 : l < 0 ? sm((l + 0.08) / 0.08) : l < 0.1 ? 1 : 1 - sm((l - 0.1) / 0.25);
          if (dir > 0) { rx = -0.95 - 1.35 * w + 0.15 * f; rz = 0.12 + 0.85 * w - 1.25 * f; tw = 0.75 * w - 0.85 * f; }
          else { rx = -0.95 - 0.7 * w - 0.05 * f; rz = 0.12 - 1.05 * w + 1.15 * f; tw = -0.6 * w + 0.8 * f; }
          lx = -0.5 - 0.3 * w; lz = -0.25; lean = 0.1 + 0.25 * f;
          if (a === 7 && sl.i === 1 || a === 10) { rx = -1.3; rz = 1.2; tw = 0; }
        } else if (aiming) {
          // bidikan satu tangan: lengan kiri lurus ke depan, bahu kiri maju, katana ditarik ke belakang
          lx = -1.55 - recoil * 0.45; lz = -0.05; rx = -0.6; rz = 0.35; tw = 0.45; lean = -0.05 - recoil * 0.12;
        } else if (a === 1) { rx = -1.45; rz = 0.7; lx = -0.5; lz = -0.25; tw = -0.2; lean = 0.05; }
        else if (a === 7) { const c2 = sm(ct / 0.4); rx = -0.45 * c2 - 0.5; rz = -0.85 * c2; lx = -0.55; lz = 0.2; tw = -0.35 * c2; lean = 0.3 * c2; }
        else if (a === 5) { lx = -2.95; lz = -0.15; rx = -0.8; tw = 0.1; lean = -0.15; }
        else if (a === 12) { const u = (ct % 1.2) / 1.2; lx = -2.6 + 2.0 * sm(u * 2); lz = -0.3; rx = -0.8; tw = 0.3; }
        else if (a === 14 || a === 16) { rx = -2.95 + Math.sin(ct * 5) * 0.06; rz = 0.15; lx = -0.6; lz = -0.4; lean = -0.15; }
        else if (a === 17) { const u = sm((ct - 0.7) / 0.4); rx = -2.8 + 2.6 * u; lx = -2.6 + 2.3 * u; rz = 0.1; lz = -0.1; lean = -0.1 + 0.6 * u; }
        else if (a === 8) { const u = sm((ct - 1.0) / 0.35); rx = -2.7 + 2.8 * u; lx = -2.5 + 2.6 * u; rz = 0.05; lz = -0.05; lean = -0.15 + 0.65 * u; }
        else if (a === 3 || a === 11) { rx = -1.15; rz = -0.75; lx = -1.15; lz = 0.75; tw = 0; lean = -0.08; } // menyilangkan tangan memerintah senapan hantu
        else if (a === 2 || a === 4) { lx = -1.2; rx = -0.7; tw = 0.3; }
      }
      arms(r, dt, rx, rz, lx, lz, k);
      r.st.tw = ease(r.st.tw, tw, b ? 18 : 6, dt); r.torso.rotation.y = r.st.tw;
      r.st.lean = ease(r.st.lean, lean, b ? 16 : 5, dt);
      r.head.rotation.y = ease(r.head.rotation.y, -r.st.tw * 0.7 + Math.sin(r.st.t * 0.5) * 0.08, 7, dt);
      r.head.rotation.x = ease(r.head.rotation.x, -r.st.lean * 0.3, 8, dt);
      // putaran badan penuh saat Badai Tanegashima / Pusaran Api
      r.lift.rotation.y = b && a === 10 ? -sm((ct - 0.5) / 0.3) * TAU : 0;
      (muzzle.material as THREE.SpriteMaterial).opacity = flash; muzzle.scale.setScalar(0.5 + flash * 0.9);
      (bladeFire.material as THREE.SpriteMaterial).opacity = (b ? 0.55 : 0.2) + Math.sin(t * 13) * 0.08 + (sl.i >= 0 ? 0.3 : 0);
      bladeFire.scale.set(0.5, 1.4 + Math.sin(t * 17) * 0.15, 1);
      // Fase 3: katana → odachi (tumbuh dari genggaman dalam 0.6 dtk)
      odT = ease(odT, e.phase >= 3 ? 1 : 0, 4, dt);
      blade.visible = odT < 0.5; odachi.visible = odT >= 0.02;
      odachi.scale.set(1, 1, Math.max(0.05, odT));
      odaFire.forEach((f, i) => { f.material.opacity = (0.35 + (b ? 0.35 : 0) + (sl.i >= 0 ? 0.3 : 0) + Math.sin(t * 12 + i * 1.7) * 0.12) * odT; f.scale.set(0.55, 1.1 + Math.sin(t * 15 + i) * 0.25, 1); });
      am.opacity = b ? (a === 8 ? 0.6 : 0.3) + Math.sin(t * 7) * 0.07 : 0.12;
      cape.rotation.x = ease(cape.rotation.x, 0.06 + m * 0.35 + Math.sin(t * 1.6) * 0.04 + (b ? 0.12 : 0) + Math.abs(r.st.tw) * 0.15, 6, dt);
      cape.rotation.z = Math.sin(t * 1.1) * 0.03 - r.st.tw * 0.12;
      demon.forEach((s, i) => { s.material.opacity = (b ? 0.75 : 0.35) + Math.sin(t * 9 + i) * 0.15; s.position.y = 0.55 + (i % 2) * 0.12 + Math.sin(t * 3 + i) * 0.04; s.scale.setScalar(0.45 + Math.sin(t * 11 + i * 2) * 0.08 + (b ? 0.2 : 0)); });
    },
  };
}
// REVISI: model Enkidu dipindah ke enkiduModel.ts (dibangun ulang dengan tubuh anime bersendi seperti Gilgamesh).
export { enkiduHD } from "./enkiduModel";