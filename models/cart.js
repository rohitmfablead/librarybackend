import mongoose from 'mongoose';
import Book from './Book.js';

const cartItemSchema = new mongoose.Schema({
  book: { type: mongoose.Schema.Types.ObjectId, ref: 'Book', required: true },
  quantity: { type: Number, default: 1, min: 1 },
  priceAtAdded: { type: Number, default: 0 },
});

const cartSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  items: [cartItemSchema],
  updatedAt: { type: Date, default: Date.now },
});

cartSchema.methods.getTotal = async function () {
  let total = 0;
  for (const it of this.items) {
    if (it.priceAtAdded && it.priceAtAdded > 0) {
      total += it.priceAtAdded * it.quantity;
    } else {
      const b = await Book.findById(it.book).lean();
      const price = b && b.price ? b.price : 0;
      total += price * it.quantity;
    }
  }
  return total;
};

const Cart = mongoose.model('Cart', cartSchema);
export default Cart;
