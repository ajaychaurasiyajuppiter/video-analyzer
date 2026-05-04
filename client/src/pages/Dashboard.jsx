import { useState, useContext } from "react";
import axios from "axios";
import { VideoContext } from "../context/VideoContext";
import Sidebar from "../components/Sidebar";
import VideoPlayer from "../components/VideoPlayer";
import ScoreCard from "../components/ScoreCard";
import RadarChart from "../components/RadarChart";
import TimelineChart from "../components/TimelineChart";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5001";

export default function Dashboard() {
  const { videoData, setVideoData } = useContext(VideoContext);
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleUpload = async () => {
    if (!file) {
      return alert("Select a video first");
    }

    const formData = new FormData();
    formData.append("video", file);

    try {
      setLoading(true);

      const uploadRes = await axios.post(`${API_BASE}/api/upload`, formData);
      const normalizedFilePath = uploadRes.data.filePath.replace(/\\/g, "/");

      const analyzeRes = await axios.post(`${API_BASE}/api/analyze`, {
        filePath: normalizedFilePath,
      });

      setVideoData({
        ...analyzeRes.data,
        videoUrl: `${API_BASE}/${normalizedFilePath}`,
      });
      setFile(null);
    } catch (err) {
      console.error(err);
      const message = err?.response?.data?.error || err.message || "Error processing video";
      alert(`Upload failed: ${message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex">
      <Sidebar />

      <div className="flex-1 p-6 space-y-6">
        <h1 className="text-2xl font-bold">Dashboard</h1>

        <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
          <div className="bg-[#111827] p-6 rounded-3xl shadow-lg">
            <h2 className="text-xl font-semibold mb-4 text-white">Upload Video</h2>

            <input
              type="file"
              accept="video/*"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="w-full text-sm text-gray-200 file:mr-4 file:rounded-full file:border-0 file:bg-blue-600 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-blue-500"
            />

            <button
              onClick={handleUpload}
              disabled={loading}
              className="mt-5 w-full rounded-2xl bg-blue-500 px-4 py-3 text-white transition hover:bg-blue-400 disabled:cursor-not-allowed disabled:bg-slate-600"
            >
              {loading ? "Processing..." : "Upload & Analyze"}
            </button>

            <div className="mt-8 text-sm text-gray-400">
              <p>Upload a video to analyze its quality, stability, and hand positioning.</p>
              <p className="mt-3">Your results will appear on this page once analysis completes.</p>
            </div>
          </div>

          <div className="space-y-6">
            {videoData ? (
              <>
                <div className="grid gap-4 md:grid-cols-5">
                  <ScoreCard title="Score" value={videoData.score} color="#22C55E" />
                  <ScoreCard title="Sharpness" value={videoData.sharpness} color="#3B82F6" />
                  <ScoreCard title="Brightness" value={videoData.brightness} color="#A855F7" />
                  <ScoreCard title="Contrast" value={videoData.contrast} color="#F59E0B" />
                  <ScoreCard title="Saturation" value={videoData.saturation} color="#8B5CF6" />
                  <ScoreCard title="Stability" value={videoData.stability} color="#06B6D4" />
                  <ScoreCard title="Hand Speed" value={videoData.handSpeed} color="#EAB308" />
                  <ScoreCard title="Position" value={videoData.position} color="#EF4444" />
                  <ScoreCard title="Resolution" value={videoData.is1080p ? "1080p" : "Other"} color={videoData.is1080p ? "#22C55E" : "#EF4444"} />
                  <ScoreCard title="FPS" value={videoData.fps} color="#14B8A6" unit="fps" />
                </div>

                <VideoPlayer videoUrl={videoData.videoUrl} />
              </>
            ) : null}

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="bg-[#111827] p-5 rounded-xl">
                <h2 className="text-lg mb-3 text-white">Performance Overview</h2>
                <RadarChart data={videoData ? [
                  videoData.sharpness,
                  videoData.brightness,
                  videoData.contrast,
                  videoData.saturation,
                  videoData.stability,
                  videoData.handSpeed,
                  videoData.position
                ] : [0, 0, 0, 0, 0, 0, 0]} />
              </div>

              <div className="bg-[#111827] p-5 rounded-xl">
                <h2 className="text-lg mb-3 text-white">Metrics Timeline</h2>
                <TimelineChart />
              </div>
            </div>

            {videoData ? (
              <div className="grid gap-6 lg:grid-cols-2">
                <div className="bg-[#111827] p-5 rounded-xl">
                  <h2 className="text-lg mb-3 text-white">Issues</h2>
                  <ul className="list-disc ml-5 text-red-400">
                    {videoData.issues.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div className="bg-[#111827] p-5 rounded-xl">
                  <h2 className="text-lg mb-3 text-white">Suggestions</h2>
                  <ul className="list-disc ml-5 text-green-400">
                    {videoData.suggestions.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <div className="bg-[#111827] p-6 rounded-3xl text-gray-400">
                <p className="text-lg font-semibold mb-3">No analysis data yet</p>
                <p>Select a video above to upload and analyze it from this dashboard.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
