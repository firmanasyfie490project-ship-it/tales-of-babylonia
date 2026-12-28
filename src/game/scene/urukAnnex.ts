// REVISI v81 — ISI HD LAHAN PERLUASAN FASILITAS (jalur belakang & tepi samping yang dulu kosong / terbuang).
//  Tata letak & tabrakan dari W.annexLayout (urukWorld.ts); di sini hanya gambar. Benda statis masuk mesh gabungan
//  fasilitas (satu draw call per material) → tidak menambah beban.
import * as THREE from "three";
import { cone, cyl, sph, type V3 } from "./builders";
import * as W from "../urukWorld";
import { frameWriter, type FrameWriter } from "./facKit";
import { palm, rng } from "./oasisKit";
import type { PBRKit } from "./urukPBR";

const { CY, CITY_ROT } = W;
const PI = Math.PI;
const WOOD = 0x7a5432,
  WOOD2 = 0x5e3e22,
  STRAW = 0xd8b868,
  SOIL = 0x6a4a2a,
  STONE = 0xa89a82,
  LIME = 0xf0e6d0,
  CLAY = 0xb0703e,
  SACK = 0xd6c094,
  GOLD = 0xe0b048,
  WATER = 0x3a8ab8;
const HERB = [0x4a7a32, 0x5a8a3a, 0x6a9a42, 0x3e6e2c];
const FLOWER = [0xd84a5a, 0xf0c040, 0xe87a3a, 0xc85ac0, 0xf2f0e8];
const RUG = [0x9a2a2a, 0x2a4a9a, 0x7a2a6a, 0x2a7a6a, 0xb8782a];

