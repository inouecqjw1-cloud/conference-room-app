import { useEffect } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';

// サイドバーのナビゲーションリンク
const adminLinks = [
  { name: 'ダッシュボード', path: '/admin/dashboard' },
  { name: '予約管理', path: '/admin/bookings' },
  { name: 'ユーザー管理', path: '/admin/users' },
  { name: '権限管理', path: '/admin/permissions' }, // この行を追加
];

export default function AdminLayout() {
  const navigate = useNavigate();

  useEffect(() => {
    const isLoggedIn = sessionStorage.getItem('isAdminLoggedIn');
    if (isLoggedIn !== 'true') {
      navigate('/admin/login');
    }
  }, [navigate]);

  const handleLogout = () => {
    sessionStorage.removeItem('isAdminLoggedIn');
    navigate('/admin/login');
  };

  return (
    <div className="flex h-screen bg-gray-100">
      {/* サイドバー */}
      <aside className="w-64 flex-shrink-0 bg-gray-800 text-white">
        <div className="p-4 text-xl font-bold border-b border-gray-700">管理者メニュー</div>
        <nav className="mt-4">
          {adminLinks.map(link => (
            <NavLink
              key={link.name}
              to={link.path}
              className={({ isActive }) =>
                `block px-4 py-3 hover:bg-gray-700 transition-colors ${isActive ? 'bg-gray-900' : ''}`
              }
            >
              {link.name}
            </NavLink>
          ))}
        </nav>
        <div className="absolute bottom-0 w-64 p-4">
           <a href="/" className="block text-center text-sm text-gray-400 hover:text-white">予約フォームへ戻る</a>
        </div>
      </aside>

      {/* メインコンテンツ */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="bg-white shadow-sm">
            <div className="flex justify-end items-center p-4">
                <button onClick={handleLogout} className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600 text-sm">
                    ログアウト
                </button>
            </div>
        </header>
        <main className="flex-1 overflow-x-hidden overflow-y-auto p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}