// REVISI v88 — 2 Sayap → "Gerbang Pemburu": portal ACAK muncul mengepung musuh (kiri, kanan, atas, bawah tanah, belakang)
//   dan terus MENGEJAR musuh sejauh apa pun; 1 Busur Punggung kini portal tersusun rapi membentuk BUSUR 2 lapis;
//   7 Orbit → "Taring Enkidu": 4 portal melepas rantai Enkidu bertombak yang MENGEJAR sangat jauh (meliuk seperti
//   skill boss Enkidu), MENUSUK, melilit sasaran lalu ditarik dan berburu lagi; 8 Semburan Tanah dirombak: tiap portal
//   menyemburkan KIPAS 3 tombak, dan di kaki musuh muncul LINGKAR 8 tombak menyilang + TOMBAK RAKSASA yang meledak;
//   portal di tanah (Rantai Enkidu dll.) kini rebah rata di atas tanah — tidak lagi tenggelam.
// REVISI v87 — Sayap acak di semua sudut, Bola 360° lebih rapat + ledakan api besar (portal lenyap saat meledak),
//   Lorong Langit 2 gelombang + pedang raksasa penutup, Semburan Tanah melesat tinggi ke langit, Fokus Bintang ledakan api besar,
//   Rantai Enkidu LURUS portal-ke-portal (atas→tanah & tanah→atas), tata letak tombol 2 baris rapi.
// REVISI v86 — GUDANG HARTA GATE OF BABYLON (jurus tambahan Gilgamesh playable), dirombak sesuai permintaan:
//   1 Busur Punggung   — 16 portal ACAK di belakang Gilgamesh (jarak antarportal dijaga, tidak menumpuk); tombak
//                        PENETRASI tinggi menembus semua musuh di lintasannya
//   2 Gerbang Pemburu  — (REVISI v88) portal acak MENGEPUNG musuh dari segala sisi & mengejarnya sejauh apa pun
//   3 Hujan Langit     — (tidak diubah)
//   4 Bola 360°        — ±130 portal bola penuh; menembak BERGILIRAN (spiral) → SERENTAK semua → LEDAKAN;
//                        portal bertahan lama sesudahnya lalu menutup pelan (gaya boss Gilgamesh lama). Tanpa rantai.
//   5 Lorong Langit    — portal muncul satu per satu di LANGIT, berjejer lurus MENGEJAR musuh, tiap portal
//                        menghujamkan senjata ke bawah (dijalankan mesin tiap frame: gilChase)
//   6 Gatling Belati   — 6 portal kecil berputar seperti laras gatling di depan Gilgamesh, memberondong belati 10 dtk
//   7 Taring Enkidu    — (REVISI v88) 4 portal, rantai Enkidu bertombak MENGEJAR sangat jauh, menusuk & melilit
//   8 Semburan Tanah   — portal tanah muncul berjejer lurus MENGEJAR musuh; tombak melesat ke atas lalu hilang. Tanpa rantai.
//   9 Fokus Bintang    — portal TINGGI di atas, tombak besar keluar BERSAMAAN → ledakan. Tanpa rantai.
//  10 Rantai Enkidu    — (menggantikan Legiun) rantai dari portal acak seperti rantai Firman; langsung mengikat bila kena
//  PORTAL: satu portal per posisi (arsGates) — buka sekali, tetap terbuka selama menembak, lalu menutup.
//  Modul ini MURNI: menghasilkan daftar tembakan + rantai + zona bahaya. Formasi yang bergerak (Gatling, Orbit,
//  Lorong, Tanah) dihitung mesin tiap frame lewat aegisPortals()/fangPortals()/huntPortal()/chaseShot().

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
    { id: "wings", name: "Gerbang Pemburu", short: "PEMBURU", cd: 7, key: "5", code: "Digit5" },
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
      name: "Lorong Langit",
      short: "LORONG",
      cd: 9,
      key: "8",
      code: "Digit8",
    },
    {
      id: "aegis",
      name: "Gatling Belati",
      short: "GATLING",
      cd: 14,
      key: "9",
      code: "Digit9",
    },
    { id: "orbit", name: "Taring Enkidu", short: "TARING", cd: 12, key: "0", code: "Digit0" },
    { id: "erupt", name: "Semburan Tanah", short: "TANAH", cd: 10, key: "B", code: "KeyB" },
    { id: "focus", name: "Fokus Bintang", short: "FOKUS", cd: 11, key: "N", code: "KeyN" },
    { id: "legion", name: "Rantai Enkidu", short: "ENKIDU", cd: 16, key: "M", code: "KeyM" },
  ] as readonly ArsDef[],
  /** kecepatan dasar senjata */
  speed: 54,
  /** waktu portal membuka (skala 0 → 1, easing) sebelum senjata keluar */
  open: 0.35,
  /** waktu portal menutup (skala 1 → 0) sesudah tembakan terakhirnya */
  close: 0.35,
  /** 16 portal acak di belakang punggung, jarak antarportal ≥ gap; 3 tembakan tombak penetrasi per portal */
  /** REVISI v88: 16 portal tersusun membentuk BUSUR (bulan sabit) 2 lapis di belakang punggung — dari bahu kiri melengkung
   *  di atas kepala ke bahu kanan. `rows` = jumlah portal, jari-jari & setengah sudut busur; `cy` tinggi pusat busur,
   *  `squash` pipih vertikal, `curl` ujung busur melengkung ke belakang. 3 gelombang tombak PENETRASI; tiap gelombang
   *  beriak dari tengah ke ujung busur (`ripple`). */
  halo: { n: 13, rows: [{ n: 7, r: 5.6, a: 1.62, bk: 0 }, { n: 6, r: 8.2, a: 1.42, bk: 1.8 }], back: 1.3, cy: 2.2, squash: 0.8, curl: 0.3, gs: 1.0, shots: 3, wave: 0.5, ripple: 0.22, dmg: 1400, hr: 1.5, sp: 76, pierce: 16, s: 1.35 },
  /** 10 portal acak kiri-kanan punggung, tiap portal 2 senjata besar (tombak/pedang) */
  /** REVISI v87: portal ACAK di SEMUA sudut (kiri/kanan/atas/bawah/belakang) mengelilingi Gilgamesh; `front` = kerucut depan
   *  yang dikosongkan (rad) agar pandangan ke musuh tidak tertutup; jarak antarportal ≥ gap */
  /** REVISI v88: GERBANG PEMBURU — tiap `iv` dtk satu portal baru muncul MENGEPUNG posisi musuh SAAT ITU (kiri, kanan,
   *  atas, di tanah bawahnya, belakang, serong depan) sejauh apa pun musuh berada (`range`), tiap portal 2 senjata besar */
  wings: { n: 36, iv: 0.028, r: 8.6, el0: 0.14, el1: 1.2, op: 0.34, shots: 2, gap2: 0.42, range: 90, dmg: 1400, hr: 2.2, sp: 64, s: 1.55, gs: 0.92, hold: 0.25 },
  canopy: { n: 36, r: 10, h: 16, dur: 3, shots: 84, track: 0.3, dmg: 950, hr: 2.6 },
  sphere: {
    r: 11.5,
    rings: 7,
    per: 30,
    tele: 0.8,
    /** lama spiral tembakan bergiliran dari bawah ke puncak (dtk). REVISI v87: 1,8 → 1,05 (tidak bertele-tele) */
    spiral: 1.05,
    /** jeda sesudah spiral sebelum SEMUA portal menembak serentak. REVISI v87: 0,55 → 0,1 (langsung menyusul) */
    gapAll: 0.1,
    /** lama senjata serentak terbang ke pusat → LEDAKAN */
    flight: 0.42,
    /** REVISI v87: portal lenyap cepat TEPAT saat ledakan */
    vanish: 0.16,
    dmg: 620,
    allDmg: 820,
    hr: 2.4,
    boomR: 9,
    boomDmg: 36000,
  },
  /** Lorong Langit: portal di langit berjejer mengejar musuh, menghujam ke bawah */
  /** REVISI v90: tiap portal hanya SATU senjata (tanpa hujaman kedua & tanpa pedang raksasa yang meledak di akhir).
   *  Portal dinaikkan (h 8,5 → 13 m) & senjatanya lebih panjang (s 1,6 → 2,1) sehingga lintasan jatuhnya lebih jauh. */
  /** REVISI v95: senjata UKURAN BIASA (s 2,1 → 1,35) — hanya pedang & tombak, portal lebih rapat & BERJEJER rapi satu
   *  garis (jarak antarportal sp×iv ≈ 1,4 m, dulu 2,25 m; 18 portal), tanpa geser acak titik hujam. */
  corridor: { n: 18, h: 13, iv: 0.1, sp: 14, op: 0.3, dmg: 2900, hr: 2.3, speed: 62, s: 1.35, hold: 0.45 },
  /** Gatling Belati: 6 portal kecil pada laras berputar di depan dada */
  aegis: {
    n: 6,
    d: 1.7,
    r: 0.78,
    y: 1.45,
    dur: 10,
    fire: 0.05,
    spin: 8,
    range: 40,
    dmg: 300,
    hr: 1.1,
    sp: 78,
    s: 0.52,
    ps: 0.36,
    stuck: 0.22,
  },
  /** REVISI v88: TARING ENKIDU — 4 portal di punggung; tiap portal melepas rantai Enkidu bertombak yang MENGEJAR musuh
   *  sangat jauh (`range`) sambil meliuk (kecepatan sp0 → sp1, belok `turn`), MENUSUK (`dmg`) & melilit sasaran `hold` dtk,
   *  ditarik kembali (`back` m/dtk) lalu berburu lagi (`rounds` kali per portal). `fly` = batas lama mengejar. */
  orbit: { n: 8, rounds: 2, dur: 11, open: 0.45, sp0: 26, sp1: 66, acc: 55, turn: 6.5, wig: 0.9, range: 90, fly: 3.4, hold: 1.35, back: 90, dmg: 3600, hitR: 0.9, gap: 0.12, ps: 1.05 },
  /** Semburan Tanah: portal tanah berjejer mengejar musuh, tombak melesat ke atas lalu hilang */
  /** REVISI v87: tombak melesat TINGGI ke langit (`top` m) lalu lenyap; damage + knock-up terjadi saat tombak keluar dari tanah */
  /** REVISI v88: portal tanah berjejer MENGEJAR; tiap portal menyemburkan KIPAS 3 tombak (tengah tegak + 2 miring `fan` rad).
   *  Begitu mencapai musuh (`reach` m, minimal `minN` portal) muncul LINGKAR `ring` portal di kaki musuh yang menembakkan
   *  tombak MENYILANG menembus badannya, lalu TOMBAK RAKSASA dari portal besar di bawahnya melambungkan & MELEDAK. */
  erupt: { n: 12, iv: 0.07, sp: 30, op: 0.16, top: 30, dmg: 3000, hr: 2.1, spd: 58, s: 1.9, kup: 4.5, kupT: 1.0, stuck: 0.05, fan: 0.38, sideS: 1.35, reach: 1.6, minN: 4, ring: 8, ringR: 3.3, ringAt: 0.3, ringIv: 0.035, ringDmg: 1800, ringS: 1.6, ringSp: 46, bigAt: 0.78, bigS: 3.6, bigDmg: 20000, bigR: 6, bigKup: 7, bigTop: 26, bigSp: 44 },
  /** Fokus Bintang: portal tinggi, tombak besar keluar bersamaan */
  focus: { n: 10, r: 3.4, ahead: 1.2, y: 8.6, t0: 0.5, unfold: 0.06, fire: 1.35, flight: 0.5, s: 1.9, dmg: 2600, hr: 2, boomR: 9, boomDmg: 34000, vanish: 0.16 },
  /** Rantai Enkidu: seperti rantai Firman — musuh dapat rantai, boss 5 rantai, sisanya menancap di tanah */
  /** REVISI v87: rantai LURUS portal → portal. Separuh dari portal LANGIT menghujam menembus sasaran ke portal di TANAH,
   *  separuh dari portal TANAH melesat ke atas menembus sasaran ke portal di UDARA. `r0..r1` jarak portal awal dari sasaran,
   *  `h0..h1` tinggi portal langit, `upY` tinggi portal ujung rantai yang naik, `miss0..miss1` cincin rantai yang tidak
   *  punya sasaran (mengurung area musuh). */
  legion: { chains: 20, range: 30, pose: 3.6, r0: 4.5, r1: 7.5, h0: 5.5, h1: 8.5, upY: 7.5, miss0: 4.5, miss1: 10, stag: 0.03, hold: 2.6, holdMiss: 1.2, dmg: 1200, boss: 4 },
  /** rantai Enkidu dari portal acak (atas/bawah berselang-seling) */
  /** REVISI v90: `ps` = skala portal rantai Enkidu (dulu 0,72 — diperbesar agar serasi dengan tebal rantai) */
  chain: { ps: 0.98, fly: 0.5, hold: 1.15, back: 0.32, dmg: 650, far: 8.5, hi0: 5.0, hi1: 7.4, lo0: 0.9, lo1: 1.6, gap: 0.08 },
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
  /** REVISI v86: senjata PENETRASI — menembus & melukai setiap musuh di lintasannya, lalu terus melesat `pierce` m */
  pierce?: number;
  /** REVISI v86: portal tetap terbuka selama `hold` dtk sesudah tembakan terakhir sebelum menutup */
  hold?: number;
  /** REVISI v86: lama senjata tertancap sebelum hilang (bawaan GIL_E.stuck) */
  stuck?: number;
  /** REVISI v87: lama portal menutup (bawaan GIL_ARS.close; ×2 bila hold > 0) */
  cl?: number;
  /** REVISI v87: damage/knock-up terjadi SAAT senjata keluar dari portal (Semburan Tanah), senjatanya sendiri hanya visual */
  launch?: boolean;
  /** REVISI v87: hujaman Lorong Langit (retakan & debu emas di titik jatuh) */
  slam?: boolean;
  /** REVISI v88: tombak hanya visual (tanpa damage) — kipas Semburan Tanah */
  vis?: boolean;
  /** REVISI v88: pusat damage senjata `launch` (bawaan: posisi portal) — lingkar tombak menyilang Semburan Tanah */
  lx?: number;
  lz?: number;
  /** REVISI v89: skala PORTAL (bawaan = s) — portal boleh lebih kecil dari senjatanya agar tidak berdempetan */
  gs?: number;
  /** REVISI v90: nyala API menyembur dari ujung tombak (Semburan Tanah) */
  fire?: boolean;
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
  /** REVISI v86: tahan terbuka sesudah tembakan terakhir */
  hold: number;
  /** REVISI v87: lama menutup (opsional) */
  cl?: number;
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
  /** REVISI v86: lama menjerat (bawaan GIL_ARS.chain.hold) */
  hold?: number;
  /** REVISI v87: portal UJUNG — rantai lurus dari portal awal menembus sasaran lalu masuk ke portal ini */
  ex?: number;
  ey?: number;
  ez?: number;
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
/** REVISI v88: tinggi portal yang rebah di tanah — cukup di atas lantai agar tidak tenggelam / berkedip (z-fighting) */
export const GROUND_PORTAL_Y = 0.12;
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
        s: q.gs ?? q.s,
        open: q.at - op,
        fire: q.at,
        last: q.at,
        hold: q.hold ?? 0,
        ...(q.cl !== undefined ? { cl: q.cl } : {}),
      };
      map.set(key, gt);
      out.push(gt);
      continue;
    }
    gt.open = Math.min(gt.open, q.at - op);
    gt.fire = Math.min(gt.fire, q.at);
    gt.last = Math.max(gt.last, q.at);
    gt.s = Math.max(gt.s, q.gs ?? q.s);
    gt.hold = Math.max(gt.hold, q.hold ?? 0);
    if (q.cl !== undefined) gt.cl = gt.cl === undefined ? q.cl : Math.min(gt.cl, q.cl);
  }
  return out;
}
/** skala gambar portal formasi pada waktu t (0 = belum / sudah tertutup) */
export function arsGateScale(gt: ArsGate, t: number) {
  const end = gt.last + gt.hold,
    cl = gateClose(gt); // portal yang bertahan menutup lebih pelan
  if (t < gt.open || t > end + cl) return 0;
  const o = portalOpenEase((t - gt.open) / Math.max(0.2, Math.min(0.45, gt.fire - gt.open))),
    c = t > end ? portalCloseEase((t - end) / cl) : 1;
  return o * c;
}

