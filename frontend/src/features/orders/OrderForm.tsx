import { useState, type FormEvent } from 'react';
import { ApiClientError } from '../../shared/apiClient';
import { createIdempotencyKey, formatBaht } from '../../shared/formatters';
import type { Drink, Order } from '../../types/models';
import { createOrder } from './orders.api';
import { validateOrderDraft } from './orderValidation';

type FormPhase = 'idle' | 'invalid' | 'submitting' | 'success' | 'failure';

interface OrderFormProps {
  drinks: Drink[];
  initialDrinkId?: number;
  onCreated: (order: Order) => void;
}

export function OrderForm({ drinks, initialDrinkId, onCreated }: OrderFormProps) {
  const availableDrinks = drinks.filter((d) => d.available);
  const defaultDrinkId =
    initialDrinkId && availableDrinks.some((d) => d.id === initialDrinkId)
      ? initialDrinkId
      : (availableDrinks[0]?.id ?? 0);

  const [drinkId, setDrinkId] = useState<number>(defaultDrinkId);
  const [customerName, setCustomerName] = useState('');
  const [sweetness, setSweetness] = useState<number>(50);
  const [quantity, setQuantity] = useState<number>(1);
  const [note, setNote] = useState('');
  const [phase, setPhase] = useState<FormPhase>('idle');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => createIdempotencyKey());

  // Derived value computed during render (never duplicated in state)
  const selectedDrink = availableDrinks.find((d) => d.id === drinkId);
  const estimatedTotal = selectedDrink ? selectedDrink.price * Math.max(1, quantity) : 0;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const draft = { drinkId, customerName, sweetness, quantity, note };
    const errors = validateOrderDraft(draft);

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setServerError(null);
      setPhase('invalid');
      return;
    }

    setFieldErrors({});
    setServerError(null);
    setPhase('submitting');

    try {
      const res = await createOrder(draft, idempotencyKey);
      setPhase('success');
      setIdempotencyKey(createIdempotencyKey());
      setNote('');
      onCreated(res.data);
    } catch (err: unknown) {
      if (err instanceof ApiClientError) {
        if (err.problem.errors) setFieldErrors(err.problem.errors);
        setServerError(err.problem.title);
      } else {
        setServerError('ไม่สามารถส่งคำสั่งซื้อได้ กรุณาลองใหม่อีกครั้ง');
      }
      setPhase('failure');
    }
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} noValidate>
      <fieldset>
        <legend>ข้อมูลคำสั่งซื้อ</legend>

        <div className="field" style={{ marginBottom: '0.85rem' }}>
          <label htmlFor="order-drink">เลือกเครื่องดื่ม / เมนู</label>
          <select
            id="order-drink"
            name="drinkId"
            value={drinkId}
            onChange={(e) => setDrinkId(Number(e.target.value))}
          >
            {availableDrinks.map((d) => (
              <option key={d.id} value={d.id}>
                {d.nameTh} ({d.name}) — {formatBaht(d.price)}
              </option>
            ))}
          </select>
          {fieldErrors.drinkId ? <span className="field-error">{fieldErrors.drinkId}</span> : null}
        </div>

        <div className="field" style={{ marginBottom: '0.85rem' }}>
          <label htmlFor="order-customer-name">ชื่อผู้สั่ง (สำหรับเรียกคิว)</label>
          <input
            id="order-customer-name"
            name="customerName"
            type="text"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="เช่น กิตติ, นภา"
            aria-invalid={Boolean(fieldErrors.customerName)}
          />
          {fieldErrors.customerName ? <span className="field-error">{fieldErrors.customerName}</span> : null}
        </div>

        <div className="field" style={{ marginBottom: '0.85rem' }}>
          <label htmlFor="order-sweetness">ระดับความหวาน (0–100%): {sweetness}%</label>
          <input
            id="order-sweetness"
            name="sweetness"
            type="range"
            min={0}
            max={100}
            step={25}
            value={sweetness}
            onChange={(e) => setSweetness(Number(e.target.value))}
          />
          <input
            aria-label="กรอกตัวเลขระดับความหวาน 0 ถึง 100"
            type="number"
            min={0}
            max={100}
            step={1}
            value={sweetness}
            onChange={(e) => setSweetness(Number(e.target.value))}
            style={{ maxWidth: '7rem', marginTop: '0.25rem' }}
          />
          {fieldErrors.sweetness ? <span className="field-error">{fieldErrors.sweetness}</span> : null}
        </div>

        <div className="field" style={{ marginBottom: '0.85rem' }}>
          <label htmlFor="order-quantity">จำนวน (แก้ว/ชิ้น)</label>
          <input
            id="order-quantity"
            name="quantity"
            type="number"
            min={1}
            max={20}
            value={quantity}
            onChange={(e) => setQuantity(Number(e.target.value))}
          />
          {fieldErrors.quantity ? <span className="field-error">{fieldErrors.quantity}</span> : null}
        </div>

        <div className="field">
          <label htmlFor="order-note">หมายเหตุเพิ่มเติม (ถ้ามี)</label>
          <textarea
            id="order-note"
            name="note"
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="เช่น แยกน้ำแข็ง, นมโอ๊ต"
          />
          {fieldErrors.note ? <span className="field-error">{fieldErrors.note}</span> : null}
        </div>
      </fieldset>

      {phase === 'invalid' ? (
        <div className="alert alert-error" role="alert">
          กรุณาตรวจสอบข้อมูลที่กรอกให้ครบถ้วนก่อนกดสั่ง
        </div>
      ) : null}

      {phase === 'failure' && serverError ? (
        <div className="alert alert-error" role="alert">
          {serverError}
        </div>
      ) : null}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <p style={{ margin: 0, fontWeight: 700, fontSize: '1.1rem' }}>
          ยอดรวมโดยประมาณ: <span className="price">{formatBaht(estimatedTotal)}</span>
        </p>
        <button type="submit" className="btn" disabled={phase === 'submitting' || availableDrinks.length === 0}>
          {phase === 'submitting' ? 'กำลังส่งคำสั่งซื้อ...' : 'ยืนยันสั่งเครื่องดื่ม'}
        </button>
      </div>
    </form>
  );
}
