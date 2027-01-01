// REVISI v84 — GUDANG HARTA GATE OF BABYLON: 10 FORMASI PORTAL EMAS (jurus tambahan Gilgamesh playable).
//  Selain E "Gate of Babylon" (hujan senjata) dan F "Tembok Babylon" (rantai Enkidu + tembok), kini ada 10 formasi
//  Gate of Babylon yang KHUSUS menembakkan proyektil senjata legendaris (pedang, tombak, kapak, panah emas):
//   1 Busur Punggung        — 12 portal setengah lingkaran di belakang bahu, tembakan beruntun kiri → kanan
//   2 Sayap Kiri-Kanan      — 2 baris portal tegak di kiri & kanan tubuh (seperti sayap), tembakan kerucut lebar
//   3 Hujan Langit          — 36 portal mendatar di langit menghadap ke bawah, hujan senjata acak 3 dtk + zona bahaya
//   4 Pengepungan Bola 360° — ±130 portal membentuk bola PENUH (tanpa celah, beda dengan versi boss) mengelilingi
//                              target; telegraf 0,8 dtk lalu SEMUA menembak serentak ke titik tengah
//   5 Lorong Tembak Silang  — 2 dinding portal berhadapan di kiri & kanan target, tembakan menyilang zigzag
//   6 Kubah Pertahanan Depan— 5 portal melengkung di depan dada: memblokir serangan musuh + tembakan balasan otomatis
//   7 Cincin Mengorbit      — 6 portal mengorbit tubuh 6 dtk, otomatis menembak musuh terdekat tiap 0,5 dtk
//   8 Semburan Tanah        — 8 portal mendatar di tanah (lingkaran / garis), tombak raksasa tegak ke atas + knock-up
//   9 Fokus Bintang         — 12 portal melingkar di depan, semua senjata bertemu di SATU titik lalu meledak (AoE besar)
//  10 Legiun Raja Babylon   — ULTIMATE GoB: dinding 66 portal bertingkat memenuhi langit di belakang Gilgamesh yang
//                              bersedekap, ratusan senjata dalam gelombang badai beruntun ke seluruh area depan
//  (PASIF "Perisai Babylon" DIHAPUS — perannya diganti formasi aktif no. 6.)
//  Modul ini MURNI: menghasilkan daftar tembakan (posisi portal, waktu, sasaran) + zona bahaya. Formasi yang terus
//  bergerak bersama Gilgamesh (no. 6 & 7) dihitung mesin tiap frame lewat orbitPortals()/aegisPortals() di bawah.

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
  halo: { n: 12, r: 2.7, back: 0.9, y: 2.2, cycles: 3, gap: 0.065, dmg: 900, hr: 1.8 },
  wings: {
    rows: 5,
    cols: 2,
    side: 2.0,
    colGap: 1.1,
    back: 0.7,
    y0: 1.1,
    dy: 1.05,
    volleys: 2,
    spread: 10,
    dmg: 880,
    hr: 2.2,
  },
  canopy: { n: 36, r: 10, h: 16, dur: 3, shots: 84, track: 0.3, dmg: 950, hr: 2.6 },
  sphere: { r: 11.5, rings: 7, per: 30, tele: 0.8, dmg: 760, hr: 2.4 },
  corridor: { half: 8, len: 20, cols: 9, rows: 2, waves: 6, gap: 0.32, dmg: 940, hr: 2.3 },
  aegis: {
    n: 5,
    d: 1.7,
    span: 1.9,
    y: 1.45,
    dur: 5.5,
    fire: 0.32,
    range: 40,
    dmg: 1150,
    counter: 1700,
    hr: 2,
  },
  orbit: { n: 6, r: 2.3, y: 1.6, dur: 6, fire: 0.5, spin: 2.1, range: 38, dmg: 1050, hr: 1.9 },
  erupt: {
    n: 8,
    ring: 3.4,
    line: 15,
    tele: 0.9,
    top: 6.5,
    dmg: 3600,
    hr: 2.7,
    kup: 5.5,
    kupT: 1.1,
  },
  focus: {
    n: 12,
    r: 4.2,
    ahead: 2.6,
    y: 3.2,
    flight: 0.5,
    dmg: 1900,
    hr: 1.5,
    boomR: 7.5,
    boomDmg: 32000,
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
    pose: 4.6,
    cone: 0.8,
    near: 6,
    far: 36,
    track: 0.35,
    dmg: 1150,
    hr: 2.4,
    finDmg: 2600,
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

export function arsPlan(kind: ArsKind, c: ArsCtx): ArsPlan {
  const K = GIL_ARS,
    y0 = c.y ?? 0,
    fx = Math.sin(c.yaw),
    fz = Math.cos(c.yaw);
  const T = c.tgt ?? { id: -1, x: c.x + fx * 14, y: y0 + 0.8, z: c.z + fz * 14, r: 1 };
  const shots: ArsShot[] = [],
    zones: ArsZone[] = [];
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
      // setengah lingkaran tegak di belakang bahu; ditembakkan bergantian dari kiri ke kanan, beberapa putaran
      const H = K.halo,
        cx = c.x - ax * H.back,
        cz = c.z - az * H.back;
      for (let cyc = 0; cyc < H.cycles; cyc++)
        for (let i = 0; i < H.n; i++) {
          const th = Math.PI - (i / (H.n - 1)) * Math.PI; // π (kiri) → 0 (kanan)
          const px = cx - bx * Math.cos(th) * H.r,
            pz = cz - bz * Math.cos(th) * H.r,
            py = y0 + H.y + Math.sin(th) * H.r * 0.85;
          shot({
            px,
            py,
            pz,
            at: 0.4 + (cyc * H.n + i) * H.gap,
            tx: T.x,
            ty: T.y,
            tz: T.z,
            tid: T.id,
            d: H.dmg,
            hr: H.hr,
          });
        }
      break;
    }
    case "wings": {
      // 2 kolom portal tegak di tiap sisi (sayap); tiap sayap menyebar ke sisi yang sama → jalur dash samping tertutup
      const W = K.wings;
      for (let vo = 0; vo < W.volleys; vo++)
        for (const sd of [-1, 1])
          for (let col = 0; col < W.cols; col++)
            for (let row = 0; row < W.rows; row++) {
              const lat = sd * (W.side + col * W.colGap),
                px = c.x + bx * lat - ax * (W.back + col * 0.45),
                pz = c.z + bz * lat - az * (W.back + col * 0.45),
                py = y0 + W.y0 + row * W.dy + col * 0.35;
              // kerucut: baris atas → paling melebar, kolom luar → lebih jauh ke samping
              const u = (row / (W.rows - 1)) * 0.75 + col * 0.25,
                off = sd * u * W.spread * (dist / 16) * (0.6 + c.rnd() * 0.5);
              shot({
                px,
                py,
                pz,
                at: 0.38 + vo * 0.55 + row * 0.035 + col * 0.05 + (sd > 0 ? 0.02 : 0),
                tx: T.x + bx * off + (c.rnd() - 0.5) * 1.2,
                ty: Math.max(0, T.y - 0.5),
                tz: T.z + bz * off + (c.rnd() - 0.5) * 1.2,
                tid: row === 0 && col === 0 ? T.id : -1,
                d: W.dmg,
                hr: W.hr,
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
      // bola portal PENUH (tanpa celah): cincin lintang dari dekat tanah sampai puncak + 1 portal tepat di atas
      const S = K.sphere,
        R = S.r + T.r,
        cy = Math.max(T.y, y0 + 0.8);
      const ring = (el: number, n: number, off: number) => {
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU + off,
            px = T.x + Math.cos(a) * Math.cos(el) * R,
            pz = T.z + Math.sin(a) * Math.cos(el) * R,
            py = Math.max(y0 + 1.1, cy + Math.sin(el) * R);
          // telegraf: portal terbuka bergelombang dari bawah ke atas, lalu SEMUA menembak serentak
          shot({
            px,
            py,
            pz,
            at: S.tele + 0.45,
            op: S.tele + 0.45 - (el / 1.6) * 0.3,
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
        ring(el, Math.max(5, Math.round(S.per * Math.cos(el))), k * 0.37);
      }
      ring(Math.PI / 2, 1, 0);
      zones.push({ x: T.x, z: T.z, r: 3 + T.r, at: 0, dur: S.tele + 0.6 });
      break;
    }
    case "corridor": {
      // 2 dinding berhadapan di kiri & kanan target (sejajar sumbu serang) → tembakan menyilang zigzag di lorong
      const Co = K.corridor;
      for (let w = 0; w < Co.waves; w++) {
        const sd = w % 2 ? 1 : -1,
          zig = w % 4 < 2 ? 1 : -1;
        for (let col = 0; col < Co.cols; col++)
          for (let row = 0; row < Co.rows; row++) {
            const s = (col / (Co.cols - 1) - 0.5) * Co.len;
            const px = T.x + bx * sd * Co.half + ax * s,
              pz = T.z + bz * sd * Co.half + az * s,
              py = y0 + 1.5 + row * 2.1;
            const land = s + zig * 3.2 * (row ? -1 : 1);
            shot({
              px,
              py,
              pz,
              at: 0.45 + w * Co.gap + col * 0.018,
              op: w < 2 ? 0.45 : 0.3,
              tx: T.x + ax * land - bx * sd * 0.6,
              ty: Math.max(0, T.y - 0.4),
              tz: T.z + az * land - bz * sd * 0.6,
              tid: Math.abs(s) < 1.5 && row === 0 ? T.id : -1,
              d: Co.dmg,
              hr: Co.hr,
            });
          }
      }
      break;
    }
    case "erupt": {
      // 8 portal mendatar DI TANAH: garis lurus bila musuh berbaris banyak, selain itu lingkaran di bawah target
      const E = K.erupt;
      const near = c.foes.filter((f) => Math.hypot(f.x - T.x, f.z - T.z) < 16).length;
      const line = near >= 4;
      for (let i = 0; i < E.n; i++) {
        let gx: number, gz: number;
        if (line) {
          const s = (i / (E.n - 1) - 0.5) * E.line;
          gx = T.x + ax * s;
          gz = T.z + az * s;
        } else if (i === 0) {
          gx = T.x;
          gz = T.z;
        } else {
          const a = ((i - 1) / (E.n - 1)) * TAU;
          gx = T.x + Math.cos(a) * (E.ring + T.r);
          gz = T.z + Math.sin(a) * (E.ring + T.r);
        }
        shot({
          px: gx,
          py: y0 + 0.08,
          pz: gz,
          at: E.tele + i * 0.05,
          op: E.tele,
          fx: gx,
          fy: y0 + 10,
          fz: gz,
          tx: gx,
          ty: y0 + E.top,
          tz: gz,
          tid: -1,
          d: E.dmg,
          hr: E.hr,
          v: 1,
          s: 2.1,
          sp: 34,
          kup: E.kup,
        });
        zones.push({ x: gx, z: gz, r: E.hr, at: 0, dur: E.tele + 0.3 });
      }
      break;
    }
    case "focus": {
      // cincin lebar tegak di depan Gilgamesh, tiap portal miring mengarah ke SATU titik fokus (target)
      const Fo = K.focus,
        cx = c.x + ax * Fo.ahead,
        cz = c.z + az * Fo.ahead,
        cy = y0 + Fo.y;
      for (let i = 0; i < Fo.n; i++) {
        const a = (i / Fo.n) * TAU;
        const px = cx + bx * Math.cos(a) * Fo.r,
          pz = cz + bz * Math.cos(a) * Fo.r,
          py = Math.max(y0 + 1, cy + Math.sin(a) * Fo.r);
        const l = Math.hypot(T.x - px, T.y - py, T.z - pz);
        shot({
          px,
          py,
          pz,
          at: 0.95,
          op: 0.55 + i * 0.03,
          tx: T.x,
          ty: T.y,
          tz: T.z,
          tid: -1,
          d: Fo.dmg,
          hr: Fo.hr,
          v: i % 4,
          sp: Math.max(20, l / Fo.flight),
          ...(i === 0 ? { boom: { r: Fo.boomR + T.r, d: Fo.boomDmg } } : {}),
        });
      }
      zones.push({ x: T.x, z: T.z, r: Fo.boomR + T.r, at: 0.3, dur: 1.2 });
      break;
    }
    case "legion": {
      // dinding bertingkat memenuhi langit di belakang Gilgamesh (tingkat atas lebih lebar & lebih ke belakang)
      const L = K.legion,
        P: [number, number, number][] = [];
      for (let tr = 0; tr < L.tiers; tr++)
        for (let col = 0; col < L.cols; col++) {
          const u = (col / (L.cols - 1) - 0.5) * (L.w * (0.72 + tr * 0.06)) + (tr % 2 ? 0.9 : 0);
          const back = L.back + tr * L.tierBack + Math.abs(u) * 0.08;
          P.push([
            c.x - ax * back + bx * u,
            y0 + L.y0 + tr * L.dy + Math.cos((u / L.w) * Math.PI) * 0.8,
            c.z - az * back + bz * u,
          ]);
        }
      for (let wv = 0; wv < L.waves; wv++)
        P.forEach((p, i) => {
          const track = c.rnd() < L.track;
          const ang = (c.rnd() * 2 - 1) * L.cone,
            dd = L.near + Math.sqrt(c.rnd()) * (L.far - L.near);
          const dx = ax * Math.cos(ang) + bx * Math.sin(ang),
            dz = az * Math.cos(ang) + bz * Math.sin(ang);
          shot({
            px: p[0],
            py: p[1],
            pz: p[2],
            at:
              0.9 +
              wv * L.gap +
              (i % L.cols) * 0.012 +
              Math.floor(i / L.cols) * 0.03 +
              c.rnd() * 0.08,
            op: 0.9,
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
      // gelombang penutup: seluruh dinding membidik target dengan senjata besar
      P.forEach((p, i) =>
        shot({
          px: p[0],
          py: p[1],
          pz: p[2],
          at: 0.9 + L.waves * L.gap + 0.15 + (i % 7) * 0.01,
          op: 0.9,
          tx: T.x,
          ty: T.y,
          tz: T.z,
          tid: T.id,
          d: L.finDmg,
          hr: L.hr + 0.4,
          s: 1.5,
          sp: 64,
        }),
      );
      zones.push({
        x: c.x + ax * 20,
        z: c.z + az * 20,
        r: 16,
        at: 0.2,
        dur: 0.9 + L.waves * L.gap + 0.6,
      });
      break;
    }
    case "aegis":
    case "orbit":
      // formasi yang mengikuti Gilgamesh — dijalankan mesin tiap frame (lihat aegisPortals / orbitPortals)
      break;
  }
  return { shots, zones };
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
/** 6 portal mengorbit tubuh seperti cincin planet (sedikit miring & naik-turun) */
export function orbitPortals(x: number, y: number, z: number, ang: number, out: ArsPortal[]) {
  const O = GIL_ARS.orbit;
  out.length = 0;
  for (let i = 0; i < O.n; i++) {
    const a = ang + (i / O.n) * TAU,
      px = x + Math.cos(a) * O.r,
      pz = z + Math.sin(a) * O.r,
      py = y + O.y + Math.sin(a * 2 + ang) * 0.28 + Math.cos(a) * 0.35;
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
/** 3–5 portal melengkung di depan dada/wajah Gilgamesh menghadap `yaw` */
export function aegisPortals(x: number, y: number, z: number, yaw: number, out: ArsPortal[]) {
  const A = GIL_ARS.aegis;
  out.length = 0;
  const fx = Math.sin(yaw),
    fz = Math.cos(yaw),
    rx = Math.cos(yaw),
    rz = -Math.sin(yaw);
  for (let i = 0; i < A.n; i++) {
    const u = A.n > 1 ? i / (A.n - 1) - 0.5 : 0,
      side = u * A.span,
      bend = (1 - 4 * u * u) * 0.45; // tengah lebih maju → kubah melengkung
    const px = x + fx * (A.d + bend) + rx * side,
      pz = z + fz * (A.d + bend) + rz * side,
      py = y + A.y + (i % 2 ? 0.42 : 0) - Math.abs(u) * 0.2;
    out.push({
      x: px,
      y: py,
      z: pz,
      tx: px + fx * 6 + rx * side * 0.6,
      ty: py,
      tz: pz + fz * 6 + rz * side * 0.6,
      s: 0.72,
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