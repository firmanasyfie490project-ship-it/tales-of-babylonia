// REVISI v96 — pertahanan Gilgamesh:
//  · PERISAI RAJA BABYLON (H): 6 perisai emas mewah (kubah emas, cincin lapis biru berukir, permata merah, mahkota
//    runcing di atas) MENGELILINGI Gilgamesh di dua ketinggian + kubah cahaya emas berukir & segel emas di tanah.
//  · TANGKISAN BADAI PRIMORDIAL (otomatis): pusaran Ea merah-hitam berputar di sekeliling Gilgamesh lalu DIHEMPAS keluar
//    bersama tebasan samping berbentuk bulan sabit + gelombang kejut di tanah.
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

  // tangkisan Ea: 3 pita pusaran + bulan sabit tebasan + gelombang kejut
  const vortMats = [add(0xff2a14), add(0x120205), add(0xffb08a)];
  (vortMats[1] as THREE.MeshBasicMaterial).blending = THREE.NormalBlending;
  const vort: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(1, i % 3 === 2 ? 0.03 : 0.07, 6, 72, TAU * 0.78), vortMats[i % 3]!);
    vort.push(m);
    root.add(m);
  }
  const slashMat = add(0xff3a1e),
    slashCore = add(0xfff0e0);
  const crescent = (w: number) => {
    const M = 40,
      pos: number[] = [],
      idx: number[] = [];
    for (let i = 0; i <= M; i++) {
      const u = i / M,
        a = -PI * 0.55 + u * PI * 1.1,
        th = Math.sin(u * PI) * w;
      pos.push(Math.sin(a) * (1 - th), 0, Math.cos(a) * (1 - th), Math.sin(a) * (1 + th * 0.3), 0, Math.cos(a) * (1 + th * 0.3));
      if (i < M) {
        const j = i * 2;
        idx.push(j, j + 1, j + 2, j + 1, j + 3, j + 2);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    return geo;
  };
  const slash = new THREE.Mesh(crescent(0.2), slashMat),
    slashIn = new THREE.Mesh(crescent(0.07), slashCore);
  const wave = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 72).rotateX(-PI / 2), add(0xff4a28));
  const wave2 = new THREE.Mesh(new THREE.RingGeometry(0.6, 1, 72).rotateX(-PI / 2), add(0x3a0608));
  (wave2.material as THREE.MeshBasicMaterial).blending = THREE.NormalBlending;
  root.add(slash, slashIn, wave, wave2);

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
      const pOn = !!s && g.active === 4;
      vort.forEach((m) => (m.visible = pOn));
      slash.visible = slashIn.visible = wave.visible = wave2.visible = pOn;
      if (!s || !pOn) return;
      const wind = sm(s.t / K.hitAt),
        out = s.t > K.hitAt ? (s.t - K.hitAt) / (K.dur - K.hitAt) : 0,
        fadeO = 1 - sm(out);
      vort.forEach((m, i) => {
        const R = 0.9 + wind * 0.9 + sm(out) * K.r * 0.85 + (i % 3) * 0.25;
        m.position.set(p.x, p.y + 0.4 + i * 0.28 * (1 - out * 0.7), p.z);
        m.rotation.set(PI / 2 + Math.sin(t * 3 + i) * 0.12, 0, t * (14 + i * 3) * (i % 2 ? -1 : 1));
        m.scale.set(R, R, 1 + out * 2);
        (m.material as THREE.MeshBasicMaterial).opacity = (i % 3 === 1 ? 0.55 : 0.75) * Math.max(0.15, wind) * fadeO;
      });
      // tebasan samping: busur menyapu dari kanan ke kiri tepat saat hempasan
      const sw = s.t >= K.hitAt - 0.08 ? sm((s.t - (K.hitAt - 0.08)) / 0.2) : 0,
        SR = 2.2 + sm(out) * K.r * 0.9;
      for (const m of [slash, slashIn]) {
        m.position.set(p.x, p.y + 1.15, p.z);
        m.rotation.set(0, s.yaw + PI * 0.5 - sw * PI, 0.12);
        m.scale.setScalar(SR);
      }
      slashMat.opacity = sw * 0.85 * fadeO;
      slashCore.opacity = sw * 0.9 * fadeO;
      const wr = 0.5 + sm(out) * K.r * 1.05;
      wave.position.set(p.x, 0.09, p.z);
      wave.scale.setScalar(wr);
      (wave.material as THREE.MeshBasicMaterial).opacity = out > 0 ? 0.8 * fadeO : 0;
      wave2.position.set(p.x, 0.08, p.z);
      wave2.scale.setScalar(wr * 0.93);
      (wave2.material as THREE.MeshBasicMaterial).opacity = out > 0 ? 0.35 * fadeO : 0;
    },
  };
}