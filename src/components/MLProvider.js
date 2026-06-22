'use client';

import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { trainModel, quickPredict, explainPrediction, generateRecommendations } from '@/lib/mlEngine';
import { getDataset } from '@/data/dataset';

const MLContext = createContext(null);

export function useML() {
  const ctx = useContext(MLContext);
  if (!ctx) throw new Error('useML must be used within MLProvider');
  return ctx;
}

export default function MLProvider({ children }) {
  const [model, setModel] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [featureImportance, setFeatureImportance] = useState([]);
  const [isTraining, setIsTraining] = useState(true);
  const [trainingProgress, setTrainingProgress] = useState({ step: 0, message: 'Memulai...', percent: 0 });
  const [weights, setWeights] = useState({ kehadiran: 70, nilaiAkademik: 60, kondisiEkonomi: 50 });
  const [dataset, setDataset] = useState(() => getDataset());
  const [error, setError] = useState(null);

  const doTrain = useCallback(async (w) => {
    setIsTraining(true);
    setError(null);
    try {
      const result = await trainModel(w, (progress) => {
        setTrainingProgress(progress);
      });
      setModel(result.model);
      setMetrics(result.metrics);
      setFeatureImportance(result.featureImportance);
      setWeights(w);
      return result;
    } catch (err) {
      console.error('Training error:', err);
      setError(err.message);
      return null;
    } finally {
      setIsTraining(false);
    }
  }, []);

  // Train on mount
  useEffect(() => {
    doTrain(weights);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const retrain = useCallback(async (newWeights) => {
    return doTrain(newWeights);
  }, [doTrain]);

  const predict = useCallback((inputData) => {
    if (!model) return null;
    return quickPredict(model, inputData, weights);
  }, [model, weights]);

  const explain = useCallback((siswa) => {
    if (!model) return [];
    return explainPrediction(model, siswa, weights);
  }, [model, weights]);

  const addStudent = useCallback((data) => {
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
      // Default risk score calculation for sorting in UI before ML prediction
      skorRisiko: 50,
      status: 'waspada',
      label: 1
    };

    // Calculate roughly using ML if available, else fallback
    if (model) {
      const pred = quickPredict(model, newStudent, weights);
      newStudent.skorRisiko = pred.skorRisiko;
      newStudent.status = pred.status;
      newStudent.label = pred.prediction;
    }

    setDataset(prev => [newStudent, ...prev]);
    return newStudent;
  }, [dataset.length, model, weights]);

  const getRecommendations = useCallback((explanations, siswa) => {
    return generateRecommendations(explanations, siswa);
  }, []);

  const value = {
    model,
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
  };

  return <MLContext.Provider value={value}>{children}</MLContext.Provider>;
}
