// REVISI v84 — PELAYAN & HIDANGAN KEDAI NINKASI (dirombak):
//  • PELAYAN BERJALAN ALAMI: tubuh bersendi (paha, betis, kaki, lengan atas & bawah) dengan siklus langkah yang dihitung
//    dari JARAK tempuh (kaki tidak meluncur), pinggul naik-turun 2× per siklus, badan berayun & lengan mengayun
//    berlawanan dengan kaki. Berbelok di tikungan lorong dengan putaran halus (dulu: badan kaku meluncur & berbalik
//    seketika). Saat membawa nampan kedua tangan menahan nampan di depan dada; saat menaruh piring ia membungkuk.
//  • HIDANGAN: model baru yang jelas bentuknya (roti pipih bertumpuk + mangkuk sirup kurma, ikan panggang bergaris
//    bakaran, sup lentil dengan potongan daging, 2 tusuk sate domba, piring buah, cawan bir berbusa). Isi piring
//    berkurang per suapan (potongan menghilang satu per satu), bukan sekadar mengecil.
//  Hanya 1 pelayan + 1 piring → beban nyaris nol; semuanya disembunyikan saat Firman tidak makan di kedai.
import * as THREE from "three";
import { civicView } from "../urukCivic";
import { CY } from "../urukWorld";
import type { DineDish } from "../urukTavernDine";

type Food = DineDish["food"];
const Y0 = CY + 0.02;
/** tinggi permukaan daun meja (cyl di CY+0.76, tebal 0.08) + taplak */
const TABLE_TOP = CY + 0.815;
const FOODS: Food[] = ["bread", "fish", "stew", "lamb", "fruit", "beer"];

