// src/routes/drink.routes.js
import { Router } from 'express';
import { requireRoles } from '../middlewares/auth.js';

export function createDrinkRoutes(drinkController) {
  const router = Router();
  router.get('/', drinkController.list);
  router.get('/:id', drinkController.getById);
  router.post('/', requireRoles('barista', 'admin'), drinkController.create);
  router.patch('/:id', requireRoles('barista', 'admin'), drinkController.update);
  router.delete('/:id', requireRoles('admin'), drinkController.remove);
  return router;
}
