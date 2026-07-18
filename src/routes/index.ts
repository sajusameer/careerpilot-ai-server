import { Router } from "express";
import healthRoutes from "./health.routes";

const router = Router();

// Register sub-routers
router.use("/", healthRoutes);

export default router;
