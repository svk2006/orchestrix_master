import React from 'react';
import './SynthesisPanel.css';

function SynthesisPanel({ synthesis }) {
  if (!synthesis) return null;

  // Check if contradiction is in the synthesis report
  const hasContradiction = synthesis.includes('[CONTRADICTION]');
  const cleanSynthesis = synthesis.replace('[CONTRADICTION]', '').trim();

  return (
    <div className="synthesis-panel">
      <div className="synthesis-header">
        <h2 className="synthesis-title">Synthesis Report</h2>
        {hasContradiction && (
          <span className="contradiction-badge">⚠ Conflicts Found</span>
        )}
      </div>

      <div className="synthesis-content">
        <p className="synthesis-text">{cleanSynthesis}</p>
      </div>
    </div>
  );
}

export default SynthesisPanel;
