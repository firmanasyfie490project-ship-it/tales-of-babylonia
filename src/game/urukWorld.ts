// FILE: src/game/urukWorld.ts  (salin SEMUA isi di bawah baris ini, Ctrl+A → Delete → tempel)
// Source path: src/game/urukWorld.ts

// REVISI JELAJAH URUK — data dunia MURNI (tanpa three.js) untuk Arena Enkidu (oasis) + Kerajaan Uruk yang bisa dijelajahi.
// Dipakai bersama oleh engine (tinggi lantai, tabrakan, batas dunia), scene (membangun kota persis di tempat yang sama)
// dan HUD (nama lokasi & peta mini). Semua acak memakai benih tetap → kota SELALU sama di semua perangkat.
//
// REVISI URUK HD v2 (rombak total, mengikuti 2 gambar referensi):
//  - Kota DIPERLUAS: tembok r 190 → 230, lingkar Sungai Eufrat r 262 → 300 (berkelok alami, tidak bundar sempurna),
//    5 jembatan sungai, ladang & sawah petak-petak sampai r 370.
//  - PERBAIKAN BUG JEMBATAN: tepi sungai di jalur jembatan kini berupa tanggul rata (dulu tanahnya menurun 2,5 m di ujung
//    jembatan → karakter "tenggelam" di tanah & tidak bisa naik lagi ke jembatan).
//  - PERBAIKAN BUG MACET: rumah kini kotak MIRING sungguhan (dulu digambar lurus tapi tabrakannya kotak pembatas yang
//    lebih besar → tembok tak terlihat di gang). Langkah pemain bisa menggeser menyusuri dinding miring/melengkung dan
//    tidak pernah terjebak di dalam benda padat.
//  - ISTANA-ZIGGURAT dikelilingi PARIT/KOLAM (4 jembatan), aula singgasana di puncak kini MENGHADAP tangga agung,
//    2 TAMAN GANTUNG mengapit pelataran depan, Kuil Agung Anu di belakang (REVISI v6).

/** HARUS sama dengan PRACTICE_R (rules.ts) — dicek di tes. Tidak di-import agar tidak ada import melingkar. */
export const OASIS_R = 100;
const R = OASIS_R;
const PI = Math.PI,
  TAU = PI * 2;
const sm = (a: number, b: number, x: number) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
export const angDiff = (a: number, b: number) => Math.abs(((a - b + PI * 3) % TAU) - PI);

// ---------------------------------------------------------------- KOTA: posisi & sumbu lokal
/** sudut & jarak pusat kota dari pusat arena */
export const CITY_A = Math.atan2(-600, -190) + 0.42;
// REVISI TAHAP 1 (OPEN-WORLD URUK DIPERLUAS): kota dimundurkan 530 → 600 (R + 500) bersama tembok, sungai & dataran
//  (WALL_R 230 → 290, RIVER_RING 300 → 365, FLAT_R 370 → 440) → sungai & tanah depan tetap berjarak dari Arena Enkidu.
export const CITY_D = R + 500;
export const CX = Math.cos(CITY_A) * CITY_D;
export const CZ = Math.sin(CITY_A) * CITY_D;
/** jari-jari tembok kota (pusat tebal tembok) — REVISI URUK HD v2: 190 → 230; REVISI TAHAP 1: 230 → 290 (sabuk lapis 3 baru) */
export const WALL_R = 290;
export const WALL_T = 8;
export const WALL_H = 19;
export const GATE_D = CITY_D - WALL_R;
/** tinggi tanah kota (diratakan) */
export const CY = 1.2;
/** arah "depan" kota = menuju arena; s = samping */
const FACE = Math.atan2(-CZ, -CX);
export const FX = Math.cos(FACE),
  FZ = Math.sin(FACE),
  SX = -FZ,
  SZ = FX;
/** rotasi Y three.js agar sumbu lokal Z sebuah kotak = sumbu f (depan) & X = sumbu s */
export const CITY_ROT = -FACE + PI / 2;
export function toLocal(x: number, z: number): [number, number] {
  const dx = x - CX,
    dz = z - CZ;
  return [dx * FX + dz * FZ, dx * SX + dz * SZ];
}
export function toWorld(f: number, s: number): [number, number] {
  return [CX + FX * f + SX * s, CZ + FZ * f + SZ * s];
}
/** arah jalan prosesi dari arena ke kota */
export const CDX = Math.cos(CITY_A),
  CDZ = Math.sin(CITY_A);

// ---------------------------------------------------------------- SUNGAI EUFRAT (MELINGKARI kota, berkelok alami)
export const RIVER_HALF_W = 16;
/** jari-jari rata-rata lingkar sungai di sekeliling kota (lokal) */
export const RIVER_RING = 365; // REVISI TAHAP 1: 300 → 365 (ikut tembok baru, tetap lurus di jembatan utama)
/** jari-jari lingkar sungai pada sudut lokal θ — berkelok lembut (nol di depan agar jembatan utama tepat di r 300) */
// REVISI v24 (JEMBATAN UTAMA SIMETRIS): kelokan sungai DILURUSKAN di sekitar jembatan utama (θ = 0) → sungai memotong
//  jalan prosesi TEGAK LURUS, tebing kiri & kanan jembatan simetris (dulu sungai miring ±5° → tanah sambungan jembatan
//  ke Gerbang Ishtar tampak miring/tak simetris). Di luar ±0.3 rad bentuk sungai sama persis seperti sebelumnya.
const _bend = (th: number) => {
  const a = Math.abs(th);
  if (a >= 0.3) return 1;
  if (a <= 0.04) return 0;
  const u = (a - 0.04) / 0.26;
  return u * u * (3 - 2 * u);
};
export const ringR = (th: number) =>
  RIVER_RING + (7 * Math.sin(2 * th) + 4 * Math.sin(3 * th)) * _bend(th);
