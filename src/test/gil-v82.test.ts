// FILE BARU: src/test/gil-v82.test.ts — REVISI v82: damage Gilgamesh setara hero modern & lagu lobby baru
import { describe, expect, it } from "vitest";
import { GIL_ATK, GIL_E, GIL_F, GIL_M, HERO_DAMAGE, XBAL } from "../game/rules";
import { LOBBY_TRACK_INFO } from "../game/lobby";

describe("REVISI v82", () => {
  it("combo dasar Gilgamesh (pengali 1) tidak lagi jauh di bawah pukulan Xbalaque (× pengali hero)", () => {
    const gil = GIL_ATK.combo.reduce((a, b) => a + b, 0) * HERO_DAMAGE[4];
    const xb = XBAL.atk.dmg.reduce((a, b) => a + b, 0) * HERO_DAMAGE[10];
    expect(gil / xb).toBeGreaterThan(1.2);
    expect(gil / xb).toBeLessThan(2.4);
    expect(GIL_E.dmg).toBeGreaterThanOrEqual(190);
    expect(GIL_F.dmg).toBeGreaterThanOrEqual(380);
    expect(GIL_M.dmg).toBeGreaterThanOrEqual(3800);
  });
  it("7 lagu lobby darbuka bergulung yang baru", () => {
    expect(LOBBY_TRACK_INFO.map((t) => t.name)).toContain("Rolling Caravan");
    expect(LOBBY_TRACK_INFO.map((t) => t.name)).not.toContain("Caravan of the Darbuka");
    expect(LOBBY_TRACK_INFO.length).toBe(7);
  });
});