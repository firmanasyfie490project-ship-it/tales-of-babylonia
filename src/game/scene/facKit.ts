// REVISI v78 — ALAT BANTU FASILITAS URUK (dipindah dari urukFacilities.ts tanpa perubahan perilaku) supaya Rumah Sakit,
//  Barak, Lumbung & Gudang Distribusi, Kedai Bir dan Kawasan Bengkel Kerajinan memakai penulis kotak, papan nama
//  bertulisan aksara Uruk, staf statis & obor dinding yang SAMA (tampilan seragam, satu sumber kode).
import * as THREE from "three";
import { cyl, type V3 } from "./builders";
import { put } from "./oasisKit";
import * as W from "../urukWorld";
import type { StaffSpec } from "./urukGovStaff";
import type { PBRKit, PK } from "./urukPBR";

const { CITY_ROT } = W;
void CITY_ROT;
export type FrameWriter = ReturnType<typeof frameWriter>;

/** penulis kotak & benda pada kerangka lokal (u maju, t samping) yang diputar `yaw` di titik dunia `at(u,t)` */
export function frameWriter(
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
export function facYaw(F: W.Facility, du: number, dt: number) {
  const [x0, z0] = W.toWorld(...W.facPoint(F, 0, 0)),
    [x1, z1] = W.toWorld(...W.facPoint(F, du, dt));
  return Math.atan2(x1 - x0, z1 - z0);
}
/** spesifikasi staf statis (perawat, tabib, pasien, pengawal) di titik fasilitas (u, t) */
export function facStaff(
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
export function signTex(
  text: string,
  sub: string,
  bg0: string,
  bg1: string,
  fg: string,
  aspect: number,
) {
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
        const ang =
          mode === 0 ? Math.PI / 2 : mode === 1 ? 0 : mode === 2 ? Math.PI / 4 : Math.PI * 0.72;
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
    drawRow(
      H * 0.74,
      H * 0.16,
      Math.max(7, Math.min(14, Math.round(sub.length * 0.55))),
      "#f6e6b8",
      118,
    );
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
export function facSign(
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
/** REVISI v77: obor dinding/tiang — pelat besi menempel permukaan di u = faceU, lengan braket menjorok ke −u, mangkuk api */
export function wallTorch(B: FrameWriter, fires: V3[], faceU: number, t: number, y: number) {
  const IRON = 0x3a3634;
  B.box(faceU - 0.03, t, y, 0.18, 0.46, 0.06, IRON);
  B.box(faceU - 0.2, t, y + 0.02, 0.06, 0.06, 0.34, IRON);
  B.box(faceU - 0.24, t, y - 0.1, 0.05, 0.26, 0.05, IRON, 0.55);
  B.geo(cyl(0.13, 0.08, 0.22, 8), faceU - 0.38, t, y + 0.12, 0x8a6a3a);
  fires.push(B.Q(faceU - 0.38, t, y + 0.3));
}