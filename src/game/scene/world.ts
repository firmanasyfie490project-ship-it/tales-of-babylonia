// Dunia permainan: Arena Enkidu (oasis) dengan Kerajaan Uruk di sekelilingnya. Arena lantai lama diarsipkan
// di src/game/archive dan tidak ikut dimuat.
import * as THREE from "three";
import { PRACTICE_R } from "../rules";
import { exposureOf, sceneDetail, useSettings } from "../settings";
import { createOasisArena, OASIS_THEME } from "./oasisArena";
import { setUrukView } from "../urukWorld";
/** vektor sementara statis (tanpa alokasi per frame) */
const _viewDir = new THREE.Vector3();

interface Theme {
  skyBot: number;
  skyMid: number;
  skyTop: number;
  cloud: number;
  sun: number;
  fog: number;
  hemiSky: number;
  hemiGnd: number;
  hemiInt: number;
  dlCol: number;
  dlInt: number;
  floor: number;
  stone: number;
  ruin: number;
  rune1: number;
  rune2: number;
  cry: number;
  cryEm: number;
  mote1: number;
  mote2: number;
  fall: number; // +1 rises, -1 falls (snow/rain)
  stars: number; // 0..1 starfield & nebula strength
  eclipse: number; // 0..1 blood ring eclipse
  voidHole: number; // 0..1 cosmic black hole disc
  grass: boolean;
}

// HERO BARU Rukkhadevata — Heart of Irminsul: langit malam kosmik toska-ungu, cahaya zamrud, bintang rapat, daun gugur
const IRMINSUL_THEME: Theme = { skyBot: 0x2fc9a8, skyMid: 0x3b2a86, skyTop: 0x060a28, cloud: 0x5a4aa0, sun: 0xd8fff0, fog: 0x1e3a50, hemiSky: 0xb0ffe4, hemiGnd: 0x3a2a5e, hemiInt: 1.45, dlCol: 0xdcfff2, dlInt: 1.7, floor: 0xe8fff4, stone: 0x3a5a5a, ruin: 0x5a8a80, rune1: 0x2affa0, rune2: 0xbfffe8, cry: 0x8affd0, cryEm: 0x1a7a5a, mote1: 0x9bff6a, mote2: 0xd8ffe8, fall: -0.45, stars: 1.15, eclipse: 0, voidHole: 0, grass: true };
/** Kualitas Rendah/Sedang: kurangi objek berulang (penonton, pohon, prajurit, batu) secara merata — bentuk arena tetap utuh. */
function thinScenery(root: THREE.Object3D) {
  const keep = sceneDetail();
  if (keep >= 1) return;
  root.traverse((o) => {
    const im = o as THREE.InstancedMesh;
    if (!im.isInstancedMesh || im.count < 40 || im.userData["noThin"]) return;
    // acak urutan instance (deterministik) lalu potong — pengurangan tersebar merata, bukan memotong satu sisi
    const n = im.count, mA = new THREE.Matrix4(), mB = new THREE.Matrix4(), cA = new THREE.Color(), cB = new THREE.Color();
    let seed = 1234567;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      im.getMatrixAt(i, mA); im.getMatrixAt(j, mB); im.setMatrixAt(i, mB); im.setMatrixAt(j, mA);
      if (im.instanceColor) { im.getColorAt(i, cA); im.getColorAt(j, cB); im.setColorAt(i, cB); im.setColorAt(j, cA); }
    }
    im.count = Math.max(20, Math.floor(n * keep));
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
  });
}

