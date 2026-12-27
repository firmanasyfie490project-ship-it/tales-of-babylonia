// Source path: src/game/scene/urukPlots.ts

// REVISI TAHAP 1 — PENANDA KAVLING KOSONG LAPIS 3 (r 234–278) Kota Uruk.
//  Belum ada gedung baru: tiap kavling hanya diberi bingkai kerb batu kapur rendah, 4 batu sudut, dan satu TUGU ZONA
//  (alas bata, tiang, panji berwarna zona, papan nama). Data posisi & tabrakan berasal dari urukWorld (PLOTS,
//  plotCorners, plotMarker) → yang digambar = yang ditabrak. Semua geometri digabung ke daftar L kota (satu material
//  bata kota, tanpa draw call baru); papan nama memakai SATU atlas kanvas → +1 draw call untuk 16 papan.
// REVISI v77: kavling yang sudah ditempati Rumah Sakit & Barak (W.PLOTS[].facility) tidak lagi diberi kerb, batu sudut,
//  tugu & papan "KAVLING KOSONG" — hanya W.FREE_PLOTS (fasilitas lain menyusul).
import * as THREE from "three";
import * as W from "../urukWorld";
import { put } from "./oasisKit";
import type { V3 } from "./builders";

const PI = Math.PI;

export function buildPlotMarkers(L: THREE.BufferGeometry[], group: THREE.Group, detail: number) {
  const { CY, CITY_ROT, toWorld } = W;
  const P = (f: number, s: number, y: number): V3 => {
    const [x, z] = toWorld(f, s);
    return [x, y, z];
  };
  /** rotasi Y agar sumbu Z kotak mengarah ke sudut lokal θ */
  const yawL = (th: number) => CITY_ROT - th;
  const kerbA = 0xd8c8a4,
    kerbB = 0xc8b690;
  /** satu ruas kerb lurus dari (f0, s0) ke (f1, s1) */
  const kerb = (f0: number, s0: number, f1: number, s1: number, k: number) => {
    const len = Math.hypot(f1 - f0, s1 - s0);
    if (len < 0.2) return;
    const phi = Math.atan2(s1 - s0, f1 - f0);
    put(
      L,
      new THREE.BoxGeometry(0.5, 0.16, len + 0.04),
      k % 3 ? kerbA : kerbB,
      P((f0 + f1) / 2, (s0 + s1) / 2, CY + 0.08),
      [0, yawL(phi), 0],
    );
  };
  const SEG = detail > 0.7 ? 3 : 4.5;
  const IN = 0.35; // kerb sedikit masuk dari garis batas
  for (const pl of W.FREE_PLOTS) {
    // ---- bingkai kerb: busur dalam, busur luar, 2 sisi lurus sejajar jalan pembatas
    const rI = W.PLOT_R.r0 + IN,
      rO = W.PLOT_R.r1 - IN;
    let k = 0;
    for (const r of [rI, rO]) {
      const [b0, b1] = W.plotEdgeAngles(pl, r, IN);
      const n = Math.max(2, Math.ceil(((b1 - b0) * r) / SEG));
      for (let i = 0; i < n; i++) {
        const t0 = b0 + ((b1 - b0) * i) / n,
          t1 = b0 + ((b1 - b0) * (i + 1)) / n;
        kerb(Math.cos(t0) * r, Math.sin(t0) * r, Math.cos(t1) * r, Math.sin(t1) * r, k++);
      }
    }
    for (const side of [0, 1]) {
      const [i0, i1] = W.plotEdgeAngles(pl, rI, IN),
        [o0, o1] = W.plotEdgeAngles(pl, rO, IN);
      const ai = side ? i1 : i0,
        ao = side ? o1 : o0;
      kerb(Math.cos(ai) * rI, Math.sin(ai) * rI, Math.cos(ao) * rO, Math.sin(ao) * rO, k++);
    }
    // ---- 4 batu sudut (bata gelap bertopi batu kapur)
    const S = W.PLOT_STONE;
    for (const [cf, cs] of W.plotCorners(pl)) {
      const a = Math.atan2(cs, cf);
      put(L, new THREE.BoxGeometry(S.half * 2, S.h - 0.12, S.half * 2), 0x8a6844, P(cf, cs, CY + (S.h - 0.12) / 2), [0, yawL(a), 0]);
      put(L, new THREE.BoxGeometry(S.half * 2 + 0.12, 0.12, S.half * 2 + 0.12), 0xe0d2b0, P(cf, cs, CY + S.h - 0.06), [0, yawL(a), 0]);
    }
    // ---- tugu zona: alas bata, tiang, panji warna zona, mahkota emas
    const m = W.plotMarker(pl),
      M = W.PLOT_MARKER,
      R3: V3 = [0, yawL(m.a), 0];
    put(L, new THREE.BoxGeometry(M.hv * 2, 0.5, M.hu * 2), 0x9a7650, P(m.f, m.s, CY + 0.25), R3);
    put(L, new THREE.BoxGeometry(M.hv * 1.5, 2.3, M.hu * 1.3), 0xc4a37a, P(m.f, m.s, CY + 0.5 + 1.15), R3);
    put(L, new THREE.BoxGeometry(M.hv * 2, 0.22, M.hu * 2), 0xe0d2b0, P(m.f, m.s, CY + 2.91), R3);
    put(L, new THREE.ConeGeometry(0.32, 0.5, 4), 0xe8b84a, P(m.f, m.s, CY + M.h - 0.05), [0, yawL(m.a) + PI / 4, 0]);
    // panji kain warna zona menempel sisi luar tiang (dari jalan lingkar tampak di balik papan nama)
    const rr = Math.hypot(m.f, m.s) + M.hu * 0.66 + 0.04;
    put(L, new THREE.BoxGeometry(M.hv * 1.2, 1.5, 0.06), pl.color, P(Math.cos(m.a) * rr, Math.sin(m.a) * rr, CY + 1.65), R3);
  }

  // ---- papan nama: satu atlas kanvas 2 kolom × 8 baris (512 × 128 per papan)
  const NCOL = 2,
    NROW = 8,
    CW = 512,
    CH = 128;
  const cv = document.createElement("canvas");
  cv.width = CW * NCOL;
  cv.height = CH * NROW;
  const g = cv.getContext("2d");
  if (g) {
    W.FREE_PLOTS.forEach((pl, i) => {
      const x0 = (i % NCOL) * CW,
        y0 = Math.floor(i / NCOL) * CH;
      g.fillStyle = "#e6d3a8";
      g.fillRect(x0, y0, CW, CH);
      g.strokeStyle = "#7a5a32";
      g.lineWidth = 8;
      g.strokeRect(x0 + 6, y0 + 6, CW - 12, CH - 12);
      g.fillStyle = "#" + pl.color.toString(16).padStart(6, "0");
      g.fillRect(x0 + 14, y0 + 14, 22, CH - 28);
      g.fillStyle = "#4a3418";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.font = "bold 24px serif";
      g.fillText("KAVLING KOSONG", x0 + CW / 2 + 12, y0 + 34);
      const label = pl.name.replace(/^Kavling /, "");
      let fs = 40;
      g.font = `bold ${fs}px serif`;
      while (fs > 20 && g.measureText(label).width > CW - 80) {
        fs -= 2;
        g.font = `bold ${fs}px serif`;
      }
      g.fillText(label, x0 + CW / 2 + 12, y0 + 82);
    });
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const pos: number[] = [],
    uv: number[] = [],
    nrm: number[] = [];
  const PW = 2.1,
    PH = 0.52;
  W.FREE_PLOTS.forEach((pl, i) => {
    const m = W.plotMarker(pl);
    // papan di muka DALAM tugu (menghadap jalan lingkar luar / pusat kota)
    const rr = Math.hypot(m.f, m.s) - W.PLOT_MARKER.hu * 0.66 - 0.03,
      cf = Math.cos(m.a) * rr,
      cs = Math.sin(m.a) * rr,
      // sumbu "kanan" pembaca yang berdiri di jalan lingkar & menghadap tugu (keluar) = θ + 90° → teks tidak terbalik
      tf = -Math.sin(m.a),
      ts = Math.cos(m.a);
    const y0 = CY + 1.45,
      y1 = y0 + PH;
    const c = (u: number, y: number): [number, number, number] => {
      const [x, z] = toWorld(cf + tf * u, cs + ts * u);
      return [x, y, z];
    };
    const u0 = (i % NCOL) / NCOL,
      u1 = u0 + 1 / NCOL,
      v1 = 1 - Math.floor(i / NCOL) / NROW,
      v0 = v1 - 1 / NROW;
    const A = c(-PW / 2, y0),
      B = c(PW / 2, y0),
      C = c(PW / 2, y1),
      D = c(-PW / 2, y1);
    pos.push(...A, ...B, ...C, ...A, ...C, ...D);
    uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
    // normal menghadap pusat kota (dunia)
    const [nx, nz] = toWorld(cf - Math.cos(m.a), cs - Math.sin(m.a));
    const [px, pz] = toWorld(cf, cs);
    for (let k = 0; k < 6; k++) nrm.push(nx - px, 0, nz - pz);
  });
  const pg = new THREE.BufferGeometry();
  pg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  pg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  pg.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
  const plates = new THREE.Mesh(pg, new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide }));
  plates.name = "uruk-plot-signs";
  group.add(plates);
}