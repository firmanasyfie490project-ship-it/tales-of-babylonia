// REVISI v79 — TATA GERBANG UTAMA URUK & KEDAI BIR NINKASI BARU (HD, tata letak = tabrakan dari urukWorld.ts)
//  Dari Gerbang Ishtar masuk kota:
//   · KIRI  : TAMAN KURMA & SUMUR UMUM → POS BEA CUKAI & PENIMBANGAN → Lumbung → Bengkel Kerajinan → (seberang gerbang
//             samping) KEDAI BIR NINKASI baru — lebih luas & mewah, arsitektur sendiri (bukan kotak lumpur)
//   · KANAN : TAMAN KURMA & SUMUR UMUM → PASAR TERBUKA (bazar 12 lapak + 4 tenda besar pedagang kafilah)
//  KEDAI: tembok bata glasir lazuardi beroset & bermerlon berundak, PORTAL AGUNG berlengkung, aula pesta 2 lantai
//   berserambi tiang cedar berkepala palem & balkon, ROTUNDA PANGGUNG bundar berkubah lazuardi-emas di atas 8 tiang,
//   2 kolam teratai, sayap bar berpergola anggur (meja bar cedar berpanel glasir, rak amfora, 3 tong bir perunggu),
//   rumah seduh bercerobong, ruang tamu bangsawan berlengkung, untaian lentera & pohon kurma di pot batu.
//  BEA CUKAI: kantor juru tulis berserambi, menara pengawas berpanji, panggung timbang beratap dengan 2 TIMBANGAN
//   BALOK yang bergoyang pelan, meja catat pajak berkanopi, rak jemur tablet, barang tertahan & barang bersegel.
//  KELANCARAN: benda statis digabung per material (satu mesh besar bersama fasilitas lain), NPC tampil hanya dekat.
import * as THREE from "three";
import { cone, cyl, sph, type V3 } from "./builders";
import * as W from "../urukWorld";
import { civicView } from "../urukCivic";
import { buildStaff, type StaffGroup, type StaffSpec } from "./urukGovStaff";
import { PBRKit } from "./urukPBR";
import {
  facSign,
  facStaff,
  facYaw,
  frameWriter,
  signTex,
  wallTorch,
  wellShaft,
  type FrameWriter,
} from "./facKit";
import { DANCER_STYLES, dancerRig, type DancerRig } from "./urukDancer";
import { buildWalkers, type WalkerSpec } from "./urukWalkers";
import { buildTavernDineFx } from "./urukTavernDineFx";
import { merge, palm, put, rng } from "./oasisKit";

const { CY, CITY_ROT } = W;
const PI = Math.PI,
  TAU = PI * 2;
const WOOD = 0x7a5432,
  WOOD2 = 0x5e3e22,
  CEDAR = 0x9a6a3a,
  MUD = 0xd2b48a,
  MUD2 = 0xb89870,
  STONE = 0xa89a82,
  LIME = 0xf0e6d0,
  GOLD = 0xe0b048,
  LAPIS = 0x2a5aa0,
  LAPIS2 = 0x1c3c78,
  TURQ = 0x2a9aa8,
  RED = 0x9a2a22,
  CLAY = 0xb0703e,
  BRONZE = 0xb07a3a,
  SACK = 0xd6c094,
  WOOL = 0xece2cc,
  HEDGE = 0x4a7a32,
  HEDGE2 = 0x5a8a3a,
  WATER = 0x3a8ab8;
const y0 = CY + 0.02;

interface Ctx {
  F: W.Facility;
  B: FrameWriter;
  BB: FrameWriter;
  fires: V3[];
  extra: THREE.Object3D[];
}
function ctx(
  F: W.Facility,
  L: THREE.BufferGeometry[],
  LB: THREE.BufferGeometry[],
  kit: PBRKit,
  fires: V3[],
  extra: THREE.Object3D[],
): Ctx {
  const at = (u: number, t: number) => W.toWorld(...W.facPoint(F, u, t));
  return {
    F,
    B: frameWriter(L, at, CITY_ROT - F.a, kit, {}), // REVISI v80: tekstur HD otomatis
    BB: frameWriter(LB, at, CITY_ROT - F.a),
    fires,
    extra,
  };
}
const solid = (F: W.Facility, kind: string) => F.solids.filter((b) => b.kind === kind);
const flat = (g: THREE.BufferGeometry, sy: number) => g.scale(1, sy, 1);

// =========================================================================================== ALAT BANTU BERSAMA
type FenceStyle = "glaze" | "lime" | "hedge";
/** pagar keliling: bata glasir beroset & merlon berundak (kedai) · plester kapur berpita lazuardi (bea cukai) ·
 *  kaki batu + pagar tanaman terpangkas (taman). Pilar gerbang: menara berkubah emas / pilar batu / pilar berguci. */
function fence(C: Ctx, wall: string, post: string, style: FenceStyle) {
  const { B, F } = C;
  for (const b of F.solids) {
    const wt = b.ht * 2,
      du = b.hu * 2,
      alongT = b.ht > b.hu,
      len = alongT ? wt : du;
    if (b.kind === wall) {
      if (style === "hedge") {
        B.pbox("lime", b.u, b.t, CY + 0.22, wt + 0.12, 0.44, du + 0.12, 0xd8ccb0);
        B.box(b.u, b.t, CY + 0.44 + (b.h - 0.34) / 2, wt + 0.2, b.h - 0.34, du + 0.2, HEDGE);
        for (let a = -len / 2 + 0.45; a < len / 2 - 0.2; a += 0.85)
          B.geo(
            flat(sph(0.36, 7, 5), 0.7),
            alongT ? b.u : b.u + a,
            alongT ? b.t + a : b.t,
            CY + b.h + 0.05,
            (a * 3) % 2 > 1 ? HEDGE2 : HEDGE,
          );
        // bunga kecil di pagar tanaman
        for (let a = -len / 2 + 0.9; a < len / 2 - 0.4; a += 2.3)
          for (const sd of [-1, 1])
            B.geo(
              sph(0.08, 6, 4),
              alongT ? b.u + sd * (b.hu + 0.12) : b.u + a,
              alongT ? b.t + a : b.t + sd * (b.ht + 0.12),
              CY + b.h - 0.12,
              (a * 7) % 2 > 1 ? 0xe86a8a : 0xf0e070,
            );
        continue;
      }
      const glaze = style === "glaze";
      B.pbox(
        glaze ? "glaze" : "lime",
        b.u,
        b.t,
        CY + b.h / 2,
        wt,
        b.h,
        du,
        glaze ? 0x2c5aa8 : LIME,
      );
      B.pbox("lime", b.u, b.t, CY + 0.32, wt + 0.16, 0.64, du + 0.16, glaze ? 0xe8dcc0 : STONE);
      B.box(b.u, b.t, CY + b.h - 0.3, wt + 0.05, 0.18, du + 0.05, glaze ? GOLD : LAPIS);
      B.box(b.u, b.t, CY + b.h + 0.05, wt + 0.18, 0.1, du + 0.18, glaze ? 0xf0e2c0 : 0xe0d4b8);
      // merlon berundak khas Mesopotamia (2 tingkat)
      for (let a = -len / 2 + 0.55; a < len / 2 - 0.3; a += 1.5) {
        const pu = alongT ? b.u : b.u + a,
          pt = alongT ? b.t + a : b.t;
        B.box(
          pu,
          pt,
          CY + b.h + 0.32,
          alongT ? 0.7 : 0.5,
          0.44,
          alongT ? 0.5 : 0.7,
          glaze ? 0x24508e : 0xeadcc0,
        );
        B.box(
          pu,
          pt,
          CY + b.h + 0.66,
          alongT ? 0.38 : 0.36,
          0.26,
          alongT ? 0.36 : 0.38,
          glaze ? GOLD : 0xe0d0b0,
        );
      }
      // roset putih-emas di kedua muka tembok (kedai) / garis lazuardi ganda (bea cukai)
      if (glaze)
        for (let a = -len / 2 + 1.1; a < len / 2 - 0.6; a += 2.2)
          for (const sd of [-1, 1]) {
            const ou = alongT ? b.u + sd * (b.hu + 0.02) : b.u + a,
              ot = alongT ? b.t + a : b.t + sd * (b.ht + 0.02);
            const g = sph(0.2, 10, 6);
            g.scale(alongT ? 1 : 0.25, 1, alongT ? 0.25 : 1);
            B.geo(g, ou, ot, CY + b.h * 0.56, 0xf6f0e0);
            const g2 = sph(0.08, 8, 5);
            g2.scale(alongT ? 1 : 0.4, 1, alongT ? 0.4 : 1);
            B.geo(
              g2,
              alongT ? ou + sd * 0.04 : ou,
              alongT ? ot : ot + sd * 0.04,
              CY + b.h * 0.56,
              GOLD,
            );
          }
      else B.box(b.u, b.t, CY + 0.95, wt + 0.04, 0.1, du + 0.04, LAPIS);
    } else if (b.kind === post) {
      if (style === "hedge") {
        B.pbox("lime", b.u, b.t, CY + b.h / 2, wt, b.h, du, 0xe6dcc4);
        B.box(b.u, b.t, CY + b.h + 0.06, wt + 0.2, 0.12, du + 0.2, 0xd0c4a8);
        B.geo(cyl(0.32, 0.2, 0.5, 12), b.u, b.t, CY + b.h + 0.36, CLAY);
        B.geo(flat(sph(0.42, 9, 6), 0.8), b.u, b.t, CY + b.h + 0.74, HEDGE2);
        for (let k = 0; k < 5; k++)
          B.geo(
            sph(0.07, 5, 4),
            b.u + Math.cos(k * 1.3) * 0.3,
            b.t + Math.sin(k * 1.3) * 0.3,
            CY + b.h + 0.86,
            0xe8507a,
          );
        continue;
      }
      const glaze = style === "glaze";
      B.pbox(
        glaze ? "glaze" : "lime",
        b.u,
        b.t,
        CY + b.h / 2,
        wt,
        b.h,
        du,
        glaze ? 0x24508e : 0xe8dcc4,
      );
      B.pbox("lime", b.u, b.t, CY + 0.4, wt + 0.18, 0.8, du + 0.18, STONE);
      for (const y of [b.h * 0.45, b.h - 0.45])
        B.box(b.u, b.t, CY + y, wt + 0.06, 0.2, du + 0.06, GOLD);
      if (glaze) {
        // menara pilar: mahkota berundak, kubah emas kecil, roset besar menghadap jalan
        B.box(b.u, b.t, CY + b.h + 0.15, wt + 0.4, 0.3, du + 0.4, 0xf0e2c0);
        for (const sd of [-1, 1])
          for (const sd2 of [-1, 1])
            B.box(
              b.u + sd * (b.hu - 0.05),
              b.t + sd2 * (b.ht - 0.05),
              CY + b.h + 0.55,
              0.32,
              0.5,
              0.32,
              GOLD,
            );
        B.geo(
          new THREE.SphereGeometry(Math.min(b.hu, b.ht) * 0.9, 14, 8, 0, TAU, 0, PI / 2),
          b.u,
          b.t,
          CY + b.h + 0.3,
          GOLD,
        );
        B.geo(cone(0.08, 0.6, 8), b.u, b.t, CY + b.h + 1.25, GOLD);
        const g = sph(0.34, 12, 8);
        g.scale(1, 1, 0.25);
        B.geo(g, b.u - b.hu - 0.03, b.t, CY + b.h * 0.7, 0xf6f0e0);
        B.geo(sph(0.13, 8, 6), b.u - b.hu - 0.08, b.t, CY + b.h * 0.7, GOLD);
      } else {
        B.box(b.u, b.t, CY + b.h + 0.1, wt + 0.3, 0.2, du + 0.3, 0xe0d4b8);
      }
    }
  }
}
/** gapura berbalok: balok cedar BERTUMPU di atas kedua pilar (tak melayang), lis emas, papan nama di atas balok */
function lintel(
  C: Ctx,
  p0: [number, number],
  p1: [number, number],
  topY: number,
  name: string,
  sub: string,
  bg: [string, string],
  face: [number, number],
) {
  const { B, F } = C;
  const um = (p0[0] + p1[0]) / 2,
    tm = (p0[1] + p1[1]) / 2,
    alongT = Math.abs(p1[1] - p0[1]) > Math.abs(p1[0] - p0[0]),
    len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) + 1.3;
  if (alongT) {
    B.pbox("cedar", um, tm, topY + 0.25, len, 0.5, 1.0, CEDAR);
    B.box(um, tm, topY + 0.56, len + 0.2, 0.12, 1.1, GOLD);
  } else {
    B.pbox("cedar", um, tm, topY + 0.25, 1.0, 0.5, len, CEDAR);
    B.box(um, tm, topY + 0.56, 1.1, 0.12, len + 0.2, GOLD);
  }
  const w = Math.min(8, len - 1.6),
    h = 1.2,
    y = topY + 0.62 + h / 2 + 0.06;
  // tiang kecil penyangga papan
  for (const e of [-1, 1]) {
    const off = (w / 2 - 0.3) * e;
    B.box(alongT ? um : um + off, alongT ? tm + off : tm, y - 0.1, 0.12, h + 0.2, 0.12, WOOD2);
  }
  if (face[0] < 0) facSign(F, C.extra, um - 0.56, tm, y, w, h, name, sub, bg);
  else sideSign(C, um + face[0] * 0.56, tm + face[1] * 0.56, y, w, h, name, sub, bg, face);
}
function sideSign(
  C: Ctx,
  u: number,
  t: number,
  y: number,
  w: number,
  h: number,
  text: string,
  sub: string,
  bg: [string, string],
  face: [number, number],
) {
  const tx = signTex(text, sub, bg[0], bg[1], "#fff6e0", w / h);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tx, color: tx ? 0xeeeeee : 0x2a5aa0, toneMapped: false }),
  );
  const [x, z] = W.toWorld(...W.facPoint(C.F, u, t));
  m.position.set(x, y, z);
  m.rotation.y = facYaw(C.F, face[0], face[1]);
  m.name = `uruk-fac-sign-${text}`;
  C.extra.push(m);
}
/** REVISI v83: jalan masuk DIBUAT ULANG — dulu pelat paving 4.5 cm melayang di atas tanah yang diturunkan (CY−0.12)
 *  sehingga sisi & ujungnya tampak berongga, dan bilah tepinya bertumpuk dengan pelat. Kini satu BLOK PEJAL
 *  (puncak CY+0.045, kaki CY−0.45) dari jalan lingkar sampai ambang gerbang, tepi batu berbevel yang MENEMPEL di
 *  sisi luar (tidak bertumpuk), dan lantai gerbang tidak lagi tumpang tindih dengan paving halaman. */
function approach(C: Ctx, t: number, w: number) {
  const top = CY + 0.045,
    bot = CY - 0.45,
    u0 = -21.7,
    u1 = -15.5;
  // badan pejal (batu) + pelat paving tipis di atasnya: pelat ikut aturan anti-tumpang (lift) bila bertemu paving halaman
  C.B.pbox("stone", (u0 + u1) / 2, t, (top - 0.04 + bot) / 2, w, top - 0.04 - bot, u1 - u0, 0xcdb894);
  C.B.pbox("pave", (u0 + u1) / 2, t, top - 0.0225, w, 0.045, u1 - u0, 0xe6d6b8);
  for (const e of [-1, 1])
    C.B.pbox("stone", (u0 + u1) / 2, t + e * (w / 2 + 0.14), (top - 0.03 + bot) / 2, 0.28, top - 0.03 - bot, u1 - u0, 0xd8c8a4);
}
/** meja bundar kedai: daun meja cedar berlis, 4 bangku berbantal, kendi bir bersedotan buluh, kurma & roti */
/** REVISI v84: MEJA KEHORMATAN FIRMAN — permadani merah-emas, taplak ungu kerajaan, 1 kursi singgasana bersandaran
 *  tinggi menghadap panggung, dan hidangan pembuka yang SUDAH TERSAJI (buah, roti, kendi & piala emas, pelita). */
