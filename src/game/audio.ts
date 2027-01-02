// Source path: src/game/audio.ts

// FILE: src/game/audio.ts  (hapus SEMUA isi file lama, lalu tempel seluruh isi ini) — REVISI v91: suara Ea per gerakan + GoB langit
// Procedural Web Audio synthesizer: every sound is generated, no audio files.
import { useSettings } from "./settings";
import { FIRMAN_SHADOW } from "./rules";
import { LOBBY_TRACK_COUNT, LOBBY_TRACK_SECONDS, sceneOfTrack, useLobby } from "./lobby";
import { eaAudioDuration, eaAudioLane, finishEaSamples } from "./eaAudio";
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
/** 0..1 dari slider Volume (Pengaturan). 0.8 ≈ volume lama (0.5). */
let masterVol = 0.8;
/** REVISI v9: sedikit di bawah versi lama (0.62) agar limiter jarang bekerja keras (sumber distorsi "pecah"). */
const MASTER_GAIN = 0.56;
export function setMasterVolume(v: number) {
  masterVol = Math.min(1, Math.max(0, v));
  if (master && ctx) master.gain.setTargetAtTime(MASTER_GAIN * masterVol, ctx.currentTime, 0.05);
}
let noiseBuf: AudioBuffer | null = null;
/** REVISI v88: bus sementara (ruang gema istana) — semua tone/noise/voice/nz di dalam hall() lewat sini */
let bus: AudioNode | null = null;
const out = (): AudioNode => (bus ?? master)!;
const last: Record<string, number> = {};
/** REVISI v8: musik bisa dimatikan dari Pengaturan (efek suara tetap jalan). */
let musicEnabled = useSettings.getState().music;
export function setMusicEnabled(on: boolean) {
  musicEnabled = on;
  if (!on) { stopMusic(0.4); stopLobbyMusic(0.4); }
}
/** REVISI v8 (anti kresek): batasi jumlah efek suara yang dimulai per frame & suara yang aktif bersamaan. */
let sfxFrame = 0;
let sfxFrameT = -1;   // indeks frame layar (performance.now / 16 ms)
let liveVoices = 0;
/** REVISI v9 (anti kresek Sedang/Tinggi): HP punya batas suara lebih rendah karena GPU & audio berebut CPU yang sama. */
const IS_MOBILE = typeof navigator !== "undefined" && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
const MAX_VOICES = IS_MOBILE ? 18 : 26;
/** REVISI v9: lama bunyi (detik) untuk SFX panjang — slot suara baru dibebaskan setelah bunyinya benar-benar selesai. */
const SOUND_LEN: Record<string, number> = {
  ea_spin: 1.5,
  king_laser: 3.5,
  ea_charge_t: 2.9,
  ea_roar: 4.1,
  ea_gather: 3.7,
  ea_thunder_big: 3.1,
  ea_spinup: 2.1,
  ea_t_spinup: 1.5,
  ea_fire: 3.3,
  ea_beam: 4.4,
  ea_sky: 3.1,
  ea_pillar: 1.5,
  ea_drill: 1.9,
  ea_crack: 1.2,
  gil_mero: 0.9,
  gil_hit: 0.5,
  gil_shot: 0.45,
  gob_volley: 0.65,
  gob_tele: 1.0,
  gob_block: 0.6,
  gob_erupt: 0.9,
  gob_burst: 2.4,
  gob_legion: 2.5,
  gil_sword: 0.45,
  gil_spear: 0.45,
  gil_keris: 0.4,
  gil_axe: 0.7,
  gil_bow: 0.6,
  gil_grab: 1.0,
  gil_unlock: 1.4,
  ea_boom: 5.8,
  pillar: 1.7,
  holy_q: 2.1,
  qin_gong: 2.7,
  persia_horn: 1.9,
  ice_boom: 0.8,
  boss: 1.6,
  king_portal: 1.0,
  king_chain: 0.8,
  gil_gate: 0.55,
  ascend: 1.4,
  over: 1.4,
  thunder: 1.0,
  chain: 0.8,
  obs_boom: 0.7,
  ice_e: 0.8,
  holy_e: 0.9,
  chariot_roll: 0.6,
  break: 0.6,
  gamelan_gong: 3.2,
  stone_fall: 0.7,
  teppo: 0.6,
  taiko: 0.6,
  arthur_holy_boom: 0.8,
  arthur_air: 0.7,
  arthur_air_burst: 0.8,
  arthur_seal: 0.9,
  arthur_seal_break: 1.0,
  excal_unseal: 2.0,
  excal_charge: 1.8,
  excal_beam: 1.3,
  excal_shine: 1.0,
  excal_boom: 3.0,
  ghost_heavy: 0.8,
  ghost_wail: 1.4,
  ghost_curse: 2.3,
  ghost_blood_burst: 1.1,
  ghost_swap: 0.5,
  ali_heavy: 0.8,
  ana_e: 0.9,
  ana_q: 2.1,
  rinne_e: 1.0,
  rinne_q: 2.2,
  cap_e: 0.9,
  cap_q: 2.1,
  pierro_e: 1.0,
  pierro_q: 2.4,
  gil_e: 0.9,
  gil_q: 1.9,
  ghost_haunt: 1.3,
  ali_shield: 1.0,
  ali_roar: 1.3,
  rukkha_e: 1.7,
  rukkha_q: 3.4,
  rukkha_creak: 0.6,
  rukkha_root: 0.7,
  rukkha_needle: 0.7,
  rukkha_chime: 1.0,
  rukkha_grove: 2.2,
  rukkha_chain: 0.5,
  rukkha_grass: 1.6,
  lunar_bloom: 1.4,
  firman_page: 2.2,
  firman_jet: 2.4,
  firman_chain: 1.2,
  firman_draw: 1.0,
  firman_pierce: 0.9,
  firman_spout: 0.9,
  xbal_aura: 1.1,
  xbal_beam: 2.0,
  xbal_crack: 0.6,
  xbal_boom: 0.9,
  xbal_launch: 1.2,
  xbal_meteor: 2.1,
  xbal_nuke: 2.4,
  xbal_heavy: 0.5,
  xbal_dash: 0.4,
  xbal_flame: 2.6,
  xbal_dive: 1.4,
  xbal_inferno: 3.6,
  herc_slam: 0.9,
  herc_roar: 1.2,
  herc_mad: 1.6,
  herc_bellow: 2.3,
  herc_war: 1.0,
  herc_ram: 1.0,
  herc_blink: 0.2,
  herc_rage: 1.4,
  herc_nine: 0.9,
  herc_nine_fin: 2.2,
  herc_revive: 1.8,
  shadow_slash: 0.3,
  shadow_heavy: 0.5,
  shadow_blink: 0.2,
  shadow_stab: 0.2,
  shadow_thread: 0.8,
  shadow_pierce: 0.6,
  shadow_sovereign: 1.5,
  shadow_barrier: FIRMAN_SHADOW.ult.dome + 0.35,
  shadow_nuke: FIRMAN_SHADOW.ult.blast + FIRMAN_SHADOW.ult.tail + 2.0,
  shadow_spike_pool: 0.6,
  shadow_spike: 1.25,
  shadow_spike2: 0.85,
  enk_weave: 1.4,
  enk_forge: 1.4,
  enk_tip: 1.0,
  oda_volley: 1.3,
  oda_blast: 1.0,
  oda_iai: 0.8,
  oda_rift: 0.7,
  honnoji: 3.0,
  // REVISI v88: suara Enuma Elish / Raungan Ea baru (ekor gema istana ikut dirender)
  ea_q_gate: 2.7,
  ea_q_rise: 1.9,
  ea_q_grip: 2.5,
  ea_seal: 3.5,
  ea_t_gate: 2.5,
  ea_t_grip: 2.3,
  ea_full: 1.9,
  ea_q_after: 2.7,
  ea_q_land: 3.1,
  ea_t_form: 2.9,
  ea_t_merge: 2.2,
  ea_hit: 1.0,
  ea_a0: 1.2,
  ea_a1: 1.2,
  ea_a2: 1.2,
  ea_a3: 1.2,
  ea_a3_slam: 2.5,
  ea_e_charge: 1.9,
  ea_f_fall: 1.2,
  ea_f_big: 4.6,
  ea_c_rise: 1.9,
  ea_c_shot: 0.9,
  ea_c_last: 2.9,
  ea_r_draw: 1.2,
  ea_r_fin: 3.3,
  gob_sky_open: 1.2,
  gil_shield: 1.6,
  gil_parry_draw: 1.0,
  gil_parry_blast: 3.0,
  gob_sky_drop: 0.5,
  gob_sky_impact: 0.65,
};

export function initAudio() {
  if (ctx) {
    if (ctx.state === "suspended") void ctx.resume();
    return;
  }
  const AC = window.AudioContext;
  if (!AC) return;
  // REVISI v8: buffer audio "balanced" (lebih besar dari default "interactive") → tidak putus-putus/kresek
  // saat frame game berat, terutama di HP. Delay tambahannya kecil (~beberapa puluh ms).
  // REVISI v9: di HP pakai buffer "playback" (paling besar) — saat grafis Sedang/Tinggi membuat frame berat,
  // audio thread tetap punya cadangan sampel sehingga tidak "kresek". Di PC tetap "balanced" (delay kecil).
  try { ctx = new AC({ latencyHint: IS_MOBILE ? "playback" : "balanced" }); } catch { ctx = new AC(); }
  master = ctx.createGain();
  master.gain.value = MASTER_GAIN * masterVol;
  // kompresor + limiter lembut supaya tumpukan musik & SFX tidak clipping (sumber bunyi "pecah")
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 5; comp.attack.value = 0.005; comp.release.value = 0.25;
  const lim = ctx.createDynamicsCompressor();
  // REVISI v9: limiter lebih lembut (attack 3 ms, knee 2) — attack 1 ms dulu memotong gelombang terlalu tajam → bunyi kresek
  lim.threshold.value = -2.5; lim.knee.value = 2; lim.ratio.value = 16; lim.attack.value = 0.003; lim.release.value = 0.12;
  master.connect(comp).connect(lim).connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  prewarmSfx();
}

function tone(freq: number, dur: number, type: OscillatorType, vol: number, to = freq, delay = 0) {
  if (!ctx || !master) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to !== freq) o.frequency.exponentialRampToValueAtTime(Math.max(to, 1), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out());
  o.start(t);
  o.stop(t + dur + 0.05);
}

function noise(dur: number, vol: number, type: BiquadFilterType, freq: number, to = freq, q = 1, delay = 0) {
  if (!ctx || !master || !noiseBuf) return;
  const t = ctx.currentTime + delay;
  const s = ctx.createBufferSource();
  s.buffer = noiseBuf;
  s.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(freq, t);
  if (to !== freq) f.frequency.exponentialRampToValueAtTime(Math.max(to, 10), t + dur);
  const g = ctx.createGain();
  // REVISI v9: naik 4 ms (bukan langsung penuh) — lonjakan instan dari 0 ke volume penuh = bunyi "klik/kresek"
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + Math.min(0.004, dur * 0.3));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(out());
  s.start(t, Math.random() * 0.5);
  s.stop(t + dur + 0.05);
}

/** HERO BARU Rukkhadevata: "kretek-kretek" kayu & ranting patah — klik pendek band-pass acak (bunyi serat kayu meregang). */
function crackle(n: number, span: number, vol: number, lo = 500, hi = 1500, delay = 0) {
  for (let i = 0; i < n; i++) {
    const f = lo + Math.random() * (hi - lo), d = delay + Math.random() * span;
    noise(0.018 + Math.random() * 0.02, vol * (0.6 + Math.random() * 0.4), "bandpass", f, f * 0.7, 7, d);
  }
}
/** Erangan batang pohon yang tumbuh/melengkung: noise band-pass sempit dengan nada bergeser pelan. */
function creak(dur: number, vol: number, f0: number, f1: number, delay = 0) {
  noise(dur, vol, "bandpass", f0, f1, 16, delay);
  noise(dur * 0.8, vol * 0.5, "bandpass", f0 * 1.9, f1 * 1.7, 20, delay + 0.04);
}
// ================================================================
// REVISI SFX GILGAMESH: synth berlapis (osilator → distorsi lembut → filter bergerak → amplop + tremolo)
// supaya suara Ea terdengar BERAT, MENGERIKAN & MEGAH — satu bunyi panjang yang mengalir, bukan bunyi pendek diulang-ulang.
// ================================================================
const driveCache = new Map<number, Float32Array>();
function driveCurve(k: number) {
  let c = driveCache.get(k);
  if (!c) { c = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = (i / 1023) * 2 - 1; c[i] = Math.tanh(x * k) / Math.tanh(k); } driveCache.set(k, c); }
  return c;
}
interface VoiceOpt { f: number; f2?: number; dur: number; type?: OscillatorType; vol: number; delay?: number; filt?: BiquadFilterType; ff?: number; ff2?: number; q?: number; drive?: number; trem?: number; trem2?: number; depth?: number; att?: number; rel?: number; det?: number }
/** Osilator berlapis dengan distorsi, filter bergerak, serangan/rilis lembut & tremolo (putaran/geraman). */
function voice(o: VoiceOpt) {
  if (!ctx || !master) return;
  const t = ctx.currentTime + (o.delay ?? 0), end = t + o.dur, att = Math.min(o.att ?? 0.02, o.dur * 0.6), rel = Math.min(o.rel ?? o.dur * 0.4, o.dur - att);
  const osc = ctx.createOscillator(); osc.type = o.type ?? "sawtooth";
  osc.frequency.setValueAtTime(o.f, t); if (o.f2 !== undefined && o.f2 !== o.f) osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.f2), end);
  if (o.det) osc.detune.value = o.det;
  let node: AudioNode = osc;
  if (o.drive) { const ws = ctx.createWaveShaper(); ws.curve = driveCurve(o.drive) as Float32Array<ArrayBuffer>; node.connect(ws); node = ws; }
  const f = ctx.createBiquadFilter(); f.type = o.filt ?? "lowpass"; f.Q.value = o.q ?? 0.8;
  f.frequency.setValueAtTime(o.ff ?? 2400, t); if (o.ff2 !== undefined && o.ff2 !== o.ff) f.frequency.exponentialRampToValueAtTime(Math.max(20, o.ff2), end);
  node.connect(f);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(o.vol, t + att);
  g.gain.setValueAtTime(o.vol, Math.max(t + att, end - rel)); g.gain.exponentialRampToValueAtTime(0.0001, end);
  f.connect(g);
  if (o.trem) {
    const d = o.depth ?? 0.5, lfo = ctx.createOscillator(), lg = ctx.createGain(), tg = ctx.createGain();
    lfo.frequency.setValueAtTime(o.trem, t); if (o.trem2 !== undefined) lfo.frequency.linearRampToValueAtTime(o.trem2, end);
    lg.gain.value = d * 0.5; tg.gain.value = 1 - d * 0.5;
    lfo.connect(lg).connect(tg.gain); g.connect(tg).connect(out());
    lfo.start(t); lfo.stop(end + 0.05);
  } else g.connect(out());
  osc.start(t); osc.stop(end + 0.05);
}
interface NzOpt { dur: number; vol: number; type?: BiquadFilterType; f: number; f2?: number; q?: number; delay?: number; att?: number; rel?: number; trem?: number; trem2?: number; depth?: number }
/** Noise berfilter dengan amplop naik pelan (swell), rilis panjang & tremolo (angin berputar). */
function nz(o: NzOpt) {
  if (!ctx || !master || !noiseBuf) return;
  const t = ctx.currentTime + (o.delay ?? 0), end = t + o.dur, att = Math.min(o.att ?? 0.01, o.dur * 0.7), rel = Math.min(o.rel ?? o.dur * 0.5, o.dur - att);
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const f = ctx.createBiquadFilter(); f.type = o.type ?? "bandpass"; f.Q.value = o.q ?? 1;
  f.frequency.setValueAtTime(o.f, t); if (o.f2 !== undefined && o.f2 !== o.f) f.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), end);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(o.vol, t + att);
  g.gain.setValueAtTime(o.vol, Math.max(t + att, end - rel)); g.gain.exponentialRampToValueAtTime(0.0001, end);
  s.connect(f).connect(g);
  if (o.trem) {
    const d = o.depth ?? 0.5, lfo = ctx.createOscillator(), lg = ctx.createGain(), tg = ctx.createGain();
    lfo.frequency.setValueAtTime(o.trem, t); if (o.trem2 !== undefined) lfo.frequency.linearRampToValueAtTime(o.trem2, end);
    lg.gain.value = d * 0.5; tg.gain.value = 1 - d * 0.5;
    lfo.connect(lg).connect(tg.gain); g.connect(tg).connect(out());
    lfo.start(t); lfo.stop(end + 0.05);
  } else g.connect(out());
  s.start(t, Math.random() * 0.5); s.stop(end + 0.05);
}
/** Kilat merah: retakan tajam berlapis + desis listrik. */
function zap(n: number, span: number, vol: number, delay = 0) {
  for (let i = 0; i < n; i++) {
    const d = delay + Math.random() * span, f = 2500 + Math.random() * 4500;
    noise(0.03 + Math.random() * 0.05, vol * (0.6 + Math.random() * 0.4), "highpass", f, f * 1.3, 0.7, d);
    if (i % 3 === 0) tone(900 + Math.random() * 1600, 0.06, "square", vol * 0.12, 200, d);
  }
}
/** REVISI v83: retakan petir Ea — hanya desis/retak (tanpa bip kotak yang terdengar seperti elektronik murahan) */
function zapE(n: number, span: number, vol: number, delay = 0) {
  for (let i = 0; i < n; i++) {
    const d = delay + Math.random() * span, f = 2200 + Math.random() * 4000;
    noise(0.03 + Math.random() * 0.05, vol * (0.6 + Math.random() * 0.4), "highpass", f, f * 1.3, 0.7, d);
  }
}
/** Petir menggelegar: retakan + gemuruh panjang bergulung. */
function thunderRoll(vol: number, dur: number, delay = 0) {
  noise(0.12, vol, "highpass", 1800, 6500, 0.8, delay);
  noise(0.25, vol * 0.8, "bandpass", 1200, 300, 0.9, delay + 0.03);
  nz({ dur, vol: vol * 0.9, type: "lowpass", f: 900, f2: 70, q: 0.7, delay: delay + 0.05, att: 0.04, rel: dur * 0.75, trem: 7, trem2: 2, depth: 0.55 });
  voice({ f: 52, f2: 26, dur: dur * 0.8, type: "sine", vol: vol * 1.1, delay: delay + 0.04, ff: 400, att: 0.03, rel: dur * 0.6 });
}
/** REVISI Berserker: raungan buas Mad Enhancement — pita suara serak (gergaji + distorsi) lewat dua formant vokal "AAA",
 *  getaran parau cepat (tremolo 30 Hz), napas berdesis & gemuruh dada. Nada turun pelan = raungan panjang yang berat. */
function beastRoar(dur: number, vol: number, f0: number, f1: number, delay = 0) {
  voice({ f: f0, f2: f1, dur, type: "sawtooth", vol, delay, drive: 4, filt: "bandpass", ff: 680, ff2: 520, q: 1.6, trem: 31, trem2: 24, depth: 0.38, att: 0.07, rel: dur * 0.5 });
  voice({ f: f0 * 1.5, f2: f1 * 1.45, dur: dur * 0.95, type: "sawtooth", vol: vol * 0.55, delay: delay + 0.02, drive: 3, filt: "bandpass", ff: 1180, ff2: 900, q: 2.2, trem: 27, depth: 0.3, att: 0.08, rel: dur * 0.5, det: 12 });
  voice({ f: f0 * 0.5, f2: f1 * 0.5, dur, type: "square", vol: vol * 0.45, delay, filt: "lowpass", ff: 320, ff2: 180, att: 0.05, rel: dur * 0.5 });
  nz({ dur: dur * 1.05, vol: vol * 0.55, type: "bandpass", f: 950, f2: 480, q: 1.2, delay, att: 0.05, rel: dur * 0.6, trem: 33, depth: 0.45 });
  tone(42, dur, "sine", vol * 1.4, 30, delay);
}

// REVISI v82: SFX GILGAMESH DIPERBAGUS — lapisan "logam kerajaan" (parsial inharmonik seperti bilah emas/perunggu
//  yang berdering), desir senjata lebih tebal, dentum bass bersih & kilau portal emas. Semua tetap sintesis WebAudio.
/** REVISI v83: "denting" logam dulu berupa nada sinus murni berdering (bunyi lonceng/bel pintu → terdengar aneh).
 *  Kini BENTURAN LOGAM sungguhan: letupan noise sempit ber-Q tinggi pada rasio bilah logam (gesek "sring" singkat)
 *  + badan logam rendah yang cepat padam. Tidak ada nada yang menggantung. */
function metalRing(f0: number, vol: number, dur: number, delay = 0) {
  const d = Math.min(0.22, dur * 0.45);
  noise(d, vol * 2.2, "bandpass", f0 * 2.76, f0 * 2.3, 11, delay);
  noise(d * 0.7, vol * 1.5, "bandpass", f0 * 5.4, f0 * 4.6, 14, delay + 0.003);
  noise(0.035, vol * 2.4, "highpass", 3800, 7000, 0.7, delay);
  tone(f0 * 0.5, d * 0.8, "triangle", vol * 0.35, f0 * 0.42, delay);
}
/** REVISI v83: kilau portal — dulu arpeggio nada lonceng (terdengar seperti mainan). Kini desau cahaya lembut
 *  (noise tinggi yang berdenyut pelan) + satu dengung pad hangat yang nyaris tak terdengar. */
function goldShimmer(vol: number, delay = 0, n = 5) {
  nz({ dur: 0.5 + n * 0.02, vol: vol * 2.2, type: "bandpass", f: 4200, f2: 7600, q: 1.1, att: 0.08, rel: 0.35, trem: 9, depth: 0.35, delay });
  voice({ f: 392, f2: 396, dur: 0.5, type: "sine", vol: vol * 0.5, ff: 1800, att: 0.08, rel: 0.35, delay });
}
/** desir senjata membelah udara */
function swish(vol: number, f: number, f2: number, dur: number, delay = 0) {
  nz({ dur, vol, type: "bandpass", f, f2, q: 1.6, att: dur * 0.35, rel: dur * 0.55, delay });
  nz({ dur: dur * 0.8, vol: vol * 0.4, type: "highpass", f: f2 * 0.6, f2: f2, q: 0.7, att: dur * 0.3, delay });
}
/** dentum bass bersih (tanpa klik) */
function gThump(f: number, vol: number, dur: number, delay = 0) {
  voice({ f, f2: f * 0.45, dur, type: "sine", vol, ff: 320, att: 0.004, rel: dur * 0.8, delay });
}
/** REVISI v83: angin topan Ea — deru noise berlapis yang berputar pelan (bukan dengung gergaji/sawtooth) */
function eaWind(dur: number, vol: number, f0: number, f1: number, delay = 0, att = 0.15) {
  nz({ dur, vol, type: "bandpass", f: f0, f2: f1, q: 0.9, att, rel: dur * 0.5, trem: 2.4, trem2: 4.2, depth: 0.45, delay });
  nz({ dur: dur * 0.9, vol: vol * 0.55, type: "lowpass", f: f0 * 0.6, f2: f1 * 0.5, q: 0.6, att: att * 1.2, rel: dur * 0.5, trem: 1.3, depth: 0.3, delay: delay + 0.03 });
  nz({ dur: dur * 0.8, vol: vol * 0.25, type: "highpass", f: 3000, f2: 5000, q: 0.6, att: att * 1.5, rel: dur * 0.5, trem: 6, depth: 0.5, delay: delay + 0.05 });
}
/** gemuruh dunia yang dalam (sub-bass bersih) */
function eaRumble(dur: number, vol: number, f0 = 44, f1 = 28, delay = 0, att = 0.05) {
  voice({ f: f0, f2: f1, dur, type: "sine", vol, ff: 220, att, rel: dur * 0.7, delay });
  voice({ f: f0 * 2, f2: f1 * 2, dur: dur * 0.85, type: "triangle", vol: vol * 0.22, ff: 380, att: att * 1.5, rel: dur * 0.6, delay });
}
/** REVISI v85: DENTING logam kecil — parsial inharmonik (rasio bilah logam) yang cepat padam + klik tipis.
 *  Bukan nada lonceng menggantung: terdengar seperti bilah emas saling bersentuhan "ting". */
function ting(f: number, vol: number, delay = 0) {
  tone(f, 0.32, "sine", vol, f * 0.998, delay);
  tone(f * 2.76, 0.16, "sine", vol * 0.5, f * 2.75, delay);
  tone(f * 5.4, 0.09, "sine", vol * 0.26, f * 5.38, delay);
  noise(0.012, vol * 1.6, "highpass", 6000, 8000, 0.7, delay);
}
/** REVISI v85: "sstt" — desis udara halus & pendek saat portal membuka / senjata keluar */
function sst(dur: number, vol: number, delay = 0) {
  nz({ dur, vol, type: "highpass", f: 4800, f2: 7600, q: 0.6, att: dur * 0.35, rel: dur * 0.55, delay });
  nz({ dur: dur * 0.9, vol: vol * 0.45, type: "bandpass", f: 3200, f2: 4200, q: 0.8, att: dur * 0.3, rel: dur * 0.5, delay });
}
/** REVISI v87: DENTING LOGAM kaya — bilah emas beradu: transien "tek" tajam + parsial inharmonik (rasio bilah logam
 *  1 · 2,76 · 5,40 · 8,93) dengan sedikit detune agar berkilau (beating) + dengung bilah singkat. Lebih bening dari ting(). */
