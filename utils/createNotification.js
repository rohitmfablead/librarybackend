import Notification from "../models/Notification.js";

export const createNotification = async ({ title, message, user = null, type = "" }) => {
  try {
    const notif = new Notification({ title, message, user, type });
    await notif.save();
    return notif;
  } catch (err) {
    console.error("Error creating notification:", err);
  }
};
