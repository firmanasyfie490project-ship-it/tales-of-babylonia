// FILE: src/test/gil-v97.test.ts  (FILE BARU)
// REVISI v97: pose tangan Rantai Enkidu (cukup ke atas) & Gatling Belati (ke depan), rambut & zirah Gilgamesh dirombak
// sesuai lembar referensi, efek Tangkisan Ea meniru adegan Fate/stay night menangkis lumpur hitam.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createGame, hurt, startPractice, step, type Game, type Input } from "../game/engine";
import { GIL_PARRY } from "../game/rules";

const idle = (): Input => ({ mx: 0, my: 0, camYaw: 0, attack: false, skill: false, burst: false, dash: false, switchTo: -1 });
const src = (f: string) => readFileSync(f, "utf8");
function gilDuel(): Game {
  const g = createGame();
  startPractice(g, "duel");
  g.party = [4, 1, 2];
  g.active = 4;
  return g;
}

describe("REVISI v97", () => {
  it("pose: jurus Enkidu cukup mengangkat tangan ke atas, Gatling menodong ke depan", () => {
    const he = src("src/game/scene/heroes.ts");
    expect(he).toContain("enk=!!(G4.gilFang||G4.gilLegion||(G4.gilArsChains?.length??0)>0),gat=!!G4.gilAegis");
    expect(he).toContain("r.armR.rotation.set(-1.57+rc,0,-0.04)");
    expect(he).toContain("REVISI v97 Rantai Enkidu: tangan kanan CUKUP TERANGKAT KE ATAS");
    expect(he).not.toContain("bersedekap angkuh (kedua lengan menyilang di dada)");
  });
  it("model zirah: rambut baru (depan naik, belakang turun ke tengkuk), dada & pauldron tanpa cincin melayang", () => {
    const he = src("src/game/scene/heroes.ts");
    expect(he).toContain("REVISI v97 RAMBUT ZIRAH DIROMBAK TOTAL");
    expect(he).toContain("belakang-bawah: rambut REBAH mengikuti tempurung");
    expect(he).not.toContain("REVISI v96 RAMBUT ZIRAH");
    expect(he).toContain("REVISI v97 ZIRAH DEPAN");
    expect(he).toContain("REVISI v97 PAULDRON");
    expect(he).toContain("const CA=[-1.5,1.5,PI*0.74,-PI*0.74,PI];");
    // cincin navy pauldron lama yang melayang sudah dihapus
    expect(he).not.toContain("pp.add(hring(0.135-k*0.012,0.007,TAU,40),LINE");
  });
  it("efek tangkisan: tornado kerucut Ea + lumpur hitam ter-pool (tanpa alokasi per frame)", () => {
    const fx = src("src/game/scene/gilDefFx.ts");
    expect(fx).toContain("LUMPUR HITAM");
    expect(fx).toContain("new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), mudMat, NM)");
    expect(fx).toContain("const helix = (");
    const upd = fx.slice(fx.indexOf("update(g: Game, t: number)"));
    expect(upd).not.toMatch(/new THREE\./);
    expect(upd).not.toContain("Math.random");
  });
  it("tangkisan tetap menelan serangan ke-6 & Gilgamesh diam", () => {
    const h = gilDuel();
    h.gilEaKey = true;
    for (let i = 0; i < 5; i++) {
      hurt(h, 1, false);
      h.p.iframe = 0;
    }
    const hp = h.hp;
    hurt(h, 50, false);
    expect(h.gilParry).toBeTruthy();
    expect(h.hp).toBe(hp);
    const x0 = h.p.x;
    for (let t = 0; t < GIL_PARRY.hitAt; t += 1 / 60) step(h, { ...idle(), mx: 1 }, 1 / 60);
    expect(Math.abs(h.p.x - x0)).toBeLessThan(0.05);
  });
});