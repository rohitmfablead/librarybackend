// routes/orderRoutes.js
import express from 'express';
import { buyNow, checkout, getOrders } from '../controllers/orderController.js';
import { authMiddleware } from '../middleware/authMiddleware.js';

const orderRouter = express.Router();

orderRouter.post('/buy-now', authMiddleware, buyNow);
orderRouter.post('/checkout', authMiddleware, checkout);
orderRouter.get('/', authMiddleware, getOrders);

export default orderRouter;
