import styles from './Components.module.css';

export default function RiskGauge({ score, size = 120 }) {
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (score / 100) * circumference;

  let colorClass = styles.gaugeSafe;
  if (score >= 65) colorClass = styles.gaugeDanger;
  else if (score >= 40) colorClass = styles.gaugeWarning;

  return (
    <div className={styles.gaugeWrapper} style={{ width: size, height: size }}>
      <svg className={styles.gaugeSvg} width={size} height={size}>
        <circle
          className={styles.gaugeBg}
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={strokeWidth}
        />
        <circle
          className={`${styles.gaugeProgress} ${colorClass}`}
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className={styles.gaugeContent}>
        <span className={styles.gaugeScore}>{Math.round(score)}%</span>
        <span className={styles.gaugeLabel}>Risiko</span>
      </div>
    </div>
  );
}
