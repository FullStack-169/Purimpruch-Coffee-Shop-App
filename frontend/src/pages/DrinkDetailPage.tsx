import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchDrinkById } from '../features/menu/menu.api';
import { ApiClientError } from '../shared/apiClient';
import { ErrorMessage } from '../shared/ErrorMessage';
import { LoadingIndicator } from '../shared/LoadingIndicator';
import { formatBaht, formatCategory } from '../shared/formatters';
import type { Drink, ProblemDetails } from '../types/models';

export function DrinkDetailPage() {
  const { drinkId } = useParams();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [drink, setDrink] = useState<Drink | null>(null);
  const [problem, setProblem] = useState<ProblemDetails | null>(null);

  useEffect(() => {
    const id = Number(drinkId);
    if (!Number.isInteger(id) || id <= 0) {
      setProblem({ title: 'รหัสเมนูไม่ถูกต้อง', status: 400 });
      setStatus('error');
      return;
    }

    const controller = new AbortController();
    setStatus('loading');
    fetchDrinkById(id, controller.signal)
      .then((res) => {
        setDrink(res.data);
        setStatus('success');
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setProblem(err instanceof ApiClientError ? err.problem : { title: 'ไม่พบข้อมูลเมนู', status: 404 });
        setStatus('error');
      });

    return () => controller.abort();
  }, [drinkId]);

  if (status === 'loading') return <LoadingIndicator />;
  if (status === 'error' || !drink) {
    return (
      <section>
        <ErrorMessage message={problem?.title || 'ไม่พบเมนูนี้'} problem={problem} />
        <Link to="/menu" className="btn btn-secondary">กลับไปหน้าเมนู</Link>
      </section>
    );
  }

  return (
    <article className="card" style={{ maxWidth: '42rem' }}>
      <div className="card-header">
        <div>
          <h1 style={{ margin: 0, color: 'var(--coffee-dark)' }}>{drink.nameTh}</h1>
          <p className="card-subtitle">{drink.name} · SKU: {drink.sku}</p>
        </div>
        <span className={drink.available ? 'badge badge-ok' : 'badge badge-soldout'}>
          {drink.available ? 'พร้อมขาย' : 'หมด'}
        </span>
      </div>

      <p>{drink.description}</p>
      <p>
        หมวดหมู่: <strong>{formatCategory(drink.category)}</strong> · ราคา:{' '}
        <span className="price">{formatBaht(drink.price)}</span>
      </p>

      <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
        {drink.available ? (
          <Link to={`/orders?drinkId=${drink.id}`} className="btn">สั่งเมนูนี้</Link>
        ) : (
          <button type="button" className="btn" disabled>หมดชั่วคราว</button>
        )}
        <Link to="/menu" className="btn btn-secondary">กลับไปดูเมนูทั้งหมด</Link>
      </div>
    </article>
  );
}
