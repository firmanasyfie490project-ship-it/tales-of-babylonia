// REVISI v71 — BALAI PEMERINTAHAN ISTANA URUK (interior HD 2 lantai, kantong terpisah x ≈ 1500 seperti rumah pribadi)
//  LANTAI 1 · BALAI PENGADILAN & PERPUSTAKAAN NEGARA
//    tengah: MEJA BUNDAR BERSUSUN (3 tingkat amfiteater) untuk musyawarah Dewan Tetua & sidang penghakiman, lantai mozaik
//    di lubang tengah berbintang Ishtar emas · belakang: panggung hakim 3 undakan, meja penghakiman lazuardi-emas, 3 kursi
//    tinggi hakim & STELE HUKUM basal berukir · kiri: perpustakaan — rak tinggi tablet tanah liat & gulungan rapi, 2 deret
//    rak berdiri, 3 meja baca · kanan: juru tulis pengadilan (4 meja tulis, peti arsip) + TANGGA AGUNG naik ke lantai 2.
//  LANTAI 2 · ADMINISTRASI NEGARA & PERBENDAHARAAN
//    kiri: rak arsip, 6 meja juru tulis, panggung & meja Kepala Administrasi Negara, MEJA PETA WILAYAH Sumeria, papan sensus
//    kanan: rak buku besar, 4 meja hitung bertimbangan perunggu (cincin perak, batangan emas, token gandum), meja Bendahara
//    Agung, BRANKAS berjeruji perunggu penuh emas & perak, peti & karung pajak.
//  Dinding bata bertekstur PBR + dado batu kapur, pita bata glasir lazuardi, FRIEZE RELIEF berukir, pilaster berkepala emas,
//  jendela tinggi bercahaya, plafon balok cedar dengan panel lazuardi berbintang emas, lampu gantung perunggu menyala.
//  Semua geometri digabung per material (±12 draw call per lantai) & hanya lantai yang dimasuki pemain yang tampil.
import * as THREE from "three";
import { cone, cyl, glowSprite, sph, type V3 } from "./builders";
import { addFire, merge, put, rng } from "./oasisKit";
import * as W from "../urukWorld";
import { PBRKit, type PK } from "./urukPBR";
import { mosaicTexture, tapestryTexture } from "./urukTextures";
import { civicView } from "../urukCivic";
import { lightsOn } from "../urukSchedule";
import { buildStaff, type StaffSpec } from "./urukGovStaff";

const PI = Math.PI,
  TAU = PI * 2;
type L = THREE.BufferGeometry[];
const Y = W.GOV_Y;

/** pembangun satu ruang: koordinat ruang (u, v, y) → dunia (REVISI v74: diekspor untuk ruang dalam rumah sakit) */
export class Room {
  K: PBRKit;
  Ld: L = [];
  ROT: V3;
  constructor(
    public G: W.GovRoom,
    detail: number,
  ) {
    this.K = new PBRKit(detail);
    this.ROT = [0, W.govYaw(0, 1), 0];
  }
  P(u: number, v: number, y: number): V3 {
    const [x, z] = W.govWorld(this.G, u, v);
    return [x, y, z];
  }
  yaw(du: number, dv: number): V3 {
    return [0, W.govYaw(du, dv), 0];
  }
  /** kotak PBR: lebar wu (sumbu u), tinggi h dari y0, dalam dv (sumbu v) */
  box(k: PK, u: number, v: number, y0: number, wu: number, h: number, dv: number, tint = 0xffffff) {
    this.K.add(k, new THREE.BoxGeometry(wu, h, dv), tint, this.P(u, v, y0 + h / 2), this.ROT);
  }
  geo(
    k: PK,
    g: THREE.BufferGeometry,
    tint: number,
    u: number,
    v: number,
    y: number,
    r?: V3,
    s: V3 | number = 1,
  ) {
    this.K.add(k, g, tint, this.P(u, v, y), r ?? this.ROT, s);
  }
  /** detail berwarna (Lambert, warna per titik) */
  lbox(c: number, u: number, v: number, y0: number, wu: number, h: number, dv: number) {
    put(this.Ld, new THREE.BoxGeometry(wu, h, dv), c, this.P(u, v, y0 + h / 2), this.ROT);
  }
  lgeo(
    c: number,
    g: THREE.BufferGeometry,
    u: number,
    v: number,
    y: number,
    r?: V3,
    s: V3 | number = 1,
  ) {
    put(this.Ld, g, c, this.P(u, v, y), r ?? this.ROT, s);
  }
  /** kotak berputar yaw (arah hadap du,dv) */
  ybox(
    k: PK,
    u: number,
    v: number,
    y0: number,
    w: number,
    h: number,
    d: number,
    du: number,
    dv: number,
    tint = 0xffffff,
  ) {
    this.K.add(k, new THREE.BoxGeometry(w, h, d), tint, this.P(u, v, y0 + h / 2), this.yaw(du, dv));
  }
  /** tiang lazuardi bergalur, alas perunggu, kepala emas berdaun */
  column(u: number, v: number, y0: number, h: number, rad: number, shaft: PK = "lapis") {
    const sh = h - 2.6;
    const g = new THREE.CylinderGeometry(rad, rad * 1.06, sh, 24, 1, true);
    const p = g.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        z = p.getZ(i),
        a = Math.atan2(z, x),
        k = 1 - 0.07 * Math.pow(Math.abs(Math.sin(10 * a)), 0.7);
      p.setXYZ(i, x * k, p.getY(i), z * k);
    }
    g.deleteAttribute("normal");
    this.box("sand", u, v, y0, rad * 3.4, 0.45, rad * 3.4);
    this.geo("bronze", cyl(rad * 1.45, rad * 1.6, 0.4, 24), 0xffffff, u, v, y0 + 0.65);
    this.geo("gold", new THREE.TorusGeometry(rad * 1.2, 0.08, 6, 28), 0xffffff, u, v, y0 + 0.88, [
      PI / 2,
      0,
      0,
    ]);
    this.geo(shaft, g, 0xffffff, u, v, y0 + 0.85 + sh / 2);
    for (const f of [0.33, 0.66])
      this.geo(
        "gold",
        new THREE.TorusGeometry(rad * 1.0, 0.06, 6, 28),
        0xffffff,
        u,
        v,
        y0 + 0.85 + sh * f,
        [PI / 2, 0, 0],
      );
    const yc = y0 + 0.85 + sh;
    this.geo("gold", cyl(rad * 1.75, rad * 1.02, 0.8, 24), 0xffffff, u, v, yc + 0.4);
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * TAU,
        [x, y, z] = this.P(u, v, yc + 0.45);
      this.K.add(
        "gold",
        new THREE.BoxGeometry(0.14, 0.7, 0.06),
        0xffe0a0,
        [x + Math.cos(a) * rad * 1.45, y, z + Math.sin(a) * rad * 1.45],
        [0.35 * Math.sin(a), -a, -0.35 * Math.cos(a)],
      );
    }
    this.box("glaze", u, v, yc + 0.8, rad * 3.6, 0.4, rad * 3.6);
    this.box("sand", u, v, yc + 1.2, rad * 3.9, Math.max(0.2, y0 + h - yc - 1.2), rad * 3.9);
  }
}

/** balik arah muka geometri (untuk dinding tegak cincin yang menghadap ke dalam) */
function flip(geo: THREE.BufferGeometry) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (!g.getAttribute("normal")) g.computeVertexNormals();
  for (const name of Object.keys(g.attributes)) {
    const a = g.getAttribute(name) as THREE.BufferAttribute,
      n = a.itemSize,
      arr = a.array as Float32Array;
    for (let i = 0; i < a.count; i += 3)
      for (let c = 0; c < n; c++) {
        const t = arr[(i + 1) * n + c]!;
        arr[(i + 1) * n + c] = arr[(i + 2) * n + c]!;
        arr[(i + 2) * n + c] = t;
      }
  }
  const N = g.getAttribute("normal") as THREE.BufferAttribute;
  for (let i = 0; i < N.array.length; i++)
    (N.array as Float32Array)[i] = -(N.array as Float32Array)[i]!;
  return g;
}

/** tekstur PETA WILAYAH Sumeria (dua sungai, kota-kota, kanal) — kanvas sekali lukis */
let _mapTx: THREE.Texture | null | undefined;
function mapTexture() {
  if (_mapTx !== undefined) return _mapTx;
  if (typeof document === "undefined") return (_mapTx = null);
  const S = 1024,
    c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  if (!g) return (_mapTx = null);
  const rnd = rng(77);
  g.fillStyle = "#d8bc8a";
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 2400; i++) {
    g.fillStyle = `rgba(${120 + rnd() * 60},${90 + rnd() * 40},${50 + rnd() * 30},${0.05 + rnd() * 0.08})`;
    g.fillRect(rnd() * S, rnd() * S, 2 + rnd() * 14, 2 + rnd() * 14);
  }
  // dataran hijau sepanjang sungai
  const river = (pts: number[][], w: number) => {
    g.lineCap = "round";
    g.lineJoin = "round";
    g.strokeStyle = "rgba(96,140,70,0.45)";
    g.lineWidth = w * 6;
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x! * S, y! * S) : g.moveTo(x! * S, y! * S)));
    g.stroke();
    g.strokeStyle = "#2a64a8";
    g.lineWidth = w;
    g.stroke();
    g.strokeStyle = "rgba(220,240,255,0.5)";
    g.lineWidth = w * 0.3;
    g.stroke();
  };
  river(
    [
      [0.62, 0.02],
      [0.6, 0.2],
      [0.66, 0.38],
      [0.7, 0.55],
      [0.76, 0.72],
      [0.82, 0.86],
      [0.9, 0.98],
    ],
    12,
  ); // Tigris
  river(
    [
      [0.18, 0.02],
      [0.24, 0.2],
      [0.32, 0.36],
      [0.4, 0.52],
      [0.52, 0.66],
      [0.66, 0.8],
      [0.84, 0.9],
      [0.9, 0.98],
    ],
    14,
  ); // Efrat
  g.strokeStyle = "#3a74b8";
  g.lineWidth = 3;
  for (const [a, b] of [
    [
      [0.36, 0.44],
      [0.66, 0.46],
    ],
    [
      [0.45, 0.58],
      [0.72, 0.62],
    ],
    [
      [0.55, 0.69],
      [0.52, 0.82],
    ],
  ]) {
    g.beginPath();
    g.moveTo(a![0]! * S, a![1]! * S);
    g.lineTo(b![0]! * S, b![1]! * S);
    g.stroke();
  }
  // teluk
  g.fillStyle = "#2a5a98";
  g.beginPath();
  g.ellipse(0.98 * S, 1.02 * S, 0.22 * S, 0.12 * S, -0.3, 0, TAU);
  g.fill();
  const city = (x: number, y: number, name: string, big: boolean) => {
    g.fillStyle = big ? "#c89a28" : "#7a4a24";
    g.strokeStyle = "#3a2210";
    g.lineWidth = 3;
    g.beginPath();
    g.arc(x * S, y * S, big ? 20 : 11, 0, TAU);
    g.fill();
    g.stroke();
    if (big) {
      g.fillStyle = "#f6d870";
      g.beginPath();
      g.arc(x * S, y * S, 9, 0, TAU);
      g.fill();
    }
    g.fillStyle = "#3a2210";
    g.font = `bold ${big ? 40 : 28}px serif`;
    g.fillText(name, x * S + (big ? 26 : 16), y * S + 10);
  };
  city(0.66, 0.74, "URUK", true);
  city(0.36, 0.3, "Kish", false);
  city(0.46, 0.46, "Nippur", false);
  city(0.58, 0.62, "Lagash", false);
  city(0.74, 0.84, "Ur", false);
  city(0.8, 0.92, "Eridu", false);
  city(0.6, 0.14, "Assur", false);
  // bingkai & mata angin
  g.strokeStyle = "#6a3e1a";
  g.lineWidth = 18;
  g.strokeRect(9, 9, S - 18, S - 18);
  g.strokeStyle = "#c89a28";
  g.lineWidth = 5;
  g.strokeRect(26, 26, S - 52, S - 52);
  g.fillStyle = "#6a3e1a";
  g.beginPath();
  g.moveTo(S * 0.12, S * 0.08);
  g.lineTo(S * 0.135, S * 0.16);
  g.lineTo(S * 0.105, S * 0.16);
  g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return (_mapTx = t);
}

