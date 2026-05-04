import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend
} from "chart.js";
import { Line } from "react-chartjs-2";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend
);

export default function TimelineChart() {
  const data = {
    labels: ["0s", "30s", "60s", "90s"],
    datasets: [
      {
        label: "Sharpness",
        data: [70, 80, 75, 85],
        borderColor: "#3B82F6",
      },
      {
        label: "Stability",
        data: [60, 65, 70, 68],
        borderColor: "#F59E0B",
      },
    ],
  };

  return (
    <div className="w-full h-64">
      <Line data={data} />
    </div>
  );
}