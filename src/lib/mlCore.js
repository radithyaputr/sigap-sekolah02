// ============================================================
// SIGAP Sekolah — ML Core (pure logic, safe for Web Worker)
// ============================================================

import { RandomForestClassifier } from 'ml-random-forest';
import { getDataset, extractFeatures, FEATURE_NAMES, FEATURE_LABELS } from '../data/dataset';

export { FEATURE_NAMES, FEATURE_LABELS };

function shuffleArray(arr, seed = 42) {
  const shuffled = [...arr];
  let m = shuffled.length;
  let t, i;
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
  const wKehadiran = (weights.kehadiran ?? 70) / 70;
  const wNilai = (weights.nilaiAkademik ?? 60) / 60;
  const wEkonomi = (weights.kondisiEkonomi ?? 50) / 50;

  return features.map((row) => {
    const weighted = [...row];
    weighted[0] *= wKehadiran;
    weighted[1] *= wNilai;
    weighted[2] *= wNilai;
    weighted[3] *= wKehadiran;
    weighted[4] *= wEkonomi;
    weighted[5] *= wEkonomi;
    weighted[6] *= wEkonomi;
    weighted[7] *= wEkonomi;
    weighted[8] *= wEkonomi;
    weighted[9] *= wEkonomi;
    return weighted;
  });
}

function calculateMetrics(yTrue, yPred, numClasses = 3) {
  const n = yTrue.length;
  let correct = 0;
  const yTrueNum = yTrue.map((y) => (typeof y === 'string' ? parseInt(y, 10) : y));
  const yPredNum = yPred.map((y) => (typeof y === 'string' ? parseInt(y, 10) : y));
  const confMatrix = Array.from({ length: numClasses }, () => Array(numClasses).fill(0));

  for (let i = 0; i < n; i++) {
    confMatrix[yTrueNum[i]][yPredNum[i]]++;
    if (yTrueNum[i] === yPredNum[i]) correct++;
  }

  const accuracy = correct / n;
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

  const macroPrecision = perClass.reduce((s, c) => s + c.precision, 0) / numClasses;
  const macroRecall = perClass.reduce((s, c) => s + c.recall, 0) / numClasses;
  const macroF1 = perClass.reduce((s, c) => s + c.f1, 0) / numClasses;
  const classCounts = Array(numClasses).fill(0);
  yTrueNum.forEach((y) => classCounts[y]++);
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

export function computeFeatureImportance(model, xTest, yTest) {
  const baselinePreds = model.predict(xTest);
  let baselineCorrect = 0;
  const yTestNum = yTest.map((y) => (typeof y === 'string' ? parseInt(y, 10) : y));

  for (let i = 0; i < yTest.length; i++) {
    const pred = typeof baselinePreds[i] === 'string' ? parseInt(baselinePreds[i], 10) : baselinePreds[i];
    if (pred === yTestNum[i]) baselineCorrect++;
  }
  const baselineAcc = baselineCorrect / yTest.length;
  const importances = [];

  for (let f = 0; f < FEATURE_NAMES.length; f++) {
    const permuted = xTest.map((row) => [...row]);
    const values = permuted.map((row) => row[f]);
    const shifted = [values[values.length - 1], ...values.slice(0, -1)];
    for (let i = 0; i < permuted.length; i++) {
      permuted[i][f] = shifted[i];
    }

    const permPreds = model.predict(permuted);
    let permCorrect = 0;
    for (let i = 0; i < yTest.length; i++) {
      const pred = typeof permPreds[i] === 'string' ? parseInt(permPreds[i], 10) : permPreds[i];
      if (pred === yTestNum[i]) permCorrect++;
    }
    const permAcc = permCorrect / yTest.length;
    const drop = baselineAcc - permAcc;

    importances.push({
      feature: FEATURE_NAMES[f],
      label: FEATURE_LABELS[FEATURE_NAMES[f]],
      importance: parseFloat(Math.max(0, drop * 100).toFixed(2)),
    });
  }

  importances.sort((a, b) => b.importance - a.importance);
  const maxImp = importances[0]?.importance || 1;
  importances.forEach((item) => {
    item.normalizedImportance = parseFloat(((item.importance / maxImp) * 100).toFixed(1));
  });

  return importances;
}

export function predictWithConfidence(model, features) {
  const featureArray = Array.isArray(features[0]) ? features : [features];
  const predictions = [];

  if (model.estimators && model.estimators.length > 0) {
    for (const tree of model.estimators) {
      predictions.push(tree.predict(featureArray)[0]);
    }
  }

  if (predictions.length === 0) {
    const pred = model.predict(featureArray)[0];
    const predInt = typeof pred === 'string' ? parseInt(pred, 10) : pred;
    return {
      prediction: predInt,
      status: predInt === 2 ? 'berisiko' : predInt === 1 ? 'waspada' : 'aman',
      skorRisiko: predInt === 2 ? 85 : predInt === 1 ? 55 : 20,
      confidence: 70,
    };
  }

  const votes = [0, 0, 0];
  predictions.forEach((p) => {
    const pInt = typeof p === 'string' ? parseInt(p, 10) : p;
    if (pInt >= 0 && pInt <= 2) votes[pInt]++;
  });

  const totalVotes = predictions.length;
  const prediction = votes.indexOf(Math.max(...votes));
  const confidence = votes[prediction] / totalVotes;
  const baseRisk = prediction === 0 ? 20 : prediction === 1 ? 55 : 85;
  const midpoint = 55;
  const confidenceFactor = confidence * 0.8 + 0.2;
  const skorRisiko = parseFloat(
    (baseRisk * confidenceFactor + midpoint * (1 - confidenceFactor)).toFixed(1)
  );

  return {
    prediction,
    status: prediction === 2 ? 'berisiko' : prediction === 1 ? 'waspada' : 'aman',
    skorRisiko: Math.min(Math.max(skorRisiko, 0), 100),
    confidence: parseFloat((confidence * 100).toFixed(1)),
    votes,
  };
}

export function explainPrediction(model, siswa, weights) {
  const rawFeatures = extractFeatures(siswa);
  const baseFeatures = applyWeights([rawFeatures], weights)[0];
  const basePredProbs = predictWithConfidence(model, baseFeatures);
  const baseRisk = basePredProbs.skorRisiko;
  const explanations = [];

  for (let f = 0; f < FEATURE_NAMES.length; f++) {
    const perturbed = [...rawFeatures];
    const baselines = [95, 85, 0, 0, 1, 0, 2, 1, 1, 1];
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

  explanations.sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution));
  return explanations;
}