// ---------------------------------------------------------------------------------------------- CANGKANG RUANG
function shell(
  R: Room,
  root: THREE.Group,
  palette: { wall: number; plaster: number; floorTint: number },
  stairHole?: W.HomeBox,
  /** REVISI v74: tapak rak dinding — pilaster (berpita lazuardi) di belakang rak dilewati */
  skip: W.HomeBox[] = [],
) {
  const { G } = R,
    hu = G.hu,
    hv = G.hv,
    h = G.h;
  // LANTAI paving bertekstur (lubang tangga lantai 2 dikosongkan)
  if (stairHole) {
    R.box(
      "pave",
      (-hu + stairHole.u0) / 2,
      0,
      Y - 0.4,
      stairHole.u0 + hu,
      0.4,
      hv * 2,
      palette.floorTint,
    );
    R.box(
      "pave",
      (stairHole.u0 + hu) / 2,
      (stairHole.v1 + hv) / 2,
      Y - 0.4,
      hu - stairHole.u0,
      0.4,
      hv - stairHole.v1,
      palette.floorTint,
    );
  } else R.box("pave", 0, 0, Y - 0.4, hu * 2, 0.4, hv * 2, palette.floorTint);
  // DINDING: bata PBR, dado batu kapur, pita lazuardi, plester atas, frieze relief, kornis emas
  const walls: [number, number, number, number, number, number][] = [
    // u, v, lebar, tebal(arah normal), normal du, dv
    [0, -hv - 0.3, hu * 2 + 1.2, 0.6, 0, 1],
    [0, hv + 0.3, hu * 2 + 1.2, 0.6, 0, -1],
    [-hu - 0.3, 0, hv * 2, 0.6, 1, 0],
    [hu + 0.3, 0, hv * 2, 0.6, -1, 0],
  ];
  for (const [u, v, w, t, du, dv] of walls) {
    const alongU = du === 0;
    const bx = (
      k: PK,
      off: number,
      y0: number,
      hh: number,
      depth: number,
      tint = 0xffffff,
      ww = w,
    ) =>
      alongU
        ? R.box(k, u, v + dv * off, y0, ww, hh, depth, tint)
        : R.box(k, u + du * off, v, y0, depth, hh, ww, tint);
    bx("brick", 0, Y - 0.4, h + 0.8, t, palette.wall);
    bx("lime", 0.32, Y, 1.25, 0.08, 0xfff4e2, w - 0.02);
    bx("gold", 0.37, Y + 1.25, 0.06, 0.06, 0xffffff, w - 0.04);
    bx("glaze", 0.34, Y + 1.31, 0.42, 0.06, 0xffffff, w - 0.04);
    bx("gold", 0.37, Y + 1.73, 0.06, 0.06, 0xffffff, w - 0.04);
    // REVISI v73: pita relief selalu DI BAWAH jendela tinggi (lantai 2 setinggi 9 m dulu menumpuk relief & jendela → kedip)
    const relTop = Math.min(Y + 7.2, Y + h - 3.35),
      relH = 2.2,
      relY = relTop - relH;
    bx("lime", 0.32, relY - 0.42, 0.12, 0.1, 0xfff4e2, w - 0.04);
    bx("sand", 0.33, Y + h - 1.1, 0.25, 0.14, 0xfff0d8, w - 0.04);
    bx("gold", 0.4, Y + h - 0.85, 0.1, 0.12, 0xffffff, w - 0.06);
    bx("glaze", 0.36, Y + h - 0.75, 0.45, 0.08, 0xffffff, w - 0.06);
    // FRIEZE RELIEF berukir (pita 2,2 m) di antara pilaster
    const nSeg = Math.max(2, Math.round(w / 6));
    for (let i = 0; i < nSeg; i++) {
      const c = -w / 2 + ((i + 0.5) * w) / nSeg,
        pw = w / nSeg - 1.3;
      const pu = alongU ? u + c : u + du * 0.31,
        pv = alongU ? v + dv * 0.31 : v + c;
      R.geo(
        i % 2 ? "reliefB" : "relief",
        new THREE.PlaneGeometry(pw, relH),
        0xffffff,
        pu,
        pv,
        relY + relH / 2,
        R.yaw(du, dv),
      );
      // bingkai emas relief
      for (const yy of [relY - 0.06, relY + relH]) {
        if (alongU) R.box("gold", pu, pv + dv * 0.02, yy, pw + 0.12, 0.06, 0.05);
        else R.box("gold", pu + du * 0.02, pv, yy, 0.05, 0.06, pw + 0.12);
      }
    }
    // pilaster bata berkepala emas
    const nP = nSeg + 1;
    for (let i = 0; i < nP; i++) {
      const c = -w / 2 + (i * w) / nSeg;
      if (Math.abs(c) > w / 2 - 0.3) continue;
      // REVISI v72: dinding PINTU (v = +hv) tanpa pilaster di depan daun pintu (dulu pilaster tengah menutupi pintu)
      if (alongU && dv === -1 && Math.abs(c) < 4.2) continue;
      const pu = alongU ? u + c : u + du * 0.55,
        pv = alongU ? v + dv * 0.55 : v + c;
      // REVISI v74 (GLITCH TEMBOK BIRU DI RAK): dulu pilaster bata + balok lazuardi 0,96 m menembus badan rak dinding
      //  (muka balok lazuardi berimpit dengan papan punggung rak → berkedip biru). Pilaster di belakang rak dilewati.
      if (
        skip.some(
          (b) =>
            pu + 0.55 > b.u0 - 0.1 &&
            pu - 0.55 < b.u1 + 0.1 &&
            pv + 0.55 > b.v0 - 0.1 &&
            pv - 0.55 < b.v1 + 0.1,
        )
      )
        continue;
      R.box("brick", pu, pv, Y, 0.9, h - 1.1, 0.9, palette.wall);
      R.box("gold", pu, pv, Y + h - 1.6, 1.05, 0.22, 1.05);
      R.box("lapis", pu, pv, Y + 1.25, 0.96, 0.5, 0.96);
    }
  }
  // PLESTER atas (antara pita lazuardi & frieze) = lapisan kapur hangat
  // JENDELA TINGGI (berkas siang): panel bercahaya + kisi cedar di dinding kiri/kanan
  const glow = new THREE.MeshBasicMaterial({
    color: 0xfff0c8,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    fog: false,
  });
  const winGeo: L = [];
  // REVISI v73: jendela di TENGAH tiap ruas antar-pilaster (dulu jendela tengah tertembus pilaster), kaca 4 cm dari dinding
  const nWin = Math.max(2, Math.round((hv * 2) / 6));
  for (const su of [-1, 1])
    for (let i = 0; i < nWin; i++) {
      const v = -hv + ((i + 0.5) * hv * 2) / nWin,
        u = su * (hu - 0.04);
      const pl = new THREE.PlaneGeometry(1.8, 1.4);
      const [x, y, z] = R.P(u, v, Y + h - 2.25);
      pl.applyMatrix4(new THREE.Matrix4().makeRotationY(W.govYaw(-su, 0)));
      pl.translate(x, y, z);
      winGeo.push(pl);
      for (let b = -2; b <= 2; b++)
        R.lbox(0x5a3a1e, u - su * 0.05, v + b * 0.42, Y + h - 2.95, 0.06, 1.4, 0.07);
      R.lbox(0x5a3a1e, u - su * 0.05, v, Y + h - 2.3, 0.06, 0.07, 1.9);
      R.box("lime", u - su * 0.08, v, Y + h - 3.07, 0.16, 0.12, 2.2);
      // kusen cedar keliling jendela
      for (const e of [-1, 1])
        R.lbox(0x6a4428, u - su * 0.06, v + e * 0.96, Y + h - 2.97, 0.1, 1.48, 0.12);
      R.lbox(0x6a4428, u - su * 0.06, v, Y + h - 1.55, 0.1, 0.1, 2.04);
    }
  const win = new THREE.Mesh(mergePlain(winGeo), glow);
  win.name = "gov-windows";
  root.add(win);
  // PLAFON: lempeng cedar, balok melintang, panel lazuardi berbintang emas
  R.box("cedar", 0, 0, Y + h, hu * 2 + 1.2, 0.5, hv * 2 + 1.2, 0x8a6040);
  const nb = Math.round((hv * 2) / 3.2);
  for (let i = 0; i <= nb; i++) {
    const v = -hv + (i * hv * 2) / nb;
    R.box("cedar", 0, v, Y + h - 0.55, hu * 2, 0.55, 0.42, 0x9a6a44);
    R.box("gold", 0, v, Y + h - 0.6, hu * 2, 0.05, 0.44);
    if (i < nb) {
      const vm = v + hv / nb;
      R.box("glaze", 0, vm, Y + h - 0.08, hu * 2 - 4, 0.06, (hv * 2) / nb - 0.9);
      for (let s = -5; s <= 5; s++)
        R.geo("gold", sph(0.09, 6, 4), 0xffffff, s * 4 + (i % 2) * 2, vm, Y + h - 0.14);
    }
  }
  for (const su of [-1, 1])
    R.box("cedar", su * (hu - 6), 0, Y + h - 0.7, 0.5, 0.7, hv * 2, 0x7a5232);
  void root;
}

function mergePlain(list: L) {
  const flat = list.map((g) => (g.index ? g.toNonIndexed() : g));
  let n = 0;
  for (const g of flat) n += g.getAttribute("position").count;
  const P = new Float32Array(n * 3);
  let o = 0;
  for (const g of flat) {
    P.set(g.getAttribute("position").array as Float32Array, o * 3);
    o += g.getAttribute("position").count;
  }
  const m = new THREE.BufferGeometry();
  m.setAttribute("position", new THREE.BufferAttribute(P, 3));
  m.computeBoundingSphere();
  return m;
}