function vipTable(B: FrameWriter, u: number, t: number) {
  // permadani bertepi emas di bawah meja & kursi
  B.box(u - 0.35, t + 0.35, CY + 0.01, 4.3, 0.02, 4.3, 0xd8a838);
  B.box(u - 0.35, t + 0.35, CY + 0.03, 3.9, 0.02, 3.9, 0x8a1a2a);
  B.box(u - 0.35, t + 0.35, CY + 0.042, 2.6, 0.006, 2.6, 0x5a1020);
  // meja
  B.geo(cyl(0.88, 0.9, 0.08, 22), u, t, CY + 0.76, 0x8a5a30);
  B.geo(new THREE.TorusGeometry(0.88, 0.04, 6, 24).rotateX(PI / 2), u, t, CY + 0.76, GOLD);
  B.geo(cyl(0.16, 0.26, 0.72, 10), u, t, CY + 0.36, WOOD2);
  B.geo(cyl(0.93, 0.93, 0.012, 24), u, t, CY + 0.806, 0x4a2a7a);
  B.geo(cyl(0.6, 0.6, 0.004, 24), u, t, CY + 0.814, 0xd8a838);
  // kursi singgasana: dudukan lebar, bantal merah, sandaran tinggi & lengan kursi berlapis emas
  const a = PI / 4 + W.TAVERN_VIP.seat * (PI / 2),
    cu = Math.cos(a),
    ct = Math.sin(a),
    su = u + cu * 1.22,
    st = t + ct * 1.22,
    pu = Math.cos(a + PI / 2),
    pt = Math.sin(a + PI / 2);
  // geometri kerangka: sumbu x = arah t, z = arah u → putar Y sebesar `a` agar sumbu z menghadap ke luar meja
  const rotA = (g: THREE.BufferGeometry) => g.rotateY(a);
  B.geo(cyl(0.34, 0.3, 0.4, 14), su, st, CY + 0.2, WOOD2);
  B.geo(new THREE.TorusGeometry(0.33, 0.025, 5, 18).rotateX(PI / 2), su, st, CY + 0.4, GOLD);
  B.geo(cyl(0.36, 0.36, 0.08, 16), su, st, CY + 0.44, 0x9a1a2a);
  B.geo(
    rotA(new THREE.BoxGeometry(0.78, 1.15, 0.1)),
    su + cu * 0.34,
    st + ct * 0.34,
    CY + 1.0,
    WOOD2,
  );
  B.geo(
    rotA(new THREE.BoxGeometry(0.62, 0.92, 0.04)),
    su + cu * 0.28,
    st + ct * 0.28,
    CY + 0.98,
    0x9a1a2a,
  );
  B.geo(
    rotA(new THREE.BoxGeometry(0.86, 0.08, 0.14)),
    su + cu * 0.34,
    st + ct * 0.34,
    CY + 1.6,
    GOLD,
  );
  B.geo(sph(0.09, 10, 8), su + cu * 0.34, st + ct * 0.34, CY + 1.72, GOLD);
  for (const sd of [-1, 1]) {
    B.geo(
      rotA(new THREE.BoxGeometry(0.08, 0.08, 0.6)),
      su + pu * sd * 0.38,
      st + pt * sd * 0.38,
      CY + 0.72,
      GOLD,
    );
    B.geo(
      cyl(0.035, 0.035, 0.3, 6),
      su + pu * sd * 0.38 - cu * 0.22,
      st + pt * sd * 0.38 - ct * 0.22,
      CY + 0.57,
      GOLD,
    );
    B.geo(
      sph(0.05, 8, 6),
      su + pu * sd * 0.38 - cu * 0.26,
      st + pt * sd * 0.38 - ct * 0.26,
      CY + 0.76,
      GOLD,
    );
  }
  // hidangan pembuka yang sudah tersaji (sisi meja yang jauh dari kursi → piring pesanan tetap di depan Firman)
  const fu = u - cu * 0.35,
    ft = t - ct * 0.35;
  B.geo(cyl(0.26, 0.2, 0.03, 18), fu + pu * 0.25, ft + pt * 0.25, CY + 0.83, GOLD);
  for (let k = 0; k < 7; k++)
    B.geo(
      sph(0.045, 8, 6),
      fu + pu * 0.25 + Math.cos(k * 0.9) * 0.12,
      ft + pt * 0.25 + Math.sin(k * 0.9) * 0.12,
      CY + 0.87,
      0x5a2a14,
    );
  for (let k = 0; k < 9; k++)
    B.geo(
      sph(0.035, 8, 6),
      fu + pu * 0.25 + (k % 3) * 0.05 - 0.05,
      ft + pt * 0.25 + 0.02,
      CY + 0.9 + Math.floor(k / 3) * 0.045,
      0x5a2a6a,
    );
  B.geo(sph(0.07, 10, 8), fu + pu * 0.25 - 0.1, ft + pt * 0.25 - 0.08, CY + 0.9, 0xa81a2a);
  // keranjang roti pipih
  B.geo(cyl(0.2, 0.15, 0.09, 14), fu - pu * 0.3, ft - pt * 0.3, CY + 0.86, 0xa8783a);
  for (let k = 0; k < 3; k++)
    B.geo(
      cyl(0.15, 0.15, 0.015, 14),
      fu - pu * 0.3,
      ft - pt * 0.3,
      CY + 0.92 + k * 0.018,
      0xd8a860,
    );
  // kendi & piala emas
  B.geo(cyl(0.08, 0.11, 0.26, 12), u + pu * 0.05, t + pt * 0.05, CY + 0.95, GOLD);
  B.geo(new THREE.ConeGeometry(0.06, 0.12, 12), u + pu * 0.05, t + pt * 0.05, CY + 1.13, GOLD);
  B.geo(
    cyl(0.055, 0.03, 0.1, 10),
    u + cu * 0.25 - pu * 0.35,
    t + ct * 0.25 - pt * 0.35,
    CY + 0.9,
    GOLD,
  );
  B.geo(
    cyl(0.012, 0.012, 0.06, 5),
    u + cu * 0.25 - pu * 0.35,
    t + ct * 0.25 - pt * 0.35,
    CY + 0.84,
    GOLD,
  );
  // dua pelita minyak menyala
  for (const sd of [-1, 1]) {
    B.geo(cyl(0.06, 0.05, 0.04, 10), u + pu * sd * 0.62, t + pt * sd * 0.62, CY + 0.84, CLAY);
    B.flat(
      new THREE.ConeGeometry(0.025, 0.07, 8),
      u + pu * sd * 0.62,
      t + pt * sd * 0.62,
      CY + 0.9,
      0xffca72,
    );
  }
}
function table(B: FrameWriter, u: number, t: number, i: number) {
  if (i === W.TAVERN_VIP.table) return vipTable(B, u, t);
  B.geo(cyl(0.88, 0.9, 0.08, 22), u, t, CY + 0.76, 0xa8703e);
  B.geo(new THREE.TorusGeometry(0.88, 0.035, 5, 22).rotateX(PI / 2), u, t, CY + 0.76, GOLD);
  B.geo(cyl(0.16, 0.26, 0.72, 10), u, t, CY + 0.36, WOOD2);
  B.geo(cyl(0.5, 0.5, 0.012, 18), u, t, CY + 0.806, [0x9a2a3a, 0x2a4a9a, 0x2a7a6a][i % 3]!);
  for (let k = 0; k < 4; k++) {
    const a = PI / 4 + (k * PI) / 2,
      su = u + Math.cos(a) * 1.22,
      st = t + Math.sin(a) * 1.22;
    B.geo(cyl(0.24, 0.2, 0.42, 12), su, st, CY + 0.21, WOOD);
    B.geo(
      cyl(0.27, 0.27, 0.07, 12),
      su,
      st,
      CY + 0.45,
      [0x9a2a2a, 0x2a5aa0, 0xd8a838][(k + i) % 3]!,
    );
  }
  B.geo(cyl(0.16, 0.22, 0.42, 14), u, t, CY + 1.01, CLAY);
  B.geo(cyl(0.11, 0.16, 0.08, 14), u, t, CY + 1.26, 0x9a5a30);
  for (let k = 0; k < 3; k++)
    B.geo(
      cyl(0.006, 0.006, 0.9, 4),
      u + (k - 1) * 0.04,
      t,
      CY + 1.5,
      0xd8c088,
      0.35 * (k - 1),
      0.3,
    );
  B.geo(
    new THREE.SphereGeometry(0.18, 12, 6, 0, TAU, PI / 2, PI / 2),
    u + 0.45,
    t - 0.3,
    CY + 0.98,
    0xc8a070,
  );
  for (let k = 0; k < 5; k++)
    B.geo(
      sph(0.04, 6, 4),
      u + 0.45 + Math.cos(k) * 0.08,
      t - 0.3 + Math.sin(k) * 0.08,
      CY + 0.86,
      0x5a2a1a,
    );
  B.geo(cyl(0.16, 0.16, 0.05, 12), u - 0.4, t + 0.38, CY + 0.83, 0xd8a860);
}
/** untaian lentera melengkung dari (u0,t0) ke (u1,t1) */
function lanternString(
  B: FrameWriter,
  u0: number,
  t0: number,
  u1: number,
  t1: number,
  y: number,
  n: number,
  sag = 0.7,
) {
  for (let k = 0; k <= n; k++) {
    const f = k / n,
      u = u0 + (u1 - u0) * f,
      t = t0 + (t1 - t0) * f,
      yy = y - Math.sin(f * PI) * sag;
    if (k < n) {
      const u2 = u0 + (u1 - u0) * (f + 1 / n),
        t2 = t0 + (t1 - t0) * (f + 1 / n),
        y2 = y - Math.sin((f + 1 / n) * PI) * sag;
      const L = Math.hypot(u2 - u, t2 - t, y2 - yy);
      const g = new THREE.CylinderGeometry(0.012, 0.012, L, 3);
      const d = new THREE.Vector3(t2 - t, y2 - yy, u2 - u).normalize();
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d));
      B.geo(g, (u + u2) / 2, (t + t2) / 2, (yy + y2) / 2, 0x3a2a1a);
    }
    if (k > 0 && k < n) {
      B.geo(
        cyl(0.1, 0.13, 0.26, 8),
        u,
        t,
        yy - 0.2,
        k % 3 === 0 ? 0xe86a3a : k % 3 === 1 ? 0xf0b040 : 0xd84a6a,
      );
      B.geo(cyl(0.05, 0.05, 0.05, 6), u, t, yy - 0.05, GOLD);
    }
  }
}
/** pohon kurma (dunia) di titik fasilitas */
function palmAt(
  C: Ctx,
  L: THREE.BufferGeometry[],
  u: number,
  t: number,
  h: number,
  seed: number,
  y = CY,
) {
  const [x, z] = W.toWorld(...W.facPoint(C.F, u, t));
  palm(L, x, y, z, h, rng(seed), 1);
}
/** tiang kayu berpelat emas (cedar) bulat */
function column(
  B: FrameWriter,
  u: number,
  t: number,
  h: number,
  r: number,
  palmCap: boolean,
  base = CY,
) {
  B.geo(cyl(r * 1.5, r * 1.7, 0.36, 12), u, t, base + 0.18, LIME);
  B.pgeo("cedar", cyl(r, r * 1.12, h - 0.7, 14), u, t, base + 0.36 + (h - 0.7) / 2, CEDAR);
  for (const y of [0.7, h * 0.5])
    B.geo(new THREE.TorusGeometry(r * 1.08, 0.04, 5, 14).rotateX(PI / 2), u, t, base + y, GOLD);
  if (palmCap) {
    // kepala tiang berbentuk tajuk palem emas
    B.geo(cyl(r * 2.1, r, 0.36, 14), u, t, base + h - 0.16, GOLD);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * TAU;
      B.box(
        u + Math.cos(a) * r * 1.7,
        t + Math.sin(a) * r * 1.7,
        base + h - 0.3,
        0.09,
        0.5,
        0.22,
        0x4a8a3a,
        Math.cos(a) * 0.5,
        -Math.sin(a) * 0.5,
      );
    }
  } else B.box(u, t, base + h - 0.12, r * 3.2, 0.24, r * 3.2, GOLD);
}
/** kain atap miring bergaris (cloth canopy) di atas kotak u0..u1 × t0..t1, tinggi yFront (−u) → yBack (+u) */
function canopy(
  B: FrameWriter,
  u0: number,
  u1: number,
  t0: number,
  t1: number,
  yF: number,
  yB: number,
  c1: number,
  c2: number,
  strip = 1,
) {
  const du = u1 - u0,
    rx = Math.atan2(yB - yF, du),
    L = Math.hypot(du, yB - yF);
  let i = 0;
  for (let t = t0; t < t1 - 0.01; t += strip, i++) {
    const w = Math.min(strip, t1 - t);
    B.box((u0 + u1) / 2, t + w / 2, (yF + yB) / 2, Math.max(0.01, w - 0.01), 0.05, L, i & 1 ? c2 : c1, -rx);
  }
  for (let t = t0; t <= t1 + 0.01; t += 0.4) B.box(u0 - 0.03, t, yF - 0.14, 0.05, 0.26, 0.03, GOLD);
}

