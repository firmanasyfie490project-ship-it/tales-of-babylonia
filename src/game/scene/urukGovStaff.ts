// REVISI v71 — STAF ISTANA BALAI PEMERINTAHAN: hakim, dewan tetua, juru tulis, pejabat administrasi, bendahara & pengawal
//  balai, masing-masing BERSERAGAM ISTANA berbeda (jubah, penutup kepala, aksen emas/lazuardi) — tidak sama dengan warga kota.
//  Badan + kepala + pakaian SEMUA staf satu ruang digabung jadi 1 mesh (statis), wajah anime 1 mesh, lengan bersendi
//  (lengan atas + lengan bawah) 2 InstancedMesh yang dianimasikan (menulis, membaca, menghitung, berisyarat, memegang
//  tombak/tablet). Total ±4 draw call per ruang → ringan untuk HP.
import * as THREE from "three";
import { cone, cyl, sph, type V3 } from "./builders";
import { merge, put } from "./oasisKit";
import {
  addBeard,
  addMaleHair,
  addSmoothHead,
  addWavyHair,
  crowdMaterial,
  FACE_CELL,
  faceDecalGeometry,
  trimFace,
  faceMaterial,
  type HeadShape,
} from "./npcFace";
import { partGeos } from "./urukLife";
import { addSpearArm, addWarriorBody, addWarriorHead, warriorHeadShape } from "./npcFace";

const PI = Math.PI,
  TAU = PI * 2;
const Z: V3 = [0, 0, 0];
type L = THREE.BufferGeometry[];
const HEAD: HeadShape = { cy: 1.62, cz: 0.005, rx: 0.1196, ry: 0.1365, rz: 0.13 };

export type StaffKind =
  | "judge"
  | "elder"
  | "scribe"
  | "official"
  | "chief"
  | "treasurer"
  | "clerk"
  | "guard"
  | "librarian"
  // REVISI v73: staf RUMAH SAKIT URUK
  | "nurse"
  | "doctor"
  | "patient"
  // REVISI v78: warga & pekerja LUMBUNG, KEDAI BIR & BENGKEL KERAJINAN
  | "steward"
  | "porter"
  | "driver"
  | "citizen"
  | "citizenF"
  | "brewer"
  | "drinker"
  | "drinkerF"
  | "musician"
  | "potter"
  | "weaver"
  | "dyer"
  | "smith";
export type StaffAct =
  | "write"
  | "read"
  | "gesture"
  | "idle"
  | "hold"
  | "spear"
  | "count"
  | "listen"
  | "point"
  // REVISI v78
  | "drink"
  | "clap"
  | "hammer"
  | "pump"
  | "wheel"
  | "weave"
  | "stir"
  | "play"
  | "drum"
  | "reins"
  | "carry";
/** REVISI v78: benda di tangan kanan yang IKUT bergerak bersama lengan bawah (InstancedMesh per jenis) */
export type StaffProp = "cup" | "hammer" | "tongs" | "paddle";
export interface StaffSpec {
  /** posisi dunia (x, z), tinggi lantai (y), arah hadap yaw */
  x: number;
  z: number;
  y: number;
  yaw: number;
  kind: StaffKind;
  sit: boolean;
  act: StaffAct;
  /** variasi (wajah, janggut, warna) */
  seed: number;
  /** REVISI v73: berbaring telentang (pasien di ranjang) — kaki di (x, z), kepala ke arah −yaw; y = tinggi kasur */
  lie?: boolean;
  /** REVISI v78: benda di tangan (gelas bir, palu, penjepit, dayung pengaduk) */
  prop?: StaffProp;
}

/** palet seragam istana per jabatan */
const UNI: Record<
  StaffKind,
  {
    robe: number;
    robe2: number;
    trim: number;
    skin: number[];
    hair: number;
    hat: "judge" | "turban" | "cap" | "band" | "bald" | "helm" | "veil" | "hairF" | "scarf";
    beard: number;
    fem?: boolean;
    /** REVISI v78: tunik/rok pendek selutut + betis telanjang (pekerja) */
    short?: boolean;
    /** REVISI v78: dada tanpa baju + celemek kulit (pandai logam, kuli) */
    bare?: boolean;
    /** REVISI v78: celemek di depan badan */
    apron?: number;
    /** REVISI v78: palet warna baju (dipilih per seed → warga tidak berseragam) */
    pal?: number[];
  }
