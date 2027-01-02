import { describe, expect, it } from "vitest";
import { civicPlaces, gilDaySkin } from "@/game/urukCivic";
import { onPatrol, residentPose } from "@/game/urukRoutes";
import { GIL_EA_SK } from "@/game/rules";

describe("Gilgamesh v94", () => {
  it("Gilgamesh berjalan-jalan keliling Uruk tiap pagi lalu kembali ke istana", () => {
    const g = civicPlaces().residents.find((r) => r.id === "gilgamesh")!;
    expect(g.hero).toBe(4);
    expect(onPatrol(g.plan!, 7)).toBe(true);
    expect(onPatrol(g.plan!, 12)).toBe(false);
    const a = residentPose(g.plan!, 7),
      b = residentPose(g.plan!, 8);
    expect(a.moving && !a.inside).toBe(true);
    expect(Math.hypot(a.f - b.f, a.s - b.s)).toBeGreaterThan(1);
    expect(residentPose(g.plan!, 13).inside).toBe(true);
    expect(residentPose(g.plan!, 3).inside).toBe(true);
  });
  it("skin harian acak tapi tetap sepanjang hari, kedua skin muncul", () => {
    const s = new Set<number>();
    for (let d = 0; d < 20; d++) {
      expect(gilDaySkin(d)).toBe(gilDaySkin(d));
      s.add(gilDaySkin(d));
    }
    expect(s.size).toBe(2);
  });
  it("skill Ea baru: Hujan Laser Langit — terbang lalu menembak laser kecil berulang", () => {
    const C = GIL_EA_SK.c;
    expect(C.n).toBeGreaterThanOrEqual(8);
    expect(C.hover).toBeGreaterThan(3);
    expect(C.gap).toBeLessThan(0.3);
  });
});