import Book from "../models/Book.js";
import Notification from "../models/Notification.js";

const BASE_URL = process.env.BASE_URL || "http://localhost:5000";

// Get all books
export const getBooks = async (req, res) => {
  try {
    const userId = req.user ? req.user._id.toString() : null;
    const books = await Book.find().lean(); // plain JS objects

    const booksWithFullURL = books.map((b) => ({
      ...b,
      totalRatings: b.ratings.length,
      coverImage: b.coverImage ? `${BASE_URL}${b.coverImage}` : "",
      images: b.images ? b.images.map((img) => `${BASE_URL}${img}`) : [],
      likesCount: b.likes.length,
      dislikesCount: b.dislikes.length,
      price: b.price || 0, // Add price field
    }));

    console.log(booksWithFullURL);

    res.json(booksWithFullURL);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const getBookById = async (req, res) => {
  try {
    const userId = req.user ? req.user._id.toString() : null;
    const book = await Book.findById(req.params.id);
    if (!book) return res.status(404).json({ message: "Book not found" });

    const bookWithFullURL = {
      ...book._doc,
      totalRatings: book.ratings.length,
      coverImage: book.coverImage ? `${BASE_URL}${book.coverImage}` : "",
      images: book.images ? book.images.map((img) => `${BASE_URL}${img}`) : [],
      likesCount: book.likes.length,
      dislikesCount: book.dislikes.length,
      price: book.price || 0, // Add price field
      isLiked: userId
        ? book.likes.some((id) => id.toString() === userId)
          ? 1
          : 0
        : 0,
      isDisliked: userId
        ? book.dislikes.some((id) => id.toString() === userId)
          ? 1
          : 0
        : 0,
    };

    res.json(bookWithFullURL);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Add book
export const addBook = async (req, res) => {
  try {
    const bookData = req.body;

    if (req.files) {
      const files = req.files;
      const imagePaths = files.map((file) => `/uploads/books/${file.filename}`);
      bookData.images = imagePaths;
      if (!bookData.coverImage && files.length > 0)
        bookData.coverImage = imagePaths[0];
    }

    // Add price field to bookData if provided
    if (bookData.price !== undefined) {
      bookData.price = Number(bookData.price);
    }

    const book = new Book(bookData);
    const savedBook = await book.save();

    // Create notification
    await Notification.create({
      title: "New Book Added",
      message: `Book "${savedBook.title}" has been added.`,
      type: "book",
    });

    const bookWithFullURL = {
      ...savedBook._doc,
      coverImage: savedBook.coverImage
        ? `${BASE_URL}${savedBook.coverImage}`
        : "",
      images: savedBook.images
        ? savedBook.images.map((img) => `${BASE_URL}${img}`)
        : [],
      price: savedBook.price || 0, // Add price field
    };

    res.status(201).json(bookWithFullURL);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// Update book
export const updateBook = async (req, res) => {
  try {
    const bookData = req.body;

    if (req.files) {
      const files = req.files;
      const imagePaths = files.map((file) => `/uploads/books/${file.filename}`);
      bookData.images = imagePaths;
      if (!bookData.coverImage && files.length > 0)
        bookData.coverImage = imagePaths[0];
    }

    // Add price field to bookData if provided
    if (bookData.price !== undefined) {
      bookData.price = Number(bookData.price);
    }

    const updatedBook = await Book.findByIdAndUpdate(req.params.id, bookData, {
      new: true,
    });
    if (!updatedBook)
      return res.status(404).json({ message: "Book not found" });

    // Create notification
    await Notification.create({
      title: "Book Updated",
      message: `Book "${updatedBook.title}" has been updated.`,
      type: "book",
    });

    const bookWithFullURL = {
      ...updatedBook._doc,
      coverImage: updatedBook.coverImage
        ? `${BASE_URL}${updatedBook.coverImage}`
        : "",
      images: updatedBook.images
        ? updatedBook.images.map((img) => `${BASE_URL}${img}`)
        : [],
      price: updatedBook.price || 0, // Add price field
    };

    res.json(bookWithFullURL);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// Delete book
export const deleteBook = async (req, res) => {
  try {
    const deletedBook = await Book.findByIdAndDelete(req.params.id);
    if (!deletedBook)
      return res.status(404).json({ message: "Book not found" });

    // Create notification
    await Notification.create({
      title: "Book Deleted",
      message: `Book "${deletedBook.title}" has been deleted.`,
      type: "book",
    });

    res.json({ message: "Book deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Rate book
export const rateBook = async (req, res) => {
  try {
    const userId = req.user.id;
    const { value } = req.body;
    if (!value || value < 1 || value > 5)
      return res.status(400).json({ message: "Rating must be 1-5" });

    const book = await Book.findById(req.params.id);
    if (!book) return res.status(404).json({ message: "Book not found" });

    const existingRating = book.ratings.find(
      (r) => r.user.toString() === userId
    );
    if (existingRating) existingRating.value = value;
    else book.ratings.push({ user: userId, value });

    book.calculateAverageRating();
    await book.save();

    // Create notification
    await Notification.create({
      title: "Book Rated",
      message: `Book "${book.title}" has been rated.`,
      type: "book",
      user: userId,
    });

    res.json({
      message: "Rating submitted successfully",
      averageRating: book.rating,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
// Like book
export const likeBook = async (req, res) => {
  try {
    const userId = req.user.id;
    const book = await Book.findById(req.params.id);
    if (!book) return res.status(404).json({ message: "Book not found" });

    const likesSet = new Set(book.likes.map((u) => u.toString()));
    const dislikesSet = new Set(book.dislikes.map((u) => u.toString()));

    if (dislikesSet.has(userId)) dislikesSet.delete(userId);

    if (likesSet.has(userId)) likesSet.delete(userId);
    else likesSet.add(userId);

    book.likes = Array.from(likesSet);
    book.dislikes = Array.from(dislikesSet);

    // 0/1 numeric flags
    book.isLiked = likesSet.has(userId) ? 1 : 0;
    book.isDisliked = dislikesSet.has(userId) ? 1 : 0;

    await book.save();

    await Notification.create({
      title: book.isLiked ? "Book Liked" : "Like Removed",
      message: `Book "${book.title}" was ${
        book.isLiked ? "liked" : "unliked"
      }.`,
      type: "book",
      user: userId,
    });

    res.json({
      message: book.isLiked ? "Book liked" : "Like removed",
      likes: book.likes.length,
      isLiked: book.isLiked,
      isDisliked: book.isDisliked,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Dislike book
export const dislikeBook = async (req, res) => {
  try {
    const userId = req.user.id;
    const book = await Book.findById(req.params.id);
    if (!book) return res.status(404).json({ message: "Book not found" });

    // Remove from likes if exists
    book.likes = book.likes.filter((u) => u.toString() !== userId);

    // Toggle dislike
    if (book.dislikes.some((u) => u.toString() === userId)) {
      book.dislikes = book.dislikes.filter((u) => u.toString() !== userId);
    } else {
      book.dislikes.push(userId);
    }

    // Update boolean fields
    book.isLiked = book.likes.some((u) => u.toString() === userId);
    book.isDisliked = book.dislikes.some((u) => u.toString() === userId);

    await book.save();

    await Notification.create({
      title: book.isDisliked ? "Book Disliked" : "Dislike Removed",
      message: `Book "${book.title}" was ${
        book.isDisliked ? "disliked" : "undisliked"
      }.`,
      type: "book",
      user: userId,
    });

    res.json({
      message: book.isDisliked ? "Book disliked" : "Dislike removed",
      dislikes: book.dislikes.length,
      isLiked: book.isLiked,
      isDisliked: book.isDisliked,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Get likes and dislikes (role-based)
export const getAllLikesDislikes = async (req, res) => {
  try {
    const userId = req.user ? req.user._id.toString() : null;
    const isAdmin = req.user.role === "admin";

    let books = await Book.find().lean();

    // Filter for regular user: only books they liked or disliked
    if (!isAdmin) {
      books = books.filter(
        (b) =>
          b.likes.some((id) => id.toString() === userId) ||
          b.dislikes.some((id) => id.toString() === userId)
      );
    }

    const booksWithLikesDislikes = books.map((b) => {
      const likesSet = new Set(b.likes.map((id) => id.toString()));
      const dislikesSet = new Set(b.dislikes.map((id) => id.toString()));

      return {
        _id: b._id,
        title: b.title,
        author: b.author,
        likesCount: likesSet.size,
        dislikesCount: dislikesSet.size,
        isLiked: userId ? (likesSet.has(userId) ? 1 : 0) : 0,
        isDisliked: userId ? (dislikesSet.has(userId) ? 1 : 0) : 0,
        coverImage: b.coverImage ? `${BASE_URL}${b.coverImage}` : "",
        price: b.price || 0, // Add price field
      };
    });

    res.status(200).json({
      success: true,
      message: isAdmin
        ? "All books with likes and dislikes fetched successfully"
        : "Your liked/disliked books fetched successfully",
      data: booksWithLikesDislikes,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch likes and dislikes",
      error: err.message,
    });
  }
};
// get single book likes and dislikes
export const getBookLikesDislikesDetail = async (req, res) => {
  try {
    const book = await Book.findById(req.params.id)
      .populate("likes", "name email") // populate only name and email of users
      .populate("dislikes", "name email");

    if (!book) {
      return res.status(404).json({
        success: false,
        message: "Book not found",
      });
    }

    const likes = book.likes.map((u) => ({
      _id: u._id,
      name: u.name,
      email: u.email,
    }));
    const dislikes = book.dislikes.map((u) => ({
      _id: u._id,
      name: u.name,
      email: u.email,
    }));

    res.status(200).json({
      success: true,
      message: "Book like/dislike details fetched successfully",
      data: {
        _id: book._id,
        title: book.title,
        author: book.author,
        description: book.description,
        category: book.category,
        publishedYear: book.publishedYear,
        rating: book.rating,
        coverImage: book.coverImage ? `${BASE_URL}${book.coverImage}` : "",
        likesCount: likes.length,
        dislikesCount: dislikes.length,
        likes,
        dislikes,
        price: book.price || 0, // Add price field
      },
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch book likes/dislikes details",
      error: err.message,
    });
  }
};
