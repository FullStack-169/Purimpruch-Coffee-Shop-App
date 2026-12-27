# Data Dictionary — Campus Coffee Queue (PostgreSQL)

การแปลงชื่อฟิลด์ใน Repository Layer: Database ใช้ `snake_case` และ API JSON ใช้ `camelCase`

## 1. ตาราง `drinks` (`001_create_drinks.sql`)
| Column | Type | Constraint | คำอธิบาย |
|---|---|---|---|
| `id` | `INTEGER` | PK, IDENTITY | รหัสเมนู |
| `sku` | `VARCHAR(32)` | NOT NULL, UNIQUE | รหัสสินค้า เช่น `COF-001` |
| `name` | `VARCHAR(120)` | NOT NULL | ชื่อภาษาอังกฤษ |
| `name_th` | `VARCHAR(120)` | NOT NULL | ชื่อภาษาไทย |
| `category` | `VARCHAR(40)` | CHECK (`coffee`, `tea`, `cocoa`, `bakery`) | หมวดหมู่ |
| `price` | `INTEGER` | CHECK (`0..5000`) | ราคาต่อหน่วย (บาท) |
| `description` | `TEXT` | NOT NULL DEFAULT `''` | คำอธิบายเมนู |
| `available` | `BOOLEAN` | NOT NULL DEFAULT `TRUE` | สถานะพร้อมขาย |
| `created_at` / `updated_at` | `TIMESTAMPTZ` | NOT NULL | เวลาสร้าง/แก้ไข |

## 2. ตาราง `users` & `sessions` (`002_create_users.sql`)
- `users`: `id`, `email` (UNIQUE), `display_name`, `password_hash` (`scrypt:<salt>:<hex>`), `role` (`customer`, `barista`, `admin`), `created_at`
- `sessions`: `token_hash` (`CHAR(64)` SHA-256 ของ opaque token), `user_id` (FK CASCADE), `expires_at`, `created_at`

## 3. ตาราง `orders` (`003_create_orders.sql`)
- `id`, `order_code` (UNIQUE), `user_id` (FK SET NULL), `drink_id` (FK RESTRICT), `customer_name`
- `sweetness`: `INTEGER` CHECK (`0..100`)
- `quantity`: `INTEGER` CHECK (`1..20`)
- `unit_price`, `discount_percent`, `total_price`
- `status`: CHECK (`queued`, `preparing`, `ready`, `completed`, `cancelled`)
- `idempotency_key`: UNIQUE (ป้องกันสั่งซ้ำ)
- Indexes: `orders_drink_created_idx (drink_id, created_at DESC)`, `orders_status_created_idx (status, created_at ASC)`

## 4. ตาราง `queue_tickets` & `order_status_events` (`004_create_order_items_and_queue.sql`)
- `queue_tickets`: เลขบัตรคิวรายวัน (`UNIQUE (queue_date, ticket_number)`), ลำดับคิว และเวลารอโดยประมาณ
- `order_status_events`: บันทึก audit trail การเปลี่ยนสถานะออเดอร์ทุกครั้ง (`from_status`, `to_status`, `changed_by_user_id`, `changed_at`)
