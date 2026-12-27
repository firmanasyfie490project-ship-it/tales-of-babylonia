// REVISI v78 — TIGA FASILITAS BARU URUK DI KAVLING LAPIS 3 (HD, tata letak = tabrakan dari urukWorld.ts)
//  · LUMBUNG & GUDANG DISTRIBUSI (kavling "lumbung", antara kanal timur & gerbang samping kanan): 4 lumbung bundar
//    berkubah, gudang distribusi panjang berdermaga muat, loket jatah & upah warga beratap kain (antrean warga), bal wol,
//    karung gandum, rak guci, palung kuda. 3 KERETA KUDA pengantar bergiliran (lumbung → Kedai Bir / Bengkel / Pasar Gerbang)
//  · KEDAI BIR NINKASI (kavling "kedai-malam", di antara Pasar Gerbang & lumbung): rumah seduh, aula kedai, meja bar,
//    panggung penari beratap kain dengan 3 PENARI berpakaian tari tertutup, 2 pemusik, 10 meja bundar penuh warga
//  · KAWASAN BENGKEL KERAJINAN (kavling "pandai-besi", di sebelah lumbung): 3 bengkel bersekat — tembikar, tenun &
//    celup kain, pandai logam — masing-masing bergerbang & berpapan nama sendiri
//  KELANCARAN: semua benda statis digabung per material (beberapa draw call per fasilitas), NPC & kereta hanya
//  diperbarui bila pemain dekat (jauh → disembunyikan), penari & kereta 30 fps dekat / 10 fps sedang.
import * as THREE from "three";
import { cone, cyl, sph, type V3 } from "./builders";
import * as W from "../urukWorld";
import { civicView } from "../urukCivic";
import { buildStaff, type StaffGroup, type StaffSpec } from "./urukGovStaff";
import { PBRKit } from "./urukPBR";
import { facSign, facStaff, facYaw, frameWriter, wallTorch, type FrameWriter } from "./facKit";
import { DANCER_STYLES, dancerRig, type DancerRig } from "./urukDancer";
import { merge, put } from "./oasisKit";

const { CY, CITY_ROT } = W;
const PI = Math.PI,
  TAU = PI * 2;
const WOOD = 0x7a5432,
  WOOD2 = 0x5e3e22,
  LOG = 0x8a6a44,
  MUD = 0xd2b48a,
  MUD2 = 0xb89870,
  STONE = 0xa89a82,
  GOLD = 0xe0b048,
  LAPIS = 0x2a5aa0,
  RED = 0x9a2a22,
  STRAW = 0xd8b868,
  CLAY = 0xb0703e,
  WOOL = 0xece2cc,
  SACK = 0xd6c094;
const y0 = CY + 0.02;

interface Ctx {
  F: W.Facility;
  B: FrameWriter;
  BB: FrameWriter;
  fires: V3[];
  extra: THREE.Object3D[];
}
function ctx(
  F: W.Facility,
  L: THREE.BufferGeometry[],
  LB: THREE.BufferGeometry[],
  kit: PBRKit,
  fires: V3[],
  extra: THREE.Object3D[],
): Ctx {
  const at = (u: number, t: number) => W.toWorld(...W.facPoint(F, u, t));
  return {
    F,
    B: frameWriter(L, at, CITY_ROT - F.a, kit),
    BB: frameWriter(LB, at, CITY_ROT - F.a),
    fires,
    extra,
  };
}
/** pagar keliling bata lumpur (kaki batu, pita warna, mahkota bergerigi) + tiang gerbang berobor + gapura berpapan nama */
function walls(
  C: Ctx,
  band: number,
  gates: { t: number; w: number; name: string; sub: string; bg: [string, string] }[],
) {
  const { B, BB, F } = C;
  for (const b of F.solids) {
    const wt = b.ht * 2,
      du = b.hu * 2;
    if (b.kind === "gwall" || b.kind === "twall" || b.kind === "kwall" || b.kind === "kdiv") {
      BB.box(b.u, b.t, CY + b.h / 2, wt, b.h, du, MUD);
      BB.box(b.u, b.t, CY + 0.3, wt + 0.12, 0.6, du + 0.12, STONE);
      B.box(b.u, b.t, CY + b.h - 0.35, wt + 0.04, 0.22, du + 0.04, band);
      B.box(b.u, b.t, CY + b.h + 0.06, wt + 0.16, 0.12, du + 0.16, 0xe8d8b4);
      // gerigi mahkota tembok
      const alongT = b.ht > b.hu,
        len = alongT ? wt : du;
      for (let a = -len / 2 + 0.5; a < len / 2 - 0.3; a += 1.4)
        B.box(
          alongT ? b.u : b.u + a,
          alongT ? b.t + a : b.t,
          CY + b.h + 0.3,
          alongT ? 0.6 : 0.5,
          0.36,
          alongT ? 0.5 : 0.6,
          0xe0ceaa,
        );
    } else if (b.kind === "gpost") {
      BB.box(b.u, b.t, CY + b.h / 2, wt, b.h, du, MUD2);
      B.box(b.u, b.t, CY + 0.35, wt + 0.14, 0.7, du + 0.14, STONE);
      B.box(b.u, b.t, CY + b.h - 0.5, wt + 0.06, 0.3, du + 0.06, LAPIS);
      for (let k = 0; k < 5; k++)
        B.geo(sph(0.07, 8, 6), b.u - b.hu - 0.02, b.t - 0.3 + k * 0.15, CY + b.h - 0.5, GOLD);
      B.box(b.u, b.t, CY + b.h + 0.1, wt + 0.3, 0.2, du + 0.3, GOLD);
      B.geo(cyl(0.34, 0.2, 0.36, 12), b.u, b.t, CY + b.h + 0.38, 0x8a6a3a);
      C.fires.push(B.Q(b.u, b.t, CY + b.h + 0.66));
    }
  }
  // gapura: balok lintang cedar + papan nama bertulisan menghadap jalan lingkar luar
  for (const g of gates) {
    const hy = CY + 4.5;
    B.pbox("cedar", -15.3, g.t, hy, g.w * 2 + 2.2, 0.5, 0.8, 0x9a6a3a);
    B.box(-15.3, g.t, hy + 0.32, g.w * 2 + 2.6, 0.14, 1.0, GOLD);
    facSign(
      F,
      C.extra,
      -15.74,
      g.t,
      hy + 0.95,
      Math.min(8, g.w * 2 + 0.6),
      1.25,
      g.name,
      g.sub,
      g.bg,
    );
  }
}
/** jalan masuk berpaving dari tepi jalan lingkar luar ke gerbang (u −15.5 … −21.6) */
function approach(C: Ctx, t: number, w: number) {
  C.B.pbox("pave", -18.6, t, CY + 0.0225, w, 0.045, 6.2, 0xe6d6b8);
  for (const e of [-1, 1])
    C.B.box(-18.6, t + e * (w / 2 - 0.12), CY + 0.05, 0.24, 0.04, 6.2, 0xd8c8a4);
}
const solid = (F: W.Facility, kind: string) => F.solids.filter((b) => b.kind === kind);

