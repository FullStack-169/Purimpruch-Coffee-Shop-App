// src/utils/validators.js
// DTI 201 Ch. 3 & Ch. 8: Pure business functions and strict allowlist input parsers.

import { BadRequestError, ValidationError } from './errors.js';

export const DRINK_CATEGORIES = Object.freeze(['coffee', 'tea', 'cocoa', 'bakery']);
export const ORDER_STATUSES = Object.freeze(['queued', 'preparing', 'ready', 'completed', 'cancelled']);
export const SORT_COLUMNS = Object.freeze({
  id: 'id',
  name: 'name',
  price: 'price',
  createdAt: 'created_at',
});

export const VALID_STATUS_TRANSITIONS = Object.freeze({
  queued: ['preparing', 'cancelled'],
  preparing: ['ready', 'cancelled'],
  ready: ['completed'],
  completed: [],
  cancelled: [],
});

/**
 * Pure function (Ch. 3): Calculate discounted unit price in THB.
 */
export function calculateDiscountedPrice(price, discountPercent = 0) {
  if (typeof price !== 'number' || !Number.isFinite(price) || price < 0) {
    throw new RangeError('ราคาต้องเป็นตัวเลขที่ไม่ติดลบ');
  }
  if (typeof discountPercent !== 'number' || !Number.isFinite(discountPercent) || discountPercent < 0 || discountPercent > 100) {
    throw new RangeError('ส่วนลดต้องอยู่ระหว่าง 0 ถึง 100');
  }
  return Math.round(price * (1 - discountPercent / 100));
}

/**
 * Pure function (Ch. 3): Human-friendly Thai description for current queue length.
 */
export function describeQueue(queueLength) {
  if (!Number.isInteger(queueLength) || queueLength < 0) {
    throw new RangeError('จำนวนคิวต้องเป็นจำนวนเต็มที่ไม่ติดลบ');
  }
  if (queueLength === 0) return 'ไม่มีคิว สั่งแล้วรับได้ทันที';
  if (queueLength <= 3) return `คิวสั้น (${queueLength} คิว · รอประมาณ ${queueLength * 3} นาที)`;
  if (queueLength <= 7) return `คิวปานกลาง (${queueLength} คิว · รอประมาณ ${queueLength * 3} นาที)`;
  return `คิวหนาแน่น (${queueLength} คิว · รอประมาณ ${queueLength * 3} นาที)`;
}

/**
 * Pure function (Ch. 3): Validate order draft including sweetness boundary [0..100] integer.
 * Returns { valid: boolean, errors: Record<string, string> }.
 */
export function validateOrderDraft(draft) {
  const errors = {};
  if (!draft || typeof draft !== 'object') {
    return { valid: false, errors: { _form: 'กรุณาระบุข้อมูลออเดอร์' } };
  }

  const customerName = typeof draft.customerName === 'string' ? draft.customerName.trim() : '';
  if (!customerName || customerName.length < 2) {
    errors.customerName = 'กรุณากรอกชื่อผู้สั่งอย่างน้อย 2 ตัวอักษร';
  } else if (customerName.length > 80) {
    errors.customerName = 'ชื่อผู้สั่งต้องไม่เกิน 80 ตัวอักษร';
  }

  const drinkId = draft.drinkId;
  if (!Number.isInteger(drinkId) || drinkId <= 0) {
    errors.drinkId = 'กรุณาเลือกเครื่องดื่มให้ถูกต้อง';
  }

  // Strict sweetness rule: integer 0 to 100 (reject -1, 101, 3.5, string, null)
  const sweetness = draft.sweetness;
  if (typeof sweetness !== 'number' || !Number.isInteger(sweetness) || sweetness < 0 || sweetness > 100) {
    errors.sweetness = 'ระดับความหวานต้องเป็นจำนวนเต็มระหว่าง 0 ถึง 100';
  }

  const quantity = draft.quantity ?? 1;
  if (typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
    errors.quantity = 'จำนวนแก้วต้องเป็นจำนวนเต็มระหว่าง 1 ถึง 20';
  }

  const note = draft.note ?? '';
  if (typeof note !== 'string') {
    errors.note = 'หมายเหตุต้องเป็นข้อความ';
  } else if (note.length > 250) {
    errors.note = 'หมายเหตุต้องไม่เกิน 250 ตัวอักษร';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Strict allowlist parser for POST /api/orders (prevents mass assignment).
 */
export function parseOrderInput(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new BadRequestError('รูปแบบข้อมูลออเดอร์ไม่ถูกต้อง');
  }

  const draft = {
    drinkId: body.drinkId,
    customerName: body.customerName,
    sweetness: body.sweetness,
    quantity: body.quantity === undefined ? 1 : body.quantity,
    note: body.note === undefined ? '' : body.note,
  };

  const result = validateOrderDraft(draft);
  if (!result.valid) {
    throw new ValidationError(result.errors);
  }

  return {
    drinkId: draft.drinkId,
    customerName: draft.customerName.trim(),
    sweetness: draft.sweetness,
    quantity: draft.quantity,
    note: draft.note.trim(),
  };
}

/**
 * Strict allowlist parser for POST /api/drinks and PATCH /api/drinks/:id.
 */
export function parseDrinkInput(body, { partial = false } = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new BadRequestError('รูปแบบข้อมูลเครื่องดื่มไม่ถูกต้อง');
  }

  const errors = {};
  const parsed = {};

  if (!partial || body.sku !== undefined) {
    const sku = typeof body.sku === 'string' ? body.sku.trim().toUpperCase() : '';
    if (!sku || !/^[A-Z0-9-]{3,32}$/.test(sku)) {
      errors.sku = 'รหัสสินค้า (SKU) ต้องเป็นตัวอักษรพิมพ์ใหญ่ ตัวเลข หรือขีด 3–32 ตัว';
    } else {
      parsed.sku = sku;
    }
  }

  if (!partial || body.name !== undefined) {
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (!name || name.length > 120) {
      errors.name = 'กรุณากรอกชื่อภาษาอังกฤษไม่เกิน 120 ตัวอักษร';
    } else {
      parsed.name = name;
    }
  }

  if (!partial || body.nameTh !== undefined) {
    const nameTh = typeof body.nameTh === 'string' ? body.nameTh.trim() : '';
    if (!nameTh || nameTh.length > 120) {
      errors.nameTh = 'กรุณากรอกชื่อภาษาไทยไม่เกิน 120 ตัวอักษร';
    } else {
      parsed.nameTh = nameTh;
    }
  }

  if (!partial || body.category !== undefined) {
    if (!DRINK_CATEGORIES.includes(body.category)) {
      errors.category = `หมวดหมู่ต้องเป็นหนึ่งใน: ${DRINK_CATEGORIES.join(', ')}`;
    } else {
      parsed.category = body.category;
    }
  }

  if (!partial || body.price !== undefined) {
    if (typeof body.price !== 'number' || !Number.isInteger(body.price) || body.price < 0 || body.price > 5000) {
      errors.price = 'ราคาต้องเป็นจำนวนเต็มระหว่าง 0 ถึง 5,000 บาท';
    } else {
      parsed.price = body.price;
    }
  }

  if (body.description !== undefined) {
    if (typeof body.description !== 'string' || body.description.length > 500) {
      errors.description = 'คำอธิบายต้องเป็นข้อความไม่เกิน 500 ตัวอักษร';
    } else {
      parsed.description = body.description.trim();
    }
  } else if (!partial) {
    parsed.description = '';
  }

  if (body.available !== undefined) {
    if (typeof body.available !== 'boolean') {
      errors.available = 'สถานะพร้อมขายต้องเป็น true หรือ false';
    } else {
      parsed.available = body.available;
    }
  } else if (!partial) {
    parsed.available = true;
  }

  if (Object.keys(errors).length > 0) {
    throw new ValidationError(errors);
  }
  if (partial && Object.keys(parsed).length === 0) {
    throw new BadRequestError('กรุณาระบุฟิลด์ที่ต้องการแก้ไขอย่างน้อย 1 ฟิลด์');
  }

  return parsed;
}