export function ruleBasedPredict(inputData) {
  let score = 15;
  if (inputData.kehadiran < 70) score += 30;
  else if (inputData.kehadiran < 85) score += 15;
  if (inputData.nilaiRataRata < 65) score += 25;
  else if (inputData.nilaiRataRata < 75) score += 12;
  if (inputData.nilaiTurun) score += 10;
  score += Math.min(inputData.jumlahPelanggaran * 5, 20);
  if (inputData.kondisiEkonomi >= 3) score += 15;
  if (inputData.penerimaKIP) score += 5;
  if (inputData.jarakRumahKm > 10) score += 8;
  if (inputData.pendidikanOrtu >= 3) score += 5;
  if (inputData.statusOrtu === 'yatim_piatu') score += 12;
  else if (inputData.statusOrtu === 'single_parent') score += 6;

  const skorRisiko = Math.min(Math.max(Math.round(score), 0), 100);
  let prediction = 0;
  let status = 'aman';
  if (skorRisiko >= 70) {
    prediction = 2;
    status = 'berisiko';
  } else if (skorRisiko >= 40) {
    prediction = 1;
    status = 'waspada';
  }

  return {
    prediction,
    status,
    skorRisiko,
    confidence: 75,
  };
}

export function quickPredict(model, inputData, weights) {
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

export function generateRecommendations(explanations, siswa) {
  const recs = [];
  const topFactors = explanations.filter((e) => e.contribution > 2).slice(0, 4);

  for (const factor of topFactors) {
    switch (factor.feature) {
      case 'kehadiran':
        recs.push({
          icon: '📋',
          title: 'Investigasi Kehadiran',
          desc: `Kehadiran siswa ${siswa.kehadiran}% — jauh di bawah standar. Sarankan pertemuan dengan wali murid untuk memahami penyebab absensi.`,
          priority: 'tinggi',
        });
        break;
      case 'nilaiRataRata':
        recs.push({
          icon: '📚',
          title: 'Program Remedial Akademik',
          desc: `Nilai rata-rata ${siswa.nilaiRataRata} perlu ditingkatkan. Daftarkan ke program bimbingan belajar.`,
          priority: 'tinggi',
        });
        break;
      case 'nilaiTurun':
        recs.push({
          icon: '📉',
          title: 'Evaluasi Penurunan Nilai',
          desc: 'Terjadi penurunan nilai signifikan. Perlu konseling individual.',
          priority: 'sedang',
        });
        break;
      case 'jumlahPelanggaran':
        recs.push({
          icon: '⚠️',
          title: 'Bimbingan Perilaku',
          desc: `${siswa.jumlahPelanggaran} pelanggaran tercatat. Jadwalkan konseling perilaku.`,
          priority: 'tinggi',
        });
        break;
      case 'kondisiEkonomi':
        recs.push({
          icon: '💰',
          title: 'Bantuan Ekonomi',
          desc: `Kondisi ekonomi kurang mampu. ${siswa.penerimaKIP ? 'Sudah menerima KIP.' : 'Ajukan program KIP/PIP.'}`,
          priority: 'tinggi',
        });
        break;
      case 'jarakRumahKm':
        recs.push({
          icon: '🏠',
          title: 'Evaluasi Aksesibilitas',
          desc: `Jarak rumah ${siswa.jarakRumahKm} km dari sekolah.`,
          priority: 'sedang',
        });
        break;
      case 'statusOrtu':
        recs.push({
          icon: '👨‍👩‍👦',
          title: 'Dukungan Keluarga',
          desc: 'Status keluarga memerlukan pendampingan khusus.',
          priority: 'tinggi',
        });
        break;
      case 'pendidikanOrtu':
        recs.push({
          icon: '🎓',
          title: 'Edukasi Orang Tua',
          desc: 'Libatkan orang tua dalam program parenting.',
          priority: 'sedang',
        });
        break;
      default:
        break;
    }
  }

  recs.push({
    icon: '🤝',
    title: 'Koordinasi Multi-Pihak',
    desc: 'Libatkan wali kelas, guru BK, dan kepala sekolah dalam rapat koordinasi.',
    priority: 'sedang',
  });

  return recs;
}

function prepareTrainingData(weights) {
  const dataset = getDataset();
  const { train, test } = splitData(dataset, 0.25);

  // Cap training size for faster browser training
  const maxTrain = 500;
  const trainSubset = train.length > maxTrain ? train.slice(0, maxTrain) : train;

  let xTrainRaw = trainSubset.map(extractFeatures);
  let xTest = test.map(extractFeatures);
  let yTrainRaw = trainSubset.map((s) => String(s.label));
  const yTest = test.map((s) => String(s.label));

  const idx0 = yTrainRaw.indexOf('0');
  const idx1 = yTrainRaw.indexOf('1');
  const idx2 = yTrainRaw.indexOf('2');
  const indicesToMove = [idx0, idx1, idx2].filter((idx) => idx !== -1);

  let xTrain = indicesToMove.map((idx) => xTrainRaw[idx]);
  let yTrain = indicesToMove.map((idx) => yTrainRaw[idx]);

  xTrainRaw.forEach((x, i) => {
    if (!indicesToMove.includes(i)) {
      xTrain.push(x);
      yTrain.push(yTrainRaw[i]);
    }
  });

  xTrain = applyWeights(xTrain, weights);
  xTest = applyWeights(xTest, weights);

  return { xTrain, yTrain, xTest, yTest, trainSize: xTrain.length, testSize: xTest.length };
}

export function trainModelSync(weights, { computeImportance = false } = {}) {
  const rfOptions = {
    nEstimators: 4,
    maxFeatures: 0.5,
    replacement: true,
    seed: 42,
    useSampleBagging: true,
  };

  const { xTrain, yTrain, xTest, yTest, trainSize, testSize } = prepareTrainingData(weights);
  const rf = new RandomForestClassifier(rfOptions);
  rf.train(xTrain, yTrain);

  const yPred = rf.predict(xTest);
  const metrics = calculateMetrics(yTest, yPred);
  const featureImportance = computeImportance
    ? computeFeatureImportance(rf, xTest, yTest)
    : [];

  return {
    model: rf,
    metrics,
    featureImportance,
    trainSize,
    testSize,
    weights,
    xTest,
    yTest,
  };
}
