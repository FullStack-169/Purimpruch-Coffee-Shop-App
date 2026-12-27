// src/hooks/useOrder.ts — Controlled async hook with AbortController cleanup.
import { useEffect, useState } from 'react';
import { getOrderById } from '../features/orders/orders.api';
import { ApiClientError } from '../shared/apiClient';
import type { Order, ProblemDetails } from '../types/models';

export function useOrder(orderId: number | null) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [order, setOrder] = useState<Order | null>(null);
  const [problem, setProblem] = useState<ProblemDetails | null>(null);

  useEffect(() => {
    if (!orderId) return;
    const controller = new AbortController();
    setStatus('loading');
    setProblem(null);

    getOrderById(orderId, controller.signal)
      .then((res) => {
        setOrder(res.data);
        setStatus('success');
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        if (err instanceof ApiClientError) {
          setProblem(err.problem);
        } else {
          setProblem({ title: 'ไม่สามารถโหลดข้อมูลออเดอร์ได้', status: 500 });
        }
        setStatus('error');
      });

    return () => controller.abort();
  }, [orderId]);

  return { status, order, setOrder, problem };
}
