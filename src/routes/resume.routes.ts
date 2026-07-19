import { Router, Request, Response, NextFunction } from "express";
import multer from "multer";
import {
  handleResumeAnalysis,
  getUserAnalyses,
  getAnalysisById,
} from "../controllers/resume.controller";
import { requireAuth, optionalAuth } from "../middleware/auth.middleware";

const router = Router();

const upload = multer({
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB limit
}).single("file");

// Intercept Multer errors before entering controller
const handleUploadMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  upload(req, res, (err: any) => {
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({ success: false, error: "File too large. Maximum allowed size is 5 MB." });
      }
      return res.status(400).json({ success: false, error: `Upload error: ${err.message}` });
    } else if (err) {
      return res.status(500).json({ success: false, error: "Failed to process uploaded file." });
    }
    next();
  });
};

// Evaluation trigger supporting text, pdf/image uploads, and URLs
router.post("/analyze", optionalAuth, handleUploadMiddleware, handleResumeAnalysis);

// Evaluation history
router.get("/analyses", requireAuth, getUserAnalyses);
router.get("/analyses/:id", requireAuth, getAnalysisById);

export default router;
