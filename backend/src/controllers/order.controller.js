// src/controllers/order.controller.js

export function createOrderController(orderService) {
  return {
    async list(req, res) {
      const status = typeof req.query.status === 'string' && req.query.status ? req.query.status : undefined;
      const orders = await orderService.listOrders({ status, user: req.user });
      res.status(200).json({ data: orders });
    },

    async getById(req, res) {
      const order = await orderService.getOrder(req.params.orderId, req.user);
      res.status(200).json({ data: order });
    },

    async create(req, res) {
      const idempotencyKey = req.get('Idempotency-Key') || null;
      const { order, replayed } = await orderService.createOrder(req.body, {
        idempotencyKey,
        user: req.user,
      });
      res.setHeader('Location', `/api/orders/${order.id}`);
      if (replayed) {
        res.setHeader('Idempotency-Replayed', 'true');
        res.status(200).json({ data: order });
        return;
      }
      res.status(201).json({ data: order });
    },

    async updateStatus(req, res) {
      const order = await orderService.updateOrderStatus(req.params.orderId, req.body, req.user);
      res.status(200).json({ data: order });
    },

    async remove(req, res) {
      await orderService.deleteOrder(req.params.orderId, req.user);
      res.status(204).end();
    },
  };
}
