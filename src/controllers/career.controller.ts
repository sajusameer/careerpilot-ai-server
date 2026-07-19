import { Response } from "express";
import mongoose from "mongoose";
import { recommendCareers, refineRecommendation } from "../services/career.service";
import { CareerRecommendation } from "../models/career-recommendation.model";
import { ResumeAnalysis } from "../models/resume-analysis.model";
import { AuthenticatedRequest } from "../middleware/auth.middleware";

// POST /api/career/recommend
export const handleCareerRecommendations = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { skills, experience, education, careerGoal, interests, resumeAnalysisId, resumeAnalysis } = req.body;

    // Validators
    if (!skills || !Array.isArray(skills) || skills.length === 0) {
      res.status(400).json({
        success: false,
        error: "Missing or invalid field: 'skills' must be a non-empty array of strings.",
      });
      return;
    }

    if (!experience || typeof experience !== "string" || !experience.trim()) {
      res.status(400).json({
        success: false,
        error: "Missing or invalid field: 'experience' must be a non-empty string.",
      });
      return;
    }

    if (!education || typeof education !== "string" || !education.trim()) {
      res.status(400).json({
        success: false,
        error: "Missing or invalid field: 'education' must be a non-empty string.",
      });
      return;
    }

    if (!careerGoal || typeof careerGoal !== "string" || !careerGoal.trim()) {
      res.status(400).json({
        success: false,
        error: "Missing or invalid field: 'careerGoal' must be a non-empty string.",
      });
      return;
    }

    if (!interests || !Array.isArray(interests)) {
      res.status(400).json({
        success: false,
        error: "Missing or invalid field: 'interests' must be an array of strings.",
      });
      return;
    }

    // Context Integration
    let resolvedResumeAnalysis: any = resumeAnalysis;
    let previousRecommendations: any[] = [];
    let userFeedback: any[] = [];

    const userId = req.user?.id;

    if (userId) {
      // 1. Check if a specific resumeAnalysisId was passed and is valid
      if (resumeAnalysisId && typeof resumeAnalysisId === "string" && mongoose.Types.ObjectId.isValid(resumeAnalysisId)) {
        const found = await ResumeAnalysis.findOne({ _id: resumeAnalysisId, userId });
        if (found) {
          resolvedResumeAnalysis = found.analysis;
        }
      }
      
      // 2. If no resume analysis context is loaded yet, automatically query the latest one!
      if (!resolvedResumeAnalysis) {
        const latestResumeAnalysis = await ResumeAnalysis.findOne({ userId }).sort({ createdAt: -1 });
        if (latestResumeAnalysis) {
          resolvedResumeAnalysis = latestResumeAnalysis.analysis;
        }
      }

      // 3. Fetch previous recommendations to inject as memory/history context
      const prevRecs = await CareerRecommendation.find({ userId })
        .sort({ createdAt: -1 })
        .limit(2);

      if (prevRecs && prevRecs.length > 0) {
        previousRecommendations = prevRecs.map((r) => ({
          recommendedPaths: r.recommendations.recommendedCareerPaths?.map((p) => p.pathTitle),
          careerGoal: r.profile.careerGoal,
          createdAt: r.createdAt,
        }));
        userFeedback = prevRecs
          .filter((r) => r.feedback)
          .map((r) => ({
            helpful: r.feedback?.helpful,
            note: r.feedback?.feedback,
          }));
      }
    }

    // Generate recommendations
    const recommendations = await recommendCareers(
      skills,
      experience.trim(),
      education.trim(),
      careerGoal.trim(),
      interests,
      {
        resumeAnalysis: resolvedResumeAnalysis,
        previousRecommendations,
        userFeedback,
      }
    );

    // Mongoose Persistence if User is Authenticated
    let recordId: string | undefined;
    if (userId) {
      const record = new CareerRecommendation({
        userId,
        profile: {
          skills,
          experience: experience.trim(),
          education: education.trim(),
          careerGoal: careerGoal.trim(),
          interests,
        },
        resumeAnalysisContext: resolvedResumeAnalysis,
        recommendations,
      });
      const saved = await record.save();
      recordId = saved.id;
    }

    res.json({
      success: true,
      recommendationId: recordId,
      recommendations,
    });
  } catch (error: any) {
    console.error("Career recommendation controller error:", error);
    res.status(500).json({
      success: false,
      error: "An unexpected error occurred during career recommendation generation.",
    });
  }
};

