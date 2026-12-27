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
import { civicView, squadLeaders, type SquadLeader } from "../urukCivic";
import { residentPose, blankPose, onPatrol, RES_WALK } from "../urukRoutes";
import { buildStaff, type StaffSpec } from "./urukGovStaff";
import { GUARD_HIP, guardGeo, guardLegGeo, indexed, WAR_FACE } from "./urukLife";
import { faceMaterial } from "./npcFace";

const { CY, CITY_ROT } = W;
/** permukaan lapangan barak (bidang tanah padat) */
const y0Floor = CY + 0.02;
const lam = () => new THREE.MeshLambertMaterial({ vertexColors: true });

/** penulis kotak & benda pada kerangka lokal (u maju, t samping) yang diputar `yaw` di titik dunia `at(u,t)` */
function frameWriter(
  L: THREE.BufferGeometry[],
  at: (u: number, t: number) => [number, number],
  yaw: number,
) {
  const Q = (u: number, t: number, y: number): V3 => {
    const [x, z] = at(u, t);
    return [x, y, z];
  };
  return {
    Q,
    /** kotak: lebar wt (arah t), tinggi h, dalam du (arah u); y = pusat */
    box(
      u: number,
      t: number,
      y: number,
      wt: number,
      h: number,
      du: number,
      col: number,
      rx = 0,
      rz = 0,
    ) {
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

/** yaw dunia untuk arah (du, dt) di kerangka fasilitas F */
function facYaw(F: W.Facility, du: number, dt: number) {
  const [x0, z0] = W.toWorld(...W.facPoint(F, 0, 0)),
    [x1, z1] = W.toWorld(...W.facPoint(F, du, dt));
  return Math.atan2(x1 - x0, z1 - z0);
}
/** spesifikasi staf statis (perawat, tabib, pasien, pengawal) di titik fasilitas (u, t) */
function facStaff(
  F: W.Facility,
  out: StaffSpec[],
  u: number,
  t: number,
  y: number,
  du: number,
  dt: number,
  kind: StaffSpec["kind"],
  sit: boolean,
  act: StaffSpec["act"],
  lie = false,
) {
  const [x, z] = W.toWorld(...W.facPoint(F, u, t));
  out.push({
    x,
    z,
    y,
    yaw: facYaw(F, du, dt),
    kind,
    sit,
    act,
    seed: out.length * 4.7 + u * 0.31 + t * 0.17 + 9,
    lie,
  });
}

/** rak kayu bertingkat berisi guci / tablet di sepanjang sumbu terpanjang kotak b */
function shelfRack(
  B: ReturnType<typeof frameWriter>,
  b: W.FacSolid,
  y0: number,
  front: 1 | -1,
  jar: number[],
) {
  const alongT = b.ht > b.hu,
    len = (alongT ? b.ht : b.hu) * 2,
    dep = (alongT ? b.hu : b.ht) * 2;
  const P = (a: number, d: number): [number, number] =>
    alongT ? [b.u + d, b.t + a] : [b.u + a, b.t + d];
  const BX = (a: number, d: number, y: number, wl: number, h: number, wd: number, col: number) => {
    const [u, t] = P(a, d);
    if (alongT) B.box(u, t, y, wl, h, wd, col);
    else B.box(u, t, y, wd, h, wl, col);
  };
  // punggung, sisi, 4 papan
  BX(0, -front * (dep / 2 - 0.04), y0 + b.h / 2, len, b.h, 0.06, 0x5e3e22);
  for (const e of [-1, 1]) BX(e * (len / 2 - 0.05), 0, y0 + b.h / 2, 0.08, b.h, dep, 0x6a4428);
  const nS = 4;
  for (let k = 0; k < nS; k++) {
    const yy = y0 + 0.12 + (k * (b.h - 0.3)) / (nS - 1);
    BX(0, 0, yy, len - 0.1, 0.05, dep, 0x8a5a32);
    if (k === nS - 1) continue;
    const n = Math.floor((len - 0.4) / 0.34);
    for (let i = 0; i < n; i++) {
      const a = -len / 2 + 0.3 + i * 0.34;
      const [u, t] = P(a, front * 0.02);
      const c = jar[(i + k * 3) % jar.length]!;
      if ((i + k) % 4 === 3) B.box(u, t, yy + 0.12, 0.22, 0.2, 0.22, 0xd8c8a0);
      else B.geo(cyl(0.09, 0.11, 0.24 + ((i * 7 + k) % 3) * 0.05, 8), u, t, yy + 0.16, c);
    }
  }
}

function buildHospital(
  F: W.Facility,
  L: THREE.BufferGeometry[],
  Lroof: THREE.BufferGeometry[],
  fires: V3[],
) {
  const yaw = CITY_ROT - F.a,
    at = (u: number, t: number) => W.toWorld(...W.facPoint(F, u, t));
  const B = frameWriter(L, at, yaw),
    RF = frameWriter(Lroof, at, yaw);
  const WASH = 0xf2e8d4,
    WASH2 = 0xf6f0e2,
    DADO = 0x8aa88a,
    WOOD = 0x7a5432,
    WOOD2 = 0x5e3e22,
    LINEN = 0xf6f2e8,
    LAPIS = 0x2a5aa0,
    GREEN = 0x4a8a4a,
    GOLD = 0xe0b048;
  const JAR = [0xb8704a, 0x8a5a3a, 0x5a8a5a, 0xd8c8a0, 0x2a5aa0, 0xa8643a];
  // halaman berpaving (top CY+0.02) & lantai gedung (top CY+0.035) — bidang bertingkat, tidak berkedip
  B.box(0, 0, CY + 0.005, 60.4, 0.03, 30.6, 0xd8c4a0);
  B.box(3, 0, CY + 0.02, 53.2, 0.03, 22.2, 0xe8dcc4);
  // jalan setapak gerbang → pintu
  B.box(-11.8, 0, CY + 0.012, 3.4, 0.03, 6.8, 0xeadcc0);
  // permadani hijau di ruang konsultasi & jalur bangsal
  for (const c of [-2.6, 8.6]) B.box(c, 21, CY + 0.045, 3.2, 0.02, 5.4, 0x3e6a4a);
  B.box(3, -17.8, CY + 0.045, 9.4, 0.02, 19, 0xd8ccb0);
  const y0 = CY + 0.035;
  for (const b of F.solids) {
    const wt = b.ht * 2,
      du = b.hu * 2;
    if (b.kind === "cwall") {
      B.box(b.u, b.t, CY + b.h / 2, wt, b.h, du, 0xe4d4b4);
      B.box(b.u, b.t, CY + b.h + 0.08, wt + 0.12, 0.16, du + 0.12, 0xf6eedc);
      B.box(b.u, b.t, CY + 0.35, wt + 0.04, 0.7, du + 0.04, 0xc8a070);
    } else if (b.kind === "post") {
      B.box(b.u, b.t, CY + b.h / 2, wt, b.h, du, 0xe8dcc0);
      B.box(b.u, b.t, CY + b.h + 0.12, wt + 0.2, 0.24, du + 0.2, GOLD);
      B.geo(cyl(0.36, 0.22, 0.5, 10), b.u, b.t, CY + b.h + 0.5, 0x8a6a3a);
      fires.push(B.Q(b.u, b.t, CY + b.h + 0.78));
    } else if (b.kind === "wall" || b.kind === "inwall") {
      const ext = b.kind === "wall";
      B.box(b.u, b.t, CY + b.h / 2, wt, b.h, du, ext ? WASH : WASH2);
      B.box(b.u, b.t, CY + 0.6, wt + 0.05, 1.2, du + 0.05, ext ? 0xc8a070 : DADO);
      B.box(b.u, b.t, CY + 3.8, wt + 0.04, 0.22, du + 0.04, ext ? LAPIS : GREEN);
      if (ext) B.box(b.u, b.t, CY + b.h + 0.1, wt + 0.2, 0.2, du + 0.2, 0xf6eedc);
      // jendela: relung gelap + kisi cedar di kedua muka dinding luar, tiap 4 m
      if (ext) {
        const alongT = b.ht > b.hu,
          len = alongT ? wt : du;
        for (let a = -len / 2 + 2; a <= len / 2 - 2; a += 4) {
          // tak ada jendela di pertemuan dinding sekat
          const ta = alongT ? b.t + a : 0,
            ua = alongT ? 0 : b.u + a;
          if (
            alongT
              ? Math.abs(Math.abs(ta) - 9) < 1.3
              : Math.abs(ua - 1) < 1.3 || Math.abs(ua - 3) < 1.3
          )
            continue;
          for (const e of [-1, 1]) {
            const off = (alongT ? b.hu : b.ht) + 0.03;
            const u = alongT ? b.u + e * off : b.u + a,
              t = alongT ? b.t + a : b.t + e * off;
            if (alongT) {
              B.box(u, t, CY + 2.7, 1.3, 1.2, 0.03, 0x2a1e14);
              B.box(u + e * 0.02, t, CY + 3.34, 1.5, 0.1, 0.04, WOOD);
              B.box(u + e * 0.02, t, CY + 2.06, 1.5, 0.1, 0.06, 0xf6eedc);
              for (const k of [-0.4, 0, 0.4])
                B.box(u + e * 0.02, t + k, CY + 2.7, 0.06, 1.2, 0.04, WOOD);
            } else {
              B.box(u, t, CY + 2.7, 0.03, 1.2, 1.3, 0x2a1e14);
              B.box(u, t + e * 0.02, CY + 3.34, 0.04, 0.1, 1.5, WOOD);
              B.box(u, t + e * 0.02, CY + 2.06, 0.06, 0.1, 1.5, 0xf6eedc);
              for (const k of [-0.4, 0, 0.4])
                B.box(u + k, t + e * 0.02, CY + 2.7, 0.04, 1.2, 0.06, WOOD);
            }
          }
        }
      }
    } else if (b.kind === "counter") {
      B.box(b.u, b.t, y0 + b.h / 2, wt, b.h, du, WOOD);
      B.box(b.u, b.t, y0 + b.h + 0.03, wt + 0.12, 0.06, du + 0.12, 0xb88a5a);
      B.box(b.u, b.t - b.ht - 0.02, y0 + 0.55, 0.03, 0.4, du - 0.4, LAPIS);
      for (let k = 0; k < 4; k++)
        B.box(b.u - 1.8 + k * 1.2, b.t, y0 + b.h + 0.09, 0.3, 0.06, 0.42, 0xc89a6a);
    } else if (b.kind === "rack") {
      shelfRack(
        B,
        b,
        y0,
        b.u > 12 ? -1 : b.t > 25 ? -1 : b.u < -7 ? 1 : b.u < 1 && b.u > 0 ? -1 : 1,
        JAR,
      );
    } else if (b.kind === "bench") {
      B.box(b.u, b.t, y0 + 0.42, wt, 0.08, du, 0x8a5a32);
      for (const e of [-1, 1])
        B.box(b.u + e * (b.hu - 0.25), b.t, y0 + 0.19, wt - 0.1, 0.38, 0.12, WOOD2);
    } else if (b.kind === "desk") {
      B.box(b.u, b.t, y0 + b.h - 0.04, wt, 0.08, du, 0x9a6a42);
      for (const eu of [-1, 1])
        for (const et of [-1, 1])
          B.box(
            b.u + eu * (b.hu - 0.1),
            b.t + et * (b.ht - 0.1),
            y0 + (b.h - 0.08) / 2,
            0.1,
            b.h - 0.08,
            0.1,
            WOOD2,
          );
      // alat medis: lumpang, mangkuk ramuan, guci, gulungan resep
      B.geo(cyl(0.12, 0.09, 0.14, 10), b.u, b.t - b.ht * 0.4, y0 + b.h + 0.07, 0x8a7a6a);
      B.geo(cyl(0.015, 0.02, 0.22, 5), b.u + 0.05, b.t - b.ht * 0.4, y0 + b.h + 0.18, WOOD, 0.5);
      B.geo(sph(0.11, 10, 6), b.u - 0.25, b.t + b.ht * 0.3, y0 + b.h + 0.05, GREEN);
      B.geo(cyl(0.08, 0.1, 0.22, 8), b.u + 0.3, b.t + b.ht * 0.35, y0 + b.h + 0.11, 0xb8704a);
      B.geo(cyl(0.04, 0.04, 0.45, 8), b.u, b.t + b.ht * 0.6, y0 + b.h + 0.04, 0xeadcc0, 0, PI / 2);
    } else if (b.kind === "bed") {
      const headLow = b.t < -17.75; // deret A: kepala di dinding sisi (t kecil)
      const hT = headLow ? b.t - b.ht + 0.3 : b.t + b.ht - 0.3;
      for (const eu of [-1, 1])
        for (const et of [-1, 1])
          B.box(
            b.u + eu * (b.hu - 0.06),
            b.t + et * (b.ht - 0.06),
            y0 + 0.22,
            0.08,
            0.44,
            0.08,
            WOOD2,
          );
      B.box(b.u, b.t, y0 + 0.4, wt, 0.1, du, WOOD);
      B.box(b.u, b.t, y0 + 0.52, wt - 0.08, 0.14, du - 0.08, LINEN);
      B.box(b.u, hT, y0 + 0.64, 0.5, 0.1, du - 0.2, 0xffffff);
      B.box(b.u, headLow ? b.t - b.ht + 0.04 : b.t + b.ht - 0.04, y0 + 0.55, 0.08, 0.9, du, WOOD);
    } else if (b.kind === "herb") {
      B.box(b.u, b.t, CY + b.h / 2, wt, b.h, du, 0x9a6a42);
      B.box(b.u, b.t, CY + b.h - 0.02, wt - 0.2, 0.06, du - 0.2, 0x5a3e22);
      for (let a = -b.ht + 0.5; a < b.ht - 0.3; a += 0.7)
        for (const e of [-0.9, 0, 0.9])
          B.geo(
            cone(0.16, 0.42, 5),
            b.u + e,
            b.t + a,
            CY + b.h + 0.18,
            (a * 3 + e) % 2 > 0.6 ? 0x6a9a3a : GREEN,
          );
    } else if (b.kind === "well") {
      B.geo(cyl(0.8, 0.85, b.h, 14), b.u, b.t, CY + b.h / 2, 0xc8b08a);
      B.geo(cyl(0.62, 0.62, 0.04, 14), b.u, b.t, CY + b.h - 0.1, 0x3a5a6a);
      for (const e of [-1, 1]) B.box(b.u, b.t + e * 0.75, CY + 1.4, 0.1, 2.0, 0.1, WOOD2);
      B.box(b.u, b.t, CY + 2.4, 1.8, 0.12, 0.14, WOOD);
    }
  }
  // selimut pasien (ranjang terisi) — hijau herbal pucat menutupi badan
  for (const [u, t, low] of HOSP_PATIENTS) {
    const fT = low ? -24.3 : -11.35,
      dir = low ? -1 : 1;
    B.box(u, fT + dir * 0.78, y0 + 0.66, 1.4, 0.16, 0.86, 0xb8d0b0);
    void t;
  }
  // lampu minyak dinding (api kecil) di tiap ruang
  for (const [u, t] of [
    [-4, 8.2],
    [-4, -8.2],
    [7.6, -0.0],
    [-7.4, -12.5],
    [13.4, -18],
    [-2.6, 26],
    [8.6, 26],
  ] as const) {
    B.geo(cyl(0.12, 0.08, 0.14, 8), u, t, CY + 2.1, 0x8a6a3a);
    fires.push(B.Q(u, t, CY + 2.18));
  }
  // kursi (tabib, pasien konsultasi, perawat jaga)
  for (const [u, t] of [
    [-6.35, -17.5],
    [-2.6, 24.35],
    [8.6, 24.35],
    [-2.6, 21.85],
    [8.6, 21.85],
  ] as const) {
    B.box(u, t, y0 + 0.21, 0.46, 0.42, 0.46, WOOD2);
    B.box(u, t, y0 + 0.45, 0.5, 0.06, 0.5, 0x3e6a4a);
  }
  // papan nama di atas pintu depan: lazuardi berbingkai emas + lambang daun hijau
  B.box(-8.85, 0, CY + 4.6, 4.2, 0.9, 0.08, LAPIS);
  B.box(-8.9, 0, CY + 4.6, 4.4, 0.12, 0.06, GOLD);
  B.geo(sph(0.28, 10, 6), -8.92, 0, CY + 4.6, GREEN);
  // ATAP datar gedung (disembunyikan saat pemain di dalam) + tembok pembatas atap & ujung balok kayu
  RF.box(3, 0, CY + 5.55, 54.6, 0.3, 23.6, 0xd8c8a8);
  for (const e of [-1, 1]) {
    RF.box(3, e * 27.05, CY + 5.95, 0.4, 0.5, 23.6, 0xe8dcc0);
    RF.box(3 + e * 11.55, 0, CY + 5.95, 54.6, 0.5, 0.4, 0xe8dcc0);
  }
  for (let t = -26; t <= 26; t += 1.6)
    RF.geo(cyl(0.11, 0.11, 0.7, 6), -8.75, t, CY + 5.2, WOOD2, PI / 2);
}
/** ranjang yang ditempati pasien (u, t, deret A?) — dipakai selimut & staf */
const HOSP_PATIENTS: [number, number, boolean][] = [
  [-6, -25.3, true],
  [0, -25.3, true],
  [3, -25.3, true],
  [6, -25.3, true],
  [12, -25.3, true],
  [-3, -10.3, false],
  [0, -10.3, false],
  [10, -10.3, false],
  [13, -10.3, false],
];
/** staf rumah sakit: always (pasien rawat inap, pengawal gerbang), day (06–18), night (18–06) */
function hospitalStaff(F: W.Facility) {
  const always: StaffSpec[] = [],
    day: StaffSpec[] = [],
    night: StaffSpec[] = [];
  const Y = CY + 0.035,
    BED = Y + 0.6,
    SEAT = Y + 0.12;
  for (const [u, , low] of HOSP_PATIENTS)
    facStaff(
      F,
      always,
      u,
      low ? -24.45 : -11.2,
      BED,
      0,
      low ? 1 : -1,
      "patient",
      false,
      "idle",
      true,
    );
  // 1 PRAJURIT menjaga gerbang rumah sakit (menghadap jalan melingkar)
  facStaff(F, always, -14.3, 3.1, CY + 0.02, -1, 0, "guard", false, "spear");
  // --- SIANG: perawat bangsal (merawat pasien dengan mangkuk ramuan), meja jaga, pendaftaran, peracik obat,
  //     2 tabib konsultasi + pasiennya, pasien antre di bangku
  facStaff(F, day, 3.95, -23.7, Y, -0.6, -1, "nurse", false, "hold");
  facStaff(F, day, -6, -12.25, Y, 0, 1, "nurse", false, "hold");
  facStaff(F, day, 10.9, -12.3, Y, -0.7, 1, "nurse", false, "gesture");
  facStaff(F, day, -6.35, -17.5, SEAT, -1, 0, "nurse", true, "write");
  facStaff(F, day, -3, 6.3, Y, 0, -1, "nurse", false, "write");
  facStaff(F, day, 6.35, 0, Y, 1, 0, "nurse", false, "count");
  for (const c of [-2.6, 8.6]) {
    facStaff(F, day, c, 24.35, SEAT, 0, -1, "doctor", true, c < 0 ? "write" : "gesture");
    facStaff(F, day, c, 21.85, SEAT, 0, 1, "patient", true, "listen");
  }
  for (const u of [-6, -4.4, -2.6]) facStaff(F, day, u, -8.3, SEAT, 0, 1, "patient", true, "idle");
  facStaff(F, day, -4.5, -5.3, SEAT, 0, 1, "patient", true, "listen");
  // --- MALAM (shift malam): perawat jaga di meja bangsal & berkeliling ranjang, tabib jaga di ruang konsultasi 1,
  //     perawat pendaftaran
  facStaff(F, night, -6.35, -17.5, SEAT, -1, 0, "nurse", true, "write");
  facStaff(F, night, 6.9, -23.6, Y, -0.6, -1, "nurse", false, "hold");
  facStaff(F, night, -2.6, 24.35, SEAT, 0, -1, "doctor", true, "read");
  facStaff(F, night, -3, 6.3, Y, 0, -1, "nurse", false, "read");
  facStaff(F, night, -6, -8.3, SEAT, 0, 1, "patient", true, "idle");
  return { always, day, night };
}

function buildBarracks(F: W.Facility, L: THREE.BufferGeometry[], fires: V3[]) {
  const B = frameWriter(L, (u, t) => W.toWorld(...W.facPoint(F, u, t)), CITY_ROT - F.a);
  const WOOD = 0x7a5432,
    WOOD2 = 0x5e3e22,
    LOG = 0x8a6a44,
    MUD = 0xc4a47a,
    MUD2 = 0xa8865e,
    RED = 0x9a2a22,
    GOLD = 0xe0b048,
    BRONZE = 0xb07a3a,
    STRAW = 0xd8b868,
    LAPIS = 0x2a5aa0;
  // REVISI v73: lapangan tanah padat (top CY+0.02), arena duel berpasir & jalur gerbang (top CY+0.035) — kaki prajurit
  //  menapak tepat di permukaan ini (dulu lapangan 13 cm di atas tanah → kaki prajurit barisan "hilang")
  B.box(0, 0, CY + 0.005, 60.4, 0.03, 30.8, 0xa88a62);
  B.box(2.2, 0, CY + 0.025, 10.5, 0.02, 7.4, 0xc4a87c);
  B.box(-11, 0, CY + 0.025, 8.4, 0.02, 9, 0xb89a70);
  for (const [u, t] of [
    [1, -22],
    [1, -13],
    [1, 24],
  ] as const)
    B.box(u, t, CY + 0.025, 5.6, 0.02, 8.4, 0x9a7e58);
  const y0 = CY + 0.02;
  for (const b of F.solids) {
    const wt = b.ht * 2,
      du = b.hu * 2;
    if (b.kind === "fence") {
      // PAGAR KAYU RUNCING: tiang kayu tiap 0,45 m + 2 palang + kaki batu
      const alongT = b.ht > b.hu,
        len = alongT ? wt : du;
      B.box(b.u, b.t, CY + 0.2, wt + 0.1, 0.4, du + 0.1, 0x9a8a6a);
      for (let a = -len / 2 + 0.22; a < len / 2; a += 0.45) {
        const u = alongT ? b.u : b.u + a,
          t = alongT ? b.t + a : b.t,
          hh = b.h - 0.25 + Math.abs(Math.sin(a * 7.3)) * 0.2;
        B.geo(cyl(0.16, 0.18, hh, 6), u, t, CY + hh / 2, Math.round(a / 0.45) & 1 ? LOG : 0x7a5a38);
        B.geo(cone(0.17, 0.35, 6), u, t, CY + hh + 0.17, 0x6a4a2a);
      }
      for (const hy of [0.9, 2.0]) {
        const off = 0.22;
        for (const e of [-1, 1])
          if (alongT) B.box(b.u + e * off, b.t, CY + hy, len, 0.14, 0.1, WOOD2);
          else B.box(b.u, b.t + e * off, CY + hy, 0.1, 0.14, len, WOOD2);
      }
    } else if (b.kind === "post") {
      B.geo(cyl(0.5, 0.55, b.h, 8), b.u, b.t, CY + b.h / 2, LOG);
      B.geo(cone(0.55, 0.6, 8), b.u, b.t, CY + b.h + 0.3, 0x6a4a2a);
      B.geo(cyl(0.38, 0.22, 0.5, 10), b.u - 0.6, b.t, CY + 2.4, 0x8a6a3a);
      fires.push(B.Q(b.u - 0.6, b.t, CY + 2.68));
    } else if (b.kind === "tower") {
      // MENARA JAGA: 4 kaki kayu, lantai jaga, pagar, atap ilalang
      for (const eu of [-1, 1])
        for (const et of [-1, 1])
          B.geo(
            cyl(0.14, 0.18, b.h, 6),
            b.u + eu * (b.hu - 0.2),
            b.t + et * (b.ht - 0.2),
            CY + b.h / 2,
            LOG,
          );
      B.box(b.u, b.t, CY + 4.2, wt + 0.3, 0.16, du + 0.3, WOOD);
      for (const e of [-1, 1]) {
        B.box(b.u, b.t + e * (b.ht + 0.1), CY + 4.75, 0.08, 0.9, du + 0.3, WOOD2);
        B.box(b.u + e * (b.hu + 0.1), b.t, CY + 4.75, wt + 0.3, 0.9, 0.08, WOOD2);
      }
      B.geo(cone(Math.max(b.hu, b.ht) * 1.55, 1.6, 4), b.u, b.t, CY + b.h + 0.4, STRAW, 0, 0);
      for (let k = 0; k < 6; k++)
        B.box(b.u + b.hu + 0.2, b.t, CY + 0.4 + k * 0.7, 0.6, 0.06, 0.08, WOOD2);
    } else if (b.kind === "hall" || b.kind === "hut" || b.kind === "armory" || b.kind === "store") {
      // bangunan bata lumpur berplester: dinding, kaki batu, pita (merah asrama / lazuardi komandan), atap kayu menjorok,
      //  ujung balok, pintu & jendela di muka depan (−u, menghadap lapangan)
      const band = b.kind === "hut" ? LAPIS : b.kind === "armory" ? BRONZE : RED;
      B.box(b.u, b.t, CY + b.h / 2, wt, b.h, du, b.kind === "store" ? MUD2 : MUD);
      B.box(b.u, b.t, CY + 0.35, wt + 0.08, 0.7, du + 0.08, 0x9a8462);
      B.box(b.u, b.t, CY + b.h - 0.6, wt + 0.06, 0.3, du + 0.06, band);
      B.box(b.u, b.t, CY + b.h + 0.14, wt + 0.9, 0.28, du + 0.9, WOOD2);
      B.box(b.u, b.t, CY + b.h + 0.36, wt + 0.5, 0.16, du + 0.5, 0x8a6a48);
      for (let a = -b.ht + 0.6; a < b.ht; a += 1.2)
        B.geo(cyl(0.1, 0.1, 0.6, 6), b.u - b.hu - 0.25, b.t + a, CY + b.h - 0.15, LOG, PI / 2);
      const fu = b.u - b.hu - 0.025;
      const doors = b.kind === "hall" ? [-7.5, 0, 7.5] : [0];
      for (const d of doors) {
        B.box(fu, b.t + d, y0 + 1.15, 1.5, 2.3, 0.05, 0x2a1a10);
        B.box(fu - 0.03, b.t + d, y0 + 2.42, 1.9, 0.22, 0.08, WOOD);
        for (const e of [-1, 1])
          B.box(fu - 0.03, b.t + d + e * 0.85, y0 + 1.15, 0.16, 2.3, 0.08, WOOD);
      }
      for (let a = -b.ht + 1.6; a < b.ht - 1; a += 2.6) {
        if (doors.some((d) => Math.abs(a - d) < 1.6)) continue;
        B.box(fu, b.t + a, y0 + 2.2, 0.9, 0.7, 0.05, 0x2a1a10);
        B.box(fu - 0.03, b.t + a, y0 + 1.8, 1.1, 0.08, 0.1, WOOD);
      }
      if (b.kind === "hut") {
        B.box(fu - 0.05, b.t, y0 + 3.05, 2.4, 0.5, 0.08, GOLD);
      }
      if (b.kind === "armory") {
        // perisai tergantung & tombak bersandar di muka gudang senjata
        for (let k = 0; k < 4; k++)
          B.geo(
            cyl(0.42, 0.42, 0.06, 14),
            fu - 0.06,
            b.t - 3 + k * 2,
            y0 + 2.9,
            k % 2 ? BRONZE : RED,
            0,
            PI / 2,
          );
        for (let k = 0; k < 9; k++) {
          B.geo(
            cyl(0.028, 0.028, 2.7, 5),
            fu - 0.35,
            b.t - 3.6 + k * 0.9,
            y0 + 1.33,
            WOOD,
            0,
            0.13,
          );
          B.geo(cone(0.06, 0.25, 5), fu - 0.52, b.t - 3.6 + k * 0.9, y0 + 2.75, 0xdcdcd4, 0, 0.13);
        }
      }
    } else if (b.kind === "trough") {
      B.box(b.u, b.t, CY + b.h / 2, wt, b.h, du, 0xb8a888);
      B.box(b.u, b.t, CY + b.h - 0.1, wt - 0.2, 0.04, du - 0.2, 0x3a6a8a);
    } else if (b.kind === "tent") {
      const hw = b.ht,
        a = Math.atan2(b.h - 0.3, hw);
      const sl = Math.hypot(hw, b.h - 0.3);
      for (const sd of [-1, 1])
        B.box(
          b.u,
          b.t + (sd * hw) / 2,
          y0 + (b.h - 0.3) / 2 + 0.15,
          sl + 0.2,
          0.08,
          b.hu * 2,
          [0xe8dcc0, 0xc8b898][(sd + 1) / 2]!,
          0,
          sd * a,
        );
      B.box(b.u, b.t, y0 + b.h - 0.1, 0.16, 0.16, b.hu * 2 + 0.3, WOOD2);
      for (const e of [-1, 1])
        B.box(b.u + e * b.hu, b.t, y0 + (b.h - 0.1) / 2, 0.12, b.h - 0.1, 0.12, WOOD2);
      B.box(b.u + b.hu + 0.02, b.t, y0 + 0.9, 1.0, 1.8, 0.04, 0x3a2a1a);
      B.box(b.u, b.t, y0 + 0.02, b.ht * 2 - 0.4, 0.03, b.hu * 2 - 0.4, RED);
    } else if (b.kind === "rack") {
      for (const dt of [-1, 1])
        B.box(b.u, b.t + dt * (b.ht - 0.1), y0 + b.h / 2, 0.14, b.h, 0.14, WOOD2);
      B.box(b.u, b.t, y0 + 1.7, b.ht * 2, 0.1, 0.12, WOOD);
      B.box(b.u, b.t, y0 + 0.4, b.ht * 2, 0.1, 0.5, WOOD);
      for (let k = 0; k < 7; k++) {
        const t = b.t - b.ht + 0.45 + k * ((b.ht * 2 - 0.9) / 6);
        B.geo(cyl(0.03, 0.03, 2.6, 5), b.u - 0.12, t, y0 + 1.3, WOOD, -0.12);
        B.geo(cone(0.06, 0.25, 5), b.u - 0.28, t, y0 + 2.7, BRONZE, -0.12);
      }
    } else if (b.kind === "dummy") {
      B.box(b.u, b.t, y0 + 0.9, 0.14, 1.8, 0.14, WOOD2);
      B.geo(cyl(0.3, 0.26, 0.9, 9), b.u, b.t, y0 + 1.2, STRAW);
      B.geo(sph(0.22, 8, 6), b.u, b.t, y0 + 1.85, STRAW);
      B.box(b.u, b.t, y0 + 1.45, 1.4, 0.1, 0.1, WOOD);
      B.box(b.u, b.t, y0 + 0.04, 0.7, 0.08, 0.7, WOOD2);
    } else if (b.kind === "target") {
      for (const dt of [-0.6, 0.6])
        B.box(b.u - 0.2, b.t + dt, y0 + 0.9, 0.1, 1.8, 0.1, WOOD2, -0.2);
      B.geo(cyl(0.8, 0.8, 0.22, 18), b.u, b.t, y0 + 1.4, STRAW, PI / 2);
      B.geo(cyl(0.55, 0.55, 0.24, 16), b.u, b.t, y0 + 1.4, RED, PI / 2);
      B.geo(cyl(0.28, 0.28, 0.26, 14), b.u, b.t, y0 + 1.4, GOLD, PI / 2);
    } else if (b.kind === "banner") {
      B.geo(cyl(0.1, 0.12, b.h, 8), b.u, b.t, y0 + b.h / 2, WOOD2);
      B.box(b.u - 0.06, b.t, y0 + b.h - 1.3, 1.5, 2.4, 0.04, RED);
      B.box(b.u - 0.07, b.t, y0 + b.h - 1.0, 0.7, 0.7, 0.05, GOLD);
      B.geo(sph(0.16, 8, 6), b.u, b.t, y0 + b.h + 0.1, GOLD);
    }
  }
  // palang gerbang & papan nama barak di atas gerbang depan
  B.box(-15.3, 0, CY + 4.1, 11.4, 0.5, 0.6, WOOD2);
  B.box(-15.65, 0, CY + 4.1, 4.2, 0.8, 0.08, RED);
  B.box(-15.7, 0, CY + 4.1, 1.2, 0.5, 0.06, GOLD);
  // anglo di titik apel tiap regu
  for (const [u, t] of [
    [6.8, -19.2],
    [6.8, -10.2],
    [6.8, 21.2],
  ] as const) {
    B.geo(cyl(0.36, 0.2, 0.9, 10), u, t, CY + 0.47, 0x8a6a3a);
    fires.push(B.Q(u, t, CY + 1.0));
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
    const loc = (al: number, lat: number): [number, number] => [
      c * al - sn * lat,
      sn * al + c * lat,
    ];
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

/** REVISI v73: TIGA REGU × 20 prajurit (Il Capitano, Heracles, Arthur) — satu InstancedMesh bersama */
export const SQUAD_SIZE = 20;
export const SQUAD_N = SQUAD_SIZE * 3;
/** REVISI v73: prajurit BERLATIH: 5 penusuk boneka jerami + 4 pasang duel tombak-perisai */
export const TRAIN_N = 13;
/** panjang kaki prajurit (pinggul → telapak) — untuk menurunkan pinggul saat kaki melangkah/kuda-kuda (telapak menapak) */
const LEG_L = GUARD_HIP;
const dropFor = (a: number) => LEG_L * (1 - Math.cos(Math.min(1.2, Math.abs(a))));

/** lengan kanan + tombak MENDATAR (poros di bahu, tombak ke depan +z) — dipakai prajurit latihan untuk menusuk */
function thrustArmGeo() {
  const L: THREE.BufferGeometry[] = [];
  const SK = 0xb07a50;
  const up = cyl(0.064, 0.052, 0.55, 10);
  up.rotateX(PI / 2 - 0.35);
  put(L, up, SK, [0.02, -0.09, 0.25]);
  put(L, cyl(0.058, 0.058, 0.08, 9), 0xe0b048, [0.04, -0.15, 0.44], [PI / 2 - 0.35, 0, 0]);
  put(L, sph(0.062, 7, 5), SK, [0.05, -0.18, 0.5]);
  const shaft = cyl(0.026, 0.026, 2.75, 6);
  shaft.rotateX(PI / 2);
  put(L, shaft, 0x4a3422, [0.05, -0.18, 0.85]);
  const tip = cone(0.065, 0.32, 6);
  tip.rotateX(PI / 2);
  put(L, tip, 0xdcdcd4, [0.05, -0.18, 2.38]);
  const ring = cyl(0.04, 0.04, 0.09, 6);
  ring.rotateX(PI / 2);
  put(L, ring, 0xe0b048, [0.05, -0.18, 2.18]);
  return indexed(merge(L));
}

function buildSquad(group: THREE.Group, anim: ((t: number) => void)[]) {
  const leaders = squadLeaders();
  const NT = SQUAD_N + TRAIN_N;
  const squadSphere = new THREE.Sphere(new THREE.Vector3(), 1);
  const mk = (geo: THREE.BufferGeometry, n: number, mat: THREE.Material, name: string) => {
    const m = new THREE.InstancedMesh(geo, mat, n);
    m.name = name;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    // REVISI v74 (PERFORMA): frustum culling AKTIF dengan bola batas bersama yang diperbarui tiap frame dari prajurit
    //  yang benar-benar tampil (dulu frustumCulled = false → regu di belakang kamera tetap digambar)
    m.frustumCulled = true;
    m.boundingSphere = squadSphere;
    m.visible = false;
    group.add(m);
    return m;
  };
  // badan regu (dengan lengan tombak tegak) & badan prajurit latihan (tanpa lengan → lengan tombak bergerak terpisah)
  const mesh = mk(guardGeo(0x8a1c1c, false), NT, lam(), "uruk-capitano-squad");
  const trainBody = mk(guardGeo(0x8a1c1c, false, false), TRAIN_N, lam(), "uruk-train-body");
  const armM = mk(thrustArmGeo(), TRAIN_N, lam(), "uruk-train-arms");
  const legM = mk(guardLegGeo(), NT * 2, lam(), "uruk-squad-legs");
  const faceM = mk(WAR_FACE, NT, faceMaterial(), "uruk-squad-face");
  faceM.renderOrder = 2;
  const parts = [mesh, trainBody, armM, legM, faceM];
  const hip = new THREE.Matrix4(),
    rot = new THREE.Matrix4(),
    lm = new THREE.Matrix4();
  // REVISI v74 (PERFORMA — KOMPAKSI INSTANS): tiap frame hanya prajurit yang TAMPIL ditulis berurutan dari indeks 0
  //  lalu mesh.count = jumlahnya. Dulu semua slot (termasuk yang disembunyikan skala 0) selalu digambar penuh.
  let nBody = 0,
    nFace = 0,
    nLeg = 0,
    nTrain = 0;
  let bx0 = 0,
    bx1 = 0,
    by0 = 0,
    by1 = 0,
    bz0 = 0,
    bz1 = 0;
  const grow = (M: THREE.Matrix4) => {
    const e2 = M.elements,
      x = e2[12]!,
      y = e2[13]!,
      z = e2[14]!;
    if (nFace === 0) {
      bx0 = bx1 = x;
      by0 = by1 = y;
      bz0 = bz1 = z;
      return;
    }
    if (x < bx0) bx0 = x;
    else if (x > bx1) bx1 = x;
    if (y < by0) by0 = y;
    else if (y > by1) by1 = y;
    if (z < bz0) bz0 = z;
    else if (z > bz1) bz1 = z;
  };
  const writeLegs = (M: THREE.Matrix4, swL: number, swR: number) => {
    for (let j = 0; j < 2; j++) {
      lm.copy(M)
        .multiply(hip.makeTranslation(j ? 0.1 : -0.1, GUARD_HIP, 0))
        .multiply(rot.makeRotationX(j ? swR : swL));
      legM.setMatrixAt(nLeg++, lm);
    }
  };
  /** tulis badan + wajah + 2 kaki satu prajurit regu (kaki diayun swing radian) ke slot aktif berikutnya */
  const writeSoldier = (M: THREE.Matrix4, swL: number, swR: number) => {
    grow(M);
    mesh.setMatrixAt(nBody++, M);
    faceM.setMatrixAt(nFace++, M);
    writeLegs(M, swL, swR);
  };
  const Bk = W.facilities().find((F) => F.id === "barracks")!;
  const FP = (u: number, t: number) => W.facPoint(Bk, u, t);
  // --- posisi latihan (kerangka barak u, t)
  type Tr = { u: number; t: number; fu: number; ft: number; duel: 0 | 1 | 2; ph: number };
  const TR: Tr[] = [];
  for (let k = 0; k < 5; k++) TR.push({ u: -3.0, t: k * 4, fu: -1, ft: 0, duel: 0, ph: k * 1.3 });
  for (const uc of [0.6, 3.8])
    for (const tc of [-3, 3]) {
      const ph = (uc * 1.7 + tc) * 0.9;
      TR.push({ u: uc, t: tc - 1.3, fu: 0, ft: 1, duel: 1, ph });
      TR.push({ u: uc, t: tc + 1.3, fu: 0, ft: -1, duel: 2, ph });
    }
  const trYaw = TR.map((T) => {
    const [x0, z0] = W.toWorld(...FP(T.u, T.t)),
      [x1, z1] = W.toWorld(...FP(T.u + T.fu, T.t + T.ft));
    return Math.atan2(x1 - x0, z1 - z0);
  });
  // --- regu: arah apel (+u, menghadap komandan), slot barisan di belakang komandan
  const [a0f, a0s] = FP(0, 0),
    [a1f, a1s] = FP(1, 0);
  const faceU: [number, number] = [a1f - a0f, a1s - a0s];
  const SQ = leaders.map((Ld) => ({
    Ld,
    lead: blankPose(),
    lag: blankPose(),
    lastDir: faceU as [number, number],
    S: Array.from({ length: SQUAD_SIZE }, () => ({
      f: NaN,
      s: NaN,
      y: CY,
      yaw: 0,
      ff: NaN,
      fs: NaN,
      mv: 0,
      st: 0,
      pf: 0,
      ps: 0,
    })),
  }));
  let tPrev = -1;
  const m4 = new THREE.Matrix4(),
    a4 = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    e = new THREE.Euler(0, 0, 0, "YXZ"),
    v = new THREE.Vector3(),
    one = new THREE.Vector3(1, 1, 1);
  const tgt: [number, number] = [0, 0];
  const musterSlot = (Ld: SquadLeader, k: number, o: [number, number]) => {
    const row = Math.floor(k / 4),
      col = (k % 4) - 1.5;
    const p = FP(Ld.muster[0] - 2.4 - row * 1.5, Ld.muster[1] + col * 1.45);
    o[0] = p[0];
    o[1] = p[1];
    return o;
  };
  const followSlot = (
    k: number,
    f: number,
    s: number,
    dir: [number, number],
    o: [number, number],
  ) => {
    const row = Math.floor(k / 4),
      col = (k % 4) - 1.5,
      back = 1.9 + row * 1.5;
    o[0] = f - dir[0] * back - dir[1] * col * 1.45;
    o[1] = s - dir[1] * back + dir[0] * col * 1.45;
    return o;
  };
  anim.push((t) => {
    const dt = tPrev < 0 ? 0 : Math.min(0.1, t - tPrev);
    tPrev = t;
    const hr = civicView.hour;
    if (hr < 0 || civicView.home !== 0) {
      for (const m of parts) m.visible = false;
      return;
    }
    const me = civicView.me;
    nBody = nFace = nLeg = nTrain = 0;
    const [bx, bz] = W.toWorld(...FP(0, 0));
    const nearYard = (bx - me[0]) ** 2 + (bz - me[1]) ** 2 < 170 * 170;
    let any = nearYard;
    // ================= PRAJURIT LATIHAN (06.00–19.00) =================
    const drill = nearYard && hr >= 6 && hr < 19;
    for (let i = 0; i < TRAIN_N && drill; i++) {
      const T = TR[i]!;
      // siklus tusukan: tarik tombak ke belakang → tusuk cepat ke depan (kaki depan melangkah) → tarik kembali
      const cyc = t * (T.duel ? 2.3 : 2.0) + T.ph,
        sn = Math.sin(cyc);
      let thr: number,
        wind: number,
        back = 0;
      if (T.duel === 0) {
        thr = Math.max(0, sn) ** 3;
        wind = Math.max(0, -sn) * 0.22;
      } else {
        // duel: A menyerang saat sin > 0, B saat sin < 0; yang diserang mundur setengah langkah & condong ke belakang
        const mine = T.duel === 1 ? sn : -sn;
        thr = Math.max(0, mine) ** 3;
        wind = 0;
        back = Math.max(0, -mine) ** 3;
      }
      const lunge = T.duel ? thr * 0.22 - back * 0.3 : thr * 0.28;
      const ext = T.duel ? thr * 0.12 - (1 - thr) * 0.12 : thr * 0.45 - wind;
      const [f0, s0] = FP(T.u + T.fu * lunge, T.t + T.ft * lunge);
      const [x, z] = W.toWorld(f0, s0);
      // kuda-kuda: kaki depan maju & kaki belakang menjejak — pinggul diturunkan → kedua telapak menapak tanah
      const aF = -(0.3 + thr * 0.16),
        aB = 0.3 + thr * 0.1 + back * 0.12;
      const drop = dropFor(Math.max(-aF, aB));
      e.set(0.04 + thr * 0.16 - back * 0.1, trYaw[i]!, 0);
      m4.compose(v.set(x, y0Floor - drop, z), q.setFromEuler(e), one);
      grow(m4);
      trainBody.setMatrixAt(nTrain, m4);
      a4.copy(m4).multiply(hip.makeTranslation(-0.27, 1.4, ext));
      armM.setMatrixAt(nTrain++, a4);
      faceM.setMatrixAt(nFace++, m4);
      writeLegs(m4, aF, aB);
    }
    // ================= TIGA REGU =================
    for (let g = 0; g < SQ.length; g++) {
      const Q = SQ[g]!,
        Ld = Q.Ld,
        plan = Ld.plan;
      residentPose(plan, hr, Q.lead);
      const [lx, lz] = W.toWorld(Q.lead.f, Q.lead.s);
      const nearLead = (lx - me[0]) ** 2 + (lz - me[1]) ** 2 < 190 * 190;
      // komandan beristirahat (malam / di luar gilirannya) → regunya juga di dalam asrama
      if (Q.lead.inside || (!nearLead && !nearYard)) {
        for (const P of Q.S) P.f = NaN;
        continue;
      }
      any = true;
      if (Q.lead.moving) Q.lastDir = [Q.lead.dirF, Q.lead.dirS];
      const patrolling = onPatrol(plan, hr);
      const sp = RES_WALK * (patrolling ? (plan.patrol?.speed ?? 1) : 1);
      for (let k = 0; k < SQUAD_SIZE; k++) {
        const P = Q.S[k]!,
          row = Math.floor(k / 4),
          col = (k % 4) - 1.5;
        let face: [number, number] = faceU;
        if (!patrolling && !Q.lead.moving) musterSlot(Ld, k, tgt);
        else {
          // pose komandan beberapa saat lalu = jejak yang sedang dilewati baris ini
          residentPose(plan, (hr - (1.9 + row * 1.5) / sp + 24) % 24, Q.lag);
          if (Q.lag.moving) {
            tgt[0] = Q.lag.f - Q.lag.dirS * col * 1.4;
            tgt[1] = Q.lag.s + Q.lag.dirF * col * 1.4;
            face = [Q.lag.dirF, Q.lag.dirS];
          } else if (!Q.lead.moving) musterSlot(Ld, k, tgt);
          else {
            followSlot(k, Q.lead.f, Q.lead.s, Q.lastDir, tgt);
            face = Q.lastDir;
          }
        }
        if (Number.isNaN(P.f) || Math.hypot(tgt[0] - P.f, tgt[1] - P.s) > 25) {
          P.f = P.pf = tgt[0];
          P.s = P.ps = tgt[1];
          P.ff = NaN;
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
        let dy = Math.atan2(ax - x, az - z) - P.yaw;
        dy = ((dy + PI * 3) % (PI * 2)) - PI;
        P.yaw += dy * Math.min(1, dt * 5);
        // langkah kaki = jarak tempuh (kaki menapak, tidak meluncur); pinggul turun saat kaki terbuka → telapak di tanah
        P.st += Math.hypot(P.f - P.pf, P.s - P.ps) * 3.6;
        P.pf = P.f;
        P.ps = P.s;
        const sw = Math.sin(P.st) * 0.5 * P.mv;
        e.set(0.03 * P.mv, P.yaw, 0);
        m4.compose(
          v.set(x, P.y + (P.y <= CY + 0.01 && W.facilityAt(P.f, P.s) ? 0.02 : 0) - dropFor(sw), z),
          q.setFromEuler(e),
          one,
        );
        writeSoldier(m4, sw, -sw);
      }
    }
    // bola batas bersama dari prajurit yang tampil (+ tinggi badan, tombak 2,75 m & langkah) → frustum culling tepat
    if (nFace > 0) {
      squadSphere.center.set((bx0 + bx1) / 2, (by0 + by1) / 2 + 1.2, (bz0 + bz1) / 2);
      squadSphere.radius = Math.hypot(bx1 - bx0, by1 - by0, bz1 - bz0) / 2 + 4.5;
    }
    mesh.count = nBody;
    trainBody.count = nTrain;
    armM.count = nTrain;
    faceM.count = nFace;
    legM.count = nLeg;
    for (const m of parts) {
      m.visible = any && m.count > 0;
      if (m.count > 0) m.instanceMatrix.needsUpdate = true;
    }
  });
}

/** bangun semua fasilitas v70 ke `group` (dipanggil sekali bersama detail kota) */
export function buildFacilities(group: THREE.Group, anim: ((t: number) => void)[]) {
  const L: THREE.BufferGeometry[] = [],
    Lroof: THREE.BufferGeometry[] = [];
  const fires: V3[] = [];
  let hospF: W.Facility | null = null;
  for (const F of W.facilities()) {
    if (F.id === "hospital") {
      hospF = F;
      buildHospital(F, L, Lroof, fires);
    } else buildBarracks(F, L, fires);
  }
  const roads = buildBorderRoads(L, fires);
  const m = new THREE.Mesh(merge(L), lam());
  m.name = "uruk-facilities";
  group.add(m);
  const roof = new THREE.Mesh(merge(Lroof), lam());
  roof.name = "uruk-hospital-roof";
  group.add(roof);
  const rm = new THREE.Mesh(
    roads,
    new THREE.MeshLambertMaterial({
      vertexColors: true,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  rm.name = "uruk-border-roads";
  group.add(rm);
  // REVISI v73: api tanpa pendar (halo) — lingkaran cahaya tampak seperti penghalang
  for (const [x, y, z] of fires) addFire(group, anim, x, y, z, 0.9, false);
  buildSquad(group, anim);
  // ---- STAF statis: rumah sakit (siang / shift malam / selalu) & penjaga gerbang barak
  const Bk = W.facilities().find((F) => F.id === "barracks")!;
  const H = hospitalStaff(hospF!);
  for (const sd of [-1, 1])
    facStaff(Bk, H.always, -14.1, sd * 3.7, CY + 0.02, -1, 0, "guard", false, "spear");
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const gA = buildStaff(H.always, mat),
    gD = buildStaff(H.day, mat),
    gN = buildStaff(H.night, mat);
  gA.group.name = "uruk-fac-staff-always";
  gD.group.name = "uruk-hospital-day";
  gN.group.name = "uruk-hospital-night";
  group.add(gA.group, gD.group, gN.group);
  const [hx, hz] = W.toWorld(...W.facPoint(hospF!, 0, 0));
  // REVISI v74 (PERFORMA): staf "selalu" (staf rumah sakit + penjaga gerbang barak) kini hanya tampil bila pemain cukup
  //  dekat dengan RUMAH SAKIT atau BARAK — dulu tergambar dari mana saja di Uruk
  const [gx, gz] = W.toWorld(...W.facPoint(Bk, 0, 0));
  const STAFF_R2 = 170 * 170;
  let acc = -1;
  anim.push((t) => {
    const hr = civicView.hour,
      me = civicView.me;
    const on = hr >= 0 && civicView.home === 0;
    const nearH = (hx - me[0]) ** 2 + (hz - me[1]) ** 2 < 150 * 150;
    const nearA = (hx - me[0]) ** 2 + (hz - me[1]) ** 2 < STAFF_R2 || (gx - me[0]) ** 2 + (gz - me[1]) ** 2 < STAFF_R2;
    const dayShift = hr >= 6 && hr < 18;
    gA.group.visible = on && nearA;
    gD.group.visible = on && nearH && dayShift;
    gN.group.visible = on && nearH && !dayShift;
    // atap rumah sakit disembunyikan saat pemain di dalam gedung (ruang terlihat jelas)
    const [pf, ps] = W.toLocal(me[0], me[1]);
    const c = Math.cos(hospF!.a),
      sn = Math.sin(hospF!.a),
      rc = (hospF!.r0 + hospF!.r1) / 2;
    const u = pf * c + ps * sn - rc,
      tt = -pf * sn + ps * c;
    roof.visible = !(u > -8.6 && u < 14.6 && Math.abs(tt) < 27.1);
    if (!on || t - acc < 0.1) return;
    acc = t;
    if (gA.group.visible) gA.update(t);
    if (gD.group.visible) gD.update(t);
    if (gN.group.visible) gN.update(t);
  });
}