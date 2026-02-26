import React, { useState, useEffect, useCallback } from 'react';

const API_BASE = 'https://localhost:7215/api/devices';

function getHeaders() {
  const token = localStorage.getItem('authToken');
  return {
    'Content-Type':  'application/json',
    'Accept':        'application/json',
    'Authorization': `Bearer ${token}`,
  };
}

export default function DevicesTable({ selectedCircle }) {

  const [devices,      setDevices]      = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [error,        setError]        = useState('');

  // Server-side pagination
  const [pageNumber,    setPageNumber]    = useState(1);
  const [pageSize,      setPageSize]      = useState(10);
  const [totalRecords,  setTotalRecords]  = useState(0);
  const [totalPages,    setTotalPages]    = useState(1);

  // Filters
  const [searchTerm,      setSearchTerm]      = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter,    setStatusFilter]    = useState('All');

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchTerm), 400);
    return () => clearTimeout(t);
  }, [searchTerm]);

  // Reset to page 1 when filters/circle change
  useEffect(() => {
    setPageNumber(1);
    setSearchTerm('');
    setDebouncedSearch('');
    setStatusFilter('All');
  }, [selectedCircle]);

  useEffect(() => {
    setPageNumber(1);
  }, [statusFilter, debouncedSearch, pageSize]);

  // Fetch
  const fetchDevices = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const token = localStorage.getItem('authToken');
      if (!token) throw new Error('No authentication token found');

      const params = new URLSearchParams({
        authType:     '802.1x',
        machinesOnly: 'true',
        pageNumber,
        pageSize,
      });

      if (selectedCircle && selectedCircle !== 'All') params.append('circleCode', selectedCircle);
      if (statusFilter !== 'All')                     params.append('status', statusFilter);
      if (debouncedSearch.trim())                     params.append('search', debouncedSearch.trim());

      const response = await fetch(`${API_BASE}?${params}`, {
        method: 'GET',
        headers: getHeaders(),
      });

      if (!response.ok) {
        if (response.status === 401) throw new Error('Authentication failed. Please log in again.');
        throw new Error(`Failed to fetch devices: ${response.status}`);
      }

      const result = await response.json();

      // Handle paginated response { Data, TotalRecords, TotalPages }
      setDevices(result.Data         ?? result.data         ?? []);
      setTotalRecords(result.TotalRecords ?? result.totalRecords ?? 0);
      setTotalPages(result.TotalPages     ?? result.totalPages   ?? 1);

    } catch (err) {
      console.error('Error fetching devices:', err);
      setError(err.message || 'Failed to load devices');
    } finally {
      setLoading(false);
    }
  }, [selectedCircle, statusFilter, debouncedSearch, pageNumber, pageSize]);

  useEffect(() => { fetchDevices(); }, [fetchDevices]);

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

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleString('en-IN', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
      hour12: false,
    });
  };

  const getStatusBadge = (status) => {
    const styles = {
      Accept:     { backgroundColor: '#dcfce7', color: '#16a34a', border: '1px solid #16a34a' },
      Quarantine: { backgroundColor: '#fee2e2', color: '#dc2626', border: '1px solid #dc2626' },
      Reject:     { backgroundColor: '#fef9c3', color: '#ca8a04', border: '1px solid #ca8a04' },
    };
    const style = styles[status] || { backgroundColor: '#f3f4f6', color: '#6b7280' };
    return (
      <span style={{ ...style, padding: '2px 10px', borderRadius: '12px', fontSize: '12px', fontWeight: '600' }}>
        {status}
      </span>
    );
  };

  if (error) {
    return (
      <div style={{ padding: '16px', backgroundColor: '#fee2e2', borderRadius: '8px', color: '#dc2626' }}>
        <span>⚠️ {error}</span>
        <button onClick={fetchDevices} style={{ marginLeft: '12px', padding: '4px 12px', cursor: 'pointer' }}>
          Retry
        </button>
      </div>
    );
  }

  return (
    <div style={{ padding: '16px' }}>

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '600' }}>
          Devices (Total: {totalRecords})
        </h3>
        <button
          onClick={fetchDevices}
          style={{ padding: '6px 14px', backgroundColor: '#3b82f6', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '13px' }}
        >
          Refresh
        </button>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '16px', flexWrap: 'wrap', alignItems: 'center' }}>
        <input
          type="text"
          placeholder="Search MAC, Username, NAS IP, Circle..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{ flex: 1, minWidth: '200px', padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '13px' }}
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={{ padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '13px', backgroundColor: '#fff' }}
        >
          <option value="All">All Status</option>
          <option value="Accept">Accept</option>
          <option value="Quarantine">Quarantine</option>
          <option value="Reject">Reject</option>
        </select>
        <select
          value={pageSize}
          onChange={(e) => setPageSize(Number(e.target.value))}
          style={{ padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '13px', backgroundColor: '#fff' }}
        >
          <option value={10}>10 / page</option>
          <option value={25}>25 / page</option>
          <option value={50}>50 / page</option>
          <option value={100}>100 / page</option>
        </select>
      </div>

      {/* Table */}
      <div style={{ overflowX: 'auto', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
          <thead>
            <tr style={{ backgroundColor: '#f9fafb', borderBottom: '2px solid #e5e7eb' }}>
              {['#', 'MAC Address', 'Username', 'NAS IP', 'Circle', 'Auth Type', 'Status', 'Event Time'].map((col) => (
                <th key={col} style={{ padding: '10px 14px', textAlign: 'left', fontWeight: '600', color: '#374151', whiteSpace: 'nowrap' }}>
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={8} style={{ padding: '32px', textAlign: 'center', color: '#9ca3af' }}>
                  Loading devices...
                </td>
              </tr>
            ) : devices.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ padding: '32px', textAlign: 'center', color: '#9ca3af' }}>
                  No devices found
                </td>
              </tr>
            ) : (
              devices.map((device, index) => (
                <tr
                  key={(device.MacAddress ?? device.macAddress) + index}
                  style={{ borderBottom: '1px solid #f3f4f6', backgroundColor: index % 2 === 0 ? '#ffffff' : '#f9fafb' }}
                >
                  <td style={{ padding: '10px 14px', color: '#9ca3af' }}>
                    {indexOfFirst + index}
                  </td>
                  <td style={{ padding: '10px 14px', fontFamily: 'monospace', fontWeight: '500' }}>
                    {device.MacAddress ?? device.macAddress ?? '-'}
                  </td>
                  <td style={{ padding: '10px 14px', color: '#374151', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {device.Username ?? device.username ?? '-'}
                  </td>
                  <td style={{ padding: '10px 14px', fontFamily: 'monospace' }}>
                    {device.NasIp ?? device.nasIp ?? '-'}
                  </td>
                  <td style={{ padding: '10px 14px' }}>
                    <span style={{ backgroundColor: '#eff6ff', color: '#1d4ed8', padding: '2px 8px', borderRadius: '10px', fontSize: '12px', fontWeight: '500' }}>
                      {device.CircleCode ?? device.circleCode ?? '-'}
                    </span>
                  </td>
                  <td style={{ padding: '10px 14px', color: '#6b7280' }}>
                    {device.AuthType ?? device.authType ?? '-'}
                  </td>
                  <td style={{ padding: '10px 14px' }}>
                    {getStatusBadge(device.Status ?? device.status)}
                  </td>
                  <td style={{ padding: '10px 14px', color: '#6b7280', whiteSpace: 'nowrap' }}>
                    {formatDate(device.EventTime ?? device.eventTime)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '16px', flexWrap: 'wrap', gap: '8px' }}>
          <span style={{ fontSize: '13px', color: '#6b7280' }}>
            {totalRecords > 0 ? `Showing ${indexOfFirst} to ${indexOfLast} of ${totalRecords} devices` : 'No devices to show'}
          </span>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            <button onClick={() => setPageNumber(1)} disabled={pageNumber === 1 || loading} style={btnStyle(pageNumber === 1)}>«</button>
            <button onClick={() => setPageNumber(p => Math.max(1, p - 1))} disabled={pageNumber === 1 || loading} style={btnStyle(pageNumber === 1)}>‹</button>

            {getPageNumbers().map((number, index) =>
              number === '...' ? (
                <span key={`e-${index}`} style={{ padding: '6px 4px', color: '#9ca3af' }}>...</span>
              ) : (
                <button
                  key={number}
                  onClick={() => setPageNumber(number)}
                  disabled={loading}
                  style={{
                    ...btnStyle(false),
                    backgroundColor: pageNumber === number ? '#3b82f6' : '#fff',
                    color:           pageNumber === number ? '#fff'     : '#374151',
                    fontWeight:      pageNumber === number ? '600'      : '400',
                  }}
                >
                  {number}
                </button>
              )
            )}

            <button onClick={() => setPageNumber(p => Math.min(totalPages, p + 1))} disabled={pageNumber === totalPages || loading} style={btnStyle(pageNumber === totalPages)}>›</button>
            <button onClick={() => setPageNumber(totalPages)} disabled={pageNumber === totalPages || loading} style={btnStyle(pageNumber === totalPages)}>»</button>
          </div>
        </div>
      )}
    </div>
  );
}

const btnStyle = (disabled) => ({
  padding: '6px 10px',
  border: '1px solid #d1d5db',
  borderRadius: '6px',
  backgroundColor: disabled ? '#f3f4f6' : '#fff',
  color:           disabled ? '#9ca3af' : '#374151',
  cursor:          disabled ? 'not-allowed' : 'pointer',
  fontSize: '13px',
});