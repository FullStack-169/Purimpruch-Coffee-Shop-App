// src/routes/queue.routes.js
import { Router } from 'express';

export function createQueueRoutes(queueController) {
  const router = Router();
  router.get('/', queueController.getBoard);
  return router;
}