/** waktu portal formasi benar-benar tertutup */
export function arsGateEnd(gt: ArsGate) {
  return gt.last + gt.hold + gateClose(gt);
}
/** lama portal menutup: override `cl`, atau bawaan (×2 bila portal ditahan) */
function gateClose(gt: ArsGate) {
  return gt.cl ?? (gt.hold > 0 ? GIL_ARS.close * 2 : GIL_ARS.close);
}
/** titik acak dengan jarak minimum antartitik (tidak menumpuk); `pick` menghasilkan kandidat */
function spaced<T extends { x: number; y: number; z: number }>(n: number, gap: number, pick: () => T, tries = 40) {
  const out: T[] = [];
  for (let k = 0; k < n; k++) {
    let best: T | null = null,
      bestD = -1;
    for (let t = 0; t < tries; t++) {
      const q = pick();
      let dmin = Infinity;
      for (const o of out) dmin = Math.min(dmin, Math.hypot(q.x - o.x, q.y - o.y, q.z - o.z));
      if (dmin >= gap) {
        best = q;
        break;
      }
      if (dmin > bestD) {
        bestD = dmin;
        best = q;
      }
    }
    out.push(best!);
  }
  return out;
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
      // REVISI v88: BUSUR PUNGGUNG — portal tersusun RAPI membentuk busur/bulan sabit 2 lapis di belakang Gilgamesh
      //  (bahu kiri → melengkung di atas kepala → bahu kanan), ujung busur sedikit melengkung ke belakang.
      //  3 gelombang tombak PENETRASI; tiap gelombang beriak dari TENGAH busur ke UJUNG-ujungnya.
      const H = K.halo,
        cx0 = c.x - ax * H.back,
        cz0 = c.z - az * H.back;
      // REVISI v89: portal DIRENGGANGKAN — lapis dalam 7 portal (jarak ±2,8 m), lapis luar 6 portal lebih lebar & lebih
      //  ke belakang (jarak ±4,5 m), tanpa acak posisi → rapi & simetris, tidak ada portal yang berdempetan/bertumpuk.
      H.rows.forEach((R, ri) => {
        for (let k = 0; k < R.n; k++) {
          const th = -R.a + (2 * R.a * k) / Math.max(1, R.n - 1),
            rr = R.r,
            side = Math.sin(th) * rr,
            bk = (1 - Math.cos(th)) * rr * H.curl + R.bk;
          const q = { x: cx0 + bx * side - ax * bk, y: y0 + H.cy + Math.cos(th) * rr * H.squash, z: cz0 + bz * side - az * bk };
          const rip = Math.abs(th) / R.a,
            o = 0.1 + rip * 0.25 + ri * 0.08;
          for (let w = 0; w < H.shots; w++) {
            const at = 0.55 + w * H.wave + rip * H.ripple + ri * 0.06;
            shot({
              px: q.x,
              py: q.y,
              pz: q.z,
              at,
              op: at - o,
              fx: T.x,
              fy: T.y,
              fz: T.z,
              tx: T.x + (c.rnd() - 0.5) * 1.0,
              ty: T.y,
              tz: T.z + (c.rnd() - 0.5) * 1.0,
              tid: T.id,
              d: H.dmg,
              hr: H.hr,
              v: [1, 7, 8][(k + w) % 3]!,
              s: H.s,
              gs: H.gs,
              sp: H.sp,
              pierce: H.pierce,
            });
          }
        }
      });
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
      // REVISI v87: bola portal PENUH. Tembakan BERGILIRAN (spiral bawah → puncak) yang lebih rapat, LANGSUNG disusul
      //  SEMUA portal menembak SERENTAK; senjata tiba bersamaan → LEDAKAN API BESAR, dan tepat saat meledak semua portal lenyap.
      const S = K.sphere,
        R = S.r + T.r,
        cy = Math.max(T.y, y0 + 0.8),
        fire0 = S.tele + 0.45,
        allAt = fire0 + S.spiral + S.gapAll;
      let first = true;
      const ring = (k: number, el: number, n: number, off: number) => {
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU + off,
            px = T.x + Math.cos(a) * Math.cos(el) * R,
            pz = T.z + Math.sin(a) * Math.cos(el) * R,
            py = Math.max(y0 + 1.1, cy + Math.sin(el) * R);
          const at = fire0 + ((k + i / n) / (S.rings + 1)) * S.spiral;
          const base = { px, py, pz, fx: T.x, fy: T.y, fz: T.z, tx: T.x, ty: T.y, tz: T.z, hr: S.hr };
          shot({ ...base, at, op: at - (0.1 + (el / 1.6) * 0.45), tid: T.id, d: S.dmg });
          // serentak: semua senjata tiba bersamaan (`flight` dtk) → ledakan; portal bertahan sampai ledakan lalu lenyap cepat
          const l = Math.hypot(px - T.x, py - T.y, pz - T.z);
          shot({
            ...base,
            at: allAt,
            tid: T.id,
            d: S.allDmg,
            s: 1.15,
            sp: Math.max(12, l / S.flight),
            hold: S.flight,
            cl: S.vanish,
            ...(first ? { boom: { r: S.boomR + T.r, d: S.boomDmg } } : {}),
          });
          first = false;
        }
      };
      for (let k = 0; k < S.rings; k++) {
        const el = 0.05 + (k / S.rings) * 1.38;
        ring(k, el, Math.max(5, Math.round(S.per * Math.cos(el))), k * 0.37);
      }
      ring(S.rings, Math.PI / 2, 1, 0);
      zones.push({ x: T.x, z: T.z, r: 3 + T.r, at: 0, dur: allAt + 0.6 });
      break;
    }
    case "focus": {
      // REVISI v86: portal TINGGI di atas-depan Gilgamesh mekar satu per satu, lalu tombak BESAR keluar BERSAMAAN,
      //  kecepatan diatur agar semua tiba serentak di target → ledakan bintang. Tanpa rantai.
      const Fo = K.focus,
        cx = c.x + ax * Fo.ahead,
        cz = c.z + az * Fo.ahead,
        cy = y0 + Fo.y;
      for (let i = 0; i < Fo.n; i++) {
        const a = Math.PI / 2 - (i / Fo.n) * TAU;
        const px = cx + bx * Math.cos(a) * Fo.r,
          pz = cz + bz * Math.cos(a) * Fo.r,
          py = cy + Math.sin(a) * Fo.r * 0.7;
        const l = Math.hypot(T.x - px, T.y - py, T.z - pz);
        shot({
          px,
          py,
          pz,
          at: Fo.fire,
          op: Fo.fire - (Fo.t0 + i * Fo.unfold),
          tx: T.x,
          ty: T.y,
          tz: T.z,
          tid: -1,
          d: Fo.dmg,
          hr: Fo.hr,
          v: [1, 7, 8][i % 3]!,
          s: Fo.s,
          sp: Math.max(14, l / Fo.flight),
          // REVISI v87: portal bertahan sampai tombak bertemu → LEDAKAN API BESAR, lalu lenyap cepat
          hold: Fo.flight,
          cl: Fo.vanish,
          ...(i === 0 ? { boom: { r: Fo.boomR + T.r, d: Fo.boomDmg } } : {}),
        });
      }
      zones.push({ x: T.x, z: T.z, r: Fo.boomR + T.r, at: 0.3, dur: Fo.fire + Fo.flight + 0.2 });
      break;
    }
    case "legion": {
      // REVISI v87: RANTAI ENKIDU LURUS portal → portal. Tiap musuh minimal 1 rantai, boss +4 rantai; rantai yang tersisa
      //  mengurung area di sekitar sasaran. Berselang-seling: dari portal LANGIT menghujam lurus menembus sasaran lalu
      //  MENANCAP masuk portal di TANAH, atau dari portal TANAH melesat lurus ke atas menembus sasaran masuk portal di UDARA.
      //  Sudut tiap sasaran dibagi rata (golden angle) + jitter kecil → acak tapi rapi, tidak bertumpuk.
      const L = K.legion;
      const foes = c.foes
        .filter((f) => Math.hypot(f.x - c.x, f.z - c.z) <= L.range)
        .sort((p, q) => (q.id === T.id ? 1 : 0) - (p.id === T.id ? 1 : 0) || Math.hypot(p.x - c.x, p.z - c.z) - Math.hypot(q.x - c.x, q.z - c.z));
      const tg: (ArsFoe | null)[] = [];
      for (const f of foes) {
        tg.push(f);
        if (f.id === T.id) for (let k = 0; k < L.boss; k++) tg.push(f);
        if (tg.length >= L.chains) break;
      }
      while (tg.length < L.chains) tg.push(null);
      tg.length = L.chains;
      const GA = 2.39996323,
        a0 = c.rnd() * TAU,
        seen = new Map<number, number>();
      tg.forEach((f, i) => {
        const key = f ? f.id : -999,
          n = seen.get(key) ?? 0;
        seen.set(key, n + 1);
        const a = a0 + n * GA + (c.rnd() - 0.5) * 0.35,
          down = n % 2 === 0;
        // titik yang DITEMBUS rantai (badan musuh, atau titik kurungan di sekitar sasaran)
        let mx: number, my: number, mz: number;
        if (f) {
          mx = f.x;
          my = f.y;
          mz = f.z;
        } else {
          const ga = a0 + 0.9 + n * GA,
            gr = L.miss0 + c.rnd() * (L.miss1 - L.miss0);
          mx = T.x + Math.cos(ga) * gr;
          mz = T.z + Math.sin(ga) * gr;
          my = y0 + 0.8 + c.rnd() * 1.4;
        }
        const rr = L.r0 + c.rnd() * (L.r1 - L.r0),
          ux = Math.cos(a),
          uz = Math.sin(a);
        let px: number, py: number, pz: number, ex: number, ey: number, ez: number;
        if (down) {
          // portal LANGIT → menembus sasaran → menancap ke portal TANAH di sisi seberang
          px = mx + ux * rr;
          pz = mz + uz * rr;
          py = y0 + L.h0 + c.rnd() * (L.h1 - L.h0);
          ey = y0 + GROUND_PORTAL_Y; // REVISI v88: portal tanah rebah RATA di atas tanah (tidak tenggelam)
          const k = (py - ey) / Math.max(0.5, py - my);
          ex = px + (mx - px) * k;
          ez = pz + (mz - pz) * k;
        } else {
          // portal TANAH → melesat ke atas menembus sasaran → portal UDARA di sisi seberang.
          //  Sudut naik 38–52° agar rantai tegak & tidak kepanjangan (portal tanah cukup dekat dengan kaki sasaran)
          const el = 0.66 + c.rnd() * 0.25,
            hz = Math.max(1.4, (my - y0) / Math.tan(el));
          px = mx + ux * hz;
          pz = mz + uz * hz;
          py = y0 + GROUND_PORTAL_Y;
          ey = Math.max(my + 2.5, y0 + L.upY + c.rnd() * 1.5);
          const k = (ey - py) / Math.max(0.5, my - py);
          ex = px + (mx - px) * k;
          ez = pz + (mz - pz) * k;
        }
        chains.push({
          px,
          py,
          pz,
          at: 0.3 + i * L.stag,
          tx: mx,
          ty: my,
          tz: mz,
          tid: f ? f.id : -1,
          bx: 0,
          by: 0,
          bz: 0,
          d: L.dmg,
          hold: f ? L.hold : L.holdMiss,
          ex,
          ey,
          ez,
        });
      });
      break;
    }
    case "wings":
    // REVISI v88: Gerbang Pemburu — portal dibuat mesin tiap frame mengepung posisi musuh saat itu (huntPortal)
    case "corridor":
    case "erupt":
    // REVISI v86: formasi MENGEJAR — portal dibuat mesin tiap frame lewat chaseShot() (lihat gilChase di engine)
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
/** REVISI v86: Gatling Belati — `n` portal KECIL pada laras berputar (sudut `ang`) di depan dada, menghadap `yaw` */
export function aegisPortals(x: number, y: number, z: number, yaw: number, ang: number, out: ArsPortal[]) {
  const A = GIL_ARS.aegis;
  out.length = 0;
  const fx = Math.sin(yaw),
    fz = Math.cos(yaw),
    rx = Math.cos(yaw),
    rz = -Math.sin(yaw);
  for (let i = 0; i < A.n; i++) {
    const a = ang + (i / A.n) * TAU,
      u = Math.cos(a) * A.r,
      v = Math.sin(a) * A.r;
    const px = x + fx * A.d + rx * u,
      pz = z + fz * A.d + rz * u,
      py = y + A.y + v;
    out.push({ x: px, y: py, z: pz, tx: px + fx * 6, ty: py, tz: pz + fz * 6, s: A.ps });
  }
  return out;
}
/** REVISI v95: varian senjata Lorong Langit HANYA pedang (0) & tombak (1) — keris & kapak dibuang.
 *  Bergantian pedang–tombak agar jejernya rapi. */
