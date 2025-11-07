import express from "express";
import {
  getTestimonials,
  createTestimonial,
  updateTestimonial,
  deleteTestimonial
} from "../controllers/testimonialController.js";

import { authMiddleware, adminOnly } from "../middleware/authMiddleware.js";
import { testimonialUpload } from "../middleware/testimonialUpload.js";

const router = express.Router();

// Public
router.get("/", getTestimonials);

// Admin
router.post("/", authMiddleware, adminOnly, testimonialUpload.single("avatar"), createTestimonial);
router.put("/:id", authMiddleware, adminOnly, testimonialUpload.single("avatar"), updateTestimonial);
router.delete("/:id", authMiddleware, adminOnly, deleteTestimonial);

export default router;
