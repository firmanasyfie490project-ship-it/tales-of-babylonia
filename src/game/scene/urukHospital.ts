// REVISI v74 — RUANG DALAM RUMAH SAKIT URUK (interior HD, kantong terpisah x ≈ 1500 seperti rumah & balai istana)
//  Masuk lewat pintu depan gedung (tombol MASUK RUMAH SAKIT) → atap gedung tidak pernah lagi "bolong"/tembus pandang.
//  Tata ruang terstruktur (sama persis dengan tabrakan urukWorld.HOSP_ROOM):
//   · LOBI & ADMINISTRASI — meja pendaftaran cedar berpanel lazuardi, buku catatan tablet, 4 bangku tunggu, pot tanaman
//   · APOTEK             — loket ke lobi, rak guci & botol obat dua dinding, meja racik (lumpang, timbangan, mangkuk)
//   · GAWAT DARURAT/IGD  — 4 ranjang bertirai linen, troli obat, meja jaga, pita merah di dinding
//   · KORIDOR            — lantai keramik bergaris pemandu, papan nama tiap ruang di atas pintu
//   · RAWAT JALAN 1 & 2  — meja dokter, kursi pasien, ranjang periksa, lemari ramuan, bagan tubuh di dinding
//   · RUANG ISTIRAHAT    — 3 dipan staf, meja makan & bangku, tempayan air, karpet hangat
//   · RAWAT INAP         — 14 ranjang berselimut + meja samping, meja jaga perawat & lemari obat
//  Lantai KERAMIK berpola (tekstur kanvas sekali lukis, beda warna tiap zona) + KARPET tenun; dinding plester putih
//  hangat dengan dado keramik hijau-putih, pita lazuardi tipis, plafon balok cedar & panel terang.
//  Staf (dokter, perawat, apoteker, petugas administrasi) & pasien statis beranimasi ringan: shift siang & malam.
//  Semua geometri digabung per material; hanya tampil saat pemain berada di dalam rumah sakit.
import * as THREE from "three";
import { cone, cyl, sph, type V3 } from "./builders";
import { merge } from "./oasisKit";
import * as W from "../urukWorld";
import { Room, lamps, warmMats } from "./urukGov";
import { tapestryTexture } from "./urukTextures";
import { buildStaff, type StaffSpec } from "./urukGovStaff";
import { civicView } from "../urukCivic";
import { lightsOn } from "../urukSchedule";

const PI = Math.PI;
const Y = W.GOV_Y;
const H = W.HOSP_ROOM;

// ---------------------------------------------------------------------------------------------- TEKSTUR KANVAS
const _tex = new Map<string, THREE.Texture | null>();
function cv2d(w: number, h: number) {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  return g ? ([c, g] as const) : null;
}
/** keramik persegi 4 × 4 per tekstur: nat tipis, variasi warna halus, kilap glasir */
function tileTexture(key: string, base: string, alt: string, grout: string, accent?: string) {
  if (_tex.has(key)) return _tex.get(key)!;
  const C = cv2d(512, 512);
  if (!C) return _tex.set(key, null).get(key)!;
  const [c, g] = C;
  g.fillStyle = grout;
  g.fillRect(0, 0, 512, 512);
  let s = 1234 + key.length * 77;
  const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++) {
      const x = i * 128 + 3,
        y = j * 128 + 3,
        w = 122;
      g.fillStyle = (i + j) % 2 ? alt : base;
      g.fillRect(x, y, w, w);
      // variasi glasir & bintik halus
      g.fillStyle = `rgba(255,255,255,${0.05 + rnd() * 0.06})`;
      g.fillRect(x, y, w, w * 0.45);
      for (let k = 0; k < 40; k++) {
        g.fillStyle = `rgba(0,0,0,${rnd() * 0.035})`;
        g.fillRect(x + rnd() * w, y + rnd() * w, 2 + rnd() * 3, 2 + rnd() * 3);
      }
      // kilap sudut
      const gr = g.createLinearGradient(x, y, x + w, y + w);
      gr.addColorStop(0, "rgba(255,255,255,0.16)");
      gr.addColorStop(0.5, "rgba(255,255,255,0)");
      gr.addColorStop(1, "rgba(0,0,0,0.06)");
      g.fillStyle = gr;
      g.fillRect(x, y, w, w);
      if (accent && (i + j) % 2 === 0) {
        // motif bunga roset kecil di tengah keramik
        g.fillStyle = accent;
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * PI * 2;
          g.beginPath();
          g.arc(x + w / 2 + Math.cos(a) * 14, y + w / 2 + Math.sin(a) * 14, 7, 0, PI * 2);
          g.fill();
        }
        g.beginPath();
        g.arc(x + w / 2, y + w / 2, 8, 0, PI * 2);
        g.fill();
      }
    }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  _tex.set(key, t);
  return t;
}
/** papan nama ruang: latar lazuardi berbingkai emas, tulisan putih + lambang daun hijau.
 *  REVISI v75: kanvas 1024 × 256 (tajam), ukuran huruf menyesuaikan panjang tulisan (dulu "GAWAT DARURAT",
 *  "RUANG ISTIRAHAT" dll. keluar bingkai & menimpa lambang daun), mipmap + anisotropi tinggi. */
