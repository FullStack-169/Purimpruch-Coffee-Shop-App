import { formatStatus } from '../../shared/formatters';
import type { OrderStatus, QueueSnapshot, QueueTicket } from '../../types/models';

interface QueueBoardProps {
  snapshot: QueueSnapshot;
  canManage: boolean;
  onAdvance?: (orderId: number, nextStatus: OrderStatus) => void;
}

function TicketCard({
  ticket,
  canManage,
  onAdvance,
}: {
  ticket: QueueTicket;
  canManage: boolean;
  onAdvance?: (orderId: number, nextStatus: OrderStatus) => void;
}) {
  const nextStatus: OrderStatus | null =
    ticket.status === 'queued'
      ? 'preparing'
      : ticket.status === 'preparing'
        ? 'ready'
        : ticket.status === 'ready'
          ? 'completed'
          : null;

  const badgeClass =
    ticket.status === 'ready'
      ? 'badge badge-ok'
      : ticket.status === 'preparing'
        ? 'badge badge-warn'
        : 'badge badge-neutral';

  return (
    <article className="card">
      <div className="card-header">
        <strong style={{ fontSize: '1.15rem', color: 'var(--coffee)' }}>{ticket.ticketNumber}</strong>
        <span className={badgeClass}>{formatStatus(ticket.status)}</span>
      </div>
      <div>
        <div>{ticket.drinkNameTh || ticket.drinkName} × {ticket.quantity}</div>
        <div className="card-subtitle">
          คุณ{ticket.customerName} · หวาน {ticket.sweetness}%
        </div>
      </div>
      {canManage && nextStatus && onAdvance ? (
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => onAdvance(ticket.orderId, nextStatus)}
        >
          เปลี่ยนเป็น “{formatStatus(nextStatus)}”
        </button>
      ) : null}
    </article>
  );
}

export function QueueBoard({ snapshot, canManage, onAdvance }: QueueBoardProps) {
  return (
    <section aria-label="สถานะคิวรับเครื่องดื่ม">
      <div className="alert alert-info" role="status" aria-live="polite">
        <strong>{snapshot.summary.message}</strong> · พร้อมรับ {snapshot.summary.readyCount} คิว
      </div>

      <div className="queue-columns">
        <section>
          <h2>รอคิว ({snapshot.queued.length})</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {snapshot.queued.length === 0 ? (
              <p className="card-subtitle">ไม่มีรายการรอคิว</p>
            ) : (
              snapshot.queued.map((t) => (
                <TicketCard key={t.orderId} ticket={t} canManage={canManage} onAdvance={onAdvance} />
              ))
            )}
          </div>
        </section>

        <section>
          <h2>กำลังชง ({snapshot.preparing.length})</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {snapshot.preparing.length === 0 ? (
              <p className="card-subtitle">ไม่มีรายการกำลังชง</p>
            ) : (
              snapshot.preparing.map((t) => (
                <TicketCard key={t.orderId} ticket={t} canManage={canManage} onAdvance={onAdvance} />
              ))
            )}
          </div>
        </section>

        <section>
          <h2>พร้อมรับ ({snapshot.ready.length})</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {snapshot.ready.length === 0 ? (
              <p className="card-subtitle">ยังไม่มีเครื่องดื่มพร้อมรับ</p>
            ) : (
              snapshot.ready.map((t) => (
                <TicketCard key={t.orderId} ticket={t} canManage={canManage} onAdvance={onAdvance} />
              ))
            )}
          </div>
        </section>
      </div>
    </section>
  );
}
