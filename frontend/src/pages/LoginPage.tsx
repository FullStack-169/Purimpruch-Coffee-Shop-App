import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../features/auth/AuthContext';
import { ApiClientError } from '../shared/apiClient';
import { ErrorMessage } from '../shared/ErrorMessage';

export function LoginPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register(email, displayName, password);
      }
      navigate('/queue');
    } catch (err: unknown) {
      setError(err instanceof ApiClientError ? err.problem.title : 'ไม่สามารถดำเนินการได้');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section style={{ maxWidth: '30rem' }} aria-labelledby="login-heading">
      <h1 id="login-heading" style={{ marginTop: 0, color: 'var(--coffee-dark)' }}>
        {mode === 'login' ? 'เข้าสู่ระบบ' : 'สมัครสมาชิกใหม่'}
      </h1>

      <form onSubmit={(e) => void handleSubmit(e)}>
        <fieldset>
          <legend>{mode === 'login' ? 'ข้อมูลบัญชีผู้ใช้' : 'สร้างบัญชีลูกค้า'}</legend>

          {mode === 'register' ? (
            <div className="field" style={{ marginBottom: '0.85rem' }}>
              <label htmlFor="auth-display-name">ชื่อที่แสดง</label>
              <input
                id="auth-display-name"
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </div>
          ) : null}

          <div className="field" style={{ marginBottom: '0.85rem' }}>
            <label htmlFor="auth-email">อีเมล</label>
            <input
              id="auth-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="auth-password">รหัสผ่าน</label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={8}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
        </fieldset>

        {error ? <ErrorMessage message={error} /> : null}

        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button type="submit" className="btn" disabled={submitting}>
            {submitting ? 'กำลังดำเนินการ...' : mode === 'login' ? 'เข้าสู่ระบบ' : 'สมัครสมาชิก'}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setMode(mode === 'login' ? 'register' : 'login');
              setError(null);
            }}
          >
            {mode === 'login' ? 'ยังไม่มีบัญชี? สมัครสมาชิก' : 'มีบัญชีแล้ว? เข้าสู่ระบบ'}
          </button>
        </div>
      </form>

      <aside className="alert alert-info" style={{ marginTop: '1.25rem', fontSize: '0.88rem' }}>
        <strong>บัญชีทดสอบ (เฉพาะโหมดพัฒนา USE_MEMORY_DB=true):</strong>
        <br />
        บาริสต้า: <code>barista@campuscoffee.local</code> / <code>Barista1234!</code>
        <br />
        ผู้จัดการ: <code>admin@campuscoffee.local</code> / <code>Admin1234!</code>
      </aside>
    </section>
  );
}
