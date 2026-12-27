import type { OrderDraft } from '../../types/models';

export function validateOrderDraft(draft: OrderDraft): Record<string, string> {
  const errors: Record<string, string> = {};

  if (!draft.customerName.trim() || draft.customerName.trim().length < 2) {
    errors.customerName = 'กรุณากรอกชื่อผู้สั่งอย่างน้อย 2 ตัวอักษร';
  }
  if (!Number.isInteger(draft.drinkId) || draft.drinkId <= 0) {
    errors.drinkId = 'กรุณาเลือกเครื่องดื่ม';
  }
  if (!Number.isInteger(draft.sweetness) || draft.sweetness < 0 || draft.sweetness > 100) {
    errors.sweetness = 'ระดับความหวานต้องเป็นจำนวนเต็มระหว่าง 0 ถึง 100';
  }
  if (!Number.isInteger(draft.quantity) || draft.quantity < 1 || draft.quantity > 20) {
    errors.quantity = 'จำนวนแก้วต้องเป็นจำนวนเต็มระหว่าง 1 ถึง 20';
  }
  if (draft.note.length > 250) {
    errors.note = 'หมายเหตุต้องไม่เกิน 250 ตัวอักษร';
  }

  return errors;
}
