// REVISI v83 — MAKAN DI KEDAI BIR NINKASI (mode Jelajah): Firman duduk di bangku meja bundar yang kosong → pelayan
//  datang dari meja bar → menu → pesanan diantar dengan nampan → Firman makan (tangan ke mulut berirama) → pelayan
//  membawa tagihan → bayar dengan shekel → berdiri atau pesan lagi. SIMULASI MURNI (tanpa three.js) → bisa diuji.
//  Anti-bug: bangku yang sudah diduduki warga tidak bisa dipakai, berdiri hanya setelah lunas (atau sebelum memesan),
//  titik berdiri selalu DI LUAR kotak tabrakan meja, pelayan berjalan di lorong kosong antar-kolom meja.
import {
  CY,
  TAVERN_TABLES,
  TAVERN_VIP,
  exploreRideY,
  facilities,
  facPoint,
  toWorld,
} from "./urukWorld";

const PI = Math.PI;
export interface DineDish {
  id: string;
  label: string;
  price: number;
  /** lama makan (detik) */
  dur: number;
  food: "bread" | "fish" | "stew" | "lamb" | "fruit" | "beer";
  /** keterangan singkat (ditampilkan di tombol menu) */
  desc: string;
}
/** REVISI v84: menu kedai dirapikan — hidangan khas Mesopotamia yang jelas & menggugah selera, tiap hidangan punya
 *  model 3D sendiri dan cara makan sendiri (roti disobek, ikan & sate dipegang, sup disendok, bir diminum dari cawan). */
