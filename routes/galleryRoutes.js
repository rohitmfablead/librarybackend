import express from "express";
import {
  createGallery,
  getAllGalleries,
  getGalleryById,
  deleteGallery,
  updateGallery,
} from "../controllers/galleryController.js";
import { adminOnly, authMiddleware } from "../middleware/authMiddleware.js";
import { uploadGalleryImages } from "../middleware/uploadGalleryImages.js";

const router = express.Router();

// Public routes
router.get("/", getAllGalleries);
router.get("/:id", getGalleryById);

// Admin routes
router.post(
  "/",
  authMiddleware,
  adminOnly,
  uploadGalleryImages,
  createGallery
);

router.put(
  "/:id",
  authMiddleware,
  adminOnly,
  uploadGalleryImages, // accepts fields mainImage (1) and images (many)
  updateGallery
);

router.delete("/:id", authMiddleware, adminOnly, deleteGallery);

export default router;
