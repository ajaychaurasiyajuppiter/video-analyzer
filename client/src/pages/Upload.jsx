import { useState, useContext } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { VideoContext } from "../context/VideoContext";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5003";

export default function Upload() {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);

  const { setVideoData } = useContext(VideoContext);
  const navigate = useNavigate();

  const handleUpload = async () => {
    if (!file) return alert("Select a video");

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

      navigate("/");
    } catch (err) {
      console.error(err);
      const message = err?.response?.data?.error || err.message || "Error processing video";
      alert(`Upload failed: ${message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center h-screen">
      <div className="bg-[#111827] p-10 rounded-2xl w-100 text-center">
        <h1 className="text-2xl mb-6">Upload Video</h1>

        <input type="file" onChange={(e) => setFile(e.target.files[0])} />

        <button
          onClick={handleUpload}
          className="mt-4 bg-blue-500 px-4 py-2 rounded"
        >
          {loading ? "Processing..." : "Upload & Analyze"}
        </button>
      </div>
    </div>
  );
}