function signTexture(text: string) {
  const key = `sign:${text}`;
  if (_tex.has(key)) return _tex.get(key)!;
  const C = cv2d(1024, 256);
  if (!C) return _tex.set(key, null).get(key)!;
  const [c, g] = C;
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, "#2d62bd");
  gr.addColorStop(1, "#163674");
  g.fillStyle = gr;
  g.fillRect(0, 0, 1024, 256);
  g.strokeStyle = "#e8b84a";
  g.lineWidth = 14;
  g.strokeRect(10, 10, 1004, 236);
  g.strokeStyle = "rgba(255,236,180,0.55)";
  g.lineWidth = 3;
  g.strokeRect(28, 28, 968, 200);
  // lambang daun penyembuh
  g.fillStyle = "#47a95a";
  g.beginPath();
  g.ellipse(104, 128, 30, 56, 0.5, 0, PI * 2);
  g.fill();
  g.strokeStyle = "#d8f0c8";
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(80, 170);
  g.lineTo(128, 86);
  g.stroke();
  // REVISI v76: seluruh tulisan papan dalam ruangan rumah sakit menggunakan aksara paku Uruk (bukan bahasa Indonesia)
  const x0 = 170,
    x1 = 980;
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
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
  g.strokeStyle = "rgba(232,184,74,0.32)";
  g.lineWidth = 3;
  for (const dy of [66, 190]) {
    g.beginPath();
    g.moveTo(x0, dy);
    g.lineTo(x1, dy);
    g.stroke();
  }
  const nGlyph = Math.max(5, Math.min(10, Math.round(text.length * 0.65)));
  const step = (x1 - x0) / nGlyph;
  for (let i = 0; i < nGlyph; i++) {
    const gx = x0 + (i + 0.5) * step;
    const gw = Math.min(step * 0.72, 82);
    const strokes = 3 + Math.floor(rnd() * 3);
    for (let k = 0; k < strokes; k++) {
      const mode = Math.floor(rnd() * 4);
      const ox = (rnd() - 0.5) * gw * 0.55;
      const oy = (rnd() - 0.5) * 56;
      const len = 42 + rnd() * 34;
      const ang = mode === 0 ? PI / 2 : mode === 1 ? 0 : mode === 2 ? PI / 4 : PI * 0.72;
      const sx = mode === 0 ? gx + ox : gx - len * 0.45 + ox * 0.4;
      const sy = mode === 0 ? 128 - len * 0.45 + oy * 0.35 : 128 + oy;
      wedge(sx + 2, sy + 2, len, ang, "rgba(0,0,0,0.34)");
      wedge(sx, sy, len, ang, "#fff6e0");
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  _tex.set(key, t);
  return t;
}

// ---------------------------------------------------------------------------------------------- PERABOT
type Ctx = { R: Room; root: THREE.Group; anim: ((t: number) => void)[] };
const WOOD = 0x8a5a32,
  WOOD2 = 0x5e3e22,
  LINEN = 0xf6f2e8,
  SHEET = 0xbcd8c0,
  LAPIS = 0x2a5aa0,
  GREEN = 0x4a8a4a,
  GOLD = 0xe0b048,
  RED = 0xa8302a,
  WALLC = 0xf4ece0;
const JAR = [0xb8704a, 0x8a5a3a, 0x5a8a5a, 0xd8c8a0, 0x2a5aa0, 0xa8643a, 0xeadcc0];

/** ranjang pasien: rangka kayu, kasur linen, bantal, selimut hijau pucat, papan kepala */
function bed(C: Ctx, b: (typeof W.HOSP_BEDS)[number], blanket = true) {
  const { R } = C;
  const along = b.head === 2 ? "u" : "v";
  const L = 2.2,
    Wd = 1.0;
  const wu = along === "u" ? L : Wd,
    dv = along === "u" ? Wd : L;
  for (const eu of [-1, 1])
    for (const ev of [-1, 1])
      R.lbox(WOOD2, b.u + eu * (wu / 2 - 0.06), b.v + ev * (dv / 2 - 0.06), Y, 0.08, 0.46, 0.08);
  R.box("cedar", b.u, b.v, Y + 0.36, wu, 0.1, dv, 0xb07a4a);
  R.lbox(LINEN, b.u, b.v, Y + 0.46, wu - 0.08, 0.15, dv - 0.08);
  // kepala ranjang
  const hu = b.head === 2 ? b.u + L / 2 - 0.3 : b.u,
    hv = b.head === 2 ? b.v : b.v + b.head * (L / 2 - 0.3);
  R.lbox(0xffffff, hu, hv, Y + 0.6, b.head === 2 ? 0.45 : 0.75, 0.12, b.head === 2 ? 0.75 : 0.45);
  const bu = b.head === 2 ? b.u + L / 2 - 0.03 : b.u,
    bv = b.head === 2 ? b.v : b.v + b.head * (L / 2 - 0.03);
  R.box("cedar", bu, bv, Y, b.head === 2 ? 0.07 : wu, 1.05, b.head === 2 ? dv : 0.07, 0x9a6a42);
  R.box(
    "gold",
    bu,
    bv,
    Y + 1.05,
    b.head === 2 ? 0.1 : wu + 0.04,
    0.05,
    b.head === 2 ? dv + 0.04 : 0.1,
  );
  if (blanket) {
    const ku = b.head === 2 ? b.u - 0.25 : b.u,
      kv = b.head === 2 ? b.v : b.v - b.head * 0.25;
    R.lbox(
      SHEET,
      ku,
      kv,
      Y + 0.6,
      b.head === 2 ? 1.5 : wu - 0.02,
      0.06,
      b.head === 2 ? dv - 0.02 : 1.5,
    );
  }
}
/** rak obat: rangka cedar 4 papan berisi guci, botol & gulungan resep */
function medRack(
  C: Ctx,
  u0: number,
  u1: number,
  v0: number,
  v1: number,
  h: number,
  front: 1 | -1,
  seed: number,
) {
  const { R } = C;
  const alongV = v1 - v0 > u1 - u0,
    cu = (u0 + u1) / 2,
    cv = (v0 + v1) / 2,
    len = alongV ? v1 - v0 : u1 - u0,
    dep = alongV ? u1 - u0 : v1 - v0;
  const B = (a: number, d: number, y0: number, wl: number, hh: number, wd: number, col: number) =>
    alongV
      ? R.lbox(col, cu + d, cv + a, y0, wd, hh, wl)
      : R.lbox(col, cu + a, cv + d, y0, wl, hh, wd);
  B(0, -front * (dep / 2 - 0.05), Y, len, h, 0.06, 0x5e3e22);
  for (const e of [-1, 1]) B(e * (len / 2 - 0.04), 0, Y, 0.08, h, dep, 0x6a4428);
  let s = seed;
  const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const nS = 5;
  for (let k = 0; k < nS; k++) {
    const yy = Y + 0.1 + (k * (h - 0.25)) / (nS - 1);
    B(0, 0, yy, len - 0.1, 0.05, dep, 0x8a5a32);
    if (k === nS - 1) continue;
    for (let a = -len / 2 + 0.25; a < len / 2 - 0.2; a += 0.26) {
      const p = alongV ? [cu + front * 0.05, cv + a] : [cu + a, cv + front * 0.05];
      const r = rnd(),
        col = JAR[Math.floor(rnd() * JAR.length)]!;
      if (r < 0.55) R.lgeo(col, cyl(0.08, 0.1, 0.22 + rnd() * 0.12, 10), p[0]!, p[1]!, yy + 0.17);
      else if (r < 0.85) {
        R.lgeo(0x6a9ab8, cyl(0.05, 0.06, 0.2, 8), p[0]!, p[1]!, yy + 0.15);
        R.lgeo(0xd8c088, cyl(0.025, 0.025, 0.06, 6), p[0]!, p[1]!, yy + 0.28);
      } else R.lgeo(0xeadcc0, cyl(0.05, 0.05, 0.3, 8), p[0]!, p[1]!, yy + 0.08, [0, 0, PI / 2]);
    }
  }
  B(0, 0, Y + h, len + 0.1, 0.08, dep + 0.08, 0x7a5232);
}
/** meja kayu berkaki 4 (top y = h) */
function table(C: Ctx, u0: number, u1: number, v0: number, v1: number, h: number, top = 0x9a6a42) {
  const { R } = C;
  const cu = (u0 + u1) / 2,
    cv = (v0 + v1) / 2,
    wu = u1 - u0,
    dv = v1 - v0;
  R.box("cedar", cu, cv, Y + h - 0.07, wu, 0.07, dv, top);
  for (const eu of [-1, 1])
    for (const ev of [-1, 1])
      R.lbox(WOOD2, cu + eu * (wu / 2 - 0.08), cv + ev * (dv / 2 - 0.08), Y, 0.08, h - 0.07, 0.08);
}
function stool(C: Ctx, u: number, v: number) {
  C.R.lbox(WOOD2, u, v, Y, 0.42, 0.42, 0.42);
  C.R.lbox(0x3e6a4a, u, v, Y + 0.42, 0.46, 0.05, 0.46);
}
function bench(C: Ctx, u0: number, u1: number, v0: number, v1: number, back: -1 | 1) {
  const { R } = C;
  const cu = (u0 + u1) / 2,
    cv = (v0 + v1) / 2;
  R.box("cedar", cu, cv, Y + 0.38, u1 - u0, 0.07, v1 - v0, 0xb07a4a);
  for (const e of [-1, 1])
    R.lbox(WOOD2, cu + e * ((u1 - u0) / 2 - 0.2), cv, Y, 0.12, 0.38, v1 - v0 - 0.1);
  R.box("cedar", cu, cv + back * ((v1 - v0) / 2 - 0.03), Y + 0.45, u1 - u0, 0.45, 0.05, 0x9a6a42);
  R.lbox(0x3e6a4a, cu, cv, Y + 0.45, u1 - u0 - 0.2, 0.04, v1 - v0 - 0.12);
}
function plant(C: Ctx, u: number, v: number, s = 1) {
  const { R } = C;
  R.lgeo(0xb8704a, cyl(0.38 * s, 0.28 * s, 0.6 * s, 14), u, v, Y + 0.3 * s);
  R.lgeo(0xe0b048, new THREE.TorusGeometry(0.38 * s, 0.03, 5, 18), u, v, Y + 0.6 * s, [
    PI / 2,
    0,
    0,
  ]);
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * PI * 2;
    R.lgeo(
      k % 2 ? GREEN : 0x5aa04a,
      cone(0.14 * s, 1.1 * s, 5),
      u + Math.cos(a) * 0.12 * s,
      v + Math.sin(a) * 0.12 * s,
      Y + 1.1 * s,
      [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5],
    );
  }
}
/** tirai linen pembatas ranjang IGD (rel kayu di atas) */
function curtain(C: Ctx, u0: number, u1: number, v: number) {
  const { R } = C;
  const n = Math.max(3, Math.round((u1 - u0) / 0.35));
  for (let i = 0; i < n; i++) {
    const u = u0 + ((i + 0.5) * (u1 - u0)) / n;
    R.lbox(
      i % 2 ? 0xd8eadc : 0xc8dccc,
      u,
      v + (i % 2 ? 0.03 : -0.03),
      Y + 0.25,
      (u1 - u0) / n + 0.02,
      1.95,
      0.03,
    );
  }
  R.lbox(WOOD2, (u0 + u1) / 2, v, Y + 2.25, u1 - u0, 0.05, 0.05);
}
/** papan nama di muka dinding. (u, v) = garis TENGAH dinding (tebal 0,4 m), (du, dv) = arah muka yang dituju.
 *  REVISI v75: dulu papan ditempel di sisi yang salah (masuk ke dalam dinding / menghadap tembok) dan bidang tulisan
 *  sebidang dengan bingkai emas → berkedip (z-fighting). Kini: bingkai 4 cm di depan muka dinding, tulisan 1,5 cm di
 *  depan bingkai, material tak terpengaruh kabut & selalu terang. */
