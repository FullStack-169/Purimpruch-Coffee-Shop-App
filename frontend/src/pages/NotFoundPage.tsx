import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <section className="card" style={{ maxWidth: '34rem' }}>
      <h1 style={{ marginTop: 0, color: 'var(--coffee-dark)' }}>404 — ไม่พบหน้าที่ต้องการ</h1>
      <p>เส้นทางที่คุณเปิดอาจถูกย้ายหรือไม่มีอยู่ในระบบ</p>
      <Link to="/menu" className="btn">กลับไปหน้าเมนูเครื่องดื่ม</Link>
    </section>
  );
}