export const DINE_MENU: readonly DineDish[] = [
  {
    id: "bread",
    label: "ROTI TANNUR & SIRUP KURMA",
    desc: "roti pipih hangat dicocol sirup kurma",
    price: 6,
    dur: 9,
    food: "bread",
  },
  {
    id: "fish",
    label: "IKAN EUFRAT PANGGANG",
    desc: "ikan bakar bumbu ketumbar & bawang",
    price: 14,
    dur: 11,
    food: "fish",
  },
  {
    id: "stew",
    label: "SUP LENTIL & DAGING DOMBA",
    desc: "semangkuk hangat + roti",
    price: 16,
    dur: 11,
    food: "stew",
  },
  {
    id: "lamb",
    label: "SATE DOMBA BAKAR",
    desc: "2 tusuk daging domba & bawang",
    price: 18,
    dur: 10,
    food: "lamb",
  },
  {
    id: "fruit",
    label: "PIRING BUAH KURMA, ANGGUR & DELIMA",
    desc: "buah segar kebun Uruk",
    price: 9,
    dur: 8,
    food: "fruit",
  },
  {
    id: "beer",
    label: "BIR JELAI NINKASI",
    desc: "secawan bir dingin",
    price: 8,
    dur: 8,
    food: "beer",
  },
];
export const DINE = {
  /** kecepatan jalan pelayan (m/dtk) */
  speed: 1.6,
  /** menyiapkan pesanan di meja bar */
  prep: 2.2,
  /** jarak maksimum dari bangku untuk bisa duduk */
  reach: 2.0,
  /** tinggi dudukan bangku (bantal) */
  seatY: CY + 0.47,
};
export type DinePhase = "call" | "menu" | "fetch" | "prep" | "serve" | "eat" | "bill" | "done";
export interface DineState {
  seat: number;
  phase: DinePhase;
  t: number;
  dish: number;
}
export interface DineSeat {
  table: number;
  /** titik duduk (dunia) */
  x: number;
  z: number;
  yaw: number;
  /** titik berdiri setelah selesai (di luar kotak meja ±1.45) */
  sx: number;
  sz: number;
  /** titik berdiri pelayan di lorong + arah hadapnya */
  wx: number;
  wz: number;
  wyaw: number;
  /** titik piring di meja (dunia) */
  px: number;
  pz: number;
  /** lintasan pelayan (dunia) dari meja bar ke titik layan */
  path: [number, number][];
  len: number;
  /** REVISI v84: kursi kehormatan khusus Firman */
  vip?: boolean;
}
/** lorong pelayan di antara kolom meja (u −11 & −4.5, kotak meja ±1.45) dan titik start di depan meja bar */
const LANE_U = -7.75;
const BAR: [number, number] = [-7.75, 22.2];
const DETOUR_U = -4.8;
/** bangku yang sudah diduduki warga (sama persis dengan tavernStaff) */
function occupied(i: number) {
  // REVISI v84: meja kehormatan hanya punya SATU kursi (singgasana Firman) — bangku lain tidak ada
  if (i === TAVERN_VIP.table) return new Set([0, 1, 2, 3].filter((j) => j !== TAVERN_VIP.seat));
  const n = i % 3 === 0 ? 3 : 2,
    o = new Set<number>();
  for (let k = 0; k < n; k++) o.add((k + i) % 4);
  return o;
}
let _seats: DineSeat[] | null = null;
export function dineSeats(): DineSeat[] {
  if (_seats) return _seats;
  const F = facilities().find((q) => q.id === "tavern");
  const out: DineSeat[] = [];
  if (!F) return (_seats = out);
  const Wp = (u: number, t: number) => toWorld(...facPoint(F, u, t));
  TAVERN_TABLES.forEach(([u, t], i) => {
    const occ = occupied(i);
    const lane = u < LANE_U ? 1 : -1; // arah u menuju lorong
    for (let j = 0; j < 4; j++) {
      if (occ.has(j)) continue;
      const a = PI / 4 + j * (PI / 2),
        cu = Math.cos(a),
        ct = Math.sin(a);
      const su = u + cu * 1.22,
        st = t + ct * 1.22;
      const [x, z] = Wp(su, st);
      const [tx, tz] = Wp(u, t);
      // berdiri: mundur dari meja sampai di luar kotak tabrakan — titik pertama yang benar-benar lantai bebas
      const free = (p: [number, number]) => Math.abs(exploreRideY(p[0], p[1]) - CY) < 0.3;
      const cand = (
        [
          [u + cu * 2.35, t + ct * 2.35],
          [u + Math.sign(cu) * 2.15, st],
          [su, t + Math.sign(ct) * 2.15],
          [u - Math.sign(cu) * 2.15, st],
        ] as [number, number][]
      ).map(([a, b]) => Wp(a, b));
      const stand = cand.find(free);
      if (!stand) continue;
      const [sx, sz] = stand;
      // pelayan: di lorong sejajar bangku (bila bangku di sisi jauh → di ujung meja sisi bangku)
      const onLane = Math.sign(cu) === lane;
      const wu = onLane ? u + lane * 2.15 : u + lane * 0.9,
        wt = onLane ? st : t + Math.sign(ct) * 2.2;
      const [wx, wz] = Wp(wu, wt);
      const [px, pz] = Wp(u + cu * 0.55, t + ct * 0.55);
      const pl: [number, number][] = [Wp(...BAR), Wp(LANE_U, BAR[1] - 0.6)];
      // kolam teratai di kedua sisi rotunda (t ±3.5…6.5) memotong lorong → memutar lewat u −4.8 di depan panggung
      if (wt < 7.5) pl.push(Wp(LANE_U, 8), Wp(DETOUR_U, 7.3), Wp(DETOUR_U, -7.3), Wp(LANE_U, -8));
      pl.push(Wp(LANE_U, wt));
      pl.push(Wp(wu, wt));
      // lintasan pelayan harus seluruhnya di lantai bebas (dicek tiap 0.3 m) — kalau tidak, bangku tak dipakai
      let clear = free([wx, wz]);
      for (let k = 1; k < pl.length && clear; k++) {
        const a = pl[k - 1]!,
          b = pl[k]!,
          n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.3);
        for (let q = 0; q <= n && clear; q++) clear = free([a[0] + ((b[0] - a[0]) * q) / n, a[1] + ((b[1] - a[1]) * q) / n]);
      }
      if (!clear) continue;
      let len = 0;
      for (let k = 1; k < pl.length; k++) len += Math.hypot(pl[k]![0] - pl[k - 1]![0], pl[k]![1] - pl[k - 1]![1]);
      out.push({
        table: i,
        x,
        z,
        yaw: Math.atan2(tx - x, tz - z),
        sx,
        sz,
        wx,
        wz,
        wyaw: Math.atan2(x - wx, z - wz),
        px,
        pz,
        path: pl,
        len,
        ...(i === TAVERN_VIP.table ? { vip: true } : {}),
      });
    }
  });
  // kursi kehormatan selalu indeks 0 (paling mudah ditemukan & diuji)
  out.sort((a, b) => Number(!!b.vip) - Number(!!a.vip));
  return (_seats = out);
}
/** REVISI v84: indeks kursi kehormatan Firman (−1 bila tidak ada) */
export const dineVipSeat = () => dineSeats().findIndex((s) => s.vip);
/** bangku kosong terdekat dalam jangkauan (−1 = tidak ada) */
export function dineSeatNear(x: number, z: number): number {
  let best = -1,
    bd = DINE.reach * DINE.reach;
  dineSeats().forEach((s, i) => {
    // kursi kehormatan sedikit diutamakan (jangkauan lebih lebar)
    const d = ((s.x - x) ** 2 + (s.z - z) ** 2) * (s.vip ? 0.6 : 1);
    if (d < bd) {
      bd = d;
      best = i;
    }
  });
  return best;
}
const legT = (s: DineSeat) => s.len / DINE.speed;
/** maju satu langkah waktu; mengembalikan teks banner bila ada kejadian */
export function dineStep(d: DineState, dt: number): string | null {
  const s = dineSeats()[d.seat];
  if (!s) return null;
  d.t += dt;
  const L = legT(s);
  if (d.phase === "call" && d.t >= L) {
    d.phase = "menu";
    d.t = 0;
    return 'PELAYAN: "Selamat datang di Kedai Ninkasi! Silakan pilih hidangannya."';
  }
  if (d.phase === "fetch" && d.t >= L) {
    d.phase = "prep";
    d.t = 0;
  } else if (d.phase === "prep" && d.t >= DINE.prep) {
    d.phase = "serve";
    d.t = 0;
  } else if (d.phase === "serve" && d.t >= L) {
    d.phase = "eat";
    d.t = 0;
    return `PELAYAN: "Silakan dinikmati — ${DINE_MENU[d.dish]!.label.toLowerCase()}."`;
  } else if (d.phase === "eat" && d.t >= DINE_MENU[d.dish]!.dur) {
    d.phase = "bill";
    d.t = 0;
  } else if (d.phase === "bill" && d.t >= L + 0.01 && d.t - dt < L + 0.01) {
    return `PELAYAN: "Semuanya ${DINE_MENU[d.dish]!.price} shekel, Tuan."`;
  }
  return null;
}
/** pilihan tombol selama duduk di kedai */
export function dineOptions(d: DineState, gold: number): { id: string; label: string }[] {
  const s = dineSeats()[d.seat]!;
  if (d.phase === "call") return [{ id: "dine:stand", label: "BATAL & BERDIRI" }];
  if (d.phase === "menu")
    return [
      ...DINE_MENU.map((m, i) => ({
        id: `dine:order:${i}`,
        label: `${m.label} — ${m.desc} · ${m.price} SHEKEL${gold < m.price ? " (KURANG)" : ""}`,
      })),
      { id: "dine:stand", label: "TIDAK JADI · BERDIRI" },
    ];
  if (d.phase === "bill")
    return d.t >= legT(s) ? [{ id: "dine:pay", label: `BAYAR ${DINE_MENU[d.dish]!.price} SHEKEL` }] : [];
  if (d.phase === "done")
    return [
      { id: "dine:again", label: "PESAN LAGI" },
      { id: "dine:stand", label: "BERDIRI" },
    ];
  return [];
}
/** pesan hidangan: hanya bila uang cukup (dibayar setelah makan) */
export function dineOrder(d: DineState, i: number, gold: number): string | null {
  const m = DINE_MENU[i];
  if (d.phase !== "menu" || !m) return null;
  if (gold < m.price) return `SHEKEL TIDAK CUKUP — ${m.label} SEHARGA ${m.price} SHEKEL`;
  d.dish = i;
  d.phase = "fetch";
  d.t = 0;
  return `PESANAN: ${m.label} — PELAYAN MENYIAPKANNYA DI MEJA BAR`;
}
/** bayar tagihan; mengembalikan harga yang dipotong (0 = gagal) */
export function dinePay(d: DineState): number {
  if (d.phase !== "bill") return 0;
  const p = DINE_MENU[d.dish]!.price;
  d.phase = "done";
  d.t = 0;
  return p;
}
export const dineCanStand = (d: DineState) => d.phase === "call" || d.phase === "menu" || d.phase === "done";