// =========================================================================================== KEDAI BIR NINKASI (BARU)
function buildTavern(C: Ctx, L: THREE.BufferGeometry[]) {
  const { B, BB, F } = C;
  const HW = W.TAVERN_HW;
  // lantai: paving kapur hangat, jalan prosesi lazuardi ke rotunda, lingkar mosaik di sekeliling panggung
  B.pbox("pave", W.yardU(F), 0, CY + 0.005, W.yardW(F), 0.03, W.yardD(F), 0xe8d4ac);
  B.pbox("pave", -10, 0, CY + 0.0225, 6.2, 0.045, 11, 0xf4e6c4);
  for (const e of [-1, 1]) B.box(-10, e * 3.0, CY + 0.05, 0.2, 0.02, 11, LAPIS);
  for (let k = 0; k < 5; k++)
    B.geo(flat(sph(0.3, 10, 4), 0.06), -14 + k * 2.2, 0, CY + 0.05, k % 2 ? GOLD : LAPIS);
  B.geo(
    new THREE.RingGeometry(5.1, 6.4, 40).rotateX(-PI / 2),
    W.TAVERN_STAGE.u,
    0,
    CY + 0.09,
    0xd8c08a,
  );
  B.geo(
    new THREE.RingGeometry(6.4, 6.6, 40).rotateX(-PI / 2),
    W.TAVERN_STAGE.u,
    0,
    CY + 0.095,
    LAPIS,
  );
  approach(C, 0, 12);
  fence(C, "twall", "tpost", "glaze");
  // ---- PORTAL AGUNG berlengkung di antara 2 menara gerbang + papan nama tergantung di bawah lengkung
  {
    const P = solid(F, "tpost");
    const top = CY + P[0]!.h;
    const R = Math.abs(P[1]!.t - P[0]!.t) / 2;
    const arch = new THREE.TorusGeometry(R, 0.5, 10, 30, PI);
    B.pgeo("glaze", arch, -15.3, 0, top - 0.3, 0x24508e);
    B.geo(new THREE.TorusGeometry(R - 0.48, 0.07, 6, 30, PI), -15.82, 0, top - 0.3, GOLD);
    B.geo(new THREE.TorusGeometry(R + 0.48, 0.07, 6, 30, PI), -15.82, 0, top - 0.3, GOLD);
    for (let k = 1; k < 12; k++) {
      const a = (k / 12) * PI;
      const g = sph(0.13, 8, 6);
      g.scale(1, 1, 0.3);
      B.geo(g, -15.84, Math.cos(a) * R, top - 0.3 + Math.sin(a) * R, 0xf6f0e0);
    }
    B.geo(sph(0.36, 12, 8), -15.3, 0, top - 0.3 + R + 0.62, GOLD);
    B.geo(cone(0.1, 0.8, 8), -15.3, 0, top - 0.3 + R + 1.3, GOLD);
    for (const e of [-1, 1]) B.box(-15.6, e * 2.6, top + 1.2, 0.04, 2.0, 0.04, 0x3a3634);
    facSign(
      F,
      C.extra,
      -15.62,
      0,
      top + 0.05,
      6.0,
      1.3,
      "KEDAI BIR NINKASI",
      "bir jelai · musik · tari · jamuan",
      ["#a8302a", "#4e1410"],
    );
    for (const b of P) wallTorch(B, C.fires, b.u - b.hu, b.t, CY + 3.2);
  }
  // ---- AULA PESTA 2 LANTAI berserambi & balkon
  for (const b of solid(F, "thall")) {
    const wt = b.ht * 2,
      du = b.hu * 2,
      fu = b.u - b.hu - 0.03;
    B.pbox("lime", b.u, b.t, CY + b.h / 2, wt, b.h, du, 0xf2e6cc);
    B.pbox("lime", b.u, b.t, CY + 0.45, wt + 0.16, 0.9, du + 0.16, STONE);
    B.pbox("glaze", b.u, b.t, CY + 4.75, wt + 0.08, 0.5, du + 0.08, LAPIS);
    B.pbox("glaze", b.u, b.t, CY + b.h - 0.45, wt + 0.08, 0.7, du + 0.08, LAPIS);
    // REVISI v82: ATAP AULA HD — dulu satu pelat emas datar raksasa menutup atap (tampak gelap & berkedip
    //  dengan kanopi). Sekarang: lis emas tipis di tepi saja, dak atap plester krem dengan ubin teras,
    //  talang, parapet bergerigi di KEEMPAT sisi (dulu hanya depan) + kepala emas di tiap gerigi.
    for (const [ou, ot, w, d] of [
      [b.u - b.hu, b.t, wt + 0.3, 0.3],
      [b.u + b.hu, b.t, wt + 0.3, 0.3],
      [b.u, b.t - b.ht, 0.3, du - 0.3],
      [b.u, b.t + b.ht, 0.3, du - 0.3],
    ] as const)
      B.box(ou, ot, CY + b.h - 0.08, w, 0.16, d, GOLD);
    B.pbox("lime", b.u, b.t, CY + b.h + 0.03, wt - 0.2, 0.06, du - 0.2, 0xe4d2ac);
    for (let a = -b.ht + 2; a < b.ht - 1; a += 2)
      B.box(b.u, b.t + a, CY + b.h + 0.065, 0.06, 0.01, du - 0.8, 0xc8b48a);
    for (let a = -b.hu + 2; a < b.hu - 1; a += 2)
      B.box(b.u + a, b.t, CY + b.h + 0.065, 0.06, 0.01, wt - 0.8, 0xc8b48a);
    const mer = (u: number, t: number) => {
      B.box(u, t, CY + b.h + 0.3, 0.6, 0.5, 0.6, 0xf0e2c0);
      B.box(u, t, CY + b.h + 0.6, 0.32, 0.1, 0.32, GOLD);
    };
    for (let a = -b.ht + 0.55; a < b.ht - 0.3; a += 1.5) {
      if (Math.abs(a) > 4.9) mer(b.u - b.hu + 0.3, b.t + a); // jangan menembus gonjong tengah
      mer(b.u + b.hu - 0.3, b.t + a);
    }
    for (let a = -b.hu + 1.8; a < b.hu - 1.2; a += 1.5) {
      mer(b.u + a, b.t - b.ht + 0.3);
      mer(b.u + a, b.t + b.ht - 0.3);
    }
    // talang cedar kecil di belakang
    for (const e of [-1, 1]) B.box(b.u + b.hu + 0.2, b.t + e * (b.ht - 2), CY + b.h - 0.3, 0.5, 0.14, 0.2, 0x8a5a2a);
    // 5 pintu berlengkung di lantai dasar
    for (const d of [-12, -6, 0, 6, 12]) {
      const w = d === 0 ? 2.4 : 1.7;
      B.box(fu, b.t + d, y0 + 1.25, w, 2.5, 0.06, 0x1e120a);
      B.geo(
        new THREE.CircleGeometry(w / 2, 16, 0, PI).rotateY(-PI / 2),
        fu - 0.01,
        b.t + d,
        y0 + 2.5,
        0x1e120a,
      );
      B.geo(
        new THREE.TorusGeometry(w / 2 + 0.1, 0.1, 6, 16, PI),
        fu - 0.04,
        b.t + d,
        y0 + 2.5,
        GOLD,
      );
      for (const e of [-1, 1])
        B.box(fu - 0.05, b.t + d + e * (w / 2 + 0.1), y0 + 1.25, 0.2, 2.5, 0.12, LAPIS);
      if (d !== 0) wallTorch(B, C.fires, fu, b.t + d + (d > 0 ? 1.4 : -1.4), CY + 2.4);
    }
    // lantai atas: 9 jendela berlengkung berkisi emas
    for (let a = -b.ht + 1.8; a < b.ht - 1; a += 3.55) {
      B.box(fu, b.t + a, CY + 6.2, 1.2, 1.5, 0.06, 0x2a1a10);
      B.geo(
        new THREE.CircleGeometry(0.6, 12, 0, PI).rotateY(-PI / 2),
        fu - 0.01,
        b.t + a,
        CY + 6.95,
        0x2a1a10,
      );
      for (let k = -1; k <= 1; k++)
        B.box(fu - 0.04, b.t + a + k * 0.3, CY + 6.2, 0.04, 1.5, 0.04, GOLD);
      B.box(fu - 0.04, b.t + a, CY + 6.3, 1.2, 0.04, 0.04, GOLD);
    }
    // gonjong tengah berundak dengan cakram matahari Shamash & papan nama aula
    for (let k = 0; k < 3; k++)
      B.pbox(
        "glaze",
        fu + 0.3,
        b.t,
        CY + b.h + 0.5 + k * 0.6,
        9 - k * 2.6,
        0.6,
        1.0,
        k % 2 ? LAPIS2 : LAPIS,
      );
    B.geo(cyl(0.75, 0.75, 0.12, 24), fu - 0.25, b.t, CY + b.h + 1.55, GOLD, PI / 2, 0);
    for (let k = 0; k < 8; k++)
      B.box(
        fu - 0.3,
        b.t + Math.cos((k / 8) * TAU) * 1.0,
        CY + b.h + 1.55 + Math.sin((k / 8) * TAU) * 1.0,
        0.12,
        0.3,
        0.04,
        GOLD,
        0,
        0,
      );
    facSign(
      F,
      C.extra,
      fu - 0.1,
      b.t,
      CY + 3.4,
      5.6,
      0.85,
      "AULA PESTA NINKASI",
      "jamuan · tari · musik",
      ["#24508e", "#102a58"],
    );
    // atap teras: 2 kanopi kain bergaris di atas aula (siluet mewah dari jalan)
    canopy(
      B,
      b.u - b.hu + 1.2,
      b.u + b.hu - 1.2,
      b.t - 13,
      b.t - 4,
      CY + b.h + 1.9,
      CY + b.h + 1.3,
      0xb0303a,
      0xf0dcb0,
    );
    canopy(
      B,
      b.u - b.hu + 1.2,
      b.u + b.hu - 1.2,
      b.t + 4,
      b.t + 13,
      CY + b.h + 1.9,
      CY + b.h + 1.3,
      0xb0303a,
      0xf0dcb0,
    );
    for (const tt of [-13, -4, 4, 13])
      for (const uu of [b.u - b.hu + 1.2, b.u + b.hu - 1.2])
        B.geo(cyl(0.07, 0.07, 1.86, 8), uu, b.t + tt, CY + b.h + 0.99, CEDAR);
  }
  // serambi: tiang cedar berkepala palem + balkon kayu berlangkan di lantai 2
  for (const b of solid(F, "tcol")) column(B, b.u, b.t, b.h, 0.26, true);
  {
    const hb = solid(F, "thall")[0]!;
    B.pbox("cedar", 7.1, hb.t, CY + 4.95, hb.ht * 2, 0.24, 1.9, 0x8a5a2a);
    B.box(6.17, hb.t, CY + 5.03, hb.ht * 2, 0.1, 0.06, GOLD);
    for (let a = -hb.ht + 0.3; a < hb.ht; a += 0.45)
      B.box(6.25, hb.t + a, CY + 5.5, 0.06, 0.7, 0.06, CEDAR);
    B.box(6.25, hb.t, CY + 5.9, hb.ht * 2, 0.1, 0.12, GOLD);
  }
  // ---- ROTUNDA PANGGUNG BUNDAR berkubah lazuardi-emas
  {
    const S = W.TAVERN_STAGE;
    B.pgeo("lime", cyl(S.r, S.r + 0.08, S.h - 0.1, 48), S.u, S.t, CY + (S.h - 0.1) / 2, 0xe8dcc0);
    B.pgeo("cedar", cyl(S.r - 0.05, S.r - 0.05, 0.1, 48), S.u, S.t, CY + S.h - 0.05, 0xa8703e);
    B.geo(new THREE.TorusGeometry(S.r, 0.06, 5, 48).rotateX(PI / 2), S.u, S.t, CY + S.h, GOLD);
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * TAU;
      B.box(
        S.u + Math.cos(a) * (S.r + 0.06),
        S.t + Math.sin(a) * (S.r + 0.06),
        CY + 0.24,
        0.5,
        0.16,
        0.04,
        k % 2 ? LAPIS : RED,
        0,
        0,
      );
    }
    // bintang Ishtar 8 sinar di lantai panggung
    for (let k = 0; k < 4; k++) {
      const g = new THREE.BoxGeometry(0.32, 0.006, 3.6);
      g.rotateY((k * PI) / 4);
      B.geo(g, S.u, S.t, CY + S.h + 0.03 + k * 0.012, k % 2 ? GOLD : 0x3a6ab8);
    }
    B.geo(cyl(0.6, 0.6, 0.012, 24), S.u, S.t, CY + S.h + 0.09, GOLD);
    for (const b of solid(F, "spost")) column(B, b.u, b.t, b.h, 0.18, false);
    const top = CY + 5.6;
    B.geo(new THREE.TorusGeometry(4.55, 0.22, 8, 48).rotateX(PI / 2), S.u, S.t, top + 0.1, GOLD);
    B.geo(cyl(4.85, 4.85, 0.36, 48), S.u, S.t, top + 0.4, LAPIS2);
    for (let k = 0; k < 32; k++) {
      const a = (k / 32) * TAU;
      B.box(
        S.u + Math.cos(a) * 4.9,
        S.t + Math.sin(a) * 4.9,
        top + 0.4,
        0.2,
        0.2,
        0.04,
        GOLD,
        0,
        0,
      );
    }
    const dome = new THREE.SphereGeometry(4.7, 40, 14, 0, TAU, 0, PI / 2);
    dome.scale(1, 0.62, 1);
    B.pgeo("glaze", dome, S.u, S.t, top + 0.58, 0x2c5aa8);
    for (let k = 0; k < 8; k++) {
      const rib = new THREE.TorusGeometry(4.72, 0.06, 4, 20, PI);
      rib.rotateY((k * PI) / 8);
      rib.scale(1, 0.62, 1);
      B.geo(rib, S.u, S.t, top + 0.58, GOLD);
    }
    B.geo(cyl(0.5, 0.7, 0.5, 16), S.u, S.t, top + 0.58 + 4.7 * 0.62, GOLD);
    B.geo(sph(0.45, 14, 10), S.u, S.t, top + 0.58 + 4.7 * 0.62 + 0.6, GOLD);
    B.geo(cone(0.08, 1.0, 8), S.u, S.t, top + 0.58 + 4.7 * 0.62 + 1.4, GOLD);
    // tirai kain melengkung (swag) & lentera kuningan di antara tiang
    const cols = W.TAVERN_STAGE_COLS;
    cols.forEach(([u, t], i) => {
      const [u2, t2] = cols[(i + 1) % cols.length]!;
      const mu = (u + u2) / 2,
        mt = (t + t2) / 2,
        span = Math.hypot(u2 - u, t2 - t);
      const sw = new THREE.TorusGeometry(span / 2, 0.07, 5, 14, PI);
      sw.rotateZ(PI);
      sw.scale(1, 0.4, 1);
      sw.rotateY(Math.atan2(u2 - u, t2 - t) + PI / 2);
      B.geo(sw, mu, mt, top - 0.05, i % 2 ? 0xb0303a : 0xf0b040);
      B.geo(cyl(0.012, 0.012, 0.6, 4), mu * 0.98 + S.u * 0.02, mt, top - 0.4, 0x3a2a1a);
      B.geo(cyl(0.12, 0.15, 0.28, 8), mu * 0.98 + S.u * 0.02, mt, top - 0.85, BRONZE);
    });
    // bangku pemusik bersulam di belakang panggung
    for (const sd of [-1, 1]) {
      B.geo(cyl(0.26, 0.22, 0.42, 12), S.u + 2.9, S.t + sd * 2.1, CY + S.h + 0.21, WOOD);
      B.geo(cyl(0.28, 0.28, 0.07, 12), S.u + 2.9, S.t + sd * 2.1, CY + S.h + 0.45, LAPIS);
    }
  }
  // ---- 2 KOLAM TERATAI
  for (const b of solid(F, "pool")) {
    const wt = b.ht * 2,
      du = b.hu * 2;
    for (const [ou, ot, w, d] of [
      [b.u - b.hu + 0.15, b.t, wt, 0.3],
      [b.u + b.hu - 0.15, b.t, wt, 0.3],
      [b.u, b.t - b.ht + 0.15, 0.3, du],
      [b.u, b.t + b.ht - 0.15, 0.3, du],
    ] as const)
      B.pbox("lime", ou, ot, CY + b.h / 2, w, b.h, d, 0xeae0c8);
    B.box(b.u, b.t, CY + b.h - 0.14, wt - 0.5, 0.04, du - 0.5, WATER);
    // REVISI v82: lis emas hanya di atas 4 dinding tepi kolam (dulu satu pelat emas utuh menutupi air
    //  sehingga kolam tampak seperti "2 kotak emas" di depan penari) + dasar kolam biru tua.
    for (const [ou, ot, w, d] of [
      [b.u - b.hu + 0.15, b.t, wt + 0.04, 0.38],
      [b.u + b.hu - 0.15, b.t, wt + 0.04, 0.38],
      [b.u, b.t - b.ht + 0.15, 0.38, du - 0.34],
      [b.u, b.t + b.ht - 0.15, 0.38, du - 0.34],
    ] as const)
      B.box(ou, ot, CY + b.h + 0.02, w, 0.04, d, GOLD);
    B.box(b.u, b.t, CY + 0.06, wt - 0.5, 0.04, du - 0.5, 0x1e4a6a);
    for (let k = 0; k < 9; k++) {
      const pu = b.u - b.hu + 0.8 + ((k * 1.37) % (du - 1.4)),
        pt = b.t - b.ht + 0.6 + ((k * 0.83) % (wt - 1.0));
      B.geo(cyl(0.26, 0.26, 0.015, 10), pu, pt, CY + b.h - 0.11, 0x3a7a3a);
      if (k % 2 === 0) B.geo(cone(0.12, 0.16, 6), pu, pt, CY + b.h - 0.02, 0xf0a0c0);
    }
  }
  // ---- SAYAP BAR: pergola anggur, meja bar cedar berpanel glasir, rak amfora, tong bir perunggu, kursi tinggi
  {
    const P = solid(F, "bpost");
    for (const b of P) column(B, b.u, b.t, b.h, 0.22, false);
    for (const u of [-11, -4, 3]) B.pbox("cedar", u, 27.95, CY + 4.5, 15.6, 0.26, 0.34, 0x8a5a2a);
    for (let t = 20.6; t <= 35.4; t += 1.2) B.box(-4, t, CY + 4.72, 0.16, 0.16, 15.4, WOOD);
    for (let k = 0; k < 46; k++) {
      const u = -11.6 + ((k * 2.71) % 15.2),
        t = 20.4 + ((k * 3.37) % 15.2);
      B.geo(
        flat(sph(0.55 + (k % 3) * 0.12, 7, 5), 0.45),
        u,
        t,
        CY + 4.92,
        k % 4 ? 0x3a7a32 : 0x4a8a3a,
      );
      if (k % 5 === 0)
        for (let j = 0; j < 4; j++)
          B.geo(sph(0.06, 5, 4), u + (j % 2) * 0.1, t + 0.1, CY + 4.55 - j * 0.09, 0x5a2a6a);
    }
    for (const t of [23.5, 31.5])
      for (const u of [-7.5, 0]) {
        B.geo(cyl(0.012, 0.012, 0.8, 4), u, t, CY + 4.0, 0x3a2a1a);
        B.geo(cyl(0.16, 0.2, 0.36, 8), u, t, CY + 3.45, BRONZE);
        C.fires.push(B.Q(u, t, CY + 3.3));
      }
  }
  for (const b of solid(F, "bar")) {
    B.pbox("cedar", b.u, b.t, CY + b.h - 0.07, b.ht * 2 + 0.5, 0.14, b.hu * 2 + 0.4, 0x9a5a2a);
    B.pbox("glaze", b.u, b.t, CY + (b.h - 0.14) / 2, b.ht * 2, b.h - 0.14, b.hu * 2, LAPIS);
    B.box(b.u, b.t - b.ht - 0.01, CY + b.h - 0.2, 0.03, 0.08, b.hu * 2, GOLD);
    for (let a = -b.hu + 0.8; a < b.hu; a += 1.6) {
      const g = sph(0.17, 10, 6);
      g.scale(0.25, 1, 1);
      B.geo(g, b.u + a, b.t - b.ht - 0.02, CY + 0.55, 0xf6f0e0);
    }
    B.geo(cyl(0.035, 0.035, b.hu * 2, 8), b.u, b.t - b.ht - 0.35, CY + 0.24, BRONZE, PI / 2, 0);
    for (let a = -b.hu + 0.7; a < b.hu; a += 1.4) {
      B.geo(cyl(0.07, 0.055, 0.16, 10), b.u + a, b.t - 0.2, CY + b.h + 0.08, BRONZE);
      B.geo(cyl(0.12, 0.15, 0.3, 12), b.u + a + 0.5, b.t + 0.2, CY + b.h + 0.15, CLAY);
    }
    // kursi tinggi berbantal di depan meja bar
    for (let a = -b.hu + 0.9; a < b.hu - 0.4; a += 1.55) {
      B.geo(cyl(0.05, 0.07, 0.72, 8), b.u + a, b.t - b.ht - 0.75, CY + 0.36, WOOD2);
      B.geo(cyl(0.24, 0.24, 0.08, 12), b.u + a, b.t - b.ht - 0.75, CY + 0.76, RED);
      B.geo(
        new THREE.TorusGeometry(0.16, 0.02, 4, 10).rotateX(PI / 2),
        b.u + a,
        b.t - b.ht - 0.75,
        CY + 0.3,
        BRONZE,
      );
    }
  }
  for (const b of solid(F, "jarshelf")) {
    for (const hy of [0.05, 0.75, 1.45, 2.15])
      B.pbox("cedar", b.u, b.t, CY + hy, b.ht * 2, 0.08, b.hu * 2, 0x8a5a2a);
    for (const e of [-1, 1])
      B.pbox("cedar", b.u + e * (b.hu - 0.06), b.t, CY + b.h / 2, b.ht * 2, b.h, 0.12, 0x7a4a24);
    B.pbox("glaze", b.u, b.t + b.ht - 0.04, CY + b.h / 2, 0.08, b.h, b.hu * 2, LAPIS2);
    B.box(b.u, b.t, CY + b.h + 0.06, b.ht * 2 + 0.2, 0.12, b.hu * 2 + 0.2, GOLD);
    for (let a = -b.hu + 0.45; a < b.hu - 0.2; a += 0.6)
      for (const hy of [0.1, 0.8, 1.5]) {
        const k = Math.floor((a + 20) * 1.7 + hy * 3) % 3;
        if (k === 0) B.geo(cyl(0.18, 0.12, 0.55, 12), b.u + a, b.t, CY + hy + 0.3, CLAY);
        else if (k === 1) {
          B.geo(sph(0.2, 10, 8), b.u + a, b.t, CY + hy + 0.26, 0x9a5a32);
          B.geo(cyl(0.05, 0.07, 0.2, 8), b.u + a, b.t, CY + hy + 0.52, 0x9a5a32);
        } else B.geo(cyl(0.1, 0.13, 0.4, 10), b.u + a, b.t, CY + hy + 0.22, 0x2a6a8a);
      }
  }
  for (const b of F.solids.filter((q) => q.kind === "keg")) {
    B.geo(cyl(1.1, 1.1, 0.3, 20), b.u, b.t, CY + 0.15, STONE);
    B.pgeo("bronze", cyl(0.98, 0.98, 1.5, 22), b.u, b.t, CY + 1.05, BRONZE);
    for (const y of [0.5, 1.05, 1.6])
      B.geo(new THREE.TorusGeometry(1.0, 0.05, 5, 22).rotateX(PI / 2), b.u, b.t, CY + y, 0x6a4a24);
    B.geo(cyl(0.9, 0.9, 0.06, 22), b.u, b.t, CY + 1.82, 0x8a5a2a);
    B.geo(cyl(0.04, 0.04, 0.4, 6), b.u, b.t - 1.0, CY + 0.7, GOLD, PI / 2, 0);
  }
  for (const b of solid(F, "jars"))
    for (let k = 0; k < 8; k++) {
      const u = b.u - 0.9 + (k % 3) * 0.9,
        t = b.t - 1.2 + Math.floor(k / 3) * 1.2;
      B.geo(cyl(0.36, 0.22, 1.15, 12), u, t, CY + 0.58, CLAY);
      B.geo(cyl(0.16, 0.2, 0.1, 10), u, t, CY + 1.2, 0x8a4e2a);
    }
  // ---- RUMAH SEDUH (bata lumpur berpita, 2 cerobong) & RUANG TAMU BANGSAWAN (lengkung bertirai, kubah kecil)
  for (const b of solid(F, "brew")) {
    const wt = b.ht * 2,
      du = b.hu * 2,
      fu = b.u - b.hu - 0.03;
    BB.box(b.u, b.t, CY + b.h / 2, wt, b.h, du, MUD2);
    B.box(b.u, b.t, CY + 0.4, wt + 0.1, 0.8, du + 0.1, STONE);
    B.box(b.u, b.t, CY + b.h - 0.6, wt + 0.05, 0.34, du + 0.05, 0x7a5a2a);
    B.box(b.u, b.t, CY + b.h + 0.12, wt + 0.8, 0.24, du + 0.8, WOOD2);
    for (const d of [-5, 3]) {
      B.box(fu, b.t + d, y0 + 1.3, 2.0, 2.6, 0.06, 0x24160c);
      B.box(fu - 0.05, b.t + d, y0 + 2.7, 2.5, 0.24, 0.14, WOOD);
      for (const e of [-1, 1]) B.box(fu - 0.05, b.t + d + e * 1.1, y0 + 1.3, 0.18, 2.6, 0.14, WOOD);
      wallTorch(B, C.fires, fu, b.t + d + 1.6, CY + 2.6);
    }
    for (const d of [-4, 4]) {
      BB.box(b.u + 1.5, b.t + d, CY + b.h + 1.4, 1.2, 2.8, 1.2, MUD2);
      B.box(b.u + 1.5, b.t + d, CY + b.h + 2.85, 1.4, 0.14, 1.4, STONE);
    }
    facSign(
      F,
      C.extra,
      fu - 0.1,
      b.t,
      CY + 4.9,
      6.0,
      0.9,
      "RUMAH SEDUH BIR",
      "jelai · kurma · madu",
      ["#7a5a2a", "#3e2a12"],
    );
  }
  for (const b of solid(F, "tlounge")) {
    const wt = b.ht * 2,
      du = b.hu * 2,
      fu = b.u - b.hu - 0.03;
    B.pbox("lime", b.u, b.t, CY + b.h / 2, wt, b.h, du, 0xf4e8d0);
    B.pbox("lime", b.u, b.t, CY + 0.45, wt + 0.14, 0.9, du + 0.14, STONE);
    B.pbox("glaze", b.u, b.t, CY + b.h - 0.4, wt + 0.06, 0.6, du + 0.06, TURQ);
    B.box(b.u, b.t, CY + b.h - 0.05, wt + 0.26, 0.12, du + 0.26, GOLD);
    for (let a = -b.ht + 0.5; a < b.ht - 0.3; a += 1.5)
      B.box(b.u - b.hu, b.t + a, CY + b.h + 0.22, 0.6, 0.44, 0.5, 0xf0e2c0);
    for (const d of [-5, 0, 5]) {
      B.box(fu, b.t + d, y0 + 1.5, 2.6, 3.0, 0.06, 0x1e120a);
      B.geo(
        new THREE.CircleGeometry(1.3, 16, 0, PI).rotateY(-PI / 2),
        fu - 0.01,
        b.t + d,
        y0 + 3.0,
        0x1e120a,
      );
      B.geo(new THREE.TorusGeometry(1.42, 0.12, 6, 18, PI), fu - 0.05, b.t + d, y0 + 3.0, GOLD);
      // tirai merah terikat di kedua sisi lengkung
      for (const e of [-1, 1])
        B.box(fu - 0.08, b.t + d + e * 1.05, y0 + 1.75, 0.45, 3.1, 0.05, 0x8a1a2a, 0, e * 0.06);
    }
    B.geo(
      new THREE.SphereGeometry(2.2, 22, 10, 0, TAU, 0, PI / 2),
      b.u + 1,
      b.t,
      CY + b.h + 0.1,
      GOLD,
    );
    B.geo(cone(0.08, 0.9, 8), b.u + 1, b.t, CY + b.h + 2.7, GOLD);
    facSign(
      F,
      C.extra,
      fu - 0.1,
      b.t,
      CY + 5.0,
      6.2,
      0.85,
      "RUANG TAMU BANGSAWAN",
      "anggur kurma · tamu kehormatan",
      ["#2a8a8a", "#124a4a"],
    );
  }
  // ---- MEJA, LAMPU, POT KURMA, LENTERA
  W.TAVERN_TABLES.forEach(([u, t], i) => table(B, u, t, i));
  for (const b of solid(F, "lamp")) {
    B.geo(cyl(0.1, 0.16, b.h, 8), b.u, b.t, CY + b.h / 2, 0x3a3634);
    B.geo(cyl(0.38, 0.2, 0.32, 12), b.u, b.t, CY + b.h + 0.16, BRONZE);
    C.fires.push(B.Q(b.u, b.t, CY + b.h + 0.42));
  }
  W.TAVERN_PLANTERS.forEach(([u, t], i) => {
    B.pgeo("lime", cyl(0.9, 0.75, 0.8, 16), u, t, CY + 0.4, 0xe8dcc0);
    B.geo(new THREE.TorusGeometry(0.9, 0.06, 5, 16).rotateX(PI / 2), u, t, CY + 0.8, LAPIS);
    B.geo(cyl(0.82, 0.82, 0.04, 16), u, t, CY + 0.76, 0x5a3a22);
    palmAt(C, L, u, t, 6.5 + (i % 3) * 0.8, 901 + i * 17, CY + 0.76);
  });
  for (const e of [-1, 1]) lanternString(B, -14.9, e * 10, 6.4, e * 10, CY + 4.6, 12, 0.8);
  lanternString(B, -14.9, -20, -14.9, 20, CY + 3.6, 16, 0.5);
}
export function tavernStaff(F: W.Facility) {
  const always: StaffSpec[] = [];
  const S = W.TAVERN_STAGE,
    sy = CY + S.h;
  const add = (
    u: number,
    t: number,
    y: number,
    du: number,
    dt: number,
    k: StaffSpec["kind"],
    sit: boolean,
    a: StaffSpec["act"],
    prop?: StaffSpec["prop"],
  ) => {
    facStaff(F, always, u, t, y, du, dt, k, sit, a);
    if (prop) always[always.length - 1]!.prop = prop;
  };
  // pemusik (kecapi & rebana) duduk di belakang panggung bundar
  add(S.u + 2.9, S.t + 2.1, sy - 0.03, -1, -0.4, "musician", true, "play");
  add(S.u + 2.9, S.t - 2.1, sy - 0.03, -1, 0.4, "musician", true, "drum");
  // pelayan bar di balik meja bar (menghadap −t, ke pengunjung), satu mengaduk tong
  add(-7.4, 27.8, y0, 0, -1, "brewer", false, "gesture", "cup");
  add(-2.4, 27.8, y0, 0, -1, "brewer", false, "drink", "cup");
  add(-3.6, 31.8, y0, 0, 1, "brewer", false, "stir", "paddle");
  // pengunjung bar berdiri di depan meja bar
  for (const [u, k, a] of [
    [-8.6, "drinker", "drink"],
    [-6.2, "drinkerF", "gesture"],
    [-1.5, "drinker", "drink"],
    [0.8, "drinkerF", "drink"],
  ] as const)
    add(u, 24.0, y0, 0, 1, k, false, a, a === "drink" ? "cup" : undefined);
  // penonton di depan rotunda bertepuk tangan
  for (const [t, k] of [
    [-7.4, "drinker"],
    [-2.2, "drinkerF"],
    [2.2, "drinker"],
    [7.4, "drinkerF"],
  ] as const)
    add(-5.6, t, y0, 1, -t * 0.08, k, false, "clap");
  // warga duduk di meja bundar, bersulang & bercengkerama
  W.TAVERN_TABLES.forEach(([u, t], i) => {
    if (i === W.TAVERN_VIP.table) return; // REVISI v84: meja kehormatan Firman — tidak diduduki warga
    const n = i % 3 === 0 ? 3 : 2;
    for (let k = 0; k < n; k++) {
      const a = PI / 4 + ((k + i) % 4) * (PI / 2),
        su = u + Math.cos(a) * 1.22,
        st = t + Math.sin(a) * 1.22;
      add(
        su,
        st,
        y0 - 0.05,
        u - su,
        t - st,
        (i + k) % 2 ? "drinkerF" : "drinker",
        true,
        (i + k) % 3 === 2 ? "gesture" : "drink",
        (i + k) % 3 === 2 ? undefined : "cup",
      );
    }
  });
  // tamu bangsawan di depan ruang tamu & pengawal portal (di luar gerbang, tak menghalangi jalan masuk)
  add(4.4, 26.4, y0, -0.3, 1, "official", false, "gesture");
  add(4.4, 28.6, y0, -0.3, -1, "elder", false, "listen");
  for (const sd of [-1, 1]) add(-16.7, sd * 7.4, y0, -1, 0, "guard", false, "spear");
  return { always };
}

