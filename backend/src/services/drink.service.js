// src/services/drink.service.js
// DTI 201 Ch. 8: Business logic for menu catalog CRUD.

import { ConflictError, NotFoundError } from '../utils/errors.js';
import { parseDrinkInput, parseIdParam, parsePagination } from '../utils/validators.js';

export function createDrinkService(repo) {
  return {
    async listDrinks(query = {}) {
      const { page, limit, sortBy, sortDir } = parsePagination(query);
      const category = typeof query.category === 'string' && query.category ? query.category : undefined;
      const q = typeof query.q === 'string' && query.q.trim() ? query.q.trim() : undefined;
      const availableOnly = String(query.available || '').toLowerCase() === 'true';

      const result = await repo.listDrinks({ category, q, availableOnly, page, limit, sortBy, sortDir });
      return {
        data: result.items,
        meta: {
          page: result.page,
          limit: result.limit,
          total: result.total,
          totalPages: Math.max(1, Math.ceil(result.total / result.limit)),
        },
      };
    },

    async getDrink(rawId) {
      const id = parseIdParam(rawId, 'id');
      const drink = await repo.findDrinkById(id);
      if (!drink) {
        throw new NotFoundError('ไม่พบเมนูเครื่องดื่มนี้');
      }
      return drink;
    },

    async createDrink(body) {
      const input = parseDrinkInput(body, { partial: false });
      const existing = await repo.findDrinkBySku(input.sku);
      if (existing) {
        throw new ConflictError(`รหัสสินค้า ${input.sku} มีอยู่ในระบบแล้ว`);
      }
      return repo.createDrink(input);
    },

    async updateDrink(rawId, body) {
      const id = parseIdParam(rawId, 'id');
      const patch = parseDrinkInput(body, { partial: true });
      if (patch.sku) {
        const existing = await repo.findDrinkBySku(patch.sku);
        if (existing && existing.id !== id) {
          throw new ConflictError(`รหัสสินค้า ${patch.sku} ถูกใช้งานโดยเมนูอื่นแล้ว`);
        }
      }
      const updated = await repo.updateDrink(id, patch);
      if (!updated) {
        throw new NotFoundError('ไม่พบเมนูเครื่องดื่มที่ต้องการแก้ไข');
      }
      return updated;
    },

    async deleteDrink(rawId) {
      const id = parseIdParam(rawId, 'id');
      try {
        const deleted = await repo.deleteDrink(id);
        if (!deleted) {
          throw new NotFoundError('ไม่พบเมนูเครื่องดื่มที่ต้องการลบ');
        }
      } catch (err) {
        if (err && err.code === '23503') {
          throw new ConflictError('ไม่สามารถลบเมนูนี้ได้ เนื่องจากยังมีออเดอร์ที่ใช้งานอยู่');
        }
        throw err;
      }
    },
  };
}