function clang(f: number, vol: number, delay = 0, len = 0.5) {
  noise(0.008, vol * 2.4, "highpass", 7000, 9000, 0.7, delay);
  noise(0.02, vol * 1.5, "bandpass", f * 3.1, f * 2.9, 9, delay);
  tone(f, len, "sine", vol, f * 0.997, delay);
  tone(f * 1.004, len * 0.9, "sine", vol * 0.55, f * 1.001, delay);
  tone(f * 2.76, len * 0.55, "sine", vol * 0.5, f * 2.75, delay);
  tone(f * 5.4, len * 0.3, "sine", vol * 0.3, f * 5.38, delay);
  tone(f * 8.93, len * 0.16, "sine", vol * 0.16, f * 8.9, delay);
}
/** REVISI v87: hantaman senjata yang MEMUASKAN — "DUG" badan rendah + remuk/serpihan tanah + tusukan logam + gema pendek */
function impactHit(vol: number, delay = 0) {
  voice({ f: 120, f2: 38, dur: 0.32, type: "sine", vol: vol * 1.1, ff: 420, att: 0.002, rel: 0.26, delay });
  voice({ f: 240, f2: 90, dur: 0.12, type: "triangle", vol: vol * 0.35, ff: 1400, ff2: 300, att: 0.002, rel: 0.09, delay });
  noise(0.05, vol * 0.9, "bandpass", 2600, 900, 1.1, delay);
  nz({ dur: 0.3, vol: vol * 0.45, type: "lowpass", f: 1800, f2: 160, q: 0.8, att: 0.004, rel: 0.24, delay: delay + 0.005 });
  for (let i = 0; i < 4; i++) noise(0.018, vol * (0.25 + Math.random() * 0.2), "bandpass", 1800 + Math.random() * 2600, 1400, 3, delay + 0.03 + Math.random() * 0.12);
}
/** REVISI v87: kobaran api — gemeretak bara + deru api rendah bergulung */
function fireRoar(vol: number, dur: number, delay = 0) {
  nz({ dur, vol, type: "lowpass", f: 900, f2: 240, q: 0.7, att: 0.05, rel: dur * 0.7, trem: 7, trem2: 3, depth: 0.35, delay });
  nz({ dur: dur * 0.8, vol: vol * 0.5, type: "bandpass", f: 1800, f2: 700, q: 0.9, att: 0.08, rel: dur * 0.6, trem: 13, depth: 0.5, delay: delay + 0.05 });
  for (let i = 0; i < 18; i++) noise(0.012 + Math.random() * 0.02, vol * (0.3 + Math.random() * 0.5), "highpass", 2500 + Math.random() * 3500, 5000, 0.8, delay + 0.08 + Math.random() * dur * 0.8);
}
/** REVISI v85: "DOOMMM" — dentuman dalam & bulat tanpa distorsi (sub sinus + badan rendah + udara terdorong) */
function doom(vol: number, delay = 0, len = 2.2) {
  voice({ f: 60, f2: 26, dur: len, type: "sine", vol, att: 0.006, rel: len * 0.9, delay });
  voice({ f: 120, f2: 46, dur: Math.min(1.1, len * 0.5), type: "triangle", vol: vol * 0.3, ff: 480, ff2: 150, att: 0.006, rel: 0.9, delay });
  nz({ dur: len * 0.7, vol: vol * 0.6, type: "lowpass", f: 640, f2: 60, q: 0.7, att: 0.01, rel: len * 0.6, delay });
  noise(0.09, vol * 0.35, "lowpass", 2400, 300, 0.8, delay);
}
/** REVISI v85: PETIR menyambar dekat — retakan tajam berlapis + cabang kretek + gemuruh bergulung */
function thunderClap(vol: number, delay = 0) {
  noise(0.05, vol, "highpass", 2400, 7200, 0.8, delay);
  noise(0.16, vol * 0.8, "bandpass", 1800, 420, 0.9, delay + 0.01);
  for (let i = 0; i < 6; i++) noise(0.02 + Math.random() * 0.03, vol * (0.35 + Math.random() * 0.3), "highpass", 2200 + Math.random() * 3000, 6000, 0.7, delay + 0.02 + Math.random() * 0.22);
  nz({ dur: 2.0, vol: vol * 0.85, type: "lowpass", f: 1100, f2: 70, q: 0.7, delay: delay + 0.05, att: 0.03, rel: 1.6, trem: 6, trem2: 1.6, depth: 0.5 });
  voice({ f: 50, f2: 25, dur: 1.6, type: "sine", vol: vol * 0.9, delay: delay + 0.03, ff: 400, att: 0.02, rel: 1.3 });
}
/** REVISI v85: petir JAUH — gemuruh bergulung lembut tanpa retakan keras */
function thunderFar(vol: number, delay = 0) {
  nz({ dur: 1.8, vol, type: "lowpass", f: 520, f2: 60, q: 0.7, delay, att: 0.12, rel: 1.3, trem: 4, trem2: 1.5, depth: 0.5 });
  voice({ f: 44, f2: 28, dur: 1.5, type: "sine", vol: vol * 0.7, delay: delay + 0.05, ff: 300, att: 0.1, rel: 1.1 });
}
// ================================================================
// REVISI v88: SUARA ENUMA ELISH DIROMBAK TOTAL — megah seperti orkestra epik:
//  ruang gema istana (convolver), paduan suara "AAAH/OOOH" (formant), tiup logam kerajaan (brass),
//  "BRAAAM" sinematik, taiko perang, riser & pusaran angin dalam. TANPA desing logam tinggi "srrnggg".
// ================================================================
const irCache = new Map<string, AudioBuffer>();
/** impuls gema aula batu yang gelap (noise meluruh + diredam) */
function hallIR(len: number, decay: number) {
  const c = ctx!, key = `${c.sampleRate}|${len}|${decay}`;
  let b = irCache.get(key);
  if (b) return b;
  const n = Math.floor(c.sampleRate * len);
  b = c.createBuffer(1, n, c.sampleRate);
  const d = b.getChannelData(0);
  let y = 0;
  const pre = Math.floor(c.sampleRate * 0.018);
  for (let i = 0; i < n; i++) {
    const x = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay) * (i < pre ? i / pre : 1);
    y += 0.3 * (x - y); // diredam → gema hangat, tidak berdesis
    d[i] = y;
  }
  irCache.set(key, b);
  return b;
}
/** jalankan `fn` di dalam aula bergema: suara kering + ekor gema `wet` sepanjang `len` dtk */
function hall(wet: number, len: number, fn: () => void, lvl = 0.82) {
  if (!ctx || !master) return;
  const dest = out(), prev = bus;
  const dry = ctx.createGain();
  dry.gain.value = lvl;
  dry.connect(dest);
  const cv = ctx.createConvolver();
  cv.normalize = true;
  cv.buffer = hallIR(len, 2.4);
  const wg = ctx.createGain();
  wg.gain.value = wet;
  dry.connect(cv);
  cv.connect(wg).connect(dest);
  bus = dry;
  try { fn(); } finally { bus = prev; }
}
const FORMANT: Record<"a" | "o", [number, number, number][]> = {
  a: [[730, 6, 1], [1090, 8, 0.55], [2440, 10, 0.22]],
  o: [[450, 6, 1], [800, 8, 0.5], [2830, 12, 0.12]],
};
/** satu penyanyi paduan suara: 3 gergaji sedikit sumbang → formant vokal → vibrato 5 Hz */
function choirVoice(f: number, dur: number, vol: number, delay = 0, att = 0.4, vow: "a" | "o" = "a", f2 = f) {
  if (!ctx || !master) return;
  const t = ctx.currentTime + delay, end = t + dur, A = Math.min(att, dur * 0.7), R = Math.min(dur * 0.45, dur - A);
  const mix = ctx.createGain();
  mix.gain.value = 0.33;
  const vib = ctx.createOscillator(), vg = ctx.createGain();
  vib.frequency.value = 4.6 + Math.random() * 0.8;
  vg.gain.value = 7;
  vib.connect(vg);
  for (const det of [-11, 0, 10]) {
    const o = ctx.createOscillator();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(f, t);
    if (f2 !== f) o.frequency.exponentialRampToValueAtTime(Math.max(1, f2), end);
    o.detune.value = det + (Math.random() - 0.5) * 4;
    vg.connect(o.detune);
    o.connect(mix);
    o.start(t);
    o.stop(end + 0.05);
  }
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + A);
  g.gain.setValueAtTime(vol, Math.max(t + A, end - R));
  g.gain.exponentialRampToValueAtTime(0.0001, end);
  for (const [ff, q, a] of FORMANT[vow]) {
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = ff;
    bp.Q.value = q;
    const ag = ctx.createGain();
    ag.gain.value = a * 2.4;
    mix.connect(bp).connect(ag).connect(g);
  }
  g.connect(out());
  vib.start(t);
  vib.stop(end + 0.05);
}
/** paduan suara penuh (beberapa nada sekaligus) */
function choir(notes: number[], dur: number, vol: number, delay = 0, att = 0.5, vow: "a" | "o" = "a") {
  notes.forEach((f, i) => choirVoice(f, dur, (vol * 1.7) / Math.sqrt(notes.length), delay + i * 0.012, att, vow));
}
/** tiup logam kerajaan: dua gergaji sumbang lewat lowpass yang MEKAR (pwaaah) */
function brass(notes: number[], dur: number, vol: number, delay = 0, bloom = 0.3, top = 2400) {
  if (!ctx || !master) return;
  for (const f of notes)
    for (const det of [-7, 6]) {
      const t = ctx.currentTime + delay, end = t + dur;
      const o = ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = f;
      o.detune.value = det;
      const ws = ctx.createWaveShaper();
      ws.curve = driveCurve(1.6) as Float32Array<ArrayBuffer>;
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.Q.value = 1.1;
      lp.frequency.setValueAtTime(220, t);
      lp.frequency.exponentialRampToValueAtTime(top, t + Math.min(dur * 0.6, bloom));
      lp.frequency.exponentialRampToValueAtTime(Math.max(300, top * 0.35), end);
      const g = ctx.createGain(), v = (vol * 1.4) / Math.sqrt(notes.length * 2);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(v, t + Math.min(0.09, dur * 0.3));
      g.gain.setValueAtTime(v, Math.max(t + 0.1, end - dur * 0.45));
      g.gain.exponentialRampToValueAtTime(0.0001, end);
      o.connect(ws).connect(lp).connect(g).connect(out());
      o.start(t);
      o.stop(end + 0.05);
    }
}
/** "BRAAAM" sinematik: akar + kuint + oktaf berat ber-distorsi + sub */
function braam(f: number, dur: number, vol: number, delay = 0) {
  brass([f, f * 1.5, f * 2], dur, vol, delay, 0.35, 1500);
  voice({ f: f / 2, dur, type: "sine", vol: vol * 0.9, ff: 200, att: 0.03, rel: dur * 0.6, delay });
  voice({ f, dur: dur * 0.9, type: "square", vol: vol * 0.18, ff: 520, ff2: 260, drive: 3, att: 0.05, rel: dur * 0.5, delay });
}
/** taiko perang: dentum kulit besar */
function taiko(vol: number, delay = 0, f = 92) {
  voice({ f, f2: f * 0.48, dur: 0.75, type: "sine", vol, ff: 400, att: 0.002, rel: 0.65, delay });
  voice({ f: f * 2, f2: f * 0.9, dur: 0.16, type: "triangle", vol: vol * 0.35, ff: 900, att: 0.002, rel: 0.13, delay });
  noise(0.09, vol * 0.5, "lowpass", 900, 200, 0.8, delay);
}
/** simbal dibalik (menyedot naik) — pengantar hantaman */
function swell(dur: number, vol: number, delay = 0) {
  nz({ dur, vol, type: "highpass", f: 3500, f2: 7000, q: 0.5, att: dur * 0.92, rel: dur * 0.08, delay });
  nz({ dur, vol: vol * 0.6, type: "bandpass", f: 600, f2: 3200, q: 0.7, att: dur * 0.9, rel: dur * 0.1, delay });
}
/** pusaran badai dalam "wuuum-wuuum" yang makin cepat (pengganti desing tinggi) */
function vortex(dur: number, vol: number, delay = 0, r0 = 1.4, r1 = 9) {
  nz({ dur, vol, type: "lowpass", f: 260, f2: 900, q: 1.4, att: dur * 0.5, rel: dur * 0.2, trem: r0, trem2: r1, depth: 0.75, delay });
  nz({ dur: dur * 0.95, vol: vol * 0.45, type: "bandpass", f: 500, f2: 1400, q: 1.1, att: dur * 0.6, rel: dur * 0.2, trem: r0 * 1.5, trem2: r1 * 1.5, depth: 0.6, delay });
  voice({ f: 49, f2: 82, dur, type: "sine", vol: vol * 1.2, ff: 240, att: dur * 0.5, rel: dur * 0.2, delay });
  voice({ f: 98, f2: 164, dur, type: "sawtooth", vol: vol * 0.14, ff: 300, ff2: 700, att: dur * 0.6, rel: dur * 0.2, trem: r0, trem2: r1, depth: 0.6, delay });
}
/** hantaman orkestra: taiko + braam pendek + simbal meluruh */
function orchHit(f: number, vol: number, delay = 0, len = 1.8) {
  taiko(vol, delay, 80);
  taiko(vol * 0.7, delay + 0.01, 62);
  braam(f, len, vol * 0.55, delay);
  nz({ dur: len * 1.2, vol: vol * 0.16, type: "highpass", f: 5200, f2: 3800, q: 0.5, att: 0.004, rel: len, delay });
}
// ================================================================
// REVISI v89: SUARA EA DIROMBAK LAGI — bukan orkestra/paduan suara. Isinya badai sungguhan:
//  PETIR menyambar (letupan + retakan bercabang + robekan + gelegar + gemuruh bergulung),
//  DENTUMAN ledakan berat yang BERUNTUN, dan ANGIN TOPAN yang melolong & menderu (hembusan naik-turun).
// ================================================================
/** DENTUMAN besar "DHUAAR": pukulan sub turun + badan ledakan berdistorsi + serpihan + gema bergulung */
function blast(vol: number, delay = 0, len = 2.4, f = 70) {
  voice({ f: f * 1.7, f2: 24, dur: len * 0.7, type: "sine", vol: vol * 1.25, drive: 2.4, ff: 320, att: 0.003, rel: len * 0.6, delay });
  voice({ f: 38, f2: 21, dur: len, type: "sine", vol: vol * 0.95, ff: 170, att: 0.01, rel: len * 0.85, delay });
  nz({ dur: len * 0.55, vol: vol * 0.95, type: "lowpass", f: 2800, f2: 130, q: 0.6, att: 0.004, rel: len * 0.5, delay });
  noise(0.14, vol * 0.75, "bandpass", 950, 240, 0.7, delay);
  for (let i = 0; i < 9; i++) noise(0.02 + Math.random() * 0.04, vol * (0.1 + Math.random() * 0.2), "bandpass", 1200 + Math.random() * 3200, 900, 2, delay + 0.06 + Math.random() * len * 0.45);
  nz({ dur: len, vol: vol * 0.5, type: "lowpass", f: 520, f2: 50, q: 0.7, att: 0.08, rel: len * 0.8, trem: 5, trem2: 1.4, depth: 0.45, delay: delay + 0.08 });
}
/** rentetan dentuman beruntun (makin jauh makin pelan) */
function blasts(n: number, span: number, vol: number, delay = 0, len = 1.8) {
  for (let i = 0; i < n; i++) {
    const d = delay + (i * span) / n + (Math.random() * span) / n * 0.5;
    blast(vol * (0.6 + Math.random() * 0.4) * (1 - (i / n) * 0.35), d, len * (0.8 + Math.random() * 0.4), 52 + Math.random() * 40);
  }
}
/** PETIR menyambar dekat: letupan tajam → retakan bercabang rapat → robekan udara → gelegar → gemuruh bergulung panjang */
function thunderStrike(vol: number, delay = 0, len = 3) {
  noise(0.03, vol * 1.3, "highpass", 700, 1100, 0.5, delay);
  for (let i = 0; i < 24; i++) {
    const d = delay + 0.004 + Math.pow(Math.random(), 1.7) * 0.45;
    noise(0.008 + Math.random() * 0.03, vol * (0.3 + Math.random() * 0.6), "bandpass", 1400 + Math.random() * 4600, 900 + Math.random() * 1800, 1.2, d);
  }
  nz({ dur: 0.55, vol: vol * 0.85, type: "bandpass", f: 3000, f2: 520, q: 0.8, att: 0.005, rel: 0.45, trem: 38, trem2: 12, depth: 0.7, delay });
  voice({ f: 95, f2: 30, dur: Math.min(1.3, len * 0.5), type: "sine", vol: vol * 1.05, drive: 1.8, ff: 260, att: 0.005, rel: Math.min(1.1, len * 0.4), delay: delay + 0.02 });
  nz({ dur: len, vol: vol * 0.95, type: "lowpass", f: 1500, f2: 80, q: 0.6, att: 0.02, rel: len * 0.8, trem: 9, trem2: 2.2, depth: 0.6, delay: delay + 0.04 });
  nz({ dur: len * 0.9, vol: vol * 0.6, type: "lowpass", f: 400, f2: 60, q: 0.9, att: len * 0.08, rel: len * 0.6, trem: 3.3, trem2: 1.1, depth: 0.7, delay: delay + 0.25 });
  voice({ f: 46, f2: 26, dur: len * 0.8, type: "sine", vol: vol * 0.7, ff: 200, att: 0.15, rel: len * 0.6, delay: delay + 0.15 });
}
/** ANGIN TOPAN: pita lolongan beresonansi yang bergeser + deru lebar; hembusan (g0→g1 per dtk) naik-turun */
function gale(dur: number, vol: number, delay = 0, f0 = 320, f1 = 700, g0 = 0.6, g1 = 1.4) {
  for (const [m, q, v] of [[1, 5, 1], [1.62, 6, 0.55], [0.55, 3, 0.8]] as const)
    nz({ dur, vol: vol * v, type: "bandpass", f: f0 * m, f2: f1 * m, q, att: dur * 0.35, rel: dur * 0.4, trem: g0 * (0.8 + Math.random() * 0.5), trem2: g1, depth: 0.65, delay: delay + Math.random() * 0.08 });
  nz({ dur, vol: vol * 0.6, type: "bandpass", f: f1 * 0.9, f2: f0 * 1.1, q: 7, att: dur * 0.4, rel: dur * 0.4, trem: g0 * 1.3, trem2: g1 * 1.2, depth: 0.7, delay: delay + 0.05 });
  nz({ dur, vol: vol * 0.95, type: "lowpass", f: 480, f2: 1100, q: 0.5, att: dur * 0.3, rel: dur * 0.4, trem: g0 * 0.7, trem2: g1 * 0.8, depth: 0.5, delay });
  nz({ dur: dur * 0.9, vol: vol * 0.1, type: "highpass", f: 2400, f2: 3400, q: 0.5, att: dur * 0.4, rel: dur * 0.4, trem: g0 * 1.8, depth: 0.6, delay: delay + 0.1 });
}
/** satu hembusan angin kencang lewat "WHOOOSH" */
function gust(vol: number, delay = 0, dur = 1.2, f0 = 250, f1 = 1400) {
  nz({ dur, vol, type: "bandpass", f: f0, f2: f1, q: 1.2, att: dur * 0.45, rel: dur * 0.5, delay });
  nz({ dur: dur * 0.9, vol: vol * 0.7, type: "lowpass", f: 300, f2: 900, q: 0.7, att: dur * 0.45, rel: dur * 0.5, delay });
}
// ================================================================
// REVISI v90: AUDIO EA DIROMBAK TOTAL — dulu tiap bunyi menumpuk 5–8 ledakan & petir di waktu ACAK (Math.random)
//  + diputar dengan kecepatan acak 0,97–1,03 → dentuman tidak jatuh tepat di momen visual & terdengar "aneh".
//  Kini satu palet suara Ea yang rapi & TERKUNCI ke waktu jurus:
//   · eaDoom   — "DOOOOM" raksasa: pukulan dada + sub-bass turun panjang + badan ledakan + gemuruh bergulung
//   · eaRiser  — tarikan badai yang NAIK tepat `dur` dtk lalu berhenti (dentuman berikutnya jatuh di ujungnya)
//   · eaCrack  — satu sambaran petir merah yang bersih (tanpa 24 retakan acak)
//   · eaStorm  — deru topan Ea yang bertahan (angin merah-hitam berputar)
//  Semua waktu tetap (tanpa acak), tiap bunyi Ea diputar 1 variasi, kecepatan 1,0 & tidak pernah dibuang limiter suara.
// ================================================================
/** DOOOOM — dentuman dunia yang dalam & banter. `len` = panjang gemuruh. */
function eaDoom(vol: number, delay = 0, len = 3.2) {
  // pukulan dada (transien) — "DUM" yang terasa di speaker HP
  voice({ f: 180, f2: 48, dur: 0.32, type: "sine", vol: vol * 1.15, drive: 2.6, ff: 900, ff2: 220, att: 0.002, rel: 0.26, delay });
  noise(0.06, vol * 0.9, "lowpass", 3800, 700, 0.7, delay);
  // sub-bass turun panjang (DOOOOOM)
  voice({ f: 62, f2: 24, dur: len, type: "sine", vol: vol * 1.05, drive: 1.4, ff: 240, att: 0.006, rel: len * 0.85, delay });
  voice({ f: 93, f2: 36, dur: len * 0.6, type: "triangle", vol: vol * 0.32, ff: 420, ff2: 160, att: 0.01, rel: len * 0.5, delay });
  // badan ledakan: semburan udara berat yang meredup
  nz({ dur: len * 0.55, vol: vol * 0.85, type: "lowpass", f: 2600, f2: 110, q: 0.6, att: 0.004, rel: len * 0.5, delay });
  // gemuruh bergulung (batuan & udara bergetar)
  nz({ dur: len, vol: vol * 0.55, type: "lowpass", f: 420, f2: 45, q: 0.8, att: 0.12, rel: len * 0.8, trem: 6, trem2: 1.5, depth: 0.45, delay: delay + 0.1 });
  // serpihan di waktu TETAP (bukan acak)
  for (const [d, f] of [[0.05, 2400], [0.11, 1700], [0.19, 3100], [0.3, 1300]] as const) noise(0.035, vol * 0.16, "bandpass", f, f * 0.7, 2, delay + d);
}
/** tarikan badai yang naik selama `dur` dtk dan BERHENTI tepat di ujung (pengantar dentuman) */
function eaRiser(dur: number, vol: number, delay = 0, r0 = 1.2, r1 = 11) {
  nz({ dur, vol, type: "bandpass", f: 240, f2: 1500, q: 1.3, att: dur * 0.92, rel: dur * 0.06, trem: r0, trem2: r1, depth: 0.6, delay });
  nz({ dur, vol: vol * 0.55, type: "highpass", f: 1800, f2: 6200, q: 0.6, att: dur * 0.95, rel: dur * 0.04, delay });
  voice({ f: 41, f2: 98, dur, type: "sine", vol: vol * 1.2, ff: 260, att: dur * 0.85, rel: dur * 0.08, delay });
  voice({ f: 82, f2: 196, dur, type: "sawtooth", vol: vol * 0.1, ff: 260, ff2: 1100, att: dur * 0.9, rel: dur * 0.06, trem: r0, trem2: r1, depth: 0.5, delay });
}
/** satu sambaran petir merah yang bersih */
function eaCrack(vol: number, delay = 0, len = 1.6) {
  noise(0.025, vol * 1.2, "highpass", 1200, 2400, 0.6, delay);
  for (const [d, f, v] of [[0.004, 5200, 0.8], [0.018, 3400, 0.6], [0.036, 4600, 0.5], [0.06, 2600, 0.4], [0.09, 3900, 0.3]] as const)
    noise(0.022, vol * v, "bandpass", f, f * 0.6, 1.4, delay + d);
  nz({ dur: 0.4, vol: vol * 0.6, type: "bandpass", f: 2800, f2: 600, q: 0.8, att: 0.004, rel: 0.34, trem: 34, depth: 0.6, delay });
  nz({ dur: len, vol: vol * 0.7, type: "lowpass", f: 1200, f2: 70, q: 0.6, att: 0.02, rel: len * 0.8, trem: 7, trem2: 2, depth: 0.5, delay: delay + 0.04 });
  voice({ f: 88, f2: 30, dur: Math.min(1.2, len * 0.6), type: "sine", vol: vol * 0.8, ff: 260, att: 0.004, rel: Math.min(1, len * 0.5), delay: delay + 0.02 });
}
/** deru topan Ea yang bertahan `dur` dtk (angin merah-hitam berputar) */
function eaStorm(dur: number, vol: number, delay = 0, spin = 3) {
  nz({ dur, vol, type: "bandpass", f: 300, f2: 520, q: 2.4, att: 0.08, rel: dur * 0.6, trem: spin, trem2: spin * 0.5, depth: 0.55, delay });
  nz({ dur, vol: vol * 0.8, type: "lowpass", f: 700, f2: 260, q: 0.6, att: 0.06, rel: dur * 0.6, trem: spin * 0.6, depth: 0.4, delay });
  nz({ dur: dur * 0.8, vol: vol * 0.18, type: "highpass", f: 2600, f2: 1800, q: 0.5, att: 0.05, rel: dur * 0.6, trem: spin * 2, depth: 0.5, delay });
}
/** gerbang emas Ea terbuka — dengung logam rendah + kilau */
function eaGate(vol: number, delay = 0) {
  voice({ f: 110, f2: 73, dur: 1.4, type: "triangle", vol: vol * 0.5, ff: 700, att: 0.02, rel: 1.1, delay });
  clang(880, vol * 0.18, delay + 0.02, 0.8);
  goldShimmer(vol * 0.2, delay + 0.04, 6);
  nz({ dur: 1.0, vol: vol * 0.5, type: "bandpass", f: 260, f2: 900, q: 1.1, att: 0.25, rel: 0.6, delay });
}
// ================================================================
// REVISI v91: PALET SUARA EA PER GERAKAN (semua waktu tetap, tanpa acak):
//  eaGrind — tiga silinder Ea berputar (gerinda batu-logam berdenyut sesuai kecepatan putaran)
//  eaWhine — dengung bor naik/turun mengikuti putaran · eaSuck — udara tersedot (berhenti tepat di ujung)
//  eaLock  — "KLAK" silinder terkunci · eaSpark — percik listrik merah · eaShatter — segel cahaya pecah
//  eaBeam  — raungan laser Ea yang bertahan · eaSwing — ayunan Ea membelah udara · eaDebris — reruntuhan batu
// ================================================================
function eaGrind(dur: number, vol: number, delay = 0, r0 = 2, r1 = 8, f0 = 150, f1 = 260) {
  const a = Math.min(0.12, dur * 0.3);
  nz({ dur, vol, type: "bandpass", f: f0, f2: f1, q: 3.2, att: a, rel: dur * 0.35, trem: r0, trem2: r1, depth: 0.85, delay });
  nz({ dur, vol: vol * 0.5, type: "bandpass", f: f0 * 3.1, f2: f1 * 3.1, q: 5, att: a, rel: dur * 0.35, trem: r0 * 3, trem2: r1 * 3, depth: 0.7, delay });
  voice({ f: f0 * 0.5, f2: f1 * 0.5, dur, type: "sawtooth", vol: vol * 0.35, drive: 2.2, ff: 380, ff2: 700, att: a, rel: dur * 0.35, trem: r0, trem2: r1, depth: 0.6, delay });
}
function eaWhine(dur: number, vol: number, delay = 0, f0 = 180, f1 = 900, att = dur * 0.6, rel = dur * 0.2) {
  voice({ f: f0, f2: f1, dur, type: "sawtooth", vol: vol * 0.4, filt: "bandpass", ff: f0 * 2, ff2: f1 * 2, q: 4, att, rel, delay });
  voice({ f: f0 * 1.5, f2: f1 * 1.5, dur, type: "sine", vol: vol * 0.5, ff: 4000, att, rel, delay, det: 9 });
  voice({ f: f0 * 0.5, f2: f1 * 0.5, dur, type: "triangle", vol: vol * 0.5, ff: 900, att, rel, delay });
}
function eaSuck(dur: number, vol: number, delay = 0) {
  nz({ dur, vol, type: "bandpass", f: 5200, f2: 600, q: 0.9, att: dur * 0.94, rel: dur * 0.05, delay });
  nz({ dur, vol: vol * 0.7, type: "lowpass", f: 400, f2: 2400, q: 1.2, att: dur * 0.94, rel: dur * 0.05, delay });
  voice({ f: 30, f2: 70, dur, type: "sine", vol: vol * 1.1, ff: 200, att: dur * 0.9, rel: dur * 0.08, delay });
}
function eaLock(vol: number, delay = 0, f = 420) {
  noise(0.012, vol * 1.8, "highpass", 3000, 6000, 0.7, delay);
  noise(0.05, vol * 1.2, "bandpass", f * 2.2, f * 1.6, 4, delay + 0.002);
  voice({ f, f2: f * 0.55, dur: 0.16, type: "triangle", vol: vol * 0.9, ff: 1800, ff2: 400, att: 0.002, rel: 0.13, delay });
  voice({ f: 90, f2: 48, dur: 0.22, type: "sine", vol: vol * 1.2, ff: 300, att: 0.002, rel: 0.18, delay });
}
function eaSpark(vol: number, delay = 0, n = 5, span = 0.2) {
  for (let i = 0; i < n; i++) {
    const k = ((i * 0.618034 + 0.13) % 1) * span, f = 2400 + ((i * 1931) % 3600);
    noise(0.012 + (i % 3) * 0.007, vol * (0.55 + (i % 2) * 0.35), "highpass", f, f * 1.4, 0.8, delay + k);
  }
  nz({ dur: span + 0.08, vol: vol * 0.28, type: "bandpass", f: 3600, f2: 2200, q: 1.2, att: 0.004, rel: Math.max(0.05, span * 0.7), trem: 42, depth: 0.8, delay });
}
function eaShatter(vol: number, delay = 0) {
  for (const [d, f, v] of [[0, 6200, 1], [0.012, 4700, 0.8], [0.026, 7400, 0.6], [0.045, 3900, 0.55], [0.07, 5600, 0.4], [0.1, 8200, 0.3], [0.14, 4300, 0.25]] as const) {
    noise(0.03, vol * v, "bandpass", f, f * 0.9, 6, delay + d);
    tone(f * 0.5, 0.35, "sine", vol * v * 0.08, f * 0.49, delay + d);
  }
  nz({ dur: 0.9, vol: vol * 0.35, type: "highpass", f: 5200, f2: 3000, q: 0.6, att: 0.004, rel: 0.8, delay });
}
function eaBeam(dur: number, vol: number, delay = 0, f = 55) {
  const r = Math.min(0.6, dur * 0.3);
  voice({ f, f2: f * 0.92, dur, type: "sawtooth", vol: vol * 0.5, drive: 3.2, ff: 900, ff2: 520, att: 0.02, rel: r, trem: 14, trem2: 9, depth: 0.35, delay });
  voice({ f: f * 2.01, f2: f * 1.85, dur, type: "sawtooth", vol: vol * 0.22, drive: 2, filt: "bandpass", ff: 1400, ff2: 900, q: 2, att: 0.03, rel: r, trem: 21, depth: 0.4, delay });
  voice({ f: f * 0.5, dur, type: "sine", vol: vol * 0.9, ff: 160, att: 0.02, rel: r, delay });
  nz({ dur, vol: vol * 0.55, type: "bandpass", f: 700, f2: 480, q: 1.4, att: 0.03, rel: r, trem: 6, trem2: 4, depth: 0.5, delay });
  nz({ dur, vol: vol * 0.25, type: "highpass", f: 3800, f2: 2600, q: 0.6, att: 0.03, rel: r, trem: 30, depth: 0.6, delay });
}
function eaSwing(vol: number, delay = 0, dur = 0.32, f0 = 260, f1 = 1500) {
  nz({ dur, vol, type: "bandpass", f: f0, f2: f1, q: 1.4, att: dur * 0.55, rel: dur * 0.4, delay });
  nz({ dur: dur * 0.9, vol: vol * 0.6, type: "lowpass", f: 220, f2: 800, q: 0.8, att: dur * 0.55, rel: dur * 0.4, delay });
  voice({ f: 70, f2: 46, dur: dur * 1.2, type: "sine", vol: vol * 0.9, ff: 240, att: dur * 0.5, rel: dur * 0.5, delay });
}
function eaDebris(vol: number, delay = 0, span = 1.2) {
  for (const [d, f, v] of [[0.04, 900, 1], [0.12, 1500, 0.7], [0.21, 650, 0.9], [0.33, 1200, 0.6], [0.46, 800, 0.7], [0.6, 1700, 0.45], [0.76, 700, 0.5], [0.92, 1100, 0.35]] as const) {
    const t = delay + d * span;
    noise(0.05, vol * v, "bandpass", f, f * 0.6, 2.2, t);
    voice({ f: f * 0.12, f2: f * 0.07, dur: 0.14, type: "sine", vol: vol * v * 0.9, ff: 300, att: 0.002, rel: 0.12, delay: t });
  }
  nz({ dur: span, vol: vol * 0.5, type: "lowpass", f: 700, f2: 200, q: 0.7, att: 0.1, rel: span * 0.7, delay });
}
// ================================================================
// REVISI v92: PALET "MEGAH" EA — permintaan: tiap tahap jurus punya suara SENDIRI, pelepasan "DUAARRR" menggelegar,
//  "WUSHH-WUSHH" hembusan berlapis & "GRRRRR" geraman bass. Semua waktu TETAP (tanpa acak) supaya jatuh tepat di visual.
// ================================================================
/** "GRRRRR" — geraman bass berat yang bergetar (gergaji rendah berdistorsi + tremolo parau + sub) */
function eaGrowl(dur: number, vol: number, delay = 0, f0 = 46, f1 = 34) {
  voice({ f: f0, f2: f1, dur, type: "sawtooth", vol, drive: 5, ff: 420, ff2: 240, q: 1.2, trem: 28, trem2: 13, depth: 0.6, att: 0.03, rel: dur * 0.5, delay });
  voice({ f: f0 * 2, f2: f1 * 2, dur: dur * 0.9, type: "square", vol: vol * 0.35, drive: 3, filt: "bandpass", ff: 260, ff2: 180, q: 1.6, trem: 31, trem2: 16, depth: 0.5, att: 0.04, rel: dur * 0.5, delay, det: 14 });
  voice({ f: f0 * 0.5, f2: f1 * 0.6, dur, type: "sine", vol: vol * 1.2, ff: 140, att: 0.02, rel: dur * 0.6, delay });
  // Audible rotor body on phone speakers; sub-bass alone disappears on small speakers.
  voice({ f: f0 * 4, f2: f1 * 4, dur, type: "sawtooth", vol: vol * 0.18, drive: 2, filt: "bandpass", ff: 680, ff2: 420, q: 1.1, trem: 17, trem2: 11, depth: 0.45, att: 0.025, rel: dur * 0.45, delay });
}
/** "WUSHHH" — satu hembusan besar yang lewat (naik lalu lenyap) */
function eaWhoosh(vol: number, delay = 0, dur = 0.6, f0 = 220, f1 = 2600) {
  nz({ dur, vol, type: "bandpass", f: f0, f2: f1, q: 1.1, att: dur * 0.55, rel: dur * 0.42, delay });
  nz({ dur, vol: vol * 0.7, type: "lowpass", f: 180, f2: 1200, q: 0.7, att: dur * 0.5, rel: dur * 0.45, delay });
  nz({ dur: dur * 0.8, vol: vol * 0.3, type: "highpass", f: 2200, f2: 5200, q: 0.6, att: dur * 0.6, rel: dur * 0.35, delay: delay + dur * 0.1 });
}
/** NAIK KE ATAS — tarikan bernada naik (dua gergaji mekar + desau naik + riser badai), berhenti tepat di ujung `dur` */
function eaAscend(dur: number, vol: number, delay = 0) {
  eaRiser(dur, vol * 0.6, delay, 1.5, 12);
  voice({ f: 110, f2: 440, dur, type: "sawtooth", vol: vol * 0.18, ff: 600, ff2: 3200, att: dur * 0.7, rel: dur * 0.1, delay, det: 7 });
  voice({ f: 165, f2: 660, dur, type: "sawtooth", vol: vol * 0.12, ff: 600, ff2: 3200, att: dur * 0.7, rel: dur * 0.1, delay, det: -8 });
  nz({ dur, vol: vol * 0.5, type: "bandpass", f: 400, f2: 4800, q: 1.6, att: dur * 0.8, rel: dur * 0.12, delay });
}
/** MENYATU JADI BOLA EMAS — semua tersedot ke satu titik (`dur` dtk) lalu "WHUMMM" emas: akor kilau + dentum bulat */
function goldMerge(vol: number, delay = 0, dur = 0.7) {
  eaSuck(dur, vol * 0.8, delay);
  const t = delay + dur;
  gThump(70, vol * 1.6, 1.1, t);
  for (const [f, v] of [[293.7, 1], [440, 0.8], [587.3, 0.6], [740, 0.45], [880, 0.35]] as const) {
    tone(f, 1.4, "sine", vol * 0.22 * v, f * 1.002, t);
    tone(f * 2.01, 0.8, "sine", vol * 0.06 * v, f * 2.0, t + 0.01);
  }
  nz({ dur: 1.2, vol: vol * 0.5, type: "bandpass", f: 5200, f2: 7800, q: 1.1, att: 0.02, rel: 1.0, trem: 9, depth: 0.35, delay: t });
  voice({ f: 73.4, f2: 73.6, dur: 1.4, type: "triangle", vol: vol * 0.5, ff: 700, att: 0.03, rel: 1.1, delay: t });
}
/** pelepasan MEGAH — "BRAAAM" kerajaan + dua taiko (tanpa paduan suara) */
function eaMajesty(vol: number, delay = 0, len = 2.2) {
  braam(N.D2, len, vol, delay);
  taiko(vol * 2.2, delay, 78);
  taiko(vol * 1.6, delay + 0.2, 64);
}
// ================================================================
// REVISI v93: AUDIO SKILL EA & ENUMA ELISH DIROMBAK TOTAL — referensi Fate/Zero (ep. 23: Ea berputar seperti turbin
//  yang mengaum, angin pusaran melolong, ruang "terpotong"), Babylonia (ep. 20: Enuma Elish Gilgamesh Archer ke Tiamat —
//  "BVOOOOM" bass drop paling berat + sinar raksasa yang menderu lama) & Fate/EXTELLA (ledakan sinar merah-hitam).
//  Palet baru (semua waktu TETAP supaya jatuh tepat di visual):
//   eaTurbine  — tiga silinder Ea berputar: dengung turbin naik "vvvVVVIIIN" + kepak rotasi yang makin cepat
//   eaRend     — RUANG TERKOYAK: geraman robek berkepak kasar + dering logam inharmonik (ciri "space-cutting")
//   eaVortex   — angin pusaran melolong berputar (beberapa pita lolongan yang berdenyut makin cepat)
//   eaLaser    — deru SINAR lurus: gugus gergaji rendah berdistorsi + desis plasma + sub, filter membuka pelan
//   eaBassDrop — "BVOOOOM" bass drop raksasa ala Babylonia (sinus 170→26 Hz + gergaji + semburan udara)
// ================================================================
function eaTurbine(dur: number, vol: number, delay = 0, f0 = 120, f1 = 700, r0 = 4, r1 = 30) {
  const a = Math.min(0.25, dur * 0.35), r = Math.min(0.3, dur * 0.3);
  voice({ f: f0, f2: f1, dur, type: "sawtooth", vol: vol * 0.55, filt: "bandpass", ff: f0 * 2.2, ff2: f1 * 2.2, q: 5, att: a, rel: r, trem: r0, trem2: r1, depth: 0.55, delay });
  voice({ f: f0 * 1.008, f2: f1 * 1.008, dur, type: "sawtooth", vol: vol * 0.4, filt: "bandpass", ff: f0 * 3.1, ff2: f1 * 3.1, q: 6, att: a, rel: r, trem: r0 * 1.5, trem2: r1 * 1.5, depth: 0.4, delay, det: 11 });
  voice({ f: f0 * 2.02, f2: f1 * 2.02, dur, type: "sine", vol: vol * 0.32, ff: 6000, att: a, rel: r, delay });
  voice({ f: f0 * 0.5, f2: f1 * 0.5, dur, type: "triangle", vol: vol * 0.6, ff: 700, att: a, rel: r, trem: r0, trem2: r1, depth: 0.35, delay });
  nz({ dur, vol: vol * 0.35, type: "bandpass", f: f0 * 6, f2: f1 * 6, q: 3, att: a, rel: r, trem: r0 * 2, trem2: r1 * 2, depth: 0.7, delay });
}
function eaRend(dur: number, vol: number, delay = 0) {
  voice({ f: 38, f2: 31, dur, type: "sawtooth", vol, drive: 7, ff: 900, ff2: 520, q: 1.4, att: 0.02, rel: dur * 0.45, trem: 46, trem2: 22, depth: 0.8, delay });
  voice({ f: 77, f2: 62, dur: dur * 0.9, type: "square", vol: vol * 0.35, drive: 4, filt: "bandpass", ff: 320, ff2: 210, q: 1.8, att: 0.03, rel: dur * 0.45, trem: 53, trem2: 27, depth: 0.6, delay, det: 17 });
  nz({ dur, vol: vol * 0.7, type: "bandpass", f: 260, f2: 130, q: 2.6, att: 0.02, rel: dur * 0.5, trem: 61, trem2: 30, depth: 0.75, delay });
  metalRing(1760, vol * 0.12, Math.min(1.6, dur), delay + 0.01);
  metalRing(1174, vol * 0.08, Math.min(1.8, dur), delay + 0.05);
}
function eaVortex(dur: number, vol: number, delay = 0, r0 = 2, r1 = 14) {
  const a = dur * 0.35, r = dur * 0.35;
  for (const [f0, f1, q, v, k] of [[320, 760, 6, 1, 1], [520, 1240, 7, 0.6, 1.3], [210, 430, 4, 0.8, 0.8], [900, 2100, 8, 0.35, 1.6]] as const)
    nz({ dur, vol: vol * v, type: "bandpass", f: f0, f2: f1, q, att: a, rel: r, trem: r0 * k, trem2: r1 * k, depth: 0.7, delay });
  nz({ dur, vol: vol * 0.7, type: "lowpass", f: 360, f2: 900, q: 0.6, att: a, rel: r, trem: r0 * 0.7, trem2: r1 * 0.7, depth: 0.5, delay });
}
function eaLaser(dur: number, vol: number, delay = 0, f = 49) {
  const r = Math.min(0.7, dur * 0.3), a = Math.min(0.08, dur * 0.2);
  for (const [m, v, d] of [[1, 0.5, 0], [1.007, 0.35, 9], [1.5, 0.22, -7], [2.01, 0.2, 5], [3.02, 0.1, -4]] as const)
    voice({ f: f * m, f2: f * m * 0.94, dur, type: "sawtooth", vol: vol * v, drive: 3, ff: 600, ff2: 2400, q: 1.1, att: a, rel: r, trem: 9 + m * 2, trem2: 6 + m, depth: 0.22, delay, det: d });
  voice({ f: f * 0.5, dur, type: "sine", vol: vol * 0.95, ff: 160, att: a, rel: r, delay });
  nz({ dur, vol: vol * 0.32, type: "highpass", f: 4800, f2: 3600, q: 0.6, att: a, rel: r, trem: 70, trem2: 48, depth: 0.5, delay });
  nz({ dur, vol: vol * 0.5, type: "bandpass", f: 900, f2: 620, q: 1.2, att: a, rel: r, trem: 7, trem2: 4, depth: 0.45, delay });
}
/** REVISI v94 — DESIS LASER INTI: berkas cahaya lurus di tengah aura badai — desis plasma terang bergetar cepat +
 *  nada inti bersih yang naik tipis saat sinar memanjang + dengung sub yang menopang. Dipasang di SEMUA jurus Ea. */
