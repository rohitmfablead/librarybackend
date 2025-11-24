// import mongoose from "mongoose";
// import Booking from "../models/Booking.js";

// export const getBookings = async (req, res) => {
//   try {
//     const filter = req.role === "admin" ? {} : { user: req.user._id };

//     const bookings = await Booking.find(filter)
//       .populate("user", "name email")
//       .populate("payment"); // <-- populate payment

//     res.json({ success: true, data: bookings });
//   } catch (err) {
//     console.error(err);
//     res.status(500).json({ success: false, message: err.message });
//   }
// };


// // GET booked seats by time slot only
// export const getBookedSeatsByTime = async (req, res) => {
//   try {
//     const { time } = req.query;
//     if (!time)
//       return res.status(400).json({ message: "Time slot is required" });

//     const bookings = await Booking.find({ time }).populate(
//       "user",
//       "name email"
//     );

//     const bookedSeats = bookings.map((b) => ({
//       seat: b.seat,
//       status: b.status,
//       user: b.user
//         ? { id: b.user._id, name: b.user.name, email: b.user.email }
//         : null,
//     }));

//     res.json({ bookedSeats });
//   } catch (err) {
//     console.error(err);
//     res.status(500).json({ message: err.message });
//   }
// };

// export const createBooking = async (req, res) => {
//   try {
//     if (req.user.role !== "admin") {
//       return res
//         .status(403)
//         .json({ success: false, message: "Only admins can create bookings." });
//     }

//     const { seat, date, time, userId, amount } = req.body;

//     if (!seat || !date || !time || !userId ||  !amount) {
//       return res
//         .status(400)
//         .json({ success: false, message: "All fields are required." });
//     }

//     const validTimeSlots = ["09:00-12:00", "12:00-15:00", "15:00-18:00"];
//     if (!validTimeSlots.includes(time)) {
//       return res
//         .status(400)
//         .json({ success: false, message: "Invalid time slot." });
//     }

//     // 1️⃣ Seat availability
//     const seatBooked = await Booking.findOne({
//       seat,
//       date,
//       time,
//       status: "confirmed",
//     });
//     if (seatBooked)
//       return res
//         .status(400)
//         .json({
//           success: false,
//           message: "Seat already booked for this slot.",
//         });

//     // 2️⃣ Active booking for user
//     const now = new Date();
//     const activeBooking = await Booking.findOne({
//       user: new mongoose.Types.ObjectId(userId), // ✅ use 'new'
//       status: { $in: ["pending", "confirmed"] },
//       expiresAt: { $gt: now }, // not expired
//     });

//     if (activeBooking) {
//       return res.status(400).json({
//         success: false,
//         message:
//           "User already has an active booking. Cannot book another slot until it expires.",
//       });
//     }

//     // 3️⃣ Create booking
//     const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days
//     const newBooking = await Booking.create({
//       seat,
//       date,
//       time,
//       user: new mongoose.Types.ObjectId(userId), // ✅ again for creation
//       amount,
//       status: "pending",
//       expiresAt,
//     });

//     res
//       .status(201)
//       .json({
//         success: true,
//         message: "Booking created successfully.",
//         data: newBooking,
//       });
//   } catch (err) {
//     console.error("Booking error:", err);
//     res.status(500).json({ success: false, message: "Server error." });
//   }
// };

// export const updateBookingStatus = async (req, res) => {
//   try {
//     const { status } = req.body; // expected: "pending" | "confirmed" | "cancelled"
//     const { id } = req.params;

//     if (!["pending", "confirmed", "cancelled"].includes(status)) {
//       return res.status(400).json({ message: "Invalid status value" });
//     }

//     const booking = await Booking.findById(id);
//     if (!booking) return res.status(404).json({ message: "Booking not found" });

//     booking.status = status;
//     await booking.save();

//     res.json({
//       success: true,
//       message: `Booking status updated to ${status}`,
//       booking,
//     });
//   } catch (err) {
//     console.error(err);
//     res.status(500).json({ message: err.message });
//   }
// };

// export const getBookingById = async (req, res) => {
//   try {
//     const { id } = req.params;

//     if (!mongoose.Types.ObjectId.isValid(id))
//       return res.status(400).json({ success: false, message: "Invalid booking ID" });

