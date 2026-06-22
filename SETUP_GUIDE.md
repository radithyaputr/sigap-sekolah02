# SIGAP Sekolah - Setup & Troubleshooting Guide

## Quick Start

### Step 1: Install Dependencies
```bash
npm install
```

Jika ada error PowerShell, gunakan Git Bash atau Command Prompt:
```
cmd
cd "c:\tugas tjkt\SIGAP-sekolah"
npm install
```

### Step 2: Run Development Server
```bash
npm run dev
```

Server akan berjalan di: **http://localhost:3000**

### Step 3: Open in Browser
Buka browser dan akses: `http://localhost:3000`

---

## Troubleshooting

### ❌ Error: Cannot find module 'ml-random-forest'
**Solusi:**
```bash
npm install --save ml-random-forest ml-cart ml-confusion-matrix
npm install
```

### ❌ Error: PowerShell execution policy
**Solusi:** Gunakan Command Prompt atau Git Bash:
```bash
# Command Prompt
cmd
cd "c:\tugas tjkt\SIGAP-sekolah"
npm install
npm run dev
```

### ❌ Error: Port 3000 already in use
**Solusi:** Gunakan port berbeda:
```bash
npm run dev -- -p 3001
```
Akses: `http://localhost:3001`

### ❌ Error saat build atau module tidak ditemukan
1. Hapus folder `node_modules`:
   ```bash
   rmdir /s node_modules
   # atau
   rm -r node_modules
   ```

2. Hapus file lock:
   ```bash
   del package-lock.json
   ```

3. Install ulang:
   ```bash
   npm install
   ```

### ❌ Halaman blank atau error di browser
**Cek di Developer Console (F12) untuk error messages.**

Kemungkinan penyebab:
- ML training tidak selesai (tunggu 10-30 detik)
- Browser tidak support WebGL atau Web Workers
- Module ml-random-forest tidak terbaca

**Solusi:**
1. Buka Developer Console (F12)
2. Lihat error message yang muncul
3. Kirimkan error message tersebut untuk dianalisis

---

## Struktur Proyek

```
src/
├── app/
│   ├── page.js              → Dashboard utama
│   ├── analisis/page.js     → Analisis siswa
│   ├── sandbox/page.js      → AI Sandbox & testing
│   └── layout.js            → Root layout
├── components/
│   ├── MLProvider.js        → ML context & training logic
│   ├── Sidebar.js           → Navigation
│   └── [otros components]
├── lib/
│   └── mlEngine.js          → ML training & prediction
└── data/
    └── dataset.js           → Data generation & features
```

## Fitur Utama

✅ **Dashboard** - Statistik siswa dan visualisasi risiko
✅ **Analisis Siswa** - Prediksi detail dan rekomendasi intervensi
✅ **AI Sandbox** - Testing model dengan parameter berbeda
✅ **Real-time ML** - Training Random Forest di browser (3000+ records)

---

## System Requirements

- Node.js 18+ (check: `node --version`)
- npm 9+ (check: `npm --version`)
- Modern browser dengan JavaScript enabled

---

## Catatan Penting

⚠️ **Model Training:**
- ML model dilatih saat aplikasi pertama kali dibuka
- Training membutuhkan waktu 10-30 detik pada komputer biasa
- Tidak perlu khawatir jika loading terasa lama di awal

⚠️ **Data:**
- Semua data disimpan di browser (localStorage)
- Data hilang jika cache browser dihapus
- Aman dari sisi privasi

---

## Perlu Bantuan?

Jika error masih berlanjut:
1. Buka Developer Console (F12)
2. Catat error message yang terlihat
3. Jalankan perintah ini di terminal:
   ```bash
   npm run build
   ```
4. Kirimkan error output untuk dianalisis lebih lanjut

