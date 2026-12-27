import * as THREE from "three";
import { brickDetailTexture } from "./urukTextures";

/** REVISI v22: MATERIAL BANGUNAN KOTA HD — tembok, gerbang, menara, rumah & lapak dulu warna polos (Lambert tanpa
 *  tekstur). Kini warna tiap kotak dikalikan pola BATA LUMPUR triplanar (sumbu dunia, 2.4 m per ulangan) → bata, nat &
 *  retak terlihat dari dekat, memudar halus dari jauh (tanpa kedip moiré). Satu material, tanpa UV → tetap ringan. */
/** REVISI v23: diekspor → jembatan Eufrat juga bertekstur bata HD */
export function cityBrickMat() {
  const tex = brickDetailTexture();
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  if (!tex) return m;
  m.onBeforeCompile = (sh) => {
    sh.uniforms["uBrick"] = { value: tex };
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vBkP;\nvarying vec3 vBkN;")
      .replace(
        "#include <project_vertex>",
        "#include <project_vertex>\nvBkP = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvBkN = normalize(mat3(modelMatrix) * objectNormal);",
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform sampler2D uBrick;\nvarying vec3 vBkP;\nvarying vec3 vBkN;",
      )
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        {
          vec3 an = abs(normalize(vBkN));
          float top = step(max(an.x, an.z), an.y);
          vec2 uvB = top > 0.5 ? vBkP.xz * 0.3 : (an.x > an.z ? vBkP.zy : vBkP.xy) * 0.4167;
          float bk = texture2D(uBrick, uvB).r * 1.22;
          float fade = clamp(1.0 - distance(vBkP, cameraPosition) / 260.0, 0.0, 1.0);
          diffuseColor.rgb *= mix(1.0, bk, fade * mix(0.9, 0.35, top));
        }`,
      );
  };
  m.customProgramCacheKey = () => "uruk-city-brick-v22";
  return m;
}