/** celah lingkar di belakang kota (tempat sungai masuk & keluar) */
export const RIVER_GAP = 0.42;
/** JEMBATAN sungai: sudut lokal θ (0 = depan = jalan prosesi) & setengah lebar geladak */
export const RIVER_BRIDGES = [
  { a: 0, w: 9, main: true },
  { a: (3 * PI) / 4, w: 6.5, main: false },
  { a: (-3 * PI) / 4, w: 6.5, main: false },
  // REVISI TAHAP 1: jembatan samping kiri & kanan kini TEPAT di ±π/2 → satu garis lurus dengan gerbang samping baru
  //  & jalan radial ±π/2 di dalam kota (dulu ±(π/2 − 0.12), tidak segaris dengan gerbang mana pun)
  { a: PI / 2, w: 5, main: false },
  { a: -PI / 2, w: 5, main: false },
];
/** panjang setengah geladak jembatan sungai (radial) */
export const BRIDGE_HALF_L = RIVER_HALF_W + 5;
export const BRIDGE_Y = CY + 0.65;
let _river: [number, number, number][] | null = null;
/** Titik sampel [x, z, jarak kumulatif]. Kurva Catmull-Rom mulus (pecahan rapat & seragam). */
export function riverPath(_R = R): [number, number, number][] {
  if (_river) return _river;
  const ring: [number, number][] = [];
  const a0 = PI - RIVER_GAP,
    nR = 40;
  for (let i = 0; i <= nR; i++) {
    const a = a0 - (i / nR) * (2 * a0);
    ring.push(toWorld(Math.cos(a) * ringR(a), Math.sin(a) * ringR(a)));
  }
  // hulu: dari barat jauh, masuk ke lingkar di belakang-barat kota; hilir: keluar di belakang-timur, lalu menyusuri timur arena
  // REVISI TAHAP 1: titik kontrol hulu/hilir diskalakan ×1.22 (RIVER_RING 300 → 365) → alur melebar mulus di luar
  //  tanah datar baru (FLAT_R 440) tanpa memotong kota atau ladang
  const ctl: [number, number][] = [
    toWorld(-805, 730),
    toWorld(-635, 572),
    toWorld(-487, 426),
    ...ring,
    toWorld(-487, -426),
    toWorld(-548, -633),
    [600, -520],
    [560, -260],
    [470, -40],
    [380, 170],
    [250, 360],
    [90, 540],
    [-80, 700],
  ];
  const P = (i: number) => ctl[Math.max(0, Math.min(ctl.length - 1, i))]!;
  const pts: [number, number, number][] = [];
  let acc = 0,
    px = 0,
    pz = 0;
  for (let i = 0; i < ctl.length - 1; i++) {
    const SUB = Math.max(
      2,
      Math.ceil(Math.hypot(P(i + 1)[0] - P(i)[0], P(i + 1)[1] - P(i)[1]) / 6),
    );
    for (let k = 0; k < SUB; k++) {
      const t = k / SUB,
        t2 = t * t,
        t3 = t2 * t;
      const p0 = P(i - 1),
        p1 = P(i),
        p2 = P(i + 1),
        p3 = P(i + 2);
      const cr = (a: number, b: number, c: number, d: number) =>
        0.5 *
        (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      const x = cr(p0[0], p1[0], p2[0], p3[0]),
        z = cr(p0[1], p1[1], p2[1], p3[1]);
      if (pts.length) acc += Math.hypot(x - px, z - pz);
      pts.push([x, z, acc]);
      px = x;
      pz = z;
    }
  }
  const L = ctl[ctl.length - 1]!;
  acc += Math.hypot(L[0] - px, L[1] - pz);
  pts.push([L[0], L[1], acc]);
  _river = pts;
  return pts;
}
let _rg: {
  cell: number;
  x0: number;
  z0: number;
  nx: number;
  nz: number;
  cells: number[][];
} | null = null;
/** jarak ke sungai — grid ruang (cepat) */
export function riverDist(x: number, z: number) {
  const RIV = riverPath();
  if (!_rg) {
    let a = Infinity,
      b = -Infinity,
      c = Infinity,
      d = -Infinity;
    for (const [px, pz] of RIV) {
      a = Math.min(a, px);
      b = Math.max(b, px);
      c = Math.min(c, pz);
      d = Math.max(d, pz);
    }
    const cell = 40,
      x0 = a - 120,
      z0 = c - 120,
      nx = Math.ceil((b - a + 240) / cell),
      nz = Math.ceil((d - c + 240) / cell);
    const cells: number[][] = Array.from({ length: nx * nz }, () => []);
    for (let i = 0; i < RIV.length - 1; i++) {
      const [ax, az] = RIV[i]!,
        [bx, bz] = RIV[i + 1]!;
      const i0 = Math.floor((Math.min(ax, bx) - 80 - x0) / cell),
        i1 = Math.floor((Math.max(ax, bx) + 80 - x0) / cell),
        j0 = Math.floor((Math.min(az, bz) - 80 - z0) / cell),
        j1 = Math.floor((Math.max(az, bz) + 80 - z0) / cell);
      for (let gi = Math.max(0, i0); gi <= Math.min(nx - 1, i1); gi++)
        for (let gj = Math.max(0, j0); gj <= Math.min(nz - 1, j1); gj++)
          cells[gi * nz + gj]!.push(i);
    }
    _rg = { cell, x0, z0, nx, nz, cells };
  }
  const G = _rg;
  const gi = Math.floor((x - G.x0) / G.cell),
    gj = Math.floor((z - G.z0) / G.cell);
  if (gi < 0 || gj < 0 || gi >= G.nx || gj >= G.nz) return 1e9;
  const list = G.cells[gi * G.nz + gj]!;
  if (!list.length) return 1e9;
  let best = 1e18;
  for (const i of list) {
    const [ax, az] = RIV[i]!,
      [bx, bz] = RIV[i + 1]!,
      dx = bx - ax,
      dz = bz - az;
    const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    const ex = ax + dx * u - x,
      ez = az + dz * u - z,
      q = ex * ex + ez * ez;
    if (q < best) best = q;
  }
  return Math.sqrt(best);
}
/** koridor jembatan sungai: 1 di jalur jembatan (lebar w + 3), memudar 6 m ke samping; [nilai, indeks jembatan] */
export function bridgeCorridor(x: number, z: number): number {
  const [f, s] = toLocal(x, z),
    r = Math.hypot(f, s);
  if (Math.abs(r - RIVER_RING) > 70) return 0;
  const th = Math.atan2(s, f);
  let best = 0;
  for (const b of RIVER_BRIDGES) {
    if (Math.cos(th - b.a) <= 0) continue;
    const lat = Math.abs(r * Math.sin(th - b.a));
    best = Math.max(best, 1 - sm(b.w + 3, b.w + 9, lat));
  }
  return best;
}
/** REVISI: tepi sungai di jalur jembatan = tanggul rata (tanah tidak menurun) → ujung jembatan menyatu dengan jalan */
export const riverMask = (x: number, z: number) => {
  const d = riverDist(x, z);
  const m = 1 - sm(RIVER_HALF_W - 2, RIVER_HALF_W + 20, d);
  if (m <= 0) return 0;
  const bc = bridgeCorridor(x, z);
  return bc > 0 ? m * (1 - bc * sm(RIVER_HALF_W - 1, RIVER_HALF_W + 2.5, d)) : m;
};
/** REVISI v22: panjang setengah geladak yang DIGAMBAR (dulu tabrakan 21 m, gambar 23 m → ujung geladak tak bisa dipijak) */
export const BRIDGE_DECK_HALF = BRIDGE_HALF_L + 2;
/** REVISI v22: ramp landai di kedua ujung jembatan sungai (m) — dulu kotak tumpuan menonjol di atas geladak dan
 *  tabrakan langsung turun ke tanah → kaki karakter & NPC terbenam di ujung jembatan. */
export const BRIDGE_RAMP = 8;
const _rampEnd = new Map<string, number>();
/** tinggi tanah di ujung luar ramp jembatan sungai (di-cache) */
export function bridgeRampGround(bi: number, sign: number) {
  const key = bi + ":" + sign;
  let v = _rampEnd.get(key);
  if (v === undefined) {
    const b = RIVER_BRIDGES[bi]!,
      d = ringR(b.a) + sign * (BRIDGE_DECK_HALF + BRIDGE_RAMP);
    const [x, z] = toWorld(Math.cos(b.a) * d, Math.sin(b.a) * d);
    v = Math.max(0, urukSurfaceY(x, z));
    _rampEnd.set(key, v);
  }
  return v;
}
/** tinggi geladak/ramp jembatan sungai pada titik dunia — NaN bila bukan di jembatan */
export function riverBridgeY(x: number, z: number): number {
  const [f, s] = toLocal(x, z),
    r = Math.hypot(f, s);
  if (Math.abs(r - RIVER_RING) > BRIDGE_DECK_HALF + BRIDGE_RAMP + 16) return NaN;
  const th = Math.atan2(s, f);
  for (let bi = 0; bi < RIVER_BRIDGES.length; bi++) {
    const b = RIVER_BRIDGES[bi]!;
    if (Math.cos(th - b.a) <= 0) continue;
    if (Math.abs(r * Math.sin(th - b.a)) >= b.w - 0.2) continue;
    const rc = ringR(b.a),
      along = r * Math.cos(th - b.a) - rc,
      a = Math.abs(along);
    if (a <= BRIDGE_DECK_HALF) return BRIDGE_Y;
    if (a < BRIDGE_DECK_HALF + BRIDGE_RAMP) {
      const k = (a - BRIDGE_DECK_HALF) / BRIDGE_RAMP,
        g = bridgeRampGround(bi, along > 0 ? 1 : -1);
      return BRIDGE_Y + (g - BRIDGE_Y) * k;
    }
  }
  return NaN;
}
/** titik dunia di geladak salah satu jembatan sungai? */
export function onRiverBridge(x: number, z: number) {
  const [f, s] = toLocal(x, z),
    r = Math.hypot(f, s);
  if (Math.abs(r - RIVER_RING) > BRIDGE_DECK_HALF + 16) return false;
  const th = Math.atan2(s, f);
  for (const b of RIVER_BRIDGES) {
    if (Math.cos(th - b.a) <= 0) continue;
    if (Math.abs(r * Math.sin(th - b.a)) >= b.w) continue;
    const rc = ringR(b.a),
      along = r * Math.cos(th - b.a);
    if (Math.abs(along - rc) < BRIDGE_DECK_HALF) return true;
  }
  return false;
}

// ---------------------------------------------------------------- MEDAN: bukit pasir, kolam oasis, jalan prosesi
export const PONDS = [
  { a: 0.55, d: R + 42, r: 30 },
  { a: 2.5, d: R + 60, r: 22 },
  { a: 4.3, d: R + 38, r: 18 },
  { a: 5.5, d: R + 85, r: 26 },
];
/** REVISI v33 (AIR OASIS "TINGGAL SEPARUH"): mesh air kolam berbentuk ELIPS (lebar ×1.25 di sumbu x, jari-jari r + 6) tetapi
 *  cekungan tanah dulu LINGKARAN r → di sisi lebar elips tanah naik menimbun air (21–35 % permukaan air hilang), dan dua
 *  kolam dekat Uruk tertimbun lempeng tanah kota hampir seluruhnya. Kini cekungan = elips yang sama dengan air. */
export const POND_SX = 1.25;
export const pondAt = (x: number, z: number) => {
  let m = 0;
  for (const p of PONDS) {
    const px = Math.cos(p.a) * p.d,
      pz = Math.sin(p.a) * p.d,
      dd = Math.hypot((x - px) / POND_SX, z - pz);
    m = Math.max(m, 1 - Math.min(1, Math.max(0, dd - (p.r + 6.5)) / 14));
  }
  return m;
};
/** radius kota + ladang yang diratakan (lokal) — REVISI URUK HD v2: 340 → 370; REVISI TAHAP 1: 370 → 440 */
export const FLAT_R = 440;
/** jangkauan mesh tanah HD kota (di luar ini medan bukit pasir arena) */
export const CITY_GROUND_R = FLAT_R + 75;
/** kota + ladang diratakan sampai FLAT_R dari pusat kota, lalu menyatu ke bukit pasir */
export const cityMask = (x: number, z: number) => {
  const dd = Math.hypot(x - CX, z - CZ);
  const u = 1 - Math.min(1, Math.max(0, dd - FLAT_R) / 60);
  return u * u * (3 - 2 * u);
};
const ghRaw = (x: number, z: number, d: number) => {
  const u0 = Math.min(1, Math.max(0, d - (R + 6)) / 110),
    u = u0 * u0 * (3 - 2 * u0);
  const s1 = (v: number) => {
    const q = 0.5 + 0.5 * v;
    return q * q * (3 - 2 * q);
  };
  const w1 = x * 0.011 + z * 0.005 + Math.sin(z * 0.006 + x * 0.002) * 1.4;
  const dune1 = s1(Math.sin(w1)) * 11;
  const w2 = x * 0.005 - z * 0.009 + Math.sin(x * 0.004) * 1.6;
  const dune2 = s1(Math.sin(w2)) * 8;
  const roll =
    Math.sin(x * 0.021 + Math.sin(z * 0.013) * 1.5) * 2 + Math.sin(z * 0.027 + x * 0.011) * 1.6;
  const far = Math.min(1, Math.max(0, d - (R + 200)) / 300);
  return -0.6 + u * (roll + 3 + dune1 + dune2 * (0.7 + far * 0.5)) * (1 + far * 0.35);
};
const gh = (x: number, z: number, d: number) => {
  const cm = cityMask(x, z);
  return cm >= 1 ? CY : ghRaw(x, z, d) * (1 - cm) + CY * cm;
};
export const roadY = (d: number) => -0.45 + (CY + 0.45) * sm(R + 3, R + 90, d);
export const roadMask = (x: number, z: number) => {
  const al = x * CDX + z * CDZ,
    lat = Math.abs(-x * CDZ + z * CDX);
  if (al < R || al > GATE_D + 30) return 0;
  return 1 - sm(10, 24, lat);
};
/** tinggi tanah alami (pasir, kolam, jalan, sungai) — persis yang dipakai mesh medan */
export function groundY(x: number, z: number) {
  const d = Math.hypot(x, z),
    pm = pondAt(x, z),
    base = gh(x, z, d) * (1 - pm) - pm * 0.9,
    rm = roadMask(x, z);
  const b2 = rm > 0 ? base * (1 - rm) + roadY(x * CDX + z * CDZ) * rm : base;
  const vm = riverMask(x, z);
  return vm > 0 ? b2 * (1 - vm) + -2.6 * vm : b2;
}

// ---------------------------------------------------------------- TATA KOTA (koordinat lokal f = depan, s = samping)
/** ISTANA-ZIGGURAT AGUNG: 3 teras raksasa + AULA SINGGASANA di puncak (tempat Raja Gilgamesh & Siduri)
 *  REVISI URUK HD v6 (REKONSTRUKSI TOTAL): seluruh istana diperbesar & ditinggikan dari fondasi sampai paviliun —
 *  teras 46/35/25 → 50/40/30 m (setengah sisi), tinggi 15/29/42 → 20/37/52 m; aula di puncak 34 → 44 m; tangga agung
 *  lebih lebar (13 → 16 m) & 140 → 174 anak tangga; tiap teras kini tersambung tangga samping (fondasi → teras 1 → 2 → 3)
 *  sehingga balkon & koridor tiap tingkat bisa dijelajahi. */
export const ZIG = {
  tiers: [
    { half: 50, top: 20 },
    { half: 40, top: 37 },
    { half: 30, top: 52 },
  ],
  /** tangga utama: lebar |s| < w, dari f0 (tanah) naik ke f1 (puncak tingkat 3) */
  stair: { w: 8, f0: 106, f1: 30, top: 52, n: 174 },
  /** tangga samping di muka depan tingkat 1 (naik menyamping) */
  side: { f0: 50, f1: 57, s0: 48, s1: 14, top: 20, n: 67 },
  /** mahkota kuil emas di atas atap aula */
  crown: { half: 9, top: 88 },
  shrine: { half: 9, top: 88 },
};
/** REVISI URUK HD v6: SEMUA tangga samping (dasar y0 → puncak top, naik dari |s| = s0 ke |s| = s1, di jalur f0..f1).
 *  [0] tanah → teras 1, [1] teras 1 → teras 2, [2] teras 2 → teras 3 (puncak). */
export const SIDE_STAIRS = [
  { f0: 50, f1: 57, s0: 48, s1: 14, y0: 0, top: 20, n: 67 },
  // REVISI v23: tangga samping teras 1→2 & 2→3 dirampingkan (6.5 → 5.5 m) → jalur teras di depannya lebih lega
  { f0: 40, f1: 45.5, s0: 36, s1: 14, y0: 20, top: 37, n: 57 },
  { f0: 30, f1: 35.5, s0: 28, s1: 12, y0: 37, top: 52, n: 50 },
];
/** REVISI URUK HD v6: pilar monumental batu kapur mengapit tangga agung (pusat f, |s|, alas & puncak teras) */
export const ZIG_COLS = [
  // REVISI v22: pilar kini BERDIRI DI ATAS bordes tangga samping (dulu dari dasar lubang di sela tangga)
  // REVISI v23: pilar dipindah ke SUDUT LUAR bordes (dulu di tengah bordes → jalan sempit & tersandung)
  { f: 56, s: 9.3, y0: 20, top: 37 },
  { f: 44.5, s: 9.3, y0: 37, top: 52 },
];
/** pintu samping aula singgasana (dinding kiri & kanan) → koridor & balkon teras puncak */
export const SIDE_DOOR = { f0: -3, f1: 3, h: 8 };
/** paviliun kerajaan di sudut teras 1 (pusat f, s) */
// REVISI v23: paviliun bujur sangkar 8 × 8 m & digeser ke sudut → kaki tangga samping teras 1→2 tidak terhimpit
export const PAVILIONS: [number, number][] = [
  [45, 45],
  [45, -45],
  [-45, 45],
  [-45, -45],
];
/** REVISI v23: setengah sisi paviliun sudut */
export const PAVILION_HALF = 4;
/** REVISI v23: pagar tangga (tabrakan = yang digambar) — tebal pagar tangga agung & pagar luar tangga samping */
export const STAIR_RAIL = { grand: 1.1, side: 0.9 };
/** pagar balkon di tepi tiap teras: celah depan |s| < gap (tempat tangga tiba) */
export const TERRACE_RAIL = { h: 1.5, t: 0.7, gaps: [14.5, 14.5, 12.5] };
/** AULA SINGGASANA di puncak istana — pintu menghadap tangga utama (+f), singgasana di belakang (-f) */
export const PALACE = {
  half: 22,
  f0: -22,
  f1: 22,
  s0: -22,
  s1: 22,
  wall: 2,
  h: 17,
  door: 6,
  /** tinggi lantai aula (puncak tingkat 3) */
  floorY: CY + 52,
  /** 2 deret tiang dalam (aula utama bertiang) */
  cols: [-12.5, 12.5].flatMap((s) => [-9, -2, 5, 12, 18].map((f) => [f, s] as [number, number])),
  /** REVISI URUK HD v6: undakan singgasana DIRENDAHKAN — 2 anak tangga × 0.3 m (dulu 3 × 0.45 m) */
  dais: { s: 8, f: [-12.5, -14.5], step: 0.3 },
  throne: { f: -17, s: 0 },
  /** Siduri berdiri hormat DI SAMPING singgasana, di atas undakan teratas */
  // REVISI v25 (GLITCH SAMPING SINGGASANA): dulu s = 3.6 → tubuh Siduri menembus tiang baldakin (s ±3.6, f −14.8)
  siduri: { f: -15.6, s: 5.4 },
  /** muka depan aula TERBUKA — deretan tiang lazuardi (s) menggantikan dinding depan */
  front: [-18, -13, -8, 8, 13, 18],
  /** anglo dupa emas berkaki tiga di dalam aula */
  braziers: [
    [-5, -8.6],
    [-5, 8.6],
    [13, -17.5],
    [13, 17.5],
  ] as [number, number][],
  /** REVISI URUK HD v6: TAMAN DALAM — bak tanaman hias di antara tiang & dinding samping */
  // bak taman dalam (celah f -3..3 dibiarkan kosong = jalur pintu samping)
  planters: [-8, 9].flatMap((f) => [-1, 1].map((sd) => [f, sd * 17.6] as [number, number])),
  /** patung singa emas di sudut belakang & guci kerajaan */
  statues: [
    [-17.4, -15.5],
    [-17.4, 15.5],
  ] as [number, number][],
  guards: [
    [28.4, -10.6],
    [28.4, 10.6],
    [17, -17],
    [17, 17],
    [5.5, -17],
    [5.5, 17],
    [-11, -10.5],
    [-11, 10.5],
  ] as [number, number][],
  /** serambi depan (porch) bertiang */
  porch: { f: 26.5, s: [-15, -9.5, 9.5, 15] },
};
/** REVISI v23 (PARIT & KANAL HD): muka air kanal/parit DITURUNKAN di bawah tanah kota, dasar saluran dalam,
 *  dinding penahan batu di kedua tepi + dermaga (quay) berpaving selebar QUAY di sisi darat + pagar pembatas. */
export const CITY_WATER_Y = CY - 1.15;
export const CHANNEL_FLOOR = CY - 3.6;
export const QUAY = 6;
/** PARIT/KOLAM yang MENGELILINGI istana-ziggurat (bujur sangkar, jarak Chebyshev di antara i & o) */
export const MOAT = { i: 60, o: 70, bridgeW: 5.5 };
/** sisi parit yang dijembatani (θ lokal); depan dilintasi tangga agung */
export const MOAT_BRIDGES = [PI / 2, -PI / 2, PI];
/** 2 kolam cermin panjang mengapit tangga agung */
export const POOLS = [
  { f0: 74, f1: 102, s0: 16, s1: 32 },
  { f0: 74, f1: 102, s0: -32, s1: -16 },
  // 4 KOLAM TAMAN ISTANA berpancuran di kiri-kanan istana (simetris, di luar jalur jembatan parit)
  { f0: 16, f1: 38, s0: 78, s1: 100 },
  { f0: -38, f1: -16, s0: 78, s1: 100 },
  { f0: 16, f1: 38, s0: -100, s1: -78 },
  { f0: -38, f1: -16, s0: -100, s1: -78 },
];
/** REVISI v24 (KOLAM JADI): 6 kolam istana kini KOLAM BERBINGKAI sungguhan — bibir batu kapur setinggi 0.75 m
 *  (bisa dipijak) mengelilingi air setinggi POOL_WATER_Y (dulu selembar air rata di atas tanah tanpa tepi). */
export const POOL_WATER_Y = CY + 0.5;
export const POOL_RIM = 1.1;
export const POOL_RIM_TOP = CY + 0.75;
/** titik lokal di dalam air salah satu kolam istana? */
export function inPool(f: number, s: number) {
  for (const p of POOLS) if (f > p.f0 && f < p.f1 && s > p.s0 && s < p.s1) return true;
  return false;
}
/** titik lokal di bibir (tepi batu) salah satu kolam istana? */
export function onPoolRim(f: number, s: number) {
  const e = POOL_RIM;
  for (const p of POOLS)
    if (
      f > p.f0 - e &&
      f < p.f1 + e &&
      s > p.s0 - e &&
      s < p.s1 + e &&
      !(f > p.f0 && f < p.f1 && s > p.s0 && s < p.s1)
    )
      return true;
  return false;
}
/** 2 TAMAN GANTUNG bertingkat mengapit pelataran depan istana */
export const GARDENS = [-1, 1].map((sd) => ({
  f: 87,
  s: sd * 54,
  tiers: [
    { half: 12, top: 4.5 },
    { half: 8.5, top: 9 },
    { half: 5, top: 13 },
  ],
}));
/** REVISI URUK HD v6: KUIL AGUNG ANU (dulu "Kuil Putih" polos) — ziggurat suci 3 teras bata terakota, sandstone & lazuardi,
 *  tangga monumental menghadap istana, pelataran & jalan batu penghubung lewat jembatan parit belakang.
 *  Berjarak ±36 m dari istana (tidak bertumpuk), puncak kuil ±25 m (jauh di bawah istana 70 m+). */
export const TEMPLE = {
  f: -100,
  s: 0,
  // REVISI v32 (KUIL DIPERKECIL ±30%): dulu alas 29 × 29 m sampai f −114.5 — nyaris menempel kanal cincin & menutup mulut
  //  jembatan kanal belakang; kaki tangga di f −79.5 memakan pelataran jembatan parit. Kini alas 21 m (sisa ±7.5 m jalan
  //  di depan kanal) & kaki tangga di f −85 (pelataran 15 m bebas di depan jembatan parit).
  tiers: [
    { half: 10.5, top: 4.5 },
    { half: 8, top: 8.5 },
    { half: 5.6, top: 12 },
  ],
  /** tangga depan: |s| < w, dari f0 (tanah, dekat jembatan parit) naik ke f1 (tepi teras puncak) */
  stair: { w: 2.4, f0: -85, f1: -94.4, top: 12, n: 44 },
  /** bangunan kuil di puncak (padat) */
  shrine: 3.4,
  shrineH: 5.4,
  /** setengah sisi & tinggi puncak teras (kompatibel lama) */
  half: 10.5,
  top: 12,
  /** REVISI v25: BALUSTRADE batu kapur nyata (0.8 m) di tepi teras puncak kuil & pagar sisi tangga kuil
   *  (pengganti pagar tak kasatmata) — tabrakan = yang digambar. gap = celah depan tempat tangga tiba. */
  rail: { h: 0.8, t: 0.5, gap: 3.3, stairT: 0.9 },
};
export const CANAL = {
  r0: 118,
  r1: 130,
  spokes: [PI / 4, -PI / 4],
  spokeTo: 212,
  spokeW: 4,
  bridgeW: 7,
};
/** jembatan kanal melingkar: sudut θ (0 = depan) */
export const RING_BRIDGES = [0, PI / 2, -PI / 2, PI];
export const RING_STREET = { r0: 176, r1: 184 };
/** jembatan kanal cabang (di jalan melingkar) */
export const SPOKE_BRIDGE_R = 180;
export const GATES = [
  { a: 0, w: 9, main: true },
  { a: (3 * PI) / 4, w: 6, main: false },
  { a: (-3 * PI) / 4, w: 6, main: false },
  // REVISI TAHAP 1: 2 GERBANG SAMPING LURUS (kanan = arah pelabuhan +s, kiri = arah tenang −s) segaris jalan radial ±π/2
  //  & jembatan samping. Jarak ke pelabuhan (HARBOR_A) ±170 m, ke cabang kanal (±π/4) ±228 m.
  //  `belt` = badan jalan gerbang hanya selebar sabuk lapis 3 (r > 222); di lapis 2 tetap jalan radial ±π/2 lama (3.6 m)
  //  → TIDAK ada rumah warga yang tergusur.
  { a: PI / 2, w: 6, main: false, belt: true },
  { a: -PI / 2, w: 6, main: false, belt: true },
];
/** menara tembok kota (sudut θ) — sama dengan scene */
export const WALL_TOWERS = (() => {
  const out: number[] = [];
  // REVISI TAHAP 1: 52 → 64 menara (tembok r 290 lebih panjang → jarak antar menara tetap ±28 m)
  const NT = 64;
  for (let i = 0; i < NT; i++) {
    const th = (i / NT) * TAU + PI / NT;
    if (GATES.some((g) => angDiff(th, g.a) * WALL_R < g.w + (g.main ? 22 : 15))) continue;
    out.push(th);
  }
  return out;
})();
export interface House {
  f: number;
  s: number;
  /** lebar tangensial */
  w: number;
  /** dalam radial */
  d: number;
  h: number;
  c: number;
  up: number;
  pool: boolean;
  /** sudut lokal sumbu "d" (radial) */
  yaw: number;
  /** variasi atap 0..1 */
  v: number;
}
/** kotak tabrakan MIRING: pusat (cf,cs), setengah ukuran (hu sepanjang sudut yaw, hv tegak lurus), puncak */
export interface Box {
  cf: number;
  cs: number;
  hu: number;
  hv: number;
  c: number;
  sn: number;
  top: number;
}
/** jalan radial (gang besar) dari jalan melingkar ke tembok */
export const RADIAL = [
  PI / 8,
  (3 * PI) / 8,
  (5 * PI) / 8,
  (7 * PI) / 8,
  PI,
  -PI / 8,
  (-3 * PI) / 8,
  (-5 * PI) / 8,
  (-7 * PI) / 8,
  PI / 2,
  -PI / 2,
];
/** pasar jalan raya (di antara kanal & jalan melingkar) dan pasar di balik Gerbang Ishtar */
/** REVISI v23 (TATA RUMAH): GANG MELINGKAR di antara deret rumah — tiap rumah kini MENGHADAP jalan/gang
 *  (dulu deret tengah tidak punya akses jalan & separuh rumah membelakangi jalan). [r tengah, setengah lebar] */
export const LANES: [number, number][] = [
  [156, 3],
  [203, 3],
];
/** deret rumah: r = garis muka (tepi jalan), dir = arah muka rumah (+1 keluar / −1 ke pusat)
 *  REVISI v77 (TATA RUMAH RAPI): tiap deret punya `tier` 0..3 (dalam → luar). Pasangan punggung-ke-punggung memakai
 *  dalam rumah yang SAMA → celah belakang konsisten ±3.7–4.9 m (dulu acak 1.6–2.6 m, terjepit). */
export const HOUSE_ROWS: { r: number; dir: number; tier: number }[] = [
  { r: 130 + 6.4, dir: -1, tier: 0 }, // menghadap dermaga kanal
  { r: 153, dir: 1, tier: 0 }, // menghadap gang 156
  { r: 159, dir: -1, tier: 1 },
  { r: 176, dir: 1, tier: 1 }, // menghadap jalan melingkar
  { r: 184, dir: -1, tier: 2 },
  { r: 200, dir: 1, tier: 2 }, // menghadap gang 203
  { r: 206, dir: -1, tier: 3 },
  { r: 222, dir: 1, tier: 3 }, // menghadap JALAN LINGKAR LUAR (REVISI TAHAP 1; dulu jalan kaki tembok)
];
/** REVISI v77: GRADASI RUMAH dari dekat kanal (besar, bertingkat, terang) ke jalan lingkar luar (kecil, rendah, polos)
 *  → dari kejauhan kota menurun rapi ke arah tembok & Istana di tengah tampak menonjol.
 *  w lebar muka · d dalam · gap jarak samping antar rumah · h tinggi dasar · col palet warna (indeks HC scene). */
export const HOUSE_TIERS = [
  { w: 7.0, d: 6.2, gap: 1.3, h: 5.6, col: [2, 5] },
  { w: 6.6, d: 6.0, gap: 1.3, h: 5.0, col: [5, 0] },
  { w: 6.2, d: 5.8, gap: 1.2, h: 4.4, col: [0, 4] },
  { w: 5.6, d: 5.6, gap: 1.2, h: 3.8, col: [4, 1] },
] as const;
/** blok rumah berisi ≥ YARD_MIN rumah menyisakan HALAMAN BERSAMA di tengah blok (ditanami kurma oleh scene) */
export const YARD_MIN = 7;
/** halaman bersama (taman kurma) di tengah blok rumah: pusat lokal, sumbu muka (yaw), lebar tangensial & dalam */
export interface Yard {
  f: number;
  s: number;
  yaw: number;
  w: number;
  d: number;
}

export const MARKET_AVE = { f0: 138, f1: 174, w: 28 };
export const MARKET_GATE = { f0: 190, f1: 222, w: 34 };

// ---------------------------------------------------------------- REVISI TAHAP 1: TATA KOTA 4 LAPISAN
/** Lapis 1 (r 0–118): istana, parit, Balai Pemerintahan · Lapis 2 (r 130–222): kanal, rumah warga, Rumah Sakit & Barak
 *  (TIDAK digeser) · Lapis 3 (r 222–280): jalan lingkar luar + kavling kosong untuk fasilitas mendatang · Lapis 4: tembok
 *  r 290, Sungai Eufrat, pelabuhan, ladang gandum & lahan sunyi di luar tembok (Makam Pahlawan). */
export const CITY_LAYERS = {
  core: [0, CANAL.r0] as const,
  homes: [CANAL.r1, 222] as const,
  belt: [222, 280] as const,
};
/** JALAN LINGKAR LUAR (lapis 3): menempel muka deret rumah terluar (r 222) — rumah warga lama tidak tergusur */
export const OUTER_RING = { r0: 222, r1: 230 };
/** jari-jari kavling lapis 3 (di antara jalan lingkar luar r 230 & jalan kaki tembok r 282) */
export const PLOT_R = { r0: 234, r1: 278 };
export type PlotZone = "front" | "right" | "left" | "back" | "backRight";
export interface UrukPlot {
  id: string;
  name: string;
  zone: PlotZone;
  /** sudut lokal batas (garis tengah jalan radial / gerbang / koridor di kedua sisi) */
  a0: number;
  a1: number;
  /** setengah lebar jalan pembatas di a0 & a1 (kavling mundur + 3 m dari tepinya) */
  w0: number;
  w1: number;
  /** warna panji penanda zona */
  color: number;
  /** REVISI v77: kavling yang SUDAH dibangun fasilitas (tanpa tugu, batu sudut & papan "kavling kosong") */
  facility?: FacilityId;
}
/** setengah lebar badan jalan yang melintasi lapis 3 pada sudut a (radial, cabang kanal, gerbang samping, koridor pasar) */
function beltStreetHalf(a: number): number {
  if (Math.abs(a) < 1e-6) return MARKET_GATE.w; // koridor Pasar Gerbang & jalan prosesi
  const g = GATES.find((x) => !x.main && angDiff(x.a, a) < 1e-6);
  if (g) return g.w + 2;
  if (CANAL.spokes.some((x) => angDiff(x, a) < 1e-6)) return CANAL.spokeW + 2.5;
  return 3.6;
}
/** REVISI v77: RUMAH SAKIT & BARAK pindah dari sabuk rumah warga ke kavling lapis 3 yang berhadapan dengan jalan
 *  lingkar luar — RS di Kavling Cadangan Barat (sisi tenang, dekat gerbang samping kiri), Barak di Kavling Cadangan
 *  Belakang Timur (belakang, menempel gerbang belakang 3π/4 → cepat keluar tembok untuk pertahanan). */
/** REVISI v78: 3 fasilitas baru di deret kavling KANAN-DEPAN yang saling bersebelahan (kedai → lumbung → bengkel):
 *  · LUMBUNG & GUDANG DISTRIBUSI di Kavling Lumbung Pangan (π/4…3π/8) — tepat di tengah: ujung cabang kanal π/4
 *    (perahu gandum), dekat gerbang samping kanan π/2 (ladang & pelabuhan), 1 kavling dari Kedai & Bengkel → kereta
 *    kuda pengantar jatah cukup menempuh jalan lingkar luar yang pendek.
 *  · KEDAI BIR "NINKASI" di Kavling Kedai Malam (π/8…π/4) — paling dekat Pasar Gerbang & jalan prosesi (ramai warga),
 *    jelai untuk bir dikirim langsung dari lumbung sebelah.
 *  · KAWASAN BENGKEL KERAJINAN di Kavling Pandai Besi (3π/8…π/2) — menempel gerbang samping kanan (bahan dari luar kota)
 *    & bersebelahan lumbung (wol untuk penenun, jatah upah pengrajin). */
/** REVISI v79 (TATA GERBANG UTAMA): dari Gerbang Ishtar masuk kota —
 *  · sisi KIRI (+s): Taman Kurma & Sumur Umum → Pos Bea Cukai & Penimbangan → Lumbung → Bengkel Kerajinan →
 *    (seberang gerbang samping π/2) KEDAI BIR NINKASI yang baru (lebih luas, menyambut pelaut & pedagang dari pelabuhan)
 *  · sisi KANAN (−s): Taman Kurma & Sumur Umum → Pasar Terbuka (bazar & tenda pedagang)
 *  Kedai lama di samping lumbung kini Pos Bea Cukai: barang dagangan dicatat & dipajaki juru tulis sebelum masuk lumbung. */
const PLOT_FACILITY: Record<string, FacilityId> = {
  "cadangan-barat": "hospital",
  "cadangan-belakang": "barracks",
  lumbung: "granary",
  "kedai-malam": "customs",
  "pandai-besi": "crafts",
  "cadangan-timur": "tavern",
  "pasar-timur": "palmLeft",
  "pasar-barat": "palmRight",
  kandang: "bazaar",
};
/** 16 kavling kosong rata. Kanan = arah pelabuhan/sungai (+s, HARBOR_A), kiri = arah tenang (−s, sisi Barak). */
export const PLOTS: UrukPlot[] = (
  [
    // DEPAN (menghadap Gerbang Ishtar)
    ["pasar-timur", "Kavling Taman Kurma Kiri Gerbang", "front", 0, PI / 8, 0x4a8a3a],
    ["pasar-barat", "Kavling Taman Kurma Kanan Gerbang", "front", -PI / 8, 0, 0x4a8a3a],
    ["kedai-malam", "Kavling Pos Bea Cukai", "front", PI / 8, PI / 4, 0x2a5aa0],
    ["kandang", "Kavling Pasar Terbuka", "front", -PI / 4, -PI / 8, 0xd8a840],
    // SAMPING KANAN (arah pelabuhan & sungai)
    ["lumbung", "Kavling Lumbung Pangan", "right", PI / 4, (3 * PI) / 8, 0xc8b060],
    ["pandai-besi", "Kavling Pandai Besi", "right", (3 * PI) / 8, PI / 2, 0x5a5a66],
    ["cadangan-timur", "Kavling Kedai Bir Ninkasi", "right", PI / 2, (5 * PI) / 8, 0xb04a3a],
    [
      "cadangan-pelabuhan",
      "Kavling Cadangan Gerbang Nelayan",
      "right",
      (5 * PI) / 8,
      (3 * PI) / 4,
      0x3a7a9a,
    ],
    // SAMPING KIRI (arah tenang)
    ["taman", "Kavling Taman Kota", "left", (-3 * PI) / 8, -PI / 4, 0x4a8a3a],
    ["pemandian", "Kavling Pemandian Umum", "left", -PI / 2, (-3 * PI) / 8, 0x3a8ab0],
    ["cadangan-barat", "Kavling Cadangan Barat", "left", (-5 * PI) / 8, -PI / 2, 0x9a8a70],
    [
      "cadangan-barat-2",
      "Kavling Cadangan Gerbang Barat",
      "left",
      (-3 * PI) / 4,
      (-5 * PI) / 8,
      0x9a8a70,
    ],
    // BELAKANG TENGAH (perluasan pelataran Kuil Agung Anu & Edubba)
    [
      "pelataran-kuil",
      "Kavling Perluasan Pelataran Kuil Agung Anu",
      "back",
      (7 * PI) / 8,
      PI,
      0xe8e0c8,
    ],
    ["edubba", "Kavling Edubba (Rumah Tablet)", "back", -PI, (-7 * PI) / 8, 0x2856a8],
    [
      "cadangan-belakang",
      "Kavling Cadangan Belakang Timur",
      "back",
      (3 * PI) / 4,
      (7 * PI) / 8,
      0x9a8a70,
    ],
    // BELAKANG SAMPING (di belakang arah Barak)
    ["penjara", "Kavling Penjara", "backRight", (-7 * PI) / 8, (-3 * PI) / 4, 0x4a4040],
  ] as const
).map(([id, name, zone, a0, a1, color]) => ({
  id,
  name,
  zone,
  a0,
  a1,
  w0: beltStreetHalf(a0),
  w1: beltStreetHalf(a1),
  color,
  ...(PLOT_FACILITY[id] ? { facility: PLOT_FACILITY[id] } : {}),
}));
/** REVISI v77: kavling yang terpakai fasilitas & kavling yang masih kosong (fasilitas lain menyusul) */
export const FREE_PLOTS = PLOTS.filter((P) => !P.facility);
/** jarak bebas tepi kavling dari tepi jalan pembatas (m) */
export const PLOT_MARGIN = 3;
/** kavling lapis 3 yang memuat titik lokal (f, s); pad > 0 memperbesar, pad < 0 = bagian dalam saja */
export function plotAt(f: number, s: number, pad = 0): UrukPlot | null {
  const r = Math.hypot(f, s);
  if (r < PLOT_R.r0 - pad || r > PLOT_R.r1 + pad) return null;
  const th = Math.atan2(s, f);
  for (const P of PLOTS) {
    // posisi sudut relatif terhadap a0 (searah a0 → a1)
    const span = P.a1 - P.a0,
      rel = (((th - P.a0) % TAU) + TAU) % TAU;
    if (rel > span + 0.2) continue;
    // jarak tegak lurus ke garis tengah jalan pembatas di a0 & a1
    const l0 = r * Math.sin(Math.min(rel, PI / 2)),
      l1 = r * Math.sin(Math.min(Math.max(span - rel, -0.2), PI / 2));
    if (l0 >= P.w0 + PLOT_MARGIN - pad && l1 >= P.w1 + PLOT_MARGIN - pad) return P;
  }
  return null;
}
/** titik tengah depan kavling (menghadap jalan lingkar luar) — tempat tugu penanda zona */
export function plotMarker(P: UrukPlot): { f: number; s: number; a: number } {
  const a = (P.a0 + P.a1) / 2,
    r = PLOT_R.r0 + 1.6;
  return { f: Math.cos(a) * r, s: Math.sin(a) * r, a };
}
/** garis batas kavling: [sudut di sisi a0, sudut di sisi a1] pada jari-jari r (batas = tepi jalan pembatas + PLOT_MARGIN) */
export function plotEdgeAngles(P: UrukPlot, r: number, inset = 0): [number, number] {
  return [
    P.a0 + Math.asin(Math.min(1, (P.w0 + PLOT_MARGIN + inset) / r)),
    P.a1 - Math.asin(Math.min(1, (P.w1 + PLOT_MARGIN + inset) / r)),
  ];
}
/** 4 batu sudut kavling (lokal f, s) — rendah (0.6 m, bisa dinaiki), digambar & ditabrak sama */
export const PLOT_STONE = { half: 0.4, h: 0.6, inset: 0.9 };
export function plotCorners(P: UrukPlot): [number, number][] {
  const o: [number, number][] = [];
  for (const r of [PLOT_R.r0 + PLOT_STONE.inset, PLOT_R.r1 - PLOT_STONE.inset]) {
    const [b0, b1] = plotEdgeAngles(P, r, PLOT_STONE.inset);
    for (const a of [b0, b1]) o.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  return o;
}
/** setengah ukuran tugu penanda zona (padat) */
export const PLOT_MARKER = { hu: 0.55, hv: 1.1, h: 3.2 };
/** LAPIS 4: lahan sunyi di luar tembok (seberang jembatan samping kiri) untuk MAKAM PAHLAWAN — dikosongkan dari ladang.
 *  a = sudut lokal pusat, r0..r1 radial, hw setengah lebar tangensial (m). */
export const TOMB_SITE = {
  a: -1.86,
  r0: 392,
  r1: 432,
  hw: 34,
  name: "Lahan Makam Pahlawan (kosong)",
};
export function tombSiteAt(f: number, s: number, pad = 0): boolean {
  const c = Math.cos(TOMB_SITE.a),
    sn = Math.sin(TOMB_SITE.a),
    u = f * c + s * sn,
    t = -f * sn + s * c;
  return u > TOMB_SITE.r0 - pad && u < TOMB_SITE.r1 + pad && Math.abs(t) < TOMB_SITE.hw + pad;
}
/** jalan/gang: dipakai tata rumah & shader tanah (lebar tambahan pad) */
export function inStreet(f: number, s: number, pad: number) {
  const r = Math.hypot(f, s),
    th = Math.atan2(s, f);
  if (f > 0 && Math.abs(s) < 10 + pad) return true; // jalan raya gerbang → alun-alun
  if (r > RING_STREET.r0 - pad && r < RING_STREET.r1 + pad) return true;
  // REVISI TAHAP 1: jalan lingkar luar lapis 3 (r 222–230) — dulu seluruh r > 222 = jalan kaki tembok
  if (r > OUTER_RING.r0 - pad && r < OUTER_RING.r1 + pad) return true;
  for (const [lr, lw] of LANES) if (Math.abs(r - lr) < lw + pad) return true;
  if (r > CANAL.r1 - pad && r < CANAL.r1 + QUAY + pad) return true; // dermaga kanal
  if (r > CANAL.r1 && r < CANAL.spokeTo + QUAY)
    for (const a of CANAL.spokes)
      if (Math.cos(th - a) > 0 && Math.abs(r * Math.sin(th - a)) < CANAL.spokeW + QUAY + pad)
        return true;
  for (const a of RADIAL)
    if (Math.cos(th - a) > 0 && Math.abs(r * Math.sin(th - a)) < 3.6 + pad) return true;
  for (const a of CANAL.spokes)
    if (Math.cos(th - a) > 0 && Math.abs(r * Math.sin(th - a)) < CANAL.spokeW + 2.5 + pad)
      return true;
  for (const g of GATES)
    if (
      !g.main &&
      (!g.belt || r > OUTER_RING.r0 - pad) &&
      Math.cos(th - g.a) > 0 &&
      Math.abs(r * Math.sin(th - g.a)) < g.w + 2 + pad
    )
      return true;
  if (f > MARKET_GATE.f0 - pad && Math.abs(s) < MARKET_GATE.w + pad) return true;
  if (f > MARKET_AVE.f0 - pad && f < MARKET_AVE.f1 + pad && Math.abs(s) < MARKET_AVE.w + pad)
    return true;
  if (r > WALL_R - WALL_T / 2 - 4 - pad) return true; // jalan di kaki dalam tembok
  return false;
}

// ---------------------------------------------------------------- LADANG & SAWAH (petak polar di luar tembok)
/** petak ladang: pita radial selebar BW mulai FIELD_R0; tiap pita dibagi NJ[b] petak tangensial */
// REVISI URUK HD v5 (SAWAH TIDAK NYAMBUNG): dulu 7 cincin ladang selebar 15 m MELINTANG sungai → petak terpotong sungai,
// sisa-sisa petak acak & celah pasir. Kini 2 zona yang MENGIKUTI kelokan sungai: zona dalam (tembok → tebing dalam) &
// zona luar (tebing luar → tepi dataran), masing-masing 2 jalur. Semua jalur memakai pembagian sudut yang SAMA (96)
// → pematang lurus sambung-menyambung seperti petak sawah Mesopotamia, saluran irigasi di garis pematang.
export const FIELD = { r0: WALL_R + 16, bw: 15, nb: 4, nj: 96, bank: RIVER_HALF_W + 9 };
export const FIELD_NJ = Array.from({ length: FIELD.nb }, () => FIELD.nj);
/** batas radial jalur ladang b (0..3) pada sudut lokal a: [r awal, r akhir] */
export function fieldBand(b: number, a: number): [number, number] {
  const rr = ringR(a);
  const [rs, re] = b < 2 ? [FIELD.r0, rr - FIELD.bank] : [rr + FIELD.bank, FLAT_R - 10];
  const h = b % 2;
  return [rs + ((re - rs) * h) / 2, rs + ((re - rs) * (h + 1)) / 2];
}
/** jalur & kolom petak pada titik lokal (f,s) — null bila bukan zona ladang */
export function fieldCell(f: number, s: number): { b: number; j: number } | null {
  const rr = Math.hypot(f, s),
    a = Math.atan2(s, f);
  for (let b = 0; b < FIELD.nb; b++) {
    const [r0, r1] = fieldBand(b, a);
    if (rr >= r0 && rr < r1) {
      const j = Math.floor(((a + PI) / TAU) * FIELD.nj) % FIELD.nj;
      return { b, j };
    }
  }
  return null;
}
/** pola tanam teratur per jalur (berulang tiap 6 petak = jarak antar saluran irigasi) */
// REVISI v24 (SAWAH → LADANG GANDUM DI PADANG PASIR): semua petak kini GANDUM (0 gandum emas, 1 gandum matang pucat)
//  di atas pasir gurun — dulu sawah berair, kebun kurma & tanah bera bertanah cokelat-hitam bersegitiga.
const FIELD_PATTERN = [
  [0, 1, 0, 0, 1, 0],
  [1, 0, 0, 1, 0, 0],
  [0, 0, 1, 0, 0, 1],
  [0, 1, 0, 0, 1, 0],
];
/** jenis petak: 0 gandum emas, 1 jelai hijau, 2 SAWAH berair, 3 sayur, 4 kebun buah, 5 kebun kurma, 6 bera dibajak; -1 bukan ladang */
export const FIELD_KINDS = 7;
export interface Parcel {
  b: number;
  j: number;
  kind: number;
  r0: number;
  r1: number;
  a0: number;
  a1: number;
}
/** REVISI v32 (DEPAN TEMBOK = PADANG PASIR): sektor depan kota (menghadap Arena Enkidu, ±66° dari gerbang utama) tanpa
 *  ladang, parit irigasi & tanggul — hanya pasir gurun yang menyatu dengan arena. */
// REVISI v34 (LADANG DEPAN KEMBALI): sektor pasir depan dipersempit 1.15 → 0.22 rad (±13°) — hanya koridor jalan
//  prosesi + Jembatan Utama yang tetap pasir; kiri-kanannya kembali ladang gandum (petani memanen di depan & belakang).
export const FRONT_SAND = 0.22;
export const inFrontSand = (f: number, s: number) => Math.abs(Math.atan2(s, f)) < FRONT_SAND;
// ---------------------------------------------------------------- REVISI v70: FASILITAS UMUM & JALAN PERBATASAN
/** Kerangka fasilitas di luar tembok: pusat sudut lokal `a`, rentang radial r0..r1, setengah lebar tangensial `hw`.
 *  Koordinat dalam fasilitas: u = radial dari pusat (+ ke arah sungai), t = tangensial (+ berlawanan jarum jam).
 *  SATU sumber tata letak: yang digambar (scene/urukFacilities.ts) = yang ditabrak (kotak di urukLayout). */
export interface FacSolid {
  u: number;
  t: number;
  hu: number;
  ht: number;
  h: number;
  kind: string;
}
/** REVISI v78: + lumbung & gudang distribusi, kedai bir, kawasan bengkel kerajinan */
export type FacilityId =
  | "hospital"
  | "barracks"
  | "granary"
  | "tavern"
  | "crafts"
  // REVISI v79
  | "customs"
  | "palmLeft"
  | "palmRight"
  | "bazaar";
/** REVISI v78: benda padat RENDAH yang bisa DIPIJAK (tinggi lantai = CY + h, bukan dinding): bedeng herbal RS,
 *  panggung penari kedai, dermaga muat gudang */
export const STEP_KINDS: ReadonlySet<string> = new Set([
  "herb",
  "stage",
  "dock",
  // REVISI v79: panggung bundar kedai (inti + silang), panggung timbang bea cukai, undakan taman
  "stageX",
  "plat",
]);
export interface Facility {
  id: FacilityId;
  name: string;
  a: number;
  r0: number;
  r1: number;
  hw: number;
  solids: FacSolid[];
  /** REVISI v81: batas belakang halaman (u) setelah diperluas mengisi kavling (dulu tetap 15.5) */
  ub: number;
  /** REVISI v81: setengah lebar pagar luar setelah diperluas (dulu = hw) */
  hwx: number;
}
const _box = (
  u0: number,
  u1: number,
  t0: number,
  t1: number,
  h: number,
  kind: string,
): FacSolid => ({
  u: (u0 + u1) / 2,
  t: (t0 + t1) / 2,
  hu: (u1 - u0) / 2,
  ht: (t1 - t0) / 2,
  h,
  kind,
});
/** REVISI v77: kerangka fasilitas di kavling lapis 3 — muka (pagar depan, −u) di r = FAC_FRONT_R menghadap jalan lingkar
 *  luar; sudut pusat dicari supaya jarak bebas ke jalan pembatas kiri & kanan SAMA (tak menabrak jalan radial/gerbang). */
export const FAC_FRONT_R = PLOT_R.r0 + 2;
/** setengah dalam radial kerangka fasilitas (pagar depan u −15.5 … pagar belakang u +15.5) */
export const FAC_HALF_U = 15.5;
type FacBase = Omit<Facility, "ub" | "hwx">;
export function plotFacilityFrame(plotId: string, hw: number) {
  const P = PLOTS.find((q) => q.id === plotId)!;
  const R = FAC_FRONT_R,
    clr = (a: number): [number, number] => [
      R * Math.sin(a - P.a0) - hw * Math.cos(a - P.a0) - P.w0,
      R * Math.sin(P.a1 - a) - hw * Math.cos(P.a1 - a) - P.w1,
    ];
  let lo = P.a0,
    hi = P.a1;
  for (let k = 0; k < 60; k++) {
    const m = (lo + hi) / 2,
      [c0, c1] = clr(m);
    if (c0 < c1) lo = m;
    else hi = m;
  }
  const a = (lo + hi) / 2;
  return { a, r0: R, r1: R + FAC_HALF_U * 2, clear: Math.min(...clr(a)) };
}
// ---------------------------------------------------------------- REVISI v78: LUMBUNG, KEDAI BIR, BENGKEL KERAJINAN
/** kotak silinder (lumbung bundar, tungku) → 3 kotak bersilang (salib + inti) supaya tabrakan mengikuti lingkaran,
 *  tidak ada "dinding tak terlihat" di sudut kotak. Kotak pertama (kind) yang digambar, sisanya (kind + "X") hanya tabrakan. */
function _round(out: FacSolid[], uc: number, tc: number, R: number, h: number, kind: string) {
  out.push(_box(uc - R, uc + R, tc - R * 0.45, tc + R * 0.45, h, kind));
  out.push(_box(uc - R * 0.45, uc + R * 0.45, tc - R, tc + R, h, kind + "X"));
  out.push(_box(uc - R * 0.8, uc + R * 0.8, tc - R * 0.8, tc + R * 0.8, h, kind + "X"));
}
/** pagar keliling fasilitas: depan (u −15.5) dengan bukaan gerbang `gates` [tengah, setengah lebar], belakang & 2 sisi */
function _ring(
  out: FacSolid[],
  hw: number,
  gates: [number, number][],
  h: number,
  wall: string,
  post: string,
) {
  const cuts = [...gates].sort((a, b) => a[0] - b[0]);
  let t0 = -hw;
  for (const [tc, gw] of cuts) {
    if (tc - gw - t0 > 0.2) out.push(_box(-15.5, -15.1, t0, tc - gw, h, wall));
    for (const e of [-1, 1]) {
      const tp = tc + e * (gw + 0.45);
      out.push(_box(-15.75, -14.85, tp - 0.45, tp + 0.45, h + 1.3, post));
    }
    t0 = tc + gw;
  }
  out.push(_box(-15.5, -15.1, t0, hw, h, wall));
  out.push(_box(15.1, 15.5, -hw, hw, h, wall));
  out.push(_box(-15.1, 15.1, -hw, -hw + 0.4, h, wall), _box(-15.1, 15.1, hw - 0.4, hw, h, wall));
}
/** LUMBUNG & GUDANG DISTRIBUSI (72 × 31 m): 4 lumbung bundar berkubah (gandum & jelai), gudang distribusi panjang
 *  (wol, kain, hasil panen) berdermaga muat, loket jatah & upah warga beratap, tumpukan karung, bal wol, rak guci,
 *  palung minum kuda & jalur kereta di tengah halaman (gerbang lebar |t| < 5.5). */
export const GRANARY_SILOS: [number, number][] = [
  [10.4, -30.6],
  [10.4, -23.2],
  [10.4, -15.8],
  [10.4, -8.4],
];
export const SILO_R = 3.2;
function granaryFacility(): FacBase {
  const o: FacSolid[] = [];
  _ring(o, 36, [[0, 5.5]], 2.4, "gwall", "gpost");
  for (const [u, t] of GRANARY_SILOS) _round(o, u, t, SILO_R, 9.4, "silo");
  o.push(_box(3, 14.6, 2.2, 33.6, 6.4, "depot"));
  o.push(_box(0.6, 3, 4.2, 31.6, 0.9, "dock"));
  // loket jatah: meja panjang + 4 tiang kanopi (antrean warga di depan, juru gudang & juru tulis di belakang)
  o.push(_box(-8.6, -7.6, -27, -12, 1.1, "counter"));
  for (const t of [-27.6, -19.5, -11.4])
    for (const u of [-10.2, -3.4]) o.push(_box(u - 0.2, u + 0.2, t - 0.2, t + 0.2, 3.6, "cpost"));
  o.push(_box(-14.2, -11.6, 26, 32.6, 1.7, "wool"));
  o.push(_box(-14.2, -11.6, 16.4, 22, 1.4, "sacks"));
  o.push(_box(9.4, 13, -3.8, 0.4, 1.5, "jars"));
  o.push(_box(-12.6, -11.4, 8, 12.4, 0.9, "trough"));
  o.push(_box(-14.2, -12.6, -34.8, -30.4, 1.3, "sacks"));
  const { clear: _c, ...fr } = plotFacilityFrame("lumbung", 36);
  void _c;
  return { id: "granary", name: "Lumbung & Gudang Distribusi Uruk", ...fr, hw: 36, solids: o };
}
/** REVISI v79: pagar keliling fasilitas dengan BUKAAN SAMPING — depan (u −15.5) bergerbang `gates` [tengah t, setengah
 *  lebar], belakang penuh, sisi −t / +t boleh punya bukaan `side` (e = sisi, u tengah, setengah lebar) berpilar. */
function _ring2(
  out: FacSolid[],
  hw: number,
  gates: [number, number][],
  side: { e: number; u: number; w: number }[],
  h: number,
  wall: string,
  post: string,
  postH = 1.3,
) {
  const cuts = [...gates].sort((a, b) => a[0] - b[0]);
  let t0 = -hw;
  for (const [tc, gw] of cuts) {
    if (tc - gw - t0 > 0.2) out.push(_box(-15.5, -15.1, t0, tc - gw, h, wall));
    for (const e of [-1, 1]) {
      const tp = tc + e * (gw + 0.45);
      out.push(_box(-15.75, -14.85, tp - 0.45, tp + 0.45, h + postH, post));
    }
    t0 = tc + gw;
  }
  if (hw - t0 > 0.2) out.push(_box(-15.5, -15.1, t0, hw, h, wall));
  out.push(_box(15.1, 15.5, -hw, hw, h, wall));
  for (const e of [-1, 1]) {
    const t0s = e < 0 ? -hw : hw - 0.4,
      t1s = e < 0 ? -hw + 0.4 : hw;
    const sc = side.filter((q) => q.e === e).sort((a, b) => a.u - b.u);
    let u0 = -15.1;
    for (const q of sc) {
      if (q.u - q.w - u0 > 0.2) out.push(_box(u0, q.u - q.w, t0s, t1s, h, wall));
      for (const k of [-1, 1]) {
        const up = q.u + k * (q.w + 0.45);
        out.push(_box(up - 0.45, up + 0.45, t0s - 0.25, t1s + 0.25, h + postH, post));
      }
      u0 = q.u + q.w;
    }
    out.push(_box(u0, 15.1, t0s, t1s, h, wall));
  }
}
/** REVISI v79 — KEDAI BIR NINKASI BARU (75 × 31 m) di Kavling Cadangan Timur, menempel gerbang samping π/2 (pelaut,
 *  awak kapal & pedagang dari pelabuhan + ladang langsung singgah). Arsitektur BERBEDA dari gedung lumpur lain:
 *  tembok bata glasir lazuardi bermotif roset, PORTAL AGUNG berlengkung, AULA PESTA 2 lantai berserambi tiang cedar
 *  berkepala palem, PANGGUNG BUNDAR berkubah emas di atas 8 tiang (rotunda penari), 2 kolam teratai di jalan masuk,
 *  sayap BAR bergaya pergola (meja bar cedar panjang, rak guci, 3 tong bir perunggu), rumah seduh bercerobong,
 *  ruang tamu bangsawan berlengkung, pohon kurma di pot batu & 10 meja bundar. */
export const TAVERN_HW = 37.5;
export const TAVERN_STAGE = { u: 0.5, t: 0, r: 5.0, h: 0.55 };
/** 8 tiang rotunda panggung (sudut ganjil × 22.5° → tak ada tiang tepat di depan penonton) */
export const TAVERN_STAGE_COLS: [number, number][] = Array.from({ length: 8 }, (_, k) => {
  const a = ((k + 0.5) / 8) * Math.PI * 2;
  return [TAVERN_STAGE.u + Math.cos(a) * 4.55, TAVERN_STAGE.t + Math.sin(a) * 4.55];
});
export const TAVERN_TABLES: [number, number][] = [
  [-11, -28],
  [-11, -20],
  [-4.5, -28],
  [-4.5, -20],
  [-11, -12],
  [-4.5, -12],
  [-11, 12],
  [-4.5, 12],
  [-11, 17.4],
  [-4.5, 17.4],
];
/** REVISI v84: MEJA KEHORMATAN khusus Firman (MC) — meja no. 7 (antara meja bar & panggung penari), tanpa warga,
 *  1 kursi singgasana di sisi yang menghadap panggung (indeks bangku 1 → sudut 135°), permadani & hidangan pembuka
 *  yang sudah tersaji di meja. */
export const TAVERN_VIP = { table: 7, seat: 1 };
/** tong bir perunggu di belakang rak bar */
export const TAVERN_KEGS: [number, number][] = [
  [-7.6, 33.4],
  [-3.6, 33.4],
  [0.4, 33.4],
];
/** pot batu pohon kurma */
export const TAVERN_PLANTERS: [number, number][] = [
  [-13.3, -16],
  [-13.3, 16],
  [-13.3, -34],
  [-13.3, 31.6],
  [6.4, -19.2],
  [6.4, 19.2],
];
export const TAVERN_PORTICO = [-14.5, -10, -5.5, 5.5, 10, 14.5];
function tavernFacility(): FacBase {
  const o: FacSolid[] = [];
  const HW = TAVERN_HW;
  _ring2(o, HW, [[0, 5]], [], 2.8, "twall", "tpost", 2.2);
  // aula pesta 2 lantai + serambi tiang
  o.push(_box(8, 15.1, -16, 16, 8.6, "thall"));
  for (const t of TAVERN_PORTICO) o.push(_box(6.3, 6.9, t - 0.3, t + 0.3, 4.8, "tcol"));
  // rumah seduh (sayap kiri) & ruang tamu bangsawan (sayap kanan belakang)
  o.push(_box(5, 15.1, -HW + 0.4, -22, 6.8, "brew"));
  o.push(_box(6, 15.1, 22, HW - 0.4, 6.2, "tlounge"));
  // panggung bundar berkubah (inti + silang → tabrakan mengikuti lingkaran) & 8 tiang rotunda
  const S = TAVERN_STAGE;
  _round(o, S.u, S.t, S.r, S.h, "stage");
  for (const [u, t] of TAVERN_STAGE_COLS)
    o.push(_box(u - 0.24, u + 0.24, t - 0.24, t + 0.24, 5.6, "spost"));
  // kolam teratai di kiri-kanan jalan masuk
  for (const e of [-1, 1])
    o.push(_box(-12.4, -6.4, e > 0 ? 3.4 : -6.6, e > 0 ? 6.6 : -3.4, 0.45, "pool"));
  // sayap BAR: 6 tiang pergola, meja bar panjang, rak guci, tong bir
  for (const u of [-11, -4, 3])
    for (const t of [20.5, 35.4])
      o.push(_box(u - 0.25, u + 0.25, t - 0.25, t + 0.25, 4.4, "bpost"));
  o.push(_box(-9.5, 1.5, 25.6, 27, 1.15, "bar"));
  o.push(_box(-9.8, 1.8, 28.6, 29.6, 2.8, "jarshelf"));
  for (const [u, t] of TAVERN_KEGS) _round(o, u, t, 1.1, 1.9, "keg");
  o.push(_box(-1.5, 1.5, -36, -32.5, 1.4, "jars"));
  for (const [u, t] of TAVERN_TABLES)
    o.push(_box(u - 1.45, u + 1.45, t - 1.45, t + 1.45, 0.82, "table"));
  for (const e of [-1, 1]) o.push(_box(-13.9, -13.3, e * 8.8 - 0.3, e * 8.8 + 0.3, 3.6, "lamp"));
  for (const [u, t] of TAVERN_PLANTERS) _round(o, u, t, 0.9, 0.8, "planter");
  const { clear: _c, ...fr } = plotFacilityFrame("cadangan-timur", HW);
  void _c;
  return { id: "tavern", name: "Kedai Bir Ninkasi", ...fr, hw: HW, solids: o };
}
/** REVISI v79 — POS BEA CUKAI & PENIMBANGAN BARANG (60 × 31 m) di kavling lama kedai, di antara Taman Kurma gerbang &
 *  Lumbung: barang dagangan yang masuk lewat Gerbang Ishtar DITIMBANG, DICATAT & DIPAJAKI juru tulis sebelum disimpan
 *  di lumbung. Gerbang depan (jalan lingkar luar) + GERBANG DERMAGA di sisi +t (cabang kanal π/4 → perahu gandum &
 *  lumbung di seberang). Isi: kantor juru tulis berserambi, menara pengawas, panggung timbang beratap dengan 2
 *  TIMBANGAN BALOK raksasa (bisa dinaiki), meja catat pajak berkanopi, rak jemur tablet, barang tertahan & barang
 *  bersegel siap masuk lumbung. */
export const CUSTOMS_HW = 30;
export const CUSTOMS_SCALES: [number, number][] = [
  [-2, -0.6],
  [-2, 4.6],
];
export const CUSTOMS_PLAT = { u0: -6, u1: 2, t0: -5, t1: 9, h: 0.35 };
export const CUSTOMS_SIDE_GATE = { e: 1, u: 0, w: 4 };
/** REVISI v80: gerbang belakang (tembok u = +15.3) untuk kereta kuda — pusat t, setengah lebar bukaan */
export const CUSTOMS_REAR_GATE = { t: -4.5, w: 3.0 };
/** REVISI v80: jalur kereta Pos Bea Cukai (koordinat u, t fasilitas) — memutar sisi +t di luar tembok, masuk gerbang
 *  belakang, berhenti bongkar di samping peron timbang (sisi −t), keluar gerbang depan. */
export const CUSTOMS_CART = { sideT: 32.6, backU: 18.1, stopU: -1, stopT: -7.2 };
/** REVISI v80: titik (f, s) di lintasan kereta luar tembok Pos Bea Cukai → ladang & parit irigasi tidak ditanam di sana */
export function customsTrackAt(f: number, s: number, pad = 0) {
  const X = facilities().find((F) => F.id === "customs");
  if (!X) return false;
  const c = Math.cos(X.a),
    sn = Math.sin(X.a),
    rc = (X.r0 + X.r1) / 2;
  const u = f * c + s * sn - rc,
    t = -f * sn + s * c;
  return (
    u > -30 - pad &&
    u < CUSTOMS_CART.backU + 2.6 + pad &&
    t > -X.hw - 1 - pad &&
    t < CUSTOMS_CART.sideT + 2.6 + pad
  );
}
function customsFacility(): FacBase {
  const o: FacSolid[] = [];
  const HW = CUSTOMS_HW;
  _ring2(o, HW, [[0, 5.5]], [CUSTOMS_SIDE_GATE], 2.4, "xwall", "gpost");
  // REVISI v80: GERBANG BELAKANG untuk kereta kuda (masuk dari belakang → bongkar di samping peron → keluar gerbang depan).
  //  Tembok belakang utuh (u 15.1–15.5) dipecah 2 ruas + 2 tiang gerbang "xrpost".
  {
    const RG = CUSTOMS_REAR_GATE;
    const i = o.findIndex(
      (b) => b.kind === "xwall" && Math.abs(b.u - 15.3) < 0.01 && Math.abs(b.ht - HW) < 0.01,
    );
    if (i >= 0) {
      const wb = o[i]!;
      o.splice(i, 1);
      o.push(_box(15.1, 15.5, -HW, RG.t - RG.w - 0.9, wb.h, "xwall"));
      o.push(_box(15.1, 15.5, RG.t + RG.w + 0.9, HW, wb.h, "xwall"));
      for (const e of [-1, 1]) {
        const tp = RG.t + e * (RG.w + 0.45);
        o.push(_box(14.85, 15.75, tp - 0.45, tp + 0.45, wb.h + 1.3, "xrpost"));
      }
    }
  }
  o.push(_box(6.5, 15.1, -28.6, -9, 6.4, "xoffice"));
  for (const t of [-26.5, -21.5, -16.5, -11.5])
    o.push(_box(5.0, 5.6, t - 0.3, t + 0.3, 4.2, "xcol"));
  o.push(_box(10.5, 15.1, 23.5, 28.6, 11, "xtower"));
  const P = CUSTOMS_PLAT;
  o.push(_box(P.u0, P.u1, P.t0, P.t1, P.h, "plat"));
  for (const u of [P.u0 + 0.4, P.u1 - 0.4])
    for (const t of [P.t0 + 0.4, P.t1 - 0.4])
      o.push(_box(u - 0.2, u + 0.2, t - 0.2, t + 0.2, 4.4, "xpost"));
  for (const [u, t] of CUSTOMS_SCALES)
    o.push(_box(u - 0.3, u + 0.3, t - 1.45, t + 1.45, 3.1, "scale"));
  o.push(_box(-9.4, -8.4, 13, 25, 1.1, "counter"));
  for (const t of [12.6, 25.4])
    for (const u of [-10.6, -6.6])
      o.push(_box(u - 0.18, u + 0.18, t - 0.18, t + 0.18, 3.4, "cpost"));
  o.push(_box(4, 5, 9, 16, 2.0, "track"));
  o.push(_box(-13.8, -11.4, -27, -17, 1.6, "goods"));
  o.push(_box(5.5, 9.5, 17.5, 21.5, 1.5, "goods"));
  for (const e of [-1, 1]) o.push(_box(-13.9, -13.3, e * 8.6 - 0.3, e * 8.6 + 0.3, 3.4, "lamp"));
  const { clear: _c, ...fr } = plotFacilityFrame("kedai-malam", HW);
  void _c;
  return { id: "customs", name: "Pos Bea Cukai & Penimbangan Barang", ...fr, hw: HW, solids: o };
}
/** REVISI v79 — TAMAN KURMA & SUMUR UMUM (48 × 31 m) di kiri & kanan Gerbang Ishtar: area penyambutan hijau yang sejuk
 *  untuk pelancong beristirahat. Pagar tanaman rendah (bisa dilihat dari jalan prosesi), bukaan depan ke jalan lingkar
 *  luar & bukaan samping LANGSUNG ke koridor Gerbang Ishtar (e = sisi koridor), sumur batu berkatrol di tengah,
 *  saluran air & 3 kolam kecil (taman empat bagian), 18 pohon kurma, 2 paviliun teduh berbangku & bangku jalan. */
export const PALM_HW = 24;
export const PALM_WELL = { u: 0, t: 0, r: 1.7, h: 1.05 };
export const PALM_TREES: [number, number][] = [
  ...[-11, -5.5, 4].flatMap((u) => [-21, -15.5, 15.5, 21].map((t) => [u, t] as [number, number])),
  [13, -7],
  [13, 7],
  [-12.6, -8.4],
  [-12.6, 8.4],
  [8.2, -9.6],
  [8.2, 9.6],
];
/** 3 kolam kecil: ujung saluran air di belakang sumur & 2 kolam samping di antara bangku */
export const PALM_BASINS: [number, number][] = [
  [8.4, 0],
  [-8.4, -10.6],
  [-8.4, 10.6],
];
/** paviliun teduh (pusat u, t) */
export const PALM_GAZEBOS: [number, number][] = [
  [11.2, -17],
  [11.2, 17],
];
function palmFacility(id: "palmLeft" | "palmRight"): FacBase {
  const o: FacSolid[] = [];
  const HW = PALM_HW;
  // sisi yang menghadap koridor Gerbang Ishtar (a ≈ 0): taman kiri (+s) → −t, taman kanan (−s) → +t
  const e = id === "palmLeft" ? -1 : 1;
  _ring2(o, HW, [[0, 4.5]], [{ e, u: 0, w: 6 }], 1.0, "pwall", "ppost", 1.6);
  const W0 = PALM_WELL;
  _round(o, W0.u, W0.t, W0.r, W0.h, "well");
  for (const [u, t] of PALM_BASINS) o.push(_box(u - 1.2, u + 1.2, t - 1.2, t + 1.2, 0.5, "basin"));
  for (const [u, t] of PALM_TREES) o.push(_box(u - 0.35, u + 0.35, t - 0.35, t + 0.35, 6, "palm"));
  for (const [gu, gt] of PALM_GAZEBOS) {
    for (const du of [-2.2, 2.2])
      for (const dt of [-2.4, 2.4])
        o.push(_box(gu + du - 0.18, gu + du + 0.18, gt + dt - 0.18, gt + dt + 0.18, 3.4, "gpole"));
    for (const dt of [-1.4, 1.4])
      o.push(_box(gu - 1.4, gu + 1.4, gt + dt - 0.3, gt + dt + 0.3, 0.48, "bench"));
  }
  for (const sd of [-1, 1]) {
    o.push(_box(-10.2, -7.8, sd * 3.3 - 0.3, sd * 3.3 + 0.3, 0.48, "bench"));
    o.push(_box(3.2, 5.6, sd * 3.6 - 0.3, sd * 3.6 + 0.3, 0.48, "bench"));
  }
  const { clear: _c, ...fr } = plotFacilityFrame(
    id === "palmLeft" ? "pasar-timur" : "pasar-barat",
    HW,
  );
  void _c;
  return {
    id,
    name:
      id === "palmLeft"
        ? "Taman Kurma & Sumur Umum (Kiri Gerbang)"
        : "Taman Kurma & Sumur Umum (Kanan Gerbang)",
    ...fr,
    hw: HW,
    solids: o,
  };
}
/** REVISI v79 — PASAR TERBUKA: BAZAR & TENDA PEDAGANG (76 × 31 m) di kanan Gerbang Ishtar setelah Taman Kurma. Tanpa
 *  tembok (pasar terbuka ke jalan lingkar luar): 2 deret lapak beratap kain (12 lapak: kain, rempah, gerabah, buah &
 *  kurma, permadani, perhiasan logam) menghadap lorong, alun-alun kecil berair mancur di tengah, deret belakang 4 TENDA
 *  BESAR pedagang kafilah berpermadani, tiang penanda di tiap sudut. */
export const BAZAAR_HW = 38;
export const BAZAAR_ROWS = [-8, 2.5];
export const BAZAAR_COLS = [-33, -22, -11, 11, 22, 33];
export const BAZAAR_TENTS = [-28, -10, 10, 28];
export const BAZAAR_FOUNT = { u: -2.7, t: 0, r: 2.0, h: 0.8 };
function bazaarFacility(): FacBase {
  const o: FacSolid[] = [];
  for (const uR of BAZAAR_ROWS)
    for (const tC of BAZAAR_COLS) {
      o.push(_box(uR - 1.8, uR - 1.0, tC - 1.9, tC + 1.9, 0.95, "stall"));
      for (const du of [-2.0, 1.8])
        for (const dt of [-2.1, 2.1])
          o.push(
            _box(uR + du - 0.12, uR + du + 0.12, tC + dt - 0.12, tC + dt + 0.12, 2.9, "spole"),
          );
      o.push(_box(uR + 1.3, uR + 1.7, tC - 1.7, tC + 1.7, 1.8, "sshelf"));
    }
  for (const tC of BAZAAR_TENTS) {
    for (const du of [-2.9, 2.9])
      for (const dt of [-3.1, 3.1])
        o.push(
          _box(11.5 + du - 0.15, 11.5 + du + 0.15, tC + dt - 0.15, tC + dt + 0.15, 3.2, "tpole"),
        );
    o.push(_box(11.5 - 0.15, 11.5 + 0.15, tC - 0.15, tC + 0.15, 4.6, "tpole"));
  }
  const Fo = BAZAAR_FOUNT;
  _round(o, Fo.u, Fo.t, Fo.r, Fo.h, "fount");
  for (const u of [-15, 15])
    for (const t of [-BAZAAR_HW + 0.5, BAZAAR_HW - 0.5])
      o.push(_box(u - 0.3, u + 0.3, t - 0.3, t + 0.3, 3.0, "bpole"));
  // gapura kain penyambut di muka pasar (2 tiang berpanji, papan nama di atas lorong masuk)
  for (const e of [-1, 1]) o.push(_box(-15.3, -14.7, e * 5 - 0.3, e * 5 + 0.3, 4.6, "bpole"));
  const { clear: _c, ...fr } = plotFacilityFrame("kandang", BAZAAR_HW);
  void _c;
  return {
    id: "bazaar",
    name: "Pasar Terbuka — Bazar & Tenda Pedagang",
    ...fr,
    hw: BAZAAR_HW,
    solids: o,
  };
}
/** KAWASAN BENGKEL KERAJINAN (72 × 31 m): 3 bengkel bersekat tembok, masing-masing bergerbang & berpapan nama sendiri,
 *  disatukan lorong depan (u −15 … −9):
 *   · TEMBIKAR (t −36…−12): tungku bakar berkubah, gudang tanah liat, 3 roda putar, rak jemur gerabah, tumpukan guci
 *   · TENUN (t −12…12): balai tenun beratap ilalang (6 alat tenun tegak), 3 bak celup warna, jemuran kain berwarna
 *   · LOGAM (t 12…36): bengkel pandai berasap, 2 tungku tempa + landasan, bak celup, rak perkakas, tumpukan arang */
export const CRAFT_ZONES = [
  { id: "pottery", t: -24, name: "BENGKEL TEMBIKAR", sub: "gerabah · guci · tungku bakar" },
  { id: "weaving", t: 0, name: "BENGKEL TENUN", sub: "wol · linen · celup warna" },
  { id: "metal", t: 24, name: "BENGKEL PANDAI LOGAM", sub: "perunggu · tembaga · perkakas" },
] as const;
/** setengah lebar gerbang tiap bengkel (cukup lebar untuk rute warga melewati tiang gerbang) */
export const CRAFT_GATE_W = 4.6;
export const CRAFT_WHEELS: [number, number][] = [
  [-1.2, -31],
  [-1.2, -24.5],
  [-1.2, -18],
];
export const CRAFT_LOOMS: [number, number][] = [
  [0.4, -5.2],
  [0.4, 0],
  [0.4, 5.2],
  [6.2, -5.2],
  [6.2, 0],
  [6.2, 5.2],
];
export const CRAFT_FORGES: [number, number][] = [
  [4, 17.6],
  [4, 27.4],
];
function craftsFacility(): FacBase {
  const o: FacSolid[] = [];
  _ring(
    o,
    36,
    CRAFT_ZONES.map((z) => [z.t, CRAFT_GATE_W] as [number, number]),
    2.2,
    "kwall",
    "gpost",
  );
  for (const e of [-1, 1]) o.push(_box(-9, 15.1, e * 12 - 0.2, e * 12 + 0.2, 2.2, "kdiv"));
  // TEMBIKAR
  _round(o, 10.6, -30.4, 2.6, 4.6, "kiln");
  o.push(_box(7.2, 14.6, -22.4, -13, 4.2, "pshed"));
  for (const [u, t] of CRAFT_WHEELS)
    o.push(_box(u - 0.45, u + 0.45, t - 0.45, t + 0.45, 0.7, "wheel"));
  // rak jemur 2 bagian, celah lebar di depan gerbang (|t + 24| < 3.6) → jalan masuk ke roda putar & tungku
  o.push(
    _box(-6.6, -5.8, -34.4, -27.6, 1.9, "potrack"),
    _box(-6.6, -5.8, -20.4, -14.6, 1.9, "potrack"),
  );
  o.push(_box(2.6, 4.8, -35.2, -31.4, 1.3, "pots"));
  // TENUN: 6 tiang balai, alat tenun, bak celup, tiang jemuran
  for (const u of [-3, 3, 9.2])
    for (const e of [-1, 1])
      o.push(_box(u - 0.2, u + 0.2, e * 9.4 - 0.2, e * 9.4 + 0.2, 4.2, "wpost"));
  for (const [u, t] of CRAFT_LOOMS) o.push(_box(u - 0.3, u + 0.3, t - 1.15, t + 1.15, 2.3, "loom"));
  for (const t of [-8, -4.6, -1.2])
    o.push(_box(12.4 - 0.8, 12.4 + 0.8, t - 0.8, t + 0.8, 0.95, "vat"));
  for (const t of [3.4, 10.6]) o.push(_box(12.8, 13.2, t - 0.2, t + 0.2, 3.0, "lpost"));
  // LOGAM
  o.push(_box(7.4, 14.6, 21.6, 35.4, 4.6, "smithy"));
  for (const [u, t] of CRAFT_FORGES) {
    o.push(_box(u - 1.1, u + 1.1, t - 1.6, t + 1.6, 1.15, "forge"));
    o.push(_box(u - 3.9, u - 3.1, t - 0.45, t + 0.45, 0.85, "anvil"));
  }
  o.push(_box(-3.4, -2.2, 21.4, 23.8, 0.8, "quench"));
  o.push(_box(-6.4, -1, 34.6, 35.4, 2.3, "toolrack"));
  o.push(_box(9.8, 13.4, 13.4, 18.4, 1.2, "charcoal"));
  const { clear: _c, ...fr } = plotFacilityFrame("pandai-besi", 36);
  void _c;
  return { id: "crafts", name: "Kawasan Bengkel Kerajinan Uruk", ...fr, hw: 36, solids: o };
}

// ---------------------------------------------------------------- REVISI v78: KERETA KUDA PENGANTAR JATAH
/** Jalur kereta (lokal kota f, s), tertutup: mulai di petak muat lumbung → keluar gerbang lumbung → lajur LUAR jalan
 *  lingkar luar (r 228.6) → berhenti di depan gerbang tujuan (bongkar muatan) → putar balik → lajur DALAM (r 223.6)
 *  → masuk lagi ke halaman lumbung → putar balik di halaman. Lengkung dihaluskan (Chaikin) → belokan mulus. */
export interface CartRoute {
  id: string;
  to: string;
  /** titik jalur lokal (f, s) setelah dihaluskan */
  pts: [number, number][];
  /** panjang kumulatif tiap titik (m) */
  cum: number[];
  len: number;
  /** jarak tempuh titik bongkar di tujuan (m dari titik muat) */
  stop: number;
  /** muatan: 0 karung gandum/jelai, 1 bal wol, 2 guci bir & jatah */
  load: number;
}
export const CART_LANE = { out: 228.9, back: 224.7, stop: 232.9 };
export const CART_SPEED = 2.2;
/** lajur halaman lumbung (koordinat u fasilitas): petak muat di depan dermaga, lajur berangkat & lajur datang;
 *  t gerbang keluar / masuk (kereta berangkat & datang lewat sisi gerbang berbeda) */
export const CART_YARD = { park: -1.6, depart: -4.6, arrive: -9.4, gateOut: -2.6, gateIn: 2.6 };
/** petak muat (t) tiap kereta di sepanjang dermaga gudang */
export const CART_BAYS = [6.8, 16.6, 26.4];
/** satu putaran jadwal semua kereta (detik) — tiap kereta berangkat bergiliran (offset) → tak pernah bertabrakan */
export const CART_CYCLE = 300;
/** giliran berangkat tiap kereta dalam satu putaran (detik) — dipilih supaya jarak antar kereta selalu > 4 m */
export const CART_OFFSETS = [0, 276, 174];
let _carts: CartRoute[] | null = null;
function _chaikin(p: [number, number][], it: number, keep: Set<number>) {
  let pts = p.map((q, i) => ({ q, k: keep.has(i) }));
  for (let n = 0; n < it; n++) {
    const o: { q: [number, number]; k: boolean }[] = [];
    for (let i = 0; i < pts.length; i++) {
      const A = pts[i]!,
        B = pts[(i + 1) % pts.length]!;
      if (A.k) o.push(A);
      o.push({ q: [A.q[0] * 0.75 + B.q[0] * 0.25, A.q[1] * 0.75 + B.q[1] * 0.25], k: false });
      o.push({ q: [A.q[0] * 0.25 + B.q[0] * 0.75, A.q[1] * 0.25 + B.q[1] * 0.75], k: false });
    }
    pts = o;
  }
  return pts;
}
/** REVISI v80: rute kereta di Pos Bea Cukai (lihat CUSTOMS_CART) */
function customsVia(X: Facility) {
  const rc = (X.r0 + X.r1) / 2,
    O = CART_LANE.out,
    Bk = CART_LANE.back,
    CC = CUSTOMS_CART,
    RG = CUSTOMS_REAR_GATE;
  const ang = (u: number, t: number) => {
    const [f, s] = facPoint(X, u, t);
    return Math.atan2(s, f);
  };
  const ring = (r: number, a: number): [number, number] => [Math.cos(a) * r, Math.sin(a) * r];
  const L = (u: number, t: number) => facPoint(X, u, t);
  const S = CC.sideT,
    BU = CC.backU;
  return {
    aEnter: ang(O - rc, S + 13),
    pts(raw: [number, number][], keep: Set<number>) {
      // keluar lajur O → menyusuri sisi +t di luar tembok → belakang → masuk gerbang belakang
      raw.push(ring(O + 1.2, ang(O - rc, S + 8.5)));
      raw.push(L(-19.4, S + 4.6));
      raw.push(L(-16.6, S + 1.4));
      raw.push(L(-12, S));
      for (let u = -6; u <= BU - 6; u += 6) raw.push(L(u, S));
      raw.push(L(BU - 2.4, S - 0.3));
      raw.push(L(BU - 0.3, S - 2.6));
      raw.push(L(BU, S - 6));
      for (let t = S - 12; t > RG.t + 6; t -= 6) raw.push(L(BU, t));
      raw.push(L(BU, RG.t + 4.4));
      raw.push(L(BU - 0.4, RG.t + 2.2));
      raw.push(L(BU - 1.5, RG.t + 0.8));
      raw.push(L(15.3, RG.t + 0.3));
      raw.push(L(12.4, RG.t));
      raw.push(L(9.2, RG.t - 0.4));
      raw.push(L(6.2, (RG.t + CC.stopT) / 2 - 0.4));
      raw.push(L(3.4, CC.stopT));
      // berhenti bongkar di samping peron timbang
      raw.push(L(CC.stopU, CC.stopT));
      keep.add(raw.length - 1);
      raw.push(L(-5.2, CC.stopT));
      raw.push(L(-8.6, CC.stopT + 0.7));
      raw.push(L(-11.2, CC.stopT + 2.8));
      raw.push(L(-13.2, -2.2));
      // gerbang depan (bukaan t −5.5…5.5) → bahu jalan → belok ke lajur pulang Bk (arah +t, menuju lumbung)
      raw.push(L(-15.3, -1.4));
      raw.push(L(-17.8, -0.6));
      raw.push(L(-20.6, 1.0));
      raw.push(L(-23.2, 3.6));
      raw.push(ring((O + Bk) / 2, ang((O + Bk) / 2 - rc, 7.2)));
      raw.push(ring(Bk, ang(Bk - rc, 11.5)));
      return ang(Bk - rc, 11.5);
    },
  };
}
export function cartRoutes(): CartRoute[] {
  if (_carts) return _carts;
  const G = facilities().find((F) => F.id === "granary")!;
  const ring = (r: number, a: number): [number, number] => [Math.cos(a) * r, Math.sin(a) * r];
  const gA = G.a;
  /** destinasi: sudut berhenti di jalan lingkar & arah tempuh dari lumbung */
  /** REVISI v80: `via` = rute khusus di tujuan (mis. Pos Bea Cukai: masuk gerbang belakang, keluar gerbang depan).
   *  Mengisi titik dari jalan lingkar O ke titik henti → lajur pulang Bk; mengembalikan sudut bergabung ke lajur Bk. */
  type Via = { aEnter: number; pts: (raw: [number, number][], keep: Set<number>) => number };
  const dest = (
    id: string,
    to: string,
    aStop: number,
    load: number,
    bay: number,
    via?: Via,
  ): CartRoute => {
    const dir = Math.sign(aStop - gA);
    const O = CART_LANE.out,
      Bk = CART_LANE.back;
    const dU = 5.2 / O; // panjang belokan putar balik (sudut)
    const Y = CART_YARD;
    const raw: [number, number][] = [];
    const keep = new Set<number>();
    // 0 = PETAK MUAT sendiri tiap kereta: sejajar dermaga gudang (menghadap −t), tak menghalangi kereta lain
    raw.push(facPoint(G, Y.park, bay));
    keep.add(0);
    raw.push(facPoint(G, Y.park, bay - 2.4));
    raw.push(facPoint(G, (Y.park + Y.depart) / 2, bay - 4.6));
    raw.push(facPoint(G, Y.depart, bay - 7));
    raw.push(facPoint(G, Y.depart, Y.gateOut + 2.6));
    raw.push(facPoint(G, Y.depart - 2.6, Y.gateOut));
    raw.push(facPoint(G, -13.5, Y.gateOut));
    raw.push(facPoint(G, -17.2, Y.gateOut));
    const [gf, gs] = facPoint(G, -17.2, Y.gateOut);
    const aG = Math.atan2(gs, gf);
    raw.push(ring(O, aG + dir * 0.006));
    raw.push(ring(O, aG + dir * 0.03));
    const aIn = via ? via.aEnter : aStop - dir * dU * 1.4;
    const n = Math.max(2, Math.ceil((Math.abs(aIn - aG) * O) / 6));
    for (let k = 1; k <= n; k++)
      raw.push(ring(O, aG + dir * 0.03 + ((aIn - aG - dir * 0.03) * k) / n));
    let aBk = aStop;
    if (via) aBk = via.pts(raw, keep);
    else {
      // menepi ke BAHU JALAN di depan gerbang tujuan (r 232.8, di luar lajur) → kereta lain tetap bisa lewat saat bongkar
      raw.push(ring(CART_LANE.stop, aStop - dir * dU * 0.5));
      raw.push(ring(CART_LANE.stop, aStop));
      keep.add(raw.length - 1);
      raw.push(ring(CART_LANE.stop, aStop + dir * dU * 0.7));
      raw.push(ring(O, aStop + dir * dU * 1.5));
      raw.push(ring((O + Bk) / 2, aStop + dir * dU * 1.75));
      raw.push(ring(Bk, aStop + dir * dU * 1.3));
      raw.push(ring(Bk, aStop));
    }
    const iStop = 0;
    const [hf, hs] = facPoint(G, -17.2, Y.gateIn);
    const aH = Math.atan2(hs, hf);
    const m = Math.max(2, Math.ceil((Math.abs(aH - aBk) * Bk) / 6));
    for (let k = 1; k <= m; k++) raw.push(ring(Bk, aBk + ((aH + dir * 0.03 - aBk) * k) / m));
    raw.push(ring(Bk, aH + dir * 0.006));
    raw.push(facPoint(G, -17.2, Y.gateIn));
    raw.push(facPoint(G, -13.5, Y.gateIn));
    raw.push(facPoint(G, Y.arrive - 2.6, Y.gateIn));
    raw.push(facPoint(G, Y.arrive, Y.gateIn + 2.6));
    // lajur datang (u −8) menyusuri halaman ke ujung petak muat, lalu putar balik masuk petak (menghadap −t)
    raw.push(facPoint(G, Y.arrive, bay + 1.6));
    raw.push(facPoint(G, Y.arrive + 1.0, bay + 4.4));
    raw.push(facPoint(G, Y.arrive + 3.0, bay + 5.6));
    raw.push(facPoint(G, Y.park - 1.6, bay + 4.6));
    raw.push(facPoint(G, Y.park, bay + 2.2));
    const sm = _chaikin(raw, 3, keep);
    const pts = sm.map((p) => p.q);
    void iStop;
    let iS = 0;
    for (let i = 0; i < sm.length; i++) if (sm[i]!.k && i > 0) iS = i;
    const cum = [0];
    for (let i = 1; i < pts.length; i++)
      cum.push(cum[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]));
    const len =
      cum[pts.length - 1]! +
      Math.hypot(pts[0]![0] - pts[pts.length - 1]![0], pts[0]![1] - pts[pts.length - 1]![1]);
    void iStop;
    return { id, to, pts, cum, len, stop: cum[iS]!, load };
  };
  const T = facilities().find((F) => F.id === "tavern")!,
    C = facilities().find((F) => F.id === "crafts")!,
    X = facilities().find((F) => F.id === "customs")!;
  const aOf = (F: Facility) => {
    const [f, s] = facPoint(F, -17.2, 0);
    return Math.atan2(s, f);
  };
  return (_carts = [
    dest("cart-kedai", "Kedai Bir Ninkasi", aOf(T) + 0.02, 2, CART_BAYS[0]!),
    dest("cart-bengkel", "Kawasan Bengkel Kerajinan", aOf(C) - 0.03, 1, CART_BAYS[1]!),
    // REVISI v79: kereta ke-3 menjemput barang dagangan yang sudah ditimbang & dipajaki di Pos Bea Cukai
    //  (dulu ke Pasar Gerbang — kavling itu kini Taman Kurma penyambutan)
    //  REVISI v80: kereta cukai MASUK dari GERBANG BELAKANG (memutar sisi +t di luar tembok), berhenti bongkar di samping
    //  peron timbang, lalu KELUAR lewat GERBANG DEPAN dan pulang di lajur Bk.
    dest(
      "cart-cukai",
      "Pos Bea Cukai & Penimbangan Barang",
      aOf(X) + 0.01,
      0,
      CART_BAYS[2]!,
      customsVia(X),
    ),
  ]);
}
/** waktu tempuh satu ruas jarak S dengan percepatan 0.9 m/s² sampai CART_SPEED (trapesium) */
const CART_ACC = 0.9;
export function cartLegTime(S: number) {
  const v = CART_SPEED,
    da = (v * v) / (2 * CART_ACC);
  return S >= 2 * da ? S / v + v / CART_ACC : 2 * Math.sqrt(S / CART_ACC);
}
function _legD(S: number, tau: number) {
  const v = CART_SPEED,
    a = CART_ACC,
    dur = cartLegTime(S);
  if (tau <= 0) return 0;
  if (tau >= dur) return S;
  const ta = Math.min(v / a, dur / 2);
  if (tau < ta) return 0.5 * a * tau * tau;
  if (tau > dur - ta) return S - 0.5 * a * (dur - tau) ** 2;
  return 0.5 * a * ta * ta + v * (tau - ta);
}
/** jeda bongkar di tujuan (detik) */
export const CART_UNLOAD = 22;
/** posisi jalur kereta i pada waktu t (detik): jarak tempuh d di jalur & sedang berhenti? */
export function cartState(
  i: number,
  t: number,
): { d: number; moving: boolean; phase: "load" | "out" | "unload" | "back" } {
  const R = cartRoutes()[i]!;
  const cyc = (((t + CART_OFFSETS[i]!) % CART_CYCLE) + CART_CYCLE) % CART_CYCLE;
  const tOut = cartLegTime(R.stop),
    tBack = cartLegTime(R.len - R.stop);
  const load = CART_CYCLE - tOut - CART_UNLOAD - tBack;
  if (cyc < load) return { d: 0, moving: false, phase: "load" };
  let c = cyc - load;
  if (c < tOut) return { d: _legD(R.stop, c), moving: true, phase: "out" };
  c -= tOut;
  if (c < CART_UNLOAD) return { d: R.stop, moving: false, phase: "unload" };
  c -= CART_UNLOAD;
  return { d: R.stop + _legD(R.len - R.stop, c), moving: true, phase: "back" };
}
/** titik lokal (f, s) & arah (df, ds) jalur kereta pada jarak d */
export function cartPoint(R: CartRoute, d: number, out: [number, number, number, number]) {
  const L = R.len;
  d = ((d % L) + L) % L;
  let lo = 0,
    hi = R.pts.length - 1;
  if (d >= R.cum[hi]!) lo = hi;
  else
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (R.cum[m]! <= d) lo = m;
      else hi = m;
    }
  const A = R.pts[lo]!,
    B = R.pts[(lo + 1) % R.pts.length]!;
  const seg = (lo + 1 < R.pts.length ? R.cum[lo + 1]! : L) - R.cum[lo]!;
  const k = seg > 1e-6 ? (d - R.cum[lo]!) / seg : 0;
  out[0] = A[0] + (B[0] - A[0]) * k;
  out[1] = A[1] + (B[1] - A[1]) * k;
  const dl = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1;
  out[2] = (B[0] - A[0]) / dl;
  out[3] = (B[1] - A[1]) / dl;
  return out;
}

