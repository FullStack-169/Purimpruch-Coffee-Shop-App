import { apiRequest } from '../../shared/apiClient';
import type { Drink, DrinkCategory, PaginationMeta } from '../../types/models';

export interface DrinkQuery {
  category?: DrinkCategory | '';
  q?: string;
  available?: boolean;
  page?: number;
  limit?: number;
}

export function fetchDrinks(query: DrinkQuery = {}, signal?: AbortSignal) {
  const params = new URLSearchParams();
  if (query.category) params.set('category', query.category);
  if (query.q) params.set('q', query.q);
  if (query.available) params.set('available', 'true');
  if (query.page) params.set('page', String(query.page));
  if (query.limit) params.set('limit', String(query.limit));
  const qs = params.toString();
  return apiRequest<{ data: Drink[]; meta: PaginationMeta }>(`/drinks${qs ? `?${qs}` : ''}`, { signal });
}

export function fetchDrinkById(id: number, signal?: AbortSignal) {
  return apiRequest<{ data: Drink }>(`/drinks/${id}`, { signal });
}

export function createDrink(payload: Omit<Drink, 'id' | 'createdAt' | 'updatedAt'>) {
  return apiRequest<{ data: Drink }>('/drinks', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateDrink(id: number, patch: Partial<Omit<Drink, 'id' | 'createdAt' | 'updatedAt'>>) {
  return apiRequest<{ data: Drink }>(`/drinks/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export function deleteDrink(id: number) {
  return apiRequest<void>(`/drinks/${id}`, { method: 'DELETE' });
}
