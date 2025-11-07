import express from "express";
import {
  getContact,
  updateContact,
  updateHours,
  deleteContact
} from "../controllers/contactController.js";
import { authMiddleware, adminOnly } from "../middleware/authMiddleware.js";

const router = express.Router();

// Public
router.get("/", getContact);

// Admin only
router.put("/", authMiddleware, adminOnly, updateContact);
router.put("/hours/:day", authMiddleware, adminOnly, updateHours);
router.delete("/", authMiddleware, adminOnly, deleteContact);

export default router;
