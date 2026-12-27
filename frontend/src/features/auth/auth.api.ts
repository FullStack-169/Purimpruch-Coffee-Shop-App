import { apiRequest } from '../../shared/apiClient';
import type { User } from '../../types/models';

export function fetchCurrentUser(signal?: AbortSignal) {
  return apiRequest<{ data: User }>('/auth/me', { signal });
}

export function loginRequest(email: string, password: string) {
  return apiRequest<{ data: User }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function registerRequest(email: string, displayName: string, password: string) {
  return apiRequest<{ data: User }>('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, displayName, password }),
  });
}

export function logoutRequest() {
  return apiRequest<void>('/auth/logout', { method: 'POST' });
}
