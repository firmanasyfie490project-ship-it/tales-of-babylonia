// REVISI v85: rombak formasi Gate of Babylon — portal tunggal per posisi, rantai Enkidu atas/bawah berselang-seling,
// Bola 360° bergiliran + ledakan, tanpa getaran kamera dari Gate of Babylon & Enuma Elish.
import { describe, expect, it } from "vitest";
import { createGame, startGame, spawnTargets, step, type Game, type Input } from "../game/engine";
import { GIL_ARS, arsGateEnd, arsGateScale, arsGates, arsPlan, type ArsKind } from "../game/gilArsenal";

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
        for (let t = q.fire; t <= q.last + q.hold; t += 0.05) expect(arsGateScale(q, t), d.id).toBeGreaterThan(0.9);
        expect(arsGateScale(q, arsGateEnd(q) + 0.01)).toBe(0);
      }
    }
  });
  it("REVISI v86: hanya Rantai Enkidu yang memakai rantai (Bola, Tanah, Fokus tanpa rantai)", () => {
    for (const d of GIL_ARS.list) {
      const { chains } = arsPlan(d.id, ctx());
      if (d.id === "legion") expect(chains.length).toBe(GIL_ARS.legion.chains);
      else expect(chains.length, d.id).toBe(0);
    }
  });
  it("REVISI v86: Busur — portal acak di BELAKANG, tidak menumpuk, tombak penetrasi", () => {
    const c = ctx();
    const { shots } = arsPlan("halo", c);
    const gates = arsGates(shots);
    const ax = foes[1]!.x - c.x,
      az = foes[1]!.z - c.z,
      al = Math.hypot(ax, az);
    for (const q of gates) expect(((q.x - c.x) * ax + (q.z - c.z) * az) / al).toBeLessThan(0);
    let dmin = Infinity;
    for (let i = 0; i < gates.length; i++)
      for (let j = i + 1; j < gates.length; j++) dmin = Math.min(dmin, Math.hypot(gates[i]!.x - gates[j]!.x, gates[i]!.y - gates[j]!.y, gates[i]!.z - gates[j]!.z));
    expect(dmin).toBeGreaterThan(1);
    expect(shots.every((s) => (s.pierce ?? 0) > 0)).toBe(true);
  });
  it("REVISI v86: Sayap senjata besar (tombak & pedang); Fokus portal tinggi keluar BERSAMAAN", () => {
    // REVISI v88: Gerbang Pemburu tetap memakai senjata besar
    expect(GIL_ARS.wings.s).toBeGreaterThanOrEqual(1.5);
    const f = arsPlan("focus", ctx()).shots;
    expect(new Set(f.map((s) => s.at.toFixed(3))).size).toBe(1);
    expect(Math.min(...f.map((s) => s.py))).toBeGreaterThan(4);
    const arrive = f.map((s) => s.at + Math.hypot(s.tx - s.px, s.ty - s.py, s.tz - s.pz) / s.sp);
    expect(Math.max(...arrive) - Math.min(...arrive)).toBeLessThan(0.02);
    expect(f.filter((s) => s.boom).length).toBe(1);
  });
  it("REVISI v87: Bola 360° bergiliran (jeda pendek) → serentak → ledakan, portal lenyap saat meledak", () => {
    const { shots } = arsPlan("sphere", ctx());
    const gates = arsGates(shots);
    const allAt = Math.max(...shots.map((s) => s.at));
    const together = shots.filter((s) => Math.abs(s.at - allAt) < 1e-6);
    expect(together.length).toBe(gates.length);
    expect(shots.filter((s) => s.at < allAt - 0.05).length).toBe(gates.length);
    expect(together.filter((s) => s.boom).length).toBe(1);
    expect(shots.some((s) => s.s > 1.5)).toBe(false);
    for (const q of gates) {
      expect(q.hold).toBeGreaterThan(0);
      expect(q.cl).toBe(GIL_ARS.sphere.vanish);
    }
  });
  it("REVISI v86 Rantai Enkidu: rantai acak seperti Firman, langsung mengikat musuh yang terkena lalu hilang", () => {
    const { g, input, e } = arena();
    input.gob = idx("legion");
    let bound = 0,
      linked = 0;
    run(g, input, 2.0, () => {
      input.gob = -1;
      bound = Math.max(bound, e.bindT);
      linked = Math.max(linked, g.gilArsChains?.length ?? 0);
    });
    expect(linked).toBe(GIL_ARS.legion.chains);
    expect(bound).toBeGreaterThan(GIL_ARS.legion.hold);
    run(g, input, 6);
    expect(g.gilArsChains ?? null).toBeNull();
  });
  it("REVISI v86: Semburan Tanah & Lorong Langit — portal berjejer MENGEJAR musuh", () => {
    for (const id of ["erupt", "corridor"] as ArsKind[]) {
      const { g, input, e } = arena();
      e.z = g.p.z + 16;
      input.gob = idx(id);
      const xs: { x: number; z: number; y: number }[] = [];
      run(g, input, 2.6, () => {
        input.gob = -1;
        for (const q of g.gilArs?.gates ?? []) if (!xs.some((o) => o.x === q.x && o.z === q.z)) xs.push({ x: q.x, z: q.z, y: q.y });
        e.x += 0.05;
      });
      const K = id === "erupt" ? GIL_ARS.erupt : GIL_ARS.corridor;
      // REVISI v88: Semburan Tanah berhenti begitu sampai di kaki musuh lalu membuka lingkar tombak + portal raksasa
      if (id === "erupt") expect(xs.length, id).toBeGreaterThanOrEqual(GIL_ARS.erupt.minN + GIL_ARS.erupt.ring + 1);
      else expect(xs.length, id).toBe(K.n);
      const d0 = Math.hypot(xs[0]!.x - e.x, xs[0]!.z - e.z),
        d1 = Math.hypot(xs[xs.length - 1]!.x - e.x, xs[xs.length - 1]!.z - e.z);
      expect(d1, id).toBeLessThan(d0);
      if (id === "corridor") expect(Math.min(...xs.map((q) => q.y))).toBeGreaterThan(6);
      else expect(Math.max(...xs.map((q) => q.y))).toBeLessThan(0.5);
    }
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