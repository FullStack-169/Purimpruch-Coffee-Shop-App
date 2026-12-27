import { Navigate, Route, Routes } from 'react-router-dom';
import { AdminMenuPage } from '../pages/AdminMenuPage';
import { DrinkDetailPage } from '../pages/DrinkDetailPage';
import { LoginPage } from '../pages/LoginPage';
import { MenuPage } from '../pages/MenuPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { OrderPage } from '../pages/OrderPage';
import { QueuePage } from '../pages/QueuePage';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/menu" replace />} />
      <Route path="/menu" element={<MenuPage />} />
      <Route path="/menu/:drinkId" element={<DrinkDetailPage />} />
      <Route path="/orders" element={<OrderPage />} />
      <Route path="/orders/:orderId" element={<OrderPage />} />
      <Route path="/queue" element={<QueuePage />} />
      <Route path="/admin/menu" element={<AdminMenuPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