> = {
  // HAKIM: jubah merah tua 3 tingkat berumbai emas, kerah dada emas, topi tinggi merah bergaris emas
  judge: {
    robe: 0x7a1a22,
    robe2: 0x5a1018,
    trim: 0xe0b048,
    skin: [0xc89a74, 0xb88660],
    hair: 0x2a1a10,
    hat: "judge",
    beard: 1.25,
  },
  // DEWAN TETUA: kaunakes krem berumbai coklat, selempang lazuardi, sorban krem
  elder: {
    robe: 0xe8dcc0,
    robe2: 0xc8b48c,
    trim: 0x2a56c8,
    skin: [0xc49670, 0xd0a47c, 0xb4845e],
    hair: 0xd8d0c4,
    hat: "turban",
    beard: 1.1,
  },
  // JURU TULIS ISTANA: linen putih panjang, kelim & selempang lazuardi, kepala plontos berikat lazuardi
  scribe: {
    robe: 0xf2ecdc,
    robe2: 0xd8d0bc,
    trim: 0x2456b8,
    skin: [0xd0a47c, 0xc49670, 0xdab08a],
    hair: 0x2a1a10,
    hat: "bald",
    beard: 0,
  },
  // PEJABAT ADMINISTRASI: jubah biru laut bertepi emas + selendang putih, ikat kepala lazuardi bercakram emas
  official: {
    robe: 0x2a5a8a,
    robe2: 0x1c3e64,
    trim: 0xe0b048,
    skin: [0xc89a74, 0xd4a880],
    hair: 0x22160e,
    hat: "band",
    beard: 0.7,
  },
  // KEPALA ADMINISTRASI NEGARA: ungu kerajaan berumbai emas, topi bulat emas
  chief: {
    robe: 0x5a2a6a,
    robe2: 0x3e1a4a,
    trim: 0xe8bc58,
    skin: [0xc89a74],
    hair: 0x1a120c,
    hat: "cap",
    beard: 1,
  },
  // BENDAHARA AGUNG: kuning safron + mantel bersulam emas, rantai segel silinder
  treasurer: {
    robe: 0xc8882a,
    robe2: 0x8a5a1a,
    trim: 0xf0c860,
    skin: [0xc49670],
    hair: 0x2a1a10,
    hat: "cap",
    beard: 1.15,
  },
  // JURU HITUNG PERBENDAHARAAN: oker berumbai coklat tua, sabuk emas, gelang lengan
  clerk: {
    robe: 0xb8862e,
    robe2: 0x7a5420,
    trim: 0xe0b048,
    skin: [0xd0a47c, 0xc49670, 0xdab08a],
    hair: 0x2a1a10,
    hat: "band",
    beard: 0.5,
  },
  // PENGAWAL BALAI: tunik merah selutut, rompi sisik perunggu, helm kerucut perunggu, tombak
  guard: {
    robe: 0x8a2020,
    robe2: 0x5a1414,
    trim: 0xb8863a,
    skin: [0xb88660, 0xc49670],
    hair: 0x1a120c,
    hat: "helm",
    beard: 0.8,
  },
  // PUSTAKAWATI / ARSIPARIS: gaun nila berpita emas, kerudung tipis krem
  librarian: {
    robe: 0x34407a,
    robe2: 0x242c5a,
    trim: 0xe0b048,
    skin: [0xe8c4a0, 0xdcb48e],
    hair: 0x2a1a10,
    hat: "veil",
    beard: 0,
    fem: true,
  },
  // REVISI v73 — PERAWAT: gaun linen putih berpita hijau herbal, kerudung putih
  nurse: {
    robe: 0xf4f0e6,
    robe2: 0xdcd6c6,
    trim: 0x4a8a4a,
    skin: [0xe8c4a0, 0xdcb48e, 0xd0a47c],
    hair: 0x2a1a10,
    hat: "veil",
    beard: 0,
    fem: true,
  },
  // TABIB / DOKTER: jubah putih panjang bertepi hijau tua, ikat kepala hijau
  doctor: {
    robe: 0xf0ece0,
    robe2: 0xcfc8b4,
    trim: 0x2e6a3a,
    skin: [0xc89a74, 0xd4a880],
    hair: 0x22160e,
    hat: "band",
    beard: 0.9,
  },
  // PASIEN: tunik krem polos tanpa hiasan
  patient: {
    robe: 0xd8ccb0,
    robe2: 0xbcae90,
    trim: 0xa89a7c,
    skin: [0xc49670, 0xd0a47c, 0xb4845e, 0xdab08a],
    hair: 0x2a1a10,
    hat: "bald",
    beard: 0.6,
  },
  // ---- REVISI v78
  // JURU GUDANG LUMBUNG: jubah zaitun panjang berpita emas, ikat kepala lazuardi, segel di dada
  steward: {
    robe: 0x5e6a3a,
    robe2: 0x434c28,
    trim: 0xe0b048,
    skin: [0xc89a74, 0xb88660],
    hair: 0x22160e,
    hat: "band",
    beard: 1.1,
  },
  // KULI ANGKUT: tunik pendek linen kasar, kaki telanjang, kepala plontos berikat kain
  porter: {
    robe: 0xc8b48a,
    robe2: 0xa8946a,
    trim: 0x8a6a3a,
    skin: [0xa87450, 0xb88660, 0x9a6a46],
    hair: 0x1a120c,
    hat: "bald",
    beard: 0.6,
    short: true,
    pal: [0xc8b48a, 0xb8a27a, 0xd0c098],
  },
  // KUSIR KERETA: tunik pendek oker berpita merah, ikat kepala
  driver: {
    robe: 0xa8783a,
    robe2: 0x7a5426,
    trim: 0xa02a22,
    skin: [0xb88660, 0xa87450],
    hair: 0x1a120c,
    hat: "band",
    beard: 0.9,
    short: true,
  },
  // WARGA PRIA (antrean jatah, penonton): tunik panjang berwarna tanah
  citizen: {
    robe: 0xb89a6a,
    robe2: 0x8a7048,
    trim: 0x7a5a32,
    skin: [0xc49670, 0xd0a47c, 0xb4845e],
    hair: 0x22160e,
    hat: "band",
    beard: 0.9,
    pal: [0xb89a6a, 0x8a6a4a, 0x6a7a8a, 0xa86a4a, 0xd4c4a0],
  },
  // WARGA WANITA: gaun panjang, kerudung kain berwarna
  citizenF: {
    robe: 0x9a5a4a,
    robe2: 0x7a4234,
    trim: 0xe0b048,
    skin: [0xe8c4a0, 0xdcb48e, 0xd0a47c],
    hair: 0x2a1a10,
    hat: "scarf",
    beard: 0,
    fem: true,
    pal: [0x9a5a4a, 0x4a6a8a, 0x7a6a3a, 0x8a4a6a, 0x5a7a5a],
  },
  // PEMBUAT BIR: tunik pendek krem + celemek coklat, plontos berikat
  brewer: {
    robe: 0xd8c8a4,
    robe2: 0xb8a884,
    trim: 0x8a5a2a,
    skin: [0xc49670, 0xb88660],
    hair: 0x1a120c,
    hat: "bald",
    beard: 1.2,
    short: true,
    apron: 0x7a5432,
  },
  // PENGUNJUNG KEDAI (pria): tunik panjang aneka warna, janggut
  drinker: {
    robe: 0x8a5a3a,
    robe2: 0x6a4228,
    trim: 0xe0b048,
    skin: [0xc49670, 0xd0a47c, 0xb4845e, 0xdab08a],
    hair: 0x22160e,
    hat: "band",
    beard: 1,
    pal: [0x8a5a3a, 0x4a5a7a, 0x7a3a3a, 0x5a6a4a, 0xa88a5a, 0x6a4a6a],
  },
  // PENGUNJUNG KEDAI (wanita): gaun berwarna, rambut ikal terurai
  drinkerF: {
    robe: 0x7a3a5a,
    robe2: 0x5a2a42,
    trim: 0xe0b048,
    skin: [0xe8c4a0, 0xdcb48e, 0xf0d0b4],
    hair: 0x2a1a10,
    hat: "hairF",
    beard: 0,
    fem: true,
    pal: [0x7a3a5a, 0x3a6a7a, 0x8a6a2a, 0x5a4a8a],
  },
  // PEMUSIK KEDAI: jubah merah berumbai emas, ikat kepala
  musician: {
    robe: 0x9a2a2a,
    robe2: 0x6a1a1a,
    trim: 0xe8bc58,
    skin: [0xc89a74, 0xd4a880],
    hair: 0x22160e,
    hat: "band",
    beard: 0.9,
  },
  // PEMBUAT TEMBIKAR: tunik pendek coklat tanah liat, celemek bernoda
  potter: {
    robe: 0x9a6a46,
    robe2: 0x7a5034,
    trim: 0x5a3a22,
    skin: [0xb88660, 0xa87450, 0xc49670],
    hair: 0x1a120c,
    hat: "bald",
    beard: 0.9,
    short: true,
    apron: 0xb07a54,
  },
  // PENENUN (wanita): gaun nila, kerudung krem
  weaver: {
    robe: 0x3a4a7a,
    robe2: 0x2a3660,
    trim: 0xe0b048,
    skin: [0xe8c4a0, 0xdcb48e, 0xd0a47c],
    hair: 0x2a1a10,
    hat: "veil",
    beard: 0,
    fem: true,
    pal: [0x3a4a7a, 0x8a3a3a, 0x6a5a2a],
  },
  // PENCELUP KAIN (wanita): gaun pendek merah madder + celemek, kerudung kain
  dyer: {
    robe: 0x8a2a2a,
    robe2: 0x6a1a1a,
    trim: 0x2a4a8a,
    skin: [0xdcb48e, 0xd0a47c],
    hair: 0x2a1a10,
    hat: "scarf",
    beard: 0,
    fem: true,
    apron: 0x3a4a7a,
  },
  // PANDAI LOGAM: dada telanjang, celemek kulit tebal, rok pendek, ikat kepala, janggut lebat
  smith: {
    robe: 0x5a4430,
    robe2: 0x3e2e20,
    trim: 0x8a6a3a,
    skin: [0xa87450, 0x9a6a46, 0xb88660],
    hair: 0x1a120c,
    hat: "band",
    beard: 1.25,
    short: true,
    bare: true,
    apron: 0x4a3222,
  },
};

