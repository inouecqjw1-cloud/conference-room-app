import { useState, useEffect } from 'react';

// 日付と時刻をフォーマットする関数
const formatDateTime = (isoString) => {
    if (!isoString) return '';
    const date = new Date(isoString);
    return date.toLocaleString('ja-JP', {
        year: 'numeric', month: 'short', day: 'numeric',
        hour: '2-digit', minute: '2-digit'
    });
};

// ▼▼▼ 予約編集モーダルコンポーネントを追加 ▼▼▼
function BookingEditModal({ booking, onSave, onCancel }) {
    const [formData, setFormData] = useState({ userName: '', details: '', roomId: '', useDate: '', startTime: '', endTime: '' });
    const [rooms, setRooms] = useState([]);
    const [startTimes, setStartTimes] = useState([]);
    const [endTimes, setEndTimes] = useState([]);

    // 初期データの読み込み
    useEffect(() => {
        // 全会議室リストを取得
        fetch('http://localhost:3001/api/rooms')
            .then(res => res.json())
            .then(data => setRooms(data));

        // 編集対象の予約情報をフォームにセット
        if (booking) {
            const startDate = new Date(booking.start_time);
            setFormData({
                userName: booking.user_name || '',
                details: booking.details || '',
                roomId: booking.room_id || '',
                useDate: startDate.toISOString().split('T')[0],
                startTime: `${String(startDate.getHours()).padStart(2, '0')}:${String(startDate.getMinutes()).padStart(2, '0')}`,
                endTime: '',
            });
        }
    }, [booking]);

    // 開始時間の取得
    useEffect(() => {
        if (formData.roomId && formData.useDate) {
            setStartTimes([]);
            setEndTimes([]);
            const params = new URLSearchParams({ roomId: formData.roomId, date: formData.useDate, bookingId: booking.id });
            fetch(`http://localhost:3001/api/available-start-times?${params}`)
                .then(res => res.json())
                .then(data => setStartTimes(data));
        }
    }, [formData.roomId, formData.useDate, booking.id]);

    // 終了時間の取得
    useEffect(() => {
        if (formData.roomId && formData.useDate && formData.startTime) {
            setEndTimes([]);
            const params = new URLSearchParams({ roomId: formData.roomId, date: formData.useDate, startTime: formData.startTime, bookingId: booking.id });
            fetch(`http://localhost:3001/api/available-end-times?${params}`)
                .then(res => res.json())
                .then(data => {
                    setEndTimes(data);
                    if (data.length > 0) {
                        setFormData(prev => ({ ...prev, endTime: data[0] }));
                    }
                });
        }
    }, [formData.startTime, booking.id]);


    const handleChange = (e) => {
        const { id, value } = e.target;
        setFormData(prev => ({ ...prev, [id]: value }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        onSave(formData);
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white p-8 rounded-lg shadow-xl w-full max-w-2xl">
                <h2 className="text-xl font-bold mb-6">予約情報の編集</h2>
                <form onSubmit={handleSubmit}>
                    {/* フォーム項目 */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="mb-4">
                            <label htmlFor="userName" className="block text-gray-700 font-semibold mb-2">予約者</label>
                            <input type="text" id="userName" value={formData.userName} onChange={handleChange} className="w-full px-4 py-2 border rounded-lg" required />
                        </div>
                        <div className="mb-4">
                            <label htmlFor="roomId" className="block text-gray-700 font-semibold mb-2">会議室</label>
                            <select id="roomId" value={formData.roomId} onChange={handleChange} className="w-full px-4 py-2 border rounded-lg bg-white">
                                {rooms.map(room => <option key={room.id} value={room.id}>{room.name}</option>)}
                            </select>
                        </div>
                    </div>
                    <div className="mb-4">
                        <label htmlFor="details" className="block text-gray-700 font-semibold mb-2">予約内容</label>
                        <textarea id="details" value={formData.details} onChange={handleChange} rows="3" className="w-full px-4 py-2 border rounded-lg"></textarea>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                        <div>
                            <label htmlFor="useDate" className="block text-gray-700 font-semibold mb-2">利用日</label>
                            <input type="date" id="useDate" value={formData.useDate} onChange={handleChange} className="w-full px-4 py-2 border rounded-lg bg-white" />
                        </div>
                        <div>
                            <label htmlFor="startTime" className="block text-gray-700 font-semibold mb-2">開始時間</label>
                            <select id="startTime" value={formData.startTime} onChange={handleChange} className="w-full px-4 py-2 border rounded-lg bg-white" disabled={startTimes.length === 0}>
                                {startTimes.map(time => <option key={time} value={time}>{time}</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="endTime" className="block text-gray-700 font-semibold mb-2">終了時間</label>
                            <select id="endTime" value={formData.endTime} onChange={handleChange} className="w-full px-4 py-2 border rounded-lg bg-white" disabled={endTimes.length === 0}>
                                {endTimes.map(time => <option key={time} value={time}>{time}</option>)}
                            </select>
                        </div>
                    </div>
                    <div className="flex justify-end gap-4 mt-8">
                        <button type="button" onClick={onCancel} className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300">キャンセル</button>
                        <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">更新</button>
                    </div>
                </form>
            </div>
        </div>
    );
}
// ▲▲▲ 追加ここまで ▲▲▲


export default function AdminBookingsPage() {
    const [bookings, setBookings] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingBooking, setEditingBooking] = useState(null);

    const fetchAllBookings = () => {
        setIsLoading(true);
        fetch('http://localhost:3001/api/admin/all-bookings')
            .then(res => res.json())
            .then(data => { setBookings(data); setIsLoading(false); })
            .catch(err => { console.error("全予約履歴の取得に失敗:", err); setIsLoading(false); });
    };

    useEffect(() => {
        fetchAllBookings();
    }, []);

    const handleOpenModal = (booking) => {
        setEditingBooking(booking);
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setEditingBooking(null);
    };

    const handleSaveBooking = async (formData) => {
        if (!editingBooking) return;
        try {
            const response = await fetch(`http://localhost:3001/api/bookings/${editingBooking.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData),
            });
            if (response.ok) {
                alert('予約を更新しました。');
                fetchAllBookings();
                handleCloseModal();
            } else {
                const result = await response.json();
                alert(`更新に失敗しました: ${result.error}`);
            }
        } catch (err) {
            alert('更新処理中にエラーが発生しました。');
        }
    };

    const handleCancel = async (bookingId) => {
        if (window.confirm("この予約を本当にキャンセルしますか？")) {
            try {
                const response = await fetch(`http://localhost:3001/api/bookings/${bookingId}`, { method: 'DELETE' });
                if (response.ok) {
                    alert('予約をキャンセルしました。');
                    fetchAllBookings();
                } else {
                    const result = await response.json();
                    alert(`キャンセルに失敗しました: ${result.error}`);
                }
            } catch (err) {
                alert('キャンセル処理中にエラーが発生しました。');
            }
        }
    };

    return (
        <div>
            <h1 className="text-2xl font-bold mb-6">予約管理</h1>
            <div className="bg-white p-6 rounded-lg shadow">
                <div className="overflow-x-auto">
                    <table className="min-w-full text-sm text-left">
                        <thead className="bg-gray-50 text-gray-600">
                            <tr>
                                <th className="px-4 py-2">利用日時</th>
                                <th className="px-4 py-2">会議室</th>
                                <th className="px-4 py-2">予約者</th>
                                <th className="px-4 py-2">予約内容</th>
                                <th className="px-4 py-2">操作</th>
                            </tr>
                        </thead>
                        <tbody>
                            {isLoading ? (
                                <tr><td colSpan="5" className="text-center py-4">読み込み中...</td></tr>
                            ) : bookings.map(booking => (
                                <tr key={booking.id} className="border-b">
                                    <td className="px-4 py-2">{formatDateTime(booking.start_time)}</td>
                                    <td className="px-4 py-2">{booking.room_name}</td>
                                    <td className="px-4 py-2">{booking.user_name}</td>
                                    <td className="px-4 py-2">{booking.details}</td>
                                    <td className="px-4 py-2 space-x-2">
                                        <button onClick={() => handleOpenModal(booking)} className="font-medium text-blue-600 hover:underline">編集</button>
                                        <button onClick={() => handleCancel(booking.id)} className="font-medium text-red-600 hover:underline">削除</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
            {isModalOpen && <BookingEditModal booking={editingBooking} onSave={handleSaveBooking} onCancel={handleCloseModal} />}
        </div>
    );
}