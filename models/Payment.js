import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    amount: { type: Number, required: true },
    method: { type: String, required: true },
    month: { type: Number, required: true },
    year: { type: Number, required: true },
    status: {
      type: String,
      enum: ["pending", "paid", "expired"],
      default: "pending",
    },
    expiresAt: { type: Date }, // ⬅ added
  },
  { timestamps: true }
);

export default mongoose.model("Payment", paymentSchema);
