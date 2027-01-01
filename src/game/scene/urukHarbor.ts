// FILE: src/game/scene/urukHarbor.ts  (salin SEMUA isi di bawah baris ini, Ctrl+A → Delete → tempel)
// Source path: src/game/scene/urukHarbor.ts
// REVISI v34 — PELABUHAN IKAN KECIL di tebing dalam Sungai Eufrat (antara Jembatan Utama & jembatan samping kanan):
//  dermaga batu berpaving + dinding penahan tebing, 2 dermaga kayu menjorok ke air (bisa diinjak), 2 lapak ikan beratap
//  kain bergaris lazuardi dengan ikan segar di meja, gudang ikan beratap alang-alang, rak jemur ikan, tumpukan peti &
//  keranjang ikan, tiang tambat, lentera dermaga, dan 2 perahu nelayan tertambat bermuatan ikan.
//  Tata letak & tabrakan: W.harborFrame() / W.harborFloor() (urukWorld.ts) — yang digambar = yang diinjak.
//  REVISI v35 — PELABUHAN BESAR HD dekat GERBANG SAMPING KANAN: dermaga batu 48 × 21.5 m berpaving, 5 dermaga kayu,
//  4 lapak ikan, gudang ikan + gudang garam/jaring, rumah juragan perahu, deretan lentera & anglo (terang saat malam),
//  6 perahu tertambat (5 perahu nelayan + 1 perahu layar berawak). BUG PERAHU TEMBUS PANDANG diperbaiki: lambung dulu
//  hanya SATU lapis bola (sisi dalam = sisi belakang → dibuang GPU pada material FrontSide → dari atas tampak air di
//  bawah perahu). Kini lambung 2 lapis (luar + dalam terbalik) + lantai papan + lis tebal → padat dari segala arah.
//  REVISI v60 — POLES HD & BEBAS GLITCH: (1) kepala tiang pancang dermaga kayu dulu SEBIDANG dengan muka papan →
//   z-fighting berkedip; kini tiang menonjol 0.28 m di atas geladak + tutup bulat. (2) papan geladak seragam (dulu 10%
//   papan acak lebih pendek → tepi dermaga bergerigi / "tidak rata"), celah nat rapi 4 cm. (3) lis coping dermaga batu
//   tidak lagi menutupi tangga air; bantalan fender tidak menembus tangga; tangga diberi pipi batu & cincin tambat.
import * as THREE from "three";
import { cone, cyl, glowSprite, sph, type V3 } from "./builders";
import { addFire, merge, put, rng, triGeo } from "./oasisKit";
import * as W from "../urukWorld";
import { civicView } from "../urukCivic";
import { jobOpen, lightsOn } from "../urukSchedule";
import { sailCrew } from "./urukSailors";
import { PBRKit, pbrMaterial, pbrUV } from "./urukPBR";
import { closedGeo, geoSize, hdKind, hdTint } from "./facKit";
import { buildWalkers, type WalkerSpec } from "./urukWalkers";

/** REVISI v80: pejalan kaki pelabuhan (buka 07–19): pembeli menyusuri lorong depan lapak, kuli di sepanjang tepi
 *  dermaga batu, juru tulis juragan memeriksa dermaga utama (lintasan diuji di tes v80) */
export function harborWalkers(): WalkerSpec[] {
  const H = W.harborFrame(),
    rb = H.rb;
  const P = (du: number, t: number) => W.harborPoint(rb + du, t);
  return [
    {
      pts: [P(-3, -21), P(-3, 0), P(-3, 21)],
      y: H.quay.top,
      kind: "citizenF",
      act: "carry",
      seed: 5,
      speed: 0.8,
      pause: 5,
    },
    {
      pts: [P(-3, 20), P(-3, -20)],
      y: H.quay.top,
      kind: "citizen",
      act: "gesture",
      seed: 17,
      speed: 0.7,
      pause: 4,
    },
    {
      pts: [P(1.2, -16), P(1.2, 7)],
      y: H.quay.top,
      kind: "citizen",
      act: "carry",
      seed: 29,
      speed: 0.75,
      pause: 6,
    },
    {
      pts: [P(3.6, 2.1), P(13.4, 2.1)],
      y: H.deckY,
      kind: "scribe",
      act: "read",
      seed: 43,
      speed: 0.55,
      pause: 6,
    },
  ];
}

const PI = Math.PI,
  TAU = PI * 2;
const { CY, CITY_ROT } = W;
const lam = () => new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });

/** ikan kecil (badan elips + sirip ekor) — dipakai lapak, keranjang, perahu & rak jemur */
export function fishInto(
  L: THREE.BufferGeometry[],
  p: V3,
  yaw: number,
  s = 1,
  col = 0xb9c6cf,
  hang = false,
) {
  const rot: V3 = hang ? [PI / 2, yaw, 0] : [0, yaw, 0];
  put(L, sph(0.5, 8, 6), col, p, rot, [0.1 * s, 0.075 * s, 0.34 * s]);
  // ekor
  const c = Math.cos(yaw),
    sn = Math.sin(yaw);
  const tp: V3 = hang
    ? [p[0], p[1] + 0.19 * s, p[2]]
    : [p[0] - sn * 0.19 * s, p[1], p[2] - c * 0.19 * s];
  put(
    L,
    cone(0.06 * s, 0.12 * s, 4),
    0x8a98a2,
    tp,
    hang ? [0, yaw, 0] : [PI / 2, yaw, 0],
    [1, 1, 0.35],
  );
}
/** REVISI v35: awak perahu / pekerja dermaga sederhana (badan, cawat, kepala, ikat kepala, lengan) — digabung ke geometri
 *  perahu layar & dermaga. pose: 0 berdiri, 1 duduk, 2 memegang kemudi/tali (lengan terangkat) */
export function crewInto(
  L: THREE.BufferGeometry[],
  p: V3,
  yaw: number,
  pose: 0 | 1 | 2 = 0,
  skin = 0x9a6a44,
  cloth = 0xe8dcc0,
  band = 0x2a5aa0,
) {
  const c = Math.cos(yaw),
    sn = Math.sin(yaw);
  const at = (lx: number, ly: number, lz: number): V3 => [
    p[0] + c * lx + sn * lz,
    p[1] + ly,
    p[2] - sn * lx + c * lz,
  ];
  const sit = pose === 1;
  const hip = sit ? 0.5 : 0.92;
  // kaki
  for (const sd of [-1, 1]) {
    if (sit) {
      put(L, cyl(0.07, 0.06, 0.48, 6), skin, at(sd * 0.11, hip - 0.02, 0.24), [PI / 2, yaw, 0]);
      put(L, cyl(0.06, 0.05, 0.46, 6), skin, at(sd * 0.11, 0.24, 0.48), [0, yaw, 0]);
    } else put(L, cyl(0.075, 0.06, 0.9, 6), skin, at(sd * 0.11, 0.45, 0), [0, yaw, 0]);
  }
  // cawat / rok kain
  put(L, cyl(0.2, 0.27, 0.42, 9), cloth, at(0, hip - 0.08, 0), [0, yaw, 0]);
  // badan & bahu
  put(L, cyl(0.2, 0.17, 0.6, 9), skin, at(0, hip + 0.42, 0), [0, yaw, 0], [1, 1, 0.75]);
  put(L, sph(0.16, 8, 6), skin, at(0, hip + 0.72, 0), [0, yaw, 0], [1.55, 0.6, 0.9]);
  // kepala, rambut & ikat kepala
  put(L, sph(0.13, 10, 8), skin, at(0, hip + 0.98, 0.01));
  put(
    L,
    new THREE.SphereGeometry(0.135, 10, 6, 0, TAU, 0, PI / 2),
    0x1e1610,
    at(0, hip + 1.0, -0.01),
  );
  put(L, cyl(0.137, 0.137, 0.045, 12), band, at(0, hip + 1.02, 0));
  // lengan
  for (const sd of [-1, 1]) {
    const up = pose === 2 && sd > 0;
    put(
      L,
      cyl(0.055, 0.05, 0.58, 6),
      skin,
      at(sd * 0.27, hip + (up ? 0.85 : 0.44), up ? 0.12 : 0.04),
      [up ? -0.9 : sit ? -0.6 : 0.05, yaw, sd * 0.12],
    );
  }
}
/** REVISI v36: LAMBUNG PERAHU HD (loft papan) — bukan lagi setengah bola. Haluan & buritan runcing yang meninggi,
 *  dasar sedikit melengkung (rocker), 6 lajur papan (strake) berselang warna + garis nat gelap, lis tepi (gunwale) tebal,
 *  lapis dalam (muka dibalik) dengan gading-gading gelap → padat dari segala arah, tanpa celah / z-fighting.
 *  Sumbu panjang = z (haluan +z), keel di y = keelY, sheer (bibir) = keelY + depth (+ rise di ujung). */
