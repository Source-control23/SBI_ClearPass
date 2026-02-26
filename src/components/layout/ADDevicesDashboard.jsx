import React, { useState, useEffect, useMemo, useCallback } from 'react';
import './ADDevicesDashboard.css';
import SummaryCards from './SummaryCards';

const API_BASE = '/api/dashboard';

export default function ADDevicesDashboard({
  loading        = false,
  selectedCircle = 'All',
}) {

  const [summaryData,    setSummaryData]    = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(true);

  // ── Fetch summary for cards/charts (circle-aware) ─────────────────────────
  const fetchSummaryData = useCallback(async () => {
    setSummaryLoading(true);
    try {
      const params = new URLSearchParams({
        avPage: 1, adPage: 1, otherPage: 1, pageSize: 1,
        ...(selectedCircle && selectedCircle !== 'All' && { circleCode: selectedCircle }),
      });

      const token = localStorage.getItem('authToken');
      const res = await fetch(`${API_BASE}/quarantine?${params}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type':  'application/json',
          'Accept':        'application/json',
        },
      });

      const contentType = res.headers.get('content-type');
      if (!contentType?.includes('application/json'))
        throw new Error('Invalid response — check Vite proxy');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const data = await res.json();
      setSummaryData(data);
    } catch (err) {
      console.error('AD Summary fetch error:', err);
      setSummaryData(null);
    } finally {
      setSummaryLoading(false);
    }
  }, [selectedCircle]);

  useEffect(() => { fetchSummaryData(); }, [fetchSummaryData]);

  // ── Map to SummaryCards shape ─────────────────────────────────────────────
  const uiData = useMemo(() => {
    const raw      = summaryData || {};
    const avTotal    = raw?.avIssues?.devices?.totalCount    ?? 0;
    const adTotal    = raw?.adIssues?.devices?.totalCount    ?? 0;
    const otherTotal = raw?.otherIssues?.devices?.totalCount ?? 0;
    const grandTotal = avTotal + adTotal + otherTotal;

    return {
      summary: {
        authenticationFailed: {
          machines802_1x: raw?.otherIssues?.authenticationFailed ?? otherTotal,
          mabMachines:    raw?.otherIssues?.other ?? 0,
        },
        totalQuarantined: {
          healthyMachines:   0,
          unhealthyMachines: grandTotal,
        },
      },
      cards: {
        adReportFailed: {
          notScanned:   raw?.avIssues?.notScanned   ?? 0,
          notUpdated:   raw?.avIssues?.notUpdated   ?? 0,
          notInstalled: raw?.avIssues?.notInstalled ?? 0,
        },
        adReportRejected: {
          accountDisabled: raw?.adIssues?.accountDisabled    ?? 0,
          unknownCA:       raw?.adIssues?.certificateInvalid ?? 0,
          userNotFound:    raw?.adIssues?.userNotFound       ?? 0,
          logonFailure:    0,
          others:          0,
        },
      },
      totalConnectedDevices: raw?.totalConnectedDevices ?? 0,
      lastUpdated: new Date().toLocaleString(),
      quarantinedByCategory: {
        avCount:    avTotal,
        adCount:    adTotal,
        otherCount: otherTotal,
        total:      grandTotal,
      },
    };
  }, [summaryData]);

  if (loading || summaryLoading) {
    return (
      <div className="dashboard-modern">
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Loading dashboard data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-modern">
      <SummaryCards data={uiData} />
      <ADReportTable selectedCircle={selectedCircle} />
    </div>
  );
}


// ── AD Table Component ────────────────────────────────────────────────────────
function ADReportTable({ selectedCircle }) {

  const [filterType,    setFilterType]    = useState('AD');
  const [selectedFilters, setSelectedFilters] = useState([]);
  const [searchInput,   setSearchInput]   = useState('');
  const [search,        setSearch]        = useState('');
  const [pageSize,      setPageSize]      = useState(10);
  const [currentPage,   setCurrentPage]   = useState(1);
  const [apiData,       setApiData]       = useState(null);
  const [tableLoading,  setTableLoading]  = useState(false);
  const [error,         setError]         = useState(null);
  const [activeReason,  setActiveReason]  = useState(null);

  // ── Debounce search ───────────────────────────────────────────────────────
  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchInput), 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // ── Reset on circle change ────────────────────────────────────────────────
  useEffect(() => {
    setCurrentPage(1);
    setActiveReason(null);
    setSelectedFilters([]);
    setSearchInput('');
    setSearch('');
  }, [selectedCircle]);

  // ── Reset on filter type change ───────────────────────────────────────────
  useEffect(() => {
    setCurrentPage(1);
    setActiveReason(null);
    setSelectedFilters([]);
    setSearchInput('');
    setSearch('');
  }, [filterType]);

  // ── Fetch AD devices ──────────────────────────────────────────────────────
  const fetchData = useCallback(async () => {
    setTableLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        avPage:    1,
        adPage:    currentPage,
        otherPage: 1,
        pageSize,
        ...(search       && { search }),
        ...(activeReason && { adReason: activeReason }),
        ...(selectedCircle && selectedCircle !== 'All' && { circleCode: selectedCircle }),
      });

      const token = localStorage.getItem('authToken');
      const res = await fetch(`${API_BASE}/quarantine?${params}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type':  'application/json',
          'Accept':        'application/json',
        },
      });

      const contentType = res.headers.get('content-type');
      if (!contentType?.includes('application/json'))
        throw new Error('Invalid response — check Vite proxy');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const data = await res.json();
      setApiData(data);
    } catch (err) {
      console.error('AD fetch error:', err);
      setError(`Failed to load data: ${err.message}`);
    } finally {
      setTableLoading(false);
    }
  }, [currentPage, pageSize, search, activeReason, selectedCircle]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // ── AD data slice ─────────────────────────────────────────────────────────
  const adData = useMemo(() => ({
    items:            apiData?.adIssues?.devices?.items            ?? [],
    totalCount:       apiData?.adIssues?.devices?.totalCount       ?? 0,
    totalPages:       apiData?.adIssues?.devices?.totalPages       ?? 0,
    availableReasons: apiData?.adIssues?.availableReasons          ?? [],
  }), [apiData]);

  // ── Map device row ────────────────────────────────────────────────────────
  const mapDevice = (device, index) => ({
    id:         device.macAddress || index,
    macAddress: device.macAddress       ?? '—',
    hostname:   device.hostname         ?? '—',
    username:   device.username         ?? '—',
    reason:     device.quarantineReason ?? device.quarantineCategory ?? '—',
    branch:     device.branchCode       ?? '—',
    circle:     device.circleCode       ?? '—',
    timestamp:  device.eventTime
      ? new Date(device.eventTime).toLocaleString()
      : '—',
  });

  const currentData = useMemo(
    () => adData.items.map(mapDevice),
    [adData.items]
  );

  // ── Handlers ──────────────────────────────────────────────────────────────
  const handleReasonToggle = (reason) => {
    const newReason = activeReason === reason ? null : reason;
    setActiveReason(newReason);
    setCurrentPage(1);
  };

  const handleClearAll = () => {
    setActiveReason(null);
    setSelectedFilters([]);
    setSearchInput('');
    setCurrentPage(1);
  };

  // ── Pagination ────────────────────────────────────────────────────────────
  const totalPages = adData.totalPages;
  const totalCount = adData.totalCount;
  const startIndex = totalCount > 0 ? (currentPage - 1) * pageSize + 1 : 0;
  const endIndex   = Math.min(currentPage * pageSize, totalCount);

  const pageButtons = useMemo(() => {
    const start = Math.max(1, currentPage - 2);
    const end   = Math.min(totalPages, start + 4);
    return Array.from({ length: end - start + 1 }, (_, i) => start + i);
  }, [currentPage, totalPages]);

  return (
    <div className="ad-report-section">

      {/* Header */}
      <div className="ad-report-header">
        <h3>AD Report - Rejected Devices</h3>
        <button className="export-all-btn" onClick={() => console.log('Export')}>
          EXPORT ALL
        </button>
      </div>

      {/* Controls */}
      <div className="report-controls">
        <div className="controls-left">

          {/* Tab toggle */}
          <div className="filter-toggle">
            <button
              className={`toggle-btn ${filterType === 'AD' ? 'active' : ''}`}
              onClick={() => setFilterType('AD')}
            >
              AD
              {adData.totalCount > 0 && (
                <span className="tab-badge">{adData.totalCount}</span>
              )}
            </button>
            <button
              className={`toggle-btn ${filterType === 'MAB' ? 'active' : ''}`}
              onClick={() => setFilterType('MAB')}
            >
              MAB
            </button>
          </div>

          {/* Reason filter checkboxes */}
          <span className="filters-label">Filters:</span>
          <div className="filter-checkboxes">
            {adData.availableReasons.map(reason => (
              <label key={reason} className="filter-checkbox-label">
                <input
                  type="checkbox"
                  checked={activeReason === reason}
                  onChange={() => handleReasonToggle(reason)}
                />
                <span>{reason}</span>
              </label>
            ))}
          </div>

          <button className="clear-all-btn" onClick={handleClearAll}>
            Clear All
          </button>
        </div>

        {/* Search */}
        <div className="controls-right">
          <div className="search-box">
            <input
              type="text"
              placeholder="Search MAC, Hostname, Branch..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Page size */}
      <div className="table-controls">
        <div className="show-entries">
          <span>Show entries:</span>
          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setCurrentPage(1);
            }}
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="data-table-container">
        {tableLoading ? (
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Loading...</p>
          </div>
        ) : error ? (
          <div className="error-state">
            <p>{error}</p>
            <button onClick={fetchData}>Retry</button>
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>MAC ADDRESS</th>
                <th>HOSTNAME</th>
                <th>USERNAME</th>
                <th>REASON</th>
                <th>BRANCH</th>
                <th>CIRCLE</th>
                <th>TIMESTAMP</th>
              </tr>
            </thead>
            <tbody>
              {currentData.length > 0 ? (
                currentData.map(row => (
                  <tr key={row.id}>
                    <td>{row.macAddress}</td>
                    <td>{row.hostname}</td>
                    <td>{row.username}</td>
                    <td>{row.reason}</td>
                    <td>{row.branch}</td>
                    <td>{row.circle}</td>
                    <td>{row.timestamp}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '20px' }}>
                    {selectedCircle !== 'All'
                      ? `No AD rejected devices found for circle: ${selectedCircle}`
                      : 'No AD rejected devices found'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      <div className="pagination-container">
        <div className="pagination-info">
          {totalCount > 0
            ? `Showing ${startIndex} to ${endIndex} of ${totalCount} entries`
            : 'No entries to show'}
        </div>

        <div className="pagination-controls">
          <button
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={currentPage === 1 || tableLoading}
          >
            Previous
          </button>

          {pageButtons.map(pageNum => (
            <button
              key={pageNum}
              className={currentPage === pageNum ? 'active' : ''}
              onClick={() => setCurrentPage(pageNum)}
              disabled={tableLoading}
            >
              {pageNum}
            </button>
          ))}

          <button
            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages || tableLoading}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}