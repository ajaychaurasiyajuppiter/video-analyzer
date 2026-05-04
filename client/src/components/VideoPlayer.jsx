export default function VideoPlayer({ videoUrl }) {
  return (
    <div className="bg-[#111827] p-4 rounded-2xl">
      <video
        src={videoUrl}
        controls
        className="w-full rounded-xl"
      />
    </div>
  );
}