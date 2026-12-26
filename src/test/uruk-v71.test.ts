// REVISI v71 — Balai Pemerintahan istana Uruk: 2 lantai (pengadilan & perpustakaan · administrasi & perbendaharaan)
import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { civicAct, civicOptions, civicStep, newCivic, type CivicState } from "../game/urukCivic";
import {
  BLOCK,
  CY,
  GOV_COUNCIL,
  GOV_DOORS,
  GOV_PORCH,
  GOV_ROOMS,
  GOV_Y,
  HOMES,
  exploreFloor,
  govAt,
  govLocal,
  govWorld,
  homeAt,
  homeWorld,
  toWorld,
} from "../game/urukWorld";
import { buildGovDoorGuards, buildGovInteriors } from "../game/scene/urukGov";

const stubCanvas = () => {
  const ctx = new Proxy(
    {},
    {
      get: (_t, k) =>
        k === "createRadialGradient" || k === "createLinearGradient" || k === "createPattern"
          ? () => ({ addColorStop() {} })
          : k === "getImageData" || k === "createImageData"
            ? () => ({ data: new Uint8ClampedArray(4) })
            : k === "measureText"
              ? () => ({ width: 10 })
              : () => {},
      set: () => true,
    },
  );
  HTMLCanvasElement.prototype.getContext = (() => ctx) as never;
};
const step = (c: CivicState, x: number, z: number, dt = 1 / 30) =>
  civicStep(c, { x, z, yaw: 0, y: 0, attack: false, skill: false, now: 1000 }, dt);
const F = (G: (typeof GOV_ROOMS)[number], u: number, v: number) => {
  const [x, z] = govWorld(G, u, v);
  return exploreFloor(x, z);
};

