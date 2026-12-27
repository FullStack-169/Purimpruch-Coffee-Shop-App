// src/services/order.service.js
// DTI 201 Ch. 4, 8, 9, 10: Idempotency, transactional creation, state machine, and BOLA protection.

import { ConflictError, ForbiddenError, NotFoundError } from '../utils/errors.js';
import {
  VALID_STATUS_TRANSITIONS,
  calculateDiscountedPrice,
  parseIdParam,
  parseOrderInput,
  parseStatusPatch,
} from '../utils/validators.js';

const isStaff = (user) => user && (user.role === 'barista' || user.role === 'admin');

export function createOrderService(repo) {
  return {
    async listOrders({ status, user }) {
      if (isStaff(user)) {
        return repo.listOrders({ status });
      }
      // Customers can only list their own orders (prevents BOLA)
      if (user) {
        return repo.listOrders({ status, userId: user.id });
      }
      return [];
    },

    async getOrder(rawOrderId, user) {
      const id = parseIdParam(rawOrderId, 'orderId');
      const order = await repo.findOrderById(id);
      if (!order) {
        throw new NotFoundError('ไม่พบออเดอร์ที่ระบุ');
      }
      // BOLA check: if order belongs to a user, only owner or staff may inspect it
      if (order.userId !== null && (!user || (order.userId !== user.id && !isStaff(user)))) {
        throw new ForbiddenError('คุณไม่มีสิทธิ์ดูรายละเอียดออเดอร์ของผู้อื่น');
      }
      return order;
    },

    async createOrder(body, { idempotencyKey = null, user = null } = {}) {
      const cleanKey = typeof idempotencyKey === 'string' && idempotencyKey.trim()
        ? idempotencyKey.trim().slice(0, 128)
        : null;

      // Return existing order on duplicate Idempotency-Key (prevents double charge / double cup)
      if (cleanKey) {
        const existing = await repo.findOrderByIdempotencyKey(cleanKey);
        if (existing) {
          return { order: existing, replayed: true };
        }
      }

      const input = parseOrderInput(body);
      const drink = await repo.findDrinkById(input.drinkId);
      if (!drink) {
        throw new NotFoundError('ไม่พบเครื่องดื่มที่เลือก');
      }
      if (!drink.available) {
        throw new ConflictError(`เมนู "${drink.nameTh}" หมดชั่วคราว ไม่สามารถสั่งได้`);
      }

      const discountPercent = 0;
      const unitPrice = calculateDiscountedPrice(drink.price, discountPercent);
      const totalPrice = unitPrice * input.quantity;

      const order = await repo.createOrderTransactional({
        userId: user ? user.id : null,
        drinkId: drink.id,
        drinkName: drink.name,
        drinkNameTh: drink.nameTh,
        customerName: input.customerName,
        sweetness: input.sweetness,
        quantity: input.quantity,
        unitPrice,
        discountPercent,
        totalPrice,
        note: input.note,
        idempotencyKey: cleanKey,
      });

      return { order, replayed: false };
    },

    async updateOrderStatus(rawOrderId, body, user) {
      const id = parseIdParam(rawOrderId, 'orderId');
      const { status: nextStatus } = parseStatusPatch(body);
      const current = await repo.findOrderById(id);
      if (!current) {
        throw new NotFoundError('ไม่พบออเดอร์ที่ต้องการอัปเดต');
      }

      // Authorization matrix (BOLA + RBAC)
      if (nextStatus === 'cancelled') {
        const ownerMatch = user && current.userId !== null && current.userId === user.id;
        if (!ownerMatch && !isStaff(user)) {
          throw new ForbiddenError('เฉพาะเจ้าของออเดอร์หรือพนักงานเท่านั้นที่ยกเลิกได้');
        }
      } else if (!isStaff(user)) {
        throw new ForbiddenError('เฉพาะบาริสต้าหรือผู้ดูแลระบบเท่านั้นที่เปลี่ยนสถานะคิวได้');
      }

      const allowedNext = VALID_STATUS_TRANSITIONS[current.status] || [];
      if (!allowedNext.includes(nextStatus)) {
        throw new ConflictError(
          `ไม่สามารถเปลี่ยนสถานะจาก "${current.status}" เป็น "${nextStatus}" ได้`
        );
      }

      return repo.updateOrderStatus(id, nextStatus, user ? user.id : null);
    },

    async deleteOrder(rawOrderId, user) {
      const id = parseIdParam(rawOrderId, 'orderId');
      const current = await repo.findOrderById(id);
      if (!current) {
        throw new NotFoundError('ไม่พบออเดอร์ที่ต้องการลบ');
      }
      const ownerMatch = user && current.userId !== null && current.userId === user.id;
      if (!ownerMatch && !isStaff(user)) {
        throw new ForbiddenError('คุณไม่มีสิทธิ์ลบออเดอร์นี้');
      }
      if (current.status === 'preparing' || current.status === 'ready') {
        throw new ConflictError('ไม่สามารถลบออเดอร์ที่กำลังชงหรือพร้อมรับได้');
      }
      await repo.deleteOrder(id);
    },
  };
}
