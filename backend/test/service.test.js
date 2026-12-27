// test/service.test.js
// DTI 201 Ch. 10 & Ch. 11: Service-level tests for idempotency, BOLA, RBAC, and auth (zero external deps).

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { loadConfig } from '../src/config/env.js';
import { createMemoryRepository } from '../src/repositories/memory.repository.js';
import { createAuthService } from '../src/services/auth.service.js';
import { createDrinkService } from '../src/services/drink.service.js';
import { createOrderService } from '../src/services/order.service.js';
import { createQueueService } from '../src/services/queue.service.js';
import { ConflictError, ForbiddenError, NotFoundError, UnauthorizedError } from '../src/utils/errors.js';

async function setup() {
  const config = loadConfig({ USE_MEMORY_DB: 'true', NODE_ENV: 'test' });
  const repo = await createMemoryRepository({ seedDemoUsers: true });
  return {
    repo,
    config,
    authService: createAuthService(repo, config),
    drinkService: createDrinkService(repo),
    orderService: createOrderService(repo),
    queueService: createQueueService(repo),
  };
}

describe('Auth & Session Service', () => {
  it('registers a customer, hashes password, and resolves session token', async () => {
    const { authService, repo } = await setup();
    const { user, token } = await authService.register({
      email: 'newbie@campus.edu',
      displayName: 'นิสิตใหม่',
      password: 'Password123!',
      role: 'admin', // privilege escalation attempt must be ignored
    });
    assert.equal(user.role, 'customer');
    const resolved = await authService.getUserFromToken(token);
    assert.equal(resolved.email, 'newbie@campus.edu');
    const stored = await repo.findUserByEmail('newbie@campus.edu');
    assert.ok(stored.passwordHash.startsWith('scrypt:'));
    assert.notEqual(stored.passwordHash, 'Password123!');
  });

  it('returns generic 401 on wrong password or unknown email', async () => {
    const { authService } = await setup();
    await assert.rejects(
      () => authService.login({ email: 'missing@campus.edu', password: 'wrong' }),
      (err) => err instanceof UnauthorizedError && err.status === 401
    );
    await assert.rejects(
      () => authService.login({ email: 'student@campuscoffee.local', password: 'wrong' }),
      (err) => err instanceof UnauthorizedError && err.status === 401
    );
  });
});

describe('Order Service (Idempotency, Conflict, State Transitions & BOLA)', () => {
  it('replays existing order when Idempotency-Key is reused', async () => {
    const { orderService } = await setup();
    const key = 'order-key-001';
    const first = await orderService.createOrder(
      { drinkId: 1, customerName: 'อรทัย', sweetness: 50, quantity: 2 },
      { idempotencyKey: key }
    );
    const second = await orderService.createOrder(
      { drinkId: 1, customerName: 'อรทัย', sweetness: 50, quantity: 2 },
      { idempotencyKey: key }
    );
    assert.equal(first.replayed, false);
    assert.equal(second.replayed, true);
    assert.equal(first.order.id, second.order.id);
    assert.equal(first.order.totalPrice, 100);
  });

  it('returns 409 Conflict when ordering a sold-out drink (Iced Cocoa)', async () => {
    const { drinkService, orderService } = await setup();
    const list = await drinkService.listDrinks({ q: 'Iced Cocoa' });
    const cocoa = list.data[0];
    assert.equal(cocoa.available, false);
    await assert.rejects(
      () => orderService.createOrder({ drinkId: cocoa.id, customerName: 'สมศักดิ์', sweetness: 50 }),
      (err) => err instanceof ConflictError && err.status === 409
    );
  });

  it('blocks BOLA: another customer cannot view or cancel someone else order', async () => {
    const { authService, orderService } = await setup();
    const owner = (await authService.register({
      email: 'alice@campus.edu',
      displayName: 'Alice',
      password: 'Password123!',
    })).user;
    const other = (await authService.register({
      email: 'bob@campus.edu',
      displayName: 'Bob',
      password: 'Password123!',
    })).user;

    const { order } = await orderService.createOrder(
      { drinkId: 2, customerName: 'Alice', sweetness: 25 },
      { user: owner }
    );

    // Owner can read
    const found = await orderService.getOrder(order.id, owner);
    assert.equal(found.id, order.id);

    // Bob cannot read or cancel
    await assert.rejects(
      () => orderService.getOrder(order.id, other),
      (err) => err instanceof ForbiddenError && err.status === 403
    );
    await assert.rejects(
      () => orderService.updateOrderStatus(order.id, { status: 'cancelled' }, other),
      (err) => err instanceof ForbiddenError && err.status === 403
    );
  });

  it('allows barista to advance queue status and rejects invalid transitions', async () => {
    const { authService, orderService, queueService } = await setup();
    const { user: barista } = await authService.login({
      email: 'barista@campuscoffee.local',
      password: 'Barista1234!',
    });
    const { order } = await orderService.createOrder(
      { drinkId: 2, customerName: 'วิชัย', sweetness: 50 },
      { user: null }
    );

    // Invalid jump queued -> completed
    await assert.rejects(
      () => orderService.updateOrderStatus(order.id, { status: 'completed' }, barista),
      (err) => err instanceof ConflictError && err.status === 409
    );

    const preparing = await orderService.updateOrderStatus(order.id, { status: 'preparing' }, barista);
    assert.equal(preparing.status, 'preparing');

    const ready = await orderService.updateOrderStatus(order.id, { status: 'ready' }, barista);
    assert.equal(ready.status, 'ready');

    const board = await queueService.getQueueBoard();
    assert.ok(board.ready.some((item) => item.orderId === order.id));
  });

  it('returns 404 for unknown drink id', async () => {
    const { drinkService } = await setup();
    await assert.rejects(
      () => drinkService.getDrink(9999),
      (err) => err instanceof NotFoundError && err.status === 404
    );
  });
});