let _fac: Facility[] | null = null;
/** RUMAH SAKIT (tabib Rukkhadevata) & BARAK MILITER (Arthur, Heracles, Il Capitano) — REVISI v72: keduanya di DALAM tembok,
 *  di belakang istana (sisi kiri & kanan jalan radial belakang), menggantikan beberapa rumah warga */
/** REVISI v81 — HALAMAN FASILITAS DIPERLUAS MENGISI KAVLING. Dulu semua kompleks 31 m dalam (r 236–267) padahal kavling
 *  r 234–278 → jalur belakang 8 m & tepi samping 6–7 m (rumah sakit, barak, bea cukai) terbuang. Kini pagar belakang
 *  digeser ke u = FAC_UB (r ≈ 273, lorong 5 m di depan tembok kota tetap bebas) & pagar samping ke tepi kavling yang aman (tak menyentuh jalan
 *  radial). Gedung & isi lama TIDAK digeser (ruang dalam, pintu & rute tetap); lahan baru diisi halaman HD (urukAnnex). */
// 21.5 (r ≈ 273): sisa lorong ±5 m di depan tembok kota tetap bebas untuk tangga/obor menara & rute warga (Ghost)
export const FAC_UB = 21.5;
export const FAC_GROW: Record<FacilityId, { hwx: number; walls: string[]; edge: string[]; ub?: number }> = {
  hospital: { hwx: 37.2, walls: ["cwall"], edge: ["herb"] },
  barracks: { hwx: 37.2, walls: ["fence"], edge: ["tower", "barrel", "crate", "shield"] },
  granary: { hwx: 37.8, walls: ["gwall"], edge: [] },
  tavern: { hwx: 37.5, walls: ["twall"], edge: [] },
  crafts: { hwx: 37.2, walls: ["kwall", "kdiv"], edge: [] },
  // bea cukai TIDAK diperluas: sisi kanan & belakangnya sudah terpakai lintasan kereta cukai (CUSTOMS_CART)
  customs: { hwx: 0, walls: ["xwall"], edge: [], ub: FAC_HALF_U },
  palmLeft: { hwx: 24, walls: ["pwall"], edge: [] },
  palmRight: { hwx: 24, walls: ["pwall"], edge: [] },
  bazaar: { hwx: 38, walls: [], edge: ["bpole"] },
} as Record<FacilityId, { hwx: number; walls: string[]; edge: string[]; ub?: number }>;
function _setU(b: FacSolid, u0: number, u1: number) {
  b.u = (u0 + u1) / 2;
  b.hu = (u1 - u0) / 2;
}
function _setT(b: FacSolid, t0: number, t1: number) {
  b.t = (t0 + t1) / 2;
  b.ht = (t1 - t0) / 2;
}
/** pagar belakang → u FAC_UB, pagar samping → ±hwx (ujung belakang ikut memanjang), ujung pagar depan memanjang ke
 *  pagar samping baru; benda kecil yang MENEMPEL pagar samping/belakang (menara jaga, tong, peti, tiang sudut) ikut. */