export const CORRIDOR_WEAPONS = [0, 1] as const;
/** REVISI v86: satu tembakan formasi MENGEJAR (Semburan Tanah / Lorong Langit) di titik (x,z), `at` = waktu tembak */
export function chaseShot(kind: "erupt" | "corridor", x: number, y0: number, z: number, at: number, rnd: () => number): ArsShot {
  if (kind === "erupt") {
    const E = GIL_ARS.erupt;
    // portal di tanah menghadap langit; tombak melesat ke ATAS lalu hilang
    return {
      px: x,
      py: y0 + GROUND_PORTAL_Y,
      pz: z,
      at,
      op: E.op,
      fx: x + 0.001,
      fy: y0 + 10,
      fz: z,
      tx: x,
      ty: y0 + E.top,
      tz: z,
      tid: -1,
      d: E.dmg,
      hr: E.hr,
      v: 1,
      s: E.s,
      sp: E.spd,
      kup: E.kup,
      stuck: E.stuck,
      // REVISI v87: tombak melesat TINGGI ke langit; damage + knock-up terjadi saat tombak keluar dari tanah
      launch: true,
      // REVISI v90: satu tombak per portal, ujungnya menyemburkan nyala api
      fire: true,
    };
  }
  const C = GIL_ARS.corridor;
  // portal di LANGIT menghadap ke bawah; senjata menghujam titik di bawahnya
  return {
    px: x,
    py: y0 + C.h,
    pz: z,
    at,
    op: C.op,
    fx: x,
    fy: y0,
    fz: z,
    tx: x,
    ty: y0,
    tz: z,
    tid: -1,
    d: C.dmg,
    hr: C.hr,
    // REVISI v95: hanya PEDANG / TOMBAK
    v: CORRIDOR_WEAPONS[Math.floor(rnd() * CORRIDOR_WEAPONS.length)]!,
    s: C.s,
    sp: C.speed,
    hold: C.hold,
    slam: true,
  };
}

