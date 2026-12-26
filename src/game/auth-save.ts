// src/game/auth-save.ts

const KING_KEY = "skyfrost_gilgamesh_unlocked";

/** Gilgamesh (Sovereign) terbuka permanen setelah Trial of Humanity (Lantai 101) dimenangkan. */
export function isKingUnlocked(): boolean {
  try { return localStorage.getItem(KING_KEY) === "1"; } catch { return false; }
}
export function unlockKing() {
  try { localStorage.setItem(KING_KEY, "1"); } catch { /* penyimpanan tidak tersedia */ }
}





