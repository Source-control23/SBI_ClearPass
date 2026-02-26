import { Doughnut } from 'react-chartjs-2';
import './chartConfig';

export default function SingleringDonutchart({ data, centerText, size = 200 }) {
  const options = {
    plugins: { 
      legend: { display: false },
      tooltip: { 
        enabled: true,
        backgroundColor: '#fff',
        titleColor: '#1f2937',
        bodyColor: '#6b7280',
        borderColor: '#e5e7eb',
        borderWidth: 1,
        padding: 10,
        displayColors: true,
        boxWidth: 8,
        boxHeight: 8
      }
    },
    maintainAspectRatio: true,
    responsive: true,
  };

  return (
    <div style={{ 
      width: size, 
      height: size, 
      position: 'relative',
      margin: '0 auto'
    }}>
      <Doughnut data={data} options={options} />
      {centerText && (
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          fontSize: size > 180 ? '32px' : '24px',
          fontWeight: '700',
          color: '#1f2937',
          pointerEvents: 'none'
        }}>
          {centerText}
        </div>
      )}
    </div>
  );
}