export function createWorld() {
  const root = new THREE.Group();
  const holder = new THREE.Group();
  holder.name = "oasis-holder";
  root.add(holder);
  // Arena dibangun saat pertama kali dibutuhkan (di balik layar loading), lalu shader-nya dikompilasi di depan.
  let oasis: ReturnType<typeof createOasisArena> | null = null;
  let pendingCompile: THREE.Object3D[] | null = null;
  const getOasis = () => {
    if (!oasis) {
      oasis = createOasisArena(PRACTICE_R);
      thinScenery(oasis.group);
      holder.add(oasis.group);
      pendingCompile = [oasis.group];
    }
    return oasis;
  };
  const time = { value: 0 };
  const uMote1 = { value: new THREE.Color(OASIS_THEME.mote1) };
  const uMote2 = { value: new THREE.Color(OASIS_THEME.mote2) };
  const uFall = { value: OASIS_THEME.fall };

  const hemi = new THREE.HemisphereLight(0xdcefff, 0x8a94c8, 1.5);
  root.add(hemi);
  const dl = new THREE.DirectionalLight(0xfff4dd, 2.2);
  root.add(dl);

  // ambient motes and petals
  const MN = 260;
  const mp = new Float32Array(MN * 3), ms = new Float32Array(MN);
  for (let i = 0; i < MN; i++) {
    mp[i * 3] = (Math.random() - 0.5) * 52;
    mp[i * 3 + 1] = Math.random() * 12;
    mp[i * 3 + 2] = (Math.random() - 0.5) * 52;
    ms[i] = Math.random();
  }
  const mg = new THREE.BufferGeometry();
  mg.setAttribute("position", new THREE.BufferAttribute(mp, 3));
  mg.setAttribute("aSeed", new THREE.BufferAttribute(ms, 1));
  const motes = new THREE.Points(
    mg,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uTime: time, uScale: { value: 600 }, uC1: uMote1, uC2: uMote2, uFall },
      vertexShader: `uniform float uTime; uniform float uScale; uniform float uFall; attribute float aSeed; varying float vS;
      void main(){ vS = aSeed; vec3 p = position;
        p.y = mod(p.y + uTime*uFall*(.6+aSeed*.8), 12.);
        p.x += sin(uTime*.5 + aSeed*40.)*1.2; p.z += cos(uTime*.4 + aSeed*30.)*1.2;
        vec4 mv = modelViewMatrix * vec4(p,1.);
        gl_PointSize = (.10 + aSeed*.14) * uScale / -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying float vS; uniform vec3 uC1; uniform vec3 uC2; void main(){ vec2 c = gl_PointCoord - .5; float d = length(c * vec2(1., 1.6));
        if(d>.5) discard; vec3 col = vS > .55 ? uC1 : uC2;
        gl_FragColor = vec4(col, (1.-d*2.)*.9); }`,
    }),
  );
  motes.frustumCulled = false;
  root.add(motes);

  const fog = new THREE.Fog(OASIS_THEME.fog, 60, 330);
  const FOG_NIGHT = new THREE.Color(0x24336e);
  const fogBase = new THREE.Color(OASIS_THEME.fog);
  const tmp = new THREE.Color();

  return {
    root,
    /** Arena yang baru dibangun & perlu kompilasi shader di depan (sekali), lalu dikosongkan. */
    takeCompile(): THREE.Object3D[] | null { const c = pendingCompile; pendingCompile = null; return c; },
    fog,
    /** Langit, cahaya, kabut & partikel mengikuti jam dan cuaca Arena Enkidu; `irminsul` = langit ultimate Rukkhadevata. */
    update(t: number, dt: number, camera: THREE.Camera, pxScale: number, dk = 0, irminsul = false) {
      time.value = t;
      const o = getOasis();
      camera.getWorldDirection(_viewDir);
      setUrukView(_viewDir.x, _viewDir.z);
      const ws = useSettings.getState();
      o.update(t, camera.position, ws.oasisTime, ws.weatherRain, ws.weatherFog);
      const th: Theme = irminsul ? IRMINSUL_THEME : o.theme;
      const k = 1 - Math.exp(-2.6 * dt);
      const lerpC = (c: THREE.Color, hex: number) => c.lerp(tmp.setHex(hex), k);
      lerpC(fogBase, th.fog);
      lerpC(hemi.color, th.hemiSky);
      lerpC(hemi.groundColor, th.hemiGnd);
      lerpC(dl.color, th.dlCol);
      lerpC(uMote1.value, th.mote1);
      lerpC(uMote2.value, th.mote2);
      uFall.value += (th.fall - uFall.value) * k;
      fog.near += (o.theme.fogNear - fog.near) * k;
      fog.far += (o.theme.fogFar - fog.far) * k;
      // slider Penerangan (Pengaturan): 0 → 60%, normal 100%, maks 150%
      const lm = exposureOf(ws.brightness);
      hemi.intensity = (th.hemiInt - 0.6 * dk) * lm;
      dl.intensity = (th.dlInt - 1.3 * dk) * lm;
      fog.color.copy(fogBase).lerp(FOG_NIGHT, dk);
      // arah cahaya utama mengikuti matahari/bulan Arena Enkidu
      dl.position.copy(o.theme.lightDir).multiplyScalar(50);
      (motes.material as THREE.ShaderMaterial).uniforms["uScale"]!.value = pxScale;
    },
  };
}