export interface HuntPortal {
  x: number;
  y: number;
  z: number;
  fx: number;
  fy: number;
  fz: number;
}
/** REVISI v89: GERBANG PEMBURU = KUBAH PORTAL — portal ke-`i` dari kubah setengah bola yang MENGURUNG musuh `T`
 *  (spiral emas: dari bawah dekat tanah memutar naik ke puncak), semuanya menghadap badan musuh sehingga tombak
 *  menghujam dari segala arah dan BERTEMU di satu titik (seperti berkas cahaya yang memusat ke tengah kubah).
 *  (ax,az) = arah Gilgamesh → musuh; kubah diputar mengikutinya agar sisi depan/belakang/kiri/kanan selalu terisi. */
export function huntPortal(i: number, T: ArsFoe, ax: number, az: number, y0: number, rnd: () => number): HuntPortal {
  const W = GIL_ARS.wings,
    n = W.n,
    u = (i % n + 0.5) / n,
    el = W.el0 + (W.el1 - W.el0) * Math.pow(u, 0.8),
    az0 = Math.atan2(ax, az),
    a = az0 + i * 2.39996323 + (rnd() - 0.5) * 0.06,
    R = W.r + T.r * 1.2,
    cx = T.x,
    cz = T.z;
  const x = cx + Math.sin(a) * Math.cos(el) * R,
    z = cz + Math.cos(a) * Math.cos(el) * R,
    y = Math.max(y0 + 1.1, y0 + 0.4 + Math.sin(el) * R);
  return { x, y, z, fx: T.x, fy: T.y, fz: T.z };
}
/** REVISI v89: 8 portal Taring Enkidu tersusun seperti SAYAP di punggung Gilgamesh (4 kiri, 4 kanan, simetris,
 *  berjarak ≥ 2,2 m) — posisi & arah hadap TETAP sejak jurus dilepas (tidak bergerak-gerak). */
