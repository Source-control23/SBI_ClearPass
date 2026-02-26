
import BarChart from '../charts/BarChart';
import DonutChart from '../charts/DonutChart';
import LineChart from '../charts/LineChart';
import './SymantecDashboard.css';

export default function SymantecDashboard() {
  return (
    <div className="symantec-dashboard">

      <div className="top-grid">
        {/* Device Security Status */}
       <div className="card device-card">
  <h4>Device Security Status</h4>

  <div className="device-row">
    <div className="device-info">
      <h2>22</h2>
      <span className="muted">Total devices</span>

      <ul className="legend">
        <li><span className="dot green" /> Secure</li>
        <li><span className="dot blue" /> Out of date</li>
        <li><span className="dot red" /> Compromised</li>
        <li><span className="dot orange" /> At Risk</li>
        <li><span className="dot yellow" /> In Stock</li>
      </ul>
    </div>

    <div className="donut-container">
      <DonutChart />
    </div>
  </div>
</div>

        {/* Bar Chart */}
        <div className="card">
          <h4>Seat count | Usage Status</h4>
          <BarChart />
        </div>
      </div>

      {/* Line Chart */}
      <div className="card">
        <h4>Recent Security Events</h4>
        <LineChart />
      </div>
    </div>
  );
}
