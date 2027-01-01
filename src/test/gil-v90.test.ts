// REVISI v90: portal rantai Enkidu lebih besar, Lorong Langit 1 senjata per portal tanpa ledakan, Semburan Tanah
// 1 tombak berujung api, audio Ea dirombak & sinkron, lagu lobby baru dengan darbuka lebih nyaring, loading bertema Uruk.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { createGame, startGame, spawnTargets, step, type Game, type Input } from "../game/engine";
import { GIL_ARS, chaseShot, type ArsKind } from "../game/gilArsenal";
import { LOBBY_TRACK_INFO } from "../game/lobby";

const idle = (): Input => ({ mx: 0, my: 0, camYaw: 0, attack: false, skill: false, burst: false, dash: false, switchTo: -1 });
function run(g: Game, input: Input, seconds: number, each?: () => void) {
  for (let i = 0; i < Math.ceil(seconds * 60); i++) {
    step(g, input, 1 / 60);
    each?.();
  }
}
function arena() {
  const g = createGame();
  startGame(g);
  spawnTargets(g);
  const input = idle();
  run(g, input, 2.5);
  g.party = [4, 1, 3];
  g.active = 4;
  g.enemies.forEach((e) => {
    e.hp = e.maxHp = 1e9;
    e.speed = 0;
  });
  const e = g.enemies.find((x) => !x.dead)!;
  g.enemies.forEach((x) => {
    if (x !== e) x.dead = true;
  });
  e.x = g.p.x;
  e.z = g.p.z + 16;
  return { g, input, e };
}
const idx = (id: ArsKind) => GIL_ARS.list.findIndex((d) => d.id === id);
const rnd = () => 0.5;

describe("REVISI v90 Gilgamesh", () => {
  it("portal rantai Enkidu diperbesar (dulu 0,72 / 0,75 / 0,8)", () => {
    expect(GIL_ARS.chain.ps).toBeGreaterThan(0.9);
    expect(GIL_ARS.orbit.ps).toBeGreaterThan(0.95);
    const ent = readFileSync("src/game/scene/entities.ts", "utf8");
    expect(ent).toContain("ps = CH.ps * open * close");
    expect(ent).toContain("const es = CH.ps *");
    expect(ent).toContain("GIL_ARS.chain.ps*Math.min");
  });
  it("Lorong Langit: portal lebih tinggi, tepat 1 senjata per portal, tanpa pedang raksasa/ledakan", () => {
    expect(GIL_ARS.corridor.h).toBeGreaterThan(8.5);
    const q = chaseShot("corridor", 0, 0, 0, 0, rnd);
    expect(q.py).toBeCloseTo(GIL_ARS.corridor.h);
    expect(q.boom).toBeUndefined();
    const { g, input } = arena();
    input.gob = idx("corridor");
    let shots = 0,
      boom = 0;
    run(g, input, 6, () => {
      input.gob = -1;
      shots = Math.max(shots, g.gilArs?.shots.length ?? 0);
      boom = Math.max(boom, g.gilBooms?.length ?? 0);
    });
    expect(shots).toBeLessThanOrEqual(GIL_ARS.corridor.n);
    expect(shots).toBeGreaterThan(0);
    expect(boom).toBe(0);
  });
  it("Semburan Tanah: satu tombak per portal dan ujungnya menyemburkan api", () => {
    const q = chaseShot("erupt", 0, 0, 0, 0, rnd);
    expect(q.fire).toBe(true);
    const { g, input } = arena();
    input.gob = idx("erupt");
    let vis = 0,
      fire = 0;
    run(g, input, 1.2, () => {
      input.gob = -1;
      vis = Math.max(vis, g.gilArs?.shots.filter((s) => s.vis).length ?? 0);
      fire = Math.max(fire, g.blades.filter((b) => b.fire).length);
    });
    expect(vis).toBe(0);
    expect(fire).toBeGreaterThan(0);
  });
  it("audio Ea dirombak: tanpa ledakan acak, tanpa tumpukan bunyi di segel, sinkron (kecepatan 1,0)", () => {
    const a = readFileSync("src/game/audio.ts", "utf8"),
      en = readFileSync("src/game/engine.ts", "utf8");
    const defs = a.split("\n").filter((l) => /^  (ea_[a-z_]+|gil_q): \(\) =>/.test(l));
    expect(defs.length).toBeGreaterThanOrEqual(21);
    for (const l of defs) {
      expect(l).not.toContain("blasts(");
      expect(l).not.toContain("Math.random");
    }
    expect(a).toContain("isEaSfx(name) ? 1 :");
    expect(a).toContain("function eaDoom(");
    expect(en).not.toMatch(/sfx\(g, "ea_seal"\);\s*sfx\(g, "ea_thunder_big"\)/);
    expect(en).toContain('sfx(g, "ea_t_spinup")');
  });
  it("lobby: 7 lagu baru & darbuka diperkeras", () => {
    const names = LOBBY_TRACK_INFO.map((t) => t.name);
    expect(names).toContain("Desert Rush");
    expect(names).not.toContain("Rolling Caravan");
    expect(new Set(names).size).toBe(7);
    const a = readFileSync("src/game/audio.ts", "utf8");
    expect(a).toMatch(/const LOBBY_DRUM_BOOST = (\d+(\.\d+)?)/);
    expect(Number(/const LOBBY_DRUM_BOOST = (\d+(\.\d+)?)/.exec(a)![1])).toBeGreaterThan(1.5);
  });
  it("loading memakai logo lobby & latar Uruk", () => {
    const h = readFileSync("src/game/Hud.tsx", "utf8");
    expect(h).toContain("function LogoLockup(");
    expect(h).toContain("tob-dusk-sky");
    expect(h).not.toContain("menhir Celtic");
  });
});