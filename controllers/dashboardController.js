import User from "../models/User.js";
import Book from "../models/Book.js";
import Booking from "../models/Booking.js";
import Gallery from "../models/Gallery.js";
import LibraryMain from "../models/libraryMainModel.js";
import Feature from "../models/Feature.js";
import Testimonial from "../models/Testimonial.js";
import mongoose from "mongoose";

const BASE_URL = "http://localhost:5000"; // Change to your server base URL or use env variable

export const getDashboardSummary = async (req, res) => {
  try {
    const role = req.user.role;

    // ===================== ADMIN DASHBOARD =====================
    if (role === "admin") {
      // ---- TOTAL COUNTS ----
      const totalUsers = await User.countDocuments();
      const totalBooks = await Book.countDocuments();
      const totalBookings = await Booking.countDocuments();
      const totalGalleries = await Gallery.countDocuments();
      const totalLibrarySections = await LibraryMain.countDocuments();
      const totalFeatures = await Feature.countDocuments();
      const totalTestimonials = await Testimonial.countDocuments();

      // ---- LATEST ITEMS WITH FULL IMAGE URLS ----
      const recentBooks = (await Book.find().sort({ createdAt: -1 }).limit(5)).map((b) => {
        const book = b.toObject ? b.toObject() : b;
        return { ...book, coverImage: book.coverImage ? `${BASE_URL}${book.coverImage}` : null };
      });

      const recentBookings = (await Booking.find()
        .populate("user", "name email avatar")
        .sort({ createdAt: -1 })
        .limit(5)
      ).map((b) => {
        const booking = b.toObject ? b.toObject() : b;
        const user = booking.user ? (booking.user.toObject ? booking.user.toObject() : booking.user) : null;
        return {
          ...booking,
          user: user
            ? { ...user, avatar: user.avatar ? `${BASE_URL}${user.avatar}` : null }
            : null,
        };
      });

      const recentGalleries = (await Gallery.find().sort({ createdAt: -1 }).limit(5)).map((g) => {
        const gallery = g.toObject ? g.toObject() : g;
        return { ...gallery, image: gallery.image ? `${BASE_URL}${gallery.image}` : null };
      });

      const recentFeatures = (await Feature.find().sort({ createdAt: -1 }).limit(5)).map((f) => {
        const feature = f.toObject ? f.toObject() : f;
        return { ...feature, image: feature.image ? `${BASE_URL}${feature.image}` : null };
      });

      const recentTestimonials = (await Testimonial.find()
        .populate("user", "name email avatar")
        .sort({ createdAt: -1 })
        .limit(5)
      ).map((t) => {
        const testimonial = t.toObject ? t.toObject() : t;
        const user = testimonial.user ? (testimonial.user.toObject ? testimonial.user.toObject() : testimonial.user) : null;
        return {
          ...testimonial,
          user: user
            ? { ...user, avatar: user.avatar ? `${BASE_URL}${user.avatar}` : null }
            : null,
        };
      });

      // ---- BOOKINGS STATS ----
      const confirmedBookings = await Booking.countDocuments({ status: "confirmed" });
      const pendingBookings = await Booking.countDocuments({ status: "pending" });
      const cancelledBookings = await Booking.countDocuments({ status: "cancelled" });

      // ---- TOTAL AMOUNT ----
      const totalAmount = await Booking.aggregate([
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]);

      // ---- GRAPH DATA (Monthly Booking Amounts) ----
      const currentYear = new Date().getFullYear();
      const monthwisePayments = await Booking.aggregate([
        {
          $match: {
            createdAt: {
              $gte: new Date(`${currentYear}-01-01`),
              $lte: new Date(`${currentYear}-12-31`),
            },
          },
        },
        {
          $group: {
            _id: { $month: "$createdAt" },
            totalAmount: { $sum: "$amount" },
            bookings: { $sum: 1 },
          },
        },
        { $sort: { "_id": 1 } },
      ]);

      return res.json({
        success: true,
        role,
        summary: {
          totals: {
            users: totalUsers,
            books: totalBooks,
            bookings: totalBookings,
            galleries: totalGalleries,
            librarySections: totalLibrarySections,
            features: totalFeatures,
            testimonials: totalTestimonials,
            totalAmount: totalAmount[0]?.total || 0,
          },
          bookings: {
            confirmedBookings,
            pendingBookings,
            cancelledBookings,
          },
        },
        lists: {
          recentBooks,
          recentBookings,
          recentGalleries,
          recentFeatures,
          recentTestimonials,
        },
        charts: { monthwisePayments },
      });
    }

    // ===================== USER DASHBOARD =====================
    else {
      const userId = req.user._id;

      // User Info
      const userDoc = await User.findById(userId).select("name email avatar");
      const user = userDoc
        ? { ...userDoc.toObject(), avatar: userDoc.avatar ? `${BASE_URL}${userDoc.avatar}` : null }
        : null;

      // Bookings
      const activeBookings = await Booking.find({
        user: userId,
        status: { $in: ["pending", "confirmed"] },
      }).sort({ createdAt: -1 });

      const totalUserAmount = activeBookings.reduce((sum, b) => sum + (b.amount || 0), 0);

      // Latest books and galleries for user
      const recentBooks = (await Book.find().sort({ createdAt: -1 }).limit(5)).map((b) => {
        const book = b.toObject ? b.toObject() : b;
        return { ...book, coverImage: book.coverImage ? `${BASE_URL}${book.coverImage}` : null };
      });

      const recentGalleries = (await Gallery.find().sort({ createdAt: -1 }).limit(5)).map((g) => {
        const gallery = g.toObject ? g.toObject() : g;
        return { ...gallery, image: gallery.image ? `${BASE_URL}${gallery.image}` : null };
      });

      return res.json({
        success: true,
        role,
        user,
        totalAmount: totalUserAmount,
        bookings: activeBookings,
        lists: {
          recentBooks,
          recentGalleries,
        },
      });
    }
  } catch (err) {
    console.error("Dashboard summary error:", err);
    res.status(500).json({ message: err.message });
  }
};
