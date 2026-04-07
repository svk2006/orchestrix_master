import React, { useState } from 'react';
import axios from 'axios';
import './App.css';
import ResearchSearch from './components/ResearchSearch';
import SynthesisPanel from './components/SynthesisPanel';
import CitationsPanel from './components/CitationsPanel';
import AnalysisChart from './components/AnalysisChart';
import ExecutionTraceLog from './components/ExecutionTraceLog';
import ConflictAlert from './components/ConflictAlert';

const API_BASE_URL = 'http://localhost:8000/api';

function App() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [executionLogs, setExecutionLogs] = useState([]);
  const [conflictDetected, setConflictDetected] = useState(false);
  const [error, setError] = useState(null);

  const handleResearchSubmit = async (query) => {
    setLoading(true);
    setError(null);
    setResult(null);
    setExecutionLogs([]);
    setConflictDetected(false);

    try {
      const response = await axios.post(`${API_BASE_URL}/research`, {
        query: query,
      });

      setResult(response.data);
      setExecutionLogs(response.data.execution_log || []);
      setConflictDetected(response.data.contradictions_detected || false);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        err.message ||
        'An error occurred during research'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-container">
      {/* Conflict Alert Banner */}
      {conflictDetected && (
        <ConflictAlert />
      )}

      {/* Main Dashboard */}
      <div className="dashboard">
        {/* Left Panel */}
        <div className="left-panel">
          <div className="left-panel-content">
            {/* Research Input */}
            <ResearchSearch
              onSubmit={handleResearchSubmit}
              loading={loading}
            />

            {/* Error Display */}
            {error && (
              <div className="error-container">
                <p className="error-text">{error}</p>
              </div>
            )}

            {/* Synthesis Report */}
            {result && (
              <>
                <SynthesisPanel synthesis={result.synthesis_report} />

                {/* Citations */}
                <CitationsPanel citations={result.citations} />
              </>
            )}
          </div>
        </div>

        {/* Right Panel */}
        <div className="right-panel">
          {/* Charts Section */}
          <div className="right-panel-top">
            {result && result.analysis_data && (
              <AnalysisChart analysisData={result.analysis_data} />
            )}
            {!result && !loading && (
              <div className="placeholder-chart">
                <p>Submit a research query to see analysis charts</p>
              </div>
            )}
          </div>

          {/* Execution Trace Log */}
          <div className="right-panel-bottom">
            <ExecutionTraceLog logs={executionLogs} loading={loading} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
