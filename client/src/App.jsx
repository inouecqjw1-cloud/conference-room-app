import { BrowserRouter, Routes, Route } from 'react-router-dom';
import BookingPage from './pages/BookingPage';
import AdminLoginPage from './pages/AdminLoginPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import AdminLayout from './components/AdminLayout';
import AdminBookingsPage from './pages/AdminBookingsPage';
import AdminUsersPage from './pages/AdminUsersPage';
import AdminPermissionsPage from './pages/AdminPermissionsPage'; // AdminPermissionsPageをインポート

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* ユーザー向け画面 */}
        <Route path="/" element={<BookingPage />} />
        
        {/* 管理者ログイン画面 */}
        <Route path="/admin/login" element={<AdminLoginPage />} />

        {/* 管理者向け画面 (サイドバー付き) */}
        <Route path="/admin" element={<AdminLayout />}>
          <Route path="dashboard" element={<AdminDashboardPage />} />
          <Route path="bookings" element={<AdminBookingsPage />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="permissions" element={<AdminPermissionsPage />} /> {/* この行を追加 */}
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;