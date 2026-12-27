// REVISI v70 — FASILITAS UMUM URUK & JALAN PERBATASAN (ditambahkan pada open world Arena Enkidu / Uruk)
//  · RUMAH SAKIT URUK  : REVISI v74 gedung TERTUTUP beratap tinggi (kubah lazuardi, clerestory, serambi bertiang);
//                        ruang dalam (IGD, apotek, rawat jalan/inap, administrasi, ruang istirahat) di urukHospital.ts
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
import { PBRKit, type PK } from "./urukPBR";
import { cityBrickMat } from "./urukBrickMat";

const { CY, CITY_ROT } = W;
/** permukaan lapangan barak (bidang tanah padat) */
const y0Floor = CY + 0.02;
const lam = () => new THREE.MeshLambertMaterial({ vertexColors: true });

/** penulis kotak & benda pada kerangka lokal (u maju, t samping) yang diputar `yaw` di titik dunia `at(u,t)` */
function frameWriter(
  L: THREE.BufferGeometry[],
  at: (u: number, t: number) => [number, number],
  yaw: number,
  kit?: PBRKit,
) {
  const Q = (u: number, t: number, y: number): V3 => {
    const [x, z] = at(u, t);
    return [x, y, z];
  };
  return {
    Q,
    /** REVISI v75: kotak bertekstur PBR (plester, bata glasir, emas, paving) — warna polos bila tanpa kit */
    pbox(k: PK, u: number, t: number, y: number, wt: number, h: number, du: number, col: number) {
      const g = new THREE.BoxGeometry(wt, h, du);
      g.rotateY(yaw);
      if (kit) kit.add(k, g, col, Q(u, t, y));
      else put(L, g, col, Q(u, t, y));
    },
    pgeo(k: PK, g: THREE.BufferGeometry, u: number, t: number, y: number, col: number) {
      g.rotateY(yaw);
      if (kit) kit.add(k, g, col, Q(u, t, y));
      else put(L, g, col, Q(u, t, y));
    },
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

// ---------------------------------------------------------------------------------------------- PAPAN NAMA BERTULISAN
const _signTex = new Map<string, THREE.Texture | null>();
/** REVISI v76: papan nama bertulisan aksara paku Uruk / Sumeria (bukan teks Indonesia) dengan bingkai emas & lazuardi HD */
function signTex(text: string, sub: string, bg0: string, bg1: string, fg: string, aspect: number) {
  const key = `uruk:${text}|${sub}|${bg0}|${aspect}`;
  if (_signTex.has(key)) return _signTex.get(key)!;
  if (typeof document === "undefined") return _signTex.set(key, null).get(key)!;
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = Math.round(1024 / aspect);
  const g = c.getContext("2d");
  if (!g) return _signTex.set(key, null).get(key)!;
  const H = c.height;
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, bg0);
  gr.addColorStop(1, bg1);
  g.fillStyle = gr;
  g.fillRect(0, 0, 1024, H);
  const lw = Math.max(8, Math.round(H * 0.045));
  g.strokeStyle = "#e8b84a";
  g.lineWidth = lw;
  g.strokeRect(lw / 2, lw / 2, 1024 - lw, H - lw);
  g.strokeStyle = "rgba(255,232,168,0.5)";
  g.lineWidth = Math.max(2, lw * 0.28);
  g.strokeRect(lw * 1.45, lw * 1.45, 1024 - lw * 2.9, H - lw * 2.9);
  for (const [rx, ry] of [
    [lw * 2.4, lw * 2.4],
    [1024 - lw * 2.4, lw * 2.4],
    [lw * 2.4, H - lw * 2.4],
    [1024 - lw * 2.4, H - lw * 2.4],
  ] as const) {
    g.fillStyle = "#f2cb6b";
    g.beginPath();
    g.arc(rx, ry, lw * 0.52, 0, Math.PI * 2);
    g.fill();
  }
  let h = 2166136261;
  const src = `${text}|${sub}`;
  for (let i = 0; i < src.length; i++) h = Math.imul(h ^ src.charCodeAt(i), 16777619);
  const rnd = () => {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    return ((h >>> 0) % 10000) / 10000;
  };
  const wedge = (x: number, y: number, len: number, ang: number, col: string) => {
    const hw = len * 0.19;
    g.save();
    g.translate(x, y);
    g.rotate(ang);
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(0, -hw);
    g.lineTo(0, hw);
    g.lineTo(len, 0);
    g.closePath();
    g.fill();
    g.restore();
  };
  const drawRow = (cy: number, ch: number, nGlyph: number, col: string, padX: number) => {
    const avail = 1024 - padX * 2;
    const step = avail / nGlyph;
    g.strokeStyle = "rgba(232,184,74,0.28)";
    g.lineWidth = Math.max(2, ch * 0.04);
    for (const dy of [-ch * 0.58, ch * 0.58]) {
      g.beginPath();
      g.moveTo(padX - 18, cy + dy);
      g.lineTo(1024 - padX + 18, cy + dy);
      g.stroke();
    }
    for (let i = 0; i < nGlyph; i++) {
      const gx = padX + (i + 0.5) * step;
      const gw = Math.min(step * 0.72, ch * 0.92);
      const strokes = 3 + Math.floor(rnd() * 3);
      for (let k = 0; k < strokes; k++) {
        const mode = Math.floor(rnd() * 4);
        const ox = (rnd() - 0.5) * gw * 0.6;
        const oy = (rnd() - 0.5) * ch * 0.55;
        const len = ch * (0.42 + rnd() * 0.36);
        const ang = mode === 0 ? Math.PI / 2 : mode === 1 ? 0 : mode === 2 ? Math.PI / 4 : Math.PI * 0.72;
        const sx = mode === 0 ? gx + ox : gx - len * 0.45 + ox * 0.4;
        const sy = mode === 0 ? cy - len * 0.45 + oy * 0.35 : cy + oy;
        wedge(sx + 2, sy + 2, len, ang, "rgba(0,0,0,0.34)");
        wedge(sx, sy, len, ang, col);
      }
    }
  };
  const mainCount = Math.max(6, Math.min(11, Math.round(text.length * 0.65)));
  if (sub) {
    drawRow(H * 0.39, H * 0.3, mainCount, fg, 92);
    drawRow(H * 0.74, H * 0.16, Math.max(7, Math.min(14, Math.round(sub.length * 0.55))), "#f6e6b8", 118);
  } else {
    drawRow(H * 0.5, H * 0.36, mainCount, fg, 88);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  _signTex.set(key, t);
  return t;
}
/** bidang papan nama menghadap −u fasilitas (ke halaman / jalan) */
function facSign(
  F: W.Facility,
  out: THREE.Object3D[],
  u: number,
  t: number,
  y: number,
  w: number,
  h: number,
  text: string,
  sub: string,
  bg: [string, string],
  fg = "#fff6e0",
) {
  const tx = signTex(text, sub, bg[0], bg[1], fg, w / h);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tx, color: tx ? 0xeeeeee : 0x2a5aa0, toneMapped: false }),
  );
  const [x, z] = W.toWorld(...W.facPoint(F, u, t));
  m.position.set(x, y, z);
  m.rotation.y = facYaw(F, -1, 0);
  m.name = `uruk-fac-sign-${text}`;
  out.push(m);
}

