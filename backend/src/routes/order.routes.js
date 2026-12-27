// src/routes/order.routes.js
import { Router } from 'express';

export function createOrderRoutes(orderController) {
  const router = Router();
  router.get('/', orderController.list);
  router.get('/:orderId', orderController.getById);
  router.post('/', orderController.create);
  router.patch('/:orderId', orderController.updateStatus);
  router.delete('/:orderId', orderController.remove);
  return router;
}