// =========================================================================================== LUMBUNG & GUDANG
function buildGranary(C: Ctx) {
  const { B, BB, F } = C;
  // halaman tanah padat + jalur kereta berpaving (gerbang → lajur datang & berangkat → petak muat sepanjang dermaga)
  B.box(0, 0, CY + 0.005, 72.4, 0.03, 30.8, 0xae9068);
  const Y = W.CART_YARD;
  B.pbox("pave", -12.4, 0, CY + 0.0225, 11, 0.045, 6.4, 0xd8c8a8);
  B.pbox("pave", (Y.arrive + Y.park) / 2 - 0.4, 17, CY + 0.0225, 34, 0.045, 11, 0xd8c8a8);
  // jejak roda di paving
  for (const t of [Y.gateOut, Y.gateIn])
    for (const e of [-0.8, 0.8]) B.box(-12.4, t + e, CY + 0.047, 0.12, 0.006, 11, 0x9a8a6a);
  approach(C, 0, 11);
  walls(C, 0x6a7a3a, [
    {
      t: 0,
      w: 5.5,
      name: "LUMBUNG URUK",
      sub: "gandum · jelai · wol · jatah warga",
      bg: ["#5e7a2e", "#34481a"],
    },
  ]);
  // ---- 4 LUMBUNG BUNDAR BERKUBAH
  for (const [u, t] of W.GRANARY_SILOS) {
    const R = W.SILO_R;
    BB.geo(cyl(R, R * 1.05, 6.6, 30), u, t, CY + 3.3, MUD);
    B.geo(cyl(R * 1.07, R * 1.08, 0.6, 30), u, t, CY + 0.3, STONE);
    B.geo(new THREE.TorusGeometry(R * 1.005, 0.08, 5, 36).rotateX(PI / 2), u, t, CY + 6.45, LAPIS);
    B.geo(new THREE.TorusGeometry(R * 1.01, 0.05, 5, 36).rotateX(PI / 2), u, t, CY + 6.2, GOLD);
    const dome = new THREE.SphereGeometry(R * 1.03, 30, 12, 0, TAU, 0, PI / 2);
    dome.scale(1, 0.85, 1);
    BB.geo(dome, u, t, CY + 6.6, 0xd8bc90);
    B.geo(cyl(0.34, 0.5, 0.5, 12), u, t, CY + 9.55, MUD2);
    B.geo(cone(0.42, 0.5, 12), u, t, CY + 10.05, GOLD);
    // pintu kayu menghadap halaman (−u) & lubang isi di kubah
    B.box(u - R - 0.02, t, y0 + 1.05, 1.1, 2.1, 0.1, 0x3a2414);
    B.box(u - R - 0.06, t, y0 + 2.2, 1.5, 0.2, 0.14, WOOD);
    for (const e of [-1, 1]) B.box(u - R - 0.06, t + e * 0.62, y0 + 1.05, 0.14, 2.1, 0.14, WOOD);
    B.box(u - R * 0.55, t, CY + 8.6, 0.9, 0.7, 0.12, 0x3a2414, -0.6);
    // tangga kayu di sisi lumbung menuju lubang isi
    for (const e of [-1, 1])
      B.box(u - R - 0.28, t + e * 0.32 + 1.5, CY + 3.4, 0.08, 6.8, 0.08, LOG, -0.12);
    for (let k = 0; k < 13; k++)
      B.box(u - R - 0.28 - k * 0.012, t + 1.5, CY + 0.5 + k * 0.5, 0.64, 0.05, 0.06, WOOD2);
    // tumpahan gandum di kaki pintu
    B.geo(
      new THREE.SphereGeometry(0.6, 12, 6, 0, TAU, 0, PI / 2),
      u - R - 0.8,
      t + 0.3,
      CY,
      0xe0c070,
    );
  }
  // ---- GUDANG DISTRIBUSI berdermaga muat
  for (const b of solid(F, "depot")) {
    const wt = b.ht * 2,
      du = b.hu * 2,
      fu = b.u - b.hu - 0.03;
    BB.box(b.u, b.t, CY + b.h / 2, wt, b.h, du, MUD);
    B.box(b.u, b.t, CY + 0.4, wt + 0.1, 0.8, du + 0.1, STONE);
    B.box(b.u, b.t, CY + b.h - 0.55, wt + 0.05, 0.36, du + 0.05, 0x6a7a3a);
    B.box(b.u, b.t, CY + b.h + 0.12, wt + 0.7, 0.24, du + 0.7, WOOD2);
    for (let a = -b.ht + 0.7; a < b.ht; a += 1.4)
      B.geo(cyl(0.11, 0.11, 0.7, 6), b.u - b.hu - 0.3, b.t + a, CY + b.h - 0.12, LOG, PI / 2);
    for (let a = -b.ht + 0.6; a < b.ht - 0.4; a += 1.3)
      B.box(b.u - b.hu, b.t + a, CY + b.h + 0.45, 0.7, 0.42, 0.5, 0xe0ceaa);
    // 3 pintu muat lebar tepat di depan petak muat kereta + kanopi kayu di atas dermaga
    for (const bay of W.CART_BAYS) {
      B.box(fu, bay, CY + 0.9 + 1.7, 3.2, 3.4, 0.06, 0x24160c);
      B.box(fu - 0.05, bay, CY + 0.9 + 3.55, 3.8, 0.3, 0.16, WOOD);
      for (const e of [-1, 1])
        B.box(fu - 0.05, bay + e * 1.75, CY + 0.9 + 1.7, 0.2, 3.4, 0.16, WOOD);
      // sebagian karung terlihat di balik pintu
      for (let k = 0; k < 4; k++)
        B.geo(sph(0.36, 10, 8), fu + 0.6, bay - 1 + k * 0.66, CY + 1.2, SACK);
    }
    B.box(b.u - b.hu - 1.25, b.t, CY + 4.95, wt - 1, 0.1, 2.6, 0xc8b088, 0, 0);
    for (let a = -b.ht + 1; a < b.ht; a += 3.1)
      B.box(b.u - b.hu - 1.2, b.t + a, CY + 4.75, 0.12, 0.12, 2.5, WOOD2, -0.25);
    facSign(
      F,
      C.extra,
      fu - 0.12,
      b.t,
      CY + 5.7,
      7.6,
      1.0,
      "GUDANG DISTRIBUSI",
      "upah & jatah warga",
      ["#6a7a3a", "#3a4a1e"],
    );
    wallTorch(B, C.fires, fu, W.CART_BAYS[0]! - 2.6, CY + 3.6);
    wallTorch(B, C.fires, fu, W.CART_BAYS[2]! + 2.6, CY + 3.6);
  }
  for (const b of solid(F, "dock")) {
    B.pbox("pave", b.u, b.t, CY + b.h / 2, b.ht * 2, b.h, b.hu * 2, 0xc8b898);
    B.box(b.u - b.hu - 0.05, b.t, CY + b.h - 0.08, b.ht * 2, 0.16, 0.14, WOOD);
    // karung & keranjang siap muat di atas dermaga
    for (const bay of W.CART_BAYS)
      for (let k = 0; k < 5; k++)
        B.geo(
          sph(0.34, 10, 8),
          b.u + 0.35 - (k % 2) * 0.55,
          bay + 2.2 + (k >> 1) * 0.6,
          CY + b.h + 0.28,
          SACK,
          0,
          0,
        );
  }
  // ---- LOKET JATAH & UPAH beratap kain bergaris
  for (const b of solid(F, "counter")) {
    B.pbox("cedar", b.u, b.t, CY + b.h - 0.05, b.ht * 2 + 0.2, 0.1, b.hu * 2 + 0.3, 0xb07a4a);
    BB.box(b.u, b.t, CY + (b.h - 0.1) / 2, b.ht * 2, b.h - 0.1, b.hu * 2, MUD2);
    B.box(b.u - b.hu - 0.01, b.t, CY + 0.75, b.ht * 2, 0.12, 0.03, LAPIS);
    // timbangan perunggu, keranjang gandum, lempeng tanah liat & cap silinder
    for (const tt of [-24.5, -19.5, -14.5]) {
      B.geo(cyl(0.035, 0.04, 0.6, 6), b.u, tt, CY + b.h + 0.3, 0xb07a3a);
      B.box(b.u, tt, CY + b.h + 0.58, 0.9, 0.04, 0.05, 0xb07a3a);
      for (const e of [-1, 1])
        B.geo(cyl(0.16, 0.12, 0.05, 12), b.u, tt + e * 0.42, CY + b.h + 0.36, 0xc8924a);
      B.geo(cyl(0.3, 0.22, 0.34, 14), b.u + 0.1, tt + 1.4, CY + b.h + 0.17, 0xa8783a);
      B.geo(
        new THREE.SphereGeometry(0.28, 12, 6, 0, TAU, 0, PI / 2),
        b.u + 0.1,
        tt + 1.4,
        CY + b.h + 0.3,
        0xe0c070,
      );
      B.box(b.u + 0.2, tt - 1.3, CY + b.h + 0.03, 0.36, 0.05, 0.26, 0xc89a6a);
    }
  }
  for (const b of solid(F, "cpost")) {
    B.geo(cyl(0.13, 0.16, b.h, 8), b.u, b.t, CY + b.h / 2, LOG);
    B.geo(sph(0.17, 8, 6), b.u, b.t, CY + b.h, GOLD);
  }
  {
    // kain kanopi (u −10.4 … −3.2, t −28 … −11), garis merah-krem
    let i = 0;
    for (let t = -28; t < -11; t += 1.0625, i++)
      B.box(
        -6.8,
        t + 0.53,
        CY + 3.62 - Math.sin(((t + 28) / 17) * PI) * 0.12,
        1.07,
        0.05,
        7.4,
        i & 1 ? 0xf0e2c4 : 0xa8302a,
      );
    for (const e of [-1, 1]) B.box(-6.8 + e * 3.7, -19.5, CY + 3.45, 17, 0.32, 0.05, GOLD);
  }
  // ---- BAL WOL, KARUNG, RAK GUCI, PALUNG KUDA
  for (const b of solid(F, "wool"))
    for (let k = 0; k < 16; k++) {
      const lu = k % 2,
        lt = (k >> 1) % 4,
        ly = k >> 3,
        u = b.u - b.hu + 0.65 + lu * 1.3,
        t = b.t - b.ht + 0.85 + lt * 1.62;
      B.box(u, t, CY + 0.42 + ly * 0.85, 1.5, 0.82, 1.2, ly ? 0xf4ecd8 : WOOL);
      for (const e of [-0.4, 0.4])
        B.box(u, t + e, CY + 0.42 + ly * 0.85, 0.06, 0.84, 1.22, 0x8a6a3a);
    }
  for (const b of solid(F, "sacks"))
    for (let k = 0; k < 22; k++) {
      const row = k % 6,
        col = Math.floor(k / 6) % 2,
        ly = k >= 12 ? 1 : 0,
        u = b.u - b.hu + 0.5 + col * 0.75 + ly * 0.35,
        t = b.t - b.ht + 0.55 + row * 0.9 + ly * 0.4;
      if (Math.abs(t - b.t) > b.ht - 0.3) continue;
      B.geo(sph(0.42, 12, 8), u, t, CY + 0.32 + ly * 0.55, k % 3 ? SACK : 0xc8b07c, 0, 0);
      B.geo(
        new THREE.TorusGeometry(0.1, 0.03, 4, 8).rotateX(PI / 2),
        u,
        t,
        CY + 0.68 + ly * 0.55,
        0x8a6a3a,
      );
    }
  for (const b of solid(F, "jars")) {
    for (const hy of [0.05, 0.75, 1.45])
      B.pbox("cedar", b.u, b.t, CY + hy, b.ht * 2, 0.08, b.hu * 2, 0x9a6a3a);
    for (let k = 0; k < 8; k++)
      for (const hy of [0.1, 0.8]) {
        B.geo(
          cyl(0.2, 0.15, 0.48, 12),
          b.u - 0.8 + (k % 4) * 0.5,
          b.t - 1.6 + Math.floor(k / 4) * 3.2 + (k % 2) * 0.3,
          CY + hy + 0.28,
          CLAY,
        );
      }
  }
  for (const b of solid(F, "trough")) {
    B.pbox("cedar", b.u, b.t, CY + b.h / 2, b.ht * 2, b.h, b.hu * 2, 0x8a5a32);
    B.box(b.u, b.t, CY + b.h - 0.04, b.ht * 2 - 0.2, 0.02, b.hu * 2 - 0.2, 0x4a7aa0);
    B.geo(new THREE.SphereGeometry(0.9, 12, 6, 0, TAU, 0, PI / 2), b.u - 0.2, b.t + 3.6, CY, STRAW);
  }
}
export function granaryStaff(F: W.Facility) {
  const day: StaffSpec[] = [],
    always: StaffSpec[] = [];
  // pengawal gerbang lumbung (siang & malam)
  for (const sd of [-1, 1])
    facStaff(F, always, -14.1, sd * 5.0, y0, -1, 0, "guard", false, "spear");
  // juru gudang & juru tulis di balik loket, antrean warga di depan loket
  facStaff(F, day, -6.8, -24.5, y0, -1, 0, "steward", false, "count");
  facStaff(F, day, -6.8, -19.5, y0, -1, 0, "scribe", false, "write");
  facStaff(F, day, -6.8, -14.5, y0, -1, 0, "steward", false, "gesture");
  const Q: [number, number, "citizen" | "citizenF", StaffSpec["act"]][] = [
    [-9.6, -24.5, "citizenF", "listen"],
    [-10.7, -24.3, "citizen", "idle"],
    [-11.8, -24.6, "citizenF", "idle"],
    [-9.6, -18.8, "citizen", "hold"],
    [-10.7, -18.6, "citizenF", "idle"],
    [-11.8, -18.9, "citizen", "idle"],
    [-12.9, -18.7, "citizen", "idle"],
    [-9.6, -14.5, "citizenF", "point"],
    [-10.7, -14.3, "citizen", "listen"],
  ];
  for (const [u, t, k, a] of Q) facStaff(F, day, u, t, y0, 1, 0, k, false, a);
  // kuli angkut memanggul karung di dermaga & dekat lumbung
  const dockY = CY + 0.9 + 0.02;
  facStaff(F, day, 1.6, W.CART_BAYS[0]! + 3.6, dockY, 0, -1, "porter", false, "carry");
  facStaff(F, day, 2.2, W.CART_BAYS[1]! - 2.6, dockY, -1, 0, "porter", false, "carry");
  facStaff(F, day, 1.4, W.CART_BAYS[2]! + 3.2, dockY, 0, 1, "porter", false, "carry");
  facStaff(F, day, 5.6, -20.2, y0, 0, 1, "porter", false, "carry");
  facStaff(F, day, 5.4, -12, y0, -1, 0, "steward", false, "point");
  return { day, always };
}