export function fangPortals(x: number, y0: number, z: number, yaw: number) {
  const fx = Math.sin(yaw),
    fz = Math.cos(yaw),
    rx = Math.cos(yaw),
    rz = -Math.sin(yaw);
  return [
    [-1.8, 4.8, -1.2],
    [1.8, 4.8, -1.2],
    [-4.0, 4.2, -1.5],
    [4.0, 4.2, -1.5],
    [-5.6, 2.6, -1.3],
    [5.6, 2.6, -1.3],
    [-3.2, 2.0, -0.9],
    [3.2, 2.0, -0.9],
  ].map(([u, h, b]) => ({
    x: x + rx * u! + fx * b!,
    y: y0 + h!,
    z: z + rz * u! + fz * b!,
    // arah hadap tetap: ke depan Gilgamesh, sedikit melebar ke sisinya sendiri
    tx: x + fx * 20 + rx * u! * 1.4,
    ty: y0 + h! * 0.6 + 0.6,
    tz: z + fz * 20 + rz * u! * 1.4,
  }));
}
/** REVISI v88: PUNCAK Semburan Tanah di kaki musuh (x,z): lingkar portal tanah menembakkan tombak MENYILANG menembus
 *  badan musuh (tinggi `ty`), lalu TOMBAK RAKSASA dari portal besar tepat di bawahnya melambungkan & meledak. `t0` = waktu mulai. */
