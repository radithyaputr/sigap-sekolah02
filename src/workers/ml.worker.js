// Web Worker — ML training runs off the main thread so UI stays responsive
import {
  trainModelSync,
  quickPredict,
  explainPrediction,
  computeFeatureImportance,
} from '../lib/mlCore';

let state = {
  model: null,
  weights: null,
  xTest: null,
  yTest: null,
};

const STEPS = [
  { step: 1, message: 'Memuat dataset 3000 siswa...', percent: 15 },
  { step: 2, message: 'Ekstraksi fitur dan pembobotan...', percent: 35 },
  { step: 3, message: 'Melatih model Random Forest (8 pohon)...', percent: 55 },
  { step: 4, message: 'Mengevaluasi model pada data uji...', percent: 80 },
  { step: 5, message: 'Model siap digunakan!', percent: 100 },
];

function postProgress(stepIndex) {
  const info = STEPS[stepIndex];
  if (info) {
    self.postMessage({ type: 'PROGRESS', payload: info });
  }
}

self.onmessage = (event) => {
  const { type, id, payload } = event.data;

  try {
    switch (type) {
      case 'TRAIN': {
        const weights = payload.weights;
        const computeImportance = payload.computeImportance ?? false;

        postProgress(0);
        postProgress(1);
        postProgress(2);

        const result = trainModelSync(weights, { computeImportance: false });

        postProgress(3);

        state.model = result.model;
        state.weights = weights;
        state.xTest = result.xTest;
        state.yTest = result.yTest;

        let featureImportance = [];
        if (computeImportance) {
          self.postMessage({
            type: 'PROGRESS',
            payload: { step: 5, message: 'Menghitung Feature Importance...', percent: 90 },
          });
          featureImportance = computeFeatureImportance(result.model, result.xTest, result.yTest);
        }

        postProgress(4);

        self.postMessage({
          type: 'TRAIN_DONE',
          id,
          payload: {
            metrics: result.metrics,
            featureImportance,
            trainSize: result.trainSize,
            testSize: result.testSize,
            weights,
          },
        });
        break;
      }

      case 'COMPUTE_IMPORTANCE': {
        if (!state.model || !state.xTest || !state.yTest) {
          throw new Error('Model belum dilatih');
        }
        const featureImportance = computeFeatureImportance(state.model, state.xTest, state.yTest);
        self.postMessage({ type: 'IMPORTANCE_DONE', id, payload: { featureImportance } });
        break;
      }

      case 'PREDICT': {
        if (!state.model) throw new Error('Model belum dilatih');
        const result = quickPredict(state.model, payload.inputData, state.weights);
        self.postMessage({ type: 'PREDICT_DONE', id, payload: { result } });
        break;
      }

      case 'EXPLAIN': {
        if (!state.model) throw new Error('Model belum dilatih');
        const explanations = explainPrediction(state.model, payload.siswa, state.weights);
        self.postMessage({ type: 'EXPLAIN_DONE', id, payload: { explanations } });
        break;
      }

      default:
        break;
    }
  } catch (err) {
    self.postMessage({
      type: 'ERROR',
      id,
      payload: { message: err?.message || 'Training gagal' },
    });
  }
};
