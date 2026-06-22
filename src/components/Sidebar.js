'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, UserSearch, FlaskConical, ShieldCheck, Brain } from 'lucide-react';
import { useML } from './MLProvider';
import styles from './Sidebar.module.css';

const NAV_ITEMS = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/analisis', label: 'Analisis Siswa', icon: UserSearch },
  { href: '/sandbox', label: 'AI Sandbox', icon: FlaskConical },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { metrics, isTraining } = useML();

  return (
    <aside className={styles.sidebar}>
      {/* Logo Area */}
      <div className={styles.logoArea}>
        <div className={styles.logoIcon}>
          <Brain size={28} />
        </div>
        <div>
          <h1 className={styles.logoTitle}>SIGAP</h1>
          <p className={styles.logoSubtitle}>Sekolah</p>
        </div>
      </div>

      <p className={styles.tagline}>Sistem Identifikasi Gejala Anak berisiko Putus Sekolah</p>

      {/* Navigation */}
      <nav className={styles.nav}>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`${styles.navItem} ${isActive ? styles.navItemActive : ''}`}
            >
              <Icon size={20} />
              <span>{item.label}</span>
              {isActive && <div className={styles.activeIndicator} />}
            </Link>
          );
        })}
      </nav>

      {/* Model Status */}
      <div className={styles.modelStatus}>
        <div className={styles.statusHeader}>
          <ShieldCheck size={16} />
          <span>AI Model Status</span>
        </div>
        {isTraining ? (
          <div className={styles.statusTraining}>
            <div className={styles.pulsingDot} />
            <span>Sedang melatih...</span>
          </div>
        ) : metrics ? (
          <div className={styles.statusReady}>
            <div className={styles.readyDot} />
            <span>Model Siap</span>
            <span className={styles.accuracyBadge}>{metrics.accuracy}%</span>
          </div>
        ) : (
          <div className={styles.statusTraining}>
            <div className={styles.pulsingDot} />
            <span>Menunggu model...</span>
          </div>
        )}
      </div>

      {/* Responsible AI Badge */}
      <div className={styles.raiBadge}>
        <ShieldCheck size={14} />
        <span>Responsible AI Active</span>
      </div>
    </aside>
  );
}
