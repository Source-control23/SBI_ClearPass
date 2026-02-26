import React from 'react';
import SingleringDonutchart from '../charts/SingleringDonutchart';
import './SummaryCards.css';

export default function SummaryCards({ data }) {
  if (!data || !data.cards) return null;

  const calculatePercentage = (part, total) =>
    total > 0 ? Math.round((part / total) * 100) : 0;

  // ── AV sub-counts ─────────────────────────────────────────────────────────
  const notInstalled = data.cards.adReportFailed?.notInstalled ?? 0;
  const notUpdated   = data.cards.adReportFailed?.notUpdated   ?? 0;
  const notScanned   = data.cards.adReportFailed?.notScanned   ?? 0;

  // ── Category totals ───────────────────────────────────────────────────────
  const avCount    = data.quarantinedByCategory?.avCount    ?? 0;
  const adCount    = data.quarantinedByCategory?.adCount    ?? 0;
  const otherCount = data.quarantinedByCategory?.otherCount ?? 0;
  const grandTotal = data.quarantinedByCategory?.total      ?? (avCount + adCount + otherCount);

  // ── AV sub-total (sum of sub-issues, fallback to avCount) ─────────────────
  const avSubTotal = notInstalled + notUpdated + notScanned;
  // Use avSubTotal if > 0, else use avCount (when no sub-breakdown available)
  const avBase = avSubTotal > 0 ? avSubTotal : avCount;

  // ── Per sub-issue % (out of avBase) ──────────────────────────────────────
  const notInstalledPct = calculatePercentage(notInstalled, avBase);
  const notUpdatedPct   = calculatePercentage(notUpdated,   avBase);
  const notScannedPct   = calculatePercentage(notScanned,   avBase);

  // ── Quarantined chart — AV sub-issues + Others ───────────────────────────
  // If AV has sub-data show breakdown, else show AV as one segment
  const quarantinedChartData = avSubTotal > 0
    ? {
        labels: ['Not Installed', 'Not Updated', 'Not Scanned', 'Others'],
        datasets: [{
          data: [notInstalled, notUpdated, notScanned, otherCount],
          backgroundColor: ['#e91e63', '#ff9f43', '#5b8def', '#22d3ee'],
          borderWidth: 0,
          cutout: '70%',
        }],
      }
    : {
        labels: ['AV Issues', 'Others'],
        datasets: [{
          data: [avCount, otherCount],
          backgroundColor: ['#5b8def', '#22d3ee'],
          borderWidth: 0,
          cutout: '70%',
        }],
      };

  // Center text for Quarantined chart = largest segment % of grandTotal
  const quarantinedSegments = avSubTotal > 0
    ? [
        { label: 'Not Installed', value: notInstalled, pct: calculatePercentage(notInstalled, grandTotal) },
        { label: 'Not Updated',   value: notUpdated,   pct: calculatePercentage(notUpdated,   grandTotal) },
        { label: 'Not Scanned',   value: notScanned,   pct: calculatePercentage(notScanned,   grandTotal) },
        { label: 'Others',        value: otherCount,   pct: calculatePercentage(otherCount,   grandTotal) },
      ]
    : [
        { label: 'AV Issues', value: avCount,    pct: calculatePercentage(avCount,    grandTotal) },
        { label: 'Others',    value: otherCount,  pct: calculatePercentage(otherCount, grandTotal) },
      ];

  const dominantQ = quarantinedSegments.reduce(
    (max, s) => s.value > max.value ? s : max, quarantinedSegments[0]
  );
  const quarantinedCenterText = grandTotal > 0 ? `${dominantQ.pct}%` : '0%';

  // ── Rejected chart — AD Issues ────────────────────────────────────────────
  const accountDisabled = data.cards.adReportRejected?.accountDisabled ?? 0;
  const unknownCA       = data.cards.adReportRejected?.unknownCA       ?? 0;
  const userNotFound    = data.cards.adReportRejected?.userNotFound    ?? 0;
  const logonFailure    = data.cards.adReportRejected?.logonFailure    ?? 0;
  const others          = data.cards.adReportRejected?.others          ?? 0;
  const adSubTotal      = accountDisabled + unknownCA + userNotFound + logonFailure + others;
  const rejectedTotal   = adSubTotal > 0 ? adSubTotal : adCount;

  const rejectedChartData = {
    labels: ['Account Disabled', 'Unknown CA', 'User Not Found', 'Logon Failure', 'Others'],
    datasets: [{
      data: adSubTotal > 0
        ? [accountDisabled, unknownCA, userNotFound, logonFailure, others]
        : [adCount, 0, 0, 0, 0],
      backgroundColor: ['#5b8def', '#ff9f43', '#e91e63', '#c084fc', '#a1a1aa'],
      borderWidth: 0,
      cutout: '70%',
    }],
  };

  const rejectedSegments = adSubTotal > 0
    ? [
        { value: accountDisabled, pct: calculatePercentage(accountDisabled, rejectedTotal) },
        { value: unknownCA,       pct: calculatePercentage(unknownCA,       rejectedTotal) },
        { value: userNotFound,    pct: calculatePercentage(userNotFound,    rejectedTotal) },
        { value: logonFailure,    pct: calculatePercentage(logonFailure,    rejectedTotal) },
        { value: others,          pct: calculatePercentage(others,          rejectedTotal) },
      ]
    : [{ value: adCount, pct: adCount > 0 ? 100 : 0 }];

  const dominantR = rejectedSegments.reduce(
    (max, s) => s.value > max.value ? s : max, rejectedSegments[0]
  );
  const rejectedCenterText = rejectedTotal > 0 ? `${dominantR.pct}%` : '0%';

  return (
    <div className="static-summary-section-new">

      {/* ── Right Column — Summary Cards ──────────────────────────────────── */}
      <div className="right-column-cards">

        {/* Card 1: Authentication Failed */}
        <div className="summary-card-modern blue-gradient compact">
          <div className="summary-card-header">Authentication Failed</div>
          <div className="summary-card-content">
            <div className="summary-metric">
              <span className="metric-label">802.1X</span>
              <span className="metric-value">
                {data.summary?.authenticationFailed?.machines802_1x ?? 0}
              </span>
            </div>
            <div className="metric-divider"></div>
            <div className="summary-metric">
              <span className="metric-label">MAB</span>
              <span className="metric-value">
                {data.summary?.authenticationFailed?.mabMachines ?? 0}
              </span>
            </div>
          </div>
        </div>

        {/* Card 2: Total Quarantined with breakdown */}
        <div className="summary-card-modern blue-gradient compact">
          <div className="summary-card-header">Total Quarantined</div>
          <div className="summary-card-content">
            <div className="summary-metric">
              <span className="metric-label">Healthy</span>
              <span className="metric-value">
                {data.summary?.totalQuarantined?.healthyMachines ?? 0}
              </span>
            </div>
            <div className="metric-divider"></div>
            <div className="summary-metric">
              <span className="metric-label">Unhealthy</span>
              <span className="metric-value">
                {data.summary?.totalQuarantined?.unhealthyMachines ?? 0}
              </span>
            </div>
          </div>
        </div>

        {/* Info Bar */}
        <div className="update-info-bar">
          <span>Total Connected Devices : </span>
          <strong>{data.totalConnectedDevices ?? 0}</strong>
          <span> until {data.lastUpdated ?? '—'}</span>
        </div>
      </div>

      {/* ── Left Column — Charts ──────────────────────────────────────────── */}
      <div className="left-column-charts">

        {/* Chart 1: Rejected Devices — AD Issues */}
        <div className="dashboard-card-modern chart-card">
          <div className="card-header-modern">
            <h3>Rejected Devices</h3>
          </div>
          <div className="card-chart-area">
            <SingleringDonutchart
              data={rejectedChartData}
              centerText={rejectedCenterText}
              size={180}
            />
          </div>
        </div>

        {/* Chart 2: Quarantined Devices — AV breakdown + Others */}
        <div className="dashboard-card-modern chart-card">
          <div className="card-header-modern">
            <h3>Quarantined Devices</h3>
          </div>
          <div className="card-chart-area">
            <SingleringDonutchart
              data={quarantinedChartData}
              centerText={quarantinedCenterText}
              size={180}
            />
          </div>
        </div>

      </div>
    </div>
  );
}