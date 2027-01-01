// REVISI v86 — GUDANG HARTA GATE OF BABYLON (jurus tambahan Gilgamesh playable), dirombak sesuai permintaan:
//   1 Busur Punggung   — 16 portal ACAK di belakang Gilgamesh (jarak antarportal dijaga, tidak menumpuk); tombak
//                        PENETRASI tinggi menembus semua musuh di lintasannya
//   2 Sayap            — 10 portal acak di kiri-kanan punggung; keluar tombak & pedang BESAR
//   3 Hujan Langit     — (tidak diubah)
//   4 Bola 360°        — ±130 portal bola penuh; menembak BERGILIRAN (spiral) → SERENTAK semua → LEDAKAN;
//                        portal bertahan lama sesudahnya lalu menutup pelan (gaya boss Gilgamesh lama). Tanpa rantai.
//   5 Lorong Langit    — portal muncul satu per satu di LANGIT, berjejer lurus MENGEJAR musuh, tiap portal
//                        menghujamkan senjata ke bawah (dijalankan mesin tiap frame: gilChase)
//   6 Gatling Belati   — 6 portal kecil berputar seperti laras gatling di depan Gilgamesh, memberondong belati 10 dtk
//   7 Cincin Mengorbit — (tidak diubah)
//   8 Semburan Tanah   — portal tanah muncul berjejer lurus MENGEJAR musuh; tombak melesat ke atas lalu hilang. Tanpa rantai.
//   9 Fokus Bintang    — portal TINGGI di atas, tombak besar keluar BERSAMAAN → ledakan. Tanpa rantai.
//  10 Rantai Enkidu    — (menggantikan Legiun) rantai dari portal acak seperti rantai Firman; langsung mengikat bila kena
//  PORTAL: satu portal per posisi (arsGates) — buka sekali, tetap terbuka selama menembak, lalu menutup.
//  Modul ini MURNI: menghasilkan daftar tembakan + rantai + zona bahaya. Formasi yang bergerak (Gatling, Orbit,
//  Lorong, Tanah) dihitung mesin tiap frame lewat aegisPortals()/orbitPortals()/chaseShot().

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
    { id: "orbit", name: "Cincin Mengorbit", short: "ORBIT", cd: 12, key: "0", code: "Digit0" },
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
  halo: { n: 16, w: 12.5, y0: 1.7, y1: 7.6, back0: 0.9, back1: 3.2, gap: 2.1, shots: 3, wave: 0.55, dmg: 1400, hr: 1.5, sp: 72, pierce: 14 },
  /** 10 portal acak kiri-kanan punggung, tiap portal 2 senjata besar (tombak/pedang) */
  wings: { n: 10, lat0: 1.4, lat1: 5.6, y0: 1.5, y1: 5.8, back0: 0.3, back1: 2.0, gap: 1.6, s: 1.6, dmg: 2600, hr: 2.6, sp: 52 },
  canopy: { n: 36, r: 10, h: 16, dur: 3, shots: 84, track: 0.3, dmg: 950, hr: 2.6 },
  sphere: {
    r: 11.5,
    rings: 7,
    per: 30,
    tele: 0.8,
    /** lama spiral tembakan bergiliran dari bawah ke puncak (dtk) */
    spiral: 1.8,
    /** jeda sesudah spiral sebelum SEMUA portal menembak serentak */
    gapAll: 0.55,
    dmg: 620,
    allDmg: 820,
    hr: 2.4,
    /** portal bertahan sesudah tembakan serentak, lalu menutup pelan */
    hold: 1.6,
    boomR: 9,
    boomDmg: 36000,
  },
  /** Lorong Langit: portal di langit berjejer mengejar musuh, menghujam ke bawah */
  corridor: { n: 14, h: 8, iv: 0.15, sp: 15, op: 0.32, dmg: 2400, hr: 2.4, speed: 64 },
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
  orbit: { n: 6, r: 2.3, y: 1.6, tilt: 0.38, dur: 6, fire: 0.5, spin: 1.7, range: 38, dmg: 1050, hr: 1.9 },
  /** Semburan Tanah: portal tanah berjejer mengejar musuh, tombak melesat ke atas lalu hilang */
  erupt: { n: 16, iv: 0.075, sp: 21, op: 0.16, top: 6.5, dmg: 2600, hr: 2.1, spd: 36, s: 1.9, kup: 4.5, kupT: 1.0, stuck: 0.16 },
  /** Fokus Bintang: portal tinggi, tombak besar keluar bersamaan */
  focus: { n: 10, r: 3.4, ahead: 1.2, y: 8.6, t0: 0.5, unfold: 0.06, fire: 1.35, flight: 0.5, s: 1.9, dmg: 2600, hr: 2, boomR: 8, boomDmg: 34000 },
  /** Rantai Enkidu: seperti rantai Firman — musuh dapat rantai, boss 5 rantai, sisanya menancap di tanah */
  legion: { chains: 20, range: 30, pose: 3.6, r0: 2, r1: 7, h0: 3.2, h1: 6.4, stag: 0.025, hold: 2.6, holdMiss: 0.9, dmg: 1200, boss: 4 },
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
  /** REVISI v86: senjata PENETRASI — menembus & melukai setiap musuh di lintasannya, lalu terus melesat `pierce` m */
  pierce?: number;
  /** REVISI v86: portal tetap terbuka selama `hold` dtk sesudah tembakan terakhir sebelum menutup */
  hold?: number;
  /** REVISI v86: lama senjata tertancap sebelum hilang (bawaan GIL_E.stuck) */
  stuck?: number;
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
        hold: q.hold ?? 0,
      };
      map.set(key, gt);
      out.push(gt);
      continue;
    }
    gt.open = Math.min(gt.open, q.at - op);
    gt.fire = Math.min(gt.fire, q.at);
    gt.last = Math.max(gt.last, q.at);
    gt.s = Math.max(gt.s, q.s);
    gt.hold = Math.max(gt.hold, q.hold ?? 0);
  }
  return out;
}
/** skala gambar portal formasi pada waktu t (0 = belum / sudah tertutup) */
export function arsGateScale(gt: ArsGate, t: number) {
  const end = gt.last + gt.hold,
    cl = gt.hold > 0 ? GIL_ARS.close * 2 : GIL_ARS.close; // portal yang bertahan menutup lebih pelan
  if (t < gt.open || t > end + cl) return 0;
  const o = portalOpenEase((t - gt.open) / Math.max(0.2, Math.min(0.45, gt.fire - gt.open))),
    c = t > end ? portalCloseEase((t - end) / cl) : 1;
  return o * c;
}

