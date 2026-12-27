import { Link } from 'react-router-dom';
import { formatBaht, formatCategory } from '../../shared/formatters';
import type { Drink } from '../../types/models';

interface DrinkCardProps {
  drink: Drink;
}

export function DrinkCard({ drink }: DrinkCardProps) {
  return (
    <article className="card">
      <div className="card-header">
        <div>
          <h3 className="card-title">{drink.nameTh}</h3>
          <p className="card-subtitle">
            {drink.name} · {formatCategory(drink.category)}
          </p>
        </div>
        <span className={drink.available ? 'badge badge-ok' : 'badge badge-soldout'}>
          {drink.available ? 'พร้อมขาย' : 'หมด'}
        </span>
      </div>

      <p style={{ margin: '0.25rem 0', fontSize: '0.92rem', color: 'var(--ink-muted)' }}>
        {drink.description}
      </p>

      <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
        <span className="price">{formatBaht(drink.price)}</span>
        <div style={{ display: 'flex', gap: '0.4rem' }}>
          <Link to={`/menu/${drink.id}`} className="btn btn-secondary">
            รายละเอียด
          </Link>
          {drink.available ? (
            <Link to={`/orders?drinkId=${drink.id}`} className="btn">
              สั่งเมนูนี้
            </Link>
          ) : (
            <button type="button" className="btn" disabled aria-disabled="true">
              หมดชั่วคราว
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
