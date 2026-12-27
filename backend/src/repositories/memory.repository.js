// src/repositories/memory.repository.js
// Zero-dependency in-memory repository mirroring the PostgreSQL schema for local dev & unit tests.

import { hashPassword, hashSessionToken } from '../utils/security.js';
import { SORT_COLUMNS } from '../utils/validators.js';

const SEED_DRINKS = [
  { sku: 'COF-001', name: 'Espresso', nameTh: 'เอสเปรสโซ', category: 'coffee', price: 50, description: 'ช็อตกาแฟคั่วเข้ม หอมกรุ่น เข้มข้นเต็มรส', available: true },
  { sku: 'COF-002', name: 'Latte', nameTh: 'ลาเต้', category: 'coffee', price: 60, description: 'เอสเปรสโซผสานนมสดนุ่มละมุน ดื่มง่าย', available: true },
  { sku: 'COF-003', name: 'Mocha', nameTh: 'มอคค่า', category: 'coffee', price: 60, description: 'กาแฟเข้มข้นผสมช็อกโกแลตพรีเมียมและนมสด', available: true },
  { sku: 'COF-004', name: 'Americano', nameTh: 'อเมริกาโน่', category: 'coffee', price: 55, description: 'เอสเปรสโซเติมน้ำสะอาด สดชื่นไม่หวาน', available: true },
  { sku: 'COF-005', name: 'Cappuccino', nameTh: 'คาปูชิโน่', category: 'coffee', price: 60, description: 'กาแฟหอมเข้ม ท็อปด้วยฟองนุ่มละเอียด', available: true },
  { sku: 'COF-006', name: 'Caramel Macchiato', nameTh: 'คาราเมลมัคคิอาโต้', category: 'coffee', price: 65, description: 'นมสดวานิลลา ราดช็อตกาแฟและซอสคาราเมล', available: true },
  { sku: 'TEA-001', name: 'Matcha Latte', nameTh: 'มัทฉะลาเต้', category: 'tea', price: 65, description: 'มัทฉะแท้จากญี่ปุ่น ชงคู่กับนมสดหอมมัน', available: true },
  { sku: 'TEA-002', name: 'Thai Tea', nameTh: 'ชาไทย', category: 'tea', price: 50, description: 'ชาไทยเข้มข้นสูตรเฉพาะ หอมกลิ่นใบชา', available: true },
  { sku: 'COC-001', name: 'Iced Cocoa', nameTh: 'โกโก้เย็น', category: 'cocoa', price: 55, description: 'โกโก้เข้มข้นหวานมันกำลังดี เย็นชื่นใจ', available: false },
  { sku: 'TEA-003', name: 'Honey Lemon Tea', nameTh: 'ชามะนาวน้ำผึ้ง', category: 'tea', price: 55, description: 'ชาดำหอมกรุ่น ตัดรสเปรี้ยวหวานจากน้ำผึ้งมะนาว', available: true },
  { sku: 'BAK-001', name: 'Plain Croissant', nameTh: 'ครัวซองต์เนยสด', category: 'bakery', price: 65, description: 'อบใหม่กรอบนอกนุ่มใน หอมเนยฝรั่งเศส', available: true },
  { sku: 'BAK-002', name: 'Basque Burnt Cheesecake', nameTh: 'ชีสเค้กหน้าไหม้', category: 'bakery', price: 85, description: 'เนื้อเนียนนุ่มละลายในปาก หอมกลิ่นคาราเมลไหม้อ่อนๆ', available: true },
];

const clone = (obj) => (obj ? { ...obj } : null);

