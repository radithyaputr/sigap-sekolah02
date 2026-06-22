// ============================================================
// SIGAP Sekolah — ML Engine
// Real Random Forest training using ml-random-forest (ml.js)
// Trains on 3000 student records in the browser
// ============================================================

import { RandomForestClassifier } from 'ml-random-forest';
import { getDataset, extractFeatures, FEATURE_NAMES, FEATURE_LABELS } from '@/data/dataset';

// ============================================================
// Data Preparation
// ============================================================

function shuffleArray(arr, seed = 42) {
  const shuffled = [...arr];
  let m = shuffled.length;
  let t, i;
  // Simple seeded shuffle
  let s = seed;
  const rng = () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
  while (m) {
    i = Math.floor(rng() * m--);
    t = shuffled[m];
    shuffled[m] = shuffled[i];
    shuffled[i] = t;
  }
  return shuffled;
}

function splitData(dataset, testRatio = 0.2) {
  const shuffled = shuffleArray(dataset);
  const splitIdx = Math.floor(shuffled.length * (1 - testRatio));
  return {
    train: shuffled.slice(0, splitIdx),
    test: shuffled.slice(splitIdx),
  };
}

export function applyWeights(features, weights) {
  if (!weights) return features;
  // weights = { kehadiran: 0-100, nilaiAkademik: 0-100, kondisiEkonomi: 0-100 }
  // Map weights to feature indices
  const wKehadiran = (weights.kehadiran ?? 70) / 70; // normalize to ~1.0 at default
  const wNilai = (weights.nilaiAkademik ?? 60) / 60;
  const wEkonomi = (weights.kondisiEkonomi ?? 50) / 50;

  return features.map((row) => {
    const weighted = [...row];
    weighted[0] *= wKehadiran;   // kehadiran
    weighted[1] *= wNilai;       // nilaiRataRata
    weighted[2] *= wNilai;       // nilaiTurun
    weighted[3] *= wKehadiran;   // jumlahPelanggaran (correlated with attendance behavior)
    weighted[4] *= wEkonomi;     // kondisiEkonomi
    weighted[5] *= wEkonomi;     // penerimaKIP
    weighted[6] *= wEkonomi;     // jarakRumahKm
    weighted[7] *= wEkonomi;     // pendidikanOrtu
    weighted[8] *= wEkonomi;     // statusOrtu
    weighted[9] *= wEkonomi;     // jumlahSaudara
    return weighted;
  });
}

// ============================================================
// Metrics Calculation
// ============================================================

function calculateMetrics(yTrue, yPred, numClasses = 3) {
  const n = yTrue.length;
  let correct = 0;

  // Confusion matrix
  const confMatrix = Array.from({ length: numClasses }, () => Array(numClasses).fill(0));

  for (let i = 0; i < n; i++) {
    confMatrix[yTrue[i]][yPred[i]]++;
    if (yTrue[i] === yPred[i]) correct++;
  }

  const accuracy = correct / n;

  // Per-class precision, recall, f1
  const perClass = [];
  for (let c = 0; c < numClasses; c++) {
    const tp = confMatrix[c][c];
    const fp = confMatrix.reduce((sum, row, i) => (i !== c ? sum + row[c] : sum), 0);
    const fn = confMatrix[c].reduce((sum, v, i) => (i !== c ? sum + v : sum), 0);
    const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
    const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
    const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
    perClass.push({ precision, recall, f1 });
  }

  // Macro averages
  const macroPrecision = perClass.reduce((s, c) => s + c.precision, 0) / numClasses;
  const macroRecall = perClass.reduce((s, c) => s + c.recall, 0) / numClasses;
  const macroF1 = perClass.reduce((s, c) => s + c.f1, 0) / numClasses;

  // Weighted averages (by class count in true labels)
  const classCounts = Array(numClasses).fill(0);
  yTrue.forEach((y) => classCounts[y]++);
  const weightedRecall = perClass.reduce((s, c, i) => s + c.recall * classCounts[i], 0) / n;

  return {
    accuracy: parseFloat((accuracy * 100).toFixed(1)),
    precision: parseFloat((macroPrecision * 100).toFixed(1)),
    recall: parseFloat((macroRecall * 100).toFixed(1)),
    f1Score: parseFloat((macroF1 * 100).toFixed(1)),
    weightedRecall: parseFloat((weightedRecall * 100).toFixed(1)),
    confusionMatrix: confMatrix,
    perClass,
    testSize: n,
  };
}

