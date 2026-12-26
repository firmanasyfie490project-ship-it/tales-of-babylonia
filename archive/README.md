# Arsip aset (tidak ikut dimuat game)

Folder ini berada di luar `src/`, jadi tidak ikut di-bundle, di-typecheck, maupun diuji.

`floors-and-world-bosses/` menyimpan salinan utuh sistem lantai lama sebelum dihapus:

- `scene/`: arena tiap wilayah (salju, kawah, Tiongkok, Persia, Nusantara, Jepang, Uruk Lantai 61),
  model World Boss (Cerberus, Agni, Qin, Cyrus, Gajah Mada, Oda, Gilgamesh), mini boss, musuh biasa,
  efek jurus boss, serta `world.ts`, `entities.ts`, `bosses.ts` lama yang merangkainya.
- `engine.ts`, `rules.ts`: simulasi & aturan lama (gelombang musuh, chapter, AI mini boss dan World Boss monster).

Impor di dalam file-file ini masih relatif ke `src/game`. Untuk memakainya lagi, salin file yang dibutuhkan
kembali ke `src/game/` dan sambungkan lewat `import()` dinamis supaya baru dimuat saat dunianya dibuka.
