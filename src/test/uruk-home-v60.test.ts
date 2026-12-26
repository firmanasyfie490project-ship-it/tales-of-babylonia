// FILE: src/test/uruk-home-v60.test.ts  (file BARU — salin SEMUA isi, Ctrl+A → Delete → tempel)
// REVISI v60 — rumah Firman: kasur pas, sayap kamar mandi & dapur bisa dimasuki, perabot baru padat.
import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { BLOCK, HOMES, HOME_Y, exploreFloor, homeWorld } from "../game/urukWorld";
import { buildHomeInteriors } from "../game/scene/urukHome";

const stubCanvas = () => {
  const ctx = new Proxy(
    {},
    {
      get: (_t, k) =>
        k === "createRadialGradient" || k === "createLinearGradient" || k === "createPattern"
          ? () => ({ addColorStop() {} })
          : k === "getImageData" || k === "createImageData"
            ? () => ({ data: new Uint8ClampedArray(4) })
            : () => {},
      set: () => true,
    },
  );
  HTMLCanvasElement.prototype.getContext = (() => ctx) as never;
};

const floorAt = (hi: number, u: number, v: number) => {
  const H = HOMES[hi]!;
  const [x, z] = homeWorld(H, u, v);
  return exploreFloor(x, z);
};

describe("REVISI v60 — interior rumah Firman", () => {
  it("titik tidur berada di dalam rangka kasur (solid[0]) kedua rumah", () => {
    for (const H of HOMES) {
      const b = H.solid[0]!;
      expect(H.bed.u).toBeGreaterThan(b.u0);
      expect(H.bed.u).toBeLessThan(b.u1);
      expect(H.bed.v).toBeGreaterThan(b.v0);
      expect(H.bed.v).toBeLessThan(b.v1);
    }
  });

  it("pintu sekat kamar mandi & dapur bisa dilewati, sekatnya padat", () => {
    // rumah biasa: pintu kamar mandi u −6.65 v −0.1, dapur u 6.65 v −2.45
    expect(floorAt(0, -6.65, -0.1)).toBe(HOME_Y);
    expect(floorAt(0, 6.65, -2.45)).toBe(HOME_Y);
    expect(floorAt(0, -6.65, 3.5)).toBe(BLOCK);
    expect(floorAt(0, 6.65, 3.5)).toBe(BLOCK);
    // di dalam sayap bisa berdiri
    expect(floorAt(0, -8.4, 0)).toBe(HOME_Y);
    expect(floorAt(0, 7.6, -2.4)).toBe(HOME_Y);
    // rumah mewah: pintu pemandian v −2.65, dapur v −3.7
    expect(floorAt(1, -10.15, -2.65)).toBe(HOME_Y);
    expect(floorAt(1, 10.15, -3.7)).toBe(HOME_Y);
    expect(floorAt(1, -12.0, -1.0)).toBe(HOME_Y);
    expect(floorAt(1, 11.2, -3.7)).toBe(HOME_Y);
  });

  it("bak mandi & tungku padat", () => {
    expect(floorAt(0, -8.95, -4.1)).toBe(BLOCK);
    expect(floorAt(0, 9.45, -4.4)).toBe(BLOCK);
    expect(floorAt(1, -12.25, -5.9)).toBe(BLOCK);
    expect(floorAt(1, 13.0, -5.0)).toBe(BLOCK);
  });

  it("interior terbangun dengan mesh air & tanpa NaN", () => {
    stubCanvas();
    const anim: ((t: number) => void)[] = [];
    const root = buildHomeInteriors(anim);
    for (const f of anim) f(1.5);
    const names: string[] = [];
    let bad = 0;
    root.traverse((o) => {
      names.push(o.name);
      const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined;
      const p = g?.getAttribute?.("position");
      if (p) for (let i = 0; i < p.array.length; i++) if (!Number.isFinite(p.array[i]!)) bad++;
    });
    expect(names.filter((n) => n === "home-water").length).toBe(2);
    expect(bad).toBe(0);
  });
});