export function hullInto(
  L: THREE.BufferGeometry[],
  o: {
    halfL: number;
    beam: number;
    depth: number;
    rise: number;
    keelY: number;
    c1: number;
    c2: number;
    inner: number;
    rim: number;
    band?: number;
  },
) {
  const NS = 30,
    NR = 18;
  const ws = (u: number) => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.2)), 0.55);
  const sheer = (u: number) => o.keelY + o.depth + o.rise * u * u;
  const bottom = (u: number) => o.keelY + o.depth * 0.22 * Math.pow(Math.abs(u), 4);
  const C1 = new THREE.Color(o.c1),
    C2 = new THREE.Color(o.c2),
    CI = new THREE.Color(o.inner),
    CR = new THREE.Color(o.rim),
    CS = new THREE.Color(o.c2).multiplyScalar(0.55),
    CB = o.band !== undefined ? new THREE.Color(o.band) : null;
  /** titik penampang: a ∈ [−1, 1] (−1 bibir kiri, 0 lunas, 1 bibir kanan) */
  const pt = (u: number, a: number, inset: number): [number, number, number] => {
    const ph = (Math.abs(a) * PI) / 2,
      w = Math.max(0, o.beam * ws(u) - inset),
      yb = bottom(u) + inset * 0.9,
      yt = sheer(u) - inset * 0.2;
    return [
      Math.sign(a) * w * Math.sin(ph),
      yb + (yt - yb) * Math.pow(1 - Math.cos(ph), 0.85),
      u * o.halfL * (1 - inset * 0.15),
    ];
  };
  const surf = (
    inset: number,
    flip: boolean,
    colAt: (i: number, j: number, v: number) => THREE.Color,
  ) => {
    const pos: number[] = [],
      col: number[] = [],
      idx: number[] = [];
    for (let i = 0; i <= NS; i++) {
      const u = -1 + (2 * i) / NS;
      for (let j = 0; j <= NR; j++) {
        const a = -1 + (2 * j) / NR;
        pos.push(...pt(u, a, inset));
        const c = colAt(i, j, Math.abs(a));
        col.push(c.r, c.g, c.b);
      }
    }
    for (let i = 0; i < NS; i++)
      for (let j = 0; j < NR; j++) {
        const a0 = i * (NR + 1) + j,
          b0 = a0 + NR + 1;
        if (flip) idx.push(a0, a0 + 1, b0, a0 + 1, b0 + 1, b0);
        else idx.push(a0, b0, a0 + 1, a0 + 1, b0, b0 + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    put(L, g, 0);
  };
  const tmp = new THREE.Color();
  // luar: lajur papan berselang + nat gelap + pita warna di bawah bibir
  surf(0, false, (i, _j, v) => {
    const plank = Math.min(5, Math.floor(v * 6)),
      edge = Math.abs(v * 6 - Math.round(v * 6)) < 0.09 && v > 0.05 && v < 0.98;
    if (v > 0.93) return CR;
    if (CB && v > 0.83) return CB;
    if (edge) return CS;
    tmp.copy(plank % 2 ? C2 : C1).multiplyScalar(0.94 + ((i * 7 + plank * 3) % 5) * 0.025);
    return tmp;
  });
  // dalam: kayu gelap + gading-gading (rusuk) tiap 3 stasiun
  surf(0.07, true, (i) => (i % 3 === 0 && i > 1 && i < NS - 1 ? CS : CI));
  // lis tepi (gunwale): menutup bibir luar ↔ dalam + lis tebal di atasnya
  {
    const pos: number[] = [],
      col: number[] = [];
    for (const a of [-1, 1])
      for (let i = 0; i < NS; i++) {
        const u0 = -1 + (2 * i) / NS,
          u1 = -1 + (2 * (i + 1)) / NS;
        const p0 = pt(u0, a, 0),
          p1 = pt(u1, a, 0),
          q0 = pt(u0, a, 0.07),
          q1 = pt(u1, a, 0.07);
        const up = 0.05;
        const P0: [number, number, number] = [p0[0], p0[1] + up, p0[2]],
          P1: [number, number, number] = [p1[0], p1[1] + up, p1[2]],
          Q0: [number, number, number] = [q0[0], q0[1] + up, q0[2]],
          Q1: [number, number, number] = [q1[0], q1[1] + up, q1[2]];
        // atas
        pos.push(...P0, ...Q0, ...P1, ...Q0, ...Q1, ...P1);
        // sisi luar & dalam lis
        pos.push(...p0, ...P0, ...p1, ...P0, ...P1, ...p1);
        pos.push(...q0, ...q1, ...Q0, ...Q0, ...q1, ...Q1);
        for (let k = 0; k < 18; k++) col.push(CR.r, CR.g, CR.b);
      }
    put(L, triGeo(pos, col), 0);
  }
}
/** perahu nelayan Eufrat — REVISI v36: lambung papan HD (hullInto) + linggi haluan/buritan berukir melengkung, 3 bangku
 *  melintang (tempat awak DUDUK), lantai papan, dayung bersandar, tali tambat; deck = geladak rata (perahu pemain). */
export const FISH_BOAT = {
  keelY: -0.2,
  floorY: 0.14,
  benchY: 0.44,
  benches: [-1.9, -0.2, 1.5] as const,
};
export function fishingBoatGeo(withCargo = true, deck = false) {
  const L: THREE.BufferGeometry[] = [];
  const HULL = 0x8a5e34,
    HULL2 = 0x744c2a,
    TIE = 0x4a3018;
  const B = FISH_BOAT;
  hullInto(L, {
    halfL: 3.2,
    beam: 0.82,
    depth: 0.95,
    rise: 0.55,
    keelY: B.keelY,
    c1: HULL,
    c2: HULL2,
    inner: 0x5e3c20,
    rim: 0x4a2e16,
    band: 0x2a5aa0,
  });
  // lantai papan (5 bilah) mengikuti lebar lambung
  for (let k = -2; k <= 2; k++)
    put(L, new THREE.BoxGeometry(0.17, 0.04, 4.1 - Math.abs(k) * 0.7), k % 2 ? HULL2 : 0x7a5030, [
      k * 0.19,
      B.floorY,
      0,
    ]);
  if (deck) {
    // geladak rata (setinggi bibir bangku) untuk perahu tumpangan pemain — papan melintang + lis
    for (let k = 0; k < 9; k++) {
      const z = -2.0 + k * 0.5,
        u = z / 3.2,
        hw = 0.82 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.2)), 0.55) * 0.9;
      put(L, new THREE.BoxGeometry(hw * 2, 0.05, 0.46), k % 2 ? 0xa07448 : 0x8a6440, [0, 0.475, z]);
    }
  }
  // linggi haluan & buritan: tiang lengkung berukir + cincin ikatan + ujung berbentuk kuncup
  for (const sd of [-1, 1]) {
    for (let k = 0; k < 5; k++) {
      const e = k / 4;
      put(
        L,
        cyl(0.075 - e * 0.025, 0.085 - e * 0.025, 0.26, 7),
        0x5a3a1e,
        [0, 1.05 + e * 0.5, sd * (3.05 + e * 0.32 - e * e * 0.12)],
        [sd * (0.5 - e * 0.45), 0, 0],
      );
    }
    put(L, sph(0.09, 8, 6), 0xc89a48, [0, 1.62, sd * 3.27]);
    for (let k = 0; k < 3; k++)
      put(
        L,
        new THREE.TorusGeometry(0.1, 0.022, 4, 10),
        TIE,
        [0, 1.05 + k * 0.16, sd * (3.02 + k * 0.07)],
        [PI / 2 + sd * 0.5, 0, 0],
      );
  }
  // bangku melintang (tempat duduk awak) + penyangga
  for (const z of B.benches) {
    const u = z / 3.2,
      hw = 0.82 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.2)), 0.55) * 0.93;
    put(L, new THREE.BoxGeometry(hw * 2, 0.06, 0.32), 0xa07448, [0, B.benchY, z]);
    put(L, new THREE.BoxGeometry(0.08, B.benchY - B.floorY, 0.08), 0x5a3a1e, [
      0,
      (B.benchY + B.floorY) / 2,
      z,
    ]);
  }
  // pengait dayung (tholepin) di bibir kedua sisi
  for (const sd of [-1, 1]) put(L, cyl(0.025, 0.025, 0.22, 5), 0x3a2414, [sd * 0.74, 0.86, -1.6]);
  if (withCargo) {
    // tumpukan jaring basah di haluan (bundel lipatan + pemberat batu)
    put(
      L,
      sph(0.42, 12, 8),
      0x7a7258,
      [0.05, B.floorY + 0.14, 2.15],
      [0, 0, 0],
      [1.05, 0.38, 0.85],
    );
    for (let k = 0; k < 7; k++)
      put(L, sph(0.04, 5, 4), 0x5a5048, [
        Math.cos(k) * 0.35,
        B.floorY + 0.08,
        2.15 + Math.sin(k) * 0.3,
      ]);
    // keranjang ikan + ikan di dasar perahu
    put(L, cyl(0.3, 0.24, 0.38, 12), 0xb08a50, [0.28, B.floorY + 0.19, -0.75]);
    put(L, cyl(0.27, 0.21, 0.34, 12), 0xa07a44, [-0.3, B.floorY + 0.17, -1.15]);
    const rr = rng(3311);
    for (let k = 0; k < 9; k++)
      fishInto(
        L,
        [(rr() - 0.5) * 0.7, B.floorY + 0.05 + rr() * 0.1, 0.4 + (rr() - 0.5) * 1.1],
        rr() * TAU,
        0.9 + rr() * 0.4,
        rr() < 0.25 ? 0xd8a070 : 0xb9c6cf,
      );
    // dayung bersandar di bangku
    put(L, cyl(0.03, 0.03, 2.6, 5), 0x6a4a28, [0.42, 0.55, 0.2], [PI / 2 - 0.12, 0, 0.05]);
    put(L, new THREE.BoxGeometry(0.04, 0.2, 0.55), 0x7a5432, [0.42, 0.42, -1.1], [-0.12, 0, 0]);
  }
  return merge(L);
}