// =========================================================================================== POS BEA CUKAI
function buildCustoms(C: Ctx) {
  const { B, BB, F } = C;
  const HW = W.CUSTOMS_HW,
    P = W.CUSTOMS_PLAT,
    G = W.CUSTOMS_SIDE_GATE;
  B.box(W.yardU(F), 0, CY + 0.005, W.yardW(F), 0.03, W.yardD(F), 0xb49a72);
  B.pbox("pave", -10.5, 0, CY + 0.0225, 7, 0.045, 9.2, 0xe0d0b0);
  B.pbox("pave", G.u, (P.t1 + HW) / 2, CY + 0.0225, HW - P.t1, 0.045, 6.4, 0xe0d0b0);
  for (const e of [-1, 1])
    B.box(G.u + e * 0.8, (P.t1 + HW) / 2, CY + 0.047, HW - P.t1, 0.006, 0.12, 0x9a8a6a);
  approach(C, 0, 12);
  fence(C, "xwall", "gpost", "lime");
  {
    const posts = solid(F, "gpost");
    const front = posts.filter((b) => b.u < -14),
      side = posts.filter((b) => b.u > -14);
    const top = CY + front[0]!.h;
    lintel(
      C,
      [front[0]!.u, front[0]!.t],
      [front[1]!.u, front[1]!.t],
      top,
      "POS BEA CUKAI URUK",
      "timbang · catat · pajak barang masuk",
      ["#2a5aa0", "#102a58"],
      [-1, 0],
    );
    lintel(
      C,
      [side[0]!.u, side[0]!.t],
      [side[1]!.u, side[1]!.t],
      CY + side[0]!.h,
      "GERBANG DERMAGA",
      "barang bersegel → lumbung",
      ["#5e7a2e", "#34481a"],
      [0, G.e],
    );
    for (const b of front) wallTorch(B, C.fires, b.u - b.hu, b.t, CY + 2.6);
  }
  // ---- REVISI v80: GERBANG BELAKANG kereta kuda + lajur roda berpaving (masuk belakang → peron → keluar depan)
  {
    fence(C, "__tanpa_tembok__", "xrpost", "lime");
    const rp = solid(F, "xrpost").sort((a, b) => a.t - b.t);
    if (rp.length === 2) {
      lintel(
        C,
        [rp[0]!.u, rp[0]!.t],
        [rp[1]!.u, rp[1]!.t],
        CY + rp[0]!.h,
        "GERBANG KERETA",
        "masuk belakang · bongkar · keluar depan",
        ["#7a4a1e", "#3e240e"],
        [1, 0],
      );
      for (const b of rp) wallTorch(B, C.fires, b.u + b.hu, b.t, CY + 2.6);
    }
    const RG = W.CUSTOMS_REAR_GATE,
      CC = W.CUSTOMS_CART;
    // paving lajur (puncak CY+0,03: di bawah paving lama CY+0,045 → tak berkedip bila bertumpuk)
    const lane = (u0: number, u1: number, t: number, w: number) => {
      B.pbox("pave", (u0 + u1) / 2, t, CY + 0.02, w, 0.02, u1 - u0, 0xd8c8a8);
      for (const e of [-1, 1])
        B.box((u0 + u1) / 2, t + e * 0.62, CY + 0.036, 0.16, 0.01, u1 - u0, 0x8a7656);
    };
    lane(3.6, 15.1, RG.t - 0.2, 3.2);
    lane(-5.6, 3.6, CC.stopT, 3.0);
    // jalan tanah luar tembok (sisi +t & belakang) — tekstur pasir padat berbekas roda
    //  3 ruas TIDAK bertumpuk (tak ada bidang sejajar yang berkedip)
    const bu0 = CC.backU - 1.5;
    B.pbox("sand", (-15.5 + bu0) / 2, CC.sideT, CY + 0.012, 3.0, 0.024, bu0 + 15.5, 0xd8bc8c);
    B.pbox(
      "sand",
      CC.backU,
      (CC.sideT + 1.5 + RG.t - 1.5) / 2,
      CY + 0.012,
      CC.sideT - RG.t + 3,
      0.024,
      3.0,
      0xd8bc8c,
    );
    B.pbox("sand", (15.5 + bu0) / 2, RG.t, CY + 0.012, 3.0, 0.024, bu0 - 15.5, 0xd8bc8c);
    // patok batu penanda lajur di luar
    for (let u = -12; u <= 12; u += 8)
      B.pgeo("stone", cyl(0.16, 0.2, 0.5, 8), u, CC.sideT + 1.9, CY + 0.25, 0xd8ccb0);
    for (let t = CC.sideT - 6; t > RG.t + 5; t -= 8)
      B.pgeo("stone", cyl(0.16, 0.2, 0.5, 8), CC.backU + 1.9, t, CY + 0.25, 0xd8ccb0);
  }
  // ---- KANTOR JURU TULIS berserambi
  for (const b of solid(F, "xoffice")) {
    const wt = b.ht * 2,
      du = b.hu * 2,
      fu = b.u - b.hu - 0.03;
    B.pbox("lime", b.u, b.t, CY + b.h / 2, wt, b.h, du, 0xf0e8d4);
    B.pbox("lime", b.u, b.t, CY + 0.42, wt + 0.14, 0.84, du + 0.14, STONE);
    B.pbox("glaze", b.u, b.t, CY + b.h - 0.5, wt + 0.06, 0.5, du + 0.06, LAPIS);
    B.box(b.u, b.t, CY + b.h - 0.12, wt + 0.24, 0.14, du + 0.24, GOLD);
    for (let a = -b.ht + 0.55; a < b.ht - 0.3; a += 1.45) {
      B.box(b.u - b.hu, b.t + a, CY + b.h + 0.22, 0.6, 0.44, 0.5, 0xeadcc0);
      B.box(b.u - b.hu, b.t + a, CY + b.h + 0.52, 0.32, 0.2, 0.32, LAPIS);
    }
    for (const d of [-6, 0, 6]) {
      B.box(fu, b.t + d, y0 + 1.25, 1.8, 2.5, 0.06, 0x22160c);
      B.box(fu - 0.05, b.t + d, y0 + 2.6, 2.3, 0.24, 0.14, WOOD);
      for (const e of [-1, 1])
        B.box(fu - 0.05, b.t + d + e * 1.0, y0 + 1.25, 0.18, 2.5, 0.14, WOOD);
    }
    for (const d of [-3, 3, -8.6, 8.6]) {
      B.box(fu, b.t + d, CY + 4.8, 0.9, 0.9, 0.06, 0x2a1a10);
      for (let k = -1; k <= 1; k++)
        B.box(fu - 0.04, b.t + d + k * 0.22, CY + 4.8, 0.04, 0.9, 0.04, WOOD);
    }
    // kanopi cedar serambi di atas 4 tiang
    B.pbox("cedar", 5.75, b.t, CY + 4.3, wt - 0.4, 0.18, 2.3, 0x8a5a2a);
    B.box(4.62, b.t, CY + 4.18, wt - 0.4, 0.14, 0.06, GOLD);
    facSign(
      F,
      C.extra,
      fu - 0.1,
      b.t,
      CY + 3.4,
      6.4,
      0.9,
      "KANTOR JURU TULIS",
      "daftar pajak · segel resmi",
      ["#2a5aa0", "#102a58"],
    );
  }
  for (const b of solid(F, "xcol")) column(B, b.u, b.t, b.h, 0.22, false);
  // ---- MENARA PENGAWAS berpanji
  for (const b of solid(F, "xtower")) {
    const wt = b.ht * 2,
      du = b.hu * 2;
    BB.box(b.u, b.t, CY + b.h / 2, wt, b.h, du, MUD);
    B.box(b.u, b.t, CY + 0.45, wt + 0.12, 0.9, du + 0.12, STONE);
    for (const y of [3.6, 7.2, b.h - 0.4])
      B.pbox("glaze", b.u, b.t, CY + y, wt + 0.06, 0.36, du + 0.06, LAPIS);
    for (let a = -b.ht + 0.45; a < b.ht; a += 1.0)
      for (const sd of [-1, 1])
        B.box(b.u + sd * (b.hu - 0.25), b.t + a, CY + b.h + 0.3, 0.5, 0.6, 0.5, 0xe0ceaa);
    for (const y of [5.4, 8.6]) B.box(b.u - b.hu - 0.02, b.t, CY + y, 0.36, 1.1, 0.06, 0x1e120a);
    B.geo(cyl(0.05, 0.05, 4.2, 6), b.u, b.t, CY + b.h + 2.1, WOOD2);
    B.box(b.u, b.t + 0.9, CY + b.h + 3.4, 1.7, 1.0, 0.03, LAPIS);
    B.box(b.u, b.t + 0.9, CY + b.h + 3.4, 0.9, 0.5, 0.035, GOLD);
    B.geo(cyl(0.4, 0.25, 0.4, 10), b.u - 1.2, b.t - 1.2, CY + b.h + 0.2, BRONZE);
    C.fires.push(B.Q(b.u - 1.2, b.t - 1.2, CY + b.h + 0.5));
  }
  // ---- PANGGUNG TIMBANG beratap kain bergaris
  {
    B.pbox(
      "cedar",
      (P.u0 + P.u1) / 2,
      (P.t0 + P.t1) / 2,
      CY + P.h / 2,
      P.t1 - P.t0,
      P.h,
      P.u1 - P.u0,
      0xa8703e,
    );
    B.box(
      (P.u0 + P.u1) / 2,
      (P.t0 + P.t1) / 2,
      CY + P.h + 0.005,
      P.t1 - P.t0 - 0.6,
      0.01,
      P.u1 - P.u0 - 0.6,
      0x8a5a2a,
    );
    B.box(P.u0 - 0.02, (P.t0 + P.t1) / 2, CY + P.h - 0.06, P.t1 - P.t0, 0.12, 0.05, GOLD);
    for (const b of solid(F, "xpost"))
      B.geo(cyl(0.14, 0.18, b.h, 10), b.u, b.t, CY + b.h / 2, CEDAR);
    canopy(
      B,
      P.u0 + 0.2,
      P.u1 - 0.2,
      P.t0 + 0.2,
      P.t1 - 0.2,
      CY + 4.5,
      CY + 4.1,
      0x2a5aa0,
      0xf0e8d4,
      1.0,
    );
    // meja batu anak timbangan (bebek batu & kerucut)
    B.box(P.u1 - 0.9, P.t1 - 1.6, CY + P.h + 0.35, 1.8, 0.7, 0.8, STONE);
    for (let k = 0; k < 6; k++) {
      const g = sph(0.08 + k * 0.025, 10, 7);
      g.scale(1, 0.7, 1.4);
      B.geo(
        g,
        P.u1 - 0.9,
        P.t1 - 2.3 + k * 0.28,
        CY + P.h + 0.74 + k * 0.012,
        k % 2 ? 0x4a4a52 : 0x6a6458,
      );
    }
  }
  // ---- MEJA CATAT PAJAK berkanopi (tablet tanah liat, stilus, segel silinder)
  for (const b of solid(F, "counter")) {
    B.pbox("cedar", b.u, b.t, CY + b.h - 0.06, b.ht * 2 + 0.3, 0.12, b.hu * 2 + 0.4, 0x9a5a2a);
    B.pbox("lime", b.u, b.t, CY + (b.h - 0.12) / 2, b.ht * 2, b.h - 0.12, b.hu * 2, 0xe8dcc0);
    B.box(b.u - b.hu - 0.01, b.t, CY + 0.7, b.ht * 2, 0.14, 0.03, LAPIS);
    for (let a = -b.ht + 0.6; a < b.ht; a += 1.15) {
      B.box(b.u + 0.1, b.t + a, CY + b.h + 0.03, 0.22, 0.05, 0.3, 0xc8a070);
      B.geo(
        cyl(0.006, 0.006, 0.24, 4),
        b.u + 0.25,
        b.t + a + 0.2,
        CY + b.h + 0.04,
        0x5a3a1e,
        0,
        PI / 2,
      );
      if (Math.round(a) % 3 === 0)
        B.geo(cyl(0.035, 0.035, 0.1, 8), b.u - 0.2, b.t + a + 0.3, CY + b.h + 0.06, 0x2a56c8);
    }
    for (const u of [-10.6, -6.6])
      for (const t of [12.6, 25.4]) B.geo(cyl(0.08, 0.1, 3.4, 8), u, t, CY + 1.7, CEDAR);
    canopy(B, -10.8, -6.4, 12.4, 25.6, CY + 3.45, CY + 3.25, 0xd8a838, 0xf0e8d4, 1.0);
    for (let k = 0; k < 4; k++) {
      const t = 14.2 + k * 3.3;
      B.geo(cyl(0.22, 0.2, 0.42, 10), -7.6, t, CY + 0.21, WOOD);
      B.geo(cyl(0.24, 0.24, 0.06, 10), -7.6, t, CY + 0.44, LAPIS);
    }
  }
  // ---- RAK JEMUR TABLET
  for (const b of solid(F, "track")) {
    for (const hy of [0.3, 0.95, 1.6])
      B.pbox("cedar", b.u, b.t, CY + hy, b.ht * 2, 0.06, b.hu * 2, 0x9a6a3a);
    for (const e of [-1, 1])
      B.box(b.u, b.t + e * (b.ht - 0.05), CY + b.h / 2, 0.1, b.h, b.hu * 2, WOOD2);
    for (let a = -b.ht + 0.3; a < b.ht - 0.2; a += 0.32)
      for (const hy of [0.36, 1.01, 1.66])
        B.box(b.u, b.t + a, CY + hy + 0.09, 0.2, 0.16, 0.26, (a * 9) % 2 > 1 ? 0xc89a68 : 0xb8885a);
  }
  // ---- BARANG TERTAHAN (belum ditimbang) & BARANG BERSEGEL (siap masuk lumbung)
  solid(F, "goods").forEach((b, gi) => {
    const nu = Math.max(1, Math.floor((b.hu * 2) / 0.8)),
      nt = Math.max(1, Math.floor((b.ht * 2) / 0.8));
    for (let i = 0; i < nu; i++)
      for (let j = 0; j < nt; j++) {
        const u = b.u - b.hu + 0.4 + i * 0.8,
          t = b.t - b.ht + 0.4 + j * 0.8,
          k = (i * 3 + j + gi) % 4;
        if (k === 0) B.geo(flat(sph(0.36, 9, 7), 0.8), u, t, CY + 0.3, SACK);
        else if (k === 1) B.geo(cyl(0.26, 0.18, 0.8, 10), u, t, CY + 0.4, CLAY);
        else if (k === 2) B.box(u, t, CY + 0.32, 0.66, 0.62, 0.66, WOOL);
        else B.box(u, t, CY + 0.3, 0.7, 0.58, 0.6, 0x7a5432);
        if ((i + j) % 2 === 0)
          B.geo(flat(sph(0.3, 8, 6), 0.8), u, t, CY + 0.82, k % 2 ? SACK : WOOL);
        // segel tanah liat merah (bersegel) / tali (tertahan)
        if (gi === 1) B.geo(cyl(0.07, 0.07, 0.03, 8), u - 0.34, t, CY + 0.5, RED, 0, PI / 2);
        else B.box(u, t, CY + 0.62, 0.68, 0.03, 0.03, 0xd8c088);
      }
  });
  for (const b of solid(F, "lamp")) {
    B.geo(cyl(0.1, 0.14, b.h, 8), b.u, b.t, CY + b.h / 2, 0x3a3634);
    B.geo(cyl(0.34, 0.2, 0.3, 12), b.u, b.t, CY + b.h + 0.15, BRONZE);
    C.fires.push(B.Q(b.u, b.t, CY + b.h + 0.4));
  }
}
/** rig timbangan balok: kerangka statis + balok & 2 piring bergoyang (piring tetap tegak) */
function scaleRig(F: W.Facility, u: number, t: number, mat: THREE.Material, load: number) {
  const root = new THREE.Group();
  root.name = "uruk-customs-scale";
  const [x, z] = W.toWorld(...W.facPoint(F, u, t));
  const base = CY + W.CUSTOMS_PLAT.h;
  root.position.set(x, base, z);
  root.rotation.y = facYaw(F, 0, 1);
  const g = (fn: (L: THREE.BufferGeometry[]) => void) => {
    const L: THREE.BufferGeometry[] = [];
    fn(L);
    return merge(L);
  };
  // kerangka: 2 tiang cedar (z = ±1.3), balok lintang atas, kaki batu
  root.add(
    new THREE.Mesh(
      g((L) => {
        for (const e of [-1, 1]) {
          put(L, cyl(0.09, 0.11, 2.75, 10), CEDAR, [0, 1.38, e * 1.3]);
          put(L, new THREE.BoxGeometry(0.5, 0.2, 0.5), STONE, [0, 0.1, e * 1.3]);
        }
        put(L, new THREE.BoxGeometry(0.18, 0.18, 2.9), 0x8a5a2a, [0, 2.8, 0]);
        put(L, new THREE.BoxGeometry(0.22, 0.06, 3.0), GOLD, [0, 2.92, 0]);
        put(L, cyl(0.02, 0.02, 0.3, 6), 0x3a3634, [0, 2.6, 0]);
      }),
      mat,
    ),
  );
  const beam = new THREE.Group();
  beam.position.y = 2.45;
  root.add(beam);
  beam.add(
    new THREE.Mesh(
      g((L) => {
        put(L, cyl(0.045, 0.045, 2.2, 8), BRONZE, [0, 0, 0], [PI / 2, 0, 0]);
        put(L, sph(0.09, 10, 8), GOLD, [0, 0, 0]);
        put(L, cone(0.05, 0.3, 6), GOLD, [0, 0.18, 0]);
        for (const e of [-1, 1]) put(L, sph(0.05, 8, 6), BRONZE, [0, 0, e * 1.1]);
      }),
      mat,
    ),
  );
  const pans: THREE.Group[] = [];
  for (const e of [-1, 1]) {
    const p = new THREE.Group();
    root.add(p);
    p.add(
      new THREE.Mesh(
        g((L) => {
          for (let k = 0; k < 3; k++) {
            const a = (k / 3) * TAU;
            put(
              L,
              cyl(0.008, 0.008, 1.05, 3),
              0xd8c088,
              [Math.cos(a) * 0.2, -0.52, Math.sin(a) * 0.2],
              [Math.sin(a) * 0.19, 0, -Math.cos(a) * 0.19],
            );
          }
          put(L, cyl(0.42, 0.34, 0.08, 18), BRONZE, [0, -1.06, 0]);
          if (e < 0) {
            // muatan: karung gandum / guci minyak / bal wol
            if (load === 0) put(L, sph(0.3, 10, 8), SACK, [0, -0.82, 0], [0, 0, 0], [1, 0.8, 1]);
            else put(L, cyl(0.2, 0.14, 0.5, 10), CLAY, [0, -0.77, 0]);
          } else
            for (let k = 0; k < 3; k++)
              put(
                L,
                sph(0.1 + k * 0.03, 8, 6),
                0x4a4a52,
                [(k - 1) * 0.2, -0.95, 0],
                [0, 0, 0],
                [1, 0.7, 1.4],
              );
        }),
        mat,
      ),
    );
    pans.push(p);
  }
  return {
    root,
    update(time: number, ph: number) {
      const a = Math.sin(time * 0.9 + ph) * 0.09 * (0.6 + 0.4 * Math.sin(time * 0.23 + ph * 2));
      beam.rotation.x = a;
      pans.forEach((p, i) => {
        const e = i ? 1 : -1;
        p.position.set(0, 2.45 - e * 1.1 * Math.sin(a), e * 1.1 * Math.cos(a));
      });
    },
  };
}
export function customsStaff(F: W.Facility) {
  const day: StaffSpec[] = [],
    always: StaffSpec[] = [];
  const P = W.CUSTOMS_PLAT,
    py = CY + P.h;
  const add = (
    o: StaffSpec[],
    u: number,
    t: number,
    y: number,
    du: number,
    dt: number,
    k: StaffSpec["kind"],
    sit: boolean,
    a: StaffSpec["act"],
  ) => facStaff(F, o, u, t, y, du, dt, k, sit, a);
  // juru tulis duduk di meja catat pajak, menulis di tablet
  for (let k = 0; k < 4; k++)
    add(
      day,
      -7.6,
      14.2 + k * 3.3,
      y0 - 0.04,
      -1,
      0,
      k === 2 ? "treasurer" : "scribe",
      true,
      k % 2 ? "count" : "write",
    );
  // pedagang mengantre di depan meja (menghadap juru tulis)
  for (const [t, k, a] of [
    [14.6, "citizen", "gesture"],
    [17.9, "citizenF", "listen"],
    [21.2, "citizen", "point"],
    [24.0, "porter", "carry"],
  ] as const)
    add(day, -11.2, t, y0, 1, 0, k, false, a);
  // penimbang & pengawas di panggung timbang
  for (const [u, t] of W.CUSTOMS_SCALES) {
    add(day, u - 0.9, t + 0.2, py, 1, 0, "steward", false, "point");
  }
  add(day, P.u0 + 0.8, 7.6, py, 0, -1, "clerk", false, "write");
  add(day, 0.9, 1.9, py, -1, 0, "official", false, "count");
  // kuli memanggul karung dari panggung timbang menuju gerbang dermaga
  add(day, -1.0, 13.5, y0, 0, 1, "porter", false, "carry");
  add(day, 1.2, 18.4, y0, 0, 1, "porter", false, "carry");
  add(day, -12.6, -15.6, y0, 0, 1, "porter", false, "carry");
  add(day, -10.4, -22, y0, -1, 0, "citizen", false, "gesture");
  add(day, 3.2, -18.8, y0, 1, 0, "scribe", false, "read");
  // REVISI v80: kuli menunggu kereta di tepi peron (sisi −t) + pemeriksa muatan & juru hitung di samping petak bongkar
  add(day, -2.8, P.t0 + 0.45, py, 0, -1, "porter", false, "carry");
  add(day, 0.4, P.t0 + 0.45, py, 0, -1, "porter", false, "point");
  add(day, -1.2, W.CUSTOMS_CART.stopT - 2.3, y0, 0, 1, "official", false, "write");
  add(day, 2.4, W.CUSTOMS_CART.stopT - 2.3, y0, -0.4, 1, "clerk", false, "count");
  // pengawal: gerbang depan (luar) & gerbang dermaga (dalam)
  for (const sd of [-1, 1]) add(always, -16.6, sd * 7.2, y0, -1, 0, "guard", false, "spear");
  // REVISI v80: 2 pengawal gerbang belakang (di dalam, mengapit lajur kereta)
  {
    const RG = W.CUSTOMS_REAR_GATE;
    add(always, 13.6, RG.t + RG.w + 1.4, y0, 0, -1, "guard", false, "spear");
    add(always, 13.6, RG.t - RG.w - 1.0, y0, 0, 1, "guard", false, "spear");
  }
  add(always, 5.6, 28.4, y0, -1, 0, "guard", false, "spear");
  return { day, always };
}

