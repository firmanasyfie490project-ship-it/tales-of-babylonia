// REVISI v74 — rak istana lantai 2 tanpa tembok biru, rumah sakit tertutup (fitur masuk), gerbang besi malam,
//  tangga & jalan patroli di atas tembok (lorong tembus menara), penjaga gerbang samping dari prajurit yang ada, barak HD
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

describe("REVISI v74 — rumah sakit tertutup", () => {
  it("masuk lewat pintu depan → ruang dalam → keluar lagi ke halaman", () => {
    const c = newCivic();
    const [dx, dz] = W.toWorld(...W.hospDoor().at);
    expect(civicOptions(c, dx, dz).some((o) => o.id === "hosp:in")).toBe(true);
    civicAct(c, "hosp:in", dx, dz);
    let tele: [number, number] | null = null;
    for (let i = 0; i < 40; i++) tele = step(c, dx, dz).tele ?? tele;
    expect(W.govAt(...tele!)).toBe(W.HOSP_ROOM);
    const [ex, ez] = W.govWorld(W.HOSP_ROOM, ...W.HOSP_ROOM.exitAt);
    expect(civicOptions(c, ex, ez).some((o) => o.id === "hosp:out")).toBe(true);
    civicAct(c, "hosp:out", ex, ez);
    tele = null;
    for (let i = 0; i < 40; i++) tele = step(c, ex, ez).tele ?? tele;
    expect(W.govAt(...tele!)).toBeNull();
    expect(W.exploreFloor(...tele!)).toBeLessThan(W.CY + 0.5);
  });
  it("semua ruang (admin, apotek, IGD, rawat jalan 1/2, istirahat, rawat inap) terjangkau dari pintu", () => {
    const H = W.HOSP_ROOM,
      d = 0.5;
    const nu = Math.round((H.hu * 2) / d),
      nv = Math.round((H.hv * 2) / d);
    const idx = (i: number, j: number) => i * nv + j;
    const seen = new Uint8Array(nu * nv);
    const cu = (i: number) => -H.hu + (i + 0.5) * d,
      cv = (j: number) => -H.hv + (j + 0.5) * d;
    const free = (i: number, j: number) => HF(cu(i), cv(j)) < W.BLOCK;
    const q: [number, number][] = [
      [Math.floor((H.spawn.u + H.hu) / d), Math.floor((H.spawn.v + H.hv) / d)],
    ];
    seen[idx(...q[0]!)] = 1;
    while (q.length) {
      const [i, j] = q.pop()!;
      for (const [a, b] of [
        [i + 1, j],
        [i - 1, j],
        [i, j + 1],
        [i, j - 1],
      ] as const) {
        if (a < 0 || b < 0 || a >= nu || b >= nv || seen[idx(a, b)] || !free(a, b)) continue;
        seen[idx(a, b)] = 1;
        q.push([a, b]);
      }
    }
    for (const Z of W.HOSP_ZONES) {
      let n = 0;
      for (let i = 0; i < nu; i++)
        for (let j = 0; j < nv; j++)
          if (seen[idx(i, j)] && W.hospZoneAt(cu(i), cv(j))?.id === Z.id) n++;
      expect(n, Z.name).toBeGreaterThan(20);
    }
    // ranjang padat
    for (const b of W.HOSP_BEDS) expect(HF(b.u, b.v)).toBe(W.BLOCK);
  });
  it(
    "interior terbangun: keramik, karpet, papan nama, staf siang/malam, hanya tampil saat di dalam",
    { timeout: 60000 },
    async () => {
      stubCanvas();
      const { buildHospitalInterior } = await import("../game/scene/urukHospital");
      const anim: ((t: number) => void)[] = [];
      const built = buildHospitalInterior(anim, 1);
      // dibangun malas: kosong sampai pemain masuk
      expect(built.group.children.length).toBe(0);
      const { group, staff } = built;
      expect(staff.day.length).toBeGreaterThanOrEqual(15);
      expect(staff.night.length).toBeGreaterThanOrEqual(8);
      expect(staff.always.filter((s) => s.lie).length).toBeGreaterThanOrEqual(8);
      for (const k of ["doctor", "nurse", "clerk", "patient"] as const)
        expect(staff.day.some((s) => s.kind === k)).toBe(true);
      const names = new Set<string>();
      group.traverse((o) => names.add(o.name));
      for (const n of [
        "hosp-floor",
        "hosp-rug",
        "hosp-sign-APOTEK",
        "hosp-sign-GAWAT DARURAT",
        "hosp-sign-RAWAT INAP",
      ])
        expect(names.has(n), n).toBe(true);
      let nan = false;
      group.traverse((o) => {
        const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined;
        const p = g?.getAttribute?.("position");
        if (p)
          for (let i = 0; i < p.array.length; i++) if (!Number.isFinite(p.array[i]!)) nan = true;
      });
      expect(nan).toBe(false);
      const room = group.getObjectByName("uruk-hospital-room")!;
      civicView.me = W.toWorld(0, 0);
      civicView.hour = 10;
      for (const a of anim) a(1);
      expect(room.visible).toBe(false);
      civicView.me = W.govWorld(W.HOSP_ROOM, 0, 10);
      for (const a of anim) a(1.1);
      expect(room.visible).toBe(true);
      expect(group.getObjectByName("uruk-hospital-day")!.visible).toBe(true);
      civicView.hour = 22;
      for (const a of anim) a(1.2);
      expect(group.getObjectByName("uruk-hospital-night")!.visible).toBe(true);
      expect(group.getObjectByName("uruk-hospital-day")!.visible).toBe(false);
      civicView.hour = -1;
    },
  );
});

