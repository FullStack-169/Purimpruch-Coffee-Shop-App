# API Reference — Campus Coffee Queue

ทุก response ผิดพลาดส่งคืนด้วย `Content-Type: application/problem+json` ตามมาตรฐาน **RFC 9457**:
```json
{
  "type": "https://campus-coffee-queue.local/problems/validation-error",
  "title": "ข้อมูลคำขอไม่ถูกต้อง",
  "status": 422,
  "detail": "กรุณาตรวจสอบข้อมูลที่กรอกและลองใหม่อีกครั้ง",
  "requestId": "550e8400-e29b-41d4-a716-446655440000",
  "errors": { "sweetness": "ระดับความหวานต้องเป็นจำนวนเต็มระหว่าง 0 ถึง 100" }
}
```

## Endpoints

| Method | Path | สิทธิ์ | Status | คำอธิบาย |
|---|---|---|---|---|
| GET | `/health` | Public | 200 | ตรวจสอบสถานะเซิร์ฟเวอร์และฐานข้อมูล |
| POST | `/api/auth/register` | Public | 201, 409, 422 | สมัครสมาชิก (บังคับ role = `customer`) |
| POST | `/api/auth/login` | Public | 200, 401, 422 | เข้าสู่ระบบ ตั้ง HttpOnly session cookie |
| POST | `/api/auth/logout` | Public | 204 | ลบ session และล้าง cookie |
| GET | `/api/auth/me` | Auth | 200, 401 | ดึงข้อมูลผู้ใช้ปัจจุบัน |
| GET | `/api/drinks` | Public | 200 | ค้นหา กรอง (`category`, `q`, `available`) และแบ่งหน้า (`page`, `limit`, `sort`, `order`) |
| GET | `/api/drinks/:id` | Public | 200, 404, 422 | ดูรายละเอียดเมนูรายรายการ |
| POST | `/api/drinks` | `barista`, `admin` | 201, 401, 403, 409, 422 | เพิ่มเมนูใหม่ (คืน header `Location`) |
| PATCH | `/api/drinks/:id` | `barista`, `admin` | 200, 401, 403, 404, 409 | แก้ไขเมนูหรือสลับสถานะพร้อมขาย/หมด |
| DELETE | `/api/drinks/:id` | `admin` | 204, 401, 403, 404, 409 | ลบเมนูที่ไม่มีออเดอร์ค้าง |
| GET | `/api/orders` | User/Staff | 200 | ลูกค้าเห็นเฉพาะออเดอร์ตนเอง, พนักงานเห็นทั้งหมด |
| GET | `/api/orders/:orderId` | Owner/Staff | 200, 403, 404 | ป้องกัน BOLA สำหรับออเดอร์ที่มีเจ้าของ |
| POST | `/api/orders` | Public/Auth | 201, 200 (replay), 409, 422 | สั่งเครื่องดื่ม รองรับ header `Idempotency-Key` |
| PATCH | `/api/orders/:orderId` | Owner (cancel) / Staff | 200, 403, 404, 409 | เปลี่ยนสถานะตาม State Machine |
| DELETE | `/api/orders/:orderId` | Owner/Staff | 204, 403, 404, 409 | ลบออเดอร์ที่ไม่ได้กำลังชง/พร้อมรับ |
| GET | `/api/queue` | Public | 200 | กระดานคิวสาธารณะ (ไม่เปิดเผยอีเมลผู้ใช้) |