export function eruptFinale(x: number, y0: number, z: number, ty: number, t0: number, rnd: () => number): ArsShot[] {
  const E = GIL_ARS.erupt,
    a0 = rnd() * TAU,
    out: ArsShot[] = [],
    py = y0 + GROUND_PORTAL_Y;
  for (let k = 0; k < E.ring; k++) {
    const a = a0 + (k / E.ring) * TAU,
      px = x + Math.cos(a) * E.ringR,
      pz = z + Math.sin(a) * E.ringR;
    out.push({
      px,
      py,
      pz,
      at: t0 + E.ringAt + k * E.ringIv,
      op: E.ringAt * 0.9,
      fx: px + 0.001,
      fy: py + 10,
      fz: pz,
      tx: px + (x - px) * 1.9,
      ty: py + (ty - py) * 1.9,
      tz: pz + (z - pz) * 1.9,
      tid: -1,
      d: E.ringDmg,
      hr: 2.6,
      v: [1, 7, 8][k % 3]!,
      s: E.ringS,
      sp: E.ringSp,
      stuck: E.stuck,
      hold: 0.25,
      launch: true,
      fire: true,
      lx: x,
      lz: z,
    });
  }
  out.push({
    px: x,
    py: py + 0.02,
    pz: z,
    at: t0 + E.bigAt,
    op: E.bigAt * 0.85,
    fx: x + 0.001,
    fy: py + 10,
    fz: z,
    tx: x,
    ty: y0 + E.bigTop,
    tz: z,
    tid: -1,
    d: E.bigDmg,
    hr: E.bigR * 0.5,
    v: 1,
    s: E.bigS,
    sp: E.bigSp,
    stuck: E.stuck,
    hold: 0.35,
    kup: E.bigKup,
    boom: { r: E.bigR, d: E.bigDmg },
    launch: true,
    fire: true,
  });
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
/** REVISI v87: 10 tombol Gudang Harta tersusun RAPI dua baris × 5 di atas kluster skill (urutan = GIL_ARS.list).
 *  Baris bawah 1–5, baris atas 6–0/B/N/M; ukuran seragam, jarak antartombol sama. */
/** REVISI v96: tombol Perisai Raja Babylon (H) — kolom ke-6 pad Gudang Harta, di tengah dua baris. */
export const GIL_SHIELD_PAD: PadRect = { id: "shield", right: 14.5, bottom: 12.05, size: 2.9 };
/** REVISI v96: tombol C (Ea: Hujan Laser Langit) dipindah ke atas F agar kolom kiri rapi. */
export const GIL_C_PAD: PadRect = { id: "C", right: 16.2, bottom: 6.6, size: 3 };
export const ARS_PAD: PadRect[] = (() => {
  const ids: ArsKind[] = ["halo", "wings", "canopy", "sphere", "corridor", "aegis", "orbit", "erupt", "focus", "legion"];
  const size = 2.4,
    step = 2.7,
    right0 = 0.9,
    rows = [11.3, 14.0];
  return ids.map((id, i) => ({ id, right: +(right0 + (i % 5) * step).toFixed(2), bottom: rows[Math.floor(i / 5)]!, size }));
})();