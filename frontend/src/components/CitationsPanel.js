import React, { useState } from 'react';
import './CitationsPanel.css';

function CitationsPanel({ citations }) {
  const [copied, setCopied] = useState(false);

  if (!citations) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(citations);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="citations-panel">
      <div className="citations-header">
        <h2 className="citations-title">APA Citations</h2>
        <button
          className="copy-button"
          onClick={handleCopy}
          title="Copy all citations"
        >
          {copied ? '✓ Copied' : '📋 Copy'}
        </button>
      </div>

      <div className="citations-content">
        <pre className="citations-text">{citations}</pre>
      </div>
    </div>
  );
}

export default CitationsPanel;