/** lampu gantung perunggu berapi (rantai dari balok plafon) */
export function lamps(
  R: Room,
  root: THREE.Group,
  anim: ((t: number) => void)[],
  spots: [number, number][],
  hang = 3.0,
) {
  const y = Y + R.G.h - hang;
  for (const [u, v] of spots) {
    R.lgeo(0x6a4a2a, cyl(0.02, 0.02, hang - 0.6, 4), u, v, y + (hang - 0.6) / 2 + 0.3);
    R.geo(
      "bronze",
      new THREE.SphereGeometry(0.5, 16, 8, 0, TAU, PI / 2, PI / 2),
      0xffffff,
      u,
      v,
      y + 0.2,
    );
    R.geo("gold", new THREE.TorusGeometry(0.5, 0.04, 5, 22), 0xffffff, u, v, y + 0.2, [
      PI / 2,
      0,
      0,
    ]);
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * TAU;
      R.lgeo(
        0x6a4a2a,
        cyl(0.012, 0.012, 0.6, 3),
        u + Math.cos(a) * 0.25,
        v + Math.sin(a) * 0.25,
        y + 0.5,
        [Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4],
      );
    }
    const [x, yy, z] = R.P(u, v, y + 0.35);
    addFire(root, anim, x, yy, z, 0.55, true);
  }
}
/** anglo perunggu berkaki tiga di lantai */
function brazier(
  R: Room,
  root: THREE.Group,
  anim: ((t: number) => void)[],
  u: number,
  v: number,
  y = Y,
) {
  R.geo("bronze", cyl(0.5, 0.3, 0.5, 16), 0xffffff, u, v, y + 1.05);
  R.geo("gold", new THREE.TorusGeometry(0.5, 0.04, 5, 20), 0xffffff, u, v, y + 1.3, [PI / 2, 0, 0]);
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * TAU;
    R.geo(
      "bronze",
      cyl(0.04, 0.05, 0.9, 6),
      0xffffff,
      u + Math.cos(a) * 0.3,
      v + Math.sin(a) * 0.3,
      y + 0.42,
      [Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25],
    );
  }
  const [x, yy, z] = R.P(u, v, y + 1.45);
  addFire(root, anim, x, yy, z, 0.9, true);
}

/** rak tinggi bercat cedar berisi tablet tanah liat, gulungan, keranjang & guci kecil — rapi berderet */
function shelf(
  R: Room,
  u0: number,
  u1: number,
  v0: number,
  v1: number,
  h: number,
  rows: number,
  seed: number,
  faces: (-1 | 1)[],
) {
  const alongV = v1 - v0 > u1 - u0,
    cu = (u0 + u1) / 2,
    cv = (v0 + v1) / 2,
    len = alongV ? v1 - v0 : u1 - u0,
    dep = alongV ? u1 - u0 : v1 - v0;
  const rnd = rng(seed);
  // badan rak: sisi, papan, punggung
  const B = (
    k: PK,
    a: number,
    d: number,
    y0: number,
    wl: number,
    hh: number,
    wd: number,
    tint = 0xffffff,
  ) =>
    alongV
      ? R.box(k, cu + d, cv + a, y0, wd, hh, wl, tint)
      : R.box(k, cu + a, cv + d, y0, wl, hh, wd, tint);
  B("cedar", 0, 0, Y, len, 0.18, dep, 0x6a4428);
  B("cedar", 0, 0, Y + h - 0.12, len + 0.12, 0.14, dep + 0.1, 0x7a5232);
  B("gold", 0, 0, Y + h + 0.02, len + 0.14, 0.05, dep + 0.12);
  // REVISI v74: rak dinding (satu muka) → papan punggung menempel sisi dinding, 12 cm di depan pita dinding (dulu di
  //  tengah rak & berimpit dengan balok lazuardi pilaster → kedip biru). Rak dua muka tetap berpunggung di tengah.
  B("cedar", 0, faces.length === 1 ? -faces[0]! * (dep / 2 - 0.12) : 0, Y, len, h, 0.06, 0x5a3a20);
  const bays = Math.max(1, Math.round(len / 1.5));
  for (let i = 0; i <= bays; i++)
    B("cedar", -len / 2 + (i * len) / bays, 0, Y, 0.08, h, dep, 0x6a4428);
  for (let r = 1; r < rows; r++)
    B("cedar", 0, 0, Y + (r * h) / rows - 0.03, len, 0.06, dep, 0x7a5232);
  // isi rak (tiap sisi muka)
  for (const fs of faces) {
    const d0 = fs * (dep / 2 - 0.22);
    for (let r = 0; r < rows; r++) {
      const yb = Y + (r * h) / rows + (r === 0 ? 0.18 : 0.03),
        hh = h / rows - 0.12;
      for (let i = 0; i < bays; i++) {
        let a = -len / 2 + (i * len) / bays + 0.12;
        const aEnd = -len / 2 + ((i + 1) * len) / bays - 0.1;
        const kind = Math.floor(rnd() * 4);
        while (a < aEnd - 0.15) {
          if (kind === 0 || kind === 1) {
            // deret tablet tanah liat berdiri (satu blok = 3–5 tablet; celah gelap tipis antar blok)
            const tw = 0.2 + rnd() * 0.14,
              th = Math.min(hh - 0.05, 0.28 + rnd() * 0.12);
            const col = [0xc89a6a, 0xb8865a, 0xd4a878, 0xa87a4e][Math.floor(rnd() * 4)]!;
            if (alongV) R.lbox(col, cu + d0, cv + a + tw / 2, yb, 0.26, th, tw);
            else R.lbox(col, cu + a + tw / 2, cv + d0, yb, tw, th, 0.26);
            a += tw + 0.03;
          } else if (kind === 2) {
            // gulungan kulit bertumpuk (diikat pita)
            const L2 = 0.4;
            for (let s = 0; s < 3 && a + 0.13 < aEnd; s++) {
              const col = [0xe6d4a8, 0xd8c08a, 0xeedcb4][s]!;
              const p = alongV ? [cu + d0, cv + a + 0.065] : [cu + a + 0.065, cv + d0];
              const rr: V3 = alongV ? [0, 0, PI / 2] : [PI / 2, 0, 0];
              R.lgeo(
                col,
                cyl(0.06, 0.06, L2, 8),
                p[0]!,
                p[1]!,
                yb + 0.06,
                alongV ? R.yaw(0, 1) : rr,
              );
              R.lgeo(
                0x9a2a22,
                cyl(0.064, 0.064, 0.03, 8),
                p[0]!,
                p[1]!,
                yb + 0.06,
                alongV ? R.yaw(0, 1) : rr,
              );
              void rr;
              a += 0.14;
            }
          } else {
            // keranjang anyaman berisi tablet / guci segel kecil
            const isJar = rnd() > 0.5;
            const p = alongV ? [cu + d0, cv + a + 0.16] : [cu + a + 0.16, cv + d0];
            if (isJar) {
              R.lgeo(0xb8704a, sph(0.13, 10, 8), p[0]!, p[1]!, yb + 0.13, undefined, [1, 1.15, 1]);
              R.lgeo(0x2a56c8, cyl(0.06, 0.08, 0.06, 8), p[0]!, p[1]!, yb + 0.3);
            } else {
              R.lgeo(0xb89458, cyl(0.15, 0.13, 0.2, 10), p[0]!, p[1]!, yb + 0.1);
              R.lgeo(0xc89a6a, new THREE.BoxGeometry(0.16, 0.08, 0.2), p[0]!, p[1]!, yb + 0.22);
            }
            a += 0.34;
          }
        }
      }
    }
  }
}

/** meja cedar (kaki bubut, bibir emas) */
function desk(
  R: Room,
  u0: number,
  u1: number,
  v0: number,
  v1: number,
  top = 0.78,
  y = Y,
  front: "lapis" | "cedar" = "cedar",
) {
  const cu = (u0 + u1) / 2,
    cv = (v0 + v1) / 2,
    wu = u1 - u0,
    dv = v1 - v0;
  R.box("cedar", cu, cv, y + top - 0.08, wu, 0.08, dv, 0x8a5a36);
  R.box("gold", cu, cv, y + top - 0.1, wu + 0.04, 0.03, dv + 0.04);
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      R.geo(
        "cedar",
        cyl(0.05, 0.06, top - 0.1, 8),
        0x6a4428,
        cu + a * (wu / 2 - 0.12),
        cv + b * (dv / 2 - 0.12),
        y + (top - 0.1) / 2,
      );
  if (front === "lapis") R.box("glaze", cu, cv, y + 0.1, wu - 0.2, top - 0.25, dv - 0.2);
}
/** bangku/kursi cedar berbantal merah */
function stool(R: Room, u: number, v: number, y = Y, du = 0, dv = -1) {
  R.ybox("cedar", u, v, y, 0.5, 0.42, 0.44, du, dv, 0x7a4e2c);
  R.lgeo(0x9a2a22, new THREE.BoxGeometry(0.5, 0.06, 0.44), u, v, y + 0.45, R.yaw(du, dv));
}
/** alat tulis di atas meja: tablet basah, stylus buluh, lampu minyak */

/** REVISI v72 — GAPURA PINTU dalam ruang (dinding v = +hv): kusen batu kapur bertingkat, ambang & anak tangga, pita
 *  lazuardi beroset emas, mahkota bertangga (gaya Gerbang Ishtar), lekuk gelap di balik pintu, dua daun pintu cedar
 *  berlapis perunggu (panel, paku keling, gagang cincin emas) & karpet merah ke tengah ruang. Tak ada pilaster di depannya. */
