// REVISI v83 — PELAYAN & HIDANGAN KEDAI NINKASI: pelayan berjalan dari meja bar ke meja Firman (lintasan lorong yang
//  sudah diuji bebas tabrakan), membawa lempeng menu saat mencatat pesanan, nampan berisi hidangan saat mengantar;
//  piring di meja berkurang isinya selama Firman makan. Hanya 1 pelayan + 1 piring → beban nyaris nol, dan seluruhnya
//  disembunyikan saat Firman tidak sedang makan di kedai.
import * as THREE from "three";
import { civicView } from "../urukCivic";
import { CY } from "../urukWorld";
import type { DineDish } from "../urukTavernDine";
import { buildStaff } from "./urukGovStaff";

const Y0 = CY + 0.02;
/** tinggi permukaan daun meja (cyl di CY+0.76, tebal 0.08) + taplak */
const TABLE_TOP = CY + 0.815;

function lam(c: number) {
  return new THREE.MeshLambertMaterial({ color: c });
}
function foodSet(): Record<DineDish["food"], THREE.Group> {
  const mk = () => new THREE.Group();
  const bread = mk();
  {
    const loaf = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), lam(0xc8904a));
    loaf.scale.set(1.3, 0.55, 0.9);
    loaf.position.y = 0.05;
    bread.add(loaf);
    for (let k = 0; k < 4; k++) {
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), lam(0x5a2a14));
      d.scale.set(1, 0.7, 1.6);
      d.position.set(0.1 + (k % 2) * 0.05, 0.03, -0.06 + k * 0.04);
      bread.add(d);
    }
  }
  const fish = mk();
  {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), lam(0xb87a3a));
    body.scale.set(1.9, 0.45, 0.6);
    body.position.y = 0.04;
    fish.add(body);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.1, 4), lam(0x9a5a2a));
    tail.rotation.z = Math.PI / 2;
    tail.scale.z = 0.3;
    tail.position.set(-0.22, 0.04, 0);
    fish.add(tail);
    const herb = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 5), lam(0x4a8a3a));
    herb.position.set(0.12, 0.04, 0.07);
    fish.add(herb);
  }
  const stew = mk();
  {
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.09, 0.08, 16), lam(0x9a5a30));
    bowl.position.y = 0.04;
    stew.add(bowl);
    const soup = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.01, 16), lam(0xa86a28));
    soup.position.y = 0.075;
    soup.name = "level";
    stew.add(soup);
  }
  const beer = mk();
  {
    const jug = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.2, 14), lam(0xb0703a));
    jug.position.y = 0.1;
    beer.add(jug);
    const foam = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.02, 14), lam(0xf0e2c0));
    foam.position.y = 0.2;
    foam.name = "level";
    beer.add(foam);
    const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.4, 5), lam(0xd8c088));
    straw.position.set(0.03, 0.3, 0);
    straw.rotation.z = -0.3;
    beer.add(straw);
  }
  return { bread, fish, stew, beer };
}

export function buildTavernDineFx(bodyMat: THREE.Material) {
  const group = new THREE.Group();
  group.name = "uruk-tavern-dine";
  group.visible = false;
  // pelayan (badan & wajah staf kedai yang sudah matang), lengan menahan benda di depan dada
  const waiter = new THREE.Group();
  const staff = buildStaff([{ x: 0, z: 0, y: 0, yaw: 0, kind: "brewer", sit: false, act: "hold", seed: 17 }], bodyMat);
  waiter.add(staff.group);
  const face = staff.group.getObjectByName("npc-face");
  // nampan perunggu & lempeng menu (tanah liat bertulisan)
  const tray = new THREE.Group();
  const trayDisk = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.025, 20), lam(0xc8963a));
  tray.add(trayDisk);
  tray.position.set(0, 1.08, 0.36);
  waiter.add(tray);
  const menu = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.03), lam(0xc8a070));
  menu.position.set(0.02, 1.12, 0.33);
  menu.rotation.x = -0.6;
  waiter.add(menu);
  group.add(waiter);
  // piring di meja Firman
  const plate = new THREE.Group();
  const disk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.03, 18), lam(0xd8c8a8));
  disk.position.y = 0.015;
  plate.add(disk);
  const foods = foodSet();
  const trayFoods = foodSet();
  for (const k of Object.keys(foods) as DineDish["food"][]) {
    foods[k].position.y = 0.03;
    plate.add(foods[k]);
    trayFoods[k].position.y = 0.0125;
    tray.add(trayFoods[k]);
  }
  group.add(plate);
  return {
    group,
    update(t: number) {
      const D = civicView.dine;
      group.visible = !!D;
      if (!D) return;
      const st = D.moving ? t * 6.2 : 0;
      waiter.position.set(D.x, Y0 + (D.moving ? Math.abs(Math.sin(st)) * 0.03 : 0), D.z);
      waiter.rotation.set(0, D.yaw, D.moving ? Math.sin(st) * 0.03 : 0);
      staff.update(t);
      if (face) face.visible = true;
      tray.visible = D.tray;
      menu.visible = !D.tray && !D.food;
      for (const k of Object.keys(trayFoods) as DineDish["food"][]) trayFoods[k].visible = D.tray && D.order === k;
      // hidangan di meja
      plate.visible = !!D.food;
      plate.position.set(D.px, TABLE_TOP, D.pz);
      for (const k of Object.keys(foods) as DineDish["food"][]) {
        const f = foods[k];
        f.visible = D.food === k;
        if (!f.visible) continue;
        const lvl = f.getObjectByName("level");
        if (lvl) lvl.position.y = k === "beer" ? 0.06 + 0.14 * D.left : 0.035 + 0.04 * D.left;
        else f.scale.setScalar(0.35 + 0.65 * D.left);
      }
    },
  };
}