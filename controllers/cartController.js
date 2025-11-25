import Cart from "../models/Cart.js";
import Book from "../models/Book.js";
import Notification from "../models/Notification.js";

// Helper
async function findOrCreateCart(userId) {
  let cart = await Cart.findOne({ user: userId });
  if (!cart) {
    cart = new Cart({ user: userId, items: [] });
    await cart.save();
  }
  return cart;
}

export const addToCart = async (req, res) => {
  try {
    const userId = req.user.id;
    const { bookId, quantity = 1 } = req.body;
    if (!bookId) return res.status(400).json({ success: false, message: "bookId is required" });

    const book = await Book.findById(bookId);
    if (!book) return res.status(404).json({ success: false, message: "Book not found" });

    const cart = await findOrCreateCart(userId);

    const itemIndex = cart.items.findIndex(it => it.book.toString() === bookId.toString());
    if (itemIndex > -1) {
      cart.items[itemIndex].quantity = Math.max(1, cart.items[itemIndex].quantity + Number(quantity));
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

    const populated = await cart.populate("items.book", "title author coverImage price");
    res.status(200).json({ success: true, message: "Item added to cart", cart: populated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const removeFromCart = async (req, res) => {
  try {
    const userId = req.user.id;
    const { bookId } = req.body;
    if (!bookId) return res.status(400).json({ success: false, message: "bookId is required" });

    const cart = await Cart.findOne({ user: userId });
    if (!cart) return res.status(404).json({ success: false, message: "Cart not found" });

    const itemIndex = cart.items.findIndex(it => it.book.toString() === bookId.toString());
    if (itemIndex === -1) return res.status(404).json({ success: false, message: "Book not in cart" });

    // Always remove the entire item from the cart
    cart.items.splice(itemIndex, 1);

    cart.updatedAt = Date.now();
    await cart.save();

    await Notification.create({
      title: "Removed from Cart",
      message: `Book removed from cart.`,
      type: "cart",
      user: userId,
    });

    const populated = await cart.populate("items.book", "title author coverImage price");
    res.status(200).json({ success: true, message: "Item removed from cart", cart: populated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getCart = async (req, res) => {
  try {
    const userId = req.user.id;
    const cart = await Cart.findOne({ user: userId }).populate("items.book", "title author coverImage price");
    if (!cart) return res.status(200).json({ success: true, message: "Cart is empty", cart: { items: [] }, total: 0 });

    const total = await cart.getTotal();
    res.status(200).json({ success: true, cart, total });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Add this new function
export const updateCartItem = async (req, res) => {
  try {
    const userId = req.user.id;
    const { itemId } = req.params;
    const { quantity, increment, decrement } = req.body;

    if (!itemId) return res.status(400).json({ success: false, message: "itemId is required" });
    
    // Validate that only one of quantity, increment, or decrement is provided
    const updateMethods = [quantity !== undefined, increment !== undefined, decrement !== undefined].filter(Boolean).length;
    if (updateMethods === 0) return res.status(400).json({ success: false, message: "Either quantity, increment, or decrement is required" });
    if (updateMethods > 1) return res.status(400).json({ success: false, message: "Only one of quantity, increment, or decrement should be provided" });

    const cart = await Cart.findOne({ user: userId });
    if (!cart) return res.status(404).json({ success: false, message: "Cart not found" });

    // Find item by either item ID or book ID
    const itemIndex = cart.items.findIndex(it => 
      it._id.toString() === itemId.toString() || 
      it.book.toString() === itemId.toString()
    );
    
    if (itemIndex === -1) return res.status(404).json({ success: false, message: "Item not found in cart" });

    // Update quantity based on the provided method
    if (quantity !== undefined) {
      cart.items[itemIndex].quantity = Math.max(1, Number(quantity));
    } else if (increment !== undefined) {
      cart.items[itemIndex].quantity = Math.max(1, cart.items[itemIndex].quantity + Number(increment));
    } else if (decrement !== undefined) {
      cart.items[itemIndex].quantity = Math.max(1, cart.items[itemIndex].quantity - Number(decrement));
    }

    cart.updatedAt = Date.now();
    await cart.save();

    await Notification.create({
      title: "Cart Updated",
      message: `Cart item quantity updated to ${cart.items[itemIndex].quantity}.`,
      type: "cart",
      user: userId,
    });

    const populated = await cart.populate("items.book", "title author coverImage price");
    res.status(200).json({ success: true, message: "Cart item updated", cart: populated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