const lathe = (pts: number[][], seg = 14) =>
  new THREE.LatheGeometry(
    pts.map(([r, y]) => new THREE.Vector2(r!, y!)),
    seg,
  );

/** badan atas (dada-bahu) */
function torso(Lg: L, c: number, fem = false) {
  if (fem)
    put(
      Lg,
      lathe([
        [0.18, 0.98],
        [0.19, 1.12],
        [0.215, 1.26],
        [0.215, 1.36],
        [0.17, 1.43],
        [0.09, 1.47],
        [0.001, 1.48],
      ]),
      c,
      Z,
      Z,
      [1, 1, 0.84],
    );
  else
    put(
      Lg,
      lathe([
        [0.2, 0.98],
        [0.205, 1.12],
        [0.232, 1.26],
        [0.242, 1.35],
        [0.2, 1.43],
        [0.1, 1.48],
        [0.058, 1.5],
      ]),
      c,
      Z,
      Z,
      [1, 1, 0.8],
    );
  for (const sd of [-1, 1])
    put(Lg, sph(0.085, 12, 8), c, [sd * (fem ? 0.2 : 0.22), 1.38, 0], Z, [1.2, 0.85, 1]);
}
/** lapisan rok berumbai (kaunakes) */
function flounce(Lg: L, y0: number, y1: number, r0: number, r1: number, c: number, fringe: number) {
  put(
    Lg,
    new THREE.CylinderGeometry(r0, r1, y1 - y0, 14, 1, true),
    c,
    [0, (y0 + y1) / 2, 0],
    Z,
    [1, 1, 0.84],
  );
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * TAU;
    put(
      Lg,
      cone(0.022, 0.07, 4),
      fringe,
      [Math.sin(a) * r1 * 0.99, y0 - 0.025, Math.cos(a) * r1 * 0.84 * 0.99],
      [PI, 0, 0],
    );
  }
}
/** rok panjang lurus (berdiri) */
function longSkirt(Lg: L, c: number, hem: number, rHem: number) {
  put(
    Lg,
    lathe([
      [0.001, 0.04],
      [rHem, 0.04],
      [rHem * 0.97, 0.16],
      [Math.max(0.215, rHem * 0.8), 0.5],
      [0.215, 0.86],
      [0.2, 1.0],
    ]),
    c,
    Z,
    Z,
    [1, 1, 0.84],
  );
  put(
    Lg,
    new THREE.TorusGeometry(rHem * 0.99, 0.024, 4, 16),
    hem,
    [0, 0.07, 0],
    [PI / 2, 0, 0],
    [1, 0.84, 1],
  );
}
/** rok duduk: pangkuan menutup paha ke depan + juntai depan ke mata kaki */
function seatedSkirt(Lg: L, c: number, hem: number) {
  put(
    Lg,
    lathe([
      [0.2, 0.62],
      [0.235, 0.74],
      [0.215, 0.86],
      [0.2, 1.0],
    ]),
    c,
    Z,
    Z,
    [1, 1, 0.84],
  );
  put(Lg, new THREE.BoxGeometry(0.46, 0.17, 0.5), c, [0, 0.6, 0.2]);
  put(Lg, new THREE.CylinderGeometry(0.085, 0.085, 0.46, 12), c, [0, 0.6, 0.45], [0, 0, PI / 2]);
  put(Lg, new THREE.BoxGeometry(0.44, 0.52, 0.1), c, [0, 0.31, 0.48], [0.06, 0, 0]);
  put(Lg, new THREE.BoxGeometry(0.45, 0.04, 0.12), hem, [0, 0.07, 0.5]);
}
/** REVISI v78: rok/tunik pendek selutut + betis & lutut telanjang (pekerja); duduk → paha ke depan */
function shortKilt(Lg: L, c: number, hem: number, skin: number, sit: boolean) {
  if (sit) {
    seatedSkirt(Lg, c, hem);
    return;
  }
  for (const sd of [-1, 1]) {
    put(Lg, cyl(0.07, 0.056, 0.5, 12), skin, [sd * 0.1, 0.3, 0]);
    put(Lg, sph(0.072, 10, 8), skin, [sd * 0.1, 0.56, 0.005], Z, [1, 0.9, 1]);
  }
  put(
    Lg,
    lathe([
      [0.001, 0.52],
      [0.27, 0.52],
      [0.26, 0.6],
      [0.23, 0.8],
      [0.215, 0.92],
      [0.2, 1.0],
    ]),
    c,
    Z,
    Z,
    [1, 1, 0.84],
  );
  put(
    Lg,
    new THREE.TorusGeometry(0.265, 0.02, 4, 16),
    hem,
    [0, 0.54, 0],
    [PI / 2, 0, 0],
    [1, 0.84, 1],
  );
}
function feet(Lg: L, skin: number, sit: boolean) {
  for (const sd of [-1, 1]) {
    const z = sit ? 0.52 : 0.06;
    put(Lg, sph(0.05, 10, 6), skin, [sd * 0.1, 0.045, z + 0.03], Z, [1, 0.5, 2]);
    put(Lg, new THREE.BoxGeometry(0.11, 0.025, 0.25), 0x4a2e18, [sd * 0.1, 0.013, z + 0.04]);
  }
}

