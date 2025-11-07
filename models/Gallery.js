import mongoose from "mongoose";

const gallerySchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Please provide a title for the image/gallery"],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    mainImage: {
      type: String,
      required: [true, "Main image is required"],
    },
    images: [String], // ✅ multiple images allowed
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    isPublished: {
      type: Boolean,
      default: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

// ✅ Optional index for better search
gallerySchema.index({ title: 1 }, { unique: false });

const Gallery = mongoose.model("Gallery", gallerySchema);
export default Gallery;
