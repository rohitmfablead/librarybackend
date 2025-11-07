import mongoose from "mongoose";

const libraryMainSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    images: [
      {
        type: String, // store image URLs
        required: true,
      },
    ],
  },
  { timestamps: true }
);

const LibraryMain = mongoose.model("LibraryMain", libraryMainSchema);
export default LibraryMain;
