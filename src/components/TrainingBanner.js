'use client';

import { BrainCircuit } from 'lucide-react';

export default function TrainingBanner({ progress, visible, error }) {
  if (!visible && !error) return null;

  if (error && !visible) {
    return (
      <div className="training-banner training-banner-error" role="alert">
        <span className="training-banner-title">Gagal melatih model: {error}</span>
      </div>
    );
  }

  return (
    <div className="training-banner" role="status" aria-live="polite">
      <BrainCircuit size={18} className="training-banner-icon" />
      <div className="training-banner-content">
        <span className="training-banner-title">Melatih AI Model di background...</span>
        <span className="training-banner-message">{progress.message}</span>
      </div>
      <div className="training-banner-bar">
        <div
          className="training-banner-fill"
          style={{ width: `${progress.percent}%` }}
        />
      </div>
      <span className="training-banner-percent">{progress.percent}%</span>
    </div>
  );
}
