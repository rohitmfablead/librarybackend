
import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema({
  seat: { type: String, required: true },
  date: { type: String, required: true },
  time: { type: String, required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  amount: { type: Number, required: true },
  status: { type: String, enum: ["pending", "confirmed", "cancelled"], default: "pending" },
  payment: { type: mongoose.Schema.Types.ObjectId, ref: "Payment" }, // <-- link payment
  expiresAt: { type: Date },
}, { timestamps: true });

export default mongoose.model("Booking", bookingSchema);