/** waktu portal formasi benar-benar tertutup */
export function arsGateEnd(gt: ArsGate) {
  return gt.last + gt.hold + (gt.hold > 0 ? GIL_ARS.close * 2 : GIL_ARS.close);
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
      // REVISI v86: 16 portal ACAK di belakang Gilgamesh, jarak antarportal ≥ gap (tidak menumpuk).
      //  Tiap portal menembakkan tombak PENETRASI 3 gelombang; tombak menembus semua musuh di lintasan.
      const H = K.halo;
      const P = spaced(H.n, H.gap, () => {
        const u = (c.rnd() - 0.5) * H.w,
          bk = H.back0 + c.rnd() * (H.back1 - H.back0) + Math.abs(u) * 0.12;
        return { x: c.x - ax * bk + bx * u, y: y0 + H.y0 + c.rnd() * (H.y1 - H.y0), z: c.z - az * bk + bz * u };
      });
      P.forEach((q, i) => {
        const o = 0.15 + (i / H.n) * 0.35;
        for (let w = 0; w < H.shots; w++) {
          const at = 0.6 + w * H.wave + c.rnd() * 0.32;
          shot({
            px: q.x,
            py: q.y,
            pz: q.z,
            at,
            op: at - o,
            fx: T.x,
            fy: T.y,
            fz: T.z,
            tx: T.x + (c.rnd() - 0.5) * 1.2,
            ty: T.y,
            tz: T.z + (c.rnd() - 0.5) * 1.2,
            tid: T.id,
            d: H.dmg,
            hr: H.hr,
            v: [1, 7, 8][Math.floor(c.rnd() * 3)]!,
            s: 1.15,
            sp: H.sp,
            pierce: H.pierce,
          });
        }
      });
      break;
    }
    case "wings": {
      // REVISI v86: 10 portal ACAK di kiri & kanan punggung, tiap portal 2 senjata BESAR (tombak / pedang raksasa)
      const W = K.wings;
      const P = spaced(W.n, W.gap, () => {
        const sd = c.rnd() < 0.5 ? -1 : 1,
          lat = sd * (W.lat0 + c.rnd() * (W.lat1 - W.lat0)),
          bk = W.back0 + c.rnd() * (W.back1 - W.back0);
        return { x: c.x + bx * lat - ax * bk, y: y0 + W.y0 + c.rnd() * (W.y1 - W.y0), z: c.z + bz * lat - az * bk };
      });
      P.forEach((q, i) => {
        const o = 0.12 + (i / W.n) * 0.3;
        for (let k = 0; k < 2; k++) {
          const at = 0.6 + k * 0.75 + c.rnd() * 0.45;
          shot({
            px: q.x,
            py: q.y,
            pz: q.z,
            at,
            op: at - o,
            fx: T.x,
            fy: T.y,
            fz: T.z,
            tx: T.x,
            ty: T.y,
            tz: T.z,
            tid: T.id,
            d: W.dmg,
            hr: W.hr,
            v: [1, 4, 0, 8][Math.floor(c.rnd() * 4)]!,
            s: W.s,
            sp: W.sp,
          });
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
      // REVISI v86: bola portal PENUH, tanpa rantai & tanpa tombak raksasa. Tembakan BERGILIRAN (spiral bawah → puncak),
      //  lalu SEMUA portal menembak SERENTAK, senjata tiba bersamaan → LEDAKAN. Portal bertahan lama lalu menutup pelan.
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
          // serentak: jarak semua portal ke pusat sama (R) & kecepatan sama → tiba bersamaan
          const l = Math.hypot(px - T.x, py - T.y, pz - T.z);
          shot({
            ...base,
            at: allAt,
            tid: T.id,
            d: S.allDmg,
            s: 1.15,
            sp: Math.max(20, l / 0.42),
            hold: S.hold,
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
          hold: 0.35,
          ...(i === 0 ? { boom: { r: Fo.boomR + T.r, d: Fo.boomDmg } } : {}),
        });
      }
      zones.push({ x: T.x, z: T.z, r: Fo.boomR + T.r, at: 0.3, dur: Fo.fire + Fo.flight + 0.2 });
      break;
    }
    case "legion": {
      // REVISI v86: RANTAI ENKIDU acak seperti rantai Firman — tiap musuh minimal 1 rantai, boss +4 rantai,
      //  sisanya menancap acak di tanah. Rantai langsung MENGIKAT musuh yang terkena.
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
      tg.forEach((f, i) => {
        const a = c.rnd() * TAU,
          rr = L.r0 + c.rnd() * (L.r1 - L.r0);
        let ex: number, ez: number;
        if (f) {
          ex = f.x + (c.rnd() - 0.5) * f.r;
          ez = f.z + (c.rnd() - 0.5) * f.r;
        } else {
          const ga = c.rnd() * TAU,
            gr = 3 + c.rnd() * 12;
          ex = c.x + Math.sin(ga) * gr;
          ez = c.z + Math.cos(ga) * gr;
        }
        const ox = f ? ex : (c.x + ex) / 2,
          oz = f ? ez : (c.z + ez) / 2;
        const px = ox + Math.sin(a) * rr,
          pz = oz + Math.cos(a) * rr,
          side = (c.rnd() - 0.5) * 2.4;
        chains.push({
          px,
          py: y0 + L.h0 + c.rnd() * (L.h1 - L.h0),
          pz,
          at: 0.3 + i * L.stag,
          tx: ex,
          ty: f ? f.y : y0 + 0.05,
          tz: ez,
          tid: f ? f.id : -1,
          bx: -Math.cos(a) * side,
          by: 0.4 + c.rnd() * 0.8,
          bz: Math.sin(a) * side,
          d: L.dmg,
          hold: f ? L.hold : L.holdMiss,
        });
      });
      break;
    }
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
/** REVISI v86: satu tembakan formasi MENGEJAR (Semburan Tanah / Lorong Langit) di titik (x,z), `at` = waktu tembak */
export function chaseShot(kind: "erupt" | "corridor", x: number, y0: number, z: number, at: number, rnd: () => number): ArsShot {
  if (kind === "erupt") {
    const E = GIL_ARS.erupt;
    // portal di tanah menghadap langit; tombak melesat ke ATAS lalu hilang
    return {
      px: x,
      py: y0 + 0.08,
      pz: z,
      at,
      op: E.op,
      fx: x,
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
    tx: x + (rnd() - 0.5) * 0.8,
    ty: y0,
    tz: z + (rnd() - 0.5) * 0.8,
    tid: -1,
    d: C.dmg,
    hr: C.hr,
    v: Math.floor(rnd() * 4),
    s: 1.35,
    sp: C.speed,
  };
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