function bed(B: FrameWriter, q: W.AnnexItem) {
  const r = rng(900 + q.v * 13);
  B.pbox("brick", q.u, q.t, CY + 0.17, q.ht * 2 + 0.3, 0.34, q.hu * 2 + 0.3, 0xb8946a);
  B.box(q.u, q.t, CY + 0.36, q.ht * 2, 0.06, q.hu * 2, SOIL);
  const nu = Math.max(1, Math.round(q.hu * 2 / 0.7)),
    nt = Math.max(1, Math.round(q.ht * 2 / 0.7));
  for (let i = 0; i < nu; i++)
    for (let j = 0; j < nt; j++) {
      const u = q.u - q.hu + (i + 0.5) * ((q.hu * 2) / nu),
        t = q.t - q.ht + (j + 0.5) * ((q.ht * 2) / nt),
        s = 0.22 + r() * 0.14;
      B.geo(new THREE.IcosahedronGeometry(s, 1), u, t, CY + 0.42 + s * 0.6, HERB[(i + j) % 4]!);
      if (r() < 0.45) B.geo(sph(0.06, 6, 4), u + 0.08, t - 0.06, CY + 0.5 + s, FLOWER[Math.floor(r() * 5)]!);
    }
}
function bench(B: FrameWriter, q: W.AnnexItem) {
  B.box(q.u, q.t, CY + 0.45, q.ht * 2, 0.08, 0.5, WOOD);
  B.box(q.u + 0.24, q.t, CY + 0.75, q.ht * 2, 0.5, 0.06, WOOD2);
  for (const e of [-1, 1]) B.box(q.u, q.t + e * (q.ht - 0.15), CY + 0.21, 0.12, 0.42, 0.44, WOOD2);
}
function pergola(B: FrameWriter, q: W.AnnexItem, vine: boolean) {
  const step = vine ? 4 : q.ht;
  for (let t = -q.ht; t <= q.ht + 0.01; t += step)
    for (const e of [-1, 1]) {
      B.geo(cyl(0.12, 0.14, q.h, 10), q.u + e * q.hu, q.t + t, CY + q.h / 2, WOOD);
      B.geo(cyl(0.2, 0.2, 0.12, 10), q.u + e * q.hu, q.t + t, CY + 0.06, STONE);
    }
  for (const e of [-1, 1]) B.box(q.u + e * q.hu, q.t, CY + q.h + 0.08, q.ht * 2 + 0.6, 0.18, 0.2, WOOD2);
  for (let t = -q.ht; t <= q.ht + 0.01; t += 0.9) B.box(q.u, q.t + t, CY + q.h + 0.22, 0.1, 0.1, q.hu * 2 + 0.6, WOOD);
  if (vine) {
    const r = rng(77);
    // rumpun daun jarang (celah cahaya) mengikuti kasau, bukan selimut hijau rapat
    for (let t = -q.ht; t <= q.ht; t += 1.35)
      for (let u = -q.hu; u <= q.hu; u += 1.6) {
        if (r() < 0.3) continue;
        B.geo(new THREE.IcosahedronGeometry(0.34 + r() * 0.2, 0), q.u + u, q.t + t, CY + q.h + 0.36, HERB[Math.floor(r() * 4)]!);
        if (r() < 0.25) B.geo(sph(0.09, 6, 4), q.u + u + 0.1, q.t + t, CY + q.h + 0.02, 0x5a2a6a);
      }
  }
}
function target(B: FrameWriter, q: W.AnnexItem) {
  for (const e of [-1, 1]) B.box(q.u + 0.15, q.t + e * 0.6, CY + 0.9, 0.1, 1.8, 0.1, WOOD2, 0.25 * e);
  B.geo(cyl(0.72, 0.72, 0.3, 20).rotateX(PI / 2).rotateY(PI / 2), q.u, q.t, CY + 1.45, STRAW);
  for (const [r, c] of [
    [0.56, 0xf0e6d0],
    [0.4, 0x2a5aa0],
    [0.24, 0xa8302a],
    [0.09, GOLD],
  ] as const)
    B.flat(cyl(r, r, 0.02, 20).rotateX(PI / 2).rotateY(PI / 2), q.u - 0.16 - (0.6 - r) * 0.01, q.t, CY + 1.45, c);
  for (let k = 0; k < 3; k++) B.box(q.u - 0.4, q.t - 0.2 + k * 0.17, CY + 1.5 - k * 0.12, 0.02, 0.02, 0.8, WOOD, 0, 0.1);
}
function hay(B: FrameWriter, q: W.AnnexItem) {
  for (let k = 0; k < 3; k++)
    B.box(q.u, q.t - q.ht / 2 + (k % 2) * q.ht, CY + 0.3 + (k === 2 ? 0.6 : 0), q.ht, 0.6, q.hu * 2, k === 2 ? 0xe0c070 : STRAW);
}
function rack(B: FrameWriter, q: W.AnnexItem) {
  for (const e of [-1, 1]) B.box(q.u, q.t + e * q.ht, CY + 1.05, 0.14, 2.1, 0.14, WOOD2);
  for (const y of [0.5, 1.6]) B.box(q.u, q.t, CY + y, q.ht * 2, 0.1, 0.14, WOOD);
  for (let k = 0; k < 6; k++) {
    const t = q.t - q.ht + 0.3 + k * ((q.ht * 2 - 0.6) / 5);
    B.geo(cyl(0.025, 0.025, 2.6, 5), q.u + 0.12, t, CY + 1.3, WOOD, 0.08);
    B.geo(cone(0.06, 0.22, 6), q.u + 0.12, t, CY + 2.7, 0xc0c4c8);
  }
}
function tent(B: FrameWriter, q: W.AnnexItem) {
  const g = new THREE.CylinderGeometry(0.02, q.hu * 1.15, q.ht * 2, 3, 1, true).rotateX(PI / 2).rotateZ(PI / 2);
  g.scale(1, q.h / q.hu / 1.15, 1);
  B.flat(g, q.u, q.t, CY + q.h * 0.48, q.v % 2 ? 0xe8dcc0 : 0xd8c8a4);
  B.box(q.u, q.t, CY + q.h, 0.12, 0.12, q.ht * 2 + 0.3, WOOD2);
  B.box(q.u - q.hu + 0.05, q.t, CY + 0.9, q.ht * 1.2, 1.8, 0.04, 0x8a2a22);
}
function sacks(B: FrameWriter, q: W.AnnexItem) {
  const r = rng(300 + Math.round(q.v * 7));
  B.box(q.u, q.t, CY + 0.07, q.ht * 2, 0.14, q.hu * 2, WOOD2);
  for (let l = 0; l < 3; l++)
    for (let i = 0; i < 3 - l; i++)
      for (let j = 0; j < 2; j++) {
        const g = new THREE.SphereGeometry(0.42, 10, 6);
        g.scale(1.25, 0.62, 0.95);
        B.geo(g, q.u - q.hu * 0.5 + j * q.hu, q.t - q.ht + 0.6 + (i + l * 0.5) * ((q.ht * 2 - 1.2) / 2), CY + 0.38 + l * 0.42, r() < 0.5 ? SACK : 0xc8b080);
      }
}
function crate(B: FrameWriter, q: W.AnnexItem) {
  const n = 1 + (Math.abs(Math.round(q.v)) % 2);
  for (let k = 0; k < n; k++) {
    const s = k ? 0.8 : 1.1,
      y = k ? 1.1 + 0.4 : 0.55;
    B.box(q.u, q.t + (k ? 0.2 : 0), CY + y, Math.min(q.ht * 2, 2.2) * s, 1.1 * s, Math.min(q.hu * 2, 2) * s, 0x9a6a3a);
    B.box(q.u - Math.min(q.hu, 1) * s - 0.01, q.t + (k ? 0.2 : 0), CY + y, 0.12, 1.12 * s, 0.03, WOOD2);
    B.geo(cyl(0.09, 0.09, 0.04, 10).rotateZ(PI / 2), q.u - Math.min(q.hu, 1) * s - 0.03, q.t + (k ? 0.2 : 0), CY + y, 0xa8302a);
  }
}
function table(B: FrameWriter, q: W.AnnexItem) {
  B.box(q.u, q.t, CY + 0.76, q.ht * 2, 0.08, q.hu * 2, 0xa8703e);
  for (const e of [-1, 1])
    for (const f of [-1, 1]) B.box(q.u + e * (q.hu - 0.12), q.t + f * (q.ht - 0.15), CY + 0.36, 0.1, 0.72, 0.1, WOOD2);
  for (const e of [-1, 1]) B.box(q.u + e * (q.hu + 0.45), q.t, CY + 0.45, q.ht * 2, 0.07, 0.36, WOOD);
  for (let k = 0; k < 3; k++) B.geo(cyl(0.1, 0.13, 0.26, 10), q.u, q.t - 0.9 + k * 0.9, CY + 0.93, CLAY);
}
function barrel(B: FrameWriter, q: W.AnnexItem) {
  for (const dt of [-0.7, 0.7]) {
    B.geo(cyl(0.48, 0.48, 1.0, 14), q.u, q.t + dt, CY + 0.5, 0x8a5a2a);
    for (const y of [0.15, 0.85]) B.geo(new THREE.TorusGeometry(0.49, 0.03, 4, 16).rotateX(PI / 2), q.u, q.t + dt, CY + y, 0x5a5040);
  }
}
function clay(B: FrameWriter, q: W.AnnexItem) {
  const g = new THREE.SphereGeometry(1, 12, 7, 0, PI * 2, 0, PI / 2);
  g.scale(q.hu, q.h, q.ht);
  B.geo(g, q.u, q.t, CY, 0x9a5a34);
  for (let k = 0; k < 4; k++) B.geo(cyl(0.18, 0.26, 0.5, 10), q.u - q.hu - 0.4, q.t - 0.9 + k * 0.6, CY + 0.25, CLAY);
}
function logs(B: FrameWriter, q: W.AnnexItem) {
  for (let l = 0; l < 3; l++)
    for (let i = 0; i < 4 - l; i++)
      B.geo(cyl(0.2, 0.2, q.ht * 2, 9).rotateX(PI / 2), q.u - 0.6 + (i + l * 0.5) * 0.4, q.t, CY + 0.2 + l * 0.34, l % 2 ? 0x6a4a2a : 0x7a5432);
}
function clothLine(B: FrameWriter, q: W.AnnexItem) {
  for (const e of [-1, 1]) B.box(q.u, q.t + e * q.ht, CY + q.h / 2, 0.12, q.h, 0.12, WOOD2);
  B.box(q.u, q.t, CY + q.h - 0.1, q.ht * 2, 0.02, 0.02, 0xd8c8a4);
  const C = [0x9a2a2a, 0x2a5aa0, 0xd8a838, 0x2a7a6a, 0x7a2a6a];
  for (let k = 0; k < 5; k++) B.flat(new THREE.BoxGeometry(1.0, 1.5, 0.02), q.u, q.t - q.ht + 0.8 + k * ((q.ht * 2 - 1.6) / 4), CY + q.h - 0.9, C[k]!);
}
function pool(B: FrameWriter, q: W.AnnexItem) {
  B.pbox("brick", q.u, q.t, CY + 0.22, q.ht * 2 + 0.5, 0.44, q.hu * 2 + 0.5, 0xc8b08a);
  B.box(q.u, q.t, CY + 0.47, q.ht * 2 + 0.6, 0.06, q.hu * 2 + 0.6, LIME);
  B.flat(new THREE.BoxGeometry(q.ht * 2 - 0.1, 0.04, q.hu * 2 - 0.1), q.u, q.t, CY + 0.38, WATER);
  for (const [du, dt] of [
    [-0.8, -2],
    [0.6, 1.4],
    [-0.3, 2.8],
  ] as const) {
    B.flat(cyl(0.34, 0.34, 0.015, 12), q.u + du, q.t + dt, CY + 0.41, 0x4a8a3a);
    B.geo(sph(0.1, 6, 4), q.u + du, q.t + dt, CY + 0.47, 0xf0a0c0);
  }
}
function rug(B: FrameWriter, q: W.AnnexItem) {
  const c = RUG[Math.abs(Math.round(q.v)) % 5]!;
  B.flat(new THREE.BoxGeometry(q.ht * 2, 0.02, q.hu * 2), q.u, q.t, CY + 0.055, c);
  B.flat(new THREE.BoxGeometry(q.ht * 2 - 0.5, 0.022, q.hu * 2 - 0.5), q.u, q.t, CY + 0.056, 0xe0c070);
  B.flat(new THREE.BoxGeometry(q.ht * 2 - 0.8, 0.024, q.hu * 2 - 0.8), q.u, q.t, CY + 0.057, c);
  for (let k = 0; k < 3; k++)
    B.geo(cyl(0.2, 0.2, 1.6, 10).rotateX(PI / 2), q.u + q.hu + 0.35, q.t - 1 + k * 0.7, CY + 0.2, RUG[(k + 2) % 5]!);
}
function jar(B: FrameWriter, q: W.AnnexItem) {
  for (const dt of [-0.3, 0.3]) {
    B.geo(new THREE.SphereGeometry(0.4, 12, 8), q.u, q.t + dt, CY + 0.45, CLAY);
    B.geo(cyl(0.16, 0.2, 0.22, 10), q.u, q.t + dt, CY + 0.88, 0x9a5a30);
  }
}