// =========================================================================================== TAMAN KURMA & SUMUR
function buildPalm(C: Ctx, L: THREE.BufferGeometry[]) {
  const { B, F } = C;
  const HW = W.PALM_HW,
    e = F.id === "palmLeft" ? -1 : 1,
    seed = F.id === "palmLeft" ? 311 : 733;
  // rumput & jalan batu silang (gerbang depan → sumur ← bukaan samping ke koridor Gerbang Ishtar)
  B.box(W.yardU(F), 0, CY + 0.005, W.yardW(F), 0.03, W.yardD(F), 0x6f9446);
  B.pbox("pave", 0, 0, CY + 0.0225, 3.6, 0.045, 30.2, 0xe8dcc0);
  B.pbox("pave", 0, 0, CY + 0.0226, HW * 2, 0.045, 3.6, 0xe8dcc0);
  B.geo(
    new THREE.CircleGeometry(4.2, 36).rotateX(-PI / 2),
    W.PALM_WELL.u,
    W.PALM_WELL.t,
    CY + 0.047,
    0xe0d2b4,
  );
  B.geo(
    new THREE.RingGeometry(4.2, 4.45, 36).rotateX(-PI / 2),
    W.PALM_WELL.u,
    W.PALM_WELL.t,
    CY + 0.049,
    LAPIS,
  );
  // saluran air (rill) sumur → kolam belakang
  B.box(5.1, 0, CY + 0.05, 0.5, 0.012, 4.6, WATER);
  for (const sd of [-1, 1]) B.box(5.1, sd * 0.32, CY + 0.07, 0.12, 0.05, 4.6, 0xd8ccb0);
  approach(C, 0, 10);
  fence(C, "pwall", "ppost", "hedge");
  // gapura tanaman (lengkung teralis bunga) di gerbang depan & bukaan samping
  {
    const posts = solid(F, "ppost");
    const front = posts.filter((b) => b.u < -14),
      side = posts.filter((b) => b.u > -14);
    const arch = (p0: W.FacSolid, p1: W.FacSolid, face: [number, number], name: string) => {
      const um = (p0.u + p1.u) / 2,
        tm = (p0.t + p1.t) / 2,
        R = Math.hypot(p1.u - p0.u, p1.t - p0.t) / 2,
        alongT = Math.abs(p1.t - p0.t) > Math.abs(p1.u - p0.u);
      const g = new THREE.TorusGeometry(R, 0.12, 6, 24, PI);
      if (!alongT) g.rotateY(PI / 2);
      B.geo(g, um, tm, CY + p0.h + 0.2, 0x6a4a2a);
      for (let k = 1; k < 30; k++) {
        const a = (k / 30) * PI,
          c = Math.cos(a) * R,
          yy = CY + p0.h + 0.2 + Math.sin(a) * R;
        const pu = alongT ? um : um + c,
          pt = alongT ? tm + c : tm;
        B.geo(flat(sph(0.24, 7, 5), 0.85), pu, pt, yy, k % 2 ? HEDGE2 : HEDGE);
        if (k % 3 === 1)
          B.geo(
            sph(0.09, 5, 4),
            pu + face[0] * 0.25,
            pt + face[1] * 0.25,
            yy - 0.05,
            k % 4 === 1 ? 0xe8507a : 0xf0e070,
          );
      }
      const y = CY + p0.h + 0.2 + R * 0.62;
      if (face[0] < 0)
        facSign(
          F,
          C.extra,
          um - 0.3,
          tm,
          y,
          Math.min(5.4, R * 1.3),
          0.95,
          name,
          "teduh · air sumur · istirahat",
          ["#3a7a3a", "#1a3a1a"],
        );
      else
        sideSign(
          C,
          um + face[0] * 0.3,
          tm + face[1] * 0.3,
          y,
          Math.min(5.4, R * 1.3),
          0.95,
          name,
          "selamat datang di Uruk",
          ["#3a7a3a", "#1a3a1a"],
          face,
        );
    };
    if (front.length === 2) arch(front[0]!, front[1]!, [-1, 0], "TAMAN KURMA URUK");
    if (side.length === 2) arch(side[0]!, side[1]!, [0, e], "TAMAN KURMA & SUMUR");
  }
  // ---- SUMUR UMUM berkatrol beratap
  {
    const S = W.PALM_WELL;
    wellShaft(B, S.u, S.t, S.r, S.h, 0xd8ccb0, 0xe8dcc4);
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * TAU;
      B.box(
        S.u + Math.cos(a) * (S.r + 0.06),
        S.t + Math.sin(a) * (S.r + 0.06),
        CY + 0.5,
        0.5,
        0.04,
        0.04,
        LAPIS,
        0,
        0,
      );
    }
    for (const sd of [-1, 1])
      B.geo(cyl(0.09, 0.11, 2.6, 8), S.u, S.t + sd * 1.45, CY + S.h + 1.3 - 0.2, CEDAR);
    B.geo(cyl(0.06, 0.06, 3.0, 8), S.u, S.t, CY + S.h + 2.3, WOOD, 0, PI / 2);
    B.geo(cyl(0.22, 0.22, 0.1, 14), S.u, S.t, CY + S.h + 2.3, WOOD2, 0, PI / 2);
    B.geo(cyl(0.012, 0.012, 1.6, 4), S.u, S.t + 0.05, CY + S.h + 1.5, 0xd8c088);
    B.geo(cyl(0.16, 0.12, 0.28, 10), S.u, S.t + 0.05, CY + S.h + 0.65, WOOD);
    // atap kecil pelana di atas katrol
    for (const sd of [-1, 1])
      B.box(S.u + sd * 0.55, S.t, CY + S.h + 2.75, 3.4, 0.08, 1.25, 0xb0303a, sd * 0.5);
    B.box(S.u, S.t, CY + S.h + 3.06, 3.5, 0.1, 0.12, GOLD);
    // ember & kendi di bibir sumur, palung minum di sisi
    B.geo(cyl(0.16, 0.12, 0.28, 10), S.u - 1.2, S.t + 1.0, CY + S.h + 0.14, WOOD);
    for (let k = 0; k < 3; k++)
      B.geo(cyl(0.15, 0.1, 0.42, 10), S.u + 2.4, S.t - 1.0 + k * 0.4, CY + 0.21, CLAY);
  }
  for (const b of solid(F, "basin")) {
    for (const [ou, ot, w, d] of [
      [b.u - b.hu + 0.12, b.t, b.ht * 2, 0.24],
      [b.u + b.hu - 0.12, b.t, b.ht * 2, 0.24],
      [b.u, b.t - b.ht + 0.12, 0.24, b.hu * 2],
      [b.u, b.t + b.ht - 0.12, 0.24, b.hu * 2],
    ] as const)
      B.pbox("lime", ou, ot, CY + b.h / 2, w, b.h, d, 0xe8dcc4);
    B.box(b.u, b.t, CY + b.h - 0.12, b.ht * 2 - 0.4, 0.03, b.hu * 2 - 0.4, WATER);
    B.geo(cyl(0.12, 0.16, 0.7, 10), b.u, b.t, CY + 0.35, 0xe8dcc4);
    B.geo(cyl(0.34, 0.12, 0.14, 14), b.u, b.t, CY + 0.76, 0xe8dcc4);
    B.geo(cone(0.08, 0.4, 6), b.u, b.t, CY + 1.02, 0xcfe8f4);
    for (let k = 0; k < 4; k++)
      B.geo(
        cyl(0.2, 0.2, 0.012, 8),
        b.u + Math.cos(k * 1.7) * 0.7,
        b.t + Math.sin(k * 1.7) * 0.7,
        CY + b.h - 0.1,
        0x3a7a3a,
      );
  }
  // ---- POHON KURMA (batang berbatu penahan) & semak berbunga
  W.PALM_TREES.forEach(([u, t], i) => {
    B.geo(new THREE.TorusGeometry(0.62, 0.12, 5, 14).rotateX(PI / 2), u, t, CY + 0.06, 0xb8a888);
    B.geo(cyl(0.6, 0.6, 0.02, 14), u, t, CY + 0.04, 0x6a4a2a);
    palmAt(C, L, u, t, 7.4 + ((i * 7) % 5) * 0.55, seed + i * 13);
  });
  for (let k = 0; k < 22; k++) {
    const u = -13.5 + ((k * 5.3) % 27),
      t = (k % 2 ? 1 : -1) * (23.6 + (k % 3) * 0.6);
    B.geo(flat(sph(0.45, 7, 5), 0.7), u, t, CY + 0.2, k % 3 ? 0x4a7a32 : 0x3a6a2a);
    B.geo(sph(0.08, 5, 4), u, t + 0.2, CY + 0.48, k % 2 ? 0xe8507a : 0xf0c040);
  }
  // ---- PAVILIUN TEDUH & BANGKU BERBANTAL
  for (const [gu, gt] of W.PALM_GAZEBOS) {
    for (const du of [-2.2, 2.2])
      for (const dt of [-2.4, 2.4])
        B.geo(cyl(0.1, 0.13, 3.4, 8), gu + du, gt + dt, CY + 1.7, CEDAR);
    const roof = cone(3.9, 1.6, 4);
    roof.rotateY(PI / 4);
    roof.scale(1, 1, 0.92);
    B.geo(roof, gu, gt, CY + 4.2, 0xb0303a);
    B.geo(
      new THREE.TorusGeometry(3.25, 0.06, 4, 4).rotateX(PI / 2).rotateY(PI / 4),
      gu,
      gt,
      CY + 3.42,
      GOLD,
    );
    B.geo(sph(0.18, 10, 8), gu, gt, CY + 5.05, GOLD);
    for (const dt of [-2.4, 2.4]) B.pbox("cedar", gu, gt + dt, CY + 3.35, 0.2, 0.18, 4.7, 0x8a5a2a);
    for (const du of [-2.2, 2.2]) B.pbox("cedar", gu + du, gt, CY + 3.35, 5.1, 0.18, 0.2, 0x8a5a2a);
    B.geo(cyl(0.012, 0.012, 0.6, 4), gu, gt, CY + 3.1, 0x3a2a1a);
    B.geo(cyl(0.13, 0.16, 0.3, 8), gu, gt, CY + 2.66, BRONZE);
  }
  for (const b of solid(F, "bench")) {
    B.pbox("lime", b.u, b.t, CY + 0.2, b.ht * 2 - 0.1, 0.4, b.hu * 2, 0xe0d4b8);
    B.box(
      b.u,
      b.t,
      CY + b.h - 0.03,
      b.ht * 2,
      0.08,
      b.hu * 2,
      Math.round(b.u + b.t) & 1 ? 0x9a2a3a : 0x2a5aa0,
    );
  }
}
export function palmStaff(F: W.Facility) {
  const always: StaffSpec[] = [];
  const add = (
    u: number,
    t: number,
    y: number,
    du: number,
    dt: number,
    k: StaffSpec["kind"],
    sit: boolean,
    a: StaffSpec["act"],
    prop?: StaffSpec["prop"],
  ) => {
    facStaff(F, always, u, t, y, du, dt, k, sit, a);
    if (prop) always[always.length - 1]!.prop = prop;
  };
  // pelancong beristirahat di bangku paviliun & bangku jalan
  W.PALM_GAZEBOS.forEach(([gu, gt], i) => {
    add(gu - 0.4, gt - 1.4, y0 - 0.04, 0, 1, i ? "citizenF" : "citizen", true, "drink", "cup");
    add(gu + 0.6, gt + 1.4, y0 - 0.04, 0, -1, i ? "citizen" : "drinkerF", true, "gesture");
    add(gu - 0.7, gt + 1.4, y0 - 0.04, 0, -1, "elder", true, "listen");
  });
  for (const sd of [-1, 1]) {
    add(
      -9.0,
      sd * 3.3,
      y0 - 0.04,
      0,
      -sd,
      sd > 0 ? "citizen" : "citizenF",
      true,
      sd > 0 ? "drink" : "listen",
      sd > 0 ? "cup" : undefined,
    );
    add(4.4, sd * 3.6, y0 - 0.04, 0, -sd, sd > 0 ? "drinker" : "citizen", true, "gesture");
  }
  // menimba & mengambil air di sumur, pembagi air untuk pelancong
  add(-2.4, 0.6, y0, 1, -0.2, "porter", false, "pump");
  add(0.6, -2.5, y0, -0.2, 1, "citizenF", false, "carry");
  add(1.6, 2.6, y0, -0.5, -1, "steward", false, "gesture", "cup");
  add(-5.0, -1.2, y0, 1, 0.3, "citizen", false, "listen");
  return { always };
}