function eaCoreHum(dur: number, vol: number, delay = 0, f = 98) {
  const a = Math.min(0.05, dur * 0.15), r = Math.min(0.5, dur * 0.35);
  nz({ dur, vol: vol * 0.55, type: "bandpass", f: 5200, f2: 4200, q: 1.4, att: a, rel: r, trem: 96, trem2: 80, depth: 0.55, delay });
  nz({ dur, vol: vol * 0.35, type: "bandpass", f: 2400, f2: 1900, q: 2.2, att: a, rel: r, trem: 38, trem2: 30, depth: 0.4, delay });
  voice({ f: f * 4, f2: f * 4.3, dur, type: "sine", vol: vol * 0.22, ff: 8000, att: a, rel: r, trem: 14, trem2: 11, depth: 0.2, delay });
  voice({ f: f * 8.02, f2: f * 8.5, dur, type: "sine", vol: vol * 0.08, ff: 9000, att: a, rel: r, delay, det: 6 });
  voice({ f: f * 0.5, dur, type: "sine", vol: vol * 0.7, ff: 180, att: a, rel: r, trem: 8, trem2: 6, depth: 0.2, delay });
}
function eaBassDrop(vol: number, delay = 0, len = 2.4) {
  voice({ f: 170, f2: 26, dur: len, type: "sine", vol: vol * 1.2, drive: 2.6, ff: 700, ff2: 160, att: 0.004, rel: len * 0.7, delay });
  voice({ f: 85, f2: 27, dur: len * 0.85, type: "sawtooth", vol: vol * 0.3, drive: 3, ff: 520, ff2: 120, att: 0.006, rel: len * 0.6, delay, det: 12 });
  voice({ f: 340, f2: 60, dur: 0.5, type: "triangle", vol: vol * 0.35, ff: 1800, ff2: 300, att: 0.003, rel: 0.4, delay });
  noise(0.08, vol * 0.9, "lowpass", 4200, 800, 0.7, delay);
  nz({ dur: len * 0.6, vol: vol * 0.8, type: "lowpass", f: 2800, f2: 90, q: 0.6, att: 0.005, rel: len * 0.5, delay });
  nz({ dur: len, vol: vol * 0.45, type: "lowpass", f: 380, f2: 40, q: 0.8, att: 0.15, rel: len * 0.8, trem: 5, trem2: 1.4, depth: 0.45, delay: delay + 0.08 });
}
/** badai dalam satu bungkus gema terbuka (gema lembah, bukan aula) */
// Ea needs a tight mechanical/storm texture, not seconds of hall wash over the next phase.
const storm = (len: number, fn: () => void, k = 1) => hall(0.1 * k, Math.min(len, 0.65), fn, k);
// nada kerajaan (D minor → D mayor)
const N = { D1: 36.7, D2: 73.4, A1: 55, A2: 110, Bb1: 58.3, Bb2: 116.5, C3: 130.8, D3: 146.8, F3: 174.6, Fs3: 185, A3: 220, Bb3: 233.1, D4: 293.7, F4: 349.2, Fs4: 370, A4: 440 };
const SOUNDS: Record<string, () => void> = {
  // ===== REVISI AUDIO: suara khas skill & ultimate hero =====
  // Anastasya — es kristal: denting kristal tinggi + retakan es + desir dingin
  ana_e: () => { [1568, 2093, 2637, 3136].forEach((f, i) => tone(f, 0.7, "sine", 0.05, f * 1.003, i * 0.05)); noise(0.25, 0.12, "highpass", 5000, 9000, 2); noise(0.9, 0.08, "bandpass", 3000, 1200, 3, 0.1); },
  ana_q: () => { [1047, 1319, 1568, 2093, 2637].forEach((f, i) => tone(f, 1.6, "sine", 0.045, f * 0.995, i * 0.08)); noise(1.8, 0.12, "bandpass", 2400, 6000, 2); noise(0.18, 0.2, "highpass", 4000, 8000, 1, 0.5); tone(220, 1.2, "triangle", 0.12, 110, 0.5); },
  // Rinnedottir — cahaya suci: kilau naik + paduan nada terang
  rinne_e: () => { [880, 1109, 1319, 1760].forEach((f, i) => tone(f, 0.9, "sine", 0.06, f * 1.5, i * 0.06)); noise(0.6, 0.05, "highpass", 6000, 10000, 1); },
  rinne_q: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => { tone(f, 2.0, "sine", 0.06, f, i * 0.1); tone(f * 2, 1.6, "triangle", 0.02, f * 2, i * 0.1 + 0.03); }); noise(2.0, 0.07, "bandpass", 4000, 9000, 1); tone(130, 1.6, "sine", 0.18, 260, 0.2); },
  // Il Capitano — es dengan bass berat: hantaman rendah + retak es
  cap_e: () => { tone(55, 0.9, "sine", 0.5, 30); tone(110, 0.5, "triangle", 0.15, 55); noise(0.4, 0.18, "bandpass", 1800, 500, 2); noise(0.2, 0.1, "highpass", 4000, 7000, 1, 0.05); },
  cap_q: () => { tone(48, 2.0, "sine", 0.55, 22); tone(72, 1.6, "sawtooth", 0.07, 36, 0.05); noise(1.6, 0.3, "lowpass", 700, 60, 1); noise(0.6, 0.12, "highpass", 3500, 7000, 2, 0.15); [784, 1047].forEach((f, i) => tone(f, 1.0, "sine", 0.03, f, 0.2 + i * 0.1)); },
  // Pierro — dentuman petir: sambaran tajam lalu gemuruh panjang
  pierro_e: () => { noise(0.08, 0.35, "highpass", 2500, 6000, 1); noise(0.9, 0.3, "lowpass", 1400, 120, 1, 0.04); tone(80, 0.8, "sine", 0.35, 35, 0.03); },
  pierro_q: () => { noise(0.1, 0.4, "highpass", 2000, 7000, 1); noise(0.1, 0.35, "highpass", 2500, 6000, 1, 0.35); noise(2.2, 0.4, "lowpass", 1200, 50, 1, 0.08); tone(60, 2.0, "sine", 0.5, 24, 0.08); tone(1200, 0.3, "sawtooth", 0.04, 200, 0.05); },
  // Gilgamesh — percikan senjata Gate of Babylon: denting logam beruntun + desing portal
  gil_e: () => { /* REVISI v85: Gate of Babylon terbuka — "sstt" halus lalu denting logam kecil beruntun (ratusan gerbang) + dengung emas hangat */ sst(0.24, 0.04); [2349, 2794, 2093, 3136, 2637].forEach((f, i) => clang(f, 0.034 - i * 0.003, 0.08 + i * 0.07, 0.45)); voice({ f: 98, f2: 131, dur: 0.8, type: "sine", vol: 0.1, ff: 600, att: 0.12, rel: 0.5 }); goldShimmer(0.02, 0.1, 5); },
  // Ghost — rintihan hantu (diulang sepanjang ulti)
  ghost_haunt: () => {
    tone(420, 1.2, "sine", 0.07, 300);
    tone(436, 1.2, "sine", 0.05, 290, 0.05);
    tone(630, 1.0, "triangle", 0.025, 420, 0.15);
    noise(1.2, 0.06, "bandpass", 900, 500, 6);
  },
  impact: () => {
    tone(62, 0.18, "sine", 0.3, 26);
    noise(0.08, 0.14, "lowpass", 1200, 160);
  },
  break: () => {
    noise(0.45, 0.24, "bandpass", 1800, 280, 2);
    tone(90, 0.5, "triangle", 0.2, 32);
  },
  reaction: () => {
    tone(1047, 0.18, "triangle", 0.1, 523);
    noise(0.16, 0.09, "highpass", 2800, 800);
  },
  gil_shot: () => {
    /* REVISI v87: senjata keluar dari portal — desis "ssst" DIKECILKAN, diganti DENTING logam bening + desir tipis */
    const f = 1900 + Math.random() * 900;
    sst(0.07, 0.026);
    clang(f, 0.034, 0.02, 0.42);
    swish(0.06, 1200, 4800, 0.12, 0.04);
  },
  gil_hit: () => {
    /* REVISI v87: senjata MENGHANTAM musuh — "DUG" berat + remuk + tusukan logam bergema (lebih memuaskan) */
    impactHit(0.34);
    clang(1250 + Math.random() * 450, 0.03, 0.012, 0.32);
    gThump(64, 0.22, 0.34, 0.01);
  },
  // REVISI v19 Gilgamesh: suara tiap senjata combo Raja Pahlawan + genggam Ea + kunci Enuma Elish terbuka
  gil_sword: () => {
    /* REVISI v82: tebasan pedang emas — desir lebar + dering bilah panjang */ swish(
      0.26,
      800,
      6400,
      0.3,
    );
    metalRing(1318, 0.04, 0.42, 0.06);
    gThump(130, 0.18, 0.2, 0.06);
  },
  gil_spear: () => {
    /* REVISI v82: tusukan tombak — desing naik + dentum tusuk + dering */ swish(
      0.26,
      500,
      5200,
      0.26,
    );
    voice({ f: 220, f2: 880, dur: 0.2, type: "triangle", vol: 0.05, ff: 3200 });
    metalRing(988, 0.04, 0.4, 0.08);
    gThump(100, 0.24, 0.22, 0.07);
  },
  gil_axe: () => {
    /* REVISI v82: kapak lompat menghujam — ayunan berat lalu DENTUM tanah + serpihan */ swish(
      0.2,
      350,
      1800,
      0.35,
    );
    gThump(70, 0.55, 0.75, 0.3);
    voice({ f: 40, f2: 28, dur: 0.6, type: "sine", vol: 0.3, ff: 200, att: 0.004, delay: 0.3 });
    noise(0.42, 0.34, "lowpass", 2200, 140, 1, 0.3);
    noise(0.16, 0.16, "bandpass", 3400, 900, 1.4, 0.3);
    metalRing(659, 0.04, 0.5, 0.32);
  },
  gil_keris: () => {
    /* REVISI v82: tebasan keris naik — desis tipis cepat + denting tinggi bening */ swish(
      0.2,
      2200,
      8500,
      0.22,
    );
    tone(1175, 0.24, "triangle", 0.04, 2349);
    metalRing(2093, 0.028, 0.35, 0.05);
  },
  gil_bow: () => {
    /* REVISI v82: busur emas — tali bergetar, laser emas mendesing, kilau */ voice({
      f: 180,
      f2: 120,
      dur: 0.25,
      type: "triangle",
      vol: 0.16,
      ff: 1600,
      att: 0.004,
    });
    nz({
      dur: 0.45,
      vol: 0.18,
      type: "highpass",
      f: 2500,
      f2: 9000,
      q: 0.8,
      att: 0.02,
      delay: 0.04,
    });
    voice({ f: 1760, f2: 880, dur: 0.5, type: "sine", vol: 0.055, ff: 6000, delay: 0.04 });
    gThump(90, 0.28, 0.35, 0.05);
    goldShimmer(0.02, 0.1, 4);
  },
  gil_grab: () => {
    voice({
      f: 82,
      f2: 55,
      dur: 1.0,
      type: "sawtooth",
      vol: 0.16,
      ff: 500,
      ff2: 220,
      drive: 2,
      att: 0.02,
      rel: 0.7,
    });
    voice({ f: 41, dur: 0.9, type: "sine", vol: 0.36, ff: 300, att: 0.01 });
    nz({ dur: 0.7, vol: 0.18, type: "lowpass", f: 1400, f2: 120, att: 0.01 });
    [392, 523, 659].forEach((f, i) => tone(f, 0.8, "sine", 0.035, f, i * 0.05));
  },
  gil_unlock: () => {
    /* REVISI v85: segel Ea terbuka — DOOM + denting kunci emas (tanpa desing naik "srrng") */
    doom(0.42, 0, 1.4);
    [1568, 2093, 2637].forEach((f, i) => ting(f, 0.04, 0.04 + i * 0.08));
    zapE(6, 0.6, 0.07, 0.05);
  },
  gil_gate: () => {
    /* REVISI v87: portal emas terbuka — desis sangat tipis lalu DENTING logam bening berlapis */
    sst(0.16, 0.035);
    clang(2349, 0.045, 0.06, 0.6);
    clang(3136, 0.024, 0.14, 0.4);
    voice({ f: 110, f2: 147, dur: 0.38, type: "sine", vol: 0.07, ff: 500, att: 0.06, rel: 0.25 });
  },
  chain: () => {
    for (let i = 0; i < 12; i++) {
      const f = 1600 + Math.random() * 2200,
        d = i * 0.035 + Math.random() * 0.015;
      noise(0.03, 0.12, "bandpass", f, f * 0.8, 6, d);
      tone(f * 0.9, 0.07, "triangle", 0.022, f * 0.7, d);
    }
    nz({ dur: 0.6, vol: 0.14, type: "bandpass", f: 700, f2: 2600, q: 1.5, att: 0.03 });
    voice({ f: 110, f2: 70, dur: 0.5, type: "sawtooth", vol: 0.08, ff: 700, drive: 2 });
  },
  // ===== REVISI v88: ENUMA ELISH & RAUNGAN EA — orkestra epik di aula bergema =====
  // ===== REVISI v91: SEMUA SUARA EA DIROMBAK PER GERAKAN — tiap momen jurus punya bunyi yang cocok dengan gerakannya =====
  // --- Enuma Elish (Q): naik → gerbang di kaki → Ea naik → digenggam → badai tersedot → segel pecah → berputar → diayun & ditembak → hantaman → sisa petir → turun
  gil_q: () => storm(1.6, () => { /* REVISI v93 Q: Gilgamesh naik 1,2 dtk — hembusan angin naik + detak Ea + kilau emas tipis */ eaWhoosh(0.16, 0, 1.2, 160, 1800); eaRiser(1.2, 0.1, 0, 0.8, 4); gThump(56, 0.3, 0.4, 0.05); gThump(52, 0.26, 0.45, 0.62); goldShimmer(0.02, 0.3, 5); }),
  ea_full: () => storm(1.6, () => { /* ENERGI EA PENUH — Ea "bangun": dua detak jantung berat + silinder berputar sekejap + percik merah */ gThump(58, 0.32, 0.34); gThump(52, 0.28, 0.4, 0.28); eaGrind(0.9, 0.1, 0.1, 3, 9); eaSpark(0.12, 0.12, 6, 0.3); eaWhine(0.9, 0.06, 0.1, 160, 520, 0.3, 0.5); }, 0.7),
  ea_q_gate: () => storm(2.4, () => { /* REVISI v93 Q: gerbang emas terbuka di antara kaki — "shiiing" + dengung gerbang + denting harta */ sst(0.4, 0.05); goldShimmer(0.05, 0, 8); eaGate(0.45, 0.02); voice({ f: 55, f2: 73.4, dur: 0.55, type: "sine", vol: 0.2, ff: 240, att: 0.05 }); }),
  ea_q_rise: () => storm(1.6, () => { /* REVISI v93 Q: Ea naik dari gerbang — gesek logam meluncur naik + silinder mulai berdengung */ swish(0.14, 300, 3000, 0.42); eaTurbine(0.42, 0.08, 0, 60, 120, 1.5, 4); metalRing(988, 0.03, 0.5, 0.3); }),
  ea_q_grip: () => storm(2.2, () => { /* REVISI v93 Q: Ea digenggam — KLAK + tiga silinder mengunci satu per satu + turbin Ea hidup pelan */ eaLock(0.2, 0, 520); eaLock(0.15, 0.12, 440); eaLock(0.13, 0.24, 380); eaTurbine(0.8, 0.07, 0.05, 70, 140, 2, 6); eaSpark(0.05, 0.3, 3, 0.3); }),
  ea_gather: () => storm(3.4, () => { /* REVISI v93 Q: badai langit tersedot ke pucuk Ea 2,8 dtk — angin pusaran MELOLONG makin cepat, turbin naik, petir di waktu tetap */ eaVortex(2.8, 0.16, 0, 1.5, 12); eaTurbine(2.8, 0.09, 0, 90, 420, 3, 24); eaRiser(2.8, 0.07, 0, 1, 9); eaCrack(0.26, 0.35, 1.2); eaCrack(0.2, 1.25, 1.0); eaCrack(0.24, 2.1, 0.9); eaSuck(0.6, 0.08, 2.2); }),
  ea_seal: () => storm(3.2, () => { /* REVISI v93 Q: pusaran MENYATU jadi bola emas — tarikan singkat → WHUMMM emas, lalu sunyi tegang */ goldMerge(0.15, 0, 0.35); eaTurbine(0.8, 0.04, 0.35, 420, 380, 24, 20); }),
  ea_thunder_big: () => storm(2.8, () => { /* PETIR MENGGELEGAR — dua sambaran + dentuman + gemuruh awan */ eaCrack(0.44, 0, 2.4); eaCrack(0.28, 0.42, 1.8); eaDoom(0.34, 0, 2.0); thunderFar(0.14, 0.6); }, 0.8),
  ea_spinup: () => storm(1.8, () => { /* REVISI v93 Q: Ea berputar makin kencang 1,3 dtk — turbin menjerit naik (ala Fate/Zero) + pusaran + ruang mulai terkoyak */ eaTurbine(1.3, 0.2, 0, 300, 1500, 18, 64); eaVortex(1.3, 0.13, 0, 8, 30); eaRend(1.3, 0.06, 0.25); eaRiser(1.3, 0.09, 0, 4, 18); }),
  ea_fire: () => storm(3.2, () => { /* REVISI v93 Q: ENUMA ELISH DILEPAS — ayunan berat + petir + sinar mulai keluar */ eaCoreHum(0.5, 0.16, 0.2); eaSwing(0.3, 0, 0.3, 180, 1800); eaCrack(0.34, 0.05, 1.2); eaWhoosh(0.26, 0.02, 0.45, 200, 4200); eaLaser(0.45, 0.2, 0.05, 44); }),
  ea_boom: () => storm(5.4, () => { /* REVISI v93 HANTAMAN ENUMA ELISH (ala Babylonia ep. 20) — "BVOOOOM" bass drop raksasa + SINAR RAKSASA menderu 2,6 dtk + ruang terkoyak + petir + reruntuhan */ eaCoreHum(2.6, 0.24, 0.02, 82); eaBassDrop(0.55, 0, 3.0); eaLaser(2.6, 0.26, 0.02, 41); eaRend(2.4, 0.12, 0.05); eaVortex(2.4, 0.1, 0.1, 14, 4); eaCrack(0.4, 0, 2.0); eaCrack(0.26, 0.9, 1.4); eaDoom(0.34, 0.05, 3.6); eaDebris(0.1, 0.5, 1.6); }),
  ea_q_after: () => storm(2.4, () => { /* REVISI v93: sisa petir di kawah + angin badai mereda + turbin Ea melambat */ eaSpark(0.07, 0, 6, 1.4); eaCrack(0.14, 0.5, 0.9); eaVortex(1.8, 0.06, 0, 6, 1); eaTurbine(1.6, 0.05, 0, 900, 240, 40, 8); thunderFar(0.1, 0.9); }),
  ea_q_land: () => storm(2.8, () => { /* REVISI v93: Gilgamesh turun — putaran Ea berhenti, KLAK + kilau emas saat mendarat */ eaTurbine(2.0, 0.05, 0, 240, 60, 8, 1); gust(0.06, 0, 1.6, 900, 250); eaLock(0.16, 2.2, 420); goldShimmer(0.025, 2.25, 5); }),
  // --- Raungan Ea (T): gerbang samping → kunci dicabut → diangkat (garis merah naik) → runtuh jadi bola emas → bola jadi portal → Ea keluar & berputar → MERAUNG
  ea_t_gate: () => storm(2.2, () => { /* gerbang emas terbuka di samping Gilgamesh — kilau menyapu + dengung gerbang */ sst(0.35, 0.045); eaGate(0.44, 0); goldShimmer(0.05, 0.02, 7); eaRumble(1.2, 0.16, 52, 40, 0, 0.15); }, 0.8),
  ea_t_grip: () => storm(2.0, () => { /* kunci Ea dicabut dari gerbang — gesek logam ditarik keluar + KLAK kunci + percik */ swish(0.12, 2600, 500, 0.3); eaLock(0.2, 0.22, 480); eaLock(0.13, 0.3, 360); eaSpark(0.08, 0.3, 4, 0.2); }, 0.8),
  ea_charge_t: () => storm(2.2, () => { /* REVISI v92 — Ea DIANGKAT & garis merah NAIK KE ATAS 1,4 dtk: tarikan bernada naik + desau naik + percik makin rapat + gerinda, berhenti tepat saat semuanya runtuh jadi bola */ eaAscend(1.4, 0.16, 0); eaWhine(1.4, 0.06, 0, 110, 440, 1.1); eaGrind(1.4, 0.07, 0, 1, 8); eaSpark(0.07, 0.2, 5, 1.1); eaSpark(0.09, 0.9, 6, 0.5); eaWhoosh(0.1, 0.0, 1.4, 160, 3200); }, 0.8),
  ea_t_merge: () => storm(2.0, () => { /* REVISI v92 — semua garis merah MENYATU jadi BOLA EMAS (0,7 dtk): udara tersedot ke satu titik → "WHUMMM" akor emas berkilau + dentum bulat */ goldMerge(0.16, 0, 0.7); eaShatter(0.05, 0.7); }, 0.8),
  ea_t_form: () => storm(2.6, () => { /* bola emas mekar jadi PORTAL — WHUMM + cincin cahaya melebar + dengung gerbang */ eaDoom(0.42, 0, 1.8); eaGate(0.4, 0.02); goldShimmer(0.06, 0.03, 8); eaShatter(0.08, 0.02); }, 0.8),
  ea_t_spinup: () => storm(1.2, () => { /* Ea keluar dari portal & berputar kencang 0,7 dtk — gerinda rapat + bor naik, berhenti tepat saat meraung */ eaGrind(0.7, 0.16, 0, 4, 24, 150, 340); eaWhine(0.7, 0.1, 0, 180, 1000, 0.55); eaSuck(0.7, 0.12); }, 0.8),
  ea_roar: () => storm(4.0, () => { /* REVISI v92 RAUNGAN EA DILEPAS — MEGAH: BRAAAM kerajaan + taiko + DOOOM + petir + raungan purba + GRRRR bass + dua hembusan WUSHH menyapu ke depan + topan mengaum lalu mereda */ eaCoreHum(3.6, 0.18, 0.05, 110); eaDoom(0.78, 0, 3.4); eaCrack(0.4, 0.02, 2.2); eaMajesty(0.13, 0, 2.4); beastRoar(1.9, 0.15, 70, 44, 0.02); eaGrowl(2.0, 0.13, 0.04); eaWhoosh(0.24, 0.02, 0.6, 200, 2800); eaWhoosh(0.18, 0.45, 0.8, 260, 2200); gale(1.9, 0.13, 0.05, 280, 160, 3, 1.2); eaGrind(1.8, 0.07, 0.05, 20, 6); }, 0.6),
  // --- Jurus Ea lain
  ea_spin: () => storm(1.2, () => { /* Ea berputar — gerinda silinder + pusaran + dum */ eaGrind(0.6, 0.14, 0, 8, 14); eaStorm(0.6, 0.12, 0, 9); gThump(90, 0.26, 0.32, 0.02); }),
  ea_hit: () => storm(0.8, () => { /* hantaman energi Ea mengenai musuh — dentum remuk + percik merah */ impactHit(0.2); eaSpark(0.07, 0.01, 3, 0.08); }, 0.5),
  ea_a0: () => storm(1.0, () => { /* serangan Ea 1: tebasan diagonal — ayunan berat membelah udara + bilah angin merah */ eaSwing(0.26, 0, 0.2, 240, 1900); eaGrind(0.3, 0.06, 0, 10, 6); eaSpark(0.05, 0.16, 3, 0.1); }, 0.6),
  ea_a1: () => storm(1.0, () => { /* serangan Ea 2: tusukan bor — bor berputar naik lalu menusuk lurus */ eaWhine(0.24, 0.08, 0, 240, 900, 0.18); eaGrind(0.3, 0.1, 0, 12, 24, 180, 320); nz({ dur: 0.18, vol: 0.16, type: "bandpass", f: 600, f2: 3000, q: 1.2, att: 0.1, rel: 0.08, delay: 0.14 }); }, 0.6),
  ea_a2: () => storm(1.0, () => { /* serangan Ea 3: tebasan balik mendatar — ayunan lebar + desis angin merah */ eaSwing(0.24, 0, 0.2, 320, 1500); nz({ dur: 0.26, vol: 0.06, type: "highpass", f: 2600, f2: 4800, q: 0.6, att: 0.15, rel: 0.1 }); }, 0.6),
  ea_a3: () => storm(1.0, () => { /* serangan Ea 4 (penutup): Ea diangkat & berputar 0,43 dtk sebelum menghujam tanah */ eaGrind(0.43, 0.12, 0, 4, 20); eaWhine(0.43, 0.07, 0, 160, 700, 0.35); eaSuck(0.43, 0.1); }, 0.6),
  ea_a3_slam: () => storm(2.2, () => { /* pusaran Ea menghujam tanah — DOOM + tanah retak + petir kecil */ eaDoom(0.46, 0, 1.6); eaCrack(0.2, 0.02, 0.9); noise(0.3, 0.2, "lowpass", 900, 120, 1); }, 0.7),
  ea_e_charge: () => storm(1.5, () => { /* REVISI v93 E: Ea diarahkan lurus & mengisi 1,0 dtk — KLAK, turbin Ea menjerit naik, angin tersedot ke pucuk, berhenti tepat saat laser keluar */ eaLock(0.15, 0, 460); eaTurbine(1.0, 0.15, 0, 120, 760, 4, 34); eaVortex(1.0, 0.08, 0, 2, 14); eaSuck(1.0, 0.1); eaRiser(1.0, 0.07, 0, 2, 12); eaSpark(0.06, 0.35, 5, 0.6); }),
  ea_beam: () => storm(3.6, () => { /* REVISI v93 E: LASER LURUS RAKSASA — letupan + BVOOM kecil + WUSHH memanjang 0,9 dtk (ikut laser yang memanjang) + deru sinar 3 dtk + ruang terkoyak + turbin stabil */ eaCoreHum(3.0, 0.2, 0.02); eaCrack(0.28, 0, 1.2); eaBassDrop(0.3, 0, 1.6); eaWhoosh(0.24, 0, 0.9, 200, 4200); eaLaser(3.0, 0.25, 0.02, 49); eaRend(3.0, 0.06, 0.08); eaTurbine(3.0, 0.05, 0, 760, 640, 32, 26); eaSpark(0.05, 0.6, 6, 2.0); }),
  ea_sky: () => storm(2.9, () => { /* REVISI v93 F: LANGIT TERKOYAK di atas — robekan ruang + dua petir + lolongan badai turun + gemuruh */ eaRend(1.4, 0.12, 0); eaCrack(0.3, 0.05, 1.6); eaCrack(0.22, 0.55, 1.2); eaVortex(2.2, 0.09, 0.1, 1, 5); eaRiser(0.7, 0.07, 0, 1, 8); thunderFar(0.12, 0.8); }),
  ea_pillar: () => storm(1.2, () => { /* REVISI v93 F: pilar badai menghujam — desing sinar turun + DUM + petir */ eaCoreHum(0.55, 0.12, 0.08, 130); voice({ f: 1400, f2: 180, dur: 0.16, type: "sawtooth", vol: 0.04, filt: "bandpass", ff: 2400, ff2: 400, q: 2 }); eaDoom(0.3, 0.08, 1.0); eaCrack(0.18, 0.08, 0.7); eaLaser(0.5, 0.1, 0.08, 62); }),
  ea_f_fall: () => storm(1.0, () => { /* REVISI v93 F: PILAR RAKSASA jatuh — jeritan sinar turun 0,35 dtk tepat ke hantaman */ eaSuck(0.35, 0.14); voice({ f: 1600, f2: 160, dur: 0.36, type: "sawtooth", vol: 0.06, filt: "bandpass", ff: 3000, ff2: 300, q: 2, att: 0.25, rel: 0.08 }); eaTurbine(0.35, 0.06, 0, 900, 300, 30, 10); }),
  ea_f_big: () => storm(4.2, () => { /* REVISI v93 F: PILAR RAKSASA menghantam — BVOOOOM + sinar pilar menderu + ruang terkoyak + petir tebal + reruntuhan */ eaCoreHum(1.3, 0.2, 0.02, 92); eaBassDrop(0.55, 0, 2.8); eaDoom(0.4, 0.03, 3.0); eaLaser(1.3, 0.16, 0.02, 44); eaRend(1.5, 0.1, 0.04); eaCrack(0.38, 0, 2.0); eaDebris(0.1, 0.2, 1.4); }),
  ea_r_draw: () => storm(1.2, () => { /* REVISI v93 R: Ea ditarik ke belakang — KLAK + turbin naik cepat + udara tersedot */ eaLock(0.14, 0, 420); eaTurbine(0.3, 0.1, 0, 160, 520, 6, 22); eaSuck(0.26, 0.08); }),
  ea_drill: () => storm(1.8, () => { /* REVISI v93 R: TERJANGAN PUSARAN — tolakan DUM + WUSHH + bor pusaran melolong + turbin + robekan ruang */ eaCoreHum(0.6, 0.12, 0, 120); gThump(58, 0.34, 0.4); eaWhoosh(0.24, 0, 0.5, 200, 3400); eaVortex(0.6, 0.14, 0, 12, 22); eaTurbine(0.6, 0.1, 0, 520, 380, 26, 18); eaRend(0.55, 0.07, 0.02); eaSpark(0.05, 0.1, 4, 0.4); }),
  ea_r_fin: () => storm(3.0, () => { /* REVISI v93 R: terjangan terakhir — pusaran pecah: BVOOM + petir + robekan ruang + hembusan balik */ eaCoreHum(0.5, 0.12, 0, 110); eaBassDrop(0.42, 0, 2.0); eaCrack(0.3, 0.02, 1.4); eaRend(1.2, 0.1, 0.03); eaVortex(1.4, 0.1, 0.05, 18, 3); eaDebris(0.08, 0.2, 1.0); }),
  // REVISI v94 C "Hujan Laser Langit": terbang → laser kecil lurus beruntun dari ujung Ea
  ea_c_rise: () => storm(1.6, () => { /* naik ke udara 0,7 dtk — hembusan angin naik + KLAK Ea + turbin hidup */ eaWhoosh(0.16, 0, 0.7, 180, 2200); eaLock(0.14, 0.05, 480); eaTurbine(0.7, 0.08, 0, 140, 620, 4, 26); eaRiser(0.7, 0.06, 0, 2, 12); }),
  ea_c_shot: () => storm(0.7, () => { /* satu laser kecil: "PYUW" tajam + dentum kecil di sasaran */ voice({ f: 2400, f2: 420, dur: 0.12, type: "sawtooth", vol: 0.05, filt: "bandpass", ff: 3600, ff2: 900, q: 3 }); eaLaser(0.18, 0.08, 0, 98); eaCrack(0.1, 0.04, 0.3); gThump(70, 0.16, 0.2, 0.05); }),
  ea_c_last: () => storm(2.6, () => { /* laser terakhir lebih tebal — desing + BVOOM + petir + deru mereda */ voice({ f: 2000, f2: 260, dur: 0.2, type: "sawtooth", vol: 0.07, filt: "bandpass", ff: 3200, ff2: 500, q: 2 }); eaLaser(0.5, 0.14, 0, 62); eaBassDrop(0.36, 0.05, 1.6); eaDoom(0.26, 0.06, 1.8); eaCrack(0.24, 0.05, 1.0); eaTurbine(1.2, 0.05, 0.2, 620, 160, 26, 4); }),
  ea_crack: () => storm(1.0, () => { /* sambaran petir merah kecil di dalam topan */ eaCrack(0.2, 0, 0.7); eaSpark(0.06, 0.02, 4, 0.15); }),
  // Secret Final Boss Gilgamesh
  /** Dentingan rantai emas Enkidu: gemerincing logam berlapis + tarikan berat */
  king_chain: () => { for (let i = 0; i < 16; i++) { const f = 1500 + Math.random() * 2400, d = i * 0.03 + Math.random() * 0.015; noise(0.035, 0.12, "bandpass", f, f * 0.8, 6, d); tone(f * 1.2, 0.09, "triangle", 0.02, f * 0.8, d); } nz({ dur: 0.75, vol: 0.16, type: "bandpass", f: 600, f2: 3000, q: 1.4, att: 0.04 }); voice({ f: 98, f2: 55, dur: 0.7, type: "sawtooth", vol: 0.1, ff: 600, drive: 3 }); },
  /** Desingan portal senjata GOB: dengung emas naik + desis udara */
  king_portal: () => {
    /* REVISI v85: gerbang besar membuka — desis "sssttt" lebar + dua denting logam + dengung dalam */
    sst(0.3, 0.045);
    nz({ dur: 0.9, vol: 0.08, type: "bandpass", f: 400, f2: 1600, q: 0.9, att: 0.25, rel: 0.5 });
    clang(2093, 0.045, 0.14, 0.6);
    clang(2794, 0.03, 0.24, 0.45);
    eaRumble(0.9, 0.18, 55, 46, 0, 0.12);
  },
  // REVISI v84: suara 10 formasi Gate of Babylon
  gob_volley: () => {
    /* REVISI v85: badai senjata — beberapa "sst" kecil bertumpuk + denting acak + desir udara (menggantikan puluhan gil_shot) */
    /* REVISI v87: desis dikecilkan — denting logam bening beruntun yang jadi ciri utama */
    for (let i = 0; i < 4; i++) {
      const d = i * 0.045 + Math.random() * 0.02;
      sst(0.07, 0.02, d);
      clang(1900 + Math.random() * 1300, 0.024, d + 0.02, 0.36);
    }
    swish(0.1, 900, 5000, 0.24, 0.04);
    nz({ dur: 0.45, vol: 0.1, type: "lowpass", f: 1400, f2: 400, q: 0.7, att: 0.04 });
    gThump(100, 0.14, 0.18, 0.05);
  },
  gob_tele: () => {
    /* REVISI v85: telegraf — desis ruang naik pelan + denting yang makin rapat menjelang tembakan */
    nz({ dur: 0.9, vol: 0.04, type: "highpass", f: 2600, f2: 6200, q: 0.7, att: 0.6, rel: 0.2 });
    voice({ f: 98, f2: 147, dur: 0.9, type: "sine", vol: 0.08, ff: 500, att: 0.5, rel: 0.3 });
    [0, 0.26, 0.46, 0.6, 0.7, 0.77].forEach((d, i) => clang(2093 + i * 160, 0.016 + i * 0.003, d, 0.35));
  },
  gob_block: () => {
    /* REVISI v85: Kubah Pertahanan menahan serangan — dentang perisai logam jernih + dentum lembut */
    ting(1480, 0.07, 0);
    ting(988, 0.05, 0.01);
    gThump(160, 0.24, 0.22);
    noise(0.05, 0.14, "highpass", 3000, 6500, 0.7);
  },
  gob_erupt: () => {
    /* REVISI v85: Semburan Tanah — tanah retak + tombak melesat ke atas + denting */
    noise(0.28, 0.24, "lowpass", 900, 120, 1);
    gThump(58, 0.42, 0.5);
    sst(0.2, 0.03, 0.03);
    swish(0.2, 400, 3800, 0.5, 0.05);
    clang(1760, 0.03, 0.05, 0.45);
  },
  gob_burst: () => {
    /* REVISI v85: ledakan emas (Fokus Bintang / Bola 360° / Legiun) — DOOM dalam + kilau denting + gemuruh */
    /* REVISI v87: LEDAKAN API BESAR — DOOM + retakan udara + kobaran api bergemeretak + denting senjata berhamburan */
    doom(0.55, 0, 2.3);
    noise(0.06, 0.32, "highpass", 1800, 5200, 0.8);
    nz({ dur: 1.6, vol: 0.24, type: "lowpass", f: 1600, f2: 80, q: 0.7, att: 0.02, rel: 1.3 });
    fireRoar(0.16, 2.0, 0.08);
    [2349, 2794, 3136].forEach((f, i) => clang(f, 0.022, 0.06 + i * 0.07, 0.5));
  },
  gob_legion: () => {
    /* REVISI v85: Legiun Raja Babylon — dengung kerajaan dalam + puluhan gerbang terbuka ("sst" + denting beruntun) */
    for (const f of [65, 98, 131]) voice({ f, f2: f * 1.01, dur: 2.3, type: "sine", vol: 0.1, ff: 500, att: 0.7, rel: 0.9 });
    voice({ f: 196, f2: 198, dur: 2.0, type: "triangle", vol: 0.03, ff: 1200, att: 0.9, rel: 0.7 });
    eaRumble(2.3, 0.24, 41, 33, 0, 0.5);
    for (let i = 0; i < 12; i++) {
      const d = 0.15 + i * 0.14 + Math.random() * 0.05;
      sst(0.1, 0.018, d);
      clang(1900 + Math.random() * 1400, 0.022, d + 0.03, 0.38);
    }
    goldShimmer(0.03, 0.5, 8);
  },
  // REVISI v91: GATE OF BABYLON DI LANGIT (Lorong Langit) — suara khas GoB sendiri, tidak lagi memakai dentuman Ea
  // REVISI v96 Perisai Raja Babylon: gerbang emas berbisik + denting perisai logam berlapis + dengung kubah emas
  gil_shield: () => { voice({ f: 110, f2: 165, dur: 1.2, type: "sine", vol: 0.08, ff: 600, att: 0.25, rel: 0.6 }); for (const [d, f] of [[0, 1568], [0.08, 1976], [0.16, 2349], [0.24, 2637], [0.32, 3136], [0.4, 3520]] as const) clang(f, 0.03, d, 0.7); metalRing(880, 0.05, 1.2, 0.05); goldShimmer(0.03, 0.2, 8); },
  // REVISI v96 Tangkisan Badai Primordial: Ea berputar kencang (turbin naik) + desau tebasan samping
  gil_parry_draw: () => storm(1.0, () => { eaLock(0.14, 0, 520); eaTurbine(0.5, 0.12, 0, 220, 900, 8, 34); eaSuck(0.3, 0.1); }),
  gil_parry_blast: () => storm(2.8, () => { eaBassDrop(0.4, 0, 1.8); eaCrack(0.28, 0.02, 1.0); eaVortex(1.2, 0.12, 0, 22, 3); eaRend(0.9, 0.08, 0.02); }),
  gob_sky_open: () => { /* REVISI v92 — gerbang harta terbuka di LANGIT: suara GoB yang SAMA dengan formasi lain (desis "sst" + denting logam bening beruntun + dengung gerbang) */ nz({ dur: 0.8, vol: 0.04, type: "highpass", f: 2600, f2: 6200, q: 0.7, att: 0.5, rel: 0.2 }); voice({ f: 98, f2: 147, dur: 0.9, type: "sine", vol: 0.08, ff: 500, att: 0.4, rel: 0.4 }); for (const [d, f] of [[0, 2093], [0.12, 2349], [0.22, 2637], [0.3, 2794], [0.36, 3136]] as const) { sst(0.08, 0.02, d); clang(f, 0.024, d + 0.02, 0.4); } goldShimmer(0.03, 0.1, 6); },
  gob_sky_drop: () => { /* REVISI v92 — senjata keluar dari portal langit: "sst" + DENTING GoB + desir jatuh (sama seperti tembakan GoB lain) */ sst(0.08, 0.022, 0); clang(2349, 0.026, 0.02, 0.38); swish(0.08, 3200, 900, 0.26, 0.04); },
  gob_sky_impact: () => { /* REVISI v92 — senjata harta menancap: hantaman GoB biasa ("DUG" + remuk) + DENTING bilah yang sama dengan GoB lain */ impactHit(0.15); clang(1760, 0.028, 0.0, 0.42); gThump(90, 0.2, 0.26); },
  /** Dentuman laser bass berat Enuma Elish */
  king_laser: () => { tone(48, 3.2, "sawtooth", 0.28, 30); tone(36, 3.4, "sine", 0.45, 22, 0.02); tone(96, 2.6, "square", 0.08, 40, 0.1); noise(3, 0.22, "lowpass", 400, 60, 2); },
  /** RAUNGAN EA (T) — Ea diangkat: SATU bunyi panjang mengalir (badai mengumpul, bor berputar makin cepat, listrik makin rapat, dengung naik). */
  /** RAUNGAN EA dilepas — raungan purba yang SERAM & MEGAH: geraman berlapis berdistorsi + formant teriakan + sub-bass + pusaran angin. */
  /** ENUMA ELISH — badai langit mengalir masuk ke pucuk Ea (satu bunyi panjang yang menebal). */
  /** Pusaran emas diam → PETIR MENGGELEGAR, langit langsung mendung. */
  /** Ea berputar makin cepat sebelum ditembakkan (bor dimensi). */
  /** TEMBAKAN ENUMA ELISH — retakan ruang, sub-drop, raungan berkas dan dengung laser bergetar panjang. */
  /** E Ea "Sumbu Badai": bor laser spiral tanpa putus. */
  /** F Ea "Pilar Pemisah Langit": langit robek, gemuruh turun. */
  /** R Ea "Bor Dimensi": terjangan bor ruang. */
  /** Retakan petir merah pendek (pengganti bunyi "thunder" yang diulang). */
  /** Merodach: cabut & terjang — desing suci + hantaman berat. */
  gil_mero: () => { /* REVISI v82: Merodach menerjang — raungan bilah + dentum tusuk kritikal */ swish(0.3, 600, 5600, 0.5); [1046, 1568, 2093].forEach((f, i) => voice({ f, dur: 0.7, type: "sine", vol: 0.04, ff: 6000, delay: 0.02 + i * 0.03, trem: 8, depth: 0.3 })); gThump(70, 0.38, 0.6); metalRing(880, 0.04, 0.6, 0.05); },
  // Cryo: high crystal chimes and crisp ice bursts
  ice_shot: () => {
    tone(1900, 0.12, "sine", 0.18, 2600);
    noise(0.06, 0.08, "highpass", 5000);
  },
  ice_big: () => {
    tone(1400, 0.2, "triangle", 0.2, 2800);
    tone(2800, 0.25, "sine", 0.1, 3600);
    noise(0.12, 0.12, "highpass", 4000);
  },
  ice_hit: () => {
    tone(2300 + Math.random() * 600, 0.14, "sine", 0.14);
    tone(3500, 0.1, "sine", 0.06);
    noise(0.07, 0.1, "highpass", 6000);
  },
  ice_e: () => {
    [1320, 1760, 2090, 2640].forEach((f, i) => tone(f, 0.5, "sine", 0.14, f, i * 0.07));
    noise(0.5, 0.08, "highpass", 3000, 7000);
  },
  ice_boom: () => {
    tone(90, 0.7, "sine", 0.6, 30);
    noise(0.5, 0.35, "highpass", 2500, 6000);
    [2640, 3140, 3520, 4180].forEach((f, i) => tone(f, 0.4, "sine", 0.1, f, i * 0.05));
  },
  // Holy: bell chimes, wing flaps, heavenly hum
  holy_shot: () => {
    tone(880, 0.3, "sine", 0.14);
    tone(1320, 0.25, "sine", 0.08);
    tone(2640, 0.15, "sine", 0.04);
  },
  holy_e: () => [660, 880, 1100, 1320].forEach((f, i) => tone(f, 0.6, "sine", 0.13, f, i * 0.09)),
  holy_q: () => {
    [220, 330, 440, 554].forEach((f) => tone(f, 2, "sine", 0.1));
    [0, 0.25, 0.5, 0.75].forEach((d) => noise(0.2, 0.2, "lowpass", 900, 200, 1, d));
    tone(1760, 1.2, "sine", 0.08, 1760, 0.2);
  },
  holy_boom: () => {
    tone(90, 0.5, "sine", 0.45, 40);
    noise(0.3, 0.3, "lowpass", 1800, 200);
    [880, 1320, 1760].forEach((f, i) => tone(f, 0.5, "sine", 0.09, f, i * 0.04));
  },
  wing: () => {
    noise(0.22, 0.22, "lowpass", 1000, 200);
    tone(990, 0.2, "sine", 0.06);
  },
  // Obsidian: heavy rumbling slashes and cracking ice-rock
  obs_slash: () => {
    noise(0.25, 0.3, "lowpass", 1400, 200);
    tone(110, 0.25, "sawtooth", 0.14, 50);
  },
  obs_boom: () => {
    tone(70, 0.6, "sine", 0.6, 28);
    noise(0.45, 0.4, "lowpass", 500, 80);
    noise(0.12, 0.15, "bandpass", 2400, 1200, 3, 0.05);
  },
  // Electro: high-voltage crackle and dark thunder
  elec_shot: () => {
    noise(0.14, 0.2, "bandpass", 3500, 1500, 6);
    tone(240, 0.12, "sawtooth", 0.1, 1400);
    tone(1900, 0.05, "square", 0.05, 600, 0.04);
  },
  thunder: () => {
    noise(0.07, 0.3, "highpass", 3000);
    noise(0.9, 0.4, "lowpass", 260, 60);
    tone(55, 0.7, "sawtooth", 0.2, 30);
  },
  pillar: () => {
    noise(1.6, 0.5, "lowpass", 400, 50);
    noise(0.3, 0.3, "bandpass", 4000, 800, 4);
    tone(45, 1.5, "sawtooth", 0.35, 25);
  },
  dash: () => noise(0.18, 0.18, "bandpass", 600, 3000, 2),
  hurt: () => {
    tone(220, 0.2, "sawtooth", 0.2, 90);
    noise(0.1, 0.15, "lowpass", 800);
  },
  pickup: () => tone(900, 0.15, "sine", 0.15, 1500),
  kill: () => {
    tone(320, 0.12, "triangle", 0.14, 120);
    noise(0.08, 0.1, "lowpass", 1200);
  },
  switch: () => {
    tone(520, 0.1, "triangle", 0.14, 1040);
    noise(0.1, 0.06, "highpass", 3000);
  },
  wave: () => [392, 523].forEach((f, i) => tone(f, 0.4, "triangle", 0.14, f, i * 0.15)),
  boss: () => {
    [110, 104, 98].forEach((f, i) => tone(f, 0.7, "sawtooth", 0.2, f, i * 0.3));
    noise(1, 0.2, "lowpass", 200);
  },
  tele: () => tone(180, 0.5, "square", 0.07, 420),
  boom: () => {
    tone(80, 0.4, "sine", 0.5, 35);
    noise(0.3, 0.3, "lowpass", 700, 100);
  },
  ascend: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.7, "triangle", 0.16, f, i * 0.1)),
  over: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.6, "triangle", 0.18, f, i * 0.2)),

  // ---------------------------------------------------------------- SFX TEMATIK PERADABAN BARU
  /** 1. qin_gong: Dentang gong perunggu kekaisaran (fundamental 196Hz + harmonik inharmonic gong 392, 615, 874, 1190Hz berdegup lambat) */
  qin_gong: () => {
    if (!ctx || !master) return;
    [196, 392, 615, 874, 1190].forEach((f, i) => {
      tone(f, 2.6 - i * 0.35, "sine", 0.16 / (i + 1), f * 0.995);
    });
    // Sentuhan awal pukulan kayu pada perunggu
    noise(0.14, 0.18, "bandpass", 1400, 400, 3);
    tone(98, 0.8, "triangle", 0.12, 65);
  },

  /** 2. qin_sword: Desingan pedang angkasa Tiongkok membelah udara dengan nada tinggi tajam */
  qin_sword: () => {
    tone(2400, 0.38, "sine", 0.15, 3400);
    tone(3600, 0.28, "triangle", 0.08, 4800);
    noise(0.32, 0.16, "highpass", 3200, 7200, 2);
  },

  /** 3. persia_horn: Tiupan terompet tanduk perang Persia kuno saat Cyrus the Great memasuki fase mengamuk (Enrage) */
  persia_horn: () => {
    if (!ctx || !master) return;
    // Nada tanduk perang ganda bergetar (D3 146.8Hz & A3 220Hz sedikit vibrato)
    [146.8, 220, 293.7].forEach((f, i) => {
      tone(f, 1.8, "sawtooth", 0.13 / (i + 1), f * 1.02, 0);
    });
    tone(73.4, 1.6, "triangle", 0.15, 73.4, 0.02);
    noise(1.2, 0.12, "bandpass", 950, 450, 2);
  },

  /** 4. chariot_roll: Gemerincing derap roda besi kereta perang bergigi saat Cyrus meluncur menerjang arena */
  chariot_roll: () => {
    // Serangkaian gerigi roda berputar cepat + derap gemuruh tanah
    for (let i = 0; i < 6; i++) {
      tone(850 + Math.random() * 400, 0.06, "square", 0.035, 400, i * 0.04);
      noise(0.08, 0.12, "bandpass", 1600, 700, 4, i * 0.04);
    }
    tone(65, 0.45, "triangle", 0.22, 38);
    noise(0.42, 0.22, "lowpass", 420, 90, 1.5);
  },

  /** 5. wind_slash: Desis tebasan angin tajam terkompresi untuk Invisible Air & Excalibur Proto milik Arthur */
  wind_slash: () => {
    noise(0.24, 0.28, "bandpass", 1800, 4800, 2);
    noise(0.12, 0.18, "highpass", 4500, 8500);
    tone(580, 0.18, "sine", 0.12, 1400);
    tone(1160, 0.14, "triangle", 0.06, 2600);
  },

  // ---------------------------------------------------------------- REGION BARU: NUSANTARA & JEPANG
  /** 6. gamelan_gong: gong ageng Jawa — dengung rendah panjang berdenyut (ombak) + bonang kecil di atas */
  gamelan_gong: () => {
    tone(82, 3.2, "sine", 0.22, 81); tone(84.5, 3.2, "sine", 0.14, 83.5);
    tone(164, 2.2, "sine", 0.06, 163); tone(247, 1.4, "triangle", 0.035, 246);
    [659, 784].forEach((f, i) => tone(f, 0.5, "triangle", 0.035, f, 0.05 + i * 0.12));
    noise(0.12, 0.12, "lowpass", 700, 200, 1);
  },
  /** 7. keris_slash: desis keris berluk — dua nada logam berombak + desau pendek */
  keris_slash: () => {
    tone(1500, 0.25, "triangle", 0.09, 2300); tone(1720, 0.2, "sine", 0.06, 2600, 0.03);
    noise(0.2, 0.18, "bandpass", 2600, 5200, 3);
  },
  /** 8. stone_fall: batu candi jatuh menghantam tanah */
  stone_fall: () => { tone(55, 0.7, "sine", 0.35, 30); noise(0.5, 0.28, "lowpass", 600, 80, 1); noise(0.15, 0.12, "bandpass", 1200, 300, 2, 0.05); },
  /** 9. teppo: letusan senapan matchlock Tanegashima — dentum pendek + asap mendesis */
  // REVISI ANTI KRESEK: desis highpass keras & gelombang kotak diganti dentum lowpass + segitiga (tidak "pecah" saat beruntun)
  // REVISI ODA: bass mesiu menggelegar (dentum sub 70→30 Hz) — tetap lowpass supaya tidak kresek saat beruntun
  teppo: () => { noise(0.1, 0.26, "lowpass", 2600, 500, 1); tone(75, 0.45, "sine", 0.38, 30); tone(140, 0.22, "triangle", 0.12, 50); noise(0.55, 0.08, "lowpass", 600, 150, 1, 0.06); },
  /** 10. katana: tebasan katana — desing tipis bersih bernada tinggi */
  // REVISI ANTI KRESEK: desing di 2–5 kHz (dulu desis 3.8–9 kHz yang terdengar seperti kresek saat tebasan beruntun)
  katana: () => { noise(0.16, 0.13, "bandpass", 2400, 5200, 1.2); tone(2400, 0.14, "sine", 0.045, 3200); tone(1200, 0.1, "triangle", 0.03, 1800); },
  /** 11. taiko: dentum taiko perang */
  taiko: () => { tone(70, 0.6, "sine", 0.4, 42); noise(0.12, 0.2, "lowpass", 400, 120, 1); tone(140, 0.2, "triangle", 0.08, 90); },
  // ---------------------------------------------------------------- REVISI SFX HERO: TIAP HERO PUNYA SUARA SENDIRI
  // ARTHUR — angin terkompresi + baja suci; Excalibur menggelegar
  arthur_slash: () => { noise(0.2, 0.24, "bandpass", 1400, 4200, 1.6); tone(900, 0.14, "triangle", 0.06, 1700); tone(2600, 0.1, "sine", 0.03, 3400, 0.02); },
  arthur_holy_slash: () => { noise(0.2, 0.2, "bandpass", 1800, 4600, 1.6); [1046, 1568].forEach((f, i) => tone(f, 0.35, "sine", 0.06, f * 1.01, i * 0.03)); tone(520, 0.2, "triangle", 0.07, 900); },
  arthur_finisher: () => { noise(0.35, 0.3, "bandpass", 900, 3600, 1.2); tone(160, 0.35, "sine", 0.3, 60); noise(0.25, 0.18, "lowpass", 900, 150, 1, 0.05); },
  arthur_holy_boom: () => { tone(110, 0.6, "sine", 0.38, 45); noise(0.35, 0.25, "lowpass", 1600, 160); [784, 1175, 1568].forEach((f, i) => tone(f, 0.7, "sine", 0.06, f, 0.04 + i * 0.05)); },
  arthur_air: () => { noise(0.6, 0.3, "bandpass", 300, 3800, 1.4); noise(0.4, 0.16, "highpass", 2000, 6000, 1, 0.1); tone(140, 0.5, "sine", 0.18, 260); },
  arthur_dash_slash: () => { noise(0.32, 0.32, "bandpass", 700, 5200, 1.5); tone(1300, 0.18, "triangle", 0.06, 2600, 0.08); tone(90, 0.3, "sine", 0.22, 50, 0.1); },
  arthur_air_burst: () => { tone(70, 0.7, "sine", 0.42, 30); noise(0.6, 0.34, "bandpass", 2400, 300, 1); noise(0.3, 0.14, "highpass", 3000, 7000, 1, 0.05); },
  arthur_seal: () => { [523, 784, 1046].forEach((f, i) => tone(f, 0.8, "sine", 0.07, f, i * 0.06)); tone(262, 0.6, "triangle", 0.08, 262); noise(0.3, 0.1, "highpass", 3500, 7000, 1); },
  arthur_seal_break: () => { for (let i = 0; i < 5; i++) tone(1400 + i * 260, 0.25, "triangle", 0.045, 900, i * 0.04); tone(196, 0.9, "sine", 0.22, 98); noise(0.5, 0.2, "bandpass", 2600, 700, 2); },
  excal_unseal: () => { [196, 294, 392, 587, 784].forEach((f, i) => tone(f, 1.6, "sine", 0.08, f * 1.005, i * 0.12)); tone(98, 1.6, "sine", 0.2, 98); noise(1.4, 0.12, "bandpass", 400, 4000, 2); },
  /** Excalibur — pengisian: angin berputar makin tinggi + paduan suara suci */
  excal_charge: () => { noise(1.5, 0.22, "bandpass", 200, 3200, 2); tone(110, 1.5, "sawtooth", 0.06, 440); [440, 554, 659, 880].forEach((f, i) => tone(f, 1.6, "sine", 0.06, f * 1.5, 0.1 + i * 0.12)); tone(55, 1.5, "sine", 0.25, 80); },
  excal_beam: () => { noise(1.2, 0.3, "bandpass", 1200, 300, 0.8); tone(220, 1.2, "sawtooth", 0.08, 110); tone(880, 1.0, "sine", 0.07, 1320); tone(62, 1.2, "sine", 0.35, 40); },
  excal_shine: () => { [1318, 1760, 2637].forEach((f, i) => tone(f, 0.9, "sine", 0.05, f, i * 0.05)); },
  /** Excalibur — LEDAKAN: dentum sub-bass berlapis + retakan + gemuruh panjang + kilau suci */
  excal_boom: () => {
    tone(55, 2.6, "sine", 0.6, 22); tone(38, 2.9, "sine", 0.5, 18, 0.04); tone(110, 0.9, "triangle", 0.2, 40);
    noise(0.12, 0.4, "lowpass", 4000, 900, 1); noise(2.6, 0.42, "lowpass", 700, 50, 1, 0.04); noise(1.2, 0.18, "bandpass", 1800, 300, 1.5, 0.1);
    [523, 784, 1046, 1568].forEach((f, i) => tone(f, 1.6, "sine", 0.05, f, 0.15 + i * 0.06));
  },
  // GHOST — suara hantu: ratapan bergetar, bisikan, desau dingin
  ghost_slash: () => { noise(0.28, 0.2, "bandpass", 500, 2200, 2); tone(620, 0.3, "sine", 0.06, 360); tone(930, 0.25, "sine", 0.035, 520, 0.03); },
  ghost_thrust: () => { noise(0.22, 0.22, "bandpass", 300, 1800, 2.5); tone(300, 0.25, "sine", 0.08, 700); },
  ghost_heavy: () => { tone(90, 0.7, "sine", 0.4, 36); noise(0.5, 0.26, "lowpass", 900, 90, 1); tone(440, 0.7, "sine", 0.06, 220, 0.05); tone(466, 0.7, "sine", 0.05, 233, 0.05); },
  ghost_arrow: () => { noise(0.25, 0.14, "bandpass", 900, 2800, 3); tone(760, 0.35, "sine", 0.05, 500); },
  ghost_arrow_cursed: () => { noise(0.3, 0.16, "bandpass", 700, 2600, 3); tone(520, 0.45, "sawtooth", 0.035, 260); tone(554, 0.45, "sine", 0.05, 277); },
  ghost_swap: () => { noise(0.4, 0.12, "bandpass", 2400, 900, 4); tone(880, 0.4, "sine", 0.05, 660); tone(932, 0.4, "sine", 0.04, 698, 0.05); },
  ghost_dash: () => { noise(0.35, 0.18, "bandpass", 1600, 400, 2); tone(500, 0.35, "sine", 0.06, 260); },
  /** Jeritan arwah — ratapan naik-turun berlapis (seperti hantu menjerit) */
  ghost_wail: () => {
    [[420, 780], [560, 980], [700, 1240]].forEach(([a, b], i) => { tone(a!, 0.45, "sine", 0.07, b!, i * 0.02); tone(b!, 0.9, "sine", 0.06, a! * 0.8, 0.45 + i * 0.02); });
    noise(1.2, 0.12, "bandpass", 1200, 500, 3); tone(70, 1.0, "sine", 0.2, 40);
  },
  /** Kutukan Darah — dengung gelap + detak jantung + ratapan */
  ghost_curse: () => {
    tone(55, 2.2, "sawtooth", 0.06, 41); tone(58, 2.2, "sine", 0.18, 44);
    [0, 0.22, 0.75, 0.97].forEach((d) => tone(62, 0.18, "sine", 0.3, 40, d));
    tone(660, 1.4, "sine", 0.05, 330, 0.3); tone(699, 1.4, "sine", 0.04, 349, 0.35); noise(1.6, 0.1, "bandpass", 800, 300, 3);
  },
  ghost_blood_burst: () => { tone(70, 1.0, "sine", 0.45, 28); noise(0.7, 0.3, "lowpass", 1200, 100, 1); noise(0.4, 0.14, "bandpass", 600, 200, 4, 0.05); tone(392, 1.0, "sine", 0.05, 196, 0.1); },
  // ALI — pedang Zulfikar & pasir gurun
  // ===== HERO BARU Rukkhadevata (Dendro): kretek pepohonan, desir daun, denting kristal Irminsul =====
  rukkha_atk: () => { noise(0.2, 0.09, "bandpass", 2200, 5200, 1.4); crackle(3, 0.08, 0.1, 600, 1300); tone(1568, 0.28, "sine", 0.028, 2093); },
  rukkha_hit: () => { noise(0.1, 0.1, "bandpass", 1400, 700, 2); crackle(2, 0.05, 0.12, 500, 1100); tone(1175, 0.18, "sine", 0.03, 1568); },
  rukkha_creak: () => { creak(0.5, 0.22, 170, 420); crackle(6, 0.4, 0.12, 400, 1200); },
  rukkha_root: () => { tone(68, 0.55, "sine", 0.4, 36); noise(0.32, 0.22, "lowpass", 900, 120, 1); crackle(12, 0.35, 0.14, 350, 1500); noise(0.45, 0.06, "highpass", 4200, 7000, 1, 0.08); },
  // REVISI audio MEGAH Rukkhadevata: paduan suara (sine+triangle sedikit detune), petikan harpa naik, gong bumi rendah
  rukkha_e: () => {
    [[523, 0], [659, 0.04], [784, 0.08]].forEach(([f, d]) => { tone(f!, 1.6, "sine", 0.04, f! * 1.001, d!); tone(f! * 1.006, 1.6, "triangle", 0.022, f! * 1.004, d! + 0.02); tone(f! * 0.5, 1.5, "sine", 0.03, f! * 0.5, d!); });
    [1047, 1175, 1319, 1568, 1760, 2093].forEach((f, i) => tone(f, 0.55, "triangle", 0.035, f, 0.05 + i * 0.055));
    noise(1.1, 0.07, "bandpass", 2800, 6200, 1.2); creak(0.7, 0.12, 140, 300, 0.05); crackle(10, 0.7, 0.08, 400, 1400, 0.05);
    tone(65, 1.2, "sine", 0.3, 49); noise(0.6, 0.1, "lowpass", 400, 90, 1);
  },
  rukkha_chain: () => { tone(1319, 0.3, "triangle", 0.045, 1760); tone(1976, 0.22, "sine", 0.025, 2637, 0.03); crackle(5, 0.12, 0.12, 500, 1600); },
  rukkha_needle: () => { [2637, 2349, 1976].forEach((f, i) => tone(f, 0.45, "sine", 0.03, f * 0.5, i * 0.07)); noise(0.5, 0.07, "highpass", 3800, 1800, 1); },
  rukkha_q: () => {
    // gong bumi + gemuruh akar
    tone(49, 3.0, "sine", 0.4, 41); tone(98, 2.4, "sine", 0.14, 82, 0.05); noise(1.4, 0.16, "lowpass", 600, 80, 1);
    creak(2.3, 0.16, 90, 260); creak(1.6, 0.1, 210, 120, 0.5); crackle(26, 2.4, 0.09, 300, 1600);
    // paduan suara suci dua akor (C mayor → F mayor add9) dengan detune lembut = efek "choir"
    [[262, 330, 392, 523], [349, 440, 523, 784]].forEach((ch, c) => ch.forEach((f, i) => {
      const d = 0.25 + c * 1.3 + i * 0.03;
      tone(f, 1.7, "sine", 0.045, f, d); tone(f * 1.005, 1.7, "triangle", 0.025, f * 1.005, d + 0.015); tone(f * 0.995, 1.7, "sine", 0.025, f * 0.995, d + 0.03);
    }));
    // harpa: arpeggio naik lalu turun
    [523, 659, 784, 1047, 1319, 1568, 2093, 1568, 1319, 1047].forEach((f, i) => tone(f, 0.7, "triangle", 0.035, f, 0.3 + i * 0.09));
    // kilau kristal Irminsul di puncak
    [2637, 3136, 3520].forEach((f, i) => tone(f, 1.2, "sine", 0.02, f * 1.002, 1.5 + i * 0.08));
    noise(3.0, 0.06, "bandpass", 1800, 5200, 0.9, 0.2);
  },
  rukkha_chime: () => { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.8, "triangle", 0.035, f, i * 0.06)); noise(0.6, 0.04, "highpass", 5000, 8000, 1, 0.1); },
  rukkha_grove: () => { [[523, 527], [659, 664], [784, 789]].forEach(([a, b], i) => { tone(a!, 2.0, "sine", 0.035, a!, i * 0.15); tone(b!, 2.0, "sine", 0.03, b!, i * 0.15 + 0.02); }); noise(2.0, 0.05, "bandpass", 1500, 3800, 0.8); },
  // ===== REVISI Rukkhadevata: padang rumput tumbuh (desir rumput + kicau lonceng) & reaksi Lunar Bloom (denting bulan + air)
  rukkha_grass: () => { noise(1.4, 0.09, "bandpass", 2600, 5200, 0.7); crackle(14, 1.2, 0.08, 800, 2200); [523, 659, 784, 1047].forEach((f, i) => tone(f, 1.2, "sine", 0.035, f * 1.003, i * 0.12)); tone(110, 0.9, "sine", 0.18, 130); },
  lunar_bloom: () => { [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, 1.1, "sine", 0.04, f * 0.998, i * 0.04)); noise(0.5, 0.12, "bandpass", 1200, 400, 2, 0.02); tone(196, 0.8, "triangle", 0.12, 147, 0.05); },
  // ===== HERO BARU Firman (Air): gemericik air, halaman grimoire, rantai berat, desis water jet =====
  firman_shot: () => { noise(0.16, 0.12, "bandpass", 1600, 3600, 2); tone(880, 0.14, "sine", 0.04, 1320); tone(330, 0.12, "sine", 0.05, 520); },
  firman_hit: () => { noise(0.14, 0.12, "bandpass", 900, 400, 2.5); tone(520, 0.12, "sine", 0.04, 260); },
  firman_spout: () => { tone(70, 0.6, "sine", 0.38, 140); noise(0.8, 0.22, "bandpass", 700, 2400, 0.8); noise(0.5, 0.08, "highpass", 4000, 6500, 1, 0.12); },
  firman_chain: () => { for (let i = 0; i < 6; i++) { tone(1900 - i * 120, 0.12, "triangle", 0.03, 1500 - i * 100, i * 0.05); noise(0.08, 0.08, "highpass", 3500, 2500, 1, i * 0.05); } tone(65, 0.7, "sine", 0.3, 40, 0.3); noise(0.6, 0.14, "bandpass", 500, 1600, 1, 0.25); },
  firman_page: () => { for (let i = 0; i < 5; i++) noise(0.12, 0.08, "bandpass", 2400 + i * 300, 1200, 1.5, i * 0.07); [311, 370, 466, 554].forEach((f, i) => tone(f, 1.8, "sine", 0.05, f * 0.94, 0.3 + i * 0.1)); tone(55, 2.0, "sawtooth", 0.05, 46, 0.3); [1865, 2217, 2489].forEach((f, i) => tone(f, 0.5, "sine", 0.02, f * 1.5, 0.5 + i * 0.15)); },
  firman_draw: () => { tone(2400, 0.5, "triangle", 0.04, 1600); noise(0.6, 0.14, "bandpass", 3000, 900, 1.2); tone(98, 0.8, "sine", 0.25, 62, 0.1); noise(0.5, 0.1, "bandpass", 800, 2400, 1, 0.2); },
  // HERO BARU Xbalaque (Pyro): tinju berat, deru api, retakan tanah, meteor & ledakan nuke
  xbal_punch: () => { noise(0.12, 0.22, "lowpass", 900, 300, 1, 0); tone(140, 0.12, "sine", 0.2, 60); noise(0.18, 0.08, "bandpass", 2400, 900, 1.2, 0.02); },
  xbal_heavy: () => { tone(110, 0.25, "sine", 0.3, 45); noise(0.3, 0.24, "lowpass", 1200, 250, 1); noise(0.4, 0.1, "bandpass", 1800, 600, 1.4, 0.04); },
  xbal_aura: () => { noise(0.9, 0.2, "lowpass", 400, 2200, 1.2); tone(70, 1.0, "sawtooth", 0.06, 140); tone(55, 1.0, "sine", 0.26, 90, 0.05); noise(0.7, 0.1, "bandpass", 2600, 1200, 1, 0.3); },
  xbal_beam: () => { tone(220, 0.6, "sawtooth", 0.05, 660); noise(1.6, 0.18, "bandpass", 700, 1500, 0.9, 0.5); tone(58, 1.4, "sine", 0.24, 44, 0.5); noise(1.3, 0.08, "highpass", 3200, 4800, 0.8, 0.55); },
  xbal_crack: () => { noise(0.35, 0.28, "lowpass", 2600, 300, 1); tone(80, 0.4, "sine", 0.28, 38); noise(0.25, 0.12, "bandpass", 3600, 1400, 2, 0.05); },
  xbal_boom: () => { tone(72, 0.7, "sine", 0.34, 30); noise(0.8, 0.3, "lowpass", 1600, 160, 1); noise(0.6, 0.12, "bandpass", 900, 300, 1, 0.08); },
  xbal_launch: () => { tone(60, 0.5, "sine", 0.3, 120); noise(1.1, 0.22, "bandpass", 300, 3200, 0.9); noise(0.9, 0.08, "highpass", 4000, 7000, 0.8, 0.2); },
  xbal_meteor: () => { noise(2.0, 0.2, "lowpass", 300, 1400, 1.1); tone(48, 2.0, "sawtooth", 0.05, 70); tone(40, 2.0, "sine", 0.26, 55); noise(1.6, 0.1, "bandpass", 2200, 700, 1, 0.4); },
  // REVISI: audio api khusus Xbalaque — desis kilat api saat mengejar, raungan kobaran api saat terbang,
  // siulan meteor menukik, dan gemuruh inferno panjang setelah ledakan meteor.
  xbal_dash: () => { noise(0.28, 0.2, "bandpass", 900, 3800, 1.1); crackle(6, 0.25, 0.08, 1200, 3200); tone(180, 0.2, "sine", 0.08, 90); },
  xbal_flame: () => { noise(2.4, 0.22, "lowpass", 260, 900, 0.8); noise(2.2, 0.12, "bandpass", 520, 1400, 0.7, 0.1); crackle(40, 2.3, 0.1, 700, 2600, 0.1); tone(46, 2.4, "sawtooth", 0.04, 62); tone(38, 2.4, "sine", 0.2, 50); },
  xbal_dive: () => { tone(1400, 1.2, "sine", 0.06, 180); noise(1.3, 0.24, "bandpass", 3200, 300, 1.2); noise(1.2, 0.16, "lowpass", 400, 1600, 0.8); crackle(20, 1.2, 0.09, 900, 2400); },
  xbal_inferno: () => { tone(34, 3.2, "sine", 0.4, 22, 0.05); noise(3.4, 0.26, "lowpass", 900, 70, 0.8, 0.1); crackle(70, 3.3, 0.12, 500, 2200, 0.2); noise(2.6, 0.1, "bandpass", 1800, 500, 0.9, 0.4); tone(70, 1.4, "triangle", 0.14, 28, 0.3); },
  xbal_nuke: () => { tone(52, 1.6, "sine", 0.42, 22); noise(2.2, 0.34, "lowpass", 2400, 90, 0.9); noise(1.6, 0.14, "bandpass", 700, 160, 1, 0.12); tone(90, 0.9, "triangle", 0.12, 30, 0.05); },
  // HERO BARU Berserker Heracles: ayunan berat, daging tertebas, hantaman tanah, raungan buas, tangkisan, amukan, Nine Lives, God Hand
  herc_swing: () => { noise(0.3, 0.26, "bandpass", 420, 1400, 0.9); noise(0.22, 0.12, "lowpass", 900, 260, 1, 0.04); tone(70, 0.22, "sine", 0.12, 45); },
  herc_flesh: () => { noise(0.18, 0.3, "lowpass", 1300, 260, 1.2); tone(95, 0.16, "sine", 0.3, 40); noise(0.14, 0.12, "bandpass", 2400, 900, 2.2, 0.02); crackle(4, 0.12, 0.06, 300, 900, 0.03); },
  herc_slam: () => { tone(48, 0.9, "sine", 0.48, 24); noise(1.0, 0.36, "lowpass", 1800, 90, 0.9); crackle(22, 0.9, 0.12, 200, 1100, 0.05); noise(0.5, 0.14, "bandpass", 600, 200, 1, 0.08); },
  herc_roar: () => { tone(82, 1.1, "sawtooth", 0.1, 58); tone(123, 1.0, "sawtooth", 0.06, 88, 0.03); noise(1.1, 0.22, "bandpass", 520, 300, 1.4); noise(0.9, 0.1, "lowpass", 300, 120, 1, 0.1); tone(41, 1.2, "sine", 0.26, 33); },
  herc_guard: () => { tone(220, 0.25, "square", 0.04, 140); noise(0.3, 0.16, "bandpass", 1200, 500, 1.6); tone(60, 0.4, "sine", 0.2, 45); },
  herc_counter: () => { tone(1800, 0.12, "square", 0.05, 600); noise(0.25, 0.3, "bandpass", 2600, 800, 2); tone(110, 0.3, "sine", 0.3, 50, 0.02); },
  herc_rage: () => { tone(36, 1.4, "sawtooth", 0.08, 54); noise(1.3, 0.2, "lowpass", 260, 1200, 0.8); crackle(26, 1.2, 0.08, 400, 1500, 0.15); tone(30, 1.4, "sine", 0.3, 40); },
  herc_nine: () => { tone(66, 0.7, "sawtooth", 0.1, 44); noise(0.8, 0.24, "bandpass", 300, 1800, 0.9); tone(33, 0.9, "sine", 0.32, 26); },
  herc_nine_fin: () => { tone(30, 2.0, "sine", 0.5, 18, 0.02); noise(2.2, 0.36, "lowpass", 2600, 60, 0.8); crackle(50, 2.0, 0.14, 180, 1200, 0.1); noise(1.4, 0.14, "bandpass", 900, 220, 1, 0.2); },
  // REVISI Berserker voice & SFX baru
  herc_mad: () => { beastRoar(1.5, 0.16, 92, 64); noise(0.5, 0.12, "lowpass", 600, 120, 1, 0.1); },
  herc_bellow: () => { beastRoar(0.5, 0.12, 110, 90); beastRoar(1.7, 0.18, 88, 58, 0.45); tone(32, 2.0, "sine", 0.3, 22, 0.4); },
  herc_war: () => { beastRoar(0.8, 0.15, 100, 74); noise(0.7, 0.18, "lowpass", 900, 140, 0.9, 0.25); },
  herc_ram: () => { tone(44, 1.0, "sine", 0.55, 22); noise(0.9, 0.42, "lowpass", 2200, 80, 0.9); crackle(30, 0.8, 0.14, 180, 1200, 0.02); noise(0.3, 0.2, "bandpass", 3000, 700, 1.4); tone(90, 0.4, "square", 0.08, 40); },
  herc_blink: () => { noise(0.16, 0.22, "bandpass", 3200, 700, 1.8); noise(0.12, 0.12, "highpass", 5000, 8000, 1, 0.02); tone(140, 0.12, "sine", 0.18, 60); },
  herc_revive: () => { tone(55, 1.8, "sine", 0.34, 110); tone(220, 1.6, "triangle", 0.06, 440, 0.2); noise(1.6, 0.18, "lowpass", 300, 2000, 0.8, 0.1); tone(330, 1.2, "sine", 0.05, 660, 0.5); },
  // REVISI Ultimate Enkidu: rantai kecil saling menganyam → badan rantai raksasa ditempa → ujung tombak menyatu
  // REVISI v40 Firman Shadow of Vanitas: tebasan bayangan, kedipan teleport, tusukan, benang slime, aura, barier raksasa, nuklir
  shadow_slash: () => { noise(0.2, 0.26, "bandpass", 2600, 600, 1.6); noise(0.16, 0.1, "lowpass", 900, 200, 1, 0.03); tone(150, 0.16, "sine", 0.12, 60); },
  shadow_heavy: () => { noise(0.32, 0.32, "bandpass", 1800, 300, 1.2); tone(70, 0.45, "sine", 0.34, 30); noise(0.22, 0.2, "lowpass", 1200, 180, 1, 0.04); crackle(6, 0.15, 0.06, 300, 900, 0.03); },
  shadow_blink: () => { noise(0.1, 0.22, "highpass", 4200, 9000, 1.4); tone(1400, 0.08, "sine", 0.05, 300); noise(0.14, 0.12, "bandpass", 900, 3000, 2, 0.04); },
  shadow_stab: () => { noise(0.12, 0.28, "bandpass", 3400, 900, 2.2); tone(210, 0.12, "sine", 0.16, 70, 0.02); noise(0.12, 0.12, "lowpass", 1100, 260, 1, 0.03); },
  /** REVISI v41: benang LASER biru memancar ke segala arah — desing laser tipis bertumpuk + dengung listrik */
  shadow_thread: () => {
    for (let i = 0; i < 7; i++) voice({ f: 1800 + i * 260, f2: 5200 + i * 300, dur: 0.38, type: "sine", vol: 0.035, ff: 9000, att: 0.005, rel: 0.3, delay: i * 0.035 });
    voice({ f: 3200, f2: 900, dur: 0.6, type: "sawtooth", vol: 0.03, filt: "bandpass", ff: 3000, ff2: 1500, q: 3, att: 0.01, rel: 0.45, delay: 0.05 });
    nz({ dur: 0.7, vol: 0.12, type: "highpass", f: 4200, f2: 7000, q: 0.8, att: 0.01, rel: 0.5, trem: 40, depth: 0.5 });
    voice({ f: 92, f2: 70, dur: 0.7, type: "sawtooth", vol: 0.08, ff: 500, drive: 2, att: 0.01, rel: 0.5 });
    zap(6, 0.4, 0.06);
  },
  shadow_pierce: () => { crackle(80, 0.35, 0.09, 1500, 5200); noise(0.4, 0.24, "bandpass", 2400, 700, 1.4); tone(80, 0.4, "sine", 0.24, 40, 0.02); noise(0.3, 0.14, "lowpass", 1300, 200, 1, 0.05); },
  shadow_sovereign: () => { tone(46, 1.4, "sawtooth", 0.07, 38); tone(92, 1.2, "sine", 0.1, 69, 0.05); noise(1.3, 0.16, "lowpass", 260, 900, 0.8); tone(740, 1.0, "sine", 0.03, 555, 0.2); },
  /** REVISI v63 — "I AM...": barier ±3,4 dtk MENGALIR MULUS (dulu terasa "nyendat-nyendat"): semua tremolo cepat,
   *  detak jantung beruntun, ping kristal acak & desis listrik putus-putus DIHAPUS. Kini satu gelombang suara yang
   *  terus membesar: dengung bumi + akor kristal berdetune (kilau dari ketukan detune, bukan potongan volume) +
   *  arus cahaya naik + paduan suara gelap 3 tingkat yang masuk perlahan; 0,8 dtk terakhir hisapan udara memuncak.
   *  Ekor 0,35 dtk MELEBUR ke DUAR (crossfade) → tidak ada jeda hening sepersekian detik sebelum ledakan.
   *  Mengikuti durasi kubah (const D = FIRMAN_SHADOW.ult.dome). */
  shadow_barrier: () => {
    const D = FIRMAN_SHADOW.ult.dome, k = D / 3, X = 0.35;
    // dengung bumi & tekanan udara — naik pelan, napas lambat sangat halus (0,5 Hz, kedalaman kecil)
    voice({ f: 31, f2: 47, dur: D + X, type: "sawtooth", vol: 0.16, ff: 160, ff2: 1000, drive: 2.5, att: 1.0, rel: X + 0.1, trem: 0.5, trem2: 0.9, depth: 0.1 });
    voice({ f: 39, f2: 55, dur: D + X, type: "sine", vol: 0.28, att: 0.9, rel: X + 0.1 });
    voice({ f: 62, f2: 92, dur: D + X, type: "triangle", vol: 0.06, ff: 700, att: 1.1, rel: X + 0.1 });
    // dinding kristal: akor kaca berpasangan (detune ±6 sen) → berkilau lembut tanpa terputus
    [523, 659, 784, 988, 1175].forEach((f, i) => {
      voice({ f, f2: f * 1.26, dur: D + X - 0.05, type: "triangle", vol: 0.016, ff: 6500, att: 1.0 + i * 0.15, rel: X + 0.15, det: -6 });
      voice({ f, f2: f * 1.26, dur: D + X - 0.05, type: "sine", vol: 0.012, att: 1.1 + i * 0.15, rel: X + 0.15, det: 7 });
    });
    voice({ f: 3136, f2: 3520, dur: D + X - 0.4, type: "sine", vol: 0.012, att: 1.6, rel: X + 0.2, delay: 0.4, det: 4 });
    voice({ f: 3136, f2: 3520, dur: D + X - 0.4, type: "sine", vol: 0.012, att: 1.6, rel: X + 0.2, delay: 0.4, det: -4 });
    // arus cahaya merambat dari lantai ke puncak (desau naik kontinu)
    nz({ dur: D + X - 0.2, vol: 0.11, type: "bandpass", f: 500, f2: 2600, q: 1.6, att: 1.2, rel: X + 0.2, delay: 0.2 });
    nz({ dur: D + X - 0.6, vol: 0.05, type: "highpass", f: 3500, f2: 8000, q: 0.7, att: 1.4, rel: X + 0.2, delay: 0.6 });
    // paduan suara gelap memanjat 3 tingkat (masuk perlahan, saling menyambung)
    [[147, 0.0], [175, 0.9 * k], [208, 1.8 * k]].forEach(([f, d]) => {
      [1, 1.5, 2].forEach((m, j) => voice({ f: f! * m, f2: f! * m * 1.06, dur: D + X - d!, type: "sawtooth", vol: 0.024 - j * 0.005, filt: "bandpass", ff: 800 + j * 400, q: 2.0, att: 0.9, rel: X + 0.15, det: j % 2 ? 7 : -7, delay: d! }));
    });
    // MEMUNCAK: hisapan udara & lengkingan naik yang memuncak di D lalu melebur ke DUAR
    voice({ f: 140, f2: 2200, dur: 0.8 + X, type: "sawtooth", vol: 0.08, ff: 600, ff2: 7000, drive: 1.6, att: 0.8, rel: X, delay: D - 0.8 });
    voice({ f: 55, f2: 240, dur: 0.8 + X, type: "sine", vol: 0.3, att: 0.8, rel: X, delay: D - 0.8 });
    nz({ dur: 1.2 + X, vol: 0.42, type: "lowpass", f: 180, f2: 10000, q: 1.0, att: 1.15, rel: X, delay: D - 1.2 });
  },
  /** REVISI v66: diawali "DOOMM" dalam lalu menyambung halus ke dengung turbin (lihat di bawah).
   *  REVISI v65 — "...ATOMIC" ala cuplikan I AM ATOMIC (Cid Kagenou): LEMBUT & TERUSAN seperti mesin jet Boeing
   *  "sssngiiiinggggsssss" — desis udara naik → dengung turbin melengking halus yang naik pelan & menyala kontinu
   *  selama kolom bertahan → desis panjang memudar saat kolom mengecil. DIHAPUS (penyebab bunyi "terompet keras"):
   *  hantaman square/gergaji terdistorsi, akor nada 1046/1568/2093 berlapis, gemuruh petir, kerikil & denting kristal. */
  shadow_nuke: () => {
    const B = FIRMAN_SHADOW.ult.blast + FIRMAN_SHADOW.ult.tail, H = Math.min(2.8, B * 0.55), END = B + 1.8;
    // REVISI v66 — "DOOMM" DI AWAL: satu dentuman dalam & bulat (sub sinus + badan rendah + udara terdorong), TANPA
    //  distorsi/retakan. Ekornya meluruh pelan ±1,6 dtk sementara "sreeengg" turbin & desis naik DI BAWAHNYA
    //  (crossfade) → doom menyambung halus ke sreeengg, tidak ada jeda maupun lonjakan.
    voice({ f: 62, f2: 28, dur: 2.4, type: "sine", vol: 0.62, att: 0.01, rel: 2.2 });
    voice({ f: 124, f2: 50, dur: 1.1, type: "triangle", vol: 0.2, ff: 460, ff2: 160, att: 0.008, rel: 1.0 });
    nz({ dur: 1.7, vol: 0.4, type: "lowpass", f: 620, f2: 70, q: 0.7, att: 0.012, rel: 1.5 });
    // jembatan doom → sreeengg: udara yang terdorong dentuman berubah jadi desau yang makin tinggi
    nz({ dur: 1.6, vol: 0.14, type: "bandpass", f: 260, f2: 1500, q: 0.6, att: 0.55, rel: 0.9, delay: 0.12 });
    // "sss" — udara tersedot naik (swell lembut, tanpa retakan) — kini muncul dari ekor doom
    nz({ dur: 1.8, vol: 0.2, type: "bandpass", f: 1400, f2: 5200, q: 0.6, att: 0.6, rel: 1.1, delay: 0.3 });
    // badan ledakan lembut: gemuruh udara rendah yang panjang (tanpa distorsi) — sub-nya kini bagian dari doom
    nz({ dur: 4.0, vol: 0.26, type: "lowpass", f: 900, f2: 90, q: 0.6, att: 0.4, rel: 3.2, delay: 0.15 });
    // "SREEEENGGGG" → "ngiiiinggg": dengung TURBIN — sinus murni (pasangan detune lembut) naik pelan & kontinu sepanjang ledakan
    //  (masuk sedikit lebih lambat & lebih landai agar tumbuh dari ekor doom)
    [[1180, 2650, 0.034], [1770, 3980, 0.016], [590, 1325, 0.026]].forEach(([f, f2, v]) => {
      voice({ f: f!, f2: f2!, dur: B + 0.4, type: "sine", vol: v!, att: 1.1, rel: 1.6, det: 6, delay: 0.4 });
      voice({ f: f!, f2: f2!, dur: B + 0.4, type: "sine", vol: v!, att: 1.1, rel: 1.6, det: -6, delay: 0.4 });
    });
    // desau mesin jet (noise lebar, halus, terus menerus) — "sshhhh" di bawah dengung
    nz({ dur: B + 0.6, vol: 0.16, type: "bandpass", f: 700, f2: 1500, q: 0.6, att: 0.9, rel: 1.8, delay: 0.3 });
    nz({ dur: B + 0.6, vol: 0.07, type: "highpass", f: 3800, f2: 6500, q: 0.6, att: 1.1, rel: 1.8, delay: 0.4 });
    voice({ f: 74, f2: 66, dur: B + 0.4, type: "triangle", vol: 0.1, ff: 420, att: 1.0, rel: B - H + 0.4, delay: 0.4 });
    // "sssss" — saat kolom mengecil: desis udara panjang & dengung tipis memudar halus sampai kamera kembali
    nz({ dur: END - H + 0.4, vol: 0.12, type: "highpass", f: 2600, f2: 7200, q: 0.6, att: (B - H) * 0.7, rel: END - B + 0.6, delay: H });
    voice({ f: 2650, f2: 3000, dur: END - B + 0.6, type: "sine", vol: 0.016, att: 0.4, rel: END - B, delay: B - 0.4, det: 5 });
    voice({ f: 2650, f2: 3000, dur: END - B + 0.6, type: "sine", vol: 0.016, att: 0.4, rel: END - B, delay: B - 0.4, det: -5 });
  },
  /** REVISI v41 — C Abyssal Bloodthorn: genangan slime hitam menggelegak di tanah */
  shadow_spike_pool: () => {
    for (let i = 0; i < 10; i++) { const d = Math.random() * 0.45, f = 140 + Math.random() * 260; tone(f, 0.07, "sine", 0.08, f * 2.4, d); }
    nz({ dur: 0.55, vol: 0.24, type: "lowpass", f: 90, f2: 420, q: 1.2, att: 0.35, rel: 0.1 });
    voice({ f: 40, f2: 58, dur: 0.55, type: "sawtooth", vol: 0.12, ff: 260, ff2: 700, drive: 3, att: 0.3, rel: 0.1 });
    crackle(10, 0.45, 0.06, 200, 700);
  },
  /** duri menusuk tinggi: hantaman tanah + puluhan "SHNK" tajam + cipratan basah */
  shadow_spike: () => {
    noise(0.1, 0.45, "highpass", 1400, 6000, 0.8);
    voice({ f: 62, f2: 26, dur: 1.2, type: "sine", vol: 0.6, ff: 400, att: 0.003, rel: 1.0 });
    voice({ f: 90, f2: 40, dur: 0.6, type: "sawtooth", vol: 0.16, ff: 1200, ff2: 150, drive: 5, att: 0.004, rel: 0.5 });
    for (let i = 0; i < 12; i++) { const d = Math.random() * 0.22, f = 1800 + Math.random() * 2600; noise(0.09, 0.16, "bandpass", f, f * 0.5, 2.5, d); }
    for (let i = 0; i < 6; i++) noise(0.18, 0.14, "lowpass", 1400, 300, 1.4, 0.05 + Math.random() * 0.4);
    nz({ dur: 1.1, vol: 0.26, type: "lowpass", f: 1400, f2: 80, q: 0.8, att: 0.005, rel: 0.9 });
  },
  shadow_spike2: () => {
    voice({ f: 70, f2: 34, dur: 0.8, type: "sine", vol: 0.4, ff: 400, att: 0.003, rel: 0.6 });
    for (let i = 0; i < 8; i++) { const d = Math.random() * 0.18, f = 1500 + Math.random() * 2200; noise(0.08, 0.12, "bandpass", f, f * 0.5, 2.5, d); }
    for (let i = 0; i < 4; i++) noise(0.15, 0.1, "lowpass", 1200, 300, 1.4, 0.04 + Math.random() * 0.3);
  },
  enk_weave: () => { crackle(40, 1.4, 0.1, 1800, 5200); noise(1.4, 0.1, "highpass", 4200, 6400, 1, 0.1); tone(660, 1.2, "sine", 0.04, 990, 0.2); },
  enk_forge: () => { tone(88, 1.4, "sawtooth", 0.06, 132); noise(1.3, 0.16, "bandpass", 700, 1800, 1, 0.05); tone(440, 1.2, "sine", 0.06, 880, 0.2); crackle(20, 1.1, 0.08, 1200, 3600, 0.2); },
  enk_tip: () => { tone(1320, 0.9, "sine", 0.06, 1760); tone(990, 1.0, "triangle", 0.05, 1320, 0.1); noise(0.9, 0.12, "highpass", 5000, 8000, 1, 0.1); tone(66, 0.9, "sine", 0.3, 44, 0.2); },
  firman_sword: () => { noise(0.18, 0.2, "bandpass", 2600, 1200, 1.4); noise(0.2, 0.1, "bandpass", 1100, 2600, 2, 0.05); tone(1500, 0.08, "triangle", 0.03, 900); },
  firman_sword_heavy: () => { noise(0.3, 0.26, "bandpass", 2200, 700, 1.2); tone(80, 0.5, "sine", 0.35, 40, 0.04); noise(0.5, 0.18, "bandpass", 700, 2200, 0.9, 0.06); },
  firman_jet: () => { tone(1760, 0.45, "sine", 0.03, 3520); noise(2.2, 0.16, "highpass", 5200, 7400, 0.8, 0.45); noise(2.0, 0.12, "bandpass", 1800, 3200, 1.5, 0.45); tone(62, 1.8, "sine", 0.22, 48, 0.45); },
  firman_pierce: () => { tone(3000, 0.1, "square", 0.03, 1200); noise(0.4, 0.28, "bandpass", 1500, 500, 1.5); tone(70, 0.6, "sine", 0.4, 30); },
  ali_slash: () => { noise(0.24, 0.26, "bandpass", 900, 2800, 1.4); tone(200, 0.2, "triangle", 0.1, 90); tone(1400, 0.12, "sine", 0.03, 2000); },
  ali_heavy: () => { tone(75, 0.7, "sine", 0.45, 32); noise(0.5, 0.3, "lowpass", 800, 90, 1); noise(0.6, 0.12, "bandpass", 2400, 600, 1.2, 0.08); },
  ali_shield: () => { noise(0.9, 0.24, "bandpass", 600, 2400, 0.8); noise(0.7, 0.12, "highpass", 3000, 5000, 1, 0.1); tone(98, 0.8, "triangle", 0.15, 82); },
  ali_roar: () => { [147, 220].forEach((f, i) => tone(f, 1.2, "sawtooth", 0.09 / (i + 1), f * 1.02)); tone(73, 1.1, "sine", 0.3, 55); [0, 0.18, 0.36].forEach((d) => tone(80, 0.3, "sine", 0.3, 45, d)); noise(0.8, 0.14, "bandpass", 900, 400, 2); },
  // ODA — Tanegashima bermesiu BERAT (bass menggelegar) & Iai dimensi
  oda_volley: () => { for (let i = 0; i < 4; i++) { tone(90, 0.35, "sine", 0.32, 38, i * 0.07); noise(0.09, 0.2, "lowpass", 2400, 400, 1, i * 0.07); } noise(1.0, 0.1, "lowpass", 600, 150, 1, 0.3); },
  oda_blast: () => { tone(60, 0.9, "sine", 0.55, 26); tone(120, 0.4, "triangle", 0.2, 45); noise(0.16, 0.38, "lowpass", 3200, 500, 1); noise(0.9, 0.16, "lowpass", 700, 100, 1, 0.08); },
  oda_iai: () => { tone(2200, 0.06, "triangle", 0.06, 1800); noise(0.12, 0.3, "bandpass", 3000, 900, 1.2, 0.08); tone(110, 0.5, "sine", 0.3, 40, 0.1); noise(0.6, 0.16, "bandpass", 500, 200, 3, 0.18); },
  oda_rift: () => { tone(70, 0.6, "sine", 0.35, 30); noise(0.4, 0.22, "lowpass", 900, 120, 1); tone(233, 0.5, "sawtooth", 0.04, 110); },
  honnoji: () => { tone(49, 3.0, "sawtooth", 0.08, 41); tone(41, 3.0, "sine", 0.35, 33); [0, 0.5, 1.0, 1.5].forEach((d) => tone(65, 0.5, "sine", 0.32, 40, d)); noise(2.8, 0.14, "lowpass", 500, 90, 1); tone(311, 2.4, "sine", 0.04, 294, 0.3); },
};

