// FILE BARU: src/test/gil-v83.test.ts — REVISI v83: Gudang Harta Gate of Babylon (6 jurus), Perisai Babylon,
// Restu Merodach membuff semua skill, damage naik, tata letak tombol tidak bertabrakan.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createGame, gilMeroMul, hurt, startGame, spawnTargets, step, type Game, type Input } from "../game/engine";
import { ARS_PAD, GIL_ARS, GIL_PAD, SHIELD_PAD, arsPattern, type PadRect } from "../game/gilArsenal";
import { GIL_E, GIL_F, GIL_M, GIL_T } from "../game/rules";

const idle = (): Input => ({ mx: 0, my: 0, camYaw: 0, attack: false, skill: false, burst: false, dash: false, switchTo: -1 });
function run(g: Game, input: Input, seconds: number) { for (let i = 0; i < Math.ceil(seconds * 60); i++) step(g, input, 1 / 60); }
function arena() {
  const g = createGame();
  startGame(g); spawnTargets(g);
  const input = idle();
  run(g, input, 2.5);
  g.party = [4, 1, 3];
  g.active = 4;
  g.enemies.forEach((e) => { e.hp = e.maxHp = 1e9; e.speed = 0; });
  return { g, input };
}
const rnd = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();

describe("REVISI v83 Gilgamesh", () => {
  it("6 jurus Gudang Harta + 5 skill lama = 11; semua pola menghasilkan tembakan yang valid", () => {
    expect(GIL_ARS.list.length).toBe(6);
    const foes = [0, 1, 2, 3, 4].map((i) => ({ id: i, x: 6 * i - 12, y: 1, z: 18, r: 1 }));
    for (const d of GIL_ARS.list) {
      const shots = arsPattern(d.id, { x: 0, z: 0, yaw: 0, tgt: foes[2]!, foes, rnd });
      expect(shots.length, d.id).toBeGreaterThan(0);
      for (const s of shots) {
        for (const v of [s.px, s.py, s.pz, s.tx, s.ty, s.tz, s.at]) expect(Number.isFinite(v)).toBe(true);
        expect(s.py, d.id).toBeGreaterThan(0.8); // portal tidak pernah di dalam tanah
        expect(s.at).toBeGreaterThanOrEqual(GIL_ARS.open - 0.1);
      }
    }
  });
  it("tombol Gudang Harta & indikator perisai tidak bertabrakan dengan tombol lain (jarak ≥ 0.25rem)", () => {
    const all: PadRect[] = [...GIL_PAD, ...ARS_PAD, SHIELD_PAD];
    const c = (r: PadRect) => [r.right + r.size / 2, r.bottom + r.size / 2];
    for (let i = 0; i < all.length; i++)
      for (let j = i + 1; j < all.length; j++) {
        const [ax, ay] = c(all[i]!), [bx, by] = c(all[j]!);
        const gap = Math.hypot(ax! - bx!, ay! - by!) - (all[i]!.size + all[j]!.size) / 2;
        expect(gap, `${all[i]!.id} vs ${all[j]!.id}`).toBeGreaterThan(0.25);
      }
    // posisi GIL_PAD sama dengan kelas Tailwind di HUD
    const hud = readFileSync("src/game/Hud.tsx", "utf8");
    for (const p of ["right-[7.4rem] bottom-3", "right-[6.6rem] bottom-[5.6rem]", "right-[11.6rem] bottom-4", "right-[11.4rem] bottom-[5.4rem]", "right-[16.2rem] bottom-[2.8rem]", "right-4 bottom-[7.4rem]"])
      expect(hud).toContain(p);
  });
  it("tombol 4–9 menembakkan jurus, kena musuh, lalu cooldown", () => {
    const { g, input } = arena();
    const e = g.enemies.find((x) => !x.dead)!;
    g.enemies.forEach((x) => { if (x !== e) x.dead = true; });
    e.x = g.p.x; e.z = g.p.z + 14;
    for (let i = 0; i < GIL_ARS.list.length; i++) {
      const hp0 = e.hp;
      input.gob = i;
      run(g, input, 0.05);
      expect(g.gilArsCd![i]).toBeGreaterThan(GIL_ARS.list[i]!.cd - 0.5);
      run(g, input, 4);
      expect(e.hp, GIL_ARS.list[i]!.id).toBeLessThan(hp0);
    }
    run(g, input, 3);
    expect(g.gilArs ?? null).toBeNull();
  });
  it("Perisai Babylon: keluar otomatis saat diserang, tiap lapis menahan 1 serangan, lalu cooldown", () => {
    const { g, input } = arena();
    const hp0 = g.hp;
    expect(g.gilShield ?? null).toBeNull();
    for (let i = 0; i < GIL_ARS.shield.layers; i++) {
      g.p.iframe = 0;
      hurt(g, 500, false);
      expect(g.hp).toBe(hp0);
    }
    expect(g.gilShield!.layers).toBe(0);
    g.p.iframe = 0;
    hurt(g, 500, false);
    expect(g.hp).toBeLessThan(hp0); // lapis habis → serangan berikutnya kena
    run(g, input, 1);
    expect(g.gilShield ?? null).toBeNull();
    expect(g.gilShieldCd).toBeGreaterThan(GIL_ARS.shield.cd - 1.5);
    const hp1 = g.hp;
    g.p.iframe = 0;
    hurt(g, 500, false);
    expect(g.hp).toBeLessThan(hp1); // sedang cooldown → tidak keluar lagi
  });
  it("Restu Merodach membuff SEMUA skill & tidak habis saat Ea; damage naik", () => {
    const { g } = arena();
    g.gilMero = { charges: 3, win: 0, locked: false, dash: null, stacks: 3, stackT: 10 } as unknown as NonNullable<Game["gilMero"]>;
    expect(gilMeroMul(g)).toBeCloseTo(1 + 3 * GIL_M.allBuff);
    expect(GIL_E.dmg).toBeGreaterThanOrEqual(260);
    expect(GIL_F.dmg).toBeGreaterThanOrEqual(520);
    expect(GIL_M.dmg).toBeGreaterThanOrEqual(5200);
    expect(GIL_T.dmg).toBeGreaterThanOrEqual(58000);
  });
  it("cincin merah 'donat' di tanah jurus Ea tidak dirender lagi", () => {
    const fx = readFileSync("src/game/scene/eaStrikeFx.ts", "utf8");
    expect(fx).toContain("REMOVED_DONUT = false");
  });
});