// src/app.js
// DTI 201 Ch. 8: createApp() factory separated from server.js so tests can mount cleanly.

import cors from 'cors';
import express from 'express';

import { createAuthController } from './controllers/auth.controller.js';
import { createDrinkController } from './controllers/drink.controller.js';
import { createOrderController } from './controllers/order.controller.js';
import { createQueueController } from './controllers/queue.controller.js';
import { attachUser } from './middlewares/auth.js';
import { globalErrorHandler, notFoundHandler } from './middlewares/errorHandler.js';
import { requestContext } from './middlewares/requestContext.js';
import { requestLogger } from './middlewares/requestLogger.js';
import { createAuthRoutes } from './routes/auth.routes.js';
import { createDrinkRoutes } from './routes/drink.routes.js';
import { createOrderRoutes } from './routes/order.routes.js';
import { createQueueRoutes } from './routes/queue.routes.js';
import { createAuthService } from './services/auth.service.js';
import { createDrinkService } from './services/drink.service.js';
import { createOrderService } from './services/order.service.js';
import { createQueueService } from './services/queue.service.js';

export function createApp({ repo, config }) {
  const app = express();
  app.disable('x-powered-by');

  // 1. Request correlation ID & timing
  app.use(requestContext);

  // 2. Structured JSON logger (no secrets, cookies, or bodies)
  app.use(requestLogger);

  // 3. Explicit CORS allowlist (never "*" when credentials are true)
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (config.allowedOrigins.includes(origin)) return callback(null, true);
        return callback(null, false);
      },
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Idempotency-Key', 'X-Request-Id'],
    })
  );

  // 4. Body parser with explicit payload size limit
  app.use(express.json({ limit: '100kb' }));

  // Compose services & controllers
  const authService = createAuthService(repo, config);
  const drinkService = createDrinkService(repo);
  const orderService = createOrderService(repo);
  const queueService = createQueueService(repo);

  // 5. Attach authenticated user from HttpOnly session cookie (if present)
  app.use(attachUser(authService, config.cookieName));

  // Health check endpoint (Ch. 4 & Docker HEALTHCHECK)
  app.get('/health', async (_req, res, next) => {
    try {
      const db = await repo.healthCheck();
      res.status(200).json({ status: 'ok', service: 'campus-coffee-queue-api', database: db.mode });
    } catch (err) {
      next(err);
    }
  });

  // Feature routes (plural nouns)
  app.use('/api/auth', createAuthRoutes(createAuthController(authService, config)));
  app.use('/api/drinks', createDrinkRoutes(createDrinkController(drinkService)));
  app.use('/api/orders', createOrderRoutes(createOrderController(orderService)));
  app.use('/api/queue', createQueueRoutes(createQueueController(queueService)));

  // 6. 404 & RFC 9457 global error handler
  app.use(notFoundHandler);
  app.use(globalErrorHandler);

  return app;
}
