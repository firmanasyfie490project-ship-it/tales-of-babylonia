// REVISI HD — Wajah close-up Rukkhadevata: tekstur wajah anime resolusi tinggi (1024²) dilukis di canvas,
// diproyeksikan tepat ke permukaan tengkorak (bukan bola-bola kecil) → mata hijau berlapis, bulu mata lentik,
// alis tipis putih, hidung & bibir lembut, rona pipi; tetap tajam saat kamera "perdekat" di lobby.
// Juga: tengkorak halus beresolusi tinggi + telinga elf panjang berbentuk daun, dan kedip mata alami.
import * as THREE from "three";
import type { PB } from "./builders";

const R = 0.155;
// tengkorak = gabungan dua elipsoid (sama dengan animeSkull agar rambut/hiasan lama tetap pas)
const SKULL = { c: [0, 0, 0], r: [R * 0.97, R, R * 0.98] } as const;
// REVISI wajah cantik: rahang lebih ramping & dagu lancip lembut (wajah oval, tidak bulat/tembem)
const JAW = { c: [0, -0.07, 0.03], r: [0.118 * 0.74, 0.118 * 0.92, 0.118 * 0.86] } as const;
/** jarak dari pusat kepala ke permukaan elipsoid sepanjang arah d (0 bila tidak kena). */
function rayE(e: { c: readonly number[]; r: readonly number[] }, d: number[]) {
  let a = 0, b = 0, c = -1;
  for (let i = 0; i < 3; i++) { const ri = e.r[i]! * e.r[i]!; a += d[i]! * d[i]! / ri; b += -2 * d[i]! * e.c[i]! / ri; c += e.c[i]! * e.c[i]! / ri; }
  const D = b * b - 4 * a * c; return D < 0 ? 0 : (-b + Math.sqrt(D)) / (2 * a);
}
/** Permukaan tengkorak+dagu menyatu MULUS (smooth-max) → tidak ada garis sambungan di pipi saat diperdekat. */
function surfR(d: number[]) {
  const a = rayE(SKULL, d), b = rayE(JAW, d), k = 0.014, h = Math.max(0, Math.min(1, 0.5 + (b - a) / (2 * k)));
  return a * (1 - h) + b * h + k * h * (1 - h);
}
/** REVISI v17: wajah wanita lebih ramping — pipi bawah & rahang menyempit, dagu sedikit lebih pendek (bentuk V lembut,
 *  bukan wajah bulat lebar). Dipakai bersama oleh tengkorak & decal wajah agar tekstur tetap menempel pas. */
function slimP(x: number, y: number, z: number): [number, number, number] {
  const u = Math.max(0, Math.min(1, (-0.005 - y) / 0.15)), s = u * u * (3 - 2 * u);
  const k = 1 - 0.26 * s, fz = z > 0 ? 1 - 0.05 * s : 1;
  return [x * k, y * (1 - 0.08 * s), z * fz];
}
/** REVISI v46 — WAJAH PRIA RAMPING (Firman / gaya Vanitas): dulu Firman memakai tengkorak bulat penuh sehingga wajahnya
 *  tampak BULAT & LEBAR. Kini: pipi bawah menyempit membentuk V tegas, rahang bersudut halus, dagu sedikit lebih panjang
 *  & runcing, wajah keseluruhan sedikit lebih sempit (cranium atas tetap → rambut tetap pas). */
function maleP(x: number, y: number, z: number): [number, number, number] {
  const sm = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const s = sm(0.02, -0.13, y), top = sm(0.07, -0.02, y);
  // lebar: wajah 7% lebih sempit di bawah garis mata + rahang meruncing lembut ke dagu (V halus, bukan lancip)
  const k = (1 - 0.07 * top) * (1 - 0.17 * s);
  const yy = y * (1 - 0.03 * s);
  const fz = z > 0 ? 1 - 0.05 * s : 1;
  return [x * k, yy, z * fz];
}
/** bentuk wajah: false/0 = dasar, true/1 = wanita ramping, "male" = pria ramping (V) */
export type SkullShape = boolean | "male";
const shapeP = (sh: SkullShape, x: number, y: number, z: number): [number, number, number] =>
  sh === "male" ? maleP(x, y, z) : sh ? slimP(x, y, z) : [x, y, z];
function skullGeometry(slim: SkullShape = false) {
  const g = new THREE.SphereGeometry(1, 112, 84), p = g.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const d = [p.getX(i), p.getY(i), p.getZ(i)], r = surfR(d);
    const q = shapeP(slim, d[0]! * r, d[1]! * r, d[2]! * r); p.setXYZ(i, q[0], q[1], q[2]);
  }
  g.computeVertexNormals();
  return g;
}
// area tekstur di bidang XY kepala
const X0 = -0.13, X1 = 0.13, Y1 = 0.1, S = 1024, PX = S / (X1 - X0);
const px = (x: number) => (x - X0) * PX, py = (y: number) => (Y1 - y) * PX;


