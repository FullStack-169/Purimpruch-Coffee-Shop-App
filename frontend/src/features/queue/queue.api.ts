import { apiRequest } from '../../shared/apiClient';
import type { QueueSnapshot } from '../../types/models';

export function fetchQueueBoard(signal?: AbortSignal) {
  return apiRequest<{ data: QueueSnapshot }>('/queue', { signal });
}