export async function createMemoryRepository({ seedDemoUsers = true } = {}) {
  let nextDrinkId = 1;
  let nextUserId = 1;
  let nextOrderId = 1;
  let orderSeq = 1001;

  const drinks = SEED_DRINKS.map((item) => {
    const now = new Date().toISOString();
    return { id: nextDrinkId++, ...item, createdAt: now, updatedAt: now };
  });

  const users = [];
  if (seedDemoUsers) {
    users.push({
      id: nextUserId++,
      email: 'barista@campuscoffee.local',
      displayName: 'บาริสต้า แคมปัส',
      passwordHash: await hashPassword('Barista1234!'),
      role: 'barista',
      createdAt: new Date().toISOString(),
    });
    users.push({
      id: nextUserId++,
      email: 'admin@campuscoffee.local',
      displayName: 'ผู้จัดการร้าน',
      passwordHash: await hashPassword('Admin1234!'),
      role: 'admin',
      createdAt: new Date().toISOString(),
    });
    users.push({
      id: nextUserId++,
      email: 'student@campuscoffee.local',
      displayName: 'นักศึกษาตัวอย่าง',
      passwordHash: await hashPassword('Student1234!'),
      role: 'customer',
      createdAt: new Date().toISOString(),
    });
  }

  const sessions = new Map(); // tokenHash -> { userId, expiresAt }
  const idempotencyIndex = new Map(); // idempotencyKey -> orderId
  const orders = [];
  const statusEvents = [];

  // Seed initial queue orders so the QueueBoard is lively immediately
  const sampleOrders = [
    { sku: 'TEA-001', customerName: 'กิตติ', sweetness: 25, quantity: 2, note: 'นมโอ๊ตถ้ามี', status: 'ready' },
    { sku: 'COF-006', customerName: 'พิมพ์ชนก', sweetness: 75, quantity: 1, note: '', status: 'preparing' },
    { sku: 'TEA-002', customerName: 'ธนกร', sweetness: 50, quantity: 1, note: 'หวานกำลังดี', status: 'queued' },
    { sku: 'COF-001', customerName: 'วราภรณ์', sweetness: 0, quantity: 1, note: 'ดับเบิลช็อต', status: 'queued' },
    { sku: 'BAK-001', customerName: 'ปิยะ', sweetness: 0, quantity: 2, note: 'อุ่นร้อน', status: 'queued' },
  ];

  for (const sample of sampleOrders) {
    const drink = drinks.find((d) => d.sku === sample.sku);
    if (!drink) continue;
    const id = nextOrderId++;
    const now = new Date().toISOString();
    const orderCode = `CCQ-${orderSeq++}`;
    orders.push({
      id,
      orderCode,
      ticketNumber: `A-${String(id).padStart(3, '0')}`,
      userId: seedDemoUsers ? 3 : null,
      drinkId: drink.id,
      drinkName: drink.name,
      drinkNameTh: drink.nameTh,
      customerName: sample.customerName,
      sweetness: sample.sweetness,
      quantity: sample.quantity,
      unitPrice: drink.price,
      discountPercent: 0,
      totalPrice: drink.price * sample.quantity,
      note: sample.note,
      status: sample.status,
      idempotencyKey: orderCode,
      createdAt: now,
      updatedAt: now,
    });
  }

  return {
    mode: 'memory',

    async healthCheck() {
      return { ok: true, mode: 'memory' };
    },

    // --- Drinks ---
    async listDrinks({ category, q, availableOnly, page = 1, limit = 20, sortBy = 'id', sortDir = 'asc' } = {}) {
      let result = [...drinks];
      if (category) {
        result = result.filter((d) => d.category === category);
      }
      if (availableOnly) {
        result = result.filter((d) => d.available);
      }
      if (q) {
        const needle = String(q).trim().toLowerCase();
        result = result.filter(
          (d) =>
            d.name.toLowerCase().includes(needle) ||
            d.nameTh.toLowerCase().includes(needle) ||
            d.sku.toLowerCase().includes(needle)
        );
      }

      const sortField = SORT_COLUMNS[sortBy] ? sortBy : 'id';
      const dir = sortDir === 'desc' ? -1 : 1;
      result.sort((a, b) => {
        if (a[sortField] < b[sortField]) return -1 * dir;
        if (a[sortField] > b[sortField]) return 1 * dir;
        return 0;
      });

      const total = result.length;
      const offset = (page - 1) * limit;
      return {
        items: result.slice(offset, offset + limit).map(clone),
        total,
        page,
        limit,
      };
    },

    async findDrinkById(id) {
      return clone(drinks.find((d) => d.id === id));
    },

    async findDrinkBySku(sku) {
      return clone(drinks.find((d) => d.sku === sku));
    },

    async createDrink(data) {
      const now = new Date().toISOString();
      const drink = {
        id: nextDrinkId++,
        sku: data.sku,
        name: data.name,
        nameTh: data.nameTh,
        category: data.category,
        price: data.price,
        description: data.description ?? '',
        available: data.available ?? true,
        createdAt: now,
        updatedAt: now,
      };
      drinks.push(drink);
      return clone(drink);
    },

    async updateDrink(id, patch) {
      const idx = drinks.findIndex((d) => d.id === id);
      if (idx === -1) return null;
      drinks[idx] = {
        ...drinks[idx],
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      return clone(drinks[idx]);
    },

    async deleteDrink(id) {
      const idx = drinks.findIndex((d) => d.id === id);
      if (idx === -1) return false;
      const usedByOrder = orders.some((o) => o.drinkId === id && o.status !== 'cancelled' && o.status !== 'completed');
      if (usedByOrder) {
        const err = new Error('DRINK_IN_USE');
        err.code = '23503';
        throw err;
      }
      drinks.splice(idx, 1);
      return true;
    },

    // --- Users & Sessions ---
    async findUserByEmail(email) {
      return clone(users.find((u) => u.email === email));
    },

    async findUserById(id) {
      return clone(users.find((u) => u.id === id));
    },

    async createUser({ email, displayName, passwordHash, role = 'customer' }) {
      const user = {
        id: nextUserId++,
        email,
        displayName,
        passwordHash,
        role,
        createdAt: new Date().toISOString(),
      };
      users.push(user);
      return clone(user);
    },

    async createSession(rawToken, userId, ttlHours = 24) {
      const tokenHash = hashSessionToken(rawToken);
      const expiresAt = new Date(Date.now() + ttlHours * 3600_000).toISOString();
      sessions.set(tokenHash, { userId, expiresAt });
      return { tokenHash, expiresAt };
    },

    async findSessionWithUser(rawToken) {
      if (!rawToken) return null;
      const tokenHash = hashSessionToken(rawToken);
      const session = sessions.get(tokenHash);
      if (!session) return null;
      if (new Date(session.expiresAt).getTime() <= Date.now()) {
        sessions.delete(tokenHash);
        return null;
      }
      const user = users.find((u) => u.id === session.userId);
      if (!user) return null;
      return {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        role: user.role,
      };
    },

    async deleteSession(rawToken) {
      if (!rawToken) return;
      sessions.delete(hashSessionToken(rawToken));
    },

    // --- Orders & Queue ---
    async findOrderByIdempotencyKey(key) {
      if (!key) return null;
      const id = idempotencyIndex.get(key);
      if (!id) return null;
      return clone(orders.find((o) => o.id === id));
    },

    async findOrderById(id) {
      return clone(orders.find((o) => o.id === id));
    },

    async listOrders({ status, userId } = {}) {
      let result = [...orders];
      if (status) result = result.filter((o) => o.status === status);
      if (userId !== undefined && userId !== null) result = result.filter((o) => o.userId === userId);
      return result.map(clone);
    },

    async createOrderTransactional(orderData) {
      const now = new Date().toISOString();
      const id = nextOrderId++;
      const orderCode = `CCQ-${orderSeq++}`;
      const ticketNumber = `A-${String(id).padStart(3, '0')}`;

      const order = {
        id,
        orderCode,
        ticketNumber,
        userId: orderData.userId ?? null,
        drinkId: orderData.drinkId,
        drinkName: orderData.drinkName,
        drinkNameTh: orderData.drinkNameTh,
        customerName: orderData.customerName,
        sweetness: orderData.sweetness,
        quantity: orderData.quantity,
        unitPrice: orderData.unitPrice,
        discountPercent: orderData.discountPercent ?? 0,
        totalPrice: orderData.totalPrice,
        note: orderData.note ?? '',
        status: 'queued',
        idempotencyKey: orderData.idempotencyKey ?? null,
        createdAt: now,
        updatedAt: now,
      };
      orders.push(order);
      if (order.idempotencyKey) {
        idempotencyIndex.set(order.idempotencyKey, order.id);
      }
      statusEvents.push({
        orderId: order.id,
        fromStatus: null,
        toStatus: 'queued',
        changedByUserId: order.userId,
        changedAt: now,
      });
      return clone(order);
    },

    async updateOrderStatus(id, nextStatus, changedByUserId = null) {
      const idx = orders.findIndex((o) => o.id === id);
      if (idx === -1) return null;
      const fromStatus = orders[idx].status;
      const now = new Date().toISOString();
      orders[idx] = { ...orders[idx], status: nextStatus, updatedAt: now };
      statusEvents.push({ orderId: id, fromStatus, toStatus: nextStatus, changedByUserId, changedAt: now });
      return clone(orders[idx]);
    },

    async deleteOrder(id) {
      const idx = orders.findIndex((o) => o.id === id);
      if (idx === -1) return false;
      const removed = orders[idx];
      if (removed.idempotencyKey) idempotencyIndex.delete(removed.idempotencyKey);
      orders.splice(idx, 1);
      return true;
    },

    async getQueueSnapshot() {
      const active = orders.filter((o) => o.status === 'queued' || o.status === 'preparing' || o.status === 'ready');
      return active.map(clone);
    },
  };
}
