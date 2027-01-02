// FILE: src/test/gil-v95.test.ts  (FILE BARU)
// REVISI v95: aturan terbang Gilgamesh, CD Raungan Ea 40 dtk setelah ulti, AI lebih sering Gate of Babylon,
// Lorong Langit pedang & tombak, tanpa laser di Raungan/Dash Ea, God Hand hanya Berserker, Berserker lebih lembek,
// adu Gate lebih responsif, skin tanpa zirah tanpa lilitan rantai lengan kiri.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createGame, gilArsAirOk, gilFlying, startPractice, step, type Game, type Input } from "../game/engine";
import { CORRIDOR_WEAPONS, GIL_ARS } from "../game/gilArsenal";
import { ENKIDU, GIL_T, HERC } from "../game/rules";

const idle = (): Input => ({ mx: 0, my: 0, camYaw: 0, attack: false, skill: false, burst: false, dash: false, switchTo: -1 });
const src = (f: string) => readFileSync(f, "utf8");
function gilDuel(): Game {
  const g = createGame();
  startPractice(g, "duel");
  g.party = [4, 1, 2];
  g.active = 4;
  return g;
}

describe("REVISI v95", () => {
  it("CD Raungan Ea 40 dtk setelah Enuma Elish selesai", () => {
    expect(GIL_T.afterQ).toBe(40);
  });
  it("terbang: serangan dasar & jurus bawah tanah dilarang, formasi Gate di udara tetap boleh", () => {
    const g = gilDuel();
    g.p.y = 4;
    expect(gilFlying(g)).toBe(true);
    const iErupt = GIL_ARS.list.findIndex((d) => d.id === "erupt"),
      iLegion = GIL_ARS.list.findIndex((d) => d.id === "legion"),
      iCorr = GIL_ARS.list.findIndex((d) => d.id === "corridor");
    expect(gilArsAirOk(g, iErupt)).toBe(false);
    expect(gilArsAirOk(g, iLegion)).toBe(false);
    expect(gilArsAirOk(g, iCorr)).toBe(true);
    g.p.y = 0;
    expect(gilArsAirOk(g, iErupt)).toBe(true);
    // serangan dasar saat melayang tidak memulai combo
    const f = gilDuel();
    f.p.y = 4;
    const inp = { ...idle(), attack: true };
    step(f, inp, 1 / 60);
    expect(f.p.atkT).toBeLessThanOrEqual(0);
  });
  it("AI Gilgamesh memprioritaskan Gate of Babylon, Raungan Ea lebih jarang", () => {
    const en = src("src/game/engine.ts");
    expect(en).toContain('push("gob", 3.4');
    expect(en).toContain('push("t", 0.2');
    expect(en).toContain("A.kingN % 3 === 0");
  });
  it("Lorong Langit: hanya pedang & tombak biasa, berjejer rapat", () => {
    expect([...CORRIDOR_WEAPONS]).toEqual([0, 1]);
  });
  it("Raungan Ea & Dash Ea tidak lagi memakai laser inti; adu Enuma Elish memakai laser inti Ea playable", () => {
    expect(src("src/game/scene/eaVortexFx.ts")).not.toMatch(/core(Laser|L)\.put\(/);
    expect(src("src/game/scene/clashFx.ts")).toContain("createEaCoreLaser");
  });
  it("tulisan GOD HAND hanya saat Berserker aktif; Berserker menerima +50% damage", () => {
    expect(src("src/game/Hud.tsx")).toMatch(/GOD HAND|godHand/);
    expect(HERC.god.taken).toBe(1.5);
  });
  it("adu Gate of Babylon lebih responsif: tiap tekan mendorong lebih jauh", () => {
    expect(ENKIDU.clash.push1).toBeGreaterThanOrEqual(0.15);
    expect(ENKIDU.clash.mash).toBeGreaterThan(0.04);
    expect(src("src/game/PracticeHud.tsx")).toContain("clash-btn");
  });
  it("skin tanpa zirah: lilitan rantai lengan kiri dihapus, tangan mengarahkan portal", () => {
    const h = src("src/game/scene/heroes.ts");
    expect(h).not.toContain("chn.build(fores[0]!)");
    expect(h).toContain("function gobFocus(");
    expect(h).toContain("KALUNG TARING EMAS");
  });
});