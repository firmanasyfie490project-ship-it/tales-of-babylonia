// REVISI v78 — PENARI KEDAI BIR NINKASI (HD, BERARTIKULASI, SOPAN)
//  Pakaian penari Mesopotamia yang TERTUTUP: baju atas berlengan pendek menutup dada sampai pinggang, sabuk pinggul
//  berumbai koin emas, rok panjang 2 lapis sampai mata kaki yang MENGEMBANG saat berputar, simbal jari emas & rumbai
//  manik di kedua tangan (REVISI v79: selendang persegi di telapak yang tampak seperti kotak dihapus), kerudung tipis
//  melengkung, mahkota tipis emas, anting, gelang tangan & gelang kaki. Wajah anime atlas yang sama dengan wanita kota.
//  Rangka: pinggul (goyang & putar) → badan atas (gerak berlawanan) → kepala; lengan atas + bawah tiap sisi;
//  rok bawah ikut berputar & mengembang. Gerakan: goyang pinggul, angkat tangan melambai selendang, putaran penuh,
//  hormat penutup — siklus 16 dtk, tiap penari punya fase sendiri (formasi tetap selaras).
//  Semua geometri digabung per bagian (±9 mesh per penari, tanpa alokasi per frame).
import * as THREE from "three";
import { cyl, sph, type V3 } from "./builders";
import { merge, put } from "./oasisKit";
import {
  addSmoothHead,
  addTiara,
  addWavyHair,
  faceDecalMesh,
  FACE_CELL,
  type HeadShape,
} from "./npcFace";

const PI = Math.PI,
  TAU = PI * 2;
