import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { fetchDrinks } from '../features/menu/menu.api';
import { OrderForm } from '../features/orders/OrderForm';
import { useOrder } from '../hooks/useOrder';
import { ErrorMessage } from '../shared/ErrorMessage';
import { LoadingIndicator } from '../shared/LoadingIndicator';
import { formatBaht, formatStatus } from '../shared/formatters';
import type { Drink } from '../types/models';

export function OrderPage() {
  const { orderId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const initialDrinkId = Number(searchParams.get('drinkId') || 0) || undefined;

  const [drinks, setDrinks] = useState<Drink[]>([]);
  const [menuStatus, setMenuStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const existingOrder = useOrder(orderId ? Number(orderId) : null);

  useEffect(() => {
    const controller = new AbortController();
    fetchDrinks({ limit: 50 }, controller.signal)
      .then((res) => {
        setDrinks(res.data);
        setMenuStatus('success');
      })
      .catch(() => {
        if (!controller.signal.aborted) setMenuStatus('error');
      });
    return () => controller.abort();
  }, []);

  if (orderId) {
    if (existingOrder.status === 'loading') return <LoadingIndicator label="กำลังโหลดสถานะออเดอร์..." />;
    if (existingOrder.status === 'error' || !existingOrder.order) {
      return (
        <section>
          <ErrorMessage message={existingOrder.problem?.title || 'ไม่พบออเดอร์นี้'} problem={existingOrder.problem} />
          <Link to="/orders" className="btn btn-secondary">สั่งเครื่องดื่มใหม่</Link>
        </section>
      );
    }
    const ord = existingOrder.order;
    return (
      <section className="card" style={{ maxWidth: '40rem' }}>
        <div className="card-header">
          <h1 style={{ margin: 0, color: 'var(--coffee-dark)' }}>บัตรคิว {ord.ticketNumber}</h1>
          <span className="badge badge-ok">{formatStatus(ord.status)}</span>
        </div>
        <p style={{ margin: 0 }}>รหัสออเดอร์: <strong>{ord.orderCode}</strong></p>
        <p style={{ margin: 0 }}>ผู้สั่ง: <strong>คุณ{ord.customerName}</strong></p>
        <p style={{ margin: 0 }}>
          เมนู: <strong>{ord.drinkNameTh || ord.drinkName}</strong> × {ord.quantity} (หวาน {ord.sweetness}%)
        </p>
        {ord.note ? <p style={{ margin: 0 }}>หมายเหตุ: {ord.note}</p> : null}
        <p style={{ margin: 0, fontWeight: 700 }}>
          ยอดรวมสุทธิ: <span className="price">{formatBaht(ord.totalPrice)}</span>
        </p>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
          <Link to="/queue" className="btn">ดูกระดานคิวสด</Link>
          <Link to="/orders" className="btn btn-secondary">สั่งแก้วถัดไป</Link>
        </div>
      </section>
    );
  }

  return (
    <section style={{ maxWidth: '44rem' }} aria-labelledby="order-heading">
      <h1 id="order-heading" style={{ marginTop: 0, color: 'var(--coffee-dark)' }}>
        สั่งเครื่องดื่มและรับบัตรคิว
      </h1>

      {menuStatus === 'loading' ? <LoadingIndicator label="กำลังโหลดรายการเมนู..." /> : null}
      {menuStatus === 'error' ? <ErrorMessage message="ไม่สามารถโหลดรายการเมนูสำหรับสั่งได้" /> : null}
      {menuStatus === 'success' ? (
        <OrderForm
          drinks={drinks}
          initialDrinkId={initialDrinkId}
          onCreated={(created) => {
            navigate(`/orders/${created.id}`);
          }}
        />
      ) : null}
    </section>
  );
}
