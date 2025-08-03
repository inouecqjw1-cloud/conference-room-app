import { useState, useEffect } from 'react';
import BookingDetailModal from './BookingDetailModal';
import BookingEditModal from './BookingEditModal';

export default function BookingHistory() {
  const [bookings, setBookings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const fetchBookings = () => {
    setIsLoading(true);
    fetch('http://localhost:3001/api/bookings')
      .then(res => res.json())
      .then(data => {
        setBookings(data);
        setIsLoading(false);
      })
      .catch(err => {
        console.error("予約履歴の取得に失敗:", err);
        setIsLoading(false);
      });
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const formatDate = (isoString) => {
    const date = new Date(isoString);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}/${month}/${day}`;
  };
  const formatTime = (isoString) => {
    const date = new Date(isoString);
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
  };

  // モーダル関連の操作関数
  const handleBookingClick = (booking) => setSelectedBooking(booking);
  const handleCloseModal = () => setSelectedBooking(null);
  const handleOpenEditModal = () => setIsEditModalOpen(true);
  const handleCloseEditModal = () => setIsEditModalOpen(false);

  const handleDelete = async () => {
    if (!selectedBooking) return;
    if (window.confirm("この予約を本当にキャンセルしますか？")) {
        try {
            const response = await fetch(`http://localhost:3001/api/bookings/${selectedBooking.id}`, { method: 'DELETE' });
            if (response.ok) {
                alert('予約をキャンセルしました。');
                handleCloseModal();
                fetchBookings();
            } else {
                const result = await response.json();
                alert(`キャンセルに失敗しました: ${result.error}`);
            }
        } catch (err) {
            alert('キャンセル処理中にエラーが発生しました。');
        }
    }
  };

  // ▼▼▼ handleEdit関数を修正 ▼▼▼
  const handleEdit = () => {
    handleOpenEditModal();
  };
  // ▲▲▲ 修正ここまで ▲▲▲

  const handleSave = async (formData) => {
    if (!selectedBooking) return;
    try {
        const response = await fetch(`http://localhost:3001/api/bookings/${selectedBooking.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData),
        });
        if (response.ok) {
            alert('予約を更新しました。');
            handleCloseEditModal();
            handleCloseModal();
            fetchBookings();
        } else {
            const result = await response.json();
            alert(`更新に失敗しました: ${result.error}`);
        }
    } catch (err) {
        alert('更新処理中にエラーが発生しました。');
    }
  };

  const handleRemind = async () => {
    if (!selectedBooking) return;
    try {
        const response = await fetch(`http://localhost:3001/api/bookings/${selectedBooking.id}/remind`, { method: 'POST' });
        const result = await response.json();
        alert(result.message);
    } catch (err) {
        alert('リマインド処理中にエラーが発生しました。');
    }
  };

  return (
    <>
      <div className="bg-white p-8 rounded-lg shadow-lg max-w-4xl mx-auto mt-12">
        <h2 className="text-2xl font-bold mb-6 text-center">今後の予約一覧</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm text-left text-gray-500">
            <thead className="text-xs text-gray-700 uppercase bg-gray-50">
              <tr>
                <th scope="col" className="px-6 py-3">利用日</th>
                <th scope="col" className="px-6 py-3">時間</th>
                <th scope="col" className="px-6 py-3">会議室</th>
                <th scope="col" className="px-6 py-3">予約者</th>
                <th scope="col" className="px-6 py-3">予約内容</th>
                <th scope="col" className="px-6 py-3">操作</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan="6" className="text-center p-4">読み込み中...</td></tr>
              ) : bookings.length > 0 ? (
                bookings.map(booking => (
                  <tr key={booking.id} className="bg-white border-b hover:bg-gray-50">
                    <td className="px-6 py-4 font-medium text-gray-900 whitespace-nowrap">{formatDate(booking.start_time)}</td>
                    <td className="px-6 py-4">{formatTime(booking.start_time)} - {formatTime(booking.end_time)}</td>
                    <td className="px-6 py-4">{booking.room_name}</td>
                    <td className="px-6 py-4">{booking.user_name}</td>
                    <td className="px-6 py-4">{booking.details}</td>
                    <td className="px-6 py-4">
                      <button onClick={() => handleBookingClick(booking)} className="font-medium text-blue-600 hover:underline">
                        詳細
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan="6" className="text-center p-4">今後の予約はありません。</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      {/* モーダル呼び出し */}
      <BookingDetailModal 
          booking={selectedBooking} 
          onClose={handleCloseModal}
          onEdit={handleEdit}
          onDelete={handleDelete}
          onRemind={handleRemind}
      />
      {isEditModalOpen && (
          <BookingEditModal 
              booking={selectedBooking} 
              onSave={handleSave} 
              onCancel={handleCloseEditModal} 
          />
      )}
    </>
  );
}