/**
 * Strict allowlist parser for PATCH /api/orders/:orderId status update.
 */
export function parseStatusPatch(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new BadRequestError('รูปแบบข้อมูลสถานะไม่ถูกต้อง');
  }
  if (!ORDER_STATUSES.includes(body.status)) {
    throw new ValidationError({
      status: `สถานะต้องเป็นหนึ่งใน: ${ORDER_STATUSES.join(', ')}`,
    });
  }
  return { status: body.status };
}

export function parseIdParam(raw, fieldName = 'id') {
  const str = String(raw ?? '');
  if (!/^\d+$/.test(str)) {
    throw new ValidationError({ [fieldName]: `รหัส ${fieldName} ต้องเป็นจำนวนเต็มบวก` });
  }
  const num = Number.parseInt(str, 10);
  if (!Number.isSafeInteger(num) || num <= 0) {
    throw new ValidationError({ [fieldName]: `รหัส ${fieldName} ต้องเป็นจำนวนเต็มบวก` });
  }
  return num;
}

export function parsePagination(query = {}) {
  const pageRaw = query.page === undefined ? '1' : String(query.page);
  const limitRaw = query.limit === undefined ? '20' : String(query.limit);
  const page = /^\d+$/.test(pageRaw) ? Number.parseInt(pageRaw, 10) : 1;
  const limit = /^\d+$/.test(limitRaw) ? Number.parseInt(limitRaw, 10) : 20;
  const safePage = Math.max(1, page);
  const safeLimit = Math.min(100, Math.max(1, limit));

  const sortBy = SORT_COLUMNS[query.sort] ? query.sort : 'id';
  const sortDir = String(query.order || 'asc').toLowerCase() === 'desc' ? 'desc' : 'asc';

  return { page: safePage, limit: safeLimit, sortBy, sortDir };
}

export function parseRegisterInput(body) {
  const errors = {};
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const displayName = typeof body?.displayName === 'string' ? body.displayName.trim() : '';
  const password = typeof body?.password === 'string' ? body.password : '';

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'กรุณากรอกอีเมลให้ถูกต้อง';
  }
  if (!displayName || displayName.length < 2 || displayName.length > 100) {
    errors.displayName = 'ชื่อที่แสดงต้องมีความยาว 2–100 ตัวอักษร';
  }
  if (password.length < 8) {
    errors.password = 'รหัสผ่านต้องมีความยาวอย่างน้อย 8 ตัวอักษร';
  }
  if (Object.keys(errors).length > 0) {
    throw new ValidationError(errors);
  }
  return { email, displayName, password };
}

export function parseLoginInput(body) {
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  if (!email || !password) {
    throw new ValidationError({
      email: 'กรุณากรอกอีเมลและรหัสผ่าน',
    });
  }
  return { email, password };
}