/** REVISI v35: PERAHU LAYAR (felucca) Eufrat — lambung papan 2 lapis + tiang + layar segitiga + 2 awak (juru mudi di
 *  buritan memegang kemudi, awak di tiang memegang tali layar) + lentera buritan. Sumbu panjang = z (haluan +z). */
const SAIL_CREW_LEGACY = false;
export function sailBoatGeo(crew = true) {
  const L: THREE.BufferGeometry[] = [];
  const HULL = 0x6a4428;
  // REVISI v36: lambung papan HD (loft) 2 lapis + lis tebal + pita lazuardi di bawah bibir
  hullInto(L, {
    halfL: 4.2,
    beam: 1.22,
    depth: 1.05,
    rise: 0.7,
    keelY: -0.15,
    c1: HULL,
    c2: 0x5a3820,
    inner: 0x4a2e18,
    rim: 0x3e2814,
    band: 0x2456b8,
  });
  // geladak papan
  for (let k = 0; k < 9; k++)
    put(
      L,
      new THREE.BoxGeometry(1.7 * Math.sqrt(1 - ((k - 4) / 5.2) ** 2), 0.05, 0.62),
      k % 2 ? 0x8a6440 : 0x7a5432,
      [0, 0.42, -2.5 + k * 0.62],
    );
  // haluan runcing meninggi & kemudi buritan
  put(L, cone(0.22, 1.4, 8), 0x5a3a22, [0, 1.15, 4.25], [-0.9, 0, 0]);
  put(L, new THREE.BoxGeometry(0.08, 1.6, 0.5), 0x4a3018, [0, 0.55, -4.25], [0.35, 0, 0]);
  put(L, cyl(0.04, 0.04, 1.2, 5), 0x4a3018, [0, 1.25, -3.75], [1.1, 0, 0]);
  // tiang utama berpelapis emas + boom miring + layar segitiga berumbai biru-lazuardi (HD)
  put(L, cyl(0.09, 0.13, 7.6, 10), 0x4a301a, [0, 4.2, 0.9]);
  put(L, sph(0.14, 10, 8), 0xe0b048, [0, 8.05, 0.9]);
  put(L, cyl(0.055, 0.06, 7.6, 8), 0x4a301a, [0, 4.45, 0.2], [0.82, 0, 0]);
  // layar segitiga melengkung halus + pita lazuardi di tepi bawah
  const sp = [
      0, 7.6, 3.3, 0, 1.35, -2.5, 0.26, 4.2, 0.9, 0, 7.6, 3.3, 0.26, 4.2, 0.9, 0, 1.5, 3.35, 0,
      1.35, -2.5, 0, 1.5, 3.35, 0.26, 4.2, 0.9,
    ],
    sg = new THREE.BufferGeometry();
  sg.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
  sg.computeVertexNormals();
  put(L, sg, 0xf2e6cc);
  const bp = [
      0, 1.5, -2.5, 0, 1.35, -2.5, 0, 1.68, 3.35, 0, 1.35, -2.5, 0, 1.5, 3.35, 0, 1.68, 3.35,
    ],
    bg = new THREE.BufferGeometry();
  bg.setAttribute("position", new THREE.Float32BufferAttribute(bp, 3));
  bg.computeVertexNormals();
  put(L, bg, 0x2456b8);
  // tali layar
  put(L, cyl(0.015, 0.015, 3.4, 3), 0xc8b088, [0, 2.5, -1.2], [0.75, 0, 0]);
  // muatan: peti & karung
  put(L, new THREE.BoxGeometry(0.7, 0.5, 0.7), 0x8a6038, [0.3, 0.7, 2.2]);
  put(L, sph(0.35, 8, 6), 0xd8ccb0, [-0.35, 0.65, 2.6], [0, 0, 0], [1, 0.7, 1.2]);
  // lentera buritan
  put(L, cyl(0.05, 0.05, 1.6, 5), 0x3a2a1a, [0.5, 1.2, -3.3]);
  put(L, cyl(0.15, 0.12, 0.32, 8), 0xd89a3a, [0.5, 2.1, -3.3]);
  // REVISI v50: awak berbentuk orang kini dipasang terpisah lewat sailCrew() (urukSailors.ts) — model lama dimatikan
  if (crew && SAIL_CREW_LEGACY) {
    crewInto(L, [0, 0.45, -3.2], 0, 2, 0x8a5a38, 0xe8dcc0, 0xa83a2a); // juru mudi memegang kemudi
    crewInto(L, [0.45, 0.45, 1.3], -0.5, 2, 0x9a6a44, 0xd8c8a0, 0x2a5aa0); // awak menarik tali layar
    crewInto(L, [-0.45, 0.45, -0.8], PI / 2, 1, 0xa87850, 0xc8b890, 0x2a5aa0); // penumpang duduk
  }
  return merge(L);
}

/** REVISI v37: 6 tempat tambat perahu jala di sela dermaga pelabuhan (dunia x, z, yaw) — di luar jam nelayan semua perahu
 *  jala (urukLife) BERSANDAR di sini, berjajar rapi berjarak ±4 m (tidak menumpuk). Sama dengan slot tambat statis. */