/** bangun badan statis satu staf (lokal, menghadap +z); kembalikan tinggi bahu & tangan untuk benda yang dipegang */
function buildBody(Lg: L, Lf: L, sp: StaffSpec) {
  const U = UNI[sp.kind],
    r = (k: number) => (((Math.sin(sp.seed * 12.9898 + k * 78.233) * 43758.5453) % 1) + 1) % 1;
  const skin = U.skin[Math.floor(r(1) * U.skin.length)]!;
  // REVISI v78: warna baju dari palet (warga beragam), kain kedua = nuansa lebih gelap
  const robe = U.pal ? U.pal[Math.floor(r(7) * U.pal.length)]! : U.robe;
  const robe2 = U.pal ? new THREE.Color(robe).multiplyScalar(0.74).getHex() : U.robe2;
  const dy = sp.sit ? -0.3 : 0;
  const up: L = [];
  // REVISI v72: PENGAWAL BALAI = prajurit Uruk sungguhan (sama gagahnya dengan prajurit patroli kota): zirah sisik,
  //  pauldron perunggu, jubah lazuardi, perisai bundar beroset, helm kerucut berjambul, tombak tegak di tangan kanan.
  if (sp.kind === "guard") {
    const SK = skin,
      BR = 0xc0903a,
      GL = 0xe0b048,
      RD = 0xa01818;
    for (const sd of [-1, 1]) {
      put(Lg, cyl(0.078, 0.062, 0.55, 12), SK, [sd * 0.1, 0.3, 0]);
      put(Lg, cyl(0.088, 0.078, 0.24, 12), BR, [sd * 0.1, 0.2, 0.01]);
      put(Lg, new THREE.BoxGeometry(0.12, 0.08, 0.24), 0x5a3a20, [sd * 0.1, 0.04, 0.04]);
    }
    addWarriorBody(Lg, { tunic: 0x8a1c1c, cape: 0x2a3e8a, skin: SK, bronze: BR, gold: GL });
    addWarriorHead(Lg, {
      cy: 1.66,
      skin: SK,
      bronze: BR,
      gold: GL,
      crest: RD,
      beard: 0x1e140c,
      v: 1,
    });
    addSpearArm(Lg, { skin: SK, gold: GL, crest: RD });
    // pedang pendek bersarung di pinggang kiri
    put(Lg, new THREE.BoxGeometry(0.05, 0.42, 0.09), 0x4a2e1a, [0.24, 0.78, 0.06], [0, 0, 0.15]);
    put(Lg, cyl(0.03, 0.03, 0.12, 8), GL, [0.27, 1.02, 0.06], [0, 0, 0.15]);
    Lf.push(faceDecalGeometry(warriorHeadShape(1.66), FACE_CELL.warrior, 16));
    return { dy: 0, skin };
  }
  // ---- BADAN BAWAH
  if (U.short) {
    shortKilt(Lg, robe, U.trim, skin, sp.sit);
    feet(Lg, skin, sp.sit);
  } else if (sp.sit) {
    seatedSkirt(Lg, robe, U.fem ? U.trim : robe2);
    feet(Lg, skin, true);
  } else if (
    sp.kind === "judge" ||
    sp.kind === "elder" ||
    sp.kind === "chief" ||
    sp.kind === "treasurer"
  ) {
    flounce(Lg, 0.06, 0.4, 0.27, 0.33, U.robe, U.trim);
    flounce(Lg, 0.38, 0.68, 0.235, 0.29, U.robe2, U.trim);
    flounce(Lg, 0.66, 0.98, 0.205, 0.25, U.robe, U.trim);
    feet(Lg, skin, false);
  } else {
    longSkirt(Lg, robe, U.fem || sp.kind === "scribe" ? U.trim : robe2, U.fem ? 0.36 : 0.3);
    feet(Lg, skin, false);
  }
  // ---- BADAN ATAS (bergeser turun bila duduk)
  torso(up, U.bare ? skin : robe, U.fem);
  // REVISI v78: celemek (pandai logam: kulit tebal setinggi dada; lainnya: pinggang ke lutut) & sabuk
  if (U.apron !== undefined) {
    if (U.bare) {
      put(up, new THREE.BoxGeometry(0.36, 0.72, 0.035), U.apron, [0, 1.02, 0.205], [-0.05, 0, 0]);
      for (const sd of [-1, 1])
        put(up, cyl(0.012, 0.012, 0.34, 5), U.apron, [sd * 0.13, 1.42, 0.12], [0.5, 0, sd * 0.35]);
    } else
      put(up, new THREE.BoxGeometry(0.34, 0.5, 0.03), U.apron, [0, 0.84, 0.215], [-0.08, 0, 0]);
    put(up, cyl(0.206, 0.208, 0.05, 14), U.trim, [0, 0.99, 0], Z, [1, 1, 0.82]);
  }
  if (U.pal && !U.fem) put(up, cyl(0.206, 0.208, 0.05, 14), U.trim, [0, 0.99, 0], Z, [1, 1, 0.82]);
  if (U.fem && U.pal) {
    // selendang menyilang dada (warga & pengunjung wanita)
    for (let k = 0; k < 12; k++) {
      const u = k / 11;
      put(
        up,
        new THREE.BoxGeometry(0.07, 0.06, 0.02),
        U.trim,
        [0.16 - u * 0.32, 1.42 - u * 0.42, 0.19 + Math.sin(u * PI) * 0.02],
        [0.1, 0, 0.75],
      );
    }
  }
  if (
    sp.sit &&
    (sp.kind === "judge" || sp.kind === "elder" || sp.kind === "chief" || sp.kind === "treasurer")
  )
    flounce(up, 0.66, 0.98, 0.205, 0.25, U.robe, U.trim);
  // seragam per jabatan
  switch (sp.kind) {
    case "judge":
      put(
        up,
        new THREE.SphereGeometry(0.29, 18, 8, 0, TAU, 0, PI * 0.34),
        U.robe2,
        [0, 1.34, 0],
        Z,
        [1.02, 0.6, 0.84],
      );
      put(
        up,
        new THREE.TorusGeometry(0.14, 0.035, 4, 14),
        U.trim,
        [0, 1.46, 0.02],
        [PI / 2 - 0.2, 0, 0],
        [1.25, 1, 1],
      );
      for (let k = 0; k < 11; k++) {
        const a = -1.2 + (k / 10) * 2.4;
        put(up, sph(0.02, 6, 5), k % 2 ? 0x2a56c8 : 0xd88a30, [
          Math.sin(a) * 0.17,
          1.42 - Math.cos(a) * 0.02,
          0.05 + Math.cos(a) * 0.13,
        ]);
      }
      put(up, cyl(0.215, 0.215, 0.07, 14), U.trim, [0, 1.0, 0], Z, [1, 1, 0.82]);
      break;
    case "elder":
      for (let k = 0; k < 16; k++) {
        const u = k / 15;
        put(
          up,
          new THREE.BoxGeometry(0.08, 0.07, 0.024),
          U.trim,
          [0.18 - u * 0.38, 1.42 - u * 0.5, 0.2 + Math.sin(u * PI) * 0.02],
          [0.1, 0, 0.78],
        );
      }
      put(
        up,
        new THREE.SphereGeometry(0.27, 16, 8, 0, TAU, 0, PI * 0.3),
        U.robe2,
        [0, 1.36, 0],
        Z,
        [1, 0.5, 0.82],
      );
      break;
    case "scribe":
      for (let k = 0; k < 16; k++) {
        const u = k / 15;
        put(
          up,
          new THREE.BoxGeometry(0.075, 0.065, 0.022),
          U.trim,
          [-0.18 + u * 0.38, 1.42 - u * 0.48, 0.2 + Math.sin(u * PI) * 0.02],
          [0.1, 0, -0.78],
        );
      }
      put(up, cyl(0.21, 0.212, 0.06, 14), U.trim, [0, 0.99, 0], Z, [1, 1, 0.82]);
      // tempat stylus buluh di sabuk
      put(up, cyl(0.025, 0.025, 0.26, 6), 0xc8a86a, [0.17, 0.95, 0.12], [0.2, 0, 0.3]);
      break;
    // REVISI v73: perawat (celemek linen + sabuk hijau), tabib (selempang hijau + kantong herbal), pasien (sabuk tali)
    case "nurse":
      put(up, new THREE.BoxGeometry(0.3, 0.5, 0.03), 0xffffff, [0, 0.98, 0.2], [-0.06, 0, 0]);
      put(up, cyl(0.205, 0.207, 0.06, 14), U.trim, [0, 1.0, 0], Z, [1, 1, 0.82]);
      break;
    case "doctor":
      for (let k = 0; k < 16; k++) {
        const u = k / 15;
        put(
          up,
          new THREE.BoxGeometry(0.075, 0.065, 0.022),
          U.trim,
          [0.18 - u * 0.38, 1.42 - u * 0.48, 0.2 + Math.sin(u * PI) * 0.02],
          [0.1, 0, 0.78],
        );
      }
      put(up, cyl(0.212, 0.214, 0.07, 14), U.trim, [0, 0.99, 0], Z, [1, 1, 0.82]);
      put(up, sph(0.07, 8, 6), 0x7a5a30, [-0.2, 0.9, 0.08], Z, [1, 1.2, 0.7]);
      break;
    case "patient":
      put(up, cyl(0.205, 0.207, 0.04, 14), 0x8a7a5a, [0, 1.0, 0], Z, [1, 1, 0.82]);
      break;
    case "official":
    case "clerk":
      put(
        up,
        new THREE.CylinderGeometry(0.24, 0.3, 0.5, 18, 1, true, PI * 0.2, PI * 1.6),
        sp.kind === "official" ? 0xf0e8d8 : U.robe2,
        [0, 1.22, 0],
        Z,
        [1, 1, 0.82],
      );
      put(up, cyl(0.21, 0.212, 0.07, 14), U.trim, [0, 0.99, 0], Z, [1, 1, 0.82]);
      put(up, new THREE.BoxGeometry(0.06, 0.06, 0.02), 0x2a56c8, [0, 0.99, 0.185]);
      break;
    case "chief":
    case "treasurer":
      put(
        up,
        new THREE.SphereGeometry(0.3, 18, 8, 0, TAU, 0, PI * 0.36),
        U.robe2,
        [0, 1.33, 0],
        Z,
        [1.03, 0.62, 0.84],
      );
      put(
        up,
        new THREE.TorusGeometry(0.15, 0.022, 4, 14),
        U.trim,
        [0, 1.42, 0.03],
        [PI / 2 - 0.5, 0, 0],
        [1.2, 1.5, 1],
      );
      // segel silinder (lambang jabatan) tergantung di dada
      put(
        up,
        cyl(0.035, 0.035, 0.11, 10),
        sp.kind === "treasurer" ? 0x2a56c8 : 0xe8bc58,
        [0, 1.22, 0.215],
      );
      put(up, cyl(0.215, 0.215, 0.07, 14), U.trim, [0, 1.0, 0], Z, [1, 1, 0.82]);
      break;
    case "librarian":
      put(up, cyl(0.19, 0.19, 0.07, 14), U.trim, [0, 1.0, 0], Z, [1, 1, 0.84]);
      for (let r2 = 0; r2 < 2; r2++)
        for (let k = 0; k < 11; k++) {
          const a = -1.2 + (k / 10) * 2.4;
          put(up, sph(0.014, 6, 5), (k + r2) % 2 ? 0x2a56c8 : 0xe0b048, [
            Math.sin(a) * (0.1 + r2 * 0.03),
            1.44 - r2 * 0.035,
            0.06 + Math.cos(a) * (0.07 + r2 * 0.03),
          ]);
        }
      break;
  }
  // ---- KEPALA
  const fem = !!U.fem;
  const H: HeadShape = fem
    ? { cy: 1.6, cz: 0.005, rx: 0.113, ry: 0.133, rz: 0.124, slim: 1 }
    : HEAD;
  addSmoothHead(up, H, skin);
  const top = H.cy + H.ry;
  // REVISI v80: semua topi/pita/kerudung dicatat dari sini → bagian yang menutupi wajah dipangkas (lihat trimFace di bawah)
  const hatStart = up.length;
  switch (U.hat) {
    case "judge":
      addMaleHair(up, H, U.hair);
      put(up, cyl(0.128, 0.138, 0.3, 14), U.robe, [0, top + 0.08, -0.01]);
      for (const y of [top - 0.02, top + 0.2])
        put(
          up,
          new THREE.TorusGeometry(0.136, 0.016, 4, 14),
          U.trim,
          [0, y, -0.01],
          [PI / 2, 0, 0],
        );
      put(up, sph(0.03, 8, 6), 0x2a56c8, [0, top + 0.06, 0.13]);
      break;
    case "turban":
      put(
        up,
        new THREE.TorusGeometry(0.12, 0.05, 4, 14),
        0xf0e6d0,
        [0, top - 0.005, -0.01],
        [PI / 2, 0, 0],
        [1, 1.1, 1],
      );
      put(up, sph(0.12, 14, 8), 0xe8dcc4, [0, top + 0.0, -0.01], Z, [1, 0.6, 1.05]);
      break;
    case "cap":
      addMaleHair(up, H, U.hair);
      put(
        up,
        new THREE.SphereGeometry(0.135, 16, 8, 0, TAU, 0, PI * 0.5),
        sp.kind === "treasurer" ? 0xe0a83a : 0xe8bc58,
        [0, top - 0.03, -0.01],
        Z,
        [1, 0.62, 1.04],
      );
      put(
        up,
        new THREE.TorusGeometry(0.133, 0.02, 4, 14),
        0xf6d070,
        [0, top - 0.03, -0.01],
        [PI / 2, 0, 0],
      );
      break;
    case "band":
      addMaleHair(up, H, U.hair);
      put(
        up,
        new THREE.TorusGeometry(0.135, 0.018, 4, 14),
        0x2a56c8,
        [0, top - 0.032, -0.005],
        [PI / 2, 0, 0],
        [1, 1.06, 1],
      );
      put(up, cyl(0.03, 0.03, 0.012, 12), 0xe8bc58, [0, top - 0.032, 0.122], [PI / 2, 0, 0]);
      break;
    case "bald":
      put(
        up,
        new THREE.TorusGeometry(0.133, 0.012, 4, 14),
        U.trim,
        [0, top - 0.032, -0.005],
        [PI / 2, 0, 0],
        [1, 1.06, 1],
      );
      break;
    case "helm":
      put(up, cone(0.142, 0.28, 18), 0xc89a48, [0, top + 0.06, -0.01]);
      put(
        up,
        new THREE.TorusGeometry(0.138, 0.02, 4, 14),
        0xa07028,
        [0, top - 0.035, -0.01],
        [PI / 2, 0, 0],
      );
      put(
        up,
        new THREE.CylinderGeometry(0.14, 0.15, 0.12, 18, 1, true, PI * 0.65, PI * 0.7),
        0xb8863a,
        [0, top - 0.12, -0.01],
      );
      break;
    case "hairF":
      addWavyHair(up, H, U.hair, 1);
      put(
        up,
        new THREE.TorusGeometry(0.128, 0.012, 4, 16),
        U.trim,
        [0, H.cy + 0.1, -0.01],
        [PI / 2 - 0.2, 0, 0],
      );
      break;
    case "scarf":
      // kerudung kain berwarna (warna kain kedua) menutup rambut, menjuntai ke bahu
      put(
        up,
        new THREE.SphereGeometry(0.15, 18, 10, 0, TAU, 0, PI * 0.55),
        robe2,
        [0, H.cy + 0.02, -0.015],
        Z,
        [1, 1.05, 1.02],
      );
      put(
        up,
        new THREE.CylinderGeometry(0.14, 0.22, 0.42, 18, 1, true, PI * 0.72, PI * 0.56),
        robe2,
        [0, H.cy - 0.2, -0.03],
      );
      put(
        up,
        new THREE.TorusGeometry(0.14, 0.012, 4, 14),
        U.trim,
        [0, H.cy + 0.1, -0.01],
        [PI / 2 - 0.2, 0, 0],
      );
      break;
    case "veil":
      put(
        up,
        new THREE.SphereGeometry(0.15, 18, 10, 0, TAU, 0, PI * 0.55),
        0xeee2c8,
        [0, H.cy + 0.02, -0.015],
        Z,
        [1, 1.05, 1.02],
      );
      put(
        up,
        new THREE.CylinderGeometry(0.14, 0.24, 0.62, 18, 1, true, PI * 0.72, PI * 0.56),
        0xeee2c8,
        [0, H.cy - 0.28, -0.03],
      );
      put(
        up,
        new THREE.TorusGeometry(0.14, 0.014, 4, 14),
        U.trim,
        [0, H.cy + 0.1, -0.01],
        [PI / 2 - 0.2, 0, 0],
      );
      break;
  }
  // REVISI v80: WAJAH BERSIH seperti warga kota — dulu pita/topi/kerudung melingkar SETINGGI ALIS & MATA (top−0,06 dan
  //  cincin miring di cy+0,07) sehingga dari depan tampak seperti KACAMATA. Kini pita dinaikkan ke garis rambut &
  //  setiap segitiga topi yang jatuh di jendela wajah (alis–dagu) dibuang, sama seperti rambut warga yang sudah matang.
  trimFace(up, hatStart, H, 0.09);
  if (U.beard > 0 && r(3) > 0.15)
    addBeard(up, H, U.hat === "turban" ? 0xe0d8cc : U.hair, U.beard * (0.8 + r(4) * 0.4));
  // ---- benda yang dipegang / dibawa (statis)
  if (sp.act === "hold") {
    put(up, new THREE.BoxGeometry(0.26, 0.34, 0.05), 0xc89a6a, [0, 1.12, 0.3], [-0.5, 0, 0]);
    put(up, new THREE.BoxGeometry(0.22, 0.02, 0.04), 0x9a6a3a, [0, 1.2, 0.32], [-0.5, 0, 0]);
  }
  // REVISI v78: karung gandum dipanggul di bahu kanan (+x) — lengan kanan menahan di atas bahu
  if (sp.act === "carry") {
    put(up, sph(0.24, 14, 10), 0xd8c49a, [0.2, 1.6, -0.02], [0, 0, 0.5], [1.35, 0.72, 0.85]);
    put(
      up,
      new THREE.TorusGeometry(0.06, 0.02, 4, 10),
      0x8a6a3a,
      [0.43, 1.73, -0.02],
      [0, PI / 2, 0.4],
    );
  }
  // REVISI v78: kecapi (pemusik "play") di pangkuan & rebana ("drum")
  if (sp.act === "play") {
    for (const sd of [-1, 1])
      put(up, cyl(0.025, 0.03, 0.62, 8), 0x8a5a2a, [sd * 0.17, 1.02, 0.34], [-0.25, 0, -sd * 0.18]);
    put(up, new THREE.BoxGeometry(0.46, 0.05, 0.06), 0x6a4020, [0, 1.3, 0.27], [-0.25, 0, 0]);
    put(up, new THREE.BoxGeometry(0.4, 0.2, 0.12), 0x9a6a3a, [0, 0.78, 0.4], [-0.25, 0, 0]);
    put(up, sph(0.05, 8, 6), 0xe0b048, [0, 0.9, 0.47]);
    for (let k = 0; k < 7; k++)
      put(up, cyl(0.004, 0.004, 0.46, 3), 0xf0e0b8, [-0.12 + k * 0.04, 1.06, 0.33], [-0.25, 0, 0]);
  }
  if (sp.act === "drum") {
    put(up, cyl(0.21, 0.21, 0.07, 22), 0xe8d8b0, [0, 1.0, 0.36], [PI / 2 - 0.5, 0, 0]);
    put(up, new THREE.TorusGeometry(0.21, 0.025, 5, 22), 0x8a5a2a, [0, 1.0, 0.36], [-0.5, 0, 0]);
  }
  for (const g of up) g.translate(0, dy, 0);
  Lg.push(...up);
  // wajah
  const cell = fem
    ? FACE_CELL.female + Math.floor(r(5) * 4)
    : sp.kind === "steward"
      ? FACE_CELL.noble
      : sp.kind === "elder" || sp.kind === "judge"
        ? r(5) > 0.5
          ? FACE_CELL.elder
          : FACE_CELL.noble
        : sp.kind === "chief" || sp.kind === "treasurer"
          ? FACE_CELL.noble
          : FACE_CELL.male + Math.floor(r(5) * 4);
  const fg = faceDecalGeometry(H, cell, 16); // REVISI v80: 10 → 16 segmen (wajah halus, tak bersudut)
  fg.translate(0, dy, 0);
  Lf.push(fg);
  return { dy, skin };
}