// ================================================================
// REVISI ANTI KRESEK v11: SFX DI-RENDER SEKALI KE BUFFER.
// Dulu tiap bunyi membangun 3–30 oscillator/filter/gain langsung di audio thread. Saat pertarungan ramai
// (arena Oda: tembakan, api, taiko beruntun) audio thread kehabisan waktu → buffer kosong → bunyi "kresek".
// Sekarang tiap SFX di-render SEKALI (OfflineAudioContext, 2 variasi) lalu diputar sebagai 1 node sampel saja.
// Pemutaran langsung hanya dipakai sampai render-nya selesai (beberapa ms, sekali per bunyi).
// ================================================================
const PRIORITY_SFX = new Set(["shadow_barrier", "shadow_nuke", "shadow_spike"]);
/** REVISI v90: semua bunyi Ea / Enuma Elish — 1 variasi, kecepatan tetap 1,0 (tidak bergeser dari momen visual)
 *  & tidak pernah dibuang batas suara. */
const isEaSfx = (n: string) => n === "gil_q" || n.startsWith("ea_");
/** REVISI v63: selama bunyi ulti Shadow (barier → DUAR) diputar, render SFX lain di latar DITUNDA → CPU audio HP
 *  tidak berebut dengan pemutaran ulti (salah satu sumber suara barier "nyendat"). */
