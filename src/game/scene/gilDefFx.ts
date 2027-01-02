// REVISI v96 — pertahanan Gilgamesh:
//  · PERISAI RAJA BABYLON (H): 6 perisai emas mewah (kubah emas, cincin lapis biru berukir, permata merah, mahkota
//    runcing di atas) MENGELILINGI Gilgamesh di dua ketinggian + kubah cahaya emas berukir & segel emas di tanah.
//  · TANGKISAN BADAI PRIMORDIAL (otomatis) — REVISI v97, meniru adegan Fate/stay night saat Gilgamesh menangkis
//    LUMPUR HITAM Cawan Suci: Ea ditodongkan ke depan, bilahnya memusar TORNADO ANGIN MERAH berbentuk kerucut mendatar.
//    Arus lumpur hitam pekat (gumpalan kental mengilap berurat merah) menerjang dari depan, MEMBENTUR ujung pusaran lalu
//    TERBELAH & terpental ke samping-belakang mengelilingi Gilgamesh (ia tak tersentuh), cipratan jatuh jadi genangan
//    yang menguap. Saat hempasan: pusaran membesar, seluruh lumpur tersisa DIHEMPAS jauh + cakram tekanan & gelombang tanah.
// Semua mesh dibuat sekali (tanpa alokasi per frame); data murni dibaca dari g.gilShieldT / g.gilParry.
import * as THREE from "three";
import { GIL_PARRY } from "../rules";
import type { Game } from "../engine";

const PI = Math.PI,
  TAU = PI * 2;
const sm = (x: number) => {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
};
const add = (color: number, opacity = 0) =>
  new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });

function runeTex() {
  const S = 256,
    cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const x = cv.getContext("2d")!;
  x.strokeStyle = "#fff";
  x.fillStyle = "#fff";
  x.lineWidth = 3;
  // kisi segi enam emas + aksara paku kecil — dipakai kubah cahaya perisai
  for (let r = 0; r < 6; r++)
    for (let c = 0; c < 6; c++) {
      const cx = c * 44 + (r % 2 ? 22 : 0),
        cy = r * 44 + 20;
      x.beginPath();
      for (let k = 0; k <= 6; k++) {
        const a = (k / 6) * TAU + PI / 6;
        const px = cx + Math.cos(a) * 20,
          py = cy + Math.sin(a) * 20;
        k ? x.lineTo(px, py) : x.moveTo(px, py);
      }
      x.stroke();
      x.fillRect(cx - 1, cy - 6, 2, 12);
      x.fillRect(cx - 5, cy - 1, 10, 2);
    }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 2);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function sealTex() {
  const S = 512,
    c = S / 2,
    cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const x = cv.getContext("2d")!;
  x.strokeStyle = "#fff";
  x.fillStyle = "#fff";
  const circ = (r: number, w: number) => {
    x.lineWidth = w;
    x.beginPath();
    x.arc(c, c, r, 0, TAU);
    x.stroke();
  };
  circ(c * 0.96, 7);
  circ(c * 0.88, 2);
  circ(c * 0.55, 4);
  circ(c * 0.18, 3);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    x.save();
    x.translate(c + Math.cos(a) * c * 0.72, c + Math.sin(a) * c * 0.72);
    x.rotate(a + PI / 2);
    // perisai mini berbentuk layang-layang di lingkar segel
    x.beginPath();
    x.moveTo(0, -20);
    x.lineTo(14, -6);
    x.lineTo(0, 22);
    x.lineTo(-14, -6);
    x.closePath();
    x.lineWidth = 3;
    x.stroke();
    x.restore();
  }
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU;
    x.beginPath();
    x.moveTo(c + Math.cos(a) * c * 0.56, c + Math.sin(a) * c * 0.56);
    x.lineTo(c + Math.cos(a) * c * 0.86, c + Math.sin(a) * c * 0.86);
    x.lineWidth = i % 2 ? 1.5 : 3;
    x.stroke();
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** satu perisai raja: kubah emas + tepi berpaku + cincin lapis berukir + permata merah + mahkota runcing */
function royalShield(mats: { gold: THREE.Material; goldD: THREE.Material; lapis: THREE.Material; ruby: THREE.Material; glow: THREE.Material }) {
  const g = new THREE.Group();
  const dome = new THREE.LatheGeometry(
    [[0.0001, 0.12], [0.2, 0.105], [0.38, 0.06], [0.5, 0.0], [0.52, -0.03]].map(([a, b]) => new THREE.Vector2(a, b)),
    40,
  );
  dome.rotateX(PI / 2);
  dome.computeVertexNormals();
  g.add(new THREE.Mesh(dome, mats.gold));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.045, 10, 56), mats.gold);
  g.add(rim);
  const rim2 = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.028, 8, 48), mats.lapis);
  rim2.position.z = 0.05;
  g.add(rim2);
  const rim3 = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.02, 8, 36), mats.goldD);
  rim3.position.z = 0.1;
  g.add(rim3);
  // 8 jari-jari ukiran emas di atas cincin lapis
  const spokeGeo = new THREE.BoxGeometry(0.03, 0.2, 0.02);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU,
      sp = new THREE.Mesh(spokeGeo, mats.goldD);
    sp.position.set(Math.cos(a) * 0.32, Math.sin(a) * 0.32, 0.085);
    sp.rotation.z = a - PI / 2;
    g.add(sp);
  }
  // paku emas di tepi
  const studGeo = new THREE.SphereGeometry(0.026, 8, 6);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * TAU,
      st = new THREE.Mesh(studGeo, mats.gold);
    st.position.set(Math.cos(a) * 0.47, Math.sin(a) * 0.47, 0.03);
    g.add(st);
  }
  const ruby = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), mats.ruby);
  ruby.position.z = 0.15;
  ruby.scale.set(1, 1.25, 0.7);
  g.add(ruby);
  const gl = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), mats.glow);
  gl.position.z = 0.17;
  g.add(gl);
  // mahkota: 5 duri runcing emas di atas perisai
  const spikeGeo = new THREE.ConeGeometry(0.035, 0.2, 6);
  for (let i = 0; i < 5; i++) {
    const a = PI / 2 + (i - 2) * 0.32,
      sk = new THREE.Mesh(spikeGeo, mats.gold);
    sk.position.set(Math.cos(a) * 0.58, Math.sin(a) * 0.58, 0);
    sk.rotation.z = a - PI / 2;
    sk.scale.y = i === 2 ? 1.5 : 1;
    g.add(sk);
  }
  // ujung bawah runcing (layang-layang)
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.26, 6), mats.gold);
  tip.position.set(0, -0.62, 0);
  tip.rotation.z = PI;
  g.add(tip);
  return g;
}