/** pose lengan per aksi: [ayun X, buka Z, siku] untuk sisi sd (+1 / −1) */
function armPose(act: StaffAct, sd: number, t: number, ph: number, out: number[]) {
  let sw = 0.05,
    ab = sd * 0.07,
    el = 0.18;
  switch (act) {
    case "write": {
      const wr = sd > 0;
      sw = -0.42 + (wr ? Math.sin(t * 5.5 + ph) * 0.05 : 0);
      ab = -sd * 0.16 + (wr ? Math.sin(t * 7.3 + ph) * 0.05 : 0);
      el = 1.2 + (wr ? Math.sin(t * 6.1 + ph) * 0.08 : 0);
      break;
    }
    case "read": {
      const turn = sd > 0 ? Math.max(0, Math.sin(t * 0.45 + ph) - 0.8) * 4 : 0;
      sw = -0.36 - turn * 0.25;
      ab = -sd * 0.2 + turn * 0.3 * -sd;
      el = 1.3 - turn * 0.3;
      break;
    }
    case "count":
      sw = -0.5 + Math.sin(t * 2.2 + ph + (sd > 0 ? 0 : PI)) * 0.09;
      ab = -sd * 0.14;
      el = 1.05 + Math.sin(t * 2.2 + ph + (sd > 0 ? 0 : PI)) * 0.12;
      break;
    case "listen":
      sw = -0.32;
      ab = -sd * 0.12;
      el = 1.05 + Math.sin(t * 0.6 + ph + sd) * 0.04;
      break;
    case "gesture": {
      const c = (t * 0.32 + ph) % 1,
        g = Math.sin(c * PI);
      if (sd > 0) {
        sw = -0.6 - g * 0.75;
        ab = sd * (0.15 + g * 0.25);
        el = 0.9 - g * 0.45;
      } else {
        sw = -0.15;
        ab = sd * 0.1;
        el = 1.3;
      }
      break;
    }
    case "point":
      if (sd > 0) {
        sw = -0.95 + Math.sin(t * 0.9 + ph) * 0.12;
        ab = -sd * 0.05 + Math.sin(t * 0.7 + ph) * 0.15;
        el = 0.35;
      } else {
        sw = -0.25;
        ab = -sd * 0.25;
        el = 1.5;
      }
      break;
    case "hold":
      sw = -0.28;
      ab = -sd * 0.22;
      el = 1.62;
      break;
    case "spear":
      if (sd > 0) {
        sw = -0.3;
        ab = sd * 0.08;
        el = 1.1;
      } else {
        sw = 0.04;
        ab = sd * 0.08;
        el = 0.2;
      }
      break;
    // ---- REVISI v78
    case "drink": {
      // gelas bertumpu di meja, sesekali diangkat ke mulut (tangan kanan); tangan kiri di meja / berisyarat
      const c = (t * 0.11 + ph * 0.13) % 1,
        lift = c > 0.62 && c < 0.86 ? Math.sin(((c - 0.62) / 0.24) * PI) : 0;
      if (sd > 0) {
        sw = -0.5 - lift * 0.55;
        ab = -sd * (0.12 + lift * 0.22);
        el = 1.05 + lift * 1.05;
      } else {
        const g = Math.max(0, Math.sin(t * 0.9 + ph)) * 0.5;
        sw = -0.45 - g * 0.4;
        ab = -sd * 0.18 + sd * g * 0.3;
        el = 1.15 - g * 0.4;
      }
      break;
    }
    case "clap": {
      const c = (t * 0.2 + ph) % 1,
        on = c < 0.55 ? 1 : 0,
        k = on * (0.5 + 0.5 * Math.sin(t * 15 + ph));
      sw = -0.7 - on * 0.15;
      ab = -sd * (0.18 + k * 0.16);
      el = 1.25 - k * 0.1;
      break;
    }
    case "hammer": {
      if (sd > 0) {
        // ayun naik pelan → hantam cepat ke landasan (±0.95 dtk)
        const c = (t * 1.05 + ph) % 1,
          lift = c < 0.7 ? Math.sin((c / 0.7) * (PI / 2)) : 1 - (c - 0.7) / 0.3;
        sw = -0.35 - lift * 1.5;
        ab = -sd * 0.12;
        el = 0.45 + lift * 1.1;
      } else {
        sw = -0.62;
        ab = -sd * 0.22;
        el = 0.95;
      }
      break;
    }
    case "pump": {
      const k = 0.5 + 0.5 * Math.sin(t * 2.6 + ph);
      sw = -0.35 - k * 0.35;
      ab = -sd * 0.1;
      el = 0.7 + k * 0.45;
      break;
    }
    case "wheel":
      sw = -0.72 + Math.sin(t * 1.7 + ph + sd) * 0.04;
      ab = -sd * 0.3;
      el = 1.05 + Math.sin(t * 2.3 + ph + sd * 0.7) * 0.07;
      break;
    case "weave": {
      const k = Math.sin(t * 1.3 + ph);
      sw = -0.85 + (sd > 0 ? k : -k) * 0.08;
      ab = -sd * 0.22 + k * 0.26;
      el = 0.75 + Math.abs(k) * 0.2;
      break;
    }
    case "stir":
      sw = -0.78 + Math.sin(t * 1.6 + ph) * 0.16;
      ab = -sd * 0.18 + Math.cos(t * 1.6 + ph) * 0.16;
      el = 0.95 + Math.sin(t * 1.6 + ph + 1) * 0.12;
      break;
    case "play":
      if (sd > 0) {
        sw = -0.58 + Math.sin(t * 5.2 + ph) * 0.05;
        ab = -sd * 0.38 + Math.sin(t * 7.4 + ph) * 0.07;
        el = 1.25 + Math.sin(t * 5.2 + ph) * 0.1;
      } else {
        sw = -0.78;
        ab = -sd * 0.1;
        el = 1.5 + Math.sin(t * 2.1 + ph) * 0.05;
      }
      break;
    case "drum": {
      const hit = Math.max(0, Math.sin(t * 6.4 + ph + (sd > 0 ? 0 : PI)));
      sw = -0.62 - hit * 0.22;
      ab = -sd * 0.2;
      el = 1.25 + hit * 0.25;
      break;
    }
    case "reins":
      sw = -0.55 + Math.sin(t * 1.4 + ph) * 0.03;
      ab = -sd * 0.12;
      el = 1.15 + Math.sin(t * 1.4 + ph + sd) * 0.04;
      break;
    case "carry":
      if (sd > 0) {
        sw = -2.55;
        ab = sd * 0.18;
        el = 2.15;
      } else {
        sw = 0.08 + Math.sin(t * 1.2 + ph) * 0.02;
        ab = sd * 0.1;
        el = 0.25;
      }
      break;
    case "idle":
    default:
      sw = 0.04 + Math.sin(t * 1.2 + ph) * 0.015;
      ab = sd * 0.08;
      el = 0.2;
  }
  out[0] = sw;
  out[1] = ab;
  out[2] = el;
}

