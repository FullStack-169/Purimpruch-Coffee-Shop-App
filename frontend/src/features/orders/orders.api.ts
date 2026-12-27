import { apiRequest } from '../../shared/apiClient';
import type { Order, OrderDraft, OrderStatus } from '../../types/models';

export function createOrder(draft: OrderDraft, idempotencyKey: string) {
  return apiRequest<{ data: Order }>('/orders', {
    method: 'POST',
    body: JSON.stringify(draft),
    idempotencyKey,
  });
}

export function getOrderById(orderId: number, signal?: AbortSignal) {
  return apiRequest<{ data: Order }>(`/orders/${orderId}`, { signal });
}

export function listOrders(status?: OrderStatus, signal?: AbortSignal) {
  const qs = status ? `?status=${encodeURIComponent(status)}` : '';
  return apiRequest<{ data: Order[] }>(`/orders${qs}`, { signal });
}

export function updateOrderStatus(orderId: number, status: OrderStatus) {
  return apiRequest<{ data: Order }>(`/orders/${orderId}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}
