// REVISI v81 — halaman fasilitas mengisi kavling, isi lahan perluasan, pejalan tambahan, sumur berair
import { describe, expect, it } from "vitest";
import * as W from "../game/urukWorld";
import { autoLanes, facilityWalkers } from "../game/scene/urukFacilitiesV79";

describe("REVISI v81 — fasilitas Uruk mengisi kavling", () => {
  it("halaman diperluas ke belakang & samping (kecuali bea cukai yang punya lintasan kereta)", () => {
    for (const F of W.facilities()) {
      if (F.id === "customs") {
        expect(F.ub).toBe(W.FAC_HALF_U);
        expect(F.hwx).toBe(F.hw);
        continue;
      }
      expect(F.ub).toBe(W.FAC_UB);
      expect(F.hwx).toBeGreaterThanOrEqual(F.hw);
      expect(W.yardD(F)).toBeGreaterThan(36);
    }
  });
  it("isi lahan perluasan berada di dalam pagar baru & tak menimpa gedung lama", () => {
    for (const F of W.facilities()) {
      const old = F.solids.filter((b) => !b.kind.startsWith("ax"));
      for (const q of W.annexLayout(F)) {
        expect(q.u - q.hu).toBeGreaterThan(-W.FAC_HALF_U);
        expect(q.u + q.hu).toBeLessThanOrEqual(F.ub);
        expect(Math.abs(q.t) + q.ht).toBeLessThanOrEqual(F.hwx);
        if (!q.solid) continue;
        for (const b of old)
          if (Math.abs(q.u - b.u) < q.hu + b.hu - 0.02 && Math.abs(q.t - b.t) < q.ht + b.ht - 0.02)
            expect.fail(`${F.id}: ${q.kind} menimpa ${b.kind}`);
      }
    }
  });
  it("lintasan pejalan otomatis bebas benda padat & ada di kedai, lumbung, bengkel, rumah sakit", () => {
    for (const id of ["tavern", "granary", "crafts", "hospital"] as const) {
      const F = W.facilities().find((f) => f.id === id)!;
      const L = autoLanes(F, 3);
      expect(L.length).toBe(3);
      for (const ln of L) {
        const a = ln[0]!,
          b = ln[1]!;
        expect(Math.hypot(b[0] - a[0], b[1] - a[1])).toBeGreaterThan(7);
        for (let k = 0; k <= 20; k++) {
          const u = a[0] + ((b[0] - a[0]) * k) / 20,
            t = a[1] + ((b[1] - a[1]) * k) / 20;
          for (const s of F.solids) expect(Math.abs(u - s.u) < s.hu + 0.5 && Math.abs(t - s.t) < s.ht + 0.5).toBe(false);
        }
      }
      expect(facilityWalkers(F).length).toBeGreaterThanOrEqual(3);
    }
  });
});