const _mats = new Map<number, THREE.MeshLambertMaterial>();
function lam(c: number) {
  let m = _mats.get(c);
  if (!m) _mats.set(c, (m = new THREE.MeshLambertMaterial({ color: c })));
  return m;
}
function mesh(g: THREE.BufferGeometry, c: number, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(g, lam(c));
  o.position.set(x, y, z);
  return o;
}
interface FoodModel {
  g: THREE.Group;
  /** potongan yang habis satu per satu (urutan dimakan) */
  bites: THREE.Object3D[];
  /** permukaan cairan yang turun */
  level?: THREE.Object3D;
  levelY?: [number, number];
}
function foodSet(): Record<Food, FoodModel> {
  // ROTI TANNUR: 4 roti pipih bertumpuk (bintik gosong) + mangkuk kecil sirup kurma
  const bread: FoodModel = { g: new THREE.Group(), bites: [] };
  for (let k = 0; k < 4; k++) {
    const f = new THREE.Group();
    f.add(mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.016, 18), 0xd8a860));
    for (let q = 0; q < 5; q++)
      f.add(
        mesh(
          new THREE.CylinderGeometry(0.014, 0.014, 0.018, 6),
          0x8a5a2a,
          Math.cos(q * 1.3 + k) * 0.06,
          0.001,
          Math.sin(q * 1.3 + k) * 0.06,
        ),
      );
    f.position.set(-0.04, 0.012 + k * 0.018, 0);
    f.rotation.y = k * 0.7;
    bread.g.add(f);
    bread.bites.unshift(f); // yang teratas dimakan dulu
  }
  bread.g.add(mesh(new THREE.CylinderGeometry(0.055, 0.04, 0.04, 12), 0xb0703e, 0.12, 0.02, 0.06));
  bread.g.add(
    mesh(new THREE.CylinderGeometry(0.047, 0.047, 0.006, 12), 0x5a1e0a, 0.12, 0.038, 0.06),
  );
  // IKAN EUFRAT PANGGANG: badan pipih, kepala, ekor kipas, garis bakaran, taburan daun ketumbar & irisan bawang
  const fish: FoodModel = { g: new THREE.Group(), bites: [] };
  {
    const body = new THREE.Group();
    const b = mesh(new THREE.SphereGeometry(0.1, 16, 10), 0xc88a48, 0, 0.035, 0);
    b.scale.set(1.75, 0.42, 0.62);
    body.add(b);
    const head = mesh(new THREE.SphereGeometry(0.06, 12, 8), 0xb07a3a, 0.17, 0.035, 0);
    head.scale.set(1, 0.7, 0.85);
    body.add(head);
    body.add(mesh(new THREE.SphereGeometry(0.01, 6, 4), 0x1a1208, 0.2, 0.05, 0.03));
    const tail = mesh(new THREE.ConeGeometry(0.06, 0.09, 4), 0x9a5a2a, -0.2, 0.035, 0);
    tail.rotation.z = Math.PI / 2;
    tail.scale.set(1, 1, 0.25);
    body.add(tail);
    for (let k = 0; k < 4; k++) {
      const m = mesh(
        new THREE.BoxGeometry(0.012, 0.004, 0.1),
        0x4a2410,
        -0.1 + k * 0.065,
        0.078,
        0,
      );
      m.rotation.y = 0.5;
      body.add(m);
    }
    fish.g.add(body);
    // ikan utuh mengecil dari ekor → separuh habis tinggal duri ikan
    fish.bites = [body];
    const bone = mesh(new THREE.BoxGeometry(0.32, 0.01, 0.012), 0xf0e8d0, 0, 0.02, 0);
    bone.name = "bone";
    fish.g.add(bone);
    for (let k = 0; k < 6; k++)
      fish.g.add(
        mesh(
          new THREE.SphereGeometry(0.014, 6, 4),
          0x3a8a2a,
          -0.12 + k * 0.05,
          0.02,
          0.1 + (k % 2) * 0.02,
        ),
      );
    for (let k = 0; k < 2; k++) {
      const r = mesh(
        new THREE.TorusGeometry(0.03, 0.008, 5, 12),
        0xf0e0c8,
        0.05 + k * 0.07,
        0.016,
        -0.1,
      );
      r.rotation.x = Math.PI / 2;
      fish.g.add(r);
    }
  }
  // SUP LENTIL: mangkuk tanah liat bertepi, kuah oranye-cokelat turun, potongan domba, roti di tepi
  const stew: FoodModel = { g: new THREE.Group(), bites: [] };
  {
    const pts = [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(0.08, 0.005),
      new THREE.Vector2(0.13, 0.06),
      new THREE.Vector2(0.14, 0.095),
      new THREE.Vector2(0.128, 0.095),
      new THREE.Vector2(0.118, 0.06),
      new THREE.Vector2(0.07, 0.015),
      new THREE.Vector2(0.001, 0.015),
    ];
    stew.g.add(mesh(new THREE.LatheGeometry(pts, 20), 0x9a5a30));
    const soup = new THREE.Group();
    soup.add(mesh(new THREE.CylinderGeometry(0.115, 0.1, 0.006, 20), 0xb06a24));
    for (let k = 0; k < 14; k++)
      soup.add(
        mesh(
          new THREE.SphereGeometry(0.008, 5, 4),
          0x8a4a14,
          Math.cos(k * 2.4) * 0.08 * Math.sqrt(k / 14),
          0.004,
          Math.sin(k * 2.4) * 0.08 * Math.sqrt(k / 14),
        ),
      );
    stew.g.add(soup);
    stew.level = soup;
    stew.levelY = [0.03, 0.085];
    for (let k = 0; k < 3; k++) {
      const m = mesh(
        new THREE.BoxGeometry(0.035, 0.03, 0.03),
        0x6a3a1a,
        -0.04 + k * 0.045,
        0.09,
        (k - 1) * 0.03,
      );
      m.rotation.y = k;
      stew.g.add(m);
      stew.bites.push(m);
    }
    const br = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.014, 14), 0xd8a860, 0.17, 0.03, 0.05);
    br.rotation.z = 0.3;
    stew.g.add(br);
  }
  // SATE DOMBA: 2 tusuk, masing-masing 4 potong daging + bawang; potongan hilang satu per satu
  const lamb: FoodModel = { g: new THREE.Group(), bites: [] };
  for (let s = 0; s < 2; s++) {
    const sk = mesh(
      new THREE.CylinderGeometry(0.005, 0.005, 0.36, 5),
      0xc8a870,
      0,
      0.03,
      -0.04 + s * 0.08,
    );
    sk.rotation.z = Math.PI / 2;
    lamb.g.add(sk);
    for (let k = 0; k < 4; k++) {
      const m = mesh(
        new THREE.BoxGeometry(0.042, 0.038, 0.042),
        k % 2 ? 0x7a3a18 : 0x6a2e12,
        -0.1 + k * 0.055,
        0.03,
        -0.04 + s * 0.08,
      );
      m.rotation.set(k * 0.6, 0.4, 0);
      lamb.g.add(m);
      lamb.bites.push(m);
    }
  }
  for (let k = 0; k < 3; k++)
    lamb.g.add(
      mesh(new THREE.SphereGeometry(0.016, 6, 4), 0x3a8a2a, 0.12, 0.015, -0.06 + k * 0.06),
    );
  // PIRING BUAH: kurma, anggur, belahan delima
  const fruit: FoodModel = { g: new THREE.Group(), bites: [] };
  for (let k = 0; k < 6; k++) {
    const d = mesh(
      new THREE.SphereGeometry(0.022, 8, 6),
      0x5a2a14,
      Math.cos(k * 1.05) * 0.1,
      0.02,
      Math.sin(k * 1.05) * 0.1,
    );
    d.scale.set(1, 0.8, 1.6);
    d.rotation.y = k * 1.05;
    fruit.g.add(d);
    fruit.bites.push(d);
  }
  for (let k = 0; k < 7; k++) {
    const gr = mesh(
      new THREE.SphereGeometry(0.02, 8, 6),
      0x5a2a6a,
      -0.02 + (k % 3) * 0.03,
      0.02 + Math.floor(k / 3) * 0.025,
      (k % 2) * 0.02 - 0.01,
    );
    fruit.g.add(gr);
    fruit.bites.push(gr);
  }
  {
    const pom = new THREE.Group();
    pom.add(mesh(new THREE.SphereGeometry(0.045, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0xa81a2a));
    pom.add(mesh(new THREE.CircleGeometry(0.043, 14).rotateX(-Math.PI / 2), 0xd83a4a, 0, 0.001, 0));
    pom.rotation.x = Math.PI;
    pom.position.set(0.05, 0.045, -0.08);
    fruit.g.add(pom);
    fruit.bites.push(pom);
  }
  // BIR NINKASI: kendi + cawan tanah liat berbusa (diminum dari cawan; kendi tetap di meja)
  const beer: FoodModel = { g: new THREE.Group(), bites: [] };
  {
    beer.g.add(mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.2, 14), 0xb0703a, -0.08, 0.1, 0));
    beer.g.add(mesh(new THREE.CylinderGeometry(0.04, 0.07, 0.05, 14), 0xa0602a, -0.08, 0.22, 0));
    const cup = new THREE.Group();
    cup.name = "cup";
    cup.add(mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.1, 14), 0xc8844a, 0, 0.05, 0));
    const foam = mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.012, 14), 0xf0e2c0, 0, 0.095, 0);
    cup.add(foam);
    cup.position.set(0.1, 0, 0.03);
    beer.g.add(cup);
    beer.level = foam;
    beer.levelY = [0.02, 0.095];
  }
  return { bread, fish, stew, lamb, fruit, beer };
}

