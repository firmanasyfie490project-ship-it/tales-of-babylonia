import { describe, expect, it } from "vitest";
import * as THREE from "three";
import * as W from "../game/urukWorld";
import { closedGeo, frameWriter } from "../game/scene/facKit";
import { pbrUV } from "../game/scene/urukPBR";

describe("Uruk: tangga sungai dan permukaan fasilitas", () => {
  it("sambungan dermaga, bordes, dan tangga memiliki pijakan sesuai permukaan", () => {
    const H = W.harborFrame();
    for (const t of W.HARBOR_STAIRS.centers) {
      const steps = W.harborStairSteps().filter((p) => Math.abs((p.t0 + p.t1) / 2 - t) < 0.01);
      const landing = W.harborStairLandings().find((p) => Math.abs((p.t0 + p.t1) / 2 - t) < 0.01)!;
      expect(landing.u0).toBeLessThan(H.quay.u1);
      expect(landing.u1).toBeGreaterThan(steps[0]!.u0);
      for (let u = H.quay.u1 - 0.4; u <= landing.u1; u += 0.02) {
        const [x, z] = W.harborPoint(u, t);
        expect(W.harborFloor(x, z)).toBeCloseTo(landing.top, 5);
        expect(W.exploreFloor(x, z)).toBeCloseTo(landing.top, 5);
        expect(W.harborAt(...W.toLocal(x, z))).toBe(true);
      }
      for (const step of steps) {
        const [x, z] = W.harborPoint((step.u0 + step.u1) / 2, t);
        expect(W.exploreFloor(x, z)).toBeCloseTo(step.top, 5);
      }
    }
  });

  it("kubah dan lengkung terbuka tidak dianggap cangkang tertutup", () => {
    const dome = new THREE.SphereGeometry(4.7, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2);
    const arch = new THREE.TorusGeometry(3, 0.5, 6, 12, Math.PI);
    const ring = new THREE.TorusGeometry(3, 0.5, 6, 12);
    expect(closedGeo(dome)).toBe(false);
    expect(closedGeo(arch)).toBe(false);
    expect(closedGeo(ring)).toBe(true);
    for (const g of [dome, arch, ring]) g.dispose();
  });

  it("lapisan tipis yang bertumpuk dipisahkan tanpa mengangkat lantai terpisah", () => {
    const L: THREE.BufferGeometry[] = [];
    const B = frameWriter(L, (u, t) => [u, t], 0);
    B.box(0, 0, 1, 10, 0.1, 10, 0xffffff);
    B.box(0, 0, 1, 4, 0.1, 4, 0xffffff);
    B.box(20, 0, 1, 4, 0.1, 4, 0xffffff);
    const tops = L.map((g) => { g.computeBoundingBox(); return g.boundingBox!.max.y; });
    expect(tops[1]! - tops[0]!).toBeCloseTo(0.03, 5);
    expect(tops[2]).toBeCloseTo(tops[0]!, 5);
    for (const g of L) g.dispose();
  });

  it("proyeksi tekstur tetap sama pada setiap arah muka setelah optimasi", () => {
    const box = new THREE.BoxGeometry(3, 4, 5);
    const g = box.toNonIndexed();
    box.dispose();
    g.rotateY(0.4); g.translate(21, 2, -45);
    pbrUV("pave", g);
    const p = g.getAttribute("position"), uv = g.getAttribute("uv");
    for (let i = 0; i < p.count; i += 3) {
      const q = [0, 1, 2].map((k) => [p.getX(i + k) * W.FX + p.getZ(i + k) * W.FZ, p.getY(i + k), p.getX(i + k) * W.SX + p.getZ(i + k) * W.SZ]);
      const a = new THREE.Vector3(...q[0] as [number, number, number]);
      const b = new THREE.Vector3(...q[1] as [number, number, number]).sub(a);
      const c = new THREE.Vector3(...q[2] as [number, number, number]).sub(a);
      const n = b.cross(c);
      const top = Math.abs(n.y) >= Math.abs(n.x) && Math.abs(n.y) >= Math.abs(n.z);
      const front = Math.abs(n.x) >= Math.abs(n.z);
      for (let k = 0; k < 3; k++) {
        expect(uv.getX(i + k)).toBeCloseTo(q[k]![top || front ? 2 : 0]! / 6, 5);
        expect(uv.getY(i + k)).toBeCloseTo(q[k]![top ? 0 : 1]! / 6, 5);
      }
    }
    g.dispose();
  });
});