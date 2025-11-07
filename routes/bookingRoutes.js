import express from "express";
import { createBooking, getBookings, updateBookingStatus, getBookedSeatsByTime, getBookingById, getBookingSummary } from "../controllers/bookingController.js";
import { authMiddleware, adminOnly } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/", authMiddleware,adminOnly, createBooking);
router.get("/", authMiddleware, getBookings);
router.get("/booked-seats", authMiddleware, getBookedSeatsByTime);

// New single endpoint to update status (admin only)
router.put("/:id/status", authMiddleware, adminOnly, updateBookingStatus);
router.get("/:id", authMiddleware, getBookingById);
router.get("/summary/report", authMiddleware, adminOnly, getBookingSummary);

export default router;
