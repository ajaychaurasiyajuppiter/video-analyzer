import { runPythonScript } from "../utils/runPython.js";

export const analyzeVideo = async (req, res) => {
  try {
    const { filePath } = req.body;

    if (!filePath) {
      return res.status(400).json({ error: "No file path provided" });
    }

    const result = await runPythonScript(filePath);

    res.json(result);
  } catch (err) {
    console.error("Analysis error:", err);
    res.status(500).json({ error: typeof err === "string" ? err : err.message || "Analysis failed" });
  }
};
