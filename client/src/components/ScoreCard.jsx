export default function ScoreCard({ title, value, color, unit = "/100" }) {
  const isNumeric = typeof value === 'number';
  return (
    <div className="bg-[#111827] p-5 rounded-2xl w-44 shadow">
      <h2 className="text-sm text-gray-400">{title}</h2>

      <div className="mt-4 text-3xl font-bold" style={{ color }}>
        {value}
      </div>

      {isNumeric && <p className="text-xs text-gray-500 mt-2">{unit}</p>}
    </div>
  );
}