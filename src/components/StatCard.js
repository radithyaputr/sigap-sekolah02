import styles from './Components.module.css';

export default function StatCard({ title, value, subtitle, icon: Icon, trend, trendDir }) {
  return (
    <div className={`glass-card ${styles.statCard}`}>
      <div className={styles.statHeader}>
        <div>
          <h3 className={styles.statTitle}>{title}</h3>
          <div className={styles.statValueWrapper}>
            <span className={styles.statValue}>{value}</span>
            {trend && (
              <span className={`${styles.statTrend} ${trendDir === 'up' ? styles.trendUp : styles.trendDown}`}>
                {trendDir === 'up' ? '↗' : '↘'} {trend}
              </span>
            )}
          </div>
        </div>
        <div className={styles.statIconWrapper}>
          <Icon size={24} />
        </div>
      </div>
      {subtitle && <p className={styles.statSubtitle}>{subtitle}</p>}
    </div>
  );
}
