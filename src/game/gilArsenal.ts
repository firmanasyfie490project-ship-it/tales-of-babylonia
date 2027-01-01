// REVISI v83 — GUDANG HARTA GATE OF BABYLON (jurus tambahan Gilgamesh playable).
//  Selain E "Gate of Babylon" (hujan senjata) dan F "Tembok Babylon" (rantai Enkidu + tembok), kini ada 6 jurus Gate of
//  Babylon lain yang diambil dari pola BOSS Gilgamesh lama & adegan anime (Fate/Zero, Fate/stay night UBW):
//   1 Penjara Babylon      — tiga lingkar portal mengurung target lalu menembak ke dalam bergiliran (boss: prison)
//   2 Ig-Alima             — portal raksasa terbuka di langit, pedang gunung jatuh menghantam (boss: igalima)
//   3 Kipas Harta          — kubah/kipas portal di belakang Gilgamesh, senjata menyebar seperti sinar ke depan
//   4 Tombak Pemburu       — tiap musuh di sekitar diburu 2 tombak yang mengikuti targetnya
//   5 Hujan Bintang Harta  — portal tinggi di langit, senjata menghujam tegak lurus di area target
//   6 Gerbang Berlapis     — tiga lapis dinding portal di belakang Gilgamesh, salvo beruntun lurus ke target
//  + PASIF "Perisai Babylon": saat diserang, beberapa lapis perisai harta keluar dari portal di depan Gilgamesh
//    dan menahan serangan (tiap lapis satu serangan), lalu cooldown.
//  Modul ini MURNI: hanya menghasilkan daftar tembakan (posisi portal, waktu, sasaran). Mesin menembakkannya lewat
//  peluru senjata Gate of Babylon yang sudah ada (render & damage sama), jadi tidak ada sistem render berat baru.

export type ArsKind = "prison" | "igalima" | "fan" | "hunt" | "meteor" | "layered";

export interface ArsDef {
  id: ArsKind;
  name: string;
  /** label pendek di tombol */
  short: string;
  cd: number;
  /** tombol keyboard (Digit4–Digit9) */
  key: string;
}
export const GIL_ARS = {
  list: [
    { id: "prison", name: "Penjara Babylon", short: "PENJARA", cd: 9, key: "4" },
    { id: "igalima", name: "Ig-Alima", short: "IG-ALIMA", cd: 14, key: "5" },
    { id: "fan", name: "Kipas Harta", short: "KIPAS", cd: 8, key: "6" },
    { id: "hunt", name: "Tombak Pemburu", short: "PEMBURU", cd: 7, key: "7" },
    { id: "meteor", name: "Hujan Bintang Harta", short: "BINTANG", cd: 11, key: "8" },
    { id: "layered", name: "Gerbang Berlapis", short: "BERLAPIS", cd: 10, key: "9" },
  ] as readonly ArsDef[],
  /** kecepatan dasar senjata */
  speed: 52,
  /** waktu portal membuka sebelum senjata keluar */
  open: 0.35,
  prison: { rings: 3, per: 12, r: 9, y: [1.6, 5, 8.6] as readonly number[], dmg: 480, hr: 2.2 },
  igalima: { h: 40, s: 7, dmg: 38000, hr: 9, at: 1.0, speed: 46, small: 10, smallDmg: 700 },
  fan: { rows: 5, cols: 9, r: 6.5, spread: 1.1, near: 9, far: 32, dmg: 560, hr: 2 },
  hunt: { max: 10, range: 48, per: 2, dmg: 1500, hr: 1.9 },
  meteor: { n: 34, r: 10, h: 30, span: 2.0, dmg: 760, hr: 2.6 },
  layered: { walls: 3, cols: 7, rows: 2, gap: 1.8, back: 2.4, w: 13, dmg: 600, hr: 2 },
  shield: {
    /** lapis perisai per aktivasi — tiap lapis menahan satu serangan penuh */
    layers: 4,
    /** lama perisai bertahan (dtk) bila tak habis ditembus */
    dur: 6,
    /** cooldown setelah perisai habis / hilang */
    cd: 10,
    /** jarak lapis pertama & jarak antarlapis di depan Gilgamesh */
    d0: 1.7,
    gap: 0.55,
    y: 1.45,
  },
};

export interface ArsShot {
  /** posisi portal */
  px: number;
  py: number;
  pz: number;
  /** waktu senjata keluar (dtk sejak jurus) */
  at: number;
  /** sasaran tetap (dipakai bila tid < 0 atau target sudah mati) */
  tx: number;
  ty: number;
  tz: number;
  /** id musuh yang diburu (-1 = titik tetap) */
  tid: number;
  d: number;
  hr: number;
  /** varian senjata 0..9 */
  v: number;
  /** skala senjata & portal */
  s: number;
  sp: number;
  fired?: boolean;
}
export interface ArsFoe {
  id: number;
  x: number;
  y: number;
  z: number;
  r: number;
}
export interface ArsCtx {
  x: number;
  z: number;
  yaw: number;
  /** target utama (boss / musuh terdekat) — null = titik di depan */
  tgt: ArsFoe | null;
  foes: ArsFoe[];
  rnd: () => number;
}

