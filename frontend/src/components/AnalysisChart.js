import React, { useMemo } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';
import './AnalysisChart.css';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

function AnalysisChart({ analysisData }) {
  // Extract data with safe defaults
  const papersPerYear = analysisData?.papers_per_year || {};
  const topKeywords = analysisData?.top_keywords || [];

  // Memoize chart data - always computed, never conditionally
  const yearChartData = useMemo(() => {
    const years = Object.keys(papersPerYear).sort((a, b) => a - b).slice(-15);
    const counts = years.map((y) => papersPerYear[y]);

    return {
      labels: years,
      datasets: [
        {
          label: 'Papers Published',
          data: counts,
          borderColor: '#3b82f6',
          backgroundColor: 'rgba(59, 130, 246, 0.1)',
          fill: true,
          tension: 0.4,
          pointRadius: 4,
          pointBackgroundColor: '#3b82f6',
          pointBorderColor: 'white',
          pointBorderWidth: 2,
          pointHoverRadius: 6,
        },
      ],
    };
  }, [papersPerYear]);

  const keywordsChartData = useMemo(() => {
    return {
      labels: topKeywords.slice(0, 8),
      datasets: [
        {
          label: 'Keyword Frequency',
          data: topKeywords.slice(0, 8).map((_, i) => 10 - i),
          backgroundColor: [
            'rgba(59, 130, 246, 0.8)',
            'rgba(16, 185, 129, 0.8)',
            'rgba(249, 115, 22, 0.8)',
            'rgba(168, 85, 247, 0.8)',
            'rgba(236, 72, 153, 0.8)',
            'rgba(14, 165, 233, 0.8)',
            'rgba(34, 197, 94, 0.8)',
            'rgba(251, 146, 60, 0.8)',
          ],
          borderColor: [
            '#3b82f6',
            '#10b981',
            '#f97316',
            '#a855f7',
            '#ec4899',
            '#0ea5e9',
            '#22c55e',
            '#fb923c',
          ],
          borderWidth: 2,
          borderRadius: 6,
        },
      ],
    };
  }, [topKeywords]);

  const chartOptions = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: true,
        position: 'top',
        labels: {
          font: {
            size: 12,
            weight: 600,
          },
          color: '#475569',
          padding: 16,
        },
      },
      tooltip: {
        backgroundColor: '#1e293b',
        padding: 12,
        titleFont: {
          size: 12,
          weight: 600,
        },
        bodyFont: {
          size: 12,
        },
        borderColor: '#475569',
        borderWidth: 1,
      },
    },
    scales: {
      x: {
        ticks: {
          font: {
            size: 11,
          },
          color: '#64748b',
        },
        grid: {
          color: 'rgba(100, 116, 139, 0.1)',
        },
      },
      y: {
        ticks: {
          font: {
            size: 11,
          },
          color: '#64748b',
        },
        grid: {
          color: 'rgba(100, 116, 139, 0.1)',
        },
      },
    },
  }), []);

  // Only render if we have data
  if (!analysisData || (Object.keys(papersPerYear).length === 0 && topKeywords.length === 0)) {
    return null;
  }

  return (
    <div className="analysis-chart">
      <div className="chart-container">
        <h3 className="chart-title">Papers Over Time</h3>
        <div className="chart-wrapper">
          <Line data={yearChartData} options={chartOptions} />
        </div>
      </div>

      <div className="chart-container">
        <h3 className="chart-title">Top Keywords</h3>
        <div className="chart-wrapper">
          <Bar data={keywordsChartData} options={chartOptions} />
        </div>
      </div>
    </div>
  );
}

export default AnalysisChart;
