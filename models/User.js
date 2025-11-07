import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    phoneNumber: { type: String, required: true, unique: true },
    address: String,
    birthdate: Date,
    gender: {
      type: String,
      enum: ["male", "female", "other"],
      default: "other",
    },
    registrationDate: { type: Date, default: Date.now },
    role: {
      type: String,
      enum: ["admin", "user"],
      default: "user",
    },
    status: { type: String, enum: ["active", "inactive"], default: "inactive" },
    avatar: { type: String, default: "" },
    password: { type: String, required: true },
  },
  { timestamps: true }
);

const User = mongoose.model("User", userSchema);
export default User;