let ultQuietUntil = 0;
const ultQuiet = () => !!ctx && ctx.currentTime < ultQuietUntil;
const sfxCache = new Map<string, AudioBuffer[]>();
const sfxBusy = new Set<string>();
let sfxBus: GainNode | null = null;
const eaLanes = new Map<string, { source: AudioBufferSourceNode | null; gain: GainNode }>();
function fadeEaLane(lane: string, now: number) {
  const previous = eaLanes.get(lane);
  if (!previous) return;
  previous.gain.gain.cancelScheduledValues(now);
  previous.gain.gain.setTargetAtTime(0, now, 0.012);
  previous.source?.stop(now + 0.06);
}
/** Dev checks can measure the actual rendered samples, without requiring speakers. */
export function getAudioDiagnostics() {
  return [...sfxCache].filter(([name]) => isEaSfx(name)).map(([name, buffers]) => {
    const buffer = buffers[0]!;
    let peak = 0, sum = 0;
    const samples = buffer.getChannelData(0);
    for (const sample of samples) { peak = Math.max(peak, Math.abs(sample)); sum += sample * sample; }
    return { name, duration: buffer.duration, peak, rms: Math.sqrt(sum / samples.length) };
  });
}
function sfxLen(name: string) { return Math.max(0.5, (SOUND_LEN[name] ?? 0.55) + 0.25); }
function renderSfx(name: string): void {
  if (!ctx || sfxCache.has(name) || sfxBusy.has(name)) return;
  if (!PRIORITY_SFX.has(name) && ultQuiet()) return;
  const fn = SOUNDS[name]; if (!fn) return;
  const W = window as unknown as { OfflineAudioContext?: typeof OfflineAudioContext; webkitOfflineAudioContext?: typeof OfflineAudioContext };
  const Off = W.OfflineAudioContext ?? W.webkitOfflineAudioContext;
  if (!Off) return;
  sfxBusy.add(name);
  const sr = ctx.sampleRate, len = Math.ceil(sfxLen(name) * sr);
  const jobs: Promise<AudioBuffer | null>[] = [];
  // REVISI v53: bunyi panjang ulti cukup 1 variasi (render 2× lebih cepat)
  const nVar = PRIORITY_SFX.has(name) || isEaSfx(name) ? 1 : 2;
  for (let v = 0; v < nVar; v++) {
    let off: OfflineAudioContext;
    try { off = new Off(1, len, sr); } catch { break; }
    // tukar konteks global SECARA SINKRON (fungsi SOUNDS sinkron) → tidak ada balapan dengan bunyi lain
    const pc: AudioContext | null = ctx, pm: GainNode | null = master;
    try {
      const g = off.createGain(); g.gain.value = 1; g.connect(off.destination);
      ctx = off as unknown as AudioContext; master = g; fn();
    } catch { /* lewati */ } finally { ctx = pc; master = pm; }
    jobs.push(off.startRendering().then((b) => {
      if (isEaSfx(name)) {
        finishEaSamples(b.getChannelData(0), sr, eaAudioDuration(name));
        return b;
      }
      // ekor 25 ms dipudarkan → tidak ada "klik" di ujung sampel
      const d = b.getChannelData(0), n = Math.min(d.length, Math.floor(sr * 0.025));
      for (let k = 0; k < n; k++) d[d.length - 1 - k]! *= k / n;
      return b;
    }).catch(() => null));
  }
  void Promise.all(jobs).then((bs) => {
    const ok = bs.filter((b): b is AudioBuffer => !!b);
    if (ok.length) sfxCache.set(name, ok);
    sfxBusy.delete(name);
  });
}
/** REVISI v53: siapkan (render ke buffer) bunyi tertentu SEKARANG — dipanggil saat Shadow mulai bertarung supaya
 *  barier & DUAR ulti tidak pernah disintesis langsung di tengah ulti (sumber suara tersendat & frame "ceket"). */
export function prepareSfx(names: string[]) {
  for (const n of names) renderSfx(n);
}
/** Render semua SFX pelan-pelan di latar (1 bunyi / 120 ms) supaya tidak ada lonjakan CPU. */
function prewarmSfx() {
  // REVISI v53: bunyi ulti Shadow dirender PALING AWAL
  const eaNames = Object.keys(SOUNDS).filter((n) => isEaSfx(n));
  const names = [...PRIORITY_SFX, ...eaNames, ...Object.keys(SOUNDS).filter((n) => !PRIORITY_SFX.has(n) && !isEaSfx(n))];
  let k = 0;
  // REVISI ANTI KRESEK v12: tunda pra-render SFX selama musik sedang di-render (CPU audio tidak dipakai dua proses berat
  //  sekaligus saat masuk arena), dan jarak antar-render 200 ms.
  const tick = () => { if (k >= names.length) return; if (rendering.size > 0 || ultQuiet()) { setTimeout(tick, 400); return; } renderSfx(names[k++]!); setTimeout(tick, 200); };
  setTimeout(tick, 800);
}
export function play(name: string) {
  if (!ctx || ctx.state !== "running" || !master) return;
  const now = ctx.currentTime;
  if (now - (last[name] ?? -1) < 0.06) return;
  // maksimal 6 SFX baru per frame layar (~16 ms) & batas suara aktif → audio thread tidak kewalahan
  const fr = Math.floor(performance.now() / 16);
  if (fr !== sfxFrameT) { sfxFrameT = fr; sfxFrame = 0; }
  const bufs = sfxCache.get(name);
  // REVISI v42: DOOOM disiapkan (di-render ke buffer) saat barier mulai → 3 dtk kemudian ledakan berbunyi TEPAT waktu, utuh
  if (name === "shadow_barrier") renderSfx("shadow_nuke");
  if (name === "shadow_barrier" || name === "shadow_nuke") ultQuietUntil = Math.max(ultQuietUntil, now + (SOUND_LEN[name] ?? 4));
  // sampel jauh lebih ringan dari synth langsung → boleh lebih banyak suara bersamaan
  // REVISI v41: bunyi PUNCAK (barier & DOOOM ulti Firman, duri) tidak boleh terbuang oleh batas suara
  if (!PRIORITY_SFX.has(name) && !isEaSfx(name) && (sfxFrame >= 6 || liveVoices >= (bufs ? MAX_VOICES + 10 : MAX_VOICES))) return;
  sfxFrame++;
  last[name] = now;
  liveVoices++;
  setTimeout(() => { liveVoices = Math.max(0, liveVoices - 1); }, (SOUND_LEN[name] ?? 0.45) * 1000);
  if (bufs) {
    if (!sfxBus) { sfxBus = ctx.createGain(); sfxBus.gain.value = 1; sfxBus.connect(master); }
    const src = ctx.createBufferSource();
    src.buffer = bufs[Math.floor(Math.random() * bufs.length)]!;
    src.playbackRate.value = PRIORITY_SFX.has(name) || isEaSfx(name) ? 1 : 0.97 + Math.random() * 0.06;   // variasi kecil supaya tidak monoton
    const lane = eaAudioLane(name);
    if (lane) {
      fadeEaLane(lane, now);
      const gain = ctx.createGain();
      src.connect(gain).connect(sfxBus);
      const current = { source: src, gain };
      eaLanes.set(lane, current);
      src.onended = () => {
        src.disconnect(); gain.disconnect();
        if (eaLanes.get(lane) === current) eaLanes.delete(lane);
      };
    } else {
      src.connect(sfxBus);
      src.onended = () => src.disconnect();
    }
    src.start(now + 0.005);
    return;
  }
  if (isEaSfx(name)) {
    // The first use must also be phase-bounded while its cached sample is being rendered.
    const gain = ctx.createGain(), previousBus = bus;
    gain.gain.value = 0.45;
    gain.connect(master);
    const duration = eaAudioDuration(name), lane = eaAudioLane(name);
    if (duration !== null) {
      gain.gain.setValueAtTime(0.45, now + duration);
      gain.gain.linearRampToValueAtTime(0, now + duration + 0.12);
    }
    const current = { source: null, gain };
    if (lane) { fadeEaLane(lane, now); eaLanes.set(lane, current); }
    bus = gain;
    try { SOUNDS[name]?.(); } finally { bus = previousBus; }
    setTimeout(() => {
      gain.disconnect();
      if (lane && eaLanes.get(lane) === current) eaLanes.delete(lane);
    }, sfxLen(name) * 1000);
  } else SOUNDS[name]?.();
  renderSfx(name);
}

const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

// ================================================================
// REVISI v7: MUSIK PROSEDURAL BERSTRUKTUR (0 KB)
// 5 tema chapter + 5 tema World Boss KHUSUS (melodi, akor, bass, ostinato & perkusi sendiri — bukan ambien + drum).
// Semua nada di rentang yang terdengar di speaker HP (bass ≥ ~80 Hz + harmonik), volume musik di bawah efek suara.
// ================================================================
/** REVISI v9: instrumen khas Nusantara (gamelan saron, bonang, suling) & Jepang (koto, shakuhachi). */
/** REVISI LOBBY: + harpa Celtic, tin whistle, santur Persia & ney (seruling buluh Timur Tengah). */
type Inst = "pad" | "choir" | "bell" | "pluck" | "oud" | "lead" | "erhu" | "brass" | "flute" | "gamelan" | "bonang" | "suling" | "koto" | "shaku" | "suona" | "guzheng" | "lyre" | "strings" | "harp" | "whistle" | "santur" | "ney" | "qanun" | "neyS" | "voc" | "kaman" | "oudT" | "oudS";
interface Theme {
  bpm: number;
  /** Akor per birama: nada pertama = akar (dimainkan bass), sisanya untuk pad & ostinato. */
  chords: number[][];
  /** Bass 8 langkah: "0"-"3" = indeks nada akor, "." = diam. */
  bass: string;
  bassType: OscillatorType;
  bassVol: number;
  /** Melodi per birama: 8 token (nama nada, "." = tahan, "-" = diam). */
  melody: string[];
  lead: Inst;
  leadVol: number;
  /** Ostinato 8 langkah (indeks nada akor, "-" = diam), dimainkan 1 oktaf di atas nada akor. */
  arp?: string;
  arpInst?: Inst;
  arpVol?: number;
  pad: Inst;
  padVol: number;
  /** Perkusi 8 langkah: x = pukul, X = aksen, . = diam. d: D = doum, T = tek (darbuka). */
  drums: { k?: string; s?: string; h?: string; t?: string; d?: string; timp?: string; db?: string; rq?: string; df?: string };
  /** Isian perkusi di birama terakhir tiap 4 birama. */
  fill?: { k?: string; s?: string; t?: string; d?: string; timp?: string; db?: string; rq?: string; df?: string };
  /** REVISI v21: darbuka LEMBUT (sufi) — doum hangat & tek redup, tidak menusuk telinga. */
  soft?: boolean;
  /** REVISI v21: besar gema ruang di lobby (default 0.24). */
  wet?: number;
  /** Gong di awal birama tiap N birama. */
  gongEvery?: number;
}
const NOTE: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function noteMidi(tok: string) {
  // REVISI v20: "q" = setengah-mol (¼ nada turun) untuk maqam Arab asli (bayati, saba, rast) — mis. "Eq5"
  const m = /^([A-G])(#|b|q)?(\d)$/.exec(tok);
  if (!m) return -1;
  return 12 * (Number(m[3]) + 1) + NOTE[m[1]!]! + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : m[2] === "q" ? -0.5 : 0);
}
/** Ubah satu birama melodi menjadi daftar [langkah, nada, panjang]. */
function parseBar(bar: string): [number, number, number][] {
  const toks = bar.trim().split(/\s+/);
  const out: [number, number, number][] = [];
  toks.forEach((tk, i) => {
    if (tk === ".") { if (out.length) out[out.length - 1]![2]++; return; }
    if (tk === "-") return;
    const n = noteMidi(tk);
    if (n >= 0) out.push([i, n, 1]);
  });
  return out;
}

