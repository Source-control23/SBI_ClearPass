import { Bar } from 'react-chartjs-2';
import './chartConfig';

export default function BarChart() {
  const data = {
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    datasets: [
      {
        data: [14000, 33000, 36000, 21000, 11000],
        backgroundColor: '#4f46e5',
        borderRadius: 8,
        barThickness: 36,
      },
    ],
  };

  const options = {
    plugins: { legend: { display: false } },
    scales: {
      x: { grid: { display: false } },
      y: {
        grid: { color: '#eef2ff' },
        ticks: {
          callback: (v) => `${v / 1000}k`,
        },
      },
    },
  };

  return <Bar data={data} options={options} />;
}