function portal(R: Room, hv: number, w: number, h: number, rug: number) {
  const v = hv - 0.02;
  // lekuk gelap di balik daun pintu
  R.lbox(0x1a1008, 0, v + 0.01, Y, w + 0.2, h + 0.2, 0.04);
  // dua daun pintu
  for (const sd of [-1, 1]) {
    const cu = (sd * w) / 4;
    // daun cedar berpelitur (dulu lempeng perunggu berpatina hijau → tampak kotor/gelap dari dalam ruang)
    R.box("cedar", cu, v - 0.1, Y, w / 2 - 0.04, h, 0.14, 0x9a6438);
    R.box("cedar", cu, v - 0.18, Y + 0.12, w / 2 - 0.3, h - 0.24, 0.04, 0xb07a48);
    // sabuk perunggu-emas horizontal & bingkai panel
    for (const y of [0.35, h * 0.36, h * 0.66, h - 0.4])
      R.box("gold", cu, v - 0.21, Y + y, w / 2 - 0.2, 0.09, 0.04);
    for (const du of [-1, 1])
      R.box("gold", cu + du * (w / 4 - 0.2), v - 0.21, Y + 0.3, 0.08, h - 0.6, 0.04);
    // paku keling (3 kolom × 6 baris)
    for (let c = -1; c <= 1; c++)
      for (let r = 0; r < 6; r++)
        R.geo(
          "gold",
          sph(0.055, 8, 6),
          0xffffff,
          cu + c * (w / 4 - 0.55),
          v - 0.23,
          Y + 0.7 + r * ((h - 1.3) / 5),
        );
    // roset tengah & gagang cincin
    R.geo("gold", sph(0.16, 12, 8), 0xffffff, cu, v - 0.24, Y + h * 0.51, undefined, [1, 1, 0.4]);
    R.geo(
      "gold",
      new THREE.TorusGeometry(0.16, 0.03, 6, 18),
      0xffffff,
      cu - sd * (w / 4 - 0.5),
      v - 0.26,
      Y + h * 0.45,
    );
  }
  R.box("gold", 0, v - 0.2, Y + 0.1, 0.1, h - 0.2, 0.06);
  // kusen batu kapur bertingkat
  for (const sd of [-1, 1]) {
    R.box("lime", sd * (w / 2 + 0.35), v - 0.15, Y, 0.7, h + 0.5, 0.5, 0xfff4e2);
    R.box("lapis", sd * (w / 2 + 0.35), v - 0.42, Y + 1.25, 0.74, 0.5, 0.06);
    R.box("lime", sd * (w / 2 + 0.95), v - 0.08, Y, 0.5, h + 1.1, 0.3, 0xf0e2c8);
    R.box("gold", sd * (w / 2 + 0.35), v - 0.42, Y + h + 0.3, 0.8, 0.12, 0.08);
  }
  R.box("lime", 0, v - 0.15, Y + h, w + 1.4, 0.6, 0.5, 0xfff4e2);
  R.box("glaze", 0, v - 0.42, Y + h + 0.6, w + 2.4, 0.7, 0.1);
  for (let k = 0; k < 9; k++)
    R.geo(
      "gold",
      sph(0.1, 10, 6),
      0xffffff,
      -((w + 1.8) / 2) + (k * (w + 1.8)) / 8,
      v - 0.5,
      Y + h + 0.95,
      undefined,
      [1, 1, 0.4],
    );
  // mahkota bertangga
  for (let k = 0; k < 5; k++) {
    const cu = (k - 2) * ((w + 2) / 5);
    R.box("brick", cu, v - 0.2, Y + h + 1.3, 0.8, k === 2 ? 1.0 : 0.6, 0.4, 0xf2dcc6);
    R.box("gold", cu, v - 0.2, Y + h + (k === 2 ? 2.3 : 1.9), 0.86, 0.08, 0.44);
  }
  R.box("gold", 0, v - 0.42, Y + h + 1.3, w + 2.6, 0.08, 0.08);
  // ambang & anak tangga + karpet merah berpinggir emas
  R.box("lime", 0, v - 0.6, Y - 0.02, w + 1.2, 0.14, 1.1, 0xfff4e2);
  if (rug > 0) {
    R.lbox(0x8a1c1c, 0, v - 1.2 - rug / 2, Y, 2.6, 0.03, rug);
    for (const sd of [-1, 1]) R.lbox(0xe0b048, sd * 1.25, v - 1.2 - rug / 2, Y, 0.12, 0.05, rug);
  }
}

function deskTools(
  R: Room,
  root: THREE.Group,
  anim: ((t: number) => void)[],
  u: number,
  v: number,
  y: number,
  rnd: () => number,
  lamp = true,
) {
  R.lbox(0xb88a5e, u - 0.25, v, y, 0.22, 0.04, 0.3);
  R.lbox(0xc89a6a, u + 0.2, v - 0.05, y, 0.2, 0.05, 0.26);
  R.lgeo(0xd8c08a, cyl(0.008, 0.008, 0.24, 4), u + 0.02, v + 0.05, y + 0.02, [0, 0, PI / 2]);
  if (rnd() > 0.5)
    R.lgeo(0xe6d4a8, cyl(0.05, 0.05, 0.36, 8), u + 0.5, v - 0.1, y + 0.05, [0, 0, PI / 2]);
  if (lamp) {
    R.geo(
      "bronze",
      new THREE.SphereGeometry(0.08, 10, 6, 0, TAU, 0, PI / 2),
      0xffffff,
      u - 0.6,
      v - 0.1,
      y + 0.02,
      [PI, 0, 0],
    );
    const [x, yy, z] = R.P(u - 0.6, v - 0.1, y + 0.12);
    addFire(root, anim, x, yy, z, 0.14, false);
  }
}