// POST /api/career/recommend/refine
export const refineCareerRecommendations = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { recommendationId, refinementPreferences, userFeedback } = req.body;

    if (!recommendationId || typeof recommendationId !== "string" || !mongoose.Types.ObjectId.isValid(recommendationId)) {
      res.status(400).json({ success: false, error: "Missing or invalid field: 'recommendationId' is required." });
      return;
    }

    if (!refinementPreferences || typeof refinementPreferences !== "object") {
      res.status(400).json({ success: false, error: "Missing or invalid field: 'refinementPreferences' is required." });
      return;
    }

    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, error: "Unauthorized: Refinement requires authenticated user context." });
      return;
    }

    const record = await CareerRecommendation.findOne({ _id: recommendationId, userId });

    if (!record) {
      res.status(404).json({ success: false, error: "Previous career recommendation log not found or access denied." });
      return;
    }

    // Call refinement service
    const refinedRecommendations = await refineRecommendation(
      record.profile,
      record.recommendations,
      refinementPreferences,
      userFeedback
    );

    // Save refinement to database
    record.refinementPreferences = refinementPreferences;
    record.recommendations = refinedRecommendations;
    if (userFeedback && typeof userFeedback === "string") {
      record.feedback = {
        helpful: true,
        feedback: userFeedback,
      };
    }
    await record.save();

    res.json({
      success: true,
      recommendationId: record.id,
      recommendations: refinedRecommendations,
    });
  } catch (error: any) {
    console.error("Refine recommendations controller error:", error);
    res.status(500).json({ success: false, error: "Failed to refine career recommendations" });
  }
};

// GET /api/career/recommendations/history (authenticated)
export const getUserRecommendations = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, error: "Unauthorized: Missing user credentials" });
      return;
    }

    const recommendations = await CareerRecommendation.find({ userId })
      .select("createdAt updatedAt profile.careerGoal recommendations.confidenceScore feedback")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: recommendations,
    });
  } catch (error: any) {
    console.error("Fetch recommendations error:", error);
    res.status(500).json({ success: false, error: "Failed to retrieve recommendation history" });
  }
};

// GET /api/career/recommendations/:id (authenticated)
export const getRecommendationById = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, error: "Unauthorized: Missing user credentials" });
      return;
    }

    const { id } = req.params;
    if (typeof id !== "string" || !mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, error: "Invalid recommendation ID format" });
      return;
    }

    const record = await CareerRecommendation.findById(id);

    if (!record) {
      res.status(404).json({ success: false, error: "Career recommendation record not found" });
      return;
    }

    // Ownership Verification
    if (record.userId !== userId) {
      res.status(403).json({ success: false, error: "Forbidden: Access denied to private recommendation data" });
      return;
    }

    res.json({
      success: true,
      data: record,
    });
  } catch (error: any) {
    console.error("Fetch recommendation details error:", error);
    res.status(500).json({ success: false, error: "Failed to retrieve career recommendation details" });
  }
};

// POST /api/career/recommendations/:id/feedback (authenticated)
export const handleRecommendationFeedback = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, error: "Unauthorized: Missing user credentials" });
      return;
    }

    const { id } = req.params;
    const { helpful, feedback } = req.body;

    if (typeof id !== "string" || !mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, error: "Invalid recommendation ID format" });
      return;
    }

    if (typeof helpful !== "boolean") {
      res.status(400).json({ success: false, error: "Missing or invalid field: 'helpful' is required and must be a boolean." });
      return;
    }

    const record = await CareerRecommendation.findById(id);

    if (!record) {
      res.status(404).json({ success: false, error: "Career recommendation record not found" });
      return;
    }

    // Ownership Verification
    if (record.userId !== userId) {
      res.status(403).json({ success: false, error: "Forbidden: Access denied to update feedback log" });
      return;
    }

    record.feedback = {
      helpful,
      feedback: feedback && typeof feedback === "string" ? feedback.trim() : undefined,
    };

    await record.save();

    res.json({
      success: true,
      message: "Feedback logged successfully",
      data: record,
    });
  } catch (error: any) {
    console.error("Save feedback error:", error);
    res.status(500).json({ success: false, error: "Failed to submit feedback" });
  }
};
