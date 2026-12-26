import { afterEach, describe, expect, it, vi } from "vitest";
import { createGame, damage, startPractice, setPracticeMode } from "../game/engine";
import { DUEL_FOES, ENKIDU, ENKIDU_BOSS, GAJAH_BOSS, ODA_BOSS } from "../game/rules";

afterEach(() => vi.restoreAllMocks());

describe("Duel di Arena Enkidu", () => {
  it("lawan duel hanya Enkidu dan boss humanoid: Gajah Mada, Oda, Qin, Cyrus", () => {
    expect(DUEL_FOES.map((f) => f.boss)).toEqual([ENKIDU_BOSS, GAJAH_BOSS, ODA_BOSS, 5, 6]);
  });

  it.each([GAJAH_BOSS, ODA_BOSS, 5, 6])("boss %i memakai HP Enkidu dalam satu bar tanpa nyawa tambahan", (boss) => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const g = createGame();
    startPractice(g, "duel", boss);
    const e = g.enemies[0]!;
    expect(e.boss).toBe(boss);
    expect(e.maxHp).toBe(ENKIDU.hp);
    expect(e.lives).toBe(1);
    expect(e.maxLives).toBe(1);
  });

  it.each([GAJAH_BOSS, ODA_BOSS, 5, 6])("boss %i naik fase di 2/3 dan 1/3 HP tanpa HP terisi lagi, lalu tumbang", (boss) => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const g = createGame();
    startPractice(g, "duel", boss);
    const e = g.enemies[0]!;
    e.spawnT = 0;
    /** pukulan kecil yang membawa HP tepat melewati ambang `thr` */
    const cross = (thr: number) => {
      g.time += 10; // lewati masa kebal transisi fase
      e.hp = thr + 1;
      damage(g, e, 50, { pure: true });
    };
    cross((e.maxHp * 2) / 3);
    expect(e.phase).toBe(2);
    expect(e.hp).toBeGreaterThan(0);
    expect(e.hp).toBeLessThan((e.maxHp * 2) / 3);
    cross(e.maxHp / 3);
    expect(e.phase).toBe(3);
    expect(e.hp).toBeGreaterThan(0);
    expect(e.hp).toBeLessThan(e.maxHp / 3);
    expect(e.dead).toBe(false);
    g.time += 10;
    e.hp = 1;
    damage(g, e, 1e9, { pure: true });
    expect(e.dead).toBe(true);
    expect(g.practice?.wins).toBe(1);
  });

  it("pilihan lawan yang tidak dikenal jatuh ke Enkidu, dan mode samsak selalu Enkidu", () => {
    const g = createGame();
    startPractice(g, "duel", 3); // Cerberus (boss monster) tidak boleh muncul
    expect(g.enemies[0]?.boss).toBe(ENKIDU_BOSS);
    startPractice(g, "duel", GAJAH_BOSS);
    setPracticeMode(g, "dummy");
    expect(g.practice?.foe).toBe(ENKIDU_BOSS);
    expect(g.enemies[0]?.boss).toBe(ENKIDU_BOSS);
  });
});
