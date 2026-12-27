// test/api.integration.test.js
// DTI 201 Ch. 11: Full HTTP integration test suite (run after `npm install` in backend/).

import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';

import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config/env.js';
import { createMemoryRepository } from '../src/repositories/memory.repository.js';

let server;
let baseUrl;

before(async () => {
  const config = loadConfig({ USE_MEMORY_DB: 'true', NODE_ENV: 'test', COOKIE_SECURE: 'false' });
  const repo = await createMemoryRepository({ seedDemoUsers: true });
  const app = createApp({ repo, config });
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

after(() => {
  server?.close();
});

describe('Campus Coffee Queue HTTP API', () => {
  it('GET /health returns 200 ok with X-Request-Id header', async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    assert.ok(res.headers.get('x-request-id'));
    const body = await res.json();
    assert.equal(body.status, 'ok');
  });

  it('GET /api/drinks returns seeded menu items with pagination meta', async () => {
    const res = await fetch(`${baseUrl}/api/drinks?page=1&limit=5`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.data.length, 5);
    assert.equal(body.meta.total, 12);
  });

  it('POST /api/orders returns 422 problem+json on invalid sweetness', async () => {
    const res = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ drinkId: 1, customerName: 'ทดสอบ', sweetness: 150 }),
    });
    assert.equal(res.status, 422);
    assert.match(res.headers.get('content-type') || '', /application\/problem\+json/);
    const problem = await res.json();
    assert.equal(problem.status, 422);
    assert.ok(problem.requestId);
    assert.ok(problem.errors?.sweetness);
  });

  it('POST /api/orders supports Idempotency-Key and returns Location header', async () => {
    const key = `http-idem-${Date.now()}`;
    const payload = { drinkId: 2, customerName: 'สุภาพร', sweetness: 50, quantity: 1 };
    const r1 = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
      body: JSON.stringify(payload),
    });
    assert.equal(r1.status, 201);
    assert.ok(r1.headers.get('location'));
    const b1 = await r1.json();

    const r2 = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
      body: JSON.stringify(payload),
    });
    assert.equal(r2.status, 200);
    assert.equal(r2.headers.get('idempotency-replayed'), 'true');
    const b2 = await r2.json();
    assert.equal(b1.data.id, b2.data.id);
  });

  it('POST /api/drinks requires barista/admin role (returns 401 when unauthenticated)', async () => {
    const res = await fetch(`${baseUrl}/api/drinks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sku: 'TST-001', name: 'Test', nameTh: 'ทดสอบ', category: 'coffee', price: 50 }),
    });
    assert.equal(res.status, 401);
  });

  it('GET /api/unknown returns 404 problem+json', async () => {
    const res = await fetch(`${baseUrl}/api/unknown`);
    assert.equal(res.status, 404);
    assert.match(res.headers.get('content-type') || '', /application\/problem\+json/);
  });
});