// =========================================================================================== KEDAI BIR
function table(B: FrameWriter, u: number, t: number) {
  B.geo(cyl(0.88, 0.9, 0.08, 22), u, t, CY + 0.76, 0xa8703e);
  B.geo(new THREE.TorusGeometry(0.88, 0.035, 5, 22).rotateX(PI / 2), u, t, CY + 0.76, 0x7a4a24);
  B.geo(cyl(0.16, 0.26, 0.72, 10), u, t, CY + 0.36, WOOD2);
  // 4 bangku bundar
  for (let k = 0; k < 4; k++) {
    const a = PI / 4 + (k * PI) / 2,
      su = u + Math.cos(a) * 1.22,
      st = t + Math.sin(a) * 1.22;
    B.geo(cyl(0.24, 0.2, 0.42, 12), su, st, CY + 0.21, WOOD);
    B.geo(cyl(0.26, 0.26, 0.05, 12), su, st, CY + 0.44, 0x9a2a2a);
  }
  // kendi bir besar bersedotan buluh, mangkuk kurma & roti
  B.geo(cyl(0.16, 0.22, 0.42, 14), u, t, CY + 1.01, CLAY);
  B.geo(cyl(0.11, 0.16, 0.08, 14), u, t, CY + 1.26, 0x9a5a30);
  for (let k = 0; k < 3; k++)
    B.geo(
      cyl(0.006, 0.006, 0.9, 4),
      u + (k - 1) * 0.04,
      t,
      CY + 1.5,
      0xd8c088,
      0.35 * (k - 1),
      0.3,
    );
  B.geo(
    new THREE.SphereGeometry(0.18, 12, 6, 0, TAU, PI / 2, PI / 2),
    u + 0.45,
    t - 0.3,
    CY + 0.98,
    0xc8a070,
  );
  for (let k = 0; k < 5; k++)
    B.geo(
      sph(0.04, 6, 4),
      u + 0.45 + Math.cos(k) * 0.08,
      t - 0.3 + Math.sin(k) * 0.08,
      CY + 0.86,
      0x5a2a1a,
    );
  B.geo(cyl(0.16, 0.16, 0.05, 12), u - 0.4, t + 0.38, CY + 0.83, 0xd8a860);
}
function buildTavern(C: Ctx) {
  const { B, BB, F } = C;
  B.pbox("pave", 0, 0, CY + 0.005, 60.4, 0.03, 30.8, 0xe2cca4);
  B.pbox("pave", -6, 0, CY + 0.0225, 9, 0.045, 18.6, 0xf0dcb4);
  approach(C, 0, 9);
  walls(C, 0x9a2a2a, [
    {
      t: 0,
      w: 4.5,
      name: "KEDAI BIR NINKASI",
      sub: "bir jelai · musik · tari",
      bg: ["#a8302a", "#5e1812"],
    },
  ]);
  // RUMAH SEDUH & AULA KEDAI
  for (const kind of ["brew", "thall"] as const)
    for (const b of solid(F, kind)) {
      const wt = b.ht * 2,
        du = b.hu * 2,
        fu = b.u - b.hu - 0.03;
      BB.box(b.u, b.t, CY + b.h / 2, wt, b.h, du, kind === "brew" ? MUD2 : MUD);
      B.box(b.u, b.t, CY + 0.4, wt + 0.1, 0.8, du + 0.1, STONE);
      B.box(b.u, b.t, CY + b.h - 0.6, wt + 0.05, 0.34, du + 0.05, kind === "brew" ? 0x7a5a2a : RED);
      B.box(b.u, b.t, CY + b.h + 0.12, wt + 0.8, 0.24, du + 0.8, WOOD2);
      for (let a = -b.ht + 0.6; a < b.ht - 0.4; a += 1.3)
        B.box(b.u - b.hu, b.t + a, CY + b.h + 0.45, 0.7, 0.42, 0.5, 0xe0ceaa);
      const doors = kind === "brew" ? [-4, 4] : [-5, 0, 5];
      for (const d of doors) {
        B.box(fu, b.t + d, y0 + 1.25, 1.7, 2.5, 0.06, 0x24160c);
        B.box(fu - 0.05, b.t + d, y0 + 2.6, 2.2, 0.24, 0.14, WOOD);
        for (const e of [-1, 1])
          B.box(fu - 0.05, b.t + d + e * 0.95, y0 + 1.25, 0.18, 2.5, 0.14, WOOD);
      }
      if (kind === "thall") {
        // lantai atas: jendela berkisi & balkon kayu menghadap halaman, deret lentera
        for (let a = -b.ht + 1.6; a < b.ht - 1; a += 2.4) {
          B.box(fu, b.t + a, CY + 4.6, 1.0, 1.2, 0.06, 0x2a1a10);
          for (let k = -1; k <= 1; k++)
            B.box(fu - 0.04, b.t + a + k * 0.3, CY + 4.6, 0.05, 1.2, 0.05, WOOD);
        }
        B.pbox("cedar", fu - 0.75, b.t, CY + 3.5, wt - 1, 0.14, 1.5, 0x9a6a3a);
        for (let a = -b.ht + 0.9; a < b.ht - 0.5; a += 0.5)
          B.box(fu - 1.45, b.t + a, CY + 4.0, 0.06, 0.9, 0.06, WOOD2);
        B.box(fu - 1.45, b.t, CY + 4.45, wt - 1, 0.08, 0.1, WOOD);
        for (let a = -b.ht + 1; a < b.ht; a += 2.9)
          B.geo(cyl(0.09, 0.09, 3.5, 8), fu - 1.4, b.t + a, CY + 1.75, LOG);
        facSign(F, C.extra, fu - 0.1, b.t, CY + 5.9, 6.4, 0.9, "AULA KEDAI", "Ninkasi · dewi bir", [
          "#a8302a",
          "#5e1812",
        ]);
      } else {
        // cerobong tungku seduh
        for (const d of [-6, 6]) {
          BB.box(b.u + 1.5, b.t + d, CY + b.h + 1.2, 1.1, 2.4, 1.1, MUD2);
          B.box(b.u + 1.5, b.t + d, CY + b.h + 2.45, 1.3, 0.14, 1.3, STONE);
        }
        facSign(
          F,
          C.extra,
          fu - 0.1,
          b.t,
          CY + 5.5,
          6.4,
          0.9,
          "RUMAH SEDUH BIR",
          "jelai · kurma · madu",
          ["#7a5a2a", "#3e2a12"],
        );
      }
      for (const d of doors) wallTorch(B, C.fires, fu, b.t + d + 1.5, CY + 2.6);
    }
  // PANGGUNG PENARI beratap kain, tirai belakang merah berbordir emas, tangga depan
  const S = W.TAVERN_STAGE;
  B.pbox("cedar", (S.u0 + S.u1) / 2, 0, CY + S.h / 2, S.t * 2, S.h, S.u1 - S.u0, 0xa8703e);
  B.box(S.u0 - 0.03, 0, CY + S.h - 0.07, S.t * 2 + 0.02, 0.14, 0.06, GOLD);
  for (let a = -S.t + 0.5; a < S.t; a += 1.0)
    B.box(S.u0 - 0.04, a, CY + 0.25, 0.42, 0.18, 0.04, a % 2 ? LAPIS : RED);
  for (const b of solid(F, "drape")) {
    B.box(b.u, b.t, CY + 0.6 + 2.0, b.ht * 2, 4.0, 0.12, 0x8a1a22);
    for (let a = -b.ht + 0.4; a < b.ht; a += 0.8)
      B.box(b.u - 0.08, b.t + a, CY + 2.6, 0.1, 4.0, 0.08, 0x6a1018);
    for (let a = -b.ht + 0.8; a < b.ht; a += 1.6)
      B.geo(sph(0.12, 8, 6), b.u - 0.12, b.t + a, CY + 3.8, GOLD);
    B.box(b.u - 0.1, b.t, CY + 4.55, b.ht * 2, 0.2, 0.14, GOLD);
    B.pbox("cedar", b.u, b.t, CY + 0.3, b.ht * 2, 0.6, b.hu * 2, 0x7a4a24);
  }
  for (const b of solid(F, "spost")) {
    B.geo(cyl(0.16, 0.2, b.h, 10), b.u, b.t, CY + b.h / 2, 0x9a6a3a);
    B.geo(new THREE.TorusGeometry(0.19, 0.04, 5, 12).rotateX(PI / 2), b.u, b.t, CY + 1.0, GOLD);
    B.geo(cyl(0.3, 0.18, 0.3, 12), b.u, b.t, CY + b.h + 0.15, 0x8a6a3a);
    C.fires.push(B.Q(b.u, b.t, CY + b.h + 0.42));
  }
  {
    // atap kain panggung bergaris (miring ke depan) + rumbai
    let i = 0;
    for (let t = -S.t; t < S.t - 0.01; t += 1, i++)
      B.box(
        (S.u0 + 14.8) / 2,
        t + 0.5,
        CY + 4.85,
        1.0,
        0.05,
        14.8 - S.u0 + 0.4,
        i & 1 ? 0xf0dcb0 : 0xb0303a,
        0.06,
      );
    for (let t = -S.t; t <= S.t; t += 0.35) B.box(S.u0 - 0.2, t, CY + 4.68, 0.05, 0.32, 0.03, GOLD);
  }
  // tangga panggung di kedua sisi depan
  for (const e of [-1, 1])
    for (let k = 0; k < 2; k++)
      B.pbox(
        "cedar",
        S.u0 - 0.25 - k * 0.3,
        e * (S.t - 1.2),
        CY + 0.12 + k * 0.0,
        1.4,
        0.24,
        0.3,
        0x9a6a3a,
      );
  // bangku pemusik di panggung
  for (const sd of [-1, 1]) {
    B.geo(cyl(0.24, 0.2, 0.42, 12), 11.6, sd * 5.4, CY + S.h + 0.21, WOOD);
    B.geo(cyl(0.26, 0.26, 0.05, 12), 11.6, sd * 5.4, CY + S.h + 0.44, 0x2a5aa0);
  }
  // MEJA BAR & RAK GUCI BIR
  for (const b of solid(F, "bar")) {
    B.pbox("cedar", b.u, b.t, CY + b.h - 0.06, b.ht * 2 + 0.3, 0.12, b.hu * 2 + 0.3, 0x9a5a2a);
    BB.box(b.u, b.t, CY + (b.h - 0.12) / 2, b.ht * 2, b.h - 0.12, b.hu * 2, MUD2);
    B.box(b.u - b.hu - 0.01, b.t, CY + 0.7, b.ht * 2, 0.14, 0.03, RED);
    for (let a = -b.ht + 0.8; a < b.ht; a += 1.6) {
      B.geo(cyl(0.12, 0.15, 0.3, 12), b.u + 0.2, b.t + a, CY + b.h + 0.15, CLAY);
      B.geo(cyl(0.06, 0.05, 0.14, 10), b.u - 0.25, b.t + a + 0.5, CY + b.h + 0.07, 0xc88a52);
    }
  }
  for (const b of solid(F, "jarshelf")) {
    for (const hy of [0.05, 0.75, 1.45])
      B.pbox("cedar", b.u, b.t, CY + hy, b.ht * 2, 0.08, b.hu * 2, 0x8a5a2a);
    for (let a = -b.ht + 0.5; a < b.ht; a += 0.65)
      for (const hy of [0.1, 0.8, 1.5])
        B.geo(
          cyl(0.2, 0.14, 0.55, 12),
          b.u,
          b.t + a,
          CY + hy + 0.3,
          (a * 7) % 2 > 1 ? CLAY : 0x9a5a32,
        );
  }
  for (const [u, t] of W.TAVERN_TABLES) table(B, u, t);
  for (const b of solid(F, "jars"))
    for (let k = 0; k < 7; k++)
      B.geo(
        cyl(0.28, 0.2, 0.95, 12),
        b.u - 0.6 + (k % 3) * 0.6,
        b.t - 0.8 + Math.floor(k / 3) * 0.8,
        CY + 0.48,
        CLAY,
      );
  for (const b of solid(F, "lamp")) {
    B.geo(cyl(0.1, 0.14, b.h, 8), b.u, b.t, CY + b.h / 2, 0x3a3634);
    B.geo(cyl(0.34, 0.2, 0.3, 12), b.u, b.t, CY + b.h + 0.15, 0x8a6a3a);
    C.fires.push(B.Q(b.u, b.t, CY + b.h + 0.4));
  }
  // untaian lentera di atas halaman (dari tembok depan ke panggung)
  for (const e of [-1, 1])
    for (let k = 0; k < 9; k++) {
      const u = -13 + k * 2.1,
        t = e * 10.5;
      B.geo(
        sph(0.16, 8, 6),
        u,
        t,
        CY + 3.6 - Math.sin((k / 8) * PI) * 0.6,
        k % 2 ? 0xf0b040 : 0xe86a3a,
      );
    }
}
export function tavernStaff(F: W.Facility) {
  const always: StaffSpec[] = [];
  const S = W.TAVERN_STAGE,
    sy = CY + S.h;
  const add = (
    u: number,
    t: number,
    y: number,
    du: number,
    dt: number,
    k: StaffSpec["kind"],
    sit: boolean,
    a: StaffSpec["act"],
    prop?: StaffSpec["prop"],
  ) => {
    facStaff(F, always, u, t, y, du, dt, k, sit, a);
    if (prop) always[always.length - 1]!.prop = prop;
  };
  // pemusik (kecapi & rebana) duduk di panggung
  add(11.6, 5.4, sy - 0.03, -1, 0, "musician", true, "play");
  add(11.6, -5.4, sy - 0.03, -1, 0, "musician", true, "drum");
  // pembuat bir di balik meja bar, satu mengaduk tong seduh
  add(3.7, -23, y0, -1, 0, "brewer", false, "gesture", "cup");
  add(3.7, -16, y0, -1, 0, "brewer", false, "stir", "paddle");
  // pengunjung di depan meja bar
  add(0.1, -24.5, y0, 1, 0, "drinker", false, "drink", "cup");
  add(0.2, -19.2, y0, 1, 0.2, "drinkerF", false, "drink", "cup");
  add(0.1, -14, y0, 1, 0, "drinker", false, "gesture", "cup");
  // penonton berdiri di depan panggung bertepuk tangan
  for (const [t, k] of [
    [-4.2, "drinker"],
    [-1.4, "drinkerF"],
    [1.4, "drinker"],
    [4.2, "drinkerF"],
  ] as const)
    add(1.6, t, y0, 1, -t * 0.08, k, false, "clap");
  // warga duduk di meja bundar: 2–3 per meja, bergantian pria & wanita, bersulang & bercengkerama
  W.TAVERN_TABLES.forEach(([u, t], i) => {
    const n = i % 3 === 0 ? 3 : 2;
    for (let k = 0; k < n; k++) {
      const a = PI / 4 + ((k + i) % 4) * (PI / 2),
        su = u + Math.cos(a) * 1.22,
        st = t + Math.sin(a) * 1.22;
      add(
        su,
        st,
        y0 - 0.05,
        u - su,
        t - st,
        (i + k) % 2 ? "drinkerF" : "drinker",
        true,
        (i + k) % 3 === 2 ? "gesture" : "drink",
        (i + k) % 3 === 2 ? undefined : "cup",
      );
    }
  });
  for (const sd of [-1, 1]) add(-14.1, sd * 3.4, y0, -1, 0, "guard", false, "spear");
  return { always };
}

