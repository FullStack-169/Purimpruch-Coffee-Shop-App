// src/shared/formatters.ts — Thai display formatters for currency, categories, and order statuses.

import type { DrinkCategory, OrderStatus } from '../types/models';

export function formatBaht(amount: number): string {
  return `${amount.toLocaleString('th-TH')} บาท`;
}

export function formatCategory(category: DrinkCategory): string {
  const map: Record<DrinkCategory, string> = {
    coffee: 'กาแฟ',
    tea: 'ชา',
    cocoa: 'โกโก้',
    bakery: 'เบเกอรี่',
  };
  return map[category];
}

export function formatStatus(status: OrderStatus): string {
  const map: Record<OrderStatus, string> = {
    queued: 'รอคิว',
    preparing: 'กำลังชง',
    ready: 'พร้อมรับ',
    completed: 'รับแล้ว',
    cancelled: 'ยกเลิกแล้ว',
  };
  return map[status];
}

export function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `ord-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
