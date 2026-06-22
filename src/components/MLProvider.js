'use client';

import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  generateRecommendations,
  quickPredict,
  explainPrediction,
  trainModelSync,
  ruleBasedPredict,
} from '@/lib/mlCore';
import { getDataset } from '@/data/dataset';
import {
  computeImportanceViaWorker,
  loadCachedMetrics,
  saveCachedMetrics,
} from '@/lib/mlWorkerClient';
import TrainingBanner from '@/components/TrainingBanner';

const MLContext = createContext(null);

export function useML() {
  const ctx = useContext(MLContext);
  if (!ctx) throw new Error('useML must be used within MLProvider');
  return ctx;
}

export default function MLProvider({ children }) {
  const [modelReady, setModelReady] = useState(true);
  const [metrics, setMetrics] = useState(null);
  const [featureImportance, setFeatureImportance] = useState([]);
  const [isTraining, setIsTraining] = useState(false);
  const [trainingProgress, setTrainingProgress] = useState({
    step: 0,
    message: 'Memulai...',
    percent: 0,
  });
  const [weights, setWeights] = useState({ kehadiran: 70, nilaiAkademik: 60, kondisiEkonomi: 50 });
  const [dataset, setDataset] = useState([]);
  const [error, setError] = useState(null);

  const useWorkerRef = useRef(typeof Worker !== 'undefined');
  const localModelRef = useRef(null);
  const localWeightsRef = useRef(null);
  const localTestDataRef = useRef({ xTest: null, yTest: null });

  const applyTrainingResult = useCallback((result) => {
    setMetrics(result.metrics);
    setFeatureImportance(result.featureImportance || []);
    setWeights(result.weights);
    setModelReady(true);
    setError(null);
    saveCachedMetrics({
      metrics: result.metrics,
      featureImportance: result.featureImportance || [],
      weights: result.weights,
      trainedAt: Date.now(),
    });
  }, []);

  const trainOnMainThread = useCallback(async (w, computeImportance = false) => {
    setTrainingProgress({ step: 1, message: 'Memuat dataset 3000 siswa...', percent: 15 });
    await yieldToMain();
    setTrainingProgress({ step: 2, message: 'Ekstraksi fitur dan pembobotan...', percent: 35 });
    await yieldToMain();
    setTrainingProgress({ step: 3, message: 'Melatih model Random Forest (4 pohon)...', percent: 55 });

    const result = await new Promise((resolve) => {
      setTimeout(() => {
        resolve(trainModelSync(w, { computeImportance }));
      }, 50);
    });

    localModelRef.current = result.model;
    localWeightsRef.current = w;
    localTestDataRef.current = { xTest: result.xTest, yTest: result.yTest };
    useWorkerRef.current = false;

    setTrainingProgress({ step: 4, message: 'Mengevaluasi model pada data uji...', percent: 85 });
    await yieldToMain();
    setTrainingProgress({ step: 5, message: 'Model siap digunakan!', percent: 100 });

    return {
      metrics: result.metrics,
      featureImportance: result.featureImportance,
      weights: w,
    };
  }, []);

  const doTrain = useCallback(
    async (w, { computeImportance = false } = {}) => {
      setIsTraining(true);
      setError(null);

      try {
        const result = await trainOnMainThread(w, computeImportance);
        applyTrainingResult(result);
        return result;
      } catch (err) {
        console.error('Training error:', err);
        setError(err.message || 'Gagal melatih model');
        const cached = loadCachedMetrics();
        if (cached?.metrics) setMetrics(cached.metrics);
        return null;
      } finally {
        setIsTraining(false);
      }
    },
    [applyTrainingResult, trainOnMainThread]
  );

  useEffect(() => {
    setDataset(getDataset());

    let cancelled = false;

    const cached = loadCachedMetrics();
    if (cached?.metrics) {
      setMetrics(cached.metrics);
      setFeatureImportance(cached.featureImportance || []);
      if (cached.weights) setWeights(cached.weights);
    }

    const timer = setTimeout(() => {
      if (!cancelled) {
        setIsTraining(true);
        doTrain(weights);
      }
    }, 400);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const retrain = useCallback(
    (newWeights) => doTrain(newWeights, { computeImportance: true }),
    [doTrain]
  );

  const loadFeatureImportance = useCallback(async () => {
    if (featureImportance.length > 0) return featureImportance;

    try {
      if (useWorkerRef.current) {
        const importance = await computeImportanceViaWorker();
        setFeatureImportance(importance);
        return importance;
      }

      if (localModelRef.current && localTestDataRef.current.xTest) {
        const { computeFeatureImportance } = await import('@/lib/mlCore');
        const importance = computeFeatureImportance(
          localModelRef.current,
          localTestDataRef.current.xTest,
          localTestDataRef.current.yTest
        );
        setFeatureImportance(importance);
        return importance;
      }
    } catch (err) {
      console.error('Feature importance error:', err);
    }
    return [];
  }, [featureImportance, weights]);

  const predict = useCallback(
    async (inputData) => {
      try {
        if (localModelRef.current) {
          return quickPredict(localModelRef.current, inputData, localWeightsRef.current);
        }
        return ruleBasedPredict(inputData);
      } catch (err) {
        console.error('Predict error:', err);
        return ruleBasedPredict(inputData);
      }
    },
    []
  );

  const explain = useCallback(
    async (siswa) => {
      try {
        if (localModelRef.current) {
          return explainPrediction(localModelRef.current, siswa, localWeightsRef.current);
        }
        return [
          { feature: 'kehadiran', label: 'Kehadiran (%)', value: siswa.kehadiran, contribution: siswa.kehadiran < 75 ? 15 : -5, direction: siswa.kehadiran < 75 ? 'risk' : 'protective' },
          { feature: 'nilaiRataRata', label: 'Nilai Rata-rata', value: siswa.nilaiRataRata, contribution: siswa.nilaiRataRata < 70 ? 12 : -3, direction: siswa.nilaiRataRata < 70 ? 'risk' : 'protective' },
          { feature: 'kondisiEkonomi', label: 'Kondisi Ekonomi', value: siswa.kondisiEkonomi, contribution: siswa.kondisiEkonomi >= 3 ? 10 : 0, direction: siswa.kondisiEkonomi >= 3 ? 'risk' : 'protective' },
          { feature: 'jumlahPelanggaran', label: 'Jumlah Pelanggaran', value: siswa.jumlahPelanggaran, contribution: siswa.jumlahPelanggaran * 3, direction: siswa.jumlahPelanggaran > 0 ? 'risk' : 'protective' },
        ].sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution));
      } catch (err) {
        console.error('Explain error:', err);
        return [];
      }
    },
    []
  );

  const addStudent = useCallback(
    async (data) => {
      const id = dataset.length + 1;
      const newStudent = {
        id,
        nama: data.nama || `Siswa Baru ${id}`,
        jenisKelamin: 'L',
        jenjang: data.kelas?.includes('SMA') || data.kelas?.includes('SMK') ? 'SMA' : 'SMP',
        kelas: data.kelas || 'VII-A',
        kehadiran: data.kehadiran ?? 85,
        nilaiRataRata: data.nilaiRataRata ?? 75,
        nilaiTurun: data.nilaiTurun ?? false,
        jumlahPelanggaran: data.jumlahPelanggaran ?? 0,
        jenisPelanggaran: data.jumlahPelanggaran > 0 ? ['Lainnya'] : [],
        kondisiEkonomi: data.kondisiEkonomi ?? 2,
        penerimaKIP: data.penerimaKIP ?? false,
        jarakRumahKm: data.jarakRumahKm ?? 3,
        pendidikanOrtu: data.pendidikanOrtu ?? 2,
        statusOrtu: data.statusOrtu ?? 'lengkap',
        jumlahSaudara: data.jumlahSaudara ?? 1,
        riwayatKehadiran6Bulan: Array(6).fill(data.kehadiran ?? 85),
        riwayatNilai6Bulan: Array(6).fill(data.nilaiRataRata ?? 75),
        skorRisiko: 50,
        status: 'waspada',
        label: 1,
      };

      if (modelReady) {
        const pred = await predict(newStudent);
        if (pred) {
          newStudent.skorRisiko = pred.skorRisiko;
          newStudent.status = pred.status;
          newStudent.label = pred.prediction;
        }
      }

      setDataset((prev) => [newStudent, ...prev]);
      return newStudent;
    },
    [dataset.length, modelReady, predict]
  );

  const getRecommendations = useCallback((explanations, siswa) => {
    return generateRecommendations(explanations, siswa);
  }, []);

  const value = {
    model: modelReady ? { ready: true } : null,
    modelReady,
    metrics,
    featureImportance,
    isTraining,
    trainingProgress,
    weights,
    dataset,
    error,
    retrain,
    predict,
    explain,
    getRecommendations,
    addStudent,
    loadFeatureImportance,
  };

  return (
    <MLContext.Provider value={value}>
      <TrainingBanner progress={trainingProgress} visible={isTraining} error={error} />
      {children}
    </MLContext.Provider>
  );
}

function yieldToMain() {
  return new Promise((resolve) => setTimeout(resolve, 30));
}