// ---------------------------------------------------------------- tema chapter
const Dm = [50, 62, 65, 69], Bb = [46, 62, 65, 70], F_ = [53, 60, 65, 69], C_ = [48, 60, 64, 67], Gm = [43, 62, 67, 70], A_ = [45, 61, 64, 69];
const Em = [52, 64, 67, 71], Fm7 = [53, 65, 69, 72], Dmaj = [50, 62, 66, 69], Cmaj = [48, 64, 67, 72], Bmaj = [47, 63, 66, 71];
const Am = [45, 60, 64, 69], Fq = [41, 60, 65, 69], Gq = [43, 62, 67, 71], Emq = [40, 59, 64, 67];
const Dh = [50, 62, 66, 69], Ebh = [51, 63, 67, 70], Cmh = [48, 60, 63, 67], Bbh = [46, 62, 65, 70];
const Cmu = [48, 60, 63, 67], Abu = [44, 60, 63, 68], Ebu = [51, 63, 67, 70], Bbu = [46, 62, 65, 70], Fmu = [41, 60, 65, 68], Gu = [43, 62, 67, 71];
// REVISI v9: laras pelog (pendekatan E-F-G-B-C) untuk Nusantara & tangga nada "in" (D-Eb-G-A-Bb) untuk Jepang
const Np1 = [52, 64, 67, 71], Np2 = [48, 64, 67, 72], Np3 = [45, 60, 64, 69], Np4 = [53, 65, 69, 72];
const Jd = [50, 62, 65, 69], Jbb = [46, 62, 65, 70], Jg = [43, 62, 67, 70], Ja = [45, 60, 64, 69], Jeb = [51, 63, 67, 70];
// REVISI: Qin megah (D pentatonik istana) & Uruk kuno (C frigia-dominan)
const Qd = [50, 62, 66, 69], Qb = [47, 59, 62, 66], Qg = [43, 59, 62, 67], Qa = [45, 57, 64, 69];
const Uc = [48, 60, 64, 67], Udb = [49, 61, 65, 68], Ubbm = [46, 61, 65, 70], Ufm = [41, 60, 65, 68];

const CHAPTER_THEMES: Theme[] = [
  // I · Hutan Salju Abadi — D minor tenang, lonceng kristal & petikan harpa
  {
    bpm: 80, chords: [Dm, Bb, F_, C_, Dm, Bb, Gm, A_], bass: "0...0...", bassType: "triangle", bassVol: 0.07,
    melody: ["A5 . . . F5 . D5 .", "F5 . . . D5 . Bb4 .", "C6 . A5 . F5 . . .", "E5 . . . G5 . . .",
             "D6 . . C6 A5 . . .", "Bb5 . . A5 F5 . . .", "A5 . G5 . F5 . E5 .", "E5 . . . - . . ."],
    lead: "bell", leadVol: 0.05, arp: "0-1-2-1-", arpInst: "pluck", arpVol: 0.025, pad: "pad", padVol: 0.018,
    drums: { h: "..x...x." },
  },
  // II · Kaldera Gunung Api — E frigia, genderang taiko & brass rendah
  {
    bpm: 96, chords: [Em, Fm7, Em, Dmaj, Cmaj, Dmaj, Bmaj, Bmaj], bass: "0..0.0..", bassType: "sawtooth", bassVol: 0.06,
    melody: ["E4 . . G4 F4 . E4 .", "F4 . A4 . G4 F4 E4 .", "B4 . . A4 G4 . F4 .", "E4 . . . D4 . F#4 .",
             "E5 . . D5 C5 . B4 .", "C5 . . B4 A4 . G4 .", "F#4 . G4 . A4 . B4 .", "B4 . . . - . . ."],
    lead: "brass", leadVol: 0.05, pad: "choir", padVol: 0.016,
    drums: { t: "X..x.x..", k: "x...x...", h: "x.x.x.x." }, fill: { t: "X.x.xxxx" },
  },
  // III · Kekaisaran Qin — pentatonik, erhu & guzheng, gong perunggu
  {
    bpm: 88, chords: [Am, Fq, Gq, Emq, Am, Fq, Gq, Am], bass: "0...0.1.", bassType: "triangle", bassVol: 0.07,
    melody: ["E5 . . . D5 C5 A4 .", "C5 . . D5 . . . .", "D5 . E5 . G5 . E5 D5", "E5 . . . . . - .",
             "A5 . G5 . E5 . D5 .", "C5 . D5 . E5 . . .", "G4 . A4 . C5 . D5 C5", "A4 . . . . . - ."],
    lead: "erhu", leadVol: 0.05, arp: "0-2-1-3-", arpInst: "guzheng", arpVol: 0.034, pad: "pad", padVol: 0.014,
    drums: { t: "X.......", h: "..x...x." }, gongEvery: 4,
  },
  // IV · Kekaisaran Persia — skala hijaz, seruling ney, oud & darbuka
  {
    bpm: 100, chords: [Dh, Ebh, Dh, Cmh, Dh, Ebh, Cmh, Dh], bass: "0..0..0.", bassType: "triangle", bassVol: 0.07,
    melody: ["D5 . Eb5 . F#5 . G5 .", "A5 . . G5 F#5 . Eb5 .", "D5 . . C5 Bb4 . A4 .", "D5 . . . - . . .",
             "A5 . Bb5 . A5 G5 F#5 .", "G5 . F#5 . Eb5 . D5 .", "C5 . Bb4 . A4 . Bb4 .", "A4 . . . - . . ."],
    lead: "flute", leadVol: 0.05, arp: "0-1-2-1-", arpInst: "oud", arpVol: 0.035, pad: "pad", padVol: 0.012,
    drums: { d: "D..T.TD." }, fill: { d: "D.TTD.TT" },
  },
  // V · Malam Uruk — kord sakral C minor, korus & lonceng
  {
    bpm: 72, chords: [Cmu, Abu, Ebu, Bbu, Cmu, Fmu, Abu, Gu], bass: "0.......", bassType: "triangle", bassVol: 0.07,
    melody: ["G5 . . . . . Eb5 .", "C5 . . . . . . .", "Bb4 . . . Eb5 . . .", "D5 . . . . . - .",
             "G5 . . . Ab5 . G5 .", "F5 . . . C5 . . .", "Eb5 . . . C5 . Ab4 .", "B4 . . . D5 . . ."],
    lead: "flute", leadVol: 0.045, arp: "0---2---", arpInst: "bell", arpVol: 0.03, pad: "choir", padVol: 0.02,
    drums: { timp: "x......." },
  },
  // VI · Nusantara (Lantai 21-30) — laras pelog: suling bambu, saron & bonang bersahutan (kotekan), kendang & gong ageng
  {
    bpm: 84, chords: [Np1, Np2, Np3, Np1, Np4, Np2, Np3, Np1], bass: "0...0.1.", bassType: "triangle", bassVol: 0.065,
    melody: ["E5 . G5 . F5 E5 . .", "C5 . B4 . G4 . . .", "E5 F5 G5 . B5 . G5 .", "F5 . E5 . - . . .",
             "B5 . C6 . B5 G5 . .", "F5 . G5 . E5 . . .", "C5 . E5 . F5 . G5 F5", "E5 . . . - . . ."],
    lead: "suling", leadVol: 0.05, arp: "01210121", arpInst: "bonang", arpVol: 0.028, pad: "pad", padVol: 0.011,
    drums: { d: "D..TD.T." }, fill: { d: "D.TTD.TT" }, gongEvery: 4,
  },
  // VII · Jepang (Lantai 31-40) — REVISI: KOTO memimpin melodi (tangga nada "in", nuansa Sakura Sakura) dengan petikan
  //  koto lembut sebagai iringan, sentuhan shakuhachi tipis di pad, taiko pelan di pesisir sakura
  {
    bpm: 70, chords: [Jd, Jbb, Jg, Ja, Jd, Jeb, Jg, Jd], bass: "0...0...", bassType: "triangle", bassVol: 0.055,
    melody: ["A4 . A4 . Bb4 . . .", "A4 . A4 . Bb4 . . .", "A4 Bb4 D5 Bb4 A4 . G4 .", "D4 . Eb4 . D4 . . .",
             "D5 . Eb5 . G5 . A5 .", "Bb5 A5 G5 . Eb5 . D5 .", "Bb4 . A4 . G4 A4 Bb4 .", "D5 . . . - . . ."],
    lead: "koto", leadVol: 0.075, arp: "0-2-1-3-", arpInst: "koto", arpVol: 0.026, pad: "pad", padVol: 0.011,
    drums: { t: "X.......", h: "....x..." },
  },
];

// ---------------------------------------------------------------- tema World Boss (masing-masing punya identitas)
const BOSS_THEMES: Theme[] = [
  // Lantai 10 · Cerberus Glasial — D minor mencekam, ostinato lonceng es & korus
  {
    bpm: 126, chords: [Dm, Bb, Gm, A_, Dm, Bb, Gm, A_], bass: "00.00.0.", bassType: "sawtooth", bassVol: 0.06,
    melody: ["D5 . . . A4 . D5 E5", "F5 . . . E5 . D5 .", "G5 . . . F5 . E5 D5", "C#5 . . . E5 . A4 .",
             "A5 . . . G5 . F5 E5", "F5 . . . D5 . Bb4 .", "G5 . F5 . E5 . D5 .", "E5 . . . C#5 . . ."],
    lead: "brass", leadVol: 0.055, arp: "01213121", arpInst: "bell", arpVol: 0.022, pad: "choir", padVol: 0.02,
    drums: { k: "x..x..x.", s: "....x...", h: "x.x.x.x." }, fill: { s: "....x.xx", t: "..x.x.xx" },
  },
  // Lantai 20 · Agni Penjaga Kaldera — E frigia, taiko perang & riff brass berat
  {
    bpm: 132, chords: [Em, Fm7, Em, Dmaj, Cmaj, Dmaj, Bmaj, Bmaj], bass: "0.00.00.", bassType: "sawtooth", bassVol: 0.065,
    melody: ["E4 . E4 F4 G4 . F4 E4", "F4 . . . A4 . G4 F4", "E4 . B4 . A4 G4 F4 E4", "D4 . . . F#4 . A4 .",
             "C5 . . B4 A4 . G4 .", "A4 . . G4 F#4 . D4 .", "B4 . . . D#5 . F#5 .", "B4 . . . - . . ."],
    lead: "brass", leadVol: 0.06, pad: "choir", padVol: 0.02,
    drums: { t: "X.x.X.x.", k: "x...x..x", s: "....x...", h: ".x.x.x.x" }, fill: { t: "X.xxX.xx", s: "....x.xx" },
  },
  // Lantai 50 · Qin Shi Huang — REVISI MEGAH: "Kaisar Pertama". D pentatonik istana (gong-diao), SUONA kekaisaran
  //  memimpin fanfare, GUZHENG menyapu arpeggio, korus rendah seperti pasukan terakota, genderang perang dagu
  //  bersahutan & gong perunggu tiap 2 birama.
  {
    bpm: 112, chords: [Qd, Qb, Qg, Qa, Qd, Qg, Qa, Qd], bass: "0..0.00.", bassType: "sawtooth", bassVol: 0.062,
    melody: ["D5 . . . A4 . D5 E5", "F#5 . . . E5 . D5 B4", "D5 . E5 . A5 . B5 A5", "F#5 . . . E5 . . .",
             "A5 . B5 . D6 . B5 A5", "F#5 . A5 . E5 . D5 .", "B4 . D5 . E5 . F#5 E5", "D5 . . . A4 . D5 ."],
    lead: "suona", leadVol: 0.05, arp: "01230123", arpInst: "guzheng", arpVol: 0.03, pad: "choir", padVol: 0.024,
    drums: { t: "X..x.xX.", k: "x...x...", s: "....x..." }, fill: { t: "X.x.XxXx", s: "....x.xx" }, gongEvery: 2,
  },
  // Lantai 60 · Cyrus the Great — hijaz megah, brass kerajaan, oud & darbuka cepat
  {
    bpm: 136, chords: [Dh, Ebh, Dh, Cmh, Bbh, Cmh, Ebh, Dh], bass: "0..0.0..", bassType: "sawtooth", bassVol: 0.06,
    melody: ["D5 . Eb5 F#5 G5 . A5 .", "Bb5 . A5 . G5 . F#5 .", "G5 . F#5 . Eb5 . D5 .", "C5 . Eb5 . D5 . . .",
             "A5 . Bb5 . A5 . G5 .", "F5 . Eb5 . D5 . C5 .", "Eb5 . D5 . C5 . Bb4 .", "A4 . . . D5 . . ."],
    lead: "brass", leadVol: 0.055, arp: "0-1-2-1-", arpInst: "oud", arpVol: 0.03, pad: "pad", padVol: 0.014,
    drums: { d: "D.TTD.T.", k: "x...x...", s: "....x..." }, fill: { d: "D.TTDTTT", t: "....x.xx" },
  },
  // Lantai 61 · Gilgamesh — REVISI "URUK KUNO": C frigia-dominan (tangga nada Timur Dekat kuno), LIRA UR memetik
  //  arpeggio, fanfare brass kerajaan, korus kuil ziggurat, genderang bingkai (frame drum) & timpani, gong tiap 4 birama.
  {
    bpm: 120, chords: [Uc, Udb, Ubbm, Uc, Ufm, Udb, Ubbm, Uc], bass: "0..0.0.0", bassType: "sawtooth", bassVol: 0.06,
    melody: ["C5 . Db5 . E5 . G5 .", "Ab5 . G5 . F5 . E5 .", "F5 . . E5 Db5 . C5 .", "C5 . . . G4 . C5 .",
             "G5 . Ab5 . Bb5 . C6 .", "Db6 . C6 . Bb5 . Ab5 .", "G5 . F5 . E5 . Db5 .", "C5 . . . - . . ."],
    lead: "brass", leadVol: 0.055, arp: "01231321", arpInst: "lyre", arpVol: 0.03, pad: "choir", padVol: 0.026,
    drums: { timp: "X..x.X..", d: "D.TTD.T.", k: "x...x..." }, fill: { timp: "X.x.XxXx", d: "D.TTDTTT" }, gongEvery: 4,
  },
  // Lantai 30 · Gajah Mada — gamelan perang: saron memimpin, bonang kotekan cepat, kendang & taiko, gong tiap 2 birama
  {
    bpm: 130, chords: [Np1, Np4, Np2, Np1, Np3, Np4, Np2, Np1], bass: "0.00.0.0", bassType: "sawtooth", bassVol: 0.058,
    melody: ["E5 . E5 F5 G5 . B5 .", "C6 . B5 . G5 . F5 .", "E5 . G5 . F5 . E5 C5", "B4 . . . E5 . . .",
             "G5 . F5 . E5 . C5 .", "F5 . E5 . C5 . B4 .", "C5 . E5 . F5 . G5 .", "E5 . . . - . . ."],
    lead: "gamelan", leadVol: 0.06, arp: "01213121", arpInst: "bonang", arpVol: 0.03, pad: "choir", padVol: 0.014,
    drums: { t: "X..x.x..", d: "D.TTD.T.", k: "x...x..." }, fill: { d: "D.TTDTTT", t: "X.x.xxxx" }, gongEvery: 2,
  },
  // Lantai 40 · Oda Nobunaga — REVISI: koto berlari cepat memimpin (megah & indah, bukan sekadar seram), dibalas
  //  shakuhachi, di atas taiko perang
  {
    bpm: 132, chords: [Jd, Jbb, Jg, Ja, Jd, Jeb, Jg, Jd], bass: "0..0.0..", bassType: "triangle", bassVol: 0.06,
    melody: ["D5 Eb5 G5 A5 Bb5 . A5 G5", "A5 . G5 Eb5 D5 . . .", "Bb4 D5 Eb5 G5 A5 . G5 .", "D5 . . . A4 . D5 .",
             "D6 . Bb5 A5 G5 . A5 .", "Eb5 . G5 . D5 Eb5 D5 .", "Bb4 . D5 . Eb5 G5 A5 .", "D5 . . . - . . ."],
    lead: "koto", leadVol: 0.08, arp: "01230123", arpInst: "koto", arpVol: 0.024, pad: "choir", padVol: 0.012,
    drums: { t: "X.xX.x.x", k: "x...x..." }, fill: { t: "XxXxX.xx" },
  },
];

// ---------------------------------------------------------------- instrumen
function env(g: GainNode, t: number, vol: number, a: number, hold: number, r: number) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + a);
  if (hold > a) g.gain.setValueAtTime(vol, t + hold);
  g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(hold, a) + r);
}
function osc(bus: AudioNode, type: OscillatorType, f: number, t: number, end: number, detune = 0) {
  const o = ctx!.createOscillator();
  o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = detune;
  o.connect(bus); o.start(t); o.stop(end + 0.05);
  return o;
}
function vibrato(o: OscillatorNode, t: number, end: number, rate: number, cents: number, delay: number) {
  const l = ctx!.createOscillator(), lg = ctx!.createGain();
  l.frequency.value = rate; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(cents, t + delay);
  l.connect(lg).connect(o.detune); l.start(t); l.stop(end + 0.05);
}
function playInst(bus: AudioNode, inst: Inst, n: number, t: number, dur: number, vol: number) {
  if (!ctx) return;
  const f = midi(n), g = ctx.createGain();
  if (inst === "voc") {
    // REVISI v20: VOKAL MERDU (mawwal perempuan "aah"): 2 gelombang → formant vokal a→o, luncuran nada, ornamen
    //  nada atas di awal nada panjang, vibrato yang tumbuh perlahan & napas halus. Hanya dipakai lagu lobby (offline render).
    const end = t + dur + 0.4;
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 4600; lp.Q.value = 0.4;
    env(g, t, vol, Math.min(0.1, dur * 0.3), Math.max(0.08, dur * 0.92), 0.32);
    const sum = ctx.createGain(); sum.gain.value = 1.15; sum.connect(lp).connect(g).connect(bus);
    const src = ctx.createGain(); src.gain.value = 1;
    for (const [a, b, q, gv] of [[820, 600, 7, 1], [1180, 1000, 9, 0.6], [2850, 2700, 14, 0.34], [3900, 3800, 18, 0.12]] as const) {
      const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = q;
      bp.frequency.setValueAtTime(a, t); bp.frequency.linearRampToValueAtTime(b, t + Math.max(0.25, dur));
      const gg = ctx.createGain(); gg.gain.value = gv; src.connect(bp).connect(gg).connect(sum);
    }
    const dry = ctx.createGain(); dry.gain.value = 0.05; src.connect(dry).connect(sum);   // sedikit "badan" suara
    for (const [type, mul, gv] of [["sawtooth", 1, 0.9], ["triangle", 1.0025, 0.7]] as const) {
      const og = ctx.createGain(); og.gain.value = gv; og.connect(src);
      const o = osc(og, type, f * mul, t, end);
      if (dur > 0.7) { o.frequency.setValueAtTime(f * mul * 1.1225, t); o.frequency.exponentialRampToValueAtTime(f * mul, t + 0.13); }
      else { o.frequency.setValueAtTime(f * mul * 0.975, t); o.frequency.exponentialRampToValueAtTime(f * mul, t + 0.06); }
      vibrato(o, t, end, 5.3, dur > 0.5 ? 26 : 12, Math.min(0.4, dur * 0.5));
    }
    if (noiseBuf) {   // napas
      const nz = ctx.createBufferSource(); nz.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 3200; bp.Q.value = 0.9;
      const ng = ctx.createGain(); env(ng, t, vol * 0.05, 0.05, Math.max(0.06, dur * 0.6), 0.2);
      nz.connect(bp).connect(ng).connect(bus); nz.start(t, Math.random() * 0.5); nz.stop(end);
    }
    return;
  }
  if (inst === "kaman") {
    // REVISI v20: biola Arab (kamanjah): 2 gesekan detune, badan kayu, luncuran & vibrato lebar khas takht
    const end = t + dur + 0.3;
    const bp = ctx.createBiquadFilter(); bp.type = "peaking"; bp.frequency.value = 1700; bp.gain.value = 5; bp.Q.value = 0.9;
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 3600; lp.Q.value = 0.6;
    env(g, t, vol, Math.min(0.07, dur * 0.3), Math.max(0.08, dur * 0.9), 0.25); bp.connect(lp).connect(g).connect(bus);
    for (const dt of [-5, 5]) {
      const o = osc(bp, "sawtooth", f, t, end, dt);
      o.frequency.setValueAtTime(f * 0.982, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.07);
      vibrato(o, t, end, 6, dur > 0.5 ? 20 : 8, Math.min(0.25, dur * 0.4));
    }
    return;
  }
  if (inst === "oudS") {
    // REVISI v21: OUD LEMBUT (sufi) — petikan hangat bulat (segitiga + sinus), tanpa gerigi sawtooth yang tajam
    const fl = ctx.createBiquadFilter(); fl.type = "lowpass";
    fl.frequency.setValueAtTime(2200, t); fl.frequency.exponentialRampToValueAtTime(420, t + 0.5);
    env(g, t, vol, 0.004, 0.02, 0.75); fl.connect(g).connect(bus);
    const o = osc(fl, "triangle", f, t, t + 1.1);
    o.frequency.setValueAtTime(f * 0.99, t); o.frequency.linearRampToValueAtTime(f, t + 0.025);
    const g2 = ctx.createGain(); g2.gain.value = 0.35; g2.connect(fl); osc(g2, "sine", f * 2.005, t, t + 0.6);
    return;
  }
  if (inst === "oudT") {
    // REVISI v20: oud lead dengan risha tremolo — nada panjang dipetik berulang cepat, makin lembut di ujung
    const reps = dur > 0.5 ? Math.min(14, Math.floor(dur / 0.085)) : 1;
    g.gain.value = 1; g.connect(bus);
    for (let r = 0; r < reps; r++) {
      const tt = t + r * 0.085, v = vol * (r === 0 ? 1 : 0.55 - 0.25 * (r / reps));
      const fl = ctx.createBiquadFilter(); fl.type = "lowpass";
      fl.frequency.setValueAtTime(3000, tt); fl.frequency.exponentialRampToValueAtTime(560, tt + 0.3);
      const pg = ctx.createGain(); env(pg, tt, v, 0.003, 0.01, r === reps - 1 ? 0.5 : 0.14); fl.connect(pg).connect(g);
      const o = osc(fl, "sawtooth", f, tt, tt + (r === reps - 1 ? 0.6 : 0.2));
      if (r === 0) { o.frequency.setValueAtTime(f * 0.985, tt); o.frequency.linearRampToValueAtTime(f, tt + 0.03); }
      const g2 = ctx.createGain(); env(g2, tt, v * 0.25, 0.003, 0.01, 0.12); g2.connect(g); osc(g2, "triangle", f * 2, tt, tt + 0.16);
    }
    return;
  }
  if (inst === "bell") {
    env(g, t, vol, 0.005, 0.01, 1.6); g.connect(bus);
    osc(g, "sine", f, t, t + 1.7);
    const g2 = ctx.createGain(); env(g2, t, vol * 0.35, 0.005, 0.01, 0.7); g2.connect(bus); osc(g2, "sine", f * 2.76, t, t + 0.8);
  } else if (inst === "pluck" || inst === "oud") {
    const fl = ctx.createBiquadFilter(); fl.type = "lowpass";
    fl.frequency.setValueAtTime(inst === "oud" ? 2600 : 3800, t); fl.frequency.exponentialRampToValueAtTime(inst === "oud" ? 500 : 700, t + 0.35);
    env(g, t, vol, 0.004, 0.01, inst === "oud" ? 0.45 : 0.7); fl.connect(g).connect(bus);
    const o = osc(fl, inst === "oud" ? "sawtooth" : "triangle", f, t, t + 0.8);
    if (inst === "oud") { o.frequency.setValueAtTime(f * 0.985, t); o.frequency.linearRampToValueAtTime(f, t + 0.03); }
  } else if (inst === "pad" || inst === "choir") {
    const fl = ctx.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.value = inst === "choir" ? 1100 : 1500; fl.Q.value = 0.7;
    env(g, t, vol, Math.min(0.4, dur * 0.3), dur * 0.85, 0.5); fl.connect(g).connect(bus);
    // REVISI v8: 2 osilator saja (dulu 3 + LFO per suara) — suara tetap tebal, beban audio jauh lebih ringan
    for (const dt of inst === "choir" ? [-8, 8] : [-6, 6]) osc(fl, inst === "choir" ? "triangle" : "sawtooth", f, t, t + dur + 0.6, dt);
  } else if (inst === "erhu") {
    const fl = ctx.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.value = 1900; fl.Q.value = 1.5;
    env(g, t, vol, 0.07, dur * 0.9, 0.18); fl.connect(g).connect(bus);
    const o = osc(fl, "sawtooth", f, t, t + dur + 0.2);
    o.frequency.setValueAtTime(f * 0.97, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.08);
    vibrato(o, t, t + dur + 0.2, 6, 14, Math.min(0.3, dur * 0.5));
  } else if (inst === "brass") {
    const fl = ctx.createBiquadFilter(); fl.type = "lowpass";
    fl.frequency.setValueAtTime(500, t); fl.frequency.linearRampToValueAtTime(2400, t + 0.06); fl.frequency.exponentialRampToValueAtTime(1300, t + 0.3);
    env(g, t, vol, 0.035, dur * 0.9, 0.15); fl.connect(g).connect(bus);
    // REVISI v8: 3 osilator (dulu 4 + LFO) dengan vibrato hanya pada not panjang
    const o1 = osc(fl, "sawtooth", f, t, t + dur + 0.2, -5); osc(fl, "sawtooth", f, t, t + dur + 0.2, 5);
    osc(fl, "square", f / 2, t, t + dur + 0.2);
    if (dur > 0.45) vibrato(o1, t, t + dur + 0.2, 5, 8, 0.3);
  } else if (inst === "flute") {
    env(g, t, vol, 0.06, dur * 0.9, 0.2); g.connect(bus);
    const o = osc(g, "sine", f, t, t + dur + 0.25); if (dur > 0.45) vibrato(o, t, t + dur + 0.25, 5.2, 12, 0.25);
    const g2 = ctx.createGain(); g2.gain.value = 0.25; g2.connect(g); osc(g2, "triangle", f * 2, t, t + dur + 0.25);
    if (noiseBuf) {
      const s = ctx.createBufferSource(); s.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = f * 2; bp.Q.value = 3;
      const ng = ctx.createGain(); env(ng, t, vol * 0.25, 0.04, 0.08, 0.15);
      s.connect(bp).connect(ng).connect(bus); s.start(t, Math.random() * 0.5); s.stop(t + 0.35);
    }
  } else if (inst === "gamelan") {
    // Saron/gender: bilah perunggu — nada dasar + dua parsial inharmonik + "ombak" (dua nada sedikit beda → berdenyut)
    env(g, t, vol, 0.004, 0.01, 1.1); g.connect(bus);
    osc(g, "sine", f, t, t + 1.2); osc(g, "sine", f * 1.0045, t, t + 1.2);
    const g2 = ctx.createGain(); env(g2, t, vol * 0.28, 0.003, 0.01, 0.35); g2.connect(bus); osc(g2, "sine", f * 2.76, t, t + 0.4);
  } else if (inst === "bonang") {
    // Bonang: gong pencon kecil, dengung lebih pendek & bulat
    env(g, t, vol, 0.004, 0.01, 0.65); g.connect(bus);
    osc(g, "sine", f, t, t + 0.7);
    const g2 = ctx.createGain(); env(g2, t, vol * 0.22, 0.003, 0.01, 0.25); g2.connect(bus); osc(g2, "triangle", f * 2.01, t, t + 0.3);
  } else if (inst === "suling" || inst === "shaku") {
    // Suling bambu (Nusantara) / shakuhachi (Jepang): nada "menyendok" naik di awal + desah napas; shakuhachi lebih berat & bernapas
    const shaku = inst === "shaku";
    env(g, t, vol, shaku ? 0.09 : 0.05, dur * 0.9, shaku ? 0.28 : 0.2); g.connect(bus);
    const o = osc(g, "sine", f, t, t + dur + 0.3);
    o.frequency.setValueAtTime(f * (shaku ? 0.94 : 0.97), t); o.frequency.exponentialRampToValueAtTime(f, t + (shaku ? 0.14 : 0.07));
    if (dur > 0.4) vibrato(o, t, t + dur + 0.3, shaku ? 4.6 : 5.6, shaku ? 18 : 10, shaku ? 0.35 : 0.22);
    const g2 = ctx.createGain(); g2.gain.value = shaku ? 0.18 : 0.3; g2.connect(g); osc(g2, "triangle", f * 2, t, t + dur + 0.3);
    if (noiseBuf) {
      const s = ctx.createBufferSource(); s.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = f * (shaku ? 1.5 : 2.2); bp.Q.value = shaku ? 1.6 : 3;
      const ng = ctx.createGain(); env(ng, t, vol * (shaku ? 0.45 : 0.22), 0.05, shaku ? 0.18 : 0.08, 0.2);
      s.connect(bp).connect(ng).connect(bus); s.start(t, Math.random() * 0.5); s.stop(t + (shaku ? 0.5 : 0.35));
    }
  } else if (inst === "suona") {
    // SUONA: terompet ganda kekaisaran Tiongkok — sengau, lantang, sendokan nada di awal & vibrato lebar
    const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = Math.min(4200, f * 3); bp.Q.value = 0.9;
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 3600;
    env(g, t, vol, 0.03, dur * 0.92, 0.14); bp.connect(lp).connect(g).connect(bus);
    const o = osc(bp, "sawtooth", f, t, t + dur + 0.2); osc(bp, "square", f, t, t + dur + 0.2, 7);
    o.frequency.setValueAtTime(f * 0.94, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.06);
    if (dur > 0.3) vibrato(o, t, t + dur + 0.2, 6.5, 22, 0.15);
  } else if (inst === "guzheng") {
    // GUZHENG: kecapi 21 senar — petikan cerah, gema panjang, sedikit tekukan nada naik (ciri khas)
    const sus = Math.min(2.2, 1.0 + dur * 0.6);
    const fl = ctx.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.setValueAtTime(6500, t); fl.frequency.exponentialRampToValueAtTime(1300, t + sus * 0.6);
    env(g, t, vol, 0.002, 0.01, sus); fl.connect(g).connect(bus);
    const o = osc(fl, "triangle", f, t, t + sus);
    o.frequency.setValueAtTime(f * 0.985, t); o.frequency.linearRampToValueAtTime(f, t + 0.05);
    const g2 = ctx.createGain(); g2.gain.setValueAtTime(0.3, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + sus * 0.4); g2.connect(fl); osc(g2, "sine", f * 2, t, t + sus * 0.45);
  } else if (inst === "lyre") {
    // LIRA UR (Mesopotamia kuno): senar usus dipetik — hangat, sedikit berdengung, gema sedang
    const sus = Math.min(1.8, 0.9 + dur * 0.5);
    const fl = ctx.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.setValueAtTime(4200, t); fl.frequency.exponentialRampToValueAtTime(800, t + sus * 0.5);
    const body = ctx.createBiquadFilter(); body.type = "peaking"; body.frequency.value = 260; body.Q.value = 1; body.gain.value = 4;
    env(g, t, vol, 0.003, 0.01, sus); fl.connect(body).connect(g).connect(bus);
    osc(fl, "sawtooth", f, t, t + sus, -4); osc(fl, "triangle", f, t, t + sus, 4);
  } else if (inst === "strings") {
    // SEKSI GESEK hangat (lobby): serangan lembut, dua osilator sedikit berbeda nada
    const fl = ctx.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.value = 1700; fl.Q.value = 0.5;
    env(g, t, vol, Math.min(0.35, dur * 0.3), dur * 0.85, 0.45); fl.connect(g).connect(bus);
    const o = osc(fl, "sawtooth", f, t, t + dur + 0.5, -7); osc(fl, "sawtooth", f, t, t + dur + 0.5, 7);
    if (dur > 0.6) vibrato(o, t, t + dur + 0.5, 5, 6, 0.3);
  } else if (inst === "harp") {
    // HARPA CELTIC: senar kawat dipetik — transien terang, gema panjang yang meredup lembut, sedikit harmonik oktaf
    const sus = Math.min(2.6, 1.4 + dur * 0.6);
    const fl = ctx.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.setValueAtTime(5200, t); fl.frequency.exponentialRampToValueAtTime(900, t + sus * 0.7);
    env(g, t, vol, 0.002, 0.01, sus); fl.connect(g).connect(bus);
    osc(fl, "triangle", f, t, t + sus); osc(fl, "sine", f, t, t + sus, 3);
    const g2 = ctx.createGain(); g2.gain.setValueAtTime(0.22, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + sus * 0.35); g2.connect(fl); osc(g2, "sine", f * 2, t, t + sus * 0.4);
  } else if (inst === "whistle") {
    // TIN WHISTLE: nada murni tinggi, "chiff" napas di awal, vibrato cepat pada nada panjang, sedikit ornamen naik
    env(g, t, vol, 0.025, dur * 0.9, 0.12); g.connect(bus);
    const o = osc(g, "sine", f, t, t + dur + 0.2);
    o.frequency.setValueAtTime(f * 1.03, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.035);
    if (dur > 0.4) vibrato(o, t, t + dur + 0.2, 6.2, 11, 0.18);
    const g2 = ctx.createGain(); g2.gain.value = 0.12; g2.connect(g); osc(g2, "triangle", f * 2, t, t + dur + 0.2);
    if (noiseBuf) {
      const s = ctx.createBufferSource(); s.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = Math.min(9000, f * 3); bp.Q.value = 2.5;
      const ng = ctx.createGain(); env(ng, t, vol * 0.3, 0.01, 0.03, 0.06);
      s.connect(bp).connect(ng).connect(bus); s.start(t, Math.random() * 0.5); s.stop(t + 0.15);
    }
  } else if (inst === "santur") {
    // SANTUR PERSIA: senar dipukul palu kecil — dua senar sedikit beda nada (berkilau), serangan sangat cepat, dengung logam
    const sus = Math.min(2.0, 1.1 + dur * 0.4);
    const fl = ctx.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.setValueAtTime(7000, t); fl.frequency.exponentialRampToValueAtTime(1600, t + sus * 0.5);
    env(g, t, vol, 0.0015, 0.01, sus); fl.connect(g).connect(bus);
    osc(fl, "sawtooth", f, t, t + sus, -6); osc(fl, "triangle", f, t, t + sus, 6);
    const g2 = ctx.createGain(); env(g2, t, vol * 0.25, 0.001, 0.01, 0.25); g2.connect(bus); osc(g2, "sine", f * 3.01, t, t + 0.3);
  } else if (inst === "ney") {
    // NEY: seruling buluh — sangat bernapas, serangan pelan, sendokan nada & vibrato lebar khas maqam/dastgah
    env(g, t, vol, 0.12, dur * 0.9, 0.3); g.connect(bus);
    const o = osc(g, "sine", f, t, t + dur + 0.35);
    o.frequency.setValueAtTime(f * 0.955, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.16);
    if (dur > 0.35) vibrato(o, t, t + dur + 0.35, 5, 20, 0.3);
    const g2 = ctx.createGain(); g2.gain.value = 0.14; g2.connect(g); osc(g2, "triangle", f * 2, t, t + dur + 0.35);
    if (noiseBuf) {
      const s = ctx.createBufferSource(); s.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = f * 1.6; bp.Q.value = 1.2;
      const ng = ctx.createGain(); env(ng, t, vol * 0.55, 0.1, Math.max(0.12, dur * 0.7), 0.25);
      s.connect(bp).connect(ng).connect(bus); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.5);
    }
  } else if (inst === "qanun") {
    // REVISI v5 QANUN (kecapi Arab 3 senar per nada): petikan jernih & berkilau, gema panjang. Nada panjang dimainkan
    //  dengan TREMOLO (rish) yang meredup — ciri khas qanun — tanpa desis/derau sama sekali.
    const sus = Math.min(2.2, 1.1 + dur * 0.5);
    const pluckQ = (t0: number, v: number) => {
      const gq = ctx!.createGain(), fl = ctx!.createBiquadFilter(); fl.type = "lowpass";
      fl.frequency.setValueAtTime(6200, t0); fl.frequency.exponentialRampToValueAtTime(1400, t0 + sus * 0.5);
      env(gq, t0, v, 0.002, 0.01, sus); fl.connect(gq).connect(bus);
      osc(fl, "triangle", f, t0, t0 + sus, -4); osc(fl, "triangle", f, t0, t0 + sus, 5); osc(fl, "sine", f * 2, t0, t0 + sus * 0.5, 2);
    };
    pluckQ(t, vol);
    if (dur > 0.7) { const n2 = Math.min(7, Math.floor((dur - 0.15) / 0.11)); for (let k = 1; k <= n2; k++) pluckQ(t + k * 0.11, vol * (0.55 - k * 0.05)); }
  } else if (inst === "neyS") {
    // REVISI v5 NEY LEMBUT (lobby): nada bulat & merdu — desah napas hanya sekilas di awal (tidak "gersak"), vibrato
    //  pelan yang masuk perlahan, sendokan nada halus khas maqam.
    env(g, t, vol, 0.1, dur * 0.9, 0.35); g.connect(bus);
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = Math.min(5000, f * 4); lp.connect(g);
    const o = osc(lp, "sine", f, t, t + dur + 0.4);
    o.frequency.setValueAtTime(f * 0.97, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.14);
    if (dur > 0.35) vibrato(o, t, t + dur + 0.4, 4.6, 14, 0.35);
    const g2 = ctx.createGain(); g2.gain.value = 0.18; g2.connect(lp); osc(g2, "triangle", f * 2, t, t + dur + 0.4);
    const g3 = ctx.createGain(); g3.gain.value = 0.06; g3.connect(lp); osc(g3, "sine", f * 3, t, t + dur + 0.4);
    if (noiseBuf) {
      const s = ctx.createBufferSource(); s.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = Math.min(6000, f * 2); bp.Q.value = 5;
      const ng = ctx.createGain(); env(ng, t, vol * 0.1, 0.03, 0.04, 0.1);
      s.connect(bp).connect(ng).connect(bus); s.start(t, Math.random() * 0.5); s.stop(t + 0.2);
    }
  } else if (inst === "koto") {
    // REVISI: koto (kecapi Jepang) lebih INDAH — senar sutra dipetik kuku (tsume): transien petikan, harmonik berlapis yang
    //  meredup tidak serempak (harmonik atas lebih cepat), resonansi badan kayu kiri, gema panjang, dan tekukan nada
    //  oshide yang lembut pada nada panjang (ciri khas permainan koto).
    const sus = Math.min(2.4, 1.2 + dur * 0.7);
    const body = ctx.createBiquadFilter(); body.type = "peaking"; body.frequency.value = 380; body.Q.value = 1.1; body.gain.value = 5;
    const fl = ctx.createBiquadFilter(); fl.type = "lowpass";
    fl.frequency.setValueAtTime(7000, t); fl.frequency.exponentialRampToValueAtTime(1500, t + sus * 0.55);
    env(g, t, vol * 1.15, 0.002, 0.01, sus); fl.connect(body).connect(g).connect(bus);
    const parts: [number, number, OscillatorType][] = [[1, 1, "triangle"], [2, 0.42, "sine"], [3, 0.24, "sine"], [4.01, 0.12, "sine"], [5.03, 0.07, "sine"]];
    for (const [h, a2, type] of parts) {
      const hg = ctx.createGain(); hg.gain.setValueAtTime(a2, t); hg.gain.exponentialRampToValueAtTime(0.0001, t + sus / (0.6 + h * 0.6)); hg.connect(fl);
      const o = osc(hg, type, f * h, t, t + sus, h === 1 ? 0 : 3);
      if (dur > 0.45) { o.frequency.setValueAtTime(f * h, t + 0.22); o.frequency.linearRampToValueAtTime(f * h * 1.028, t + 0.42); o.frequency.linearRampToValueAtTime(f * h, t + 0.7); }
    }
    if (noiseBuf) {
      const s2 = ctx.createBufferSource(); s2.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = Math.min(9000, f * 4); bp.Q.value = 2.5;
      const ng = ctx.createGain(); env(ng, t, vol * 0.5, 0.001, 0.005, 0.04);
      s2.connect(bp).connect(ng).connect(bus); s2.start(t, Math.random() * 0.5); s2.stop(t + 0.08);
    }
  } else {
    const fl = ctx.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.value = 2200;
    env(g, t, vol, 0.02, dur * 0.9, 0.15); fl.connect(g).connect(bus);
    vibrato(osc(fl, "square", f, t, t + dur + 0.2), t, t + dur + 0.2, 5, 10, 0.2);
  }
}
function playBass(bus: AudioNode, type: OscillatorType, n: number, t: number, dur: number, vol: number) {
  if (!ctx) return;
  const f = midi(n), g = ctx.createGain(), fl = ctx.createBiquadFilter();
  fl.type = "lowpass"; fl.frequency.setValueAtTime(type === "sawtooth" ? 1400 : 2000, t); fl.frequency.exponentialRampToValueAtTime(380, t + dur);
  env(g, t, vol, 0.008, dur * 0.7, 0.1); fl.connect(g).connect(bus);
  osc(fl, type, f, t, t + dur + 0.15);
}
function noiseHit(bus: AudioNode, t: number, type: BiquadFilterType, f: number, q: number, vol: number, dur: number, f2 = f) {
  if (!ctx || !noiseBuf) return;
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  const fl = ctx.createBiquadFilter(); fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f, t);
  if (f2 !== f) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
  // REVISI v9: serangan 3 ms untuk perkusi noise (anti klik)
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.003, dur * 0.3)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(fl).connect(g).connect(bus); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
}
function thump(bus: AudioNode, t: number, f0: number, f1: number, vol: number, dur: number, type: OscillatorType = "sine") {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.8);
  env(g, t, vol, 0.004, 0.01, dur); o.connect(g).connect(bus); o.start(t); o.stop(t + dur + 0.05);
}
/** REVISI v90: darbuka lobby DIPERKERAS ×LOBBY_DRUM_BOOST (dulu tenggelam di bawah oud & seruling) — hanya lajur
 *  darbuka/riq/daf; diaktifkan selama potongan lagu lobby dirender. */
