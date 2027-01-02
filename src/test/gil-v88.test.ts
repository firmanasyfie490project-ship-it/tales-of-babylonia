// REVISI v88: Gerbang Pemburu, Taring Enkidu, Busur Punggung, Semburan Tanah baru, portal tanah rebah, aturan terbang,
// dan suara Enuma Elish / Raungan Ea yang baru.
import { describe, expect, it } from "vitest";
import { createGame, startGame, spawnTargets, step, gilAirborne, type Game, type Input } from "../game/engine";
import { GIL_ARS, GROUND_PORTAL_Y, arsGates, arsPlan, eruptFinale, fangPortals, type ArsKind } from "../game/gilArsenal";
import { readFileSync } from "node:fs";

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
  let s = 7;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
})();
const foes = [0, 1, 2].map((i) => ({ id: i, x: 6 * i - 6, y: 1, z: 18, r: 1 }));
const ctx = () => ({ x: 0, z: 0, yaw: 0, tgt: foes[1]!, foes, rnd });
const idx = (id: ArsKind) => GIL_ARS.list.findIndex((d) => d.id === id);

describe("REVISI v88 Gilgamesh", () => {
  it("Busur Punggung: portal membentuk busur simetris 2 lapis di belakang, tidak di bawah bahu", () => {
    const gates = arsGates(arsPlan("halo", ctx()).shots);
    expect(gates.length).toBe(GIL_ARS.halo.n);
    const xs = gates.map((q) => q.x);
    expect(Math.abs(Math.max(...xs) + Math.min(...xs))).toBeLessThan(0.6); // kiri-kanan seimbang
    for (const q of gates) {
      expect(q.z).toBeLessThan(0); // di belakang
      expect(q.y).toBeGreaterThan(1.8);
    }
  });
  it("Gerbang Pemburu mengejar musuh jauh di ujung arena & terus bergerak", () => {
    const { g, input, e } = arena();
    e.z = g.p.z + 30; // ujung arena
    const hp0 = e.hp;
    input.gob = idx("wings");
    let far = 0;
    run(g, input, 3.2, () => {
      input.gob = -1;
      e.x += 0.15; // musuh kabur ke samping
      for (const q of g.gilArs?.gates ?? []) far = Math.max(far, Math.hypot(q.x - g.p.x, q.z - g.p.z));
    });
    expect(far).toBeGreaterThan(26);
    expect(e.hp).toBeLessThan(hp0);
  });
  it("Taring Enkidu: 8 portal, rantai mengejar musuh di ujung arena, menusuk & menjerat, jejaknya meliuk", () => {
    expect(fangPortals(0, 0, 0, 0).length).toBe(8);
    const { g, input, e } = arena();
    e.z = g.p.z + 30;
    const hp0 = e.hp;
    input.gob = idx("orbit");
    let bound = 0,
      maxTrail = 0;
    run(g, input, 5, () => {
      input.gob = -1;
      bound = Math.max(bound, e.bindT);
      for (const f of g.gilFang?.fangs ?? []) maxTrail = Math.max(maxTrail, f.trail.length / 3);
    });
    expect(e.hp).toBeLessThan(hp0);
    expect(bound).toBeGreaterThan(1);
    expect(maxTrail).toBeGreaterThan(25);
    run(g, input, GIL_ARS.orbit.dur + 2);
    expect(g.gilFang ?? null).toBeNull();
  });
  // REVISI v90: kipas 3 tombak dihapus — tiap portal jejak kini SATU tombak berujung api
  it("Semburan Tanah: satu tombak per portal + lingkar tombak menyilang + tombak raksasa meledak", () => {
    const fin = eruptFinale(0, 0, 10, 1.2, 0, rnd);
    expect(fin.length).toBe(GIL_ARS.erupt.ring + 1);
    const big = fin.find((s) => s.boom)!;
    expect(big.s).toBeGreaterThan(3);
    for (const s of fin) expect(s.py).toBeGreaterThanOrEqual(GROUND_PORTAL_Y - 1e-6);
    const { g, input, e } = arena();
    e.kind = 0;
    input.gob = idx("erupt");
    let booms = 0,
      fan = 0;
    run(g, input, 3, () => {
      input.gob = -1;
      booms = Math.max(booms, g.gilBooms?.length ?? 0);
      fan = Math.max(fan, g.gilArs?.shots.filter((s) => s.vis).length ?? 0);
    });
    expect(fan).toBe(0);
    expect(booms).toBeGreaterThan(0);
  });
  it("Rantai Enkidu: portal di tanah berada di atas lantai (tidak tenggelam)", () => {
    const { chains } = arsPlan("legion", ctx());
    for (const c of chains) {
      expect(c.py).toBeGreaterThanOrEqual(GROUND_PORTAL_Y - 1e-6);
      expect(c.ey!).toBeGreaterThanOrEqual(GROUND_PORTAL_Y - 1e-6);
    }
  });
  // REVISI v95: aturan terbang baru — saat terbang hanya jurus BAWAH TANAH (Semburan Tanah) yang ditolak
  it("Aturan terbang: saat terbang jurus bawah tanah Gudang Harta tidak bisa dipakai", () => {
    const { g, input } = arena();
    g.p.y = 5;
    expect(gilAirborne(g)).toBe(true);
    const cd0 = g.gilArsCd?.[idx("erupt")] ?? 0;
    input.gob = idx("erupt");
    step(g, input, 1 / 60);
    input.gob = -1;
    expect(g.gilArsCd?.[idx("erupt")] ?? 0).toBe(cd0);
    expect(g.gilArs ?? null).toBeNull();
    g.p.y = 0;
    expect(gilAirborne(g)).toBe(false);
  });
  it("suara Enuma Elish & Raungan Ea baru tersedia dan dipakai", () => {
    const a = readFileSync("src/game/audio.ts", "utf8"),
      en = readFileSync("src/game/engine.ts", "utf8");
    for (const n of ["ea_q_gate", "ea_q_rise", "ea_q_grip", "ea_seal", "ea_t_gate", "ea_t_grip"]) {
      expect(a).toContain(`  ${n}: () =>`);
      expect(en).toContain(`"${n}"`);
    }
    expect(a).toContain("function hall(");
    // REVISI v89: suara Ea = petir, dentuman beruntun & angin topan
    for (const f of ["function thunderStrike(", "function blast(", "function blasts(", "function gale("]) expect(a).toContain(f);
  });
});
describe("REVISI v89 Gilgamesh", () => {
  it("Busur Punggung: portal renggang (tidak berdempetan)", () => {
    const gates = arsGates(arsPlan("halo", ctx()).shots);
    let dmin = Infinity;
    for (let i = 0; i < gates.length; i++)
      for (let j = i + 1; j < gates.length; j++) {
        const a = gates[i]!, b = gates[j]!;
        dmin = Math.min(dmin, Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z));
      }
    // diameter portal = 2 × 1,1 × skala → harus ada celah di antara portal
    expect(dmin).toBeGreaterThan(2 * 1.1 * GIL_ARS.halo.gs + 0.3);
  });
  it("Taring Enkidu: 8 portal simetris & berjarak, portal diam (arah hadap tetap)", () => {
    const P = fangPortals(0, 0, 0, 0);
    let dmin = Infinity;
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) dmin = Math.min(dmin, Math.hypot(P[i]!.x - P[j]!.x, P[i]!.y - P[j]!.y, P[i]!.z - P[j]!.z));
    expect(dmin).toBeGreaterThan(2.1);
    const { g, input } = arena();
    input.gob = idx("orbit");
    step(g, input, 1 / 60);
    input.gob = -1;
    run(g, input, 0.6);
    const a = (g.gilArsPortals ?? []).map((q) => [q.x, q.y, q.z, q.tx, q.ty, q.tz].join());
    run(g, input, 1.5);
    const b = (g.gilArsPortals ?? []).map((q) => [q.x, q.y, q.z, q.tx, q.ty, q.tz].join());
    expect(a.length).toBe(8);
    expect(b).toEqual(a);
  });
  it("Gerbang Pemburu: kubah portal penuh di sekeliling musuh & tombak memusat", () => {
    const { g, input, e } = arena();
    input.gob = idx("wings");
    step(g, input, 1 / 60);
    input.gob = -1;
    run(g, input, 1.4);
    const gates = g.gilArs?.gates ?? [];
    expect(gates.length).toBe(GIL_ARS.wings.n);
    const q4 = new Set(gates.map((q) => `${q.x > e.x ? 1 : 0}${q.z > e.z ? 1 : 0}`));
    expect(q4.size).toBe(4);
    const hp0 = e.hp;
    run(g, input, 2);
    expect(e.hp).toBeLessThan(hp0);
  });
});