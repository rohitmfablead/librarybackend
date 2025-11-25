import express from "express";
import {
  getPayments,
  getPaymentsMonthwise,
  createPayment,
  updatePayment,
  deletePayment,
  getPaymentSummary,
  processPayment,
  updatePaymentStatus
} from "../controllers/paymentController.js";
import { authMiddleware, adminOnly } from "../middleware/authMiddleware.js";

const router = express.Router();

// Apply authentication to all routes
router.use(authMiddleware);

// Admin-only routes
router.post("/", adminOnly, createPayment);
router.put("/:id", adminOnly, updatePayment);
router.delete("/:id", adminOnly, deletePayment);
router.put("/:id/status", adminOnly, updatePaymentStatus);

// User routes
router.post("/process", processPayment);

// Open routes for viewing
router.get("/", getPayments);
router.get("/monthwise", getPaymentsMonthwise);
router.get("/summary", adminOnly, getPaymentSummary);

export default router;