import Payment from "../models/Payment.js";
import User from "../models/User.js";
import { sendEmail } from "../utils/sendEmail.js";
import cron from "node-cron";
// Get all payments
// Get all payments
export const getPayments = async (req, res) => {
  try {
    let filter = {};
    if (req.role !== "admin") {
      filter.userId = req.user._id;
    }

    const payments = await Payment.find(filter).populate("userId", "name email");

    const paymentsWithExpiry = payments.map((p) => {
      let daysRemaining = null;
      if (p.expiresAt) {
        const diff = new Date(p.expiresAt) - new Date();
        daysRemaining = Math.ceil(diff / (1000 * 60 * 60 * 24));
      }
      return {
        ...p.toObject(),
        daysRemaining: daysRemaining > 0 ? daysRemaining : 0,
        expired: daysRemaining <= 0,
      };
    });

    res.json(paymentsWithExpiry);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};


// Get payments grouped month-wise
export const getPaymentsMonthwise = async (req, res) => {
  try {
    const matchStage =
      req.role === "admin" ? {} : { userId: req.user._id };

    const payments = await Payment.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: { month: "$month", year: "$year" },
          totalAmount: { $sum: "$amount" },
          payments: { $push: "$$ROOT" },
        },
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } },
    ]);

    res.json(payments);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Create payment
export const createPayment = async (req, res) => {
  try {
    const { userId, amount, method, month, year } = req.body;

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    const today = new Date();

    // Check if user already has an active payment (not expired)
    const activePayment = await Payment.findOne({
      userId,
      expiresAt: { $gt: today }, // active if expiry date is in future
    });

    if (activePayment) {
      const diff = Math.ceil((activePayment.expiresAt - today) / (1000 * 60 * 60 * 24));
      return res.status(400).json({
        message: `User already has an active payment. Please wait ${diff} day(s) until expiry.`
      });
    }

    // Create new payment with expiry
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30); // set 30 days expiry
    const payment = new Payment({ userId, amount, method, month, year, expiresAt });
    const savedPayment = await payment.save();

    res.status(201).json(savedPayment);
  } catch (err) {
    console.error("Payment creation error:", err.message);
    res.status(400).json({ message: err.message });
  }
};


// Update payment
export const updatePayment = async (req, res) => {
  try {
    const updatedPayment = await Payment.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );
    res.json(updatedPayment);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// Delete payment
export const deletePayment = async (req, res) => {
  try {
    await Payment.findByIdAndDelete(req.params.id);
    res.json({ message: "Payment deleted successfully" });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// Auto-create monthly payments
export const createMonthlyPayments = async () => {
  const users = await User.find();
  const today = new Date();
  const month = today.getMonth() + 1;
  const year = today.getFullYear();

  const payments = users.map((user) => ({
    userId: user._id,
    amount: 1000,
    month,
    year,
    method: "manual",
  }));

  await Payment.insertMany(payments);
  console.log("Monthly payments created for all users");
};

export const getPaymentSummary = async (req, res) => {
  try {
    // ---- TOTAL PAID ----
    const totalPaidResult = await Payment.aggregate([
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]);
    const totalPaid = totalPaidResult.length ? totalPaidResult[0].total : 0;

    // ---- LAST MONTH ----
    const lastMonth = new Date();
    lastMonth.setMonth(lastMonth.getMonth() - 1);

    const lastMonthPaidResult = await Payment.aggregate([
      {
        $match: {
          month: lastMonth.getMonth() + 1,
          year: lastMonth.getFullYear(),
        },
      },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]);
    const lastMonthPaid = lastMonthPaidResult.length
      ? lastMonthPaidResult[0].total
      : 0;

    const percentageIncreaseFromLastMonth = lastMonthPaid
      ? ((totalPaid - lastMonthPaid) / lastMonthPaid) * 100
      : 0;

    // ---- COUNTS ----
    const paidPaymentsCount = await Payment.countDocuments({ status: "paid" });
    const expiredPaymentsCount = await Payment.countDocuments({
      status: "expired",
    });
    const pendingPaymentsCount = await Payment.countDocuments({
      status: "pending",
    });
    const totalTransactionsCount = await Payment.countDocuments();

    // ---- THIS MONTH ----
    const now = new Date();
    const thisMonth = now.getMonth() + 1;
    const thisYear = now.getFullYear();

    const thisMonthPayments = await Payment.aggregate([
      { $match: { month: thisMonth, year: thisYear } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]);
    const thisMonthPaid = thisMonthPayments.length
      ? thisMonthPayments[0].total
      : 0;

    const thisMonthTransactionsCount = await Payment.countDocuments({
      month: thisMonth,
      year: thisYear,
    });

    // ---- USERS ----
    const totalUsers = await User.countDocuments();

    // ---- RESPONSE ----
    res.json({
      totalPaid: {
        amount: totalPaid,
        percentageIncreaseFromLastMonth:
          percentageIncreaseFromLastMonth.toFixed(2),
      },
      thisMonth: {
        month: thisMonth,
        year: thisYear,
        totalPaid: thisMonthPaid,
        transactions: thisMonthTransactionsCount,
        pendingPayments: pendingPaymentsCount,
      },
      paidPayments: { count: paidPaymentsCount },
      expiredPayments: { count: expiredPaymentsCount },
      totalTransactions: { count: totalTransactionsCount },
      totalUsers: { count: totalUsers },
    });
  } catch (err) {
    console.error("Error in getPaymentSummary:", err);
    res.status(500).json({ message: err.message });
  }
};


export const expireOldPayments = () => {
  cron.schedule("0 0 * * *", async () => {
    // runs every night at 12 AM
    const now = new Date();
    await Payment.updateMany(
      { status: "paid", expiresAt: { $lte: now } },
      { status: "expired" }
    );
    console.log("✅ Expired old payments checked and updated");
  });
};