function _grow(F0: Omit<Facility, "ub" | "hwx">): Facility {
  const F = F0 as Facility;
  const G = FAC_GROW[F.id];
  const hw = F.hw,
    hwx = Math.max(hw, G.hwx),
    ub = G.ub ?? FAC_UB,
    dT = hwx - hw,
    dU = ub - FAC_HALF_U;
  const isWall = (b: FacSolid) => G.walls.includes(b.kind);
  for (const b of F.solids) {
    const u0 = b.u - b.hu,
      u1 = b.u + b.hu,
      t0 = b.t - b.ht,
      t1 = b.t + b.ht;
    if (isWall(b)) {
      if (b.hu < 0.45 && u0 > 14.6) {
        // pagar belakang
        _setU(b, ub - 0.4, ub);
        _setT(b, t0 <= -hw + 0.05 ? -hwx : t0, t1 >= hw - 0.05 ? hwx : t1);
      } else if (b.hu < 0.45 && u1 < -14.6) {
        // pagar depan: segmen ujung memanjang ke pagar samping baru
        _setT(b, t0 <= -hw + 0.05 ? -hwx : t0, t1 >= hw - 0.05 ? hwx : t1);
      } else if (b.ht < 0.45 && Math.abs(Math.abs(b.t) - (hw - 0.2)) < 0.35) {
        // pagar samping
        if (b.t > 0) _setT(b, hwx - 0.4, hwx);
        else _setT(b, -hwx, -hwx + 0.4);
        if (u1 >= 14.6) _setU(b, u0, ub - 0.4);
      } else if (b.ht < 0.45 && u1 >= 14.6) {
        // sekat dalam (bengkel) memanjang ke pagar belakang
        _setU(b, u0, ub - 0.4);
      }
    } else if (G.edge.includes(b.kind)) {
      if (Math.abs(b.t) + b.ht > hw - 3) b.t += Math.sign(b.t) * dT;
      if (b.kind === "bpole" && b.u > 14) b.u += dU;
    } else if ((b.kind === "post" || b.kind === "ppost" || b.kind === "gpost" || b.kind === "tpost") && b.hu < 0.7) {
      // tiang pagar samping (gerbang samping taman/bea cukai) ikut pagar samping
      if (Math.abs(Math.abs(b.t) - (hw - 0.2)) < 0.8 && dT > 0) b.t += Math.sign(b.t) * dT;
    }
  }
  F.ub = ub;
  F.hwx = hwx;
  for (const q of annexLayout(F)) if (q.solid) F.solids.push(_box(q.u - q.hu, q.u + q.hu, q.t - q.ht, q.t + q.ht, q.h, q.kind));
  return F;
}
/** REVISI v81 — ISI LAHAN PERLUASAN (jalur belakang u 15.5…FAC_UB & tepi samping |t| hw…hwx). Satu tata letak dipakai
 *  gambar (scene/urukAnnex.ts) & tabrakan (benda padat ikut F.solids). */
export interface AnnexItem {
  kind: string;
  u: number;
  t: number;
  hu: number;
  ht: number;
  h: number;
  solid: boolean;
  v: number;
}
const _annex = new Map<string, AnnexItem[]>();
export function annexLayout(F: Facility): AnnexItem[] {
  const hit = _annex.get(F.id);
  if (hit) return hit;
  const o: AnnexItem[] = [];
  const it = (kind: string, u: number, t: number, hu: number, ht: number, h: number, solid = true, v = 0) =>
    o.push({ kind, u, t, hu, ht, h, solid, v });
  const hw = F.hw,
    hx = F.hwx - 0.4,
    U0 = FAC_HALF_U + 0.4,
    U1 = F.ub - 0.4,
    UC = (U0 + U1) / 2;
  // titik t sepanjang jalur belakang (menjauhi celah tengah lorong |t| < gap)
  const row = (step: number, gap: number, edge = 3) => {
    const out: number[] = [];
    for (let t = -hx + edge; t <= hx - edge + 0.01; t += step) if (Math.abs(t) >= gap) out.push(t);
    return out;
  };
  const sides = F.hwx - F.hw > 3;
  // tanpa lahan belakang baru (mis. bea cukai) → tak ada isi tambahan
  if (U1 - U0 < 3 && !sides) {
    _annex.set(F.id, o);
    return o;
  }
  const sideT = (sd: number) => sd * (hw + (F.hwx - hw) / 2);
  switch (F.id) {
    case "hospital": {
      // TAMAN PEMULIHAN: bedeng herbal obat bersekat jalan setapak, pohon kurma peneduh & bangku pasien
      let k = 0;
      for (const t of row(6.4, 3.2, 3.4)) {
        it("axbed", UC - 1.5, t, 1.1, 2.2, 0.42, false, k++);
        if (k % 2) it("axpalm", U1 - 1.2, t + 3.2, 0.35, 0.35, 6, true, k);
      }
      for (const t of [-8, 8]) it("axbench", UC + 1.6, t, 0.3, 1.2, 0.48);
      it("axpergola", UC, 0, Math.min(3.0, (U1 - U0) / 2 - 0.2), 3.2, 3.0, false);
      if (sides)
        for (const sd of [-1, 1]) {
          const tc = sideT(sd);
          for (let u = -11; u <= 19; u += 6) it("axbed", u, tc, 2.0, 1.4, 0.42, false, u + sd * 7);
          for (const u of [-13, 2, 16]) it("axpalm", u + 3, tc + sd * 2.4, 0.35, 0.35, 6, true, u + 40);
          it("axjar", 9, tc - sd * 1.6, 0.5, 0.5, 1.0, true);
        }
      break;
    }
    case "barracks": {
      // LAPANGAN PANAH: sasaran jerami menghadap halaman, tumpukan jerami & rak tombak tambahan
      for (const t of row(7, 4, 4)) it("axtarget", U1 - 0.8, t, 0.25, 0.8, 2.2);
      for (const t of [-34, -18, 18, 34]) it("axhay", U0 + 1.2, t, 0.9, 1.2, 1.2);
      it("axrack", U0 + 1.0, 0, 0.4, 1.6, 2.1);
      if (sides)
        for (const sd of [-1, 1]) {
          const tc = sideT(sd);
          for (const u of [-0.5, 9.5, 15]) it("axtent", u, tc, 2.2, 2.4, 2.6, true, u);
          it("axrack", 20, tc, 0.4, 1.6, 2.1);
        }
      break;
    }
    case "granary":
      for (const t of row(7.5, 4.5, 4)) it("axsacks", UC, t, 1.4, 1.8, 1.3, true, t);
      for (const t of [-20, 20]) it("axhay", UC, t, 0.9, 1.2, 1.2);
      break;
    case "tavern": {
      // TAMAN BIR berpergola anggur di belakang aula: meja panjang, bangku, tong bir & lentera
      for (const t of row(8, 5, 5)) it("axtable", UC, t, 0.6, 1.6, 0.8, true, t);
      for (const t of [-34, 34]) it("axbarrel", UC, t, 0.6, 0.6, 1.1);
      it("axvine", UC, 0, Math.min(3.4, (U1 - U0) / 2 - 0.2), hx - 2, 3.2, false);
      break;
    }
    case "crafts":
      for (const z of [-24, 0, 24]) {
        if (z === -24) for (const dt of [-6, 0, 6]) it("axclay", UC, z + dt, 1.2, 1.2, 0.9, true, dt);
        if (z === 0) for (const dt of [-5, 5]) it("axline", UC, z + dt, 0.2, 3.4, 2.6, true, dt);
        if (z === 24) for (const dt of [-6, 0, 6]) it("axlog", UC, z + dt, 1.0, 1.6, 1.0, true, dt);
      }
      break;
    case "customs": {
      // HALAMAN BARANG KAFILAH: peti bersegel, karung & bal kain menunggu pemeriksaan
      for (const t of row(5.5, 4, 3)) it(Math.round(t) % 2 ? "axcrate" : "axsacks", UC, t, 1.2, 1.4, 1.2, true, t);
      if (sides)
        for (const sd of [-1, 1]) for (const u of [-6, 6, 18]) it("axcrate", u, sideT(sd), 1.2, 1.4, 1.2, true, u + sd);
      break;
    }
    case "palmLeft":
    case "palmRight":
      // KEBUN KURMA belakang: deret kurma, kolam teratai kecil berair & bedeng bunga
      for (const t of row(6, 0.1, 2.5)) it("axpalm", U1 - 1.4, t, 0.35, 0.35, 6.5, true, t);
      it("axpool", UC - 0.6, 0, 1.8, 4.2, 0.45, true);
      for (const t of [-13, 13]) it("axbed", UC - 0.6, t, 1.2, 3.0, 0.42, false, t);
      break;
    case "bazaar":
      // LAPAK PERMADANI & TEMBIKAR di deret belakang (permadani digelar, gulungan & tumpukan guci)
      for (const t of row(9.5, 3, 4)) {
        it("axrug", UC - 0.4, t, 2.4, 1.6, 0.04, false, t);
        it("axcrate", U1 - 0.9, t, 0.6, 0.8, 0.9, true, t);
      }
      break;
  }
  _annex.set(F.id, o);
  return o;
}
/** REVISI v81: lantai halaman menutup seluruh kompleks yang sudah diperluas (pusat u, lebar t, dalam u) */
export const yardU = (F: Facility) => (F.ub - FAC_HALF_U) / 2;
export const yardW = (F: Facility) => F.hwx * 2 + 0.4;
export const yardD = (F: Facility) => F.ub + FAC_HALF_U + 0.3;
/** REVISI v81: tanah kota DITURUNKAN di bawah halaman fasilitas & jalan masuknya — dulu lempeng tanah kota (CY+0.05)
 *  menimbun lantai halaman (CY+0.02…0.045) → paving & tanah halaman tak terlihat / berkedip (glitch tanah masuk). */
export function facGroundCut(f: number, s: number, pad = 0.6): boolean {
  const rr = f * f + s * s,
    lo = FAC_FRONT_R - 9,
    hi = FAC_FRONT_R + FAC_HALF_U + FAC_UB + 2;
  if (rr < lo * lo || rr > hi * hi) return false;
  for (const F of facilities()) {
    const c = Math.cos(F.a),
      sn = Math.sin(F.a),
      rc = (F.r0 + F.r1) / 2;
    const u = f * c + s * sn - rc,
      t = -f * sn + s * c;
    if (u >= -FAC_HALF_U - 6.9 - pad && u <= F.ub + pad && Math.abs(t) <= F.hwx + pad) return true;
  }
  return false;
}
export function facilities(): Facility[] {
  if (_fac) return _fac;
  // REVISI v73 — RUMAH SAKIT DIROMBAK & DIPERBESAR (31 × 60 m, sabuk rumah luar r 187.5–218.5 → rumah warga dikorbankan),
  //  pintu gerbang menghadap JALAN MELINGKAR (jalur strategis, dekat jalan radial belakang). Kerangka lokal: u radial
  //  (−u = depan / jalan melingkar), t menyamping. Pagar tembok halaman, gedung batu kapur 23 × 54 m:
  //   · RUANG DEPAN ADMINISTRASI (u −8…1, |t|<8.8): meja pendaftaran, rak catatan, bangku tunggu
  //   · RUANG OBAT (u 1…14, |t|<8.8): rak guci obat di dinding belakang + meja racik
  //   · BANGSAL RAWAT INAP (t −26.5…−9): 13 ranjang pasien, meja jaga perawat & lemari obat
  //   · 2 RUANG KONSULTASI (t 9…26.5): meja dokter, kursi pasien, ranjang periksa & lemari — hanya dokter & pasien
  const hs: FacSolid[] = [];
  // pagar tembok halaman (gerbang depan |t| < 4)
  // REVISI v75: pagar depan kini punya 2 gerbang — gerbang utama (|t| < 4) & GERBANG IGD (t −24.7…−17.3) langsung ke
  //  serambi Gawat Darurat yang TERBUKA di luar gedung (cepat dicapai & terlihat dari jalan melingkar)
  hs.push(
    _box(-15.5, -15.1, -30, -25.5, 2.4, "cwall"),
    _box(-15.5, -15.1, -16.5, -4, 2.4, "cwall"),
    _box(-15.5, -15.1, 4, 30, 2.4, "cwall"),
  );
  for (const [t0, t1] of [
    [-25.5, -24.7],
    [-17.3, -16.5],
  ] as const)
    hs.push(_box(-15.7, -14.9, t0, t1, 3.4, "post"));
  hs.push(_box(15.1, 15.5, -30, 30, 2.4, "cwall"));
  hs.push(_box(-15.1, 15.1, -30, -29.6, 2.4, "cwall"), _box(-15.1, 15.1, 29.6, 30, 2.4, "cwall"));
  for (const sd of [-1, 1])
    hs.push(_box(-15.7, -14.9, sd > 0 ? 4 : -4.8, sd > 0 ? 4.8 : -4, 3.4, "post"));
  // REVISI v74 — GEDUNG RUMAH SAKIT kini BANGUNAN TERTUTUP beratap tinggi (masuk lewat pintu depan → ruang dalam HOSP_ROOM,
  //  seperti rumah pribadi & balai istana). Dari luar = satu badan bangunan padat (atap tidak lagi bolong/tembus pandang).
  hs.push(_box(-8.5, 14.5, -15, 27, 8.6, "hosp"));
  // REVISI v76 — IGD TERBUKA BETULAN (bisa langsung dimasuki tanpa loading); hanya ruang RAWAT INAP di belakang
  //  pintu dalam serambi yang memakai layar loading transisi.
  hs.push(_box(1, 14.5, -27, -15, 6.4, "erback"));
  // pagar depan rendah di kiri-kanan bukaan masuk lebar (t −22.6…−19.4 bebas dilangkahi)
  hs.push(_box(-6.0, -5.6, -26.6, -22.6, 1.15, "errail"));
  hs.push(_box(-6.0, -5.6, -19.4, -15, 1.15, "errail"));
  // 3 ranjang IGD padat (ruang di antara & depan ranjang bebas berjalan)
  hs.push(_box(-1.6, 0.85, -25.8, -24.6, 1.0, "erbed"));
  hs.push(_box(-1.6, 0.85, -17.4, -16.2, 1.0, "erbed"));
  hs.push(_box(-4.2, -3.0, -18.2, -17.0, 0.9, "erbed"));
  // REVISI v77: dinding samping serambi IGD kini utuh (u −8.5 … 1) — dulu hanya sepotong di depan, sisanya bolong
  //  sehingga dado hijau & rak obat tampak menempel di udara
  hs.push(_box(-8.5, 1, -27, -26.6, 6.4, "erwall"));
  for (const t of [-24, -18]) hs.push(_box(-8.75, -8.05, t - 0.35, t + 0.35, 6.4, "erpillar"));
  // serambi pintu depan: 2 tiang lazuardi (pintu di t = 0, lebar bebas |t| < 3.2)
  for (const e of [-1, 1])
    hs.push(_box(-10.5, -9.6, e > 0 ? 3.2 : -4.1, e > 0 ? 4.1 : -3.2, 5.2, "pillar"));
  // halaman depan: bedeng herbal (bisa dilangkahi) & sumur
  for (const [t0, t1] of [
    [-12.5, -7],
    [12, 18],
    [20, 26],
  ] as const)
    hs.push(_box(-13.6, -10.2, t0, t1, 0.38, "herb"));
  hs.push(_box(-12.6, -11, 6.6, 8.2, 1.0, "well"));
  // REVISI v73 — BARAK MILITER HD: pagar kayu runcing keliling (membatasi keramaian warga, gerbang depan |t| < 4.5),
  //  2 menara jaga, asrama prajurit, rumah komandan, gudang senjata, lumbung, tenda, rak tombak, palung air,
  //  boneka jerami, sasaran panah & tiang panji.
  const bs: FacSolid[] = [];
  bs.push(_box(-15.5, -15.1, -30, -4.5, 2.6, "fence"), _box(-15.5, -15.1, 4.5, 30, 2.6, "fence"));
  bs.push(_box(15.1, 15.5, -30, 30, 2.6, "fence"));
  bs.push(_box(-15.1, 15.1, -30, -29.6, 2.6, "fence"), _box(-15.1, 15.1, 29.6, 30, 2.6, "fence"));
  for (const sd of [-1, 1])
    bs.push(_box(-15.9, -14.7, sd > 0 ? 4.5 : -5.7, sd > 0 ? 5.7 : -4.5, 4.4, "post"));
  for (const sd of [-1, 1])
    bs.push(_box(-15, -12.6, sd > 0 ? 27 : -29.4, sd > 0 ? 29.4 : -27, 7, "tower"));
  bs.push(_box(8, 14.6, -28.6, -8, 4.6, "hall"));
  bs.push(_box(8.4, 14.6, -1, 9, 4.2, "hut"));
  bs.push(_box(8.4, 14.6, 12, 20, 4.0, "armory"));
  bs.push(_box(8.4, 14.6, 22, 28.6, 3.6, "store"));
  bs.push(_box(10.2, 11.2, -6, -3, 0.9, "trough"));
  for (const t of [-23.8, -17.2, -10.6]) bs.push(_box(-13.6, -8.6, t - 2.2, t + 2.2, 2.6, "tent"));
  for (const t of [-26.8, -5.4]) bs.push(_box(6.6, 7.4, t - 1.6, t + 1.6, 2.1, "rack"));
  for (let k = 0; k < 5; k++) bs.push(_box(-5.4, -4.6, k * 4 - 0.4, k * 4 + 0.4, 1.9, "dummy"));
  for (const t of [10, 16, 22]) bs.push(_box(-14.3, -13.8, t - 0.8, t + 0.8, 2.2, "target"));
  // REVISI v74 — BARAK HD: tong air & gandum, peti perbekalan, rak perisai di sepanjang pagar samping (padat)
  for (const sd of [-1, 1]) {
    const t0 = sd > 0 ? 27.4 : -29.2,
      t1 = sd > 0 ? 29.2 : -27.4;
    bs.push(_box(-6, -3.6, t0, t1, 1.05, "barrel"));
    bs.push(_box(-11.2, -8.6, t0, t1, 1.25, "crate"));
    bs.push(_box(2.6, 5.8, sd > 0 ? 28.6 : -29.4, sd > 0 ? 29.4 : -28.6, 2.1, "shield"));
  }
  for (const sd of [-1, 1])
    bs.push(_box(-14.4, -13.8, sd * 7.2 - 0.3, sd * 7.2 + 0.3, 7, "banner"));
  const { clear: _c0, ...hosF } = plotFacilityFrame("cadangan-barat", 30),
    { clear: _c1, ...barF } = plotFacilityFrame("cadangan-belakang", 30);
  void _c0;
  void _c1;
  _fac = (<FacBase[]>[
    {
      id: "hospital",
      name: "Rumah Sakit Uruk",
      // REVISI v72: dipindah ke dalam tembok, belakang istana · REVISI v73: diperbesar di sabuk rumah luar r 187.5–218.5
      // REVISI v77: PINDAH KE KAVLING CADANGAN BARAT (lapis 3, sisi tenang −s, dekat gerbang samping kiri) — gerbang &
      //  serambi IGD menghadap JALAN LINGKAR LUAR (r 222–230) → mudah dijangkau warga dari seluruh kota; bekas lahannya
      //  di sabuk rumah kembali jadi deret rumah warga.
      ...hosF,
      hw: 30,
      solids: hs,
    },
    {
      id: "barracks",
      name: "Barak Militer Uruk",
      // REVISI v72/v73: dulu di sabuk rumah luar belakang istana (r 187.5–218.5)
      // REVISI v77: PINDAH KE KAVLING CADANGAN BELAKANG TIMUR (lapis 3) — menempel GERBANG BELAKANG 3π/4 & tembok kota
      //  (pertahanan: regu cepat keluar-masuk tembok), gerbang barak menghadap jalan lingkar luar.
      ...barF,
      hw: 30,
      solids: bs,
    },
    // REVISI v78 — fasilitas baru (urutan: RS & Barak tetap indeks 0 & 1)
    granaryFacility(),
    tavernFacility(),
    craftsFacility(),
    // REVISI v79 — tata gerbang utama: bea cukai, 2 taman kurma, pasar terbuka
    customsFacility(),
    palmFacility("palmLeft"),
    palmFacility("palmRight"),
    bazaarFacility(),
  ]).map(_grow);
  return _fac;
}
/** titik lokal kota (f, s) dari koordinat fasilitas (u, t) */
export function facPoint(F: Facility, u: number, t: number): [number, number] {
  const c = Math.cos(F.a),
    sn = Math.sin(F.a),
    rc = (F.r0 + F.r1) / 2;
  return [c * (rc + u) - sn * t, sn * (rc + u) + c * t];
}
/** fasilitas yang memuat titik lokal (f, s) (pad = tepi tambahan) */
export function facilityAt(f: number, s: number, pad = 0): Facility | null {
  // REVISI v78 (KELANCARAN): semua fasilitas di kavling lapis 3 (r 234–278) → titik jauh dari sabuk itu langsung null
  //  (fungsi ini dipanggil ribuan kali: tata rumah, lantai, ladang, prajurit berbaris) tanpa memutar 5 fasilitas
  const rr = f * f + s * s,
    lo = FAC_FRONT_R - 6 - pad,
    hi = FAC_FRONT_R + FAC_HALF_U + FAC_UB + 20 + pad;
  if (rr < lo * lo || rr > hi * hi) return null;
  for (const F of facilities()) {
    const c = Math.cos(F.a),
      sn = Math.sin(F.a),
      rc = (F.r0 + F.r1) / 2;
    const u = f * c + s * sn - rc,
      t = -f * sn + s * c;
    if (u >= -FAC_HALF_U - pad && u <= F.ub + pad && Math.abs(t) <= F.hwx + pad) return F;
  }
  return null;
}
/** REVISI v73: titik (f, s) terlalu dekat pagar / dinding fasilitas untuk peta rute 3 m (pagar tipis tak tertembus rute) */
const ROUTE_WALL = new Set([
  // REVISI v78: dinding & gedung lumbung, kedai, bengkel
  "gwall",
  "gpost",
  "silo",
  "siloX",
  "depot",
  "twall",
  "brew",
  "thall",
  // REVISI v79
  "tpost",
  "tlounge",
  "xwall",
  "xrpost",
  "xoffice",
  "xtower",
  "pwall",
  "ppost",
  "drape",
  "kwall",
  "kdiv",
  "kiln",
  "kilnX",
  "pshed",
  "smithy",
  "hosp",
  "erback",
  "erbay",
  "errail",
  "erbed",
  "erwall",
  "cwall",
  "fence",
  "wall",
  "inwall",
  "post",
  "tower",
  "hall",
  "hut",
  "armory",
  "store",
]);
export function facilityRouteBlocked(f: number, s: number, pad = 2.2): boolean {
  const F = facilityAt(f, s, pad + 0.5);
  if (!F) return false;
  const c = Math.cos(F.a),
    sn = Math.sin(F.a),
    rc = (F.r0 + F.r1) / 2;
  const u = f * c + s * sn - rc,
    t = -f * sn + s * c;
  for (const b of F.solids)
    if (ROUTE_WALL.has(b.kind) && Math.abs(u - b.u) < b.hu + pad && Math.abs(t - b.t) < b.ht + pad)
      return true;
  return false;
}
/** RUANG ADMINISTRASI ISTANA — aula panjang beratap di teras 1 sisi kiri (s < 0) istana, di antara dinding teras 2
 *  (|s| = 40) & pagar tepi teras 1. Ujung timur/barat terbuka (masuk dari teras depan lewat celah paviliun sudut). */
export const ADMIN = {
  f0: -15,
  f1: 15,
  s0: -48.8,
  s1: -40.3,
  h: 6,
  /** meja juru tulis panjang, meja Anastasya (bendahara) & meja Pierro (juru tulis agung) */
  table: { f0: -7.5, f1: 7.5, s0: -45.3, s1: -44.1 },
  deskA: { f0: -12, f1: -9.6, s0: -46.4, s1: -44.6 },
  deskP: { f0: 9.6, f1: 12, s0: -46.4, s1: -44.6 },
  /** rak tablet tanah liat menempel dinding luar */
  shelves: [
    { f0: -13.5, f1: -3, s0: -48.4, s1: -47.6 },
    { f0: 3, f1: 13.5, s0: -48.4, s1: -47.6 },
  ],
};
export const inAdminHall = (f: number, s: number) =>
  f > ADMIN.f0 && f < ADMIN.f1 && s > ADMIN.s0 && s < ADMIN.s1;
/** JALAN PERBATASAN: dari ujung luar dua jembatan samping (±3π/4) lurus ke GERBANG BATAS wilayah yang masih terkunci. */
export interface BorderRoad {
  id: string;
  region: string;
  a: number;
  r0: number;
  r1: number;
}
export const BORDER_ROADS: BorderRoad[] = [
  // REVISI TAHAP 1: gerbang batas ikut dataran baru (r 424 → 494, tetap ±54 m di luar FLAT_R)
  { id: "north", region: "Wilayah Kish (Utara)", a: (3 * PI) / 4, r0: 0, r1: 494 },
  { id: "south", region: "Wilayah Eridu (Selatan)", a: (-3 * PI) / 4, r0: 0, r1: 494 },
].map((b) => ({ ...b, r0: ringR(b.a) + BRIDGE_DECK_HALF + BRIDGE_RAMP - 1 }));
/** setengah lebar jalan perbatasan yang diperkeras (m) & lebar bahu yang menyatu ke tanah */
export const BORDER_HALF = 4.5;
/** gerbang batas: setengah lebar bukaan, setengah panjang pagar sayap */
export const BORDER_GATE = { open: 5.2, wing: 26, h: 7.5 };
/** posisi relatif ke jalan perbatasan (along = radial, lat = menyamping) */
function _border(f: number, s: number) {
  for (const b of BORDER_ROADS) {
    const c = Math.cos(b.a),
      sn = Math.sin(b.a);
    const al = f * c + s * sn,
      lat = -f * sn + s * c;
    if (al > b.r0 - 4 && al < b.r1 + 6 && Math.abs(lat) < BORDER_GATE.wing + 4)
      return { b, al, lat };
  }
  return null;
}
/** 0..1 seberapa dekat titik lokal ke badan jalan perbatasan (1 = di permukaan jalan) */
export function borderRoadMask(f: number, s: number): number {
  const q = _border(f, s);
  if (!q || q.al > q.b.r1 + 1) return 0;
  const along = sm(q.b.r0 - 4, q.b.r0 + 4, q.al);
  return along * (1 - sm(BORDER_HALF, BORDER_HALF + 9, Math.abs(q.lat)));
}
/** tinggi badan jalan perbatasan (profil memanjang dihaluskan, tidak pernah lebih rendah dari tanah di bawahnya →
 *  jalan menjadi tanggul landai, tidak memotong bukit pasir sehingga pasir gurun tak menembus jalan) */