// ============================================================
// Feature Importance (Permutation Importance)
// ============================================================

function computeFeatureImportance(model, xTest, yTest) {
  const baselinePreds = model.predict(xTest);
  let baselineCorrect = 0;
  for (let i = 0; i < yTest.length; i++) {
    if (baselinePreds[i] === yTest[i]) baselineCorrect++;
  }
  const baselineAcc = baselineCorrect / yTest.length;

  const importances = [];

  for (let f = 0; f < FEATURE_NAMES.length; f++) {
    // Shuffle feature f
    const permuted = xTest.map((row) => [...row]);
    // Simple shift permutation
    const values = permuted.map((row) => row[f]);
    const shifted = [values[values.length - 1], ...values.slice(0, -1)];
    for (let i = 0; i < permuted.length; i++) {
      permuted[i][f] = shifted[i];
    }

    const permPreds = model.predict(permuted);
    let permCorrect = 0;
    for (let i = 0; i < yTest.length; i++) {
      if (permPreds[i] === yTest[i]) permCorrect++;
    }
    const permAcc = permCorrect / yTest.length;
    const drop = baselineAcc - permAcc;

    importances.push({
      feature: FEATURE_NAMES[f],
      label: FEATURE_LABELS[FEATURE_NAMES[f]],
      importance: parseFloat(Math.max(0, drop * 100).toFixed(2)),
    });
  }

  // Sort by importance desc
  importances.sort((a, b) => b.importance - a.importance);

  // Normalize to 0-100
  const maxImp = importances[0]?.importance || 1;
  importances.forEach((item) => {
    item.normalizedImportance = parseFloat(((item.importance / maxImp) * 100).toFixed(1));
  });

  return importances;
}

// ============================================================
// SHAP-like Explanation for a Single Student
// ============================================================

export function explainPrediction(model, siswa, weights) {
  const rawFeatures = extractFeatures(siswa);
  const baseFeatures = applyWeights([rawFeatures], weights)[0];
  const basePredProbs = predictWithConfidence(model, baseFeatures);
  const baseRisk = basePredProbs.skorRisiko;

  const explanations = [];

  for (let f = 0; f < FEATURE_NAMES.length; f++) {
    // Perturb each feature to its "safe" baseline value
    const perturbed = [...rawFeatures];
    const baselines = [95, 85, 0, 0, 1, 0, 2, 1, 1, 1]; // "ideal" student
    perturbed[f] = baselines[f];

    const perturbedWeighted = applyWeights([perturbed], weights)[0];
    const perturbedPredProbs = predictWithConfidence(model, perturbedWeighted);
    const perturbedRisk = perturbedPredProbs.skorRisiko;
    const contribution = baseRisk - perturbedRisk;

    explanations.push({
      feature: FEATURE_NAMES[f],
      label: FEATURE_LABELS[FEATURE_NAMES[f]],
      value: rawFeatures[f],
      contribution: parseFloat(contribution.toFixed(1)),
      direction: contribution > 0 ? 'risk' : 'protective',
    });
  }

  // Sort by absolute contribution
  explanations.sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution));
  return explanations;
}

// ============================================================
// Prediction with Confidence
// ============================================================

function predictWithConfidence(model, features) {
  const featureArray = Array.isArray(features[0]) ? features : [features];

  // Get predictions from all trees
  const predictions = [];
  if (model.estimators && model.estimators.length > 0) {
    for (const tree of model.estimators) {
      predictions.push(tree.predict(featureArray)[0]);
    }
  }

  if (predictions.length === 0) {
    const pred = model.predict(featureArray)[0];
    return {
      prediction: pred,
      status: pred === 2 ? 'berisiko' : pred === 1 ? 'waspada' : 'aman',
      skorRisiko: pred === 2 ? 85 : pred === 1 ? 55 : 20,
      confidence: 0.7,
    };
  }

  // Count votes per class
  const votes = [0, 0, 0];
  predictions.forEach((p) => {
    const pInt = parseInt(p, 10);
    if (pInt >= 0 && pInt <= 2) votes[pInt]++;
  });

  const totalVotes = predictions.length;
  const prediction = votes.indexOf(Math.max(...votes));
  const confidence = votes[prediction] / totalVotes;

  // Compute a risk score from vote distribution
  const skorRisiko = parseFloat(
    (((votes[1] * 50 + votes[2] * 100) / totalVotes) * 1.0).toFixed(1)
  );

  return {
    prediction,
    status: prediction === 2 ? 'berisiko' : prediction === 1 ? 'waspada' : 'aman',
    skorRisiko: Math.min(skorRisiko, 100),
    confidence: parseFloat((confidence * 100).toFixed(1)),
    votes,
  };
}

