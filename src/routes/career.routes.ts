import { Router } from "express";
import {
  handleCareerRecommendations,
  refineCareerRecommendations,
  getUserRecommendations,
  getRecommendationById,
  handleRecommendationFeedback,
} from "../controllers/career.controller";
import { requireAuth, optionalAuth } from "../middleware/auth.middleware";

const router = Router();

// Recommendation generation & refinement
router.post("/recommend", optionalAuth, handleCareerRecommendations);
router.post("/recommend/refine", optionalAuth, refineCareerRecommendations);

// Recommendation history logs
router.get("/recommendations/history", requireAuth, getUserRecommendations);
router.get("/recommendations/:id", requireAuth, getRecommendationById);

// Recommendation feedback
router.post("/recommendations/:id/feedback", requireAuth, handleRecommendationFeedback);

export default router;
