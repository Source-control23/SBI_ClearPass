import { Line } from 'react-chartjs-2';
import './chartConfig';

export default function LineChart() {
  const data = {
    labels: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
    datasets: [
      {
        data: [2800, 3200, 2500, 3100, 3900, 3400, 3600, 3300, 3000, 2900, 3500, 4200],
        borderColor: '#6366f1',
        backgroundColor: 'rgba(99,102,241,0.2)',
        fill: true,
        tension: 0.4,
      },
    ],
  };

  const options = {
    plugins: { legend: { display: false } },
    scales: {
      x: { grid: { display: false } },
      y: { grid: { color: '#eef2ff' } },
    },
  };

  return <Line data={data} options={options} />;
}