describe("REVISI v74 — gerbang besi, tembok, tangga", () => {
  it("malam: gerbang utama & gerbang samping biasa tertutup, gerbang nelayan terangkat separuh", () => {
    expect(W.gateNightAt(22)).toBe(true);
    expect(W.gateNightAt(3)).toBe(true);
    expect(W.gateNightAt(12)).toBe(false);
    const pt = (g: (typeof W.GATES)[number], lat: number): [number, number] =>
      W.toWorld(
        Math.cos(g.a) * W.WALL_R - Math.sin(g.a) * lat,
        Math.sin(g.a) * W.WALL_R + Math.cos(g.a) * lat,
      );
    const main = W.GATES.find((g) => g.main)!;
    const sides = W.GATES.filter((g) => !g.main);
    W.setGatesShut(false);
    for (const lat of [-6, 0, 6]) expect(W.exploreFloor(...pt(main, lat))).toBeLessThan(W.BLOCK);
    W.setGatesShut(true);
    for (const lat of [-6, 0, 6]) expect(W.exploreFloor(...pt(main, lat))).toBe(W.BLOCK);
    // REVISI v75: gerbang nelayan terangkat separuh (bisa dilewati), gerbang samping lainnya tertutup penuh
    for (const g of sides)
      for (const lat of [-3, 3])
        if (W.isFishGate(g)) expect(W.exploreFloor(...pt(g, lat))).toBeLessThan(W.BLOCK);
        else expect(W.exploreFloor(...pt(g, lat))).toBe(W.BLOCK);
    // rute nelayan yang melewati gerbang samping memakai separuh yang terbuka? (jalur ≥ 1 titik melintas tembok terbuka)
    const fish = urukRoutes().fish;
    let blocked = 0;
    for (const r of fish)
      for (const [x, z] of r.pts) {
        const [f, s] = W.toLocal(x, z);
        if (Math.abs(Math.hypot(f, s) - W.WALL_R) < 1 && W.exploreFloor(x, z) >= W.BLOCK) blocked++;
      }
    expect(blocked).toBe(0);
    W.setGatesShut(false);
  });
  it("tangga kecil naik ke tembok: dari tanah sampai puncak tanpa lompatan, pagar dalam dibuka di bordes", () => {
    const S = W.WALL_STAIR,
      rc = (S.r0 + S.r1) / 2;
    expect(W.WALL_STAIRS.length).toBeGreaterThanOrEqual(6);
    for (const st of W.WALL_STAIRS) {
      let a = st.a0 - (st.dir * 1.2) / rc;
      let [x, z] = W.toWorld(Math.cos(a) * rc, Math.sin(a) * rc);
      let y = W.exploreFloor(x, z);
      for (let i = 0; i < 128; i++) {
        a += (st.dir * 0.25) / rc;
        const [nx, nz] = W.toWorld(Math.cos(a) * rc, Math.sin(a) * rc);
        const [rx, rz] = W.exploreStep(x, z, nx, nz, y);
        expect(
          Math.hypot(rx - nx, rz - nz),
          `tangga ${st.aLand.toFixed(2)} langkah ${i}`,
        ).toBeLessThan(0.05);
        x = rx;
        z = rz;
        y = W.exploreFloor(x, z);
      }
      expect(y).toBeCloseTo(W.CY + W.WALL_H, 3);
      // bordes → puncak tembok
      for (let r = S.r1 - 0.4; r < W.WALL_R; r += 0.3) {
        const [nx, nz] = W.toWorld(Math.cos(st.aLand) * r, Math.sin(st.aLand) * r);
        const [rx, rz] = W.exploreStep(x, z, nx, nz, y);
        expect(Math.hypot(rx - nx, rz - nz)).toBeLessThan(0.05);
        x = rx;
        z = rz;
        y = W.exploreFloor(x, z);
      }
    }
  });
  it("jalan patroli keliling di puncak tembok menembus menara (lorong), gerigi & pagar tetap padat", () => {
    const r = W.WALL_R - 0.6;
    let tunnels = 0;
    // REVISI TAHAP 1: gerbang samping baru di π/2 memutus jalan patroli → diuji 2 ruas (Gerbang Ishtar → π/2 → 3π/4)
    for (const [a0, a1] of [
      [0.2, 1.45],
      [1.7, 2.2],
    ] as const)
      for (let a = a0; a < a1; a += 0.002) {
        const [x, z] = W.toWorld(Math.cos(a) * r, Math.sin(a) * r);
        expect(W.exploreFloor(x, z)).toBe(W.CY + W.WALL_H);
        if (W.inWallTower(a)) tunnels++;
      }
    expect(tunnels).toBeGreaterThan(20);
    // tepi luar (gerigi) padat
    const [ox, oz] = W.toWorld(Math.cos(1) * (W.WALL_R + 3.6), Math.sin(1) * (W.WALL_R + 3.6));
    expect(W.exploreFloor(ox, oz)).toBe(W.BLOCK);
  });
  it(
    "scene kota: jeruji besi turun malam (gerbang nelayan separuh) & naik siang",
    { timeout: 120000 },
    async () => {
      stubCanvas();
      const { buildUrukCity } = await import("../game/scene/urukCity");
      const anim: ((t: number) => void)[] = [];
      const root = new THREE.Group();
      buildUrukCity(root, anim, 1, () => new THREE.MeshBasicMaterial());
      const leaves: THREE.Object3D[] = [];
      root.traverse((o) => o.name.startsWith("uruk-gate-iron") && leaves.push(o));
      // REVISI v75: satu jeruji selebar gerbang di tiap gerbang
      expect(leaves.length).toBe(W.GATES.length);
      civicView.hour = 12;
      for (let k = 0; k < 3; k++) for (const a of anim) a(k * 0.05);
      const up = leaves.map((l) => l.position.y);
      civicView.hour = 23;
      for (let k = 0; k < 120; k++) for (const a of anim) a(1 + k * 0.1);
      const down = leaves.map((l) => l.position.y);
      const drop = up.map((y, i) => y - down[i]!);
      // gerbang utama & gerbang samping biasa turun penuh; gerbang nelayan hanya turun separuh (masih bisa dilewati)
      expect(drop.filter((d) => d > 8).length).toBe(W.GATES.length - 1);
      expect(drop.filter((d) => d > 3 && d < 6).length).toBe(1);
      civicView.hour = -1;
    },
  );
});