import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { GIL_EA_SK } from "../game/rules";
import { eaAudioDuration } from "../game/eaAudio";
import { useSettings } from "../game/settings";

describe("REVISI v93 — Ea & Enuma Elish dirombak, skin Gilgamesh", () => {
  it("E = laser lurus lebih panjang & lebar, pelancaran tidak terburu-buru", () => {
    const K = GIL_EA_SK.e;
    expect(K.charge).toBeGreaterThanOrEqual(1);
    expect(K.len).toBeGreaterThanOrEqual(90);
    expect(K.w).toBeGreaterThanOrEqual(3);
    expect(K.grow).toBeGreaterThan(0.5);
    expect(eaAudioDuration("ea_e_charge")).toBe(K.charge);
    expect(eaAudioDuration("ea_beam")).toBe(K.dur);
    const fx = readFileSync("src/game/scene/eaSkillFx.ts", "utf8");
    expect(fx).toContain("const laser = mk(");
    expect(fx).toContain("k0 / K.grow");
  });
  it("ulti punya laser raksasa lurus tanpa menghapus aura/pusaran lama", () => {
    const fx = readFileSync("src/game/scene/gilEaFx.ts", "utf8");
    expect(fx).toContain("const qLaser = mkLayers(");
    expect(fx).toContain("qBeam.forEach(");
  });
  it("semua suara Ea memakai palet baru (turbin / koyakan ruang / laser / bass drop)", () => {
    const a = readFileSync("src/game/audio.ts", "utf8").split("\n");
    const line = (n: string) => a.find((x) => x.startsWith(`  ${n}: () =>`)) ?? "";
    for (const n of ["ea_e_charge", "ea_beam", "ea_r_draw", "ea_drill", "ea_r_fin", "ea_sky", "ea_pillar", "ea_f_fall", "ea_f_big", "gil_q", "ea_q_gate", "ea_q_rise", "ea_q_grip", "ea_gather", "ea_seal", "ea_spinup", "ea_fire", "ea_boom", "ea_q_after", "ea_q_land"]) {
      expect(line(n), n).toContain("REVISI v93");
      expect(line(n), n).not.toContain("Math.random");
    }
    expect(line("ea_boom")).toContain("eaBassDrop(");
    expect(line("ea_boom")).toContain("eaLaser(");
    expect(line("ea_beam")).toContain("eaLaser(");
  });
  it("skin Gilgamesh bisa dipilih: zirah emas ↔ tanpa zirah (tersimpan di pengaturan)", () => {
    expect(useSettings.getState().gilSkin).toBe(0);
    useSettings.getState().set({ gilSkin: 1 });
    expect(useSettings.getState().gilSkin).toBe(1);
    useSettings.getState().set({ gilSkin: 0 });
    const h = readFileSync("src/game/scene/heroes.ts", "utf8");
    expect(h).toContain("armorSet");
    expect(h).toContain("bareSet");
    expect(h).toContain("for(const o of armorSet)o.visible=k===0;for(const o of bareSet)o.visible=k===1;");
    const v = readFileSync("src/game/HeroViewer.tsx", "utf8");
    expect(v).toContain('{L("Raja Tanpa Zirah")}');
  });
});