// =========================================================================================== BENGKEL KERAJINAN
function buildCrafts(C: Ctx) {
  const { B, BB, F } = C;
  B.box(0, 0, CY + 0.005, 72.4, 0.03, 30.8, 0xa88a64);
  B.pbox("pave", -12, 0, CY + 0.0225, 71, 0.045, 6, 0xd8c8a8);
  for (const z of W.CRAFT_ZONES) approach(C, z.t, W.CRAFT_GATE_W * 2 + 0.8);
  walls(
    C,
    0x8a5a2a,
    W.CRAFT_ZONES.map((z) => ({
      t: z.t,
      w: W.CRAFT_GATE_W,
      name: z.name,
      sub: z.sub,
      bg: (z.id === "pottery"
        ? ["#a8602e", "#5a2e12"]
        : z.id === "weaving"
          ? ["#2d62bd", "#163674"]
          : ["#5a5a62", "#26262c"]) as [string, string],
    })),
  );
  // ---- TEMBIKAR
  B.box(4, -24, CY + 0.025, 23, 0.02, 20, 0xb8885a);
  for (const b of solid(F, "kiln")) {
    const R = 2.6;
    BB.geo(cyl(R, R * 1.1, 1.6, 26), b.u, b.t, CY + 0.8, MUD2);
    const dome = new THREE.SphereGeometry(R, 26, 12, 0, TAU, 0, PI / 2);
    dome.scale(1, 1.15, 1);
    BB.geo(dome, b.u, b.t, CY + 1.6, 0xb88a5e);
    B.geo(cyl(0.45, 0.6, 1.4, 12), b.u + 0.3, b.t, CY + 4.4, MUD2);
    // mulut tungku menyala menghadap halaman
    B.box(b.u - R - 0.02, b.t, CY + 0.6, 1.1, 0.9, 0.2, 0x1a0c06);
    B.geo(sph(0.36, 10, 6), b.u - R + 0.1, b.t, CY + 0.35, 0xff7a2a);
    C.fires.push(B.Q(b.u - R - 0.2, b.t, CY + 0.4));
    for (let k = 0; k < 6; k++)
      B.geo(
        cyl(0.06, 0.06, 0.9, 6),
        b.u - R - 0.6,
        b.t + 1.2 + k * 0.12,
        CY + 0.08,
        0x6a4426,
        PI / 2,
      );
  }
  for (const b of solid(F, "pshed")) {
    const wt = b.ht * 2,
      du = b.hu * 2,
      fu = b.u - b.hu;
    BB.box(b.u + 0.5, b.t, CY + b.h / 2, wt, b.h, du - 1, MUD);
    B.box(b.u, b.t, CY + b.h + 0.1, wt + 0.8, 0.2, du + 0.6, WOOD2);
    B.box(fu - 0.02, b.t, y0 + 1.2, 3.4, 2.4, 0.06, 0x24160c);
    for (const e of [-1, 1]) B.box(fu - 0.05, b.t + e * 1.8, y0 + 1.2, 0.18, 2.4, 0.14, WOOD);
    B.box(fu - 0.05, b.t, y0 + 2.5, 3.9, 0.24, 0.14, WOOD);
    // gundukan tanah liat basah di depan
    for (let k = 0; k < 4; k++)
      B.geo(
        new THREE.SphereGeometry(0.55, 12, 6, 0, TAU, 0, PI / 2),
        fu - 1.0,
        b.t - 3 + k * 1.9,
        CY,
        k % 2 ? 0x9a5a32 : 0x8a4e2a,
      );
  }
  for (const [u, t] of W.CRAFT_WHEELS) {
    B.geo(cyl(0.42, 0.48, 0.5, 14), u, t, CY + 0.25, WOOD2);
    B.geo(cyl(0.24, 0.2, 0.42, 12), u - 0.95, t, CY + 0.21, WOOD);
    // ember air & gerabah jadi di samping roda
    B.geo(cyl(0.18, 0.15, 0.3, 12), u - 0.4, t + 0.75, CY + 0.15, 0x7a5432);
    for (let k = 0; k < 2; k++)
      B.geo(cyl(0.15, 0.1, 0.36, 12), u + 0.2, t - 0.8 - k * 0.38, CY + 0.18, CLAY);
  }
  for (const b of solid(F, "potrack")) {
    for (const hy of [0.4, 1.0, 1.6])
      B.pbox("cedar", b.u, b.t, CY + hy, b.ht * 2, 0.06, b.hu * 2, 0x9a6a3a);
    for (let a = -b.ht + 0.3; a < b.ht; a += 2)
      B.box(b.u, b.t + a, CY + 0.95, 0.12, 1.9, b.hu * 2, WOOD2);
    for (let a = -b.ht + 0.6; a < b.ht - 0.2; a += 0.55)
      for (const hy of [0.43, 1.03, 1.63]) {
        const k = Math.floor((a + 20) / 0.55 + hy * 3) % 3;
        if (k === 0) B.geo(cyl(0.16, 0.1, 0.32, 12), b.u, b.t + a, CY + hy + 0.19, 0xc88a5a);
        else if (k === 1) B.geo(sph(0.15, 12, 8), b.u, b.t + a, CY + hy + 0.15, 0xb87a4a, 0, 0);
        else B.geo(cyl(0.2, 0.12, 0.12, 14), b.u, b.t + a, CY + hy + 0.09, 0xd09a6a);
      }
  }
  for (const b of solid(F, "pots"))
    for (let k = 0; k < 9; k++)
      B.geo(
        cyl(0.3, 0.2, 0.9, 12),
        b.u - 0.75 + (k % 3) * 0.75,
        b.t - 1.2 + Math.floor(k / 3) * 1.2,
        CY + 0.45,
        k % 2 ? CLAY : 0xa86a3a,
      );
  // ---- TENUN & CELUP
  B.box(4, 0, CY + 0.025, 23, 0.02, 23.4, 0xc0a07a);
  {
    // balai tenun beratap ilalang di atas 6 tiang
    for (const b of solid(F, "wpost")) B.geo(cyl(0.16, 0.2, b.h, 8), b.u, b.t, CY + b.h / 2, LOG);
    const roof = new THREE.BoxGeometry(20.2, 0.3, 7.2);
    for (const e of [-1, 1]) {
      const g = roof.clone();
      g.rotateX(e * 0.32);
      B.geo(g, 3.1 + e * 3.2, 0, CY + 4.85, STRAW);
      B.geo(
        new THREE.BoxGeometry(20.6, 0.12, 0.25).rotateX(e * 0.32),
        3.1 + e * 6.6,
        0,
        CY + 3.75,
        0xb89848,
      );
    }
    roof.dispose();
    B.box(3.1, 0, CY + 5.95, 20.2, 0.22, 0.4, 0xa88838);
    for (const u of [-3, 3, 9.2]) B.box(u, 0, CY + 4.2, 19.2, 0.18, 0.2, LOG);
  }
  const CLOTH = [0xa8302a, 0x2a4a9a, 0xd8a838, 0x3a7a4a, 0x7a3a8a, 0xe8dcc0];
  W.CRAFT_LOOMS.forEach(([u, t], i) => {
    for (const e of [-1, 1]) B.geo(cyl(0.06, 0.07, 2.3, 8), u, t + e * 1.05, CY + 1.15, WOOD2);
    B.geo(cyl(0.05, 0.05, 2.2, 8), u, t, CY + 2.2, WOOD, PI / 2, 0);
    B.geo(cyl(0.04, 0.04, 2.1, 8), u - 0.08, t, CY + 0.9, WOOD, PI / 2, 0);
    // kain setengah jadi bermotif garis + benang lungsin & pemberat tanah liat
    const c1 = CLOTH[i % CLOTH.length]!,
      c2 = CLOTH[(i + 2) % CLOTH.length]!;
    for (let k = 0; k < 8; k++)
      B.box(u - 0.04, t, CY + 2.1 - k * 0.13, 1.9, 0.13, 0.025, k % 3 === 1 ? c2 : c1);
    for (let k = 0; k < 14; k++)
      B.box(u - 0.04, t - 0.9 + k * 0.14, CY + 0.85, 0.012, 0.95, 0.012, 0xf0e8d4);
    for (let k = 0; k < 7; k++)
      B.geo(sph(0.05, 6, 5), u - 0.06, t - 0.85 + k * 0.28, CY + 0.36, CLAY);
  });
  const DYE = [0xb02a28, 0x2a3e9a, 0xd8a028];
  solid(F, "vat").forEach((b, i) => {
    B.geo(cyl(0.78, 0.7, b.h, 18), b.u, b.t, CY + b.h / 2, 0x9a7a5a);
    B.geo(new THREE.TorusGeometry(0.76, 0.06, 5, 18).rotateX(PI / 2), b.u, b.t, CY + b.h, 0x7a5a3a);
    B.geo(cyl(0.68, 0.68, 0.02, 18), b.u, b.t, CY + b.h - 0.1, DYE[i % 3]!);
  });
  {
    // jemuran kain celup di antara 2 tiang
    const P = solid(F, "lpost");
    for (const b of P) B.geo(cyl(0.08, 0.1, b.h, 8), b.u, b.t, CY + b.h / 2, LOG);
    if (P.length === 2) {
      const [a, b] = P as [W.FacSolid, W.FacSolid];
      const len = Math.abs(b.t - a.t);
      B.box(a.u, (a.t + b.t) / 2, CY + a.h - 0.15, len, 0.03, 0.03, 0xd8c8a0);
      for (let k = 0; k < 5; k++)
        B.box(
          a.u,
          a.t + 0.75 + k * 1.4,
          CY + a.h - 0.95,
          1.15,
          1.6,
          0.02,
          [...DYE, 0x3a7a4a, 0x7a3a8a][k]!,
        );
    }
  }
  // ---- PANDAI LOGAM
  B.box(4, 24, CY + 0.025, 23, 0.02, 23.4, 0x8a7a64);
  for (const b of solid(F, "smithy")) {
    const wt = b.ht * 2,
      du = b.hu * 2,
      fu = b.u - b.hu - 0.03;
    BB.box(b.u, b.t, CY + b.h / 2, wt, b.h, du, 0xb89a78);
    B.box(b.u, b.t, CY + 0.4, wt + 0.1, 0.8, du + 0.1, STONE);
    B.box(b.u, b.t, CY + b.h - 0.5, wt + 0.05, 0.3, du + 0.05, 0x5a5a62);
    B.box(b.u, b.t, CY + b.h + 0.12, wt + 0.7, 0.24, du + 0.7, WOOD2);
    BB.box(b.u + 1.5, b.t + 3, CY + b.h + 1.5, 1.3, 3, 1.3, MUD2);
    B.box(b.u + 1.5, b.t + 3, CY + b.h + 3.05, 1.5, 0.14, 1.5, 0x3a3634);
    B.box(fu, b.t - 1, y0 + 1.3, 3.0, 2.6, 0.06, 0x1a0e08);
    B.box(fu - 0.05, b.t - 1, y0 + 2.7, 3.5, 0.24, 0.14, WOOD);
    // perkakas jadi tergantung di dinding depan
    for (let k = 0; k < 6; k++)
      B.box(fu - 0.06, b.t + 2 + k * 0.6, CY + 2.4, 0.06, 0.6, 0.04, k % 2 ? 0xb07a3a : 0x8a8a90);
    wallTorch(B, C.fires, fu, b.t - 3.2, CY + 2.8);
  }
  for (const b of solid(F, "forge")) {
    BB.box(b.u, b.t, CY + b.h / 2, b.ht * 2, b.h, b.hu * 2, 0x9a7a5a);
    B.box(b.u, b.t, CY + b.h + 0.02, b.ht * 2 - 0.5, 0.04, b.hu * 2 - 0.5, 0x2a1a12);
    for (let k = 0; k < 8; k++)
      B.geo(
        sph(0.13, 6, 5),
        b.u - 0.5 + (k % 4) * 0.33,
        b.t - 0.4 + Math.floor(k / 4) * 0.5,
        CY + b.h + 0.05,
        0xff6a20,
      );
    C.fires.push(B.Q(b.u, b.t, CY + b.h + 0.25));
    // tudung asap di atas tiang & ubub kulit (bellows) di sisi tungku
    for (const e of [-1, 1]) B.geo(cyl(0.08, 0.1, 3.4, 8), b.u + 0.8, b.t + e * 1.4, CY + 1.7, LOG);
    B.geo(cone(1.2, 1.2, 4), b.u + 0.4, b.t, CY + 3.8, MUD2, 0, 0);
    B.geo(cyl(0.3, 0.3, 1.6, 8), b.u + 0.4, b.t, CY + 5.0, MUD2);
    B.geo(sph(0.34, 10, 8), b.u + 0.4, b.t - b.ht - 0.4, CY + 0.35, 0x6a4426, 0, 0);
  }
  for (const b of solid(F, "anvil")) {
    B.geo(cyl(0.3, 0.36, 0.55, 10), b.u, b.t, CY + 0.28, 0x6a4426);
    B.box(b.u, b.t, CY + 0.66, 0.36, 0.22, 0.6, 0x3e3c3e);
    B.geo(cone(0.1, 0.3, 6), b.u, b.t + 0.42, CY + 0.7, 0x3e3c3e, 0, PI / 2);
    B.box(b.u, b.t, CY + 0.78, 0.14, 0.02, 0.32, 0xff8a3a);
  }
  for (const b of solid(F, "quench")) {
    B.pbox("cedar", b.u, b.t, CY + b.h / 2, b.ht * 2, b.h, b.hu * 2, 0x6a4a2a);
    B.box(b.u, b.t, CY + b.h - 0.05, b.ht * 2 - 0.16, 0.02, b.hu * 2 - 0.16, 0x3a5a6a);
  }
  for (const b of solid(F, "toolrack")) {
    B.pbox("cedar", b.u, b.t, CY + b.h - 0.1, b.ht * 2, 0.12, b.hu * 2, 0x7a5432);
    for (const e of [-1, 1])
      B.box(b.u + e * (b.hu - 0.1), b.t, CY + b.h / 2, b.ht * 2, b.h, 0.12, WOOD2);
    for (let a = -b.hu + 0.4; a < b.hu - 0.2; a += 0.38) {
      B.box(b.u + a, b.t - 0.05, CY + 1.4, 0.04, 1.0, 0.04, WOOD);
      B.box(
        b.u + a,
        b.t - 0.05,
        CY + 0.85,
        0.16,
        0.1,
        0.06,
        (a * 10) % 2 > 1 ? 0xb07a3a : 0x8a8a90,
      );
    }
  }
  for (const b of solid(F, "charcoal")) {
    for (let k = 0; k < 5; k++)
      B.geo(
        new THREE.SphereGeometry(0.95, 10, 6, 0, TAU, 0, PI / 2),
        b.u - 1 + (k % 3) * 1,
        b.t - 1.6 + Math.floor(k / 3) * 2.6 + (k % 2) * 0.6,
        CY,
        0x2a2624,
      );
    for (let k = 0; k < 4; k++)
      B.geo(sph(0.38, 10, 8), b.u + 1.2, b.t - 2 + k * 1.2, CY + 0.36, 0x8a6a4a);
  }
}
export function craftStaff(F: W.Facility) {
  const day: StaffSpec[] = [],
    always: StaffSpec[] = [];
  const add = (
    o: StaffSpec[],
    u: number,
    t: number,
    y: number,
    du: number,
    dt: number,
    k: StaffSpec["kind"],
    sit: boolean,
    a: StaffSpec["act"],
    prop?: StaffSpec["prop"],
  ) => {
    facStaff(F, o, u, t, y, du, dt, k, sit, a);
    if (prop) o[o.length - 1]!.prop = prop;
  };
  // TEMBIKAR: 3 tukang tembikar duduk di roda putar, 1 kuli memanggul tanah liat
  for (const [u, t] of W.CRAFT_WHEELS)
    add(day, u - 0.95, t, y0 - 0.03, 1, 0, "potter", true, "wheel");
  add(day, 3.4, -21, y0, 0, -1, "porter", false, "carry");
  add(day, -4.6, -26, y0, 0, 1, "potter", false, "point");
  // TENUN: penenun berdiri di depan alat tenun, pencelup mengaduk bak warna
  W.CRAFT_LOOMS.forEach(([u, t], i) => {
    if (i === 4) return;
    add(day, u - 0.85, t, y0, 1, 0, i % 3 === 2 ? "citizenF" : "weaver", false, "weave");
  });
  for (const b of solid(F, "vat").slice(0, 2))
    add(day, b.u - 1.2, b.t, y0, 1, 0, "dyer", false, "stir", "paddle");
  add(day, 11.2, 7, y0, 1, 0, "dyer", false, "hold");
  add(day, -7.2, 2.4, y0, 0, -1, "citizen", false, "listen");
  // LOGAM: penempa memukul di landasan, pembantu memompa ubub, pemegang penjepit
  for (const [u, t] of W.CRAFT_FORGES) {
    add(day, u - 4.7, t, y0, 1, 0, "smith", false, "hammer", "hammer");
    add(day, u - 0.5, t - 2.35, y0, 0, 1, "smith", false, "pump");
  }
  add(day, 1.2, 22.6, y0, 0, 1, "smith", false, "hold", "tongs");
  add(day, -5.6, 30, y0, 0, 1, "citizen", false, "gesture");
  for (const z of W.CRAFT_ZONES)
    add(always, -14.1, z.t + W.CRAFT_GATE_W - 0.6, y0, -1, 0, "guard", false, "spear");
  return { day, always };
}

