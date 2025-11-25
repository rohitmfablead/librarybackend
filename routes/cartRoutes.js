// routes/cartRoutes.js
import express from 'express';
import { addToCart, removeFromCart, getCart, updateCartItem } from '../controllers/cartController.js';
import { authMiddleware } from '../middleware/authMiddleware.js';

const cartRouter = express.Router();

cartRouter.post('/add', authMiddleware, addToCart);
cartRouter.post('/remove', authMiddleware, removeFromCart);
cartRouter.put('/:itemId', authMiddleware, updateCartItem); // Add this line
cartRouter.get('/', authMiddleware, getCart);

export default cartRouter;