export function createGilDefFx() {
  const root = new THREE.Group();
  root.visible = false;
  const mats = {
    gold: new THREE.MeshStandardMaterial({ color: 0xf3c24c, metalness: 0.55, roughness: 0.3, emissive: 0x8a5400, emissiveIntensity: 0.75 }),
    goldD: new THREE.MeshStandardMaterial({ color: 0xc08a22, metalness: 0.6, roughness: 0.35, emissive: 0x5a3600, emissiveIntensity: 0.7 }),
    lapis: new THREE.MeshStandardMaterial({ color: 0x1a3ab8, metalness: 0.3, roughness: 0.35, emissive: 0x0a1650, emissiveIntensity: 0.6 }),
    ruby: new THREE.MeshStandardMaterial({ color: 0xd0142a, metalness: 0.2, roughness: 0.15, emissive: 0x7a0010, emissiveIntensity: 0.9 }),
    glow: add(0xffe9a0, 0.9),
  };
  const N = 6,
    shields = new THREE.Group(),
    one: THREE.Group[] = [];
  for (let i = 0; i < N; i++) {
    const s = royalShield(mats);
    one.push(s);
    shields.add(s);
  }
  const bubbleMat = new THREE.MeshBasicMaterial({ map: runeTex(), color: 0xffcf5a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const bubble = new THREE.Mesh(new THREE.SphereGeometry(1.25, 36, 22), bubbleMat);
  const sealMat = new THREE.MeshBasicMaterial({ map: sealTex(), color: 0xffc948, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const seal = new THREE.Mesh(new THREE.CircleGeometry(2.1, 64).rotateX(-PI / 2), sealMat);
  const bandMat = add(0xffd778, 0);
  const band = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.025, 6, 64).rotateX(PI / 2), bandMat);
  root.add(shields, bubble, seal, band);

  // ---- tangkisan Ea (REVISI v97): tornado kerucut Ea + arus lumpur hitam yang terbelah ----
  /** pita spiral di permukaan kerucut (sumbu +Z, panjang 1, jari-jari r0→1). Warna memudar di pangkal & ujung (aditif). */
  const helix = (turns: number, width: number, off: number, r0: number, bright: number) => {
    const M = 120,
      pos: number[] = [],
      col: number[] = [],
      idx: number[] = [];
    for (let i = 0; i <= M; i++) {
      const u = i / M,
        fade = Math.sin(Math.min(1, u * 1.25) * PI * 0.5) * (1 - u * u * 0.85) * bright;
      for (const e of [0, 1]) {
        const uu = Math.max(0, u - e * width),
          th = off + uu * turns * TAU,
          rr = r0 + (1 - r0) * Math.pow(uu, 0.75);
        pos.push(Math.cos(th) * rr, Math.sin(th) * rr, uu);
        col.push(fade, fade, fade);
      }
      if (i < M) {
        const j = i * 2;
        idx.push(j, j + 1, j + 2, j + 1, j + 3, j + 2);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    return geo;
  };
  const vcol = (color: number) => {
    const m = add(color, 0);
    m.vertexColors = true;
    return m;
  };
  const tornado = new THREE.Group();
  const tLayers: { m: THREE.Mesh; sp: number; mat: THREE.MeshBasicMaterial; o: number }[] = [];
  const LAY: [number, number, number, number, number, number, boolean][] = [
    // warna, lilitan, lebar, offset, kecepatan putar, opasitas, gelap?
    [0xff2410, 2.2, 0.16, 0, 16, 0.85, false],
    [0xff2410, 2.2, 0.16, PI, 16, 0.85, false],
    [0xd00c0a, 3.1, 0.1, PI * 0.5, -22, 0.7, false],
    [0xffa27a, 2.6, 0.05, PI * 1.3, 26, 0.9, false],
    [0x16030a, 1.8, 0.12, PI * 0.25, 12, 0.32, true],
    [0x16030a, 1.8, 0.12, PI * 1.25, 12, 0.32, true],
    [0xff5a2a, 4.2, 0.04, PI * 0.8, -34, 0.8, false],
  ];
  for (const [c, tn, w, off, sp, o, dark] of LAY) {
    const mat = vcol(c);
    if (dark) {
      mat.blending = THREE.NormalBlending;
      mat.vertexColors = false;
    }
    const m = new THREE.Mesh(helix(tn, w, off, 0.12, 1), mat);
    m.frustumCulled = false;
    tornado.add(m);
    tLayers.push({ m, sp, mat, o });
  }
  // cakram tekanan angin di ujung depan pusaran (tempat lumpur terbelah) + cincin riak
  const discMat = add(0xff3a1a, 0),
    disc = new THREE.Mesh(new THREE.RingGeometry(0.15, 1, 64), discMat);
  const disc2Mat = add(0xffc09a, 0),
    disc2 = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 64), disc2Mat);
  root.add(tornado, disc, disc2);

  // arus LUMPUR HITAM: gumpalan kental mengilap (InstancedMesh, tanpa alokasi per frame)
  const NM = 190;
  const mudMat = new THREE.MeshStandardMaterial({ color: 0x07030a, roughness: 0.18, metalness: 0.35, emissive: 0x2a0008, emissiveIntensity: 0.55 });
  const mud = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), mudMat, NM);
  mud.frustumCulled = false;
  mud.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  // urat merah tipis menyala yang ikut terbawa lumpur (ciri lumpur Cawan Suci)
  const NV = 60;
  const vein = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), add(0xff1a2a, 0.9), NV);
  vein.frustumCulled = false;
  vein.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  root.add(mud, vein);
  const MN = NM + NV;
  const ms = new Int8Array(MN), // 0 menunggu, 1 menerjang, 2 terpental, 3 genangan, 4 habis
    at = new Float32Array(MN),
    ox = new Float32Array(MN),
    oy = new Float32Array(MN),
    sz = new Float32Array(MN),
    life = new Float32Array(MN),
    P = new Float32Array(MN * 3),
    V = new Float32Array(MN * 3);
  const _m = new THREE.Matrix4(),
    _q = new THREE.Quaternion(),
    _s = new THREE.Vector3(),
    _p = new THREE.Vector3(),
    _d = new THREE.Vector3(),
    _z = new THREE.Vector3(0, 0, 1),
    _up = new THREE.Vector3(0, 1, 0);
  const hash = (i: number, k: number) => {
    const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  let curParry: object | null = null,
    linger = 0,
    lastT = 0,
    blasted = false,
    ax = 0,
    ay = 1.5,
    az = 0,
    fx = 0,
    fz = 1,
    rx = 1,
    rz = 0,
    lenNow = 0,
    radNow = 0;
  const resetMud = () => {
    for (let i = 0; i < MN; i++) {
      ms[i] = 0;
      at[i] = hash(i, 1) * 0.42;
      const a = hash(i, 2) * TAU,
        rr = Math.sqrt(hash(i, 3)) * (i < NM ? 1.9 : 1.5);
      ox[i] = Math.cos(a) * rr;
      oy[i] = Math.sin(a) * rr * 0.75;
      sz[i] = i < NM ? 0.06 + hash(i, 4) ** 2 * 0.2 : 0.025 + hash(i, 4) * 0.035;
      life[i] = 0;
    }
    blasted = false;
  };
  const hideMud = () => {
    _m.makeScale(0, 0, 0);
    for (let i = 0; i < NM; i++) mud.setMatrixAt(i, _m);
    for (let i = 0; i < NV; i++) vein.setMatrixAt(i, _m);
    mud.instanceMatrix.needsUpdate = vein.instanceMatrix.needsUpdate = true;
  };
  hideMud();
  const wave = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 72).rotateX(-PI / 2), add(0xff4a28));
  const wave2 = new THREE.Mesh(new THREE.RingGeometry(0.6, 1, 72).rotateX(-PI / 2), add(0x3a0608));
  (wave2.material as THREE.MeshBasicMaterial).blending = THREE.NormalBlending;
  root.add(wave, wave2);

  let pop = 1,
    prevT = 0;
  return {
    root,
    update(g: Game, t: number) {
      root.visible = g.phase !== "menu";
      if (!root.visible) return;
      const p = g.p,
        on = g.active === 4 && (g.gilShieldT ?? 0) > 0 && g.shield > 0;
      const st = g.gilShieldT ?? 0;
      if (st > prevT + 0.5) pop = 0;
      prevT = st;
      pop = Math.min(1, pop + 1 / 40);
      shields.visible = bubble.visible = seal.visible = band.visible = on;
      if (on) {
        const fr = g.shieldMax > 0 ? g.shield / g.shieldMax : 0,
          fade = Math.min(1, st / 0.5),
          e = 1 + 2.7 * (pop - 1) ** 3 + 1.7 * (pop - 1) ** 2; // ease-out-back
        const k = Math.max(0.05, e) * fade;
        shields.position.set(p.x, p.y, p.z);
        shields.rotation.y = t * 0.9 + (1 - pop) * (1 - pop) * 8;
        one.forEach((s, i) => {
          const a = (i / N) * TAU,
            R = 1.7 * (0.4 + 0.6 * k),
            hy = (i % 2 ? 1.55 : 0.75) + Math.sin(t * 2.2 + i) * 0.06;
          s.position.set(Math.sin(a) * R, hy, Math.cos(a) * R);
          s.rotation.set(0, a, 0);
          s.scale.setScalar(0.8 * k);
        });
        bubble.position.set(p.x, p.y + 1.05, p.z);
        bubble.scale.set(1.05, 1.2, 1.05);
        bubble.rotation.y = -t * 0.25;
        bubbleMat.opacity = (0.14 + fr * 0.16 + Math.sin(t * 4) * 0.03) * fade;
        seal.position.set(p.x, 0.07, p.z);
        seal.rotation.y = t * 0.5;
        seal.scale.setScalar(0.8 + 0.2 * k);
        sealMat.opacity = (0.5 + fr * 0.35) * fade;
        band.position.set(p.x, p.y + 0.1 + ((t * 0.7) % 1) * 2.1, p.z);
        bandMat.opacity = 0.45 * fade;
      }
      const s = g.gilParry,
        K = GIL_PARRY;
      const live = !!s && g.active === 4;
      if (live && s !== curParry) {
        curParry = s;
        resetMud();
        lastT = s.t;
      }
      if (live) linger = 0.9;
      else linger = Math.max(0, linger - 1 / 60);
      const show = live || linger > 0;
      tornado.visible = disc.visible = disc2.visible = mud.visible = vein.visible = wave.visible = wave2.visible = show;
      if (!show) {
        curParry = null;
        return;
      }
      // waktu tangkisan (lanjut berjalan sebentar sesudah selesai agar cipratan sempat jatuh & menguap)
      const T = live ? s.t : lastT + (0.9 - linger);
      const dt = Math.min(1 / 20, Math.max(0, T - lastT));
      lastT = T;
      if (live) {
        fx = Math.sin(s.yaw);
        fz = Math.cos(s.yaw);
        rx = fz;
        rz = -fx;
        // ujung Ea (todong lurus setinggi bahu) — pangkal tornado
        ax = p.x + fx * 1.05 - rx * 0.32;
        ay = p.y + 1.5;
        az = p.z + fz * 1.05 - rz * 0.32;
      }
      const wind = sm(T / 0.3),
        out = T > K.hitAt ? (T - K.hitAt) / (K.dur - K.hitAt) : 0,
        so = sm(out),
        endF = live ? 1 : linger / 0.9,
        fadeO = (1 - sm((out - 0.55) / 0.45)) * endF;
      // ---- tornado kerucut: tumbuh dari ujung Ea, memanjang & melebar saat hempasan
      const L = 0.4 + wind * 3.6 + so * 6,
        R = 0.25 + wind * 1.55 + so * 2.6;
      lenNow = L;
      radNow = R;
      tornado.position.set(ax, ay, az);
      _p.set(ax + fx, ay, az + fz);
      tornado.lookAt(_p);
      tornado.scale.set(R, R, L);
      for (const l of tLayers) {
        l.m.rotation.z += l.sp * dt * (1 + so * 0.8);
        l.mat.opacity = l.o * Math.max(0.1, wind) * fadeO;
      }
      // cakram tekanan di ujung depan: tempat lumpur membentur & terbelah
      const dz = L * 0.92;
      for (const [m, mat, k] of [[disc, discMat, 1], [disc2, disc2Mat, 1.08]] as const) {
        m.position.set(ax + fx * dz, ay, az + fz * dz);
        m.lookAt(ax + fx * (dz + 1), ay, az + fz * (dz + 1));
        m.rotation.z = t * 6 * k;
        m.scale.setScalar(R * (0.95 + Math.sin(t * 30 * k) * 0.05) * k);
        mat.opacity = (k === 1 ? 0.3 : 0.22) * wind * fadeO * (0.8 + Math.sin(t * 24) * 0.2);
      }
      // ---- simulasi lumpur hitam
      const hitNow = T >= K.hitAt && !blasted;
      if (hitNow) blasted = true;
      for (let i = 0; i < MN; i++) {
        const j = i * 3;
        if (ms[i] === 0) {
          if (!live || T < at[i]! || blasted) continue;
          ms[i] = 1;
          const far = 9 + hash(i, 5) * 3;
          P[j] = ax + fx * far + rx * ox[i]!;
          P[j + 1] = Math.max(0.15, ay + oy[i]! - 0.25);
          P[j + 2] = az + fz * far + rz * ox[i]!;
          const v = 13 + hash(i, 6) * 6;
          V[j] = -fx * v;
          V[j + 1] = 0;
          V[j + 2] = -fz * v;
        }
        if (ms[i] === 1) {
          P[j] = P[j]! + V[j]! * dt;
          P[j + 1] = P[j + 1]! + V[j + 1]! * dt;
          P[j + 2] = P[j + 2]! + V[j + 2]! * dt;
          const along = (P[j]! - ax) * fx + (P[j + 2]! - az) * fz;
          if (along < dz + 0.15 || hitNow) {
            // membentur ujung pusaran → TERBELAH ke luar mengikuti arah putaran, terlempar ke samping-belakang
            ms[i] = 2;
            life[i] = 0;
            const lx = (P[j]! - ax) * rx + (P[j + 2]! - az) * rz,
              ly = P[j + 1]! - ay;
            let nx = lx,
              ny = ly;
            const nl = Math.hypot(nx, ny) || 1;
            nx /= nl;
            ny /= nl;
            // dorongan tangensial (pusaran) + radial
            const tx = -ny,
              ty = nx,
              vr = 5 + hash(i, 7) * 6,
              vt = 3 + hash(i, 8) * 3,
              back = hitNow ? 6 + hash(i, 9) * 9 : -2 - hash(i, 9) * 4;
            const lxV = nx * vr + tx * vt,
              lyV = ny * vr * 0.8 + ty * vt * 0.6 + 2.5;
            V[j] = rx * lxV + fx * back;
            V[j + 1] = lyV;
            V[j + 2] = rz * lxV + fz * back;
          }
        } else if (ms[i] === 2) {
          life[i] = life[i]! + dt;
          if (hitNow) {
            V[j] = V[j]! + fx * 8 + (P[j]! - p.x) * 1.5;
            V[j + 1] = V[j + 1]! + 2;
            V[j + 2] = V[j + 2]! + fz * 8 + (P[j + 2]! - p.z) * 1.5;
          }
          V[j + 1] = V[j + 1]! - 14 * dt;
          const dr = Math.exp(-1.2 * dt);
          V[j] = V[j]! * dr;
          V[j + 2] = V[j + 2]! * dr;
          P[j] = P[j]! + V[j]! * dt;
          P[j + 1] = P[j + 1]! + V[j + 1]! * dt;
          P[j + 2] = P[j + 2]! + V[j + 2]! * dt;
          if (P[j + 1]! < 0.04) {
            P[j + 1] = 0.035;
            ms[i] = i < NM ? 3 : 4;
            life[i] = 0;
          }
          if (life[i]! > 1.6) ms[i] = 4;
        } else if (ms[i] === 3) {
          life[i] = life[i]! + dt;
          if (life[i]! > 0.8) ms[i] = 4;
        }
        // matriks instance
        const k = ms[i]!,
          base = sz[i]!;
        if (k === 0 || k === 4) _m.makeScale(0, 0, 0);
        else if (k === 3) {
          // genangan pipih yang menyusut & menguap
          const f = 1 - life[i]! / 0.8;
          _q.identity();
          _s.set(base * 2.2 * f, base * 0.18 * f, base * 2.2 * f);
          _p.set(P[j]!, 0.03, P[j + 2]!);
          _m.compose(_p, _q, _s);
        } else {
          const vx = V[j]!,
            vy = V[j + 1]!,
            vz = V[j + 2]!,
            sp = Math.hypot(vx, vy, vz) || 1;
          _d.set(vx / sp, vy / sp, vz / sp);
          _q.setFromUnitVectors(_z, _d);
          const stretch = 1 + Math.min(2.4, sp * 0.11),
            wob = 1 + Math.sin(t * 18 + i) * 0.12,
            shrink = k === 2 ? Math.max(0.35, 1 - life[i]! * 0.45) : 1;
          _s.set(base * wob * shrink, base * (2 - wob) * shrink, base * stretch * shrink);
          _p.set(P[j]!, P[j + 1]!, P[j + 2]!);
          _m.compose(_p, _q, _s);
        }
        if (i < NM) mud.setMatrixAt(i, _m);
        else vein.setMatrixAt(i - NM, _m);
      }
      mud.instanceMatrix.needsUpdate = vein.instanceMatrix.needsUpdate = true;
      void _up;
      void radNow;
      void lenNow;
      // ---- gelombang kejut di tanah saat hempasan
      const wr = 0.5 + so * K.r * 1.05;
      wave.position.set(p.x, 0.09, p.z);
      wave.scale.setScalar(wr);
      (wave.material as THREE.MeshBasicMaterial).opacity = out > 0 ? 0.8 * (1 - so) * endF : 0;
      wave2.position.set(p.x, 0.08, p.z);
      wave2.scale.setScalar(wr * 0.93);
      (wave2.material as THREE.MeshBasicMaterial).opacity = out > 0 ? 0.35 * (1 - so) * endF : 0;
    },
  };
}