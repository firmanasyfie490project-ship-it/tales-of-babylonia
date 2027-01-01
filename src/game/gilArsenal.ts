// REVISI v85 — GUDANG HARTA GATE OF BABYLON DIROMBAK (jurus tambahan Gilgamesh playable).
//  Selain E "Gate of Babylon" (hujan senjata) dan F "Tembok Babylon" (rantai Enkidu + tembok), ada 10 formasi
//  Gate of Babylon yang menembakkan senjata legendaris:
//   1 Busur Punggung        — 11 portal MEKAR dari tengah ke tepi di belakang bahu; gelombang kiri→kanan, kanan→kiri,
//                              lalu tepi→tengah dengan senjata besar (portal tengah terakhir, paling besar)
//   2 Sayap Kiri-Kanan      — tiap sayap = 3 bulu × 4 portal melengkung ke atas-belakang; kepakan kiri, kepakan kanan,
//                              tembakan SILANG (X) dari kedua sayap, lalu seluruh sayap menghujam target
//   3 Hujan Langit          — (tidak diubah) 36 portal di langit, hujan senjata 3 dtk + zona bahaya
//   4 Pengepungan Bola 360° — ±130 portal membentuk bola penuh; rantai Enkidu menjerat dulu, lalu portal menembak
//                              BERGILIRAN seperti spiral dari bawah ke puncak (tidak serentak) → LEDAKAN emas besar
//   5 Lorong Tembak Silang  — 2 dinding portal; sapuan berjalan dari ujung ke ujung bergantian sisi membentuk pola X,
//                              rantai Enkidu menahan target, sapuan penutup kedua dinding sekaligus
//   6 Kubah Pertahanan Depan— 7 portal (4 bawah + 3 atas) membentuk kubah di depan tubuh: memblokir + tembakan balasan
//                              berupa kipas dari semua portal; tembakan otomatis menyapu portal satu per satu
//   7 Cincin Mengorbit      — 6 portal pada cincin miring yang berputar halus; menembak BERGILIRAN (aliran spiral),
//                              ditutup tembakan serentak di akhir
//   8 Semburan Tanah        — 8 portal di tanah; rantai menahan target, tombak keluar BERANTAI memutari target lalu
//                              tombak raksasa di tengah + gelombang kejut
//   9 Fokus Bintang         — 12 portal mekar searah jarum jam, senjata keluar satu per satu tetapi TIBA BERSAMAAN
//                              di satu titik → ledakan bintang
//  10 Legiun Raja Babylon   — dinding 66 portal terbuka dari tengah ke tepi; rantai Enkidu dari portal atas/bawah
//                              bergantian menjerat, 5 gelombang sapuan bolak-balik, tembakan penutup + ledakan besar
//  RANTAI ENKIDU: beberapa formasi memunculkan portal rantai di posisi acak mengelilingi target, BERSELANG-SELING
//  tinggi (atas) & rendah (dekat tanah), melengkung halus seperti rantai Firman (lihat arsChains()).
//  PORTAL: satu portal per posisi (arsGates) — buka sekali, tetap terbuka selama menembak, lalu menutup. Dulu portal
//  yang sama digambar ulang per tembakan sehingga tampak bergetar/berkedip.
//  Modul ini MURNI: menghasilkan daftar tembakan + rantai + zona bahaya. Formasi yang bergerak bersama Gilgamesh
//  (no. 6 & 7) dihitung mesin tiap frame lewat orbitPortals()/aegisPortals().

export type ArsKind =
  | "halo"
  | "wings"
  | "canopy"
  | "sphere"
  | "corridor"
  | "aegis"
  | "orbit"
  | "erupt"
  | "focus"
  | "legion";