const LOBBY_DRUM_BOOST = 1.9;
let drumBoost = 1;
const DARBUKA = new Set(["DM", "TK", "KA", "SL", "RQ", "df"]);
function drum(bus: AudioNode, kind: string, t: number, acc: boolean) {
  const a = (acc ? 1.35 : 1) * (DARBUKA.has(kind) ? drumBoost : 1);
  if (kind === "k") { thump(bus, t, 130, 48, 0.26 * a, 0.3); noiseHit(bus, t, "highpass", 2500, 0.7, 0.05 * a, 0.02); }
  else if (kind === "s") { noiseHit(bus, t, "bandpass", 1900, 1.2, 0.13 * a, 0.17); thump(bus, t, 230, 160, 0.06 * a, 0.1, "triangle"); }
  else if (kind === "h") noiseHit(bus, t, "highpass", 7000, 0.8, 0.025 * a, 0.045);
  else if (kind === "t") { thump(bus, t, 105, 55, 0.24 * a, 0.45); thump(bus, t, 190, 120, 0.07 * a, 0.25, "triangle"); noiseHit(bus, t, "lowpass", 900, 0.8, 0.09 * a, 0.12, 200); }
  else if (kind === "D") { thump(bus, t, 150, 85, 0.18 * a, 0.3); thump(bus, t, 300, 170, 0.04 * a, 0.12, "triangle"); }
  else if (kind === "T") noiseHit(bus, t, "bandpass", 3600, 2.5, 0.08 * a, 0.05);
  else if (kind === "timp") { thump(bus, t, 98, 92, 0.2 * a, 0.9); thump(bus, t, 196, 186, 0.05 * a, 0.6, "triangle"); noiseHit(bus, t, "lowpass", 600, 0.7, 0.05 * a, 0.08); }
  // REVISI v20: DARBUKA JERNIH untuk lagu lobby — doum bulat & dalam, tek nyaring berdering, ka lebih lembut, slap;
  //  riq (rebana bergemerincing). Ketukan dimainkan 16 langkah per birama → pola maqsum/saidi/baladi terdengar jelas.
  else if (kind === "DM") { thump(bus, t, 118, 66, 0.3 * a, 0.42); thump(bus, t, 236, 132, 0.06 * a, 0.16, "triangle"); noiseHit(bus, t, "lowpass", 420, 0.7, 0.07 * a, 0.05); }
  // REVISI v23 (ANTI "CEK-CEK" MENUSUK SPEAKER HP): tek & ka dulu berpusat 3,6–4,3 kHz + lapisan desis 7,5 kHz dengan
  //  serangan 3 ms → tepat di frekuensi paling nyaring speaker HP (terdengar tajam/pecah). Kini pusat 2,3–2,7 kHz,
  //  tanpa lapisan desis tinggi, volume diturunkan & dering kayu lebih rendah → tetap renyah tapi bulat.
  // REVISI v90: tek lebih "nyaring berdering" — dering kulit 1,05 kHz ditambah (tetap di bawah 3 kHz agar tidak menusuk)
  else if (kind === "TK") { noiseHit(bus, t, "bandpass", 2700, 1.1, 0.11 * a, 0.06); thump(bus, t, 1050, 900, 0.045 * a, 0.09, "triangle"); thump(bus, t, 380, 300, 0.03 * a, 0.05, "triangle"); }
  else if (kind === "KA") { noiseHit(bus, t, "bandpass", 2300, 1.0, 0.065 * a, 0.05); thump(bus, t, 760, 680, 0.015 * a, 0.05, "triangle"); }
  else if (kind === "SL") { noiseHit(bus, t, "bandpass", 1500, 0.9, 0.13 * a, 0.09); thump(bus, t, 320, 220, 0.06 * a, 0.08, "triangle"); }
  // REVISI v21: darbuka & daf LEMBUT untuk lagu sufi — serangan lebih bulat, frekuensi tek diturunkan, volume kecil
  else if (kind === "dm") { thump(bus, t, 104, 62, 0.2 * a, 0.5); thump(bus, t, 208, 124, 0.03 * a, 0.18, "triangle"); }
  else if (kind === "tk") { noiseHit(bus, t, "bandpass", 2900, 1.8, 0.06 * a, 0.06); thump(bus, t, 1250, 1100, 0.018 * a, 0.06, "triangle"); }
  else if (kind === "ka") { noiseHit(bus, t, "bandpass", 2500, 1.6, 0.035 * a, 0.05); }
  else if (kind === "df") { thump(bus, t, 86, 58, 0.15 * a, 0.6); noiseHit(bus, t, "lowpass", 700, 0.6, 0.035 * a, 0.12, 300); }
  // REVISI v23: gemerincing riq dulu 6,5–8,2 kHz (desis tajam di speaker HP) → 4,6–5,4 kHz, lebih pelan
  else if (kind === "RQ") { noiseHit(bus, t, "bandpass", 5400, 2.4, 0.03 * a, 0.11); noiseHit(bus, t + 0.009, "bandpass", 4600, 1.6, 0.014 * a, 0.08); if (acc) thump(bus, t, 420, 300, 0.035, 0.06, "triangle"); }
  else if (kind === "gong" && ctx) {
    for (const [fr, v] of [[110, 0.07], [163, 0.05], [231, 0.035], [347, 0.02]] as const) {
      const g = ctx.createGain(); env(g, t, v, 0.01, 0.05, 3.2); g.connect(bus);
      osc(g, "sine", fr, t, t + 3.3);
    }
    noiseHit(bus, t, "bandpass", 1200, 0.8, 0.05, 0.5, 400);
  }
}

// ---------------------------------------------------------------- sequencer
let musicBus: GainNode | null = null;
let musicTimer: ReturnType<typeof setInterval> | null = null;
let musicTheme: Theme | null = null;
let musicKey = "";
let musicNext = 0;
let musicStep = 0;
let melodyCache: [number, number, number][][] = [];
/** Lobby: jumlah langkah awal tanpa perkusi (intro lembut). 0 = normal. */
let introMuteSteps = 0;

function fadeOutBus(bus: GainNode, fade: number) {
  if (!ctx) return;
  const t = ctx.currentTime;
  bus.gain.cancelScheduledValues(t);
  bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), t);
  bus.gain.linearRampToValueAtTime(0.0001, t + Math.max(0.05, fade));
  setTimeout(() => { try { bus.disconnect(); } catch {} }, Math.max(0.05, fade) * 1000 + 500);
}
let musicSrc: AudioBufferSourceNode | null = null;
function stopMusic(fade = 1) {
  if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
  if (musicBus) fadeOutBus(musicBus, fade);
  if (musicSrc && ctx) { try { musicSrc.stop(ctx.currentTime + Math.max(0.05, fade) + 0.1); } catch {} }
  musicSrc = null;
  musicBus = null; musicTheme = null; musicKey = "";
}

// ---------------------------------------------------------------- REVISI v10 ANTI KRESEK: musik di-render sekali → diputar sebagai loop
// Dulu setiap not musik dibuat langsung (puluhan osilator + filter per detik) di tengah game HD yang berat, sehingga
// thread audio kekurangan waktu → "kresek"/patah. Sekarang tiap lagu di-render SEKALI di latar (OfflineAudioContext,
// tidak memblok game) dengan synth & aransemen yang SAMA persis, lalu diputar sebagai satu buffer loop → beban audio ~nol.
// Selama proses render (sekitar 1 detik), sequencer langsung tetap memutar lagu; lalu diganti mulus ke buffer
// tepat di ketukan yang sama.
const TAIL = 3.5;                      // ekor gema/gong yang dilipat ke awal loop agar sambungan loop mulus
const MAX_CACHE = 3;   // REVISI ANTI KRESEK: buffer MONO & maks 32 dtk → memori ~6 MB per lagu (dulu ~18 MB stereo)
const renderCache = new Map<string, { buf: AudioBuffer; steps: number }>();
const rendering = new Map<string, Promise<{ buf: AudioBuffer; steps: number } | null>>();
function gcd(a: number, b: number): number { return b ? gcd(b, a % b) : a; }
function lcm(a: number, b: number) { return (a * b) / gcd(a, b); }
function renderTheme(th: Theme, key: string): Promise<{ buf: AudioBuffer; steps: number } | null> {
  const hit = renderCache.get(key); if (hit) return Promise.resolve(hit);
  const busy = rendering.get(key); if (busy) return busy;
  const W = window as unknown as { OfflineAudioContext?: typeof OfflineAudioContext; webkitOfflineAudioContext?: typeof OfflineAudioContext };
  const Off = W.OfflineAudioContext ?? W.webkitOfflineAudioContext;
  if (!ctx || !Off) return Promise.resolve(null);
  const live = ctx, sr = live.sampleRate, sd = 60 / th.bpm / 2, bars = th.chords.length;
  let loopBars = lcm(bars, 4); if (th.gongEvery) loopBars = lcm(loopBars, th.gongEvery);
  if (loopBars * 8 * sd > 32) loopBars = bars;              // batas memori: maks ~32 dtk per lagu
  const steps = loopBars * 8, len = steps * sd, loopN = Math.round(len * sr);
  let off: OfflineAudioContext;
  try { off = new Off(1, loopN + Math.ceil(TAIL * sr), sr); } catch { return Promise.resolve(null); }
  const prevCtx = ctx, prevCache = melodyCache;
  try {
    ctx = off as unknown as AudioContext; melodyCache = th.melody.map(parseBar);
    const bus = off.createGain(); bus.gain.value = 1; bus.connect(off.destination);
    for (let s = 0; s < steps; s++) scheduleStep(th, bus, s * sd + 0.001, s);
  } catch { ctx = prevCtx; melodyCache = prevCache; return Promise.resolve(null); }
  finally { ctx = prevCtx; melodyCache = prevCache; }
  const p = off.startRendering().then((full) => {
    if (!ctx) return null;
    const out = ctx.createBuffer(1, loopN, sr);
    { const src = full.getChannelData(0), dst = out.getChannelData(0);
      dst.set(src.subarray(0, loopN));
      for (let i = loopN; i < src.length; i++) dst[(i - loopN) % loopN] = dst[(i - loopN) % loopN]! + src[i]!; }
    const v = { buf: out, steps };
    renderCache.set(key, v);
    while (renderCache.size > MAX_CACHE) { const k0 = renderCache.keys().next().value as string; if (k0 === key) break; renderCache.delete(k0); }
    return v;
  }).catch(() => null).finally(() => { rendering.delete(key); });
  rendering.set(key, p);
  return p;
}
/** Ganti sequencer langsung → loop buffer, tepat di langkah berikutnya yang belum dijadwalkan. */
function swapToBuffer(key: string, r: { buf: AudioBuffer; steps: number }) {
  if (!ctx || !musicBus || !musicTheme || musicKey !== key || musicSrc) return;
  const sd = 60 / musicTheme.bpm / 2;
  if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
  const now = ctx.currentTime;
  if (musicNext < now + 0.05) { const skip = Math.ceil((now + 0.08 - musicNext) / sd); musicStep += skip; musicNext += skip * sd; }
  const src = ctx.createBufferSource(); src.buffer = r.buf; src.loop = true;
  src.connect(musicBus);
  src.start(musicNext, ((musicStep % r.steps) * sd) % r.buf.duration);
  musicSrc = src;
}
function scheduleStep(th: Theme, bus: GainNode, t: number, step: number) {
  const sd = 60 / th.bpm / 2;
  const bars = th.chords.length;
  const bar = Math.floor(step / 8) % bars, i = step % 8;
  const chord = th.chords[bar]!;
  const lastOf4 = bar % 4 === 3;
  if (i === 0) {
    for (let k = 1; k < chord.length; k++) playInst(bus, th.pad, chord[k]! - 12, t, sd * 8, th.padVol);
    if (th.gongEvery && bar % th.gongEvery === 0) drum(bus, "gong", t, false);
  }
  const bc = th.bass[i];
  if (bc && bc !== "." && bc !== "-") {
    const idx = Number(bc), n = idx === 0 ? chord[0]! : chord[Math.min(chord.length - 1, idx)]! - 12;
    playBass(bus, th.bassType, n, t, sd * 0.95, th.bassVol);
  }
  if (th.arp && th.arpInst) {
    const ac = th.arp[i];
    if (ac && ac !== "-" && ac !== ".") {
      const idx = 1 + (Number(ac) % (chord.length - 1));
      playInst(bus, th.arpInst, chord[idx]! + (th.arpInst === "bell" ? 12 : 0), t, sd, th.arpVol ?? 0.03);
    }
  }
  for (const [st, n, len] of melodyCache[bar] ?? []) if (st === i) playInst(bus, th.lead, n, t, sd * len, th.leadVol);
  const lanes: (keyof Theme["drums"])[] = ["k", "s", "h", "t", "d", "timp", "df"];
  if (step < introMuteSteps) return;   // lobby: intro tanpa perkusi
  // REVISI v20: lajur darbuka (db) & riq (rq) 16 langkah: D doum · T tek · k ka · S slap / x gemerincing · X aksen
  for (const ln of ["db", "rq"] as const) {
    const pat = (lastOf4 && th.fill?.[ln]) || th.drums[ln];
    if (!pat) continue;
    for (let h = 0; h < 2; h++) {
      const c = pat[i * 2 + h]; if (!c || c === "." || c === " ") continue;
      const tt = t + h * sd * 0.5;
      if (ln === "rq") drum(bus, "RQ", tt, c === "X");
      else if (th.soft) drum(bus, c === "D" ? "dm" : c === "T" ? "tk" : "ka", tt, false);
      else if (c === "r") { drum(bus, "KA", tt, false); drum(bus, "KA", tt + sd * 0.25, true); } // REVISI v82: gulungan ka-ka
      else drum(bus, c === "D" ? "DM" : c === "T" ? "TK" : c === "S" ? "SL" : "KA", tt, false);
    }
  }
  for (const ln of lanes) {
    const pat = (lastOf4 && th.fill && (th.fill as Record<string, string | undefined>)[ln]) || th.drums[ln];
    const c = pat?.[i];
    if (!c || c === ".") continue;
    if (ln === "d") drum(bus, c === "D" ? "D" : "T", t, false);
    else drum(bus, ln, t, c === "X");
  }
}
function startMusic(th: Theme, key: string) {
  if (!ctx || !master || !musicEnabled) return;
  if (musicKey === key && musicBus) return;
  stopMusic(1.2);
  const bus = ctx.createGain();
  bus.gain.setValueAtTime(0.0001, ctx.currentTime);
  bus.gain.linearRampToValueAtTime(0.85, ctx.currentTime + 1.5);
  bus.connect(master);
  musicBus = bus; musicTheme = th; musicKey = key;
  melodyCache = th.melody.map(parseBar);
  musicNext = ctx.currentTime + 0.2; musicStep = 0;
  // REVISI v10: lagu yang sudah pernah di-render langsung diputar sebagai loop (tanpa sequencer sama sekali)
  const cached = renderCache.get(key);
  if (cached) { swapToBuffer(key, cached); return; }
  void renderTheme(th, key).then((r) => { if (r) swapToBuffer(key, r); else startLiveSeq(key); });
  // REVISI ANTI KRESEK: sequencer langsung (berat) TIDAK lagi berjalan bersamaan dengan proses render. Ia hanya
  //  dipakai sebagai cadangan bila render gagal atau belum selesai setelah 1.5 dtk (HP sangat lambat).
  // REVISI v11: cadangan baru setelah 5 dtk — di HP lambat sequencer langsung + render bersamaan = kresek di awal arena.
  // REVISI ANTI KRESEK v12: dulu kondisi ini salah (||) → saat render belum selesai setelah 5 dtk, sequencer langsung
  //  TETAP dinyalakan bersamaan dengan render (penyebab kresek saat pertama masuk arena berat seperti Oda Nobunaga).
  //  Kini cadangan hanya dipakai bila render benar-benar gagal (tidak sedang render & tidak ada di cache).
  setTimeout(() => { if (!rendering.has(key) && !renderCache.has(key)) startLiveSeq(key); }, 5000);
}
function startLiveSeq(key: string) {
  if (!ctx || !musicBus || musicKey !== key || musicSrc || musicTimer) return;
  musicNext = Math.max(musicNext, ctx.currentTime + 0.1);
  // REVISI v8 (anti patah-patah): lookahead 1.2 dtk & timer 100 ms → musik tetap mulus walau frame game tersendat.
  // Langkah yang sudah lewat (tab/HP sempat macet) DILEWATI, tidak dimainkan sekaligus (dulu jadi bunyi "kresek" menumpuk).
  musicTimer = setInterval(() => {
    if (!ctx || !musicBus || !musicTheme || ctx.state !== "running") return;
    const sd = 60 / musicTheme.bpm / 2;
    const now = ctx.currentTime;
    if (musicNext < now + 0.02) {
      const skip = Math.ceil((now + 0.05 - musicNext) / sd);
      musicStep += skip; musicNext += skip * sd;
    }
    let n = 0;
    while (musicNext < now + 1.2 && n < 16) {
      scheduleStep(musicTheme, musicBus, musicNext, musicStep);
      musicStep++; musicNext += sd; n++;
    }
  }, 100);
}

/** REVISI v83: LAGU TEMA KEDAI BIR NINKASI — riang & hangat (lira petik + oud, darbuka lembut, tepukan ringan),
 *  diputar saat Firman masuk halaman kedai; keluar kedai → kembali ke musik kota. Di-render sekali lalu di-loop. */
const TAVERN_THEME: Theme = {
  bpm: 112,
  chords: [Dm, Gm, C_, F_, Dm, Bb, A_, Dm],
  bass: "0..0.2..",
  bassType: "triangle",
  bassVol: 0.06,
  melody: ["D5 . F5 . A5 . G5 F5", "G5 . . A5 Bb5 . A5 .", "G5 . E5 . C5 . E5 G5", "F5 . . . - . A4 .",
           "D5 . F5 A5 D6 . C6 A5", "Bb5 . A5 . G5 . F5 .", "E5 . F5 . G5 . C#5 .", "D5 . . . - . . ."],
  lead: "lyre", leadVol: 0.05, arp: "0-2-1-2-", arpInst: "oud", arpVol: 0.03, pad: "pad", padVol: 0.01,
  drums: { d: "D..T.TD.", h: "..x...x." }, fill: { d: "D.T.TTTT" }, soft: true, wet: 0.2,
};

/** Musik Arena Enkidu & Uruk memakai tema gurun (indeks 3 pada CHAPTER_THEMES / BOSS_THEMES). */
const ARENA_THEME = 3;

/**
 * Musik gameplay: tema chapter di lantai biasa, tema World Boss khusus saat World Boss hidup.
 * Aman dipanggil tiap frame (hanya ganti lagu saat kuncinya berubah).
 */
export function updateChapterBgm(isBoss: boolean, tavern = false) {
  initAudio();
  if (!ctx || !master || !musicEnabled) return;
  if (ctx.state === "suspended") void ctx.resume();
  if (tavern && !isBoss) {
    if (musicKey !== "tavern" || !musicBus) startMusic(TAVERN_THEME, "tavern");
    return;
  }
  const ch = ARENA_THEME;
  const key = isBoss ? `boss${ch}` : `ch${ch}`;
  if (key !== musicKey || !musicBus) startMusic(isBoss ? BOSS_THEMES[ch]! : CHAPTER_THEMES[ch]!, key);
}

/** Hentikan seluruh musik gameplay saat keluar ke lobby atau pause */
export function stopGameplayMusic(fade = 0.8) {
  if (musicBus || musicTimer) stopMusic(fade);
}

// ================================================================
// REVISI LOBBY v2: 10 LAGU TEMA (Celtic · Arabian · Chinese · Japanese · Persian — masing-masing 2 lagu)
// Semua lagu lobby BERBEDA dari musik pertempuran (tema chapter & World Boss di atas tidak dipakai di lobby).
// Tiap lagu: intro tanpa perkusi → melodi utama → pengulangan dengan variasi oktaf, plus gema ruang (delay
// berumpan-balik) agar terdengar luas. Lagu di-render SEKALI (OfflineAudioContext, mono) → beban CPU ~nol.
// Lagu bisa dipilih di Pengaturan (atau ACAK), dan tiap budaya mengganti pemandangan latar lobby.
// ================================================================
const Lc = {
  Dm: [50, 62, 65, 69], C: [48, 60, 64, 67], Am: [45, 60, 64, 69], F: [41, 60, 65, 69], G: [43, 59, 62, 67], Gh: [43, 62, 67, 71],
  Em: [52, 64, 67, 71], Cw: [48, 64, 67, 72], D: [50, 62, 66, 69], Dsus: [50, 62, 67, 69], Gm: [43, 62, 67, 70], Cm: [48, 60, 63, 67],
  Eb: [51, 63, 67, 70], Bb: [46, 62, 65, 70], E: [52, 64, 68, 71], Bm: [47, 59, 62, 66], A: [45, 57, 64, 69], Db: [49, 61, 65, 68],
  Fm: [41, 60, 65, 68], Ab: [44, 60, 63, 68], Cmaj: [48, 60, 64, 67],
};
// REVISI v5: akor tambahan untuk maqam hijaz pada G & nahawand pada D
/** REVISI v22: 7 lagu lobby darbuka ceria. SEMUA berdurasi sama persis (LOBBY_TRACK_SECONDS = 3:00):
 *  jumlah birama tiap lagu disesuaikan dengan tempo-nya (tempo dibulatkan sedikit agar pas 180 dtk). */
/** REVISI v90: 7 LAGU LOBBY DIROMBAK LAGI — melodi baru yang lebih ASYIK (hook pendek yang diulang, sahut-menyahut,
 *  sinkop "-" di tengah birama, naik oktaf di bagian kedua) + DARBUKA JAUH LEBIH NYARING (lihat LOBBY_DRUM_BOOST).
 *  Lajur db: D doum · T tek · k ka · S slap · r gulungan (ka-ka cepat) · . diam. */
const LOBBY_THEMES: Theme[] = [
  // 0 · Desert Rush (D hijaz, maqsum bergulung 128 BPM): hook oud yang menghentak, qanun menyahut
  { bpm: 128, chords: [Lc.D, Lc.D, Lc.Gm, Lc.D, Lc.Cm, Lc.Gm, Lc.D, Lc.D, Lc.Gm, Lc.Cm, Lc.D, Lc.Gm, Lc.Eb, Lc.Cm, Lc.D, Lc.D], bass: "0.0.1.0.", bassType: "triangle", bassVol: 0.062,
    melody: ["D5 D5 Eb5 F#5 - F#5 G5 .", "A5 G5 F#5 Eb5 D5 . - .", "G5 G5 A5 Bb5 - Bb5 A5 .", "G5 F#5 Eb5 F#5 D5 . - .",
             "C6 . Bb5 A5 G5 . A5 Bb5", "A5 . G5 F#5 G5 . - .", "F#5 G5 A5 . Eb5 . D5 .", "D5 . - D5 Eb5 F#5 G5 A5",
             "D6 D6 C6 Bb5 - Bb5 A5 .", "Bb5 A5 G5 F#5 G5 . - .", "A5 A5 Bb5 C6 - C6 Bb5 .", "A5 G5 F#5 G5 A5 . - .",
             "Eb6 . D6 C6 Bb5 . C6 .", "Bb5 A5 G5 . F#5 G5 A5 .", "G5 F#5 Eb5 D5 Eb5 F#5 G5 F#5", "D5 . . . - . - ."],
    lead: "oud", leadVol: 0.06, arp: "0.1.2.1.", arpInst: "qanun", arpVol: 0.02, pad: "strings", padVol: 0.011,
    drums: { db: "D.kTrTkTD.kTrTTk", rq: "x.x.X.x.x.x.X.xx", k: "x..xx.x.", df: "x...x..." }, fill: { db: "DrTrTrTrDrTrTTTT", rq: "xxxxXxxxXxXxXxXx" } },
  // 1 · Babylon Bazaar (A nahawand, baladi 120 BPM): seruling riang di pasar, santur berkilau
  { bpm: 120, chords: [Lc.Am, Lc.Am, Lc.Dm, Lc.E, Lc.F, Lc.G, Lc.E, Lc.Am, Lc.Am, Lc.Dm, Lc.G, Lc.C, Lc.F, Lc.Dm, Lc.E, Lc.Am], bass: "0.00.0.1", bassType: "triangle", bassVol: 0.062,
    melody: ["A5 . C6 B5 A5 G#5 A5 .", "E5 . - E5 F5 G#5 A5 .", "D6 . C6 B5 A5 . F5 .", "G#5 A5 B5 . E5 . - .",
             "F5 G5 A5 . C6 . A5 .", "B5 A5 G5 . D5 . G5 .", "G#5 . B5 . D6 C6 B5 G#5", "A5 . - . E5 A5 C6 E6",
             "E6 . D6 C6 B5 C6 A5 .", "F5 A5 D6 . C6 B5 A5 .", "B5 . D6 . G5 . B5 .", "C6 B5 C6 D6 E6 . - .",
             "F6 . E6 D6 C6 . A5 .", "D6 C6 B5 A5 F5 . A5 .", "G#5 A5 B5 C6 B5 . G#5 E5", "A5 . . . - . - ."],
    lead: "flute", leadVol: 0.052, arp: "01.21.2.", arpInst: "santur", arpVol: 0.02, pad: "strings", padVol: 0.011,
    drums: { db: "D.D.kTrTD.kTrTkT", rq: "x...X.x.x...X.x.", k: "x..x..x.", df: "x.......x......." }, fill: { db: "D.D.rTrTrTrTrTTT", rq: "x.x.X.x.XxXxXxX." } },
  // 2 · Sandstorm Saidi (E kurd, saidi 116 BPM): oud menghentak berat, kaman menyahut panjang
  { bpm: 116, chords: [Lc.Em, Lc.Em, Lc.F, Lc.Em, Lc.Am, Lc.G, Lc.F, Lc.Em, Lc.Em, Lc.Dm, Lc.F, Lc.G, Lc.Am, Lc.F, Lc.G, Lc.Em], bass: "0..00.1.", bassType: "triangle", bassVol: 0.062,
    melody: ["E5 . F5 G5 - G5 F5 E5", "F5 . E5 D5 E5 . - .", "A5 . G5 F5 - F5 G5 A5", "G5 F5 E5 . E5 . - .",
             "C6 . B5 A5 B5 . C6 .", "D6 . C6 B5 A5 . G5 .", "A5 G5 F5 . G5 F5 E5 D5", "E5 . - . B4 . E5 .",
             "B5 . B5 C6 - C6 B5 A5", "A5 . G5 F5 D5 . - .", "F5 G5 A5 . C6 . A5 .", "B5 . A5 G5 D5 . - .",
             "E6 . D6 C6 B5 . A5 .", "C6 . A5 . F5 . A5 .", "G5 . F5 . D5 . F5 G5", "E5 . . . - . - ."],
    lead: "oud", leadVol: 0.064, arp: "0.0.1.2.", arpInst: "kaman", arpVol: 0.014, pad: "strings", padVol: 0.011,
    drums: { db: "D.T..D.TD.D.TkTr", rq: "x.x.X...x.x.X.x.", k: "x....x..", df: "x...x..." }, fill: { db: "D.T..DrTrTrTTTTT", rq: "x.x.X.x.XxXxXxX." } },
  // 3 · Ishtar Party Night (C ajam, malfuf 3+3+2 126 BPM): pesta festival, seruling & santur berlari
  { bpm: 126, chords: [Lc.C, Lc.C, Lc.F, Lc.G, Lc.Am, Lc.F, Lc.G, Lc.C, Lc.C, Lc.Am, Lc.F, Lc.G, Lc.F, Lc.Am, Lc.G, Lc.C], bass: "0..1..0.", bassType: "triangle", bassVol: 0.056,
    melody: ["C6 . G5 . E6 D6 C6 .", "D6 . E6 . G5 . - .", "F6 E6 D6 C6 A5 . C6 .", "B5 C6 D6 . G5 . - .",
             "A5 . C6 . E6 . D6 C6", "A5 . F5 . A5 C6 D6 .", "B5 . D6 . G6 F6 E6 D6", "C6 . - . G5 A5 B5 .",
             "C6 E6 G6 . E6 . C6 .", "A5 C6 E6 . C6 . A5 .", "F5 A5 C6 . F6 . E6 D6", "D6 . B5 . G5 . - .",
             "A5 . C6 . F6 E6 D6 C6", "E6 . C6 . A5 . C6 .", "D6 E6 F6 . D6 . B5 .", "C6 . . . - . - ."],
    lead: "flute", leadVol: 0.05, arp: "02120212", arpInst: "santur", arpVol: 0.017, pad: "strings", padVol: 0.011,
    drums: { db: "DrkTrkT.DrkTrkTr", rq: "x..x..x.X..x..x.", k: "x..x..x.", df: "x..x..x." }, fill: { db: "DrkTrkT.rTrTrTTT", rq: "x..x..x.XxXxXxXx" } },
  // 4 · Oasis Groove (F mayor, ayoub 108 BPM): santai tapi bergoyang — qanun & oud bersahutan
  { bpm: 108, chords: [Lc.F, Lc.F, Lc.Bb, Lc.C, Lc.Dm, Lc.Bb, Lc.C, Lc.F, Lc.F, Lc.Dm, Lc.Gm, Lc.C, Lc.Bb, Lc.F, Lc.C, Lc.F], bass: "0..0.0.1", bassType: "triangle", bassVol: 0.062,
    melody: ["F5 . A5 C6 - C6 A5 .", "G5 . A5 . F5 . - .", "Bb5 . D6 . C6 Bb5 A5 G5", "E5 . G5 . C6 . - .",
             "D6 . C6 A5 - A5 F5 .", "D5 F5 Bb5 . A5 . G5 .", "E5 G5 C6 . Bb5 A5 G5 E5", "F5 . - . C5 F5 A5 .",
             "C6 . F6 . E6 D6 C6 .", "A5 . D6 . C6 A5 F5 .", "Bb5 . D6 . G5 . Bb5 .", "C6 . E6 . G6 . - .",
             "F6 . D6 Bb5 - Bb5 D6 .", "C6 A5 F5 . A5 . C6 .", "Bb5 A5 G5 E5 G5 . Bb5 .", "F5 . . . - . - ."],
    lead: "qanun", leadVol: 0.056, arp: "0.1.0.2.", arpInst: "oud", arpVol: 0.024, pad: "strings", padVol: 0.012,
    drums: { db: "D..kD.T.D..kD.Tr", rq: "x..xX.x.x..xX.x.", k: "x...x...", df: "x.......x......." }, fill: { db: "D..rD.T.rTrTrTTT", rq: "x..xX.x.XxXxXxX." } },
  // 5 · Euphrates Fire (D kurd, wahda kilat 136 BPM): darbuka paling panas, seruling & oud balapan
  { bpm: 136, chords: [Lc.Dm, Lc.Dm, Lc.Eb, Lc.Dm, Lc.Gm, Lc.Cm, Lc.Eb, Lc.Dm, Lc.Dm, Lc.Bb, Lc.Gm, Lc.Eb, Lc.Cm, Lc.Gm, Lc.Eb, Lc.Dm], bass: "0.10.10.", bassType: "triangle", bassVol: 0.056,
    melody: ["D5 F5 A5 . D6 . A5 F5", "Eb5 . G5 . Bb5 A5 G5 .", "G5 . Bb5 . Eb6 D6 C6 Bb5", "A5 . F5 . D5 . - .",
             "G5 Bb5 D6 . Bb5 . G5 .", "C6 . Eb6 . D6 C6 Bb5 .", "Bb5 C6 D6 Eb6 D6 C6 Bb5 G5", "A5 . - . D5 Eb5 F5 G5",
             "A5 A5 D6 . C6 Bb5 A5 .", "Bb5 . F5 . D6 . Bb5 .", "G5 Bb5 D6 . C6 . Bb5 .", "Bb5 . G5 . Eb5 . - .",
             "C6 Eb6 G6 . F6 Eb6 D6 .", "D6 C6 Bb5 . G5 . Bb5 .", "Bb5 A5 G5 F5 G5 . A5 .", "D5 . . . - . - ."],
    lead: "flute", leadVol: 0.05, arp: "01210121", arpInst: "oud", arpVol: 0.02, pad: "strings", padVol: 0.009,
    drums: { db: "D.rkT.rkD.rkTkrk", rq: "x.x.X.x.x.x.X.xx", k: "x.x.x.x.", df: "x...x..." }, fill: { db: "DrTrTrTrDrTrTrTT", rq: "xxxxXxxxXxXxXxXx" } },
  // 6 · Ziggurat Celebration (G hijaz, dabke 118 BPM): tepuk langkah tari, oud & ney bersahut-sahutan
  { bpm: 118, chords: [Lc.Gh, Lc.Gh, Lc.Cm, Lc.Gh, Lc.Fm, Lc.Cm, Lc.Ab, Lc.Gh, Lc.Gh, Lc.Cm, Lc.Eb, Lc.Fm, Lc.Ab, Lc.Cm, Lc.Fm, Lc.Gh], bass: "0.0.0..1", bassType: "triangle", bassVol: 0.062,
    melody: ["G5 . B5 . C6 B5 Ab5 G5", "Ab5 . B5 . G5 . - .", "C6 C6 D6 Eb6 - Eb6 D6 C6", "B5 . Ab5 . G5 . - .",
             "F5 . Ab5 . C6 . Ab5 F5", "G5 . Eb5 . C5 . - .", "Eb5 F5 G5 Ab5 C6 . Ab5 .", "G5 . - . D5 G5 B5 .",
             "D6 . D6 Eb6 - D6 C6 B5", "C6 . G5 . Eb5 . G5 .", "G5 . Bb5 . Eb6 D6 C6 .", "Ab5 . C6 . F5 . - .",
             "C6 . Eb6 . Ab5 . C6 .", "Eb6 D6 C6 . G5 . C6 .", "F5 G5 Ab5 B5 C6 . Ab5 .", "G5 . . . - . - ."],
    lead: "oud", leadVol: 0.062, arp: "0.1.2.1.", arpInst: "ney", arpVol: 0.016, pad: "strings", padVol: 0.011,
    drums: { db: "D.TkD.TkD.rTk.TT", rq: "x.x.X.x.x.x.X.x.", k: "x.x...x.", df: "x...x..." }, fill: { db: "D.TkrTrTD.rTrTTT", rq: "x.x.X.x.XxXxXxX." } },
];
// ================================================================ REVISI v20: PEMUTAR LOBBY "STREAMING" (ganti lagu INSTAN)
// Dulu satu lagu (2–3 menit) di-render UTUH dulu sebelum mulai berbunyi → di HP butuh beberapa detik tiap pindah lagu.
// Sekarang lagu di-render per POTONGAN pendek (2 birama → 4 → 8 birama) dan dijadwalkan bersambung tepat di ketukannya.
// Potongan pertama semua lagu disiapkan di latar saat lobby terbuka, jadi menekan lagu berikut/sebelumnya langsung berbunyi.
// Sistem suara ini linear (synth + gema delay), sehingga ekor gema tiap potongan yang saling menimpa = hasil render utuh.
const LOBBY_SR = 32000;          // render 32 kHz (cukup untuk musik ini) → memori buffer hemat di HP
const CHUNK_TAIL = 3.5;          // ekor gema per potongan (ditumpuk ke potongan berikutnya)
const AHEAD = 24; // seconds of scheduled audio kept ahead so weak phones do not fall behind chunk rendering
function lobbyBars(i: number) { const th = LOBBY_THEMES[i]!; return Math.max(16, Math.round(th.bpm * LOBBY_TRACK_SECONDS / 240)); }
/** tempo efektif: jumlah birama × 240 / tempo = tepat LOBBY_TRACK_SECONDS untuk SEMUA lagu */
function lobbyBpm(i: number) { return lobbyBars(i) * 240 / LOBBY_TRACK_SECONDS; }
function chunkEnd(b0: number, nBars: number) { return Math.min(nBars, b0 + (b0 === 0 ? 2 : b0 < 6 ? 4 : 8)); }
/** REVISI v92: LAGU LOBBY DIARANSEMEN UTUH — dulu 16 birama yang SAMA diulang 5–6× selama 3 menit (membosankan, "jelek").
 *  Kini tiap putaran 16 birama menjadi BAGIAN lagu yang berbeda:
 *   · "verse"  — pembuka: melodi 1 oktaf lebih rendah & hangat, darbuka lembut tanpa riq, tanpa ostinato di 4 birama awal
 *   · "full"   — reff penuh (aransemen asli + gesek menggandakan nada panjang)
 *   · "answer" — sahut-menyahut: 2 birama alat utama ↔ 2 birama alat kedua (oud ↔ ney/qanun/seruling)
 *   · "break"  — jeda napas: melodi hanya separuh, darbuka lembut, bass & pad lebih menonjol
 *   · "lift"   — klimaks: separuh akhir naik 1 oktaf, penutup darbuka meredup di 2 birama terakhir */
