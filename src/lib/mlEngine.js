// Re-exports for backward compatibility — core logic lives in mlCore.js
export {
  applyWeights,
  explainPrediction,
  quickPredict,
  generateRecommendations,
  FEATURE_NAMES,
  FEATURE_LABELS,
} from './mlCore';

import { trainModelSync } from './mlCore';

export async function trainModel(weights = null, onProgress = null) {
  const defaultWeights = { kehadiran: 70, nilaiAkademik: 60, kondisiEkonomi: 50 };
  const w = weights || defaultWeights;

  if (onProgress) onProgress({ step: 1, message: 'Memuat dataset 3000 siswa...', percent: 15 });
  await sleep(50);
  if (onProgress) onProgress({ step: 2, message: 'Ekstraksi fitur dan pembobotan...', percent: 35 });
  await sleep(50);
  if (onProgress) onProgress({ step: 3, message: 'Melatih model Random Forest (12 pohon)...', percent: 55 });

  const result = await new Promise((resolve) => {
    setTimeout(() => resolve(trainModelSync(w, { computeImportance: false })), 0);
  });

  if (onProgress) onProgress({ step: 4, message: 'Mengevaluasi model pada data uji...', percent: 80 });
  await sleep(50);
  if (onProgress) onProgress({ step: 5, message: 'Model siap digunakan!', percent: 100 });
  await sleep(100);

  return result;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