describe("REVISI v71 — Balai Pemerintahan istana", () => {
  it("dua lantai, luas, tidak bertumpuk dengan rumah pribadi", () => {
    expect(GOV_ROOMS.length).toBe(2);
    for (const G of GOV_ROOMS) {
      expect(G.hu * 2 * G.hv * 2).toBeGreaterThan(1500);
      for (const H of HOMES)
        for (const [u, v] of [
          [0, 0],
          [H.hx, H.hz],
          [-H.hx, -H.hz],
          [H.hx, -H.hz],
          [-H.hx, H.hz],
        ] as const) {
          const [x, z] = homeWorld(H, u, v);
          expect(govAt(x, z)).toBeNull();
        }
      for (const [u, v] of [
        [0, 0],
        [G.hu, G.hv],
        [-G.hu, -G.hv],
      ] as const) {
        const [x, z] = govWorld(G, u * 0.95, v * 0.95);
        expect(homeAt(x, z)).toBeNull();
        expect(govAt(x, z)).toBe(G);
      }
      const [lu, lv] = govLocal(G, ...govWorld(G, 3, -7));
      expect(lu).toBeCloseTo(3, 6);
      expect(lv).toBeCloseTo(-7, 6);
    }
    expect(govAt(GOV_ROOMS[0]!.x, GOV_ROOMS[0]!.z)).not.toBe(
      govAt(GOV_ROOMS[1]!.x, GOV_ROOMS[1]!.z),
    );
  });

  it("titik muncul, pintu keluar & tangga bisa dipijak; dinding, rak & meja padat", () => {
    for (const G of GOV_ROOMS) {
      expect(F(G, G.spawn.u, G.spawn.v)).toBe(GOV_Y);
      expect(F(G, G.exitAt[0], G.exitAt[1])).toBe(GOV_Y);
      expect(F(G, G.stairSpawn.u, G.stairSpawn.v)).toBe(GOV_Y);
      expect(F(G, G.hu + 0.2, 0)).toBe(BLOCK);
      expect(F(G, 0, -G.hv - 0.2)).toBe(BLOCK);
      for (const b of G.solid) expect(F(G, (b.u0 + b.u1) / 2, (b.v0 + b.v1) / 2)).toBe(BLOCK);
    }
  });

  it("meja bundar bersusun: lantai naik per tingkat, meja melengkung padat, lorong terbuka ke pintu", () => {
    const G = GOV_ROOMS[0]!,
      C = GOV_COUNCIL;
    expect(F(G, C.cu, C.cv)).toBe(GOV_Y);
    // lorong (+v) naik bertahap
    let last = GOV_Y;
    for (let k = 0; k < 3; k++) {
      const y = F(G, C.cu, C.cv + C.steps[k]! + 0.5);
      expect(y).toBeGreaterThan(last);
      expect(y - last).toBeLessThan(0.45);
      last = y;
    }
    // meja di samping (bukan lorong) padat
    expect(F(G, C.cu + C.steps[0]! + 0.55, C.cv)).toBe(BLOCK);
    expect(F(G, C.cu, C.cv - C.steps[1]! - 0.55)).toBe(BLOCK);
  });

  it("serambi pintu lantai 1 berundak landai dari halaman ke landasan pintu", () => {
    let last = -1;
    for (let s = GOV_PORCH.s1 - 0.3; s <= GOV_DOORS.f1.at[1]; s += 0.2) {
      const [x, z] = toWorld(0, s);
      const y = exploreFloor(x, z);
      expect(y).toBeLessThan(BLOCK);
      if (last >= 0) expect(y - last).toBeLessThan(0.6);
      last = y;
    }
    expect(last).toBeCloseTo(CY + GOV_PORCH.top, 1);
  });

  it("masuk dari serambi → naik tangga ke lantai 2 → turun → keluar lagi", () => {
    const c = newCivic();
    const [dx, dz] = toWorld(...GOV_DOORS.f1.at);
    expect(civicOptions(c, dx, dz).some((o) => o.id === "gov:in1")).toBe(true);
    civicAct(c, "gov:in1", dx, dz);
    let tele: [number, number] | null = null;
    for (let i = 0; i < 40; i++) tele = step(c, dx, dz).tele ?? tele;
    expect(tele).not.toBeNull();
    expect(govAt(...tele!)).toBe(GOV_ROOMS[0]);
    const G1 = GOV_ROOMS[0]!,
      G2 = GOV_ROOMS[1]!;
    const [sx, sz] = govWorld(G1, ...G1.stairAt);
    expect(civicOptions(c, sx, sz).some((o) => o.id === "gov:up")).toBe(true);
    civicAct(c, "gov:up", sx, sz);
    tele = null;
    for (let i = 0; i < 40; i++) tele = step(c, sx, sz).tele ?? tele;
    expect(govAt(...tele!)).toBe(G2);
        const [ex2, ez2] = govWorld(G2, ...G2.exitAt);
    // REVISI v72: lantai 1 & 2 terbuka untuk rakyat → pintu teras lantai 2 boleh dilewati
    expect(civicOptions(c, ex2, ez2).some((o) => o.id === "gov:out2")).toBe(true);
    const [s2x, s2z] = govWorld(G2, ...G2.stairAt);
    civicAct(c, "gov:down", s2x, s2z);
    tele = null;
    for (let i = 0; i < 40; i++) tele = step(c, s2x, s2z).tele ?? tele;
    expect(govAt(...tele!)).toBe(G1);
    const [ex, ez] = govWorld(G1, ...G1.exitAt);
    expect(civicOptions(c, ex, ez).some((o) => o.id === "gov:out1")).toBe(true);
    civicAct(c, "gov:out1", ex, ez);
    tele = null;
    for (let i = 0; i < 40; i++) tele = step(c, ex, ez).tele ?? tele;
    expect(govAt(...tele!)).toBeNull();
    expect(exploreFloor(...tele!)).toBeLessThan(BLOCK);
  });

  it("interior & staf istana terbangun, lantai tersembunyi sampai dimasuki", () => {
    stubCanvas();
    const anim: ((t: number) => void)[] = [];
    const g = buildGovInteriors(anim, 1);
    expect(g.children.length).toBe(2);
    let staff = 0,
      meshes = 0;
    g.traverse((o) => {
      if (o.name === "uruk-gov-staff") staff++;
      if ((o as THREE.Mesh).isMesh) meshes++;
    });
    expect(staff).toBe(2);
    expect(meshes).toBeLessThan(60);
    for (const f of anim) f(1);
    for (const ch of g.children) expect(ch.visible).toBe(false);
    const guards = buildGovDoorGuards(anim);
    expect(guards.children.length).toBeGreaterThan(0);
  }, 120000);
});