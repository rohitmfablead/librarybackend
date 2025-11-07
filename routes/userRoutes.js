import express from "express";
import {
  getUsers,
  getUser,
  createUser,
  updateUser,
  deleteUser,
  getProfile,
  updateProfile,
} from "../controllers/userController.js";
import { authMiddleware, adminOnly } from "../middleware/authMiddleware.js";
import { upload } from "../middleware/uploadProfile.js";

const router = express.Router();

// -------------------- USER ROUTES --------------------
// Accessible to all logged-in users
router.get("/profile", authMiddleware, getProfile);
router.put("/profile", authMiddleware, upload.single("avatar"), updateProfile);

// -------------------- ADMIN ROUTES --------------------
router.get("/", getUsers);
router.use(authMiddleware, adminOnly);
router.post("/register", upload.single("avatar"), createUser);
router.get("/:id", getUser);
router.put("/:id", updateUser);
router.delete("/:id", deleteUser);

export default router;
