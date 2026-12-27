import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../features/auth/AuthContext';
import { fetchDrinks, updateDrink } from '../features/menu/menu.api';
import { ApiClientError } from '../shared/apiClient';
import { ErrorMessage } from '../shared/ErrorMessage';
import { LoadingIndicator } from '../shared/LoadingIndicator';
import { formatBaht, formatCategory } from '../shared/formatters';
import type { Drink } from '../types/models';

export function AdminMenuPage() {
  const { user, loading: authLoading } = useAuth();
  const isStaff = user?.role === 'barista' || user?.role === 'admin';
  const [drinks, setDrinks] = useState<Drink[]>([]);
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isStaff) return;
    const controller = new AbortController();
    fetchDrinks({ limit: 100 }, controller.signal)
      .then((res) => {
        setDrinks(res.data);
        setStatus('success');
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus('error');
      });
    return () => controller.abort();
  }, [isStaff]);

  async function toggleAvailability(drink: Drink) {
    setError(null);
    try {
      const res = await updateDrink(drink.id, { available: !drink.available });
      setDrinks((prev) => prev.map((item) => (item.id === drink.id ? res.data : item)));
    } catch (err: unknown) {
      setError(err instanceof ApiClientError ? err.problem.title : 'ไม่สามารถอัปเดตสถานะเมนูได้');
    }
  }

  if (authLoading) return <LoadingIndicator />;
  if (!isStaff) {
    return (
      <section className="card" style={{ maxWidth: '34rem' }}>
        <h1 style={{ marginTop: 0 }}>สำหรับเจ้าหน้าที่ร้านเท่านั้น</h1>
        <p>กรุณาเข้าสู่ระบบด้วยบัญชีบาริสต้าหรือผู้ดูแลระบบเพื่อจัดการเมนู</p>
        <Link to="/login" className="btn">ไปหน้าเข้าสู่ระบบ</Link>
      </section>
    );
  }

  return (
    <section aria-labelledby="admin-menu-heading">
      <h1 id="admin-menu-heading" style={{ marginTop: 0, color: 'var(--coffee-dark)' }}>
        จัดการสถานะเมนู (Admin / Barista)
      </h1>
      {error ? <ErrorMessage message={error} /> : null}
      {status === 'loading' ? <LoadingIndicator /> : null}
      {status === 'error' ? <ErrorMessage message="โหลดรายการเมนูไม่สำเร็จ" /> : null}
      {status === 'success' ? (
        <div className="table-wrap">
          <table>
            <caption>รายการเครื่องดื่มและสถานะความพร้อมขาย ({drinks.length} รายการ)</caption>
            <thead>
              <tr>
                <th scope="col">SKU</th>
                <th scope="col">ชื่อเมนู</th>
                <th scope="col">หมวดหมู่</th>
                <th scope="col">ราคา</th>
                <th scope="col">สถานะ</th>
                <th scope="col">การจัดการ</th>
              </tr>
            </thead>
            <tbody>
              {drinks.map((drink) => (
                <tr key={drink.id}>
                  <th scope="row">{drink.sku}</th>
                  <td>{drink.nameTh} ({drink.name})</td>
                  <td>{formatCategory(drink.category)}</td>
                  <td>{formatBaht(drink.price)}</td>
                  <td>
                    <span className={drink.available ? 'badge badge-ok' : 'badge badge-soldout'}>
                      {drink.available ? 'พร้อมขาย' : 'หมด'}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => void toggleAvailability(drink)}
                    >
                      {drink.available ? 'ตั้งเป็นหมด' : 'เปิดขาย'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  );
}