const TAU = Math.PI * 2;

export function arsPattern(kind: ArsKind, c: ArsCtx): ArsShot[] {
  const K = GIL_ARS,
    fx = Math.sin(c.yaw),
    fz = Math.cos(c.yaw),
    rx = Math.cos(c.yaw),
    rz = -Math.sin(c.yaw);
  const T = c.tgt ?? { id: -1, x: c.x + fx * 14, y: 0.8, z: c.z + fz * 14, r: 1 };
  const out: ArsShot[] = [];
  const shot = (o: Omit<ArsShot, "sp" | "s" | "v"> & Partial<Pick<ArsShot, "sp" | "s" | "v">>) =>
    out.push({ sp: K.speed, s: 1, v: Math.floor(c.rnd() * 4), ...o });
  // arah Gilgamesh → target (untuk pola yang menghadap target)
  let ax = T.x - c.x,
    az = T.z - c.z;
  const al = Math.hypot(ax, az) || 1;
  ax /= al;
  az /= al;
  const bx = az,
    bz = -ax;
  switch (kind) {
    case "prison": {
      const P = K.prison,
        R = P.r + T.r;
      for (let ring = 0; ring < P.rings; ring++)
        for (let i = 0; i < P.per; i++) {
          const a = (i / P.per) * TAU + ring * (TAU / P.per / 2);
          const px = T.x + Math.cos(a) * R,
            pz = T.z + Math.sin(a) * R,
            py = T.y + P.y[ring]!;
          for (let k = 0; k < 2; k++)
            shot({ px, py, pz, at: 0.35 + ring * 0.22 + i * 0.035 + k * 0.45, tx: T.x, ty: T.y, tz: T.z, tid: T.id, d: P.dmg, hr: P.hr });
        }
      break;
    }
    case "igalima": {
      const I = K.igalima;
      // pedang gunung: portal raksasa tepat di atas target, menghunjam tegak
      shot({ px: T.x, py: I.h, pz: T.z, at: I.at, tx: T.x, ty: 0, tz: T.z, tid: -1, d: I.dmg, hr: I.hr + T.r, v: 0, s: I.s, sp: I.speed });
      // pedang-pedang pengiring menancap melingkar sesudah hantaman
      for (let i = 0; i < I.small; i++) {
        const a = (i / I.small) * TAU,
          r = 5 + T.r;
        shot({ px: T.x + Math.cos(a) * r * 0.6, py: 24, pz: T.z + Math.sin(a) * r * 0.6, at: I.at + 0.75 + i * 0.03, tx: T.x + Math.cos(a) * r, ty: 0, tz: T.z + Math.sin(a) * r, tid: -1, d: I.smallDmg, hr: 2.2 });
      }
      break;
    }
    case "fan": {
      // kubah/kipas: portal tersusun setengah lingkaran tegak di belakang Gilgamesh, senjata memancar ke depan
      const F = K.fan;
      for (let row = 0; row < F.rows; row++)
        for (let col = 0; col < F.cols; col++) {
          const u = col / (F.cols - 1) - 0.5, // −0.5..0.5 kiri-kanan
            v = row / (F.rows - 1); // 0 bawah .. 1 atas
          const th = u * Math.PI * 0.95,
            ph = 0.15 + v * 1.15;
          const px = c.x - ax * 2.2 + bx * Math.sin(th) * F.r * Math.cos(ph * 0.6),
            pz = c.z - az * 2.2 + bz * Math.sin(th) * F.r * Math.cos(ph * 0.6),
            py = 1.2 + Math.sin(ph) * F.r * 0.9 + Math.cos(th) * 1.2;
          // sasaran menyebar di kerucut depan (sudut kolom, jarak baris)
          const ang = u * F.spread,
            dist = F.near + (1 - v) * 0.35 * (F.far - F.near) + c.rnd() * (F.far - F.near) * 0.65;
          const dx = ax * Math.cos(ang) + bx * Math.sin(ang),
            dz = az * Math.cos(ang) + bz * Math.sin(ang);
          shot({ px, py, pz, at: 0.3 + row * 0.07 + Math.abs(u) * 0.3, tx: c.x + dx * dist, ty: 0, tz: c.z + dz * dist, tid: -1, d: F.dmg, hr: F.hr });
        }
      break;
    }
    case "hunt": {
      const H = K.hunt;
      const foes = c.foes
        .map((e) => ({ e, d: Math.hypot(e.x - c.x, e.z - c.z) }))
        .filter((q) => q.d <= H.range)
        .sort((a, b) => a.d - b.d)
        .slice(0, H.max)
        .map((q) => q.e);
      const list = foes.length ? foes : [T];
      list.forEach((e, i) => {
        for (let k = 0; k < H.per; k++) {
          const side = k ? 1 : -1,
            a = (i / Math.max(1, list.length)) * Math.PI * 0.9;
          const px = c.x + rx * side * (1.6 + a) - fx * 1.2,
            pz = c.z + rz * side * (1.6 + a) - fz * 1.2,
            py = 2.6 + (i % 3) * 0.9;
          shot({ px, py, pz, at: 0.3 + i * 0.09 + k * 0.05, tx: e.x, ty: e.y, tz: e.z, tid: e.id, d: H.dmg, hr: H.hr, v: 1 });
        }
      });
      break;
    }
    case "meteor": {
      const M = K.meteor;
      for (let i = 0; i < M.n; i++) {
        const a = c.rnd() * TAU,
          r = Math.sqrt(c.rnd()) * (M.r + T.r);
        const gx = T.x + Math.cos(a) * r,
          gz = T.z + Math.sin(a) * r;
        shot({ px: gx + (c.rnd() - 0.5) * 3, py: M.h + c.rnd() * 5, pz: gz + (c.rnd() - 0.5) * 3, at: 0.45 + (i / M.n) * M.span, tx: gx, ty: 0, tz: gz, tid: -1, d: M.dmg, hr: M.hr, sp: 60 });
      }
      break;
    }
    case "layered": {
      const L = K.layered;
      for (let w = 0; w < L.walls; w++)
        for (let row = 0; row < L.rows; row++)
          for (let col = 0; col < L.cols; col++) {
            const u = (col / (L.cols - 1) - 0.5) * (L.w - w * 2.5),
              back = L.back + w * L.gap;
            const px = c.x - ax * back + bx * u,
              pz = c.z - az * back + bz * u,
              py = 2 + row * 2.4 + w * 1.6;
            // tiap lapis satu salvo: lapis depan dulu, lalu lapis tengah & belakang
            shot({ px, py, pz, at: 0.4 + w * 0.5 + row * 0.06 + Math.abs(u) * 0.015, tx: T.x + bx * u * 0.25, ty: T.y, tz: T.z + bz * u * 0.25, tid: T.id, d: L.dmg, hr: L.hr });
          }
      break;
    }
  }
  return out;
}