type LobbySec = "verse" | "full" | "answer" | "break" | "lift";
const ALT_LEAD: Partial<Record<Inst, Inst>> = { oud: "ney", flute: "qanun", qanun: "flute", santur: "oud", ney: "oud" };
/** salin lajur perkusi yang dipilih saja (tanpa nilai undefined) */
function lanesOf<T extends Record<string, string | undefined>>(o: T, ...keys: (keyof T)[]): Partial<T> {
  const r: Partial<T> = {};
  for (const k of keys) if (o[k] !== undefined) r[k] = o[k];
  return r;
}
function lobbySecOf(sec: number, nSec: number): LobbySec {
  if (sec === 0) return "verse";
  if (sec >= nSec - 1) return "lift";
  if (nSec >= 5 && sec === nSec - 2) return "full";
  return (["full", "answer", "break"] as const)[(sec - 1) % 3]!;
}
/** varian tema untuk satu bagian lagu (alt = birama sahutan dimainkan alat kedua) */
function lobbySecTheme(th: Theme, kind: LobbySec, alt: boolean, barInSec: number): Theme {
  if (kind === "verse") {
    return { ...th, soft: true, leadVol: th.leadVol * 0.9, arpVol: barInSec < 4 ? 0 : (th.arpVol ?? 0.02) * 0.8,
      drums: lanesOf(th.drums, "db", "k"), ...(th.fill ? { fill: lanesOf(th.fill, "db") } : {}) };
  }
  if (kind === "answer" && alt) {
    const lead = ALT_LEAD[th.lead] ?? th.arpInst ?? th.lead;
    return { ...th, lead, leadVol: th.leadVol * (lead === "ney" || lead === "flute" ? 0.85 : 0.95), arpVol: (th.arpVol ?? 0.02) * 0.6 };
  }
  if (kind === "break") {
    return { ...th, soft: true, bassVol: th.bassVol * 1.15, padVol: th.padVol * 1.8, arpVol: (th.arpVol ?? 0.02) * 1.2,
      drums: lanesOf(th.drums, "db", "df"), ...(th.fill ? { fill: lanesOf(th.fill, "db", "rq") } : {}) };
  }
  if (kind === "lift" && barInSec >= th.chords.length - 2) {
    const { fill: _f, ...rest } = th;
    return { ...rest, soft: true, drums: lanesOf(th.drums, "db") };
  }
  return th;
}
const firstChunk = new Map<number, AudioBuffer>();
const firstChunkBusy = new Map<number, Promise<AudioBuffer | null>>();
function renderLobbyChunk(i: number, b0: number, b1: number): Promise<AudioBuffer | null> {
  const W = window as unknown as { OfflineAudioContext?: typeof OfflineAudioContext; webkitOfflineAudioContext?: typeof OfflineAudioContext };
  const Off = W.OfflineAudioContext ?? W.webkitOfflineAudioContext;
  if (!ctx || !Off) return Promise.resolve(null);
  const base0 = LOBBY_THEMES[i]!, nBars = lobbyBars(i);
  const th: Theme = { ...base0, bpm: lobbyBpm(i) };
  const sd = 60 / th.bpm / 2, cyc = th.chords.length;
  const len = (b1 - b0) * 8 * sd + CHUNK_TAIL;
  let off: OfflineAudioContext;
  try { off = new Off(1, Math.ceil(len * LOBBY_SR), LOBBY_SR); } catch { try { off = new Off(1, Math.ceil(len * ctx.sampleRate), ctx.sampleRate); } catch { return Promise.resolve(null); } }
  const prevCtx = ctx, prevCache = melodyCache;
  try {
    // REVISI v90: intro tanpa perkusi hanya 1 birama (dulu 4) → darbuka langsung masuk
    ctx = off as unknown as AudioContext; introMuteSteps = 8; drumBoost = LOBBY_DRUM_BOOST;
    const bus = off.createGain();
    // GEMA RUANG: dua delay berumpan-balik + lowpass → kesan aula/lembah yang luas tanpa convolver (ringan)
    const dry = off.createGain(); dry.gain.value = 0.86; bus.connect(dry).connect(off.destination);
    const wet = off.createGain(); wet.gain.value = th.wet ?? 0.24; wet.connect(off.destination);
    for (const [dt, fb] of [[0.29, 0.34], [0.43, 0.28]] as const) {
      const d = off.createDelay(1); d.delayTime.value = dt;
      const f = off.createGain(); f.gain.value = fb;
      const lp = off.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 2600;
      bus.connect(d); d.connect(lp).connect(f).connect(d); lp.connect(wet);
    }
    const base = th.melody.map(parseBar);
    // REVISI v92: melodi 1 oktaf lebih rendah untuk bagian pembuka (bila tidak terlalu rendah)
    const low = th.melody.map((b) => {
      const bar = parseBar(b), bot = Math.min(127, ...bar.map((x) => x[1]));
      return bot - 12 >= 57 ? bar.map(([st, n, l]) => [st, n - 12, l] as [number, number, number]) : bar;
    });
    // bagian jeda: hanya 2 birama pertama tiap 4 birama yang bermelodi
    const sparse = base.map((bar, bi) => (bi % 4 < 2 ? bar : []));
    const nSec = Math.ceil(nBars / cyc);
    // putaran terakhir: separuh akhir naik 1 oktaf (bila tidak terlalu tinggi) → klimaks sebelum lagu memudar
    const half = th.melody.length / 2;
    const lift = th.melody.map((b, bi) => {
      const bar = parseBar(b), top = Math.max(0, ...bar.map((x) => x[1]));
      return bi >= half && top + 12 <= 93 ? bar.map(([st, n, l]) => [st, n + 12, l] as [number, number, number]) : bar;
    });
    const liftFrom = Math.max(cyc, Math.floor((nBars - 1) / cyc) * cyc);
    for (let s2 = b0 * 8; s2 < b1 * 8; s2++) {
      const barAbs = Math.floor(s2 / 8), tt = (s2 - b0 * 8) * sd + 0.001;
      const sec = Math.floor(barAbs / cyc), kind = lobbySecOf(sec, nSec), bIn = barAbs % cyc;
      melodyCache = kind === "verse" ? low : kind === "break" ? sparse : barAbs >= liftFrom || kind === "lift" ? lift : base;
      scheduleStep(lobbySecTheme(th, kind, bIn % 4 >= 2, bIn), bus, tt, s2);
      // putaran ke-2 dst: seksi gesek menggandakan nada panjang melodi 1 oktaf di bawah → lebih penuh & merdu
      if (barAbs >= cyc && kind !== "break" && th.lead !== "strings" && th.lead !== "kaman") {
        const bar = barAbs % cyc, ii = s2 % 8;
        for (const [st, n, l] of base[bar] ?? []) if (st === ii && l >= 2) playInst(bus, "strings", n - 12, tt, sd * l, th.leadVol * 0.32);
      }
    }
  } catch { return Promise.resolve(null); }
  finally { ctx = prevCtx; melodyCache = prevCache; introMuteSteps = 0; drumBoost = 1; }
  return off.startRendering().catch(() => null);
}
function getFirstChunk(i: number): Promise<AudioBuffer | null> {
  const hit = firstChunk.get(i); if (hit) return Promise.resolve(hit);
  const busy = firstChunkBusy.get(i); if (busy) return busy;
  const p = renderLobbyChunk(i, 0, chunkEnd(0, lobbyBars(i))).then((b) => { if (b && lobbyOn) firstChunk.set(i, b); return b; })
    .finally(() => { firstChunkBusy.delete(i); });
  firstChunkBusy.set(i, p);
  return p;
}
interface LobbyPlay { i: number; gen: number; t0: number; next: number; nBars: number; barDur: number; g: GainNode; srcs: AudioBufferSourceNode[]; busy: boolean; done: boolean; dur: number }
let lobbyBus: GainNode | null = null;
let lobbyCur: LobbyPlay | null = null;
let lobbyPump: ReturnType<typeof setInterval> | null = null;
let lobbyOn = false;
let lobbyGen = 0;
function fixedTrack() { const f = useSettings.getState().lobbyTrack; return f >= 0 && f < LOBBY_TRACK_COUNT ? f : -1; }
function pickNextLobby(cur: number) {
  const f = fixedTrack(); if (f >= 0) return f;
  let n = Math.floor(Math.random() * (LOBBY_TRACK_COUNT - 1));
  if (n >= cur) n++;
  return n;
}
/** Umumkan lagu yang dipilih → HUD menampilkan judulnya & Game mengganti latar lobby sesuai budayanya. */
function announce(i: number) { useLobby.setState({ track: i, scene: sceneOfTrack(i) }); }
function stopPlay(pl: LobbyPlay | null, fade: number) {
  if (!pl) return;
  pl.done = true;
  if (!ctx) return;
  const t = ctx.currentTime, g = pl.g;
  g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), t); g.gain.linearRampToValueAtTime(0.0001, t + fade);
  for (const s2 of pl.srcs) { try { s2.stop(t + fade + 0.05); } catch { /* belum/sudah berhenti */ } }
  setTimeout(() => { try { g.disconnect(); } catch { /* sudah terputus */ } }, fade * 1000 + 300);
}
function scheduleChunk(pl: LobbyPlay, buf: AudioBuffer, b0: number) {
  if (!ctx || pl.done) return;
  const at = pl.t0 + b0 * pl.barDur, now = ctx.currentTime;
  const src = ctx.createBufferSource(); src.buffer = buf; src.connect(pl.g);
  if (at >= now + 0.01) src.start(at);
  else { const offs = now + 0.02 - at; if (offs < buf.duration) src.start(now + 0.02, offs); else return; }
  pl.srcs.push(src);
  src.onended = () => { const k = pl.srcs.indexOf(src); if (k >= 0) pl.srcs.splice(k, 1); };
}
/** Siapkan potongan berikutnya bila sisa audio terjadwal < AHEAD detik; deteksi akhir lagu → lagu berikutnya. */
function pumpLobby() {
  const pl = lobbyCur;
  if (!ctx || !pl || pl.done || !lobbyOn) return;
  const now = ctx.currentTime;
  if (pl.next >= pl.nBars) {
    if (now > pl.t0 + pl.dur + 1.2) {
      pl.done = true; useLobby.setState({ playing: false });
      const gen = pl.gen, nxt = pickNextLobby(pl.i);
      setTimeout(() => { if (lobbyOn && gen === lobbyGen) playLobbyIndex(nxt, gen); }, 900);
    }
    return;
  }
  if (pl.busy || pl.t0 + pl.next * pl.barDur - now > AHEAD) return;
  pl.busy = true;
  const b0 = pl.next, b1 = chunkEnd(b0, pl.nBars);
  void renderLobbyChunk(pl.i, b0, b1).then((buf) => {
    pl.busy = false;
    if (!buf || pl.done || lobbyCur !== pl) return;
    scheduleChunk(pl, buf, b0); pl.next = b1;
    pumpLobby();
  });
}
function playLobbyIndex(i: number, gen: number) {
  if (!lobbyOn || gen !== lobbyGen || !ctx || !lobbyBus) return;
  announce(i);
  stopPlay(lobbyCur, 0.35); lobbyCur = null;
  const nBars = lobbyBars(i), barDur = 240 / lobbyBpm(i);
  const start = (buf: AudioBuffer | null) => {
    if (!buf || !lobbyOn || gen !== lobbyGen || !ctx || !lobbyBus) return;
    const t0 = ctx.currentTime + 0.05;
    const g = ctx.createGain();
    // masuk lembut (1 birama) & keluar memudar di 2 birama terakhir — durasi SAMA untuk semua lagu
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(1, t0 + Math.min(2, barDur));
    g.gain.setValueAtTime(1, t0 + (nBars - 2) * barDur); g.gain.linearRampToValueAtTime(0.0001, t0 + LOBBY_TRACK_SECONDS + 1.2);
    g.connect(lobbyBus);
    const pl: LobbyPlay = { i, gen, t0, next: chunkEnd(0, nBars), nBars, barDur, g, srcs: [], busy: false, done: false, dur: LOBBY_TRACK_SECONDS };
    lobbyCur = pl;
    scheduleChunk(pl, buf, 0);
    useLobby.setState({ playing: true });
    pumpLobby();
  };
  const hit = firstChunk.get(i);
  if (hit) start(hit);
  else { useLobby.setState({ playing: false }); void getFirstChunk(i).then(start); }
}
export function startLobbyMusic() {
  initAudio();
  if (!ctx || !master || !musicEnabled) return;
  if (ctx.state === "suspended") void ctx.resume();
  if (lobbyOn && lobbyBus) {
    lobbyBus.gain.cancelScheduledValues(ctx.currentTime);
    lobbyBus.gain.setTargetAtTime(0.9, ctx.currentTime, 0.4);
    return;
  }
  lobbyOn = true;
  const gen = ++lobbyGen;
  lobbyBus = ctx.createGain();
  lobbyBus.gain.setValueAtTime(0.0001, ctx.currentTime);
  lobbyBus.gain.linearRampToValueAtTime(0.9, ctx.currentTime + 1.2);
  lobbyBus.connect(master);
  if (!lobbyPump) lobbyPump = setInterval(pumpLobby, 250);
  const f = fixedTrack();
  playLobbyIndex(f >= 0 ? f : useLobby.getState().track, gen);
}
/** Putar lagu lobby tertentu sekarang juga (dari Pengaturan / tombol lagu di lobby). */
export function playLobbyTrack(i: number) {
  const idx = ((i % LOBBY_TRACK_COUNT) + LOBBY_TRACK_COUNT) % LOBBY_TRACK_COUNT;
  if (!lobbyOn) { announce(idx); startLobbyMusic(); return; }
  lobbyGen++;
  playLobbyIndex(idx, lobbyGen);
}
/** Lagu berikut (+1) / sebelumnya (-1). */
export function skipLobbyTrack(dir: 1 | -1) { playLobbyTrack(useLobby.getState().track + dir); }
export function stopLobbyMusic(fade = 0.8) {
  if (!lobbyOn) return;
  lobbyOn = false; lobbyGen++;
  const bus = lobbyBus, f = Math.max(0.05, fade);
  stopPlay(lobbyCur, f); lobbyCur = null;
  if (lobbyPump) { clearInterval(lobbyPump); lobbyPump = null; }
  firstChunk.clear();   // bebaskan memori untuk gameplay HD; disiapkan ulang saat kembali ke lobby
  lobbyBus = null;
  useLobby.setState({ playing: false });
  if (!ctx || !bus) return;
  const t = ctx.currentTime;
  bus.gain.cancelScheduledValues(t);
  bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), t);
  bus.gain.linearRampToValueAtTime(0.0001, t + f);
  setTimeout(() => { try { bus.disconnect(); } catch { /* sudah terputus */ } }, f * 1000 + 300);
}
export function isLobbyMusicPlaying() {
  return lobbyOn && !!ctx && ctx.state === "running";
}
// ================================================================ REVISI v31: SUASANA KOTA URUK (AMBIENCE)
// Lapisan suara latar saat Jelajah Uruk: angin gurun, aliran Sungai Eufrat, gumam & langkah warga, keramaian pasar
// (dentang tembaga, ketuk peti, seruan pedagang jauh) dan jangkrik malam. Semua PROSEDURAL — tiap lapisan di-render
// SEKALI ke buffer loop pendek (24 kHz, mono, sambungan di-crossfade) lalu diputar berulang → beban CPU ~nol.
// Volume tiap lapisan dicampur halus dari posisi pemain (dekat sungai / pasar / kerumunan) & jam kota.
interface UrukAmb { out: GainNode; g: Record<AmbKey, GainNode>; srcs: AudioBufferSourceNode[]; want: Record<AmbKey, number>; offT: number }
type AmbKey = "wind" | "river" | "crowd" | "market" | "night";
const AMB_SR = 24000;
// REVISI v34: jangkrik 0.1 → 0.045 (latar pelan, tidak mengganggu eksplorasi)
const AMB_LEVEL: Record<AmbKey, number> = { wind: 0.16, river: 0.26, crowd: 0.24, market: 0.17, night: 0.045 };
let amb: UrukAmb | null = null;
function ambRand(seed: number) { let s = seed >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }
/** buffer loop: fn mengisi `len + fade` sampel; ekor di-crossfade ke awal → loop tanpa "klik" */
function ambLoop(c: AudioContext, sec: number, fn: (d: Float32Array, sr: number) => void) {
  const len = Math.floor(sec * AMB_SR), F = Math.floor(0.25 * AMB_SR);
  const raw = new Float32Array(len + F);
  fn(raw, AMB_SR);
  let peak = 0;
  for (let i = 0; i < raw.length; i++) peak = Math.max(peak, Math.abs(raw[i]!));
  const k = peak > 0 ? 0.9 / peak : 1;
  const b = c.createBuffer(1, len, AMB_SR), d = b.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = raw[i]! * k;
  for (let i = 0; i < F; i++) { const u = i / F; d[i] = (raw[i]! * u + raw[len + i]! * (1 - u)) * k; }
  return b;
}
function buildUrukAmb(c: AudioContext, dest: AudioNode): UrukAmb {
  const out = c.createGain(); out.gain.value = 1; out.connect(dest);
  const srcs: AudioBufferSourceNode[] = [];
  const g = {} as Record<AmbKey, GainNode>;
  const chain = (key: AmbKey, buf: AudioBuffer, filters: BiquadFilterNode[]) => {
    const s = c.createBufferSource(); s.buffer = buf; s.loop = true;
    const gn = c.createGain(); gn.gain.value = 0;
    let n: AudioNode = s; for (const f of filters) { n.connect(f); n = f; }
    n.connect(gn); gn.connect(out); s.start(c.currentTime + Math.random() * 0.05);
    srcs.push(s); g[key] = gn;
  };
  const bq = (type: BiquadFilterType, f: number, q = 0.7) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
  // 1 · angin gurun: noise cokelat + hembusan (siklus bulat dalam loop)
  const windB = ambLoop(c, 7.2, (d, sr) => {
    const r = ambRand(11); let y = 0; const L = 7.2 * sr;
    for (let i = 0; i < d.length; i++) {
      y = y * 0.985 + (r() * 2 - 1) * 0.06;
      const u = (i % L) / L, gust = 0.55 + 0.3 * Math.sin(u * Math.PI * 2 * 2) + 0.15 * Math.sin(u * Math.PI * 2 * 5 + 1);
      d[i] = y * gust;
    }
  });
  chain("wind", windB, [bq("lowpass", 620), bq("highpass", 60)]);
  // 2 · sungai: desis air + gelembung kecil (sinus naik cepat, meluruh)
  const riverB = ambLoop(c, 6.1, (d, sr) => {
    const r = ambRand(23); let lp = 0;
    for (let i = 0; i < d.length; i++) { lp = lp * 0.6 + (r() * 2 - 1) * 0.4; d[i] = lp * 0.5; }
    for (let b = 0; b < 46; b++) {
      const s0 = Math.floor(r() * (d.length - sr * 0.08)), f0 = 380 + r() * 700, dur = 0.02 + r() * 0.05, a = 0.25 + r() * 0.35;
      let ph = 0;
      for (let j = 0; j < dur * sr; j++) { const u = j / (dur * sr); ph += (2 * Math.PI * f0 * (1 + u * 0.9)) / sr; d[s0 + j]! += Math.sin(ph) * a * Math.sin(Math.PI * u) * (1 - u); }
    }
  });
  chain("river", riverB, [bq("bandpass", 950, 0.5), bq("lowpass", 2600)]);
  // 3 · gumam warga + langkah sandal di jalan bata
  const crowdB = ambLoop(c, 8.3, (d, sr) => {
    const r = ambRand(37);
    for (let v = 0; v < 9; v++) {
      const f0 = 105 + r() * 150; let t0 = r() * 0.6;
      while (t0 < d.length / sr - 0.3) {
        const syl = 0.09 + r() * 0.2, s0 = Math.floor(t0 * sr), n = Math.floor(syl * sr), pitch = f0 * (0.92 + r() * 0.2), amp = 0.12 + r() * 0.14;
        let ph = 0;
        for (let j = 0; j < n && s0 + j < d.length; j++) {
          const u = j / n, e = Math.sin(Math.PI * u) ** 1.5; ph += (2 * Math.PI * pitch * (1 + 0.04 * Math.sin(u * 6))) / sr;
          d[s0 + j]! += (Math.sin(ph) + 0.5 * Math.sin(2 * ph) + 0.3 * Math.sin(3 * ph + 0.4) + 0.18 * Math.sin(5 * ph)) * e * amp;
        }
        t0 += syl + (r() < 0.25 ? 0.4 + r() * 0.9 : 0.02 + r() * 0.08);
      }
    }
    for (let t0 = 0.1; t0 < d.length / sr - 0.1; t0 += 0.22 + r() * 0.35) {
      const s0 = Math.floor(t0 * sr), n = Math.floor(0.06 * sr), f = 70 + r() * 50, a = 0.25 + r() * 0.25;
      for (let j = 0; j < n; j++) { const u = j / n; d[s0 + j]! += (Math.sin((2 * Math.PI * f * j) / sr) * 0.8 + (r() * 2 - 1) * 0.35) * a * (1 - u) ** 3; }
    }
  });
  chain("crowd", crowdB, [bq("bandpass", 620, 0.55), bq("lowpass", 1900)]);
  // 4 · pasar: dentang tembaga, ketuk peti kayu, seruan pedagang di kejauhan
  const marketB = ambLoop(c, 9.4, (d, sr) => {
    const r = ambRand(53);
    for (let k = 0; k < 9; k++) {
      const s0 = Math.floor(r() * (d.length - sr * 0.6)), base = 1700 + r() * 900, a = 0.18 + r() * 0.2;
      for (let j = 0; j < 0.55 * sr; j++) { const tt = j / sr, e = Math.exp(-tt * 9); d[s0 + j]! += (Math.sin(2 * Math.PI * base * tt) + 0.6 * Math.sin(2 * Math.PI * base * 2.76 * tt) + 0.35 * Math.sin(2 * Math.PI * base * 5.4 * tt)) * e * a; }
    }
    for (let k = 0; k < 7; k++) {
      const s0 = Math.floor(r() * (d.length - sr * 0.1)), f = 220 + r() * 160, a = 0.3 + r() * 0.2;
      for (let j = 0; j < 0.08 * sr; j++) { const tt = j / sr; d[s0 + j]! += (Math.sin(2 * Math.PI * f * tt) + (r() * 2 - 1) * 0.5) * Math.exp(-tt * 55) * a; }
    }
    for (let k = 0; k < 3; k++) {
      const s0 = Math.floor(r() * (d.length - sr * 1.3)), f0 = 190 + r() * 110, dur = 0.8 + r() * 0.4, a = 0.12;
      let ph = 0;
      for (let j = 0; j < dur * sr; j++) { const u = j / (dur * sr), f = f0 * (1 + 0.18 * Math.sin(u * Math.PI) - 0.1 * u); ph += (2 * Math.PI * f) / sr; const e = Math.min(1, u * 8) * (1 - u) ** 1.2; d[s0 + j]! += (Math.sin(ph) + 0.6 * Math.sin(2 * ph) + 0.4 * Math.sin(3 * ph) + 0.25 * Math.sin(4 * ph)) * e * a; }
    }
  });
  chain("market", marketB, [bq("highpass", 160), bq("lowpass", 5200)]);
  // 5 · jangkrik malam — REVISI v34 (TIDAK MENUSUK TELINGA): dulu 3 sinus murni 4.1–4.9 kHz berbunyi rapat & keras
  //  (nada "bip" tajam). Kini paduan alami dari kejauhan: 7 jangkrik pada jarak berbeda (amplitudo 0.25–1), nada
  //  3.0–3.9 kHz sedikit turun di tiap kerik, amplop kerik lembut (sin²), jeda istirahat acak, + desis halus angin
  //  malam & katak jauh 600 Hz sesekali. Disaring low-pass 4.6 kHz & dicampur pelan.
  const nightB = ambLoop(c, 11.7, (d, sr) => {
    const r = ambRand(71);
    const T = d.length / sr;
    for (let c2 = 0; c2 < 7; c2++) {
      const dist = 0.25 + r() * 0.75,
        f = 3000 + r() * 900,
        rate = 0.05 + r() * 0.02; // jarak antar-pulsa dalam satu kerik
      let t0 = r() * 1.2;
      while (t0 < T - 0.6) {
        const s0 = Math.floor(t0 * sr),
          pulses = 2 + Math.floor(r() * 3),
          a = 0.05 * dist * (0.7 + r() * 0.3),
          pl = 0.022 + r() * 0.01;
        for (let p = 0; p < pulses; p++) {
          const n = Math.floor(pl * sr);
          let ph = 0;
          for (let j = 0; j < n; j++) {
            const i2 = s0 + Math.floor(p * rate * sr) + j;
            if (i2 >= d.length) break;
            const u = j / n,
              e = Math.sin(Math.PI * u) ** 2;
            ph += (2 * Math.PI * f * (1 - 0.03 * u)) / sr;
            d[i2]! += (Math.sin(ph) + 0.18 * Math.sin(2 * ph)) * e * a;
          }
        }
        // istirahat: kadang singkat, kadang panjang (tidak berirama mesin)
        t0 += 0.6 + r() * 1.1 + (r() < 0.25 ? 1.2 + r() * 2 : 0);
      }
    }
    // katak jauh: dengkur rendah lembut 2–3 kali dalam satu loop
    for (let k = 0; k < 3; k++) {
      const s0 = Math.floor((0.5 + r() * (T - 1.5)) * sr),
        n = Math.floor(0.18 * sr),
        f = 520 + r() * 160;
      for (let j = 0; j < n && s0 + j < d.length; j++) {
        const u = j / n,
          e = Math.sin(Math.PI * u) * (0.6 + 0.4 * Math.sin(u * 40));
        d[s0 + j]! += Math.sin((2 * Math.PI * f * j) / sr) * e * 0.035;
      }
    }
    // desis lembut malam (mengisi celah, menutup "bip" tunggal)
    let lp = 0;
    for (let i = 0; i < d.length; i++) {
      lp = lp * 0.9 + (r() * 2 - 1) * 0.1;
      d[i]! += lp * 0.025;
    }
  });
  chain("night", nightB, [bq("highpass", 380), bq("lowpass", 4600, 0.5)]);
  return { out, g, srcs, want: { wind: 0, river: 0, crowd: 0, market: 0, night: 0 }, offT: 0 };
}
/** Panggil tiap frame dari loop game. on = sedang Jelajah Uruk; nilai lain 0..1 (dekat sungai, keramaian, pasar, malam, di dalam rumah). */
export function updateUrukAmbience(on: boolean, river = 0, crowd = 0, market = 0, night = 0, indoor = 0, dt = 1 / 60) {
  if (!ctx || !master) return;
  if (!on && !amb) return;
  if (on && !amb) {
    try { amb = buildUrukAmb(ctx, master); } catch { amb = null; return; }
  }
  const A = amb!;
  const out = 1 - indoor * 0.78;
  const w: Record<AmbKey, number> = on
    ? {
        wind: (0.45 + 0.35 * night) * out,
        river: river * out,
        crowd: crowd * (1 - night * 0.7) * out,
        market: market * (1 - night * 0.85) * out,
        night: night * (1 - crowd * 0.5) * out,
      }
    : { wind: 0, river: 0, crowd: 0, market: 0, night: 0 };
  const now = ctx.currentTime;
  for (const k of Object.keys(w) as AmbKey[]) {
    const v = Math.min(1, Math.max(0, w[k])) * AMB_LEVEL[k];
    if (Math.abs(v - A.want[k]) > 0.004) { A.want[k] = v; A.g[k].gain.setTargetAtTime(v, now, 0.7); }
  }
  // lama tidak menjelajah → node dilepas (hemat CPU & memori)
  A.offT = on ? 0 : A.offT + dt;
  if (A.offT > 4) {
    for (const s of A.srcs) { try { s.stop(); } catch { /* sudah berhenti */ } s.disconnect(); }
    A.out.disconnect();
    amb = null;
  }
}