/** Gaya wajah HD: Rukkhadevata (zamrud, lembut) atau Firman (gaya Vanitas: biru langit tajam, alis hitam, senyum miring). */
export interface FaceStyle { iris: [string, string, string, string]; ring: string; glow: string; pupil: string; leaf: boolean; lash: string; lash2: string;
  brow: string; brow2: string; blush: number; male: boolean; mouth: string; w: number; h: number;
  /** REVISI v16 (opsional): posisi mata (x, y kepala) & ukuran iris — default = nilai lama (dipakai Firman). */
  ex?: number; ey?: number; irx?: number; iry?: number;
  /** REVISI v42 (opsional): warna iris & pendar untuk mata sisi +X (mata KIRI karakter) — beda warna tiap mata. */
  iris2?: [string, string, string, string]; ring2?: string; glow2?: string; pupil2?: string;
  /** REVISI v42 (opsional): pendar mata menyala di luar kelopak (sisi −X / +X). */
  aura?: string; aura2?: string }
export const RUKKHA_STYLE: FaceStyle = { iris: ["#0b4f31", "#178a4c", "#3fcf6e", "#b8ffc9"], ring: "rgba(6,52,30,0.9)", glow: "rgba(170,255,190,0.55)", pupil: "#03291a", leaf: true,
  lash: "#26332d", lash2: "#4d5d54", brow: "#b9c7bf", brow2: "rgba(140,160,150,0.6)", blush: 0.17, male: false, mouth: "#c97a78", w: 130, h: 134, ex: 0.05, ey: -0.015, irx: 68, iry: 88 }; // REVISI: mata lebih anggun (tidak terlalu besar), rona tipis
export const FIRMAN_STYLE: FaceStyle = { iris: ["#0a2a6e", "#1f64d6", "#4fb4ff", "#c9f2ff"], ring: "rgba(8,22,70,0.95)", glow: "rgba(150,225,255,0.6)", pupil: "#04112e", leaf: false,
  lash: "#0d0f18", lash2: "#2a2f44", brow: "#14161f", brow2: "rgba(40,46,70,0.8)", blush: 0.06, male: true, mouth: "#a8625a", w: 124, h: 98 };
/** REVISI v42 — wajah Firman WUJUD BAYANGAN: mata kanan (−X) BIRU MENYALA, mata kiri (+X) MERAH darah, alis tajam. */
export const FIRMAN_SHADOW_STYLE: FaceStyle = { ...FIRMAN_STYLE,
  iris: ["#041a66", "#0f47d8", "#2f8dff", "#9fd4ff"], ring: "rgba(4,18,90,0.98)", glow: "rgba(110,190,255,0.75)", pupil: "#020b3a",
  iris2: ["#4a0008", "#a3101e", "#ff3346", "#ffc2c8"], ring2: "rgba(70,0,10,0.95)", glow2: "rgba(255,150,160,0.6)", pupil2: "#2a0004",
  aura: "rgba(90,170,255,0.55)", aura2: "rgba(255,40,60,0.28)", blush: 0.03 };

/** Telinga elf panjang berbentuk daun (tebal, halus), menunjuk ke belakang-atas. */
function elfEar() {
  const sh = new THREE.Shape();
  sh.moveTo(0, -0.032);
  sh.bezierCurveTo(0.05, -0.04, 0.11, -0.012, 0.17, 0.045);
  sh.bezierCurveTo(0.12, 0.035, 0.06, 0.04, 0.012, 0.034);
  sh.bezierCurveTo(-0.006, 0.01, -0.006, -0.015, 0, -0.032);
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.008, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 4, curveSegments: 24 });
  g.translate(0, 0, -0.004); g.computeVertexNormals();
  return g;
}

export interface RukkhaFace { setBlink(open: boolean): void; setVisible(v: boolean): void }
/** Tengkorak HD halus (segmen tinggi) + telinga elf berbentuk daun, ditambahkan ke PB kepala (material toon + garis tinta). */
export function addRukkhaSkull(hd: PB, skin: number, ears = true, earScale = 0.72, slim: SkullShape = false) {
  hd.add(skullGeometry(slim), skin);
  if (!ears) return hd;
  const eg = elfEar();
  // shape +X = arah ujung telinga → diputar ke luar-belakang-atas
  // REVISI v15: skala telinga bisa diatur (Rukkhadevata baru: telinga elf ramping, lebih kecil & lebih menempel)
  const ez = earScale < 0.6 ? 0.42 : 0.22, ey = earScale < 0.6 ? 1.05 : 0.85;
  hd.add(eg, skin, [0.14, 0.0, -0.012], [0, ey, ez], earScale).add(eg.clone(), skin, [-0.14, 0.0, -0.012], [0, Math.PI - ey, ez], earScale);
  return hd;
}
