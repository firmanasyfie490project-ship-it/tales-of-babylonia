// REVISI v70 — fasilitas umum Uruk, ruang administrasi istana, jalan & gerbang perbatasan, hero penghuni & barisan Capitano.
import { describe, expect, it } from "vitest";
import * as THREE from "three";
import * as W from "../game/urukWorld";
import { civicPlaces, residentAt, squadPlan, civicView } from "../game/urukCivic";
import { residentPose } from "../game/urukRoutes";

const fl = (f: number, s: number) => {
  const [x, z] = W.toWorld(f, s);
  return W.exploreFloor(x, z);
};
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

describe("REVISI v70 — fasilitas Uruk", () => {
  it("rumah sakit & barak: benda padat ditabrak, sisa lahan rata & bisa dipijak", () => {
    for (const F of W.facilities()) {
      for (const b of F.solids) {
        const [f, s] = W.facPoint(F, b.u, b.t);
        const y = fl(f, s);
        if (W.STEP_KINDS.has(b.kind)) expect(y).toBeCloseTo(W.CY + b.h, 2);
        else expect(y).toBeGreaterThanOrEqual(W.BLOCK);
      }
      let bad = 0;
      for (let u = -(F.r1 - F.r0) / 2; u <= (F.r1 - F.r0) / 2; u += 1)
        for (let t = -F.hw; t <= F.hw; t += 1) {
          if (
            F.solids.some((b) => Math.abs(u - b.u) <= b.hu + 0.6 && Math.abs(t - b.t) <= b.ht + 0.6)
          )
            continue;
          if (Math.abs(fl(...W.facPoint(F, u, t)) - W.CY) > 0.05) bad++;
        }
      expect(bad).toBe(0);
    }
  });
  it("ladang & parit irigasi tidak menimpa fasilitas", () => {
    const L = W.urukLayout();
    for (const p of L.parcels) {
      const rm = (p.r0 + p.r1) / 2,
        am = (p.a0 + p.a1) / 2;
      expect(W.facilityAt(Math.cos(am) * rm, Math.sin(am) * rm, 2)).toBeNull();
    }
  });
  it("ruang administrasi istana: lantai teras 1, meja padat & bisa dicapai dari teras depan", () => {
    const T1 = W.CY + W.ZIG.tiers[0]!.top;
    expect(fl(0, -42.8)).toBeCloseTo(T1, 2);
    expect(fl(0, (W.ADMIN.table.s0 + W.ADMIN.table.s1) / 2)).toBeGreaterThanOrEqual(W.BLOCK);
    expect(fl(-5, W.ADMIN.s0 + 0.3)).toBeGreaterThanOrEqual(W.BLOCK);
    // flood-fill dari teras depan
    const st = 0.5,
      seen = new Set<number>(),
      q: [number, number, number][] = [[90, -40, fl(45, -20)]];
    seen.add(90 * 10000 - 40);
    let ok = false;
    while (q.length && !ok) {
      const [i, j, y] = q.shift()!;
      if (Math.hypot(i * st, j * st + 42.5) < 1) ok = true;
      for (const [di, dj] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const) {
        const ni = i + di,
          nj = j + dj,
          k = ni * 10000 + nj;
        if (seen.has(k) || Math.hypot(ni * st - 45, nj * st + 20) > 80) continue;
        const y2 = fl(ni * st, nj * st);
        if (y2 >= W.BLOCK || y2 - y > W.STEP_UP || y - y2 > 3) continue;
        seen.add(k);
        q.push([ni, nj, y2]);
      }
    }
    expect(ok).toBe(true);
  });
  it("jalan perbatasan menyatu dengan tanah & gerbang batas padat", () => {
    for (const b of W.BORDER_ROADS) {
      let prev = NaN;
      for (let al = b.r0 + 2; al < b.r1 - 2; al += 2) {
        const f = Math.cos(b.a) * al,
          s = Math.sin(b.a) * al;
        const y = fl(f, s);
        expect(y).toBeLessThan(W.BLOCK);
        if (!Number.isNaN(prev)) expect(Math.abs(y - prev)).toBeLessThan(W.STEP_UP);
        prev = y;
      }
      expect(fl(Math.cos(b.a) * b.r1, Math.sin(b.a) * b.r1)).toBeGreaterThanOrEqual(W.BLOCK);
      const [x, z] = W.toWorld(Math.cos(b.a) * (b.r1 - 8), Math.sin(b.a) * (b.r1 - 8));
      expect(W.exploreZone(x, z)).toContain("belum dibuka");
    }
  });
  it("hero penghuni di tempat kerja baru", () => {
    const P = civicPlaces();
    const get = (id: string) => P.residents.find((r) => r.id === id)!;
    for (const id of ["anastasya", "pierro"]) {
      const ps = residentAt(get(id), 10);
      expect(W.inAdminHall(ps.f, ps.s)).toBe(true);
      expect(residentAt(get(id), 22).inside).toBe(true);
    }
    expect(W.facilityAt(...get("rukkha").at)?.id).toBe("hospital");
    expect(W.facilityAt(...get("arthur").at)?.id).toBe("barracks");
    expect(W.facilityAt(...get("heracles").at)?.id).toBe("barracks");
    const rn = get("rinnedottir").at;
    expect(Math.hypot(rn[0] - W.TEMPLE.f, rn[1] - W.TEMPLE.s)).toBeLessThan(25);
    expect(get("rukkha").role).toContain("Rumah Sakit");
    expect(get("capitano").plan).toBe(squadPlan());
    for (const id of [
      "anastasya",
      "rinnedottir",
      "rukkha",
      "arthur",
      "heracles",
      "capitano",
      "pierro",
    ])
      expect(get(id).say?.work.length).toBeGreaterThan(0);
    // tidak ada penghuni yang memakai hero pemain (Firman)
    expect(P.residents.some((r) => r.hero === civicView.playerHero)).toBe(false);
  });
  it("barisan Capitano benar-benar berbaris (rute barak ↔ istana tersambung)", () => {
    const p = squadPlan();
    let moving = 0;
    // REVISI v72: barisan kini berpatroli LUAR TEMBOK 07.00–14.00, di barak di luar jam itu
    for (let h = 7; h < 14; h += 0.02) if (residentPose(p, h).moving) moving++;
    expect(moving).toBeGreaterThan(5);
    expect(residentPose(p, 15).moving).toBe(false);
  });
  it("scene fasilitas terbangun (1 InstancedMesh 24 prajurit)", { timeout: 120000 }, async () => {
    stubCanvas();
    const { buildFacilities, SQUAD_N, TRAIN_N } = await import("../game/scene/urukFacilities");
    const g = new THREE.Group(),
      anim: ((t: number) => void)[] = [];
    buildFacilities(g, anim);
    const sq = g.getObjectByName("uruk-capitano-squad") as THREE.InstancedMesh;
    expect(sq.count).toBe(SQUAD_N + TRAIN_N);
    expect(g.getObjectByName("uruk-facilities")).toBeTruthy();
    expect(g.getObjectByName("uruk-border-roads")).toBeTruthy();
    civicView.hour = 12.4;
    const [x, z] = W.toWorld(...squadPlan().work);
    civicView.me = [x, z];
    for (const a of anim) a(1);
    for (const a of anim) a(1.05);
    civicView.hour = -1;
  });
});