// REVISI v85: rombak formasi Gate of Babylon — portal tunggal per posisi, rantai Enkidu atas/bawah berselang-seling,
// Bola 360° bergiliran + ledakan, tanpa getaran kamera dari Gate of Babylon & Enuma Elish.
import { describe, expect, it } from "vitest";
import { createGame, startGame, spawnTargets, step, type Game, type Input } from "../game/engine";
import { GIL_ARS, arsGateScale, arsGates, arsPlan, type ArsKind } from "../game/gilArsenal";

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
  e.z = g.p.z + 14;
  return { g, input, e };
}
const rnd = (() => {
  let s = 11;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
})();
const foes = [0, 1, 2].map((i) => ({ id: i, x: 6 * i - 6, y: 1, z: 18, r: 1 }));
const ctx = () => ({ x: 0, z: 0, yaw: 0, tgt: foes[1]!, foes, rnd });
const idx = (id: ArsKind) => GIL_ARS.list.findIndex((d) => d.id === id);

describe("REVISI v85 Gilgamesh — Gate of Babylon dirombak", () => {
  it("satu portal per posisi: buka sekali, tetap terbuka selama menembak, lalu menutup", () => {
    for (const d of GIL_ARS.list) {
      const { shots } = arsPlan(d.id, ctx());
      const gates = arsGates(shots);
      const keys = new Set(gates.map((q) => `${q.x.toFixed(2)},${q.y.toFixed(2)},${q.z.toFixed(2)}`));
      expect(keys.size, d.id).toBe(gates.length);
      for (const q of gates) {
        expect(q.open).toBeLessThan(q.fire);
        // tidak pernah menutup di antara tembakan pertama & terakhir
        for (let t = q.fire; t <= q.last; t += 0.05) expect(arsGateScale(q, t), d.id).toBeGreaterThan(0.9);
        expect(arsGateScale(q, q.last + GIL_ARS.close + 0.01)).toBe(0);
      }
    }
  });
  it("rantai Enkidu muncul di formasi yang dirombak, portal berselang-seling atas & bawah", () => {
    for (const id of ["sphere", "corridor", "erupt", "focus", "legion"] as ArsKind[]) {
      const { chains } = arsPlan(id, ctx());
      expect(chains.length, id).toBeGreaterThanOrEqual(4);
      chains.forEach((c, i) => {
        if (i % 2 === 0) expect(c.py, id).toBeGreaterThanOrEqual(GIL_ARS.chain.hi0);
        else expect(c.py, id).toBeLessThanOrEqual(GIL_ARS.chain.lo1);
      });
    }
  });
  it("Busur, Sayap, Fokus menembak bergelombang (tidak serentak); Fokus tiba bersamaan", () => {
    for (const id of ["halo", "wings", "focus"] as ArsKind[]) {
      const at = new Set(arsPlan(id, ctx()).shots.map((s) => s.at.toFixed(3)));
      expect(at.size, id).toBeGreaterThan(8);
    }
    const f = arsPlan("focus", ctx()).shots;
    const arrive = f.map((s) => s.at + Math.hypot(s.tx - s.px, s.ty - s.py, s.tz - s.pz) / s.sp);
    expect(Math.max(...arrive) - Math.min(...arrive)).toBeLessThan(0.02);
  });
  it("Bola 360° & Legiun ditutup ledakan sesudah tembakan lain", () => {
    for (const id of ["sphere", "legion"] as ArsKind[]) {
      const { shots } = arsPlan(id, ctx());
      const b = shots.find((s) => s.boom)!;
      expect(b, id).toBeTruthy();
      expect(b.at, id).toBeGreaterThanOrEqual(Math.max(...shots.map((s) => s.at)));
    }
  });
  it("rantai formasi menjerat musuh lalu hilang", () => {
    const { g, input, e } = arena();
    input.gob = idx("legion");
    let bound = false,
      linked = 0;
    run(g, input, 2.4, () => {
      input.gob = -1;
      if (e.bindT > 0) bound = true;
      linked = Math.max(linked, g.gilArsChains?.length ?? 0);
    });
    expect(linked).toBe(GIL_ARS.legion.chains);
    expect(bound).toBe(true);
    run(g, input, 6);
    expect(g.gilArsChains ?? null).toBeNull();
  });
  it("Gate of Babylon & semua formasi tidak menggetarkan kamera", () => {
    const { g, input } = arena();
    let maxShake = 0;
    for (let i = 0; i < GIL_ARS.list.length; i++) {
      input.gob = i;
      run(g, input, 0.05);
      input.gob = -1;
      run(g, input, 4.5, () => (maxShake = Math.max(maxShake, g.shake)));
    }
    expect(maxShake).toBeLessThan(0.05);
  });
});