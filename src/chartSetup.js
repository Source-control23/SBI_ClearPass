// chartSetup.js — import this file once in main.jsx or App.jsx (top of file)
// Registers all required Chart.js components globally including the Filler plugin

import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Filler,           // ← fixes "fill option without Filler plugin" warning
} from 'chart.js';

ChartJS.register(
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Filler,           // ← registered here
);