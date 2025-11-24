import Cart from '../models/Cart.js';
import Order from '../models/Order.js';
import Book from '../models/Book.js';
import Notification from '../models/Notification.js';
// import paymentService from '../services/paymentService.js';

// POST /api/orders/buy-now
export const buyNow = async (req, res) => {
  try {
    const userId = req.user.id;
    const { bookId, quantity = 1, shippingAddress = {}, paymentInfo = {} } = req.body;
    if (!bookId) return res.status(400).json({ success: false, message: 'bookId is required' });

    const book = await Book.findById(bookId);
    if (!book) return res.status(404).json({ success: false, message: 'Book not found' });

    const unitPrice = book.price || 0;
    const items = [{ book: book._id, title: book.title, quantity: Number(quantity), unitPrice }];
    const totalAmount = unitPrice * Number(quantity);

    const order = new Order({ user: userId, items, totalAmount, shippingAddress, paymentStatus: 'pending', orderStatus: 'created' });
    await order.save();

    // Optional: charge payment
    // const paymentResult = await paymentService.charge(paymentInfo, totalAmount);
    // if (paymentResult.success) { order.paymentStatus = 'paid'; await order.save(); }

    await Notification.create({ title: 'Order Created', message: `Order for "${book.title}" has been created.`, type: 'order', user: userId });

    res.status(201).json({ success: true, message: 'Order created', order });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/orders/checkout
export const checkout = async (req, res) => {
  try {
    const userId = req.user.id;
    const { shippingAddress = {}, paymentInfo = {} } = req.body;

    const cart = await Cart.findOne({ user: userId }).populate('items.book');
    if (!cart || cart.items.length === 0) return res.status(400).json({ success: false, message: 'Cart is empty' });

    const items = cart.items.map((it) => ({ book: it.book._id ? it.book._id : it.book, title: it.book.title || it.book.toString(), quantity: it.quantity, unitPrice: it.priceAtAdded && it.priceAtAdded > 0 ? it.priceAtAdded : (it.book.price || 0) }));

    const totalAmount = items.reduce((s, it) => s + it.unitPrice * it.quantity, 0);

    const order = new Order({ user: userId, items, totalAmount, shippingAddress, paymentStatus: 'pending', orderStatus: 'created' });
    await order.save();

    // clear cart
    cart.items = [];
    await cart.save();

    await Notification.create({ title: 'Order Placed', message: `Your order of amount ${totalAmount} has been placed.`, type: 'order', user: userId });

    res.status(201).json({ success: true, message: 'Checkout successful', order });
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