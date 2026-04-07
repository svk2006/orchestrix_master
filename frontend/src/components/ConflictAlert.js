import React from 'react';
import './ConflictAlert.css';

function ConflictAlert() {
  return (
    <div className="conflict-alert">
      <div className="conflict-alert-icon">⚠</div>
      <div className="conflict-alert-text">
        Academic Contradiction Detected
      </div>
      <div className="conflict-alert-subtitle">
        The synthesis report identifies conflicting viewpoints across papers
      </div>
    </div>
  );
}

export default ConflictAlert;
