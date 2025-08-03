import { useEffect, useState } from 'react';

// 統計情報を表示するカードのコンポーネント
function StatCard({ title, value, color }) {
    return (
        <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-sm font-medium text-gray-500">{title}</h3>
            <p className={`mt-2 text-3xl font-bold ${color || 'text-gray-900'}`}>{value}</p>
        </div>
    );
}

export default function AdminDashboardPage() {
    const [stats, setStats] = useState(null);
    const [recentBookings, setRecentBookings] = useState([]);

    useEffect(() => {
        // 統計情報を取得
        fetch('http://localhost:3001/api/admin/stats')
            .then(res => res.json())
            .then(data => setStats(data))
            .catch(err => console.error("統計情報の取得に失敗:", err));

        // 最新の予約を取得
        fetch('http://localhost:3001/api/admin/recent-bookings')
            .then(res => res.json())
            .then(data => setRecentBookings(data))
            .catch(err => console.error("最新の予約取得に失敗:", err));
    }, []);
    
    // 日付と時刻をフォーマットするヘルパー関数
    const formatDateTime = (isoString) => {
        if (!isoString) return '';
        const date = new Date(isoString);
        return date.toLocaleString('ja-JP', {
            year: 'numeric', month: 'short', day: 'numeric',
            hour: '2-digit', minute: '2-digit'
        });
    };

    return (
        <div>
            <h1 className="text-2xl font-bold mb-6">ダッシュボード</h1>
            {/* 統計カード */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <StatCard title="総予約数" value={stats ? `${stats.totalBookings} 件` : '...'} color="text-blue-600" />
                <StatCard title="今月の予約数" value={stats ? `${stats.thisMonthBookings} 件` : '...'} color="text-green-600" />
                <StatCard title="最多利用会議室" value={stats ? stats.topRoomName : '...'} color="text-purple-600" />
                <StatCard title="会議室総数" value={stats ? `${stats.roomCount} 室` : '...'} color="text-orange-600" />
            </div>

            {/* 最新の予約テーブル */}
            <div className="bg-white p-6 rounded-lg shadow">
                <h2 className="text-lg font-semibold mb-4">最新の予約 (5件)</h2>
                <div className="overflow-x-auto">
                    <table className="min-w-full text-sm text-left">
                        <thead className="bg-gray-50 text-gray-600">
                            <tr>
                                <th className="px-4 py-2">利用日時</th>
                                <th className="px-4 py-2">会議室</th>
                                <th className="px-4 py-2">予約者</th>
                            </tr>
                        </thead>
                        <tbody>
                            {recentBookings.length > 0 ? (
                                recentBookings.map(booking => (
                                    <tr key={booking.id} className="border-b">
                                        <td className="px-4 py-2">{formatDateTime(booking.start_time)}</td>
                                        <td className="px-4 py-2">{booking.room_name}</td>
                                        <td className="px-4 py-2">{booking.user_name}</td>
                                    </tr>
                                ))
                            ) : (
                                <tr><td colSpan="3" className="text-center py-4">予約データはありません。</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}