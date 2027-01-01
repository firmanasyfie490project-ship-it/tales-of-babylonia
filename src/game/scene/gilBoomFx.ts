// REVISI v87: LEDAKAN API BESAR Gate of Babylon (Bola 360° & Fokus Bintang & pedang raksasa Lorong Langit).
// Kilatan putih-emas → bola api bergolak (shader noise, inti putih → kuning → jingga → merah tua) → lidah api menyembur
// → gelombang kejut jingga di tanah → bara api beterbangan → asap gelap naik lalu memudar. Tanpa getaran kamera.
// Kolam 4 ledakan (tidak membuat mesh baru tiap ledakan); data murni ada di g.gilBooms (engine).
import * as THREE from "three";
import { GIL_BOOM_T, type Game } from "../engine";
import { glowSprite } from "./builders";

const PI = Math.PI,
  TAU = PI * 2;
const POOL = 4,
  TONGUES = 22,
  EMBERS = 54;

const NOISE = /* glsl */ `
vec3 m289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 m289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 perm(vec4 x){return m289(((x*34.0)+1.0)*x);}
vec4 tis(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.0-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
  i=m289(i);
  vec4 p=perm(perm(perm(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;vec4 s1=floor(b1)*2.0+1.0;vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=tis(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
float fbm(vec3 p){float a=0.5,s=0.0;for(int i=0;i<4;i++){s+=a*snoise(p);p*=2.03;a*=0.5;}return s;}
`;

/** bola api bergolak: vertex didorong noise, warna dari panas (inti putih → kuning → jingga → merah tua → asap) */
function fireMaterial(smoke: boolean) {
  return new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uTime: { value: 0 }, uSeed: { value: 0 }, uOp: { value: 0 } },
    vertexShader: /* glsl */ `
      uniform float uT; uniform float uTime; uniform float uSeed;
      varying float vN; varying vec3 vNrm; varying vec3 vView;
      ${NOISE}
      void main(){
        vec3 p = position;
        float n = fbm(p * 1.6 + vec3(0.0, -uTime * ${smoke ? "0.6" : "1.7"}, uSeed));
        vN = n;
        p += normal * n * ${smoke ? "0.32" : "0.42"};
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vNrm = normalize(normalMatrix * normal);
        vView = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uT; uniform float uOp;
      varying float vN; varying vec3 vNrm; varying vec3 vView;
      void main(){
        float fres = clamp(dot(vNrm, vView), 0.0, 1.0);
        ${
          smoke
            ? `float a = smoothstep(-0.35, 0.45, vN) * (0.35 + 0.65 * fres);
        vec3 c = mix(vec3(0.09, 0.06, 0.05), vec3(0.28, 0.2, 0.14), smoothstep(-0.2, 0.6, vN));
        gl_FragColor = vec4(c, a * uOp);`
            : `float heat = clamp(fres * 1.15 + vN * 0.55 - uT * 0.9, 0.0, 1.2);
        vec3 c = mix(vec3(0.35, 0.04, 0.0), vec3(1.0, 0.32, 0.03), smoothstep(0.05, 0.45, heat));
        c = mix(c, vec3(1.0, 0.78, 0.25), smoothstep(0.45, 0.8, heat));
        c = mix(c, vec3(1.0, 0.97, 0.85), smoothstep(0.8, 1.1, heat));
        float a = smoothstep(0.02, 0.35, heat + 0.15) * uOp;
        gl_FragColor = vec4(c * (1.1 + heat * 0.6), a);`
        }
      }`,
    transparent: true,
    depthWrite: false,
    blending: smoke ? THREE.NormalBlending : THREE.AdditiveBlending,
    fog: false,
  });
}
const add = (color: number) =>
  new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
  });
const ease = (k: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3);
const fadeIO = (t: number, a: number, b: number, c: number) =>
  t < a ? 0 : t < b ? (t - a) / (b - a) : Math.max(0, 1 - (t - b) / (c - b));