export interface ArsDef {
  id: ArsKind;
  name: string;
  /** label pendek di tombol */
  short: string;
  cd: number;
  /** label tombol keyboard */
  key: string;
  /** KeyboardEvent.code */
  code: string;
}
export const GIL_ARS = {
  list: [
    { id: "halo", name: "Busur Punggung", short: "BUSUR", cd: 6, key: "4", code: "Digit4" },
    { id: "wings", name: "Sayap Kiri-Kanan", short: "SAYAP", cd: 7, key: "5", code: "Digit5" },
    { id: "canopy", name: "Hujan Langit", short: "LANGIT", cd: 11, key: "6", code: "Digit6" },
    {
      id: "sphere",
      name: "Pengepungan Bola 360°",
      short: "BOLA 360",
      cd: 13,
      key: "7",
      code: "Digit7",
    },
    {
      id: "corridor",
      name: "Lorong Tembak Silang",
      short: "LORONG",
      cd: 9,
      key: "8",
      code: "Digit8",
    },
    {
      id: "aegis",
      name: "Kubah Pertahanan Depan",
      short: "KUBAH",
      cd: 14,
      key: "9",
      code: "Digit9",
    },
    { id: "orbit", name: "Cincin Mengorbit", short: "ORBIT", cd: 12, key: "0", code: "Digit0" },
    { id: "erupt", name: "Semburan Tanah", short: "TANAH", cd: 10, key: "B", code: "KeyB" },
    { id: "focus", name: "Fokus Bintang", short: "FOKUS", cd: 11, key: "N", code: "KeyN" },
    { id: "legion", name: "Legiun Raja Babylon", short: "LEGIUN", cd: 24, key: "M", code: "KeyM" },
  ] as readonly ArsDef[],
  /** kecepatan dasar senjata */
  speed: 54,
  /** waktu portal membuka (skala 0 → 1, easing) sebelum senjata keluar */
  open: 0.35,
  /** waktu portal menutup (skala 1 → 0) sesudah tembakan terakhirnya */
  close: 0.35,
  halo: { n: 11, r: 3.0, back: 0.9, y: 2.3, gap: 0.055, unfold: 0.035, dmg: 900, fin: 1.4, hr: 1.8 },
  wings: { feathers: 3, per: 4, root: 1.15, len: 3.8, back: 0.55, y: 1.7, dmg: 420, hr: 2.2 },
  canopy: { n: 36, r: 10, h: 16, dur: 3, shots: 84, track: 0.3, dmg: 950, hr: 2.6 },
  sphere: {
    r: 11.5,
    rings: 7,
    per: 30,
    tele: 0.8,
    /** lama spiral tembakan dari bawah ke puncak (dtk) — tidak lagi serentak */
    spiral: 1.6,
    dmg: 720,
    hr: 2.4,
    /** ledakan penutup sesudah semua senjata menghujam */
    boomR: 9,
    boomDmg: 36000,
    chains: 6,
  },
  corridor: { half: 8, len: 20, cols: 9, rows: 2, waves: 6, gap: 0.3, sweep: 0.03, dmg: 900, hr: 2.3, chains: 4 },
  aegis: {
    n: 7,
    d: 1.75,
    span: 2.3,
    y: 1.2,
    dur: 5.5,
    fire: 0.26,
    range: 40,
    dmg: 1050,
    counter: 1500,
    hr: 2,
  },
  orbit: { n: 6, r: 2.3, y: 1.6, tilt: 0.38, dur: 6, fire: 0.5, spin: 1.7, range: 38, dmg: 1050, hr: 1.9 },
  erupt: {
    n: 8,
    ring: 2.8,
    line: 15,
    tele: 0.9,
    seq: 0.07,
    top: 6.5,
    dmg: 3000,
    hr: 2.7,
    kup: 5.5,
    kupT: 1.1,
    bigS: 2.6,
    bigDmg: 9000,
    boomR: 6.5,
    boomDmg: 12000,
    chains: 4,
  },
  focus: {
    n: 12,
    r: 4.4,
    ahead: 2.6,
    y: 3.2,
    seq: 0.05,
    flight: 0.45,
    dmg: 1900,
    hr: 1.5,
    boomR: 7.5,
    boomDmg: 32000,
    chains: 4,
  },
  legion: {
    tiers: 6,
    cols: 11,
    w: 28,
    back: 3.2,
    tierBack: 1.3,
    y0: 3.2,
    dy: 2.5,
    waves: 5,
    gap: 0.62,
    sweep: 0.035,
    pose: 4.8,
    cone: 0.8,
    near: 6,
    far: 36,
    track: 0.35,
    dmg: 1150,
    hr: 2.4,
    finDmg: 2600,
    boomR: 11,
    boomDmg: 40000,
    chains: 8,
  },
  /** rantai Enkidu dari portal acak (atas/bawah berselang-seling) */
  chain: { fly: 0.42, hold: 1.15, back: 0.32, dmg: 650, far: 8.5, hi0: 5.0, hi1: 7.4, lo0: 0.9, lo1: 1.6, gap: 0.08 },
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
  /** lama portal membuka sebelum tembakan (telegraf); bawaan GIL_ARS.open */
  op?: number;
  /** arah hadap portal (bawaan: menghadap sasaran) */
  fx?: number;
  fy?: number;
  fz?: number;
  /** knock-up: tinggi lambungan musuh yang terkena (m) */
  kup?: number;
  /** ledakan area di titik jatuh */
  boom?: { r: number; d: number };
  fired?: boolean;
}
/** Satu portal formasi (gabungan semua tembakan dari posisi yang sama). Waktu dalam dtk sejak jurus. */
export interface ArsGate {
  x: number;
  y: number;
  z: number;
  /** titik yang dihadap */
  fx: number;
  fy: number;
  fz: number;
  s: number;
  /** mulai membuka */
  open: number;
  /** tembakan pertama */
  fire: number;
  /** tembakan terakhir (sesudahnya menutup) */
  last: number;
}
/** Rantai Enkidu dari portal (pure plan). */
export interface ArsChain {
  /** portal rantai */
  px: number;
  py: number;
  pz: number;
  /** waktu rantai melesat (dtk sejak jurus) */
  at: number;
  /** sasaran (diperbarui mesin bila tid hidup) */
  tx: number;
  ty: number;
  tz: number;
  tid: number;
  /** lengkung rantai: offset titik kendali bezier (m) */
  bx: number;
  by: number;
  bz: number;
  d: number;
}
export interface ArsZone {
  x: number;
  z: number;
  r: number;
  /** muncul pada detik ke- (sejak jurus) */
  at: number;
  dur: number;
}
export interface ArsPlan {
  shots: ArsShot[];
  zones: ArsZone[];
  chains: ArsChain[];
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
  /** tinggi kaki Gilgamesh (lantai / melayang) */
  y?: number;
  yaw: number;
  /** target utama (boss / musuh terdekat) — null = titik di depan */
  tgt: ArsFoe | null;
  foes: ArsFoe[];
  rnd: () => number;
}

