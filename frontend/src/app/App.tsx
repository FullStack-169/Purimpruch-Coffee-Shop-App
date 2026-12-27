import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from '../features/auth/AuthContext';
import { Navbar } from '../shared/Navbar';
import { AppRoutes } from './routes';

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Navbar />
        <main id="main-content" className="container">
          <AppRoutes />
        </main>
        <footer className="site-footer">
          <div className="footer-inner">
            <span>PunPun Coffee · โครงการอ้างอิงรายวิชา DTI 201</span>
            <span>มหาวิทยาลัยธรรมศาสตร์ ศูนย์ลำปาง · React + Express 5 + PostgreSQL</span>
          </div>
        </footer>
      </AuthProvider>
    </BrowserRouter>
  );
}
