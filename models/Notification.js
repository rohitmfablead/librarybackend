import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    message: { type: String, required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: false }, // null = global
    isRead: { type: Boolean, default: false },
    type: { type: String }, // optional: "booking", "book", "gallery", etc
  },
  { timestamps: true }
);

export default mongoose.model("Notification", notificationSchema);