const _bProf = new Map<string, Float32Array>();
function borderProfile(b: BorderRoad): Float32Array {
  let p = _bProf.get(b.id);
  if (p) return p;
  const n = Math.ceil(b.r1 - b.r0) + 24,
    raw = new Float32Array(n),
    c = Math.cos(b.a),
    sn = Math.sin(b.a);
  for (let i = 0; i < n; i++) {
    const al = b.r0 - 4 + i;
    let m = -Infinity;
    for (const lat of [-BORDER_HALF - 1, 0, BORDER_HALF + 1]) {
      const [x, z] = toWorld(c * al - sn * lat, sn * al + c * lat);
      m = Math.max(m, _surfNoBorder(x, z));
    }
    raw[i] = m;
  }
  p = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let sum = 0,
      k = 0;
    for (let j = Math.max(0, i - 14); j <= Math.min(n - 1, i + 14); j++) {
      sum += raw[j]!;
      k++;
    }
    p[i] = sum / k;
  }
  // tak pernah di bawah tanah alami (dua lintasan: max lalu haluskan ringan lagi)
  for (let i = 0; i < n; i++) p[i] = Math.max(p[i]!, raw[i]!);
  _bProf.set(b.id, p);
  return p;
}
export function borderRoadY(f: number, s: number): number {
  const q = _border(f, s);
  if (!q) return NaN;
  const p = borderProfile(q.b),
    i = Math.max(0, Math.min(p.length - 1, q.al - (q.b.r0 - 4))),
    i0 = Math.floor(i),
    k = i - i0;
  return p[i0]! * (1 - k) + p[Math.min(p.length - 1, i0 + 1)]! * k;
}
/** gerbang batas (lokal kota) + pagar sayapnya → padat; celah tengah ditutup palang (wilayah belum dibuka) */
export function borderGateAt(f: number, s: number): BorderRoad | null {
  const q = _border(f, s);
  if (!q) return null;
  if (Math.abs(q.al - q.b.r1) < 1.1 && Math.abs(q.lat) < BORDER_GATE.wing) return q.b;
  return null;
}
/** REVISI v70: penanda peta mini (dunia x, z) — fasilitas, ruang administrasi, kuil & gerbang batas + garis jalan perbatasan */
export interface MapPoi {
  x: number;
  z: number;
  k: FacilityId | "admin" | "temple" | "gate";
  label: string;
}
let _pois: MapPoi[] | null = null;
let _blines: [number, number, number, number][] | null = null;
export function mapPois(): MapPoi[] {
  if (_pois) return _pois;
  const o: MapPoi[] = (_pois = []);
  for (const F of facilities()) {
    const [x, z] = toWorld(...facPoint(F, 0, 0));
    o.push({ x, z, k: F.id, label: F.name });
  }
  {
    const [x, z] = toWorld(0, (ADMIN.s0 + ADMIN.s1) / 2);
    o.push({ x, z, k: "admin", label: "Ruang Administrasi Istana" });
  }
  {
    const [x, z] = toWorld(TEMPLE.f, TEMPLE.s);
    o.push({ x, z, k: "temple", label: "Kuil Agung Anu" });
  }
  for (const b of BORDER_ROADS) {
    const [x, z] = toWorld(Math.cos(b.a) * b.r1, Math.sin(b.a) * b.r1);
    o.push({ x, z, k: "gate", label: b.region });
  }
  return o;
}
export function mapBorderLines(): [number, number, number, number][] {
  if (_blines) return _blines;
  return (_blines = BORDER_ROADS.map((b) => {
    const [x0, z0] = toWorld(
      Math.cos(b.a) * (ringR(b.a) - RIVER_HALF_W),
      Math.sin(b.a) * (ringR(b.a) - RIVER_HALF_W),
    );
    const [x1, z1] = toWorld(Math.cos(b.a) * b.r1, Math.sin(b.a) * b.r1);
    return [x0, z0, x1, z1] as [number, number, number, number];
  }));
}
/** dekat gerbang batas (untuk pesan "wilayah belum dibuka") */
export function borderGateNear(f: number, s: number, r = 22): BorderRoad | null {
  const q = _border(f, s);
  return q && Math.abs(q.al - q.b.r1) < r && Math.abs(q.lat) < BORDER_GATE.wing ? q.b : null;
}

function fieldBlocked(f: number, s: number) {
  const r = Math.hypot(f, s),
    th = Math.atan2(s, f);
  if (Math.abs(th) < FRONT_SAND) return true;
  if (f > 0 && Math.abs(s) < 15) return true; // jalan prosesi
  for (const g of GATES)
    if (!g.main && Math.cos(th - g.a) > 0 && Math.abs(r * Math.sin(th - g.a)) < g.w + 6)
      return true;
  for (const b of RIVER_BRIDGES)
    if (Math.cos(th - b.a) > 0 && Math.abs(r * Math.sin(th - b.a)) < b.w + 7) return true;
  const [x, z] = toWorld(f, s);
  // REVISI v34 (PETAK KELEWAT KE SUNGAI): tebing sungai mulai melandai di rd < RIVER_HALF_W + 7 → petak berhenti
  //  di tanah rata (dulu + 5 → gandum menggantung di lereng tebing / seolah masuk air)
  if (riverDist(x, z) < RIVER_HALF_W + 10) return true;
  if (r > FLAT_R - 6) return true;
  // REVISI v34: ladang depan tidak menimpa oase arena & kolam-kolamnya
  if (Math.hypot(f - CITY_D, s) < R + 78) return true;
  if (pondAt(x, z) > 0) return true;
  if (harborAt(f, s, 6)) return true;
  // REVISI v70: lahan rumah sakit & barak tidak ditanami
  if (facilityAt(f, s, 4)) return true;
  if (customsTrackAt(f, s, 2)) return true; // REVISI v80
  // REVISI TAHAP 1: lahan sunyi Makam Pahlawan dibiarkan kosong (pasir rata)
  if (tombSiteAt(f, s, 3)) return true;
  return false;
}

// ---------------------------------------------------------------- REVISI v35: PELABUHAN BESAR dekat GERBANG SAMPING KANAN
/** REVISI v35 — pelabuhan dipindah dari antara Jembatan Utama & jembatan kanan (1.12 rad) ke dekat GERBANG SAMPING
 *  (3π/4 − 0.2 rad, ±60 m dari gerbang & jembatan samping) dan diperbesar ±3×: dermaga batu 48 × 21.5 m, 5 dermaga kayu
 *  menjorok ke air, 4 lapak ikan, 2 gudang, rak jemur, rumah juragan perahu. Bingkai lokal: u = radial (menuju sungai),
 *  t = tangensial. Dermaga (pier) menjorok ke air & BISA DIINJAK. */
export const HARBOR_A = (3 * PI) / 4 - 0.2;
export interface HarborRect {
  u0: number;
  u1: number;
  t0: number;
  t1: number;
  top: number;
}
/** Sumber bersama gambar & pijakan tangga batu ke sungai. */
export const HARBOR_STAIRS = { centers: [-14, 13.6], width: 2.4, count: 6, start: 0.4, run: 0.5, depth: 0.55, rise: 0.42, firstTop: -0.04 } as const;
let _harborSteps: HarborRect[] | null = null;
let _harborLandings: HarborRect[] | null = null;
/** Bordes menghubungkan dermaga dan anak tangga pertama, termasuk bagian yang menjorok ke sungai. */
export function harborStairLandings(): HarborRect[] {
  if (_harborLandings) return _harborLandings;
  const H = harborFrame();
  return (_harborLandings = HARBOR_STAIRS.centers.map((t) => ({
    u0: H.quay.u1 - 0.75, u1: H.quay.u1 + 0.25,
    t0: t - 1.35, t1: t + 1.35, top: H.quay.top + 0.04,
  })));
}
export function harborStairSteps(): HarborRect[] {
  if (_harborSteps) return _harborSteps;
  const H = harborFrame(), S = HARBOR_STAIRS;
  _harborSteps = S.centers.flatMap((t) => Array.from({ length: S.count }, (_, k) => {
    const u = H.quay.u1 + S.start + k * S.run;
    return { u0: u - S.depth / 2, u1: u + S.depth / 2, t0: t - S.width / 2, t1: t + S.width / 2, top: H.quay.top + S.firstTop - k * S.rise };
  }));
  return _harborSteps;
}
let _harbor: {
  a: number;
  c: number;
  sn: number;
  rb: number;
  quay: HarborRect;
  piers: HarborRect[];
  solids: HarborRect[];
  deckY: number;
} | null = null;
export function harborFrame() {
  if (_harbor) return _harbor;
  const a = HARBOR_A,
    c = Math.cos(a),
    sn = Math.sin(a);
  // tepi atas tebing (tanah masih rata) di sepanjang radial
  let rb = ringR(a) - RIVER_HALF_W - 14;
  for (let k = 0; k < 80; k++) {
    const [x, z] = toWorld(c * rb, sn * rb);
    if (riverDist(x, z) < RIVER_HALF_W + 7) break;
    rb += 0.25;
  }
  const deckY = CY + 0.12;
  _harbor = {
    a,
    c,
    sn,
    rb,
    deckY,
    quay: { u0: rb - 18, u1: rb + 3.5, t0: -24, t1: 24, top: CY + 0.06 },
    // [0] dermaga utama (perahu juragan / kerja malam), [1..4] dermaga tambat
    piers: [
      { u0: rb + 2, u1: rb + 16, t0: 0.3, t1: 3.9, top: deckY },
      { u0: rb + 2, u1: rb + 12, t0: 8.2, t1: 10.8, top: deckY },
      { u0: rb + 2, u1: rb + 13, t0: -10.8, t1: -8.2, top: deckY },
      { u0: rb + 2, u1: rb + 11, t0: 17.2, t1: 19.8, top: deckY },
      { u0: rb + 2, u1: rb + 12, t0: -19.8, t1: -17.2, top: deckY },
    ],
    solids: [
      // [0,1] dua lapak ikan beratap kain (meja + tiang)
      { u0: rb - 7.4, u1: rb - 5.6, t0: -11.6, t1: -8.4, top: BLOCK },
      { u0: rb - 7.4, u1: rb - 5.6, t0: -6.6, t1: -3.4, top: BLOCK },
      // [2] gudang ikan beratap alang-alang
      { u0: rb - 12.6, u1: rb - 8.6, t0: 3, t1: 8.6, top: BLOCK },
      // [3] tumpukan peti & keranjang di pangkal dermaga
      { u0: rb - 1.6, u1: rb + 0.2, t0: 4.4, t1: 6.6, top: BLOCK },
      // [4] rak jemur ikan
      { u0: rb - 12.2, u1: rb - 11.4, t0: -12, t1: -4, top: BLOCK },
      // [5,6] dua lapak ikan tambahan (sisi kanan)
      { u0: rb - 7.4, u1: rb - 5.6, t0: 12.4, t1: 15.6, top: BLOCK },
      { u0: rb - 7.4, u1: rb - 5.6, t0: 17.4, t1: 20.6, top: BLOCK },
      // [7] gudang garam & jaring (besar, sisi kiri belakang)
      { u0: rb - 17, u1: rb - 12.8, t0: -21.5, t1: -14.5, top: BLOCK },
      // [8] rumah juragan perahu (pondok kecil)
      { u0: rb - 16.5, u1: rb - 13.5, t0: 13, t1: 18, top: BLOCK },
    ],
  };
  return _harbor;
}
const _inR = (R0: HarborRect, u: number, t: number, pad = 0) =>
  u >= R0.u0 - pad && u <= R0.u1 + pad && t >= R0.t0 - pad && t <= R0.t1 + pad;
/** titik lokal kota (f,s) di area pelabuhan (dengan bantalan pad)? */
export function harborAt(f: number, s: number, pad = 0) {
  const H = harborFrame(),
    u = f * H.c + s * H.sn,
    t = -f * H.sn + s * H.c;
  return _inR(H.quay, u, t, pad) || H.piers.some((p) => _inR(p, u, t, pad)) || harborStairLandings().some((p) => _inR(p, u, t, pad)) || harborStairSteps().some((p) => _inR(p, u, t, pad));
}
/** tinggi lantai pelabuhan pada titik dunia; NaN bila di luar pelabuhan */
export function harborFloor(x: number, z: number): number {
  const [f, s] = toLocal(x, z);
  const H = harborFrame(),
    u = f * H.c + s * H.sn,
    t = -f * H.sn + s * H.c;
  if (Math.abs(t) > 30 || u < H.quay.u0 - 1 || u > H.rb + 18) return NaN;
  for (const q of H.solids) if (_inR(q, u, t, 0.15)) return BLOCK;
  for (const landing of harborStairLandings()) if (_inR(landing, u, t)) return landing.top;
  for (const step of harborStairSteps()) if (_inR(step, u, t)) return step.top;
  for (const p of H.piers) if (_inR(p, u, t)) return p.top;
  if (_inR(H.quay, u, t)) return H.quay.top;
  return NaN;
}

// ---------------------------------------------------------------- REVISI v36: PERKEMAHAN KAFILAH (dekat arena & jembatan utama)
/** Perkemahan kecil 3 tenda mengelilingi api unggun + 3 pengelana duduk begadang bercerita. Dulu 4 tenda besar (r 9 m)
 *  + unta (r 15 m) berpusat hanya ±29 m dari Sungai Eufrat → tenda/unta "kelewat" ke tebing sungai & bisa ditembus.
 *  Kini pusat digeser ke sisi arena (±60 m dari sungai), tenda kecil (2.1 × 2.7 m) & semuanya PADAT (exploreFloor). */
export interface CampTent {
  x: number;
  z: number;
  yaw: number;
  hw: number;
  hl: number;
}
let _camp: {
  x: number;
  z: number;
  tents: CampTent[];
  seats: { x: number; z: number; yaw: number }[];
  camels: { x: number; z: number; yaw: number }[];
  fireR: number;
} | null = null;
export function caravanCamp() {
  if (_camp) return _camp;
  const mid = ringR(0),
    [mbx, mbz] = toWorld(mid, 0),
    dB = mbx * CDX + mbz * CDZ;
  const d = dB - 64,
    off = 24,
    sx = -CDZ,
    sz = CDX;
  const x = CDX * d + sx * off,
    z = CDZ * d + sz * off;
  // arah "ke jalan" (dari pusat kemah ke jalan prosesi) — sisi itu dibiarkan terbuka (jalan masuk kemah)
  const roadA = Math.atan2(-sz, -sx);
  const tents: CampTent[] = [],
    seats: { x: number; z: number; yaw: number }[] = [];
  for (let i = 0; i < 3; i++) {
    const a = roadA + PI / 3 + (i * 2 * PI) / 4.2 + 0.25,
      tx = x + Math.cos(a) * 5.4,
      tz = z + Math.sin(a) * 5.4;
    // pintu tenda menghadap api unggun
    tents.push({ x: tx, z: tz, yaw: Math.atan2(x - tx, z - tz), hw: 1.15, hl: 1.45 });
    const sa = a + PI / 4.2,
      px = x + Math.cos(sa) * 2.25,
      pz = z + Math.sin(sa) * 2.25;
    seats.push({ x: px, z: pz, yaw: Math.atan2(x - px, z - pz) });
  }
  const camels = [0, 1].map((k) => {
    const a = roadA + PI + (k ? 0.75 : -0.75),
      cx = x + Math.cos(a) * 10,
      cz = z + Math.sin(a) * 10;
    return { x: cx, z: cz, yaw: a + PI / 2 };
  });
  _camp = { x, z, tents, seats, camels, fireR: 1.05 };
  return _camp;
}
/** titik dunia di dalam benda padat perkemahan (tenda, api unggun, unta)? */
export function campSolid(x: number, z: number): boolean {
  const C = caravanCamp();
  const dx = x - C.x,
    dz = z - C.z;
  if (dx * dx + dz * dz > 15 * 15) return false;
  if (dx * dx + dz * dz < C.fireR * C.fireR) return true;
  for (const t of C.tents) {
    const ex = x - t.x,
      ez = z - t.z,
      c = Math.cos(t.yaw),
      sn = Math.sin(t.yaw);
    // yaw = arah hadap (sumbu lokal z) → lx sumbu kanan, lz sumbu depan
    const lx = ex * c - ez * sn,
      lz = ex * sn + ez * c;
    if (Math.abs(lx) < t.hw && Math.abs(lz) < t.hl) return true;
  }
  for (const k of C.camels) if ((x - k.x) ** 2 + (z - k.z) ** 2 < 1.5 * 1.5) return true;
  return false;
}

// ---------------------------------------------------------------- REVISI v35: NAIK PERAHU (kerja malam nelayan)
/** Saat pemain naik perahu juragan, langkah pemain (exploreStep/exploreRideY) memakai air Sungai Eufrat sebagai
 *  lantai — seluruh sungai bisa dijelajahi; darat, dermaga & tiang jembatan menjadi tepi. Status ini HANYA dipakai
 *  langkah pemain (NPC/penjaga tetap memakai exploreFloor biasa). */
let _boat = false;
/** tinggi pijakan pemain di atas perahu (geladak berdiri) */
export const BOAT_DECK_Y = 0;
export const setBoatRide = (on: boolean) => {
  _boat = on;
};
export const boatRide = () => _boat;
/** air yang bisa dilayari perahu (cukup jauh dari tebing, bukan di bawah dermaga / di pilar jembatan) */
export function boatWater(x: number, z: number): boolean {
  if (Math.hypot(x, z) > EXPLORE_R) return false;
  if (riverDist(x, z) > RIVER_HALF_W - 2.6) return false;
  if (!Number.isNaN(harborFloor(x, z))) return false;
  return true;
}
function boatStep(ox: number, oz: number, nx: number, nz: number): [number, number] {
  const out = _stepOut;
  if (boatWater(nx, nz)) return ((out[0] = nx), (out[1] = nz), out);
  if (boatWater(nx, oz)) return ((out[0] = nx), (out[1] = oz), out);
  if (boatWater(ox, nz)) return ((out[0] = ox), (out[1] = nz), out);
  return ((out[0] = ox), (out[1] = oz), out);
}
/** titik air di samping ujung dermaga utama (naik/turun perahu) */
export function boatDock(): [number, number] {
  const H = harborFrame(),
    p = H.piers[0]!;
  return harborPoint(p.u1 - 3, p.t1 + 3.2);
}

/** titik dunia dari koordinat pelabuhan (u radial, t tangensial) */
export function harborPoint(u: number, t: number): [number, number] {
  const H = harborFrame();
  return toWorld(H.c * u - H.sn * t, H.sn * u + H.c * t);
}

// ---------------------------------------------------------------- TATA LETAK (rumah, kios, ladang, kotak tabrakan)
let _layout: ReturnType<typeof buildLayout> | null = null;
function buildLayout() {
  const r = rng(77017);
  const houses: House[] = [];
  // REVISI v23 (TATA RUMAH MENGHADAP JALAN): rumah berderet PUNGGUNG-KE-PUNGGUNG di antara jalan/gang melingkar.
  //  Muka (pintu) tiap rumah rata di tepi jalan/gang yang dihadapinya → tak ada lagi rumah tanpa akses jalan atau
  //  rumah yang membelakangi jalan. Sumbu "d" rumah (yaw) = arah muka; dalam rumah ke belakang bervariasi.
  // REVISI v77 (TATA RUMAH RAPI & SIMETRIS): tanpa titik mulai acak per deret. Tiap deret dipindai sepanjang busurnya →
  //  potongan busur yang bebas jalan/gang/kanal/fasilitas = satu BLOK. Rumah dideret rata di tengah blok dengan lebar &
  //  jarak samping tetap per lapis, jadi ujung blok sejajar rapi menghadap jalan radial & gang (jalan kota simetris
  //  terhadap sumbu gerbang → blok kiri & kanan cermin). Blok panjang menyisakan HALAMAN BERSAMA di tengahnya (kurma).
  //  Bekas lahan Rumah Sakit & Barak (sabuk r 187.5–218.5) otomatis kembali terisi deret rumah warga.
  const yards: Yard[] = [];
  const STEP = 0.25;
  for (const row of HOUSE_ROWS) {
    const T = HOUSE_TIERS[row.tier]!;
    const w = T.w,
      d = T.d;
    const rc = row.r - row.dir * (d / 2 + 0.25); // muka rumah 0.25 m dari tepi jalan
    const rf = row.r - row.dir * 0.45,
      rb = row.r - row.dir * (d + 0.45);
    const free = (a: number) =>
      [rf, rc, rb].every((q) => {
        const f = Math.cos(a) * q,
          s = Math.sin(a) * q;
        return !inStreet(f, s, 0.35) && facilityAt(f, s, 1.2) === null;
      });
    // titik mulai pindai = tepat di tengah jalan raya gerbang (selalu jalan) → blok tidak terpotong di sudut ±π
    const nS = Math.ceil((TAU * rc) / STEP),
      da = TAU / nS;
    const runs: [number, number][] = [];
    let st = -1;
    for (let i = 0; i <= nS; i++) {
      const ok = i < nS && free(i * da);
      if (ok && st < 0) st = i;
      if (!ok && st >= 0) {
        runs.push([st * da, (i - 1) * da]);
        st = -1;
      }
    }
    for (const [a0, a1] of runs) {
      const len = (a1 - a0) * rc - 0.6;
      const n = Math.floor((len + T.gap) / (w + T.gap));
      if (n < 1) continue;
      const am = (a0 + a1) / 2,
        stepA = (w + T.gap) / rc;
      // halaman bersama di tengah blok: 1 petak (n ganjil) / 2 petak (n genap)
      const yardK = n >= YARD_MIN ? (n % 2 ? [(n - 1) / 2] : [n / 2 - 1, n / 2]) : [];
      if (yardK.length) {
        const [fy, sy] = [Math.cos(am) * rc, Math.sin(am) * rc];
        yards.push({
          f: fy,
          s: sy,
          yaw: row.dir > 0 ? am : am + PI,
          w: yardK.length * w + (yardK.length - 1) * T.gap,
          d,
        });
      }
      for (let k = 0; k < n; k++) {
        if (yardK.includes(k)) continue;
        const a = am + (k - (n - 1) / 2) * stepA;
        const jf = Math.cos(a) * rc,
          js = Math.sin(a) * rc;
        // variasi kecil yang SIMETRIS di dalam blok (k dari ujung terdekat) → blok tetap rapi & cermin
        const e = Math.min(k, n - 1 - k);
        const tall = e % 3 === 1 ? 0.45 : e % 3 === 2 ? -0.2 : 0;
        const up =
          row.tier === 0 ? (e % 2 === 0 ? 2.6 : 0) : row.tier === 1 ? (e % 3 === 0 ? 2.2 : 0) : 0;
        const v =
          row.tier === 0
            ? 0.7
            : row.tier === 1
              ? e % 3 === 1
                ? 0.3
                : 0.5
              : row.tier === 2
                ? e % 4 === 1
                  ? 0.3
                  : 0.8
                : 0.9;
        r(); // satu undian per rumah (sisa urutan acak kios & ladang tetap terpakai)
        houses.push({
          f: jf,
          s: js,
          w,
          d,
          h: T.h + tall,
          c: T.col[e % 2]!,
          up,
          pool: false,
          yaw: row.dir > 0 ? a : a + PI,
          v,
        });
      }
    }
  }
  // kios pasar (atap kain)
  const stalls: { f: number; s: number; yaw: number; c: number }[] = [];
  for (const sd of [-1, 1])
    for (let i = 0; i < 6; i++)
      stalls.push({
        f: MARKET_AVE.f0 + 3 + i * 5,
        s: sd * 15,
        yaw: sd > 0 ? -PI / 2 : PI / 2,
        c: Math.floor(r() * 4),
      });
  for (const sd of [-1, 1])
    for (let i = 0; i < 5; i++)
      stalls.push({
        f: MARKET_GATE.f0 + 3 + i * 5,
        s: sd * 19,
        yaw: sd > 0 ? -PI / 2 : PI / 2,
        c: Math.floor(r() * 4),
      });
  // pasar belakang istana / dekat taman gantung dihapus agar jalur utama lapang & rapi
  // petak ladang & sawah
  const parcels: Parcel[] = [];
  const kindMap = new Uint8Array(160 * FIELD.nb).fill(255);
  for (let b = 0; b < FIELD.nb; b++) {
    const NJ = FIELD_NJ[b]!;
    for (let j = 0; j < NJ; j++) {
      const a0 = (j / NJ) * TAU - PI,
        a1 = ((j + 1) / NJ) * TAU - PI,
        am = (a0 + a1) / 2;
      const [r0, r1] = fieldBand(b, am),
        rm = (r0 + r1) / 2;
      // REVISI v34: 3×3 titik (sudut + tengah sisi) → kelokan sungai di antara sudut petak ikut terdeteksi
      const pts: [number, number][] = [];
      for (const q of [r0 + 1, rm, r1 - 1])
        for (const a of [a0 + 0.004, am, a1 - 0.004]) pts.push([q, a]);
      if (pts.some(([q, a]) => fieldBlocked(Math.cos(a) * q, Math.sin(a) * q))) continue;
      const kind = FIELD_PATTERN[b]![j % 6]!;
      parcels.push({ b, j, kind, r0, r1, a0, a1 });
      kindMap[b * 160 + j] = kind;
    }
  }
  // ---- kotak tabrakan & tinggi lantai
  const boxes: Box[] = [];
  /** kotak miring: pusat (cf,cs), hu sepanjang sudut lokal yaw, hv tegak lurus */
  const ob = (cf: number, cs: number, hu: number, hv: number, yaw: number, top: number) =>
    boxes.push({ cf, cs, hu, hv, c: Math.cos(yaw), sn: Math.sin(yaw), top });
  /** kotak lurus sumbu kota */
  const bx = (f0: number, f1: number, s0: number, s1: number, top: number) =>
    ob((f0 + f1) / 2, (s0 + s1) / 2, (f1 - f0) / 2, (s1 - s0) / 2, 0, top);
  for (const h of houses) ob(h.f, h.s, h.d / 2, h.w / 2, h.yaw, CY + h.h);
  for (const st of stalls) ob(st.f, st.s, 1.5, 1.5, st.yaw, CY + 2.6);
  // AULA SINGGASANA di puncak: dinding, pintu depan (+f), tiang, singgasana, Siduri & penjaga
  const P = PALACE,
    FY = P.floorY;
  bx(P.f0, P.f0 + P.wall, P.s0, P.s1, FY + P.h); // belakang
  // REVISI URUK HD v6: dinding kiri & kanan berPINTU SAMPING (SIDE_DOOR) → keluar ke balkon teras puncak
  for (const [a, b] of [
    [P.f0, SIDE_DOOR.f0],
    [SIDE_DOOR.f1, P.f1],
  ] as const) {
    bx(a, b, P.s0, P.s0 + P.wall, FY + P.h); // kiri
    bx(a, b, P.s1 - P.wall, P.s1, FY + P.h); // kanan
  }
  for (const c of ZIG_COLS)
    for (const sd of [-1, 1])
      bx(c.f - 0.95, c.f + 0.95, sd * c.s - 0.95, sd * c.s + 0.95, CY + c.top);
  // muka depan terbuka → hanya tiang-tiang depan yang menghalangi (celah di antaranya bisa dilewati)
  for (const s of P.front) bx(P.f1 - 1.8, P.f1, s - 0.9, s + 0.9, FY + P.h);
  for (const [f, s] of P.braziers) bx(f - 0.6, f + 0.6, s - 0.6, s + 0.6, FY + 2.2);
  for (const [f, s] of P.cols) bx(f - 0.95, f + 0.95, s - 0.95, s + 0.95, FY + P.h);
  // REVISI URUK HD v6: singgasana baru (lebih rendah & lebar) di atas undakan rendah
  bx(P.throne.f - 1.1, P.throne.f + 0.9, P.throne.s - 1.5, P.throne.s + 1.5, FY + 4);
  bx(P.siduri.f - 0.45, P.siduri.f + 0.45, P.siduri.s - 0.45, P.siduri.s + 0.45, FY + 4);
  for (const [f, s] of P.guards) bx(f - 0.5, f + 0.5, s - 0.5, s + 0.5, FY + 3);
  for (const [f, s] of P.planters) bx(f - 1.3, f + 1.3, s - 1.1, s + 1.1, FY + 3);
  for (const [f, s] of P.statues) bx(f - 1.1, f + 1.1, s - 1.1, s + 1.1, FY + 4);
  for (const ef of [P.f0, P.f1])
    for (const es of [P.s0, P.s1]) bx(ef - 3, ef + 3, es - 3, es + 3, FY + P.h + 6);
  // serambi depan aula: tiang & lamassu
  for (const s of P.porch.s) bx(P.porch.f - 0.85, P.porch.f + 0.85, s - 0.85, s + 0.85, FY + P.h);
  for (const sd of [-1, 1])
    bx(P.f1 + 0.2, P.f1 + 3.6, sd * (P.door + 1.6) - 0.8, sd * (P.door + 1.6) + 0.8, FY + 4);
  // singa emas di kaki tangga agung (padat)
  for (const sd of [-1, 1])
    bx(
      ZIG.stair.f0 + 3.9,
      ZIG.stair.f0 + 8.1,
      sd * (ZIG.stair.w + 2.5) - 1.1,
      sd * (ZIG.stair.w + 2.5) + 1.1,
      CY + 3.4,
    );
  // REVISI URUK HD v6: PAGAR BALKON di tepi tiap teras (tidak jatuh dari istana); celah depan = tempat tangga tiba
  ZIG.tiers.forEach((t, i) => {
    const R2 = TERRACE_RAIL,
      H = t.half,
      y = CY + t.top + R2.h,
      g = R2.gaps[i]!;
    bx(-H, -H + R2.t, -H, H, y); // belakang
    bx(-H, H, -H, -H + R2.t, y); // kiri
    bx(-H, H, H - R2.t, H, y); // kanan
    for (const sd of [-1, 1]) bx(H - R2.t, H, sd > 0 ? g : -H, sd > 0 ? H : -g, y); // depan, kecuali celah tangga
  });
  // paviliun biru di 4 sudut teras tingkat 1 (di luar jalur tangga samping)
  for (const pf of PAVILIONS)
    bx(
      pf[0] - PAVILION_HALF,
      pf[0] + PAVILION_HALF,
      pf[1] - PAVILION_HALF,
      pf[1] + PAVILION_HALF,
      CY + ZIG.tiers[0]!.top + 10,
    );
  // Gerbang Ishtar & gerbang belakang (menara)
  for (const g of GATES) {
    const hw = g.main ? 6.5 : 4.8,
      off = g.w + hw;
    for (const sd of [-1, 1]) {
      const fc = Math.cos(g.a) * WALL_R - Math.sin(g.a) * off * sd,
        sc = Math.sin(g.a) * WALL_R + Math.cos(g.a) * off * sd;
      ob(fc, sc, g.main ? 7.5 : 5.5, hw, g.a, CY + 34);
    }
  }
  // menara tembok (menonjol keluar dari tembok)
  for (const th of WALL_TOWERS)
    ob(Math.cos(th) * (WALL_R + 1.5), Math.sin(th) * (WALL_R + 1.5), 5.6, 4.7, th, CY + WALL_H + 8);
  // taman gantung (padat)
  for (const gd of GARDENS)
    for (const t of gd.tiers)
      bx(gd.f - t.half, gd.f + t.half, gd.s - t.half, gd.s + t.half, CY + t.top);
  // REVISI URUK HD v6: Kuil Agung Anu — teras bisa dinaiki (lihat cityFloor); bangunan kuil di puncak padat,
  // obor sudut teras & singa penjaga tangga kuil
  bx(
    TEMPLE.f - TEMPLE.shrine,
    TEMPLE.f + TEMPLE.shrine,
    TEMPLE.s - TEMPLE.shrine,
    TEMPLE.s + TEMPLE.shrine,
    CY + TEMPLE.top + TEMPLE.shrineH,
  );
  // REVISI v25: balustrade tepi teras puncak kuil (padat, tak bisa dipanjat) — celah depan untuk tangga
  {
    const T = TEMPLE,
      H = T.tiers[T.tiers.length - 1]!.half,
      t = T.rail.t * 0.8, // tabrakan sedikit lebih tipis dari batu yang digambar → tak ada "dinding gaib" di depan rail
      g = T.rail.gap;
    bx(T.f - H, T.f - H + t, T.s - H, T.s + H, BLOCK);
    bx(T.f - H, T.f + H, T.s - H, T.s - H + t, BLOCK);
    bx(T.f - H, T.f + H, T.s + H - t, T.s + H, BLOCK);
    bx(T.f + H - t, T.f + H, T.s - H, T.s - g, BLOCK);
    bx(T.f + H - t, T.f + H, T.s + g, T.s + H, BLOCK);
  }
  for (const sd of [-1, 1])
    bx(
      TEMPLE.stair.f0 - 0.8,
      TEMPLE.stair.f0 + 2.2,
      sd * (TEMPLE.stair.w + 1.9) - 0.9,
      sd * (TEMPLE.stair.w + 1.9) + 0.9,
      CY + 3,
    );
  // REVISI v70: RUMAH SAKIT & BARAK — kotak padat persis yang digambar (scene/urukFacilities.ts)
  for (const F of facilities())
    for (const b of F.solids) {
      const [cf, cs] = facPoint(F, b.u, b.t);
      ob(
        cf,
        cs,
        b.hu,
        b.ht,
        F.a,
        CY + (STEP_KINDS.has(b.kind) ? b.h : Math.max(b.h, STEP_UP + 0.1)),
      );
    }
  // REVISI v70: RUANG ADMINISTRASI ISTANA di teras 1 (sisi kiri) — dinding luar, tiang ujung, meja & rak tablet
  {
    const A = ADMIN,
      T1 = CY + ZIG.tiers[0]!.top;
    bx(A.f0, A.f1, A.s0, A.s0 + 0.6, T1 + A.h);
    for (const ef of [A.f0, A.f1])
      for (const cs of [A.s0 + 2.6, A.s1 - 1.6])
        bx(ef - 0.35, ef + 0.35, cs - 0.35, cs + 0.35, T1 + A.h);
    for (const d of [A.table, A.deskA, A.deskP]) bx(d.f0, d.f1, d.s0, d.s1, T1 + STEP_UP + 0.1); // meja padat (tak bisa dinaiki)
    for (const d of A.shelves) bx(d.f0, d.f1, d.s0, d.s1, T1 + 2.6);
  }
  // REVISI v71: SERAMBI BERUNDAK pintu Balai Pemerintahan (lantai 1) di kaki istana sisi kiri — landasan + 6 anak tangga
  {
    const Q = GOV_PORCH,
      run = (Q.land - Q.s1) / Q.n;
    // anak tangga dimasukkan dari yang terendah (terluar) & tiap kotak menjulur sampai kaki dinding → tinggi lantai
    //  naik bertahap (tiap kotak hanya dibandingkan dengan lantai di bawahnya, batas STEP_UP)
    for (let k = Q.n - 1; k >= 0; k--)
      bx(-Q.half, Q.half, Q.land - (k + 1) * run, Q.s0, CY + (Q.top * (Q.n - k)) / (Q.n + 1));
    bx(-Q.half, Q.half, Q.land, Q.s0, CY + Q.top);
    // pipi tangga bata (kiri-kanan) & 2 tiang lazuardi di landasan (padat, sama dengan yang digambar)
    for (const e of [-1, 1]) {
      bx(
        e > 0 ? Q.half : -Q.half - 0.9,
        e > 0 ? Q.half + 0.9 : -Q.half,
        Q.s1,
        Q.s0,
        CY + Q.top + 1.05,
      );
      bx(e * 4.3 - 0.55, e * 4.3 + 0.55, Q.land + 0.2, Q.land + 1.3, CY + Q.top + 8);
    }
  }
  // REVISI TAHAP 1: tugu penanda zona kavling lapis 3 (padat, sama dengan yang digambar di scene/urukPlots.ts)
  // REVISI v77: kavling yang sudah dibangun RS/Barak tanpa tugu & batu sudut (tak menghalangi gerbang fasilitas)
  for (const pl of FREE_PLOTS) {
    const m = plotMarker(pl);
    ob(m.f, m.s, PLOT_MARKER.hu, PLOT_MARKER.hv, m.a, CY + PLOT_MARKER.h);
    for (const [cf, cs] of plotCorners(pl))
      ob(cf, cs, PLOT_STONE.half, PLOT_STONE.half, Math.atan2(cs, cf), CY + PLOT_STONE.h);
  }
  // grid ruang (sel 8 m) agar pencarian kotak cepat
  const CELL = 8,
    N = Math.ceil((WALL_R + 70) / CELL) * 2,
    O = N / 2;
  const grid: number[][] = Array.from({ length: N * N }, () => []);
  boxes.forEach((b, i) => {
    const ef = Math.abs(b.c) * b.hu + Math.abs(b.sn) * b.hv,
      es = Math.abs(b.sn) * b.hu + Math.abs(b.c) * b.hv;
    for (
      let gi = Math.floor((b.cf - ef) / CELL) + O;
      gi <= Math.floor((b.cf + ef) / CELL) + O;
      gi++
    )
      for (
        let gj = Math.floor((b.cs - es) / CELL) + O;
        gj <= Math.floor((b.cs + es) / CELL) + O;
        gj++
      )
        if (gi >= 0 && gj >= 0 && gi < N && gj < N) grid[gi * N + gj]!.push(i);
  });
  return { houses, yards, stalls, parcels, kindMap, boxes, grid, CELL, N, O };
}
export function urukLayout() {
  return (_layout ??= buildLayout());
}
/** titik lokal di dalam kotak miring? */
export function inBox(b: Box, f: number, s: number, pad = 0) {
  const df = f - b.cf,
    ds = s - b.cs;
  return (
    Math.abs(df * b.c + ds * b.sn) < b.hu + pad && Math.abs(-df * b.sn + ds * b.c) < b.hv + pad
  );
}