interface Rig {
  g: THREE.Group;
  fire: THREE.Mesh;
  fireMat: THREE.ShaderMaterial;
  smoke: THREE.Mesh;
  smokeMat: THREE.ShaderMaterial;
  tongues: THREE.InstancedMesh;
  tongueMat: THREE.ShaderMaterial;
  embers: THREE.InstancedMesh;
  emberMat: THREE.MeshBasicMaterial;
  ring: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  flash: THREE.Sprite;
  glow: THREE.Sprite;
  dirs: THREE.Vector3[];
  ev: { x: number; y: number; z: number; vx: number; vy: number; vz: number; s: number }[];
  key: string;
}

export function createGilBoomFx() {
  const root = new THREE.Group();
  root.visible = false;
  const o = new THREE.Object3D();
  const sphereGeo = new THREE.IcosahedronGeometry(1, 4);
  const tongueGeo = new THREE.IcosahedronGeometry(1, 2).scale(0.42, 1, 0.42).translate(0, 0.8, 0);
  const emberGeo = new THREE.OctahedronGeometry(0.09, 0);
  const ringGeo = new THREE.RingGeometry(0.82, 1, 72).rotateX(-PI / 2);
  const rigs: Rig[] = [];
  for (let k = 0; k < POOL; k++) {
    const g = new THREE.Group();
    g.visible = false;
    root.add(g);
    const fireMat = fireMaterial(false),
      smokeMat = fireMaterial(true),
      tongueMat = fireMaterial(false);
    fireMat.uniforms["uSeed"]!.value = tongueMat.uniforms["uSeed"]!.value = k * 17.3;
    smokeMat.uniforms["uSeed"]!.value = k * 9.1 + 4;
    const smoke = new THREE.Mesh(sphereGeo, smokeMat);
    smoke.renderOrder = 2;
    const fire = new THREE.Mesh(sphereGeo, fireMat);
    fire.renderOrder = 3;
    const tongues = new THREE.InstancedMesh(tongueGeo, tongueMat, TONGUES);
    tongues.frustumCulled = false;
    tongues.renderOrder = 3;
    const emberMat = add(0xffc25a);
    const embers = new THREE.InstancedMesh(emberGeo, emberMat, EMBERS);
    embers.frustumCulled = false;
    const ringMat = add(0xff8a2a);
    const ring = new THREE.Mesh(ringGeo, ringMat);
    const flash = glowSprite(0xfff3d6, 1, 0),
      glow = glowSprite(0xff7a1e, 1, 0);
    g.add(smoke, fire, tongues, embers, ring, flash, glow);
    const dirs = Array.from({ length: TONGUES }, (_, i) => {
      // lidah api menyebar ke segala arah, lebih banyak ke atas & menyamping
      const a = i * 2.39996 + k,
        y = 0.15 + 0.85 * ((i * 0.618) % 1);
      const r = Math.sqrt(1 - y * y);
      return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r).normalize();
    });
    rigs.push({
      g,
      fire,
      fireMat,
      smoke,
      smokeMat,
      tongues,
      tongueMat,
      embers,
      emberMat,
      ring,
      ringMat,
      flash,
      glow,
      dirs,
      ev: [],
      key: "",
    });
  }
  const up = new THREE.Vector3(0, 1, 0),
    q = new THREE.Quaternion();
  return {
    root,
    update(g: Game, t: number) {
      const B = g.gilBooms;
      if (!B?.length) {
        root.visible = false;
        for (const r of rigs) r.key = "";
        return;
      }
      root.visible = true;
      rigs.forEach((R, i) => {
        const b = B[i];
        if (!b) {
          R.g.visible = false;
          R.key = "";
          return;
        }
        const key = `${b.x.toFixed(2)},${b.z.toFixed(2)},${b.r.toFixed(2)}`;
        if (R.key !== key) {
          // ledakan baru di slot ini → siapkan bara api
          R.key = key;
          R.ev = Array.from({ length: EMBERS }, () => {
            const a = Math.random() * TAU,
              e = 0.15 + Math.random() * 1.2,
              sp = b.r * (0.9 + Math.random() * 1.6);
            return {
              x: 0,
              y: 0,
              z: 0,
              vx: Math.cos(a) * Math.cos(e) * sp,
              vy: Math.sin(e) * sp + 2,
              vz: Math.sin(a) * Math.cos(e) * sp,
              s: 0.6 + Math.random() * 1.4,
            };
          });
        }
        const bt = b.t,
          u = bt / GIL_BOOM_T,
          r = b.r;
        R.g.visible = true;
        R.g.position.set(b.x, Math.max(0, b.y - 0.3), b.z);
        // kilatan awal
        R.flash.position.set(0, r * 0.35, 0);
        R.flash.scale.setScalar(r * (1.6 + ease(bt / 0.18) * 1.6));
        R.flash.material.opacity = Math.max(0, 1 - bt / 0.32);
        R.glow.position.set(0, r * 0.4, 0);
        R.glow.scale.setScalar(r * 3.4 * (0.6 + ease(bt / 0.5) * 0.5));
        R.glow.material.opacity = 0.7 * fadeIO(bt, 0, 0.08, 1.5);
        // bola api bergolak
        const fs = r * (0.22 + 0.78 * ease(bt / 0.55)) * (1 + 0.08 * Math.max(0, bt - 0.55));
        R.fire.position.set(0, r * 0.3 + bt * 1.4, 0);
        R.fire.scale.set(fs, fs * 0.92, fs);
        R.fire.rotation.y = bt * 0.4;
        R.fireMat.uniforms["uT"]!.value = Math.min(1, bt / 1.5);
        R.fireMat.uniforms["uTime"]!.value = t;
        R.fireMat.uniforms["uOp"]!.value = fadeIO(bt, 0, 0.05, 1.7);
        R.fire.visible = bt < 1.7;
        // lidah api menyembur keluar lalu menyusut
        R.tongueMat.uniforms["uT"]!.value = Math.min(1, bt / 1.1);
        R.tongueMat.uniforms["uTime"]!.value = t * 1.3;
        R.tongueMat.uniforms["uOp"]!.value = fadeIO(bt, 0, 0.06, 1.2);
        const te = ease(bt / 0.5);
        for (let k = 0; k < TONGUES; k++) {
          const d = R.dirs[k]!,
            len = r * (0.55 + 0.35 * ((k * 0.37) % 1)) * te * Math.max(0, 1 - bt / 1.25);
          o.position.set(d.x * fs * 0.6, r * 0.3 + bt * 1.4 + d.y * fs * 0.6, d.z * fs * 0.6);
          q.setFromUnitVectors(up, d);
          o.quaternion.copy(q);
          o.scale.set(len * 0.55 + 0.01, len + 0.01, len * 0.55 + 0.01);
          o.updateMatrix();
          R.tongues.setMatrixAt(k, o.matrix);
        }
        R.tongues.instanceMatrix.needsUpdate = true;
        R.tongues.visible = bt < 1.25;
        // asap gelap naik lalu memudar
        const ss = r * (0.7 + 0.55 * ease(bt / 1.2) + bt * 0.12);
        R.smoke.position.set(0, r * 0.35 + bt * 2.6, 0);
        R.smoke.scale.set(ss, ss * 0.8, ss);
        R.smokeMat.uniforms["uTime"]!.value = t;
        R.smokeMat.uniforms["uOp"]!.value = 0.62 * fadeIO(bt, 0.25, 0.9, GIL_BOOM_T);
        R.smoke.visible = bt > 0.25;
        // gelombang kejut jingga di tanah
        R.ring.position.set(0, 0.12, 0);
        R.ring.scale.setScalar(r * (0.4 + 2.3 * ease(bt / 0.75)));
        R.ringMat.opacity = 0.9 * Math.max(0, 1 - bt / 0.8);
        // bara api
        for (let k = 0; k < EMBERS; k++) {
          const e = R.ev[k]!,
            tt = Math.min(bt, 2.2);
          o.position.set(
            e.vx * tt * 0.55,
            r * 0.3 + e.vy * tt * 0.55 - 4.9 * tt * tt * 0.55,
            e.vz * tt * 0.55,
          );
          if (o.position.y < 0.05) o.position.y = 0.05;
          o.rotation.set(bt * 7 + k, bt * 5, 0);
          o.scale.setScalar(e.s * Math.max(0.01, 1 - bt / 2.2));
          o.updateMatrix();
          R.embers.setMatrixAt(k, o.matrix);
        }
        R.embers.instanceMatrix.needsUpdate = true;
        R.emberMat.opacity = Math.max(0, 1 - u * 1.1);
      });
    },
  };
}