export function fishBerths(): { x: number; z: number; yaw: number }[] {
  const H = W.harborFrame();
  const YAW = W.CITY_ROT - H.a;
  return [
    { u: H.rb + 9, t: 6, d: 0.04 },
    { u: H.rb + 10.5, t: -1.6, d: -0.06 },
    { u: H.rb + 10.2, t: -13.6, d: 0.05 },
    { u: H.rb + 10, t: 13.8, d: -0.03 },
    { u: H.rb + 7.5, t: -22.6, d: 0.02 },
    { u: H.rb + 10, t: -5.4, d: -0.04 },
  ].map((b) => {
    const [x, z] = W.harborPoint(b.u, b.t);
    return { x, z, yaw: YAW + b.d };
  });
}
export function buildHarbor(group: THREE.Group, anim: ((t: number) => void)[], detail = 1) {
  const H = W.harborFrame();
  const r = rng(80331);
  const L: THREE.BufferGeometry[] = [];
  const Q = (u: number, t: number, y: number): V3 => {
    const [x, z] = W.harborPoint(u, t);
    return [x, y, z];
  };
  const YAW = CITY_ROT - H.a;
  // REVISI v80: PELABUHAN HD — dinding batu, papan dermaga, gudang, kain lapak & atap memakai tekstur PBR
  //  (balok batu, serat papan, plester, anyaman kain) yang digabung per bahan → tetap sedikit draw call.
  const kit = new PBRKit(detail),
    TMP: THREE.BufferGeometry[] = [];
  const P = (
    geo: THREE.BufferGeometry,
    col: number,
    p: V3 = [0, 0, 0],
    rr: V3 = [0, 0, 0],
    ss: V3 | number = 1,
  ) => {
    const isBox = geo.type === "BoxGeometry",
      closed = closedGeo(geo);
    put(TMP, geo, col, p, rr, ss);
    const g = TMP.pop()!;
    const sz = geoSize(g);
    const k = sz.max >= 0.2 && closed ? hdKind(col, sz, isBox) : null;
    if (k) kit.add(k, g, hdTint(k, col));
    else L.push(g);
  };
  /** kotak sejajar bingkai pelabuhan; rx = miring di sumbu tangensial LOKAL (diputar sebelum yaw) */
  const box = (
    u: number,
    t: number,
    y: number,
    wt: number,
    h: number,
    du: number,
    col: number,
    rx = 0,
  ) => {
    const g = new THREE.BoxGeometry(wt, h, du);
    if (rx) g.rotateX(rx);
    g.rotateY(YAW);
    P(g, col, Q(u, t, y));
  };
  const STONE = 0xcdb48a,
    STONE2 = 0xb89e74,
    WOOD = 0x7a5432,
    WOOD2 = 0x5e3e22,
    LAPIS = 0x2a5aa0;
  const q = H.quay,
    top = q.top,
    uc = (q.u0 + q.u1) / 2,
    du = q.u1 - q.u0,
    wt = q.t1 - q.t0;
  // ---- REVISI v83: DERMAGA BATU DIROMBAK TOTAL (lantai + tembok bawah) — BEBAS GLITCH
  //  Dulu: lempeng dasar 1.2 m + ratusan ubin paving tipis di atasnya (permukaan hampir sebidang → berkedip dari jauh),
  //  tembok depan turun 3.4 m tapi tembok samping hanya 2.1 m → di sudut depan ada LUBANG di bawah tembok samping dan
  //  kolong di antara lempeng dan lereng tebing terlihat dari sungai. Kini dermaga = SATU BLOK FONDASI PEJAL dari
  //  lantai sampai di bawah dasar sungai (FOOT) di seluruh sisinya; lantai atas = beberapa petak bertekstur HD yang
  //  BERSEBELAHAN (tidak bertumpuk) dengan puncak PERSIS di `top` (sama dengan tabrakan). Tidak ada dua permukaan
  //  sejajar yang berdekatan → tidak ada z-fighting, tidak ada celah tembus pandang.
  const FOOT = -3.2; // di bawah dasar sungai (−2.6) → kaki fondasi tak pernah menggantung
  /** kotak bertekstur jenis tertentu (dipaksa, tanpa tebakan warna) */
  const kbox = (
    k: Parameters<PBRKit["add"]>[0],
    u: number,
    t: number,
    y: number,
    wt2: number,
    h: number,
    du2: number,
    tint: number,
  ) => {
    const g = new THREE.BoxGeometry(wt2, h, du2);
    g.rotateY(YAW);
    kit.add(k, g, tint, Q(u, t, y));
  };
  const COPE = 0.7; // lebar lis batu tepi depan (rata dengan lantai)
  const LANE0 = 1.5,
    LANE1 = 2.7; // jalur lazuardi gudang → dermaga utama (rata dengan lantai)
  {
    const fH = top - FOOT,
      fy = (top + FOOT) / 2;
    // badan fondasi: lantai utama (pave) dibagi 3 lajur tangensial + jalur lazuardi + lis depan — semua rata di `top`
    const fieldU0 = q.u0,
      fieldU1 = q.u1 - COPE,
      fu = (fieldU0 + fieldU1) / 2,
      fd = fieldU1 - fieldU0;
    for (const [a, b, k, c] of [
      [q.t0, LANE0, "pave", 0xe8dcc4],
      [LANE0, LANE1, "lapis", 0xc4d0e8],
      [LANE1, q.t1, "pave", 0xe8dcc4],
    ] as const)
      kbox(k, fu, (a + b) / 2, fy, b - a, fH, fd, c);
    // lis depan: balok batu kapur lebar, rata dengan lantai, muka depan = tembok penahan sampai FOOT
    kbox("stone", q.u1 - COPE / 2, (q.t0 + q.t1) / 2, fy, wt, fH, COPE, 0xd8c29a);
    // pita emas-lazuardi tipis MENONJOL 5 cm di muka tembok depan (bukan sebidang), dipotong di tangga & jembatan
    const bandCuts: [number, number][] = [
      ...W.HARBOR_STAIRS.centers.map((c) => [c - 1.5, c + 1.5] as [number, number]),
      ...H.piers.map((p) => [p.t0 - 0.15, p.t1 + 0.15] as [number, number]),
    ];
    let segs: [number, number][] = [[q.t0 + 0.05, q.t1 - 0.05]];
    for (const [c0, c1] of bandCuts)
      segs = segs.flatMap(([s0, s1]) => {
        if (c1 <= s0 || c0 >= s1) return [[s0, s1]] as [number, number][];
        const o: [number, number][] = [];
        if (c0 - s0 > 0.3) o.push([s0, c0]);
        if (s1 - c1 > 0.3) o.push([c1, s1]);
        return o;
      });
    for (const [s0, s1] of segs) {
      kbox("lapis", q.u1 + 0.025, (s0 + s1) / 2, top - 0.32, s1 - s0, 0.2, 0.05, 0x9ab0d8);
      kbox("gold", q.u1 + 0.03, (s0 + s1) / 2, top - 0.5, s1 - s0, 0.06, 0.06, 0xfff4e0);
      // panel relief batu tua (menonjol 4 cm) di atas garis air
      for (let tt = s0 + 1.2; tt <= s1 - 1.2; tt += 2.4)
        kbox("stone", q.u1 + 0.02, tt, top - 1.4, 1.6, 0.4, 0.04, 0xb09470);
    }
    // pilaster/buttress batu di kedua sudut depan + tengah sisi samping (pejal sampai FOOT, tidak menggantung)
    for (const tt of [q.t0 - 0.45, q.t1 + 0.45]) {
      kbox("stone", q.u1 - 0.6, tt, (top + 0.25 + FOOT) / 2, 0.9, top + 0.25 - FOOT, 1.2, 0xcdb48a);
      kbox("gold", q.u1 - 0.6, tt, top + 0.29, 1.0, 0.08, 1.3, 0xfff4e0);
      kbox("stone", q.u0 + 0.6, tt, (top + 0.25 + FOOT) / 2, 0.9, top + 0.25 - FOOT, 1.2, 0xcdb48a);
      // dinding samping: lapisan bata glasir biru menonjol 5 cm di muka samping (jauh dari lantai)
      const sd = tt < 0 ? -1 : 1;
      kbox("lapis", (q.u0 + q.u1) / 2, tt - sd * 0.425, top - 0.45, 0.05, 0.3, du - 2.6, 0x9ab0d8);
    }
  }
  const S = W.HARBOR_STAIRS;
  /** rentang u render anak tangga k: bersambung rapat tanpa tumpang; jenjang 0 menempel tembok */
  const stepSpan = (k: number): [number, number] => {
    const c = q.u1 + S.start + k * S.run;
    return [k === 0 ? q.u1 : c - S.run / 2, k === S.count - 1 ? c + S.depth / 2 : c + S.run / 2];
  };
  {
    const STAIR_T = S.centers;
    for (const pr of H.piers) {
      const tc = (pr.t0 + pr.t1) / 2,
        w = pr.t1 - pr.t0;
      // balok tumpuan kayu di muka tembok tepat di bawah papan + 2 tiang penopang sampai dasar sungai
      kbox("plank", q.u1 + 0.2, tc, pr.top - 0.24, w + 0.2, 0.28, 0.4, 0x7a5432);
      for (const sd of [-1, 1])
        kbox("plank", q.u1 + 0.2, tc + sd * (w / 2 - 0.15), (pr.top - 0.38 + FOOT) / 2, 0.28, pr.top - 0.38 - FOOT, 0.28, 0x6a4a2c);
    }
    for (const tc of STAIR_T) {
      // bordes atas tangga: pelat batu 4 cm DI ATAS lantai (jelas bukan sebidang), dari lis sampai anak tangga pertama
      const landing = W.harborStairLandings().find((p) => Math.abs((p.t0 + p.t1) / 2 - tc) < 0.01)!;
      const lu0 = landing.u0,
        lu1 = q.u1; // bagian di atas fondasi
      kbox("stone", (lu0 + lu1) / 2, tc, landing.top - 0.1, landing.t1 - landing.t0, 0.2, lu1 - lu0, 0xe4d0a6);
      // bagian bordes yang menjorok ke sungai: balok pejal sampai FOOT (tanpa kolong)
      kbox("stone", (q.u1 + landing.u1) / 2, tc, (landing.top + FOOT) / 2, landing.t1 - landing.t0, landing.top - FOOT, landing.u1 - q.u1, 0xe4d0a6);
      for (const sd of [-1, 1]) {
        // pipi tangga PEJAL sampai FOOT di luar lebar anak tangga (tidak menyentuh pijakan)
        for (let k = 0; k < S.count; k++) {
          const [c0, c1] = stepSpan(k),
            ty = top + S.firstTop - k * S.rise + 0.32;
          kbox("stone", (c0 + c1) / 2, tc + sd * 1.36, (ty + FOOT) / 2, 0.3, ty - FOOT, c1 - c0, 0xb89a6e);
        }
        box(q.u1 - 0.2, tc + sd * 1.5, top + 0.45, 0.4, 0.9, 0.4, 0xe4d0a6);
        box(q.u1 - 0.2, tc + sd * 1.5, top + 0.95, 0.48, 0.12, 0.48, 0xd8a848);
        P(
          new THREE.TorusGeometry(0.16, 0.03, 4, 12),
          0xc8b088,
          Q(q.u1 + 0.18, tc + sd * 1.0, top - 0.42),
          [0, YAW + PI / 2, 0],
        );
      }
    }
  }
  // tangga batu turun ke air: tiap anak tangga balok PEJAL sampai FOOT, bersambung tanpa tumpang
  for (const [i, step] of W.harborStairSteps().entries()) {
    const k = i % S.count,
      [c0, c1] = stepSpan(k);
    if (c1 <= c0 + 0.01) continue;
    kbox("stone", (c0 + c1) / 2, (step.t0 + step.t1) / 2, (step.top + FOOT) / 2, step.t1 - step.t0, step.top - FOOT, c1 - c0, k % 2 ? 0xd8c4a0 : 0xc8b48c);
  }
  // tiang tambat batu
  for (let t = q.t0 + 2; t <= q.t1 - 2; t += 4.6) {
    if (W.HARBOR_STAIRS.centers.some((tc) => Math.abs(t - tc) < 1.7)) continue;
    if (H.piers.some((p) => t > p.t0 - 0.8 && t < p.t1 + 0.8)) continue;
    P(cyl(0.2, 0.26, 0.7, 10), 0x8a7858, Q(q.u1 - 0.5, t, top + 0.45));
    P(sph(0.24, 10, 6), 0x9a886a, Q(q.u1 - 0.5, t, top + 0.85), [0, 0, 0], [1, 0.6, 1]);
    P(new THREE.TorusGeometry(0.24, 0.035, 4, 12), 0xc8b088, Q(q.u1 - 0.5, t, top + 0.55), [
      PI / 2,
      0,
      0,
    ]);
  }
  // ---- dermaga kayu (geladak papan + balok tepi + tiang pancang + pagar tali + lentera ujung)
  const glows: THREE.Sprite[] = [];
  const lantern = (u: number, t: number, y0: number, h = 2.6) => {
    P(cyl(0.07, 0.09, h, 6), WOOD2, Q(u, t, y0 + h / 2));
    P(new THREE.BoxGeometry(0.5, 0.05, 0.08), WOOD2, Q(u, t, y0 + h - 0.05), [0, YAW, 0]);
    P(cyl(0.16, 0.13, 0.36, 8), 0xd89a3a, Q(u, t, y0 + h + 0.15));
    P(cone(0.2, 0.18, 8), 0x5a3a1e, Q(u, t, y0 + h + 0.42));
    const g = glowSprite(0xffb050, 1.3, 0.4); // REVISI v82: cahaya lentera lebih kecil, tidak menghalangi pandangan
    const [x, y, z] = Q(u, t, y0 + h + 0.15);
    g.position.set(x, y, z);
    group.add(g);
    glows.push(g);
  };
  for (const p of H.piers) {
    const tc = (p.t0 + p.t1) / 2,
      w = p.t1 - p.t0;
    for (let u = p.u0 + 0.25; u < p.u1; u += 0.5) {
      const v = 0.85 + r() * 0.25;
      box(
        u,
        tc,
        p.top - 0.05,
        w - 0.04,
        0.1,
        0.46,
        new THREE.Color(Math.round(u * 2) % 2 ? WOOD : 0x8a6440).multiplyScalar(v).getHex(),
      );
    }
    for (const sd of [-1, 1]) {
      box(
        (p.u0 + p.u1) / 2,
        tc + sd * (w / 2 - 0.08),
        p.top - 0.18,
        0.14,
        0.16,
        p.u1 - p.u0,
        WOOD2,
      );
      // REVISI v60: tiang pancang di LUAR tepi papan & menonjol 0.28 m (dulu kepala tiang sebidang papan → z-fighting)
      for (let u = Math.max(p.u0 + 0.6, H.quay.u1 + 0.6); u <= p.u1; u += 2) {
        // REVISI v83: tiang pancang hanya di atas air (dulu juga menembus lantai batu)
        P(
          cyl(0.12, 0.14, p.top + 2.88, 8),
          WOOD2,
          Q(u, tc + sd * (w / 2 + 0.1), (p.top + 0.28 - 2.6) / 2),
        );
        P(
          sph(0.125, 8, 5),
          0x4a3018,
          Q(u, tc + sd * (w / 2 + 0.1), p.top + 0.28),
          [0, 0, 0],
          [1, 0.5, 1],
        );
      }
      // tiang pagar & tali di sisi dermaga
      for (let u = p.u0 + 1.5; u <= p.u1 - 0.2; u += 3)
        P(cyl(0.06, 0.07, 1.0, 6), WOOD2, Q(u, tc + sd * (w / 2 - 0.08), p.top + 0.5));
      box(
        (p.u0 + p.u1 + 1.3) / 2,
        tc + sd * (w / 2 - 0.08),
        p.top + 0.92,
        0.04,
        0.04,
        p.u1 - p.u0 - 1.4,
        0xc8b088,
      );
    }
    lantern(p.u1 - 0.4, tc, p.top);
  }
  // ---- deretan lentera di tepi dermaga batu & di jalan belakang (penerangan malam)
  for (let t = q.t0 + 3; t <= q.t1 - 3; t += 8) lantern(q.u1 - 1.2, t + 1.1, top, 2.8);
  for (let t = q.t0 + 5; t <= q.t1 - 5; t += 9.5) lantern(q.u0 + 0.8, t, top, 3.0);
  // dua anglo besar (api betulan) di pangkal dermaga utama
  for (const t of [-2.2, 6.2]) {
    P(cyl(0.5, 0.3, 0.5, 12), 0x8a6a3a, Q(H.rb - 2.4, t, top + 1.0));
    for (let k = 0; k < 3; k++) {
      const aa = (k / 3) * TAU;
      P(
        cyl(0.05, 0.05, 1.0, 5),
        0x4a3422,
        Q(H.rb - 2.4 + Math.cos(aa) * 0.3, t + Math.sin(aa) * 0.3, top + 0.45),
      );
    }
    for (let k = 0; k < 4; k++)
      P(cyl(0.06, 0.07, 0.7, 5), 0x3a2414, Q(H.rb - 2.4, t, top + 1.26), [
        PI / 2,
        YAW + (k * PI) / 4,
        0,
      ]);
    const [x, , z] = Q(H.rb - 2.4, t, 0);
    addFire(group, anim, x, top + 1.3, z, 1.3);
  }
  // REVISI v76: GAPURA MEGAH PELABUHAN (lazuardi & emas) di pangkal dermaga utama
  {
    const gu = H.rb - 1.2,
      gt = 2.1;
    for (const sd of [-1, 1]) {
      const pt = gt + sd * 3.1;
      box(gu, pt, top + 0.25, 1.5, 0.5, 1.5, 0xdcc49c);
      box(gu, pt, top + 2.6, 1.15, 4.4, 1.15, LAPIS);
      box(gu, pt, top + 1.1, 1.24, 0.22, 1.24, 0xe0b048);
      box(gu, pt, top + 4.85, 1.36, 0.34, 1.36, 0xe8d4ac);
      box(gu, pt, top + 5.1, 1.44, 0.14, 1.44, 0xe0b048);
      P(sph(0.28, 10, 8), 0xe0b048, Q(gu, pt, top + 5.45));
    }
    box(gu, gt, top + 4.95, 7.6, 0.62, 1.1, LAPIS);
    box(gu, gt, top + 5.34, 7.9, 0.16, 1.26, 0xe0b048);
    box(gu, gt, top + 4.58, 7.4, 0.14, 1.0, 0xe0b048);
    // panji biru-emas tergantung di sisi gapura
    for (const sd of [-1, 1])
      box(gu + 0.65, gt + sd * 3.1, top + 3.2, 0.65, 1.9, 0.04, sd > 0 ? 0x2456b8 : 0xa8302a);
  }
  // ---- 4 lapak ikan: meja kayu + ikan segar berjajar + 4 tiang + atap kain bergaris (putih-lazuardi / putih-merah)
  [0, 1, 5, 6].forEach((si, n) => {
    const sl = H.solids[si]!;
    const uc2 = (sl.u0 + sl.u1) / 2,
      tc = (sl.t0 + sl.t1) / 2,
      w = sl.t1 - sl.t0,
      d = sl.u1 - sl.u0;
    box(uc2, tc, top + 0.42, w, 0.84, d, WOOD);
    box(uc2, tc, top + 0.87, w + 0.1, 0.06, d + 0.1, 0x9a7048);
    // alas daun lontar + ikan
    box(uc2, tc, top + 0.91, w - 0.3, 0.02, d - 0.3, 0x6e8a3a);
    for (let k = 0; k < 18; k++)
      fishInto(
        L,
        Q(uc2 + (r() - 0.5) * (d - 0.5), tc + (k / 17 - 0.5) * (w - 0.5), top + 0.96),
        YAW + PI / 2 + (r() - 0.5) * 0.4,
        1 + r() * 0.5,
        r() < 0.2 ? 0xd8a070 : r() < 0.3 ? 0x9aa86a : 0xb9c6cf,
      );
    for (const [a2, b2] of [
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1],
    ] as const)
      P(
        cyl(0.06, 0.07, 2.7, 6),
        WOOD2,
        Q(uc2 + a2 * (d / 2 + 0.35), tc + b2 * (w / 2 + 0.2), top + 1.35),
      );
    const C2 = n % 2 ? 0xa83a2a : LAPIS;
    for (let k = 0; k < 6; k++)
      box(
        uc2,
        tc - (w + 0.6) / 2 + (k + 0.5) * ((w + 0.6) / 6),
        top + 2.62,
        (w + 0.6) / 6,
        0.05,
        d + 1.2,
        k % 2 ? C2 : 0xeee2c4,
        -0.16,
      );
    // keranjang & kendi air di samping meja + timbangan tembaga
    P(cyl(0.3, 0.24, 0.45, 10), 0xb08a50, Q(uc2 - 0.2, sl.t1 + 0.55, top + 0.23));
    for (let k = 0; k < 4; k++)
      fishInto(
        L,
        Q(uc2 - 0.2 + (r() - 0.5) * 0.3, sl.t1 + 0.55 + (r() - 0.5) * 0.3, top + 0.5),
        r() * TAU,
        0.9,
      );
    P(sph(0.22, 10, 8), 0xb06a3a, Q(uc2 + 0.5, sl.t0 - 0.45, top + 0.22));
    P(cyl(0.02, 0.02, 0.5, 4), 0xb08840, Q(uc2, tc - w / 2 + 0.4, top + 1.15));
    P(cyl(0.14, 0.1, 0.04, 10), 0xc89a48, Q(uc2, tc - w / 2 + 0.4, top + 1.0));
    lantern(uc2 + d / 2 + 0.35, tc + w / 2 + 0.2, top + 0.0, 2.9);
  });
  // ---- REVISI v76: gudang HD bata kapur + pilaster, pita lazuardi & emas, parapet bergerigi, kanopi pintu & lentera
  for (const gi of [2, 7]) {
    const g = H.solids[gi]!,
      uc2 = (g.u0 + g.u1) / 2,
      tc = (g.t0 + g.t1) / 2,
      w = g.t1 - g.t0,
      d = g.u1 - g.u0,
      hh = gi === 7 ? 3.8 : 3.2;
    box(uc2, tc, top + hh / 2, w, hh, d, 0xc8aa7e);
    box(uc2, tc, top + 0.32, w + 0.18, 0.64, d + 0.18, 0x9a7a50);
    box(uc2, tc, top + hh - 0.65, w + 0.1, 0.28, d + 0.1, LAPIS);
    box(uc2, tc, top + hh - 0.45, w + 0.14, 0.08, d + 0.14, 0xe0b048);
    box(uc2, tc, top + hh + 0.12, w + 0.36, 0.24, d + 0.36, 0xe6d4ae);
    // pilaster sudut & parapet bergerigi
    for (const a2 of [-1, 1])
      for (const b2 of [-1, 1])
        box(
          uc2 + a2 * (d / 2 - 0.1),
          tc + b2 * (w / 2 - 0.1),
          top + hh / 2,
          0.42,
          hh + 0.1,
          0.42,
          0xead8b4,
        );
    for (let s2 = -w / 2 + 0.5; s2 <= w / 2 - 0.5; s2 += 1.3)
      for (const a2 of [-1, 1])
        box(uc2 + a2 * (d / 2 + 0.04), tc + s2, top + hh + 0.42, 0.55, 0.42, 0.3, 0xead8b4);
    // pintu cedar berbingkai & kanopi kayu
    box(g.u1 + 0.03, tc, top + 1.1, 1.55, 2.2, 0.08, 0x3a2414);
    box(g.u1 + 0.06, tc, top + 2.28, 1.9, 0.18, 0.14, 0xe0b048);
    box(g.u1 + 0.72, tc, top + 2.48, 2.8, 0.12, 1.45, WOOD2, -0.14);
    for (const sd of [-1, 1])
      P(cyl(0.06, 0.07, 2.4, 6), WOOD2, Q(g.u1 + 1.3, tc + sd * 1.15, top + 1.2));
    // jendela kisi menyala hangat
    for (const tt of [g.t0 + 1.0, g.t1 - 1.0]) {
      box(g.u1 + 0.03, tt, top + 1.85, 0.72, 0.85, 0.05, 0xffca72);
      box(g.u1 + 0.06, tt, top + 1.85, 0.06, 0.85, 0.04, WOOD2);
      box(g.u1 + 0.06, tt, top + 2.34, 0.9, 0.1, 0.1, 0xead8b4);
    }
    for (let k = 0; k < 3; k++)
      P(cyl(0.3, 0.25, 0.45, 10), 0xa88050, Q(g.u1 + 0.65, g.t0 + 0.5 + k * 0.7, top + 0.23));
    lantern(g.u1 + 1.35, tc + 1.3, top, 2.7);
  }
  // garam & karung di gudang garam, jaring tergantung pada galah
  {
    const g = H.solids[7]!;
    for (let k = 0; k < 4; k++)
      P(
        sph(0.4, 9, 6),
        0xd8ccb0,
        Q(g.u1 + 1.1, g.t1 - 0.6 - k * 0.9, top + 0.3),
        [0, 0, 0],
        [1, 0.75, 0.8],
      );
    for (const t of [g.t0 + 0.4, g.t0 + 6.4])
      P(cyl(0.07, 0.09, 2.6, 6), WOOD2, Q(g.u1 + 2.6, t, top + 1.3));
    box(g.u1 + 2.6, g.t0 + 3.4, top + 2.55, 0.06, 0.06, 6.2, 0x6a4a28, 0);
    for (let k = 0; k < 5; k++)
      box(g.u1 + 2.6, g.t0 + 1 + k * 1.2, top + 1.7, 0.03, 1.6, 1.0, 0xc8bc98);
  }
  // ---- REVISI v76: rumah juragan perahu HD (dinding berplester, pita lazuardi, kanopi berumbai & jendela hangat)
  {
    const g = H.solids[8]!,
      uc2 = (g.u0 + g.u1) / 2,
      tc = (g.t0 + g.t1) / 2,
      w = g.t1 - g.t0,
      d = g.u1 - g.u0;
    box(uc2, tc, top + 1.75, w, 3.5, d, 0xd8bc92);
    box(uc2, tc, top + 0.3, w + 0.16, 0.6, d + 0.16, 0xa88a60);
    box(uc2, tc, top + 2.9, w + 0.1, 0.3, d + 0.1, LAPIS);
    box(uc2, tc, top + 3.12, w + 0.14, 0.08, d + 0.14, 0xe0b048);
    box(uc2, tc, top + 3.6, w + 0.36, 0.24, d + 0.36, 0xead8b4);
    for (let s2 = -w / 2 + 0.5; s2 <= w / 2 - 0.5; s2 += 1.2)
      box(g.u1 + 0.06, tc + s2, top + 3.9, 0.5, 0.42, 0.3, 0xead8b4);
    box(g.u1 + 0.04, tc, top + 1.05, 1.4, 2.1, 0.08, 0x3a2414);
    box(g.u1 + 0.08, tc, top + 2.18, 1.7, 0.16, 0.14, 0xe0b048);
    box(g.u1 + 0.8, tc, top + 2.45, w + 0.4, 0.12, 1.7, LAPIS, -0.14);
    box(g.u1 + 1.55, tc, top + 2.32, w + 0.4, 0.18, 0.06, 0xe0b048);
    for (const sd of [-1, 1]) {
      box(g.u1 + 0.04, tc + sd * 1.65, top + 1.75, 0.68, 0.82, 0.05, 0xffca72);
      box(g.u1 + 0.12, tc + 1.75, top + 2.55, 0.12, 1.55, 0.05, 0x7a5432, sd * 0.62);
    }
    lantern(g.u1 + 1.5, tc - 1.6, top, 2.6);
  }
  // ---- tumpukan peti kayu & keranjang ikan di pangkal dermaga
  {
    const c = H.solids[3]!;
    for (let i = 0; i < 3; i++)
      for (let lv = 0; lv < (i === 1 ? 2 : 1); lv++)
        box(
          c.u0 + 0.5 + (i % 2) * 0.8,
          c.t0 + 0.4 + i * 0.7,
          top + 0.28 + lv * 0.56,
          0.62,
          0.54,
          0.7,
          lv ? 0x9a7048 : 0x8a6038,
        );
    for (let k = 0; k < 5; k++)
      fishInto(L, Q(c.u0 + 0.6, c.t0 + 0.6 + k * 0.3, top + 0.86), YAW + (r() - 0.5), 1);
  }
  // ---- rak jemur ikan (2 tiang + galah + ikan tergantung)
  {
    const k0 = H.solids[4]!,
      uc2 = (k0.u0 + k0.u1) / 2;
    for (const t of [k0.t0 + 0.2, k0.t1 - 0.2])
      P(cyl(0.07, 0.09, 2.2, 6), WOOD2, Q(uc2, t, top + 1.1));
    for (const h of [1.95, 1.35]) {
      const [x0, , z0] = Q(uc2, k0.t0 + 0.2, 0),
        [x1, , z1] = Q(uc2, k0.t1 - 0.2, 0);
      const len = Math.hypot(x1 - x0, z1 - z0);
      P(
        cyl(0.035, 0.035, len, 5),
        0x6a4a28,
        [(x0 + x1) / 2, top + h, (z0 + z1) / 2],
        [0, Math.atan2(x1 - x0, z1 - z0) - PI / 2, PI / 2],
      );
      for (let k = 0; k < 12; k++)
        fishInto(
          L,
          Q(uc2, k0.t0 + 0.6 + k * ((k0.t1 - k0.t0 - 1.2) / 11), top + h - 0.24),
          YAW,
          0.95,
          0xc8b088,
          true,
        );
    }
  }
  // ---- guci & gulungan tali tersebar
  for (let k = 0; k < 14; k++) {
    const u = q.u0 + 2 + r() * (du - 6),
      t = q.t0 + 1 + r() * (wt - 2);
    if (
      H.solids.some((sl) => u > sl.u0 - 1 && u < sl.u1 + 1 && t > sl.t0 - 1 && t < sl.t1 + 1) ||
      Math.abs(t - 2.1) < 2.5 ||
      Math.abs(u - (H.rb - 3)) < 1.3
    )
      continue; // REVISI v80: lorong pejalan
    if (k % 2)
      P(new THREE.TorusGeometry(0.28, 0.08, 5, 12), 0xc8b088, Q(u, t, top + 0.08), [PI / 2, 0, 0]);
    else P(sph(0.3, 9, 7), 0xb06a3a, Q(u, t, top + 0.3), [0, 0, 0], [1, 1.25, 1]);
  }
  // ---- REVISI v36: DETAIL HD PELABUHAN — bantalan alang-alang (fender) di dinding dermaga, tangga kayu di ujung dermaga
  //  kayu, derek kayu pengangkat keranjang (shaduf) di pangkal dermaga utama, gulungan tali di tiang tambat, guci air
  //  & papan nama juragan ikan berhias ikan tembaga.
  for (let t = q.t0 + 1.6; t <= q.t1 - 1.6; t += 3.2) {
    if (H.piers.some((p) => t > p.t0 - 0.6 && t < p.t1 + 0.6)) continue;
    if (Math.abs(t + 14) < 1.7 || Math.abs(t - 13.6) < 1.7) continue; // REVISI v60: jangan menembus tangga air
    P(cyl(0.16, 0.16, 0.9, 8), 0xb8984e, Q(q.u1 + 0.05, t, top - 0.75), [0, 0, 0], [1, 1, 0.7]);
    for (const dy of [-0.3, 0.3])
      P(
        cyl(0.17, 0.17, 0.05, 8),
        0x5a4020,
        Q(q.u1 + 0.05, t, top - 0.75 + dy),
        [0, 0, 0],
        [1, 1, 0.7],
      );
  }
  for (const p of H.piers) {
    const tc = (p.t0 + p.t1) / 2;
    // tangga kayu turun ke air di ujung dermaga
    for (const sd of [-0.35, 0.35])
      P(cyl(0.04, 0.04, 1.8, 5), WOOD2, Q(p.u1 + 0.1, tc + sd, p.top - 0.85));
    for (let k = 0; k < 4; k++) box(p.u1 + 0.1, tc, p.top - 0.2 - k * 0.42, 0.72, 0.05, 0.08, WOOD);
    // gulungan tali di ujung dermaga
    P(new THREE.TorusGeometry(0.22, 0.06, 5, 14), 0xc8b088, Q(p.u1 - 1.2, tc + 0.5, p.top + 0.08), [
      PI / 2,
      0,
      0,
    ]);
    P(new THREE.TorusGeometry(0.15, 0.05, 5, 12), 0xb8a078, Q(p.u1 - 1.2, tc + 0.5, p.top + 0.17), [
      PI / 2,
      0,
      0,
    ]);
  }
  {
    // derek kayu (shaduf): tiang A + lengan tuas + pemberat batu + keranjang tergantung di atas air
    const u0 = q.u1 - 1.6,
      t0 = 8.6;
    for (const sd of [-0.5, 0.5])
      P(cyl(0.1, 0.13, 3.2, 7), WOOD2, Q(u0, t0 + sd, top + 1.6), [0, YAW, sd * 0.18]);
    box(u0, t0, top + 3.15, 0.14, 0.14, 1.3, WOOD2, 0);
    {
      const g = new THREE.BoxGeometry(0.12, 0.12, 6.2);
      g.rotateX(-0.32);
      g.rotateY(YAW + PI / 2);
      P(g, 0x6a4a28, Q(u0 + 0.6, t0, top + 3.25));
    }
    P(sph(0.42, 9, 7), 0x8a7a62, Q(u0 - 2.2, t0, top + 2.35));
    P(cyl(0.012, 0.012, 1.6, 3), 0xc8b088, Q(u0 + 3.35, t0, top + 3.3));
    P(cyl(0.32, 0.25, 0.42, 10), 0xb08a50, Q(u0 + 3.35, t0, top + 2.4));
  }
  {
    // papan nama juragan ikan di depan gudang
    const g = H.solids[2]!;
    for (const tt of [g.t0 - 0.6, g.t0 + 1.6])
      P(cyl(0.06, 0.07, 2.4, 6), WOOD2, Q(g.u1 + 1.2, tt, top + 1.2));
    box(g.u1 + 1.2, g.t0 + 0.5, top + 2.15, 0.08, 0.7, 2.5, 0x2a5aa0);
    box(g.u1 + 1.22, g.t0 + 0.5, top + 2.15, 0.06, 0.55, 2.3, 0xe0caa0);
    for (let k = 0; k < 3; k++)
      fishInto(L, Q(g.u1 + 1.27, g.t0 - 0.3 + k * 0.8, top + 2.15), YAW + PI / 2, 1.2, 0xc8803a);
    // guci air & kendi di samping pintu
    for (let k = 0; k < 3; k++)
      P(
        sph(0.28, 10, 8),
        k % 2 ? 0xb06a3a : 0xa05a30,
        Q(g.u1 + 0.5, g.t1 + 0.6 + k * 0.6, top + 0.3),
        [0, 0, 0],
        [1, 1.3, 1],
      );
  }
  for (const m of kit.build(group)) m.name = m.name.replace("uruk-pbr-", "uruk-harbor-pbr-");
  const mesh = new THREE.Mesh(merge(L), lam());
  mesh.name = "uruk-harbor";
  group.add(mesh);
  // ---- 5 perahu nelayan tertambat di sela dermaga + 1 perahu layar berawak (terayun pelan)
  // REVISI v80: lambung perahu bertekstur serat papan HD (warna bilah tetap dari geometri)
  const bg = pbrUV("plank", fishingBoatGeo(true)),
    bm = pbrMaterial("plank", detail).clone();
  bm.side = THREE.DoubleSide; // lambung 2 lapis → tetap tak tembus pandang
  const sg = sailBoatGeo(true),
    sm = lam();
  const moored = [
    { u: H.rb + 9, t: 6, yaw: YAW + 0.04, sail: false },
    { u: H.rb + 10.5, t: -1.6, yaw: YAW - 0.06, sail: false },
    { u: H.rb + 10.2, t: -13.6, yaw: YAW + 0.05, sail: false },
    { u: H.rb + 10, t: 13.8, yaw: YAW - 0.03, sail: false },
    { u: H.rb + 7.5, t: -22.6, yaw: YAW + 0.02, sail: false },
    { u: H.rb + 9.5, t: 22.8, yaw: YAW + PI, sail: true },
  ].map((b, i) => {
    const m = new THREE.Mesh(b.sail ? sg : bg, b.sail ? sm : bm);
    if (b.sail) m.add(sailCrew()); // REVISI v50: awak perahu layar berbentuk orang
    const [x, , z] = Q(b.u, b.t, 0);
    m.position.set(x, -0.62, z);
    m.rotation.y = b.yaw;
    group.add(m);
    // lentera di buritan (menyala malam)
    const g = glowSprite(0xffb050, 1.8, 0.5);
    const c2 = Math.cos(b.yaw),
      s2 = Math.sin(b.yaw);
    g.position.set(x - s2 * 2.6, 1.2, z - c2 * 2.6);
    group.add(g);
    return { m, glow: g, ph: i * 2.1 };
  });
  void glows;
  // ---- REVISI v36: JADWAL — pelabuhan buka 07.00–19.00 (jual ikan). Saat tutup, meja lapak ditutup kain terpal berikat
  //  tali; 3 perahu nelayan tertambat BERANGKAT melaut (19.00–07.00) → yang di sungai = perahu kerja (urukLife).
  [0, 1, 5, 6].forEach((si) => {
    const sl = H.solids[si]!;
    const uc2 = (sl.u0 + sl.u1) / 2,
      tc = (sl.t0 + sl.t1) / 2,
      w = sl.t1 - sl.t0,
      d = sl.u1 - sl.u0;
    box(uc2, tc, top + 1.06, w + 0.2, 0.3, d + 0.2, 0x8a7a5a);
    for (const sd of [-1, 1])
      box(uc2 + sd * (d / 2 + 0.11), tc, top + 0.78, w + 0.2, 0.36, 0.03, 0x7a6a4c);
    for (let k = 0; k < 3; k++)
      box(uc2, tc - w / 2 + (k + 0.5) * (w / 3), top + 1.22, 0.04, 0.03, d + 0.24, 0xc8b088);
  });
  const tarpMesh = new THREE.Mesh(merge(L), lam());
  tarpMesh.name = "uruk-harbor-closed";
  tarpMesh.visible = false;
  group.add(tarpMesh);
  let lastOpen: boolean | null = null;
  // REVISI v80: warga berjalan di dermaga (hanya saat pelabuhan buka & pemain dekat)
  const walkers = buildWalkers(harborWalkers(), lam(), "uruk-harbor-walkers");
  group.add(walkers.group);
  const [hx, hz] = W.harborPoint(H.rb - 6, 0);
  anim.push((t) => {
    const hr = civicView.hour,
      harborOpen = jobOpen("harbor", hr),
      fishing = hr >= 0 && jobOpen("fish", hr);
    {
      const me = civicView.me,
        d2 = (hx - me[0]) ** 2 + (hz - me[1]) ** 2;
      walkers.group.visible = hr >= 0 && harborOpen && civicView.home === 0 && d2 < 130 * 130;
      if (walkers.group.visible) walkers.update(t, me);
    }
    if (lastOpen !== harborOpen) {
      lastOpen = harborOpen;
      tarpMesh.visible = !harborOpen;
    }
    // REVISI v37: selama Jelajah (jam kota ≥ 0) 5 perahu jala tertambat digantikan perahu jala HIDUP (urukLife) yang
    //  bersandar di slot yang sama di luar jam nelayan → tidak ada perahu ganda / menumpuk. Lentera hanya 17.00–05.00.
    const exploring = hr >= 0,
      lamps = !exploring || lightsOn(hr);
    for (let i = 0; i < moored.length; i++) {
      const b = moored[i]!;
      const away = exploring ? i < 5 : fishing && i < 3;
      b.m.visible = !away;
      b.glow.visible = !away && lamps;
      if (away) continue;
      b.m.position.y = -0.62 + Math.sin(t * 1.2 + b.ph) * 0.05;
      b.m.rotation.z = Math.sin(t * 0.9 + b.ph) * 0.03;
    }
  });
}