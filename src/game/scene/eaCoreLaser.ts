// FILE BARU (REVISI v94): src/game/scene/eaCoreLaser.ts
// LASER INTI Ea — sinar LURUS berpenampang sama (silinder, tidak mengerucut) yang dipasang TEPAT di SUMBU tengah aura
// badai tiap jurus Ea (referensi Babylonia ep. 20: Gilgamesh Archer vs Tiamat — di tengah pusaran merah-hitam ada satu
// berkas cahaya lurus: inti putih-panas, badan merah menyala, tepi merah tua). Dipakai E, R, F, T, Q & jurus baru C.
// Satu pool instanced 3 lapis (1 draw call per lapis) + kepala/ekor sprite cahaya; tanpa alokasi per frame.
import * as THREE from "three";

export interface EaCoreLaser {
  root: THREE.Group;
  begin(): void;
  /** sinar lurus dari (ax,ay,az) ke (bx,by,bz), tebal `w`, opasitas `op` (0..1), `head` = 0..1 seberapa jauh sinar sudah memanjang */
  put(
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    w: number,
    op: number,
    head?: number,
  ): void;
  end(t: number): void;
}

const LAYERS = [
  // [lebar relatif, warna tepi, warna tengah, opasitas, kekuatan tepi]
  { w: 1.0, c1: 0x5a0006, c2: 0xff2a12, op: 0.55, rim: 1.6 },
  { w: 0.62, c1: 0xff1a08, c2: 0xff7a4a, op: 0.9, rim: 0.9 },
  { w: 0.28, c1: 0xffd2c0, c2: 0xffffff, op: 1.0, rim: 0.25 },
] as const;

export function createEaCoreLaser(max = 24): EaCoreLaser {
  const root = new THREE.Group();
  root.name = "ea-core-laser";
  // silinder terbuka sepanjang +Z (0..1), radius 1
  const geo = new THREE.CylinderGeometry(1, 1, 1, 20, 24, true)
    .rotateX(Math.PI / 2)
    .translate(0, 0, 0.5);
  const opA = new THREE.InstancedBufferAttribute(new Float32Array(max), 1);
  const headA = new THREE.InstancedBufferAttribute(new Float32Array(max), 1);
  const lenA = new THREE.InstancedBufferAttribute(new Float32Array(max), 1);
  geo.setAttribute("aOp", opA);
  geo.setAttribute("aHead", headA);
  geo.setAttribute("aLen", lenA);
  const uTime = { value: 0 };
  const meshes = LAYERS.map((L, i) => {
    const m = new THREE.ShaderMaterial({
      uniforms: {
        uTime,
        uC1: { value: new THREE.Color(L.c1) },
        uC2: { value: new THREE.Color(L.c2) },
        uOp: { value: L.op },
        uRim: { value: L.rim },
        uSeed: { value: i * 1.7 },
      },
      vertexShader: /* glsl */ `
        attribute float aOp; attribute float aHead; attribute float aLen;
        varying float vF; varying float vZ; varying float vOp; varying float vHead; varying float vLen;
        void main(){
          vZ = position.z; vOp = aOp; vHead = aHead; vLen = aLen;
          vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
          vec3 n = normalize(normalMatrix * mat3(instanceMatrix) * normal);
          vF = abs(dot(n, normalize(-mv.xyz)));
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uTime, uOp, uRim, uSeed; uniform vec3 uC1, uC2;
        varying float vF; varying float vZ; varying float vOp; varying float vHead; varying float vLen;
        void main(){
          if (vZ > vHead) discard;
          // tengah sinar terang, tepi memudar (silinder terlihat seperti berkas cahaya padat)
          float core = pow(vF, uRim);
          float d = vZ * vLen;
          // denyut energi mengalir dari ujung Ea ke depan + getar halus
          float flow = 0.82 + 0.18 * sin(d * 0.9 - uTime * 38.0 + uSeed) + 0.06 * sin(d * 3.1 - uTime * 71.0);
          float ends = smoothstep(0.0, min(0.04, 1.5 / max(1.0, vLen)), vZ) * (1.0 - smoothstep(vHead - min(0.06, 2.0 / max(1.0, vLen)), vHead, vZ));
          float a = clamp(core * flow * ends * vOp * uOp, 0.0, 1.0);
          gl_FragColor = vec4(mix(uC1, uC2, core) * (1.1 + 0.3 * flow), a);
        }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      fog: false,
    });
    const me = new THREE.InstancedMesh(geo, m, max);
    me.frustumCulled = false;
    me.count = 0;
    me.renderOrder = 40 + i;
    me.userData["noOutline"] = true;
    root.add(me);
    return me;
  });
  // kepala (titik hantam) & pangkal (kilatan di ujung Ea) memakai sprite instanced sederhana
  const glowTex = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const x = c.getContext("2d")!;
    const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(0.25, "rgba(255,200,170,.8)");
    gr.addColorStop(0.6, "rgba(255,40,20,.25)");
    gr.addColorStop(1, "rgba(255,0,0,0)");
    x.fillStyle = gr;
    x.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  const GL = max * 2;
  const glows = Array.from({ length: GL }, () => {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
      }),
    );
    sp.visible = false;
    sp.renderOrder = 44;
    root.add(sp);
    return sp;
  });
  const o = new THREE.Object3D();
  let n = 0,
    gn = 0;
  const glow = (x: number, y: number, z: number, s: number, op: number) => {
    const sp = glows[gn++];
    if (!sp) return;
    sp.visible = op > 0.01;
    sp.position.set(x, y, z);
    sp.scale.setScalar(s);
    sp.material.opacity = Math.min(1, op);
  };
  return {
    root,
    begin() {
      n = 0;
      gn = 0;
    },
    put(ax, ay, az, bx, by, bz, w, op, head = 1) {
      if (n >= max || op <= 0.004 || w <= 0) return;
      const L = Math.hypot(bx - ax, by - ay, bz - az);
      if (L < 0.05) return;
      o.position.set(ax, ay, az);
      o.lookAt(bx, by, bz);
      o.scale.set(w, w, L);
      o.updateMatrix();
      meshes.forEach((me, i) => {
        o.scale.set(w * LAYERS[i]!.w, w * LAYERS[i]!.w, L);
        o.updateMatrix();
        me.setMatrixAt(n, o.matrix);
      });
      opA.setX(n, op);
      headA.setX(n, Math.max(0.001, Math.min(1, head)));
      lenA.setX(n, L);
      n++;
      const h = Math.max(0.001, Math.min(1, head));
      glow(ax, ay, az, w * 3.2, op * 0.9);
      glow(ax + (bx - ax) * h, ay + (by - ay) * h, az + (bz - az) * h, w * 4, op * 0.75);
    },
    end(t) {
      uTime.value = t;
      for (const me of meshes) {
        me.count = n;
        me.instanceMatrix.needsUpdate = true;
      }
      opA.needsUpdate = headA.needsUpdate = lenA.needsUpdate = true;
      for (let i = gn; i < GL; i++) glows[i]!.visible = false;
      root.visible = n > 0;
    },
  };
}