/** REVISI v75 — RUMAH SAKIT HD: dinding plester, alas batu, pita bata glasir lazuardi & lis emas kini bertekstur PBR;
 *  halaman berpaving batu (tanpa bidang tipis bertumpuk yang dulu berkedip), JALAN MASUK berpaving dari jalan melingkar
 *  ke gerbang utama & gerbang IGD (berlampu), papan nama bertulisan, dan SERAMBI IGD terbuka di sayap kanan gedung. */
function buildHospital(
  F: W.Facility,
  L: THREE.BufferGeometry[],
  fires: V3[],
  kit: PBRKit,
  extra: THREE.Object3D[],
) {
  const yaw = CITY_ROT - F.a,
    at = (u: number, t: number) => W.toWorld(...W.facPoint(F, u, t));
  const B = frameWriter(L, at, yaw, kit);
  const WOOD = 0x7a5432,
    WOOD2 = 0x5e3e22,
    LAPIS = 0x2a5aa0,
    GREEN = 0x4a8a4a,
    GOLD = 0xe0b048,
    RED = 0xa8302a;
  // HALAMAN: satu lapis paving batu (atas CY+0.02) + jalur keramik krem ke pintu utama & jalur IGD (atas CY+0.045)
  B.pbox("pave", 0, 0, CY + 0.005, 60.4, 0.03, 30.6, 0xf2e6d0);
  B.pbox("pave", -11.9, 0, CY + 0.0225, 4.2, 0.045, 6.8, 0xfff6e6);
  for (const e of [-1, 1]) B.box(-11.9, e * 2.0, CY + 0.047, 0.16, 0.01, 6.8, LAPIS);
  B.pbox("pave", -11.6, -21, CY + 0.0225, 7.0, 0.045, 7.4, 0xfff0e4);
  for (const e of [-1, 1]) B.box(-11.6, -21 + e * 3.4, CY + 0.047, 0.2, 0.01, 7.4, RED);
  // JALAN MASUK di luar pagar ke dua gerbang, bertepi batu kapur & lampu tiang
  // REVISI v77: RS kini di kavling lapis 3 → jalan masuk menyambung LANGSUNG ke tepi jalan lingkar luar (u −15.6 … −21.8)
  for (const [tc, w] of [
    [0, 8],
    [-21, 7.4],
  ] as const) {
    B.pbox("pave", -18.7, tc, CY + 0.02, w, 0.04, 6.2, 0xf4ead6);
    for (const e of [-1, 1]) B.pbox("lime", -18.7, tc + e * (w / 2 + 0.15), CY + 0.06, 0.3, 0.12, 6.2, 0xfff4e0);
    for (const e of [-1, 1]) {
      const lt = tc + e * (w / 2 + 0.6);
      B.geo(cyl(0.1, 0.13, 3.2, 8), -18.8, lt, CY + 1.6, WOOD2);
      B.geo(cyl(0.26, 0.16, 0.3, 10), -18.8, lt, CY + 3.3, GOLD);
      fires.push(B.Q(-18.8, lt, CY + 3.55));
    }
  }
  for (const b of F.solids) {
    const wt = b.ht * 2,
      du = b.hu * 2;
    if (b.kind === "cwall") {
      B.pbox("lime", b.u, b.t, CY + b.h / 2, wt, b.h, du, 0xf2e6cc);
      B.pbox("lime", b.u, b.t, CY + b.h + 0.08, wt + 0.12, 0.16, du + 0.12, 0xfff8ea);
      B.pbox("sand", b.u, b.t, CY + 0.35, wt + 0.04, 0.7, du + 0.04, 0xe8c8a0);
      B.pbox("lapis", b.u, b.t, CY + b.h - 0.35, wt + 0.03, 0.18, du + 0.03, 0xffffff);
    } else if (b.kind === "post") {
      B.pbox("lime", b.u, b.t, CY + b.h / 2, wt, b.h, du, 0xf6eedc);
      B.pbox("gold", b.u, b.t, CY + b.h + 0.12, wt + 0.2, 0.24, du + 0.2, 0xffffff);
      B.geo(cyl(0.36, 0.22, 0.5, 10), b.u, b.t, CY + b.h + 0.5, 0x8a6a3a);
      fires.push(B.Q(b.u, b.t, CY + b.h + 0.78));
    } else if (b.kind === "pillar" || b.kind === "erpillar") {
      // tiang serambi: alas batu, batang lazuardi bergelang emas, kepala tiang roset
      B.pbox("sand", b.u, b.t, CY + 0.3, wt + 0.2, 0.6, du + 0.2, 0xffffff);
      B.pgeo("lapis", cyl(0.3, 0.34, b.h - 1.1, 16), b.u, b.t, CY + 0.6 + (b.h - 1.1) / 2, 0xffffff);
      for (const k of [1.4, 2.8, 4.0]) B.pgeo("gold", cyl(0.36, 0.36, 0.08, 16), b.u, b.t, CY + k, 0xffffff);
      B.pbox("lime", b.u, b.t, CY + b.h - 0.25, wt + 0.3, 0.5, du + 0.3, 0xfff8ea);
    } else if (b.kind === "hosp") hospBody(B, b, fires);
    else if (b.kind === "erback") hospErBlock(B, b, fires);
    else if (b.kind === "erbay" || b.kind === "errail" || b.kind === "erbed") {
      // digambar terpadu lewat hospErBay di bawah (agar terbuka & rapi)
    }
    else if (b.kind === "erwall") {
      B.pbox("lime", b.u, b.t, CY + b.h / 2, wt, b.h, du, 0xfaf2e4);
      B.pbox("lapis", b.u, b.t, CY + 4.6, wt + 0.06, 0.3, du + 0.06, 0xffffff);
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
      B.pgeo("sand", cyl(0.8, 0.85, b.h, 16), b.u, b.t, CY + b.h / 2, 0xf0e0c4);
      B.geo(cyl(0.62, 0.62, 0.04, 14), b.u, b.t, CY + b.h - 0.1, 0x3a5a6a);
      for (const e of [-1, 1]) B.box(b.u, b.t + e * 0.75, CY + 1.4, 0.1, 2.0, 0.1, WOOD2);
      B.box(b.u, b.t, CY + 2.4, 1.8, 0.12, 0.14, WOOD);
    }
  }
  // REVISI v76: SERAMBI IGD TERBUKA digambar utuh (u −6…1, t −27…−15) — bebas dimasuki tanpa loading
  hospErBay(B, { u: -2.5, t: -21, hu: 3.5, ht: 6.0, h: 6.4, kind: "erbay" }, fires);
  // atap serambi pintu utama (kanopi cedar di atas 2 tiang) + papan nama aksara Uruk + obor kiri-kanan pintu
  B.pbox("cedar", -9.6, 0, CY + 5.35, 9.4, 0.3, 2.6, 0xc89a6a);
  B.pbox("gold", -9.6, 0, CY + 5.55, 9.6, 0.12, 2.8, 0xffffff);
  for (let t = -4.4; t <= 4.4; t += 0.8)
    B.geo(cyl(0.07, 0.07, 2.6, 6), -9.6, t, CY + 5.2, WOOD2, PI / 2);
  B.pbox("lapis", -8.62, 0, CY + 6.5, 7.0, 1.6, 0.1, 0xffffff);
  B.pbox("gold", -8.66, 0, CY + 6.5, 7.3, 1.82, 0.04, 0xffffff);
  facSign(F, extra, -8.71, 0, CY + 6.5, 6.6, 1.4, "RUMAH SAKIT URUK", "tabib · apotek · rawat inap", ["#2d62bd", "#163674"]);
  // REVISI v77: obor kiri-kanan pintu kini MENEMPEL dinding lewat braket besi (dulu wadahnya melayang 0.25 m dari dinding)
  for (const e of [-1, 1]) wallTorch(B, fires, -8.5, e * 2.6, CY + 3.0);
  // pintu ganda cedar berpaku perunggu (tertutup; tombol MASUK membuka ruang dalam)
  // REVISI v77: AMBANG DITURUNKAN — alas batu gedung dipotong di depan pintu, batu ambang rata lantai halaman
  //  (atas CY+0.05 = setinggi jalur keramik) → daun pintu berdiri tepat di atasnya, mudah dilangkahi
  const DY = CY + 0.05;
  B.pbox("sand", -8.62, 0, CY + 0.025, 4.2, 0.05, 0.5, 0xf4e2c4);
  B.pbox("cedar", -8.55, 0, DY + 1.87, 3.6, 3.74, 0.12, 0xb07a4a);
  for (const e of [-1, 1]) {
    B.pbox("cedar", -8.6, e * 0.82, DY + 1.8, 1.56, 3.44, 0.08, 0x8a5a36);
    for (let k = 0; k < 5; k++)
      for (const q of [-0.45, 0, 0.45])
        B.geo(sph(0.045, 6, 4), -8.66, e * 0.82 + q, DY + 0.45 + k * 0.7, 0xc89a4a);
    B.geo(
      new THREE.TorusGeometry(0.12, 0.025, 5, 12),
      -8.68,
      e * 0.18,
      DY + 1.65,
      0xc89a4a,
      0,
      PI / 2,
    );
    // kusen batu kapur kiri-kanan (menutup tepi potongan alas gedung)
    B.pbox("lime", -8.6, e * 1.95, CY + 2.0, 0.3, 4.0, 0.3, 0xfff8ea);
  }
  B.pbox("gold", -8.58, 0, DY + 3.9, 4.2, 0.3, 0.2, 0xffffff);
  // PAPAN IGD besar di lis serambi IGD (merah terang, terlihat dari jalan melingkar)
  facSign(F, extra, -9.29, -21, CY + 6.05, 8.4, 1.15, "IGD · GAWAT DARURAT", "", ["#c83a2e", "#8a1e16"]);
  // REVISI v77: GAPURA GERBANG IGD — balok ambang cedar di atas 2 tiang gerbang + papan "IGD" menggantung (dulu kubus emas
  //  kecil melayang di tengah gerbang)
  B.pbox("cedar", -15.3, -21, CY + 3.3, 8.6, 0.24, 0.5, 0xb07a4a);
  B.pbox("gold", -15.3, -21, CY + 3.45, 8.7, 0.06, 0.56, 0xffffff);
  for (const e of [-1, 1]) B.box(-15.62, -21 + e * 1.3, CY + 3.0, 0.04, 0.4, 0.04, GOLD);
  facSign(F, extra, -15.66, -21, CY + 2.72, 3.0, 0.56, "IGD", "", ["#c83a2e", "#8a1e16"]);
}
/** badan gedung rumah sakit (tertutup): alas batu, dinding plester bertiang semu, jendela kisi, parapet bergerigi,
 *  ATAP lebih tinggi: atap datar CY+8.6 + bangunan clerestory tengah CY+11 + kubah lazuardi ber-ujung emas di depan */
