// REVISI v84 (menggantikan isi tes v83): 10 formasi Gate of Babylon, pasif Perisai Babylon dihapus,
// Kubah Pertahanan Depan memblokir, knock-up Semburan Tanah, Bola 360° tanpa celah, tombol tidak bertabrakan, damage naik.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  createGame,
  gilMeroMul,
  hurt,
  startGame,
  spawnTargets,
  step,
  type Game,
  type Input,
} from "../game/engine";
import {
  ARS_PAD,
  GIL_ARS,
  GIL_PAD,
  arsPlan,
  portalCloseEase,
  portalOpenEase,
  type PadRect,
} from "../game/gilArsenal";
import { GIL_E, GIL_F, GIL_M, GIL_T, GIL_Q } from "../game/rules";

const idle = (): Input => ({
  mx: 0,
  my: 0,
  camYaw: 0,
  attack: false,
  skill: false,
  burst: false,
  dash: false,
  switchTo: -1,
});
function run(g: Game, input: Input, seconds: number) {
  for (let i = 0; i < Math.ceil(seconds * 60); i++) step(g, input, 1 / 60);
}
function arena() {
  const g = createGame();
  startGame(g);
  spawnTargets(g);
  const input = idle();
  run(g, input, 2.5);
  g.party = [4, 1, 3];
  g.active = 4;
  g.enemies.forEach((e) => {
    e.hp = e.maxHp = 1e9;
    e.speed = 0;
  });
  return { g, input };
}
const rnd = (() => {
  let s = 7;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
})();
const foes = [0, 1, 2, 3, 4].map((i) => ({ id: i, x: 6 * i - 12, y: 1, z: 18, r: 1 }));
const ctx = () => ({ x: 0, z: 0, yaw: 0, tgt: foes[2]!, foes, rnd });