// ============================================================
// Main Training Function
// ============================================================

export async function trainModel(weights = null, onProgress = null) {
  const defaultWeights = { kehadiran: 70, nilaiAkademik: 60, kondisiEkonomi: 50 };
  const w = weights || defaultWeights;

  // Step 1: Load data
  if (onProgress) onProgress({ step: 1, message: 'Memuat dataset 3000 siswa...', percent: 10 });
  await sleep(10);

  const dataset = getDataset();
  const { train, test } = splitData(dataset);

  // Step 2 & 3: Extract features and apply weights
  if (onProgress) onProgress({ step: 3, message: 'Ekstraksi fitur dan pembobotan...', percent: 50 });
  
  let xTrainRaw = train.map(extractFeatures);
  let xTest = test.map(extractFeatures);
  let yTrainRaw = train.map((s) => String(s.label));
  const yTest = test.map((s) => String(s.label));

  // SEED CLASSES: Ensure the first 3 labels are '0', '1', '2' in order.
  // This forces ml-random-forest to map internal indices [0, 1, 2] strictly to labels [0, 1, 2].
  const idx0 = yTrainRaw.indexOf('0');
  const idx1 = yTrainRaw.indexOf('1');
  const idx2 = yTrainRaw.indexOf('2');
  
  const indicesToMove = [idx0, idx1, idx2].filter(idx => idx !== -1);
  let xTrain = indicesToMove.map(idx => xTrainRaw[idx]);
  let yTrain = indicesToMove.map(idx => yTrainRaw[idx]);
  
  xTrainRaw.forEach((x, i) => {
    if (!indicesToMove.includes(i)) {
      xTrain.push(x);
      yTrain.push(yTrainRaw[i]);
    }
  });

  // Apply human-in-the-loop weights
  xTrain = applyWeights(xTrain, w);
  xTest = applyWeights(xTest, w);

  // Step 4: Train Random Forest
  if (onProgress) onProgress({ step: 4, message: 'Melatih 50 pohon keputusan (Random Forest)...', percent: 70 });
  
  const rfOptions = {
    nEstimators: 50,
    maxFeatures: 1.0,
    replacement: true,
    seed: 42,
    useSampleBagging: true,
  };

  const model = new RandomForestClassifier(rfOptions);
  model.train(xTrain, yTrain);

  // Step 5: Evaluate
  if (onProgress) onProgress({ step: 5, message: 'Mengevaluasi model pada data uji...', percent: 75 });
  await sleep(10);

  const yPred = model.predict(xTest);
  const metrics = calculateMetrics(yTest, yPred);

  // Step 6: Feature importance
  if (onProgress) onProgress({ step: 6, message: 'Menghitung Feature Importance (Permutation)...', percent: 88 });
  await sleep(10);

  const featureImportance = computeFeatureImportance(model, xTest, yTest);

  // Step 7: Done
  if (onProgress) onProgress({ step: 7, message: 'Model siap digunakan!', percent: 100 });
  await sleep(10);

  return {
    model,
    metrics,
    featureImportance,
    trainSize: xTrain.length,
    testSize: xTest.length,
    weights: w,
  };
}

// ============================================================
// Quick Predict (for Sandbox)
// ============================================================