function hospBody(B: ReturnType<typeof frameWriter>, b: W.FacSolid, fires: V3[]) {
  const LAPIS = 0x2a5aa0,
    WOOD = 0x7a5432,
    u0 = b.u - b.hu,
    u1 = b.u + b.hu,
    t0 = b.t - b.ht,
    t1 = b.t + b.ht,
    H = b.h;
  const wt = b.ht * 2,
    du = b.hu * 2;
  // alas batu & badan (PBR: batu pasir & plester kapur)
  // REVISI v77: alas batu TIDAK lagi menjorok di depan pintu utama (dulu menutup 0.7 m bawah daun pintu → pintu tampak
  //  menggantung tanpa jalur) & tidak menjorok ke dalam serambi IGD (sisi −t)
  B.pbox("sand", b.u + 0.125, b.t + 0.125, CY + 0.35, wt + 0.25, 0.7, du + 0.25, 0xf4e2c4);
  for (const [a, c] of [
    [t0, -2.1],
    [2.1, t1 + 0.25],
  ] as const)
    B.pbox("sand", u0 - 0.125, (a + c) / 2, CY + 0.35, c - a, 0.7, 0.25, 0xf4e2c4);
  B.pbox("lime", b.u, b.t, CY + H / 2, wt, H, du, 0xfaf0de);
  // pita dado tanah liat, pita bata glasir lazuardi, pita emas tipis, kornis
  // REVISI v77: pita dado terputus di depan pintu utama (|t| < 2.1)
  B.pbox("brick", b.u + 0.03, b.t, CY + 1.0, wt + 0.06, 0.6, du, 0xf0c8a0);
  for (const [a, c] of [
    [t0 - 0.03, -2.1],
    [2.1, t1 + 0.03],
  ] as const)
    B.pbox("brick", u0 - 0.015, (a + c) / 2, CY + 1.0, c - a, 0.6, 0.03, 0xf0c8a0);
  B.pbox("lapis", b.u, b.t, CY + 4.6, wt + 0.06, 0.3, du + 0.06, 0xffffff);
  B.pbox("gold", b.u, b.t, CY + 4.82, wt + 0.08, 0.06, du + 0.08, 0xffffff);
  B.pbox("lime", b.u, b.t, CY + H - 0.2, wt + 0.4, 0.4, du + 0.4, 0xfff8ec);
  // tiang semu (relung khas Mesopotamia) + jendela kisi di antaranya
  const sides: [number, number, number, number][] = [
    [u0, 0, -1, 0],
    [u1, 0, 1, 0],
    [0, t0, 0, -1],
    [0, t1, 0, 1],
  ];
  for (const [su, st, nu, nt] of sides) {
    const alongT = nu !== 0,
      len = alongT ? wt : du;
    // sisi −t menempel sayap IGD (tak terlihat) → tanpa relung & jendela
    if (!alongT && nt < 0) continue;
    for (let a = -len / 2 + 1.5; a <= len / 2 - 1.4; a += 4.5) {
      const u = alongT ? su + nu * 0.18 : b.u + a,
        t = alongT ? b.t + a : st + nt * 0.18;
      // tiang semu tidak menutupi pintu & papan nama di muka depan (t ±4,6)
      if (!(alongT && nu < 0 && Math.abs(b.t + a) < 4.6))
        B.pbox("lime", u, t, CY + H / 2, alongT ? 0.8 : 0.36, H - 0.4, alongT ? 0.36 : 0.8, 0xfffaf0);
      const a2 = a + 2.25;
      if (a2 > len / 2 - 1.5) continue;
      if (alongT && nu < 0 && Math.abs(b.t + a2) < 4.6) continue; // serambi pintu (t = 0)
      const wu = alongT ? su + nu * 0.04 : b.u + a2,
        wtt = alongT ? b.t + a2 : st + nt * 0.04;
      for (const yy of [2.7, 6.4]) {
        const hh = yy < 4 ? 1.9 : 1.3;
        B.box(wu, wtt, CY + yy, alongT ? 1.4 : 0.04, hh, alongT ? 0.04 : 1.4, 0x22303c);
        B.box(
          wu + nu * 0.03,
          wtt + nt * 0.03,
          CY + yy + hh / 2 + 0.08,
          alongT ? 1.7 : 0.1,
          0.16,
          alongT ? 0.1 : 1.7,
          WOOD,
        );
        B.box(
          wu + nu * 0.05,
          wtt + nt * 0.05,
          CY + yy - hh / 2 - 0.08,
          alongT ? 1.7 : 0.16,
          0.12,
          alongT ? 0.16 : 1.7,
          0xfaf4e8,
        );
        for (const k of [-0.45, 0, 0.45])
          B.box(
            wu + nu * 0.04 + (alongT ? 0 : k),
            wtt + nt * 0.04 + (alongT ? k : 0),
            CY + yy,
            alongT ? 0.06 : 0.05,
            hh,
            alongT ? 0.05 : 0.06,
            WOOD,
          );
        B.box(
          wu + nu * 0.04,
          wtt + nt * 0.04,
          CY + yy,
          alongT ? 1.4 : 0.05,
          0.06,
          alongT ? 0.05 : 1.4,
          WOOD,
        );
      }
    }
  }
  // parapet bergerigi bertingkat di keliling atap
  const mer = (u: number, t: number, alongT: boolean) => {
    B.pbox("lime", u, t, CY + H + 0.35, alongT ? 0.8 : 0.5, 0.7, alongT ? 0.5 : 0.8, 0xfff6e6);
    B.pbox("lime", u, t, CY + H + 0.85, 0.5, 0.3, 0.5, 0xfff6e6);
  };
  for (let t = t0 + 0.6; t <= t1 - 0.5; t += 1.5) {
    mer(u0 + 0.25, t, true);
    mer(u1 - 0.25, t, true);
  }
  for (let u = u0 + 1.8; u <= u1 - 1.6; u += 1.5) {
    mer(u, t0 + 0.25, false);
    mer(u, t1 - 0.25, false);
  }
  // REVISI v76: ATAP & KUBAH UTAMA HD — tersambung rapat tanpa celah/melayang
  B.pbox("lime", b.u, b.t, CY + H - 0.05, wt + 0.15, 0.3, du + 0.15, 0xf2e4c8);
  const cu = b.u,
    cH = 2.8,
    cD = 13.6,
    cT = b.t,
    cW = wt - 10;
  B.pbox("sand", cu, cT, CY + H + 0.25, cW + 0.8, 0.7, cD + 0.8, 0xe8d0aa);
  B.pbox("lime", cu, cT, CY + H + cH / 2 - 0.1, cW, cH + 0.2, cD, 0xfaf0e0);
  B.pbox("lapis", cu, cT, CY + H + 0.95, cW + 0.14, 0.26, cD + 0.14, 0xffffff);
  B.pbox("gold", cu, cT, CY + H + 1.12, cW + 0.18, 0.08, cD + 0.18, 0xffffff);
  B.pbox("lime", cu, cT, CY + H + cH - 0.08, cW + 0.7, 0.32, cD + 0.7, 0xfff8ec);
  B.pbox("lapis", cu, cT, CY + H + cH + 0.14, cW + 0.45, 0.14, cD + 0.45, 0xffffff);
  for (let t = -cW / 2 + 2.0; t <= cW / 2 - 2.0; t += 3.0)
    for (const e of [-1, 1]) {
      B.box(cu + e * (cD / 2 + 0.03), cT + t, CY + H + 1.85, 1.35, 0.95, 0.06, 0x22303c);
      B.box(cu + e * (cD / 2 + 0.06), cT + t, CY + H + 1.85, 0.06, 0.95, 0.06, WOOD);
      B.box(cu + e * (cD / 2 + 0.06), cT + t, CY + H + 2.38, 1.6, 0.14, 0.12, 0xfaf4e8);
    }
  // KUBAH UTAMA LAZUARDI: tertanam kokoh di atas clerestory (du0 = cu - 1.2 berada di dalam bidang atap clerestory!)
  const du0 = cu - 1.2,
    dt0 = 0;
  const drumBase = CY + H + cH - 0.25;
  B.pbox("sand", du0, dt0, drumBase + 0.55, 6.2, 1.1, 6.2, 0xebd4ae);
  B.pbox("gold", du0, dt0, drumBase + 1.12, 6.4, 0.14, 6.4, 0xffffff);
  B.pgeo("lime", cyl(2.6, 2.85, 2.1, 24), du0, dt0, drumBase + 2.1, 0xfaf0e0);
  B.pgeo("lapis", cyl(2.68, 2.68, 0.34, 24), du0, dt0, drumBase + 2.6, 0xffffff);
  B.pgeo("gold", cyl(2.78, 2.78, 0.2, 24), du0, dt0, drumBase + 3.22, 0xffffff);
  for (let k = 0; k < 8; k++) {
    const aa = (k / 8) * PI * 2;
    B.box(du0 + Math.cos(aa) * 2.72, dt0 + Math.sin(aa) * 2.72, drumBase + 1.9, 0.48, 0.72, 0.12, 0x22303c);
  }
  const domeY = drumBase + 3.25;
  B.pgeo(
    "lapis",
    new THREE.SphereGeometry(2.58, 28, 16, 0, PI * 2, 0, PI / 2),
    du0,
    dt0,
    domeY,
    0xffffff,
  );
  for (let k = 0; k < 8; k++) {
    const aa = (k / 8) * PI * 2;
    B.geo(
      new THREE.TorusGeometry(2.59, 0.045, 6, 20, PI / 2),
      du0,
      dt0,
      domeY,
      0xe0b048,
      0,
      aa,
    );
  }
  B.pgeo("gold", cyl(0.07, 0.16, 1.5, 10), du0, dt0, domeY + 3.15, 0xffffff);
  B.pgeo("gold", sph(0.32, 12, 10), du0, dt0, domeY + 3.95, 0xffffff);
  for (const st of [cT - cW / 2 + 2.6, cT + cW / 2 - 2.6]) {
    B.pgeo("lime", cyl(1.25, 1.4, 1.2, 16), cu, st, drumBase + 0.7, 0xfaf0e0);
    B.pgeo("gold", cyl(1.36, 1.36, 0.14, 16), cu, st, drumBase + 1.34, 0xffffff);
    B.pgeo(
      "lapis",
      new THREE.SphereGeometry(1.22, 18, 10, 0, PI * 2, 0, PI / 2),
      cu,
      st,
      drumBase + 1.38,
      0xffffff,
    );
    B.pgeo("gold", sph(0.18, 10, 8), cu, st, drumBase + 2.72, 0xffffff);
  }
  // lampu minyak di sudut atap
  for (const [u, t] of [
    [u0 + 0.3, t0 + 0.3],
    [u0 + 0.3, t1 - 0.3],
    [u1 - 0.3, t0 + 0.3],
    [u1 - 0.3, t1 - 0.3],
  ] as const) {
    B.geo(cyl(0.2, 0.14, 0.3, 8), u, t, CY + H + 1.2, 0x8a6a3a);
    fires.push(B.Q(u, t, CY + H + 1.42));
  }
  void LAPIS;
}
/** REVISI v75: bangunan belakang sayap IGD (ruang tindakan) — plester, pita lazuardi & merah, parapet */
function hospErBlock(B: ReturnType<typeof frameWriter>, b: W.FacSolid, fires: V3[]) {
  const wt = b.ht * 2,
    du = b.hu * 2,
    H = b.h;
  // REVISI v77: alas batu & pita warna TIDAK menjorok ke dalam serambi IGD (sisi −u) → dinding belakang IGD rata, pintu
  //  ganda menuju Rawat Inap berdiri langsung di lantai IGD (dulu alas 0.7 m di depannya → pintu tampak menggantung)
  B.pbox("sand", b.u + 0.125, b.t, CY + 0.35, wt + 0.5, 0.7, du + 0.25, 0xf4e2c4);
  B.pbox("lime", b.u, b.t, CY + H / 2, wt, H, du, 0xfaf0de);
  B.pbox("brick", b.u + 0.03, b.t, CY + 1.0, wt + 0.06, 0.6, du, 0xf0c8a0);
  B.pbox("lapis", b.u + 0.03, b.t, CY + 4.6, wt + 0.06, 0.3, du, 0xffffff);
  B.box(b.u + 0.025, b.t, CY + 4.2, wt + 0.05, 0.22, du, 0xb8342a);
  B.pbox("lime", b.u, b.t, CY + H - 0.2, wt + 0.4, 0.4, du + 0.4, 0xfff8ec);
  for (let t = b.t - b.ht + 0.6; t <= b.t + b.ht - 0.5; t += 1.5)
    B.pbox("lime", b.u + b.hu - 0.25, t, CY + H + 0.35, 0.8, 0.7, 0.5, 0xfff6e6);
  for (let u = b.u - b.hu + 0.6; u <= b.u + b.hu - 0.5; u += 1.5)
    B.pbox("lime", u, b.t - b.ht + 0.25, CY + H + 0.35, 0.5, 0.7, 0.8, 0xfff6e6);
  // jendela kisi di sisi luar (−t)
  for (const u of [b.u - 3, b.u + 3]) {
    B.box(u, b.t - b.ht - 0.03, CY + 2.8, 0.04, 1.8, 1.4, 0x22303c);
    B.box(u, b.t - b.ht - 0.06, CY + 3.8, 0.1, 0.16, 1.7, 0x7a5432);
  }
  fires.push(B.Q(b.u + b.hu - 0.3, b.t - b.ht + 0.3, CY + H + 1.2));
}
/** REVISI v75 — SERAMBI IGD TERBUKA: lantai keramik putih, plafon terang & lampu gantung, 3 ranjang bertirai, troli obat,
 *  rak obat di dinding, pita merah, pagar cedar rendah + tirai pintu (masuk lewat layar transisi). Bagian kotak b =
 *  ruang ranjang (padat); serambi u −8.5…−6 tetap bisa dipijak di bawah kanopi. */
