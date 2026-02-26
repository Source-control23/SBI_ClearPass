import React, { useState, useEffect, useCallback } from 'react';
import './NASDashboard.css';

const API_BASE = 'https://localhost:7215/api/nas';

function getHeaders() {
  const token = localStorage.getItem('authToken');
  return { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' };
}

// Summary Cards
function NASSummaryCards({ data }) {
  const cards = [
    { label: 'Total NAS Devices',    value: data.TotalNASDevices    ?? 0, className: 'card-total'    },
    { label: 'Active NAS Devices',   value: data.ActiveNASDevices   ?? 0, className: 'card-active'   },
    { label: 'Inactive NAS Devices', value: data.InactiveNASDevices ?? 0, className: 'card-inactive' },
  ];
  return (
    <div className="nas-summary-cards">
      {cards.map((card) => (
        <div key={card.label} className={`nas-summary-card ${card.className}`}>
          <div className="nas-card-value">{card.value.toLocaleString()}</div>
          <div className="nas-card-label">{card.label}</div>
        </div>
      ))}
    </div>
  );
}

export default function NASDashboard({ selectedCircle = 'All' }) {

  const [devices,     setDevices]     = useState([]);
  const [summaryData, setSummaryData] = useState({ TotalNASDevices: 0, ActiveNASDevices: 0, InactiveNASDevices: 0 });
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState(null);

  const [statusFilter,    setStatusFilter]    = useState('All');
  const [searchTerm,      setSearchTerm]      = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [pageNumber,      setPageNumber]      = useState(1);
  const [pageSize,        setPageSize]        = useState(10);
  const [totalRecords,    setTotalRecords]    = useState(0);
  const [totalPages,      setTotalPages]      = useState(1);

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchTerm), 400);
    return () => clearTimeout(t);
  }, [searchTerm]);

  // Reset filters when circle changes
  useEffect(() => {
    setPageNumber(1);
    setSearchTerm('');
    setDebouncedSearch('');
    setStatusFilter('All');
  }, [selectedCircle]);

  // Reset page when filters/pageSize change
  useEffect(() => {
    setPageNumber(1);
  }, [statusFilter, debouncedSearch, pageSize]);

  // ── SINGLE FETCH — backend now returns correct TotalNASDevices/Active/Inactive
  // regardless of activeOnly filter, so no separate summary fetch needed
  const fetchNASData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ pageNumber, pageSize });
      if (selectedCircle !== 'All')    params.append('circleCode', selectedCircle);
      if (statusFilter === 'Active')   params.append('activeOnly', 'true');
      if (statusFilter === 'Inactive') params.append('activeOnly', 'false');
      if (debouncedSearch.trim())      params.append('search', debouncedSearch.trim());

      const res = await fetch(`${API_BASE}?${params}`, { method: 'GET', headers: getHeaders() });
      if (!res.ok) throw new Error(`API error: ${res.status} ${res.statusText}`);

      const data = await res.json();

      // Table data
      setDevices(data.Devices      ?? data.devices      ?? []);
      setTotalRecords(data.TotalRecords ?? data.totalRecords ?? 0);
      setTotalPages(data.TotalPages     ?? data.totalPages   ?? 1);

      // Summary cards — backend computes these BEFORE applying activeOnly filter
      // so they always show full counts for the selected circle/search
      setSummaryData({
        TotalNASDevices:    data.TotalNASDevices    ?? data.totalNASDevices    ?? 0,
        ActiveNASDevices:   data.ActiveNASDevices   ?? data.activeNASDevices   ?? 0,
        InactiveNASDevices: data.InactiveNASDevices ?? data.inactiveNASDevices ?? 0,
      });

    } catch (err) {
      console.error('NAS fetch error:', err.message);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [selectedCircle, statusFilter, debouncedSearch, pageNumber, pageSize]);

  useEffect(() => { fetchNASData(); }, [fetchNASData]);

  // Pagination helpers
  const getPageNumbers = () => {
    const pages = [];
    if (totalPages <= 5) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else if (pageNumber <= 3) {
      pages.push(1, 2, 3, 4, '...', totalPages);
    } else if (pageNumber >= totalPages - 2) {
      pages.push(1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
    } else {
      pages.push(1, '...', pageNumber - 1, pageNumber, pageNumber + 1, '...', totalPages);
    }
    return pages;
  };

  const indexOfFirst = (pageNumber - 1) * pageSize + 1;
  const indexOfLast  = Math.min(pageNumber * pageSize, totalRecords);

  const mapDevice = (device, index) => {
    const isActive    = device.IsActive ?? device.isActive;
    const lastSeenRaw = device.LastSeen ?? device.lastSeen;
    return {
      id:           device.Id           ?? index,
      nasIp:        device.NasIp        ?? device.nasIp        ?? '-',
      requestCount: device.RequestCount ?? device.requestCount ?? 0,
      lastSeen:     lastSeenRaw ? new Date(lastSeenRaw).toLocaleString() : '-',
      branchCode:   device.BranchCode   ?? device.branchCode   ?? '-',
      branchName:   device.BranchName   ?? device.branchName   ?? '-',
      sourceSystem: device.SourceSystem ?? device.sourceSystem ?? '-',
      eventType:    device.EventType    ?? device.eventType    ?? '-',
      circleCode:   device.CircleCode   ?? device.circleCode   ?? '-',
      status:       isActive === true ? 'Active' : isActive === false ? 'Inactive' : (device.Status ?? device.status ?? '-'),
    };
  };

  const tableData = devices.map(mapDevice);

  if (error) {
    return (
      <div className="dashboard-nas">
        <div className="error-state" style={{ padding: '20px', color: 'red', textAlign: 'center' }}>
          <p>Failed to load NAS data: {error}</p>
          <button onClick={fetchNASData} style={{ marginTop: '10px', padding: '8px 16px', cursor: 'pointer' }}>Retry</button>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-nas">

      <NASSummaryCards data={summaryData} />

      <div className="nas-devices-section">
        <div className="nas-devices-header">
          <h3>
            NAS Devices
            {selectedCircle !== 'All' && (
              <span style={{ fontSize: '14px', fontWeight: 'normal', marginLeft: '10px', color: '#666' }}>
                Circle: {selectedCircle}
              </span>
            )}
          </h3>
          <button className="export-all-btn">EXPORT ALL</button>
        </div>

        <div className="quarantined-controls">
          <div className="controls-left">
            <div className="filter-toggle">
              {['All', 'Active', 'Inactive'].map(s => (
                <button key={s} className={`toggle-btn ${statusFilter === s ? 'active' : ''}`} onClick={() => setStatusFilter(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
          <div className="controls-right">
            <div className="search-box">
              <input
                type="text"
                placeholder="Search IP, Circle, Source..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="table-controls">
          <div className="show-entries">
            <span>Show entries:</span>
            <select value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))}>
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </div>
        </div>

        <div className="data-table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>NAS IP</th>
                <th>REQUEST COUNT</th>
                <th>BRANCH CODE</th>
                <th>BRANCH NAME</th>
                <th>SOURCE SYSTEM</th>
                <th>EVENT TYPE</th>
                <th>CIRCLE</th>
                <th>STATUS</th>
                <th>LAST SEEN</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: '30px', color: '#666' }}>Loading...</td>
                </tr>
              ) : tableData.length > 0 ? (
                tableData.map(row => (
                  <tr key={row.id}>
                    <td>{row.nasIp}</td>
                    <td>{row.requestCount}</td>
                    <td>{row.branchCode}</td>
                    <td>{row.branchName}</td>
                    <td>{row.sourceSystem}</td>
                    <td>{row.eventType}</td>
                    <td>{row.circleCode}</td>
                    <td>
                      <span className={`status-badge ${row.status === 'Active' ? 'status-active' : row.status === 'Inactive' ? 'status-inactive' : ''}`}>
                        {row.status}
                      </span>
                    </td>
                    <td>{row.lastSeen}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: '20px' }}>
                    No NAS devices found{selectedCircle !== 'All' ? ` for circle: ${selectedCircle}` : ''}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="pagination-container">
            <div className="pagination-info">
              {totalRecords > 0 ? `Showing ${indexOfFirst} to ${indexOfLast} of ${totalRecords} entries` : 'No entries to show'}
            </div>
            <div className="pagination-controls">
              <button onClick={() => setPageNumber(p => Math.max(1, p - 1))} disabled={pageNumber === 1 || loading}>Previous</button>
              {getPageNumbers().map((number, index) =>
                number === '...' ? (
                  <span key={`e-${index}`} className="pagination-ellipsis">...</span>
                ) : (
                  <button key={number} className={pageNumber === number ? 'active' : ''} onClick={() => setPageNumber(number)} disabled={loading}>
                    {number}
                  </button>
                )
              )}
              <button onClick={() => setPageNumber(p => Math.min(totalPages, p + 1))} disabled={pageNumber === totalPages || totalPages === 0 || loading}>Next</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}