function sign(C: Ctx, text: string, u: number, v: number, du: number, dv: number, y = 4.0) {
  const tx = signTexture(text);
  const face = 0.2,
    W0 = 2.9,
    H0 = 0.72;
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(W0, H0),
    new THREE.MeshBasicMaterial({ map: tx, color: tx ? 0xf2f2f2 : LAPIS, toneMapped: false }),
  );
  const pu = u + du * (face + 0.055),
    pv = v + dv * (face + 0.055);
  const [x, yy, z] = C.R.P(pu, pv, Y + y);
  m.position.set(x, yy, z);
  m.rotation.y = W.govYaw(du, dv);
  m.name = `hosp-sign-${text}`;
  C.root.add(m);
  // bingkai emas (tebal 4 cm) menempel muka dinding, sedikit lebih besar dari papan
  const bu = u + du * (face + 0.02),
    bv = v + dv * (face + 0.02);
  C.R.lbox(
    GOLD,
    bu,
    bv,
    Y + y - H0 / 2 - 0.06,
    Math.abs(dv) > 0 ? W0 + 0.14 : 0.04,
    H0 + 0.12,
    Math.abs(du) > 0 ? W0 + 0.14 : 0.04,
  );
}

// ---------------------------------------------------------------------------------------------- CANGKANG
/** bidang lantai keramik satu zona (UV dalam meter → pola sambung antar zona) */
function floorZone(
  root: THREE.Group,
  R: Room,
  Z: { u0: number; u1: number; v0: number; v1: number },
  mat: THREE.Material,
  y: number,
  tile: number,
) {
  const w = Z.u1 - Z.u0,
    d = Z.v1 - Z.v0;
  const g = new THREE.PlaneGeometry(w, d);
  const uv = g.getAttribute("uv") as THREE.BufferAttribute,
    pos = g.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, (pos.getX(i) + Z.u0 + w / 2) / tile, (pos.getY(i) - Z.v0 - d / 2) / tile);
  const m = new THREE.Mesh(g, mat);
  m.rotation.set(-PI / 2, 0, 0, "YXZ");
  m.rotation.y = W.govYaw(0, 1) + PI;
  const [x, yy, z] = R.P((Z.u0 + Z.u1) / 2, (Z.v0 + Z.v1) / 2, y);
  m.position.set(x, yy, z);
  m.name = "hosp-floor";
  root.add(m);
  return m;
}
function shell(C: Ctx) {
  const { R, root } = C;
  const hu = H.hu,
    hv = H.hv,
    h = H.h;
  // pelat dasar (di bawah keramik)
  R.box("pave", 0, 0, Y - 0.4, hu * 2 + 1.2, 0.4, hv * 2 + 1.2, 0xe8dcc8);
  // KERAMIK per zona
  const mk = (key: string, a: string, b: string, gr: string, acc?: string) => {
    const t = tileTexture(key, a, b, gr, acc);
    return new THREE.MeshLambertMaterial({
      map: t,
      color: t ? 0xffffff : 0xeee4d4,
      emissive: 0x16100a,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
  };
  const cream = mk("hc", "#f2ead8", "#e8dcc4", "#b8a88a", "rgba(42,90,160,0.55)"),
    mint = mk("hm", "#eef4ea", "#dcebdc", "#a8b8a4"),
    white = mk("hw", "#f8f6f2", "#eceae4", "#b4b0a8"),
    terra = mk("ht", "#e8c8a0", "#d4a878", "#8a6a48", "rgba(58,110,70,0.5)");
  const byZone: Record<W.HospZone["id"], THREE.Material> = {
    admin: cream,
    hall: cream,
    pharmacy: terra,
    er: white,
    rj1: mint,
    rj2: mint,
    rest: terra,
    ward: mint,
  };
  for (const Z of W.HOSP_ZONES) floorZone(root, R, Z, byZone[Z.id], Y + 0.004, 1.2);
  // garis pemandu lazuardi di koridor & pinggiran keramik
  R.lbox(LAPIS, 0, 2, Y, hu * 2 - 1, 0.012, 0.16);
  R.lbox(RED, 20, 10, Y, 0.16, 0.012, 11);
  // DINDING LUAR: plester putih hangat, dado keramik hijau-putih, pita lazuardi tipis, kornis cedar
  const outer: [number, number, number, number][] = [
    [0, -hv - 0.3, hu * 2 + 1.2, 0.6],
    [0, hv + 0.3, hu * 2 + 1.2, 0.6],
    [-hu - 0.3, 0, 0.6, hv * 2],
    [hu + 0.3, 0, 0.6, hv * 2],
  ];
  for (const [u, v, wu, dv] of outer) {
    const front = v > hv;
    if (front) {
      // dinding depan berpintu: pintu utama (u ±1.7) & REVISI v75 PINTU IGD (u 18.4…21.6) ke serambi IGD di luar
      const E0 = W.HOSP_ER.door[0],
        E1 = W.HOSP_ER.door[1];
      for (const [a, b] of [
        [-hu - 0.6, -1.7],
        [1.7, E0],
        [E1, hu + 0.6],
      ] as const)
        R.box("lime", (a + b) / 2, v, Y - 0.4, b - a, h + 0.8, dv, WALLC);
      R.box("lime", 0, v, Y + 3.4, 3.4, h - 3.4, dv, WALLC);
      R.box("lime", (E0 + E1) / 2, v, Y + 3.4, E1 - E0, h - 3.4, dv, WALLC);
      // kusen & daun pintu kayu (tertutup dari dalam, berpaku perunggu) — pintu utama & pintu IGD
      for (const cu of [0, (E0 + E1) / 2]) {
        for (const sd of [-1, 1]) {
          R.box("cedar", cu + sd * 1.8, v - 0.32, Y, 0.22, 3.5, 0.12, 0x7a5232);
          R.box("cedar", cu + sd * 0.82, v - 0.05, Y, 1.62, 3.3, 0.1, cu ? 0x8a3a2a : 0x6a4428);
          for (let k = 0; k < 4; k++)
            R.lgeo(0xc89a4a, sph(0.04, 6, 4), cu + sd * 0.82, v - 0.12, Y + 0.6 + k * 0.7);
        }
        R.box("cedar", cu, v - 0.32, Y + 3.4, 3.8, 0.22, 0.12, 0x7a5232);
        R.box("gold", cu, v - 0.34, Y + 3.62, 3.9, 0.06, 0.1);
      }
    } else R.box("lime", u, v, Y - 0.4, wu, h + 0.8, dv, WALLC);
  }
  // dado keramik + pita di muka dalam dinding (semua dinding luar & dalam) — 3 cm di depan muka dinding
  const faces: [number, number, number, number, number][] = [];
  // dinding luar (muka dalam)
  faces.push([0, -hv, hu * 2, 0, 1], [-hu, 0, hv * 2, 1, 0], [hu, 0, hv * 2, -1, 0]);
  faces.push(
    [-(hu + 1.7) / 2 - 0.85 + 0.85, hv, hu - 1.7, 0, -1],
    [(1.7 + W.HOSP_ER.door[0]) / 2, hv, W.HOSP_ER.door[0] - 1.7, 0, -1],
    [(W.HOSP_ER.door[1] + hu) / 2, hv, hu - W.HOSP_ER.door[1], 0, -1],
  );
  for (const [u, v, len, du, dv] of faces) {
    const al = du === 0;
    const pu = u + du * 0.02,
      pv = v + dv * 0.02;
    R.lbox(0xd4e8d8, pu, pv, Y, al ? len : 0.04, 1.2, al ? 0.04 : len);
    R.lbox(
      0x7aa88a,
      pu + du * 0.01,
      pv + dv * 0.01,
      Y + 1.2,
      al ? len : 0.05,
      0.08,
      al ? 0.05 : len,
    );
    R.lbox(LAPIS, pu + du * 0.01, pv + dv * 0.01, Y + 1.32, al ? len : 0.05, 0.12, al ? 0.05 : len);
    R.lbox(
      0x8a6040,
      pu + du * 0.02,
      pv + dv * 0.02,
      Y + h - 0.45,
      al ? len : 0.08,
      0.2,
      al ? 0.08 : len,
    );
  }
  // DINDING DALAM (sekat) dari tabrakan HOSP_ROOM.solid: kotak tipis 0,4 m
  for (const b of H.solid) {
    const wu = b.u1 - b.u0,
      dv = b.v1 - b.v0;
    const thin = Math.min(wu, dv);
    if (Math.abs(thin - 0.4) > 0.01 || Math.max(wu, dv) < 1) continue;
    const cu = (b.u0 + b.u1) / 2,
      cv = (b.v0 + b.v1) / 2;
    R.box("lime", cu, cv, Y, wu, h, dv, 0xf8f2e8);
    R.lbox(0xd4e8d8, cu, cv, Y, wu + 0.06, 1.2, dv + 0.06);
    R.lbox(0x7aa88a, cu, cv, Y + 1.2, wu + 0.08, 0.08, dv + 0.08);
    R.lbox(LAPIS, cu, cv, Y + 1.32, wu + 0.08, 0.12, dv + 0.08);
  }
  // ambang atas pintu-pintu dalam (balok cedar di atas celah, menyatu dengan sekat)
  const lintU: [number, number, number][] = [
    [-21.3, -18.7, 4],
    [18.7, 21.3, 4],
    [-26.3, -23.7, 0],
    [-17.3, -14.7, 0],
    [-8.3, -5.7, 0],
    [4, 7.4, 0],
    [20, 23.4, 0],
  ];
  // REVISI v75: pintu dalam DITINGGIKAN (bebas 3,4 m, dulu 2,6 m → kepala tokoh/topi menembus ambang saat lewat)
  for (const [u0, u1, v] of lintU) {
    R.box("lime", (u0 + u1) / 2, v, Y + 3.6, u1 - u0, h - 3.6, 0.4, 0xf8f2e8);
    R.box("cedar", (u0 + u1) / 2, v, Y + 3.4, u1 - u0 + 0.3, 0.2, 0.5, 0x7a5232);
    // kusen tegak kiri-kanan (menutup tepi sekat dengan rapi)
    for (const e of [u0, u1]) R.box("cedar", e, v, Y, 0.16, 3.4, 0.5, 0x7a5232);
  }
  // bukaan lebar lobi ↔ koridor: balok besar + 2 tiang
  R.box("lime", 0, 4, Y + 3.6, 20, h - 3.6, 0.4, 0xf8f2e8);
  R.box("cedar", 0, 4, Y + 3.36, 20.2, 0.26, 0.56, 0x7a5232);
  R.box("gold", 0, 4, Y + 3.3, 20.3, 0.06, 0.6);
  for (const u of [-9.6, 9.6, -3.4, 3.4]) {
    R.box("sand", u, 4, Y, 0.6, 0.3, 0.6, 0xf0e6d4);
    R.geo("cedar", cyl(0.2, 0.22, 3.1, 16), 0xa87a4a, u, 4, Y + 1.85);
    R.box("gold", u, 4, Y + 3.15, 0.5, 0.2, 0.5);
  }
  // pintu lebar IGD ↔ lobi
  R.box("lime", 10, 15.7, Y + 3.6, 0.4, h - 3.6, 3.4, 0xf8f2e8);
  R.box("cedar", 10, 15.7, Y + 3.4, 0.5, 0.2, 3.7, 0x7a5232);
  // loket apotek (jendela berbingkai di sekat lobi)
  R.box("lime", -10, 13, Y + 2.6, 0.4, h - 2.6, 4, 0xf8f2e8);
  R.box("cedar", -10, 13, Y + 2.45, 0.55, 0.16, 4.2, 0x7a5232);
  R.box("cedar", -10, 13, Y, 1.4, 1.05, 4, 0x8a5a32);
  R.box("gold", -10, 13, Y + 1.05, 1.5, 0.05, 4.1);
  // PLAFON: panel plester terang + balok cedar + jendela atap (cahaya lembut)
  R.box("lime", 0, 0, Y + h, hu * 2 + 1.2, 0.4, hv * 2 + 1.2, 0xfff8ee);
  const nb = 10;
  for (let i = 0; i <= nb; i++) {
    const v = -hv + (i * hv * 2) / nb;
    R.box("cedar", 0, v, Y + h - 0.4, hu * 2, 0.4, 0.34, 0x9a6a44);
  }
  for (const u of [-20, -10, 0, 10, 20])
    R.box("cedar", u, 0, Y + h - 0.55, 0.42, 0.55, hv * 2, 0x7a5232);
  const glow = new THREE.MeshBasicMaterial({
    color: 0xfff4dc,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
    fog: false,
  });
  const sky: THREE.BufferGeometry[] = [];
  for (const [u, v] of [
    [-20, 12],
    [0, 12],
    [20, 12],
    [-15, -10],
    [5, -10],
    [17, -10],
    [0, 2],
  ] as const) {
    const pl = new THREE.PlaneGeometry(3.2, 1.6);
    pl.rotateX(PI / 2);
    pl.rotateY(W.govYaw(0, 1));
    const [x, y, z] = R.P(u, v, Y + h - 0.02);
    pl.translate(x, y, z);
    sky.push(pl);
    R.lbox(0x7a5232, u, v, Y + h - 0.12, 3.5, 0.1, 0.12);
    R.lbox(0x7a5232, u, v, Y + h - 0.12, 0.12, 0.1, 1.9);
  }
  const skyM = new THREE.Mesh(
    merge(
      sky.map((g) => {
        const n = g.index ? g.toNonIndexed() : g;
        const c = new Float32Array(n.getAttribute("position").count * 3).fill(1);
        n.setAttribute("color", new THREE.BufferAttribute(c, 3));
        return n;
      }),
    ),
    glow,
  );
  skyM.name = "hosp-skylights";
  root.add(skyM);
}

// ---------------------------------------------------------------------------------------------- ISI RUANG
function furnish(C: Ctx, staff: { always: StaffSpec[]; day: StaffSpec[]; night: StaffSpec[] }) {
  const { R } = C;
  const S = (
    list: StaffSpec[],
    u: number,
    v: number,
    y: number,
    du: number,
    dv: number,
    kind: StaffSpec["kind"],
    sit: boolean,
    act: StaffSpec["act"],
    lie = false,
  ) => {
    const [x, z] = W.govWorld(H, u, v);
    list.push({
      x,
      z,
      y,
      yaw: W.govYaw(du, dv),
      kind,
      sit,
      act,
      seed: list.length * 5.9 + u * 0.21 + v * 0.13 + 4,
      lie,
    });
  };
  // REVISI v75: tinggi duduk = dudukan bangku/bangku kecil (atas ±0,47 m) − tinggi paha tokoh duduk (0,515 m) → pasien &
  //  staf tidak lagi "melayang" di atas kursi. Tokoh berbaring: kaki di ujung kaki ranjang (lihat lieAt).
  const SEAT = Y - 0.03,
    BED = Y + 0.6;
  /** titik kaki pasien berbaring di ranjang b (kepala tepat di bantal, tidak menembus kepala ranjang / dinding) */
  const lieAt = (b: (typeof W.HOSP_BEDS)[number]): [number, number] =>
    b.head === 2 ? [b.u - 0.95, b.v] : [b.u, b.v - b.head * 0.95];
  // ===== LOBI & ADMINISTRASI
  R.box("cedar", 0, 8.9, Y, 10, 1.05, 1.0, 0x8a5a32);
  R.box("glaze", 0, 9.42, Y + 0.15, 9.6, 0.7, 0.04, 0xffffff);
  R.box("cedar", 0, 8.9, Y + 1.05, 10.3, 0.08, 1.2, 0xb88a5a);
  R.box("gold", 0, 9.52, Y + 1.0, 10.3, 0.05, 0.05);
  for (let k = 0; k < 6; k++) R.lbox(0xc89a6a, -3.8 + k * 1.5, 8.8, Y + 1.13, 0.34, 0.05, 0.44);
  R.lgeo(0x6a4a2a, cyl(0.1, 0.12, 0.16, 10), 2.6, 8.7, Y + 1.21);
  for (const u of [-3, 0, 3]) stool(C, u, 7.6);
  // rak arsip pendaftaran di belakang meja
  medRack(C, -4.5, 4.5, 5.0, 5.6, 2.0, 1, 71);
  bench(C, -8.2, -3, 12.7, 13.3, 1);
  bench(C, 3, 8.2, 12.7, 13.3, 1);
  bench(C, -8.2, -3, 15.3, 15.9, 1);
  bench(C, 3, 8.2, 15.3, 15.9, 1);
  plant(C, -9.3, 19.3);
  plant(C, 9.3, 19.3);
  plant(C, -9.3, 5.0, 0.8);
  plant(C, 9.3, 5.0, 0.8);
  sign(C, "ADMINISTRASI", 0, 4, 0, 1, 4.9);
  S(staff.day, -2.2, 7.2, Y, 0, 1, "clerk", false, "write");
  S(staff.day, 2.2, 7.2, Y, 0, 1, "clerk", false, "gesture");
  S(staff.night, 0, 7.2, Y, 0, 1, "clerk", false, "read");
  // REVISI v75: pasien tunggu duduk DI ATAS bangku (pinggul di tengah dudukan, punggung ke sandaran) — dulu berdiri di
  //  udara 0,3 m di belakang sandaran bangku
  for (const [u, v] of [
    [-6.8, 13.05],
    [-4.4, 13.05],
    [4.4, 13.05],
    [6.2, 15.65],
  ] as const)
    S(staff.day, u, v, SEAT, 0, -1, "patient", true, u > 5 ? "listen" : "idle");
  S(staff.night, -5.6, 13.05, SEAT, 0, -1, "patient", true, "idle");
  // ===== APOTEK
  medRack(C, -30, -29.2, 5, 19.5, 2.6, 1, 11);
  medRack(C, -28.8, -11, 19.2, 20, 2.6, -1, 12);
  table(C, -24, -19, 10, 12, 0.9);
  R.lgeo(0x8a7a6a, cyl(0.16, 0.12, 0.2, 12), -23, 11, Y + 1.0);
  R.lgeo(0x6a4a2a, cyl(0.02, 0.025, 0.3, 6), -22.95, 11, Y + 1.15, [0.5, 0, 0]);
  R.lgeo(GREEN, sph(0.14, 10, 8), -21.6, 10.6, Y + 0.97);
  R.lgeo(0xb8704a, cyl(0.1, 0.12, 0.26, 10), -20.2, 11.4, Y + 1.03);
  // timbangan perunggu
  R.geo("bronze", cyl(0.03, 0.04, 0.5, 8), 0xffffff, -19.8, 10.5, Y + 1.15);
  R.geo("bronze", new THREE.BoxGeometry(0.7, 0.03, 0.04), 0xffffff, -19.8, 10.5, Y + 1.4);
  for (const e of [-1, 1])
    R.geo("bronze", cyl(0.12, 0.1, 0.03, 12), 0xffffff, -19.8 + e * 0.33, 10.5, Y + 1.28);
  sign(C, "APOTEK", -20, 4, 0, -1, 4.3);
  sign(C, "APOTEK", -10, 13, 1, 0, 3.9);
  S(staff.day, -11.2, 12.2, Y, 1, 0, "nurse", false, "count");
  S(staff.day, -21.5, 12.6, Y, 0, -1, "nurse", false, "hold");
  S(staff.night, -11.2, 13.4, Y, 1, 0, "nurse", false, "count");
  // ===== GAWAT DARURAT (IGD)
  for (const b of W.HOSP_BEDS.filter((q) => q.zone === "er")) bed(C, b);
  for (const v of [8.35, 12.05, 15.75]) curtain(C, 27.2, 30, v);
  table(C, 12, 14.4, 6, 7.2, 0.95, 0xd8d0c0);
  // troli obat
  const TU = 24.5; // REVISI v75: troli digeser dari depan pintu IGD
  R.lbox(0xb0b8b8, TU, 19, Y + 0.2, 1.2, 0.05, 1.2);
  R.lbox(0xd8d4cc, TU, 19, Y + 0.85, 1.2, 0.06, 1.2);
  for (const eu of [-1, 1])
    for (const ev of [-1, 1])
      R.lbox(0x6a6a6a, TU + eu * 0.52, 19 + ev * 0.52, Y, 0.06, 0.9, 0.06);
  for (let k = 0; k < 5; k++)
    R.lgeo(JAR[k]!, cyl(0.06, 0.07, 0.18, 8), TU - 0.4 + k * 0.2, 19, Y + 1.0);
  sign(C, "PINTU IGD", 20, 20.2, 0, -1, 4.3);
  R.lbox(RED, 29.9, 12, Y + 1.55, 0.04, 0.25, 15.5);
  sign(C, "GAWAT DARURAT", 20, 4, 0, -1, 4.3);
  sign(C, "IGD", 10, 15.7, -1, 0, 4.3);
  for (const b of W.HOSP_BEDS.filter((q) => q.zone === "er" && (q.v === 10.2 || q.v === 17.6))) {
    const [fu, fv] = lieAt(b);
    S(staff.always, fu, fv, BED, -1, 0, "patient", false, "idle", true);
  }
  S(staff.day, 26.9, 10.2, Y, 1, 0, "doctor", false, "gesture");
  S(staff.day, 26.9, 17.2, Y, 1, 0.2, "nurse", false, "hold");
  S(staff.day, 13.2, 7.8, Y, 0, -1, "nurse", false, "write");
  S(staff.night, 26.9, 10.6, Y, 1, 0, "doctor", false, "hold");
  S(staff.night, 13.2, 7.8, Y, 0, -1, "nurse", false, "write");
  // ===== KORIDOR: bangku & tanaman di dinding sekat
  plant(C, -29, 2, 0.8);
  plant(C, 29, 2, 0.8);
  // ===== RAWAT JALAN 1 & 2
  for (const [c, rackU, bedZ, label] of [
    [-25.75, -29.65, "rj1", "RAWAT JALAN 1"],
    [-16.75, -12.55, "rj2", "RAWAT JALAN 2"],
  ] as const) {
    table(C, c - 1.75, c + 1.75, -14, -13, 0.8);
    R.lgeo(0xeadcc0, cyl(0.05, 0.05, 0.5, 8), c - 0.8, -13.5, Y + 0.83, [0, 0, PI / 2]);
    R.lgeo(0x8a7a6a, cyl(0.1, 0.08, 0.12, 10), c + 0.9, -13.5, Y + 0.86);
    stool(C, c, -14.6);
    stool(C, c - 0.6, -12.2);
    medRack(
      C,
      rackU - 0.35,
      rackU + 0.35,
      -18,
      -8,
      2.2,
      rackU < c ? 1 : -1,
      bedZ === "rj1" ? 31 : 32,
    );
    for (const b of W.HOSP_BEDS.filter((q) => q.zone === bedZ)) bed(C, b, false);
    // bagan tubuh di dinding (gulungan kulit)
    R.lbox(0xe6d4a8, c, -19.93, Y + 1.7, 1.4, 1.6, 0.03);
    R.lbox(0x9a2a22, c, -19.9, Y + 2.4, 0.3, 0.3, 0.02);
    R.lbox(0x6a4a2a, c, -19.9, Y + 1.85, 0.12, 0.6, 0.02);
    // karpet kecil
    sign(C, label, c, 0, 0, 1, 4.3);
    S(staff.day, c, -14.6, SEAT, 0, 1, "doctor", true, c < -20 ? "write" : "gesture");
    S(staff.day, c - 0.6, -12.2, SEAT, 0, -1, "patient", true, "listen");
  }
  S(staff.night, -25.75, -14.6, SEAT, 0, 1, "doctor", true, "read");
  // ===== RUANG ISTIRAHAT
  for (const b of W.HOSP_BEDS.filter((q) => q.zone === "rest")) bed(C, b, true);
  table(C, -8.5, -5.5, -11, -9.5, 0.75);
  bench(C, -8.5, -5.5, -8.6, -8, 1);
  R.lgeo(0xb8704a, cyl(0.1, 0.12, 0.24, 10), -7.6, -10.2, Y + 0.87);
  R.lgeo(0xd8c8a0, cyl(0.12, 0.1, 0.06, 10), -6.4, -10.3, Y + 0.78);
  for (const u of [-3.1, -2.5]) {
    R.lgeo(0xa8643a, sph(0.32, 12, 10), u, -5.1, Y + 0.32, undefined, [1, 1.3, 1]);
    R.lgeo(0x8a4a2a, cyl(0.12, 0.16, 0.14, 10), u, -5.1, Y + 0.78);
  }
  sign(C, "RUANG ISTIRAHAT", -7, 0, 0, 1, 4.3);
  S(staff.day, -7.6, -8.3, SEAT, 0, -1, "nurse", true, "idle");
  S(staff.day, -6.2, -8.3, SEAT, 0, -1, "nurse", true, "read");
  // staf malam tidur di dipan (kepala di −v, kaki di ujung kaki dipan)
  S(staff.night, -10, -18.7 + 0.95, BED, 0, 1, "nurse", false, "idle", true);
  S(staff.night, -4, -18.7 + 0.95, BED, 0, 1, "doctor", false, "idle", true);
  // ===== RAWAT INAP
  const ward = W.HOSP_BEDS.filter((q) => q.zone === "ward");
  ward.forEach((b, i) => {
    bed(C, b, i % 3 !== 2);
    // meja samping ranjang
    if (b.head === -1 && i < 8) {
      R.lbox(WOOD, b.u + 1.6, b.v - 0.6, Y, 0.5, 0.55, 0.5);
      R.lgeo(0xb8704a, cyl(0.06, 0.07, 0.16, 8), b.u + 1.6, b.v - 0.6, Y + 0.63);
    }
    if (i % 3 !== 2) {
      const [fu, fv] = lieAt(b);
      S(staff.always, fu, fv, BED, 0, -b.head, "patient", false, "idle", true);
    }
  });
  table(C, 27.6, 29.8, -12, -8, 0.95, 0xd8d0c0);
  medRack(C, 29.2, 29.8, -16.2, -13.2, 2.2, -1, 41);
  stool(C, 27, -10);
  sign(C, "RAWAT INAP", 5.7, 0, 0, 1, 4.3);
  sign(C, "RAWAT INAP", 21.7, 0, 0, 1, 4.3);
  S(staff.day, 27, -10, SEAT, 1, 0, "nurse", true, "write");
  S(staff.day, 3.7, -16.9, Y, 0, -1, "nurse", false, "hold");
  S(staff.day, 13.3, -16.9, Y, 0, -1, "doctor", false, "gesture");
  S(staff.day, 16.5, -3.3, Y, 0, 1, "nurse", false, "gesture");
  S(staff.night, 27, -10, SEAT, 1, 0, "nurse", true, "write");
  S(staff.night, 19.7, -16.9, Y, 0, -1, "nurse", false, "hold");
  // KARPET tenun: jalur pintu → meja pendaftaran, area tunggu, ruang istirahat, ruang dokter
  const tt = tapestryTexture();
  const rugMat = new THREE.MeshLambertMaterial({
    map: tt,
    color: tt ? 0xffffff : 0x8e1620,
    emissive: 0x140a04,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });
  for (const [u, v, w, d] of [
    [0, 14.6, 2.4, 9.4],
    [-5.6, 14.6, 5.4, 4.6],
    [5.6, 14.6, 5.4, 4.6],
    [-7, -12, 5, 6],
    [-25.75, -13.4, 3.4, 3.6],
    [-16.75, -13.4, 3.4, 3.6],
  ] as const) {
    const g = new THREE.PlaneGeometry(w, d);
    const m = new THREE.Mesh(g, rugMat);
    m.rotation.set(-PI / 2, 0, 0, "YXZ");
    m.rotation.y = W.govYaw(0, 1) + PI;
    const [x, y, z] = R.P(u, v, Y + 0.018);
    m.position.set(x, y, z);
    m.name = "hosp-rug";
    C.root.add(m);
    // tepi rumbai emas
    R.lbox(0xc89a3a, u, v - d / 2, Y, w, 0.025, 0.08);
    R.lbox(0xc89a3a, u, v + d / 2, Y, w, 0.025, 0.08);
  }
  // LAMPU gantung perunggu di tiap ruang
  lamps(
    R,
    C.root,
    C.anim,
    [
      [0, 12],
      [-20, 12],
      [20, 12],
      [-15, 2],
      [15, 2],
      [-25.75, -10],
      [-16.75, -10],
      [-7, -12],
      [6, -10],
      [20, -10],
    ],
    2.4,
  );
}

/** isi ruang dalam (dibangun sekali) */
function buildRoom(detail: number) {
  const root = new THREE.Group();
  root.name = "uruk-hospital-room";
  const R = new Room(H, detail);
  const a: ((t: number) => void)[] = [];
  const C: Ctx = { R, root, anim: a };
  const staff = { always: [] as StaffSpec[], day: [] as StaffSpec[], night: [] as StaffSpec[] };
  shell(C);
  furnish(C, staff);
  const meshes = R.K.build(root);
  const mats = warmMats(meshes);
  const lam = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a1a0c });
  if (R.Ld.length) {
    const dm = new THREE.Mesh(merge(R.Ld), lam);
    dm.name = "hosp-detail";
    root.add(dm);
  }
  const staffMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x24160a });
  const sA = buildStaff(staff.always, staffMat),
    sD = buildStaff(staff.day, staffMat),
    sN = buildStaff(staff.night, staffMat);
  sA.group.name = "uruk-hospital-patients";
  sD.group.name = "uruk-hospital-day";
  sN.group.name = "uruk-hospital-night";
  root.add(sA.group, sD.group, sN.group);
  return { root, staff, a, mats, lam, staffMat, sA, sD, sN };
}

