import Notification from "../models/Notification.js";

// GET all notifications with counts
export const getNotifications = async (req, res) => {
  try {
    // Allow list of valid read-status keys
    const ALLOWED_KEYS = ["isRead", "seen"];
    const key = ALLOWED_KEYS.includes(req.query.key)
      ? req.query.key
      : "isRead"; // default key

    // Scope (admin = all, user = own)
    const query = req.user.role === "admin" ? {} : { user: req.user._id };

    // Fetch all notifications
    const notifications = await Notification.find(query).sort({ createdAt: -1 });

    // Count unread (key: false)
    const unreadCount = await Notification.countDocuments({
      ...query,
      [key]: false,
    });

    // Count read (key: true)
    const readCount = await Notification.countDocuments({
      ...query,
      [key]: true,
    });

    res.json({
      success: true,
      keyUsed: key, // shows which key is used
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
};


// MARK single notification as read
export const markAsRead = async (req, res) => {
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
};

// MARK all notifications as read
export const markAllAsRead = async (req, res) => {
  try {
    const query = req.user.role === "admin" ? {} : { user: req.user._id };
    await Notification.updateMany(query, { isRead: true });
    res.json({ success: true, message: "All notifications marked as read" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// DELETE all notifications (clear all)
export const clearAllNotifications = async (req, res) => {
  try {
    const query = req.user.role === "admin" ? {} : { user: req.user._id };
    await Notification.deleteMany(query);
    res.json({ success: true, message: "All notifications cleared" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// DELETE single notification (dismiss)
export const dismissNotification = async (req, res) => {
  try {
    await Notification.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: "Notification dismissed" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
