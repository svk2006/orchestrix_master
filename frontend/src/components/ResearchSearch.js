import React, { useState } from 'react';
import './ResearchSearch.css';

function ResearchSearch({ onSubmit, loading }) {
  const [query, setQuery] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (query.trim()) {
      onSubmit(query);
      setQuery('');
    }
  };

  return (
    <div className="research-search">
      <div className="search-header">
        <h1 className="search-title">Orchestrix</h1>
        <p className="search-subtitle">Multi-Agent Research Intelligence Platform</p>
      </div>

      <form onSubmit={handleSubmit} className="search-form">
        <div className="input-group">
          <input
            type="text"
            placeholder="Enter your research query (e.g., 'machine learning optimization techniques')..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            disabled={loading}
            className="search-input"
          />
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="search-button"
          >
            {loading ? (
              <>
                <span className="spinner"></span>
                Researching...
              </>
            ) : (
              '→ Search'
            )}
          </button>
        </div>
      </form>

      <div className="search-info">
        <p className="info-text">
          Our multi-agent system will search academic papers, analyze trends, generate citations, and identify key insights and contradictions.
        </p>
      </div>
    </div>
  );
}

export default ResearchSearch;
