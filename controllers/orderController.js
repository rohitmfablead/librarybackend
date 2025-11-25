import Cart from '../models/Cart.js';
import Order from '../models/Order.js';
import Book from '../models/Book.js';
import Payment from '../models/Payment.js';
import Notification from '../models/Notification.js';
// import paymentService from '../services/paymentService.js';

// POST /api/orders/buy-now
export const buyNow = async (req, res) => {
  try {
    const userId = req.user.id;
    const { bookId, quantity = 1, shippingAddress = {}, paymentMethod = 'cod' } = req.body;
    if (!bookId) return res.status(400).json({ success: false, message: 'bookId is required' });

    const book = await Book.findById(bookId);
    if (!book) return res.status(404).json({ success: false, message: 'Book not found' });

    const unitPrice = book.price || 0;
    const items = [{ book: book._id, title: book.title, quantity: Number(quantity), unitPrice }];
    const totalAmount = unitPrice * Number(quantity);

    const order = new Order({ user: userId, items, totalAmount, shippingAddress, paymentStatus: 'pending', orderStatus: 'created' });
    await order.save();

    // Create payment record
    const payment = new Payment({
      userId,
      amount: totalAmount,
      method: paymentMethod,
      status: paymentMethod === 'cod' ? 'pending' : 'pending',
      orderId: order._id
    });
    await payment.save();

    // Update order with payment ID
    order.paymentId = payment._id;
    await order.save();

    await Notification.create({ 
      title: 'Order Created', 
      message: `Order for "${book.title}" has been created.`, 
      type: 'order', 
      user: userId,
      relatedId: order._id
    });

    res.status(201).json({ success: true, message: 'Order created', order, payment });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/orders/checkout
export const checkout = async (req, res) => {
  try {
    const userId = req.user.id;
    const { shippingAddress = {}, paymentMethod = 'cod' } = req.body;

    const cart = await Cart.findOne({ user: userId }).populate('items.book');
    if (!cart || cart.items.length === 0) return res.status(400).json({ success: false, message: 'Cart is empty' });

    const items = cart.items.map((it) => ({ 
      book: it.book._id ? it.book._id : it.book, 
      title: it.book.title || it.book.toString(), 
      quantity: it.quantity, 
      unitPrice: it.priceAtAdded && it.priceAtAdded > 0 ? it.priceAtAdded : (it.book.price || 0) 
    }));

    const totalAmount = items.reduce((s, it) => s + it.unitPrice * it.quantity, 0);

    const order = new Order({ 
      user: userId, 
      items, 
      totalAmount, 
      shippingAddress, 
      paymentStatus: 'pending', 
      orderStatus: 'created' 
    });
    await order.save();

    // Create payment record
    const payment = new Payment({
      userId,
      amount: totalAmount,
      method: paymentMethod,
      status: paymentMethod === 'cod' ? 'pending' : 'pending',
      orderId: order._id
    });
    await payment.save();

    // Update order with payment ID
    order.paymentId = payment._id;
    await order.save();

    // Clear cart
    cart.items = [];
    await cart.save();

    await Notification.create({ 
      title: 'Order Placed', 
      message: `Your order of amount ${totalAmount} has been placed.`, 
      type: 'order', 
      user: userId,
      relatedId: order._id
    });

    res.status(201).json({ success: true, message: 'Checkout successful', order, payment });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/orders
export const getOrders = async (req, res) => {
  try {
    const userId = req.user.id;
    const isAdmin = req.user.role === 'admin';

    let orders;
    if (isAdmin) {
      orders = await Order.find().populate('items.book user', 'title coverImage name email');
    } else {
      orders = await Order.find({ user: userId }).populate('items.book', 'title coverImage');
    }

    res.status(200).json({ success: true, orders });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/orders/:id
export const getOrderById = async (req, res) => {
  try {
    const userId = req.user.id;
    const isAdmin = req.user.role === 'admin';
    const { id } = req.params;

    let order;
    if (isAdmin) {
      order = await Order.findById(id).populate('items.book user', 'title coverImage name email');
    } else {
      order = await Order.findOne({ _id: id, user: userId }).populate('items.book', 'title coverImage');
    }

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    res.status(200).json({ success: true, order });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PUT /api/orders/:id/payment
export const updatePaymentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body; // paid, failed
    const userId = req.user.id;
    const isAdmin = req.user.role === 'admin';

    const order = await Order.findById(id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    // Only admin or order owner can update
    if (!isAdmin && order.user.toString() !== userId) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    // Update payment status
    order.paymentStatus = status;
    await order.save();

    // Update related payment record
    if (order.paymentId) {
      const payment = await Payment.findById(order.paymentId);
      if (payment) {
        payment.status = status;
        await payment.save();
      }
    }

    // Create notification
    await Notification.create({ 
      title: 'Payment Status Updated', 
      message: `Payment for order ${order._id} has been marked as ${status}.`, 
      type: 'payment', 
      user: order.user,
      relatedId: order._id
    });

    res.status(200).json({ success: true, message: 'Payment status updated', order });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PUT /api/orders/:id/status
export const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body; // created, processing, shipped, delivered, cancelled
    const userId = req.user.id;
    const isAdmin = req.user.role === 'admin';

    const order = await Order.findById(id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    // Only admin can update order status
    if (!isAdmin) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    // Update order status
    order.orderStatus = status;
    await order.save();

    // Create notification
    await Notification.create({ 
      title: 'Order Status Updated', 
      message: `Your order ${order._id} status has been updated to ${status}.`, 
      type: 'order', 
      user: order.user,
      relatedId: order._id
    });

    res.status(200).json({ success: true, message: 'Order status updated', order });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/orders/user/:userId
export const getOrdersByUserId = async (req, res) => {
  try {
    const { userId } = req.params;
    const isAdmin = req.user.role === 'admin';

    // Only admin can view other users' orders
    if (!isAdmin && req.user.id !== userId) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const orders = await Order.find({ user: userId }).populate('items.book', 'title coverImage');

    res.status(200).json({ success: true, orders });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};