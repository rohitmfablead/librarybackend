import express from "express";
import {
  getFeatures,
  createFeature,
  updateFeature,
  deleteFeature
} from "../controllers/featuresController.js";
import { authMiddleware, adminOnly } from "../middleware/authMiddleware.js";
import { uploadFeatureImage } from "../middleware/featuresUpload.js";

const router = express.Router();

// Public
router.get("/", getFeatures);

// Admin routes with image upload
router.post("/", authMiddleware, adminOnly, uploadFeatureImage.single("icon"), createFeature);
router.put("/:id", authMiddleware, adminOnly, uploadFeatureImage.single("icon"), updateFeature);
router.delete("/:id", authMiddleware, adminOnly, deleteFeature);

export default router;