// =========================================================================================== PASAR TERBUKA
const FAB = [0x9a2a22, 0x2456b8, 0xd8a840, 0x6a2a7a, 0x2a7a5a, 0xc85a2a];
/** jenis lapak bergiliran: 0 kain & tenun · 1 rempah · 2 gerabah · 3 buah & kurma · 4 permadani · 5 perhiasan logam */
function buildBazaar(C: Ctx) {
  const { B, F } = C;
  const HW = W.BAZAAR_HW;
  B.box(W.yardU(F), 0, CY + 0.005, W.yardW(F), 0.03, W.yardD(F), 0xc2a478);
  // lorong berpaving: muka pasar, lorong tengah, lorong belakang, alun-alun air mancur
  B.pbox("pave", -12.6, 0, CY + 0.0225, HW * 2, 0.045, 5.4, 0xe0d0b0);
  B.pbox("pave", -2.75, 0, CY + 0.0225, HW * 2, 0.045, 6.6, 0xe0d0b0);
  B.pbox("pave", 6.4, 0, CY + 0.0225, HW * 2, 0.045, 3.8, 0xd8c8a8);
  B.pbox("pave", 0, 0, CY + 0.0226, 17, 0.045, 30, 0xe8dcc0);
  approach(C, 0, 14);
  // gapura kain penyambut + papan nama
  {
    const P = F.solids.filter((b) => b.kind === "bpole" && b.u < -14 && Math.abs(b.t) < 10);
    for (const b of P) {
      B.geo(cyl(0.22, 0.28, b.h, 10), b.u, b.t, CY + b.h / 2, CEDAR);
      B.geo(new THREE.TorusGeometry(0.26, 0.05, 5, 12).rotateX(PI / 2), b.u, b.t, CY + 1.2, GOLD);
      B.geo(sph(0.24, 10, 8), b.u, b.t, CY + b.h + 0.2, GOLD);
      B.box(b.u - 0.3, b.t, CY + 2.6, 0.9, 2.4, 0.03, b.t > 0 ? 0xb0303a : 0x2456b8);
    }
    if (P.length === 2) {
      B.pbox("cedar", P[0]!.u, 0, CY + 4.2, 11, 0.32, 0.5, CEDAR);
      for (let k = 0; k < 10; k++)
        B.box(P[0]!.u - 0.1, -4.5 + k, CY + 3.85, 0.9, 0.5, 0.03, FAB[k % 6]!, 0, 0);
      facSign(
        F,
        C.extra,
        P[0]!.u - 0.32,
        0,
        CY + 5.0,
        6.4,
        1.15,
        "PASAR TERBUKA URUK",
        "bazar · tenda pedagang kafilah",
        ["#c8782a", "#6a3a10"],
      );
    }
    for (const b of F.solids.filter(
      (q) => q.kind === "bpole" && !(q.u < -14 && Math.abs(q.t) < 10),
    )) {
      B.geo(cyl(0.16, 0.22, b.h, 8), b.u, b.t, CY + b.h / 2, CEDAR);
      B.box(
        b.u,
        b.t + (b.t > 0 ? -0.7 : 0.7),
        CY + b.h - 0.5,
        1.2,
        0.8,
        0.03,
        FAB[Math.round(b.u + b.t) & 3]!,
        0,
        0,
      );
    }
  }
  // ---- 12 LAPAK beratap kain
  let si = 0;
  for (const uR of W.BAZAAR_ROWS)
    for (const tC of W.BAZAAR_COLS) {
      const k = si % 6,
        c1 = FAB[si % 6]!,
        c2 = 0xf0e4c8;
      si++;
      for (const du of [-2.0, 1.8])
        for (const dt of [-2.1, 2.1])
          B.geo(
            cyl(0.08, 0.1, du < 0 ? 2.9 : 3.3, 8),
            uR + du,
            tC + dt,
            CY + (du < 0 ? 1.45 : 1.65),
            CEDAR,
          );
      canopy(B, uR - 2.3, uR + 2.0, tC - 2.35, tC + 2.35, CY + 2.9, CY + 3.35, c1, c2, 0.94);
      // meja lapak (kain terjuntai di muka) & rak belakang
      B.pbox("cedar", uR - 1.4, tC, CY + 0.9, 3.9, 0.1, 0.95, 0x9a6a3a);
      B.box(uR - 1.4, tC, CY + 0.45, 3.8, 0.85, 0.75, WOOD2);
      B.box(uR - 1.83, tC, CY + 0.6, 3.82, 0.62, 0.03, c1);
      for (let a = -1.7; a <= 1.7; a += 0.34)
        B.box(uR - 1.85, tC + a, CY + 0.26, 0.12, 0.1, 0.03, GOLD);
      B.box(uR + 1.5, tC, CY + 0.9, 3.4, 1.8, 0.4, WOOD);
      for (const hy of [0.6, 1.2, 1.75]) B.box(uR + 1.3, tC, CY + hy, 3.4, 0.05, 0.4, 0x9a6a3a);
      // dinding kain samping & belakang
      for (const sd of [-1, 1]) B.box(uR, tC + sd * 2.12, CY + 2.0, 0.03, 1.6, 3.4, c2);
      B.box(uR + 1.82, tC, CY + 2.55, 4.1, 0.65, 0.03, c1);
      const T = uR - 1.4,
        y = CY + 0.95;
      if (k === 0) {
        for (let j = 0; j < 6; j++)
          for (let h = 0; h < 3; h++)
            B.box(T, tC - 1.5 + j * 0.6, y + 0.05 + h * 0.08, 0.5, 0.08, 0.6, FAB[(j + h) % 6]!);
        for (let j = 0; j < 5; j++)
          B.box(uR + 1.6, tC - 1.6 + j * 0.8, CY + 1.4, 0.6, 1.3, 0.03, FAB[(j + 2) % 6]!);
      } else if (k === 1) {
        const SP = [0xd85a1a, 0xe8c030, 0x8a2a1a, 0x5a8a3a, 0xc8a050, 0x6a2a1a];
        for (let j = 0; j < 6; j++) {
          B.geo(cyl(0.26, 0.2, 0.12, 12), T, tC - 1.5 + j * 0.6, y + 0.06, 0xb88648);
          B.geo(cone(0.22, 0.3, 12), T, tC - 1.5 + j * 0.6, y + 0.27, SP[j]!);
        }
        for (let j = 0; j < 4; j++)
          B.geo(flat(sph(0.3, 8, 6), 0.9), uR - 2.6, tC - 1.4 + j * 0.95, CY + 0.28, SACK);
      } else if (k === 2) {
        for (let j = 0; j < 5; j++)
          B.geo(
            cyl(0.16, 0.11, 0.36, 10),
            T,
            tC - 1.4 + j * 0.7,
            y + 0.18,
            j % 2 ? CLAY : 0xc88a5a,
          );
        for (const hy of [0.65, 1.25])
          for (let j = 0; j < 5; j++)
            B.geo(
              sph(0.16, 9, 7),
              uR + 1.3,
              tC - 1.4 + j * 0.7,
              CY + hy + 0.16,
              j % 2 ? 0xb87a4a : 0x9a5a32,
            );
        for (let j = 0; j < 3; j++)
          B.geo(cyl(0.3, 0.2, 0.9, 12), uR - 2.6, tC - 1.2 + j * 1.2, CY + 0.45, CLAY);
      } else if (k === 3) {
        const FR = [0x5a2a1a, 0xd83a2a, 0xe8c040, 0x6a8a2a];
        for (let j = 0; j < 4; j++) {
          B.geo(cyl(0.32, 0.24, 0.22, 12), T, tC - 1.35 + j * 0.9, y + 0.11, 0x9a7440);
          for (let q = 0; q < 6; q++)
            B.geo(
              sph(0.08, 6, 4),
              T + Math.cos(q) * 0.16,
              tC - 1.35 + j * 0.9 + Math.sin(q) * 0.16,
              y + 0.26,
              FR[j]!,
            );
        }
        for (let j = 0; j < 3; j++)
          B.geo(flat(sph(0.26, 9, 7), 0.8), uR - 2.6, tC - 1 + j * 1.0, CY + 0.2, 0x7a9a3a);
      } else if (k === 4) {
        // gulungan permadani berbaring di meja (sumbu sepanjang u)
        for (let j = 0; j < 4; j++)
          B.geo(
            cyl(0.16, 0.16, 0.9, 10),
            T,
            tC - 1.2 + j * 0.8,
            y + 0.16,
            FAB[(j + 1) % 6]!,
            PI / 2,
            0,
          );
        B.box(uR + 1.7, tC, CY + 1.5, 3.2, 2.0, 0.03, 0x8a1a22);
        B.box(uR + 1.68, tC, CY + 1.5, 2.6, 1.5, 0.03, 0xd8a838);
        B.box(uR + 1.66, tC, CY + 1.5, 2.0, 1.0, 0.03, 0x1a3a7a);
        B.box(uR - 2.7, tC, CY + 0.03, 3.2, 0.04, 2.0, 0x8a1a22);
      } else {
        for (let j = 0; j < 5; j++)
          B.geo(cyl(0.2, 0.2, 0.02, 14), T, tC - 1.4 + j * 0.7, y + 0.03, j % 2 ? GOLD : BRONZE);
        for (let j = 0; j < 4; j++)
          B.geo(
            new THREE.TorusGeometry(0.08, 0.02, 5, 10),
            T + 0.25,
            tC - 1.2 + j * 0.8,
            y + 0.1,
            GOLD,
          );
        for (let j = 0; j < 4; j++) {
          B.geo(cyl(0.012, 0.012, 0.5, 4), uR + 1.2, tC - 1.2 + j * 0.8, CY + 2.45, 0x3a2a1a);
          B.geo(cyl(0.1, 0.14, 0.24, 8), uR + 1.2, tC - 1.2 + j * 0.8, CY + 2.1, BRONZE);
        }
      }
    }
  // ---- 4 TENDA BESAR PEDAGANG KAFILAH
  W.BAZAAR_TENTS.forEach((tC, i) => {
    const u = 11.5;
    for (const du of [-2.9, 2.9])
      for (const dt of [-3.1, 3.1]) B.geo(cyl(0.1, 0.13, 3.2, 8), u + du, tC + dt, CY + 1.6, CEDAR);
    B.geo(cyl(0.12, 0.14, 4.6, 8), u, tC, CY + 2.3, CEDAR);
    const roof = cone(4.6, 1.6, 4);
    roof.rotateY(PI / 4);
    roof.scale(0.95, 1, 1.02);
    B.geo(roof, u, tC, CY + 4.0, i % 2 ? 0xe8dcc0 : 0x2456b8);
    // dinding kain berpanel & tepi berumbai
    for (const dt of [-3.12, 3.12])
      B.box(u + 0.6, tC + dt, CY + 2.0, 0.03, 2.4, 4.6, i % 2 ? 0x2456b8 : 0xb0303a);
    B.box(u + 2.92, tC, CY + 2.0, 6.3, 2.4, 0.03, i % 2 ? 0xb0303a : 0xd8a838);
    for (let t = -3.1; t <= 3.1; t += 0.4)
      B.box(u - 2.92, tC + t, CY + 3.08, 0.05, 0.24, 0.03, GOLD);
    // permadani, bantal, peti & gulungan
    B.box(u, tC, CY + 0.035, 4.6, 0.03, 4.6, 0x8a1a22);
    B.box(u, tC, CY + 0.04, 3.8, 0.03, 3.8, 0xd8a838);
    B.box(u, tC, CY + 0.045, 3.0, 0.03, 3.0, 0x1a3a7a);
    for (const dt of [-2.2, 2.2])
      B.geo(flat(sph(0.36, 9, 6), 0.45), u + 1.6, tC + dt, CY + 0.18, FAB[(i + 2) % 6]!);
    for (let k = 0; k < 3; k++)
      B.box(u + 2.2, tC - 1.6 + k * 1.6, CY + 0.38, 0.9, 0.7, 0.6, k % 2 ? 0x6a4426 : 0x8a5a30);
    for (let k = 0; k < 3; k++)
      B.geo(
        cyl(0.18, 0.18, 1.6, 10),
        u - 1.6,
        tC - 1.2 + k * 1.2,
        CY + 0.2,
        FAB[(k + i) % 6]!,
        Math.PI / 2,
        0,
      );
    B.geo(cyl(0.12, 0.16, 0.3, 8), u, tC, CY + 3.3, BRONZE);
  });
  // ---- AIR MANCUR alun-alun
  {
    const Fo = W.BAZAAR_FOUNT;
    B.pgeo("lime", cyl(Fo.r, Fo.r + 0.08, Fo.h, 8), Fo.u, Fo.t, CY + Fo.h / 2, 0xe8dcc4);
    B.geo(cyl(Fo.r - 0.2, Fo.r - 0.2, 0.02, 8), Fo.u, Fo.t, CY + Fo.h - 0.1, WATER);
    B.pgeo("glaze", cyl(0.3, 0.38, 1.4, 12), Fo.u, Fo.t, CY + 0.7, LAPIS);
    B.geo(cyl(0.8, 0.3, 0.25, 16), Fo.u, Fo.t, CY + 1.5, 0xe8dcc4);
    B.geo(cyl(0.7, 0.7, 0.02, 16), Fo.u, Fo.t, CY + 1.6, WATER);
    B.geo(cone(0.1, 0.55, 8), Fo.u, Fo.t, CY + 1.9, 0xcfe8f4);
    B.geo(sph(0.16, 10, 8), Fo.u, Fo.t, CY + 1.72, GOLD);
  }
  // untaian lentera di atas lorong tengah
  for (const tC of [-27.5, -16.5, 16.5, 27.5])
    lanternString(B, -5.6, tC, 0.2, tC, CY + 3.6, 6, 0.4);
  lanternString(B, -2.75, -38, -2.75, -9, CY + 3.9, 12, 0.6);
  lanternString(B, -2.75, 9, -2.75, 38, CY + 3.9, 12, 0.6);
}
export function bazaarStaff(F: W.Facility) {
  const day: StaffSpec[] = [];
  const add = (
    u: number,
    t: number,
    du: number,
    dt: number,
    k: StaffSpec["kind"],
    sit: boolean,
    a: StaffSpec["act"],
    prop?: StaffSpec["prop"],
  ) => {
    facStaff(F, day, u, t, sit ? y0 - 0.04 : y0, du, dt, k, sit, a);
    if (prop) day[day.length - 1]!.prop = prop;
  };
  let i = 0;
  for (const uR of W.BAZAAR_ROWS)
    for (const tC of W.BAZAAR_COLS) {
      // pedagang di balik meja lapak (menghadap lorong)
      add(
        uR - 0.3,
        tC + (i % 2 ? 0.5 : -0.5),
        -1,
        0,
        i % 3 === 1 ? "citizenF" : "citizen",
        false,
        i % 2 ? "gesture" : "point",
      );
      // pembeli di depan lapak (tidak semua lapak)
      if (i % 3 !== 2)
        add(
          uR - 2.9,
          tC + (i % 2 ? -0.6 : 0.7),
          1,
          0,
          i % 2 ? "drinkerF" : "citizen",
          false,
          i % 4 === 0 ? "listen" : "gesture",
        );
      i++;
    }
  // pedagang kafilah duduk bersila di tenda besar
  W.BAZAAR_TENTS.forEach((tC, k) => {
    add(12.9, tC - 1.2, -1, 0.3, k % 2 ? "elder" : "chief", true, "gesture");
    add(10.0, tC + 1.0, 1, -0.3, "citizen", false, "listen");
  });
  // kuli & pengunjung di alun-alun air mancur
  add(-6.2, -4.6, 1, 0.4, "porter", false, "carry");
  add(-5.8, 5.4, 0.2, -1, "citizenF", false, "carry");
  add(-0.2, 3.2, -1, -0.4, "citizen", false, "drink", "cup");
  add(-12.2, -24, 1, 0, "drinker", false, "listen");
  add(-12.2, 18, 1, 0, "citizenF", false, "gesture");
  return { day };
}

