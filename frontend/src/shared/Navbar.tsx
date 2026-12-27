import { NavLink } from 'react-router-dom';
import { useAuth } from '../features/auth/AuthContext';

export function Navbar() {
  const { user, logout } = useAuth();
  const isStaff = user?.role === 'barista' || user?.role === 'admin';

  return (
    <header className="site-header">
      <div className="header-inner">
        <NavLink to="/menu" className="brand">
          <span className="brand-mark" aria-hidden="true">PP</span>
          <span>PunPun Coffee</span>
        </NavLink>

        <nav aria-label="เมนูหลัก">
          <ul className="nav-list">
            <li>
              <NavLink to="/menu" className="nav-link">เมนูเครื่องดื่ม</NavLink>
            </li>
            <li>
              <NavLink to="/orders" className="nav-link">สั่งเครื่องดื่ม</NavLink>
            </li>
            <li>
              <NavLink to="/queue" className="nav-link">กระดานคิว</NavLink>
            </li>
            {isStaff ? (
              <li>
                <NavLink to="/admin/menu" className="nav-link">จัดการเมนู</NavLink>
              </li>
            ) : null}
            {user ? (
              <li>
                <button
                  type="button"
                  className="nav-link"
                  style={{ background: 'transparent', cursor: 'pointer' }}
                  onClick={() => {
                    void logout();
                  }}
                >
                  ออกจากระบบ ({user.displayName})
                </button>
              </li>
            ) : (
              <li>
                <NavLink to="/login" className="nav-link">เข้าสู่ระบบ</NavLink>
              </li>
            )}
          </ul>
        </nav>
      </div>
    </header>
  );
}