function hospErBay(B: ReturnType<typeof frameWriter>, b: W.FacSolid, fires: V3[]) {
  const u0 = -8.5,
    u1 = b.u + b.hu,
    t0 = b.t - b.ht,
    t1 = b.t + b.ht,
    tc = b.t,
    H = b.h,
    WOOD2 = 0x5e3e22,
    RED = 0xb8342a;
  const RAIL = b.u - b.hu; // garis pagar (−6)
  // REVISI v77: SATU lantai keramik rata (atas CY+0.045 = setinggi jalur halaman & gerbang IGD) — dulu ruang ranjang
  //  dinaikkan 0.15 m sehingga ambang & pintu Rawat Inap tidak sejajar lantai yang dipijak pemain
  const FY = CY + 0.045;
  B.pbox("pave", (u0 + u1) / 2, tc, CY + 0.0225, t1 - t0, 0.045, u1 - u0, 0xffffff);
  B.pbox("pave", (u0 + RAIL) / 2, tc, CY + 0.047, t1 - t0 - 0.8, 0.004, RAIL - u0 - 0.4, 0xfff4ea);
  // jalur pemandu merah di lantai: bukaan masuk → pintu Rawat Inap (lurus, tanpa penghalang)
  for (const e of [-1, 1]) B.box((RAIL + u1) / 2 - 1.2, -21 + e * 1.3, FY + 0.003, 0.08, 0.006, u1 - RAIL + 2.4, RED);
  // dinding dalam: dado hijau pucat & pita merah — dinding belakang (u = 1) terputus rapi di kusen pintu Rawat Inap
  for (const [a, c] of [
    [t0 + 0.4, -23.0],
    [-19.0, t1],
  ] as const) {
    B.box(u1 - 0.02, (a + c) / 2, CY + 0.8, c - a, 1.3, 0.04, 0xd4e8d8);
    B.box(u1 - 0.03, (a + c) / 2, CY + 1.55, c - a, 0.22, 0.05, RED);
  }
  for (const [tt, sg] of [
    [t0 + 0.42, 1],
    [t1 - 0.02, -1],
  ] as const) {
    B.box((u0 + u1) / 2, tt + sg * 0.01, CY + 0.8, 0.04, 1.3, u1 - u0, 0xd4e8d8);
    B.box((u0 + u1) / 2, tt + sg * 0.02, CY + 1.55, 0.05, 0.22, u1 - u0, RED);
  }
  // atap + kanopi menjorok 1 m ke halaman, plafon terang, lis merah besar (tempat papan IGD)
  B.pbox("lime", (u0 - 0.6 + u1) / 2, tc, CY + H + 0.2, t1 - t0 + 0.4, 0.4, u1 - u0 + 1.2, 0xfff8ec);
  B.box((u0 + u1) / 2, tc, CY + H - 0.03, t1 - t0 - 0.5, 0.04, u1 - u0, 0xfff6e6);
  B.box(u0 - 0.6, tc, CY + H - 0.35, t1 - t0 + 0.4, 1.5, 0.3, 0xfaf2e4);
  B.pbox("gold", u0 - 0.76, tc, CY + H + 0.43, t1 - t0 + 0.44, 0.06, 0.04, 0xffffff);
  for (let t = t0 + 0.8; t <= t1 - 0.5; t += 1.5)
    B.pbox("lime", u0 - 0.4, t, CY + H + 0.75, 0.8, 0.7, 0.5, 0xfff6e6);
  // REVISI v76: pagar cedar rendah di sisi kiri-kanan; TENGAH (t −22.6…−19.4) TERBUKA PENUH tanpa tirai (bisa langsung masuk!)
  for (const [a, c] of [
    [t0 + 0.4, -22.6],
    [-19.4, t1],
  ] as const) {
    B.pbox("cedar", RAIL + 0.2, (a + c) / 2, CY + 0.55, c - a, 1.1, 0.24, 0xb07a4a);
    B.pbox("gold", RAIL + 0.2, (a + c) / 2, CY + 1.13, c - a + 0.04, 0.06, 0.3, 0xffffff);
  }
  for (const tt of [-22.6, -19.4]) {
    B.pbox("lapis", RAIL + 0.2, tt, CY + 1.9, 0.34, 3.8, 0.34, 0xffffff);
    B.pbox("gold", RAIL + 0.2, tt, CY + 3.85, 0.44, 0.18, 0.44, 0xffffff);
  }
  // pintu ganda cedar di dinding belakang IGD (u = 1, t = −21) menuju RAWAT INAP (memakai loading transisi)
  // REVISI v77: kusen & daun pintu DITURUNKAN rata lantai IGD (alas kusen = FY) + batu ambang setinggi lantai
  B.pbox("sand", u1 - 0.12, -21, FY + 0.01, 3.4, 0.02, 0.3, 0xf4e2c4);
  for (const e of [-1, 1]) B.pbox("lapis", u1 - 0.06, -21 + e * 1.62, FY + 2.0, 0.36, 4.0, 0.16, 0xffffff);
  B.pbox("lapis", u1 - 0.06, -21, FY + 3.86, 3.6, 0.28, 0.16, 0xffffff);
  B.pbox("gold", u1 - 0.08, -21, FY + 4.08, 3.9, 0.2, 0.22, 0xffffff);
  for (const e of [-1, 1]) {
    B.pbox("cedar", u1 - 0.1, -21 + e * 0.73, FY + 1.86, 1.42, 3.72, 0.1, 0x8a5a36);
    for (let k = 0; k < 4; k++)
      B.box(u1 - 0.16, -21 + e * 0.73, FY + 0.6 + k * 0.9, 1.2, 0.06, 0.03, 0x6a4226);
    B.geo(new THREE.TorusGeometry(0.11, 0.025, 5, 12), u1 - 0.18, -21 + e * 0.2, FY + 1.65, 0xd8a848, 0, PI / 2);
  }
  // papan kecil "RAWAT INAP" di atas pintu
  B.box(u1 - 0.1, -21, FY + 4.5, 2.4, 0.42, 0.05, 0x2a5aa0);
  B.box(u1 - 0.12, -21, FY + 4.5, 2.2, 0.06, 0.03, 0xf0e0b0);
  // REVISI v77: ranjang depan pintu Rawat Inap DIHAPUS — tinggal 2 ranjang di sisi kiri & kanan (kepala di +u menempel
  //  dinding belakang), dipisah tirai linen dari LORONG TENGAH bukaan masuk → pintu Rawat Inap (lega & rapi)
  for (const t of [-25.2, -16.8]) {
    const bu = u1 - 1.25,
      fy = FY;
    for (const eu of [-1, 1])
      for (const et of [-1, 1]) B.box(bu + eu * 1.02, t + et * 0.44, fy + 0.23, 0.08, 0.46, 0.08, WOOD2);
    B.pbox("cedar", bu, t, fy + 0.41, 1.0, 0.1, 2.2, 0xc8925a);
    B.box(bu, t, fy + 0.535, 0.92, 0.15, 2.12, 0xf6f2e8);
    B.box(bu + 0.8, t, fy + 0.66, 0.75, 0.12, 0.45, 0xffffff);
    B.box(bu - 0.3, t, fy + 0.64, 0.98, 0.06, 1.4, 0xbcd8c0);
    B.pbox("cedar", u1 - 0.1, t, fy + 0.52, 1.0, 1.05, 0.07, 0x9a6a42);
    // meja samping di sisi DINDING (menjauhi lorong tengah)
    const ts = t < -21 ? t - 1.1 : t + 1.1;
    B.box(bu + 0.1, ts, fy + 0.3, 0.5, 0.6, 0.5, 0x8a5a32);
    B.geo(cyl(0.06, 0.07, 0.18, 8), bu + 0.1, ts, fy + 0.69, 0xb8704a);
  }
  // tirai pemisah lurus (rel kayu menempel dinding belakang & ditopang tiang di ujung depan)
  for (const t of [-23.1, -18.9]) {
    for (let k = 0; k < 7; k++)
      B.box(u1 - 0.4 - (k + 0.5) * (3.0 / 7), t + (k % 2 ? 0.03 : -0.03), FY + 1.2, 0.03, 2.0, 3.0 / 7 + 0.02, k % 2 ? 0xd8eadc : 0xc8dccc);
    B.box(u1 - 1.9, t, FY + 2.3, 0.05, 0.05, 3.0, WOOD2);
    B.box(u1 - 3.4, t, FY + 1.15, 0.06, 2.3, 0.06, WOOD2);
  }
  // rak obat di dinding sisi luar & troli
  B.pbox("cedar", (RAIL + u1) / 2 + 0.5, t0 + 0.7, CY + 1.25, 0.5, 2.2, 3.2, 0x7a5232);
  for (let y = 0.55; y < 2.2; y += 0.5)
    for (let k = 0; k < 6; k++)
      B.geo(cyl(0.07, 0.08, 0.2, 8), (RAIL + u1) / 2 - 0.85 + k * 0.5, t0 + 0.75, CY + 0.25 + y, [0xb8704a, 0x5a8a5a, 0x2a5aa0, 0xd8c8a0][k % 4]!);
  // troli obat di sisi kanan (di luar lorong tengah), berkaki & beroda
  B.box(-3.6, -17.6, FY + 0.85, 1.0, 0.05, 0.8, 0xd8d4cc);
  B.box(-3.6, -17.6, FY + 0.45, 1.0, 0.05, 0.8, 0xb0b8b8);
  for (const eu of [-1, 1])
    for (const et of [-1, 1]) B.box(-3.6 + eu * 0.34, -17.6 + et * 0.44, FY + 0.45, 0.04, 0.86, 0.04, 0x8a8a88);
  // lampu gantung perunggu (menyala → serambi IGD tampak terang dari kejauhan)
  for (const t of [-24, -18]) {
    B.box(-2.6, t, CY + H - 0.6, 0.04, 1.2, 0.04, 0x6a4a2a);
    B.geo(cyl(0.3, 0.16, 0.26, 10), -2.6, t, CY + H - 1.3, 0xc89a4a);
    fires.push(B.Q(-2.6, t, CY + H - 1.12));
  }
  // REVISI v77: obor serambi IGD dulu MELAYANG di udara (u0 + 0.3, t −25.5 / −16.5) — kini terpasang di muka depan
  //  kedua TIANG PENYANGGA (erpillar, t −24 & −18) dengan gelang & braket besi
  for (const t of [-24, -18]) {
    B.geo(cyl(0.37, 0.37, 0.12, 14), -8.4, t, CY + 2.8, 0x3a3634);
    wallTorch(B, fires, -8.74, t, CY + 2.95);
  }
}
/** REVISI v77: obor dinding/tiang — pelat besi menempel permukaan di u = faceU, lengan braket menjorok ke −u, mangkuk api */
function wallTorch(B: ReturnType<typeof frameWriter>, fires: V3[], faceU: number, t: number, y: number) {
  const IRON = 0x3a3634;
  B.box(faceU - 0.03, t, y, 0.18, 0.46, 0.06, IRON);
  B.box(faceU - 0.2, t, y + 0.02, 0.06, 0.06, 0.34, IRON);
  B.box(faceU - 0.24, t, y - 0.1, 0.05, 0.26, 0.05, IRON, 0.55);
  B.geo(cyl(0.13, 0.08, 0.22, 8), faceU - 0.38, t, y + 0.12, 0x8a6a3a);
  fires.push(B.Q(faceU - 0.38, t, y + 0.3));
}
/** staf luar rumah sakit: 1 prajurit di gerbang halaman + REVISI v75 tim IGD di serambi terbuka (terlihat dari luar) */
function hospitalStaff(F: W.Facility) {
  const always: StaffSpec[] = [];
  facStaff(F, always, -14.3, 3.1, CY + 0.02, -1, 0, "guard", false, "spear");
  const fy = CY + 0.045; // REVISI v77: lantai IGD rata lantai halaman
  // pasien berbaring di ranjang kiri & kanan (kaki di ujung kaki ranjang, kepala di bantal dekat dinding)
  for (const t of [-25.2, -16.8]) facStaff(F, always, 1 - 1.25 - 0.95, t, fy + 0.6, -1, 0, "patient", false, "idle", true);
  facStaff(F, always, -3.4, -23.2, fy, 1, 0, "nurse", false, "hold");
  facStaff(F, always, -3.2, -18.6, fy, 1, 0.3, "doctor", false, "gesture");
  return { always };
}

