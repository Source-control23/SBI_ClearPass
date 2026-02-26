import React, { useState } from 'react';
import './Header.css';

export default function Header({ circles = [], selectedCircle, onCircleChange }) {
  const [exporting, setExporting] = useState(false);
  const [exportType, setExportType] = useState('devices');

  const handleExport = async () => {
    setExporting(true);
    try {
      const token = localStorage.getItem('authToken');

      if (!token) {
        alert('Authentication token not found. Please log in again.');
        return;
      }

      const response = await fetch(
        `http://localhost:7215/api/dashboard/export/csv?dataType=${exportType}`,
        {
          method: 'GET',
          headers: {
            'Accept': '*/*',
            'Authorization': `Bearer ${token}`,
          },
        }
      );

      if (response.status === 401) {
        alert('Session expired. Please log in again.');
        return;
      }

      if (response.status === 400) {
        const errorText = await response.text();
        alert(`Bad request: ${errorText}`);
        return;
      }

      if (!response.ok) {
        throw new Error(`Export failed with status: ${response.status}`);
      }

      // Try to get filename from Content-Disposition header
      const contentDisposition = response.headers.get('Content-Disposition');
      let filename = `${exportType}_${new Date().toISOString().slice(0, 10)}.csv`;
      if (contentDisposition) {
        const match = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
        if (match) filename = match[1].replace(/['"]/g, '');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

    } catch (error) {
      console.error('Export error:', error);
      alert(`Export failed: ${error.message}`);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="header-container">
      <div className="header-bottom">

        {/* Circle Dropdown */}
        <div className="header-right-modern">
          <div className="control-group">
            <label>Circle:</label>
            <select
              value={selectedCircle}
              onChange={(e) => onCircleChange(e.target.value)}
              className="circle-select-modern"
            >
              {circles.map(circle => (
                <option key={circle} value={circle}>{circle}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Controls: Time Filter + Export Type + Export Button */}
        <div className="header-controls">

          {/* Today / Week Toggle */}
          <div className="time-filter-group">
            <button className="time-filter-btn active">Today</button>
            <button className="time-filter-btn">Week</button>
          </div>

          {/* Export Type Selector */}
          <select
            value={exportType}
            onChange={(e) => setExportType(e.target.value)}
            className="circle-select-modern"
            style={{ padding: '6px 12px', fontSize: '13px', borderRadius: '6px' }}
          >
            <option value="devices">Devices</option>
            <option value="quarantine">Quarantine</option>
            <option value="historical">Historical</option>
          </select>

          {/* Export Button */}
          <button
            className="export-btn-modern"
            onClick={handleExport}
            disabled={exporting}
            style={{
              opacity: exporting ? 0.7 : 1,
              cursor: exporting ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            {exporting ? (
              <>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  style={{ animation: 'spin 1s linear infinite' }}
                >
                  <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                </svg>
                Exporting...
              </>
            ) : (
              <>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
                Export
              </>
            )}
          </button>

        </div>
      </div>
    </div>
  );
}