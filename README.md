# ANIMAL WORLD

Game edukasi interaktif untuk anak usia 5–7 tahun (belajar kosakata hewan Bahasa Inggris, berhitung 1–10, menebak suara, dan memori kartu). Seluruh aset gambar dan audio bersifat lokal (tidak bergantung pada CDN/aset eksternal).

## Struktur Folder
```text
ANIMAL-WORLD/
├── index.html
├── css/
├── js/
├── assets/
├── data/
└── README.md
```

## Cara Menjalankan Game (PC / Desktop)
1. Ekstrak ZIP sehingga muncul folder `ANIMAL-WORLD/`.
2. Jalankan HTTP server lokal di dalam folder `ANIMAL-WORLD/` (**jangan** membuka `index.html` langsung lewat `file://`, karena ES Module dan `fetch('./data/questions.json')` membutuhkan protokol HTTP):
   - Python: `python -m http.server 8080`
   - Node.js: `npx serve .`
3. Buka `http://localhost:8080` di browser.

## Cara Menjalankan di Android
- **Melalui jaringan lokal (LAN):** Jalankan server HTTP di PC, pastikan HP Android di Wi-Fi yang sama, lalu buka `http://<IP-PC>:8080`.
- **WebView / PWA lokal:** Layar dapat diuji dalam mode *portrait* maupun *landscape* melalui browser Android modern.

## Keterbatasan Penyimpanan Lokal
- Progres bintang, koin, koleksi hewan, dan pengaturan audio disimpan di `localStorage` perangkat (`animal_world_progress_v1`, `animal_world_collection_v1`, `animal_world_settings_v1`).
- Data bersifat lokal per browser/profil: menghapus *site data* atau memakai mode *Incognito/Private* akan menghapus atau mereset progres.
- Tidak ada sinkronisasi awan lintas perangkat.
