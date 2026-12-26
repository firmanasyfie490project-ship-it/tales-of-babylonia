// REVISI v70 — FASILITAS UMUM URUK & JALAN PERBATASAN (ditambahkan pada open world Arena Enkidu / Uruk)
//  · RUMAH SAKIT URUK  : bangsal beratap (6 ranjang linen, rak guci obat, meja tabib Rukkhadevata), kebun herbal & sumur
//  · BARAK MILITER     : lapangan latihan (boneka jerami, sasaran panah), 3 tenda prajurit, pondok komandan, rak senjata,
//                        tiang panji — tempat kerja Arthur & Heracles, markas barisan Il Capitano
//  · BARISAN CAPITANO  : 24 prajurit dalam SATU InstancedMesh, mengikuti rencana jalan Capitano (squadPlan) — siang berbaris
//                        dari barak ke halaman istana & kembali, malam berjaga dalam formasi di barak
//  · JALAN PERBATASAN  : dari ujung dua jembatan samping lurus ke GERBANG BATAS wilayah yang masih terkunci (palang &
//                        pagar sayap padat, anglo menyala malam), badan jalan menyatu dengan tanah (W.urukSurfaceY)
//  Semua tata letak & tabrakan berasal dari urukWorld.ts (facilities(), BORDER_ROADS) — yang digambar = yang ditabrak.
//  Geometri statis digabung per material (merge) → beberapa draw call saja. Animasi lewat daftar `anim` (tanpa useFrame).
import * as THREE from "three";
import { cone, cyl, sph, type V3 } from "./builders";
import { addFire, merge, put } from "./oasisKit";
import * as W from "../urukWorld";
import { civicView, squadPlan } from "../urukCivic";
import { residentPose, blankPose, RES_WALK } from "../urukRoutes";
import { GUARD_HIP, guardGeo, guardLegGeo, WAR_FACE } from "./urukLife";
import { faceMaterial } from "./npcFace";

const { CY, CITY_ROT } = W;
const lam = () => new THREE.MeshLambertMaterial({ vertexColors: true });

/** penulis kotak & benda pada kerangka lokal (u maju, t samping) yang diputar `yaw` di titik dunia `at(u,t)` */
function frameWriter(L: THREE.BufferGeometry[], at: (u: number, t: number) => [number, number], yaw: number) {
  const Q = (u: number, t: number, y: number): V3 => {
    const [x, z] = at(u, t);
    return [x, y, z];
  };
  return {
    Q,
    /** kotak: lebar wt (arah t), tinggi h, dalam du (arah u); y = pusat */
    box(u: number, t: number, y: number, wt: number, h: number, du: number, col: number, rx = 0, rz = 0) {
      const g = new THREE.BoxGeometry(wt, h, du);
      if (rx) g.rotateX(rx);
      if (rz) g.rotateZ(rz);
      g.rotateY(yaw);
      put(L, g, col, Q(u, t, y));
    },
    geo(g: THREE.BufferGeometry, u: number, t: number, y: number, col: number, rx = 0, rz = 0) {
      if (rx) g.rotateX(rx);
      if (rz) g.rotateZ(rz);
      g.rotateY(yaw);
      put(L, g, col, Q(u, t, y));
    },
  };
}

