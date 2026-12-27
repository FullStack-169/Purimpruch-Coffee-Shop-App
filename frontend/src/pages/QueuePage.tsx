import { useState } from 'react';
import { useAuth } from '../features/auth/AuthContext';
import { updateOrderStatus } from '../features/orders/orders.api';
import { QueueBoard } from '../features/queue/QueueBoard';
import { useQueuePolling } from '../hooks/useQueuePolling';
import { ApiClientError } from '../shared/apiClient';
import { ErrorMessage } from '../shared/ErrorMessage';
import { LoadingIndicator } from '../shared/LoadingIndicator';
import type { OrderStatus } from '../types/models';

export function QueuePage() {
  const { user } = useAuth();
  const canManage = user?.role === 'barista' || user?.role === 'admin';
  const { status, snapshot, problem, refresh } = useQueuePolling(10_000);
  const [actionError, setActionError] = useState<string | null>(null);

  async function handleAdvance(orderId: number, nextStatus: OrderStatus) {
    setActionError(null);
    try {
      await updateOrderStatus(orderId, nextStatus);
      refresh();
    } catch (err: unknown) {
      setActionError(err instanceof ApiClientError ? err.problem.title : 'ไม่สามารถอัปเดตสถานะคิวได้');
    }
  }

  return (
    <section aria-labelledby="queue-heading">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem' }}>
        <h1 id="queue-heading" style={{ margin: 0, color: 'var(--coffee-dark)' }}>
          กระดานคิวรับเครื่องดื่ม
        </h1>
        <button type="button" className="btn btn-secondary" onClick={refresh}>
          รีเฟรชคิว
        </button>
      </div>

      {actionError ? <ErrorMessage message={actionError} /> : null}
      {status === 'loading' && !snapshot ? <LoadingIndicator label="กำลังโหลดกระดานคิว..." /> : null}
      {status === 'error' && !snapshot ? (
        <ErrorMessage message={problem?.title || 'ไม่สามารถโหลดคิวได้'} problem={problem} onRetry={refresh} />
      ) : null}
      {snapshot ? (
        <QueueBoard snapshot={snapshot} canManage={canManage} onAdvance={(id, s) => void handleAdvance(id, s)} />
      ) : null}
    </section>
  );
}
