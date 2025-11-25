import mongoose from "mongoose";

const ratingSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  value: { type: Number, min: 1, max: 5, required: true },
});

const bookSchema = new mongoose.Schema({
  title: { type: String, required: true },
  author: { type: String, required: true },
  description: String,
  category: String,
  publishedYear: Number,
  coverImage: String,
  images: [String],
  available: { type: Boolean, default: true },
  // Add price field
  price: { type: Number, default: 0 },
  
  // ⭐ NEW FIELDS
  likes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  dislikes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  isLiked: { type: Number, default: 0 },      // 0 = false, 1 = true
isDisliked: { type: Number, default: 0 },   // 0 = false, 1 = true

  ratings: [ratingSchema],
  rating: { type: Number, default: 0 },

  createdAt: { type: Date, default: Date.now },
});

bookSchema.index({ title: 1, author: 1 }, { unique: true });

// ✅ Calculate Average Rating
bookSchema.methods.calculateAverageRating = function () {
  if (this.ratings.length === 0) {
    this.rating = 0;
  } else {
    const total = this.ratings.reduce((sum, r) => sum + r.value, 0);
    this.rating = total / this.ratings.length;
  }
  return this.rating;
};

// ✅ Optional helper: toggle like/dislike safely
bookSchema.methods.toggleReaction = function (userId, action) {
  userId = userId.toString();

  if (action === "like") {
    // Remove dislike if exists
    this.dislikes = this.dislikes.filter((id) => id.toString() !== userId);
    // Toggle like
    if (this.likes.includes(userId)) {
      this.likes = this.likes.filter((id) => id.toString() !== userId);
    } else {
      this.likes.push(userId);
    }
  } else if (action === "dislike") {
    // Remove like if exists
    this.likes = this.likes.filter((id) => id.toString() !== userId);
    // Toggle dislike
    if (this.dislikes.includes(userId)) {
      this.dislikes = this.dislikes.filter((id) => id.toString() !== userId);
    } else {
      this.dislikes.push(userId);
    }
  }
};

const Book = mongoose.model("Book", bookSchema);
export default Book;