// ================================================================================================ LANTAI 1
function buildFloor1(G: W.GovRoom, detail: number, anim: ((t: number) => void)[]) {
  const root = new THREE.Group();
  root.name = "uruk-gov-floor1";
  const R = new Room(G, detail);
  const rnd = rng(911);
  shell(R, root, { wall: 0xf2d8c0, plaster: 0xfff0dc, floorTint: 0xf4e6d0 }, undefined, [
    { u0: -24, u1: -22.6, v0: -18, v1: 18 },
    { u0: 22.6, u1: 24, v0: -4, v1: 18 },
  ]);
  const staff: StaffSpec[] = [];
  const S = (
    u: number,
    v: number,
    y: number,
    du: number,
    dv: number,
    kind: StaffSpec["kind"],
    sit: boolean,
    act: StaffSpec["act"],
  ) => {
    const [x, z] = W.govWorld(G, u, v);
    staff.push({ x, z, y, yaw: W.govYaw(du, dv), kind, sit, act, seed: staff.length * 3.7 + 1 });
  };
  // ---- TIANG LAZUARDI
  for (const [u, v] of W.GOV_COLS) R.column(u, v, Y, G.h, 0.42);
  // ---- PERMADANI MERAH dari pintu ke amfiteater & dari amfiteater ke panggung hakim
  const C = W.GOV_COUNCIL,
    rOut = C.steps[3]!;
  const carpet = (v0: number, v1: number, w: number) => {
    // REVISI v73: lapisan karpet bertingkat 2 cm (dulu selisih 5 mm → berkedip / "glitch")
    R.lbox(0xd8a838, 0, (v0 + v1) / 2, Y, w + 0.3, 0.02, v1 - v0);
    R.lbox(0x8a2a22, 0, (v0 + v1) / 2, Y, w, 0.04, v1 - v0 - 0.1);
    R.lbox(0x24407a, 0, (v0 + v1) / 2, Y, w * 0.3, 0.06, v1 - v0 - 0.2);
  };
  carpet(C.cv + rOut, G.hv - 1.2, 2.6);
  carpet(-14.2, C.cv - rOut, 2.6);
  // ---- MEJA BUNDAR BERSUSUN (amfiteater dewan & pengadilan)
  {
    const cu = C.cu,
      cv = C.cv;
    // lubang tengah: lantai mozaik + bintang Ishtar emas + batu sumpah
    const mt = mosaicTexture();
    if (mt) {
      const m = new THREE.Mesh(
        new THREE.CircleGeometry(C.pit, 64),
        new THREE.MeshLambertMaterial({
          map: mt,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2,
        }),
      );
      const [x, , z] = R.P(cu, cv, Y);
      m.position.set(x, Y + 0.012, z);
      m.rotation.x = -PI / 2;
      m.name = "gov-council-mosaic";
      root.add(m);
    }
    R.geo(
      "gold",
      new THREE.TorusGeometry(C.pit - 0.25, 0.05, 4, 96),
      0xffffff,
      cu,
      cv,
      Y + 0.02,
      [PI / 2, 0, 0],
      [1, 1, 0.4],
    );
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * TAU;
      R.geo(
        "gold",
        new THREE.BoxGeometry(0.16, 0.03, 2.2),
        0xffffff,
        cu + Math.sin(a) * 1.1,
        cv + Math.cos(a) * 1.1,
        Y + 0.025,
        [0, a + W.govYaw(0, 1), 0],
      );
    }
    R.geo("lapis", cyl(0.6, 0.65, 0.12, 32), 0xffffff, cu, cv, Y + 0.06);
    R.geo("gold", cyl(0.3, 0.3, 0.02, 24), 0xffffff, cu, cv, Y + 0.13);
    // tingkat-tingkat panggung: permukaan cincin + dinding tegak menghadap ke dalam + bibir emas
    for (let k = 0; k < 3; k++) {
      const r0 = C.steps[k]!,
        r1 = C.steps[k + 1]!,
        y = C.rise * (k + 1);
      const ring = new THREE.RingGeometry(r0, r1, 96, 1);
      ring.rotateX(-PI / 2);
      R.geo("pave", ring, k % 2 ? 0xead8bc : 0xf2e2c8, cu, cv, Y + y, [0, 0, 0]);
      const riser = flip(new THREE.CylinderGeometry(r0, r0, C.rise, 96, 1, true));
      R.geo("glaze", riser, 0xffffff, cu, cv, Y + y - C.rise / 2, [0, 0, 0]);
      R.geo("gold", new THREE.TorusGeometry(r0, 0.035, 3, 72), 0xffffff, cu, cv, Y + y, [
        PI / 2,
        0,
        0,
      ]);
      // MEJA MELENGKUNG di tepi dalam (celah lorong menghadap pintu) + bangku berbantal di belakangnya
      const rt = r0 + 0.55,
        rb = r0 + 1.55,
        n = Math.round((TAU * rt) / 0.55);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU;
        const aa = Math.atan2(Math.sin(a), Math.cos(a));
        if (Math.abs(aa) < C.gap + 0.04) continue;
        const su = Math.sin(a),
          sv = Math.cos(a),
          seg = (TAU * rt) / n + 0.02,
          segB = (TAU * rb) / n + 0.03;
        // daun meja cedar + bibir emas + panel depan lazuardi
        R.ybox(
          "cedar",
          cu + su * rt,
          cv + sv * rt,
          Y + y + 0.7,
          seg,
          0.08,
          0.8,
          -su,
          -sv,
          0x8a5a36,
        );
        R.ybox(
          "gold",
          cu + su * (rt - 0.4),
          cv + sv * (rt - 0.4),
          Y + y + 0.68,
          seg,
          0.1,
          0.04,
          -su,
          -sv,
        );
        R.ybox(
          "glaze",
          cu + su * (rt - 0.36),
          cv + sv * (rt - 0.36),
          Y + y,
          seg,
          0.68,
          0.06,
          -su,
          -sv,
        );
        // bangku bersandaran
        R.ybox("cedar", cu + su * rb, cv + sv * rb, Y + y, segB, 0.42, 0.5, -su, -sv, 0x6a4428);
        put(
          R.Ld,
          new THREE.BoxGeometry(segB, 0.07, 0.5),
          0x9a2a22,
          R.P(cu + su * rb, cv + sv * rb, Y + y + 0.455),
          R.yaw(-su, -sv),
        );
        R.ybox(
          "cedar",
          cu + su * (rb + 0.3),
          cv + sv * (rb + 0.3),
          Y + y,
          segB,
          1.05,
          0.1,
          -su,
          -sv,
          0x5a3a20,
        );
        if (i % 3 === 0)
          R.lgeo(
            0xc89a6a,
            new THREE.BoxGeometry(0.18, 0.03, 0.24),
            cu + su * (rt - 0.1),
            cv + sv * (rt - 0.1),
            Y + y + 0.8,
            R.yaw(-su, -sv),
          );
      }
      // ANGGOTA DEWAN duduk melingkar (tetua & pejabat), menghadap ke tengah
      const seats = [6, 8, 10][k]!;
      for (let i = 0; i < seats; i++) {
        const a = C.gap + 0.25 + ((i + 0.5) / seats) * (TAU - 2 * C.gap - 0.5);
        if (rnd() < 0.18) continue;
        const su = Math.sin(a),
          sv = Math.cos(a);
        S(
          cu + su * (rb - 0.05),
          cv + sv * (rb - 0.05),
          Y + y + 0.12,
          -su,
          -sv,
          k === 0 ? "elder" : rnd() > 0.5 ? "elder" : "official",
          true,
          rnd() > 0.7 ? "gesture" : "listen",
        );
      }
    }
    // dinding luar amfiteater
    R.geo(
      "brick",
      new THREE.CylinderGeometry(rOut, rOut, C.rise * 3, 96, 1, true),
      0xf2dcc6,
      cu,
      cv,
      Y + (C.rise * 3) / 2,
      [0, 0, 0],
    );
    R.geo("gold", new THREE.TorusGeometry(rOut, 0.05, 3, 80), 0xffffff, cu, cv, Y + C.rise * 3, [
      PI / 2,
      0,
      0,
    ]);
    // terdakwa & penggugat berdiri di lubang tengah, juru bicara berisyarat
    S(cu - 0.9, cv + 0.6, Y, 0.3, -1, "official", false, "gesture");
    S(cu + 1.0, cv + 0.4, Y, -0.3, -1, "scribe", false, "hold");
  }
  // ---- PANGGUNG HAKIM: 3 undakan, meja penghakiman, kursi tinggi, STELE HUKUM
  {
    for (const d of [...G.decks].sort((a, b) => a.y - b.y)) {
      R.box(
        "sand",
        (d.u0 + d.u1) / 2,
        (d.v0 + d.v1) / 2,
        Y,
        d.u1 - d.u0,
        d.y,
        d.v1 - d.v0,
        0xfff0dc,
      );
      R.box("gold", (d.u0 + d.u1) / 2, d.v1 - 0.03, Y + d.y - 0.04, d.u1 - d.u0, 0.05, 0.08);
    }
    const yD = Y + 0.9;
    R.box("cedar", 0, -16.1, yD, 12, 1.15, 1.0, 0x7a4a2a);
    R.box("glaze", 0, -15.58, yD + 0.12, 11.6, 0.85, 0.06);
    R.box("gold", 0, -15.55, yD + 1.1, 12.1, 0.08, 0.14);
    R.box("gold", 0, -16.1, yD + 1.15, 12.2, 0.06, 1.1);
    for (let i = -5; i <= 5; i++)
      R.geo("gold", sph(0.12, 10, 8), 0xffffff, i * 1.05, -15.54, yD + 0.55, R.ROT, [1, 1, 0.4]);
    for (const su of [-1, 1])
      R.geo(
        "relief",
        new THREE.PlaneGeometry(2.2, 0.7),
        0xffe8c8,
        su * 3.5,
        -15.53,
        yD + 0.55,
        R.ROT,
      );
    // kursi tinggi hakim
    for (const u of [-3.2, 0, 3.2]) {
      const big = u === 0;
      R.box("cedar", u, -17.55, yD, 1.0, 0.5, 0.7, 0x6a3e20);
      R.lbox(0x8a2a22, u, -17.55, yD + 0.5, 0.95, 0.08, 0.65);
      R.box("cedar", u, -17.95, yD, 1.0, big ? 2.6 : 2.1, 0.14, 0x6a3e20);
      R.box("gold", u, -17.88, yD + (big ? 2.6 : 2.1) - 0.15, 1.06, 0.12, 0.06);
      R.geo("gold", sph(0.12, 10, 8), 0xffffff, u - 0.48, -17.95, yD + (big ? 2.7 : 2.2));
      R.geo("gold", sph(0.12, 10, 8), 0xffffff, u + 0.48, -17.95, yD + (big ? 2.7 : 2.2));
      if (big)
        R.geo(
          "gold",
          new THREE.TorusGeometry(0.3, 0.04, 6, 24),
          0xffffff,
          u,
          -17.86,
          yD + 2.0,
          R.ROT,
        );
      for (const s of [-1, 1])
        R.box("cedar", u + s * 0.48, -17.45, yD + 0.5, 0.08, 0.4, 0.6, 0x6a3e20);
      S(u, -17.4, yD + 0.12, 0, 1, "judge", true, big ? "gesture" : "write");
      deskTools(R, root, anim, u, -16.1, yD + 1.21, rnd, u !== 0);
    }
    // STELE HUKUM: basal gelap bertatahkan teks paku + relief raja & dewa keadilan Shamash
    R.box("lapis", 0, -18.6, yD, 2.6, 0.4, 0.9, 0x5a6070);
    R.box("brick", 0, -18.6, yD + 0.4, 2.2, 4.2, 0.6, 0x3a3a44);
    R.geo(
      "brick",
      new THREE.CylinderGeometry(1.1, 1.1, 0.6, 24, 1, false, -PI / 2, PI),
      0x3a3a44,
      0,
      -18.6,
      yD + 4.6,
      [PI / 2, W.govYaw(0, 1), 0],
    );
    R.geo("relief", new THREE.PlaneGeometry(1.9, 1.3), 0xd8d0d8, 0, -18.29, yD + 3.8, R.ROT);
    for (let row = 0; row < 12; row++)
      for (let c = 0; c < 6; c++)
        if (rnd() > 0.15)
          R.lbox(
            0x1e1e26,
            -0.85 + c * 0.3 + rnd() * 0.04,
            -18.29,
            yD + 0.7 + row * 0.2,
            0.2 + rnd() * 0.06,
            0.03,
            0.02,
          );
    R.geo("gold", sph(0.18, 10, 8), 0xffffff, 0, -18.28, yD + 4.75, R.ROT, [1, 1, 0.3]);
    // 2 PERMADANI besar & panji Uruk di dinding belakang
    const tp = tapestryTexture();
    if (tp) {
      const mat = new THREE.MeshLambertMaterial({ map: tp, side: THREE.DoubleSide });
      for (const su of [-1, 1]) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 5.2), mat);
        const [x, , z] = R.P(su * 8.6, -G.hv + 0.42, 0);
        m.position.set(x, Y + 4.6, z);
        m.rotation.y = W.govYaw(0, 1);
        root.add(m);
        R.lgeo(0x6a4426, cyl(0.06, 0.06, 3.0, 8), su * 8.6, -G.hv + 0.45, Y + 7.25, [0, 0, PI / 2]);
        R.geo("gold", sph(0.1, 8, 6), 0xffffff, su * 8.6 - 1.5, -G.hv + 0.45, Y + 7.25);
        R.geo("gold", sph(0.1, 8, 6), 0xffffff, su * 8.6 + 1.5, -G.hv + 0.45, Y + 7.25);
      }
    }
    brazier(R, root, anim, -7.6, -15.2, Y + 0.3);
    brazier(R, root, anim, 7.6, -15.2, Y + 0.3);
    // pengawal pengadilan di kedua sisi panggung
    S(-8.9, -16.8, Y + 0.3, 1, 0.3, "guard", false, "spear");
    S(8.9, -16.8, Y + 0.3, -1, 0.3, "guard", false, "spear");
    // juru tulis pengadilan mencatat di meja rendah depan panggung
    desk(R, -5.6, -3.2, -13.6, -12.8, 0.72);
    stool(R, -4.4, -12.25, Y, 0, -1);
    S(-4.4, -12.3, Y + 0.12, 0, -1, "scribe", true, "write");
    deskTools(R, root, anim, -4.4, -13.2, Y + 0.72, rnd, false);
  }
  // ---- PERPUSTAKAAN NEGARA (kiri)
  {
    shelf(R, -24, -22.6, -18, 18, 6.4, 8, 101, [1]);
    // tangga gulir rak
    for (const v of [-9.5, 7.5]) {
      for (const s of [-1, 1])
        R.lgeo(0x6a4426, cyl(0.03, 0.03, 5.6, 6), -22.2, v + s * 0.25, Y + 2.8, [0, 0, -0.12]);
      for (let k = 0; k < 12; k++)
        R.lbox(0x7a5232, -22.15 + k * 0.055, v, Y + 0.3 + k * 0.45, 0.06, 0.04, 0.55);
    }
    shelf(R, -21, -20.2, -16, -9, 3.2, 4, 102, [-1, 1]);
    shelf(R, -21, -20.2, 9, 16, 3.2, 4, 103, [-1, 1]);
    for (const [v0, v1] of [
      [-7.2, -5.8],
      [-1.4, 0],
      [4.4, 5.8],
    ] as const) {
      desk(R, -18.6, -15.4, v0, v1, 0.78, Y, "lapis");
      for (const u of [-17.8, -16.2]) {
        stool(R, u, v1 + 0.55, Y, 0, -1);
        deskTools(R, root, anim, u, (v0 + v1) / 2, Y + 0.78, rnd, u < -17);
      }
    }
    S(-17.8, -5.25, Y + 0.12, 0, -1, "scribe", true, "read");
    S(-16.2, 0.55, Y + 0.12, 0, -1, "official", true, "read");
    S(-17.8, 6.35, Y + 0.12, 0, -1, "elder", true, "read");
    // pustakawati & arsiparis berdiri di depan rak
    S(-21.9, 2.0, Y, -1, 0, "librarian", false, "point");
    S(-19.4, -12.5, Y, -1, 0.2, "librarian", false, "hold");
    S(-19.6, 12.2, Y, 1, -0.5, "scribe", false, "read");
    // papan nama perpustakaan
    R.box("glaze", -22.5, 0, Y + 6.7, 0.08, 0.7, 4);
    R.box("gold", -22.46, 0, Y + 6.66, 0.06, 0.05, 4.1);
    R.box("gold", -22.46, 0, Y + 7.4, 0.06, 0.05, 4.1);
    // sudut belakang: pintu arsip tertutup perunggu dijaga 2 singa emas
    R.box("bronze", -21.5, -18.95, Y, 2.4, 4.0, 0.12);
    R.box("gold", -21.5, -18.88, Y + 4.0, 2.7, 0.18, 0.1);
    for (const s of [-1, 1]) {
      R.box("glaze", -21.5 + s * 2.0, -18.3, Y, 0.9, 0.7, 1.3);
      R.geo(
        "gold",
        sph(0.4, 12, 10),
        0xffffff,
        -21.5 + s * 2.0,
        -18.2,
        Y + 1.15,
        R.ROT,
        [0.7, 0.8, 1.2],
      );
      R.geo("gold", sph(0.3, 12, 10), 0xf0c070, -21.5 + s * 2.0, -17.85, Y + 1.55);
    }
  }
  // ---- JURU TULIS PENGADILAN (kanan)
  {
    shelf(R, 22.6, 24, -4, 18, 5.6, 7, 104, [-1]);
    for (const [u0, u1] of [
      [16, 18.4],
      [19.8, 22.2],
    ] as const)
      for (const [v0, v1] of [
        [0.8, 1.9],
        [6.4, 7.5],
      ] as const) {
        desk(R, u0, u1, v0, v1, 0.72);
        stool(R, (u0 + u1) / 2, v1 + 0.5, Y, 0, -1);
        deskTools(R, root, anim, (u0 + u1) / 2, (v0 + v1) / 2, Y + 0.72, rnd, true);
        S((u0 + u1) / 2, v1 + 0.5, Y + 0.12, 0, -1, "scribe", true, "write");
      }
    // peti arsip cedar berpita perunggu
    for (let i = 0; i < 4; i++) {
      const u = 17.2 + i * 1.25;
      R.box("cedar", u, 13.3, Y, 1.1, 0.8, 1.3, 0x6a4428);
      R.box("bronze", u, 13.3, Y + 0.25, 1.12, 0.06, 1.32);
      R.box("bronze", u, 13.3, Y + 0.6, 1.12, 0.06, 1.32);
      R.lbox(0xc89a6a, u, 13.3, Y + 0.8, 0.6, 0.12, 0.8);
    }
    S(19.2, 11.6, Y, 0, 1, "official", false, "hold");
  }
  // ---- TANGGA AGUNG ke lantai 2 (sudut kanan belakang)
  {
    const n1 = 16,
      run = 0.4,
      rise = 0.33;
    for (let k = 0; k < n1; k++) {
      const v = -11 - (k + 0.5) * run,
        top = (k + 1) * rise;
      R.box("pave", 20.2, v, Y, 6.4, top, run + 0.01, 0xf0dcc0);
      R.box("lime", 20.2, v + run / 2 - 0.05, Y + top - 0.06, 6.42, 0.07, 0.1);
    }
    const yL = Y + n1 * rise;
    R.box("sand", 20.2, -18.2, Y, 6.4, n1 * rise, 1.6, 0xfff0dc);
    // lengan ke-2 di sepanjang dinding belakang naik ke lubang plafon
    for (let k = 0; k < 12; k++) {
      const u = 17 - (k + 0.5) * 0.55,
        top = yL + (k + 1) * 0.36;
      R.box("pave", u, -18.2, top - 0.4, 0.56, 0.4, 1.6, 0xf0dcc0);
    }
    R.lbox(0x140c06, 13.2, -18.2, Y + G.h - 0.02, 7.6, 0.05, 1.7);
    // pagar sisi dalam (bata lazuardi bertutup emas, miring)
    for (let k = 0; k < n1; k++) {
      const v = -11 - (k + 0.5) * run,
        top = (k + 1) * rise;
      R.box("glaze", 16.85, v, Y + top, 0.3, 0.9, run + 0.01);
    }
    R.box("gold", 16.85, -15, Y + n1 * rise * 0.5 + 0.9, 0.36, 0.06, 0.3);
    R.box("brick", 16.85, -11.1, Y, 0.6, 1.6, 0.6, 0xf2dcc6);
    R.box("gold", 16.85, -11.1, Y + 1.6, 0.7, 0.12, 0.7);
    R.box("brick", 23.6, -11.1, Y, 0.6, 1.6, 0.6, 0xf2dcc6);
    R.box("gold", 23.6, -11.1, Y + 1.6, 0.7, 0.12, 0.7);
    R.geo("gold", sph(0.25, 12, 8), 0xffffff, 16.85, -11.1, Y + 1.95);
    R.geo("gold", sph(0.25, 12, 8), 0xffffff, 23.6, -11.1, Y + 1.95);
    S(17.6, -10.4, Y, -0.4, 1, "guard", false, "spear");
  }
  // ---- PINTU MASUK: daun pintu perunggu, anglo dupa & guci, pengawal
  {
    portal(R, G.hv, 3.6, 5.2, 0);
    for (const s of [-1, 1]) {
      R.geo("bronze", cyl(0.45, 0.35, 0.9, 14), 0xffffff, s * 4.8, 17.2, Y + 0.45);
      R.lgeo(0xb8704a, sph(0.35, 12, 10), s * 4.8, 17.2, Y + 1.2, undefined, [1, 1.1, 1]);
      const [x, yy, z] = R.P(s * 4.8, 17.2, Y + 1.6);
      addFire(root, anim, x, yy, z, 0.5, true);
    }
    // REVISI v73: pengawal tegak lurus menghadap ke dalam ruang, rapat di kiri-kanan kusen pintu
    S(-3.45, G.hv - 1.15, Y, 0, -1, "guard", false, "spear");
    S(3.45, G.hv - 1.15, Y, 0, -1, "guard", false, "spear");
  }
  lamps(R, root, anim, [
    [-7, 10],
    [7, 10],
    [-7, -10],
    [7, -10],
    [0, -1.5],
    [-18, 0],
    [-18, 11],
    [-18, -11],
    [19, 4],
    [19, 12],
  ]);
  return { root, R, staff };
}

