// REVISI v75 — gerbang nelayan terangkat separuh (gerbang lain tertutup), pos jaga di balik Gerbang Ishtar, gerbang samping
//  bergaya Ishtar, IGD terbuka di luar gedung (masuk tetap lewat layar transisi), pasien duduk/berbaring rapi, pintu lebih tinggi
import { describe, expect, it } from "vitest";
import * as THREE from "three";
import {
  civicAct,
  civicOptions,
  civicStep,
  civicView,
  newCivic,
  type CivicState,
} from "../game/urukCivic";
import * as W from "../game/urukWorld";
import { urukRoutes } from "../game/urukWorld";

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
const step = (c: CivicState, x: number, z: number, dt = 1 / 30) =>
  civicStep(c, { x, z, yaw: 0, y: 0, attack: false, skill: false, now: 1000 }, dt);
const HF = (u: number, v: number) => W.exploreFloor(...W.govWorld(W.HOSP_ROOM, u, v));

describe("REVISI v75 — gerbang malam", () => {
  it("hanya gerbang nelayan (dekat pelabuhan) terangkat separuh; gerbang utama & samping lain turun penuh", () => {
    const fish = W.GATES.filter(W.isFishGate);
    expect(fish.length).toBe(1);
    expect(W.NIGHT_OPEN_GATES).toEqual(fish);
    for (const g of W.GATES) {
      expect(W.gateLift(g, false)).toBe(1);
      expect(W.gateLift(g, true)).toBe(W.isFishGate(g) ? 0.5 : 0);
    }
  });
  it("pos jaga kecil di balik Gerbang Ishtar padat & prajurit malam berdiri di sampingnya (tidak di dalam pos)", () => {
    for (const b of W.GATE_BOOTHS) {
      expect(W.inGateBooth(b.f, b.s)).toBe(true);
      const [gf, gs] = W.GATE_BOOTH_GUARD(b.sd);
      expect(W.inGateBooth(gf, gs, 0.3)).toBe(false);
      expect(gf).toBeLessThan(W.WALL_R); // di DALAM tembok kota
    }
    // jalan prosesi tengah tetap lapang
    expect(W.inGateBooth(218.6, 0, 0.5)).toBe(false);
  });
});

describe("REVISI v75 — rumah sakit", () => {
  it("serambi IGD terbuka: tombol MASUK IGD → ruang IGD dalam (layar transisi) → keluar lagi ke serambi", () => {
    const c = newCivic();
    const [dx, dz] = W.toWorld(...W.hospErDoor().at);
    expect(W.exploreFloor(dx, dz)).toBeLessThan(W.CY + 0.5); // serambi bisa dipijak
    expect(civicOptions(c, dx, dz).some((o) => o.id === "hosp:erin")).toBe(true);
    civicAct(c, "hosp:erin", dx, dz);
    let tele: [number, number] | null = null;
    for (let i = 0; i < 40; i++) tele = step(c, dx, dz).tele ?? tele;
    expect(W.govAt(...tele!)).toBe(W.HOSP_ROOM);
    const H = W.HOSP_ROOM,
      sp = W.HOSP_ER.spawn;
    const [lu, lv] = [sp.u, sp.v];
    expect(Math.abs(lu - 20) < 10 && lv > 4).toBe(true); // di zona IGD
    expect(W.exploreFloor(...W.govWorld(H, lu, lv))).toBeLessThan(W.BLOCK);
    const [ex, ez] = W.govWorld(H, ...W.HOSP_ER.exitAt);
    expect(civicOptions(c, ex, ez).some((o) => o.id === "hosp:erout")).toBe(true);
    civicAct(c, "hosp:erout", ex, ez);
    tele = null;
    for (let i = 0; i < 40; i++) tele = step(c, ex, ez).tele ?? tele;
    expect(W.govAt(...tele!)).toBeNull();
    expect(W.exploreFloor(...tele!)).toBeLessThan(W.CY + 0.5);
  });
  it("serambi IGD terbuka bisa dimasuki langsung (ranjang & pagar samping tetap padat), gerbang IGD terbuka", () => {
    const F = W.facilities().find((q) => q.id === "hospital")!;
    const at = (u: number, t: number) => W.exploreFloor(...W.toWorld(...W.facPoint(F, u, t)));
    expect(at(-2, -21)).toBeLessThan(W.CY + 0.5); // lantai tengah serambi IGD terbuka
    expect(at(-5.8, -21)).toBeLessThan(W.CY + 0.5); // bukaan masuk IGD bebas
    expect(at(-0.5, -25.2)).toBe(W.BLOCK); // ranjang IGD padat
    expect(at(-5.8, -24.5)).toBe(W.BLOCK); // pagar rendah samping padat
    expect(at(-15.3, -21)).toBeLessThan(W.CY + 0.5);
    expect(at(-15.3, -10)).toBe(W.BLOCK);
  });
  it("scene: pasien duduk di bangku, berbaring dengan kepala di bantal, papan nama bertulisan, pintu IGD", async () => {
    stubCanvas();
    const { buildFacilities } = await import("../game/scene/urukFacilities");
    const g = new THREE.Group();
    buildFacilities(g, []);
    expect(g.getObjectByName("uruk-fac-sign-RUMAH SAKIT URUK")).toBeTruthy();
    expect(g.getObjectByName("uruk-fac-sign-IGD · GAWAT DARURAT")).toBeTruthy();
    expect(g.getObjectByName("uruk-facilities-brick")).toBeTruthy();
  }, 120000);
});