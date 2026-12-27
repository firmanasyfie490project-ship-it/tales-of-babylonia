// REVISI v80 — PEJALAN KAKI FASILITAS URUK: warga berjubah panjang yang BENAR-BENAR BERJALAN bolak-balik di lintasan
//  aman (pelabuhan, taman kurma & sumur, bazar, pos bea cukai). Memakai badan & wajah staf yang sama (wajah sudah
//  dibersihkan seperti warga kota) → satu grup per pejalan, berhenti sejenak di ujung lintasan lalu berbalik pelan.
//  Kelancaran: hanya diperbarui saat dekat (< 90 m) & terlihat; di jarak > 45 m lengan diperbarui 10×/detik.
import * as THREE from "three";
import {
  buildStaff,
  type StaffAct,
  type StaffGroup,
  type StaffKind,
  type StaffProp,
} from "./urukGovStaff";

export interface WalkerSpec {
  /** titik lintasan dunia (x, z) — dilalui bolak-balik */
  pts: [number, number][];
  /** tinggi lantai lintasan */
  y: number;
  kind: StaffKind;
  act: StaffAct;
  seed: number;
  /** m/detik (bawaan 0,85) */
  speed?: number;
  /** jeda di tiap ujung (detik, bawaan 4) */
  pause?: number;
  prop?: StaffProp;
}
interface Walker {
  sp: WalkerSpec;
  g: StaffGroup;
  root: THREE.Group;
  cum: number[];
  len: number;
  cyc: number;
  off: number;
  yaw: number;
  face: THREE.Object3D | undefined;
}
/** panjang kumulatif lintasan */
function cumOf(p: [number, number][]) {
  const c = [0];
  for (let i = 1; i < p.length; i++)
    c.push(c[i - 1]! + Math.hypot(p[i]![0] - p[i - 1]![0], p[i]![1] - p[i - 1]![1]));
  return c;
}
const _o = { x: 0, z: 0, dx: 0, dz: 1 };
function at(w: Walker, d: number) {
  const P = w.sp.pts,
    C = w.cum;
  let i = 1;
  while (i < P.length - 1 && C[i]! < d) i++;
  const a = P[i - 1]!,
    b = P[i]!,
    seg = C[i]! - C[i - 1]! || 1,
    f = Math.min(1, Math.max(0, (d - C[i - 1]!) / seg));
  _o.x = a[0] + (b[0] - a[0]) * f;
  _o.z = a[1] + (b[1] - a[1]) * f;
  _o.dx = (b[0] - a[0]) / seg;
  _o.dz = (b[1] - a[1]) / seg;
  return _o;
}
/** posisi & arah pejalan pada waktu t (dipakai juga oleh tes) */
export function walkerPose(sp: WalkerSpec, t: number) {
  const w = { sp, cum: cumOf(sp.pts) } as Walker;
  w.len = w.cum[w.cum.length - 1]!;
  const v = sp.speed ?? 0.85,
    pz = sp.pause ?? 4;
  w.cyc = 2 * (w.len / v + pz);
  w.off = (sp.seed * 7.31) % w.cyc;
  return poseOf(w, t);
}
function poseOf(w: Walker, t: number) {
  const v = w.sp.speed ?? 0.85,
    pz = w.sp.pause ?? 4,
    walk = w.len / v;
  let c = (((t + w.off) % w.cyc) + w.cyc) % w.cyc;
  let d: number,
    fwd: boolean,
    moving = true,
    turn = 0;
  if (c < walk) {
    d = c * v;
    fwd = true;
  } else if ((c -= walk) < pz) {
    d = w.len;
    fwd = true;
    moving = false;
    turn = c / pz;
  } else if ((c -= pz) < walk) {
    d = w.len - c * v;
    fwd = false;
  } else {
    c -= walk;
    d = 0;
    fwd = false;
    moving = false;
    turn = c / pz;
  }
  const p = at(w, Math.min(w.len - 1e-3, Math.max(1e-3, d)));
  let yaw = Math.atan2(fwd ? p.dx : -p.dx, fwd ? p.dz : -p.dz);
  // di ujung: berbalik pelan menghadap arah pulang (setengah kedua jeda)
  if (!moving) {
    const k = Math.min(1, Math.max(0, (turn - 0.45) / 0.4));
    yaw += k * k * (3 - 2 * k) * Math.PI;
  }
  return { x: p.x, z: p.z, yaw, moving, d };
}

export function buildWalkers(
  list: WalkerSpec[],
  mat: THREE.Material,
  name: string,
): {
  group: THREE.Group;
  update(t: number, me: [number, number] | number[]): void;
  specs: WalkerSpec[];
} {
  const group = new THREE.Group();
  group.name = name;
  const W: Walker[] = [];
  for (const sp of list) {
    if (sp.pts.length < 2) continue;
    const g = buildStaff(
      [
        {
          x: 0,
          z: 0,
          y: 0,
          yaw: 0,
          kind: sp.kind,
          sit: false,
          act: sp.act,
          seed: sp.seed,
          ...(sp.prop ? { prop: sp.prop } : {}),
        },
      ],
      mat,
    );
    const root = new THREE.Group();
    root.add(g.group);
    group.add(root);
    const cum = cumOf(sp.pts),
      len = cum[cum.length - 1]!;
    const v = sp.speed ?? 0.85,
      pz = sp.pause ?? 4;
    const cyc = 2 * (len / v + pz);
    W.push({
      sp,
      g,
      root,
      cum,
      len,
      cyc,
      off: (sp.seed * 7.31) % cyc,
      yaw: 0,
      face: g.group.getObjectByName("npc-face"),
    });
  }
  const last = new Float32Array(W.length).fill(-1);
  return {
    group,
    specs: list,
    update(t, me) {
      for (let i = 0; i < W.length; i++) {
        const w = W[i]!;
        const p = poseOf(w, t);
        const d2 = (p.x - me[0]!) ** 2 + (p.z - me[1]!) ** 2;
        w.root.visible = d2 < 90 * 90;
        if (!w.root.visible) continue;
        // langkah: badan naik-turun & bergoyang kecil saat berjalan
        const st = p.moving ? t * 5.4 + w.sp.seed : 0;
        w.root.position.set(p.x, w.sp.y + (p.moving ? Math.abs(Math.sin(st)) * 0.028 : 0), p.z);
        w.root.rotation.set(0, p.yaw, p.moving ? Math.sin(st) * 0.025 : 0);
        if (d2 > 45 * 45 && t - last[i]! < 0.1) continue;
        last[i] = t;
        w.g.update(t);
        if (w.face) w.face.visible = d2 < 60 * 60;
      }
    },
  };
}