/** gambar seluruh isi lahan perluasan tiap fasilitas */
export function buildAnnex(L: THREE.BufferGeometry[], kit: PBRKit, fires: V3[]) {
  void fires;
  for (const F of W.facilities()) {
    const at = (u: number, t: number) => W.toWorld(...W.facPoint(F, u, t));
    const B = frameWriter(L, at, CITY_ROT - F.a, kit, {});
    for (const q of W.annexLayout(F)) {
      switch (q.kind) {
        case "axbed":
          bed(B, q);
          break;
        case "axpalm": {
          const [x, z] = at(q.u, q.t);
          palm(L, x, CY, z, q.h, rng(4100 + Math.round(q.v * 17 + q.t * 3)), 1);
          B.geo(cyl(0.7, 0.8, 0.3, 12), q.u, q.t, CY + 0.15, 0xb8946a);
          break;
        }
        case "axbench":
          bench(B, q);
          break;
        case "axpergola":
          pergola(B, q, false);
          break;
        case "axvine":
          pergola(B, q, true);
          break;
        case "axtarget":
          target(B, q);
          break;
        case "axhay":
          hay(B, q);
          break;
        case "axrack":
          rack(B, q);
          break;
        case "axtent":
          tent(B, q);
          break;
        case "axsacks":
          sacks(B, q);
          break;
        case "axcrate":
          crate(B, q);
          break;
        case "axtable":
          table(B, q);
          break;
        case "axbarrel":
          barrel(B, q);
          break;
        case "axclay":
          clay(B, q);
          break;
        case "axlog":
          logs(B, q);
          break;
        case "axline":
          clothLine(B, q);
          break;
        case "axpool":
          pool(B, q);
          break;
        case "axrug":
          rug(B, q);
          break;
        case "axjar":
          jar(B, q);
          break;
      }
    }
  }
}