//     // ✅ Fetch the requested booking
//     const booking = await Booking.findById(id)
//       .populate("user", "name email")
//       .populate("payment");

//     if (!booking)
//       return res.status(404).json({ success: false, message: "Booking not found" });

//     // ✅ Fetch previous bookings of the same user (before today)
//     const previousBookings = await Booking.find({
//       user: booking.user._id,
//       _id: { $ne: booking._id }, // exclude current booking
//       date: { $lt: new Date() },  // past bookings
//       status: "confirmed",        // optionally only confirmed
//     })
//       .populate("payment")
//       .sort({ date: -1, time: -1 }); // latest first

//     res.json({
//       success: true,
//       data: {
//         booking,
//         previousBookings,
//       },
//     });
//   } catch (err) {
//     console.error(err);
//     res.status(500).json({ success: false, message: err.message });
//   }
// };
// // 📊 Booking Summary Report
// export const getBookingSummary = async (req, res) => {
//   try {
//     // Admin-only access
//     if (req.role !== "admin") {
//       return res
//         .status(403)
//         .json({ success: false, message: "Access denied. Admins only." });
//     }

//     const now = new Date();

//     // Fetch all bookings
//     const bookings = await Booking.find();

//     // Basic counts
//     const total = bookings.length;
//     const pending = bookings.filter((b) => b.status === "pending").length;
//     const confirmed = bookings.filter((b) => b.status === "confirmed").length;
//     const cancelled = bookings.filter((b) => b.status === "cancelled").length;

//     // Revenue (sum of amounts for confirmed)
//     const totalRevenue = bookings
//       .filter((b) => b.status === "confirmed")
//       .reduce((sum, b) => sum + (Number(b.amount) || 0), 0);

//     // Active vs expired
//     const active = bookings.filter((b) => b.expiresAt > now).length;
//     const expired = bookings.filter((b) => b.expiresAt <= now).length;

//     // Bookings by time slot
//     const timeSlots = ["09:00-12:00", "12:00-15:00", "15:00-18:00"];
//     const slotSummary = {};
//     timeSlots.forEach((slot) => {
//       slotSummary[slot] = bookings.filter((b) => b.time === slot).length;
//     });

//     // Build response
//     const summary = {
//       totalBookings: total,
//       statusBreakdown: { pending, confirmed, cancelled },
//       totalRevenue,
//       activeBookings: active,
//       expiredBookings: expired,
//       bookingsByTimeSlot: slotSummary,
//     };

//     res.status(200).json({
//       success: true,
//       message: "Booking summary generated successfully.",
//       data: summary,
//     });
//   } catch (err) {
//     console.error("Summary error:", err);
//     res
//       .status(500)
//       .json({ success: false, message: "Server error while generating summary." });
//   }
// };
import mongoose from "mongoose";
import Booking from "../models/Booking.js";
import Notification from "../models/Notification.js"; // <-- add this

