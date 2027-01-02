import { describe, expect, it } from "vitest";
import { eaAudioDuration, eaAudioLane, finishEaSamples } from "../game/eaAudio";
import { createGame, startPractice, step, type Input } from "../game/engine";
import { GIL_EA } from "../game/rules";

describe("Ea audio synchronization", () => {
  it("ultimate emits preparation, release and impact in animation order", () => {
    const game = createGame();
    startPractice(game, "dummy");
    const input: Input = { mx: 0, my: 0, camYaw: 0, attack: false, skill: false, burst: false, dash: false, switchTo: -1 };
    for (let i = 0; i < 90; i++) step(game, input, 1 / 60);
    game.party = [4, 1, 3]; game.active = 4;
    game.heroLocked = game.heroLocked.map(() => false);
    game.gilEaKey = true; game.gilEaEnergy = GIL_EA.max;
    game.heroes[4]!.qCd = 0;
    game.sfx.length = 0;
    input.burst = true; step(game, input, 1 / 60); input.burst = false;
    expect(game.ea).toBeTruthy();
    const expected = ["gil_q", "ea_q_gate", "ea_q_rise", "ea_q_grip", "ea_gather", "ea_seal", "ea_spinup", "ea_fire", "ea_boom", "ea_q_after", "ea_q_land"];
    const events: string[] = [];
    for (let i = 0; i < 900; i++) {
      events.push(...game.sfx.filter((name) => expected.includes(name)));
      game.sfx.length = 0;
      step(game, input, 1 / 60);
    }
    expect(events).toEqual(expected);
  });
  it("Q preparation follows the existing animation phases", () => {
    expect(eaAudioDuration("ea_gather")).toBe(2.8);
    expect(eaAudioDuration("ea_seal")).toBe(0.8);
    expect(eaAudioDuration("ea_spinup")).toBe(1.3);
    expect(eaAudioDuration("ea_fire")).toBe(0.45);
  });
  it("laser and roar sustain for their skill durations", () => {
    expect(eaAudioDuration("ea_e_charge")).toBe(1.0);
    expect(eaAudioDuration("ea_beam")).toBe(3.0);
    expect(eaAudioDuration("ea_roar")).toBe(1.8);
  });
  it("new preparation replaces its predecessor but not the ultimate impact", () => {
    expect(eaAudioLane("ea_seal")).toBe(eaAudioLane("ea_gather"));
    expect(eaAudioLane("ea_fire")).toBe(eaAudioLane("ea_spinup"));
    expect(eaAudioLane("ea_beam")).toBe(eaAudioLane("ea_e_charge"));
    expect(eaAudioLane("ea_boom")).toBeNull();
    expect(eaAudioDuration("ea_boom")).toBeNull();
    expect(eaAudioLane("ea_hit")).toBeNull();
  });
  it("attenuates peaks without amplifying quieter sounds", () => {
    const loud = new Float32Array([2, -2, 1, 0]);
    finishEaSamples(loud, 1, null);
    expect(loud[0]).toBeCloseTo(0.72);
    expect(loud[1]).toBeCloseTo(-0.72);
    const quiet = new Float32Array([0.2, -0.2, 0.1, 0]);
    finishEaSamples(quiet, 1, null);
    expect(quiet[0]).toBeCloseTo(0.2);
  });
  it("fades phase tails rather than letting them mask the next movement", () => {
    const samples = new Float32Array(2000).fill(0.5);
    finishEaSamples(samples, 1000, 0.5);
    expect(samples[499]).toBeCloseTo(0.5);
    expect(samples[560]).toBeGreaterThan(0);
    expect(samples[560]).toBeLessThan(0.5);
    expect(samples[619]).toBe(0);
    expect(samples[1000]).toBe(0);
  });
});