// ================================================================================================ LANTAI 2
function buildFloor2(G: W.GovRoom, detail: number, anim: ((t: number) => void)[]) {
  const root = new THREE.Group();
  root.name = "uruk-gov-floor2";
  const R = new Room(G, detail);
  const rnd = rng(1212);
  const hole = { u0: 16.6, u1: 24, v0: -17, v1: -9 };
  shell(R, root, { wall: 0xf6e2c8, plaster: 0xfff4e4, floorTint: 0xf0e2ce }, hole, [
    { u0: -24, u1: -22.6, v0: -17, v1: 17 },
    { u0: -22.6, u1: -4, v0: -17, v1: -15.6 },
    { u0: 22.6, u1: 24, v0: -5, v1: 17 },
  ]);
  const staff: StaffSpec[] = [];
  const S = (
    u: number,
    v: number,
    y: number,
    du: number,
    dv: number,
    kind: StaffSpec["kind"],
    sit: boolean,
    act: StaffSpec["act"],
  ) => {
    const [x, z] = W.govWorld(G, u, v);
    staff.push({ x, z, y, yaw: W.govYaw(du, dv), kind, sit, act, seed: staff.length * 5.3 + 2 });
  };
  for (const [u, v] of W.GOV_COLS) if (Math.abs(v) < 14) R.column(u, v, Y, G.h, 0.4);
  // lorong tengah: permadani lazuardi bertepi emas + pagar pembatas rendah kiri-kanan
  // REVISI v73: satu permadani dari pagar sampai ambang pintu (dulu karpet pintu menumpuk → berkedip), lapisan bertingkat 2 cm
  const rv0 = -8.8,
    rv1 = G.hv - 1.2,
    rc = (rv0 + rv1) / 2,
    rl = rv1 - rv0;
  R.lbox(0xd8a838, 0, rc, Y, 3.4, 0.02, rl);
  R.lbox(0x24407a, 0, rc, Y, 3.1, 0.04, rl - 0.1);
  R.lbox(0x8a2a22, 0, rc, Y, 0.9, 0.06, rl - 0.2);
  for (const s of [-1, 1])
    for (const [v0, v1] of [
      [-9, -1.2],
      [1.2, 12],
    ] as const) {
      R.box("brick", s * 2.7, (v0 + v1) / 2, Y, 0.6, 0.95, v1 - v0, 0xf2dcc6);
      R.box("glaze", s * 2.7, (v0 + v1) / 2, Y + 0.45, 0.62, 0.3, v1 - v0 + 0.01);
      R.box("gold", s * 2.7, (v0 + v1) / 2, Y + 0.95, 0.7, 0.08, v1 - v0 + 0.1);
      for (const v of [v0, v1]) R.geo("gold", sph(0.18, 10, 8), 0xffffff, s * 2.7, v, Y + 1.15);
    }
  // REVISI v73: papan nama melayang di ujung pagar dihapus → tiang ujung pagar penuh (bata + kepala emas)
  for (const s of [-1, 1])
    for (const v of [-9, 12]) {
      R.box("brick", s * 2.7, v, Y, 0.78, 1.25, 0.78, 0xf2dcc6);
      R.box("gold", s * 2.7, v, Y + 1.25, 0.86, 0.1, 0.86);
    }
  // ---- ADMINISTRASI NEGARA (kiri)
  {
    // REVISI v73: rak setinggi 3,3 m (dulu 6,2 m menembus jendela & relief dinding)
    shelf(R, -24, -22.6, -17, 17, 3.3, 5, 201, [1]);
    shelf(R, -22.6, -4, -17, -15.6, 3.3, 5, 202, [1]);
    for (const [u0, u1] of [
      [-19.4, -16.4],
      [-11.4, -8.4],
    ] as const)
      for (const [v0, v1] of [
        [7.4, 8.6],
        [1.8, 3],
        [-3.8, -2.6],
      ] as const) {
        desk(R, u0, u1, v0, v1, 0.76, Y, "lapis");
        for (const o of [-0.7, 0.7]) {
          const u = (u0 + u1) / 2 + o;
          stool(R, u, v1 + 0.55, Y, 0, -1);
          deskTools(R, root, anim, u, (v0 + v1) / 2, Y + 0.76, rnd, o < 0);
          if (rnd() > 0.15)
            S(
              u,
              v1 + 0.55,
              Y + 0.12,
              0,
              -1,
              rnd() > 0.35 ? "scribe" : "official",
              true,
              rnd() > 0.25 ? "write" : "read",
            );
        }
      }
    // panggung & meja KEPALA ADMINISTRASI NEGARA
    const D = G.decks[0]!;
    R.box("sand", (D.u0 + D.u1) / 2, (D.v0 + D.v1) / 2, Y, D.u1 - D.u0, D.y, D.v1 - D.v0, 0xfff0dc);
    R.box("gold", (D.u0 + D.u1) / 2, D.v1 - 0.03, Y + D.y - 0.04, D.u1 - D.u0, 0.05, 0.08);
    const yD = Y + D.y;
    desk(R, -20.4, -15.6, -12.2, -10.6, 0.86, yD, "lapis");
    R.box("cedar", -18, -13.2, yD, 1.1, 0.5, 0.8, 0x5a2a3a);
    R.lbox(0x5a2a6a, -18, -13.2, yD + 0.5, 1.0, 0.08, 0.75);
    R.box("cedar", -18, -13.65, yD, 1.1, 2.4, 0.14, 0x5a2a3a);
    R.box("gold", -18, -13.58, yD + 2.25, 1.16, 0.12, 0.06);
    S(-18, -12.9, yD + 0.12, 0, 1, "chief", true, "write");
    deskTools(R, root, anim, -18, -11.4, yD + 0.86, rnd, true);
    deskTools(R, root, anim, -16.4, -11.4, yD + 0.86, rnd, false);
    // panji Uruk di belakang kepala administrasi
    const tp = tapestryTexture();
    if (tp) {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(2.2, 4.0),
        new THREE.MeshLambertMaterial({ map: tp, side: THREE.DoubleSide }),
      );
      const [x, , z] = R.P(-18, -15.55, 0);
      m.position.set(x, Y + 3.0 + 2.0 + 0.8, z);
      m.rotation.y = W.govYaw(0, 1);
      root.add(m);
    }
    // pejabat menghadap kepala administrasi
    S(-18.6, -9.0, Y, 0, -1, "official", false, "hold");
    S(-16.8, -8.8, Y, -0.2, -1, "clerk", false, "idle");
    // MEJA PETA WILAYAH (bundar) + pejabat menunjuk
    {
      const cu = -8.4,
        cv = -10.4;
      R.geo("cedar", cyl(2.0, 2.0, 0.12, 48), 0x7a4a2a, cu, cv, Y + 0.88);
      R.geo("gold", new THREE.TorusGeometry(2.0, 0.05, 6, 64), 0xffffff, cu, cv, Y + 0.94, [
        PI / 2,
        0,
        0,
      ]);
      R.geo("cedar", cyl(0.5, 0.8, 0.82, 16), 0x6a3e20, cu, cv, Y + 0.41);
      R.geo("glaze", cyl(0.55, 0.55, 0.3, 16), 0xffffff, cu, cv, Y + 0.45);
      const mt = mapTexture();
      if (mt) {
        const m = new THREE.Mesh(
          new THREE.CircleGeometry(1.85, 48),
          new THREE.MeshLambertMaterial({
            map: mt,
            polygonOffset: true,
            polygonOffsetFactor: -2,
            polygonOffsetUnits: -2,
          }),
        );
        const [x, , z] = R.P(cu, cv, 0);
        m.position.set(x, Y + 0.945, z);
        m.rotation.set(-PI / 2, 0, W.govYaw(0, 1) + PI);
        m.name = "gov-map";
        root.add(m);
      }
      for (let k = 0; k < 9; k++) {
        const a = rnd() * TAU,
          r = rnd() * 1.4;
        R.lgeo(
          k % 3 ? 0x2a56c8 : 0xc89a28,
          cone(0.05, 0.14, 6),
          cu + Math.sin(a) * r,
          cv + Math.cos(a) * r,
          Y + 1.02,
        );
      }
      S(cu, cv + 2.55, Y, 0, -1, "official", false, "point");
      S(cu - 2.5, cv + 0.6, Y, 1, -0.2, "chief", false, "gesture");
      S(cu + 2.4, cv + 0.9, Y, -1, -0.3, "scribe", false, "hold");
    }
    // PAPAN SENSUS: dinding tablet besar berbingkai di dinding kiri (atas rak)
    // REVISI v73: papan sensus BERDIRI di atas rak dinding kiri (dulu melayang 1,5 m dari dinding & menutupi jendela)
    R.box("cedar", -23.55, 0, Y + 3.45, 0.12, 1.9, 10, 0x6a4428);
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 22; c++)
        R.lbox(
          c % 5 ? 0xc89a6a : 0xb8865a,
          -23.46,
          -4.7 + c * 0.45,
          Y + 3.62 + r * 0.42,
          0.05,
          0.34,
          0.38,
        );
    R.box("gold", -23.52, 0, Y + 5.35, 0.18, 0.08, 10.1);
    S(-21.6, -6.5, Y, -1, 0, "librarian", false, "point");
  }
  // ---- PERBENDAHARAAN (kanan)
  {
    shelf(R, 22.6, 24, -5, 17, 3.3, 5, 203, [-1]);
    for (const [u0, u1] of [
      [7.4, 10.6],
      [14.4, 17.6],
    ] as const)
      for (const [v0, v1] of [
        [7.4, 8.8],
        [1.6, 3],
      ] as const) {
        desk(R, u0, u1, v0, v1, 0.8);
        const cu = (u0 + u1) / 2,
          cv = (v0 + v1) / 2,
          yt = Y + 0.8;
        // timbangan perunggu
        R.geo("bronze", cyl(0.025, 0.03, 0.6, 8), 0xffffff, cu, cv - 0.2, yt + 0.3);
        R.box("bronze", cu, cv - 0.2, yt + 0.6, 0.9, 0.03, 0.03);
        for (const s of [-1, 1]) {
          R.lgeo(0x6a4a2a, cyl(0.004, 0.004, 0.3, 3), cu + s * 0.42, cv - 0.2, yt + 0.45);
          R.geo(
            "bronze",
            new THREE.SphereGeometry(0.13, 12, 5, 0, TAU, PI / 2, PI / 2),
            0xffffff,
            cu + s * 0.42,
            cv - 0.2,
            yt + 0.33,
          );
        }
        R.geo(
          "gold",
          new THREE.BoxGeometry(0.12, 0.05, 0.06),
          0xffffff,
          cu - 0.42,
          cv - 0.2,
          yt + 0.34,
        );
        // cincin perak, batangan emas, token gandum, tablet catatan
        for (let k = 0; k < 6; k++)
          R.lgeo(
            0xd8dce4,
            new THREE.TorusGeometry(0.05, 0.012, 4, 12),
            cu + 0.6 + (k % 3) * 0.08,
            cv + 0.2,
            yt + 0.015 + Math.floor(k / 3) * 0.025,
            [PI / 2, 0, 0],
          );
        for (let k = 0; k < 4; k++)
          R.geo(
            "gold",
            new THREE.BoxGeometry(0.16, 0.05, 0.07),
            0xffffff,
            cu - 0.8,
            cv + 0.15 + (k % 2) * 0.09,
            yt + 0.025 + Math.floor(k / 2) * 0.05,
          );
        for (let k = 0; k < 10; k++)
          R.lgeo(
            0xc8a870,
            sph(0.025, 6, 4),
            cu - 0.2 + rnd() * 0.5,
            cv + 0.25 + rnd() * 0.2,
            yt + 0.02,
          );
        R.lbox(0xc89a6a, cu + 1.1, cv, yt, 0.24, 0.04, 0.32);
        stool(R, cu - 0.6, v1 + 0.55, Y, 0, -1);
        stool(R, cu + 0.6, v1 + 0.55, Y, 0, -1);
        S(cu - 0.6, v1 + 0.55, Y + 0.12, 0, -1, "clerk", true, "count");
        if (rnd() > 0.3) S(cu + 0.6, v1 + 0.55, Y + 0.12, 0, -1, "clerk", true, "write");
      }
    // meja BENDAHARA AGUNG
    desk(R, 9.6, 15.4, -5.6, -4, 0.86, Y, "lapis");
    R.box("cedar", 12.5, -6.5, Y, 1.1, 0.5, 0.8, 0x6a3e20);
    R.lbox(0xc8882a, 12.5, -6.5, Y + 0.5, 1.0, 0.08, 0.75);
    R.box("cedar", 12.5, -6.95, Y, 1.1, 2.3, 0.14, 0x6a3e20);
    R.box("gold", 12.5, -6.88, Y + 2.15, 1.16, 0.12, 0.06);
    S(12.5, -6.2, Y + 0.12, 0, 1, "treasurer", true, "count");
    deskTools(R, root, anim, 12.5, -4.8, Y + 0.86, rnd, true);
    for (let k = 0; k < 6; k++)
      R.geo(
        "gold",
        new THREE.BoxGeometry(0.18, 0.06, 0.08),
        0xffffff,
        14.2 + (k % 2) * 0.2,
        -4.9,
        Y + 0.89 + Math.floor(k / 2) * 0.06,
      );
    // BRANKAS berjeruji perunggu
    {
      const u0 = 3.6,
        u1 = 15.6,
        v0 = -17,
        v1 = -10.6,
        hh = 4.6;
      R.box("brick", u0 + 0.3, (v0 + v1) / 2, Y, 0.6, hh, v1 - v0, 0xe8ccb0);
      R.box("brick", u1 - 0.3, (v0 + v1) / 2, Y, 0.6, hh, v1 - v0, 0xe8ccb0);
      R.box("brick", (u0 + u1) / 2, (v0 + v1) / 2, Y + hh, u1 - u0, 0.5, v1 - v0, 0xe8ccb0);
      R.box("gold", (u0 + u1) / 2, v1 + 0.02, Y + hh + 0.2, u1 - u0 + 0.1, 0.12, 0.12);
      R.box("glaze", (u0 + u1) / 2, v1 + 0.05, Y + hh + 0.5, u1 - u0, 0.6, 0.1);
      for (let u = u0 + 0.8; u < u1 - 0.6; u += 0.32)
        R.geo("bronze", cyl(0.035, 0.035, hh, 8), 0xffffff, u, v1 - 0.1, Y + hh / 2);
      for (const y of [0.15, 1.6, 3.1, hh - 0.15])
        R.box("bronze", (u0 + u1) / 2, v1 - 0.1, Y + y - 0.05, u1 - u0 - 1.2, 0.1, 0.1);
      R.box("bronze", 9.6, v1 - 0.04, Y + 1.0, 0.6, 0.7, 0.14);
      R.geo(
        "gold",
        new THREE.TorusGeometry(0.15, 0.04, 6, 16),
        0xffffff,
        9.6,
        v1 + 0.05,
        Y + 1.35,
        R.ROT,
      );
      // REVISI v72 — ISI BRANKAS RAPI & MELIMPAH: piramida batangan emas bertingkat di atas palet cedar, palet batangan
      //  perak, menara koin, peti terbuka penuh koin, bejana & piala emas, guci minyak — tersusun berbaris (bukan kerucut acak)
      const pallet = (cu: number, cv: number, wu: number, wv: number) => {
        R.box("cedar", cu, cv, Y, wu, 0.16, wv, 0x6a4428);
        R.box("bronze", cu, cv, Y + 0.16, wu + 0.04, 0.03, wv + 0.04);
      };
      const ingots = (
        cu: number,
        cv: number,
        nu: number,
        nv: number,
        lv: number,
        col: PK,
        _tint = 0xffffff,
      ) => {
        pallet(cu, cv, nu * 0.36 + 0.2, nv * 0.2 + 0.2);
        for (let l = 0; l < lv; l++) {
          const mu = nu - l,
            mv = nv - l;
          if (mu < 1 || mv < 1) break;
          for (let i = 0; i < mu; i++)
            for (let j = 0; j < mv; j++)
              // warna logam polos cerah (tekstur PBR "gold" tampak kusam/cokelat pada batangan kecil)
              R.lbox(
                col === "gold"
                  ? [0xf2bc3c, 0xe8b032, 0xf8c84a][(i + j + l) % 3]!
                  : [0xdfe3ea, 0xcfd4dc][(i + j + l) % 2]!,
                cu + (i - (mu - 1) / 2) * 0.36,
                cv + (j - (mv - 1) / 2) * 0.2,
                Y + 0.19 + l * 0.12,
                0.33,
                0.115,
                0.17,
              );
        }
      };
      // baris belakang: 4 piramida batangan emas
      for (let k = 0; k < 4; k++) ingots(5.4 + k * 2.2, v0 + 1.0, 5, 5, 5, "gold");
      // baris tengah: perak, piramida emas besar, menara koin
      ingots(5.3, v0 + 3.0, 5, 4, 4, "bronze", 0xe4e8f0);
      ingots(8.6, v0 + 3.0, 7, 5, 5, "gold");
      pallet(11.8, v0 + 3.0, 2.0, 1.2);
      for (let i = 0; i < 5; i++)
        for (let j = 0; j < 3; j++) {
          const hh = 0.25 + ((i * 7 + j * 3) % 5) * 0.08;
          R.lgeo(
            (i + j) % 2 ? 0xf6c444 : 0xe4aa30,
            cyl(0.11, 0.11, hh, 12),
            11.05 + i * 0.37,
            v0 + 2.65 + j * 0.35,
            Y + 0.19 + hh / 2,
          );
        }
      // baris depan: 3 peti terbuka penuh koin + bejana & piala emas
      for (let k = 0; k < 3; k++) {
        const cu = 6.0 + k * 2.6,
          cv = v0 + 5.0;
        R.box("cedar", cu, cv, Y, 1.3, 0.62, 0.8, 0x5a3418);
        for (const y of [0.08, 0.5]) R.box("bronze", cu, cv, Y + y, 1.33, 0.06, 0.83);
        R.box("gold", cu, cv, Y + 0.62, 1.2, 0.08, 0.7);
        R.lgeo(0xf4c040, sph(0.55, 14, 8), cu, cv, Y + 0.68, undefined, [1, 0.22, 0.58]);
        for (let c = 0; c < 9; c++)
          R.lgeo(
            c % 2 ? 0xffd45a : 0xe6aa2c,
            cyl(0.07, 0.07, 0.02, 10),
            cu - 0.4 + (c % 3) * 0.4,
            cv - 0.2 + Math.floor(c / 3) * 0.2,
            Y + 0.79,
            [0.3 * (c % 3), 0, 0.2],
          );
        for (let c = 0; c < 6; c++)
          R.geo(
            "gold",
            cyl(0.06, 0.06, 0.015, 10),
            0xffffff,
            cu - 0.45 + c * 0.18,
            cv + 0.42,
            Y + 0.02,
          );
        // tutup peti berdiri di belakang
        R.box("cedar", cu, cv - 0.44, Y + 0.62, 1.3, 0.7, 0.08, 0x5a3418);
        R.box("bronze", cu, cv - 0.49, Y + 0.95, 1.33, 0.06, 0.03);
      }
      for (let k = 0; k < 3; k++) {
        const cu = 12.2 + (k % 2) * 0.7,
          cv = v0 + 4.6 + k * 0.55;
        R.geo("gold", sph(0.24, 14, 10), 0xffffff, cu, cv, Y + 0.3, undefined, [1, 1.25, 1]);
        R.geo("gold", cyl(0.08, 0.12, 0.22, 12), 0xffffff, cu, cv, Y + 0.68);
        R.geo("gold", new THREE.TorusGeometry(0.1, 0.02, 6, 14), 0xffffff, cu, cv, Y + 0.8, [
          PI / 2,
          0,
          0,
        ]);
      }
      for (let k = 0; k < 4; k++) {
        R.geo("gold", cyl(0.1, 0.05, 0.16, 12), 0xffffff, 13.6, v0 + 4.4 + k * 0.42, Y + 0.5);
        R.geo("gold", cyl(0.02, 0.02, 0.22, 6), 0xffffff, 13.6, v0 + 4.4 + k * 0.42, Y + 0.31);
        R.geo("gold", cyl(0.08, 0.08, 0.03, 10), 0xffffff, 13.6, v0 + 4.4 + k * 0.42, Y + 0.215);
      }
      // guci minyak & dupa berjajar di dinding kanan
      for (let k = 0; k < 5; k++)
        R.lgeo(
          0xb8704a,
          sph(0.34, 12, 10),
          u1 - 1.0,
          v0 + 0.8 + k * 0.9,
          Y + 0.38,
          undefined,
          [1, 1.3, 1],
        );
      // REVISI v73: pendar besar di gudang dihapus (menghalangi pandangan)
      S(6.2, -9.8, Y, 0, 1, "guard", false, "spear");
      S(13.0, -9.8, Y, 0, 1, "guard", false, "spear");
    }
    // peti & karung pajak
    for (let k = 0; k < 3; k++) {
      R.box("cedar", 19.1 + k * 1.05, 13.3, Y, 0.95, 0.75, 1.6, 0x6a4428);
      R.box("bronze", 19.1 + k * 1.05, 13.3, Y + 0.3, 0.97, 0.06, 1.62);
    }
    for (let k = 0; k < 5; k++)
      R.lgeo(0xc8b08a, sph(0.32, 10, 8), 19 + k * 0.6, 14.9, Y + 0.3, undefined, [1, 1.2, 1]);
    S(20.4, 11.4, Y, 0, 1, "clerk", false, "hold");
    S(20.2, 4.0, Y, 1, 0, "clerk", false, "read");
  }
  // ---- LUBANG TANGGA turun ke lantai 1
  {
    const n = 12;
    for (let k = 0; k < n; k++) {
      const v = hole.v1 - (k + 0.5) * 0.6,
        top = -(k + 1) * 0.33;
      R.box("pave", 20.2, v, Y + top - 0.4, 6.4, 0.4, 0.61, 0xf0dcc0);
    }
    R.box("brick", 16.9, (hole.v0 + hole.v1) / 2, Y - 4.6, 0.6, 4.6, hole.v1 - hole.v0, 0xe8ccb0);
    R.box("brick", 23.7, (hole.v0 + hole.v1) / 2, Y - 4.6, 0.6, 4.6, hole.v1 - hole.v0, 0xe8ccb0);
    R.lbox(0x1a1008, 20.2, (hole.v0 + hole.v1) / 2, Y - 4.4, 7.4, 0.05, 8);
    // pagar sisi dalam & ujung
    // REVISI v73: pagar tangga rapi — dinding pagar menyatu dari dinding belakang sampai tiang ujung, ambang batu di bibir
    //  lubang, tanpa tiang sendirian di sisi dinding kanan (dulu tampak melayang)
    const pv0 = hole.v0,
      pv1 = hole.v1 - 0.3,
      pc = (pv0 + pv1) / 2,
      pl = pv1 - pv0;
    R.box("brick", 16.9, pc, Y - 0.05, 0.6, 1.05, pl, 0xf2dcc6);
    R.box("glaze", 16.9, pc, Y + 0.45, 0.64, 0.28, pl - 0.02);
    R.box("lime", 16.9, pc, Y + 1.0, 0.76, 0.12, pl, 0xfff4e2);
    R.box("gold", 16.9, pc, Y + 1.12, 0.6, 0.05, pl);
    R.box("brick", 16.9, pv1, Y - 0.05, 0.8, 1.45, 0.8, 0xf2dcc6);
    R.box("gold", 16.9, pv1, Y + 1.4, 0.9, 0.1, 0.9);
    R.geo("gold", sph(0.24, 12, 8), 0xffffff, 16.9, pv1, Y + 1.72);
    R.box("lime", 20.3, hole.v1 + 0.06, Y - 0.06, 6.2, 0.08, 0.16, 0xfff4e2);
  }
  // ---- PINTU TERAS (keluar ke teras 1) + pengawal
  {
    portal(R, G.hv, 3.4, 4.2, 0);
    brazier(R, root, anim, -5.9, 15.2);
    brazier(R, root, anim, 5.9, 15.2);
    // REVISI v73: pengawal rapat di kiri-kanan kusen, tegak lurus menghadap ke dalam ruang
    S(-3.4, G.hv - 1.15, Y, 0, -1, "guard", false, "spear");
    S(3.4, G.hv - 1.15, Y, 0, -1, "guard", false, "spear");
  }
  lamps(
    R,
    root,
    anim,
    [
      [-8, 9],
      [8, 9],
      [-8, -4],
      [8, -4],
      [-18, 5],
      [-18, -6],
      [12, 5],
      [19, 5],
      [0, 0],
      [-8.4, -10.4],
    ],
    2.8,
  );
  return { root, R, staff };
}