export const getBookings = async (req, res) => {
  try {
    const filter = req.role === "admin" ? {} : { user: req.user._id };
    const bookings = await Booking.find(filter)
      .populate("user", "name email")
      .populate("payment");
    res.json({ success: true, data: bookings });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getBookedSeatsByTime = async (req, res) => {
  try {
    const { time } = req.query;
    if (!time)
      return res.status(400).json({ message: "Time slot is required" });

    const bookings = await Booking.find({ time }).populate("user", "name email");
    const bookedSeats = bookings.map((b) => ({
      seat: b.seat,
      status: b.status,
      user: b.user
        ? { id: b.user._id, name: b.user.name, email: b.user.email }
        : null,
    }));

    res.json({ bookedSeats });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
};

export const createBooking = async (req, res) => {
  try {
    // ❌ Admin cannot book
    if (req.user.role === "admin") {
      return res.status(403).json({
        success: false,
        message: "Admins cannot book seats. Only users can book.",
      });
    }

    const { seat, date, time, amount } = req.body;

    // User ID from token
    const userId = req.user._id;

    if (!seat || !date || !time || !amount) {
      return res.status(400).json({
        success: false,
        message: "All fields are required.",
      });
    }

    const validTimeSlots = ["09:00-12:00", "12:00-15:00", "15:00-18:00"];
    if (!validTimeSlots.includes(time)) {
      return res.status(400).json({
        success: false,
        message: "Invalid time slot.",
      });
    }

    // Seat availability check
    const seatBooked = await Booking.findOne({
      seat,
      date,
      time,
      status: "confirmed",
    });

    if (seatBooked) {
      return res.status(400).json({
        success: false,
        message: "Seat already booked for this slot.",
      });
    }

    // Check active booking
    const now = new Date();
    const activeBooking = await Booking.findOne({
      user: userId,
      status: { $in: ["pending", "confirmed"] },
      expiresAt: { $gt: now },
    });

    if (activeBooking) {
      return res.status(400).json({
        success: false,
        message:
          "You already have an active booking. Wait until it expires.",
      });
    }

    // Create booking for user
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    const newBooking = await Booking.create({
      seat,
      date,
      time,
      user: userId,
      amount,
      status: "pending",
      expiresAt,
    });

    // Notification
    await Notification.create({
      title: "Your Booking is Created",
      message: `Seat "${seat}" booked for ${date} (${time})`,
      type: "booking",
      user: userId,
    });

    res.status(201).json({
      success: true,
      message: "Booking created successfully.",
      data: newBooking,
    });
  } catch (err) {
    console.error("Booking error:", err);
    res.status(500).json({ success: false, message: "Server error." });
  }
};


export const updateBookingStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const { id } = req.params;

    if (!["pending", "confirmed", "cancelled"].includes(status)) {
      return res.status(400).json({ message: "Invalid status value" });
    }

    const booking = await Booking.findById(id);
    if (!booking) return res.status(404).json({ message: "Booking not found" });

    booking.status = status;
    await booking.save();

    // --- CREATE NOTIFICATION ---
    await Notification.create({
      title: "Booking Status Updated",
      message: `Booking for seat "${booking.seat}" on ${booking.date} has been updated to "${status}".`,
      type: "booking",
      user: booking.user,
    });

    res.json({
      success: true,
      message: `Booking status updated to ${status}`,
      booking,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
};

export const getBookingById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id))
      return res.status(400).json({ success: false, message: "Invalid booking ID" });

    const booking = await Booking.findById(id)
      .populate("user", "name email")
      .populate("payment");
    if (!booking)
      return res.status(404).json({ success: false, message: "Booking not found" });

    const previousBookings = await Booking.find({
      user: booking.user._id,
      _id: { $ne: booking._id },
      date: { $lt: new Date() },
      status: "confirmed",
    })
      .populate("payment")
      .sort({ date: -1, time: -1 });

    res.json({
      success: true,
      data: { booking, previousBookings },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getBookingSummary = async (req, res) => {
  try {
    if (req.role !== "admin")
      return res
        .status(403)
        .json({ success: false, message: "Access denied. Admins only." });

    const now = new Date();
    const bookings = await Booking.find();

    const total = bookings.length;
    const pending = bookings.filter((b) => b.status === "pending").length;
    const confirmed = bookings.filter((b) => b.status === "confirmed").length;
    const cancelled = bookings.filter((b) => b.status === "cancelled").length;

    const totalRevenue = bookings
      .filter((b) => b.status === "confirmed")
      .reduce((sum, b) => sum + (Number(b.amount) || 0), 0);

    const active = bookings.filter((b) => b.expiresAt > now).length;
    const expired = bookings.filter((b) => b.expiresAt <= now).length;

    const timeSlots = ["09:00-12:00", "12:00-15:00", "15:00-18:00"];
    const slotSummary = {};
    timeSlots.forEach((slot) => {
      slotSummary[slot] = bookings.filter((b) => b.time === slot).length;
    });

    const summary = {
      totalBookings: total,
      statusBreakdown: { pending, confirmed, cancelled },
      totalRevenue,
      activeBookings: active,
      expiredBookings: expired,
      bookingsByTimeSlot: slotSummary,
    };

    res.status(200).json({
      success: true,
      message: "Booking summary generated successfully.",
      data: summary,
    });
  } catch (err) {
    console.error("Summary error:", err);
    res.status(500).json({
      success: false,
      message: "Server error while generating summary.",
    });
  }
};
