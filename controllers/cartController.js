import Cart from "../models/Cart.js";
import Book from "../models/Book.js";
import Notification from "../models/Notification.js";

// Helper: ensure cart exists for user
async function findOrCreateCart(userId) {
  let cart = await Cart.findOne({ user: userId });
  if (!cart) {
    cart = new Cart({ user: userId, items: [] });
    await cart.save();
  }
  return cart;
}

// POST /api/cart/add
// body: { bookId, quantity }
export const addToCart = async (req, res) => {
  try {
    const userId = req.user.id;
    const { bookId, quantity = 1 } = req.body;
    if (!bookId)
      return res
        .status(400)
        .json({ success: false, message: "bookId is required" });

    const book = await Book.findById(bookId);
    if (!book)
      return res
        .status(404)
        .json({ success: false, message: "Book not found" });

    const cart = await findOrCreateCart(userId);

    const itemIndex = cart.items.findIndex(
      (it) => it.book.toString() === bookId.toString()
    );
    if (itemIndex > -1) {
      cart.items[itemIndex].quantity = Math.max(
        1,
        cart.items[itemIndex].quantity + Number(quantity)
      );
    } else {
      cart.items.push({
        book: bookId,
        quantity: Number(quantity),
        priceAtAdded: book.price || 0,
      });
    }

    cart.updatedAt = Date.now();
    await cart.save();

    await Notification.create({
      title: "Added to Cart",
      message: `Book "${book.title}" added to cart.`,
      type: "cart",
      user: userId,
    });

    res
      .status(200)
      .json({ success: true, message: "Item added to cart", cart });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/cart/remove
// body: { bookId, removeAll }
export const removeFromCart = async (req, res) => {
  try {
    const userId = req.user.id;
    const { bookId, removeAll = false } = req.body;
    if (!bookId)
      return res
        .status(400)
        .json({ success: false, message: "bookId is required" });

    const cart = await Cart.findOne({ user: userId });
    if (!cart)
      return res
        .status(404)
        .json({ success: false, message: "Cart not found" });

    const itemIndex = cart.items.findIndex(
      (it) => it.book.toString() === bookId.toString()
    );
    if (itemIndex === -1)
      return res
        .status(404)
        .json({ success: false, message: "Book not in cart" });

    if (removeAll || cart.items[itemIndex].quantity <= 1) {
      cart.items.splice(itemIndex, 1);
    } else {
      cart.items[itemIndex].quantity = Math.max(
        1,
        cart.items[itemIndex].quantity - 1
      );
    }

    cart.updatedAt = Date.now();
    await cart.save();

    await Notification.create({
      title: "Removed from Cart",
      message: `Book removed from cart.`,
      type: "cart",
      user: userId,
    });

    res
      .status(200)
      .json({ success: true, message: "Item removed from cart", cart });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/cart
export const getCart = async (req, res) => {
  try {
    const userId = req.user.id;
    const cart = await Cart.findOne({ user: userId }).populate(
      "items.book",
      "title author coverImage price"
    );
    if (!cart)
      return res
        .status(200)
        .json({ success: true, message: "Cart is empty", cart: { items: [] } });

    const total = await cart.getTotal();
    res.status(200).json({ success: true, cart, total });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