export function quickPredict(model, inputData, weights) {
  // inputData: { kehadiran, nilaiRataRata, jumlahPelanggaran, kondisiEkonomi, penerimaKIP, jarakRumahKm }
  const rawFeatures = [
    inputData.kehadiran ?? 85,
    inputData.nilaiRataRata ?? 75,
    inputData.nilaiTurun ? 1 : 0,
    inputData.jumlahPelanggaran ?? 0,
    inputData.kondisiEkonomi ?? 1,
    inputData.penerimaKIP ? 1 : 0,
    inputData.jarakRumahKm ?? 3,
    inputData.pendidikanOrtu ?? 2,
    inputData.statusOrtu === 'yatim_piatu' ? 3 : inputData.statusOrtu === 'single_parent' ? 2 : 1,
    inputData.jumlahSaudara ?? 1,
  ];

  const weightedFeatures = applyWeights([rawFeatures], weights)[0];
  return predictWithConfidence(model, weightedFeatures);
}

// ============================================================
// Generate Intervention Recommendations
// ============================================================

export function generateRecommendations(explanations, siswa) {
  const recs = [];
  const topFactors = explanations.filter((e) => e.contribution > 2).slice(0, 4);

  for (const factor of topFactors) {
    switch (factor.feature) {
      case 'kehadiran':
        recs.push({
          icon: '📋',
          title: 'Investigasi Kehadiran',
          desc: `Kehadiran siswa ${siswa.kehadiran}% — jauh di bawah standar. Sarankan pertemuan dengan wali murid untuk memahami penyebab absensi. Pertimbangkan program pendampingan absensi.`,
          priority: 'tinggi',
        });
        break;
      case 'nilaiRataRata':
        recs.push({
          icon: '📚',
          title: 'Program Remedial Akademik',
          desc: `Nilai rata-rata ${siswa.nilaiRataRata} perlu ditingkatkan. Daftarkan ke program bimbingan belajar atau les tambahan. Koordinasi dengan guru mata pelajaran.`,
          priority: 'tinggi',
        });
        break;
      case 'nilaiTurun':
        recs.push({
          icon: '📉',
          title: 'Evaluasi Penurunan Nilai',
          desc: `Terjadi penurunan nilai signifikan. Perlu konseling individual untuk mengidentifikasi penyebab (masalah pribadi, tekanan peer, dll).`,
          priority: 'sedang',
        });
        break;
      case 'jumlahPelanggaran':
        recs.push({
          icon: '⚠️',
          title: 'Bimbingan Perilaku',
          desc: `${siswa.jumlahPelanggaran} pelanggaran tercatat (${siswa.jenisPelanggaran.join(', ')}). Jadwalkan konseling perilaku dan libatkan orang tua.`,
          priority: 'tinggi',
        });
        break;
      case 'kondisiEkonomi':
        recs.push({
          icon: '💰',
          title: 'Bantuan Ekonomi',
          desc: `Kondisi ekonomi teridentifikasi kurang mampu. ${siswa.penerimaKIP ? 'Sudah menerima KIP — pastikan dana digunakan optimal.' : 'Ajukan siswa untuk program KIP/PIP dan bantuan sosial lainnya.'}`,
          priority: 'tinggi',
        });
        break;
      case 'jarakRumahKm':
        recs.push({
          icon: '🏠',
          title: 'Evaluasi Aksesibilitas',
          desc: `Jarak rumah ${siswa.jarakRumahKm} km dari sekolah. Pertimbangkan bantuan transportasi atau koordinasi dengan pemerintah daerah untuk akses bus sekolah.`,
          priority: 'sedang',
        });
        break;
      case 'statusOrtu':
        recs.push({
          icon: '👨‍👩‍👦',
          title: 'Dukungan Keluarga',
          desc: `Status keluarga: ${siswa.statusOrtu === 'yatim_piatu' ? 'Yatim Piatu' : 'Single Parent'}. Sarankan kunjungan rumah dan koordinasi dengan dinas sosial untuk pendampingan keluarga.`,
          priority: 'tinggi',
        });
        break;
      case 'pendidikanOrtu':
        recs.push({
          icon: '🎓',
          title: 'Edukasi Orang Tua',
          desc: `Pendidikan orang tua rendah. Libatkan orang tua dalam program parenting dan motivasi pendidikan anak.`,
          priority: 'sedang',
        });
        break;
      default:
        break;
    }
  }

  // Always add general recommendation
  recs.push({
    icon: '🤝',
    title: 'Koordinasi Multi-Pihak',
    desc: 'Libatkan wali kelas, guru BK, dan kepala sekolah dalam rapat koordinasi untuk menentukan langkah intervensi terbaik.',
    priority: 'sedang',
  });

  return recs;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
