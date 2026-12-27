// src/repositories/postgres.repository.js
// DTI 201 Ch. 9: Parameterized SQL ($1, $2), RETURNING, allowlist sorting, and transactions.

import { hashSessionToken } from '../utils/security.js';
import { SORT_COLUMNS } from '../utils/validators.js';

const mapDrinkRow = (row) => {
  if (!row) return null;
  return {
    id: row.id,
    sku: row.sku,
    name: row.name,
    nameTh: row.name_th,
    category: row.category,
    price: row.price,
    description: row.description,
    available: row.available,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
};

const mapOrderRow = (row) => {
  if (!row) return null;
  return {
    id: row.id,
    orderCode: row.order_code,
    ticketNumber: row.ticket_number ?? `A-${String(row.id).padStart(3, '0')}`,
    userId: row.user_id,
    drinkId: row.drink_id,
    drinkName: row.drink_name ?? undefined,
    drinkNameTh: row.drink_name_th ?? undefined,
    customerName: row.customer_name,
    sweetness: row.sweetness,
    quantity: row.quantity,
    unitPrice: row.unit_price,
    discountPercent: row.discount_percent,
    totalPrice: row.total_price,
    note: row.note,
    status: row.status,
    idempotencyKey: row.idempotency_key,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
};

export function createPostgresRepository(pool) {
  return {
    mode: 'postgres',

    async healthCheck() {
      await pool.query('SELECT 1');
      return { ok: true, mode: 'postgres' };
    },

    // --- Drinks ---
    async listDrinks({ category, q, availableOnly, page = 1, limit = 20, sortBy = 'id', sortDir = 'asc' } = {}) {
      const conditions = [];
      const params = [];

      if (category) {
        params.push(category);
        conditions.push(`category = $${params.length}`);
      }
      if (availableOnly) {
        conditions.push('available = TRUE');
      }
      if (q) {
        params.push(`%${String(q).trim()}%`);
        const idx = params.length;
        conditions.push(`(name ILIKE $${idx} OR name_th ILIKE $${idx} OR sku ILIKE $${idx})`);
      }

      const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      const orderColumn = SORT_COLUMNS[sortBy] || 'id';
      const orderDirection = sortDir === 'desc' ? 'DESC' : 'ASC';

      const countRes = await pool.query(`SELECT COUNT(*)::int AS total FROM drinks ${whereSql}`, params);
      const total = countRes.rows[0].total;

      const offset = (page - 1) * limit;
      params.push(limit, offset);
      const dataRes = await pool.query(
        `SELECT id, sku, name, name_th, category, price, description, available, created_at, updated_at
         FROM drinks
         ${whereSql}
         ORDER BY ${orderColumn} ${orderDirection}
         LIMIT $${params.length - 1} OFFSET $${params.length}`,
        params
      );

      return {
        items: dataRes.rows.map(mapDrinkRow),
        total,
        page,
        limit,
      };
    },

    async findDrinkById(id) {
      const res = await pool.query(
        `SELECT id, sku, name, name_th, category, price, description, available, created_at, updated_at
         FROM drinks WHERE id = $1`,
        [id]
      );
      return mapDrinkRow(res.rows[0]);
    },

    async findDrinkBySku(sku) {
      const res = await pool.query(
        `SELECT id, sku, name, name_th, category, price, description, available, created_at, updated_at
         FROM drinks WHERE sku = $1`,
        [sku]
      );
      return mapDrinkRow(res.rows[0]);
    },

    async createDrink(data) {
      const res = await pool.query(
        `INSERT INTO drinks (sku, name, name_th, category, price, description, available)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id, sku, name, name_th, category, price, description, available, created_at, updated_at`,
        [data.sku, data.name, data.nameTh, data.category, data.price, data.description ?? '', data.available ?? true]
      );
      return mapDrinkRow(res.rows[0]);
    },

    async updateDrink(id, patch) {
      const columnMap = {
        sku: 'sku',
        name: 'name',
        nameTh: 'name_th',
        category: 'category',
        price: 'price',
        description: 'description',
        available: 'available',
      };
      const sets = [];
      const params = [];
      for (const [key, col] of Object.entries(columnMap)) {
        if (patch[key] !== undefined) {
          params.push(patch[key]);
          sets.push(`${col} = $${params.length}`);
        }
      }
      if (sets.length === 0) return this.findDrinkById(id);
      sets.push('updated_at = NOW()');
      params.push(id);

      const res = await pool.query(
        `UPDATE drinks SET ${sets.join(', ')}
         WHERE id = $${params.length}
         RETURNING id, sku, name, name_th, category, price, description, available, created_at, updated_at`,
        params
      );
      return mapDrinkRow(res.rows[0]);
    },

    async deleteDrink(id) {
      const res = await pool.query('DELETE FROM drinks WHERE id = $1 RETURNING id', [id]);
      return res.rowCount > 0;
    },

    // --- Users & Sessions ---
    async findUserByEmail(email) {
      const res = await pool.query(
        'SELECT id, email, display_name, password_hash, role, created_at FROM users WHERE email = $1',
        [email]
      );
      const row = res.rows[0];
      if (!row) return null;
      return {
        id: row.id,
        email: row.email,
        displayName: row.display_name,
        passwordHash: row.password_hash,
        role: row.role,
        createdAt: row.created_at,
      };
    },

    async findUserById(id) {
      const res = await pool.query(
        'SELECT id, email, display_name, role, created_at FROM users WHERE id = $1',
        [id]
      );
      const row = res.rows[0];
      if (!row) return null;
      return { id: row.id, email: row.email, displayName: row.display_name, role: row.role, createdAt: row.created_at };
    },

    async createUser({ email, displayName, passwordHash, role = 'customer' }) {
      const res = await pool.query(
        `INSERT INTO users (email, display_name, password_hash, role)
         VALUES ($1, $2, $3, $4)
         RETURNING id, email, display_name, role, created_at`,
        [email, displayName, passwordHash, role]
      );
      const row = res.rows[0];
      return { id: row.id, email: row.email, displayName: row.display_name, role: row.role, createdAt: row.created_at };
    },

    async createSession(rawToken, userId, ttlHours = 24) {
      const tokenHash = hashSessionToken(rawToken);
      const expiresAt = new Date(Date.now() + ttlHours * 3600_000).toISOString();
      await pool.query(
        'INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)',
        [tokenHash, userId, expiresAt]
      );
      return { tokenHash, expiresAt };
    },

    async findSessionWithUser(rawToken) {
      if (!rawToken) return null;
      const tokenHash = hashSessionToken(rawToken);
      const res = await pool.query(
        `SELECT u.id, u.email, u.display_name, u.role
         FROM sessions s
         JOIN users u ON u.id = s.user_id
         WHERE s.token_hash = $1 AND s.expires_at > NOW()`,
        [tokenHash]
      );
      const row = res.rows[0];
      if (!row) return null;
      return { id: row.id, email: row.email, displayName: row.display_name, role: row.role };
    },

    async deleteSession(rawToken) {
      if (!rawToken) return;
      await pool.query('DELETE FROM sessions WHERE token_hash = $1', [hashSessionToken(rawToken)]);
    },

    // --- Orders & Queue ---
    async findOrderByIdempotencyKey(key) {
      if (!key) return null;
      const res = await pool.query(
        `SELECT o.*, d.name AS drink_name, d.name_th AS drink_name_th, qt.ticket_number
         FROM orders o
         JOIN drinks d ON d.id = o.drink_id
         LEFT JOIN queue_tickets qt ON qt.order_id = o.id
         WHERE o.idempotency_key = $1`,
        [key]
      );
      return mapOrderRow(res.rows[0]);
    },

    async findOrderById(id) {
      const res = await pool.query(
        `SELECT o.*, d.name AS drink_name, d.name_th AS drink_name_th, qt.ticket_number
         FROM orders o
         JOIN drinks d ON d.id = o.drink_id
         LEFT JOIN queue_tickets qt ON qt.order_id = o.id
         WHERE o.id = $1`,
        [id]
      );
      return mapOrderRow(res.rows[0]);
    },

    async listOrders({ status, userId } = {}) {
      const conditions = [];
      const params = [];
      if (status) {
        params.push(status);
        conditions.push(`o.status = $${params.length}`);
      }
      if (userId !== undefined && userId !== null) {
        params.push(userId);
        conditions.push(`o.user_id = $${params.length}`);
      }
      const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      const res = await pool.query(
        `SELECT o.*, d.name AS drink_name, d.name_th AS drink_name_th, qt.ticket_number
         FROM orders o
         JOIN drinks d ON d.id = o.drink_id
         LEFT JOIN queue_tickets qt ON qt.order_id = o.id
         ${whereSql}
         ORDER BY o.created_at DESC
         LIMIT 200`,
        params
      );
      return res.rows.map(mapOrderRow);
    },

    async createOrderTransactional(orderData) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const tempCode = `CCQ-${Date.now().toString(36).toUpperCase()}-${Math.floor(Math.random() * 900 + 100)}`;
        const insertOrder = await client.query(
          `INSERT INTO orders (
             order_code, user_id, drink_id, customer_name, sweetness, quantity,
             unit_price, discount_percent, total_price, note, status, idempotency_key
           ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'queued',$11)
           RETURNING *`,
          [
            tempCode,
            orderData.userId ?? null,
            orderData.drinkId,
            orderData.customerName,
            orderData.sweetness,
            orderData.quantity,
            orderData.unitPrice,
            orderData.discountPercent ?? 0,
            orderData.totalPrice,
            orderData.note ?? '',
            orderData.idempotencyKey ?? null,
          ]
        );
        const orderRow = insertOrder.rows[0];
        const ticketNumber = `A-${String(orderRow.id).padStart(3, '0')}`;

        const posRes = await client.query(
          `SELECT COUNT(*)::int AS active_count FROM orders WHERE status IN ('queued', 'preparing')`
        );
        const position = Math.max(1, posRes.rows[0].active_count);

        await client.query(
          `INSERT INTO queue_tickets (order_id, ticket_number, position, estimated_wait_minutes)
           VALUES ($1, $2, $3, $4)`,
          [orderRow.id, ticketNumber, position, position * 3]
        );

        await client.query(
          `INSERT INTO order_status_events (order_id, from_status, to_status, changed_by_user_id)
           VALUES ($1, NULL, 'queued', $2)`,
          [orderRow.id, orderData.userId ?? null]
        );

        await client.query('COMMIT');
        return mapOrderRow({
          ...orderRow,
          ticket_number: ticketNumber,
          drink_name: orderData.drinkName,
          drink_name_th: orderData.drinkNameTh,
        });
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    },

    async updateOrderStatus(id, nextStatus, changedByUserId = null) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const currentRes = await client.query('SELECT status FROM orders WHERE id = $1 FOR UPDATE', [id]);
        if (currentRes.rowCount === 0) {
          await client.query('ROLLBACK');
          return null;
        }
        const fromStatus = currentRes.rows[0].status;
        const updRes = await client.query(
          `UPDATE orders SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *`,
          [nextStatus, id]
        );
        await client.query(
          `INSERT INTO order_status_events (order_id, from_status, to_status, changed_by_user_id)
           VALUES ($1, $2, $3, $4)`,
          [id, fromStatus, nextStatus, changedByUserId]
        );
        await client.query('COMMIT');
        return this.findOrderById(updRes.rows[0].id);
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    },

    async deleteOrder(id) {
      const res = await pool.query('DELETE FROM orders WHERE id = $1 RETURNING id', [id]);
      return res.rowCount > 0;
    },

    async getQueueSnapshot() {
      const res = await pool.query(
        `SELECT o.*, d.name AS drink_name, d.name_th AS drink_name_th, qt.ticket_number
         FROM orders o
         JOIN drinks d ON d.id = o.drink_id
         LEFT JOIN queue_tickets qt ON qt.order_id = o.id
         WHERE o.status IN ('queued', 'preparing', 'ready')
         ORDER BY o.created_at ASC`
      );
      return res.rows.map(mapOrderRow);
    },
  };
}
