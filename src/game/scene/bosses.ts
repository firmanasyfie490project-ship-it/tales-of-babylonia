// Boss rigs registry and elite monsters with thematic biological details and articulated poses.
import * as THREE from "three";
import type { Enemy } from "../engine";
import { mats } from "./builders";
import { cyrusHD } from "./persiaBosses";
import { qinShiHuangHD } from "./chinaBosses";
import { enkiduHD, gajahMadaHD, odaNobunagaHD } from "./regionBosses";

export interface BossRig {
  root: THREE.Group;
  scale: number;
  update: (e: Enemy, t: number, dt: number) => void;
}


/**
 * Lawan duel di Arena Enkidu. Tiap model dibuat saat boss itu pertama kali tampil, bukan saat game dibuka.
 * Indeks boss: 5 = Qin Shi Huang, 6 = Cyrus, 8 = Gajah Mada, 9 = Oda Nobunaga, 10 = Enkidu.
 */
export function createBossRigs() {
  const cache = new Map<number, BossRig>();
  const made: BossRig[] = [];
  let solid: THREE.Material | null = null;
  const FACTORIES: Record<number, () => BossRig> = { 5: qinShiHuangHD, 6: cyrusHD, 8: gajahMadaHD, 9: odaNobunagaHD, 10: enkiduHD };
  return {
    /** Model untuk indeks boss — dibuat saat pertama kali diminta. `onNew` dipanggil sekali untuk menambahkannya ke scene. */
    get(i: number, onNew: (r: BossRig) => void): BossRig {
      const k = FACTORIES[i] ? i : 10;
      const hit = cache.get(k);
      if (hit) return hit;
      const r = FACTORIES[k]!();
      if (!solid) { const m = mats().lit.clone(); m.transparent = false; m.opacity = 1; m.depthWrite = true; solid = m; }
      const sm = solid;
      r.root.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh && m.material === mats().lit) m.material = sm;
      });
      cache.set(k, r); made.push(r); onNew(r);
      return r;
    },
    /** Semua model yang sudah pernah dibuat (untuk disembunyikan saat tidak dipakai). */
    made,
  };
}