/** BANGUN ruang dalam rumah sakit → group (kantong x ≈ 1500). Hanya tampil saat pemain di dalam.
 *  PERFORMA: isi ruang dibangun MALAS saat pemain pertama kali masuk (di balik layar transisi) — tidak menambah
 *  waktu muat kota. `prebuild` memaksa bangun sekarang (tes). */
export function buildHospitalInterior(
  anim: ((t: number) => void)[],
  detail: number,
  prebuild = false,
) {
  const group = new THREE.Group();
  group.name = "uruk-hospital-interior";
  let B: ReturnType<typeof buildRoom> | null = null;
  const ensure = () => {
    if (!B) {
      B = buildRoom(detail);
      B.root.visible = false;
      group.add(B.root);
    }
    return B;
  };
  if (prebuild) ensure();
  const DAY = new THREE.Color(0x2a1a0c),
    NIGHT = new THREE.Color(0x4a2a10);
  let lastNight: boolean | null = null;
  anim.push((t) => {
    const [mx, mz] = civicView.me;
    const on = mx > W.POCKET_X0 && W.govAt(mx, mz) === H;
    if (!on) {
      if (B) B.root.visible = false;
      return;
    }
    const b = ensure();
    b.root.visible = true;
    const hr = civicView.hour;
    const dayShift = hr < 0 || (hr >= 6 && hr < 18);
    b.sD.group.visible = dayShift;
    b.sN.group.visible = !dayShift;
    b.sA.update(t);
    if (dayShift) b.sD.update(t);
    else b.sN.update(t);
    for (const fn of b.a) fn(t);
    const night = hr >= 0 ? lightsOn(hr) : false;
    if (night === lastNight) return;
    lastNight = night;
    b.lam.emissive.copy(night ? NIGHT : DAY);
    b.staffMat.emissive.copy(night ? NIGHT : DAY);
    for (const m of b.mats) m.emissiveIntensity = night ? 0.85 : 0.5;
  });
  return {
    group,
    /** daftar staf (membangun isi ruang bila belum) */
    get staff() {
      return ensure().staff;
    },
  };
}