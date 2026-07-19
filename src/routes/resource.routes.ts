import { Router } from "express";
import {
  createResource,
  getAllResources,
  getResourceById,
  updateResource,
  deleteResource,
} from "../controllers/resource.controller";
import { requireAuth } from "../middleware/auth.middleware";

const router = Router();

// Publicly accessible endpoints
router.get("/", getAllResources);
router.get("/:id", getResourceById);

// Authenticated endpoints
router.post("/", requireAuth, createResource);
router.put("/:id", requireAuth, updateResource);
router.delete("/:id", requireAuth, deleteResource);

export default router;
