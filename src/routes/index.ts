import { Router } from "express";
import healthRoutes from "./health.routes";
import geminiTestRoutes from "./gemini-test.routes";
import resumeRoutes from "./resume.routes";
import careerRoutes from "./career.routes";
import resourceRoutes from "./resource.routes";

const router = Router();

// Register sub-routers
router.use("/", healthRoutes);
router.use("/", geminiTestRoutes);
router.use("/resume", resumeRoutes);
router.use("/career", careerRoutes);
router.use("/resources", resourceRoutes);

export default router;