describe("REVISI v84 Gilgamesh — 10 formasi Gate of Babylon", () => {
  it("10 formasi, tombol keyboard unik; pola valid (portal tidak di dalam tanah)", () => {
    expect(GIL_ARS.list.length).toBe(10);
    expect(new Set(GIL_ARS.list.map((d) => d.code)).size).toBe(10);
    for (const d of GIL_ARS.list) {
      const { shots } = arsPlan(d.id, ctx());
      // REVISI v86: Gatling, Orbit, Lorong Langit & Semburan Tanah dijalankan mesin tiap frame; Rantai Enkidu hanya rantai
      if (d.id === "aegis" || d.id === "orbit" || d.id === "wings" || d.id === "corridor" || d.id === "erupt" || d.id === "legion") {
        expect(shots.length).toBe(0);
        continue;
      }
      expect(shots.length, d.id).toBeGreaterThan(0);
      for (const s of shots) {
        for (const v of [s.px, s.py, s.pz, s.tx, s.ty, s.tz, s.at])
          expect(Number.isFinite(v)).toBe(true);
        expect(s.py, d.id).toBeGreaterThanOrEqual(0.8);
        expect(s.at).toBeGreaterThanOrEqual(GIL_ARS.open - 0.1);
      }
    }
  });
  it("jumlah portal sesuai rancangan", () => {
    const uniq = (id: Parameters<typeof arsPlan>[0]) =>
      new Set(
        arsPlan(id, ctx()).shots.map(
          (s) => `${s.px.toFixed(2)},${s.py.toFixed(2)},${s.pz.toFixed(2)}`,
        ),
      ).size;
    // REVISI v86: Busur lebih banyak dari sebelumnya (dulu 11), Sayap beberapa portal, Fokus 10 portal tinggi
    expect(uniq("halo")).toBe(GIL_ARS.halo.n);
    expect(GIL_ARS.halo.n).toBeGreaterThan(11);
    // REVISI v88: Gerbang Pemburu dijalankan mesin tiap frame (portal mengepung musuh saat itu)
    expect(uniq("wings")).toBe(0);
    expect(uniq("canopy")).toBeGreaterThanOrEqual(30);
    expect(uniq("sphere")).toBeGreaterThanOrEqual(60);
    expect(uniq("focus")).toBe(GIL_ARS.focus.n);
    expect(arsPlan("legion", ctx()).chains.length).toBe(GIL_ARS.legion.chains);
  });
  it("Bola 360°: portal mengepung dari SEGALA arah tanpa celah (REVISI v85: menembak bergiliran + ledakan)", () => {
    const { shots } = arsPlan("sphere", ctx());
    const T = foes[2]!;
    // sebaran azimut: tak ada celah horizontal > 30°
    const az = shots.map((s) => Math.atan2(s.pz - T.z, s.px - T.x)).sort((a, b) => a - b);
    let gap = az[0]! + Math.PI * 2 - az[az.length - 1]!;
    for (let i = 1; i < az.length; i++) gap = Math.max(gap, az[i]! - az[i - 1]!);
    expect(gap).toBeLessThan(Math.PI / 6);
    expect(shots.some((s) => s.py > T.y + GIL_ARS.sphere.r * 0.9)).toBe(true); // ada portal di atas kepala
    const at = shots.map((s) => s.at);
    expect(Math.min(...at)).toBeGreaterThanOrEqual(GIL_ARS.sphere.tele);
    expect(Math.max(...at) - Math.min(...at)).toBeGreaterThan(1); // tidak serentak
    expect(shots.filter((s) => s.boom).length).toBe(1); // ledakan penutup
  });
  it("easing portal: buka 0→1 (sedikit melewati), tutup 1→0", () => {
    expect(portalOpenEase(0)).toBeCloseTo(0);
    expect(portalOpenEase(1)).toBeCloseTo(1);
    expect(Math.max(...[0.6, 0.7, 0.8, 0.9].map(portalOpenEase))).toBeGreaterThan(1);
    expect(portalCloseEase(0)).toBeCloseTo(1);
    expect(portalCloseEase(1)).toBeCloseTo(0);
  });
  it("tombol formasi tidak bertabrakan dengan tombol lain (jarak ≥ 0.25rem)", () => {
    const all: PadRect[] = [...GIL_PAD, ...ARS_PAD];
    expect(ARS_PAD.length).toBe(10);
    const c = (r: PadRect) => [r.right + r.size / 2, r.bottom + r.size / 2];
    for (let i = 0; i < all.length; i++)
      for (let j = i + 1; j < all.length; j++) {
        const [ax, ay] = c(all[i]!),
          [bx, by] = c(all[j]!);
        const gap = Math.hypot(ax! - bx!, ay! - by!) - (all[i]!.size + all[j]!.size) / 2;
        expect(gap, `${all[i]!.id} vs ${all[j]!.id}`).toBeGreaterThan(0.25);
      }
    const hud = readFileSync("src/game/Hud.tsx", "utf8");
    for (const p of [
      "right-[7.4rem] bottom-3",
      "right-[6.6rem] bottom-[5.6rem]",
      "right-[11.6rem] bottom-4",
      "right-[11.4rem] bottom-[5.4rem]",
      "right-[16.2rem] bottom-[2.8rem]",
      "right-4 bottom-[7.4rem]",
    ])
      expect(hud).toContain(p);
  });
  it("tiap formasi menembak, kena musuh, lalu cooldown", () => {
    const { g, input } = arena();
    const e = g.enemies.find((x) => !x.dead)!;
    g.enemies.forEach((x) => {
      if (x !== e) x.dead = true;
    });
    e.x = g.p.x;
    e.z = g.p.z + 14;
    for (let i = 0; i < GIL_ARS.list.length; i++) {
      const hp0 = e.hp;
      input.gob = i;
      run(g, input, 0.05);
      expect(g.gilArsCd![i], GIL_ARS.list[i]!.id).toBeGreaterThan(GIL_ARS.list[i]!.cd - 0.5);
      run(g, input, 6.5);
      expect(e.hp, GIL_ARS.list[i]!.id).toBeLessThan(hp0);
    }
    run(g, input, 3);
    expect(g.gilArs ?? null).toBeNull();
    expect(g.gilOrbit ?? null).toBeNull();
    expect(g.gilAegis ?? null).toBeNull();
  });
  it("PASIF Perisai Babylon sudah dihapus: tanpa Kubah, serangan langsung kena", () => {
    const { g } = arena();
    const hp0 = g.hp;
    g.p.iframe = 0;
    hurt(g, 500, false);
    expect(g.hp).toBeLessThan(hp0);
    expect("shield" in GIL_ARS).toBe(false);
  });
  it("REVISI v86 Gatling Belati: laras portal kecil berputar, memberondong belati cepat selama 10 dtk", () => {
    const { g, input } = arena();
    input.gob = GIL_ARS.list.findIndex((d) => d.id === "aegis");
    run(g, input, 1);
    expect(g.gilAegis).toBeTruthy();
    expect(g.gilArsPortals!.length).toBe(GIL_ARS.aegis.n);
    const a0 = g.gilArsPortals!.map((q) => q.y);
    run(g, input, 0.1);
    // laras berputar → posisi portal berubah
    expect(g.gilArsPortals!.some((q, i) => Math.abs(q.y - a0[i]!) > 0.01)).toBe(true);
    const b0 = g.blades.filter((b) => (b.s ?? 1) < 0.6).length;
    expect(b0).toBeGreaterThan(5);
    run(g, input, 8);
    expect(g.gilAegis).toBeTruthy();
    run(g, input, 1.5);
    expect(g.gilAegis ?? null).toBeNull();
  });
  it("REVISI v89 Taring Enkidu: 8 portal di punggung, rantai mengejar lalu selesai", () => {
    const { g, input } = arena();
    input.gob = GIL_ARS.list.findIndex((d) => d.id === "orbit");
    step(g, input, 1 / 60);
    input.gob = -1;
    run(g, input, 1.2);
    expect(g.gilArsPortals!.length).toBe(GIL_ARS.orbit.n);
    run(g, input, GIL_ARS.orbit.dur + 3);
    expect(g.gilFang ?? null).toBeNull();
  });
  it("Semburan Tanah melambungkan musuh biasa (knock-up)", () => {
    const { g, input } = arena();
    const e = g.enemies.find((x) => !x.dead && x.kind !== 2)!;
    g.enemies.forEach((x) => {
      if (x !== e) x.dead = true;
    });
    e.x = g.p.x;
    e.z = g.p.z + 10;
    e.y = 0;
    input.gob = GIL_ARS.list.findIndex((d) => d.id === "erupt");
    let maxY = 0;
    for (let i = 0; i < 150; i++) {
      step(g, input, 1 / 60);
      maxY = Math.max(maxY, e.y);
    }
    expect(maxY).toBeGreaterThan(2);
  });
  it("damage semua skill Gilgamesh dibuff", () => {
    const { g } = arena();
    g.gilMero = {
      charges: 3,
      win: 0,
      locked: false,
      dash: null,
      stacks: 3,
      stackT: 10,
    } as unknown as NonNullable<Game["gilMero"]>;
    expect(gilMeroMul(g)).toBeCloseTo(1 + 3 * GIL_M.allBuff);
    expect(GIL_E.dmg).toBeGreaterThanOrEqual(350);
    expect(GIL_F.dmg).toBeGreaterThanOrEqual(700);
    expect(GIL_M.dmg).toBeGreaterThanOrEqual(7000);
    expect(GIL_T.dmg).toBeGreaterThanOrEqual(78000);
    expect(GIL_Q.nuke).toBeGreaterThanOrEqual(175000);
  });
  it("suara baru formasi tersedia", () => {
    const a = readFileSync("src/game/audio.ts", "utf8");
    for (const n of ["gob_volley", "gob_tele", "gob_block", "gob_erupt", "gob_burst", "gob_legion"])
      expect(a).toContain(`${n}: () =>`);
  });
  it("cincin merah 'donat' di tanah jurus Ea tidak dirender lagi", () => {
    const fx = readFileSync("src/game/scene/eaStrikeFx.ts", "utf8");
    expect(fx).toContain("REMOVED_DONUT = false");
  });
});