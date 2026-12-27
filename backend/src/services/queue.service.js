// src/services/queue.service.js
// DTI 201 Ch. 3 & Ch. 4: Public queue board summary (no private user emails exposed).

import { describeQueue } from '../utils/validators.js';

export function createQueueService(repo) {
  return {
    async getQueueBoard() {
      const activeOrders = await repo.getQueueSnapshot();
      const mapPublicTicket = (o) => ({
        orderId: o.id,
        ticketNumber: o.ticketNumber,
        orderCode: o.orderCode,
        customerName: o.customerName,
        drinkName: o.drinkName,
        drinkNameTh: o.drinkNameTh,
        quantity: o.quantity,
        sweetness: o.sweetness,
        status: o.status,
        createdAt: o.createdAt,
      });

      const queued = activeOrders.filter((o) => o.status === 'queued').map(mapPublicTicket);
      const preparing = activeOrders.filter((o) => o.status === 'preparing').map(mapPublicTicket);
      const ready = activeOrders.filter((o) => o.status === 'ready').map(mapPublicTicket);

      const waitingCount = queued.length + preparing.length;
      return {
        summary: {
          waitingCount,
          queuedCount: queued.length,
          preparingCount: preparing.length,
          readyCount: ready.length,
          estimatedWaitMinutes: waitingCount * 3,
          message: describeQueue(waitingCount),
        },
        queued,
        preparing,
        ready,
        updatedAt: new Date().toISOString(),
      };
    },
  };
}