// ------------------------------------------------------------------ tampilan (dibaca scene tiap frame)
export interface DineView {
  /** pelayan */
  x: number;
  z: number;
  yaw: number;
  moving: boolean;
  tray: boolean;
  /** hidangan di meja (null = kosong) */
  food: DineDish["food"] | null;
  /** sisa hidangan 1 → 0 */
  left: number;
  px: number;
  pz: number;
  /** pose Firman: makan (0..1 fase suapan) */
  eat: number;
  eating: boolean;
  /** hidangan yang sedang diantar di nampan */
  order: DineDish["food"] | null;
  /** REVISI v84: Firman duduk di kursi kehormatan */
  vip: boolean;
  /** REVISI v84: pelayan sedang menaruh piring / menerima bayaran (0..1, −1 = tidak) — lengan bergerak */
  serveK: number;
}
function along(s: DineSeat, d: number, o: DineView) {
  const P = s.path;
  let rem = Math.max(0, Math.min(s.len, d));
  for (let k = 1; k < P.length; k++) {
    const a = P[k - 1]!,
      b = P[k]!,
      l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (rem <= l || k === P.length - 1) {
      const f = l > 0 ? Math.min(1, rem / l) : 1;
      o.x = a[0] + (b[0] - a[0]) * f;
      o.z = a[1] + (b[1] - a[1]) * f;
      o.yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
      return;
    }
    rem -= l;
  }
}
export function dineView(d: DineState, o: DineView): DineView {
  const s = dineSeats()[d.seat]!;
  const L = legT(s),
    v = DINE.speed;
  o.px = s.px;
  o.pz = s.pz;
  o.tray = false;
  o.moving = false;
  o.food = null;
  o.left = 1;
  o.eating = false;
  o.eat = 0;
  o.order = d.phase === "serve" ? DINE_MENU[d.dish]!.food : null;
  o.vip = !!s.vip;
  o.serveK = -1;
  const atTable = () => {
    o.x = s.wx;
    o.z = s.wz;
    o.yaw = s.wyaw;
  };
  const atBar = () => {
    along(s, 0, o);
    o.yaw += PI;
  };
  switch (d.phase) {
    case "call":
    case "bill":
      if (d.t < L) {
        along(s, d.t * v, o);
        o.moving = true;
      } else atTable();
      break;
    case "menu":
      atTable();
      break;
    case "fetch":
      along(s, s.len - d.t * v, o);
      o.yaw += PI;
      o.moving = true;
      break;
    case "prep":
      atBar();
      break;
    case "serve":
      along(s, d.t * v, o);
      o.moving = true;
      o.tray = true;
      break;
    case "eat": {
      const m = DINE_MENU[d.dish]!;
      // detik pertama: pelayan masih di meja, menurunkan piring dari nampan (tidak langsung berbalik)
      if (d.t < 0.9) {
        atTable();
        o.serveK = d.t / 0.9;
        o.food = m.food;
        o.left = 1;
        break;
      }
      o.food = m.food;
      o.left = Math.max(0.15, 1 - d.t / m.dur);
      o.eating = true;
      o.eat = (d.t / 2.2) % 1;
      // pelayan kembali ke bar selama Firman makan
      const tb = d.t - 0.9;
      if (tb < L) {
        along(s, s.len - tb * v, o);
        o.yaw += PI;
        o.moving = true;
      } else atBar();
      break;
    }
    case "done":
      if (d.t < L) {
        along(s, s.len - d.t * v, o);
        o.yaw += PI;
        o.moving = true;
      } else atBar();
      break;
  }
  if (d.phase === "bill" || d.phase === "done") {
    o.food = DINE_MENU[d.dish]!.food;
    o.left = 0.15;
  }
  return o;
}