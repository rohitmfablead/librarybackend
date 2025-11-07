import Booking from "../models/Booking.js";
import Payment from "../models/Payment.js";
import { createNotification } from "./createNotification.js";

export const checkExpired = async () => {
  const now = new Date();

  const expiredBookings = await Booking.find({ expiresAt: { $lte: now }, status: { $ne: "cancelled" } });
  for (const booking of expiredBookings) {
    booking.status = "cancelled";
    await booking.save();
    await createNotification({
      title: "Booking Expired",
      message: `Booking for seat ${booking.seat} has expired.`,
      type: "booking",
      user: booking.user
    });
  }

  const expiredPayments = await Payment.find({ expiresAt: { $lte: now }, status: { $ne: "expired" } });
  for (const payment of expiredPayments) {
    payment.status = "expired";
    await payment.save();
    await createNotification({
      title: "Payment Expired",
      message: `Payment by user ${payment.userId} has expired.`,
      type: "payment",
      user: payment.userId
    });
  }
};