function buildBarracks(
  F: W.Facility,
  L: THREE.BufferGeometry[],
  fires: V3[],
  LB: THREE.BufferGeometry[] = L,
) {
  const B = frameWriter(L, (u, t) => W.toWorld(...W.facPoint(F, u, t)), CITY_ROT - F.a);
  // REVISI v75: dinding, kaki batu & tembok bangunan barak memakai material BATA LUMPUR HD yang sama dengan rumah warga
  const BB = frameWriter(LB, (u, t) => W.toWorld(...W.facPoint(F, u, t)), CITY_ROT - F.a);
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
      BB.box(b.u, b.t, CY + b.h / 2, wt, b.h, du, b.kind === "store" ? MUD2 : MUD);
      BB.box(b.u, b.t, CY + 0.35, wt + 0.08, 0.7, du + 0.08, 0x9a8462);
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
      // REVISI v74 HD: parapet bergerigi bertingkat di atap, pilaster semu di muka depan, obor dinding di pintu
      for (let a = -b.ht + 0.4; a <= b.ht - 0.3; a += 1.1)
        for (const e of [-1, 1])
          B.box(b.u + e * (b.hu - 0.15), b.t + a, CY + b.h + 0.75, 0.6, 0.5, 0.3, 0xb89a72);
      for (let a = -b.hu + 0.9; a <= b.hu - 0.6; a += 1.1)
        for (const e of [-1, 1])
          B.box(b.u + a, b.t + e * (b.ht - 0.15), CY + b.h + 0.75, 0.3, 0.5, 0.6, 0xb89a72);
      for (let a = -b.ht + 0.3; a < b.ht; a += 2.6)
        B.box(fu - 0.08, b.t + a, CY + b.h / 2, 0.36, b.h - 0.4, 0.14, 0xd4b48a);
      for (const d of doors)
        for (const e of [-1, 1]) {
          B.geo(cyl(0.1, 0.06, 0.18, 8), fu - 0.2, b.t + d + e * 1.25, y0 + 2.3, 0x8a6a3a);
          fires.push(B.Q(fu - 0.24, b.t + d + e * 1.25, y0 + 2.45));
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
    } else if (b.kind === "barrel") {
      // REVISI v74 HD: tong kayu berpita perunggu (air & gandum), tersusun 2 baris + 1 di atas
      const n = Math.max(2, Math.round(wt / 0.8));
      for (let k = 0; k < n; k++)
        for (const e of [-1, 1]) {
          const t = b.t - b.ht + 0.4 + (k * (wt - 0.8)) / (n - 1),
            u = b.u + e * (b.hu - 0.4);
          B.geo(cyl(0.36, 0.33, 0.95, 12), u, t, y0 + 0.48, k % 2 ? 0x8a5a32 : 0x7a4e2c);
          for (const hy of [0.18, 0.78]) B.geo(cyl(0.375, 0.375, 0.06, 12), u, t, y0 + hy, BRONZE);
          B.geo(cyl(0.3, 0.3, 0.02, 12), u, t, y0 + 0.96, e > 0 ? 0x3a6a8a : 0xd8b868);
        }
    } else if (b.kind === "crate") {
      // peti perbekalan kayu berpalang, ditumpuk
      for (let k = 0; k < 3; k++) {
        const t = b.t - b.ht + 0.55 + k * ((wt - 1.1) / 2);
        const hh = k === 1 ? 1.2 : 0.75;
        B.box(b.u, t, y0 + hh / 2, 1.0, hh, 1.0, k === 1 ? 0x9a6a3a : 0x8a5a32);
        for (const e of [-1, 1])
          B.box(b.u - 0.51, t, y0 + hh / 2, 1.2, 0.1, 0.06, WOOD2, 0, e * 0.6);
        B.box(b.u, t, y0 + hh + 0.02, 1.04, 0.05, 1.04, WOOD2);
      }
    } else if (b.kind === "shield") {
      // rak perisai: 2 tiang + palang, 5 perisai bundar perunggu/merah berlambang singa emas
      for (const e of [-1, 1])
        B.box(b.u + e * (b.hu - 0.1), b.t, y0 + b.h / 2, 0.16, b.h, 0.16, WOOD2);
      B.box(b.u, b.t, y0 + b.h - 0.15, 0.16, 0.14, du, WOOD);
      for (let k = 0; k < 5; k++) {
        const u = b.u - b.hu + 0.35 + k * ((du - 0.7) / 4);
        B.geo(cyl(0.34, 0.34, 0.07, 16), u, b.t, y0 + 1.25, k % 2 ? RED : BRONZE, 0, PI / 2);
        B.geo(sph(0.1, 8, 6), u, b.t + (b.t > 0 ? -0.06 : 0.06), y0 + 1.25, GOLD);
      }
    } else if (b.kind === "banner") {
      B.geo(cyl(0.1, 0.12, b.h, 8), b.u, b.t, y0 + b.h / 2, WOOD2);
      B.box(b.u - 0.06, b.t, y0 + b.h - 1.3, 1.5, 2.4, 0.04, RED);
      B.box(b.u - 0.07, b.t, y0 + b.h - 1.0, 0.7, 0.7, 0.05, GOLD);
      B.geo(sph(0.16, 8, 6), b.u, b.t, y0 + b.h + 0.1, GOLD);
    }
  }
  // REVISI v74 HD: tanah lapangan berpetak warna (tanah padat bervariasi + bekas langkah), jalan batu gerbang → aula,
  //  kanopi kain merah-putih di serambi aula, panji di menara jaga, api unggun berbatu di tepi lapangan
  {
    let sd = 97;
    const rnd = () => (sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296;
    for (let u = -14; u <= 14; u += 2.8)
      for (let t = -28.6; t <= 28.6; t += 2.8) {
        if (rnd() < 0.45) continue;
        const c = [0xa08260, 0xae9068, 0x9a7c58, 0xb49870][Math.floor(rnd() * 4)]!;
        B.box(
          u + rnd() - 0.5,
          t + rnd() - 0.5,
          CY + 0.021,
          1.6 + rnd() * 1.6,
          0.014,
          1.6 + rnd() * 1.6,
          c,
        );
      }
    // jalan batu: gerbang depan (u −15) → serambi aula (u 7.4), petak batu bergantian
    for (let u = -14.6; u < 7.2; u += 0.9)
      for (let t = -1.2; t <= 1.21; t += 0.8)
        B.box(
          u,
          t + ((Math.round(u / 0.9) & 1) * 0.4 - 0.2),
          CY + 0.03,
          0.74,
          0.03,
          0.84,
          Math.round(u * 3 + t * 5) & 1 ? 0xc8b48e : 0xbaa47e,
        );
    // kanopi serambi aula (tiang tipis di luar rak senjata)
    for (const t of [-24, -20, -16, -12, -8.6]) {
      B.geo(cyl(0.08, 0.09, 3.2, 6), 6.9, t, y0 + 1.6, WOOD2);
      B.geo(sph(0.11, 6, 4), 6.9, t, y0 + 3.25, GOLD);
    }
    for (let k = 0; k < 8; k++)
      B.box(7.55, -24.2 + k * 2, y0 + 3.15, 2.0, 0.05, 1.5, k % 2 ? 0xf2e8d8 : RED, 0.32);
    // panji di puncak menara jaga
    for (const b of F.solids)
      if (b.kind === "tower") {
        B.geo(cyl(0.05, 0.05, 2.2, 5), b.u, b.t, CY + b.h + 2.2, WOOD2);
        B.box(b.u, b.t + 0.6, CY + b.h + 2.75, 0.04, 0.8, 1.1, RED);
        B.box(b.u - 0.01, b.t + 0.6, CY + b.h + 2.75, 0.03, 0.34, 0.34, GOLD);
      }
    // api unggun berlingkar batu & kayu bakar (sisi pagar, di luar jalur barisan)
    for (const [u, t] of [
      [0, -28.2],
      [0, 28.2],
    ] as const) {
      for (let k = 0; k < 9; k++) {
        const a = (k / 9) * PI * 2;
        B.geo(sph(0.16, 6, 4), u + Math.cos(a) * 0.55, t + Math.sin(a) * 0.55, y0 + 0.08, 0x8a8478);
      }
      B.geo(cyl(0.06, 0.06, 0.8, 5), u, t, y0 + 0.14, 0x5a3a20, PI / 2);
      B.geo(cyl(0.06, 0.06, 0.8, 5), u, t, y0 + 0.2, 0x6a4428, 0, PI / 2);
      fires.push(B.Q(u, t, y0 + 0.25));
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
export function buildFacilities(group: THREE.Group, anim: ((t: number) => void)[], detail = 1) {
  const L: THREE.BufferGeometry[] = [];
  const LB: THREE.BufferGeometry[] = [];
  const fires: V3[] = [];
  const extra: THREE.Object3D[] = [];
  // REVISI v75: material PBR (plester, bata glasir, emas, paving) untuk gedung & halaman rumah sakit
  const kit = new PBRKit(detail);
  let hospF: W.Facility | null = null;
  for (const F of W.facilities()) {
    if (F.id === "hospital") {
      hospF = F;
      buildHospital(F, L, fires, kit, extra);
    } else buildBarracks(F, L, fires, LB);
  }
  const roads = buildBorderRoads(L, fires);
  const m = new THREE.Mesh(merge(L), lam());
  m.name = "uruk-facilities";
  group.add(m);
  if (LB.length) {
    const mb = new THREE.Mesh(merge(LB), cityBrickMat());
    mb.name = "uruk-facilities-brick";
    group.add(mb);
  }
  kit.build(group);
  for (const o of extra) group.add(o);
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
  // ---- STAF statis luar: penjaga gerbang rumah sakit & gerbang barak
  //  REVISI v74: dokter, perawat & pasien kini di RUANG DALAM rumah sakit (urukHospital.ts)
  const Bk = W.facilities().find((F) => F.id === "barracks")!;
  const H = hospitalStaff(hospF!);
  for (const sd of [-1, 1])
    facStaff(Bk, H.always, -14.1, sd * 3.7, CY + 0.02, -1, 0, "guard", false, "spear");
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const gA = buildStaff(H.always, mat);
  gA.group.name = "uruk-fac-staff-always";
  group.add(gA.group);
  const [hx, hz] = W.toWorld(...W.facPoint(hospF!, 0, 0));
  const [gx, gz] = W.toWorld(...W.facPoint(Bk, 0, 0));
  const STAFF_R2 = 170 * 170;
  let acc = -1;
  anim.push((t) => {
    const hr = civicView.hour,
      me = civicView.me;
    const on = hr >= 0 && civicView.home === 0 && me[0] < W.POCKET_X0;
    const nearA =
      (hx - me[0]) ** 2 + (hz - me[1]) ** 2 < STAFF_R2 ||
      (gx - me[0]) ** 2 + (gz - me[1]) ** 2 < STAFF_R2;
    gA.group.visible = on && nearA;
    if (!gA.group.visible || t - acc < 0.1) return;
    acc = t;
    gA.update(t);
  });
}