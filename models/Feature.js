import mongoose from "mongoose";

const featureSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
    },
    icon: {
      type: String, 
      default: "",
    },
  },
  { timestamps: true }
);

const Feature = mongoose.model("Feature", featureSchema);
export default Feature;
