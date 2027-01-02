// FILE: src/test/gil-v96.test.ts  (FILE BARU)
// REVISI v96: Perisai Raja Babylon (H), Tangkisan Badai Primordial Ea otomatis, tombol Ea merah & tata letak rapi,
// pose GOB satu tangan, bidikan laser C lurus, awan pilar tebal, kalung & rambut Gilgamesh.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createGame, hurt, startPractice, step, type Game, type Input } from "../game/engine";
import { ARS_PAD, GIL_C_PAD, GIL_PAD, GIL_SHIELD_PAD, type PadRect } from "../game/gilArsenal";
import { GIL_PARRY, GIL_SHIELD } from "../game/rules";

const idle = (): Input => ({ mx: 0, my: 0, camYaw: 0, attack: false, skill: false, burst: false, dash: false, switchTo: -1 });
const src = (f: string) => readFileSync(f, "utf8");
function gilDuel(): Game {
  const g = createGame();
  startPractice(g, "duel");
  g.party = [4, 1, 2];
  g.active = 4;
  return g;
}
const run = (g: Game, sec: number, inp = idle()) => {
  for (let t = 0; t < sec; t += 1 / 60) step(g, inp, 1 / 60);
};

describe("REVISI v96", () => {
  it("Perisai Raja Babylon: shield 10 dtk, cooldown 10 dtk, damage masuk berkurang", () => {
    expect(GIL_SHIELD.dur).toBe(10);
    expect(GIL_SHIELD.cd).toBe(10);
    const g = gilDuel();
    step(g, { ...idle(), gilShield: true }, 1 / 60);
    expect(g.gilShieldT ?? 0).toBeGreaterThan(9.5);
    expect(g.gilShieldCd ?? 0).toBeGreaterThan(9.5);
    expect(g.shield).toBeGreaterThan(0);
    // tidak bisa dipakai lagi selama cooldown
    const s0 = g.gilShieldCd!;
    step(g, { ...idle(), gilShield: true }, 1 / 60);
    expect(g.gilShieldCd!).toBeLessThan(s0);
    run(g, 10.2);
    expect(g.gilShieldT ?? 0).toBe(0);
    expect(g.gilShieldCd ?? 0).toBe(0);
  });
  it("Tangkisan Ea otomatis: hanya setelah Raungan Ea, terpicu saat LEBIH DARI 5 serangan beruntun, CD 7 dtk", () => {
    expect(GIL_PARRY.cd).toBe(7);
    expect(GIL_PARRY.need).toBe(6);
    const g = gilDuel();
    g.gilEaKey = false;
    for (let i = 0; i < 8; i++) hurt(g, 1, false);
    expect(g.gilParry ?? null).toBeNull();
    const h = gilDuel();
    h.gilEaKey = true;
    for (let i = 0; i < 5; i++) {
      hurt(h, 1, false);
      h.p.iframe = 0;
    }
    expect(h.gilParry ?? null).toBeNull();
    const hp = h.hp;
    hurt(h, 50, false);
    expect(h.gilParry).toBeTruthy();
    expect(h.hp).toBe(hp); // serangan ke-6 ditangkis
    expect(h.gilParryCd).toBe(GIL_PARRY.cd);
    // selama tangkisan Gilgamesh diam di tempat
    const x0 = h.p.x,
      z0 = h.p.z;
    run(h, 0.3, { ...idle(), mx: 1, my: 1 });
    expect(Math.hypot(h.p.x - x0, h.p.z - z0)).toBeLessThan(0.05);
  });
  it("Tangkisan Ea menghempaskan musuh dekat jauh keluar", () => {
    const g = gilDuel();
    g.gilEaKey = true;
    const e = g.enemies.find((q) => !q.dead)!;
    e.x = g.p.x + 3;
    e.z = g.p.z;
    e.spawnT = 0;
    const d0 = Math.hypot(e.x - g.p.x, e.z - g.p.z);
    for (let i = 0; i < 6; i++) {
      hurt(g, 1, false);
      g.p.iframe = 0;
    }
    expect(g.gilParry).toBeTruthy();
    run(g, GIL_PARRY.dur + 0.2);
    expect(g.gilParry ?? null).toBeNull();
    expect(Math.hypot(e.x - g.p.x, e.z - g.p.z)).toBeGreaterThan(d0 + 4);
  });
  it("tata letak: tombol perisai & C tidak menabrak tombol lain", () => {
    const all: PadRect[] = [...GIL_PAD, ...ARS_PAD, GIL_SHIELD_PAD, GIL_C_PAD];
    const c = (r: PadRect) => [r.right + r.size / 2, r.bottom + r.size / 2];
    for (let i = 0; i < all.length; i++)
      for (let j = i + 1; j < all.length; j++) {
        const [ax, ay] = c(all[i]!),
          [bx, by] = c(all[j]!);
        const gap = Math.hypot(ax! - bx!, ay! - by!) - (all[i]!.size + all[j]!.size) / 2;
        expect(gap, `${all[i]!.id} vs ${all[j]!.id}`).toBeGreaterThan(0.2);
      }
    const hud = src("src/game/Hud.tsx");
    expect(hud).toContain('pos="right-[16.2rem] bottom-[6.6rem]" ring="border-red-500/90"');
    expect(hud).toContain("const ER = s.active === 4 && !!s.gilEaKey");
    expect(hud).toContain("GilShieldBtn");
  });
  it("visual: perisai emas sendiri, pose GOB satu tangan, C dibidik dari bahu, awan pilar tebal, Ea HD", () => {
    expect(src("src/game/scene/gilDefFx.ts")).toContain("royalShield");
    expect(src("src/game/scene/entities.ts")).toContain("!((g.gilShieldT ?? 0) > 0 && g.active === 4)");
    const he = src("src/game/scene/heroes.ts");
    expect(he).toContain("gobFw=_gobKick>0.2");
    expect(he).toContain("armAim(r.armR,lx,wy,lz,0)");
    expect(he).toContain("REVISI v96 KALUNG TARING HD");
    expect(src("src/game/scene/eaSkillFx.ts")).toContain("puffMap");
    expect(src("src/game/scene/eaStrikeFx.ts")).toContain("crescentHot");
  });
});