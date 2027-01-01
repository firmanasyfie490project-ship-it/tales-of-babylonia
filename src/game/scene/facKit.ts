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

/** REVISI v80 — HD OTOMATIS: kotak & benda berwarna polos dipetakan ke material PBR bertekstur menurut warnanya
 *  (kayu → papan, lumpur/kapur → plester, batu → balok batu, kain berwarna & kain tipis → anyaman tenun, hijau →
 *  dedaunan, emas/perunggu → logam tempa). Benda KECIL (< 0,2 m) tetap warna polos & masuk daftar DETAIL (Ld) yang
 *  disembunyikan saat jauh → grafis naik, beban HP justru turun. */
export interface HDOpts {
  /** daftar geometri detail kecil (warna polos, disembunyikan saat pemain jauh) */
  Ld?: THREE.BufferGeometry[];
}
const _bb = new THREE.Box3(),
  _sz = new THREE.Vector3(),
  _hc = new THREE.Color(),
  _hsl = { h: 0, s: 0, l: 0 };
const GOLDS = new Set([
  0xe0b048, 0xe8bc58, 0xd8a848, 0xd8a838, 0xf6d070, 0xf2cb6b, 0xc89a48, 0xe0a83a,
]);
const BRONZES = new Set([0xb07a3a, 0xc0903a, 0xb8863a, 0xa07028, 0xb08840, 0xd89a3a]);
const CLOTHS = new Set([0xd6c094, 0xece2cc, 0xd8ccb0, 0xd8c49a, 0xc8bc98, 0xd8c8a0]);
/** warna air, kaca menyala, cahaya → biarkan polos (bukan bahan bangunan) */
const KEEP = new Set([
  0x3a8ab8, 0x1a3a4a, 0xcfe8f4, 0xffca72, 0xffd890, 0x22160c, 0x1e120a, 0x2a1a10, 0x3a2414,
]);
/** REVISI v80: hanya geometri TERTUTUP yang boleh ke material PBR satu sisi (FrontSide) — bidang, mangkuk setengah
 *  bola & silinder terbuka tetap di material polos dua sisi (tidak ada permukaan yang "hilang" dilihat dari belakang) */
export function closedGeo(g: THREE.BufferGeometry) {
  const P =
    (g as THREE.BufferGeometry & { parameters?: Record<string, number | boolean> }).parameters ??
    {};
  const full = (v: unknown, m: number) => v === undefined || (v as number) >= m - 1e-4;
  switch (g.type) {
    case "BoxGeometry":
    case "IcosahedronGeometry":
    case "OctahedronGeometry":
    case "DodecahedronGeometry":
    case "ExtrudeGeometry":
      return true;
    case "TorusGeometry":
      return full(P["arc"], Math.PI * 2);
    case "CylinderGeometry":
    case "ConeGeometry":
      return !P["openEnded"] && full(P["thetaLength"], Math.PI * 2);
    case "SphereGeometry":
      return (
        full(P["phiLength"], Math.PI * 2) && !P["thetaStart"] && full(P["thetaLength"], Math.PI)
      );
    default:
      return false;
  }
}
/** ukuran terbesar geometri (m) */
export function geoSize(g: THREE.BufferGeometry) {
  g.computeBoundingBox();
  _bb.copy(g.boundingBox!).getSize(_sz);
  return { max: Math.max(_sz.x, _sz.y, _sz.z), min: Math.min(_sz.x, _sz.y, _sz.z) };
}
/** jenis tekstur HD untuk warna `col` (null = tetap warna polos) */
export function hdKind(col: number, size: { max: number; min: number }, isBox = true): PK | null {
  if (KEEP.has(col)) return null;
  if (GOLDS.has(col)) return "gold";
  if (BRONZES.has(col)) return "bronze";
  _hc.setHex(col).getHSL(_hsl, THREE.SRGBColorSpace); // HSL dalam ruang sRGB (sesuai warna yang ditulis)
  const { h, s, l } = _hsl;
  const thin = size.min < 0.07 && size.max > 0.5;
  if (l < 0.07) return null;
  if (s > 0.7 && l > 0.5) return null; // cahaya / bara / lentera menyala
  // hijau: pagar tanaman, rumput, rambatan
  if (h > 0.17 && h < 0.45 && s > 0.2) return "leaf";
  // kain berwarna (merah, biru, ungu, toska, oranye terang) — tipis = kain, tebal biru = bata glasir
  if (s > 0.42 && (h < 0.04 || h > 0.5 || (h > 0.04 && h < 0.13 && l > 0.42 && s > 0.62))) {
    if (!thin && isBox && h > 0.55 && h < 0.7) return "lapis";
    return "weave";
  }
  // kayu (coklat gelap–sedang)
  if (h >= 0.03 && h <= 0.13 && l < 0.46) return "plank";
  // karung, wol & kain krem
  if (CLOTHS.has(col)) return "weave";
  // kain polos / karung / wol tipis
  if (thin && l > 0.6) return "weave";
  // batu abu-abu hangat (saturasi rendah)
  if (s < 0.22 && l >= 0.35) return "stone";
  // lumpur, kapur, tanah liat, pasir
  if (h >= 0.02 && h <= 0.17) return "plaster";
  return null;
}
/** tint untuk jenis berwarna sendiri (lapis/emas/perunggu): dekatkan ke putih supaya warna tekstur tetap terbaca */
export function hdTint(k: PK, col: number) {
  if (k === "gold" || k === "bronze") return 0xfff4e0;
  if (k === "lapis") return _hc.setHex(col).lerp(new THREE.Color(0xffffff), 0.55).getHex();
  return col;
}