// ------------------------------------------------------------------ pelayan bersendi
interface Limb {
  up: THREE.Group;
  low: THREE.Group;
}
function limb(
  parent: THREE.Object3D,
  x: number,
  y: number,
  lenU: number,
  lenL: number,
  rU: number,
  rL: number,
  colU: number,
  colL: number,
  foot?: number,
): Limb {
  const up = new THREE.Group();
  up.position.set(x, y, 0);
  parent.add(up);
  up.add(mesh(new THREE.CapsuleGeometry(rU, lenU - rU * 2, 4, 8), colU, 0, -lenU / 2, 0));
  const low = new THREE.Group();
  low.position.y = -lenU;
  up.add(low);
  low.add(mesh(new THREE.CapsuleGeometry(rL, lenL - rL * 2, 4, 8), colL, 0, -lenL / 2, 0));
  if (foot !== undefined) {
    const f = mesh(new THREE.BoxGeometry(0.09, 0.05, 0.22), foot, 0, -lenL - 0.005, 0.05);
    low.add(f);
  } else low.add(mesh(new THREE.SphereGeometry(rL * 1.15, 8, 6), colL, 0, -lenL, 0));
  return { up, low };
}
function buildWaiter() {
  const SKIN = 0xb0784a,
    KILT = 0xe8dcc0,
    FRINGE = 0xcfc0a0,
    SASH = 0x9a2a3a,
    HAIR = 0x1e140c,
    SANDAL = 0x6a4424;
  const root = new THREE.Group();
  const hips = new THREE.Group();
  hips.position.y = 0.92;
  root.add(hips);
  // rok kaunakes berumbai selutut (kaki kelihatan melangkah di bawahnya)
  const kilt = mesh(new THREE.CylinderGeometry(0.17, 0.25, 0.42, 16, 1, true), KILT, 0, -0.16, 0);
  (kilt.material as THREE.MeshLambertMaterial).side = THREE.DoubleSide;
  hips.add(kilt);
  for (let k = 0; k < 3; k++) {
    const f = mesh(
      new THREE.TorusGeometry(0.2 + k * 0.022, 0.012, 4, 20),
      FRINGE,
      0,
      -0.02 - k * 0.13,
      0,
    );
    f.rotation.x = Math.PI / 2;
    hips.add(f);
  }
  hips.add(
    mesh(new THREE.TorusGeometry(0.175, 0.022, 5, 20).rotateX(Math.PI / 2), SASH, 0, 0.03, 0),
  );
  const legL = limb(hips, 0.09, -0.04, 0.44, 0.44, 0.065, 0.055, SKIN, SKIN, SANDAL),
    legR = limb(hips, -0.09, -0.04, 0.44, 0.44, 0.065, 0.055, SKIN, SKIN, SANDAL);
  const torso = new THREE.Group();
  torso.position.y = 0.04;
  hips.add(torso);
  const chest = mesh(new THREE.CapsuleGeometry(0.15, 0.26, 4, 12), SKIN, 0, 0.24, 0);
  chest.scale.set(1.1, 1, 0.75);
  torso.add(chest);
  // selendang di bahu kiri menyilang dada
  const shawl = mesh(new THREE.TorusGeometry(0.2, 0.035, 5, 18, Math.PI * 1.15), KILT, 0, 0.27, 0);
  shawl.rotation.set(0, Math.PI / 2, 0.75);
  torso.add(shawl);
  const neck = new THREE.Group();
  neck.position.y = 0.5;
  torso.add(neck);
  neck.add(mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.08, 8), SKIN, 0, 0.02, 0));
  const head = mesh(new THREE.SphereGeometry(0.115, 16, 12), SKIN, 0, 0.15, 0.01);
  head.scale.set(0.92, 1.05, 1);
  neck.add(head);
  const hair = mesh(
    new THREE.SphereGeometry(0.12, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    HAIR,
    0,
    0.17,
    -0.01,
  );
  neck.add(hair);
  neck.add(
    mesh(new THREE.TorusGeometry(0.112, 0.012, 4, 18).rotateX(Math.PI / 2), SASH, 0, 0.2, 0),
  );
  const beard = mesh(new THREE.SphereGeometry(0.07, 10, 8), HAIR, 0, 0.07, 0.07);
  beard.scale.set(1, 0.9, 0.6);
  neck.add(beard);
  for (const sd of [-1, 1])
    neck.add(mesh(new THREE.SphereGeometry(0.013, 6, 4), 0x120c08, sd * 0.04, 0.17, 0.11));
  neck.add(mesh(new THREE.SphereGeometry(0.018, 6, 4), 0x9a6038, 0, 0.13, 0.12));
  const armL = limb(torso, 0.2, 0.42, 0.3, 0.28, 0.045, 0.04, SKIN, SKIN),
    armR = limb(torso, -0.2, 0.42, 0.3, 0.28, 0.045, 0.04, SKIN, SKIN);
  // nampan perunggu (di atas kedua tangan) & lempeng menu tanah liat
  const tray = new THREE.Group();
  tray.add(mesh(new THREE.CylinderGeometry(0.26, 0.24, 0.02, 24), 0xc8963a));
  tray.add(
    mesh(new THREE.TorusGeometry(0.255, 0.012, 4, 24).rotateX(Math.PI / 2), 0xa07028, 0, 0.012, 0),
  );
  root.add(tray);
  const menu = mesh(new THREE.BoxGeometry(0.2, 0.27, 0.03), 0xc8a070);
  for (let k = 0; k < 4; k++)
    menu.add(mesh(new THREE.BoxGeometry(0.14, 0.012, 0.004), 0x7a5a38, 0, 0.08 - k * 0.05, 0.016));
  root.add(menu);
  return { root, hips, torso, neck, legL, legR, armL, armR, tray, menu };
}

