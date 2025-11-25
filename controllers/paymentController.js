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

// POST /api/payments/process - Process payment for an order
export const processPayment = async (req, res) => {
  try {
    const { orderId, paymentMethod = 'cod' } = req.body;
    const userId = req.user.id;
    
    // Find the order
    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    
    // Check if user is authorized to process payment for this order
    if (order.user.toString() !== userId) {
      return res.status(403).json({ success: false, message: 'Not authorized to process payment for this order' });
    }
    
    // Check if order already has a payment
    if (order.paymentId) {
      const existingPayment = await Payment.findById(order.paymentId);
      if (existingPayment && existingPayment.status === 'paid') {
        return res.status(400).json({ success: false, message: 'Payment already processed for this order' });
      }
    }
    
    let payment;
    
    // If order already has a payment record, update it
    if (order.paymentId) {
      payment = await Payment.findById(order.paymentId);
      payment.method = paymentMethod;
      payment.status = paymentMethod === 'cod' ? 'pending' : 'pending';
    } else {
      // Create new payment record
      payment = new Payment({
        userId,
        orderId,
        amount: order.totalAmount,
        method: paymentMethod,
        status: paymentMethod === 'cod' ? 'pending' : 'pending'
      });
      await payment.save();
      
      // Update order with payment ID
      order.paymentId = payment._id;
    }
    
    // Update payment status based on method
    if (paymentMethod === 'online') {
      // Simulate online payment processing
      // In a real application, you would integrate with a payment gateway here
      payment.status = 'paid';
      order.paymentStatus = 'paid';
      
      // Create notification for successful payment
      await Notification.create({ 
        title: 'Payment Successful', 
        message: `Payment of ${order.totalAmount} processed successfully for order ${order._id}.`, 
        type: 'payment', 
        user: userId,
        relatedId: order._id
      });
    } else if (paymentMethod === 'cod') {
      payment.status = 'pending';
      order.paymentStatus = 'pending';
      
      // Create notification for COD order
      await Notification.create({ 
        title: 'Cash on Delivery', 
        message: `Order ${order._id} will be paid via Cash on Delivery.`, 
        type: 'payment', 
        user: userId,
        relatedId: order._id
      });
    }
    
    await payment.save();
    await order.save();
    
    res.status(200).json({ 
      success: true, 
      message: 'Payment processed successfully', 
      payment,
      order 
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PUT /api/payments/:id/status - Update payment status (admin only)
export const updatePaymentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body; // paid, failed, pending
    const isAdmin = req.user.role === 'admin';
    
    if (!isAdmin) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    
    const payment = await Payment.findById(id);
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment not found' });
    }
    
    // Update payment status
    payment.status = status;
    await payment.save();
    
    // Update related order if exists
    if (payment.orderId) {
      const order = await Order.findById(payment.orderId);
      if (order) {
        order.paymentStatus = status;
        await order.save();
        
        // Create notification
        await Notification.create({ 
          title: 'Payment Status Updated', 
          message: `Payment status for order ${order._id} has been updated to ${status}.`, 
          type: 'payment', 
          user: order.user,
          relatedId: order._id
        });
      }
    }
    
    res.status(200).json({ success: true, message: 'Payment status updated', payment });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};