// ============================================================
// SIGAP Sekolah — Dataset Generator
// Generates 3000 realistic Indonesian student records
// for dropout risk prediction training
// ============================================================

// Seeded PRNG (Mulberry32) for deterministic data
function mulberry32(seed) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NAMA_DEPAN_L = [
  'Budi', 'Andi', 'Rizky', 'Dimas', 'Fajar', 'Ahmad', 'Hendra', 'Ilham',
  'Joko', 'Kevin', 'Lukman', 'Muhammad', 'Naufal', 'Oscar', 'Putra',
  'Rafi', 'Satria', 'Taufik', 'Umar', 'Vino', 'Wahyu', 'Yusuf', 'Zainal',
  'Arif', 'Bagus', 'Cahyo', 'Deni', 'Eko', 'Faisal', 'Galih', 'Habib',
  'Irfan', 'Jefri', 'Krisna', 'Lutfi', 'Maulana', 'Nanda', 'Oki', 'Prasetyo',
  'Rangga', 'Surya', 'Teguh', 'Ulil', 'Valdi', 'Wawan', 'Yogi', 'Zaki',
  'Aditya', 'Bayu', 'Candra', 'Daffa', 'Erlangga', 'Farhan', 'Gilang',
  'Hasan', 'Ikhsan', 'Jihan', 'Kurnia', 'Leo', 'Mukti', 'Nur', 'Okta',
  'Pandu', 'Ridwan', 'Sandi', 'Tomi', 'Udin', 'Viktor', 'Wisnu', 'Yoga',
];

const NAMA_DEPAN_P = [
  'Siti', 'Dewi', 'Rina', 'Ani', 'Putri', 'Lestari', 'Wulan', 'Indah',
  'Nurul', 'Fitri', 'Ayu', 'Bunga', 'Citra', 'Diana', 'Eka', 'Fani',
  'Gita', 'Hani', 'Ira', 'Julia', 'Kartika', 'Laila', 'Maya', 'Nita',
  'Oktavia', 'Pipit', 'Ratna', 'Sari', 'Tia', 'Umi', 'Vera', 'Winda',
  'Yanti', 'Zahra', 'Anisa', 'Bella', 'Cantika', 'Dian', 'Elsa', 'Fira',
  'Gina', 'Hasna', 'Intan', 'Jasmine', 'Kirana', 'Linda', 'Melati', 'Nabila',
  'Olive', 'Puspita', 'Ririn', 'Salma', 'Tiara', 'Utari', 'Vina', 'Widya',
  'Yolanda', 'Zulfa', 'Amelia', 'Bintang', 'Chelsea', 'Dinda', 'Eva', 'Farah',
];

const NAMA_BELAKANG = [
  'Santoso', 'Wijaya', 'Pratama', 'Saputra', 'Hidayat', 'Nugroho', 'Susanto',
  'Kurniawan', 'Setiawan', 'Ramadhan', 'Permana', 'Putra', 'Wibowo', 'Suherman',
  'Firmansyah', 'Hakim', 'Prabowo', 'Gunawan', 'Hartono', 'Suryadi',
  'Budiman', 'Maulana', 'Fadillah', 'Utama', 'Hermawan', 'Prasetya',
  'Laksana', 'Mahendra', 'Saputri', 'Handayani', 'Sulistyowati', 'Rahayu',
  'Anggraini', 'Purnama', 'Kusuma', 'Wardani', 'Septiani', 'Febrianti',
  'Aprilia', 'Mulyadi', 'Syahputra', 'Siregar', 'Nasution', 'Harahap',
  'Lubis', 'Panjaitan', 'Simbolon', 'Manurung', 'Simanjuntak', 'Hutabarat',
  'Sitorus', 'Sinaga', 'Tampubolon', 'Napitupulu', 'Sirait', 'Aritonang',
  'Abdullah', 'Hamzah', 'Ismail', 'Ibrahim', 'Yusuf', 'Hasan', 'Usman',
];

const KELAS_SMP = ['VII-A', 'VII-B', 'VII-C', 'VIII-A', 'VIII-B', 'VIII-C', 'IX-A', 'IX-B', 'IX-C'];
const KELAS_SMA = ['X-A', 'X-B', 'X-C', 'XI-IPA', 'XI-IPS', 'XI-A', 'XII-IPA', 'XII-IPS', 'XII-A'];