const _m = new THREE.Matrix4(),
  _a = new THREE.Matrix4(),
  _b = new THREE.Matrix4(),
  _t = new THREE.Matrix4(),
  _v = new THREE.Vector3(),
  _q = new THREE.Quaternion(),
  _s = new THREE.Vector3(1, 1, 1),
  _col = new THREE.Color(),
  _pose = [0, 0, 0];
function figMatrix(sp: StaffSpec, out: THREE.Matrix4) {
  out.compose(
    _v.set(sp.x, sp.y, sp.z),
    _q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), sp.yaw),
    _s,
  );
  // REVISI v73: berbaring → diputar −90° pada sumbu X lokal (muka menghadap ke atas), punggung 0,2 m di atas kasur
  if (sp.lie) out.multiply(_t.makeTranslation(0, 0.2, 0)).multiply(_a.makeRotationX(-PI / 2));
  return out;
}
/** matriks lengan atas & bawah satu sisi (k 0 = +x) */
function armMats(
  sp: StaffSpec,
  M: THREE.Matrix4,
  dy: number,
  k: number,
  t: number,
  ph: number,
  up: THREE.Matrix4,
  fore: THREE.Matrix4,
) {
  const sd = k ? -1 : 1;
  armPose(sp.act, sd, t, ph, _pose);
  up.copy(M)
    .multiply(_t.makeTranslation(sd * 0.25, 1.38 + dy, 0))
    .multiply(_a.makeRotationX(_pose[0]!))
    .multiply(_b.makeRotationZ(_pose[1]!));
  fore
    .copy(up)
    .multiply(_t.makeTranslation(0, -0.29, 0))
    .multiply(_a.makeRotationX(-_pose[2]!));
}

