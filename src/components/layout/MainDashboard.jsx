import React, { useState, useEffect } from 'react';
import './MainDashboard.css';
import SummaryCards from './SummaryCards';

const computeQuarantineCounts = (deviceDetails) => {
  const adIssueCounts = {
    'Account disabled': 0,
    'Unknown CA':       0,
    'User not found':   0,
    'Logon failure':    0,
    'Others':           0,
  };

  const avIssueCounts = {
    'Not Scanned':   0,
    'Not Updated':   0,
    'Not Installed': 0,
  };

  let otherCount = 0;

  deviceDetails.forEach((device) => {
    const { quarantineCategory, quarantineReason, avInstalled, avScanned, avUpdated } = device;

    // ── AD Issues — only devices explicitly categorised as AD_Issue ──────
    if (quarantineCategory === 'AD_Issue') {
      const reason = (quarantineReason || '').toLowerCase();
      if (reason.includes('account disabled')) {
        adIssueCounts['Account disabled']++;
      } else if (reason.includes('unknown ca') || reason.includes('certificate')) {
        adIssueCounts['Unknown CA']++;
      } else if (reason.includes('user not found')) {
        adIssueCounts['User not found']++;
      } else if (reason.includes('logon failure') || reason.includes('authentication failed')) {
        adIssueCounts['Logon failure']++;
      } else {
        adIssueCounts['Others']++;
      }
    }

    // ── AV Issues — only devices explicitly categorised as AV_Issue ──────
    else if (quarantineCategory === 'AV_Issue') {
      if (!avInstalled) {
        avIssueCounts['Not Installed']++;
      } else if (!avUpdated) {
        avIssueCounts['Not Updated']++;
      } else if (!avScanned) {
        avIssueCounts['Not Scanned']++;
      } else {
        // AV_Issue set but no specific flag — count as Not Installed
        avIssueCounts['Not Installed']++;
      }
    }

    // ── Others — everything that is neither AD_Issue nor AV_Issue ────────
    else {
      otherCount++;
    }
  });

  const adTotal = Object.values(adIssueCounts).reduce((a, b) => a + b, 0);
  const avTotal = Object.values(avIssueCounts).reduce((a, b) => a + b, 0);

  const adIssues = Object.entries(adIssueCounts).map(([issue, count]) => ({
    issue,
    count,
    percentage: adTotal > 0 ? ((count / adTotal) * 100).toFixed(2) : '0.00',
  }));

  const avIssues = Object.entries(avIssueCounts).map(([issue, count]) => ({
    issue,
    count,
    percentage: avTotal > 0 ? ((count / avTotal) * 100).toFixed(2) : '0.00',
  }));

  return { adIssues, avIssues, otherCount };
};

