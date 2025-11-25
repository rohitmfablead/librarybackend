// routes/orderRoutes.js
import express from 'express';
import { 
  buyNow, 
  checkout, 
  getOrders, 
  getOrderById, 
  updatePaymentStatus, 
  updateOrderStatus,
  getOrdersByUserId
} from '../controllers/orderController.js';
import { authMiddleware, adminOnly } from '../middleware/authMiddleware.js';

const orderRouter = express.Router();

orderRouter.post('/buy-now', authMiddleware, buyNow);
orderRouter.post('/checkout', authMiddleware, checkout);
orderRouter.get('/', authMiddleware, getOrders);
orderRouter.get('/:id', authMiddleware, getOrderById);
orderRouter.put('/:id/payment', authMiddleware, updatePaymentStatus);
orderRouter.put('/:id/status', authMiddleware, adminOnly, updateOrderStatus);
orderRouter.get('/user/:userId', authMiddleware, getOrdersByUserId);

export default orderRouter;