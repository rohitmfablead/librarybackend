import express from "express";
import Notification from "../models/Notification.js";
import { authMiddleware } from "../middleware/authMiddleware.js"; // assume auth middleware

const router = express.Router();

// GET notifications with counts
router.get("/", authMiddleware, async (req, res) => {
  try {
    const query = req.user.role === "admin" ? {} : { user: req.user._id };
    const notifications = await Notification.find(query).sort({ createdAt: -1 });

    const unreadCount = await Notification.countDocuments({ ...query, isRead: false });
    const readCount = await Notification.countDocuments({ ...query, isRead: true });

    res.json({
      success: true,
      notifications,
      counts: {
        read: readCount,
        unread: unreadCount,
        total: notifications.length,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// MARK single notification as read
router.put("/:id/read", authMiddleware, async (req, res) => {
  try {
    const notif = await Notification.findByIdAndUpdate(
      req.params.id,
      { isRead: true },
      { new: true }
    );
    res.json({ success: true, notification: notif });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// MARK all notifications as read
router.put("/mark-all-read", authMiddleware, async (req, res) => {
  try {
    const query = req.user.role === "admin" ? {} : { user: req.user._id };
    await Notification.updateMany(query, { isRead: true });
    res.json({ success: true, message: "All notifications marked as read" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE single notification (dismiss)
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    await Notification.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: "Notification dismissed" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE all notifications (clear all)
router.delete("/", authMiddleware, async (req, res) => {
  try {
    const query = req.user.role === "admin" ? {} : { user: req.user._id };
    await Notification.deleteMany(query);
    res.json({ success: true, message: "All notifications cleared" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