// ---------------------------------------------------------------- TINGGI LANTAI & TABRAKAN
/** lantai yang tidak bisa dilewati (air, dinding, di luar batas dunia) */
export const BLOCK = 1e4;
/** tinggi anak tangga maksimum yang bisa dinaiki dalam satu langkah */
export const STEP_UP = 1.35;
/** REVISI v24: tinggi terjun maksimum per langkah jelajah (lebih dari ini = dianggap tepi berpagar) */
export const MAX_DROP = 2.4;
/** batas dunia jelajah (dari pusat arena): di luar ini bukit pasir tinggi */
// REVISI TAHAP 1: 950 → 1320 (kota & padang pasir diperluas; padang pasir digambar sampai r 1400)
export const EXPLORE_R = 1320;
function inGateGap(th: number) {
  for (const g of GATES) if (angDiff(th, g.a) * WALL_R < g.w) return true;
  return false;
}

// ---------------------------------------------------------------- REVISI v74: GERBANG BESI · JALAN PATROLI TEMBOK · TANGGA TEMBOK
/** jam gerbang kota DITUTUP (malam): 19.00 – 05.00 kota */
export const GATE_NIGHT = [19, 5] as const;
export function gateNightAt(hour: number) {
  if (!Number.isFinite(hour) || hour < 0) return false;
  const x = ((hour % 24) + 24) % 24;
  return x >= GATE_NIGHT[0] || x < GATE_NIGHT[1];
}
let _gatesShut = false;
/** dipanggil simulasi kota tiap langkah (jam kota) — tabrakan daun gerbang ikut status ini */
export function setGatesShut(on: boolean) {
  _gatesShut = on;
}
export const gatesShut = () => _gatesShut;
/** setengah tebal (radial) jalur daun gerbang besi di pusat tembok */
export const GATE_LEAF_T = 0.9;
/** REVISI v75 — GERBANG NELAYAN: gerbang samping dekat pelabuhan (3π/4, jalan tercepat para nelayan). Malam hari jeruji
 *  besinya hanya DIANGKAT SEPARUH (bawah jeruji ±4,5 m → nelayan & pemain tetap lewat); gerbang utama & gerbang samping
 *  lainnya DITUTUP PENUH. Semua gerbang kini SATU jeruji selebar gerbang (gaya Gerbang Ishtar). */
export const FISH_GATE_A = (3 * PI) / 4;
export const isFishGate = (g: { a: number }) => Math.abs(g.a - FISH_GATE_A) < 1e-6;
/** gerbang yang tetap bisa dilewati malam hari */
export const NIGHT_OPEN_GATES = GATES.filter(isFishGate);
/** tinggi angkat jeruji (0 = turun penuh, 1 = naik penuh) gerbang g menurut status malam */
export const gateLift = (g: { a: number }, night: boolean) =>
  !night ? 1 : isFishGate(g) ? 0.5 : 0;
/** lateral (m) titik lokal terhadap sumbu gerbang g (+ = berlawanan jarum jam) */
export function gateLat(g: { a: number }, f: number, s: number) {
  return -f * Math.sin(g.a) + s * Math.cos(g.a);
}
function gateLeafBlock(f: number, s: number, r: number) {
  if (!_gatesShut || Math.abs(r - WALL_R) > GATE_LEAF_T) return false;
  for (const g of GATES) {
    if (f * Math.cos(g.a) + s * Math.sin(g.a) < WALL_R - 6) continue;
    const lat = gateLat(g, f, s);
    if (Math.abs(lat) >= g.w) continue;
    return !isFishGate(g);
  }
  return false;
}
/** REVISI v75 — POS JAGA kecil di BALIK Gerbang Ishtar (kiri & kanan jalan prosesi, di depan menara gerbang): malam hari
 *  2 prajurit penjaga gerbang masuk ke dalam tembok & berjaga di sini (siang tetap di depan gerbang). */
export interface GateBooth {
  f: number;
  s: number;
  hf: number;
  hs: number;
  sd: number;
  a: number;
}
/** pos jaga di balik gerbang utama Ishtar (kiri & kanan jalan prosesi) */
// REVISI TAHAP 1: pos jaga ikut tembok baru (dulu f 218.6 tetap → kini WALL_R − 11.4)
export const GATE_BOOTHS: GateBooth[] = [-1, 1].map((sd) => ({
  f: WALL_R - 11.4,
  s: sd * 13.6,
  hf: 1.5,
  hs: 1.5,
  sd,
  a: 0,
}));
/** REVISI v76: pos jaga tambahan di balik kedua gerbang samping (gerbang nelayan & barat) */
export const SIDE_GATE_BOOTHS: GateBooth[] = GATES.filter((g) => !g.main).flatMap((g) =>
  [-1, 1].map((sd) => {
    const rf = WALL_R - 11.4,
      rs = sd * (g.w + 3.4),
      ca = Math.cos(g.a),
      sa = Math.sin(g.a);
    return {
      f: ca * rf - sa * rs,
      s: sa * rf + ca * rs,
      hf: 1.4,
      hs: 1.4,
      sd,
      a: g.a,
    };
  }),
);
export const ALL_GATE_BOOTHS: GateBooth[] = [...GATE_BOOTHS, ...SIDE_GATE_BOOTHS];
/** titik berdiri prajurit malam (di sisi jalan pos jaga, menghadap gerbang) */
export const GATE_BOOTH_GUARD = (sd: number): [number, number] => [WALL_R - 11.6, sd * 11.2];
export function inGateBooth(f: number, s: number, pad = 0) {
  for (const b of ALL_GATE_BOOTHS) {
    const ca = Math.cos(-b.a),
      sa = Math.sin(-b.a),
      df = f - b.f,
      ds = s - b.s,
      lf = df * ca - ds * sa,
      ls = df * sa + ds * ca;
    if (Math.abs(lf) < b.hf + pad && Math.abs(ls) < b.hs + pad) return true;
  }
  return false;
}
/** jalan patroli di puncak tembok (offset radial dari pusat tembok): jalur bebas & lorong tembus menara */
export const WALL_WALK = { in: -3.2, out: 2.4, tunIn: -2.4, tunOut: 1.6, tunH: 3.4 };
/** setengah lebar tangensial menara tembok (m) & jari-jari pusat menara */
export const TOWER_HALF = 4.7;
export const TOWER_R = WALL_R + 1.6;
const _NT = 64;
const _towerOn = (() => {
  const on = new Uint8Array(_NT);
  for (const th of WALL_TOWERS) on[Math.round((th - PI / _NT) / (TAU / _NT)) % _NT] = 1;
  return on;
})();
/** sudut θ berada di tapak tangensial menara tembok? */
export function inWallTower(th: number) {
  const k = (((Math.round((th - PI / _NT) / (TAU / _NT)) % _NT) + _NT) % _NT) | 0;
  if (!_towerOn[k]) return false;
  const tc = (k / _NT) * TAU + PI / _NT;
  return angDiff(th, tc) * TOWER_R < TOWER_HALF;
}
/** ujung jalan patroli berhenti di menara gerbang (tidak menembus menara Gerbang Ishtar / gerbang samping) */
function nearGateTower(th: number) {
  for (const g of GATES) if (angDiff(th, g.a) * WALL_R < g.w + (g.main ? 14 : 10)) return true;
  return false;
}
/** TANGGA KECIL naik ke puncak tembok: menempel muka dalam tembok, naik menyusuri tembok (tangensial) */
export const WALL_STAIR = {
  r0: WALL_R - WALL_T / 2 - 1.85,
  r1: WALL_R - WALL_T / 2,
  len: 30,
  n: 60,
  /** bordes puncak (panjang tangensial) — pagar dalam tembok dibuka di sini */
  land: 2.6,
};
export interface WallStair {
  /** sudut kaki tangga */
  a0: number;
  /** arah naik (+1 = θ bertambah) */
  dir: 1 | -1;
  /** sudut tengah bordes puncak */
  aLand: number;
}
const _stairRc = (WALL_STAIR.r0 + WALL_STAIR.r1) / 2;
export const WALL_STAIRS: WallStair[] = (() => {
  const out: WallStair[] = [];
  const step = TAU / _NT;
  // bordes tepat di TENGAH celah dua menara (pagar dalam dibuka di sana), tangga turun menjauhi celah
  for (const [want, dir] of [
    [0.78, 1],
    [-0.78, -1],
    // REVISI TAHAP 1: tangga ±1.62 rad dipindah ke ±1.25 (dulu kakinya jatuh tepat di gerbang samping baru ±π/2)
    [1.25, -1],
    [-1.25, 1],
    [2.86, -1],
    [-2.86, 1],
  ] as const) {
    const k = Math.round((want - PI / _NT) / step);
    const mid = k * step + PI / _NT + step / 2;
    const span = (WALL_STAIR.len + WALL_STAIR.land / 2) / _stairRc;
    out.push({ a0: mid - dir * span, dir, aLand: mid });
  }
  return out;
})();
const _sgn = (a: number) => ((a + PI * 3) % TAU) - PI;
/** tinggi anak tangga tembok yang diinjak (NaN bila bukan tangga) — puncak anak tangga, persis yang digambar */
export function wallStairY(r: number, th: number): number {
  const S = WALL_STAIR;
  if (r < S.r0 || r > S.r1 + 0.02) return NaN;
  for (const st of WALL_STAIRS) {
    const x = _sgn(th - st.a0) * st.dir * _stairRc;
    if (x < 0 || x >= S.len + S.land) continue;
    if (x >= S.len) return CY + WALL_H;
    const k = Math.min(S.n - 1, Math.floor((x / S.len) * S.n));
    return CY + (WALL_H * (k + 1)) / S.n;
  }
  return NaN;
}
/** kemiringan visual tangga tembok (garis menerus, tidak pernah di bawah anak tangga) */
function wallStairRamp(r: number, th: number): number {
  const S = WALL_STAIR;
  if (r < S.r0 || r > S.r1 + 0.02) return NaN;
  for (const st of WALL_STAIRS) {
    const x = _sgn(th - st.a0) * st.dir * _stairRc;
    if (x < 0 || x >= S.len) continue;
    return CY + WALL_H * Math.min(1, ((x / S.len) * S.n + 1) / S.n);
  }
  return NaN;
}
function onStairLanding(th: number) {
  for (const st of WALL_STAIRS)
    if (angDiff(th, st.aLand) * WALL_R < WALL_STAIR.land / 2 + 0.05) return true;
  return false;
}
/** lantai di pita tembok (d = r − WALL_R): puncak tembok bisa dijalani, gerigi & pagar padat, lorong tembus menara */
function wallTopY(d: number, th: number): number {
  if (nearGateTower(th)) return BLOCK;
  const top = CY + WALL_H;
  if (inWallTower(th)) return d > WALL_WALK.tunIn && d < WALL_WALK.tunOut ? top : BLOCK;
  if (d > WALL_WALK.in && d < WALL_WALK.out) return top;
  if (d <= WALL_WALK.in && onStairLanding(th)) return top;
  return BLOCK;
}
export function inPalaceHall(f: number, s: number) {
  const P = PALACE;
  return f > P.f0 && f < P.f1 && s > P.s0 && s < P.s1;
}
/** di air kota (kanal, kanal cabang, parit istana, kolam cermin)? — dipakai juga oleh shader tanah */
export function cityWater(f: number, s: number) {
  if (onCityBridge(f, s)) return false;
  // parit di bawah tangga agung mengalir lewat GORONG-GORONG berlengkung (lantai = tangga)
  if (f > 0 && Math.abs(s) < ZIG.stair.w + STAIR_RAIL.grand && f > MOAT.i - 1 && f < MOAT.o + 1)
    return false;
  if (cityChannel(f, s)) return true;
  for (const p of POOLS) if (f > p.f0 && f < p.f1 && s > p.s0 && s < p.s1) return true;
  return false;
}
/** REVISI v23: SALURAN AIR DALAM kota (kanal melingkar, kanal cabang, parit istana) — termasuk di bawah jembatan &
 *  gorong-gorong tangga agung → air mengalir menerus (tidak terputus di tiap jembatan). */
export function cityChannel(f: number, s: number) {
  const r = Math.hypot(f, s),
    th = Math.atan2(s, f);
  if (r > CANAL.r0 && r < CANAL.r1) return true;
  if (r > CANAL.r1 - 0.5 && r < CANAL.spokeTo)
    for (const a of CANAL.spokes)
      if (Math.cos(th - a) > 0 && Math.abs(r * Math.sin(th - a)) < CANAL.spokeW) return true;
  const ch = Math.max(Math.abs(f), Math.abs(s));
  return ch > MOAT.i && ch < MOAT.o;
}
/** REVISI v23: 4 dermaga kayu di tepi luar kanal melingkar (sudut θ) — pagar tepi kanal terbuka di sini */
export const CANAL_DOCKS = [
  PI / 4 + 0.22,
  -PI / 4 - 0.22,
  (3 * PI) / 4 - 0.18,
  (-3 * PI) / 4 + 0.18,
];
/** REVISI v23: tebal pagar pembatas tepi saluran (di atas lis batu, sisi darat) */
export const WATER_RAIL = 0.6;
/** REVISI v23: pagar tepi saluran TIDAK ada di sini (pangkal jembatan, dermaga, gorong-gorong tangga agung) */
const _GAP_OFF = [
  [0, 0],
  [1.2, 0],
  [-1.2, 0],
  [0, 1.2],
  [0, -1.2],
] as const;
/** REVISI v25: lis batu bibir saluran DIPOTONG di sini (pangkal jembatan & gorong-gorong tangga agung) → lis berhenti
 *  tegak lurus sebelum undakan/ramp jembatan, tidak menembus geometrinya. */
export function copingGap(f: number, s: number) {
  for (const [df, ds] of _GAP_OFF) if (!Number.isNaN(cityBridgeY(f + df, s + ds))) return true;
  return f > MOAT.i - 3 && f < MOAT.o + 3 && Math.abs(s) < ZIG.stair.w + STAIR_RAIL.grand + 0.4;
}
export function waterRailGap(f: number, s: number) {
  if (copingGap(f, s)) return true;
  const r = Math.hypot(f, s),
    th = Math.atan2(s, f);
  if (r > CANAL.r1 - 1 && r < CANAL.r1 + 2.5)
    for (const a of CANAL_DOCKS)
      if (Math.cos(th - a) > 0 && Math.abs(r * Math.sin(th - a)) < 2.3) return true;
  if (f > MOAT.i - 3 && f < MOAT.o + 3 && Math.abs(s) < ZIG.stair.w + STAIR_RAIL.grand + 0.4)
    return true;
  return false;
}
/** REVISI v23: titik darat di jalur pagar tepi saluran (≤ WATER_RAIL dari tepi air) */
export function onWaterRail(f: number, s: number) {
  if (cityChannel(f, s)) return false;
  const d = WATER_RAIL;
  if (
    !cityChannel(f + d, s) &&
    !cityChannel(f - d, s) &&
    !cityChannel(f, s + d) &&
    !cityChannel(f, s - d)
  )
    return false;
  return !waterRailGap(f, s);
}
/** REVISI URUK HD v3: JEMBATAN LENGKUNG — tinggi puncak lengkung (m) di atas geladak ujung (CY + 0.8) */
export const ARCH = { ring: 1.15, spoke: 0.8, moat: 1.0 };
/** tinggi geladak lengkung: u = posisi sepanjang bentang (-1 … 1) */
export const archY = (u: number, hump: number) => CY + 0.8 + hump * Math.max(0, 1 - u * u);
/** REVISI v22: ramp ujung jembatan kota (m di luar tepi air) — geladak turun mulus ke tanah CY. Dulu gambar geladak
 *  berakhir 0.5 m di atas tanah sementara tabrakan sudah tanah → kaki terbenam di ujung jembatan kanal/parit. */
export const CITY_BRIDGE_END = 3.2;
/** tinggi geladak jembatan kota: u = posisi sepanjang bentang (|u| ≤ 1 = di atas air), half = setengah bentang (m) */
export function cityDeckY(u: number, hump: number, half: number) {
  const a = Math.abs(u);
  if (a <= 1) return archY(u, hump);
  const k = Math.min(1, ((a - 1) * half) / CITY_BRIDGE_END);
  return CY + 0.8 - k * 0.74;
}
/** tinggi geladak jembatan kota (kanal, kanal cabang, parit) — NaN bila bukan di jembatan */
export function cityBridgeY(f: number, s: number): number {
  const r = Math.hypot(f, s),
    th = Math.atan2(s, f),
    E = CITY_BRIDGE_END;
  const ringHalf = (CANAL.r1 - CANAL.r0) / 2 + 1;
  if (r > CANAL.r0 - 1 - E && r < CANAL.r1 + 1 + E)
    for (const a of RING_BRIDGES)
      if (Math.cos(th - a) > 0 && Math.abs(r * Math.sin(th - a)) < CANAL.bridgeW)
        return cityDeckY((r - (CANAL.r0 + CANAL.r1) / 2) / ringHalf, ARCH.ring, ringHalf);
  const spokeHalf = CANAL.spokeW + 1;
  if (Math.abs(r - SPOKE_BRIDGE_R) < 5.5)
    for (const a of CANAL.spokes)
      if (Math.cos(th - a) > 0) {
        const lat = r * Math.sin(th - a);
        if (Math.abs(lat) < spokeHalf + E) return cityDeckY(lat / spokeHalf, ARCH.spoke, spokeHalf);
      }
  const ch = Math.max(Math.abs(f), Math.abs(s)),
    moatHalf = (MOAT.o - MOAT.i) / 2 + 1;
  if (ch > MOAT.i - 1 - E && ch < MOAT.o + 1 + E)
    for (const a of MOAT_BRIDGES)
      if (Math.cos(th - a) > 0.7 && Math.abs(r * Math.sin(th - a)) < MOAT.bridgeW)
        return cityDeckY((ch - (MOAT.i + MOAT.o) / 2) / moatHalf, ARCH.moat, moatHalf);
  return NaN;
}
function onCityBridge(f: number, s: number) {
  return !Number.isNaN(cityBridgeY(f, s));
}
/** tinggi lantai aula + undakan singgasana (tanpa kotak benda) */
export function palaceDaisY(f: number, s: number) {
  let fl = PALACE.floorY;
  if (Math.abs(s) < PALACE.dais.s)
    PALACE.dais.f.forEach((df, i) => {
      if (f < df) fl = PALACE.floorY + PALACE.dais.step * (i + 1);
    });
  return fl;
}
/** tinggi lantai kota pada titik lokal (f,s) — BLOCK bila tidak bisa dilewati; -Infinity bila di luar kota */
export function cityFloor(f: number, s: number): number {
  const r = Math.hypot(f, s);
  if (r > WALL_R + 60) return -Infinity;
  const th = Math.atan2(s, f);
  // tembok kota — REVISI v74: puncak tembok = jalan patroli (naik lewat tangga tembok), gerigi & menara tetap padat
  if (Math.abs(r - WALL_R) < WALL_T / 2 && !inGateGap(th)) return wallTopY(r - WALL_R, th);
  // REVISI v74/v75: jeruji besi yang diturunkan malam hari (gerbang utama & gerbang samping biasa; gerbang nelayan separuh)
  if (_gatesShut && gateLeafBlock(f, s, r)) return BLOCK;
  // REVISI v75: pos jaga kecil di balik Gerbang Ishtar (padat)
  if (inGateBooth(f, s, 0)) return BLOCK;
  // REVISI v74: tangga kecil naik ke tembok
  if (r >= WALL_STAIR.r0 && r <= WALL_STAIR.r1 + 0.02) {
    const sy = wallStairY(r, th);
    if (!Number.isNaN(sy)) return sy;
  }
  let y = CY;
  // air kota & jembatan
  const by = cityBridgeY(f, s);
  if (!Number.isNaN(by)) y = by;
  else if (cityWater(f, s)) return BLOCK;
  else if (onPoolRim(f, s)) y = POOL_RIM_TOP;
  else if (r < CANAL.spokeTo + 2 && onWaterRail(f, s)) return BLOCK;
  // istana-ziggurat (teras bertingkat) + tangga
  const af = Math.abs(f),
    as = Math.abs(s);
  const Z = ZIG;
  // REVISI v24 (ZONK GARIS SAMBUNGAN): batas teras/tangga kini INKLUSIF + tumpang 3 cm → tak ada lagi garis selebar 0
  //  di tepi teras (f = 30/40/50) tempat lantai terbaca tanah sehingga pemain yang tergeser tepat ke garis itu JATUH.
  const SEAM = 0.03;
  for (const t of Z.tiers)
    if (af <= t.half + SEAM && as <= t.half + SEAM) y = Math.max(y, CY + t.top);
  // REVISI URUK HD v5 (BUG TENGGELAM DI TANGGA): dulu tabrakan tangga berupa LERENG mulus sementara yang digambar
  // anak tangga setinggi 0.8 m → kaki karakter terbenam di separuh depan tiap anak tangga. Kini tinggi lantai =
  // PUNCAK anak tangga yang sedang diinjak (persis bentuk yang digambar, anak tangga 0.3 m).
  if (as < Z.stair.w && f >= Z.stair.f1 - SEAM && f < Z.stair.f0) {
    const k = Math.max(
      0,
      Math.min(
        Z.stair.n - 1,
        Math.floor(((Z.stair.f0 - f) / (Z.stair.f0 - Z.stair.f1)) * Z.stair.n),
      ),
    );
    y = Math.max(y, CY + (Z.stair.top * (k + 1)) / Z.stair.n);
  }
  // REVISI URUK HD v6: 3 pasang tangga samping (tanah → teras 1 → teras 2 → teras 3)
  // REVISI v22 (BUG LUBANG PERANGKAP): dulu bordes hanya 2 m → sela 4–6 m antara bordes & tangga agung = lubang
  // sedalam 20 m tempat pemain jatuh & terjebak. Kini bordes RATA menyambung penuh sampai tepi tangga agung (|s| = w).
  for (const st of SIDE_STAIRS)
    if (f >= st.f0 - SEAM && f < st.f1 && as >= Z.stair.w - SEAM && as < st.s0) {
      const k =
        as <= st.s1
          ? st.n - 1
          : Math.min(st.n - 1, Math.floor(((st.s0 - as) / (st.s0 - st.s1)) * st.n));
      y = Math.max(y, CY + st.y0 + ((st.top - st.y0) * (k + 1)) / st.n);
    }
  // REVISI v23 (BUG JATUH DARI TANGGA): pagar tangga kini PUNYA TABRAKAN, sama dengan yang digambar —
  //  balustrade kedua sisi tangga agung & pagar luar tangga samping + bordes (dulu bisa jalan menembus & jatuh).
  if (
    f > Z.stair.f1 &&
    f < Z.stair.f0 + 0.6 &&
    as >= Z.stair.w &&
    as < Z.stair.w + STAIR_RAIL.grand
  )
    return BLOCK;
  for (const st of SIDE_STAIRS)
    if (f >= st.f1 && f < st.f1 + STAIR_RAIL.side && as >= Z.stair.w && as < st.s0 + 0.5)
      return BLOCK;
  // REVISI URUK HD v6: KUIL AGUNG ANU — teras bertingkat yang bisa dinaiki + tangga monumental (puncak anak tangga)
  {
    const T = TEMPLE,
      tf = Math.abs(f - T.f),
      ts = Math.abs(s - T.s);
    for (const t of T.tiers)
      if (tf <= t.half + SEAM && ts <= t.half + SEAM) y = Math.max(y, CY + t.top);
    const S2 = T.stair;
    if (ts < S2.w && f < S2.f0 && f >= S2.f1 - SEAM) {
      const k = Math.max(0, Math.min(S2.n - 1, Math.floor(((S2.f0 - f) / (S2.f0 - S2.f1)) * S2.n)));
      y = Math.max(y, CY + (S2.top * (k + 1)) / S2.n);
    }
    // REVISI v25: pagar sisi tangga kuil kini punya tabrakan (sama dengan yang digambar)
    if (ts >= S2.w && ts < S2.w + T.rail.stairT && f < S2.f0 + 0.4 && f > S2.f1) return BLOCK;
  }
  // aula singgasana di puncak: lantai & undakan singgasana
  if (inPalaceHall(f, s)) {
    y = Math.max(y, palaceDaisY(f, s));
  }
  // kotak (rumah, kios, dinding aula, menara, taman)
  const L = urukLayout(),
    gi = Math.floor(f / L.CELL) + L.O,
    gj = Math.floor(s / L.CELL) + L.O;
  if (gi >= 0 && gj >= 0 && gi < L.N && gj < L.N)
    for (const i of L.grid[gi * L.N + gj]!) {
      const b = L.boxes[i]!;
      if (inBox(b, f, s)) {
        if (b.top >= BLOCK || b.top > y + STEP_UP) return BLOCK;
        if (b.top > y) y = b.top;
      }
    }
  return y;
}
/** REVISI URUK HD v4: SATU sumber tinggi permukaan tanah kota untuk GAMBAR & TABRAKAN (dulu lempeng tanah digambar rata di
 *  CY sementara lantai jelajah memakai medan gurun → karakter tenggelam di ladang/tepi sungai, dan sungai tertutup tanah).
 *  Rata CY sampai FLAT_R, lalu melandai mulus ke medan gurun di CITY_GROUND_R; lembah tebing sungai (tanggul rata di jalur jembatan). */
export function urukSurfaceY(x: number, z: number): number {
  const y = _surfNoBorder(x, z);
  // REVISI v70: badan JALAN PERBATASAN (tanggul landai) menyatu mulus ke tanah — gambar & tabrakan memakai fungsi ini
  const lx = x - CX,
    lz = z - CZ,
    f = lx * FX + lz * FZ,
    s = lx * SX + lz * SZ;
  if (f * f + s * s < RIVER_RING * RIVER_RING) return y; // REVISI TAHAP 1: dulu angka tetap 300
  const m = borderRoadMask(f, s);
  if (m <= 0) return y;
  const by = borderRoadY(f, s);
  return Number.isNaN(by) ? y : y + (by - y) * m;
}
function _surfNoBorder(x: number, z: number): number {
  const lx = x - CX,
    lz = z - CZ,
    f = lx * FX + lz * FZ,
    s = lx * SX + lz * SZ,
    r = Math.hypot(f, s);
  const g = groundY(x, z);
  if (r >= CITY_GROUND_R) return g;
  // REVISI URUK HD v5: di luar dataran kota = medan gurun arena PERSIS (dulu dicampur → punggung bukit pasir bergerigi
  // di tepi kota); di jalur jalan prosesi tanah mengikuti jalan (dulu tanah kota menimbun ujung jalan → jalan "terpotong").
  // REVISI v26: transisi smoothstep FLAT_R → CITY_GROUND_R (dulu patahan keras di FLAT_R → lingkar tanah luar Uruk
  //  tampak miring/terpatah di sudut tertentu)
  let y = CY + (g - CY) * sm(FLAT_R, CITY_GROUND_R, r);
  // REVISI v33: cekungan kolam oasis tidak ditimbun lempeng tanah kota
  const pm = r > FLAT_R - 20 ? pondAt(x, z) : 0;
  if (pm > 0) y = y * (1 - pm) + g * pm;
  // REVISI v25 (SIMETRI MUTLAK): di dalam lingkar tembok tanah RATA SEMPURNA di CY — campuran jalan prosesi hanya di luar tembok
  if (r < WALL_R + WALL_T) return CY;
  const rm = roadMask(x, z);
  if (rm > 0) y = y * (1 - rm) + g * rm;
  const rd = riverDist(x, z);
  if (rd < RIVER_HALF_W + 8) {
    let m = 1 - sm(RIVER_HALF_W - 3, RIVER_HALF_W + 7, rd);
    const bc = bridgeCorridor(x, z);
    if (bc > 0) m *= 1 - bc * sm(RIVER_HALF_W - 1, RIVER_HALF_W + 2.5, rd);
    y = y * (1 - m) - 2.6 * m;
  }
  return y;
}
/** tinggi lantai dunia jelajah pada titik dunia (x,z) */
// ---------------------------------------------------------------- REVISI v28: INTERIOR RUMAH PRIBADI (2 tier)
/** Ruang dalam rumah = "kantong" terpisah jauh di luar batas jelajah (x > POCKET_X0) & melayang di HOME_Y → tidak pernah
 *  bertabrakan dengan medan/kota; dari luar tampak rumah kecil, di dalam lega. Lantai/tabrakan dihitung murni dari
 *  koordinat (tanpa status global) → NPC & simulasi kota tetap memakai lantai kota yang benar. */
