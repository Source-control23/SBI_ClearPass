import React, { useState, useEffect, useMemo, useCallback } from 'react';
import './DevicesQuarantinedDashboard.css';
import SummaryCards from './SummaryCards';

const API_BASE = '/api/dashboard';

export default function DevicesQuarantinedDashboard({
  loading = false,
  selectedCircle = 'All',
}) {

  const [summaryData,    setSummaryData]    = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(true);

  // ── Fetch summary (circle-aware, just needs counts) ───────────────────────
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
      console.error('Summary fetch error:', err);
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
        avCount:    avTotal,    // ← Quarantined chart AV segment
        adCount:    adTotal,    // ← Rejected chart
        otherCount: otherTotal, // ← Quarantined chart Others segment
        total:      grandTotal,
      },
    };
  }, [summaryData]);

  if (loading || summaryLoading) {
    return (
      <div className="dashboard-quarantined">
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Loading dashboard data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-quarantined">
      <SummaryCards data={uiData} />
      <QuarantinedTable selectedCircle={selectedCircle} />
    </div>
  );
}


// ── Table Component ───────────────────────────────────────────────────────────
function QuarantinedTable({ selectedCircle }) {

  // ← "Others" label instead of "Win. Patch"
  const TABS = [
    { key: 'AV',    label: 'AV'     },
    { key: 'Other', label: 'Others' },
  ];

  const [activeTab,    setActiveTab]    = useState('AV');
  const [pages,        setPages]        = useState({ AV: 1, Other: 1 });
  const [pageSize,     setPageSize]     = useState(10);
  const [reasons,      setReasons]      = useState({ AV: null, Other: null });
  const [searchInput,  setSearchInput]  = useState('');
  const [search,       setSearch]       = useState('');
  const [apiData,      setApiData]      = useState(null);
  const [tableLoading, setTableLoading] = useState(false);
  const [error,        setError]        = useState(null);

  // ── Debounce search ───────────────────────────────────────────────────────
  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchInput), 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // ── Reset on circle change ────────────────────────────────────────────────
  useEffect(() => {
    setPages({ AV: 1, Other: 1 });
    setReasons({ AV: null, Other: null });
    setSearchInput('');
    setSearch('');
  }, [selectedCircle]);

  // ── Reset on tab change ───────────────────────────────────────────────────
  useEffect(() => {
    setPages(p => ({ ...p, [activeTab]: 1 }));
    setSearchInput('');
    setSearch('');
  }, [activeTab]);

  // ── Fetch table data ──────────────────────────────────────────────────────
  const fetchData = useCallback(async () => {
    setTableLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        avPage:    pages.AV,
        adPage:    1,
        otherPage: pages.Other,
        pageSize,
        ...(search        && { search }),
        ...(reasons.AV    && { avReason:    reasons.AV }),
        ...(reasons.Other && { otherReason: reasons.Other }),
        // ← Pass circle to backend for filtering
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
      console.error('Quarantine fetch error:', err);
      setError(`Failed to load data: ${err.message}`);
    } finally {
      setTableLoading(false);
    }
  }, [pages.AV, pages.Other, pageSize, search, reasons, selectedCircle]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // ── Active tab data ───────────────────────────────────────────────────────
  const activeTabData = useMemo(() => {
    if (!apiData) return { items: [], totalCount: 0, totalPages: 0, availableReasons: [] };
    const map = {
      AV: {
        ...apiData.avIssues?.devices,
        availableReasons: apiData.avIssues?.availableReasons ?? [],
      },
      Other: {
        ...apiData.otherIssues?.devices,
        availableReasons: apiData.otherIssues?.availableReasons ?? [],
      },
    };
    return map[activeTab] ?? { items: [], totalCount: 0, totalPages: 0, availableReasons: [] };
  }, [apiData, activeTab]);

  const counts = useMemo(() => ({
    AV:    apiData?.avIssues?.devices?.totalCount    ?? 0,
    Other: apiData?.otherIssues?.devices?.totalCount ?? 0,
  }), [apiData]);

  // ── Handlers ──────────────────────────────────────────────────────────────
  const handlePageChange = (newPage) =>
    setPages(p => ({ ...p, [activeTab]: newPage }));

  const handleReasonToggle = (reason) => {
    setReasons(prev => ({
      ...prev,
      [activeTab]: prev[activeTab] === reason ? null : reason,
    }));
    setPages(p => ({ ...p, [activeTab]: 1 }));
  };

  const handleClearFilters = () => {
    setReasons(prev => ({ ...prev, [activeTab]: null }));
    setSearchInput('');
  };

  const mapDevice = (device, index) => ({
    id:         device.macAddress || index,
    ipAddress:  device.ipAddress  ?? '—',
    macAddress: device.macAddress ?? '—',
    hostname:   device.hostname   ?? '—',
    reason:     device.quarantineReason ?? device.quarantineCategory ?? '—',
    branch:     device.branchCode ?? '—',
    circle:     device.circleCode ?? '—',
    timestamp:  device.eventTime
      ? new Date(device.eventTime).toLocaleString()
      : '—',
  });

  const currentData = useMemo(
    () => (activeTabData.items ?? []).map(mapDevice),
    [activeTabData.items]
  );

  const currentPage = pages[activeTab];
  const totalPages  = activeTabData.totalPages ?? 0;
  const totalCount  = activeTabData.totalCount ?? 0;
  const startIndex  = totalCount > 0 ? (currentPage - 1) * pageSize + 1 : 0;
  const endIndex    = Math.min(currentPage * pageSize, totalCount);

  const pageButtons = useMemo(() => {
    const start = Math.max(1, currentPage - 2);
    const end   = Math.min(totalPages, start + 4);
    return Array.from({ length: end - start + 1 }, (_, i) => start + i);
  }, [currentPage, totalPages]);

  return (
    <div className="av-quarantined-section">

      {/* Header */}
      <div className="av-quarantined-header">
        <h3>AV - Quarantined Devices</h3>
        <button className="export-all-btn">EXPORT ALL</button>
      </div>

      {/* Controls */}
      <div className="quarantined-controls">
        <div className="controls-left">

          {/* Tab toggle — AV | Others */}
          <div className="filter-toggle">
            {TABS.map(({ key, label }) => (
              <button
                key={key}
                className={`toggle-btn ${activeTab === key ? 'active' : ''}`}
                onClick={() => setActiveTab(key)}
              >
                {label}
                {counts[key] > 0 && (
                  <span className="tab-badge">{counts[key]}</span>
                )}
              </button>
            ))}
          </div>

          {/* Reason filters */}
          <span className="filters-label">Filters:</span>
          <div className="filter-checkboxes">
            {(activeTabData.availableReasons ?? []).map(reason => (
              <label key={reason} className="filter-checkbox-label">
                <input
                  type="checkbox"
                  checked={reasons[activeTab] === reason}
                  onChange={() => handleReasonToggle(reason)}
                />
                <span>{reason}</span>
              </label>
            ))}
          </div>

          <button className="clear-all-btn" onClick={handleClearFilters}>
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
              setPages({ AV: 1, Other: 1 });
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
                <th>IP ADDRESS</th>
                <th>MAC ADDRESS</th>
                <th>HOSTNAME</th>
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
                    <td>{row.ipAddress}</td>
                    <td>{row.macAddress}</td>
                    <td>{row.hostname}</td>
                    <td>{row.reason}</td>
                    <td>{row.branch}</td>
                    <td>{row.circle}</td>
                    <td>{row.timestamp}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '20px' }}>
                    No {activeTab === 'Other' ? 'Others' : 'AV'} quarantined devices found
                    {selectedCircle !== 'All' ? ` for circle: ${selectedCircle}` : ''}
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
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage === 1 || tableLoading}
          >
            Previous
          </button>

          {pageButtons.map(pageNum => (
            <button
              key={pageNum}
              className={currentPage === pageNum ? 'active' : ''}
              onClick={() => handlePageChange(pageNum)}
              disabled={tableLoading}
            >
              {pageNum}
            </button>
          ))}

          <button
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={currentPage === totalPages || tableLoading}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}