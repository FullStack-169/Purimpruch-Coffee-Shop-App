import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../features/auth/AuthContext';
import { createDrink, deleteDrink, fetchDrinks, updateDrink } from '../features/menu/menu.api';
import { ApiClientError } from '../shared/apiClient';
import { ErrorMessage } from '../shared/ErrorMessage';
import { LoadingIndicator } from '../shared/LoadingIndicator';
import { formatBaht, formatCategory } from '../shared/formatters';
import type { Drink, DrinkCategory } from '../types/models';

export function AdminMenuPage() {
  const { user, loading: authLoading } = useAuth();
  const isStaff = user?.role === 'barista' || user?.role === 'admin';
  const isAdmin = user?.role === 'admin';

  const [drinks, setDrinks] = useState<Drink[]>([]);
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Create Drink form state (completes full C-R-U-D in the UI)
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [nameTh, setNameTh] = useState('');
  const [category, setCategory] = useState<DrinkCategory>('coffee');
  const [price, setPrice] = useState<string>('60');
  const [description, setDescription] = useState('');
  const [creating, setCreating] = useState(false);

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

  async function handleCreate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setCreating(true);
    try {
      const res = await createDrink({
        sku: sku.trim().toUpperCase(),
        name: name.trim(),
        nameTh: nameTh.trim(),
        category,
        price: Number.parseInt(price, 10),
        description: description.trim(),
        available: true,
      });
      setDrinks((prev) => [...prev, res.data]);
      setSku('');
      setName('');
      setNameTh('');
      setPrice('60');
      setDescription('');
      setNotice(`เพิ่มเมนู "${res.data.nameTh}" (${res.data.sku}) เรียบร้อยแล้ว`);
    } catch (err: unknown) {
      setError(err instanceof ApiClientError ? err.problem.title : 'ไม่สามารถเพิ่มเมนูได้');
    } finally {
      setCreating(false);
    }
  }

  async function toggleAvailability(drink: Drink) {
    setError(null);
    setNotice(null);
    try {
      const res = await updateDrink(drink.id, { available: !drink.available });
      setDrinks((prev) => prev.map((item) => (item.id === drink.id ? res.data : item)));
      setNotice(`อัปเดตสถานะ "${res.data.nameTh}" เป็น${res.data.available ? 'พร้อมขาย' : 'หมด'}แล้ว`);
    } catch (err: unknown) {
      setError(err instanceof ApiClientError ? err.problem.title : 'ไม่สามารถอัปเดตสถานะเมนูได้');
    }
  }

  async function handleDelete(drink: Drink) {
    setError(null);
    setNotice(null);
    try {
      await deleteDrink(drink.id);
      setDrinks((prev) => prev.filter((item) => item.id !== drink.id));
      setNotice(`ลบเมนู "${drink.nameTh}" เรียบร้อยแล้ว`);
    } catch (err: unknown) {
      setError(err instanceof ApiClientError ? err.problem.title : 'ไม่สามารถลบเมนูได้');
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
        จัดการเมนู (CRUD — Admin / Barista)
      </h1>

      {notice ? (
        <div className="alert alert-ok" role="status">
          {notice}
        </div>
      ) : null}
      {error ? <ErrorMessage message={error} /> : null}

      <form onSubmit={(e) => void handleCreate(e)} style={{ marginBottom: '1.5rem' }}>
        <fieldset>
          <legend>เพิ่มเมนูใหม่ (POST /api/drinks)</legend>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'flex-end' }}>
            <div className="field" style={{ width: '9rem' }}>
              <label htmlFor="new-sku">SKU</label>
              <input
                id="new-sku"
                type="text"
                required
                placeholder="COF-007"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
              />
            </div>
            <div className="field" style={{ flex: 1, minWidth: '11rem' }}>
              <label htmlFor="new-name-th">ชื่อภาษาไทย</label>
              <input
                id="new-name-th"
                type="text"
                required
                placeholder="เช่น โคลด์บรูว์"
                value={nameTh}
                onChange={(e) => setNameTh(e.target.value)}
              />
            </div>
            <div className="field" style={{ flex: 1, minWidth: '11rem' }}>
              <label htmlFor="new-name">ชื่อภาษาอังกฤษ</label>
              <input
                id="new-name"
                type="text"
                required
                placeholder="e.g. Cold Brew"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="field" style={{ width: '9rem' }}>
              <label htmlFor="new-category">หมวดหมู่</label>
              <select
                id="new-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as DrinkCategory)}
              >
                <option value="coffee">กาแฟ</option>
                <option value="tea">ชา</option>
                <option value="cocoa">โกโก้</option>
                <option value="bakery">เบเกอรี่</option>
              </select>
            </div>
            <div className="field" style={{ width: '7rem' }}>
              <label htmlFor="new-price">ราคา (บาท)</label>
              <input
                id="new-price"
                type="number"
                required
                min={0}
                max={5000}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
            </div>
            <div className="field" style={{ flex: 1, minWidth: '12rem' }}>
              <label htmlFor="new-desc">คำอธิบาย</label>
              <input
                id="new-desc"
                type="text"
                placeholder="รายละเอียดสั้นๆ"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <button type="submit" className="btn" disabled={creating}>
              {creating ? 'กำลังเพิ่ม...' : 'เพิ่มเมนู'}
            </button>
          </div>
        </fieldset>
      </form>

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
                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => void toggleAvailability(drink)}
                      >
                        {drink.available ? 'ตั้งเป็นหมด' : 'เปิดขาย'}
                      </button>
                      {isAdmin ? (
                        <button
                          type="button"
                          className="btn btn-danger"
                          onClick={() => void handleDelete(drink)}
                        >
                          ลบ
                        </button>
                      ) : null}
                    </div>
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