export interface StaffGroup {
  group: THREE.Group;
  update(t: number): void;
}
/** bangun semua staf satu ruang → 1 mesh badan + 1 mesh wajah + 2 InstancedMesh lengan */
export function buildStaff(specs: StaffSpec[], bodyMat: THREE.Material): StaffGroup {
  const group = new THREE.Group();
  group.name = "uruk-gov-staff";
  const Lb: L = [],
    Lf: L = [];
  const meta: { M: THREE.Matrix4; dy: number; skin: number; ph: number }[] = [];
  for (const sp of specs) {
    const Lg: L = [],
      Lface: L = [];
    const { dy, skin } = buildBody(Lg, Lface, sp);
    const M = figMatrix(sp, new THREE.Matrix4());
    // benda tangan statis (tombak pengawal) di posisi telapak kanan
    if (sp.act === "spear" && sp.kind !== "guard") {
      const up = new THREE.Matrix4(),
        fore = new THREE.Matrix4();
      armMats(sp, new THREE.Matrix4(), dy, 0, 0, 0, up, fore);
      const hand = new THREE.Vector3(0, -0.33, 0.01).applyMatrix4(fore);
      put(Lg, cyl(0.022, 0.026, 2.6, 8), 0x6a4426, [hand.x, 1.15, hand.z + 0.02]);
      put(Lg, cone(0.05, 0.28, 8), 0xd8c088, [hand.x, 2.58, hand.z + 0.02]);
      put(Lg, cyl(0.035, 0.03, 0.08, 8), 0xb8863a, [hand.x, 2.42, hand.z + 0.02]);
    }
    const g = merge(Lg);
    g.applyMatrix4(M);
    Lb.push(g);
    for (const f of Lface) {
      // wajah memakai UV atlas → pertahankan atribut uv
      f.applyMatrix4(M);
      Lf.push(f);
    }
    meta.push({ M, dy, skin, ph: sp.seed * 1.37 });
  }
  if (Lb.length) {
    const body = new THREE.Mesh(merge(Lb), bodyMat);
    body.name = "gov-staff-body";
    group.add(body);
  }
  if (Lf.length) {
    const fm = new THREE.Mesh(mergeFaces(Lf), faceMaterial());
    fm.name = "npc-face";
    fm.renderOrder = 2;
    group.add(fm);
  }
  const G = partGeos();
  const cm = crowdMaterial();
  const N = specs.length * 2;
  const upI = new THREE.InstancedMesh(G.upArm, cm, Math.max(1, N)),
    foreI = new THREE.InstancedMesh(G.foreArm, cm, Math.max(1, N));
  upI.name = "gov-staff-uparm";
  foreI.name = "gov-staff-forearm";
  upI.frustumCulled = foreI.frustumCulled = false;
  group.add(upI, foreI);
  // REVISI v78: benda tangan yang ikut bergerak (gelas bir, palu, penjepit, dayung) — 1 InstancedMesh per jenis
  const propSlots: { i: number; mesh: THREE.InstancedMesh; j: number }[] = [];
  {
    const byKind = new Map<StaffProp, number[]>();
    specs.forEach((sp, i) => {
      if (!sp.prop) return;
      let a = byKind.get(sp.prop);
      if (!a) byKind.set(sp.prop, (a = []));
      a.push(i);
    });
    const pm = new THREE.MeshLambertMaterial({ vertexColors: true });
    for (const [k, ids] of byKind) {
      const mesh = new THREE.InstancedMesh(propGeo(k), pm, ids.length);
      mesh.name = `gov-staff-prop-${k}`;
      mesh.frustumCulled = false;
      group.add(mesh);
      ids.forEach((i, j) => propSlots.push({ i, mesh, j }));
    }
  }
  const P = new THREE.Matrix4();
  const U = new THREE.Matrix4(),
    F = new THREE.Matrix4();
  const update = (t: number) => {
    for (let i = 0; i < specs.length; i++) {
      const sp = specs[i]!,
        m = meta[i]!;
      _col.setHex(m.skin);
      for (let k = 0; k < 2; k++) {
        if (sp.kind === "guard") {
          // lengan pengawal sudah bagian badan prajurit (perisai & tombak) → lengan instans disembunyikan
          U.makeScale(0, 0, 0);
          F.makeScale(0, 0, 0);
        } else armMats(sp, m.M, m.dy, k, t, m.ph, U, F);
        upI.setMatrixAt(i * 2 + k, U);
        foreI.setMatrixAt(i * 2 + k, F);
        upI.setColorAt(i * 2 + k, _col);
        foreI.setColorAt(i * 2 + k, _col);
      }
    }
    for (const ps of propSlots) {
      const sp = specs[ps.i]!,
        m = meta[ps.i]!;
      armMats(sp, m.M, m.dy, 0, t, m.ph, U, F);
      // telapak kanan = ujung lengan bawah (y −0.33); benda tegak lurus lengan bawah menghadap depan
      P.copy(F).multiply(_t.makeTranslation(0, -0.33, 0.02));
      ps.mesh.setMatrixAt(ps.j, P);
      ps.mesh.instanceMatrix.needsUpdate = true;
    }
    upI.count = foreI.count = N;
    upI.instanceMatrix.needsUpdate = foreI.instanceMatrix.needsUpdate = true;
    if (upI.instanceColor) upI.instanceColor.needsUpdate = true;
    if (foreI.instanceColor) foreI.instanceColor.needsUpdate = true;
  };
  update(0);
  return { group, update };
}