export default function MainDashboard({ selectedCircle, setCircles }) {

  const [dashboardData, setDashboardData] = useState(null);
  const [loading,       setLoading]       = useState(true);
  const [error,         setError]         = useState('');

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    setError('');
    try {
      const token = localStorage.getItem('authToken');
      if (!token) throw new Error('No authentication token found');

      const response = await fetch('https://localhost:7215/api/dashboard/unified', {
        method: 'GET',
        headers: {
          'Content-Type':  'application/json',
          'Accept':        'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        if (response.status === 401)
          throw new Error('Authentication failed. Please log in again.');
        throw new Error(`Failed to fetch dashboard data: ${response.status}`);
      }

      const apiData = await response.json();
      console.log('Dashboard API data:', apiData);

      if (apiData.circleBreakdown?.length > 0) {
        setCircles(['All', ...apiData.circleBreakdown.map(c => c.circleName)]);
      }

      setDashboardData(apiData);
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
      setError(err.message || 'Failed to load dashboard data');
      setDashboardData(getDefaultData());
      setCircles(['All']);
    } finally {
      setLoading(false);
    }
  };

  const formatLastUpdated = (timestamp) => {
    if (!timestamp) return '';
    return new Date(timestamp).toLocaleString('en-US', {
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
      hour12: false,
    });
  };

  const getDefaultData = () => ({
    summary: {
      authenticationFailed: { machines802_1x: 0, mabMachines: 0 },
      totalQuarantined:     { healthyMachines: 0, unhealthyMachines: 0 },
    },
    cards: {
      adReportFailed:   { notScanned: 0, notUpdated: 0, notInstalled: 0 },
      adReportRejected: { accountDisabled: 0, unknownCA: 0, userNotFound: 0, logonFailure: 0, others: 0 },
    },
    quarantinedByCategory: { avCount: 0, adCount: 0, otherCount: 0, total: 0 },
    totalConnectedDevices: 0,
    lastUpdated: '',
  });

  // ── Build filtered data ───────────────────────────────────────────────────
  const getFilteredData = () => {
    if (!dashboardData) return getDefaultData();

    const { adIssues, avIssues, otherCount } =
      computeQuarantineCounts(dashboardData.deviceDetails ?? []);

    const avCount = avIssues.reduce((sum, i) => sum + i.count, 0);
    const adCount = adIssues.reduce((sum, i) => sum + i.count, 0);

    // ── ALL circles ───────────────────────────────────────────────────────
    if (selectedCircle === 'All') {
      return {
        summary: {
          authenticationFailed: {
            machines802_1x: dashboardData.total802_1xMachines ?? 0,
            mabMachines:    dashboardData.totalMABMachines    ?? 0,
          },
          totalQuarantined: {
            healthyMachines:   dashboardData.totalHealthyMachines   ?? 0,
            unhealthyMachines: dashboardData.totalUnhealthyMachines ?? 0,
          },
        },
        cards: {
          adReportRejected: {
            accountDisabled: adIssues.find(i => i.issue === 'Account disabled')?.count ?? 0,
            unknownCA:       adIssues.find(i => i.issue === 'Unknown CA')?.count       ?? 0,
            userNotFound:    adIssues.find(i => i.issue === 'User not found')?.count   ?? 0,
            logonFailure:    adIssues.find(i => i.issue === 'Logon failure')?.count    ?? 0,
            others:          adIssues.find(i => i.issue === 'Others')?.count           ?? 0,
          },
          adReportFailed: {
            notInstalled: avIssues.find(i => i.issue === 'Not Installed')?.count ?? 0,
            notUpdated:   avIssues.find(i => i.issue === 'Not Updated')?.count   ?? 0,
            notScanned:   avIssues.find(i => i.issue === 'Not Scanned')?.count   ?? 0,
          },
        },
        quarantinedByCategory: {
          avCount,
          adCount,
          otherCount,
          total: avCount + adCount + otherCount,
        },
        totalConnectedDevices: dashboardData.nasMetrics?.totalNASDevices ?? 0,
        lastUpdated: formatLastUpdated(dashboardData.lastUpdated),
      };
    }

    // ── Circle-specific ───────────────────────────────────────────────────
    const circleDevices = dashboardData.deviceDetails?.filter(
      d => d.circleCode === selectedCircle
    ) ?? [];

    const {
      adIssues: circleAd,
      avIssues: circleAv,
      otherCount: circleOther,
    } = computeQuarantineCounts(circleDevices);

    const circleAvCount = circleAv.reduce((sum, i) => sum + i.count, 0);
    const circleAdCount = circleAd.reduce((sum, i) => sum + i.count, 0);

    const circleData = dashboardData.circleBreakdown?.find(
      c => c.circleName === selectedCircle
    );

    return {
      summary: {
        authenticationFailed: {
          machines802_1x: circleData?.total802_1xMachines ?? 0,
          mabMachines:    circleData?.totalMABMachines    ?? 0,
        },
        totalQuarantined: {
          healthyMachines:   circleData?.totalHealthyMachines   ?? 0,
          unhealthyMachines: circleData?.totalUnhealthyMachines ?? 0,
        },
      },
      cards: {
        adReportRejected: {
          accountDisabled: circleAd.find(i => i.issue === 'Account disabled')?.count ?? 0,
          unknownCA:       circleAd.find(i => i.issue === 'Unknown CA')?.count       ?? 0,
          userNotFound:    circleAd.find(i => i.issue === 'User not found')?.count   ?? 0,
          logonFailure:    circleAd.find(i => i.issue === 'Logon failure')?.count    ?? 0,
          others:          circleAd.find(i => i.issue === 'Others')?.count           ?? 0,
        },
        adReportFailed: {
          notInstalled: circleAv.find(i => i.issue === 'Not Installed')?.count ?? 0,
          notUpdated:   circleAv.find(i => i.issue === 'Not Updated')?.count   ?? 0,
          notScanned:   circleAv.find(i => i.issue === 'Not Scanned')?.count   ?? 0,
        },
      },
      quarantinedByCategory: {
        avCount:    circleAvCount,
        adCount:    circleAdCount,
        otherCount: circleOther,
        total:      circleAvCount + circleAdCount + circleOther,
      },
      totalConnectedDevices: circleData?.totalDevices ?? 0,
      lastUpdated: formatLastUpdated(dashboardData.lastUpdated),
    };
  };

  const calculatePercentage = (part, total) =>
    total > 0 ? Math.round((part / total) * 100) : 0;

  const data = getFilteredData();

  // ── AD rejected items ─────────────────────────────────────────────────────
  const rejectedTotal = data.cards.adReportRejected.accountDisabled
                      + data.cards.adReportRejected.unknownCA
                      + data.cards.adReportRejected.userNotFound
                      + data.cards.adReportRejected.logonFailure
                      + data.cards.adReportRejected.others;

  const rejectedItems = [
    {
      label: 'Account disabled',
      value: data.cards.adReportRejected.accountDisabled,
      color: '#5b8def',
      percentage: calculatePercentage(data.cards.adReportRejected.accountDisabled, rejectedTotal),
    },
    {
      label: 'Unknown CA',
      value: data.cards.adReportRejected.unknownCA,
      color: '#ff9f43',
      percentage: calculatePercentage(data.cards.adReportRejected.unknownCA, rejectedTotal),
    },
    {
      label: 'User not found',
      value: data.cards.adReportRejected.userNotFound,
      color: '#e91e63',
      percentage: calculatePercentage(data.cards.adReportRejected.userNotFound, rejectedTotal),
    },
    {
      label: 'Logon failure',
      value: data.cards.adReportRejected.logonFailure,
      color: '#c084fc',
      percentage: calculatePercentage(data.cards.adReportRejected.logonFailure, rejectedTotal),
    },
    {
      label: 'Others',
      value: data.cards.adReportRejected.others,
      color: '#a1a1aa',
      percentage: calculatePercentage(data.cards.adReportRejected.others, rejectedTotal),
    },
  ];

  // ── AV quarantine items ───────────────────────────────────────────────────
  const otherCount = data.quarantinedByCategory?.otherCount ?? 0;

  const failedTotal = data.cards.adReportFailed.notScanned
                    + data.cards.adReportFailed.notUpdated
                    + data.cards.adReportFailed.notInstalled
                    + otherCount;

  const failedItems = [
    {
      label: 'Not Scanned',
      value: data.cards.adReportFailed.notScanned,
      color: '#5b8def',
      percentage: calculatePercentage(data.cards.adReportFailed.notScanned, failedTotal),
    },
    {
      label: 'Not Updated',
      value: data.cards.adReportFailed.notUpdated,
      color: '#ff9f43',
      percentage: calculatePercentage(data.cards.adReportFailed.notUpdated, failedTotal),
    },
    {
      label: 'Not Installed',
      value: data.cards.adReportFailed.notInstalled,
      color: '#e91e63',
      percentage: calculatePercentage(data.cards.adReportFailed.notInstalled, failedTotal),
    },
    {
      label: 'Others',
      value: otherCount,
      color: '#22d3ee',
      percentage: calculatePercentage(otherCount, failedTotal),
    },
  ];

  if (loading) {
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

      {/* Error banner */}
      {error && (
        <div className="error-banner">
          <span>⚠️ {error}</span>
          <button onClick={fetchDashboardData} className="retry-btn">Retry</button>
        </div>
      )}

      {/* Circle indicator */}
      {selectedCircle !== 'All' && (
        <div className="selected-circle-info">
          <span>Showing data for: <strong>{selectedCircle}</strong></span>
        </div>
      )}

      {/* Summary Cards */}
      <SummaryCards data={data} />

      {/* Bottom cards */}
      <div className="dynamic-cards-vertical">

        {/* Card 1: AD Report - Rejected */}
        <div className="dashboard-card-modern vertical-card">
          <div className="card-header-modern">
            <h3>AD Report - Rejected</h3>
          </div>
          <div className="table-header-row">
            <div className="table-header-left">Issues</div>
            <div className="table-header-right">
              <span className="table-header-cell">Count</span>
              <span className="table-header-cell">Percentage</span>
            </div>
          </div>
          <div className="legend-area-modern">
            {rejectedItems.map((item, index) => (
              <div className="legend-row-modern" key={index}>
                <div className="legend-row-left">
                  <span className="legend-color-dot" style={{ backgroundColor: item.color }} />
                  <span className="legend-label-text">{item.label}</span>
                </div>
                <div className="legend-row-right">
                  <span className="legend-count-text">{item.value}</span>
                  <span className="legend-percent-text">{item.percentage.toFixed(2)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Card 2: AV Report - Quarantine */}
        <div className="dashboard-card-modern vertical-card">
          <div className="card-header-modern">
            <h3>AV Report - Quarantine</h3>
          </div>
          <div className="table-header-row">
            <div className="table-header-left">Issues</div>
            <div className="table-header-right">
              <span className="table-header-cell">Count</span>
              <span className="table-header-cell">Percentage</span>
            </div>
          </div>
          <div className="legend-area-modern">
            {failedItems.map((item, index) => (
              <div className="legend-row-modern" key={index}>
                <div className="legend-row-left">
                  <span className="legend-color-dot" style={{ backgroundColor: item.color }} />
                  <span className="legend-label-text">{item.label}</span>
                </div>
                <div className="legend-row-right">
                  <span className="legend-count-text">{item.value}</span>
                  <span className="legend-percent-text">{item.percentage.toFixed(2)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}