// =========================================================================================== REVISI v80: PEJALAN KAKI
/** warga yang berjalan bolak-balik di lorong aman tiap fasilitas (lintasan diuji: lantai rata, tak menembus benda,
 *  tak menabrak staf diam, tak memotong jalur kereta) */
export function facilityWalkers(F: W.Facility): WalkerSpec[] {
  const o: WalkerSpec[] = [];
  const P = (u: number, t: number) => W.toWorld(...W.facPoint(F, u, t));
  const add = (
    pts: [number, number][],
    kind: WalkerSpec["kind"],
    act: WalkerSpec["act"],
    seed: number,
    speed = 0.85,
  ) =>
    o.push({
      pts: pts.map(([u, t]) => P(u, t)),
      y: y0,
      kind,
      act,
      seed,
      speed,
      pause: 4 + (seed % 3),
    });
  if (F.id === "customs") {
    // pedagang dari gerbang depan ke antrean meja pajak, kuli dari gerbang dermaga, pengawas halaman belakang
    add(
      [
        [-12.2, 0.6],
        [-12.2, 6],
        [-12.0, 11],
      ],
      "citizen",
      "gesture",
      11,
    );
    add(
      [
        [2.4, 11],
        [2.4, 19],
        [2.4, 27],
      ],
      "citizen",
      "carry",
      23,
      0.7,
    );
    add(
      [
        [7.5, 3],
        [13, 3],
      ],
      "official",
      "read",
      37,
      0.55,
    );
  } else if (F.id === "palmLeft" || F.id === "palmRight") {
    const e = F.id === "palmLeft" ? 0 : 50;
    add(
      [
        [-12, 6],
        [0, 6],
        [12, 6],
      ],
      "citizenF",
      "carry",
      41 + e,
    );
    add(
      [
        [12, -6],
        [0, -6],
        [-12, -6],
      ],
      "citizen",
      "listen",
      53 + e,
      0.75,
    );
    add(
      [
        [-12, 13.5],
        [12, 13.5],
      ],
      "elder",
      "gesture",
      61 + e,
      0.6,
    );
    add(
      [
        [12, -13.5],
        [-12, -13.5],
      ],
      "citizenF",
      "listen",
      71 + e,
      0.8,
    );
  } else if (F.id === "bazaar") {
    add(
      [
        [-12, 16.5],
        [0, 16.5],
        [12, 16.5],
      ],
      "citizenF",
      "carry",
      83,
    );
    add(
      [
        [12, -16.5],
        [0, -16.5],
        [-12, -16.5],
      ],
      "citizen",
      "gesture",
      97,
      0.75,
    );
    add(
      [
        [12, 7.5],
        [-12, 7.5],
      ],
      "citizenF",
      "listen",
      113,
      0.8,
    );
    add(
      [
        [-12, -3],
        [12, -3],
      ],
      "steward",
      "point",
      127,
      0.65,
    );
  }
  // REVISI v81 (NPC FASILITAS KURANG AKTIF): tiap fasilitas mendapat pejalan tambahan di LINTASAN BEBAS yang dicari
  //  otomatis (tak menabrak benda padat / hiasan lahan perluasan) → halaman depan, lorong & lahan belakang ramai bergerak.
  const want: Partial<Record<W.FacilityId, number>> = {
    tavern: 3,
    granary: 3,
    crafts: 3,
    hospital: 3,
    bazaar: 2,
  };
  const n = want[F.id] ?? 0;
  if (n) {
    const KINDS: [WalkerSpec["kind"], WalkerSpec["act"]][] = [
      ["citizen", "carry"],
      ["citizenF", "listen"],
      ["elder", "gesture"],
      ["citizenF", "carry"],
      ["citizen", "gesture"],
      ["steward", "point"],
    ];
    autoLanes(F, n).forEach((ln, i) => {
      const [k, a] = KINDS[(i + F.id.length) % KINDS.length]!;
      add(ln, k, a, 300 + i * 17 + F.id.length * 7, 0.6 + ((i * 7) % 5) * 0.06);
    });
  }
  return o;
}
/** cari lintasan lurus bebas hambatan ≥ 8 m di halaman fasilitas (sejajar u maupun t), saling berjauhan */
export function autoLanes(F: W.Facility, n: number): [number, number][][] {
  const ann = W.annexLayout(F).filter((q) => q.h > 0.25);
  const clear = (u: number, t: number) => {
    if (u < -14.4 || u > F.ub - 1.2 || Math.abs(t) > F.hwx - 1.2) return false;
    for (const b of F.solids) if (Math.abs(u - b.u) < b.hu + 0.75 && Math.abs(t - b.t) < b.ht + 0.75) return false;
    for (const q of ann) if (Math.abs(u - q.u) < q.hu + 0.5 && Math.abs(t - q.t) < q.ht + 0.5) return false;
    return true;
  };
  type Ln = { a: [number, number]; b: [number, number]; len: number; c: [number, number] };
  const cand: Ln[] = [];
  const scan = (fixed: number, alongT: boolean, lo: number, hi: number) => {
    let s0: number | null = null;
    for (let x = lo; x <= hi + 0.001; x += 0.5) {
      const ok = x <= hi && (alongT ? clear(fixed, x) : clear(x, fixed));
      if (ok && s0 === null) s0 = x;
      if (!ok && s0 !== null) {
        const e = x - 0.5;
        if (e - s0 >= 8) {
          const a: [number, number] = alongT ? [fixed, s0 + 0.3] : [s0 + 0.3, fixed],
            b: [number, number] = alongT ? [fixed, e - 0.3] : [e - 0.3, fixed];
          cand.push({ a, b, len: e - s0, c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] });
        }
        s0 = null;
      }
    }
  };
  for (let u = -14; u <= F.ub - 1.5; u += 1.5) scan(u, true, -F.hwx + 1.2, F.hwx - 1.2);
  for (let t = -F.hwx + 1.5; t <= F.hwx - 1.5; t += 1.5) scan(t, false, -14.4, F.ub - 1.2);
  cand.sort((p, q) => Math.min(q.len, 22) - Math.min(p.len, 22) || p.c[0] - q.c[0] || p.c[1] - q.c[1]);
  const out: Ln[] = [];
  for (const c of cand) {
    if (out.length >= n) break;
    if (out.some((o) => Math.hypot(o.c[0] - c.c[0], o.c[1] - c.c[1]) < 9)) continue;
    out.push(c);
  }
  return out.map((l) => {
    // lintasan dibatasi maks 22 m supaya pejalan tak menyeberang seluruh kompleks
    const L = Math.hypot(l.b[0] - l.a[0], l.b[1] - l.a[1]),
      f = Math.min(1, 22 / L);
    const cx = l.c[0],
      ct = l.c[1];
    return [
      [cx + (l.a[0] - cx) * f, ct + (l.a[1] - ct) * f],
      [cx + (l.b[0] - cx) * f, ct + (l.b[1] - ct) * f],
    ];
  });
}

