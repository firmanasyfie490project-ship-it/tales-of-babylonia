// FILE: src/test/gil-v92.test.ts  (FILE BARU)
// REVISI v92: Lorong Langit tanpa kapak & tanpa cincin merah, CD panjang Raungan Ea setelah Enuma Elish,
// suara Ea per tahap, pembersihan Gudang Harta (anti-crash), MODE AI untuk semua hero & formasi GoB dipakai AI Gilgamesh.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createGame, setPracticeAuto, startPractice, step, type Game, type Input } from "../game/engine";
import { CORRIDOR_WEAPONS } from "../game/gilArsenal";
import { GIL_T, HEROES } from "../game/rules";

const idle = (): Input => ({ mx: 0, my: 0, camYaw: 0, attack: false, skill: false, burst: false, dash: false, switchTo: -1 });
function run(g: Game, inp: Input, s: number) {
  for (let i = 0; i < Math.ceil(s * 60); i++) {
    step(g, inp, 1 / 60);
    g.sfx.length = 0;
    g.puffs.length = 0;
  }
}

describe("REVISI v92", () => {
  it("Lorong Langit: senjata hanya pedang & tombak biasa (tanpa kapak/keris) & hujaman selalu cincin EMAS", () => {
    expect([...CORRIDOR_WEAPONS]).toEqual([0, 1]); // REVISI v95: hanya pedang & tombak
    const en = readFileSync("src/game/engine.ts", "utf8");
    const i = en.indexOf("} else if (b.slam) {");
    expect(i).toBeGreaterThan(0);
    const blk = en.slice(i, i + 700);
    expect(blk).toContain("FX.RING");
    expect(blk).toMatch(/FX\.RING[^\n]*, 1\);/);
    expect(blk).toContain("gobSkySfx(g)");
  });
  it("suara GoB langit memakai denting GoB yang sama (clang), suara Ea per tahap termasuk menyatu jadi bola emas", () => {
    const a = readFileSync("src/game/audio.ts", "utf8");
    for (const n of ["gob_sky_open", "gob_sky_drop", "gob_sky_impact"]) {
      const l = a.split("\n").find((x) => x.startsWith(`  ${n}: () =>`))!;
      expect(l).toContain("clang(");
    }
    for (const n of ["ea_charge_t", "ea_t_merge", "ea_roar", "ea_drill", "ea_fire", "ea_boom", "ea_seal", "ea_gather"]) {
      const l = a.split("\n").find((x) => x.startsWith(`  ${n}: () =>`));
      expect(l, n).toBeTruthy();
      expect(l).not.toContain("Math.random");
    }
    // REVISI v93: palet baru — pelepasan Enuma Elish memakai deru laser
    expect(a.split("\n").find((x) => x.startsWith("  ea_fire: () =>"))).toContain("eaLaser(");
    expect(a.split("\n").find((x) => x.startsWith("  ea_fire: () =>"))).toContain("eaWhoosh(");
    expect(readFileSync("src/game/engine.ts", "utf8")).toContain('sfx(g, "ea_t_merge")');
  });
  it("Raungan Ea mendapat cooldown panjang setelah Enuma Elish selesai", () => {
    expect(GIL_T.afterQ).toBeGreaterThan(GIL_T.cd * 2);
    expect(readFileSync("src/game/engine.ts", "utf8")).toContain("h.tCd = Math.max(h.tCd ?? 0, GIL_T.afterQ)");
  });
  it("MODE AI: hero selain Gilgamesh bisa melawan Enkidu dan memakai jurusnya", () => {
    const g = createGame();
    startPractice(g, "duel");
    g.party = [1, 2, 3];
    g.active = 1;
    setPracticeAuto(g, true, 0);
    expect(g.active).toBe(0);
    expect(g.party).toContain(0);
    expect(g.practice!.autoHero).toBe(0);
    const inp = idle();
    let used = 0;
    for (let i = 0; i < 60 * 40; i++) {
      const h = g.heroes[0]!,
        before = h.eCd + h.rCd + h.qCd;
      g.hp = g.maxHp;
      step(g, inp, 1 / 60);
      g.sfx.length = 0;
      g.puffs.length = 0;
      if (h.eCd + h.rCd + h.qCd > before + 0.5) used++;
    }
    expect(used).toBeGreaterThan(3);
    expect(g.banner?.text ?? "").not.toContain("GILGAMESH vs");
  });
  it("AI Gilgamesh memakai formasi Gudang Harta & daftar tembakan tidak menumpuk (anti-crash)", () => {
    const g = createGame();
    startPractice(g, "duel");
    setPracticeAuto(g, true, 4);
    const inp = idle();
    let peak = 0;
    for (let k = 0; k < 6; k++) {
      for (let i = 0; i < 60 * 30; i++) {
        g.hp = g.maxHp;
        step(g, inp, 1 / 60);
        g.sfx.length = 0;
        g.puffs.length = 0;
        peak = Math.max(peak, g.gilArs?.shots.length ?? 0);
      }
    }
    expect(peak).toBeGreaterThan(0);

    expect(peak).toBeLessThan(400);
    void run;
    void HEROES;
  });
});