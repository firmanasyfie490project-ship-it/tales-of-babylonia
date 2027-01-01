// REVISI v78 — Lumbung & Gudang Distribusi (+ kereta kuda pengantar), Kedai Bir Ninkasi (+ penari), Kawasan Bengkel
//  Kerajinan (tembikar · tenun · pandai logam) di kavling lapis 3 Uruk
import { describe, expect, it } from "vitest";
import * as THREE from "three";
import * as W from "../game/urukWorld";
import { civicView, TELEPORT_SPOTS } from "../game/urukCivic";
import { routeBetween } from "../game/urukRoutes";

const PI = Math.PI;
const fl = (f: number, s: number) => {
  const [x, z] = W.toWorld(f, s);
  return W.exploreFloor(x, z);
};
const fac = (id: W.FacilityId) => W.facilities().find((F) => F.id === id)!;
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
/** titik lokal (f, s) → koordinat fasilitas (u, t) */
const toFac = (F: W.Facility, f: number, s: number) => {
  const c = Math.cos(F.a),
    sn = Math.sin(F.a),
    rc = (F.r0 + F.r1) / 2;
  return [f * c + s * sn - rc, -f * sn + s * c] as const;
};

describe("REVISI v78 — lumbung, kedai bir & bengkel kerajinan", () => {
  it("letak strategis: lumbung di antara pos bea cukai & bengkel, bengkel dekat gerbang samping", () => {
    // REVISI v79: kavling "kedai-malam" (dekat Pasar Gerbang) kini Pos Bea Cukai; kedai bir pindah ke Cadangan Timur
    const G = fac("granary"),
      X = fac("customs"),
      K = fac("crafts");
    expect(W.PLOTS.find((p) => p.id === "lumbung")!.facility).toBe("granary");
    expect(W.PLOTS.find((p) => p.id === "kedai-malam")!.facility).toBe("customs");
    expect(W.PLOTS.find((p) => p.id === "pandai-besi")!.facility).toBe("crafts");
    expect(X.a).toBeLessThan(G.a);
    expect(G.a).toBeLessThan(K.a);
    expect(K.a).toBeGreaterThan((3 * PI) / 8);
    const gate = (F: W.Facility) => W.facPoint(F, -16, 0);
    const d = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    expect(d(gate(G), gate(X))).toBeLessThan(110);
    expect(d(gate(G), gate(K))).toBeLessThan(110);
    // tiga bengkel punya gerbang & papan nama sendiri
    expect(W.CRAFT_ZONES.map((z) => z.id)).toEqual(["pottery", "weaving", "metal"]);
    for (const z of W.CRAFT_ZONES)
      expect(
        K.solids.filter((b) => b.kind === "gpost" && Math.abs(b.t - z.t) < W.CRAFT_GATE_W + 1.5)
          .length,
      ).toBe(2);
  });

  it("tabrakan: bangunan padat, panggung & dermaga bisa dipijak, sisa halaman rata", () => {
    for (const id of ["granary", "tavern", "crafts"] as const) {
      const F = fac(id);
      for (const b of F.solids) {
        const y = fl(...W.facPoint(F, b.u, b.t));
        if (W.STEP_KINDS.has(b.kind)) expect(y).toBeCloseTo(W.CY + b.h, 2);
        else expect(y).toBeGreaterThanOrEqual(W.BLOCK);
      }
      // lumbung bundar ditabrak sebagai lingkaran: titik 45° di tepi luar bebas, di dalam padat
      if (id === "granary")
        for (const [u, t] of W.GRANARY_SILOS) {
          expect(
            fl(...W.facPoint(F, u - W.SILO_R * 0.55, t - W.SILO_R * 0.55)),
          ).toBeGreaterThanOrEqual(W.BLOCK);
        }
      let bad = 0;
      for (let u = -14.5; u <= 14.5; u += 1)
        for (let t = -F.hw + 1; t <= F.hw - 1; t += 1) {
          if (
            F.solids.some((b) => Math.abs(u - b.u) <= b.hu + 0.6 && Math.abs(t - b.t) <= b.ht + 0.6)
          )
            continue;
          if (Math.abs(fl(...W.facPoint(F, u, t)) - W.CY) > 0.05) bad++;
        }
      expect(bad).toBe(0);
    }
  });

  it("bisa dicapai jalan kaki dari jalan lingkar luar: loket jatah, dermaga, panggung, meja kedai, tiap bengkel", () => {
    const G = fac("granary"),
      T = fac("tavern"),
      K = fac("crafts");
    const road = (F: W.Facility, t: number) => W.facPoint(F, -20, t);
    expect(routeBetween(road(G, 0), W.facPoint(G, -10.5, -20))).not.toBeNull();
    expect(routeBetween(road(G, 0), W.facPoint(G, -3, 12))).not.toBeNull();
    // REVISI v79: kedai baru — lorong meja & depan meja bar
    expect(routeBetween(road(T, 0), W.facPoint(T, -6, 18))).not.toBeNull();
    expect(routeBetween(road(T, 0), W.facPoint(T, -10, 0))).not.toBeNull();
    for (const z of W.CRAFT_ZONES)
      expect(routeBetween(road(K, z.t), W.facPoint(K, -3, z.t + 3))).not.toBeNull();
  });

  it("3 kereta kuda: jalur di atas tanah rata, tak menembus bangunan, berhenti di depan gerbang tujuan, tak saling tabrak", () => {
    const R = W.cartRoutes();
    expect(R.map((r) => r.to)).toEqual([
      "Kedai Bir Ninkasi",
      "Kawasan Bengkel Kerajinan",
      "Pos Bea Cukai & Penimbangan Barang",
    ]);
    const o: [number, number, number, number] = [0, 0, 0, 0];
    for (const r of R) {
      // jalur tertutup: titik akhir = titik muat
      expect(
        Math.hypot(
          r.pts[0]![0] - r.pts[r.pts.length - 1]![0],
          r.pts[0]![1] - r.pts[r.pts.length - 1]![1],
        ),
      ).toBeLessThan(2.5);
      let bad = 0,
        maxTurn = 0,
        prev: [number, number] | null = null;
      for (let d = 0; d < r.len; d += 0.4) {
        W.cartPoint(r, d, o);
        if (prev)
          maxTurn = Math.max(
            maxTurn,
            Math.abs(Math.atan2(prev[0] * o[3] - prev[1] * o[2], prev[0] * o[2] + prev[1] * o[3])),
          );
        prev = [o[2], o[3]];
        for (const k of [-1.7, 0, 1.5, 3, 4.3])
          for (const l of k > 2 ? [-0.45, 0, 0.45] : [-0.95, 0, 0.95]) {
            const f = o[0] + o[2] * k - o[3] * l,
              s = o[1] + o[3] * k + o[2] * l;
            if (Math.abs(fl(f, s) - W.CY) > 0.1) bad++;
          }
      }
      expect(bad).toBe(0);
      // belokan mulus (tiap 0,4 m arah berubah < 25°)
      expect(maxTurn).toBeLessThan(0.44);
      // titik muat di depan pintu gudang, titik bongkar di bahu jalan depan gerbang tujuan
      W.cartPoint(r, 0, o);
      const [u0] = toFac(fac("granary"), o[0], o[1]);
      expect(u0).toBeCloseTo(W.CART_YARD.park, 0);
      W.cartPoint(r, r.stop, o);
      if (r.id === "cart-cukai") {
        // REVISI v80: kereta cukai bongkar DI DALAM pos (samping peron timbang), masuk gerbang belakang
        const [su, st] = toFac(fac("customs"), o[0], o[1]);
        expect(su).toBeCloseTo(W.CUSTOMS_CART.stopU, 0);
        expect(st).toBeCloseTo(W.CUSTOMS_CART.stopT, 0);
      } else expect(Math.hypot(o[0], o[1])).toBeCloseTo(W.CART_LANE.stop, 0);
    }
    // giliran jadwal: jarak antar titik kereta+kuda selalu > 3 m, di setiap detik satu putaran
    const P = (i: number, t: number) => {
      W.cartPoint(R[i]!, W.cartState(i, t).d, o);
      return [-1.6, 0, 1.4, 2.8, 4.0].map((k) => [o[0] + o[2] * k, o[1] + o[3] * k] as const);
    };
    let md = 1e9;
    for (let t = 0; t < W.CART_CYCLE; t += 0.5) {
      const A = [0, 1, 2].map((i) => P(i, t));
      for (let i = 0; i < 3; i++)
        for (let j = i + 1; j < 3; j++)
          for (const p of A[i]!)
            for (const q of A[j]!) md = Math.min(md, Math.hypot(p[0] - q[0], p[1] - q[1]));
    }
    expect(md).toBeGreaterThan(3);
    // jadwal: muat → berangkat → bongkar 22 dtk → pulang; tiap fase muncul
    const ph = new Set<string>();
    for (let t = 0; t < W.CART_CYCLE; t += 2) ph.add(W.cartState(0, t).phase);
    expect([...ph].sort()).toEqual(["back", "load", "out", "unload"]);
  });

  it("NPC berdiri di lantai yang benar (tak tertanam di dinding/meja) & tak menghalangi jalur kereta", async () => {
    const V = await import("../game/scene/urukFacilitiesV78");
    const V9 = await import("../game/scene/urukFacilitiesV79");
    const lists = [
      ...Object.values(V.granaryStaff(fac("granary"))),
      ...Object.values(V9.tavernStaff(fac("tavern"))),
      ...Object.values(V.craftStaff(fac("crafts"))),
    ].flat();
    expect(lists.length).toBeGreaterThan(70);
    for (const s of lists) {
      if (s.sit) continue;
      expect(Math.abs(W.exploreFloor(s.x, s.z) - s.y)).toBeLessThan(0.06);
    }
    // tidak ada NPC berdiri di lintasan kereta (jarak ≥ 1,2 m dari garis tengah)
    const o: [number, number, number, number] = [0, 0, 0, 0];
    for (const r of W.cartRoutes())
      for (let d = 0; d < r.len; d += 0.5) {
        W.cartPoint(r, d, o);
        const [x, z] = W.toWorld(o[0], o[1]);
        for (const s of lists) expect(Math.hypot(s.x - x, s.z - z)).toBeGreaterThan(1.2);
      }
    // REVISI v80: jalur kereta cukai lebih panjang (memutar ke gerbang belakang) → batas waktu dilonggarkan
  }, 30000);

  it("teleport cepat & peta memuat 3 fasilitas baru; facilityAt cepat tetap benar", () => {
    for (const id of ["granary", "tavern", "crafts"])
      expect(TELEPORT_SPOTS.some((s) => s.id === id)).toBe(true);
    const ks = W.mapPois().map((p) => p.k);
    for (const k of ["granary", "tavern", "crafts"] as const) expect(ks).toContain(k);
    // jalan pintas radial facilityAt tidak mengubah hasil (cek kasar acak vs perhitungan penuh)
    let n = 0;
    for (let i = 0; i < 4000; i++) {
      const r = 150 + ((i * 37) % 160),
        a = (i * 0.7331) % (2 * PI);
      const f = Math.cos(a) * r,
        s = Math.sin(a) * r;
      const got = W.facilityAt(f, s, 1);
      const want =
        W.facilities().find((F) => {
          const [u, t] = toFac(F, f, s);
          // REVISI v81: halaman diperluas mengisi kavling → batas belakang F.ub & samping F.hwx
          return u >= -(F.r1 - F.r0) / 2 - 1 && u <= F.ub + 1 && Math.abs(t) <= F.hwx + 1;
        }) ?? null;
      if (got?.id !== want?.id) n++;
    }
    expect(n).toBe(0);
  });

  it(
    "scene: gedung, NPC HD, 3 penari, 3 kereta kuda terbangun & beranimasi tanpa NaN; disembunyikan bila jauh",
    { timeout: 120000 },
    async () => {
      stubCanvas();
      const { buildFacilities } = await import("../game/scene/urukFacilities");
      const g = new THREE.Group(),
        anim: ((t: number) => void)[] = [];
      buildFacilities(g, anim);
      for (const n of [
        "uruk-granary-staff-day",
        "uruk-tavern-staff",
        "uruk-crafts-staff-day",
        "uruk-tavern-dancers",
      ])
        expect(g.getObjectByName(n)).toBeTruthy();
      for (let i = 0; i < 3; i++) expect(g.getObjectByName(`uruk-cart-${i}`)).toBeTruthy();
      const dancers: THREE.Object3D[] = [];
      g.traverse((o) => o.name === "uruk-dancer" && dancers.push(o));
      expect(dancers.length).toBe(3);
      // papan nama bertulisan tiap fasilitas & tiap bengkel
      const signs: string[] = [];
      g.traverse((o) => o.name.startsWith("uruk-fac-sign-") && signs.push(o.name));
      for (const s of [
        "LUMBUNG URUK",
        "GUDANG DISTRIBUSI",
        "KEDAI BIR NINKASI",
        "BENGKEL TEMBIKAR",
        "BENGKEL TENUN",
        "BENGKEL PANDAI LOGAM",
      ])
        expect(signs).toContain(`uruk-fac-sign-${s}`);
      // dekat kedai siang hari → semua tampil & bergerak
      const T = fac("tavern");
      civicView.hour = 13;
      civicView.home = 0;
      civicView.me = W.toWorld(...W.facPoint(T, -6, 0));
      const pose = () => dancers.map((d) => d.rotation.y + (d.children[0]?.rotation.z ?? 0));
      for (const a of anim) a(3);
      const p0 = pose();
      for (const a of anim) a(9.3);
      const p1 = pose();
      expect(p1.some((v, i) => Math.abs(v - p0[i]!) > 0.01)).toBe(true);
      expect((g.getObjectByName("uruk-tavern-dancers") as THREE.Object3D).visible).toBe(true);
      let nan = 0;
      g.traverse((o) => {
        if (!Number.isFinite(o.position.x + o.position.y + o.position.z + o.rotation.y)) nan++;
      });
      expect(nan).toBe(0);
      // kereta bergerak di sepanjang jadwal
      const c0 = g.getObjectByName("uruk-cart-0")!;
      civicView.me = [c0.position.x, c0.position.z];
      for (const a of anim) a(120);
      const q0 = c0.position.clone();
      for (const a of anim) a(160);
      expect(c0.position.distanceTo(q0)).toBeGreaterThan(0.5);
      // jauh dari fasilitas → disembunyikan (hemat kinerja)
      civicView.me = W.toWorld(0, 0);
      for (const a of anim) a(200);
      expect((g.getObjectByName("uruk-tavern-dancers") as THREE.Object3D).visible).toBe(false);
      expect((g.getObjectByName("uruk-granary-staff-day") as THREE.Object3D).visible).toBe(false);
      // malam → pekerja bengkel & lumbung pulang, kedai tetap ramai
      civicView.hour = 22;
      civicView.me = W.toWorld(...W.facPoint(fac("crafts"), -12, 0));
      for (const a of anim) a(201);
      expect((g.getObjectByName("uruk-crafts-staff-day") as THREE.Object3D).visible).toBe(false);
      civicView.me = W.toWorld(...W.facPoint(T, -6, 0));
      for (const a of anim) a(202);
      expect((g.getObjectByName("uruk-tavern-staff") as THREE.Object3D).visible).toBe(true);
      civicView.hour = -1;
      // kelancaran: draw call fasilitas tetap sedikit (statis digabung)
      let meshes = 0;
      // REVISI v83: pelayan & hidangan kedai (uruk-tavern-dine) tersembunyi total kecuali saat Firman makan → tidak dihitung
      const dine = g.getObjectByName("uruk-tavern-dine");
      if (dine) expect(dine.visible).toBe(false);
      g.traverse((o) => {
        if (!(o as THREE.Mesh).isMesh || o.name.startsWith("uruk-fac-sign-")) return;
        let q: THREE.Object3D | null = o;
        while (q && q !== dine) q = q.parent;
        if (!q) meshes++;
      });
      // REVISI v81: + pejalan kaki di kedai/lumbung/bengkel/rumah sakit (disembunyikan bila jauh → tak membebani)
      expect(meshes).toBeLessThan(300);
    },
  );
});