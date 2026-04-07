import React from 'react';
import './ExecutionTraceLog.css';

function ExecutionTraceLog({ logs, loading }) {
  const getStatusIcon = (status) => {
    switch (status) {
      case 'in_progress':
        return '⏳';
      case 'completed':
        return '✓';
      case 'error':
        return '✕';
      default:
        return '•';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'in_progress':
        return '#f59e0b';
      case 'completed':
        return '#10b981';
      case 'error':
        return '#ef4444';
      default:
        return '#6b7280';
    }
  };

  return (
    <div className="execution-trace-log">
      <h3 className="trace-title">Execution Trace</h3>

      {logs.length === 0 && !loading && (
        <div className="trace-empty">
          <p className="trace-empty-text">Submit a query to see execution logs</p>
        </div>
      )}

      <div className="trace-timeline">
        {logs.map((log, index) => (
          <div key={index} className="trace-item">
            <div
              className="trace-dot"
              style={{ backgroundColor: getStatusColor(log.status) }}
              title={log.status}
            >
              {getStatusIcon(log.status)}
            </div>

            <div className="trace-content">
              <p className="trace-step">{log.step}</p>
              <p className="trace-time">
                {new Date(log.timestamp).toLocaleTimeString()}
              </p>
            </div>
          </div>
        ))}

        {loading && (
          <div className="trace-item trace-item-loading">
            <div className="trace-dot trace-dot-loading">
              <span className="spinner-small"></span>
            </div>
            <div className="trace-content">
              <p className="trace-step">Processing...</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default ExecutionTraceLog;
