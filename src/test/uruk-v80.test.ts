// REVISI v80 — pelabuhan & fasilitas HD, wajah NPC bersih, warga berjalan, kereta cukai masuk belakang keluar depan
import { describe, expect, it } from "vitest";
import * as THREE from "three";
import * as W from "../game/urukWorld";

const fac = (id: W.FacilityId) => W.facilities().find((F) => F.id === id)!;
const toFac = (F: W.Facility, f: number, s: number) => {
  const c = Math.cos(F.a),
    sn = Math.sin(F.a),
    rc = (F.r0 + F.r1) / 2;
  return [f * c + s * sn - rc, -f * sn + s * c] as const;
};
const o: [number, number, number, number] = [0, 0, 0, 0];

describe("REVISI v80 — fasilitas Uruk HD & bebas glitch", () => {
  it("kereta cukai MASUK lewat gerbang belakang, bongkar di samping peron, KELUAR lewat gerbang depan", () => {
    const X = fac("customs");
    const R = W.cartRoutes().find((r) => r.id === "cart-cukai")!;
    const RG = W.CUSTOMS_REAR_GATE;
    let rearAt = -1,
      frontAt = -1;
    for (let d = 0; d < R.len; d += 0.25) {
      W.cartPoint(R, d, o);
      const [u, t] = toFac(X, o[0], o[1]);
      if (rearAt < 0 && Math.abs(u - 15.3) < 0.3 && Math.abs(t - RG.t) < RG.w - 1) rearAt = d;
      if (frontAt < 0 && rearAt >= 0 && Math.abs(u + 15.3) < 0.3 && Math.abs(t) < 5.5 - 1)
        frontAt = d;
      // tidak pernah melintasi tembok di luar bukaan gerbang
      if (Math.abs(Math.abs(u) - 15.3) < 0.25 && Math.abs(t) < X.hw)
        expect(u > 0 ? Math.abs(t - RG.t) < RG.w - 0.9 : Math.abs(t) < 5.5 - 0.9).toBe(true);
    }
    expect(rearAt).toBeGreaterThan(0);
    expect(frontAt).toBeGreaterThan(rearAt);
    expect(R.stop).toBeGreaterThan(rearAt);
    expect(R.stop).toBeLessThan(frontAt);
    // badan kereta + kuda tak menyentuh benda padat pos cukai di sepanjang jalur
    let hit = 0;
    for (let d = 0; d < R.len; d += 0.3) {
      W.cartPoint(R, d, o);
      for (const k of [-1.7, -0.8, 0, 0.8, 1.5, 2.2, 3, 3.6, 4.3])
        for (const l of [-0.95, 0, 0.95]) {
          const [u, t] = toFac(X, o[0] + o[2] * k - o[3] * l, o[1] + o[3] * k + o[2] * l);
          for (const b of X.solids)
            if (Math.abs(u - b.u) < b.hu + 0.05 && Math.abs(t - b.t) < b.ht + 0.05) hit++;
        }
    }
    expect(hit).toBe(0);
    // ladang & parit tidak ditanam di lintasan luar tembok
    const [f, s] = W.facPoint(X, W.CUSTOMS_CART.backU, 10);
    expect(W.customsTrackAt(f, s)).toBe(true);
  });

  it("staf & pejalan kaki tidak berdiri/berjalan di lintasan kereta cukai; pejalan di lantai rata & tak menembus benda", async () => {
    const V9 = await import("../game/scene/urukFacilitiesV79");
    const H = await import("../game/scene/urukHarbor");
    const { walkerPose } = await import("../game/scene/urukWalkers");
    const X = fac("customs");
    const staff = Object.values(V9.customsStaff(X)).flat();
    const R = W.cartRoutes().find((r) => r.id === "cart-cukai")!;
    const cart: [number, number][] = [];
    for (let d = 0; d < R.len; d += 0.5) {
      W.cartPoint(R, d, o);
      cart.push(W.toWorld(o[0], o[1]));
    }
    for (const s of staff)
      for (const [x, z] of cart) expect(Math.hypot(s.x - x, s.z - z)).toBeGreaterThan(1.2);
    const groups: {
      F: W.Facility | null;
      list: ReturnType<typeof V9.facilityWalkers>;
      still: { x: number; z: number }[];
    }[] = [];
    for (const id of ["customs", "palmLeft", "palmRight", "bazaar"] as const) {
      const F = fac(id);
      const still =
        id === "customs"
          ? staff
          : id === "bazaar"
            ? Object.values(V9.bazaarStaff(F)).flat()
            : Object.values(V9.palmStaff(F)).flat();
      groups.push({ F, list: V9.facilityWalkers(F), still });
    }
    groups.push({ F: null, list: H.harborWalkers(), still: [] });
    let n = 0;
    for (const g of groups) {
      expect(g.list.length).toBeGreaterThan(2);
      for (const w of g.list) {
        for (let i = 1; i < w.pts.length; i++) {
          const [x0, z0] = w.pts[i - 1]!,
            [x1, z1] = w.pts[i]!;
          const L = Math.hypot(x1 - x0, z1 - z0);
          for (let d = 0; d <= L; d += 0.3) {
            const x = x0 + ((x1 - x0) * d) / L,
              z = z0 + ((z1 - z0) * d) / L;
            n++;
            // lantai rata setinggi kaki di setiap titik & di sekeliling badan (±0,3 m)
            for (const [ox, oz] of [
              [0, 0],
              [0.3, 0],
              [-0.3, 0],
              [0, 0.3],
              [0, -0.3],
            ] as const)
              expect(Math.abs(W.exploreFloor(x + ox, z + oz) - w.y)).toBeLessThan(0.06);
            for (const s of g.still) expect(Math.hypot(s.x - x, s.z - z)).toBeGreaterThan(0.85);
            if (g.F?.id === "customs")
              for (const [cx, cz] of cart) expect(Math.hypot(cx - x, cz - z)).toBeGreaterThan(2);
          }
        }
        // pose waktu berjalan selalu valid (tanpa NaN) & tetap di lintasan
        for (let t = 0; t < 200; t += 3.7) {
          const p = walkerPose(w, t);
          expect(Number.isFinite(p.x + p.z + p.yaw)).toBe(true);
        }
      }
    }
    expect(n).toBeGreaterThan(400);
  }, 60000);

  it("tekstur HD otomatis: warna bahan → jenis tekstur yang benar; bidang terbuka tetap polos dua sisi", async () => {
    const K = await import("../game/scene/facKit");
    const big = { max: 2, min: 0.4 },
      thin = { max: 3, min: 0.03 };
    expect(K.hdKind(0x7a5432, big)).toBe("plank");
    expect(K.hdKind(0xd2b48a, big)).toBe("plaster");
    expect(K.hdKind(0xa89a82, big)).toBe("stone");
    expect(K.hdKind(0x2a5aa0, big, true)).toBe("lapis");
    expect(K.hdKind(0x2a5aa0, big, false)).toBe("weave");
    expect(K.hdKind(0x9a2a22, thin)).toBe("weave");
    expect(K.hdKind(0x4a8a3a, big)).toBe("leaf");
    expect(K.hdKind(0xe0b048, big)).toBe("gold");
    expect(K.hdKind(0xffca72, big)).toBe(null);
    expect(K.closedGeo(new THREE.BoxGeometry(1, 1, 1))).toBe(true);
    expect(K.closedGeo(new THREE.PlaneGeometry(1, 1))).toBe(false);
    expect(K.closedGeo(new THREE.CylinderGeometry(1, 1, 1, 8, 1, true))).toBe(false);
    expect(
      K.closedGeo(new THREE.SphereGeometry(1, 8, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)),
    ).toBe(false);
  });

  it("wajah staf bersih: tak ada topi/pita/kerudung di jendela wajah (penyebab tampilan 'berkacamata')", async () => {
    const S = await import("../game/scene/urukGovStaff");
    const mat = new THREE.MeshBasicMaterial();
    const kinds = [
      "judge",
      "elder",
      "scribe",
      "official",
      "chief",
      "treasurer",
      "clerk",
      "librarian",
      "steward",
      "porter",
      "driver",
      "citizen",
      "citizenF",
      "brewer",
      "drinker",
      "drinkerF",
      "musician",
      "potter",
      "weaver",
      "dyer",
      "smith",
      "nurse",
      "doctor",
    ] as const;
    for (const kind of kinds)
      for (const seed of [1, 7, 13]) {
        const g = S.buildStaff(
          [{ x: 0, z: 0, y: 0, yaw: 0, kind, sit: false, act: "idle", seed }],
          mat,
        );
        const body = g.group.getObjectByName("gov-staff-body") as THREE.Mesh;
        const face = g.group.getObjectByName("npc-face") as THREE.Mesh;
        expect(face).toBeTruthy();
        face.geometry.computeBoundingBox();
        const fb = face.geometry.boundingBox!;
        // pusat jendela mata–alis decal wajah
        const cx = (fb.min.x + fb.max.x) / 2,
          eyeY = fb.min.y + (fb.max.y - fb.min.y) * 0.62,
          zf = fb.max.z;
        const P = body.geometry.getAttribute("position");
        let cover = 0;
        for (let i = 0; i < P.count; i++) {
          const x = P.getX(i),
            y = P.getY(i),
            z = P.getZ(i);
          // titik badan yang MENONJOL di depan mata (± 4 cm tinggi mata, ± 5 cm kiri-kanan, di depan decal)
          if (
            Math.abs(x - cx) < 0.05 &&
            Math.abs(y - eyeY) < 0.04 &&
            z > zf - 0.005 &&
            z < zf + 0.06
          )
            cover++;
        }
        expect(cover, `${kind}#${seed}`).toBe(0);
      }
  }, 60000);
});