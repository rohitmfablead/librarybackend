import express from "express";
import {
  getBooks,
  getBookById,
  addBook,
  updateBook,
  deleteBook,
  rateBook,
  likeBook,
  dislikeBook,
  getAllLikesDislikes,

  getBookLikesDislikesDetail,

} from "../controllers/bookController.js";
import { authMiddleware, adminOnly } from "../middleware/authMiddleware.js";
import { uploadBookImages } from "../middleware/upload.js";

const router = express.Router();

// Public
router.get("/", getBooks);
router.get("/:id", getBookById);

// Admin
router.post("/", authMiddleware, adminOnly, uploadBookImages.array("images", 5), addBook);
router.put("/:id", authMiddleware, adminOnly, uploadBookImages.array("images", 5), updateBook);
router.delete("/:id", authMiddleware, adminOnly, deleteBook);

// User
router.post("/:id/rate", authMiddleware, rateBook);
router.post("/:id/like", authMiddleware, likeBook);
router.post("/:id/dislike", authMiddleware, dislikeBook);

// Correct route for all books reactions


router.get("/all/likes-dislikes", authMiddleware, getAllLikesDislikes);
router.get("/:id/likes-dislikes-detail", authMiddleware, getBookLikesDislikesDetail);




export default router;