const JENIS_PELANGGARAN = [
  'terlambat', 'bolos', 'tidak mengerjakan tugas', 'merokok',
  'berkelahi', 'tidak berseragam', 'membawa HP', 'tidur di kelas',
  'merusak fasilitas', 'bullying', 'cabut dari sekolah', 'tidak sopan kepada guru',
];

function pick(arr, rng) {
  return arr[Math.floor(rng() * arr.length)];
}

function randInt(min, max, rng) {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function randFloat(min, max, rng) {
  return rng() * (max - min) + min;
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function generateSingleStudent(id, rng) {
  const jenisKelamin = rng() > 0.5 ? 'L' : 'P';
  const namaDepan = jenisKelamin === 'L' ? pick(NAMA_DEPAN_L, rng) : pick(NAMA_DEPAN_P, rng);
  const namaBelakang = pick(NAMA_BELAKANG, rng);
  const nama = `${namaDepan} ${namaBelakang}`;

  const jenjang = rng() > 0.5 ? 'SMP' : 'SMA';
  const kelas = jenjang === 'SMP' ? pick(KELAS_SMP, rng) : pick(KELAS_SMA, rng);

  // --- Socio-economic factors (drive risk) ---
  // kondisiEkonomi: 1=mampu, 2=menengah, 3=kurang mampu
  const ekonomiRoll = rng();
  const kondisiEkonomi = ekonomiRoll < 0.35 ? 1 : ekonomiRoll < 0.7 ? 2 : 3;

  // pendidikanOrtu: 1=S1+, 2=SMA, 3=SMP, 4=SD/tidak sekolah
  const pendidikanOrtu =
    kondisiEkonomi === 1
      ? (rng() < 0.6 ? 1 : 2)
      : kondisiEkonomi === 2
        ? (rng() < 0.3 ? 1 : rng() < 0.7 ? 2 : 3)
        : (rng() < 0.1 ? 2 : rng() < 0.5 ? 3 : 4);

  const statusOrtuRoll = rng();
  const statusOrtu =
    statusOrtuRoll < 0.7 ? 'lengkap' : statusOrtuRoll < 0.9 ? 'single_parent' : 'yatim_piatu';

  const jumlahSaudara = kondisiEkonomi === 3 ? randInt(2, 6, rng) : randInt(0, 3, rng);

  // KIP/PIP — strongly correlated with ekonomi
  const penerimaKIP =
    kondisiEkonomi === 3 ? rng() < 0.75
      : kondisiEkonomi === 2 ? rng() < 0.25
        : rng() < 0.05;

  // jarakRumahKm
  const jarakRumahKm = parseFloat(
    (kondisiEkonomi === 3 ? randFloat(3, 25, rng) : randFloat(0.5, 12, rng)).toFixed(1)
  );

  // --- Risk base score from socio-economic ---
  let riskBase = 0;
  riskBase += kondisiEkonomi === 3 ? 20 : kondisiEkonomi === 2 ? 8 : 0;
  riskBase += pendidikanOrtu >= 3 ? 10 : pendidikanOrtu === 2 ? 3 : 0;
  riskBase += statusOrtu === 'yatim_piatu' ? 15 : statusOrtu === 'single_parent' ? 7 : 0;
  riskBase += jarakRumahKm > 15 ? 10 : jarakRumahKm > 8 ? 5 : 0;
  riskBase += jumlahSaudara > 4 ? 5 : 0;

  // Add noise
  riskBase += randFloat(-5, 5, rng);

  // --- Academic factors (influenced by risk base) ---
  // Higher risk base → lower attendance & grades
  const attendanceBase = clamp(95 - riskBase * 0.8 + randFloat(-10, 10, rng), 40, 100);
  const kehadiran = parseFloat(attendanceBase.toFixed(1));

  const gradeBase = clamp(85 - riskBase * 0.6 + randFloat(-12, 12, rng), 25, 98);
  const nilaiRataRata = parseFloat(gradeBase.toFixed(1));

  // nilaiTurun — more likely if risk is high
  const nilaiTurun = rng() < (riskBase > 30 ? 0.7 : riskBase > 15 ? 0.35 : 0.1);

  // Pelanggaran — correlated with risk
  const pelanggaranBase = riskBase > 30
    ? randInt(3, 15, rng)
    : riskBase > 15
      ? randInt(1, 6, rng)
      : randInt(0, 2, rng);
  const jumlahPelanggaran = pelanggaranBase;

  const jenisPelanggaranList = [];
  const numJenis = Math.min(jumlahPelanggaran, 4);
  const pelanggaranPool = [...JENIS_PELANGGARAN];
  for (let i = 0; i < numJenis; i++) {
    const idx = Math.floor(rng() * pelanggaranPool.length);
    jenisPelanggaranList.push(pelanggaranPool.splice(idx, 1)[0]);
  }

  // --- Compute final risk score ---
  let skorRisiko = 0;
  // Kehadiran (weight ~30%)
  skorRisiko += (100 - kehadiran) * 0.9;
  // Nilai (weight ~25%)
  skorRisiko += (100 - nilaiRataRata) * 0.5;
  // Nilai turun (weight ~8%)
  skorRisiko += nilaiTurun ? 12 : 0;
  // Ekonomi (weight ~15%)
  skorRisiko += kondisiEkonomi === 3 ? 18 : kondisiEkonomi === 2 ? 6 : 0;
  // Pelanggaran (weight ~10%)
  skorRisiko += jumlahPelanggaran * 2.5;
  // Jarak (weight ~5%)
  skorRisiko += jarakRumahKm > 15 ? 8 : jarakRumahKm > 8 ? 4 : 0;
  // Status ortu (weight ~5%)
  skorRisiko += statusOrtu === 'yatim_piatu' ? 10 : statusOrtu === 'single_parent' ? 5 : 0;
  // Pendidikan ortu
  skorRisiko += pendidikanOrtu >= 3 ? 6 : 0;
  // KIP
  skorRisiko += penerimaKIP ? 3 : 0;
  // Noise
  skorRisiko += randFloat(-3, 3, rng);

  skorRisiko = parseFloat(clamp(skorRisiko, 0, 100).toFixed(1));

  // Label: 0=aman, 1=waspada, 2=berisiko
  const label = skorRisiko >= 65 ? 2 : skorRisiko >= 40 ? 1 : 0;
  const status = label === 2 ? 'berisiko' : label === 1 ? 'waspada' : 'aman';

  // --- Time series (6 months) ---
  const riwayatKehadiran6Bulan = [];
  const riwayatNilai6Bulan = [];
  let kAcc = kehadiran + randFloat(3, 8, rng); // started higher
  let nAcc = nilaiRataRata + randFloat(2, 6, rng);
  for (let m = 0; m < 6; m++) {
    riwayatKehadiran6Bulan.push(parseFloat(clamp(kAcc, 40, 100).toFixed(1)));
    riwayatNilai6Bulan.push(parseFloat(clamp(nAcc, 25, 98).toFixed(1)));
    if (label === 2) {
      kAcc -= randFloat(1, 4, rng);
      nAcc -= randFloat(0.5, 3, rng);
    } else if (label === 1) {
      kAcc -= randFloat(0, 2, rng);
      nAcc -= randFloat(0, 1.5, rng);
    } else {
      kAcc += randFloat(-1, 1, rng);
      nAcc += randFloat(-0.5, 0.5, rng);
    }
  }

  return {
    id,
    nama,
    jenisKelamin,
    jenjang,
    kelas,
    kehadiran,
    nilaiRataRata,
    nilaiTurun,
    jumlahPelanggaran,
    jenisPelanggaran: jenisPelanggaranList,
    kondisiEkonomi,
    penerimaKIP,
    jarakRumahKm,
    pendidikanOrtu,
    statusOrtu,
    jumlahSaudara,
    skorRisiko,
    status,
    label,
    riwayatKehadiran6Bulan,
    riwayatNilai6Bulan,
  };
}

// ============================================================
// Generate the full dataset
// ============================================================
export function generateDataset(count = 3000, seed = 42) {
  const rng = mulberry32(seed);
  const data = [];
  for (let i = 1; i <= count; i++) {
    data.push(generateSingleStudent(i, rng));
  }
  return data;
}

// Pre-generated dataset (cached)
let _cachedDataset = null;
export function getDataset() {
  if (!_cachedDataset) {
    _cachedDataset = generateDataset(3000, 42);
  }
  return _cachedDataset;
}

// Feature names used for ML
export const FEATURE_NAMES = [
  'kehadiran',
  'nilaiRataRata',
  'nilaiTurun',
  'jumlahPelanggaran',
  'kondisiEkonomi',
  'penerimaKIP',
  'jarakRumahKm',
  'pendidikanOrtu',
  'statusOrtu',
  'jumlahSaudara',
];

export const FEATURE_LABELS = {
  kehadiran: 'Kehadiran (%)',
  nilaiRataRata: 'Nilai Rata-rata',
  nilaiTurun: 'Nilai Menurun',
  jumlahPelanggaran: 'Jumlah Pelanggaran',
  kondisiEkonomi: 'Kondisi Ekonomi',
  penerimaKIP: 'Penerima KIP/PIP',
  jarakRumahKm: 'Jarak Rumah (km)',
  pendidikanOrtu: 'Pendidikan Orang Tua',
  statusOrtu: 'Status Orang Tua',
  jumlahSaudara: 'Jumlah Saudara',
};

export const STATUS_LABELS = {
  0: 'Aman',
  1: 'Waspada',
  2: 'Berisiko Tinggi',
};

export const KONDISI_EKONOMI_LABELS = {
  1: 'Mampu',
  2: 'Menengah',
  3: 'Kurang Mampu',
};

export const PENDIDIKAN_ORTU_LABELS = {
  1: 'S1 ke atas',
  2: 'SMA/SMK',
  3: 'SMP',
  4: 'SD / Tidak Sekolah',
};

export const STATUS_ORTU_LABELS = {
  lengkap: 'Lengkap',
  single_parent: 'Single Parent',
  yatim_piatu: 'Yatim Piatu',
};

// Extract numeric features from a student record
export function extractFeatures(siswa) {
  return [
    siswa.kehadiran,
    siswa.nilaiRataRata,
    siswa.nilaiTurun ? 1 : 0,
    siswa.jumlahPelanggaran,
    siswa.kondisiEkonomi,
    siswa.penerimaKIP ? 1 : 0,
    siswa.jarakRumahKm,
    siswa.pendidikanOrtu,
    siswa.statusOrtu === 'yatim_piatu' ? 3 : siswa.statusOrtu === 'single_parent' ? 2 : 1,
    siswa.jumlahSaudara,
  ];
}

// Aggregate statistics (cached per dataset reference)
let _statsCache = { ref: null, result: null };

export function getStatistics(dataset) {
  if (_statsCache.ref === dataset) return _statsCache.result;

  const total = dataset.length;
  const aman = dataset.filter((s) => s.label === 0).length;
  const waspada = dataset.filter((s) => s.label === 1).length;
  const berisiko = dataset.filter((s) => s.label === 2).length;

  _statsCache = { ref: dataset, result: { total, aman, waspada, berisiko } };
  return _statsCache.result;
}

let _trendCache = { ref: null, result: null };

// Get trend data for chart (aggregate over 6 months)
export function getTrendData(dataset) {
  if (_trendCache.ref === dataset) return _trendCache.result;

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun'];
  const len = dataset.length;
  const result = months.map((bulan, i) => {
    let sumKehadiran = 0;
    let berisiko = 0;
    let waspada = 0;

    for (const s of dataset) {
      const keh = s.riwayatKehadiran6Bulan?.[i] ?? s.kehadiran;
      sumKehadiran += keh;
      if (keh < 75) berisiko++;
      else if (keh < 85) waspada++;
    }

    return {
      bulan,
      berisiko,
      waspada,
      avgKehadiran: parseFloat((sumKehadiran / len).toFixed(1)),
    };
  });

  _trendCache = { ref: dataset, result };
  return result;
}

// Get top N at-risk students sorted by risk score desc
export function getTopRisiko(dataset, n = 5) {
  return [...dataset].sort((a, b) => b.skorRisiko - a.skorRisiko).slice(0, n);
}
