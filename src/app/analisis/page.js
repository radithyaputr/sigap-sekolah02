'use client';

import { useState, useEffect, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useML } from '@/components/MLProvider';
import Sidebar from '@/components/Sidebar';
import RiskGauge from '@/components/RiskGauge';
import StatusBadge from '@/components/StatusBadge';
import {
  UserSearch, AlertCircle, FileText, CheckCircle2, AlertTriangle,
  Lightbulb, Save, Info, MapPin, GraduationCap, X, BrainCircuit
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, ReferenceLine
} from 'recharts';
import styles from './Analisis.module.css';
import {
  KONDISI_EKONOMI_LABELS, PENDIDIKAN_ORTU_LABELS, STATUS_ORTU_LABELS
} from '@/data/dataset';

function AnalisisContent() {
  const searchParams = useSearchParams();
  const studentIdParam = searchParams.get('id');
  
  const { dataset, predict, explain, getRecommendations } = useML();
  const [selectedId, setSelectedId] = useState('');
  const [siswa, setSiswa] = useState(null);
  const [prediction, setPrediction] = useState(null);
  const [explanations, setExplanations] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  
  // Validation Form State
  const [showModal, setShowModal] = useState(false);
  const [catatan, setCatatan] = useState('');
  const [isSaved, setIsSaved] = useState(false);

  // Sort dataset for dropdown (highest risk first)
  const sortedStudents = useMemo(() => {
    if (!dataset) return [];
    return [...dataset].sort((a, b) => b.skorRisiko - a.skorRisiko);
  }, [dataset]);

  useEffect(() => {
    if (dataset && dataset.length > 0) {
      const idToSelect = studentIdParam || sortedStudents[0].id.toString();
      setSelectedId(idToSelect);
    }
  }, [studentIdParam, dataset, sortedStudents]);

  useEffect(() => {
    let cancelled = false;

    async function runAnalysis() {
      if (selectedId && dataset.length > 0) {
        const s = dataset.find((d) => d.id.toString() === selectedId);
        if (!s) return;

        setSiswa(s);
        setIsSaved(false);
        setCatatan('');

        const pred = await predict(s);
        if (cancelled || !pred) return;

        setPrediction(pred);
        const expl = await explain(s);
        if (cancelled) return;

        setExplanations(expl);
        setRecommendations(getRecommendations(expl, s));
      }
    }

    runAnalysis();
    return () => { cancelled = true; };
  }, [selectedId, dataset, predict, explain, getRecommendations]);

  const handleSaveValidation = (e) => {
    e.preventDefault();
    setIsSaved(true);
    setTimeout(() => {
      setShowModal(false);
    }, 1500);
  };

  const formatChartValue = (value) => {
    return value > 0 ? `+${value.toFixed(1)}%` : `${value.toFixed(1)}%`;
  };

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className={styles.customTooltip}>
          <p className={styles.tooltipLabel}>{data.label}</p>
          <p className={styles.tooltipValue}>
            Kontribusi ke Risiko: <strong className={data.direction === 'risk' ? styles.textDanger : styles.textSafe}>
              {formatChartValue(data.contribution)}
            </strong>
          </p>
          <p className={styles.tooltipDetail}>
            Nilai Aktual: {data.value}
          </p>
        </div>
      );
    }
    return null;
  };

  if (!siswa || !prediction) {
    return (
      <main className={`main-content ${styles.main}`}>
        <div className="loading-inline">Memuat data analisis...</div>
      </main>
    );
  }

  return (
    <main className={`main-content ${styles.main}`}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Analisis Mendalam & Intervensi</h1>
          <p className={styles.subtitle}>Penjelasan SHAP (Model Interpretability) & Human-in-the-Loop Validation</p>
        </div>
        
        <div className={styles.selectWrapper}>
          <select 
            className="input-glass" 
            value={selectedId} 
            onChange={(e) => setSelectedId(e.target.value)}
          >
            {sortedStudents.slice(0, 100).map(s => (
              <option key={s.id} value={s.id}>
                {s.nama} - Risiko: {s.skorRisiko}%
              </option>
            ))}
          </select>
        </div>
      </header>

      <div className={styles.gridLayout}>
        {/* Left Column: Profile & Factors */}
        <div className={styles.leftCol}>
          
          {/* Profile Card */}
          <div className={`glass-card ${styles.profileCard}`}>
            <div className={styles.profileHeader}>
              <div className={styles.avatar}>
                <UserSearch size={32} />
              </div>
              <div className={styles.profileInfo}>
                <h2 className={styles.studentName}>{siswa.nama}</h2>
                <div className={styles.studentTags}>
                  <span className={styles.tag}><GraduationCap size={14}/> {siswa.kelas} ({siswa.jenjang})</span>
                  <span className={styles.tag}><MapPin size={14}/> Jarak: {siswa.jarakRumahKm} km</span>
                  <StatusBadge status={prediction.status} />
                </div>
              </div>
              <div className={styles.gaugeContainer}>
                <RiskGauge score={prediction.skorRisiko} size={100} />
              </div>
            </div>

            <div className={styles.dataGrid}>
              <div className={styles.dataItem}>
                <span className={styles.dataLabel}>Kehadiran</span>
                <span className={`${styles.dataValue} ${siswa.kehadiran < 75 ? styles.textDanger : ''}`}>
                  {siswa.kehadiran}%
                </span>
              </div>
              <div className={styles.dataItem}>
                <span className={styles.dataLabel}>Nilai Rata-rata</span>
                <span className={`${styles.dataValue} ${siswa.nilaiRataRata < 70 ? styles.textWarning : ''}`}>
                  {siswa.nilaiRataRata}
                </span>
              </div>
              <div className={styles.dataItem}>
                <span className={styles.dataLabel}>Pelanggaran</span>
                <span className={`${styles.dataValue} ${siswa.jumlahPelanggaran > 2 ? styles.textDanger : ''}`}>
                  {siswa.jumlahPelanggaran} Kasus
                </span>
              </div>
              <div className={styles.dataItem}>
                <span className={styles.dataLabel}>Kondisi Ekonomi</span>
                <span className={styles.dataValue}>
                  {KONDISI_EKONOMI_LABELS[siswa.kondisiEkonomi]}
                  {siswa.penerimaKIP && <span className="badge-accent" style={{marginLeft: 8}}>KIP</span>}
                </span>
              </div>
              <div className={styles.dataItem}>
                <span className={styles.dataLabel}>Status Orang Tua</span>
                <span className={styles.dataValue}>{STATUS_ORTU_LABELS[siswa.statusOrtu]}</span>
              </div>
              <div className={styles.dataItem}>
                <span className={styles.dataLabel}>Pendidikan Ortu</span>
                <span className={styles.dataValue}>{PENDIDIKAN_ORTU_LABELS[siswa.pendidikanOrtu]}</span>
              </div>
            </div>
          </div>

          {/* AI Explanation (SHAP) */}
          <div className={`glass-card ${styles.chartCard}`}>
            <div className={styles.cardHeader}>
              <h3 className={styles.cardTitle}>
                <BrainCircuit size={18} className={styles.iconAccent} />
                AI Explanation (Faktor Penentu Risiko)
              </h3>
              <div className={styles.tooltipIcon} title="Berdasarkan algoritma SHAP-like permutation importance yang menunjukkan seberapa besar sebuah faktor menyumbang pada persentase risiko putus sekolah siswa ini.">
                <Info size={16} />
              </div>
            </div>
            
            <div className={styles.chartArea}>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart
                  layout="vertical"
                  data={explanations.slice(0, 6)} // Top 6 features
                  margin={{ top: 10, right: 30, left: 40, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="rgba(255,255,255,0.05)" />
                  <XAxis type="number" hide />
                  <YAxis 
                    dataKey="label" 
                    type="category" 
                    axisLine={false} 
                    tickLine={false}
                    width={130}
                    tick={{ fill: '#94a3b8', fontSize: 12 }}
                  />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.05)' }} />
                  <ReferenceLine x={0} stroke="rgba(255,255,255,0.2)" />
                  <Bar dataKey="contribution" radius={[0, 4, 4, 0]} barSize={24}>
                    {explanations.slice(0, 6).map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={entry.direction === 'risk' ? '#ef4444' : '#10b981'} 
                        fillOpacity={0.8}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className={styles.chartLegend}>
              <span className={styles.legendItem}><span className={styles.dotDanger}></span> Meningkatkan Risiko</span>
              <span className={styles.legendItem}><span className={styles.dotSafe}></span> Mengurangi Risiko</span>
            </div>
          </div>
        </div>

        {/* Right Column: Interventions */}
        <div className={styles.rightCol}>
          <div className={`glass-card ${styles.interventionCard}`}>
            <div className={styles.cardHeader}>
              <h3 className={styles.cardTitle}>
                <Lightbulb size={18} className={styles.iconWarning} />
                Rekomendasi Intervensi AI
              </h3>
            </div>
            
            <div className={styles.recommendationList}>
              {recommendations.map((rec, i) => (
                <div key={i} className={`${styles.recItem} ${rec.priority === 'tinggi' ? styles.recHigh : styles.recMed}`}>
                  <div className={styles.recIcon}>{rec.icon}</div>
                  <div className={styles.recContent}>
                    <h4 className={styles.recTitle}>
                      {rec.title}
                      {rec.priority === 'tinggi' && <span className={styles.badgeUrgent}>Segera</span>}
                    </h4>
                    <p className={styles.recDesc}>{rec.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Human in the loop action */}
            <div className={styles.hitlSection}>
              <h4 className={styles.hitlTitle}>Human-in-the-Loop Validation</h4>
              <p className={styles.hitlDesc}>
                AI hanya memberikan rekomendasi. Keputusan akhir dan tindak lanjut tetap berada di tangan Guru BK.
              </p>
              <button 
                className={`btn-primary btn-large ${styles.hitlBtn}`}
                onClick={() => setShowModal(true)}
                disabled={isSaved}
              >
                {isSaved ? (
                  <><CheckCircle2 size={20} /> Tersimpan</>
                ) : (
                  <><CheckCircle2 size={20} /> Validasi Guru & Catat Tindak Lanjut</>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Validation Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>Catat Tindak Lanjut</h3>
              <button className={styles.closeBtn} onClick={() => setShowModal(false)}>
                <X size={20} />
              </button>
            </div>
            <p className={styles.modalDesc}>
              Validasi hasil analisis AI untuk siswa <strong>{siswa.nama}</strong> dan catat langkah intervensi yang akan atau telah dilakukan.
            </p>

            <form onSubmit={handleSaveValidation} className={styles.form}>
              <div className={styles.formGroup}>
                <label className={styles.label}>Akurasi Prediksi AI (Validasi Guru)</label>
                <select className="input-glass" required defaultValue="sesuai">
                  <option value="sesuai">Sesuai dengan kondisi nyata</option>
                  <option value="sebagian">Sebagian sesuai</option>
                  <option value="tidak_sesuai">Tidak sesuai (False Positive)</option>
                </select>
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label}>Tindakan yang Direncanakan</label>
                <div className={styles.checkboxGroup}>
                  <label className={styles.checkboxLabel}>
                    <input type="checkbox" /> Pemanggilan Siswa
                  </label>
                  <label className={styles.checkboxLabel}>
                    <input type="checkbox" /> Kunjungan Rumah (Home Visit)
                  </label>
                  <label className={styles.checkboxLabel}>
                    <input type="checkbox" /> Koordinasi dengan Wali Kelas
                  </label>
                  <label className={styles.checkboxLabel}>
                    <input type="checkbox" /> Pengajuan Bantuan Sosial/PIP
                  </label>
                </div>
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label}>Catatan Tambahan (Opsional)</label>
                <textarea 
                  className="input-glass" 
                  placeholder="Tuliskan catatan khusus atau observasi manual di luar data sistem..."
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                ></textarea>
              </div>

              {!isSaved ? (
                <button type="submit" className={`btn-primary ${styles.submitBtn}`}>
                  <Save size={18} /> Simpan Data & Latih Ulang
                </button>
              ) : (
                <button type="button" className={`btn-success ${styles.submitBtn}`} disabled>
                  <CheckCircle2 size={18} /> Berhasil Disimpan
                </button>
              )}
            </form>
          </div>
        </div>
      )}
    </main>
  );
}

export default function AnalisisSiswa() {
  return (
    <div className="app-layout">
      <Sidebar />
      <Suspense fallback={<div className="main-content">Memuat...</div>}>
        <AnalisisContent />
      </Suspense>
    </div>
  );
}
