import { useEffect, useState } from 'react';
import { DrinkList } from '../features/menu/DrinkList';
import { fetchDrinks } from '../features/menu/menu.api';
import { ApiClientError } from '../shared/apiClient';
import { ErrorMessage } from '../shared/ErrorMessage';
import { LoadingIndicator } from '../shared/LoadingIndicator';
import type { Drink, DrinkCategory, ProblemDetails } from '../types/models';

export function MenuPage() {
  const [category, setCategory] = useState<DrinkCategory | ''>('');
  const [search, setSearch] = useState('');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [drinks, setDrinks] = useState<Drink[]>([]);
  const [problem, setProblem] = useState<ProblemDetails | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading');
    setProblem(null);

    fetchDrinks({ category, q: search.trim() || undefined, available: availableOnly, limit: 50 }, controller.signal)
      .then((res) => {
        setDrinks(res.data);
        setStatus('success');
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        if (err instanceof ApiClientError) {
          setProblem(err.problem);
        } else {
          setProblem({ title: 'ไม่สามารถโหลดเมนูเครื่องดื่มได้', status: 500 });
        }
        setStatus('error');
      });

    return () => controller.abort();
  }, [category, search, availableOnly, reloadTick]);

  return (
    <section aria-labelledby="menu-heading">
      <h1 id="menu-heading" style={{ marginTop: 0, color: 'var(--coffee-dark)' }}>
        เมนูเครื่องดื่มและเบเกอรี่
      </h1>

      <form className="filter-bar" role="search" onSubmit={(e) => e.preventDefault()}>
        <div className="field" style={{ flex: 1 }}>
          <label htmlFor="menu-search">ค้นหาเมนู</label>
          <input
            id="menu-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ค้นหาชื่อไทย, อังกฤษ หรือรหัสสินค้า"
          />
        </div>

        <div className="field">
          <label htmlFor="menu-category">หมวดหมู่</label>
          <select
            id="menu-category"
            value={category}
            onChange={(e) => setCategory(e.target.value as DrinkCategory | '')}
          >
            <option value="">ทั้งหมด</option>
            <option value="coffee">กาแฟ</option>
            <option value="tea">ชา</option>
            <option value="cocoa">โกโก้</option>
            <option value="bakery">เบเกอรี่</option>
          </select>
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', paddingBottom: '0.5rem' }}>
          <input
            type="checkbox"
            checked={availableOnly}
            onChange={(e) => setAvailableOnly(e.target.checked)}
          />
          แสดงเฉพาะเมนูพร้อมขาย
        </label>
      </form>

      {status === 'loading' ? <LoadingIndicator label="กำลังโหลดเมนูเครื่องดื่ม..." /> : null}
      {status === 'error' ? (
        <ErrorMessage
          message={problem?.title || 'เกิดข้อผิดพลาดในการโหลดเมนู'}
          problem={problem}
          onRetry={() => setReloadTick((n) => n + 1)}
        />
      ) : null}
      {status === 'success' ? <DrinkList drinks={drinks} /> : null}
    </section>
  );
}
