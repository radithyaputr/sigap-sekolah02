'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useML } from '@/components/MLProvider';
import Sidebar from '@/components/Sidebar';
import StatCard from '@/components/StatCard';
import StatusBadge from '@/components/StatusBadge';
import { getStatistics, getTrendData, getTopRisiko } from '@/data/dataset';
import {
  Users, AlertTriangle, ShieldCheck, Activity, BrainCircuit,
  ChevronRight, BarChart3, TrendingUp, Plus, X
} from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, AreaChart, Area
} from 'recharts';
import styles from './Dashboard.module.css';

export default function Dashboard() {
  const router = useRouter();
  const { model, isTraining, trainingProgress, dataset, metrics } = useML();
  const [stats, setStats] = useState({ total: 0, aman: 0, waspada: 0, berisiko: 0 });
  const [trendData, setTrendData] = useState([]);
  const [topRisiko, setTopRisiko] = useState([]);
  const [showWelcome, setShowWelcome] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newStudent, setNewStudent] = useState({
    nama: '',
    kelas: 'VII-A',
    kehadiran: 100,
    nilaiRataRata: 85,
    jumlahPelanggaran: 0,
    kondisiEkonomi: 1,
    penerimaKIP: false,
    nilaiTurun: false
  });
  const { addStudent } = useML();

  const handleAddSubmit = (e) => {
    e.preventDefault();
    const added = addStudent(newStudent);
    setShowAddModal(false);
    // Redirect to analysis page for the new student
    router.push(`/analisis?id=${added.id}`);
  };

  useEffect(() => {
    if (dataset) {
      setStats(getStatistics(dataset));
      setTrendData(getTrendData(dataset));
      setTopRisiko(getTopRisiko(dataset, 5));
    }
  }, [dataset]);

  // Loading Screen if training
  if (isTraining) {
    return (
      <div className="loading-screen">
        <BrainCircuit size={64} className="loading-logo animate-pulse" />
        <h2 className="loading-logo">Melatih AI Model...</h2>
        <div className="progress-bar-container loading-progress">
          <div
            className="progress-bar-fill"
            style={{ width: `${trainingProgress.percent}%` }}
          />
        </div>
        <p className="loading-text">{trainingProgress.message}</p>
      </div>
    );
  }

  return (
    <div className="app-layout">
      <Sidebar />
      <main className={`main-content ${styles.main}`}>
        
        {/* Header */}
        <header className={styles.header}>
          <div>
            <h1 className={styles.greeting}>Selamat Datang, Guru BK</h1>
            <p className={styles.subtitle}>Ringkasan Prediksi Risiko Putus Sekolah (Update Hari Ini)</p>
          </div>
          <div className={styles.headerActions}>
            <button className="btn-primary" onClick={() => setShowAddModal(true)}>
              <Plus size={16} /> Tambah Siswa Baru
            </button>
            <div className="badge-purple">
              <BrainCircuit size={14} />
              AI Accuracy: {metrics?.accuracy || 0}%
            </div>
          </div>
        </header>

        {/* Stats Grid */}
        <div className={styles.statsGrid}>
          <StatCard
            title="Total Siswa"
            value={stats.total.toLocaleString()}
            subtitle="Dalam pantauan sistem"
            icon={Users}
          />
          <StatCard
            title="Siswa Aman"
            value={stats.aman.toLocaleString()}
            subtitle={`${((stats.aman / stats.total) * 100).toFixed(1)}% dari total`}
            icon={ShieldCheck}
            trend="1.2%"
            trendDir="up"
          />
          <StatCard
            title="Waspada"
            value={stats.waspada.toLocaleString()}
            subtitle="Perlu perhatian khusus"
            icon={Activity}
          />
          <StatCard
            title="Berisiko Tinggi"
            value={stats.berisiko.toLocaleString()}
            subtitle="Butuh intervensi segera"
            icon={AlertTriangle}
            trend="0.4%"
            trendDir="down"
          />
        </div>

        <div className={styles.dashboardGrid}>
          {/* Chart Area */}
          <div className={`glass-card ${styles.chartCard}`}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>
                <TrendingUp size={20} className={styles.titleIcon} />
                Tren Prediksi Risiko (6 Bulan)
              </h2>
            </div>
            <div className={styles.chartContainer}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorRisiko" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorWaspada" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="bulan" axisLine={false} tickLine={false} />
                  <YAxis axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="waspada"
                    name="Waspada"
                    stroke="#f59e0b"
                    fillOpacity={1}
                    fill="url(#colorWaspada)"
                  />
                  <Area
                    type="monotone"
                    dataKey="berisiko"
                    name="Berisiko Tinggi"
                    stroke="#ef4444"
                    fillOpacity={1}
                    fill="url(#colorRisiko)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Top Risk Table */}
          <div className={`glass-card ${styles.tableCard}`}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>
                <AlertTriangle size={20} className={styles.titleIconDanger} />
                Prioritas Intervensi (Top 5)
              </h2>
            </div>
            <div className={styles.tableWrapper}>
              <table className="glass-table">
                <thead>
                  <tr>
                    <th>Nama Siswa</th>
                    <th>Kelas</th>
                    <th>Skor Risiko</th>
                    <th>Status</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {topRisiko.map((siswa) => (
                    <tr key={siswa.id}>
                      <td>
                        <div className={styles.studentName}>{siswa.nama}</div>
                        <div className={styles.studentId}>NIS: {1000 + siswa.id}</div>
                      </td>
                      <td>{siswa.kelas}</td>
                      <td>
                        <span className={styles.riskScoreText}>{siswa.skorRisiko}%</span>
                      </td>
                      <td>
                        <StatusBadge status={siswa.status} />
                      </td>
                      <td>
                        <button
                          className={styles.actionBtn}
                          onClick={() => router.push(`/analisis?id=${siswa.id}`)}
                        >
                          Analisis AI <ChevronRight size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>

      {/* Welcome Modal */}
      {showWelcome && (
        <div className="modal-overlay" onClick={() => setShowWelcome(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className={styles.welcomeModalHeader}>
              <BrainCircuit size={40} className={styles.welcomeIcon} />
              <h2 className={styles.welcomeTitle}>Sistem Siap!</h2>
            </div>
            <p className={styles.welcomeText}>
              Model Random Forest telah selesai dilatih menggunakan dataset <strong>3000 siswa</strong>.
              <br /><br />
              <strong>Akurasi Model: {metrics?.accuracy}%</strong>
            </p>
            <div className={styles.welcomeMetrics}>
              <div className={styles.wMetric}>
                <span>Recall</span>
                <strong>{metrics?.recall}%</strong>
              </div>
              <div className={styles.wMetric}>
                <span>F1 Score</span>
                <strong>{metrics?.f1Score}%</strong>
              </div>
            </div>
            <button
              className={`btn-primary ${styles.welcomeBtn}`}
              onClick={() => setShowWelcome(false)}
            >
              Mulai Eksplorasi
            </button>
          </div>
        </div>
      )}

      {/* Tambah Siswa Modal */}
      {showAddModal && (
        <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className={styles.addModalHeader}>
              <h2 className={styles.addModalTitle}>Tambah Siswa Baru</h2>
              <button className={styles.closeBtn} onClick={() => setShowAddModal(false)}>
                <X size={20} />
              </button>
            </div>
            <p className={styles.addModalDesc}>
              Masukkan data siswa baru. Sistem akan otomatis memprediksi tingkat risiko putus sekolah.
            </p>
            <form onSubmit={handleAddSubmit} className={styles.addForm}>
              <div className={styles.formGroup}>
                <label>Nama Siswa</label>
                <input 
                  type="text" required className="input-glass" placeholder="Contoh: Budi Santoso"
                  value={newStudent.nama} onChange={(e) => setNewStudent({...newStudent, nama: e.target.value})}
                />
              </div>
              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label>Kelas</label>
                  <input 
                    type="text" required className="input-glass" placeholder="Contoh: X-IPA 1"
                    value={newStudent.kelas} onChange={(e) => setNewStudent({...newStudent, kelas: e.target.value})}
                  />
                </div>
                <div className={styles.formGroup}>
                  <label>Persentase Kehadiran (%)</label>
                  <input 
                    type="number" min="0" max="100" required className="input-glass"
                    value={newStudent.kehadiran} onChange={(e) => setNewStudent({...newStudent, kehadiran: Number(e.target.value)})}
                  />
                </div>
              </div>
              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label>Nilai Akademik Rata-rata</label>
                  <input 
                    type="number" min="0" max="100" required className="input-glass"
                    value={newStudent.nilaiRataRata} onChange={(e) => setNewStudent({...newStudent, nilaiRataRata: Number(e.target.value)})}
                  />
                </div>
                <div className={styles.formGroup}>
                  <label>Jumlah Pelanggaran</label>
                  <input 
                    type="number" min="0" max="50" required className="input-glass"
                    value={newStudent.jumlahPelanggaran} onChange={(e) => setNewStudent({...newStudent, jumlahPelanggaran: Number(e.target.value)})}
                  />
                </div>
              </div>
              <div className={styles.formGroup}>
                <label>Kondisi Ekonomi</label>
                <select className="input-glass" value={newStudent.kondisiEkonomi} onChange={(e) => setNewStudent({...newStudent, kondisiEkonomi: Number(e.target.value)})}>
                  <option value={1}>Mampu (Berkecukupan)</option>
                  <option value={2}>Menengah</option>
                  <option value={3}>Kurang Mampu</option>
                </select>
              </div>
              <div className={styles.formToggleRow}>
                <label className="toggle-switch">
                  <input type="checkbox" checked={newStudent.penerimaKIP} onChange={(e) => setNewStudent({...newStudent, penerimaKIP: e.target.checked})} />
                  <span className="toggle-slider"></span>
                </label>
                <span className={styles.toggleLabel}>Siswa adalah penerima PIP/KIP</span>
              </div>
              <button type="submit" className={`btn-primary ${styles.welcomeBtn} ${styles.submitAddBtn}`}>
                Simpan & Analisis Risiko
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
