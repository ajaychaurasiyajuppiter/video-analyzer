import express from "express";
import multer from "multer";
import { analyzeVideo } from "../controllers/analyzeController.js";

const router = express.Router();

// storage config
const storage = multer.diskStorage({
  destination: "uploads/",
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  },
});

const upload = multer({ storage });

// APIs
router.post("/upload", upload.single("video"), (req, res) => {
  res.json({
    filePath: req.file.path,
  });
});

router.post("/analyze", analyzeVideo);

export default router;