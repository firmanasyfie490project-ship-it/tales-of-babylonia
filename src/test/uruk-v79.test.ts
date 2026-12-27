// REVISI v79 — kedai bir baru (dipindah & dibangun ulang), Pos Bea Cukai & Penimbangan, 2 Taman Kurma & Sumur Umum di
//  kiri-kanan Gerbang Ishtar, Pasar Terbuka & tenda pedagang, kereta kuda berbelok luwes
import { describe, expect, it } from "vitest";
import * as W from "../game/urukWorld";
import { TELEPORT_SPOTS } from "../game/urukCivic";
import { routeBetween } from "../game/urukRoutes";

const fac = (id: W.FacilityId) => W.facilities().find((F) => F.id === id)!;
const fl = (f: number, s: number) => {
  const [x, z] = W.toWorld(f, s);
  return W.exploreFloor(x, z);
};

describe("REVISI v79 — tata depan gerbang & kedai baru", () => {
  it("urutan dari gerbang masuk: kiri taman kurma → cukai → lumbung → kerajinan; kanan taman kurma → pasar terbuka", () => {
    // masuk gerbang (menghadap −f) → kiri = +s, kanan = −s
    const s = (id: W.FacilityId) => W.facPoint(fac(id), 0, 0)[1];
    const a = (id: W.FacilityId) => fac(id).a;
    for (const id of ["palmLeft", "customs", "granary", "crafts"] as const)
      expect(s(id)).toBeGreaterThan(0);
    for (const id of ["palmRight", "bazaar"] as const) expect(s(id)).toBeLessThan(0);
    expect(a("palmLeft")).toBeLessThan(a("customs"));
    expect(a("customs")).toBeLessThan(a("granary"));
    expect(a("granary")).toBeLessThan(a("crafts"));
    expect(a("palmRight")).toBeGreaterThan(a("bazaar"));
    // kedai bir pindah ke kavling lain (bukan lagi di samping lumbung)
    expect(W.PLOTS.find((p) => p.id === "cadangan-timur")!.facility).toBe("tavern");
  });

  it("fasilitas baru bisa dimasuki jalan kaki & lantai halaman rata; bangunan padat", () => {
    for (const id of ["tavern", "customs", "palmLeft", "palmRight", "bazaar"] as const) {
      const F = fac(id);
      expect(routeBetween(W.facPoint(F, -20, 0), W.facPoint(F, -10, 0))).not.toBeNull();
      for (const b of F.solids) {
        const y = fl(...W.facPoint(F, b.u, b.t));
        if (W.STEP_KINDS.has(b.kind)) expect(y).toBeCloseTo(W.CY + b.h, 2);
        else expect(y).toBeGreaterThanOrEqual(W.BLOCK);
      }
    }
    // taman kurma terbuka langsung ke koridor Gerbang Ishtar
    for (const id of ["palmLeft", "palmRight"] as const) {
      const F = fac(id),
        e = id === "palmLeft" ? -1 : 1;
      expect(Math.abs(fl(...W.facPoint(F, 0, e * (F.hw - 0.3))) - W.CY)).toBeLessThan(0.06);
    }
  });

  it("teleport memuat fasilitas baru", () => {
    for (const id of ["customs", "palmLeft", "palmRight", "bazaar", "tavern"])
      expect(TELEPORT_SPOTS.some((s) => s.id === id)).toBe(true);
  });

  it("staf fasilitas baru berdiri di lantai yang benar", async () => {
    const V = await import("../game/scene/urukFacilitiesV79");
    const lists = [
      ...Object.values(V.tavernStaff(fac("tavern"))),
      ...Object.values(V.customsStaff(fac("customs"))),
      ...Object.values(V.palmStaff(fac("palmLeft"))),
      ...Object.values(V.palmStaff(fac("palmRight"))),
      ...Object.values(V.bazaarStaff(fac("bazaar"))),
    ].flat();
    expect(lists.length).toBeGreaterThan(60);
    for (const s of lists)
      if (!s.sit) expect(Math.abs(W.exploreFloor(s.x, s.z) - s.y)).toBeLessThan(0.06);
  });

  it("kereta kuda: arah tali busur gandengan berubah halus (tak patah di belokan)", () => {
    const o: [number, number, number, number] = [0, 0, 0, 0],
      h: [number, number, number, number] = [0, 0, 0, 0];
    for (const r of W.cartRoutes()) {
      let prev: number | null = null,
        mx = 0;
      for (let d = 0; d < r.len - 3; d += 0.2) {
        W.cartPoint(r, d, o);
        W.cartPoint(r, d + 2.4, h);
        const y = Math.atan2(h[1] - o[1], h[0] - o[0]);
        if (prev !== null)
          mx = Math.max(mx, Math.abs(Math.atan2(Math.sin(y - prev), Math.cos(y - prev))));
        prev = y;
      }
      expect(mx).toBeLessThan(0.12);
    }
  });
});