function buildHospital(F: W.Facility, L: THREE.BufferGeometry[], fires: V3[]) {
  const B = frameWriter(L, (u, t) => W.toWorld(...W.facPoint(F, u, t)), CITY_ROT - F.a);
  const WASH = 0xece0c8,
    WASH2 = 0xd8c8a8,
    WOOD = 0x7a5432,
    WOOD2 = 0x5e3e22,
    LINEN = 0xf4efe2,
    LAPIS = 0x2a5aa0,
    GREEN = 0x5a8a3a;
  // lantai bata bangsal (bidang sendiri di atas tanah kota)
  B.box(-3.9, -4, CY + 0.1, 20.8, 0.1, 12.8, 0xc8a882);
  for (const b of F.solids) {
    const y0 = CY + 0.05;
    if (b.kind === "wall") {
      B.box(b.u, b.t, y0 + b.h / 2, b.ht * 2, b.h, b.hu * 2, WASH);
      B.box(b.u, b.t, y0 + b.h - 1.1, b.ht * 2 + 0.06, 0.35, b.hu * 2 + 0.06, LAPIS);
      B.box(b.u, b.t, y0 + 0.3, b.ht * 2 + 0.08, 0.6, b.hu * 2 + 0.08, WASH2);
    } else if (b.kind === "col") {
      B.geo(cyl(0.26, 0.3, b.h, 10), b.u, b.t, y0 + b.h / 2, WASH);
      B.box(b.u, b.t, y0 + b.h - 0.15, 0.7, 0.3, 0.7, LAPIS);
    } else if (b.kind === "bed") {
      B.box(b.u, b.t, y0 + 0.25, b.ht * 2, 0.12, b.hu * 2, WOOD);
      for (const du of [-1, 1]) for (const dt of [-1, 1]) B.box(b.u + du * (b.hu - 0.08), b.t + dt * (b.ht - 0.08), y0 + 0.12, 0.08, 0.25, 0.08, WOOD2);
      B.box(b.u + 0.05, b.t, y0 + 0.39, b.ht * 2 - 0.1, 0.16, b.hu * 2 - 0.2, LINEN);
      B.box(b.u - b.hu + 0.35, b.t, y0 + 0.52, b.ht * 2 - 0.3, 0.12, 0.42, 0xffffff);
      B.box(b.u + 0.5, b.t, y0 + 0.49, b.ht * 2 - 0.08, 0.04, 0.9, 0x6a8ab0);
    } else if (b.kind === "rack") {
      B.box(b.u, b.t - 0.25, y0 + b.h / 2, 0.08, b.h, b.hu * 2, WOOD2);
      for (const yy of [0.5, 1.25, 2.0]) {
        B.box(b.u, b.t, y0 + yy, b.ht * 2, 0.06, b.hu * 2, WOOD);
        for (let k = 0; k < 9; k++) {
          const col = [0xb06a3a, 0x8a5a2a, 0xd8b080, 0x4a7a9a][(k + yy * 4) % 4 | 0]!;
          B.geo(cyl(0.12, 0.16, 0.34, 8), b.u - b.hu + 0.35 + k * ((b.hu * 2 - 0.7) / 8), b.t, y0 + yy + 0.2, col);
        }
      }
    } else if (b.kind === "desk") {
      B.box(b.u, b.t, y0 + 0.85, b.ht * 2, 0.1, b.hu * 2, WOOD);
      for (const du of [-1, 1]) for (const dt of [-1, 1]) B.box(b.u + du * (b.hu - 0.1), b.t + dt * (b.ht - 0.1), y0 + 0.4, 0.1, 0.8, 0.1, WOOD2);
      B.geo(cyl(0.18, 0.12, 0.16, 10), b.u, b.t - 0.4, y0 + 0.98, 0x9a9488);
      B.geo(cyl(0.03, 0.03, 0.3, 6), b.u + 0.05, b.t - 0.4, y0 + 1.1, WOOD2, 0.4);
      for (let k = 0; k < 3; k++) B.geo(sph(0.07, 6, 5), b.u - 0.3 + k * 0.25, b.t + 0.5, y0 + 0.97, GREEN);
    } else if (b.kind === "herb") {
      B.box(b.u, b.t, y0 + b.h / 2, b.ht * 2, b.h, b.hu * 2, 0x6a4a2e);
      B.box(b.u, b.t, y0 + b.h + 0.01, b.ht * 2 - 0.2, 0.02, b.hu * 2 - 0.2, 0x4a3420);
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 4; j++)
          B.geo(sph(0.28, 7, 5), b.u - b.hu + 0.6 + i * ((b.hu * 2 - 1.2) / 2), b.t - b.ht + 0.6 + j * ((b.ht * 2 - 1.2) / 3), y0 + b.h + 0.2, [GREEN, 0x7aa04a, 0x8a7ab8][(i + j) % 3]!);
    } else if (b.kind === "well") {
      B.geo(cyl(b.hu, b.hu + 0.1, b.h, 14), b.u, b.t, y0 + b.h / 2, 0xb8a080);
      B.geo(cyl(b.hu - 0.25, b.hu - 0.25, 0.04, 14), b.u, b.t, y0 + b.h - 0.15, 0x3a6a8a);
      for (const dt of [-1, 1]) B.box(b.u, b.t + dt * (b.ht - 0.1), y0 + b.h + 0.8, 0.12, 1.6, 0.12, WOOD);
      B.box(b.u, b.t, y0 + b.h + 1.6, b.ht * 2, 0.12, 0.12, WOOD);
    }
  }
  // atap datar ber-parapet + emperan depan
  B.box(-3.9, -4, CY + 5.2, 21.6, 0.4, 13.6, 0xd8c8a8);
  B.box(-3.9, -4, CY + 5.55, 21.6, 0.3, 0.4, WASH2);
  B.box(3.2, -4, CY + 4.6, 21, 0.12, 2.2, 0xb06a3a, 0.08);
  // papan tanda (bulan sabit hijau = tabib) & 2 anglo depan
  B.box(4.4, 7.6, CY + 1.2, 0.14, 2.4, 0.14, WOOD2);
  B.box(4.4, 7.6, CY + 2.5, 1.6, 0.9, 0.1, 0xece0c8);
  B.geo(cyl(0.3, 0.3, 0.12, 14), 4.46, 7.6, CY + 2.5, GREEN, PI / 2);
  for (const t of [-14.8, 6.8]) {
    B.geo(cyl(0.32, 0.18, 0.9, 10), 3.4, t, CY + 0.5, 0x8a6a3a);
    fires.push(B.Q(3.4, t, CY + 1.05));
  }
}

