import { Response } from "express";
import mongoose from "mongoose";
import { CareerResource } from "../models/career-resource.model";
import { AuthenticatedRequest } from "../middleware/auth.middleware";

// Create Career Resource (POST /api/resources)
export const createResource = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { title, shortDescription, fullDescription, category, experienceLevel, requiredSkills, imageUrl } = req.body;

    // Field validations
    if (!title || typeof title !== "string" || !title.trim()) {
      res.status(400).json({ success: false, error: "Title is required and must be a string" });
      return;
    }
    if (!shortDescription || typeof shortDescription !== "string" || !shortDescription.trim()) {
      res.status(400).json({ success: false, error: "Short description is required and must be a string" });
      return;
    }
    if (!fullDescription || typeof fullDescription !== "string" || !fullDescription.trim()) {
      res.status(400).json({ success: false, error: "Full description is required and must be a string" });
      return;
    }
    if (!category || typeof category !== "string" || !category.trim()) {
      res.status(400).json({ success: false, error: "Category is required and must be a string" });
      return;
    }
    if (!experienceLevel || typeof experienceLevel !== "string" || !experienceLevel.trim()) {
      res.status(400).json({ success: false, error: "Experience level is required and must be a string" });
      return;
    }
    if (!requiredSkills || !Array.isArray(requiredSkills) || requiredSkills.length === 0) {
      res.status(400).json({ success: false, error: "Required skills must be a non-empty array of strings" });
      return;
    }

    const createdBy = req.user?.id;

    const resource = new CareerResource({
      title: title.trim(),
      shortDescription: shortDescription.trim(),
      fullDescription: fullDescription.trim(),
      category: category.trim(),
      experienceLevel: experienceLevel.trim(),
      requiredSkills: requiredSkills.map((s: any) => String(s).trim()).filter(Boolean),
      imageUrl: imageUrl && typeof imageUrl === "string" ? imageUrl.trim() : undefined,
      createdBy,
    });

    await resource.save();

    res.status(201).json({ success: true, data: resource });
  } catch (err: any) {
    console.error("Error creating career resource:", err);
    res.status(500).json({ success: false, error: "Failed to create career resource" });
  }
};

// Retrieve all Career Resources (GET /api/resources) - Publicly Accessible with Search & Filtering
export const getAllResources = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { search, category, experienceLevel, sort, page: reqPage, limit: reqLimit } = req.query;

    const query: any = {};

    // 1. Filtering by category
    if (category && typeof category === "string" && category.trim()) {
      query.category = category.trim();
    }

    // 2. Filtering by experienceLevel
    if (experienceLevel && typeof experienceLevel === "string" && experienceLevel.trim()) {
      query.experienceLevel = experienceLevel.trim();
    }

    // 3. Search query across: title, shortDescription, fullDescription, category, requiredSkills
    if (search && typeof search === "string" && search.trim()) {
      const searchRegex = new RegExp(search.trim(), "i");
      query.$or = [
        { title: searchRegex },
        { shortDescription: searchRegex },
        { fullDescription: searchRegex },
        { category: searchRegex },
        { requiredSkills: searchRegex },
      ];
    }

    // 4. Sorting rules (newest, oldest, title-asc, title-desc)
    let sortQuery: any = { createdAt: -1 }; // Default newest
    if (sort && typeof sort === "string") {
      if (sort === "oldest") {
        sortQuery = { createdAt: 1 };
      } else if (sort === "title-asc") {
        sortQuery = { title: 1 };
      } else if (sort === "title-desc") {
        sortQuery = { title: -1 };
      }
    }

    // 5. Pagination
    const page = reqPage ? Math.max(1, parseInt(reqPage as string, 10)) : 1;
    const limit = reqLimit ? Math.max(1, parseInt(reqLimit as string, 10)) : 12;
    const skip = (page - 1) * limit;

    const total = await CareerResource.countDocuments(query);
    const resources = await CareerResource.find(query)
      .sort(sortQuery)
      .skip(skip)
      .limit(limit);

    res.status(200).json({
      success: true,
      data: resources,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (err: any) {
    console.error("Error fetching career resources:", err);
    res.status(500).json({ success: false, error: "Failed to fetch career resources" });
  }
};

// Retrieve one Career Resource (GET /api/resources/:id) - Publicly Accessible
export const getResourceById = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    if (typeof id !== "string" || !mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, error: "Invalid resource ID format" });
      return;
    }

    const resource = await CareerResource.findById(id);

    if (!resource) {
      res.status(404).json({ success: false, error: "Career resource not found" });
      return;
    }

    res.status(200).json({ success: true, data: resource });
  } catch (err: any) {
    console.error("Error fetching career resource:", err);
    res.status(500).json({ success: false, error: "Failed to fetch career resource" });
  }
};