/** mesh PBR ruang dalam → klon material dengan pancaran hangat (malam: lampu minyak; siang: cahaya jendela) */
export function warmMats(meshes: THREE.Mesh[]) {
  const mats: THREE.MeshStandardMaterial[] = [];
  for (const m of meshes) {
    const src = m.material as THREE.MeshStandardMaterial;
    if (!src || !("emissive" in src)) continue;
    const c = src.clone();
    c.emissive = new THREE.Color(0x3a2410);
    if (c.map) c.emissiveMap = c.map;
    c.emissiveIntensity = 0.5;
    m.material = c;
    mats.push(c);
  }
  return mats;
}

/** BANGUN kedua lantai Balai Pemerintahan → group (kantong x ≈ 1500). Hanya lantai yang dimasuki pemain yang tampil. */
export function buildGovInteriors(anim: ((t: number) => void)[], detail: number) {
  const group = new THREE.Group();
  group.name = "uruk-gov-interiors";
  const lam = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a1a0c });
  const staffMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x24160a });
  const floors: {
    root: THREE.Group;
    G: W.GovRoom;
    staff: ReturnType<typeof buildStaff>;
    mats: THREE.MeshStandardMaterial[];
  }[] = [];
  const anims: ((t: number) => void)[][] = [];
  for (const G of W.GOV_ROOMS) {
    const a: ((t: number) => void)[] = [];
    const { root, R, staff } =
      G.floor === 1 ? buildFloor1(G, detail, a) : buildFloor2(G, detail, a);
    const meshes = R.K.build(root);
    const mats = warmMats(meshes);
    if (R.Ld.length) {
      const dm = new THREE.Mesh(merge(R.Ld), lam);
      dm.name = "gov-detail";
      root.add(dm);
    }
    const st = buildStaff(staff, staffMat);
    root.add(st.group);
    root.visible = false;
    group.add(root);
    floors.push({ root, G, staff: st, mats });
    anims.push(a);
  }
  // cahaya hangat & visibilitas mengikuti posisi pemain dan jam kota
  const DAY = new THREE.Color(0x2a1a0c),
    NIGHT = new THREE.Color(0x4a2a10);
  let lastNight: boolean | null = null;
  anim.push((t) => {
    const [mx, mz] = civicView.me;
    const here = mx > W.POCKET_X0 ? W.govAt(mx, mz) : null;
    for (let i = 0; i < floors.length; i++) {
      const f = floors[i]!,
        on = here === f.G;
      f.root.visible = on;
      if (!on) continue;
      f.staff.update(t);
      for (const fn of anims[i]!) fn(t);
    }
    const hr = civicView.hour,
      night = hr >= 0 ? lightsOn(hr) : false;
    if (night === lastNight) return;
    lastNight = night;
    lam.emissive.copy(night ? NIGHT : DAY);
    staffMat.emissive.copy(night ? NIGHT : DAY);
    for (const f of floors) for (const m of f.mats) m.emissiveIntensity = night ? 0.85 : 0.45;
  });
  return group;
}

