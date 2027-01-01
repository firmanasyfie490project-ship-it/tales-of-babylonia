// FILE: src/test/gil-v91.test.ts  (BARU — REVISI v91)
// Suara GoB langit sendiri, suara Ea per gerakan, rantai Enkidu mulus, logo/lobby/loading HD, HUD tanpa blur.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const au = readFileSync("src/game/audio.ts", "utf8");
const en = readFileSync("src/game/engine.ts", "utf8");
const sc = readFileSync("src/game/scene/entities.ts", "utf8");
const hud = readFileSync("src/game/Hud.tsx", "utf8");
const css = readFileSync("src/styles.css", "utf8");
const def = (n: string) => au.split("\n").find((l) => l.startsWith(`  ${n}: () =>`)) ?? "";

describe("REVISI v91", () => {
  it("GoB Lorong Langit punya suara khas GoB, bukan dentuman Ea", () => {
    for (const n of ["gob_sky_open", "gob_sky_drop", "gob_sky_impact"]) expect(def(n)).not.toBe("");
    expect(en).toContain('"gob_sky_open"');
    expect(en).toContain('sfx(g, "gob_sky_drop")');
    expect(en).toContain("gobSkySfx(g);");
    expect(en).not.toMatch(/\(b\.hr \?\? 4\) \* 1\.6, 0, 4\);\s*sfx\(g, "ea_boom"\)/);
    expect(def("gob_sky_impact")).not.toContain("eaDoom");
  });
  it("tiap gerakan Ea punya bunyi sendiri & deterministik", () => {
    const names = ["ea_full", "ea_q_after", "ea_q_land", "ea_t_form", "ea_hit", "ea_a0", "ea_a1", "ea_a2", "ea_a3", "ea_a3_slam", "ea_e_charge", "ea_f_fall", "ea_f_big", "ea_r_draw", "ea_r_fin"];
    for (const n of names) {
      const d = def(n);
      expect(d, n).not.toBe("");
      expect(d, n).not.toContain("Math.random");
      expect(en, n).toContain(`"${n}"`);
    }
    for (const h of ["eaGrind", "eaWhine", "eaSuck", "eaLock", "eaSpark", "eaShatter", "eaBeam", "eaSwing", "eaDebris"]) expect(au).toContain(`function ${h}(`);
    expect(en).not.toContain('sfx(g, s === 1 ? "ea_spin" : "gil_sword")');
  });
  it("rantai Taring Enkidu & Enkidu mulus", () => {
    expect(sc).toContain("function catmull(");
    expect(sc).toContain("function wavyAt(");
    expect(en).toContain("> 0.28 && n < 1800");
    expect(en).toContain("const pull = Math.min(1, 0.22 + f.ct * 2.6);");
  });
  it("logo HD & HUD tanpa blur berat", () => {
    expect(hud).toContain("function TitleMark(");
    expect(hud).toContain("function LogoLockup(");
    expect(hud).not.toContain("backdrop-blur");
    expect(css).not.toContain("backdrop-filter");
  });
});