// =========================================================================================== KERETA KUDA
const HORSES = [0x6a3e22, 0x8a5a32, 0x4a3a32];
interface CartRig {
  root: THREE.Group;
  wheels: THREE.Object3D[];
  legs: THREE.Object3D[];
  head: THREE.Object3D;
  body: THREE.Object3D;
  driver: StaffGroup;
}
function cartRig(i: number, load: number, mat: THREE.Material, staffMat: THREE.Material): CartRig {
  const root = new THREE.Group();
  root.name = `uruk-cart-${i}`;
  const C = HORSES[i % 3]!;
  const g = (fn: (L: THREE.BufferGeometry[]) => void) => {
    const L: THREE.BufferGeometry[] = [];
    fn(L);
    return merge(L);
  };
  // badan gerobak (sumbu roda di z = 0, depan = +z): lantai, dinding kisi, bangku kusir, poros penarik
  root.add(
    new THREE.Mesh(
      g((L) => {
        put(L, new THREE.BoxGeometry(1.7, 0.12, 2.7), 0x8a5a30, [0, 0.78, -0.25]);
        for (const e of [-1, 1]) {
          put(L, new THREE.BoxGeometry(0.08, 0.5, 2.7), 0x7a4a24, [e * 0.83, 1.08, -0.25]);
          for (let k = 0; k < 6; k++)
            put(L, new THREE.BoxGeometry(0.1, 0.56, 0.07), 0x5e3e22, [
              e * 0.84,
              1.08,
              -1.5 + k * 0.5,
            ]);
          put(L, new THREE.BoxGeometry(0.1, 0.06, 2.8), GOLD, [e * 0.84, 1.34, -0.25]);
          // poros penarik ke kuda
          put(L, cyl(0.05, 0.05, 2.5, 6), 0x6a4426, [e * 0.5, 0.95, 2.1], [PI / 2 - 0.1, 0, 0]);
        }
        put(L, new THREE.BoxGeometry(1.7, 0.5, 0.08), 0x7a4a24, [0, 1.08, -1.58]);
        put(L, new THREE.BoxGeometry(1.2, 0.1, 0.4), 0x9a6a3a, [0, 1.25, 0.95]);
        put(L, new THREE.BoxGeometry(1.7, 0.5, 0.08), 0x7a4a24, [0, 1.08, 1.08]);
        put(L, new THREE.BoxGeometry(1.95, 0.12, 0.12), 0x4a3020, [0, 0.6, 0]);
        // muatan
        if (load === 0)
          for (let k = 0; k < 10; k++)
            put(
              L,
              sph(0.34, 10, 8),
              k % 3 ? SACK : 0xc8b07c,
              [
                -0.45 + (k % 3) * 0.45,
                1.12 + (k >= 6 ? 0.42 : 0),
                -1.2 + (Math.floor(k / 3) % 3) * 0.7,
              ],
              [0, k, 0],
              [1, 0.75, 1.3],
            );
        else if (load === 1)
          for (let k = 0; k < 6; k++)
            put(L, new THREE.BoxGeometry(0.72, 0.5, 0.8), WOOL, [
              -0.38 + (k % 2) * 0.76,
              1.1 + (k >= 4 ? 0.5 : 0),
              -1.1 + (Math.floor(k / 2) % 2) * 0.9,
            ]);
        else
          for (let k = 0; k < 8; k++) {
            put(L, cyl(0.22, 0.16, 0.58, 12), CLAY, [
              -0.5 + (k % 4) * 0.34,
              1.13,
              -1.15 + Math.floor(k / 4) * 0.62,
            ]);
            put(L, cyl(0.1, 0.13, 0.08, 10), 0x9a5a30, [
              -0.5 + (k % 4) * 0.34,
              1.46,
              -1.15 + Math.floor(k / 4) * 0.62,
            ]);
          }
        // kuk & pakaian kuda (kalung kulit, kain pelana merah berumbai)
        put(
          L,
          new THREE.TorusGeometry(0.34, 0.06, 6, 14),
          0x5a3a22,
          [0, 1.62, 3.55],
          [0.35, 0, 0],
          [1, 1.1, 1],
        );
        put(L, new THREE.BoxGeometry(0.98, 0.04, 1.1), 0xa8302a, [0, 1.75, 2.75], [0, 0, 0]);
        for (const e of [-1, 1])
          put(L, new THREE.BoxGeometry(0.04, 0.5, 1.1), 0xa8302a, [e * 0.49, 1.52, 2.75]);
        for (const e of [-1, 1])
          for (let k = 0; k < 5; k++)
            put(L, sph(0.035, 5, 4), GOLD, [e * 0.5, 1.26, 2.3 + k * 0.22]);
      }),
      mat,
    ),
  );
  // 2 roda kayu PEJAL 3 papan (khas Sumeria) + paku tembaga di lingkaran
  const wheels: THREE.Object3D[] = [];
  for (const e of [-1, 1]) {
    const w = new THREE.Mesh(
      g((L) => {
        put(L, cyl(0.6, 0.6, 0.12, 24), 0x7a5232, Z3, [0, 0, PI / 2]);
        for (const k of [-0.2, 0.2])
          put(L, new THREE.BoxGeometry(0.135, 1.18, 0.03), 0x5e3e22, [0, 0, k], [0, PI / 2, 0]);
        put(L, cyl(0.14, 0.14, 0.2, 10), 0x4a3020, Z3, [0, 0, PI / 2]);
        for (let k = 0; k < 16; k++) {
          const a = (k / 16) * TAU;
          for (const s of [-1, 1])
            put(L, sph(0.03, 5, 4), 0xc8824a, [s * 0.065, Math.sin(a) * 0.55, Math.cos(a) * 0.55]);
        }
      }),
      mat,
    );
    w.position.set(e * 1.0, 0.6, 0);
    root.add(w);
    wheels.push(w);
  }
  // KUDA: badan, leher & kepala (mengangguk), 4 kaki berengsel, ekor
  const body = new THREE.Group();
  body.position.set(0, 0, 2.75);
  root.add(body);
  body.add(
    new THREE.Mesh(
      g((L) => {
        put(L, sph(0.42, 18, 12), C, [0, 1.45, 0], Z3, [0.95, 1.0, 2.05]);
        put(L, sph(0.4, 14, 10), C, [0, 1.48, 0.62], Z3, [1.0, 1.05, 1.0]);
        put(L, sph(0.4, 14, 10), C, [0, 1.5, -0.62], Z3, [1.02, 1.0, 1.0]);
        put(L, sph(0.08, 8, 6), 0x2a1a12, [0, 1.45, -0.98]);
        // ekor tergerai
        put(L, cone(0.12, 0.95, 8), 0x2a1a12, [0, 1.2, -1.2], [-2.6, 0, 0]);
      }),
      mat,
    ),
  );
  const head = new THREE.Group();
  head.position.set(0, 1.62, 0.78);
  body.add(head);
  head.add(
    new THREE.Mesh(
      g((L) => {
        put(L, cyl(0.17, 0.27, 0.95, 14), C, [0, 0.36, 0.22], [0.75, 0, 0]);
        put(L, new THREE.BoxGeometry(0.06, 0.2, 0.9), 0x2a1a12, [0, 0.52, 0.12], [0.75, 0, 0]);
        put(L, sph(0.17, 14, 10), C, [0, 0.78, 0.55], Z3, [0.85, 0.9, 1.15]);
        put(L, cyl(0.1, 0.14, 0.48, 12), C, [0, 0.66, 0.82], [1.95, 0, 0]);
        put(L, sph(0.11, 10, 8), 0x3a2a22, [0, 0.55, 1.03], Z3, [1, 0.85, 1.1]);
        for (const e of [-1, 1]) {
          put(L, cone(0.05, 0.16, 6), C, [e * 0.08, 0.98, 0.5], [-0.2, 0, e * 0.2]);
          put(L, sph(0.025, 6, 5), 0x0a0a0a, [e * 0.12, 0.82, 0.68]);
          // tali kekang
          put(L, cyl(0.01, 0.01, 0.3, 4), 0x5a3a22, [e * 0.13, 0.66, 0.8], [1.95, 0, 0]);
        }
        put(L, new THREE.TorusGeometry(0.13, 0.015, 4, 12), 0x5a3a22, [0, 0.7, 0.8], [0.35, 0, 0]);
        put(L, sph(0.035, 6, 5), GOLD, [0, 0.86, 0.72]);
      }),
      mat,
    ),
  );
  const legs: THREE.Object3D[] = [];
  const legGeo = g((L) => {
    put(L, cyl(0.1, 0.075, 0.6, 10), C, [0, -0.28, 0]);
    put(L, cyl(0.055, 0.05, 0.5, 8), C, [0, -0.82, 0]);
    put(L, sph(0.065, 8, 6), C, [0, -0.6, 0]);
    put(L, cyl(0.075, 0.085, 0.12, 10), 0x1a1210, [0, -1.11, 0.01]);
  });
  for (const [x, z] of [
    [-0.2, 0.62],
    [0.2, 0.62],
    [-0.2, -0.62],
    [0.2, -0.62],
  ] as const) {
    const lg = new THREE.Mesh(legGeo, mat);
    lg.position.set(x, 1.17, z);
    body.add(lg);
    legs.push(lg);
  }
  // kusir duduk di bangku depan memegang tali kekang
  const driver = buildStaff(
    [{ x: 0, z: 0.9, y: 0.82, yaw: 0, kind: "driver", sit: true, act: "reins", seed: 31 + i * 7 }],
    staffMat,
  );
  root.add(driver.group);
  return { root, wheels, legs, head, body, driver };
}
const Z3: V3 = [0, 0, 0];