const TAU = Math.PI * 2;
/** portal muncul: skala 0 → 1 dengan easeOutBack (sedikit melewati lalu mantap) */
export function portalOpenEase(k: number) {
  const x = Math.min(1, Math.max(0, k)),
    c1 = 1.70158,
    c3 = c1 + 1;
  return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2;
}
/** portal menghilang: skala 1 → 0 dengan easeInCubic (mengerut halus lalu lenyap) */
export function portalCloseEase(k: number) {
  const x = Math.min(1, Math.max(0, k));
  return 1 - x * x * x;
}

/** Gabungkan tembakan dari posisi yang sama menjadi SATU portal (buka sekali → tahan → tutup). */
export function arsGates(shots: ArsShot[]): ArsGate[] {
  const map = new Map<string, ArsGate>(),
    out: ArsGate[] = [];
  for (const q of shots) {
    const key = `${q.px.toFixed(2)},${q.py.toFixed(2)},${q.pz.toFixed(2)}`;
    const op = q.op ?? GIL_ARS.open * Math.max(1, q.s * 0.4);
    let gt = map.get(key);
    if (!gt) {
      gt = {
        x: q.px,
        y: q.py,
        z: q.pz,
        fx: q.fx ?? q.tx,
        fy: q.fy ?? q.ty,
        fz: q.fz ?? q.tz,
        s: q.s,
        open: q.at - op,
        fire: q.at,
        last: q.at,
      };
      map.set(key, gt);
      out.push(gt);
      continue;
    }
    gt.open = Math.min(gt.open, q.at - op);
    gt.fire = Math.min(gt.fire, q.at);
    gt.last = Math.max(gt.last, q.at);
    gt.s = Math.max(gt.s, q.s);
  }
  return out;
}
/** skala gambar portal formasi pada waktu t (0 = belum / sudah tertutup) */
export function arsGateScale(gt: ArsGate, t: number) {
  if (t < gt.open || t > gt.last + GIL_ARS.close) return 0;
  const o = portalOpenEase((t - gt.open) / Math.max(0.2, Math.min(0.45, gt.fire - gt.open))),
    c = t > gt.last ? portalCloseEase((t - gt.last) / GIL_ARS.close) : 1;
  return o * c;
}

/** Rantai Enkidu: `n` portal acak mengelilingi target, BERSELANG-SELING atas (tinggi) & bawah (dekat tanah). */
export function arsChains(T: ArsFoe, y0: number, n: number, at0: number, rnd: () => number, out: ArsChain[]) {
  const C = GIL_ARS.chain,
    base = rnd() * TAU;
  for (let i = 0; i < n; i++) {
    const a = base + (i / n) * TAU + (rnd() - 0.5) * 0.6,
      r = C.far * (0.8 + rnd() * 0.4) + T.r,
      hi = i % 2 === 0;
    const py = y0 + (hi ? C.hi0 + rnd() * (C.hi1 - C.hi0) : C.lo0 + rnd() * (C.lo1 - C.lo0));
    const px = T.x + Math.cos(a) * r,
      pz = T.z + Math.sin(a) * r;
    // lengkung: menyamping (tegak lurus arah rantai) + naik untuk rantai bawah / turun untuk rantai atas
    const side = (rnd() < 0.5 ? -1 : 1) * (1.6 + rnd() * 1.6);
    out.push({
      px,
      py,
      pz,
      at: at0 + i * C.gap,
      tx: T.x,
      ty: T.y,
      tz: T.z,
      tid: T.id,
      bx: -Math.sin(a) * side,
      by: hi ? -0.6 - rnd() * 0.8 : 1.4 + rnd() * 1.2,
      bz: Math.cos(a) * side,
      d: C.dmg,
    });
  }
  return out;
}
/** titik pada rantai (bezier kuadrat portal → titik kendali → kepala), u 0..1 */
export function arsChainPoint(
  px: number,
  py: number,
  pz: number,
  cx: number,
  cy: number,
  cz: number,
  hx: number,
  hy: number,
  hz: number,
  u: number,
  out: { x: number; y: number; z: number },
) {
  const a = (1 - u) * (1 - u),
    b = 2 * u * (1 - u),
    c = u * u;
  out.x = a * px + b * cx + c * hx;
  out.y = a * py + b * cy + c * hy;
  out.z = a * pz + b * cz + c * hz;
  return out;
}