// Update Career Resource (PUT /api/resources/:id) - Authenticated Owner Only
export const updateResource = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { title, shortDescription, fullDescription, category, experienceLevel, requiredSkills, imageUrl } = req.body;

    if (typeof id !== "string" || !mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, error: "Invalid resource ID format" });
      return;
    }

    const resource = await CareerResource.findById(id);

    if (!resource) {
      res.status(404).json({ success: false, error: "Career resource not found" });
      return;
    }

    // Ownership check
    if (resource.createdBy && req.user?.id && resource.createdBy !== req.user.id) {
      res.status(403).json({ success: false, error: "Forbidden: You do not own this resource" });
      return;
    }

    // Field validations
    if (!title || typeof title !== "string" || !title.trim()) {
      res.status(400).json({ success: false, error: "Title is required and must be a string" });
      return;
    }
    if (!shortDescription || typeof shortDescription !== "string" || !shortDescription.trim()) {
      res.status(400).json({ success: false, error: "Short description is required and must be a string" });
      return;
    }
    if (!fullDescription || typeof fullDescription !== "string" || !fullDescription.trim()) {
      res.status(400).json({ success: false, error: "Full description is required and must be a string" });
      return;
    }
    if (!category || typeof category !== "string" || !category.trim()) {
      res.status(400).json({ success: false, error: "Category is required and must be a string" });
      return;
    }
    if (!experienceLevel || typeof experienceLevel !== "string" || !experienceLevel.trim()) {
      res.status(400).json({ success: false, error: "Experience level is required and must be a string" });
      return;
    }
    if (!requiredSkills || !Array.isArray(requiredSkills) || requiredSkills.length === 0) {
      res.status(400).json({ success: false, error: "Required skills must be a non-empty array of strings" });
      return;
    }

    // Update fields (excluding createdBy & createdAt)
    resource.title = title.trim();
    resource.shortDescription = shortDescription.trim();
    resource.fullDescription = fullDescription.trim();
    resource.category = category.trim();
    resource.experienceLevel = experienceLevel.trim();
    resource.requiredSkills = requiredSkills.map((s: any) => String(s).trim()).filter(Boolean);
    resource.imageUrl = imageUrl && typeof imageUrl === "string" ? imageUrl.trim() : undefined;

    await resource.save();

    res.status(200).json({ success: true, data: resource });
  } catch (err: any) {
    console.error("Error updating career resource:", err);
    res.status(500).json({ success: false, error: "Failed to update career resource" });
  }
};

// Delete Career Resource (DELETE /api/resources/:id) - Authenticated Owner Only
export const deleteResource = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    if (typeof id !== "string" || !mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, error: "Invalid resource ID format" });
      return;
    }

    const resource = await CareerResource.findById(id);

    if (!resource) {
      res.status(404).json({ success: false, error: "Career resource not found" });
      return;
    }

    // Ownership checks
    if (resource.createdBy && req.user?.id && resource.createdBy !== req.user.id) {
      res.status(403).json({ success: false, error: "Forbidden: You do not own this resource" });
      return;
    }

    await resource.deleteOne();

    res.status(200).json({ success: true, message: "Career resource deleted successfully" });
  } catch (err: any) {
    console.error("Error deleting career resource:", err);
    res.status(500).json({ success: false, error: "Failed to delete career resource" });
  }
};
