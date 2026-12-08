# Dashboard Web PhiMarket

Dashboard analitik penjualan PhiMarket berbasis HTML, CSS, dan JavaScript ES modules tanpa framework dan tanpa langkah build.

## Cara Menjalankan

1. Buka terminal di folder `phimarket-dashboard/`.
2. Jalankan server statis lokal:
   ```powershell
   python -m http.server 8000
   ```
3. Buka `http://localhost:8000` di browser.

## Cara Memperbarui Data

1. Pastikan 8 CSV mentah tersedia di `data/raw/` (atau ekstrak ulang dari `phi_minimart_mysql_v0.1.sql.txt` dengan `python scripts/extract_raw_from_sql.py`).
2. Jalankan pipeline agregasi dan rekonsiliasi dari root proyek:
   ```powershell
   .venv\Scripts\python.exe scripts/build_data.py
   ```
3. Salin hasil agregasi (`fakta_bulanan.csv`, `dim_produk.json`, `dim_cabang.json`, `harian_total.csv`) ke `phimarket-dashboard/data/`.
4. Periksa `data/reconciliation_report.md` untuk memastikan seluruh validasi lulus.

## Struktur Berkas

```text
phimarket-dashboard/
├── index.html
├── README.md
├── css/
│   ├── tokens.css        # Seluruh token warna, tipografi, jarak, dan radius
│   ├── base.css          # Kerangka sidebar, responsif, skeleton, print
│   ├── components.css    # Pita KPI, bar Rp100, panel chart, tabel, filter
│   └── pages.css         # Grid 12 kolom dan gaya spesifik halaman
├── js/
│   ├── main.js           # Inisialisasi, navigasi, filter global, state
│   ├── state.js          # Sinkronisasi URL hash dan localStorage
│   ├── data.js           # Loader CSV/JSON, filter, agregasi bermemo
│   ├── format.js         # Formatter angka/istilah Indonesia & pembaca token
│   ├── insight.js        # Pembuat judul chart berbasis data
│   ├── charts/           # Komponen chart (Chart.js 4.4.1 & SVG/HTML)
│   └── pages/            # Ringkasan, Produk & Jenis, Cabang & Wilayah, Detail Data
└── data/                 # Data pra-agregasi (< 130 KB total)
```
