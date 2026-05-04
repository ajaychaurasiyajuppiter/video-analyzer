import {
  Chart as ChartJS,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
} from "chart.js";
import { Radar } from "react-chartjs-2";

ChartJS.register(RadialLinearScale, PointElement, LineElement, Filler);

export default function RadarChartComponent({ data }) {
  const chartData = {
    labels: ["Sharpness", "Brightness", "Contrast", "Saturation", "Stability", "Hand Speed", "Position"],
    datasets: [
      {
        data: data,
        backgroundColor: "rgba(59,130,246,0.2)",
        borderColor: "#3B82F6",
      },
    ],
  };

  return (
    <div className="w-full h-64">
      <Radar data={chartData} />
    </div>
  );
}