const Z: V3 = [0, 0, 0];
const HEAD: HeadShape = { cy: 0.1, cz: 0.008, rx: 0.1056, ry: 0.1272, rz: 0.114, slim: 1 };
const g = (fn: (L: THREE.BufferGeometry[]) => void) => {
  const L: THREE.BufferGeometry[] = [];
  fn(L);
  return merge(L);
};
export interface DancerStyle {
  /** kain utama, kain kedua (lapis rok), selendang */
  dress: number;
  dress2: number;
  scarf: number;
  hair: number;
  face: number;
}
export const DANCER_STYLES: readonly DancerStyle[] = [
  {
    dress: 0xb02a3a,
    dress2: 0x7a1a28,
    scarf: 0xf0c060,
    hair: 0x2a1a10,
    face: FACE_CELL.female + 1,
  },
  {
    dress: 0x1f7a7a,
    dress2: 0x14565a,
    scarf: 0xf6e0b0,
    hair: 0x1a120c,
    face: FACE_CELL.female + 2,
  },
  {
    dress: 0x6a3a9a,
    dress2: 0x48286e,
    scarf: 0xf0b0d0,
    hair: 0x3a2214,
    face: FACE_CELL.female + 3,
  },
];
export interface DancerRig {
  root: THREE.Group;
  /** t = waktu (dtk), ph = fase penari */
  update(t: number, ph: number): void;
}
export function dancerRig(st: DancerStyle, mat: THREE.Material): DancerRig {
  const SK = 0xf0d0b4,
    GD = 0xe8bc58,
    GD2 = 0xc8922a;
  const root = new THREE.Group();
  root.name = "uruk-dancer";
  // ---- pinggul: sabuk berumbai koin + rok (rok di grup sendiri agar bisa mengembang)
  const hips = new THREE.Group();
  hips.position.y = 0.98;
  root.add(hips);
  const skirt = new THREE.Group();
  hips.add(skirt);
  const skirtGeo = (r0: number, r1: number, y0: number, y1: number, waves: number) => {
    const lg = new THREE.LatheGeometry(
      [
        new THREE.Vector2(r1, y0),
        new THREE.Vector2(r1 * 0.97, y0 + 0.08),
        new THREE.Vector2((r0 + r1) * 0.5, (y0 + y1) * 0.55),
        new THREE.Vector2(r0, y1),
      ],
      44,
    );
    const p = lg.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        z = p.getZ(i),
        y = p.getY(i),
        a = Math.atan2(z, x),
        k = 1 + 0.06 * Math.sin(a * waves) * ((y1 - y) / (y1 - y0));
      p.setXYZ(i, x * k, y, z * k * 0.94);
    }
    lg.deleteAttribute("normal");
    return lg;
  };
  skirt.add(
    new THREE.Mesh(
      g((L) => {
        // rok bawah panjang (sampai mata kaki) + rok atas berlapis lebih pendek, kelim emas
        const lo = skirtGeo(0.165, 0.42, -0.94, -0.02, 13);
        lo.scale(1, 1, 1);
        put(L, lo, st.dress2);
        put(
          L,
          new THREE.TorusGeometry(0.41, 0.016, 5, 44),
          GD,
          [0, -0.92, 0],
          [PI / 2, 0, 0],
          [1, 0.94, 1],
        );
        const hi = skirtGeo(0.17, 0.33, -0.55, -0.02, 9);
        put(L, hi, st.dress);
        put(
          L,
          new THREE.TorusGeometry(0.325, 0.014, 5, 40),
          GD,
          [0, -0.53, 0],
          [PI / 2, 0, 0],
          [1, 0.94, 1],
        );
        // kaki: sepatu datar & gelang kaki emas di bawah kelim
        for (const sd of [-1, 1]) {
          put(L, cyl(0.04, 0.036, 0.08, 10), SK, [sd * 0.09, -0.92, 0.02]);
          put(
            L,
            new THREE.TorusGeometry(0.042, 0.008, 4, 12),
            GD,
            [sd * 0.09, -0.9, 0.02],
            [PI / 2, 0, 0],
          );
          put(L, sph(0.055, 10, 6), 0x6a3a22, [sd * 0.09, -0.955, 0.06], Z, [0.85, 0.45, 1.6]);
        }
      }),
      mat,
    ),
  );
  hips.add(
    new THREE.Mesh(
      g((L) => {
        // sabuk pinggul lebar berumbai koin emas (menutup pinggul, bukan perut terbuka)
        put(L, cyl(0.178, 0.19, 0.12, 28), st.scarf, [0, 0.0, 0], Z, [1, 1, 0.9]);
        put(
          L,
          new THREE.TorusGeometry(0.188, 0.012, 5, 28),
          GD,
          [0, -0.055, 0],
          [PI / 2, 0, 0],
          [1, 0.9, 1],
        );
        put(
          L,
          new THREE.TorusGeometry(0.18, 0.012, 5, 28),
          GD,
          [0, 0.055, 0],
          [PI / 2, 0, 0],
          [1, 0.9, 1],
        );
        for (let k = 0; k < 26; k++) {
          const a = (k / 26) * TAU;
          for (let j = 0; j < 2; j++)
            put(
              L,
              cyl(0.016, 0.016, 0.004, 10),
              j ? GD2 : GD,
              [Math.sin(a) * 0.196, -0.08 - j * 0.035, Math.cos(a) * 0.196 * 0.9],
              [PI / 2, 0, -a],
            );
        }
        // ujung simpul sabuk menjuntai di pinggul kiri
        put(
          L,
          new THREE.BoxGeometry(0.07, 0.3, 0.015),
          st.scarf,
          [0.13, -0.2, 0.1],
          [0.1, 0.3, 0.15],
        );
      }),
      mat,
    ),
  );
  // ---- badan atas
  const upper = new THREE.Group();
  upper.position.y = 0.04;
  hips.add(upper);
  upper.add(
    new THREE.Mesh(
      g((L) => {
        // baju atas TERTUTUP (pinggang → leher), korset bersulam emas, lengan pendek
        put(L, cyl(0.15, 0.17, 0.26, 24), st.dress, [0, 0.15, 0], Z, [1, 1, 0.86]);
        put(L, sph(0.16, 20, 12), st.dress, [0, 0.33, 0.005], Z, [1.08, 0.64, 0.82]);
        put(L, cyl(0.12, 0.15, 0.08, 22), st.dress, [0, 0.44, 0], Z, [1, 1, 0.82]);
        for (const y of [0.04, 0.27])
          put(
            L,
            new THREE.TorusGeometry(0.162, 0.01, 4, 24),
            GD,
            [0, y, 0],
            [PI / 2, 0, 0],
            [1, 0.86, 1],
          );
        // sulaman V emas di dada
        for (let k = 0; k < 9; k++) {
          const u = k / 8;
          for (const sd of [-1, 1])
            put(L, sph(0.012, 6, 4), GD, [
              sd * (0.11 - u * 0.1),
              0.43 - u * 0.17,
              0.135 + u * 0.02,
            ]);
        }
        for (const sd of [-1, 1])
          put(L, sph(0.085, 12, 8), st.dress, [sd * 0.17, 0.42, 0], Z, [1.15, 0.85, 1]);
        // leher, kalung lebar emas
        put(L, cyl(0.046, 0.05, 0.12, 12), SK, [0, 0.53, 0]);
        put(
          L,
          new THREE.TorusGeometry(0.075, 0.013, 5, 20),
          GD,
          [0, 0.48, 0.02],
          [PI / 2 - 0.4, 0, 0],
        );
        put(
          L,
          new THREE.TorusGeometry(0.095, 0.009, 5, 22),
          GD2,
          [0, 0.46, 0.03],
          [PI / 2 - 0.45, 0, 0],
        );
        put(L, sph(0.02, 8, 6), 0x2a56c8, [0, 0.42, 0.11]);
      }),
      mat,
    ),
  );
  const head = new THREE.Group();
  head.position.y = 0.56;
  upper.add(head);
  head.add(
    new THREE.Mesh(
      g((L) => {
        addSmoothHead(L, HEAD, SK, false);
        addWavyHair(L, HEAD, st.hair, 1.25);
        addTiara(L, HEAD, GD, 0x2a56c8);
        // REVISI v79: kerudung tipis melengkung mengikuti kepala & bahu (dulu papan kotak di belakang kepala)
        put(
          L,
          new THREE.CylinderGeometry(0.118, 0.2, 0.5, 18, 1, true, PI / 2 + 0.35, PI - 0.7),
          st.scarf,
          [0, -0.17, -0.02],
          [-0.14, 0, 0],
          [1, 1, 1.08],
        );
        for (const sd of [-1, 1])
          put(
            L,
            new THREE.TorusGeometry(0.022, 0.005, 4, 10),
            GD,
            [sd * 0.112, 0.03, 0.01],
            [0, PI / 2, 0],
          );
      }),
      mat,
    ),
  );
  head.add(faceDecalMesh(HEAD, st.face));
  // ---- lengan: atas (bahu) + bawah (siku) + selendang di tangan
  const arm = (sd: number) => {
    const a = new THREE.Group();
    a.position.set(sd * 0.21, 0.42, 0);
    upper.add(a);
    a.add(
      new THREE.Mesh(
        g((L) => {
          put(L, cyl(0.058, 0.05, 0.12, 12), st.dress, [0, -0.04, 0]);
          put(L, cyl(0.046, 0.041, 0.3, 12), SK, [0, -0.15, 0]);
          put(L, new THREE.TorusGeometry(0.05, 0.008, 4, 12), GD, [0, -0.1, 0], [PI / 2, 0, 0]);
        }),
        mat,
      ),
    );
    const fore = new THREE.Group();
    fore.position.y = -0.3;
    a.add(fore);
    fore.add(
      new THREE.Mesh(
        g((L) => {
          put(L, cyl(0.04, 0.032, 0.27, 12), SK, [0, -0.13, 0]);
          for (let k = 0; k < 3; k++)
            put(
              L,
              new THREE.TorusGeometry(0.037, 0.007, 4, 12),
              k % 2 ? GD2 : GD,
              [0, -0.21 - k * 0.016, 0],
              [PI / 2, 0, 0],
            );
          put(L, sph(0.038, 10, 8), SK, [0, -0.3, 0.005], Z, [0.8, 1.1, 0.6]);
        }),
        mat,
      ),
    );
    // REVISI v79: selendang persegi di telapak (tampak seperti KOTAK / papan di tangan) DIHAPUS → simbal jari emas
    //  (zill) di ibu jari & jari tengah + rumbai manik emas pendek di gelang yang berayun mengikuti gerakan
    const zill = new THREE.Mesh(
      g((L) => {
        for (const [x, z] of [
          [-0.018, 0.03],
          [0.02, 0.028],
        ] as const) {
          put(L, cyl(0.026, 0.03, 0.008, 14), GD, [x, -0.335, z], [PI / 2, 0, 0]);
          put(L, sph(0.008, 6, 4), GD2, [x, -0.335, z + 0.006]);
        }
      }),
      mat,
    );
    fore.add(zill);
    const sc = new THREE.Group();
    sc.position.y = -0.22;
    fore.add(sc);
    sc.add(
      new THREE.Mesh(
        g((L) => {
          for (let k = 0; k < 5; k++) {
            const a = (k / 5) * TAU;
            const x = Math.cos(a) * 0.038,
              z = Math.sin(a) * 0.038;
            put(L, cyl(0.003, 0.003, 0.1, 3), GD2, [x, -0.05, z]);
            put(L, sph(0.009, 6, 4), k % 2 ? GD : 0x2a56c8, [x, -0.105, z]);
          }
        }),
        mat,
      ),
    );
    return { a, fore, sc };
  };
  const R = arm(1),
    Lf = arm(-1);
  const sm = (x: number) => x * x * (3 - 2 * x);
  /** bobot segmen siklus: naik halus di awal, turun halus di akhir */
  const win = (c: number, a: number, b: number, e = 0.6) =>
    c < a || c > b ? 0 : sm(Math.min(1, (c - a) / e)) * sm(Math.min(1, (b - c) / e));
  return {
    root,
    update(t, ph) {
      const c = (t + ph) % 16;
      // 0–5 goyang pinggul & ombak tangan · 5–8 tangan di atas kepala, putar setengah · 8–11.5 PUTARAN PENUH
      // 11.5–14.5 goyang ke samping melambai selendang · 14.5–16 hormat penutup
      const wSway = win(c, 0, 5.2),
        wUp = win(c, 4.8, 8.2),
        wSpin = win(c, 8, 11.6, 0.4),
        wSide = win(c, 11.4, 14.6),
        wBow = win(c, 14.4, 16, 0.4);
      const beat = t * 2.4 + ph;
      // pinggul: goyang kiri-kanan & angka-8
      hips.rotation.z = Math.sin(beat) * 0.09 * (wSway + wSide + wUp * 0.6);
      hips.position.x = Math.sin(beat) * 0.035 * (wSway + wSide);
      hips.position.y = 0.98 - Math.abs(Math.sin(beat)) * 0.02;
      const spin = wSpin > 0 ? sm(Math.min(1, Math.max(0, (c - 8.2) / 3.2))) * TAU : 0;
      root.rotation.y = spin + Math.sin(beat * 0.5) * 0.25 * wUp;
      // rok mengembang saat berputar
      const fl = 1 + wSpin * 0.22;
      skirt.scale.set(fl, 1 - wSpin * 0.06, fl);
      skirt.rotation.y = -Math.sin(beat * 0.5) * 0.06;
      // badan atas berlawanan arah pinggul, condong saat hormat
      upper.rotation.z = -hips.rotation.z * 0.7;
      upper.rotation.y = Math.sin(beat * 0.5) * 0.12 * (wSway + wSide);
      upper.rotation.x = 0.04 + wBow * 0.45;
      head.rotation.z = Math.sin(beat + 0.6) * 0.06 * (wSway + wSide);
      head.rotation.x = wBow * 0.25 - wUp * 0.08;
      // lengan: ombak (sway) · di atas kepala (up) · terbuka lebar saat berputar · melambai ke samping (side)
      for (const [A, sd] of [
        [R, 1],
        [Lf, -1],
      ] as const) {
        const wave = Math.sin(beat * 1.5 + (sd > 0 ? 0 : PI));
        const sideUp =
          sd > 0 ? Math.max(0, Math.sin(beat * 0.5)) : Math.max(0, -Math.sin(beat * 0.5));
        const rx =
          wSway * (-0.6 + wave * 0.25) +
          wUp * -2.9 +
          wSpin * -0.2 +
          wSide * (-0.5 - sideUp * 1.1) +
          wBow * -0.5;
        const rz =
          sd *
          (wSway * (0.35 + wave * 0.1) +
            wUp * 0.25 +
            wSpin * 1.25 +
            wSide * (0.5 + sideUp * 0.6) +
            wBow * 0.1);
        const el =
          wSway * (0.9 - wave * 0.35) +
          wUp * (0.5 + wave * 0.2) +
          wSpin * 0.2 +
          wSide * (0.6 - sideUp * 0.3) +
          wBow * 1.2;
        A.a.rotation.set(rx, 0, rz);
        A.fore.rotation.set(-el, 0, 0);
        // selendang selalu menjuntai ke bawah + berkibar (kompensasi putaran lengan) & melebar saat berputar
        // rumbai manik selalu menjuntai ke bawah (kompensasi putaran lengan) & berayun kecil
        A.sc.rotation.set(
          -(rx - el) + Math.sin(beat * 2 + sd) * 0.2,
          0,
          -rz * 0.9 + sd * wSpin * 0.5,
        );
      }
    },
  };
}