export const HOME_Y = 30;
/** REVISI TAHAP 1: kantong ruang dalam (rumah, balai, rumah sakit) dipindah x ≈ 1500 → 2600 — padang pasir kini digambar
 *  sampai r 1400 & pegunungan di r 1420–1610, jadi kantong lama akan tertembus bukit/gunung. POCKET_X0 = batas penanda. */
export const POCKET_X = 2600;
export const POCKET_X0 = 2400;
export interface HomeBox {
  u0: number;
  u1: number;
  v0: number;
  v1: number;
}
export interface HomeSpot {
  u: number;
  v: number;
  /** tinggi duduk/berbaring di atas lantai */
  y: number;
  yaw: number;
}
export interface HomeRoom {
  tier: 1 | 2;
  name: string;
  /** pusat ruang (dunia) */
  x: number;
  z: number;
  /** setengah lebar (u = x) & setengah dalam (v = z), tinggi plafon */
  hx: number;
  hz: number;
  h: number;
  /** titik muncul (di dalam pintu) */
  spawn: HomeSpot;
  /** titik interaksi: kasur, kursi, pintu keluar (u, v) */
  bedAt: [number, number];
  seatAt: [number, number];
  exitAt: [number, number];
  /** posisi berbaring & duduk */
  bed: HomeSpot;
  seat: HomeSpot;
  /** perabot padat */
  solid: HomeBox[];
}
const hb = (u0: number, u1: number, v0: number, v1: number): HomeBox => ({ u0, u1, v0, v1 });
export const HOMES: readonly HomeRoom[] = [
  {
    tier: 1,
    name: "Rumah Pribadimu",
    x: POCKET_X,
    z: 0,
    // REVISI v60: ruang dalam diperlebar (sayap KAMAR MANDI di kiri & DAPUR di kanan, disekat dinding berpintu)
    hx: 10.5,
    hz: 5.5,
    h: 4.4,
    spawn: { u: 0, v: 3.9, y: 0, yaw: Math.PI },
    bedAt: [-2.6, -3.2],
    seatAt: [3.2, 0.3],
    exitAt: [0, 4.4],
    // REVISI v60: titik berbaring = TENGAH kasur (u) & kepala tepat di bantal (v), punggung di atas selimut
    bed: { u: -4.9, v: -2.45, y: 0.64, yaw: 0 },
    seat: { u: 3.2, v: -1.25, y: 0.46, yaw: Math.PI },
    solid: [
      hb(-6.5, -3.6, -5.5, -1.7), // kasur
      hb(2.2, 4.2, -3.7, -2.15), // meja
      hb(2.75, 3.65, -1.7, -0.8), // kursi
      hb(-6.5, -5.3, 3.4, 5.5), // kendi hias & lampu (sudut)
      hb(5.3, 6.5, 3.4, 5.5),
      hb(5.6, 6.5, -1.2, 1.6), // rak dinding
      // sekat berpintu: kamar mandi (kiri, pintu v −1.4..1.2) & dapur (kanan, pintu v −3.4..−1.5)
      hb(-6.8, -6.5, -5.5, -1.4),
      hb(-6.8, -6.5, 1.2, 5.5),
      hb(6.5, 6.8, -5.5, -3.4),
      hb(6.5, 6.8, -1.5, 5.5),
      // kamar mandi: bak batu, tempayan air, bangku handuk, rak kain
      hb(-10.5, -7.4, -5.5, -2.6),
      hb(-10.5, -9.5, -2.3, -1.3),
      hb(-10.5, -9.6, 0.2, 2.3),
      hb(-9.4, -7.8, 4.8, 5.5),
      // dapur: tungku tannur, meja masak, batu giling, tempayan simpan
      hb(8.4, 10.5, -5.5, -3.3),
      hb(9.4, 10.5, -1.4, 2.2),
      hb(7.4, 8.4, 4.0, 5.0),
      hb(9.0, 10.5, 4.0, 5.5),
    ],
  },
  {
    tier: 2,
    name: "Rumah Mewahmu",
    x: POCKET_X,
    z: 80,
    // REVISI v60: sayap PEMANDIAN (kiri) & DAPUR (kanan) di balik sekat berpintu
    hx: 14,
    hz: 8.5,
    h: 6.4,
    spawn: { u: 0, v: 6.9, y: 0, yaw: Math.PI },
    bedAt: [-5.2, -6.0],
    seatAt: [4.5, -1.6],
    exitAt: [0, 7.4],
    bed: { u: -8.1, v: -5.85, y: 0.72, yaw: 0 },
    seat: { u: 4.5, v: -3.05, y: 0.52, yaw: Math.PI },
    solid: [
      hb(-10, -6.2, -8.5, -3.9), // ranjang berkanopi
      hb(2.0, 7.0, -6.1, -3.9), // meja jamuan
      hb(2.55, 3.45, -3.5, -2.6), // kursi empuk ×3
      hb(4.05, 4.95, -3.5, -2.6),
      hb(5.55, 6.45, -3.5, -2.6),
      hb(-10, -8.6, 6.6, 8.5), // tanaman hias dalam pot
      hb(8.6, 10, 6.6, 8.5),
      hb(8.6, 10, -8.5, -7.1),
      hb(-10, -8.9, -1.4, 1.4), // lemari kayu aras
      hb(8.9, 10, -0.9, 2.9), // dipan bantal
      hb(-5.6, -5.0, -8.5, -7.6), // tiang lampu perunggu
      hb(7.6, 8.2, -8.5, -7.6),
      hb(-4.3, -3.7, 7.5, 8.1),
      hb(3.7, 4.3, 7.5, 8.1),
      // sekat berpintu: pemandian (kiri, pintu v −3.7..−1.6) & dapur (kanan, pintu v −5.2..−2.2)
      hb(-10.3, -10, -8.5, -3.7),
      hb(-10.3, -10, -1.6, 8.5),
      hb(10, 10.3, -8.5, -5.2),
      hb(10, 10.3, -2.2, 8.5),
      // pemandian: kolam berendam lazuardi, bangku pualam, anglo dupa, tanaman
      hb(-14, -10.7, -8.5, -3.3),
      hb(-14, -12.9, 0.6, 3.9),
      hb(-13.8, -12.8, 5.0, 6.0),
      hb(-11.7, -10.3, 6.9, 8.5),
      // dapur: 2 tungku, meja masak panjang, deret amfora
      hb(12, 14, -8.5, -3.8),
      hb(12.8, 14, -2.6, 3.6),
      hb(12.6, 14, 5.6, 8.5),
    ],
  },
];
/** ruang rumah yang memuat titik dunia (x, z) — termasuk tebal dinding — atau null */
export function homeAt(x: number, z: number): HomeRoom | null {
  if (x < POCKET_X0) return null;
  for (const H of HOMES)
    if (Math.abs(x - H.x) < H.hx + 1.5 && Math.abs(z - H.z) < H.hz + 1.5) return H;
  return null;
}
/** titik dunia dari koordinat ruang (u, v) */
export const homeWorld = (H: HomeRoom, u: number, v: number): [number, number] => [
  H.x + u,
  H.z + v,
];
function homeFloor(H: HomeRoom, x: number, z: number) {
  const u = x - H.x,
    v = z - H.z,
    m = 0.35;
  if (Math.abs(u) > H.hx - m || Math.abs(v) > H.hz - m) return BLOCK;
  for (const b of H.solid)
    if (u > b.u0 - m && u < b.u1 + m && v > b.v0 - m && v < b.v1 + m) return BLOCK;
  return HOME_Y;
}

// ---------------------------------------------------------------- REVISI v71: BALAI PEMERINTAHAN ISTANA (2 lantai)
/** Ruang dalam istana untuk pemerintahan = "kantong" luas terpisah (x ≈ 1500, z < 0, y = GOV_Y) seperti rumah pribadi:
 *  dari luar tampak pintu istana, di dalam aula lega 48 × 38 m. Sumbu ruang SEJAJAR sumbu kota (u = arah s, v = arah f)
 *  → tekstur PBR HD terpasang lurus. Lantai 1 = Balai Pengadilan & Perpustakaan Negara (masuk dari pintu tanah sisi
 *  kiri istana), Lantai 2 = Administrasi Negara & Perbendaharaan (tangga dalam / pintu teras 1). */
export const GOV_Y = HOME_Y;
export interface GovSpot {
  u: number;
  v: number;
  /** arah hadap ruang (u, v) */
  du: number;
  dv: number;
}
/** cincin padat (meja bundar bersusun) & panggung bertingkat (lantai naik) di koordinat ruang */
export interface GovRing {
  cu: number;
  cv: number;
  r0: number;
  r1: number;
  /** tinggi lantai di atas GOV_Y (panggung) — NaN = meja padat */
  y: number;
  /** celah lorong (radian, setengah sudut) menghadap +v */
  gap: number;
}
export interface GovRoom {
  /** 1 / 2 = lantai Balai Pemerintahan · 0 = ruang dalam RUMAH SAKIT (REVISI v74) */
  floor: 0 | 1 | 2;
  name: string;
  x: number;
  z: number;
  hu: number;
  hv: number;
  h: number;
  /** muncul dari pintu luar · titik pintu keluar */
  spawn: GovSpot;
  exitAt: [number, number];
  /** kaki tangga dalam (naik/turun lantai) & titik muncul dari tangga */
  stairAt: [number, number];
  stairSpawn: GovSpot;
  solid: HomeBox[];
  rings: GovRing[];
  /** panggung persegi (tinggi lantai di atas GOV_Y) */
  decks: (HomeBox & { y: number })[];
}
const gb = (u0: number, u1: number, v0: number, v1: number): HomeBox => ({ u0, u1, v0, v1 });
/** pusat MEJA BUNDAR BERSUSUN dewan & pengadilan (lantai 1) */
export const GOV_COUNCIL = {
  cu: 0,
  cv: -1.5,
  pit: 4.2,
  steps: [4.2, 6.6, 9.0, 11.2],
  rise: 0.38,
  gap: 0.34,
};
/** tiang lazuardi kedua lantai (u, v) */
export const GOV_COLS: [number, number][] = [-13.5, 13.5].flatMap((u) =>
  [-13, -6.5, 0, 6.5, 13].map((v) => [u, v] as [number, number]),
);
const _councilRings = (): GovRing[] => {
  const C = GOV_COUNCIL,
    o: GovRing[] = [];
  for (let k = 0; k < 3; k++) {
    const r0 = C.steps[k]!,
      r1 = C.steps[k + 1]!;
    // panggung tingkat k (lantai naik ke luar) + meja melengkung di tepi dalam panggung
    o.push({ cu: C.cu, cv: C.cv, r0, r1, y: C.rise * (k + 1), gap: 0 });
    o.push({ cu: C.cu, cv: C.cv, r0: r0 + 0.15, r1: r0 + 0.95, y: NaN, gap: C.gap });
  }
  return o;
};
export const GOV_ROOMS: readonly GovRoom[] = [
  {
    floor: 1,
    name: "Balai Pengadilan & Perpustakaan Negara",
    x: POCKET_X,
    z: -160,
    hu: 24,
    hv: 19,
    h: 10.5,
    spawn: { u: 0, v: 16.6, du: 0, dv: -1 },
    exitAt: [0, 18],
    stairAt: [20, -9.6],
    stairSpawn: { u: 20, v: -9.4, du: 0, dv: 1 },
    solid: [
      ...GOV_COLS.map(([u, v]) => gb(u - 0.8, u + 0.8, v - 0.8, v + 0.8)),
      // panggung hakim: meja penghakiman panjang + 3 kursi tinggi + STELE HUKUM di dinding belakang
      gb(-6, 6, -16.6, -15.6),
      gb(-6.5, 6.5, -19, -17.6),
      gb(-1.6, 1.6, -19, -18.2),
      // perpustakaan (kiri): rak tinggi di dinding kiri & 2 deret rak berdiri + 3 meja baca
      gb(-24, -22.6, -18, 18),
      gb(-21, -20.2, -16, -9),
      gb(-21, -20.2, 9, 16),
      gb(-18.6, -15.4, -7.2, -5.8),
      gb(-18.6, -15.4, -1.4, 0),
      gb(-18.6, -15.4, 4.4, 5.8),
      // ruang juru tulis pengadilan (kanan): rak dinding kanan, 4 meja tulis, peti arsip
      gb(22.6, 24, -4, 18),
      gb(16, 18.4, 0.8, 1.9),
      gb(16, 18.4, 6.4, 7.5),
      gb(19.8, 22.2, 0.8, 1.9),
      gb(19.8, 22.2, 6.4, 7.5),
      gb(16.6, 21.6, 12.6, 14),
      // TANGGA DALAM ke lantai 2 (sudut kanan belakang) + pagar
      gb(16.6, 24, -19, -11),
      // anglo dupa & guci di samping pintu, patung singa di kaki tangga
      gb(-5.4, -4.2, 16.6, 17.8),
      gb(4.2, 5.4, 16.6, 17.8),
      gb(-24, -19, -19, -17.6),
    ],
    rings: _councilRings(),
    decks: [
      // panggung hakim 3 anak tangga
      { u0: -8, u1: 8, v0: -19, v1: -15.4, y: 0.9 },
      { u0: -8.6, u1: 8.6, v0: -19, v1: -14.8, y: 0.6 },
      { u0: -9.2, u1: 9.2, v0: -19, v1: -14.2, y: 0.3 },
    ],
  },
  {
    floor: 2,
    name: "Administrasi Negara & Perbendaharaan",
    x: POCKET_X,
    z: -265,
    hu: 24,
    hv: 17,
    h: 9,
    spawn: { u: 0, v: 14.6, du: 0, dv: -1 },
    exitAt: [0, 16],
    stairAt: [20, -7.6],
    stairSpawn: { u: 20, v: -7.4, du: 0, dv: 1 },
    solid: [
      ...GOV_COLS.filter(([, v]) => Math.abs(v) < 14).map(([u, v]) =>
        gb(u - 0.8, u + 0.8, v - 0.8, v + 0.8),
      ),
      // ADMINISTRASI NEGARA (kiri): rak arsip dinding kiri & belakang, 6 meja juru tulis, meja kepala administrasi,
      //  meja peta wilayah, papan catatan sensus
      gb(-24, -22.6, -17, 17),
      gb(-22.6, -4, -17, -15.6),
      gb(-19.4, -16.4, 7.4, 8.6),
      gb(-11.4, -8.4, 7.4, 8.6),
      gb(-19.4, -16.4, 1.8, 3),
      gb(-11.4, -8.4, 1.8, 3),
      gb(-19.4, -16.4, -3.8, -2.6),
      gb(-11.4, -8.4, -3.8, -2.6),
      gb(-20.4, -15.6, -12.2, -10.6),
      gb(-10.4, -6.4, -12.4, -8.4),
      // PERBENDAHARAAN (kanan): rak buku besar dinding kanan, 4 meja hitung bertimbangan, meja bendahara agung,
      //  BRANKAS berjeruji (isi emas & perak), peti pajak
      gb(22.6, 24, -5, 17),
      gb(7.4, 10.6, 7.4, 8.8),
      gb(14.4, 17.6, 7.4, 8.8),
      gb(7.4, 10.6, 1.6, 3),
      gb(14.4, 17.6, 1.6, 3),
      gb(9.6, 15.4, -5.6, -4),
      gb(3.6, 15.6, -17, -10.6),
      gb(18.6, 21.8, 12.4, 14.2),
      // tangga dalam (turun ke lantai 1)
      gb(16.6, 24, -17, -9),
      // pagar pembatas rendah di sisi lorong tengah (celah di v −1.2..1.2)
      gb(-3, -2.4, -9, -1.2),
      gb(-3, -2.4, 1.2, 12),
      gb(2.4, 3, -9, -1.2),
      gb(2.4, 3, 1.2, 12),
    ],
    rings: [],
    decks: [{ u0: -21.6, u1: -14.4, v0: -15.6, v1: -9.4, y: 0.3 }],
  },
];
// ---------------------------------------------------------------- REVISI v74: RUANG DALAM RUMAH SAKIT URUK
/** Rumah sakit = BANGUNAN TERTUTUP: dari luar gedung beratap tinggi, masuk lewat pintu depan (tombol MASUK) ke "kantong"
 *  ruang dalam 60 × 40 m (x ≈ 1500, z ≈ 200, y = GOV_Y) — kerangka & tabrakan sama dengan Balai Pemerintahan (u, v).
 *  Pintu masuk di +v. Tata ruang terstruktur:
 *   · DEPAN (v 4…20): APOTEK (kiri, loket ke lobi) · LOBI & ADMINISTRASI (tengah, meja pendaftaran, bangku tunggu)
 *     · GAWAT DARURAT / IGD (kanan, 4 ranjang bertirai, troli obat)
 *   · KORIDOR (v 0…4) melintang
 *   · BELAKANG (v −20…0): RAWAT JALAN 1 & 2 (kiri, ruang periksa dokter) · RUANG ISTIRAHAT staf · RAWAT INAP (bangsal
 *     14 ranjang + meja jaga perawat) */
const W4 = 0.2;
const wU = (u0: number, u1: number, v: number) => gb(u0, u1, v - W4, v + W4);
const wV = (u: number, v0: number, v1: number) => gb(u - W4, u + W4, v0, v1);
/** zona ruang (untuk lantai, papan nama & HUD) */
export interface HospZone {
  id: "admin" | "pharmacy" | "er" | "hall" | "rj1" | "rj2" | "rest" | "ward";
  name: string;
  u0: number;
  u1: number;
  v0: number;
  v1: number;
}
export const HOSP_ZONES: readonly HospZone[] = [
  { id: "admin", name: "Lobi & Administrasi", u0: -10, u1: 10, v0: 4, v1: 20 },
  { id: "pharmacy", name: "Apotek", u0: -30, u1: -10, v0: 4, v1: 20 },
  { id: "er", name: "Gawat Darurat (IGD)", u0: 10, u1: 30, v0: 4, v1: 20 },
  { id: "hall", name: "Koridor", u0: -30, u1: 30, v0: 0, v1: 4 },
  { id: "rj1", name: "Rawat Jalan 1", u0: -30, u1: -21, v0: -20, v1: 0 },
  { id: "rj2", name: "Rawat Jalan 2", u0: -21, u1: -12, v0: -20, v1: 0 },
  { id: "rest", name: "Ruang Istirahat", u0: -12, u1: -2, v0: -20, v1: 0 },
  { id: "ward", name: "Rawat Inap", u0: -2, u1: 30, v0: -20, v1: 0 },
];
/** ranjang (u tengah, v tengah, arah kepala: −1 = kepala di −v / +1 = di +v / 2 = kepala di +u) */
export const HOSP_BEDS: readonly {
  u: number;
  v: number;
  head: -1 | 1 | 2;
  zone: HospZone["id"];
}[] = [
  ...[0.5, 3.7, 6.9, 10.1, 13.3, 16.5, 19.7, 22.9, 26.1].map((u) => ({
    u,
    v: -18.7,
    head: -1 as const,
    zone: "ward" as const,
  })),
  ...[0.5, 10.1, 13.3, 16.5, 26.6].map((u) => ({
    u,
    v: -1.3,
    head: 1 as const,
    zone: "ward" as const,
  })),
  ...[6.5, 10.2, 13.9, 17.6].map((v) => ({ u: 28.85, v, head: 2 as const, zone: "er" as const })),
  { u: -22.6, v: -18.7, head: -1 as const, zone: "rj1" as const },
  { u: -13.4, v: -18.7, head: -1 as const, zone: "rj2" as const },
  ...[-10, -7, -4].map((u) => ({ u, v: -18.7, head: -1 as const, zone: "rest" as const })),
];
const _bedBox = (b: (typeof HOSP_BEDS)[number]) =>
  b.head === 2
    ? gb(b.u - 1.15, b.u + 1.15, b.v - 0.55, b.v + 0.55)
    : gb(b.u - 0.55, b.u + 0.55, b.v - 1.1, b.v + 1.1);
export const HOSP_ROOM: GovRoom = {
  floor: 0,
  name: "Rumah Sakit Uruk",
  x: POCKET_X,
  z: 205,
  hu: 30,
  hv: 20,
  h: 7.2,
  spawn: { u: 0, v: 17.4, du: 0, dv: -1 },
  exitAt: [0, 19],
  // tak ada tangga dalam (satu lantai)
  stairAt: [999, 999],
  stairSpawn: { u: 0, v: 17.4, du: 0, dv: -1 },
  solid: [
    // dinding depan-zona (v = 4): apotek (pintu u −21.3…−18.7) · IGD (pintu u 18.7…21.3); lobi terbuka ke koridor
    wU(-30, -21.3, 4),
    wU(-18.7, -10, 4),
    wU(10, 18.7, 4),
    wU(21.3, 30, 4),
    // sekat apotek ↔ lobi (loket v 11…15) & IGD ↔ lobi (pintu lebar v 14…17.4)
    wV(-10, 4.2, 11),
    wV(-10, 15, 20),
    gb(-10.7, -9.3, 11, 15), // meja loket apotek
    wV(10, 4.2, 14),
    wV(10, 17.4, 20),
    // dinding belakang koridor (v = 0) berpintu: RJ1, RJ2, istirahat, rawat inap (2 pintu)
    wU(-30, -26.3, 0),
    wU(-23.7, -17.3, 0),
    wU(-14.7, -8.3, 0),
    wU(-5.7, 4, 0),
    wU(7.4, 20, 0),
    wU(23.4, 30, 0),
    // sekat ruang belakang
    wV(-21, -20, -0.2),
    wV(-12, -20, -0.2),
    wV(-2, -20, -0.2),
    // LOBI: meja pendaftaran, 4 bangku tunggu, pot tanaman
    gb(-5, 5, 8.4, 9.4),
    gb(-8.2, -3, 12.7, 13.3),
    gb(3, 8.2, 12.7, 13.3),
    gb(-8.2, -3, 15.3, 15.9),
    gb(3, 8.2, 15.3, 15.9),
    gb(-9.8, -8.8, 18.8, 19.8),
    gb(8.8, 9.8, 18.8, 19.8),
    // APOTEK: rak obat dinding belakang & depan, meja racik
    gb(-30, -29.2, 5, 19.5),
    gb(-28.8, -11, 19.2, 20),
    gb(-24, -19, 10, 12),
    // IGD: meja jaga & troli obat (ranjang di HOSP_BEDS)
    gb(12, 14.4, 6, 7.2),
    gb(23.9, 25.1, 18.4, 19.6),
    // RAWAT JALAN 1 & 2: meja dokter & lemari
    gb(-27.5, -24, -14, -13),
    gb(-30, -29.3, -18, -8),
    gb(-18.5, -15, -14, -13),
    gb(-12.9, -12.2, -18, -8),
    // RUANG ISTIRAHAT: meja makan & bangku, tempayan air
    gb(-8.5, -5.5, -11, -9.5),
    gb(-8.5, -5.5, -8.6, -8),
    gb(-3.4, -2.2, -6, -4.2),
    // RAWAT INAP: meja jaga perawat & lemari obat
    gb(27.6, 29.8, -12, -8),
    gb(29.2, 29.8, -16.2, -13.2),
    ...HOSP_BEDS.map(_bedBox),
  ],
  rings: [],
  decks: [],
};
/** zona ruang rumah sakit pada (u, v) */
export function hospZoneAt(u: number, v: number): HospZone | null {
  for (const Z of HOSP_ZONES) if (u >= Z.u0 && u < Z.u1 && v >= Z.v0 && v < Z.v1) return Z;
  return null;
}
/** semua ruang dalam berkerangka balai (balai pemerintahan 2 lantai + rumah sakit) */
export const INTERIOR_ROOMS: readonly GovRoom[] = [...GOV_ROOMS, HOSP_ROOM];
/** PINTU DEPAN RUMAH SAKIT (koordinat kota f, s): `at` = titik berdiri di depan pintu, `out` = titik keluar */
export function hospDoor() {
  const H = facilities().find((F) => F.id === "hospital")!;
  return {
    at: facPoint(H, -10.2, 0),
    out: facPoint(H, -10.9, 0),
    /** satu langkah menjauhi pintu (untuk arah hadap keluar) */
    away: facPoint(H, -11.9, 0),
    r: 3.2,
  };
}
/** REVISI v76: PINTU RAWAT INAP di belakang serambi IGD yang terbuka — berjalan masuk ke IGD langsung terbuka tanpa
 *  loading; hanya masuk ke ruang RAWAT INAP yang memakai layar loading transisi. */
export function hospErDoor() {
  const H = facilities().find((F) => F.id === "hospital")!;
  return {
    at: facPoint(H, -0.2, -21),
    out: facPoint(H, -1.2, -21),
    away: facPoint(H, -4.0, -21),
    r: 2.6,
  };
}
/** REVISI v75: pintu IGD di ruang dalam (dinding depan +v, u 18.4…21.6) */
export const HOSP_ER = {
  door: [18.4, 21.6] as const,
  spawn: { u: 20, v: 18.2, du: 0, dv: -1 },
  exitAt: [20, 19] as [number, number],
};
/** koordinat ruang (u, v) → dunia (x, z) */
export function govWorld(G: GovRoom, u: number, v: number): [number, number] {
  return [G.x + u * SX + v * FX, G.z + u * SZ + v * FZ];
}
/** dunia → koordinat ruang (u, v) */
export function govLocal(G: GovRoom, x: number, z: number): [number, number] {
  const dx = x - G.x,
    dz = z - G.z;
  return [dx * SX + dz * SZ, dx * FX + dz * FZ];
}
/** arah hadap dunia (yaw three.js) dari arah ruang (du, dv) */
export const govYaw = (du: number, dv: number) => Math.atan2(du * SX + dv * FX, du * SZ + dv * FZ);
/** ruang balai pemerintahan yang memuat titik dunia (x, z) — termasuk tebal dinding — atau null */
export function govAt(x: number, z: number): GovRoom | null {
  if (x < POCKET_X0) return null;
  // REVISI v74: termasuk ruang dalam rumah sakit
  for (const G of INTERIOR_ROOMS) {
    const [u, v] = govLocal(G, x, z);
    if (Math.abs(u) < G.hu + 1.5 && Math.abs(v) < G.hv + 1.5) return G;
  }
  return null;
}
/** tinggi lantai di dalam balai (panggung bertingkat & undakan hakim ikut dihitung) */
export function govFloorAt(G: GovRoom, u: number, v: number): number {
  const m = 0.35;
  if (Math.abs(u) > G.hu - m || Math.abs(v) > G.hv - m) return BLOCK;
  for (const b of G.solid)
    if (u > b.u0 - m && u < b.u1 + m && v > b.v0 - m && v < b.v1 + m) return BLOCK;
  let y = GOV_Y;
  for (const d of G.decks)
    if (u > d.u0 && u < d.u1 && v > d.v0 && v < d.v1) y = Math.max(y, GOV_Y + d.y);
  for (const R of G.rings) {
    const du = u - R.cu,
      dv = v - R.cv,
      r = Math.hypot(du, dv);
    if (Number.isNaN(R.y)) {
      if (r > R.r0 - m && r < R.r1 + m && Math.abs(Math.atan2(du, dv)) > R.gap) return BLOCK;
    } else if (r >= R.r0 && r < R.r1) y = Math.max(y, GOV_Y + R.y);
  }
  return y;
}
function govFloor(G: GovRoom, x: number, z: number) {
  const [u, v] = govLocal(G, x, z);
  return govFloorAt(G, u, v);
}
/** PINTU BALAI (koordinat kota f, s): lantai 1 = serambi berundak di kaki istana sisi kiri, lantai 2 = pintu di dinding
 *  teras 2 (di belakang Ruang Administrasi teras 1). `at` = titik berdiri di depan pintu, `out` = titik keluar. */
export const GOV_DOORS = {
  f1: { at: [0, -51.8] as [number, number], out: [0, -51.9] as [number, number], r: 3.4 },
  f2: { at: [0, -41.6] as [number, number], out: [0, -42.2] as [number, number], r: 3.2 },
};
/** serambi pintu lantai 1: landasan setinggi fondasi + 6 anak tangga turun ke halaman parit */
export const GOV_PORCH = { half: 5.2, s0: -49.98, land: -52.6, s1: -55.4, top: 2.75, n: 6 };

export function exploreFloor(x: number, z: number): number {
  const d = Math.hypot(x, z);
  if (x > POCKET_X0) {
    const H = homeAt(x, z);
    if (H) return homeFloor(H, x, z);
    // REVISI v71: balai pemerintahan istana (kantong 2 lantai)
    const G = govAt(x, z);
    if (G) return govFloor(G, x, z);
  }
  if (d > EXPLORE_R) return BLOCK;
  if (d < R + 1.4) return 0; // lantai arena
  // REVISI v22: geladak + ramp landai di kedua ujung (tinggi mengikuti yang digambar)
  const rb = riverBridgeY(x, z);
  if (!Number.isNaN(rb)) return rb;
  // REVISI v34: pelabuhan ikan (dermaga di atas air bisa diinjak, lapak & gudang padat)
  const hb = harborFloor(x, z);
  if (!Number.isNaN(hb)) return hb;
  if (riverDist(x, z) < RIVER_HALF_W + 1) return BLOCK;
  if (campSolid(x, z)) return BLOCK; // REVISI v36: tenda, api unggun & unta perkemahan kafilah padat
  for (const p of PONDS) {
    const px = Math.cos(p.a) * p.d,
      pz = Math.sin(p.a) * p.d;
    if (((x - px) / 1.25) ** 2 + (z - pz) ** 2 < (p.r + 2) ** 2) return BLOCK;
  }
  const lx = x - CX,
    lz = z - CZ,
    f = lx * FX + lz * FZ,
    s = lx * SX + lz * SZ;
  // REVISI v70: gerbang batas wilayah (palang & pagar sayap) padat — wilayah di baliknya belum dibuka
  if (borderGateAt(f, s)) return BLOCK;
  const c = cityFloor(f, s);
  if (c >= BLOCK) return c;
  if (Math.hypot(f, s) >= CITY_GROUND_R) return Math.max(0, groundY(x, z));
  // REVISI URUK HD v4: lantai = permukaan tanah yang DIGAMBAR (urukSurfaceY); benda/jembatan/teras di atasnya tetap menang
  const sy = urukSurfaceY(x, z);
  return Math.max(0, c === -Infinity ? sy : c <= CY + 1e-3 ? Math.min(c, sy) : c);
}
/** Hasil exploreStep dipakai ulang (zero-allocation); pemanggil langsung membongkar nilainya. */
const _stepOut: [number, number] = [0, 0];
// REVISI v25 (ZERO-LAG): kandidat geser = buffer statis (tanpa alokasi per frame)
const _cand = new Float64Array(16);
const _SLIDE = [0.52, -0.52, 1.05, -1.05, 1.48, -1.48].map(
  (a) => [Math.cos(a), Math.sin(a)] as const,
);
/** REVISI v25: titik aman terakhir (lantai valid) — dipakai bila pemain terdorong ke dalam benda padat */
const _safe = { x: NaN, z: NaN, y: 0 };
/** REVISI v25: 8 arah × 3 jarak (24 panggilan maks.) pengganti pemindaian darurat 0.6..30 m (±850 panggilan/frame) */
const _RESCUE_R = [0.8, 2.2, 4.5];
const _RESCUE_D = Array.from(
  { length: 8 },
  (_, k) => [Math.cos((k / 8) * TAU), Math.sin((k / 8) * TAU)] as const,
);
/** langkah pemain dari (ox,oz) ke (nx,nz) — tidak menembus dinding, bisa naik tangga, MENGGESER menyusuri dinding
 *  (juga dinding miring & melengkung) dan tidak pernah terjebak di dalam benda padat.
 *  REVISI v25: maks. ±10 panggilan exploreFloor per langkah normal, ±34 saat terjebak (dulu bisa > 800 → freeze). */