export function arsPlan(kind: ArsKind, c: ArsCtx): ArsPlan {
  const K = GIL_ARS,
    y0 = c.y ?? 0,
    fx = Math.sin(c.yaw),
    fz = Math.cos(c.yaw);
  const T = c.tgt ?? { id: -1, x: c.x + fx * 14, y: y0 + 0.8, z: c.z + fz * 14, r: 1 };
  const shots: ArsShot[] = [],
    zones: ArsZone[] = [],
    chains: ArsChain[] = [];
  const shot = (o: Omit<ArsShot, "sp" | "s" | "v"> & Partial<Pick<ArsShot, "sp" | "s" | "v">>) =>
    shots.push({ sp: K.speed, s: 1, v: Math.floor(c.rnd() * 4), ...o });
  // sumbu Gilgamesh → target (a = depan, b = kanan)
  let ax = T.x - c.x,
    az = T.z - c.z;
  const al = Math.hypot(ax, az) || 1;
  if (al < 0.5) {
    ax = fx;
    az = fz;
  } else {
    ax /= al;
    az /= al;
  }
  const bx = az,
    bz = -ax,
    dist = Math.max(4, al);
  switch (kind) {
    case "halo": {
      // 11 portal setengah lingkaran di belakang bahu, MEKAR dari tengah ke tepi.
      const H = K.halo,
        cx = c.x - ax * H.back,
        cz = c.z - az * H.back,
        mid = (H.n - 1) / 2;
      const P: [number, number, number, number][] = [];
      for (let i = 0; i < H.n; i++) {
        const th = Math.PI - (i / (H.n - 1)) * Math.PI; // π (kiri) → 0 (kanan)
        P.push([
          cx - bx * Math.cos(th) * H.r,
          y0 + H.y + Math.sin(th) * H.r * 0.85,
          cz - bz * Math.cos(th) * H.r,
          0.12 + Math.abs(i - mid) * H.unfold,
        ]);
      }
      const t0 = 0.55,
        t1 = t0 + H.n * H.gap + 0.14,
        t2 = t1 + H.n * H.gap + 0.2;
      P.forEach(([px, py, pz, o], i) => {
        const a0 = t0 + i * H.gap, // kiri → kanan
          a1 = t1 + (H.n - 1 - i) * H.gap, // kanan → kiri
          a2 = t2 + (mid - Math.abs(i - mid)) * H.gap * 1.2; // tepi → tengah (tengah paling akhir)
        for (const [at, big] of [
          [a0, 0],
          [a1, 0],
          [a2, 1],
        ] as const)
          shot({
            px,
            py,
            pz,
            at,
            op: at - o,
            fx: T.x,
            fy: T.y,
            fz: T.z,
            tx: T.x + (c.rnd() - 0.5) * (big ? 0.6 : 1.6),
            ty: T.y,
            tz: T.z + (c.rnd() - 0.5) * (big ? 0.6 : 1.6),
            tid: big ? T.id : -1,
            d: big ? H.dmg * H.fin : H.dmg,
            hr: big ? H.hr + 0.4 : H.hr,
            s: big ? (i === Math.round(mid) ? 1.6 : 1.25) : 1,
            sp: big ? 60 : 56,
          });
      });
      break;
    }
    case "wings": {
      // tiap sayap 3 bulu melengkung ke atas-belakang, 4 portal per bulu → 24 portal
      const W = K.wings,
        P: { x: number; y: number; z: number; sd: number; f: number; j: number }[] = [];
      for (const sd of [-1, 1])
        for (let f = 0; f < W.feathers; f++) {
          const el = 0.18 + f * 0.42;
          for (let j = 0; j < W.per; j++) {
            const u = (j + 0.5) / W.per,
              d = W.root + u * W.len,
              lat = sd * d * Math.cos(el),
              up = d * Math.sin(el) + u * u * 0.9, // ujung bulu melengkung naik
              bk = W.back + u * 1.1 + f * 0.25;
            P.push({
              x: c.x + bx * lat - ax * bk,
              y: y0 + W.y + up,
              z: c.z + bz * lat - az * bk,
              sd,
              f,
              j,
            });
          }
        }
      const open = (q: (typeof P)[number]) => 0.1 + q.j * 0.05 + q.f * 0.04 + (q.sd > 0 ? 0.06 : 0);
      for (const q of P) {
        const o = open(q),
          spread = (dist / 16) * 1.6;
        // 1) kepakan sayap kiri (ujung → pangkal)  2) kepakan sayap kanan
        const flap = (q.sd < 0 ? 0.55 : 0.95) + (W.per - 1 - q.j) * 0.045 + q.f * 0.02;
        shot({
          px: q.x,
          py: q.y,
          pz: q.z,
          at: flap,
          op: flap - o,
          fx: T.x,
          fy: T.y,
          fz: T.z,
          tx: T.x + bx * q.sd * (c.rnd() - 0.3) * spread * 2,
          ty: Math.max(0, T.y - 0.4),
          tz: T.z + bz * q.sd * (c.rnd() - 0.3) * spread * 2,
          tid: -1,
          d: W.dmg,
          hr: W.hr,
        });
        // 3) tembakan SILANG: sayap kiri membidik sisi kanan target & sebaliknya → lintasan membentuk X
        const xat = 1.45 + q.j * 0.04 + q.f * 0.03,
          off = -q.sd * (0.8 + q.j * 0.7) * spread;
        shot({
          px: q.x,
          py: q.y,
          pz: q.z,
          at: xat,
          tx: T.x + bx * off,
          ty: Math.max(0, T.y - 0.3),
          tz: T.z + bz * off,
          tid: -1,
          d: W.dmg,
          hr: W.hr,
        });
        // 4) seluruh sayap menghujam target
        const fin = 2.05 + q.f * 0.05 + q.j * 0.02 + (q.sd > 0 ? 0.025 : 0);
        shot({
          px: q.x,
          py: q.y,
          pz: q.z,
          at: fin,
          tx: T.x,
          ty: T.y,
          tz: T.z,
          tid: T.id,
          d: W.dmg * 1.3,
          hr: W.hr,
          s: 1.15,
          sp: 60,
        });
      }
      break;
    }
    case "canopy": {
      // portal mendatar menghadap ke bawah; zona bahaya di tanah selama hujan
      const C = K.canopy,
        R = C.r + T.r,
        pts: [number, number, number][] = [];
      for (let i = 0; i < C.n; i++) {
        // sebaran sunflower (rata, tanpa tumpuk)
        const a = i * 2.39996,
          r = Math.sqrt((i + 0.5) / C.n) * R;
        pts.push([
          T.x + Math.cos(a) * r,
          y0 + C.h + Math.sin(i * 1.7) * 1.2,
          T.z + Math.sin(a) * r,
        ]);
      }
      for (let k = 0; k < C.shots; k++) {
        const p = pts[k % C.n]!,
          track = c.rnd() < C.track;
        const a = c.rnd() * TAU,
          r = Math.sqrt(c.rnd()) * R;
        shot({
          px: p[0],
          py: p[1],
          pz: p[2],
          at: 0.55 + (k / C.shots) * C.dur,
          op: 0.55,
          fx: p[0],
          fy: p[1] - 10,
          fz: p[2],
          tx: track ? T.x : T.x + Math.cos(a) * r,
          ty: 0,
          tz: track ? T.z : T.z + Math.sin(a) * r,
          tid: track ? T.id : -1,
          d: C.dmg,
          hr: C.hr,
          sp: 62,
        });
      }
      zones.push({ x: T.x, z: T.z, r: R, at: 0, dur: C.dur + 0.9 });
      break;
    }
    case "sphere": {
      // bola portal PENUH: terbuka bergelombang dari bawah ke atas, rantai Enkidu menjerat, lalu tembakan
      // BERGILIRAN membentuk spiral naik (bukan serentak) → ledakan emas besar sesudah senjata terakhir menghujam.
      const S = K.sphere,
        R = S.r + T.r,
        cy = Math.max(T.y, y0 + 0.8),
        fire0 = S.tele + 0.45;
      const ring = (k: number, el: number, n: number, off: number) => {
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU + off,
            px = T.x + Math.cos(a) * Math.cos(el) * R,
            pz = T.z + Math.sin(a) * Math.cos(el) * R,
            py = Math.max(y0 + 1.1, cy + Math.sin(el) * R);
          const frac = i / n,
            at = fire0 + ((k + frac) / (S.rings + 1)) * S.spiral;
          shot({
            px,
            py,
            pz,
            at,
            op: at - (0.1 + (el / 1.6) * 0.45),
            fx: T.x,
            fy: T.y,
            fz: T.z,
            tx: T.x,
            ty: T.y,
            tz: T.z,
            tid: T.id,
            d: S.dmg,
            hr: S.hr,
          });
        }
      };
      for (let k = 0; k < S.rings; k++) {
        const el = 0.05 + (k / S.rings) * 1.38;
        ring(k, el, Math.max(5, Math.round(S.per * Math.cos(el))), k * 0.37);
      }
      ring(S.rings, Math.PI / 2, 1, 0);
      // PENUTUP: tombak raksasa dari puncak → LEDAKAN
      const topY = Math.max(y0 + 1.1, cy + R),
        endAt = fire0 + S.spiral + 0.35;
      shot({
        px: T.x,
        py: topY,
        pz: T.z,
        at: endAt,
        op: endAt - 0.55,
        tx: T.x,
        ty: T.y,
        tz: T.z,
        tid: T.id,
        d: S.dmg * 3,
        hr: S.hr + 1,
        v: 1,
        s: 1.9,
        sp: 66,
        boom: { r: S.boomR + T.r, d: S.boomDmg },
      });
      arsChains(T, y0, S.chains, 0.35, c.rnd, chains);
      zones.push({ x: T.x, z: T.z, r: 3 + T.r, at: 0, dur: endAt + 0.5 });
      break;
    }
    case "corridor": {
      // 2 dinding berhadapan; SAPUAN berjalan dari ujung ke ujung bergantian sisi → lintasan menyilang X
      const Co = K.corridor,
        mid = (Co.cols - 1) / 2;
      for (let w = 0; w <= Co.waves; w++) {
        const fin = w === Co.waves,
          sd = w % 2 ? 1 : -1,
          fwd = Math.floor(w / 2) % 2 === 0;
        for (const side of fin ? [-1, 1] : [sd])
          for (let col = 0; col < Co.cols; col++)
            for (let row = 0; row < Co.rows; row++) {
              const s = (col / (Co.cols - 1) - 0.5) * Co.len;
              const px = T.x + bx * side * Co.half + ax * s,
                pz = T.z + bz * side * Co.half + az * s,
                py = y0 + 1.5 + row * 2.1;
              const order = fin ? Math.abs(col - mid) : fwd ? col : Co.cols - 1 - col;
              const at = 0.5 + w * Co.gap + order * Co.sweep + row * 0.015;
              const land = fin ? 0 : s * 0.35 + (row ? -1 : 1) * 2.6 * side;
              shot({
                px,
                py,
                pz,
                at,
                op: w === 0 ? at - (0.12 + order * 0.025) : 0.32,
                fx: T.x - bx * side * 0.6,
                fy: T.y,
                fz: T.z - bz * side * 0.6,
                tx: T.x + ax * land - bx * side * 0.8,
                ty: Math.max(0, T.y - 0.4),
                tz: T.z + az * land - bz * side * 0.8,
                tid: fin || (Math.abs(s) < 1.5 && row === 0) ? T.id : -1,
                d: fin ? Co.dmg * 1.3 : Co.dmg,
                hr: Co.hr,
                s: fin ? 1.2 : 1,
              });
            }
      }
      arsChains(T, y0, Co.chains, 0.25, c.rnd, chains);
      break;
    }
    case "erupt": {
      // 8 portal DI TANAH: rantai menahan target → tombak keluar berantai memutari target → tombak raksasa di tengah
      const E = K.erupt;
      const near = c.foes.filter((f) => Math.hypot(f.x - T.x, f.z - T.z) < 16).length;
      const line = near >= 4;
      for (let i = 0; i < E.n; i++) {
        let gx: number, gz: number, at: number;
        const center = !line && i === E.n - 1;
        if (line) {
          const s = (i / (E.n - 1) - 0.5) * E.line;
          gx = T.x + ax * s;
          gz = T.z + az * s;
          at = E.tele + i * E.seq;
        } else if (center) {
          gx = T.x;
          gz = T.z;
          at = E.tele + (E.n - 1) * E.seq + 0.28;
        } else {
          const a = (i / (E.n - 1)) * TAU;
          gx = T.x + Math.cos(a) * (E.ring + T.r * 0.6);
          gz = T.z + Math.sin(a) * (E.ring + T.r * 0.6);
          at = E.tele + i * E.seq;
        }
        const big = center || (line && i === E.n - 1);
        shot({
          px: gx,
          py: y0 + 0.08,
          pz: gz,
          at,
          op: at - 0.12 - i * 0.03,
          fx: gx,
          fy: y0 + 10,
          fz: gz,
          tx: gx,
          ty: y0 + E.top * (big ? 1.3 : 1),
          tz: gz,
          tid: -1,
          d: big ? E.bigDmg : E.dmg,
          hr: big ? E.hr + 0.8 : E.hr,
          v: 1,
          s: big ? E.bigS : 2.1,
          sp: big ? 30 : 34,
          kup: E.kup,
          ...(big ? { boom: { r: E.boomR + T.r, d: E.boomDmg } } : {}),
        });
        zones.push({ x: gx, z: gz, r: E.hr, at: 0, dur: at + 0.3 });
      }
      arsChains(T, y0, E.chains, 0.15, c.rnd, chains);
      break;
    }
    case "focus": {
      // cincin lebar tegak di depan Gilgamesh, portal mekar searah jarum jam; senjata keluar satu per satu
      // tetapi kecepatannya diatur agar SEMUA tiba bersamaan di titik fokus → ledakan bintang
      const Fo = K.focus,
        cx = c.x + ax * Fo.ahead,
        cz = c.z + az * Fo.ahead,
        cy = y0 + Fo.y,
        t0 = 0.75,
        arrive = t0 + (Fo.n - 1) * Fo.seq + Fo.flight;
      for (let i = 0; i < Fo.n; i++) {
        const a = Math.PI / 2 - (i / Fo.n) * TAU;
        const px = cx + bx * Math.cos(a) * Fo.r,
          pz = cz + bz * Math.cos(a) * Fo.r,
          py = Math.max(y0 + 1, cy + Math.sin(a) * Fo.r);
        const l = Math.hypot(T.x - px, T.y - py, T.z - pz),
          at = t0 + i * Fo.seq;
        shot({
          px,
          py,
          pz,
          at,
          op: at - (0.15 + i * 0.03),
          tx: T.x,
          ty: T.y,
          tz: T.z,
          tid: -1,
          d: Fo.dmg,
          hr: Fo.hr,
          v: i % 4,
          s: 1.15,
          sp: Math.max(14, l / (arrive - at)),
          ...(i === Fo.n - 1 ? { boom: { r: Fo.boomR + T.r, d: Fo.boomDmg } } : {}),
        });
      }
      arsChains(T, y0, Fo.chains, 0.2, c.rnd, chains);
      zones.push({ x: T.x, z: T.z, r: Fo.boomR + T.r, at: 0.3, dur: arrive + 0.2 });
      break;
    }
    case "legion": {
      // dinding bertingkat memenuhi langit di belakang Gilgamesh, terbuka dari tengah ke tepi
      const L = K.legion,
        P: [number, number, number, number][] = [],
        mid = (L.cols - 1) / 2;
      for (let tr = 0; tr < L.tiers; tr++)
        for (let col = 0; col < L.cols; col++) {
          const u = (col / (L.cols - 1) - 0.5) * (L.w * (0.72 + tr * 0.06)) + (tr % 2 ? 0.9 : 0);
          const back = L.back + tr * L.tierBack + Math.abs(u) * 0.08;
          P.push([
            c.x - ax * back + bx * u,
            y0 + L.y0 + tr * L.dy + Math.cos((u / L.w) * Math.PI) * 0.8,
            c.z - az * back + bz * u,
            0.1 + (Math.abs(col - mid) / mid) * 0.55 + tr * 0.05,
          ]);
        }
      const w0 = 1.05;
      for (let wv = 0; wv < L.waves; wv++)
        P.forEach((p, i) => {
          const col = i % L.cols,
            tr = Math.floor(i / L.cols),
            ord = wv % 2 ? L.cols - 1 - col : col; // sapuan bolak-balik kiri ↔ kanan
          const track = c.rnd() < L.track;
          const ang = (c.rnd() * 2 - 1) * L.cone,
            dd = L.near + Math.sqrt(c.rnd()) * (L.far - L.near);
          const dx = ax * Math.cos(ang) + bx * Math.sin(ang),
            dz = az * Math.cos(ang) + bz * Math.sin(ang);
          const at = w0 + wv * L.gap + ord * L.sweep + tr * 0.025 + c.rnd() * 0.04;
          shot({
            px: p[0],
            py: p[1],
            pz: p[2],
            at,
            op: at - p[3],
            fx: c.x + ax * 20,
            fy: 0,
            fz: c.z + az * 20,
            tx: track ? T.x : c.x + dx * dd,
            ty: track ? T.y : 0,
            tz: track ? T.z : c.z + dz * dd,
            tid: track ? T.id : -1,
            d: L.dmg,
            hr: L.hr,
            v: Math.floor(c.rnd() * 10) % 4,
            sp: 58,
          });
        });
      // gelombang penutup: seluruh dinding membidik target dengan senjata besar (tengah → tepi), lalu LEDAKAN
      const fin = w0 + L.waves * L.gap + 0.2;
      let lastAt = fin;
      P.forEach((p, i) => {
        const col = i % L.cols,
          at = fin + Math.abs(col - mid) * 0.02 + Math.floor(i / L.cols) * 0.012;
        lastAt = Math.max(lastAt, at);
        shot({
          px: p[0],
          py: p[1],
          pz: p[2],
          at,
          tx: T.x,
          ty: T.y,
          tz: T.z,
          tid: T.id,
          d: L.finDmg,
          hr: L.hr + 0.4,
          s: 1.5,
          sp: 64,
        });
      });
      const top = P[Math.floor(L.tiers - 1) * L.cols + Math.round(mid)]!,
        bAt = lastAt + 0.2;
      shot({
        px: top[0],
        py: top[1],
        pz: top[2],
        at: bAt,
        tx: T.x,
        ty: T.y,
        tz: T.z,
        tid: T.id,
        d: L.finDmg * 2,
        hr: L.hr + 1,
        v: 1,
        s: 2.0,
        sp: 70,
        boom: { r: L.boomR + T.r, d: L.boomDmg },
      });
      arsChains(T, y0, L.chains, 0.45, c.rnd, chains);
      zones.push({
        x: c.x + ax * 20,
        z: c.z + az * 20,
        r: 16,
        at: 0.2,
        dur: bAt + 0.6,
      });
      break;
    }
    case "aegis":
    case "orbit":
      // formasi yang mengikuti Gilgamesh — dijalankan mesin tiap frame (lihat aegisPortals / orbitPortals)
      break;
  }
  return { shots, zones, chains };
}
/** kompatibilitas lama: hanya daftar tembakan */
export function arsPattern(kind: ArsKind, c: ArsCtx): ArsShot[] {
  return arsPlan(kind, c).shots;
}