export function buildTavernDineFx(_bodyMat: THREE.Material) {
  const group = new THREE.Group();
  group.name = "uruk-tavern-dine";
  group.visible = false;
  const W = buildWaiter();
  group.add(W.root);
  // piring di meja Firman
  const plate = new THREE.Group();
  plate.add(mesh(new THREE.CylinderGeometry(0.21, 0.17, 0.025, 24), 0xd8c8a8, 0, 0.0125, 0));
  plate.add(
    mesh(new THREE.TorusGeometry(0.2, 0.01, 4, 24).rotateX(Math.PI / 2), 0xb89a68, 0, 0.025, 0),
  );
  const foods = foodSet();
  const trayFoods = foodSet();
  for (const k of FOODS) {
    foods[k].g.position.y = 0.026;
    plate.add(foods[k].g);
    trayFoods[k].g.position.y = 0.012;
    W.tray.add(trayFoods[k].g);
  }
  group.add(plate);
  // keadaan gerak pelayan
  let lx = NaN,
    lz = NaN,
    yaw = 0,
    phase = 0,
    walkW = 0,
    lastT = 0;
  const v3 = new THREE.Vector3();
  return {
    group,
    update(t: number) {
      const D = civicView.dine;
      group.visible = !!D;
      if (!D) {
        lx = NaN;
        return;
      }
      const dt = Math.min(0.1, Math.max(0, t - lastT));
      lastT = t;
      // ---- langkah dihitung dari jarak nyata (tidak meluncur), belok halus
      if (Number.isNaN(lx)) {
        lx = D.x;
        lz = D.z;
        yaw = D.yaw;
      }
      const moved = Math.hypot(D.x - lx, D.z - lz);
      lx = D.x;
      lz = D.z;
      const STRIDE = 1.3; // panjang satu siklus (2 langkah), m
      if (moved < 1) phase += (moved / STRIDE) * Math.PI * 2; // lompatan besar (teleport/awal) tidak dihitung
      walkW += ((D.moving ? 1 : 0) - walkW) * (1 - Math.exp(-8 * dt));
      let dy = D.yaw - yaw;
      while (dy > Math.PI) dy -= Math.PI * 2;
      while (dy < -Math.PI) dy += Math.PI * 2;
      yaw += dy * (1 - Math.exp(-(D.moving ? 7 : 5) * dt));
      const s = Math.sin(phase),
        c = Math.cos(phase),
        ww = walkW;
      W.root.position.set(D.x, Y0, D.z);
      W.root.rotation.set(0, yaw, 0);
      // pinggul naik-turun 2× per siklus, bergoyang sedikit ke kiri-kanan, condong ke depan saat berjalan
      W.hips.position.y = 0.92 + ww * (Math.abs(c) * 0.035 - 0.02);
      W.hips.rotation.set(ww * 0.05, ww * s * 0.12, ww * c * 0.04);
      W.torso.rotation.set(ww * 0.04, -ww * s * 0.2, -ww * c * 0.03);
      // kaki: paha mengayun, lutut menekuk saat kaki terangkat (fase ayun)
      const swing = 0.42 * ww;
      W.legL.up.rotation.x = -s * swing;
      W.legR.up.rotation.x = s * swing;
      W.legL.low.rotation.x = ww * Math.max(0, c) * 0.85 + 0.04;
      W.legR.low.rotation.x = ww * Math.max(0, -c) * 0.85 + 0.04;
      // kepala tetap stabil menatap arah jalan (kompensasi ayunan badan) + sesekali mengangguk saat melayani
      const serve = D.serveK >= 0 ? Math.sin(Math.min(1, D.serveK) * Math.PI) : 0;
      W.neck.rotation.set(serve * 0.35 - ww * 0.03, ww * s * 0.15, 0);
      // lengan: membawa nampan / menu → lengan menekuk ke depan; tanpa barang → mengayun berlawanan kaki
      const holdTray = D.tray || serve > 0.02,
        holdMenu = !holdTray && !D.food && !D.moving;
      W.tray.visible = holdTray;
      W.menu.visible = holdMenu || (!holdTray && !D.food);
      if (holdTray) {
        // membungkuk saat menaruh piring di meja
        W.torso.rotation.x += serve * 0.45;
        W.hips.rotation.x += serve * 0.12;
        for (const [A, sd] of [
          [W.armL, 1],
          [W.armR, -1],
        ] as const) {
          A.up.rotation.set(-0.35 - serve * 0.5, 0, sd * 0.18);
          A.low.rotation.set(-1.25 + serve * 0.5, 0, 0);
        }
      } else if (W.menu.visible) {
        W.armL.up.rotation.set(-0.25 + ww * s * 0.2, 0, 0.12);
        W.armL.low.rotation.set(-1.45, 0, 0);
        W.armR.up.rotation.set(holdMenu ? -0.5 : s * 0.45 * ww, 0, -0.1);
        W.armR.low.rotation.set(
          holdMenu ? -1.5 + Math.sin(t * 5) * 0.08 : -0.25 - ww * Math.max(0, s) * 0.3,
          0,
          0,
        );
      } else {
        W.armL.up.rotation.set(s * 0.45 * ww, 0, 0.08);
        W.armR.up.rotation.set(-s * 0.45 * ww, 0, -0.08);
        W.armL.low.rotation.set(-0.2 - ww * Math.max(0, -s) * 0.35, 0, 0);
        W.armR.low.rotation.set(-0.2 - ww * Math.max(0, s) * 0.35, 0, 0);
      }
      // napas kecil saat diam
      W.torso.scale.set(1, 1 + (1 - ww) * Math.sin(t * 2.2) * 0.008, 1);
      W.root.updateMatrixWorld(true);
      // nampan ditahan di antara kedua telapak tangan; menu di tangan kiri
      if (W.tray.visible) {
        const a = W.armL.low.localToWorld(v3.set(0, -0.28, 0)).clone(),
          b = W.armR.low.localToWorld(v3.set(0, -0.28, 0));
        W.root.worldToLocal(a);
        W.root.worldToLocal(b);
        W.tray.position.set((a.x + b.x) / 2, Math.max(a.y, b.y) + 0.03, (a.z + b.z) / 2 + 0.08);
        W.tray.rotation.set(W.torso.rotation.x * 0.3, 0, 0);
      }
      if (W.menu.visible) {
        const a = W.root.worldToLocal(W.armL.low.localToWorld(v3.set(0, -0.28, 0)));
        W.menu.position.set(a.x - 0.04, a.y + 0.1, a.z + 0.04);
        W.menu.rotation.set(-0.7, 0.25, 0);
      }
      for (const k of FOODS) trayFoods[k].g.visible = D.tray && D.order === k;
      // ---- hidangan di meja: potongan hilang satu per satu
      plate.visible = !!D.food && !(D.serveK >= 0 && D.serveK < 0.55);
      plate.position.set(D.px, TABLE_TOP, D.pz);
      if (W.tray.visible && D.serveK >= 0)
        for (const k of FOODS) trayFoods[k].g.visible = D.food === k && D.serveK < 0.55;
      for (const k of FOODS) {
        const F = foods[k];
        F.g.visible = D.food === k;
        if (!F.g.visible) continue;
        const n = F.bites.length,
          keep = Math.ceil(n * Math.max(0, (D.left - 0.15) / 0.85));
        F.bites.forEach((b, i) => (b.visible = i >= n - keep));
        if (k === "fish") {
          const bone = F.g.getObjectByName("bone");
          if (bone) bone.visible = D.left < 0.5;
          F.bites[0]!.visible = D.left >= 0.5;
          F.bites[0]!.scale.set(Math.max(0.55, D.left), 1, 1);
        }
        if (F.level && F.levelY)
          F.level.position.y =
            F.levelY[0] + (F.levelY[1] - F.levelY[0]) * Math.max(0, (D.left - 0.15) / 0.85);
        // cawan bir sedang diangkat Firman → sembunyikan di meja saat di tangan
        if (k === "beer") {
          const cup = F.g.getObjectByName("cup");
          if (cup) cup.visible = !(D.eating && civicView.hero.k > 0.12 && civicView.hero.k < 0.88);
        }
      }
    },
  };
}