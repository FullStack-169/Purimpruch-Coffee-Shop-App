// src/routes/auth.routes.js
import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.js';

export function createAuthRoutes(authController) {
  const router = Router();
  router.post('/register', authController.register);
  router.post('/login', authController.login);
  router.post('/logout', authController.logout);
  router.get('/me', requireAuth, authController.me);
  return router;
}
