import type { Drink } from '../../types/models';
import { DrinkCard } from './DrinkCard';

interface DrinkListProps {
  drinks: Drink[];
}

export function DrinkList({ drinks }: DrinkListProps) {
  if (drinks.length === 0) {
    return (
      <div className="alert alert-info" role="status">
        ไม่พบเมนูเครื่องดื่มที่ตรงกับเงื่อนไขการค้นหา ลองเปลี่ยนคำค้นหรือหมวดหมู่ดูครับ
      </div>
    );
  }

  return (
    <div className="menu-grid">
      {drinks.map((drink) => (
        <DrinkCard key={drink.id} drink={drink} />
      ))}
    </div>
  );
}
