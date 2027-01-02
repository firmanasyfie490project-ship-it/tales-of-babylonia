import { GIL_EA_SK, GIL_Q, GIL_T } from "./rules";

/** Only continuous preparation sounds replace each other; impacts keep their tails. */
export function eaAudioLane(name: string): string | null {
  if (["gil_q", "ea_q_gate", "ea_q_rise", "ea_q_grip", "ea_gather", "ea_seal", "ea_spinup", "ea_fire"].includes(name)) return "q";
  if (["ea_t_gate", "ea_t_grip", "ea_charge_t", "ea_t_merge", "ea_t_form", "ea_t_spinup", "ea_roar"].includes(name)) return "t";
  if (["ea_e_charge", "ea_beam"].includes(name)) return "e";
  if (name === "ea_c_rise") return "c"; // REVISI v94: Hujan Laser Langit — deru naik dipotong saat tembakan pertama
  return null;
}

/** End the active sound at its simulation phase; a short tail preserves space. */
export function eaAudioDuration(name: string): number | null {
  const durations: Record<string, number> = {
    gil_q: GIL_Q.rise,
    ea_q_gate: GIL_Q.portal * 0.55,
    ea_q_rise: GIL_Q.portal * 0.45,
    ea_q_grip: GIL_Q.grab,
    ea_gather: GIL_Q.gather,
    ea_seal: GIL_Q.still,
    ea_spinup: GIL_Q.spinUp,
    ea_fire: GIL_Q.strike,
    ea_charge_t: GIL_T.col,
    ea_t_spinup: GIL_T.gate,
    ea_roar: GIL_T.storm,
    ea_e_charge: GIL_EA_SK.e.charge,
    ea_beam: GIL_EA_SK.e.dur,
    ea_c_rise: GIL_EA_SK.c.lift + 0.15,
  };
  return durations[name] ?? null;
}

/** Attenuate only: do not amplify quiet details or flatten the attack envelope. */
export function finishEaSamples(samples: Float32Array, sampleRate: number, activeDuration: number | null) {
  let peak = 0;
  for (const value of samples) peak = Math.max(peak, Math.abs(value));
  const gain = peak > 0.72 ? 0.72 / peak : 1;
  const end = activeDuration === null ? samples.length : Math.min(samples.length, Math.ceil((activeDuration + 0.12) * sampleRate));
  const fade = Math.min(end, Math.ceil(sampleRate * (activeDuration === null ? 0.025 : 0.12)));
  for (let i = 0; i < samples.length; i++) {
    const envelope = i >= end ? 0 : i >= end - fade ? (end - 1 - i) / fade : 1;
    samples[i] = samples[i]! * gain * Math.max(0, envelope);
  }
}