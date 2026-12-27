// REVISI v72 — istana Uruk lantai 1 & 2 terbuka, rumah sakit & barak di dalam tembok, jadwal patroli Capitano/Arthur/Heracles
import { describe, expect, it } from "vitest";
import * as THREE from "three";
import {
  civicOptions,
  civicPalacePush,
  civicPlaces,
  newCivic,
  palaceRestricted,
  residentAt,
  squadPlan,
} from "../game/urukCivic";
import * as W from "../game/urukWorld";
import { onPatrol, residentPose } from "../game/urukRoutes";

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

describe("REVISI v72 — istana, fasilitas & patroli Uruk", () => {
  it("rumah sakit & barak berada DI DALAM tembok (REVISI v77: di kavling lapis 3), tanpa rumah warga di atasnya", () => {
    for (const F of W.facilities()) {
      expect(F.r1).toBeLessThan(W.WALL_R - W.WALL_T / 2 - 4);
      // REVISI v77: dulu belakang istana (θ ≈ π) — kini RS di kavling cadangan barat (samping), Barak di belakang
      expect(F.r0).toBeGreaterThanOrEqual(W.PLOT_R.r0);
      if (F.id === "barracks") expect(Math.cos(F.a)).toBeLessThan(-0.8);
      // lahan fasilitas tidak memotong jalan melingkar / jalan radial
      for (const b of F.solids) {
        const [f, s] = W.facPoint(F, b.u, b.t);
        const r = Math.hypot(f, s);
        expect(r > W.RING_STREET.r0 - 0.5 && r < W.RING_STREET.r1 + 0.5).toBe(false);
      }
    }
    const LY = W.urukLayout();
    for (const h of LY.houses) expect(W.facilityAt(h.f, h.s, 0.5)).toBeNull();
    const [x, z] = W.toWorld(...W.facPoint(W.facilities()[1]!, 0, 0));
    expect(W.exploreZone(x, z)).toContain("Barak");
  });

  it("Il Capitano + barisan patroli LUAR tembok 07.00–14.00, di barak di luar jam itu", () => {
    const p = squadPlan();
    expect(onPatrol(p, 6.9)).toBe(false);
    expect(onPatrol(p, 7.1)).toBe(true);
    expect(onPatrol(p, 13.9)).toBe(true);
    expect(onPatrol(p, 14.1)).toBe(false);
    let outside = 0;
    for (let h = 7.5; h < 13.5; h += 0.25) {
      const ps = residentPose(p, h);
      expect(ps.moving).toBe(true);
      if (Math.hypot(ps.f, ps.s) > W.WALL_R + 3) outside++;
    }
    expect(outside).toBeGreaterThan(15);
    // akhir jam jaga kembali ke barak (tanpa teleport)
    const end = residentPose(p, 13.999);
    expect(Math.hypot(end.f - p.work[0], end.s - p.work[1])).toBeLessThan(12);
    expect(residentPose(p, 15).moving).toBe(false);
  });

  it("Arthur patroli dalam kota 14.00–21.00, Heracles 21.00–07.00", () => {
    const P = civicPlaces();
    const A = P.residents.find((r) => r.id === "arthur")!,
      H = P.residents.find((r) => r.id === "heracles")!;
    for (const h of [14.5, 16, 18, 20.5]) {
      const ps = residentAt(A, h);
      expect(ps.phase).toBe(6);
      expect(Math.hypot(ps.f, ps.s)).toBeLessThan(W.WALL_R);
    }
    for (const h of [21.5, 23, 1, 4, 6.5]) {
      const ps = residentAt(H, h);
      expect(ps.phase).toBe(6);
      expect(ps.inside).toBe(false);
      expect(Math.hypot(ps.f, ps.s)).toBeLessThan(W.WALL_R);
      // Arthur tidak berpatroli malam
      expect(residentAt(A, h).phase).not.toBe(6);
    }
    expect(residentAt(H, 16).phase).not.toBe(6);
    expect(residentAt(A, 10).phase).not.toBe(6);
  });

  it("teras 1 & lantai 2 boleh dimasuki, tangga agung menuju singgasana tetap dijaga", () => {
    const c = newCivic();
    // tangga agung
    let stair: [number, number] | null = null;
    for (let f = 60; f < 104 && !stair; f += 0.5) {
      const [x, z] = W.toWorld(f, 0);
      if (palaceRestricted(x, z)) stair = [x, z];
    }
    expect(stair).not.toBeNull();
    expect(civicPalacePush(c, ...stair!)).not.toBeNull();
    // teras 1 di samping (jauh dari tangga agung) TIDAK dilarang
    let terrace: [number, number] | null = null;
    for (let s = 20; s < 46 && !terrace; s += 1) {
      const [x, z] = W.toWorld(47, s);
      const y = W.exploreFloor(x, z);
      if (Math.abs(y - (W.CY + W.ZIG.tiers[0]!.top)) < 0.6) terrace = [x, z];
    }
    expect(terrace).not.toBeNull();
    expect(palaceRestricted(...terrace!)).toBe(false);
    // pintu teras lantai 2 terbuka untuk rakyat biasa
    const G2 = W.GOV_ROOMS[1]!;
    const [ex, ez] = W.govWorld(G2, ...G2.exitAt);
    expect(civicOptions(c, ex, ez).some((o) => o.id === "gov:out2")).toBe(true);
  });

  it("scene: pengawal balai = model prajurit, barak punya prajurit berlatih berkaki", { timeout: 120000 }, async () => {
    stubCanvas();
    const { buildFacilities, SQUAD_N, TRAIN_N } = await import("../game/scene/urukFacilities");
    const { civicView } = await import("../game/urukCivic");
    const g = new THREE.Group(),
      anim: ((t: number) => void)[] = [];
    buildFacilities(g, anim);
    const legs = g.getObjectByName("uruk-squad-legs") as THREE.InstancedMesh;
    expect(legs.count).toBe((SQUAD_N + TRAIN_N) * 2);
    expect(g.getObjectByName("uruk-squad-face")).toBeTruthy();
    civicView.hour = 10;
    const B = W.facilities().find((F) => F.id === "barracks")!;
    civicView.me = W.toWorld(...W.facPoint(B, 0, 0));
    for (const a of anim) a(1);
    for (const a of anim) a(1.1);
    const sq = g.getObjectByName("uruk-capitano-squad") as THREE.InstancedMesh;
    expect(sq.visible).toBe(true);
    const m = new THREE.Matrix4(),
      v = new THREE.Vector3();
    // REVISI v73: badan prajurit latihan ada di mesh tersendiri (lengan tombak bergerak terpisah)
    const tb = g.getObjectByName("uruk-train-body") as THREE.InstancedMesh;
    tb.getMatrixAt(0, m);
    v.setFromMatrixScale(m);
    expect(v.x).toBeGreaterThan(0.5); // prajurit latihan tampil siang hari
    void sq;
    civicView.hour = -1;
  });
});