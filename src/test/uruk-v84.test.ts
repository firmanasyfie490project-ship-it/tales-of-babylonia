// FILE BARU: src/test/uruk-v84.test.ts — REVISI v84 Kedai Ninkasi: kursi kehormatan Firman, Firman duduk di kursi
//  (bukan di tanah), menu baru, pelayan menaruh piring dulu sebelum kembali ke bar.
import { beforeEach, describe, expect, it } from "vitest";
import {
  civicAct,
  civicOptions,
  civicStep,
  civicSyncView,
  civicView,
  newCivic,
  setCivicCrowd,
  type CivicState,
} from "../game/urukCivic";
import { DINE, DINE_MENU, dineSeats, dineVipSeat } from "../game/urukTavernDine";
import { TAVERN_TABLES, TAVERN_VIP } from "../game/urukWorld";
import { createGame, setPracticeExplore, startPractice, step, type Input } from "../game/engine";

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
const cstep = (c: CivicState, x: number, z: number, dt = 0.1) =>
  civicStep(c, { x, z, yaw: 0, y: 0, attack: false, skill: false, now: 1000 }, dt);

describe("REVISI v84 — Kedai Ninkasi", () => {
  beforeEach(() => {
    localStorage.clear();
    setCivicCrowd([], 0);
  });
  it("kursi kehormatan Firman ada (indeks 0), hanya 1 kursi di meja itu, tombolnya jelas", () => {
    const i = dineVipSeat();
    expect(i).toBe(0);
    const S = dineSeats();
    expect(S.filter((s) => s.table === TAVERN_VIP.table).length).toBe(1);
    expect(S.filter((s) => s.vip).length).toBe(1);
    const v = S[0]!;
    const [tu, tt] = TAVERN_TABLES[TAVERN_VIP.table]!;
    void tu;
    void tt;
    const c = newCivic();
    const o = civicOptions(c, v.sx, v.sz).find((q) => q.id === "dine:sit");
    expect(o?.label).toContain("KEHORMATAN");
  });
  it("menu 6 hidangan dengan keterangan, harga wajar", () => {
    expect(DINE_MENU.length).toBe(6);
    expect(new Set(DINE_MENU.map((m) => m.food)).size).toBe(6);
    for (const m of DINE_MENU) {
      expect(m.desc.length).toBeGreaterThan(5);
      expect(m.price).toBeGreaterThan(0);
    }
  });
  it("pelayan menaruh piring dulu (membungkuk di meja) sebelum kembali ke bar", () => {
    const c = newCivic();
    c.gold = 100;
    const s = dineSeats()[0]!;
    civicAct(c, "dine:sit", s.sx, s.sz);
    for (let k = 0; k < 400 && c.dine!.phase !== "menu"; k++) cstep(c, s.x, s.z);
    civicAct(c, "dine:order:1", s.x, s.z);
    for (let k = 0; k < 900 && c.dine!.phase !== "eat"; k++) cstep(c, s.x, s.z, 0.05);
    expect(c.dine!.phase).toBe("eat");
    cstep(c, s.x, s.z, 0.3);
    civicSyncView(c, s.x, s.z, s.yaw);
    expect(civicView.dine!.serveK).toBeGreaterThan(0);
    expect(civicView.dine!.moving).toBe(false);
    expect(civicView.dine!.vip).toBe(true);
    for (let k = 0; k < 10; k++) cstep(c, s.x, s.z);
    civicSyncView(c, s.x, s.z, s.yaw);
    expect(civicView.dine!.serveK).toBe(-1);
    expect(civicView.dine!.eating).toBe(true);
  });
  it("engine: Firman tetap DI KURSI (tinggi dudukan), tidak terdorong ke lantai", () => {
    const g = createGame();
    startPractice(g, "dummy");
    setPracticeExplore(g, true);
    for (let i = 0; i < 30; i++) step(g, idle(), 1 / 60);
    expect(g.civic).toBeTruthy();
    const s = dineSeats()[0]!;
    g.p.x = s.sx;
    g.p.z = s.sz;
    civicAct(g.civic!, "dine:sit", s.sx, s.sz);
    for (let i = 0; i < 120; i++) step(g, idle(), 1 / 60);
    expect(g.civic!.dine).toBeTruthy();
    expect(Math.hypot(g.p.x - s.x, g.p.z - s.z)).toBeLessThan(0.05);
    expect(g.exploreY!).toBeCloseTo(DINE.seatY, 3);
  }, 30000);
});