function buildBarracks(F: W.Facility, L: THREE.BufferGeometry[], fires: V3[]) {
  const B = frameWriter(L, (u, t) => W.toWorld(...W.facPoint(F, u, t)), CITY_ROT - F.a);
  const WOOD = 0x7a5432,
    WOOD2 = 0x5e3e22,
    MUD = 0xb89870,
    RED = 0x9a2a22,
    GOLD = 0xe0b048,
    BRONZE = 0xb07a3a,
    STRAW = 0xd8b868;
  // lapangan tanah padat (bidang sendiri) & batas batu kecil di keliling
  B.box(0, 0, CY + 0.1, 59, 0.06, 31, 0xa88a62);
  for (let k = 0; k < 30; k++) {
    const t = -29 + k * 2;
    for (const u of [-15.6, 15.6]) B.box(u, t, CY + 0.15, 0.6, 0.2, 0.4, 0xc8b08a);
  }
  for (const b of F.solids) {
    const y0 = CY + 0.1;
    if (b.kind === "tent") {
      const hw = b.ht,
        a = Math.atan2(b.h - 0.3, hw);
      const sl = Math.hypot(hw, b.h - 0.3);
      for (const sd of [-1, 1])
        B.box(b.u, b.t + (sd * hw) / 2, y0 + (b.h - 0.3) / 2 + 0.15, sl + 0.2, 0.08, b.hu * 2, [0xe8dcc0, 0xc8b898][(sd + 1) / 2]!, 0, sd * a);
      B.box(b.u, b.t, y0 + b.h - 0.1, 0.16, 0.16, b.hu * 2 + 0.3, WOOD2);
      B.box(b.u + b.hu, b.t, y0 + 0.9, 1.0, 1.8, 0.04, 0x3a2a1a);
      B.box(b.u, b.t, y0 + 0.03, b.ht * 2 - 0.4, 0.05, b.hu * 2 - 0.4, RED);
    } else if (b.kind === "hut") {
      B.box(b.u, b.t, y0 + b.h / 2, b.ht * 2, b.h, b.hu * 2, MUD);
      B.box(b.u, b.t, y0 + b.h + 0.2, b.ht * 2 + 0.6, 0.4, b.hu * 2 + 0.6, WOOD2);
      B.box(b.u - b.hu - 0.03, b.t, y0 + 1.2, 1.4, 2.4, 0.06, 0x3a2414);
      B.box(b.u - b.hu - 0.05, b.t, y0 + 2.7, 2.2, 0.5, 0.08, GOLD);
      for (const dt of [-3, 3]) B.box(b.u - b.hu - 0.03, b.t + dt, y0 + 2.2, 0.8, 0.6, 0.06, 0x2a1a10);
    } else if (b.kind === "rack") {
      for (const dt of [-1, 1]) B.box(b.u, b.t + dt * (b.ht - 0.1), y0 + b.h / 2, 0.14, b.h, 0.14, WOOD2);
      B.box(b.u, b.t, y0 + 1.7, b.ht * 2, 0.1, 0.12, WOOD);
      B.box(b.u, b.t, y0 + 0.4, b.ht * 2, 0.1, 0.5, WOOD);
      for (let k = 0; k < 7; k++) {
        const t = b.t - b.ht + 0.45 + k * ((b.ht * 2 - 0.9) / 6);
        B.geo(cyl(0.03, 0.03, 2.6, 5), b.u - 0.12, t, y0 + 1.3, WOOD, -0.12);
        B.geo(cone(0.06, 0.25, 5), b.u - 0.28, t, y0 + 2.7, BRONZE, -0.12);
      }
      for (const dt of [-0.9, 0.9]) B.geo(cyl(0.5, 0.5, 0.08, 14), b.u + 0.32, b.t + dt, y0 + 0.95, dt < 0 ? BRONZE : RED, 0, PI / 2);
    } else if (b.kind === "dummy") {
      B.box(b.u, b.t, y0 + 0.9, 0.14, 1.8, 0.14, WOOD2);
      B.geo(cyl(0.3, 0.26, 0.9, 9), b.u, b.t, y0 + 1.2, STRAW);
      B.geo(sph(0.22, 8, 6), b.u, b.t, y0 + 1.85, STRAW);
      B.box(b.u, b.t, y0 + 1.45, 1.4, 0.1, 0.1, WOOD);
    } else if (b.kind === "target") {
      for (const dt of [-0.6, 0.6]) B.box(b.u + 0.2, b.t + dt, y0 + 0.9, 0.1, 1.8, 0.1, WOOD2, 0.2);
      B.geo(cyl(0.8, 0.8, 0.22, 18), b.u, b.t, y0 + 1.4, STRAW, PI / 2);
      B.geo(cyl(0.55, 0.55, 0.24, 16), b.u, b.t, y0 + 1.4, RED, PI / 2);
      B.geo(cyl(0.28, 0.28, 0.26, 14), b.u, b.t, y0 + 1.4, GOLD, PI / 2);
    } else if (b.kind === "banner") {
      B.geo(cyl(0.1, 0.12, b.h, 8), b.u, b.t, y0 + b.h / 2, WOOD2);
      B.box(b.u + 0.06, b.t + 0.8, y0 + b.h - 1.3, 1.5, 2.4, 0.04, RED);
      B.box(b.u + 0.07, b.t + 0.8, y0 + b.h - 1.0, 0.7, 0.7, 0.05, GOLD);
      B.geo(sph(0.16, 8, 6), b.u, b.t, y0 + b.h + 0.1, GOLD);
    }
  }
  // anglo jaga di depan pondok komandan & di sudut lapangan
  for (const [u, t] of [[4.6, -19.5], [4.6, 26]] as const) {
    B.geo(cyl(0.36, 0.2, 0.9, 10), u, t, CY + 0.55, 0x8a6a3a);
    fires.push(B.Q(u, t, CY + 1.1));
  }
}

