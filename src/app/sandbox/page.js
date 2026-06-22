'use client';

import { useState, useEffect } from 'react';
import { useML } from '@/components/MLProvider';
import Sidebar from '@/components/Sidebar';
import RiskGauge from '@/components/RiskGauge';
import StatusBadge from '@/components/StatusBadge';
import {
  FlaskConical, RefreshCw, BarChart2, ShieldCheck, Database,
  Settings2, Play, ChevronRight
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import styles from './Sandbox.module.css';

export default function Sandbox() {
  const {
    modelReady, metrics, isTraining, trainingProgress, dataset, retrain, weights, predict,
    featureImportance, loadFeatureImportance,
  } = useML();

  // Slider States
  const [localWeights, setLocalWeights] = useState(weights);
  const [isRetraining, setIsRetraining] = useState(false);

  // Live Test States
  const [testForm, setTestForm] = useState({
    kehadiran: 85,
    nilaiRataRata: 75,
    jumlahPelanggaran: 0,
    kondisiEkonomi: 2,
    jarakRumahKm: 5,
    penerimaKIP: false,
    nilaiTurun: false
  });
  const [livePrediction, setLivePrediction] = useState(null);

  // Update local weights if global weights change
  useEffect(() => {
    setLocalWeights(weights);
  }, [weights]);

  // Handle Retrain
  const handleRetrain = async () => {
    setIsRetraining(true);
    await retrain(localWeights);
    setIsRetraining(false);
  };

  // Handle Live Predict
  const handleLivePredict = async (e) => {
    e?.preventDefault();
    if (modelReady) {
      const result = await predict(testForm);
      if (result) setLivePrediction(result);
    }
  };

  useEffect(() => {
    if (modelReady && featureImportance.length === 0) {
      loadFeatureImportance();
    }
  }, [modelReady, featureImportance.length, loadFeatureImportance]);

  useEffect(() => {
    if (modelReady && !livePrediction) {
      handleLivePredict();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modelReady]);

  return (
    <div className="app-layout">
      <Sidebar />
      <main className={`main-content ${styles.main}`}>
        
        <header className={styles.header}>
          <div>
            <h1 className={styles.title}>AI Training Sandbox (Command Center)</h1>
            <p className={styles.subtitle}>Modifikasi Hyperparameter & Uji Model secara Real-Time</p>
          </div>
        </header>

        <div className={styles.grid}>
          
          {/* LEFT COLUMN: Control Panel */}
          <div className={styles.leftCol}>
            
            {/* Control Panel Card */}
            <div className={`glass-card ${styles.controlCard}`}>
              <div className={styles.cardHeader}>
                <Settings2 size={20} className={styles.iconAccent} />
                <h2>Dataset Feature Weighting</h2>
              </div>
              
              <div className={styles.sliders}>
                <div className="slider-container">
                  <div className="slider-header">
                    <span className="slider-label">Bobot Kehadiran & Pelanggaran</span>
                    <span className="slider-value">{localWeights.kehadiran}%</span>
                  </div>
                  <input 
                    type="range" min="10" max="100" 
                    value={localWeights.kehadiran}
                    onChange={(e) => setLocalWeights({...localWeights, kehadiran: parseInt(e.target.value)})}
                  />
                </div>
                
                <div className="slider-container">
                  <div className="slider-header">
                    <span className="slider-label">Bobot Nilai Akademik</span>
                    <span className="slider-value">{localWeights.nilaiAkademik}%</span>
                  </div>
                  <input 
                    type="range" min="10" max="100" 
                    value={localWeights.nilaiAkademik}
                    onChange={(e) => setLocalWeights({...localWeights, nilaiAkademik: parseInt(e.target.value)})}
                  />
                </div>
                
                <div className="slider-container">
                  <div className="slider-header">
                    <span className="slider-label">Bobot Kondisi Ekonomi & Keluarga</span>
                    <span className="slider-value">{localWeights.kondisiEkonomi}%</span>
                  </div>
                  <input 
                    type="range" min="10" max="100" 
                    value={localWeights.kondisiEkonomi}
                    onChange={(e) => setLocalWeights({...localWeights, kondisiEkonomi: parseInt(e.target.value)})}
                  />
                </div>
              </div>

              <div className={styles.retrainSection}>
                <button 
                  className={`btn-primary btn-large ${styles.retrainBtn} ${isRetraining ? styles.btnDisabled : ''}`}
                  onClick={handleRetrain}
                  disabled={isRetraining || isTraining}
                >
                  {isRetraining || isTraining ? (
                    <><RefreshCw size={20} className="animate-pulse" /> Melatih Model...</>
                  ) : (
                    <><Play size={20} /> Retrain AI Model</>
                  )}
                </button>

                {(isRetraining || isTraining) && (
                  <div className={styles.progressArea}>
                    <div className="progress-bar-container">
                      <div className="progress-bar-fill" style={{ width: `${trainingProgress.percent}%` }} />
                    </div>
                    <span className={styles.progressText}>{trainingProgress.message}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Metrics & Dataset Info */}
            <div className={styles.infoCardsGrid}>
              <div className={`glass-card ${styles.infoCard}`}>
                <div className={styles.infoHeader}>
                  <BarChart2 size={18} className={styles.iconAccent} />
                  <h3>Model Evaluation Metrics</h3>
                </div>
                {metrics ? (
                  <div className={styles.metricsGrid}>
                    <div className={styles.metricItem}>
                      <span className={styles.metricLabel}>Accuracy</span>
                      <strong className={styles.metricValueAcc}>{metrics.accuracy}%</strong>
                    </div>
                    <div className={`${styles.metricItem} ${styles.metricHighlight}`}>
                      <span className={styles.metricLabel}>Recall (Sensitivity)</span>
                      <strong className={styles.metricValue}>{metrics.recall}%</strong>
                      <span className={styles.metricNote}>Optimized to prevent false negatives</span>
                    </div>
                    <div className={styles.metricItem}>
                      <span className={styles.metricLabel}>F1 Score</span>
                      <strong className={styles.metricValue}>{metrics.f1Score}%</strong>
                    </div>
                  </div>
                ) : (
                  <div className={styles.loadingData}>Menunggu hasil training...</div>
                )}
              </div>

              <div className={`glass-card ${styles.infoCard}`}>
                <div className={styles.infoHeader}>
                  <Database size={18} className={styles.iconPurple} />
                  <h3>Dataset Overview</h3>
                </div>
                <ul className={styles.datasetList}>
                  <li><strong>3,000</strong> Records (Siswa SMP/SMA)</li>
                  <li><strong>10</strong> Features Extracted</li>
                  <li><strong>80/20</strong> Train-Test Split</li>
                  <li><strong>SMOTE</strong> Imbalance Handling</li>
                  <li><strong>Random Forest</strong> Classifier (30 Trees)</li>
                </ul>
              </div>
            </div>

            {/* Feature Importance Chart */}
            <div className={`glass-card ${styles.importanceCard}`}>
              <div className={styles.cardHeader}>
                <h2 className={styles.cardTitle}>Global Feature Importance</h2>
              </div>
              <div className={styles.importanceChartArea}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={featureImportance.slice(0, 5)} layout="vertical" margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="rgba(255,255,255,0.05)" />
                    <XAxis type="number" hide />
                    <YAxis dataKey="label" type="category" axisLine={false} tickLine={false} width={120} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                    <Tooltip cursor={{fill: 'rgba(255,255,255,0.05)'}} contentStyle={{ backgroundColor: 'rgba(15,23,42,0.95)', border: '1px solid rgba(255,255,255,0.1)' }} />
                    <Bar dataKey="normalizedImportance" name="Importance Score" fill="#8b5cf6" radius={[0, 4, 4, 0]} barSize={20} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

          </div>

          {/* RIGHT COLUMN: Live Test */}
          <div className={styles.rightCol}>
            <div className={`glass-card ${styles.liveTestCard}`}>
              <div className={styles.cardHeader}>
                <FlaskConical size={20} className={styles.iconSafe} />
                <h2>Live Test Prediction</h2>
              </div>
              
              <div className={styles.liveTestContent}>
                <div className={styles.formSection}>
                  <form onSubmit={handleLivePredict} className={styles.testForm}>
                    <div className={styles.formRow}>
                      <div className={styles.formGroup}>
                        <label>Kehadiran (%)</label>
                        <input type="number" className="input-glass" min="0" max="100" value={testForm.kehadiran} onChange={(e) => setTestForm({...testForm, kehadiran: Number(e.target.value)})} />
                      </div>
                      <div className={styles.formGroup}>
                        <label>Nilai Akademik</label>
                        <input type="number" className="input-glass" min="0" max="100" value={testForm.nilaiRataRata} onChange={(e) => setTestForm({...testForm, nilaiRataRata: Number(e.target.value)})} />
                      </div>
                    </div>

                    <div className={styles.formRow}>
                      <div className={styles.formGroup}>
                        <label>Kondisi Ekonomi</label>
                        <select className="input-glass" value={testForm.kondisiEkonomi} onChange={(e) => setTestForm({...testForm, kondisiEkonomi: Number(e.target.value)})}>
                          <option value={1}>Mampu</option>
                          <option value={2}>Menengah</option>
                          <option value={3}>Kurang Mampu</option>
                        </select>
                      </div>
                      <div className={styles.formGroup}>
                        <label>Jml Pelanggaran</label>
                        <input type="number" className="input-glass" min="0" max="50" value={testForm.jumlahPelanggaran} onChange={(e) => setTestForm({...testForm, jumlahPelanggaran: Number(e.target.value)})} />
                      </div>
                    </div>

                    <div className={styles.formToggleRow}>
                      <label className="toggle-switch">
                        <input type="checkbox" checked={testForm.penerimaKIP} onChange={(e) => setTestForm({...testForm, penerimaKIP: e.target.checked})} />
                        <span className="toggle-slider"></span>
                      </label>
                      <span className={styles.toggleLabel}>Penerima KIP/PIP</span>
                    </div>

                    <div className={styles.formToggleRow}>
                      <label className="toggle-switch">
                        <input type="checkbox" checked={testForm.nilaiTurun} onChange={(e) => setTestForm({...testForm, nilaiTurun: e.target.checked})} />
                        <span className="toggle-slider"></span>
                      </label>
                      <span className={styles.toggleLabel}>Nilai Menurun Signifikan</span>
                    </div>

                    <button type="submit" className={`btn-primary ${styles.predictBtn}`}>
                      Prediksi Cepat <ChevronRight size={16} />
                    </button>
                  </form>
                </div>

                <div className={styles.resultSection}>
                  <h3 className={styles.resultTitle}>Hasil Prediksi Real-Time</h3>
                  {livePrediction ? (
                    <div className={styles.resultBox}>
                      <RiskGauge score={livePrediction.skorRisiko} size={160} />
                      <div className={styles.resultDetails}>
                        <StatusBadge status={livePrediction.status} />
                        <span className={styles.confidenceText}>Confidence: {livePrediction.confidence}%</span>
                      </div>
                    </div>
                  ) : (
                    <div className={styles.loadingData}>Mengkonfigurasi model...</div>
                  )}
                </div>
              </div>
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}
