// src/hooks/useQueuePolling.ts — Live queue polling with AbortController and interval cleanup.
import { useCallback, useEffect, useState } from 'react';
import { fetchQueueBoard } from '../features/queue/queue.api';
import { ApiClientError } from '../shared/apiClient';
import type { ProblemDetails, QueueSnapshot } from '../types/models';

export function useQueuePolling(intervalMs = 10_000) {
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [snapshot, setSnapshot] = useState<QueueSnapshot | null>(null);
  const [problem, setProblem] = useState<ProblemDetails | null>(null);

  const load = useCallback(async (signal?: AbortSignal) => {
    try {
      const res = await fetchQueueBoard(signal);
      setSnapshot(res.data);
      setProblem(null);
      setStatus('success');
    } catch (err: unknown) {
      if (signal?.aborted) return;
      if (err instanceof ApiClientError) {
        setProblem(err.problem);
      } else {
        setProblem({ title: 'ไม่สามารถโหลดกระดานคิวได้', status: 500 });
      }
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);

    const timer = window.setInterval(() => {
      void load(controller.signal);
    }, intervalMs);

    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
  }, [intervalMs, load]);

  return { status, snapshot, problem, refresh: () => void load() };
}