function buildBorderRoads(L: THREE.BufferGeometry[], fires: V3[]) {
  const roadP: number[] = [],
    roadC: number[] = [],
    idx: number[] = [];
  const cA = new THREE.Color(0xc0a274),
    cB = new THREE.Color(0xa88a60),
    cE = new THREE.Color(0x8a7050);
  for (const b of W.BORDER_ROADS) {
    const c = Math.cos(b.a),
      sn = Math.sin(b.a);
    const loc = (al: number, lat: number): [number, number] => [c * al - sn * lat, sn * al + c * lat];
    // pita jalan mengikuti permukaan (W.urukSurfaceY) — 7 titik melintang, tiap 2 m memanjang
    const LAT = [-1, -0.8, -0.4, 0, 0.4, 0.8, 1].map((k) => k * (W.BORDER_HALF + 0.3));
    const base = roadP.length / 3;
    const nA = Math.ceil((b.r1 - b.r0) / 2);
    for (let i = 0; i <= nA; i++) {
      const al = b.r0 + ((b.r1 - b.r0) * i) / nA;
      for (let j = 0; j < LAT.length; j++) {
        const [f, s] = loc(al, LAT[j]!);
        const [x, z] = W.toWorld(f, s);
        roadP.push(x, W.urukSurfaceY(x, z) + 0.09, z);
        const edge = j === 0 || j === LAT.length - 1;
        const col = edge ? cE : ((i >> 1) + j) % 3 === 0 ? cB : cA;
        roadC.push(col.r, col.g, col.b);
      }
    }
    for (let i = 0; i < nA; i++)
      for (let j = 0; j < LAT.length - 1; j++) {
        const a0 = base + i * LAT.length + j,
          a1 = a0 + LAT.length;
        idx.push(a0, a1, a0 + 1, a0 + 1, a1, a1 + 1);
      }
    // gerbang batas: 2 menara bata, ambang berpanji, pintu kayu tertutup + palang, pagar sayap kayu runcing
    const yaw = CITY_ROT - b.a;
    const B = frameWriter(L, (u, t) => W.toWorld(...loc(u, t)), yaw);
    const gy = (lat: number) => {
      const [f, s] = loc(b.r1, lat);
      const [x, z] = W.toWorld(f, s);
      return W.urukSurfaceY(x, z);
    };
    const G = W.BORDER_GATE,
      y0 = gy(0);
    for (const sd of [-1, 1]) {
      const tl = sd * (G.open + 1.6);
      const ty = Math.min(gy(tl), y0) - 0.6;
      B.box(b.r1, tl, ty + (G.h + 0.6) / 2, 3.2, G.h + 0.6, 3.2, 0xa8643a);
      B.box(b.r1, tl, ty + G.h + 0.85, 3.6, 0.5, 3.6, 0xd8c8a8);
      B.box(b.r1 - 1.62, tl, ty + G.h - 1.4, 2.2, 0.5, 0.05, 0x2a5aa0);
      fires.push(B.Q(b.r1 - 2.1, tl, y0 + 3.2));
    }
    B.box(b.r1, 0, y0 + G.h - 0.6, G.open * 2 + 0.4, 1.0, 1.4, 0x8a5a32);
    B.box(b.r1 - 0.72, 0, y0 + G.h - 0.6, G.open * 1.4, 0.6, 0.05, 0xe0b048);
    for (let k = 0; k < 10; k++) {
      const t = -G.open + 0.5 + k * ((G.open * 2 - 1) / 9);
      B.box(b.r1, t, y0 + (G.h - 1.1) / 2, 1.0, G.h - 1.1, 0.24, k % 2 ? 0x6a4428 : 0x7a5232);
    }
    for (const hy of [1.2, 3.2]) B.box(b.r1 - 0.25, 0, y0 + hy, G.open * 2, 0.3, 0.2, 0x3a2414);
    B.box(b.r1 - 0.8, 0, y0 + 1.6, G.open * 2.2, 0.22, 0.22, 0xc8a050, 0, 0.5);
    B.box(b.r1 - 0.8, 0, y0 + 1.6, G.open * 2.2, 0.22, 0.22, 0xc8a050, 0, -0.5);
    for (const sd of [-1, 1])
      for (let t = G.open + 3.4; t < G.wing; t += 0.85) {
        const yy = gy(sd * t);
        B.geo(cyl(0.16, 0.2, 3.2, 6), b.r1, sd * t, yy + 1.4, 0x6a4428);
        B.geo(cone(0.18, 0.4, 6), b.r1, sd * t, yy + 3.2, 0x5a3a20);
      }
    // batu penanda jarak tiap 30 m (di bahu jalan)
    for (let al = b.r0 + 20; al < b.r1 - 15; al += 30) {
      const [f, s] = loc(al, W.BORDER_HALF + 1.4);
      const [x, z] = W.toWorld(f, s);
      B.box(al, W.BORDER_HALF + 1.4, W.urukSurfaceY(x, z) + 0.45, 0.5, 1.1, 0.4, 0xd8c8a8);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(roadP, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(roadC, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
const PI = Math.PI;

/** jumlah prajurit dalam barisan Capitano (4 lajur × 6 baris) */
export const SQUAD_N = 24;
/** REVISI v72: prajurit yang BERLATIH di lapangan barak (menusuk boneka jerami & berduel berpasangan) */
export const TRAIN_N = 11;

function buildSquad(group: THREE.Group, anim: ((t: number) => void)[]) {
  const plan = squadPlan();
  // REVISI v72: prajurit barisan = MODEL PRAJURIT URUK yang sama dengan patroli kota (zirah sisik, pauldron, jubah,
  //  perisai beroset, helm berjambul, wajah anime) + 2 KAKI BERSENDI yang melangkah (dulu satu patung kaku yang digeser).
  const NT = SQUAD_N + TRAIN_N;
  const mk = (geo: THREE.BufferGeometry, n: number, mat: THREE.Material, name: string) => {
    const m = new THREE.InstancedMesh(geo, mat, n);
    m.name = name;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false;
    m.visible = false;
    group.add(m);
    return m;
  };
  const mesh = mk(guardGeo(0x8a1c1c, false), NT, lam(), "uruk-capitano-squad");
  const legM = mk(guardLegGeo(), NT * 2, lam(), "uruk-squad-legs");
  const faceM = mk(WAR_FACE, NT, faceMaterial(), "uruk-squad-face");
  faceM.renderOrder = 2;
  const parts = [mesh, legM, faceM];
  const hip = new THREE.Matrix4(),
    rot = new THREE.Matrix4(),
    lm = new THREE.Matrix4();
  /** tulis badan + wajah + 2 kaki prajurit k (kaki diayun swing radian, kiri/kanan berlawanan) */
  const writeSoldier = (k: number, M: THREE.Matrix4, swL: number, swR: number) => {
    mesh.setMatrixAt(k, M);
    faceM.setMatrixAt(k, M);
    for (let j = 0; j < 2; j++) {
      lm.copy(M)
        .multiply(hip.makeTranslation(j ? 0.1 : -0.1, GUARD_HIP, 0))
        .multiply(rot.makeRotationX(j ? swR : swL));
      legM.setMatrixAt(k * 2 + j, lm);
    }
  };
  // posisi latihan di lapangan barak (kerangka fasilitas u, t, arah hadap)
  const TR: { u: number; t: number; fu: number; ft: number; duel: boolean; ph: number }[] = [];
  for (let k = 0; k < 5; k++) TR.push({ u: -2.2, t: 2 + k * 5, fu: -1, ft: 0, duel: false, ph: k * 0.9 });
  for (const u of [0.5, 5])
    for (const t of [-6.5, -1.5])
      for (const sd of [-1, 1])
        if (TR.length < TRAIN_N) TR.push({ u, t: t + sd * 1.15, fu: 0, ft: -sd, duel: true, ph: (u + t) * 0.7 + (sd > 0 ? PI : 0) });
  const Bk = W.facilities().find((F) => F.id === "barracks")!;
  // arah hadap formasi jaga di barak: dari titik kumpul ke tengah lapangan
  const [hf0, hs0] = W.facPoint(Bk, 8, -8),
    [hf1, hs1] = W.facPoint(Bk, 0, -8);
  const homeDir: [number, number] = [(hf1 - hf0) / 8, (hs1 - hs0) / 8];
  const S = Array.from({ length: SQUAD_N }, () => ({ f: NaN, s: NaN, y: CY, yaw: 0, ff: NaN, fs: NaN, mv: 0, st: 0, pf: 0, ps: 0 }));
  const lead = blankPose(),
    lag = blankPose();
  let lastDir: [number, number] = homeDir;
  let tPrev = -1;
  const m4 = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    e = new THREE.Euler(),
    v = new THREE.Vector3(),
    one = new THREE.Vector3(1, 1, 1);
  /** slot formasi di belakang titik (f,s) yang menghadap dir */
  const slot = (k: number, f: number, s: number, dir: [number, number], o: [number, number]) => {
    const row = Math.floor(k / 4),
      col = (k % 4) - 1.5,
      back = 1.9 + row * 1.5;
    o[0] = f - dir[0] * back - dir[1] * col * 1.45;
    o[1] = s - dir[1] * back + dir[0] * col * 1.45;
    return o;
  };
  const tgt: [number, number] = [0, 0];
  anim.push((t) => {
    const dt = tPrev < 0 ? 0 : Math.min(0.1, t - tPrev);
    tPrev = t;
    const hr = civicView.hour;
    if (hr < 0 || civicView.home !== 0) {
      for (const m of parts) m.visible = false;
      return;
    }
    residentPose(plan, hr, lead);
    const [lx, lz] = W.toWorld(lead.f, lead.s);
    const me = civicView.me;
    const [bx, bz] = W.toWorld(...W.facPoint(Bk, 0, 0));
    const nearLead = (lx - me[0]) ** 2 + (lz - me[1]) ** 2 < 190 * 190,
      nearYard = (bx - me[0]) ** 2 + (bz - me[1]) ** 2 < 170 * 170;
    if (!nearLead && !nearYard) {
      for (const m of parts) m.visible = false;
      return;
    }
    for (const m of parts) m.visible = true;
    // --- PRAJURIT LATIHAN (06.00–19.00): tusukan tombak ke boneka jerami & duel berpasangan, kaki kuda-kuda
    const drill = hr >= 6 && hr < 19;
    for (let i = 0; i < TRAIN_N; i++) {
      const T = TR[i]!,
        k = SQUAD_N + i;
      if (!drill || !nearYard) {
        m4.makeScale(0, 0, 0);
        writeSoldier(k, m4, 0, 0);
        continue;
      }
      const cyc = t * (T.duel ? 2.6 : 2.1) + T.ph,
        thrust = Math.max(0, Math.sin(cyc)) ** 2,
        step = T.duel ? Math.sin(cyc * 0.5) * 0.35 : 0;
      const [f0, s0] = W.facPoint(Bk, T.u + T.fu * (thrust * 0.35 + step), T.t + T.ft * (thrust * 0.35 + step));
      const [x, z] = W.toWorld(f0, s0);
      const [ax, az] = W.toWorld(...W.facPoint(Bk, T.u + T.fu * 5, T.t + T.ft * 5));
      const yawT = Math.atan2(ax - x, az - z);
      e.set(0.05 + thrust * 0.22, yawT, 0);
      m4.compose(v.set(x, CY + 0.1 + Math.abs(Math.sin(cyc * 0.5)) * 0.02, z), q.setFromEuler(e), one);
      writeSoldier(k, m4, -0.45 - thrust * 0.25, 0.4 + thrust * 0.15);
    }
    if (lead.moving) lastDir = [lead.dirF, lead.dirS];
    const atHome = lead.inside || Math.hypot(lead.f - plan.work[0], lead.s - plan.work[1]) < 0.5;
    for (let k = 0; k < SQUAD_N; k++) {
      const P = S[k]!,
        row = Math.floor(k / 4),
        col = (k % 4) - 1.5;
      let face: [number, number];
      if (lead.inside) {
        slot(k, plan.work[0], plan.work[1], homeDir, tgt);
        face = homeDir;
      } else {
        // pose Capitano beberapa saat lalu = jejak yang sedang dilewati baris ini
        residentPose(plan, hr - (1.9 + row * 1.5) / RES_WALK, lag);
        if (lag.moving) {
          tgt[0] = lag.f - lag.dirS * col * 1.4;
          tgt[1] = lag.s + lag.dirF * col * 1.4;
          face = [lag.dirF, lag.dirS];
        } else if (atHome || Math.hypot(lag.f - plan.work[0], lag.s - plan.work[1]) < 0.5) {
          slot(k, plan.work[0], plan.work[1], homeDir, tgt);
          face = homeDir;
        } else {
          slot(k, lead.f, lead.s, lastDir, tgt);
          face = lastDir;
        }
      }
      if (Number.isNaN(P.f) || Math.hypot(tgt[0] - P.f, tgt[1] - P.s) > 25) {
        P.f = tgt[0];
        P.s = tgt[1];
      } else {
        const dx = tgt[0] - P.f,
          ds = tgt[1] - P.s,
          d = Math.hypot(dx, ds),
          step = Math.min(d, 2.4 * dt);
        if (d > 1e-4) {
          P.f += (dx / d) * step;
          P.s += (ds / d) * step;
        }
        P.mv += ((d > 0.12 ? 1 : 0) - P.mv) * Math.min(1, dt * 6);
        if (d > 0.12) face = [dx / d, ds / d];
      }
      const [x, z] = W.toWorld(P.f, P.s);
      if (Number.isNaN(P.ff) || Math.abs(P.ff - P.f) + Math.abs(P.fs - P.s) > 0.3) {
        const fy = W.exploreFloor(x, z);
        if (fy < W.BLOCK && fy > -50) P.y = fy;
        P.ff = P.f;
        P.fs = P.s;
      }
      const [ax, az] = W.toWorld(P.f + face[0], P.s + face[1]);
      let want = Math.atan2(ax - x, az - z),
        dy = want - P.yaw;
      dy = ((dy + PI * 3) % (PI * 2)) - PI;
      P.yaw += dy * Math.min(1, dt * 5);
      want = P.yaw;
      // langkah kaki disamakan dengan jarak tempuh (kaki menapak, tidak meluncur)
      P.st += Math.hypot(P.f - P.pf, P.s - P.ps) * 3.6;
      P.pf = P.f;
      P.ps = P.s;
      const sw = Math.sin(P.st) * 0.55 * P.mv;
      const bob = Math.abs(Math.cos(P.st)) * 0.05 * P.mv;
      e.set(0.03 * P.mv, want, 0);
      m4.compose(v.set(x, P.y + bob, z), q.setFromEuler(e), one);
      writeSoldier(k, m4, sw, -sw);
    }
    for (const m of parts) m.instanceMatrix.needsUpdate = true;
  });
}

/** bangun semua fasilitas v70 ke `group` (dipanggil sekali bersama detail kota) */
export function buildFacilities(group: THREE.Group, anim: ((t: number) => void)[]) {
  const L: THREE.BufferGeometry[] = [];
  const fires: V3[] = [];
  for (const F of W.facilities()) (F.id === "hospital" ? buildHospital : buildBarracks)(F, L, fires);
  const roads = buildBorderRoads(L, fires);
  const m = new THREE.Mesh(merge(L), lam());
  m.name = "uruk-facilities";
  group.add(m);
  const rm = new THREE.Mesh(roads, new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  rm.name = "uruk-border-roads";
  group.add(rm);
  for (const [x, y, z] of fires) addFire(group, anim, x, y, z, 0.9);
  buildSquad(group, anim);
}