export function exploreStep(
  ox: number,
  oz: number,
  nx: number,
  nz: number,
  y: number,
): [number, number] {
  if (_boat) return boatStep(ox, oz, nx, nz);
  const out = _stepOut;
  const cur = exploreFloor(ox, oz);
  const stuck = cur >= BLOCK || cur - y > STEP_UP;
  if (!stuck) {
    _safe.x = ox;
    _safe.z = oz;
    _safe.y = cur;
  }
  // pagar tepi (tepi teras/kuil/bordes kini PUNYA balustrade batu yang terlihat; aturan terjun ini hanya cadangan)
  const ok = (x: number, z: number) => {
    const fl = exploreFloor(x, z);
    if (fl >= BLOCK) return false;
    if (!stuck && fl < cur - MAX_DROP) return false;
    return stuck ? fl - y <= STEP_UP || fl <= cur : fl - y <= STEP_UP;
  };
  if (ok(nx, nz)) return ((out[0] = nx), (out[1] = nz), out);
  const dx = nx - ox,
    dz = nz - oz,
    len = Math.hypot(dx, dz);
  if (len > 1e-6) {
    // geser: sumbu dunia, lalu arah diputar ±30°/±60°/±85° (menyusuri dinding miring/melengkung)
    _cand[0] = nx;
    _cand[1] = oz;
    _cand[2] = ox;
    _cand[3] = nz;
    for (let i = 0; i < _SLIDE.length; i++) {
      const [c, sn] = _SLIDE[i]!,
        k = Math.max(0.25, c);
      _cand[4 + i * 2] = ox + (dx * c - dz * sn) * k;
      _cand[5 + i * 2] = oz + (dx * sn + dz * c) * k;
    }
    for (let i = 0; i < 16; i += 2)
      if (ok(_cand[i]!, _cand[i + 1]!))
        return ((out[0] = _cand[i]!), (out[1] = _cand[i + 1]!), out);
  }
  if (!stuck) return ((out[0] = ox), (out[1] = oz), out);
  // terjebak (mis. terdorong skill ke dalam dinding/air): cari titik bebas terdekat (murah), lalu titik aman terakhir
  for (const rad of _RESCUE_R)
    for (const [c, sn] of _RESCUE_D) {
      const cx = ox + c * rad,
        cz = oz + sn * rad,
        fl = exploreFloor(cx, cz);
      if (fl < BLOCK && fl - y <= STEP_UP) return ((out[0] = cx), (out[1] = cz), out);
    }
  if (
    !Number.isNaN(_safe.x) &&
    Math.hypot(_safe.x - ox, _safe.z - oz) < 40 &&
    exploreFloor(_safe.x, _safe.z) < BLOCK
  )
    return ((out[0] = _safe.x), (out[1] = _safe.z), out);
  return ((out[0] = ox), (out[1] = oz), out);
}
/** REVISI v25 (LERENG TANGGA MULUS): tinggi pijakan VISUAL — di anak tangga mengikuti garis kemiringan tangga secara
 *  menerus (tidak pernah di bawah puncak anak tangga yang diinjak → kaki tak terbenam), di bordes/teras/aula = bidang datar
 *  bordes itu sendiri (dikunci, tanpa interpolasi jatuh). Tabrakan tetap memakai exploreFloor (puncak anak tangga). */
/** REVISI v38 (PASIF WUJUD BAYANGAN FIRMAN): tinggi puncak yang bisa DIPIJAK DARI UDARA di titik dunia (x,z) —
 *  lantai biasa bila bisa dijalani; atap rumah/kios/menara/aula (puncak kotak tabrakan), puncak tembok kota, atau
 *  permukaan air (berdiri di atas air dengan sigil bayangan). Tidak pernah BLOCK. */
export function perchY(x: number, z: number): number {
  const fl = exploreFloor(x, z);
  if (fl < BLOCK) return exploreRideY(x, z);
  const [f, s] = toLocal(x, z);
  const r = Math.hypot(f, s);
  let y = 0;
  if (r < WALL_R + 60) {
    y = CY;
    if (Math.abs(r - WALL_R) < WALL_T / 2 + 0.6) y = Math.max(y, CY + WALL_H);
    const L = urukLayout(),
      gi = Math.floor(f / L.CELL) + L.O,
      gj = Math.floor(s / L.CELL) + L.O;
    if (gi >= 0 && gj >= 0 && gi < L.N && gj < L.N)
      for (const i of L.grid[gi * L.N + gj]!) {
        const b = L.boxes[i]!;
        if (b.top < BLOCK && inBox(b, f, s)) y = Math.max(y, b.top);
      }
    for (const t of ZIG.tiers)
      if (Math.abs(f) <= t.half && Math.abs(s) <= t.half) y = Math.max(y, CY + t.top);
  }
  return y;
}
export function exploreRideY(x: number, z: number): number {
  if (_boat) return BOAT_DECK_Y;
  const fl = exploreFloor(x, z);
  if (fl >= BLOCK) return fl;
  const lx = x - CX,
    lz = z - CZ,
    f = lx * FX + lz * FZ,
    s = lx * SX + lz * SZ;
  const as = Math.abs(s),
    Z = ZIG;
  let ramp = NaN;
  if (as < Z.stair.w && f >= Z.stair.f1 && f < Z.stair.f0) {
    const k = ((Z.stair.f0 - f) / (Z.stair.f0 - Z.stair.f1)) * Z.stair.n;
    ramp = CY + (Z.stair.top * Math.min(Z.stair.n, k + 1)) / Z.stair.n;
  } else {
    for (const st of SIDE_STAIRS)
      if (f >= st.f0 && f < st.f1 && as > st.s1 && as < st.s0) {
        const k = ((st.s0 - as) / (st.s0 - st.s1)) * st.n;
        ramp = CY + st.y0 + ((st.top - st.y0) * Math.min(st.n, k + 1)) / st.n;
        break;
      }
    const T = TEMPLE,
      S2 = T.stair;
    if (Number.isNaN(ramp) && Math.abs(s - T.s) < S2.w && f < S2.f0 && f >= S2.f1) {
      const k = ((S2.f0 - f) / (S2.f0 - S2.f1)) * S2.n;
      ramp = CY + (S2.top * Math.min(S2.n, k + 1)) / S2.n;
    }
  }
  // REVISI v74: tangga tembok kota
  if (Number.isNaN(ramp)) {
    const rr = Math.hypot(f, s);
    if (rr >= WALL_STAIR.r0 - 0.1 && rr <= WALL_STAIR.r1 + 0.1)
      ramp = wallStairRamp(rr, Math.atan2(s, f));
  }
  // hanya bila lantai memang anak tangga itu (bukan benda/jembatan di atasnya)
  if (!Number.isNaN(ramp) && Math.abs(ramp - fl) <= 0.45) return Math.max(fl, ramp);
  return fl;
}
/** pembatas kasar (dipakai skill/dash yang memanggil constrainTerrain) */
export function exploreClamp(x: number, z: number) {
  // REVISI v28: di dalam rumah pribadi tidak dijepit ke batas padang pasir (dinding ruang menahan langkah)
  if (homeAt(x, z) || govAt(x, z)) return { x, z };
  const l = Math.hypot(x, z),
    k = l > EXPLORE_R ? EXPLORE_R / l : 1;
  return { x: x * k, z: z * k };
}
/** REVISI v25 (FRUSTUM NPC): arah pandang kamera (dunia, dinormalkan di bidang XZ) — diisi world.ts tiap frame,
 *  dipakai urukLife untuk MEMBEKUKAN hitungan matriks warga/prajurit/kereta di belakang punggung kamera. */
export const urukView = { dx: 0, dz: -1, set: false };
export function setUrukView(dx: number, dz: number) {
  const l = Math.hypot(dx, dz);
  if (l < 1e-4) return;
  urukView.dx = dx / l;
  urukView.dz = dz / l;
  urukView.set = true;
}
let _explore = false;
export function setExploreActive(on: boolean) {
  _explore = on;
}
export function exploreActive() {
  return _explore;
}
/** nama lokasi untuk HUD (kunci teks Indonesia, diterjemahkan HUD) */
export function exploreZone(x: number, z: number): string {
  const d = Math.hypot(x, z);
  const hm = homeAt(x, z);
  if (hm) return hm.name;
  const gv = govAt(x, z);
  if (gv) return gv.name;
  if (d < R + 3) return "Arena Oasis Enkidu";
  const [f, s] = toLocal(x, z),
    r = Math.hypot(f, s);
  if (inPalaceHall(f, s)) return "Aula Singgasana Raja Gilgamesh";
  if (inAdminHall(f, s)) return "Ruang Administrasi Istana";
  if (Math.abs(f) < ZIG.tiers[0]!.half + 2 && Math.abs(s) < ZIG.tiers[0]!.half + 2)
    return "Istana Raja Gilgamesh";
  if (f > ZIG.tiers[0]!.half && f < ZIG.stair.f0 && Math.abs(s) < 12) return "Tangga Agung Istana";
  if (Math.max(Math.abs(f), Math.abs(s)) < MOAT.o + 2) return "Parit Istana";
  for (const g of GARDENS)
    if (Math.abs(f - g.f) < 16 && Math.abs(s - g.s) < 16) return "Taman Gantung Uruk";
  if (Math.abs(f - TEMPLE.f) < TEMPLE.half + 4 && Math.abs(s - TEMPLE.s) < TEMPLE.half + 4)
    return "Kuil Agung Anu";
  if (r < CANAL.r1 + 2) return "Alun-alun Istana";
  if (Math.abs(r - WALL_R) < 26 && Math.abs(s) < 22 && f > 0) return "Gerbang Ishtar";
  // REVISI v70/v72: fasilitas umum (kini di dalam tembok) & wilayah perbatasan
  const fac = facilityAt(f, s, 3);
  if (fac) return fac.name;
  // REVISI TAHAP 1: kavling kosong lapis 3 & jalan lingkar luar
  const pl = plotAt(f, s, 1);
  if (pl) return pl.name;
  if (r < WALL_R && r > OUTER_RING.r0 && r < OUTER_RING.r1 && !(f > 0 && Math.abs(s) < 34))
    return "Jalan Lingkar Luar Uruk";
  if (r < WALL_R) return f > MARKET_AVE.f0 && Math.abs(s) < 32 ? "Pasar Gerbang Uruk" : "Kota Uruk";
  if (tombSiteAt(f, s)) return TOMB_SITE.name;
  const bg = borderGateNear(f, s);
  if (bg) return `Gerbang Batas ${bg.region} — wilayah belum dibuka`;
  if (onRiverBridge(x, z)) return "Jembatan Sungai Eufrat";
  if (riverDist(x, z) < RIVER_HALF_W + 26) return "Tepi Sungai Eufrat";
  if (borderRoadMask(f, s) > 0.3) return "Jalan Perbatasan";
  if (r < FLAT_R) return "Ladang, Sawah & Kebun Kurma Uruk";
  if (roadMask(x, z) > 0.3) return "Jalan Prosesi Uruk";
  if (pondAt(x, z) > 0.2) return "Oasis";
  return d > EXPLORE_R - 40 ? "Batas Padang Pasir" : "Padang Pasir";
}

// ---------------------------------------------------------------- RUTE NPC (warga, kereta kuda, patroli prajurit)
/** y: tinggi tetap (mis. di atas tembok); bila kosong tinggi dihitung dari lantai */
export type Route = { pts: [number, number][]; loop: boolean; y?: number };
const arc = (r: number, a0: number, a1: number, n: number): [number, number][] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return toWorld(Math.cos(a) * r, Math.sin(a) * r);
  });
let _routes: {
  walk: Route[];
  cart: Route[];
  patrol: Route[];
  noble: Route[];
  water: Route[];
  /** REVISI v35: pembeli ikan — lapak pelabuhan → gerbang samping → rumah di dalam kota */
  fish: Route[];
} | null = null;
export function urukRoutes() {
  if (_routes) return _routes;
  const MR = (MOAT.o + CANAL.r0) / 2 + 3; // pelataran istana (antara parit & kanal)
  const walk: Route[] = [
    { pts: arc(RING_STREET.r0 + 2.2, 0, TAU, 180), loop: true },
    { pts: arc(RING_STREET.r1 - 2.2, TAU, 0, 180), loop: true },
    { pts: arc(MR + 12, 0.2, PI - 0.25, 70), loop: false },
    { pts: arc(MR + 12, -0.2, -PI + 0.25, 70), loop: false },
    { pts: arc(MR + 18, 0.75, 2.2, 40), loop: false },
    { pts: arc(MR + 18, -0.75, -2.2, 40), loop: false },
    // jalan raya: gerbang → jembatan kanal → pelataran
    {
      pts: [
        toWorld(WALL_R - 8, 4.5),
        toWorld(CANAL.r1 + 2, 4.5),
        toWorld(CANAL.r0 - 3, 4.5),
        toWorld(ZIG.stair.f0 + 2, 4.5),
      ],
      loop: false,
    },
    {
      pts: [
        toWorld(WALL_R - 8, -4.5),
        toWorld(CANAL.r1 + 2, -4.5),
        toWorld(CANAL.r0 - 3, -4.5),
        toWorld(ZIG.stair.f0 + 2, -4.5),
      ],
      loop: false,
    },
    // rakyat & pelayan naik-turun TANGGA AGUNG ke aula singgasana di puncak istana
    {
      pts: [
        toWorld(ZIG.stair.f0 + 4, 2.4),
        toWorld(ZIG.stair.f1 - 1, 2.4),
        toWorld(PALACE.f1 + 2.5, 2.4),
      ],
      loop: false,
    },
    {
      pts: [
        toWorld(ZIG.stair.f0 + 4, -2.4),
        toWorld(ZIG.stair.f1 - 1, -2.4),
        toWorld(PALACE.f1 + 2.5, -2.4),
      ],
      loop: false,
    },
    { pts: [toWorld(MARKET_GATE.f0 + 2, -26), toWorld(MARKET_GATE.f0 + 2, 26)], loop: false },
    { pts: [toWorld(MARKET_AVE.f0 + 14, -11), toWorld(MARKET_AVE.f0 + 14, 11)], loop: false },
    { pts: [toWorld(MARKET_AVE.f0 + 2, 8), toWorld(MARKET_AVE.f1, 8)], loop: false },
    { pts: [toWorld(MARKET_AVE.f0 + 2, -8), toWorld(MARKET_AVE.f1, -8)], loop: false },
  ];
  for (const a of RADIAL) {
    const c = Math.cos(a),
      sn = Math.sin(a);
    walk.push({
      pts: [
        toWorld(c * (RING_STREET.r1 + 2), sn * (RING_STREET.r1 + 2)),
        toWorld(c * (WALL_R - 9), sn * (WALL_R - 9)),
      ],
      loop: false,
    });
    if (Math.abs(a) !== PI && Math.abs(Math.abs(a) - PI / 2) > 0.01)
      walk.push({
        pts: [
          toWorld(c * (CANAL.r1 + 4), sn * (CANAL.r1 + 4)),
          toWorld(c * (RING_STREET.r0 - 2), sn * (RING_STREET.r0 - 2)),
        ],
        loop: false,
      });
  }
  // jalan prosesi di luar kota (arena ↔ jembatan sungai ↔ gerbang)
  const road = (lat: number, d0: number, d1: number): [number, number][] => [
    [CDX * d0 - CDZ * lat, CDZ * d0 + CDX * lat],
    [CDX * d1 - CDZ * lat, CDZ * d1 + CDX * lat],
  ];
  walk.push(
    { pts: road(4.6, R + 8, GATE_D - 7), loop: false },
    { pts: road(-4.6, R + 8, GATE_D - 7), loop: false },
  );
  // jalan keliling luar tembok & pematang sawah
  walk.push({ pts: arc(WALL_R + 10, 0.15, TAU - 0.15, 180), loop: false });
  walk.push(
    { pts: arc(FIELD.r0 + 13, 0.2, 2.1, 80), loop: false },
    { pts: arc(FIELD.r0 + 13, -0.2, -2.1, 80), loop: false },
  );
  const cart: Route[] = [
    {
      pts: [...road(3.2, R + 10, GATE_D - 2), toWorld(WALL_R - 8, 3.2), toWorld(CANAL.r1 + 4, 3.2)],
      loop: false,
    },
    {
      pts: [
        ...road(-3.2, R + 30, GATE_D - 2),
        toWorld(WALL_R - 8, -3.2),
        toWorld(CANAL.r1 + 4, -3.2),
      ],
      loop: false,
    },
    { pts: arc((RING_STREET.r0 + RING_STREET.r1) / 2, 0, TAU, 200), loop: true },
    { pts: arc(WALL_R + 11.5, 0.17, TAU - 0.17, 200), loop: false },
    { pts: arc(WALL_R + 8.5, TAU - 0.17, 0.17, 200), loop: false },
  ];
  // PATROLI PRAJURIT: di atas tembok, jalan melingkar, pelataran istana & jalan raya
  const wy = CY + WALL_H;
  const patrol: Route[] = [
    { pts: arc(WALL_R - 0.6, 0.12, 2.2, 90), loop: false, y: wy },
    { pts: arc(WALL_R - 0.6, -0.12, -2.2, 90), loop: false, y: wy },
    { pts: arc(WALL_R - 0.6, 2.5, PI + 0.6, 60), loop: false, y: wy },
    {
      pts: arc((RING_STREET.r0 + RING_STREET.r1) / 2 - 1.2, PI / 2, -PI / 2 + TAU, 140),
      loop: false,
    },
    // REVISI URUK HD v6: patroli pelataran memutar di depan Kuil Agung Anu (dulu menembus bangunan kuil)
    // REVISI v23: patroli pelataran di r 110 (dulu r 97 → menembus sudut parit & kolam taman)
    { pts: arc(110, 0.25, PI - 0.36, 80), loop: false },
    { pts: arc(110, -0.25, -PI + 0.36, 80), loop: false },
    // REVISI GERBANG: patroli lurus di TENGAH jalan prosesi di balik Gerbang Ishtar dihapus (menghalangi jalan masuk)
  ];
  // REVISI URUK HD v3: BANGSAWAN menyeberangi 6 jembatan lengkung kanal (berhenti & membungkuk ke puncak istana)
  const noble: Route[] = RING_BRIDGES.filter((a) => a !== 0).map((a) => ({
    pts: [
      toWorld(Math.cos(a) * (MR + 10), Math.sin(a) * (MR + 10)),
      toWorld(Math.cos(a) * (RING_STREET.r0 - 3), Math.sin(a) * (RING_STREET.r0 - 3)),
    ],
    loop: false,
  }));
  noble.push({ pts: [toWorld(MR + 8, 2), toWorld(WALL_R - 12, 2)], loop: false });
  for (const a of CANAL.spokes) {
    const c = Math.cos(a),
      sn = Math.sin(a);
    const q = (lat: number) =>
      toWorld(c * SPOKE_BRIDGE_R - sn * lat, sn * SPOKE_BRIDGE_R + c * lat);
    noble.push({ pts: [q(-24), q(24)], loop: false });
  }
  // PEMBAWA AIR: dari tepi kanal (mengisi guci) menyusuri jalan radial ke rumah-rumah
  const water: Route[] = RADIAL.filter(
    (a) => Math.abs(a) !== PI && Math.abs(Math.abs(a) - PI / 2) > 0.01,
  ).map((a) => ({
    pts: [
      toWorld(Math.cos(a) * (CANAL.r1 + 2.2), Math.sin(a) * (CANAL.r1 + 2.2)),
      toWorld(Math.cos(a) * (WALL_R - 12), Math.sin(a) * (WALL_R - 12)),
    ],
    loop: false,
  }));
  // REVISI v35: PEMBELI IKAN pulang dari pelabuhan (dekat gerbang samping kanan) lewat gerbang ke rumah-rumah
  const fish: Route[] = [];
  {
    const H = harborFrame(),
      GA = (3 * PI) / 4;
    const L2W = (r: number, a: number) => toWorld(Math.cos(a) * r, Math.sin(a) * r);
    const ends = [
      [WALL_R - 13, GA + 0.0],
      [WALL_R - 13, GA - 0.05],
      [WALL_R - 13, GA + 0.05],
      [WALL_R - 26, GA],
    ] as const;
    const starts = [-10, -5, 14, 19];
    ends.forEach(([er, ea], i) => {
      const H0 = harborPoint(H.rb - 4.4, starts[i]!);
      // lorong depan lapak → lorong tengah (t≈0.9, bebas gudang & rak) → keluar dari belakang dermaga batu
      const pts: [number, number][] = [
        H0,
        harborPoint(H.rb - 4.4, 0.9),
        harborPoint(H.quay.u0 + 1.2, 0.9),
        harborPoint(H.quay.u0 - 3, 0.9),
      ];
      const a0 = HARBOR_A,
        a1 = GA,
        rr = WALL_R + 9;
      pts.push(L2W(rr, a0));
      for (let k = 1; k <= 6; k++) pts.push(L2W(rr, a0 + ((a1 - a0) * k) / 6));
      pts.push(L2W(WALL_R + 2, GA), L2W(WALL_R - 6, GA), L2W(WALL_R - 13, GA));
      if (er < WALL_R - 13) pts.push(L2W(er, ea));
      else if (ea !== GA) pts.push(L2W(er, ea));
      // potong rute di titik pertama yang tidak bisa dipijak (aman: warga tak pernah menembus benda/air)
      const ok: [number, number][] = [pts[0]!];
      outer: for (let j = 1; j < pts.length; j++) {
        const [ax, az] = ok[ok.length - 1]!,
          [bx, bz] = pts[j]!;
        const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 1.2));
        for (let k = 1; k <= n; k++)
          if (exploreFloor(ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n) >= BLOCK)
            break outer;
        ok.push(pts[j]!);
      }
      if (ok.length >= 8) fish.push({ pts: ok, loop: false });
    });
  }
  _routes = { walk, cart, patrol, noble, water, fish };
  return _routes;
}

// ---------------------------------------------------------------- PERCAKAPAN SINGKAT (muncul di HUD saat mendekat)
const TALK = {
  king: [
    "Gilgamesh: Hmph. Rakyat jelata berani menghadap Raja Uruk? Bicaralah — aku sedang senggang.",
    "Gilgamesh: Segala harta di dunia ini milikku. Termasuk kota yang sedang kau jelajahi.",
    "Gilgamesh: Enkidu? Hah… satu-satunya yang pantas berdiri sejajar denganku.",
  ],
  siduri: [
    "Siduri: Selamat datang di istana. Mohon jaga sikap di hadapan Raja.",
    "Siduri: Lempeng ini berisi catatan panen. Uruk makmur tahun ini berkat kanal-kanal baru.",
    "Siduri: Anggur di piala emas ini untuk Raja. Beliau sedang menunggu kabar dari Enkidu.",
  ],
  guard: ["Penjaga: Hormat bagi Raja Gilgamesh! Jangan membuat keributan di kota."],
  vendor: [
    "Pedagang: Kurma manis dari kebun Eufrat! Bir jelai segar, hanya dua syikal!",
    "Pedagang: Kain wol celup lazuardi — warna kesukaan para bangsawan!",
  ],
  top: [
    "Teras Puncak Istana — seluruh Kerajaan Uruk & lingkar Sungai Eufrat terbentang di bawah kakimu.",
  ],
  bridge: [
    "Tukang perahu: Sungai Eufrat memeluk Uruk dari segala arah — hanya lewat jembatan inilah musuh bisa mendekat.",
  ],
  garden: [
    "Tukang kebun: Air kanal dinaikkan ke tiap teras — karena itulah taman ini seolah tergantung di udara.",
  ],
  farmer: ["Petani: Sawah ini dialiri parit dari Eufrat. Panen jelai & gandum tahun ini melimpah!"],
  enkidu: [
    "Enkidu: Kota ini ramai sekali… Aku suka mendengar tawa anak-anak di tepi kanal.",
    "Enkidu: Gilgamesh pasti sedang bosan di singgasananya. Kalau kau bertemu dia, bilang aku sedang jalan-jalan.",
    "Enkidu: Aku lahir dari tanah liat. Debu jalanan Uruk terasa seperti rumah bagiku.",
    "Enkidu: Rantai-rantaiku tertidur hari ini. Di kota, aku hanyalah pengembara biasa.",
  ],
  noble: ["Bangsawan: Setiap pagi kami membungkuk ke arah puncak istana — tanda hormat bagi Raja."],
  sweeper: ["Warga: Jalan depan rumah harus bersih sebelum prosesi lewat!"],
};
// REVISI URUK HD v3: ENKIDU berlalu-lalang di kota — posisinya dilaporkan tiap frame oleh urukLife
let _enk: [number, number, number] | null = null;
/** dipanggil urukLife: posisi lokal (f, s) & tinggi Enkidu kota; null = sedang tak terlihat (berpindah lewat cahaya hijau) */
export function setUrukEnkidu(p: [number, number, number] | null) {
  _enk = p;
}
export function urukEnkidu() {
  return _enk;
}
/** baris percakapan untuk HUD ("" bila tidak ada yang diajak bicara) */
export function exploreTalk(x: number, z: number, time: number): string {
  const [f, s] = toLocal(x, z);
  const pick = (a: string[]) => a[Math.floor(time / 6) % a.length]!;
  const P2 = PALACE;
  // Raja, Siduri & penjaga istana ada di aula PUNCAK — hanya bicara bila pemain juga di atas
  const top = exploreFloor(x, z) > P2.floorY - 3;
  if (
    _enk &&
    Math.hypot(f - _enk[0], s - _enk[1]) < 4.5 &&
    Math.abs(exploreFloor(x, z) - _enk[2]) < 3
  )
    return pick(TALK.enkidu);
  if (top) {
    if (Math.hypot(f - P2.siduri.f, s - P2.siduri.s) < 3.5) return pick(TALK.siduri);
    if (Math.hypot(f - P2.throne.f, s - P2.throne.s) < 11 && inPalaceHall(f, s))
      return pick(TALK.king);
    for (const [gf, gs] of P2.guards) if (Math.hypot(f - gf, s - gs) < 3) return pick(TALK.guard);
  }
  if (onRiverBridge(x, z)) return pick(TALK.bridge);
  for (const sd of [-1, 1])
    if (Math.hypot(f - (WALL_R + 9), s - sd * 7.5) < 3.5) return pick(TALK.guard);
  for (const st of urukLayout().stalls)
    if (Math.hypot(f - st.f, s - st.s) < 3.8) return pick(TALK.vendor);
  for (const g of GARDENS)
    if (Math.abs(f - g.f) < 15 && Math.abs(s - g.s) < 15) return pick(TALK.garden);
  if (top && Math.abs(f) < ZIG.tiers[2]!.half && Math.abs(s) < ZIG.tiers[2]!.half)
    return pick(TALK.top);
  const r = Math.hypot(f, s);
  if (r > FIELD.r0 && r < FLAT_R && Math.floor(time / 9) % 3 === 0) return pick(TALK.farmer);
  return "";
}
// ---------------------------------------------------------------- REVISI v35: RENCANA IRIGASI TERSAMBUNG
/** Saluran irigasi ladang: parit keliling (RD) + saluran radial ke Sungai Eufrat. REVISI v35: dulu sebagian parit
 *  keliling terputus jalan/gerbang/pelabuhan menjadi ruas yang TIDAK punya saluran ke sungai, dan potongan saluran radial
 *  di balik jalan menggantung tanpa sumber air. Kini direncanakan & DIBUKTIKAN tersambung: tiap ruas parit keliling punya
 *  ≥1 saluran radial yang mengalir ke sungai (ditambah saluran pengumpan bila perlu), saluran yang dilintasi jalan
 *  disambung gorong-gorong batu, dan potongan yang tetap tak tersambung tidak digambar. */
export const IRR = { RD: FIELD.r0 - 2.6, RE: FLAT_R - 11, HW: 0.9, NR: 360, culvert: 14 };
export function irrigationBlocked(f: number, s2: number): boolean {
  const rr = Math.hypot(f, s2),
    th = Math.atan2(s2, f);
  if (Math.abs(th) < FRONT_SAND + 0.04) return true;
  if (f > 0 && Math.abs(s2) < 16) return true;
  for (const gt of GATES)
    if (!gt.main && Math.cos(th - gt.a) > 0 && Math.abs(rr * Math.sin(th - gt.a)) < gt.w + 5)
      return true;
  if (harborAt(f, s2, 3)) return true;
  // REVISI v70: parit irigasi berhenti di pagar rumah sakit & barak (tidak menembus bangunan)
  if (facilityAt(f, s2, 2.5)) return true;
  if (customsTrackAt(f, s2, 1.5)) return true; // REVISI v80
  const [x, z] = toWorld(f, s2);
  return bridgeCorridor(x, z) > 0.05;
}
export interface IrrPiece {
  r0: number;
  r1: number;
  riverStart: boolean;
  riverEnd: boolean;
}
export interface IrrRadial {
  a: number;
  pieces: IrrPiece[];
  culverts: [number, number][];
  sluices: number[];
}
function scanRadial(a: number) {
  const c = Math.cos(a),
    sn = Math.sin(a);
  const pieces: IrrPiece[] = [];
  let r0: number | null = null,
    prevRiver = false,
    startRiver = false;
  for (let rr = IRR.RD; rr <= IRR.RE; rr += 1) {
    const f = c * rr,
      s2 = sn * rr;
    const [x, z] = toWorld(f, s2);
    const inRiver = riverDist(x, z) < RIVER_HALF_W + 7.5;
    const ok = !inRiver && !irrigationBlocked(f, s2);
    if (ok && r0 === null) {
      r0 = rr;
      startRiver = prevRiver;
    }
    if (!ok && r0 !== null) {
      if (rr - r0 > 1) pieces.push({ r0, r1: rr, riverStart: startRiver, riverEnd: inRiver });
      r0 = null;
    }
    prevRiver = inRiver;
  }
  if (r0 !== null && IRR.RE - r0 > 1)
    pieces.push({ r0, r1: IRR.RE, riverStart: startRiver, riverEnd: false });
  return pieces;
}
/** komponen potongan yang tersambung (lewat gorong-gorong ≤ IRR.culvert m) */
function radialComponents(pieces: IrrPiece[]) {
  const comp: number[][] = [];
  pieces.forEach((p, i) => {
    const prev = pieces[i - 1];
    if (prev && !prev.riverEnd && !p.riverStart && p.r0 - prev.r1 <= IRR.culvert)
      comp[comp.length - 1]!.push(i);
    else comp.push([i]);
  });
  return comp;
}
let _irr: { ring: [number, number][]; radials: IrrRadial[] } | null = null;
export function irrigationPlan() {
  if (_irr) return _irr;
  const { RD, NR } = IRR;
  // ruas parit keliling (indeks sel 0..NR-1, bisa melingkar)
  const open = Array.from({ length: NR }, (_, i) => {
    const am = ((i + 0.5) / NR) * TAU;
    return !irrigationBlocked(Math.cos(am) * RD, Math.sin(am) * RD);
  });
  const segs: [number, number][] = [];
  const first = open.indexOf(false);
  if (first < 0) segs.push([0, NR]);
  else
    for (let k = 1, i0 = -1; k <= NR; k++) {
      const i = (first + k) % NR;
      if (open[i] && i0 < 0) i0 = first + k;
      if ((!open[i] || k === NR) && i0 >= 0) {
        segs.push([i0, first + k + (open[i] ? 1 : 0)]);
        i0 = -1;
      }
    }
  const segOf = (a: number) => {
    const ci = Math.floor(((((a / TAU) % 1) + 1) % 1) * NR);
    return segs.findIndex(([s0, s1]) => (ci >= s0 && ci < s1) || (ci + NR >= s0 && ci + NR < s1));
  };
  // saluran radial dasar (16, di garis pematang) + pengumpan bagi ruas tanpa saluran ke sungai
  const cand = Array.from({ length: 16 }, (_, k) => (k / 16) * TAU - PI + 0.6 / FIELD.r0);
  const info = (a: number) => {
    const pieces = scanRadial(a);
    const comps = radialComponents(pieces);
    const ringComp = comps.find((cp) => pieces[cp[0]!]!.r0 === RD) ?? null;
    const wet = (cp: number[]) => cp.some((i) => pieces[i]!.riverStart || pieces[i]!.riverEnd);
    return { a, pieces, comps, ringComp, wet, seg: segOf(a) };
  };
  const rad = cand.map(info);
  const segWet = segs.map((_, si) =>
    rad.some((r) => r.seg === si && r.ringComp && r.wet(r.ringComp)),
  );
  segs.forEach(([s0, s1], si) => {
    if (segWet[si]) return;
    // cari sudut pengumpan di dalam ruas (dari tengah ke tepi) yang mengalir langsung ke sungai
    const n = s1 - s0,
      mid = (s0 + s1) / 2;
    for (let d = 0; d < n / 2 - 1; d += 1)
      for (const sd of [1, -1]) {
        const a = ((mid + sd * d) / NR) * TAU;
        const r = info(a);
        if (r.seg === si && r.ringComp && r.wet(r.ringComp)) {
          rad.push(r);
          segWet[si] = true;
          return;
        }
      }
  });
  const radials: IrrRadial[] = [];
  for (const r of rad) {
    const keep: number[] = [];
    for (const cp of r.comps) {
      const ringAttached = cp === r.ringComp && r.seg >= 0 && segWet[r.seg]!;
      if (r.wet(cp) || ringAttached) keep.push(...cp);
    }
    const pieces = keep.map((i) => r.pieces[i]!);
    const culverts: [number, number][] = [];
    for (let i = 1; i < pieces.length; i++) {
      const p = pieces[i - 1]!,
        q = pieces[i]!;
      if (!p.riverEnd && !q.riverStart && q.r0 - p.r1 <= IRR.culvert) culverts.push([p.r1, q.r0]);
    }
    const sluices = pieces.filter((p) => p.riverEnd).map((p) => p.r1);
    if (pieces.length) radials.push({ a: r.a, pieces, culverts, sluices });
  }
  const ring = segs
    .filter((_, si) => segWet[si])
    .map(([s0, s1]) => [(s0 / NR) * TAU, (s1 / NR) * TAU] as [number, number]);
  _irr = { ring, radials };
  return _irr;
}