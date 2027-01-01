// REVISI v87: rombak formasi Gate of Babylon — portal tunggal per posisi, rantai Enkidu atas/bawah berselang-seling,
// Bola 360° bergiliran + ledakan, tanpa getaran kamera dari Gate of Babylon & Enuma Elish.
import { describe, expect, it } from "vitest";
import { createGame, startGame, spawnTargets, step, type Game, type Input } from "../game/engine";
import { ARS_PAD, GIL_ARS, arsPlan, huntPortal, type ArsKind } from "../game/gilArsenal";
import { GIL_BOOM_T } from "../game/engine";

const idle = (): Input => ({
  mx: 0,
  my: 0,
  camYaw: 0,
  attack: false,
  skill: false,
  burst: false,
  dash: false,
  switchTo: -1,
});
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

describe("REVISI v87 Gilgamesh — Gate of Babylon", () => {
  it("Rantai Enkidu: lurus portal → portal, ada portal di kedua ujung, atas→tanah dan tanah→atas", () => {
    const { chains } = arsPlan("legion", ctx());
    expect(chains.length).toBe(GIL_ARS.legion.chains);
    let down = 0,
      up = 0;
    for (const c of chains) {
      expect(c.ex).toBeDefined();
      const ex = c.ex!,
        ey = c.ey!,
        ez = c.ez!;
      // sasaran (titik bidik) berada tepat pada garis portal awal → portal ujung
      const ux = ex - c.px,
        uy = ey - c.py,
        uz = ez - c.pz,
        L = Math.hypot(ux, uy, uz);
      const wx = c.tx - c.px,
        wy = c.ty - c.py,
        wz = c.tz - c.pz;
      const k = (wx * ux + wy * uy + wz * uz) / (L * L);
      expect(k).toBeGreaterThan(0.05);
      expect(k).toBeLessThan(1);
      const dist = Math.hypot(wx - ux * k, wy - uy * k, wz - uz * k);
      expect(dist).toBeLessThan(0.05);
      expect(L).toBeLessThan(18);
      if (c.py > ey) down++;
      else up++;
      expect(Math.min(c.py, ey)).toBeGreaterThanOrEqual(0);
    }
    expect(down).toBeGreaterThan(3);
    expect(up).toBeGreaterThan(3);
  });
  it("Rantai Enkidu berjalan lurus di game: kepala rantai selalu pada garis portal dan musuh terjerat", () => {
    const { g, input, e } = arena();
    input.gob = idx("legion");
    let off = 0,
      bound = 0,
      seen = 0;
    run(g, input, 2.2, () => {
      input.gob = -1;
      bound = Math.max(bound, e.bindT);
      for (const c of g.gilArsChains ?? []) {
        if (c.t <= 0 || c.ex === undefined) continue;
        seen++;
        const ux = c.ex - c.px,
          uy = c.ey! - c.py,
          uz = c.ez! - c.pz,
          L = Math.hypot(ux, uy, uz) || 1;
        const hx = c.hx - c.px,
          hy = c.hy - c.py,
          hz = c.hz - c.pz;
        const k = (hx * ux + hy * uy + hz * uz) / (L * L);
        off = Math.max(off, Math.hypot(hx - ux * k, hy - uy * k, hz - uz * k));
      }
    });
    expect(seen).toBeGreaterThan(0);
    expect(off).toBeLessThan(0.02);
    expect(bound).toBeGreaterThan(0);
    run(g, input, 6);
    expect(g.gilArsChains ?? null).toBeNull();
  });
  it("REVISI v89 Gerbang Pemburu: KUBAH portal mengurung musuh dari kiri/kanan, depan/belakang, rendah sampai puncak", () => {
    const T = foes[1]!;
    const gates = Array.from({ length: GIL_ARS.wings.n }, (_, i) => huntPortal(i, T, 0, 1, 0, rnd));
    const ys = gates.map((q) => q.y);
    expect(Math.min(...ys)).toBeLessThan(2.6);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(1.1);
    expect(Math.max(...ys)).toBeGreaterThan(7);
    for (const q of gates) {
      expect(Math.hypot(q.x - T.x, q.y - 0.4, q.z - T.z)).toBeLessThan(GIL_ARS.wings.r + T.r * 1.2 + 0.8);
      expect(q.fx).toBe(T.x);
      expect(q.fz).toBe(T.z);
    }
    expect(gates.some((q) => q.z < T.z - 2)).toBe(true);
    const sides = new Set(gates.map((q) => (q.x > T.x + 0.5 ? "R" : q.x < T.x - 0.5 ? "L" : "C")));
    expect(sides.has("L") && sides.has("R")).toBe(true);
    expect(gates.some((q) => q.z > T.z + 2)).toBe(true);
  });
  it("Semburan Tanah: senjata melesat tinggi ke langit (≥ 30 m), kerusakan saat diluncurkan", () => {
    const { shots } = arsPlan("erupt", ctx());
    for (const q of shots) {
      expect(q.ty - q.py).toBeGreaterThanOrEqual(GIL_ARS.erupt.top - 1);
      expect(q.launch).toBe(true);
    }
  });
  // REVISI v90: Lorong Langit tidak lagi diakhiri pedang raksasa yang meledak — tiap portal satu senjata panjang
  it("Lorong Langit: portal mengejar musuh, satu senjata per portal, TANPA ledakan di akhir", () => {
    const { g, input, e } = arena();
    e.z = g.p.z + 16;
    const hp0 = e.hp;
    input.gob = idx("corridor");
    let boom = 0;
    run(g, input, 8, () => {
      input.gob = -1;
      boom = Math.max(boom, g.gilBooms?.length ?? 0);
    });
    expect(e.hp).toBeLessThan(hp0);
    expect(boom).toBe(0);
  });
  it("Fokus Bintang & Bola 360°: ledakan api besar (gilBooms) lalu lenyap", () => {
    for (const id of ["focus", "sphere"] as ArsKind[]) {
      const { g, input, e } = arena();
      const hp0 = e.hp;
      input.gob = idx(id);
      let boom = 0;
      run(g, input, 6, () => {
        input.gob = -1;
        boom = Math.max(boom, g.gilBooms?.length ?? 0);
      });
      expect(boom, id).toBeGreaterThan(0);
      expect(e.hp, id).toBeLessThan(hp0);
      run(g, input, GIL_BOOM_T + 0.5);
      expect(g.gilBooms?.length ?? 0, id).toBe(0);
    }
  });
  it("Tombol Gudang Harta: 2 baris × 5, tidak saling tumpuk", () => {
    expect(ARS_PAD.length).toBe(10);
    for (let i = 0; i < ARS_PAD.length; i++)
      for (let j = i + 1; j < ARS_PAD.length; j++) {
        const a = ARS_PAD[i]!,
          b = ARS_PAD[j]!;
        const sepX = Math.abs(a.right - b.right) >= a.size + 0.2,
          sepY = Math.abs(a.bottom - b.bottom) >= a.size + 0.2;
        expect(sepX || sepY).toBe(true);
      }
  });
});