/** REVISI v78: geometri benda tangan (lokal telapak: lengan bawah sepanjang −y, depan +z) */
function propGeo(k: StaffProp) {
  const L: L = [];
  switch (k) {
    case "cup":
      // gelas bir tanah liat bergagang + sedotan buluh (cara minum bir Sumeria)
      put(L, cyl(0.055, 0.045, 0.13, 14), 0xb07a4a, [0, -0.02, 0.05]);
      put(L, cyl(0.048, 0.048, 0.01, 14), 0xd8a848, [0, 0.045, 0.05]);
      put(
        L,
        new THREE.TorusGeometry(0.03, 0.009, 4, 10),
        0x9a6a3a,
        [0.06, -0.02, 0.05],
        [0, PI / 2, 0],
      );
      put(L, cyl(0.005, 0.005, 0.3, 4), 0xd8c088, [0, 0.12, 0.07], [0.25, 0, 0]);
      break;
    case "hammer":
      put(L, cyl(0.018, 0.02, 0.42, 8), 0x6a4426, [0, -0.06, 0.04], [PI / 2, 0, 0]);
      put(L, new THREE.BoxGeometry(0.07, 0.07, 0.16), 0x5a5a5e, [0, -0.06, 0.26], [0, PI / 2, 0]);
      put(
        L,
        new THREE.BoxGeometry(0.075, 0.075, 0.03),
        0x8a8a90,
        [0.085, -0.06, 0.26],
        [0, PI / 2, 0],
      );
      break;
    case "tongs":
      for (const sd of [-1, 1])
        put(
          L,
          cyl(0.008, 0.008, 0.48, 5),
          0x3a3634,
          [sd * 0.015, -0.05, 0.2],
          [PI / 2, 0, sd * 0.06],
        );
      put(L, new THREE.BoxGeometry(0.06, 0.02, 0.1), 0xff8a3a, [0, -0.05, 0.46]);
      break;
    case "paddle":
      put(L, cyl(0.016, 0.018, 1.1, 8), 0x8a6a3a, [0, -0.05, 0.12], [PI / 2 + 0.9, 0, 0]);
      put(L, new THREE.BoxGeometry(0.1, 0.02, 0.22), 0x7a5a30, [0, -0.5, 0.48], [0.9, 0, 0]);
      break;
  }
  return merge(L);
}
/** gabung geometri wajah (posisi, normal, uv) */
function mergeFaces(list: L) {
  let n = 0;
  const flat = list.map((g) => (g.index ? g.toNonIndexed() : g));
  for (const g of flat) n += g.getAttribute("position").count;
  const P = new Float32Array(n * 3),
    N = new Float32Array(n * 3),
    UV = new Float32Array(n * 2);
  let o = 0;
  for (const g of flat) {
    if (!g.getAttribute("normal")) g.computeVertexNormals();
    const c = g.getAttribute("position").count;
    P.set(g.getAttribute("position").array as Float32Array, o * 3);
    N.set(g.getAttribute("normal").array as Float32Array, o * 3);
    const uv = g.getAttribute("uv");
    if (uv) UV.set(uv.array as Float32Array, o * 2);
    o += c;
  }
  const m = new THREE.BufferGeometry();
  m.setAttribute("position", new THREE.BufferAttribute(P, 3));
  m.setAttribute("normal", new THREE.BufferAttribute(N, 3));
  m.setAttribute("uv", new THREE.BufferAttribute(UV, 2));
  m.computeBoundingSphere();
  return m;
}