// =========================================================================================== RAKIT SEMUA
export function buildFacilitiesV78(
  group: THREE.Group,
  anim: ((t: number) => void)[],
  L: THREE.BufferGeometry[],
  LB: THREE.BufferGeometry[],
  kit: PBRKit,
  fires: V3[],
  extra: THREE.Object3D[],
) {
  const fac = (id: W.FacilityId) => W.facilities().find((F) => F.id === id);
  const G = fac("granary"),
    T = fac("tavern"),
    K = fac("crafts");
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  /** kelompok NPC per fasilitas: tampil hanya dekat pemain; siang (06–19) / selalu */
  const crews: { g: StaffGroup; x: number; z: number; day: boolean; far: number }[] = [];
  const crew = (F: W.Facility, specs: StaffSpec[], name: string, day: boolean) => {
    if (!specs.length) return;
    const s = buildStaff(specs, mat);
    s.group.name = name;
    group.add(s.group);
    const [x, z] = W.toWorld(...W.facPoint(F, 0, 0));
    crews.push({ g: s, x, z, day, far: -1 });
  };
  if (G) {
    buildGranary(ctx(G, L, LB, kit, fires, extra));
    const S = granaryStaff(G);
    crew(G, S.day, "uruk-granary-staff-day", true);
    crew(G, S.always, "uruk-granary-staff-always", false);
  }
  if (T) {
    buildTavern(ctx(T, L, LB, kit, fires, extra));
    crew(T, tavernStaff(T).always, "uruk-tavern-staff", false);
  }
  if (K) {
    buildCrafts(ctx(K, L, LB, kit, fires, extra));
    const S = craftStaff(K);
    crew(K, S.day, "uruk-crafts-staff-day", true);
    crew(K, S.always, "uruk-crafts-staff-always", false);
  }
  const NEAR2 = 160 * 160,
    FAST2 = 45 * 45;
  anim.push((t) => {
    const hr = civicView.hour,
      me = civicView.me;
    const inCity = hr >= 0 && civicView.home === 0 && me[0] < W.POCKET_X0;
    const dayOn = hr >= 6 && hr < 19;
    for (const c of crews) {
      const d2 = (c.x - me[0]) ** 2 + (c.z - me[1]) ** 2;
      c.g.group.visible = inCity && d2 < NEAR2 && (!c.day || dayOn);
      if (!c.g.group.visible) continue;
      // dekat → gerak halus tiap frame, sedang → 10×/dtk
      if (d2 > FAST2 && t - c.far < 0.1) continue;
      c.far = t;
      c.g.update(t);
    }
  });
  // ---- PENARI KEDAI
  if (T) {
    const S = W.TAVERN_STAGE;
    const dm = new THREE.MeshLambertMaterial({ vertexColors: true });
    const rigs: { rig: DancerRig; ph: number }[] = [];
    const holder = new THREE.Group();
    holder.name = "uruk-tavern-dancers";
    [-3.3, 0, 3.3].forEach((tt, i) => {
      const rig = dancerRig(DANCER_STYLES[i]!, dm);
      const h = new THREE.Group();
      const [x, z] = W.toWorld(...W.facPoint(T, 8.2 - Math.abs(tt) * 0.35, tt));
      h.position.set(x, CY + S.h, z);
      h.rotation.y = facYaw(T, -1, -tt * 0.06);
      h.add(rig.root);
      holder.add(h);
      // formasi selaras: penari tengah sedikit mendahului (kanon)
      rigs.push({ rig, ph: i === 1 ? 0.35 : 0 });
    });
    group.add(holder);
    const [tx, tz] = W.toWorld(...W.facPoint(T, 8, 0));
    let last = -1;
    anim.push((t) => {
      const me = civicView.me;
      const d2 = (tx - me[0]) ** 2 + (tz - me[1]) ** 2;
      holder.visible =
        civicView.hour >= 0 && civicView.home === 0 && me[0] < W.POCKET_X0 && d2 < 130 * 130;
      if (!holder.visible) return;
      if (t - last < (d2 < FAST2 ? 1 / 40 : 0.1)) return;
      last = t;
      for (const r of rigs) r.rig.update(t, r.ph);
    });
  }
  // ---- KERETA KUDA PENGANTAR
  if (G) {
    const routes = W.cartRoutes();
    const cm = new THREE.MeshLambertMaterial({ vertexColors: true });
    const rigs = routes.map((R, i) => {
      const r = cartRig(i, R.load, cm, mat);
      group.add(r.root);
      return r;
    });
    const o: [number, number, number, number] = [0, 0, 0, 0];
    const prevD = routes.map(() => 0);
    const lastT = routes.map(() => -1);
    anim.push((t) => {
      const me = civicView.me;
      const inCity = civicView.hour >= 0 && civicView.home === 0 && me[0] < W.POCKET_X0;
      rigs.forEach((r, i) => {
        const R = routes[i]!;
        const st = W.cartState(i, t);
        W.cartPoint(R, st.d, o);
        const [x, z] = W.toWorld(o[0], o[1]);
        const d2 = (x - me[0]) ** 2 + (z - me[1]) ** 2;
        r.root.visible = inCity && d2 < 200 * 200;
        if (!r.root.visible) return;
        if (d2 > 60 * 60 && t - lastT[i]! < 0.1) return;
        lastT[i] = t;
        const [x1, z1] = W.toWorld(o[0] + o[2], o[1] + o[3]);
        r.root.position.set(x, CY + 0.02, z);
        r.root.rotation.y = Math.atan2(x1 - x, z1 - z);
        const dd = st.d - prevD[i]!;
        prevD[i] = st.d;
        for (const w of r.wheels) w.rotation.x += Math.abs(dd) < 5 ? dd / 0.6 : 0;
        // langkah kuda: kaki diagonal berpasangan (trot pelan), amplitudo mengikuti kecepatan
        const gait = st.d * 1.9,
          amp = st.moving ? 0.42 : 0;
        r.legs.forEach((lg, k) => {
          const p = k === 0 || k === 3 ? 0 : PI;
          lg.rotation.x = Math.sin(gait + p) * amp;
        });
        r.body.position.y = st.moving ? Math.abs(Math.sin(gait)) * 0.035 : 0;
        // diam → kuda mengangguk / menunduk merumput sebentar
        r.head.rotation.x = st.moving
          ? Math.sin(gait * 2) * 0.05
          : Math.max(0, Math.sin(t * 0.4 + i)) * 0.35 + Math.sin(t * 1.7 + i) * 0.04;
        r.driver.update(t);
      });
    });
  }
}