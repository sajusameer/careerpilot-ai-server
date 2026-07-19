import { Response } from "express";
import mongoose from "mongoose";
import { analyzeResume, ResumeAnalysisInput } from "../services/gemini.service";
import { ResumeAnalysis } from "../models/resume-analysis.model";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { safeFetchUrl } from "../utils/ssrf";

// POST /api/resume/analyze
export const handleResumeAnalysis = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { resumeText, text, url, resumeUrl, inputType: passedInputType } = req.body;
    const file = req.file;

    // Check for conflicting or missing inputs
    const hasText = !!(resumeText || text);
    const hasFile = !!file;
    const hasUrl = !!(url || resumeUrl);

    let activeInputsCount = 0;
    if (hasText) activeInputsCount++;
    if (hasFile) activeInputsCount++;
    if (hasUrl) activeInputsCount++;

    if (activeInputsCount === 0) {
      res.status(400).json({
        success: false,
        error: "Missing resume input. Please provide pasted text, file upload, or a resume URL.",
      });
      return;
    }

    if (activeInputsCount > 1) {
      res.status(400).json({
        success: false,
        error: "Conflicting inputs. Please provide only one input method (text, file, or URL) per request.",
      });
      return;
    }

    let inputType: "text" | "pdf" | "image" | "url" = "text";
    let originalFileName: string | undefined;
    let sourceUrl: string | undefined;
    let extractedText: string | undefined;
    let geminiInput: ResumeAnalysisInput;

    // 1. PASTED TEXT FLOW
    if (hasText) {
      inputType = "text";
      const rawText = (resumeText || text).trim();
      
      if (rawText.length < 50) {
        res.status(400).json({
          success: false,
          error: "Resume text is too short. Please provide at least 50 characters of useful content for a meaningful analysis.",
        });
        return;
      }
      
      geminiInput = { text: rawText };
      extractedText = rawText;
    } 
    // 2. FILE UPLOAD FLOW
    else if (hasFile) {
      const mimeType = file.mimetype;
      const originalName = file.originalname.toLowerCase();
      originalFileName = file.originalname;

      // Validate MIME type & file extension
      const allowedMimeTypes = ["application/pdf", "image/jpeg", "image/jpg", "image/png", "image/webp"];
      const allowedExtensions = [".pdf", ".jpeg", ".jpg", ".png", ".webp"];

      const hasValidMime = allowedMimeTypes.includes(mimeType);
      const hasValidExtension = allowedExtensions.some(ext => originalName.endsWith(ext));

      if (!hasValidMime || !hasValidExtension) {
        res.status(400).json({
          success: false,
          error: "Unsupported file type. Only PDF and images (JPEG, JPG, PNG, WEBP) are supported.",
        });
        return;
      }

      inputType = mimeType === "application/pdf" ? "pdf" : "image";
      geminiInput = {
        file: {
          data: file.buffer.toString("base64"),
          mimeType,
        },
      };
    }
    // 3. REMOTE URL FLOW
    else {
      inputType = "url";
      const targetUrl = (url || resumeUrl).trim();
      sourceUrl = targetUrl;

      // Validate URL format
      try {
        new URL(targetUrl);
      } catch (err) {
        res.status(400).json({ success: false, error: "Invalid URL format." });
        return;
      }

      try {
        // Fetch remote document securely (SSRF check inside safeFetchUrl)
        const fetchResult = await safeFetchUrl(targetUrl);
        const resolvedMime = fetchResult.contentType.toLowerCase().split(";")[0].trim();

        // Check if plain text
        if (resolvedMime === "text/plain") {
          const fetchedText = fetchResult.data.toString("utf-8");
          if (fetchedText.length < 50) {
            res.status(400).json({
              success: false,
              error: "The downloaded plain text resume is too short (minimum 50 characters required).",
            });
            return;
          }
          geminiInput = { text: fetchedText };
          extractedText = fetchedText;
        } 
        // Check if PDF or Image
        else {
          const allowedMimeTypes = ["application/pdf", "image/jpeg", "image/jpg", "image/png", "image/webp"];
          if (!allowedMimeTypes.includes(resolvedMime)) {
            res.status(400).json({
              success: false,
              error: `Unsupported remote content-type (${resolvedMime}). Only PDF, JPEG, JPG, PNG, and WEBP files are supported.`,
            });
            return;
          }

          geminiInput = {
            file: {
              data: fetchResult.data.toString("base64"),
              mimeType: resolvedMime,
            },
          };
        }
      } catch (fetchErr: any) {
        console.error("URL fetch error in resume analysis:", fetchErr);
        res.status(400).json({
          success: false,
          error: fetchErr.message || "Failed to fetch or process the remote resume URL.",
        });
        return;
      }
    }

    // Call Gemini Multimodal Service
    const rawAnalysis = await analyzeResume(geminiInput);

    // Capture & clean the extracted text to keep output clean and backward-compatible
    const cleanAnalysis = { ...rawAnalysis };
    const docExtractedText = cleanAnalysis.extractedText || extractedText;
    delete cleanAnalysis.extractedText;

    // Mongoose Persistence if User is Authenticated
    if (req.user?.id) {
      const record = new ResumeAnalysis({
        userId: req.user.id,
        inputType,
        originalFileName,
        sourceUrl,
        resumeText: docExtractedText,
        analysis: cleanAnalysis,
      });
      await record.save();
    }

    res.json({
      success: true,
      analysis: cleanAnalysis,
    });
  } catch (error: any) {
    console.error("Resume analysis controller error:", error);
    res.status(500).json({
      success: false,
      error: "An unexpected error occurred during resume analysis.",
    });
  }
};

// GET /api/resume/analyses (authenticated)
export const getUserAnalyses = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user?.id) {
      res.status(401).json({ success: false, error: "Unauthorized: Missing user credentials" });
      return;
    }

    const analyses = await ResumeAnalysis.find({ userId: req.user.id })
      .select("createdAt updatedAt inputType originalFileName sourceUrl analysis.overallScore")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: analyses,
    });
  } catch (error: any) {
    console.error("Fetch analyses error:", error);
    res.status(500).json({ success: false, error: "Failed to retrieve resume analyses history" });
  }
};

// GET /api/resume/analyses/:id (authenticated)
export const getAnalysisById = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user?.id) {
      res.status(401).json({ success: false, error: "Unauthorized: Missing user credentials" });
      return;
    }

    const { id } = req.params;
    if (typeof id !== "string" || !mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, error: "Invalid analysis ID format" });
      return;
    }

    const record = await ResumeAnalysis.findById(id);

    if (!record) {
      res.status(404).json({ success: false, error: "Resume analysis record not found" });
      return;
    }

    // Ownership Verification
    if (record.userId !== req.user.id) {
      res.status(403).json({ success: false, error: "Forbidden: Access denied to private analysis data" });
      return;
    }

    res.json({
      success: true,
      data: record,
    });
  } catch (error: any) {
    console.error("Fetch analysis details error:", error);
    res.status(500).json({ success: false, error: "Failed to retrieve resume analysis details" });
  }
};