/** titik perisai ke-i (lapis) di depan Gilgamesh menghadap `yaw` */
export function shieldPoint(x: number, z: number, y: number, yaw: number, i: number): [number, number, number] {
  const S = GIL_ARS.shield,
    d = S.d0 + i * S.gap;
  return [x + Math.sin(yaw) * d, y + S.y + (i % 2) * 0.12, z + Math.cos(yaw) * d];
}

/** ===== TATA LETAK TOMBOL (rem dari kanan-bawah layar) — dipakai HUD & diuji agar tidak bertabrakan ===== */
export interface PadRect {
  id: string;
  right: number;
  bottom: number;
  size: number;
}
/** tombol Gilgamesh yang sudah ada (sama persis dengan kelas Tailwind di Hud.tsx) */
export const GIL_PAD: PadRect[] = [
  { id: "attack", right: 1.25, bottom: 1.25, size: 5 },
  { id: "E", right: 7.4, bottom: 0.75, size: 3.5 },
  { id: "Q", right: 6.6, bottom: 5.6, size: 4 },
  { id: "R", right: 11.6, bottom: 1, size: 3 },
  { id: "T", right: 11.4, bottom: 5.4, size: 3 },
  { id: "F", right: 16.2, bottom: 2.8, size: 3 },
  { id: "dash", right: 1, bottom: 7.4, size: 3.5 },
];
/** 6 tombol Gudang Harta: satu baris lengkung di ATAS kluster skill (tidak menutupi tengah layar) */
export const ARS_PAD: PadRect[] = [
  { id: "prison", right: 6.2, bottom: 10.6, size: 2.5 },
  { id: "igalima", right: 9.1, bottom: 11.1, size: 2.5 },
  { id: "fan", right: 12.0, bottom: 10.6, size: 2.5 },
  { id: "hunt", right: 14.9, bottom: 9.2, size: 2.5 },
  { id: "meteor", right: 17.2, bottom: 7.0, size: 2.5 },
  { id: "layered", right: 19.9, bottom: 4.5, size: 2.5 },
];
/** indikator pasif perisai (bukan tombol) */
export const SHIELD_PAD: PadRect = { id: "shield", right: 19.6, bottom: 1.2, size: 2.2 };