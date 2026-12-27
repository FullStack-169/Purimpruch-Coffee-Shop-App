// src/types/models.ts — Shared TypeScript domain contracts matching backend JSON responses

export type DrinkCategory = 'coffee' | 'tea' | 'cocoa' | 'bakery';
export type OrderStatus = 'queued' | 'preparing' | 'ready' | 'completed' | 'cancelled';
export type UserRole = 'customer' | 'barista' | 'admin';

export interface Drink {
  id: number;
  sku: string;
  name: string;
  nameTh: string;
  category: DrinkCategory;
  price: number;
  description: string;
  available: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface User {
  id: number;
  email: string;
  displayName: string;
  role: UserRole;
}

export interface Order {
  id: number;
  orderCode: string;
  ticketNumber: string;
  userId: number | null;
  drinkId: number;
  drinkName?: string;
  drinkNameTh?: string;
  customerName: string;
  sweetness: number;
  quantity: number;
  unitPrice: number;
  discountPercent: number;
  totalPrice: number;
  note: string;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface QueueTicket {
  orderId: number;
  ticketNumber: string;
  orderCode: string;
  customerName: string;
  drinkName?: string;
  drinkNameTh?: string;
  quantity: number;
  sweetness: number;
  status: OrderStatus;
  createdAt: string;
}

export interface QueueSnapshot {
  summary: {
    waitingCount: number;
    queuedCount: number;
    preparingCount: number;
    readyCount: number;
    estimatedWaitMinutes: number;
    message: string;
  };
  queued: QueueTicket[];
  preparing: QueueTicket[];
  ready: QueueTicket[];
  updatedAt: string;
}

export interface ProblemDetails {
  type?: string;
  title: string;
  status: number;
  detail?: string;
  requestId?: string;
  errors?: Record<string, string>;
}

export interface OrderDraft {
  drinkId: number;
  customerName: string;
  sweetness: number;
  quantity: number;
  note: string;
}
