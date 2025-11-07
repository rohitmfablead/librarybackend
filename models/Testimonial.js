import mongoose from "mongoose";

const testimonialSchema = new mongoose.Schema({
  name: { type: String, required: true },
  role: { type: String, default: "user" }, // optional
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  avatar: { type: String, default: "" }, 
  message: { type: String, required: true }
}, { timestamps: true });

const Testimonial = mongoose.model("Testimonial", testimonialSchema);
export default Testimonial;
