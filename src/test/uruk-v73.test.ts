// REVISI v73 — rumah sakit besar (pendaftaran, bangsal, konsultasi, shift malam), barak HD berpagar, regu Arthur & Heracles
import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { civicPlaces, civicView, squadLeaders } from "../game/urukCivic";
import * as W from "../game/urukWorld";
import { onPatrol, residentPose, blankPose, routeBetween } from "../game/urukRoutes";

const stubCanvas = () => {
  const ctx = new Proxy(
    {},
    {
      get: (_t, k) =>
        k === "createRadialGradient" || k === "createLinearGradient" || k === "createPattern"
          ? () => ({ addColorStop() {} })
          : k === "getImageData" || k === "createImageData"
            ? (_a: number, _b: number, w = 4, h = 4) => ({
                data: new Uint8ClampedArray(w * h * 4),
                width: w,
                height: h,
              })
            : k === "measureText"
              ? () => ({ width: 10 })
              : () => {},
      set: () => true,
    },
  );
  HTMLCanvasElement.prototype.getContext = (() => ctx) as never;
};
const F = (id: string) => W.facilities().find((f) => f.id === id)!;
const at = (f: W.Facility, u: number, t: number) => W.toWorld(...W.facPoint(f, u, t));

describe("REVISI v73 — rumah sakit & barak", () => {
  it("rumah sakit lebih besar: pendaftaran, bangsal & ruang konsultasi bisa dimasuki dari gerbang", () => {
    const H = F("hospital");
    expect(H.r1 - H.r0).toBeGreaterThan(28);
    expect(H.solids.filter((b) => b.kind === "bed").length).toBeGreaterThanOrEqual(12);
    const gate = W.facPoint(H, -17, 0);
    for (const [u, t] of [
      [-3, 2], // pendaftaran
      [3, -18], // bangsal
      [-2.6, 20], // konsultasi 1
      [8.6, 20], // konsultasi 2
    ] as const) {
      const [x, z] = at(H, u, t);
      expect(W.exploreFloor(x, z)).toBeLessThan(W.CY + 0.5);
    }
    // halaman di balik gerbang tersambung ke jalan kota
    expect(routeBetween(gate, W.facPoint(H, -11.5, 0))).not.toBeNull();
  });
  it("barak dipagari: rute warga dari luar tidak menembus pagar", () => {
    const B = F("barracks");
    const fences = B.solids.filter((b) => b.kind === "fence");
    expect(fences.length).toBeGreaterThanOrEqual(4);
    for (const b of fences) {
      const [x, z] = at(B, b.u, b.t);
      expect(W.exploreFloor(x, z)).toBeGreaterThanOrEqual(W.BLOCK);
    }
  });
  it("Rukkhadevata tetap di rumah sakit; Arthur & Heracles tak keluyuran di luar gilirannya", () => {
    const R = civicPlaces().residents;
    const rk = R.find((r) => r.id === "rukkha")!;
    expect(rk.plan?.out).toBeNull();
    const o = blankPose();
    for (const id of ["arthur", "heracles"]) {
      const r = R.find((q) => q.id === id)!;
      expect(r.plan?.home).toBeNull();
      expect(r.plan?.out).toBeNull();
      for (let h = 0; h < 24; h += 0.5) {
        residentPose(r.plan!, h, o);
        if (!onPatrol(r.plan!, h) && !o.inside) {
          const w = r.plan!.work;
          expect(Math.hypot(o.f - w[0], o.s - w[1]), `${id} ${h}`).toBeLessThan(3);
        }
      }
    }
    // tiga regu, masing-masing mengikuti rencana komandannya
    const L = squadLeaders();
    expect(L.map((l) => l.id).sort()).toEqual(["arthur", "capitano", "heracles"]);
    expect(onPatrol(L.find((l) => l.id === "arthur")!.plan, 16)).toBe(true);
    expect(onPatrol(L.find((l) => l.id === "heracles")!.plan, 23)).toBe(true);
  });
  it("scene: staf rumah sakit siang/malam, pasien berbaring, regu & lengan tombak latihan", async () => {
    stubCanvas();
    const { buildFacilities, SQUAD_N, TRAIN_N } = await import("../game/scene/urukFacilities");
    const g = new THREE.Group(),
      anim: ((t: number) => void)[] = [];
    buildFacilities(g, anim);
    expect(SQUAD_N).toBe(60);
    expect((g.getObjectByName("uruk-train-arms") as THREE.InstancedMesh).count).toBe(TRAIN_N);
    const H = F("hospital");
    civicView.me = at(H, 0, 0);
    civicView.hour = 10;
    for (const a of anim) a(1);
    expect(g.getObjectByName("uruk-hospital-day")!.visible).toBe(true);
    expect(g.getObjectByName("uruk-hospital-night")!.visible).toBe(false);
    expect(g.getObjectByName("uruk-hospital-roof")!.visible).toBe(false); // pemain di dalam → atap disembunyikan
    civicView.hour = 22;
    for (const a of anim) a(1.2);
    expect(g.getObjectByName("uruk-hospital-night")!.visible).toBe(true);
    expect(g.getObjectByName("uruk-hospital-day")!.visible).toBe(false);
    // tusukan tombak: lengan bergerak maju-mundur
    const arms = g.getObjectByName("uruk-train-arms") as THREE.InstancedMesh;
    civicView.hour = 10;
    civicView.me = at(F("barracks"), 0, 0);
    const p = new THREE.Vector3(),
      m = new THREE.Matrix4(),
      seen: number[] = [];
    for (let k = 0; k < 12; k++) {
      for (const a of anim) a(2 + k * 0.25);
      arms.getMatrixAt(0, m);
      p.setFromMatrixPosition(m);
      seen.push(p.x + p.z);
    }
    expect(Math.max(...seen) - Math.min(...seen)).toBeGreaterThan(0.2);
    civicView.hour = -1;
  });
});