const plateMap = new WeakMap<object, { u: number; t: number; wt: number; du: number; top: number }[]>();
/** penulis kotak & benda pada kerangka lokal (u maju, t samping) yang diputar `yaw` di titik dunia `at(u,t)` */
export function frameWriter(
  L: THREE.BufferGeometry[],
  at: (u: number, t: number) => [number, number],
  yaw: number,
  kit?: PBRKit,
  hd?: HDOpts,
) {
  const Q = (u: number, t: number, y: number): V3 => {
    const [x, z] = at(u, t);
    return [x, y, z];
  };
  /** REVISI v80: salurkan benda ke tekstur HD / daftar detail / warna polos */
  const emit = (g: THREE.BufferGeometry, col: number, p: V3) => {
    if (hd && kit) {
      const sz = geoSize(g);
      if (sz.max < 0.2 && hd.Ld) {
        put(hd.Ld, g, col, p);
        return;
      }
      const k = sz.max >= 0.2 && closedGeo(g) ? hdKind(col, sz, g.type === "BoxGeometry") : null;
      if (k) {
        kit.add(k, g, hdTint(k, col), p);
        return;
      }
    }
    put(L, g, col, p);
  };
  /** Lapisan horizontal perlu jarak nyata, bukan hanya 6 mm: dari jauh kedalaman GPU bisa membulatkan keduanya
   *  ke piksel yang sama. Berlaku juga pada ambang gerbang/teras, bukan hanya lantai di bawah CY+0.12. */
  const plates = plateMap.get(at) ?? [];
  plateMap.set(at, plates);
  const lift = (u: number, t: number, y: number, wt: number, h: number, du: number) => {
    if (h > 0.3 || wt < 0.6 || du < 0.6 || wt * du < 2) return y;
    let top = y + h / 2;
    for (let k = 0; k < 8; k++) {
      const hit = plates.find(
        (p) =>
          Math.abs(p.top - top) < 0.025 &&
          Math.abs(p.u - u) < (p.du + du) / 2 - 0.01 &&
          Math.abs(p.t - t) < (p.wt + wt) / 2 - 0.01,
      );
      if (!hit) break;
      top = hit.top + 0.03;
    }
    plates.push({ u, t, wt, du, top });
    return top - h / 2;
  };
  /** REVISI v83 (GERBANG & TEMBOK BEBAS GLITCH): di sekitar fasilitas tanah diturunkan ke CY−0.12, sedangkan tembok,
   *  pilar gerbang & alas bangunan dulu berhenti tepat di CY → ada CELAH GELAP 12 cm di kaki tembok yang terlihat dari
   *  luar (tembok tampak melayang / berkedip di tepi tanah). Kini setiap balok tegak yang berdiri di CY ditanam
   *  sampai CY−0.45 sehingga kakinya selalu masuk ke tanah. Bagian yang ditanam tak terlihat dari dalam halaman. */
  const FOOT = W.CY - 0.45;
  const sink = (y: number, h: number): [number, number] => {
    const bot = y - h / 2;
    if (h < 0.3 || Math.abs(bot - W.CY) > 0.035) return [y, h];
    const nh = h + (bot - FOOT);
    return [FOOT + nh / 2, nh];
  };
  return {
    Q,
    /** REVISI v75: kotak bertekstur PBR (plester, bata glasir, emas, paving) — warna polos bila tanpa kit */
    pbox(k: PK, u: number, t: number, y: number, wt: number, h: number, du: number, col: number) {
      [y, h] = sink(y, h);
      y = lift(u, t, y, wt, h, du);
      const g = new THREE.BoxGeometry(wt, h, du);
      g.rotateY(yaw);
      if (kit) kit.add(k, g, col, Q(u, t, y));
      else put(L, g, col, Q(u, t, y));
    },
    pgeo(k: PK, g: THREE.BufferGeometry, u: number, t: number, y: number, col: number) {
      const open = !closedGeo(g);
      g.rotateY(yaw);
      if (kit) kit.add(k, g, col, Q(u, t, y), [0, 0, 0], 1, false, false, open);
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
      if (!rx && !rz) {
        [y, h] = sink(y, h);
        y = lift(u, t, y, wt, h, du);
      }
      const g = new THREE.BoxGeometry(wt, h, du);
      if (rx) g.rotateX(rx);
      if (rz) g.rotateZ(rz);
      g.rotateY(yaw);
      emit(g, col, Q(u, t, y));
    },
    geo(g: THREE.BufferGeometry, u: number, t: number, y: number, col: number, rx = 0, rz = 0) {
      if (rx) g.rotateX(rx);
      if (rz) g.rotateZ(rz);
      g.rotateY(yaw);
      emit(g, col, Q(u, t, y));
    },
    /** REVISI v80: benda selalu warna polos (lampu menyala, air, terpal bergantian) */
    flat(g: THREE.BufferGeometry, u: number, t: number, y: number, col: number) {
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
/** REVISI v81 (SUMUR TANPA AIR): bibir sumur dulu silinder PADAT → tutupnya menutupi cakram air di dalamnya, sumur tampak
 *  terisi pasir. Kini cincin terbuka: dinding luar, dinding dalam gelap (berlumut), bibir torus, air biru berkilau
 *  0.3 m di bawah bibir & cincin riak terang. */
export function wellShaft(
  B: FrameWriter,
  u: number,
  t: number,
  r: number,
  h: number,
  col: number,
  rim: number,
) {
  const wall = 0.16;
  B.geo(new THREE.CylinderGeometry(r, r + 0.08, h, 28, 1, true), u, t, W.CY + h / 2, col);
  const inner = new THREE.CylinderGeometry(r - wall, r - wall, h + 0.5, 24, 1, true);
  inner.scale(-1, 1, 1); // sisi dalam menghadap ke tengah (terlihat dari atas)
  B.flat(inner, u, t, W.CY + h / 2 - 0.25, 0x4a4a3a);
  B.geo(new THREE.TorusGeometry(r - wall / 2, wall * 0.62, 6, 28).rotateX(Math.PI / 2), u, t, W.CY + h, rim);
  B.flat(new THREE.CircleGeometry(r - wall, 24).rotateX(-Math.PI / 2), u, t, W.CY + h - 0.32, 0x2f7fae);
  B.flat(new THREE.RingGeometry((r - wall) * 0.55, (r - wall) * 0.62, 24).rotateX(-Math.PI / 2), u, t, W.CY + h - 0.315, 0x7ac4e0);
  B.flat(new THREE.CircleGeometry((r - wall) * 0.18, 12).rotateX(-Math.PI / 2), u + 0.2, t - 0.15, W.CY + h - 0.314, 0xbfe6f4);
}