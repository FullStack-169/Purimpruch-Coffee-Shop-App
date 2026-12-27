-- development.sql
-- Seed data: 12 campus coffee menu items (from Porphiang dataset) + sample queue orders

INSERT INTO drinks (sku, name, name_th, category, price, description, available) VALUES
  ('COF-001', 'Espresso', 'เอสเปรสโซ', 'coffee', 50, 'ช็อตกาแฟคั่วเข้ม หอมกรุ่น เข้มข้นเต็มรส', TRUE),
  ('COF-002', 'Latte', 'ลาเต้', 'coffee', 60, 'เอสเปรสโซผสานนมสดนุ่มละมุน ดื่มง่าย', TRUE),
  ('COF-003', 'Mocha', 'มอคค่า', 'coffee', 60, 'กาแฟเข้มข้นผสมช็อกโกแลตพรีเมียมและนมสด', TRUE),
  ('COF-004', 'Americano', 'อเมริกาโน่', 'coffee', 55, 'เอสเปรสโซเติมน้ำสะอาด สดชื่นไม่หวาน', TRUE),
  ('COF-005', 'Cappuccino', 'คาปูชิโน่', 'coffee', 60, 'กาแฟหอมเข้ม ท็อปด้วยฟองนมนุ่มละเอียด', TRUE),
  ('COF-006', 'Caramel Macchiato', 'คาราเมลมัคคิอาโต้', 'coffee', 65, 'นมสดวานิลลา ราดช็อตกาแฟและซอสคาราเมล', TRUE),
  ('TEA-001', 'Matcha Latte', 'มัทฉะลาเต้', 'tea', 65, 'มัทฉะแท้จากญี่ปุ่น ชงคู่กับนมสดหอมมัน', TRUE),
  ('TEA-002', 'Thai Tea', 'ชาไทย', 'tea', 50, 'ชาไทยเข้มข้นสูตรเฉพาะ หอมกลิ่นใบชา', TRUE),
  ('COC-001', 'Iced Cocoa', 'โกโก้เย็น', 'cocoa', 55, 'โกโก้เข้มข้นหวานมันกำลังดี เย็นชื่นใจ', FALSE),
  ('TEA-003', 'Honey Lemon Tea', 'ชามะนาวน้ำผึ้ง', 'tea', 55, 'ชาดำหอมกรุ่น ตัดรสเปรี้ยวหวานจากน้ำผึ้งมะนาว', TRUE),
  ('BAK-001', 'Plain Croissant', 'ครัวซองต์เนยสด', 'bakery', 65, 'อบใหม่กรอบนอกนุ่มใน หอมเนยฝรั่งเศส', TRUE),
  ('BAK-002', 'Basque Burnt Cheesecake', 'ชีสเค้กหน้าไหม้', 'bakery', 85, 'เนื้อเนียนนุ่มละลายในปาก หอมกลิ่นคาราเมลไหม้อ่อนๆ', TRUE)
ON CONFLICT (sku) DO NOTHING;

-- Sample development orders referencing drinks by sku
INSERT INTO orders (order_code, drink_id, customer_name, sweetness, quantity, unit_price, discount_percent, total_price, note, status, idempotency_key)
SELECT
  v.order_code,
  d.id,
  v.customer_name,
  v.sweetness,
  v.quantity,
  d.price,
  0,
  d.price * v.quantity,
  v.note,
  v.status,
  v.order_code
FROM (VALUES
  ('CCQ-1001', 'COF-004', 'สมชาย', 0, 1, 'ไม่ใส่น้ำแข็งเพิ่ม', 'completed'),
  ('CCQ-1002', 'COF-002', 'นภา', 50, 1, 'แยกน้ำแข็ง', 'completed'),
  ('CCQ-1003', 'TEA-001', 'กิตติ', 25, 2, 'นมโอ๊ตถ้ามี', 'ready'),
  ('CCQ-1004', 'COF-006', 'พิมพ์ชนก', 75, 1, '', 'preparing'),
  ('CCQ-1005', 'TEA-002', 'ธนกร', 50, 1, 'หวานกำลังดี', 'queued'),
  ('CCQ-1006', 'COF-001', 'วราภรณ์', 0, 1, 'ดับเบิลช็อต', 'queued'),
  ('CCQ-1007', 'BAK-001', 'ปิยะ', 0, 2, 'อุ่นร้อน', 'queued'),
  ('CCQ-1008', 'COF-005', 'อรัญญา', 50, 1, '', 'queued')
) AS v(order_code, sku, customer_name, sweetness, quantity, note, status)
JOIN drinks d ON d.sku = v.sku
ON CONFLICT (order_code) DO NOTHING;
