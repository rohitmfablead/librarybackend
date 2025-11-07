import express from "express";
import {
  getLibraryMain,
  addLibraryMain,
  updateLibraryMain,
  deleteLibraryMain,
} from "../controllers/libraryMainController.js";
import { authMiddleware, adminOnly } from "../middleware/authMiddleware.js";
import { libraryMainUpload } from "../middleware/libraryMainUpload.js";

const router = express.Router();

// Public - anyone can view
router.get("/", getLibraryMain);

// Protected - only admin can modify
router.post(
  "/",
  authMiddleware,
  adminOnly,
  libraryMainUpload.single("image"), // single image upload
  addLibraryMain
);
router.put(
  "/:id",
  authMiddleware,
  adminOnly,
  libraryMainUpload.single("image"),
  updateLibraryMain
);
router.delete("/:id", authMiddleware, adminOnly, deleteLibraryMain);

export default router;