export interface ArsPortal {
  x: number;
  y: number;
  z: number;
  /** titik yang dihadap portal */
  tx: number;
  ty: number;
  tz: number;
  /** skala (sudah termasuk easing buka/tutup) */
  s: number;
}
/** 6 portal pada cincin MIRING yang berputar halus (tanpa goyangan ganda yang dulu terlihat bergetar) */
export function orbitPortals(x: number, y: number, z: number, ang: number, out: ArsPortal[]) {
  const O = GIL_ARS.orbit;
  out.length = 0;
  for (let i = 0; i < O.n; i++) {
    const a = ang + (i / O.n) * TAU,
      px = x + Math.cos(a) * O.r,
      pz = z + Math.sin(a) * O.r,
      py = y + O.y + Math.sin(a) * O.tilt * O.r * 0.5;
    out.push({
      x: px,
      y: py,
      z: pz,
      tx: px + Math.cos(a) * 5,
      ty: py,
      tz: pz + Math.sin(a) * 5,
      s: 0.62,
    });
  }
  return out;
}
/** 7 portal membentuk KUBAH di depan tubuh Gilgamesh menghadap `yaw`: 4 di bawah (lebar) + 3 di atas (sempit) */
export function aegisPortals(x: number, y: number, z: number, yaw: number, out: ArsPortal[]) {
  const A = GIL_ARS.aegis;
  out.length = 0;
  const fx = Math.sin(yaw),
    fz = Math.cos(yaw),
    rx = Math.cos(yaw),
    rz = -Math.sin(yaw);
  const low = Math.ceil(A.n / 2) + (A.n % 2 ? 0 : 0),
    high = A.n - low;
  for (let i = 0; i < A.n; i++) {
    const top = i >= low,
      k = top ? i - low : i,
      m = top ? high : low,
      u = m > 1 ? k / (m - 1) - 0.5 : 0,
      span = top ? A.span * 0.62 : A.span,
      side = u * span,
      bend = (1 - 4 * u * u) * (top ? 0.3 : 0.45);
    const px = x + fx * (A.d + bend - (top ? 0.15 : 0)) + rx * side,
      pz = z + fz * (A.d + bend - (top ? 0.15 : 0)) + rz * side,
      py = y + A.y + (top ? 1.0 : 0) - Math.abs(u) * 0.25;
    out.push({
      x: px,
      y: py,
      z: pz,
      tx: px + fx * 6 + rx * side * 0.6,
      ty: py + (top ? 0.8 : 0),
      tz: pz + fz * 6 + rz * side * 0.6,
      s: top ? 0.62 : 0.7,
    });
  }
  return out;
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
/** 10 tombol Gudang Harta: lengkung di ATAS kluster skill + sayap kiri (urutan = GIL_ARS.list) */
export const ARS_PAD: PadRect[] = [
  { id: "halo", right: 3.3, bottom: 11.1, size: 2.5 },
  { id: "wings", right: 6.2, bottom: 10.6, size: 2.5 },
  { id: "canopy", right: 9.1, bottom: 11.1, size: 2.5 },
  { id: "sphere", right: 12.0, bottom: 10.6, size: 2.5 },
  { id: "corridor", right: 14.9, bottom: 9.2, size: 2.5 },
  { id: "aegis", right: 17.2, bottom: 7.0, size: 2.5 },
  { id: "orbit", right: 19.9, bottom: 4.5, size: 2.5 },
  { id: "erupt", right: 19.4, bottom: 1.2, size: 2.5 },
  { id: "focus", right: 22.6, bottom: 2.6, size: 2.5 },
  { id: "legion", right: 20.9, bottom: 7.6, size: 2.9 },
];