// =========================================================================================== RAKIT SEMUA
export function buildFacilitiesV79(
  group: THREE.Group,
  anim: ((t: number) => void)[],
  L: THREE.BufferGeometry[],
  LB: THREE.BufferGeometry[],
  kit: PBRKit,
  fires: V3[],
  extra: THREE.Object3D[],
) {
  const fac = (id: W.FacilityId) => W.facilities().find((F) => F.id === id);
  const T = fac("tavern"),
    X = fac("customs"),
    PL = fac("palmLeft"),
    PR = fac("palmRight"),
    BZ = fac("bazaar");
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const crews: {
    g: StaffGroup;
    x: number;
    z: number;
    day: boolean;
    far: number;
    face: THREE.Object3D | undefined;
  }[] = [];
  const crew = (F: W.Facility, specs: StaffSpec[], name: string, day: boolean) => {
    if (!specs.length) return;
    const s = buildStaff(specs, mat);
    s.group.name = name;
    group.add(s.group);
    const [x, z] = W.toWorld(...W.facPoint(F, 0, 0));
    crews.push({ g: s, x, z, day, far: -1, face: s.group.getObjectByName("npc-face") });
  };
  // REVISI v80: pejalan kaki (siang) per fasilitas
  const walkers: { w: ReturnType<typeof buildWalkers>; x: number; z: number }[] = [];
  const walk = (F: W.Facility) => {
    const list = facilityWalkers(F);
    if (!list.length) return;
    const w = buildWalkers(list, mat, `uruk-${F.id}-walkers`);
    group.add(w.group);
    const [x, z] = W.toWorld(...W.facPoint(F, 0, 0));
    walkers.push({ w, x, z });
  };
  for (const F of [X, PL, PR, BZ, T, fac("granary"), fac("crafts"), fac("hospital")]) if (F) walk(F);
  if (T) {
    buildTavern(ctx(T, L, LB, kit, fires, extra), L);
    crew(T, tavernStaff(T).always, "uruk-tavern-staff", false);
    // REVISI v83: pelayan yang melayani Firman saat makan di kedai
    const dine = buildTavernDineFx(mat);
    group.add(dine.group);
    anim.push((t) => dine.update(t));
  }
  if (X) {
    buildCustoms(ctx(X, L, LB, kit, fires, extra));
    const S = customsStaff(X);
    crew(X, S.day, "uruk-customs-staff-day", true);
    crew(X, S.always, "uruk-customs-staff-always", false);
  }
  for (const P of [PL, PR]) {
    if (!P) continue;
    buildPalm(ctx(P, L, LB, kit, fires, extra), L);
    crew(P, palmStaff(P).always, `uruk-${P.id}-staff`, false);
  }
  if (BZ) {
    buildBazaar(ctx(BZ, L, LB, kit, fires, extra));
    crew(BZ, bazaarStaff(BZ).day, "uruk-bazaar-staff-day", true);
  }
  const NEAR2 = 160 * 160,
    FAST2 = 45 * 45;
  const inCity = () => civicView.hour >= 0 && civicView.home === 0 && civicView.me[0] < W.POCKET_X0;
  anim.push((t) => {
    const hr = civicView.hour,
      me = civicView.me;
    const on = inCity();
    const dayOn = hr >= 6 && hr < 19;
    for (const c of crews) {
      const d2 = (c.x - me[0]) ** 2 + (c.z - me[1]) ** 2;
      c.g.group.visible = on && d2 < NEAR2 && (!c.day || dayOn);
      if (!c.g.group.visible) continue;
      // REVISI v80 (KELANCARAN): wajah (decal transparan) disembunyikan di jarak > 75 m — hanya beberapa piksel;
      //  lengan tidak dianimasikan di jarak > 110 m (gerak tak terlihat) → beban CPU/GPU turun tanpa beda tampilan
      if (c.face) c.face.visible = d2 < 75 * 75;
      if (d2 > 110 * 110 && c.far >= 0) continue;
      if (d2 > FAST2 && t - c.far < 0.1) continue;
      c.far = t;
      c.g.update(t);
    }
    for (const w of walkers) {
      const d2 = (w.x - me[0]) ** 2 + (w.z - me[1]) ** 2;
      w.w.group.visible = on && dayOn && d2 < 130 * 130;
      if (w.w.group.visible) w.w.update(t, me);
    }
  });
  // ---- PENARI di rotunda kedai
  if (T) {
    const S = W.TAVERN_STAGE;
    const dm = new THREE.MeshLambertMaterial({ vertexColors: true });
    const rigs: { rig: DancerRig; ph: number }[] = [];
    const holder = new THREE.Group();
    holder.name = "uruk-tavern-dancers";
    (
      [
        [-0.2, -2.3],
        [-0.9, 0],
        [-0.2, 2.3],
      ] as const
    ).forEach(([du, tt], i) => {
      const rig = dancerRig(DANCER_STYLES[i]!, dm);
      const h = new THREE.Group();
      const [x, z] = W.toWorld(...W.facPoint(T, S.u + du, S.t + tt));
      h.position.set(x, CY + S.h, z);
      h.rotation.y = facYaw(T, -1, -tt * 0.08);
      h.add(rig.root);
      holder.add(h);
      rigs.push({ rig, ph: i === 1 ? 0.35 : 0 });
    });
    group.add(holder);
    const [tx, tz] = W.toWorld(...W.facPoint(T, S.u, S.t));
    let last = -1;
    anim.push((t) => {
      const me = civicView.me;
      const d2 = (tx - me[0]) ** 2 + (tz - me[1]) ** 2;
      holder.visible = inCity() && d2 < 130 * 130;
      if (!holder.visible) return;
      if (t - last < (d2 < FAST2 ? 1 / 40 : 0.1)) return;
      last = t;
      for (const r of rigs) r.rig.update(t, r.ph);
    });
  }
  // ---- TIMBANGAN BALOK bea cukai (bergoyang pelan, hanya dekat)
  if (X) {
    const scales = W.CUSTOMS_SCALES.map(([u, t], i) => {
      const r = scaleRig(X, u, t, mat, i);
      group.add(r.root);
      return r;
    });
    const [sx, sz] = W.toWorld(...W.facPoint(X, 0, 2));
    let last = -1;
    anim.push((t) => {
      const me = civicView.me;
      const d2 = (sx - me[0]) ** 2 + (sz - me[1]) ** 2;
      const vis = inCity() && d2 < 90 * 90;
      for (const s of scales) s.root.visible = vis;
      if (!vis || t - last < (d2 < FAST2 ? 1 / 30 : 0.2)) return;
      last = t;
      scales.forEach((s, i) => s.update(t, i * 1.9));
    });
  }
}