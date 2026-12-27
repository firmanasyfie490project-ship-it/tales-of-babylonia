// REVISI v77 — Rumah Sakit & Barak pindah ke kavling lapis 3, bekas lahannya jadi rumah warga, tata rumah rapi bergradasi,
//  perbaikan akses pintu & serambi IGD Rumah Sakit
import { describe, expect, it } from "vitest";
import * as W from "../game/urukWorld";
import { squadPlan } from "../game/urukCivic";
import { routeBetween } from "../game/urukRoutes";

const PI = Math.PI;

describe("REVISI v77 — tata kota Uruk", () => {
  it("RS di Kavling Cadangan Barat & Barak di Kavling Cadangan Belakang, utuh di dalam kavling tanpa menyentuh jalan", () => {
    // REVISI v78: + lumbung, kedai bir & bengkel kerajinan di kavling lapis 3
    const want = {
      hospital: "cadangan-barat",
      barracks: "cadangan-belakang",
      granary: "lumbung",
      // REVISI v79: kedai bir pindah ke Kavling Cadangan Timur; kavling lamanya jadi Pos Bea Cukai;
      //  2 taman kurma di kiri-kanan gerbang utama & pasar terbuka di kanan
      tavern: "cadangan-timur",
      crafts: "pandai-besi",
      customs: "kedai-malam",
      palmLeft: "pasar-timur",
      palmRight: "pasar-barat",
      bazaar: "kandang",
    } as const;
    for (const F of W.facilities()) {
      const P = W.PLOTS.find((q) => q.id === want[F.id])!;
      expect(P.facility).toBe(F.id);
      expect(F.r0).toBeGreaterThanOrEqual(W.PLOT_R.r0);
      expect(F.r1).toBeLessThanOrEqual(W.PLOT_R.r1);
      for (const u of [-W.FAC_HALF_U, 0, W.FAC_HALF_U])
        for (const t of [-F.hw, 0, F.hw]) {
          const [f, s] = W.facPoint(F, u, t);
          expect(W.plotAt(f, s, 0)).toBe(P);
          expect(W.inStreet(f, s, 0)).toBe(false);
        }
      // pagar depan berhadapan langsung dengan jalan lingkar luar
      expect(F.r0 - W.OUTER_RING.r1).toBeLessThan(7);
    }
    // kavling terpakai tidak lagi punya tugu/papan → hanya kavling kosong yang tersisa
    expect(W.FREE_PLOTS.length).toBe(W.PLOTS.length - W.facilities().length);
    expect(W.FREE_PLOTS.some((p) => p.facility)).toBe(false);
  });

  it("bekas lahan RS & Barak di sabuk rumah kembali terisi rumah warga", () => {
    const LY = W.urukLayout();
    for (const sd of [-1, 1]) {
      const n = LY.houses.filter((h) => {
        const r = Math.hypot(h.f, h.s),
          a = Math.atan2(h.s, h.f);
        return r > 187 && r < 219 && W.angDiff(a, sd * ((15 * PI) / 16)) < 0.16;
      }).length;
      expect(n).toBeGreaterThan(20);
    }
    for (const h of LY.houses) expect(W.facilityAt(h.f, h.s, 0.5)).toBeNull();
  });

  it("deret rumah rapi: simetris kiri-kanan, tak bertumpuk, celah belakang konsisten, gradasi tinggi dalam → luar", () => {
    const LY = W.urukLayout();
    const H = LY.houses;
    let mirror = 0;
    for (const h of H)
      if (H.some((q) => Math.abs(q.f - h.f) < 0.05 && Math.abs(q.s + h.s) < 0.05)) mirror++;
    expect(mirror / H.length).toBeGreaterThan(0.98);
    // pasangan punggung-ke-punggung: celah belakang ≥ 3.5 m di semua lapis
    const R = W.HOUSE_ROWS;
    for (let i = 0; i < R.length; i += 2) {
      const a = R[i]!,
        b = R[i + 1]!;
      const gap = b.r - 0.25 - W.HOUSE_TIERS[b.tier]!.d - (a.r + 0.25 + W.HOUSE_TIERS[a.tier]!.d);
      expect(gap).toBeGreaterThan(3.5);
    }
    // rata-rata tinggi menurun dari kanal ke jalan lingkar luar
    const mean = (r0: number, r1: number) => {
      const q = H.filter((h) => {
        const r = Math.hypot(h.f, h.s);
        return r > r0 && r < r1;
      });
      return q.reduce((s, h) => s + h.h + h.up * 0.6, 0) / q.length;
    };
    expect(mean(130, 160)).toBeGreaterThan(mean(160, 190));
    expect(mean(160, 190)).toBeGreaterThan(mean(190, 222));
    // halaman bersama teratur di tengah blok
    expect(LY.yards.length).toBeGreaterThan(20);
  });

  it("pintu RS & pintu Rawat Inap IGD rata lantai halaman dan bisa dicapai jalan kaki dari jalan lingkar luar", () => {
    const H = W.facilities().find((F) => F.id === "hospital")!;
    // jalur lurus tanpa penghalang & tanpa undakan: jalan lingkar luar → gerbang → pintu (lantai selalu ≈ CY)
    const walk = (pts: [number, number][]) => {
      for (let k = 0; k + 1 < pts.length; k++)
        for (let q = 0; q <= 40; q++) {
          const [u0, t0] = pts[k]!,
            [u1, t1] = pts[k + 1]!;
          const [x, z] = W.toWorld(
            ...W.facPoint(H, u0 + ((u1 - u0) * q) / 40, t0 + ((t1 - t0) * q) / 40),
          );
          expect(Math.abs(W.exploreFloor(x, z) - W.CY)).toBeLessThan(0.2);
        }
    };
    walk([
      [-21.5, 0],
      [-10.4, 0],
    ]);
    walk([
      [-21.5, -21],
      [-0.2, -21],
    ]);
    for (const d of [W.hospDoor(), W.hospErDoor()]) {
      const [x, z] = W.toWorld(...d.at);
      expect(Math.abs(W.exploreFloor(x, z) - W.CY)).toBeLessThan(0.2);
    }
    // halaman RS tersambung rute jalan kaki NPC ke jalan lingkar luar
    expect(routeBetween(W.facPoint(H, -20, 0), W.facPoint(H, -12, -6))).not.toBeNull();
    // titik interaksi pintu Rawat Inap tepat segaris di depan pintu (t = −21)
    const [f, s] = W.hospErDoor().at;
    const c = Math.cos(H.a),
      sn = Math.sin(H.a);
    expect(Math.abs(-f * sn + s * c - -21)).toBeLessThan(0.01);
  });

  it("regu Il Capitano keluar lewat gerbang terdekat barak", () => {
    const B = W.facilities().find((F) => F.id === "barracks")!;
    const p = squadPlan();
    const out = p.patrol!.loop[2]!;
    expect(W.angDiff(Math.atan2(out[1], out[0]), (3 * PI) / 4)).toBeLessThan(0.01);
    expect(W.angDiff(B.a, (3 * PI) / 4)).toBeLessThan(PI / 8);
  });
});