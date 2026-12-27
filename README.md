# PunPun Coffee (DTI 201 Full-Stack Project)
**ผู้จัดทำ:** Purimpruch Khwandamrong (6809610121)

เว็บแอปพลิเคชันสั่งเครื่องดื่มและจัดคิวรับแก้ว พัฒนาด้วย React + TypeScript + Express 5 + PostgreSQL (พร้อมโหมดทดลอง `USE_MEMORY_DB=true`)

## โครงสร้างหลัก
- `frontend/` — หน้าเมนู, รายละเอียดเมนู, ฟอร์มสั่งเครื่องดื่ม (ความหวาน 0–100%), กระดานคิว และหน้าจัดการเมนูสำหรับบาริสต้า
- `backend/` — Express 5 API แบบแยกชั้น (`routes` → `controllers` → `services` → `repositories`), SQL migrations (`db/migrations/`), seed data 12 เมนู และ unit/service tests
- `docs/` — เอกสาร `API.md` และ `DataDictionary.md`

## วิธีรันโปรเจกต์
### 1. Backend (พอร์ต 3001)
```bash
cd backend
npm install
USE_MEMORY_DB=true npm run dev   # macOS / Linux / Git Bash
```
Windows (PowerShell):
```powershell
cd backend
npm install
$env:USE_MEMORY_DB="true"; npm run dev
```

### 2. Frontend (พอร์ต 5173)
```bash
cd frontend
npm install
npm run dev
```

## การรันทดสอบ
```bash
cd backend
npm test
```

## บัญชีทดสอบ (เฉพาะ `USE_MEMORY_DB=true`)
- บาริสต้า: `barista@campuscoffee.local` / `Barista1234!`
- ผู้จัดการ: `admin@campuscoffee.local` / `Admin1234!`
- ลูกค้า: `student@campuscoffee.local` / `Student1234!`