/** PENGAWAL di luar pintu balai (serambi lantai 1 & pintu teras 2) — berdiri di kota, statis + lengan beranimasi */
export function buildGovDoorGuards(anim: ((t: number) => void)[]) {
  const specs: StaffSpec[] = [];
  const add = (f: number, s: number, y: number, kind: StaffSpec["kind"]) => {
    const [x, z] = W.toWorld(f, s);
    specs.push({
      x,
      z,
      y,
      // REVISI v73: menghadap KELUAR pintu (−s kota). Dulu govYaw(0,−1) = arah −f → pengawal menghadap ke samping.
      yaw: W.govYaw(-1, 0),
      kind,
      sit: false,
      act: "spear",
      seed: specs.length * 7.1 + 3,
    });
  };
  const Q = W.GOV_PORCH;
  // pintu lebar 5,4 m (kusen ±3,45) → pengawal tepat di depan kusen, di dalam garis tiang lazuardi, di bibir landasan
  add(-3.15, Q.land + 0.45, W.CY + Q.top, "guard");
  add(3.15, Q.land + 0.45, W.CY + Q.top, "guard");
  const t1 = W.CY + W.ZIG.tiers[0]!.top;
  add(-3.45, -41.6, t1, "guard");
  add(3.45, -41.6, t1, "guard");
  const st = buildStaff(specs, new THREE.MeshLambertMaterial({ vertexColors: true }));
  let acc = 0;
  anim.push((t) => {
    // jarang-jarang saja (hemat)
    if (t - acc < 0.1) return;
    acc = t;
    st.update(t);
  });
  return st.group;
}