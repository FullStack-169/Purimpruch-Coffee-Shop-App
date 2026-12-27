// test/validation.test.js
// DTI 201 Ch. 3 & Ch. 11: Pure unit tests & sweetness boundary tests (zero external dependencies).

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  calculateDiscountedPrice,
  describeQueue,
  parseDrinkInput,
  parseIdParam,
  parsePagination,
  validateOrderDraft,
} from '../src/utils/validators.js';

describe('calculateDiscountedPrice()', () => {
  it('computes 0% discount accurately', () => {
    assert.equal(calculateDiscountedPrice(60, 0), 60);
  });

  it('computes 20% discount and rounds to integer THB', () => {
    assert.equal(calculateDiscountedPrice(65, 20), 52);
  });

  it('computes 100% discount as 0', () => {
    assert.equal(calculateDiscountedPrice(85, 100), 0);
  });

  it('throws RangeError for negative price or invalid discount', () => {
    assert.throws(() => calculateDiscountedPrice(-10, 0), RangeError);
    assert.throws(() => calculateDiscountedPrice(60, 120), RangeError);
  });
});

describe('describeQueue()', () => {
  it('describes empty queue', () => {
    assert.match(describeQueue(0), /ไม่มีคิว/);
  });

  it('describes short queue (1..3)', () => {
    assert.match(describeQueue(2), /คิวสั้น/);
  });

  it('describes medium queue (4..7)', () => {
    assert.match(describeQueue(5), /คิวปานกลาง/);
  });

  it('describes busy queue (8+)', () => {
    assert.match(describeQueue(9), /คิวหนาแน่น/);
  });
});

describe('validateOrderDraft() sweetness boundary tests', () => {
  const baseDraft = { drinkId: 1, customerName: 'สมชาย', quantity: 1, note: '' };

  for (const validValue of [0, 50, 100]) {
    it(`accepts sweetness = ${validValue}`, () => {
      const res = validateOrderDraft({ ...baseDraft, sweetness: validValue });
      assert.equal(res.valid, true);
      assert.deepEqual(res.errors, {});
    });
  }

  for (const invalidValue of [-1, 101, 3.5, '50', null, undefined]) {
    it(`rejects sweetness = ${String(invalidValue)}`, () => {
      const res = validateOrderDraft({ ...baseDraft, sweetness: invalidValue });
      assert.equal(res.valid, false);
      assert.ok(res.errors.sweetness);
    });
  }

  it('rejects customerName shorter than 2 chars', () => {
    const res = validateOrderDraft({ ...baseDraft, customerName: 'ก', sweetness: 50 });
    assert.equal(res.valid, false);
    assert.ok(res.errors.customerName);
  });

  it('rejects quantity outside 1..20', () => {
    assert.equal(validateOrderDraft({ ...baseDraft, sweetness: 50, quantity: 0 }).valid, false);
    assert.equal(validateOrderDraft({ ...baseDraft, sweetness: 50, quantity: 21 }).valid, false);
  });
});

describe('allowlist parsers (mass assignment & SQLi safety)', () => {
  it('strips unexpected fields on parseDrinkInput', () => {
    const parsed = parseDrinkInput({
      sku: 'cof-999',
      name: 'Cold Brew',
      nameTh: 'โคลด์บรูว์',
      category: 'coffee',
      price: 70,
      isAdmin: true,
      role: 'admin',
    });
    assert.equal(parsed.sku, 'COF-999');
    assert.equal('isAdmin' in parsed, false);
    assert.equal('role' in parsed, false);
  });

  it('rejects non-numeric id params', () => {
    assert.throws(() => parseIdParam('1; DROP TABLE drinks;'));
    assert.equal(parseIdParam('42'), 42);
  });

  it('falls back to safe sort column when unknown sort passed', () => {
    const p = parsePagination({ sort: 'price; DROP TABLE', order: 'DESC', limit: '999' });
    assert.equal(p.sortBy, 'id');
    assert.equal(p.sortDir, 'desc');
    assert.equal(p.limit, 100);
  });
});
