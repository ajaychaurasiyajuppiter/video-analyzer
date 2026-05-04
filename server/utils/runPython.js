import { spawn } from "child_process";
import { fileURLToPath } from "url";
import path from "path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const runPythonScript = (filePath) => {
  return new Promise((resolve, reject) => {
    const pythonScript = path.join(__dirname, "../python/analyze.py");
    const resolvedFilePath = path.isAbsolute(filePath)
      ? filePath
      : path.resolve(__dirname, "..", filePath);

    const process = spawn("python", [pythonScript, resolvedFilePath], {
      cwd: path.join(__dirname, "..", ".."),
    });

    let data = "";
    let error = "";

    process.stdout.on("data", (chunk) => {
      data += chunk.toString();
    });

    process.stderr.on("data", (chunk) => {
      error += chunk.toString();
    });

    process.on("error", (err) => {
      reject(`Failed to launch Python: ${err.message}`);
    });

    process.on("close", (code) => {
      const output = data.trim();
      let parsed = null;

      if (output) {
        try {
          parsed = JSON.parse(output);
        } catch {
          parsed = null;
        }
      }

      if (code !== 0) {
        if (parsed && parsed.error) {
          return reject(parsed.error);
        }
        return reject(error || `Python exited with code ${code}`);
      }

      if (!output) {
        return reject("Python script returned no output");
      }

      if (parsed) {
        return resolve(parsed);
      }

      try {
        resolve(JSON.parse(output));
      } catch (err) {
        reject(`Invalid JSON from Python: ${err.message}. Output: ${output}`);
      }
    });
  });
};