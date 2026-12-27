// src/controllers/queue.controller.js

export function createQueueController(queueService) {
  return {
    async getBoard(_req, res) {
      const snapshot = await queueService.getQueueBoard();
      res.status(200).json({ data: snapshot });
    },
  };
}
