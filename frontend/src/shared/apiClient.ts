// src/shared/apiClient.ts — Centralized fetch wrapper handling credentials, RFC 9457 errors, and AbortSignal.

import type { ProblemDetails } from '../types/models';

export class ApiClientError extends Error {
  status: number;
  problem: ProblemDetails;

  constructor(problem: ProblemDetails) {
    super(problem.title || 'เกิดข้อผิดพลาดในการเชื่อมต่อ API');
    this.name = 'ApiClientError';
    this.status = problem.status;
    this.problem = problem;
  }
}

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) || '/api';

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { idempotencyKey?: string } = {}
): Promise<T> {
  const { idempotencyKey, headers, ...rest } = options;
  const mergedHeaders = new Headers(headers);
  if (rest.body && !mergedHeaders.has('Content-Type')) {
    mergedHeaders.set('Content-Type', 'application/json');
  }
  if (idempotencyKey) {
    mergedHeaders.set('Idempotency-Key', idempotencyKey);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...rest,
    headers: mergedHeaders,
    credentials: 'include',
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get('content-type') || '';
  const isJson = contentType.includes('json');
  const payload = isJson ? await response.json() : null;

  if (!response.ok) {
    const problem: ProblemDetails =
      payload && typeof payload === 'object' && 'title' in payload
        ? (payload as ProblemDetails)
        : {
            title: `คำขอไม่สำเร็จ (HTTP ${response.status})`,
            status: response.status,
          };
    throw new ApiClientError(problem);
  }

  return payload as T;
}
