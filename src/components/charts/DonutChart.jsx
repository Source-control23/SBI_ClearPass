import { Doughnut } from 'react-chartjs-2';
import './chartConfig';

export default function DonutChart() {
  const data = {
    datasets: [
      { data: [80, 20], backgroundColor: ['#22c55e', '#e5e7eb'], cutout: '70%' }, // Secure
      { data: [60, 40], backgroundColor: ['#6366f1', '#e5e7eb'], cutout: '60%' }, // Out of date
      { data: [45, 55], backgroundColor: ['#ef4444', '#e5e7eb'], cutout: '50%' }, // Compromised
      { data: [30, 70], backgroundColor: ['#f59e0b', '#e5e7eb'], cutout: '40%' }, // At Risk
      { data: [20, 80], backgroundColor: ['#eab308', '#e5e7eb'], cutout: '30%' }, // In Stock
    ],
  };

  return (
    <div style={{ width: 220 }}>
      <Doughnut
        data={data}
        options={{
          plugins: { legend: { display: false } },
        }}
      />
    </div>
  );
}
