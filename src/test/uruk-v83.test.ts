// REVISI v83: makan di Kedai Ninkasi (duduk → pelayan → menu → makan → bayar), lagu tema kedai, kaki tembok fasilitas
//  ditanam ke tanah, dan dermaga pelabuhan pejal.
import { beforeEach, describe, expect, it } from "vitest";
import * as THREE from "three";
import { civicAct, civicOptions, civicStep, newCivic, setCivicCrowd, civicSyncView, civicView, type CivicState } from "../game/urukCivic";
import { DINE, DINE_MENU, dineSeats } from "../game/urukTavernDine";
import { CY, exploreRideY, facilityAt, toLocal } from "../game/urukWorld";
import { frameWriter } from "../game/scene/facKit";

const step = (c: CivicState, x: number, z: number, dt = 1 / 30) =>
  civicStep(c, { x, z, yaw: 0, y: 0, attack: false, skill: false, now: 1000 }, dt);
const run = (c: CivicState, x: number, z: number, sec: number) => {
  let last: string | null = null;
  for (let t = 0; t < sec; t += 0.1) {
    const o = step(c, x, z, 0.1);
    if (o.banner) last = o.banner;
  }
  return last;
};

describe("REVISI v83 — makan di Kedai Ninkasi", () => {
  beforeEach(() => {
    localStorage.clear();
    setCivicCrowd([], 0);
  });

  it("semua bangku kosong ada di kedai, titik berdiri & lintasan pelayan bebas tabrakan", () => {
    const S = dineSeats();
    expect(S.length).toBeGreaterThanOrEqual(12);
    for (const s of S) {
      expect(facilityAt(...toLocal(s.x, s.z))?.id).toBe("tavern");
      // bangku berada di dalam kotak meja (pemain dipasang ke tinggi dudukan, bukan jatuh ke lantai)
      expect(exploreRideY(s.x, s.z)).toBeGreaterThan(1e3 - 1);
      expect(Math.abs(exploreRideY(s.sx, s.sz) - CY)).toBeLessThan(0.3);
      expect(Math.abs(exploreRideY(s.wx, s.wz) - CY)).toBeLessThan(0.3);
      for (let k = 1; k < s.path.length; k++) {
        const a = s.path[k - 1]!,
          b = s.path[k]!;
        for (let q = 0; q <= 20; q++) {
          const x = a[0] + ((b[0] - a[0]) * q) / 20,
            z = a[1] + ((b[1] - a[1]) * q) / 20;
          expect(Math.abs(exploreRideY(x, z) - CY)).toBeLessThan(0.3);
        }
      }
      // pelayan berdiri dekat bangku (bisa "menghampiri")
      expect(Math.hypot(s.wx - s.x, s.wz - s.z)).toBeLessThan(3.2);
    }
  });

  it("alur lengkap: duduk → pelayan datang → pesan → diantar → makan → tagihan → bayar → berdiri", () => {
    const c = newCivic();
    c.gold = 100;
    const s = dineSeats()[0]!;
    // berdiri di samping bangku → tombol duduk muncul
    expect(civicOptions(c, s.sx, s.sz).some((o) => o.id === "dine:sit")).toBe(true);
    civicAct(c, "dine:sit", s.sx, s.sz);
    const o = step(c, s.sx, s.sz);
    expect(o.tele).toEqual([s.x, s.z]);
    expect(o.teleY).toBeCloseTo(DINE.seatY, 5);
    expect(c.mode).toBe("sit");
    // saat pelayan masih berjalan: hanya boleh batal
    expect(civicOptions(c, s.x, s.z).map((q) => q.id)).toEqual(["dine:stand"]);
    const b = run(c, s.x, s.z, 40);
    expect(b).toContain("PELAYAN");
    expect(c.dine!.phase).toBe("menu");
    const menu = civicOptions(c, s.x, s.z);
    expect(menu.filter((q) => q.id.startsWith("dine:order:")).length).toBe(DINE_MENU.length);
    civicSyncView(c, s.x, s.z, s.yaw);
    expect(Math.hypot(civicView.dine!.x - s.wx, civicView.dine!.z - s.wz)).toBeLessThan(0.05);
    // pesan ikan bakar
    const fi = DINE_MENU.findIndex((m) => m.id === "fish");
    civicAct(c, `dine:order:${fi}`, s.x, s.z);
    expect(c.dine!.phase).toBe("fetch");
    expect(c.gold).toBe(100); // dibayar setelah makan
    // tidak bisa kabur sebelum bayar
    expect(civicOptions(c, s.x, s.z).some((q) => q.id === "dine:stand")).toBe(false);
    run(c, s.x, s.z, 80);
    expect(c.dine!.phase === "eat" || c.dine!.phase === "bill").toBe(true);
    civicSyncView(c, s.x, s.z, s.yaw);
    expect(civicView.hero.pose).toBe("dine");
    run(c, s.x, s.z, 60);
    expect(c.dine!.phase).toBe("bill");
    const pay = civicOptions(c, s.x, s.z);
    expect(pay.map((q) => q.id)).toEqual(["dine:pay"]);
    civicAct(c, "dine:pay", s.x, s.z);
    expect(c.gold).toBe(100 - DINE_MENU[fi]!.price);
    expect(c.dine!.phase).toBe("done");
    expect(civicOptions(c, s.x, s.z).map((q) => q.id)).toEqual(["dine:again", "dine:stand"]);
    civicAct(c, "dine:stand", s.x, s.z);
    const o2 = step(c, s.x, s.z);
    expect(o2.tele).toEqual([s.sx, s.sz]);
    expect(o2.teleY).toBeNull();
    expect(c.mode).toBe("walk");
    expect(c.dine).toBeNull();
  });

  it("uang kurang → pesanan ditolak, tetap di menu", () => {
    const c = newCivic();
    c.gold = 3;
    const s = dineSeats()[1]!;
    civicAct(c, "dine:sit", s.sx, s.sz);
    run(c, s.x, s.z, 40);
    const r = civicAct(c, "dine:order:0", s.x, s.z);
    expect(r).toContain("TIDAK CUKUP");
    expect(c.dine!.phase).toBe("menu");
    expect(c.gold).toBe(3);
  });
});

describe("REVISI v83 — kaki tembok & pilar fasilitas ditanam ke tanah", () => {
  it("balok tegak yang berdiri di CY diperpanjang sampai CY−0.45, pelat lantai tipis tidak", () => {
    const L: THREE.BufferGeometry[] = [];
    const B = frameWriter(L, (u, t) => [u, t], 0);
    B.box(0, 0, CY + 1.5, 0.6, 3, 0.6, 0xd8c8a0); // pilar gerbang
    B.box(5, 0, CY + 0.02, 3, 0.04, 3, 0xd8c8a0); // pelat lantai
    const box = (g: THREE.BufferGeometry) => {
      g.computeBoundingBox();
      return g.boundingBox!;
    };
    expect(box(L[0]!).min.y).toBeCloseTo(CY - 0.45, 3);
    expect(box(L[0]!).max.y).toBeCloseTo(CY + 3, 3);
    expect(box(L[1]!).min.y).toBeCloseTo(CY, 3);
  });
});