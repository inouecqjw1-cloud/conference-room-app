import { useState, useEffect, useRef } from 'react';
import BookingDetailModal from './BookingDetailModal';
import BookingEditModal from './BookingEditModal';

// 日付と時刻をフォーマットする関数
const formatTime = (isoString) => {
    if (!isoString) return '';
    const date = new Date(isoString);
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
};

export default function CalendarView() {
    const [rooms, setRooms] = useState([]);
    const [bookings, setBookings] = useState([]);
    const [days, setDays] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedBooking, setSelectedBooking] = useState(null);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [currentRoomIndex, setCurrentRoomIndex] = useState(0);
    
    // スワイプアニメーション用のstateとref
    const [offsetX, setOffsetX] = useState(0);
    const [isSwiping, setIsSwiping] = useState(false);
    const touchStartX = useRef(0);
    const containerRef = useRef(null);

    const fetchCalendarData = () => {
        setIsLoading(true);
        const today = new Date();
        const calendarDays = [];
        const dayNames = ['日', '月', '火', '水', '木', '金', '土'];
        for (let i = 0; i < 30; i++) {
            const date = new Date(today);
            date.setDate(today.getDate() + i);
            calendarDays.push({
                date,
                display: `${date.getMonth() + 1}/${date.getDate()}(${dayNames[date.getDay()]})`,
                isWeekend: date.getDay() === 0 || date.getDay() === 6,
            });
        }
        setDays(calendarDays);
        const startDate = calendarDays[0].date.toISOString().split('T')[0];
        const endDate = new Date(calendarDays[calendarDays.length - 1].date);
        endDate.setDate(endDate.getDate() + 1);
        const endDateString = endDate.toISOString().split('T')[0];
        Promise.all([
            fetch('http://localhost:3001/api/rooms'),
            fetch(`http://localhost:3001/api/bookings?startDate=${startDate}&endDate=${endDateString}`)
        ])
        .then(([roomsRes, bookingsRes]) => 
            Promise.all([roomsRes.json(), bookingsRes.json()])
        )
        .then(([roomsData, bookingsData]) => {
            setRooms(roomsData);
            setBookings(bookingsData);
            setIsLoading(false);
        })
        .catch(err => {
            console.error("カレンダーデータの取得に失敗:", err);
            setIsLoading(false);
        });
    };

    useEffect(() => {
        fetchCalendarData();
    }, []);

    const getBookingsForCell = (date, roomId) => {
        const dateString = date.toISOString().split('T')[0];
        return bookings.filter(b => 
            b.room_id === roomId && 
            new Date(b.start_time).toISOString().split('T')[0] === dateString
        );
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
                    fetchCalendarData();
                } else {
                    const result = await response.json();
                    alert(`キャンセルに失敗しました: ${result.error}`);
                }
            } catch (err) {
                alert('キャンセル処理中にエラーが発生しました。');
            }
        }
    };
    const handleEdit = () => {
        handleOpenEditModal();
    };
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
                fetchCalendarData();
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

    // スワイプ操作の関数
    const handleNextRoom = () => {
        setCurrentRoomIndex((prevIndex) => (prevIndex + 1) % (rooms.length || 1));
    };
    const handlePrevRoom = () => {
        setCurrentRoomIndex((prevIndex) => (prevIndex - 1 + (rooms.length || 1)) % (rooms.length || 1));
    };
    const handleTouchStart = (e) => {
        touchStartX.current = e.touches[0].clientX;
        setIsSwiping(true);
    };
    const handleTouchMove = (e) => {
        if (!isSwiping) return;
        const currentX = e.touches[0].clientX;
        const diffX = currentX - touchStartX.current;
        setOffsetX(diffX);
    };
    const handleTouchEnd = (e) => {
        setIsSwiping(false);
        const containerWidth = containerRef.current ? containerRef.current.offsetWidth : 300;
        if (offsetX < -containerWidth * 0.3) {
            handleNextRoom();
        } else if (offsetX > containerWidth * 0.3) {
            handlePrevRoom();
        }
        setOffsetX(0);
    };


    if (isLoading) {
        return <div className="text-center p-8">カレンダーを読み込み中...</div>;
    }

    return (
        <>
            <div className="bg-white p-4 md:p-8 rounded-lg shadow-lg max-w-7xl mx-auto mt-12">
                <h2 className="text-2xl font-bold mb-6 text-center">予約状況カレンダー</h2>
                
                {/* PC用表示 */}
                <div className="hidden md:block overflow-x-auto">
                    <table className="min-w-full border-collapse border border-gray-300">
                        <thead className="bg-gray-100 sticky top-0 z-10">
                            <tr>
                                <th className="border border-gray-300 p-2 w-28 sticky left-0 bg-gray-100">日付</th>
                                {rooms.map(room => (
                                    <th key={room.id} className="border border-gray-300 p-2 min-w-[150px]">{room.name}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {days.map(day => (
                                <tr key={day.display} className={day.isWeekend ? 'bg-gray-50' : ''}>
                                    <td className="border border-gray-300 p-2 font-semibold text-center sticky left-0 bg-white md:bg-gray-50">{day.display}</td>
                                    {rooms.map(room => (
                                        <td key={room.id} className="border border-gray-300 p-1 align-top h-24">
                                            {getBookingsForCell(day.date, room.id).map(booking => (
                                                <div 
                                                    key={booking.id} 
                                                    className="bg-blue-100 border-l-4 border-blue-500 rounded p-1 mb-1 text-xs cursor-pointer hover:bg-blue-200"
                                                    onClick={() => handleBookingClick(booking)}
                                                >
                                                    <p className="font-bold">{formatTime(booking.start_time)} - {formatTime(booking.end_time)}</p>
                                                    <p className="font-semibold">{booking.user_name}</p>
                                                    <p className="text-gray-600 truncate">{booking.details}</p>
                                                </div>
                                            ))}
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* モバイル用表示 */}
                <div className="md:hidden">
                    <div className="flex justify-between items-center p-2 bg-gray-100 rounded-lg mb-4 sticky top-0 z-10">
                        <button onClick={handlePrevRoom} className="px-3 py-1 text-lg">&lt;</button>
                        <div className="text-center">
                            <p className="font-bold">{rooms[currentRoomIndex]?.name || '読み込み中...'}</p>
                            <div className="flex justify-center mt-1">
                                {rooms.map((_, index) => (
                                    <span key={index} className={`h-2 w-2 mx-1 rounded-full ${index === currentRoomIndex ? 'bg-blue-600' : 'bg-gray-300'}`}></span>
                                ))}
                            </div>
                        </div>
                        <button onClick={handleNextRoom} className="px-3 py-1 text-lg">&gt;</button>
                    </div>

                    <div className="flex">
                        <div className="w-20 flex-shrink-0">
                            {days.map(day => (
                                <div key={day.display} className={`p-2 font-semibold text-center border-b border-r min-h-[6rem] flex items-center justify-center ${day.isWeekend ? 'bg-gray-50' : ''}`}>
                                    {day.display}
                                </div>
                            ))}
                        </div>

                        <div className="flex-grow overflow-hidden" ref={containerRef}>
                            <div
                                className="flex"
                                style={{
                                    width: rooms.length > 0 ? `${rooms.length * 100}%` : '100%',
                                    transform: `translateX(calc(-${currentRoomIndex * (100 / (rooms.length || 1))}% + ${offsetX}px))`,
                                    transition: isSwiping ? 'none' : 'transform 0.3s ease-in-out',
                                }}
                                onTouchStart={handleTouchStart}
                                onTouchMove={handleTouchMove}
                                onTouchEnd={handleTouchEnd}
                            >
                                {rooms.map(room => (
                                    <div key={room.id} className="w-full flex-shrink-0">
                                        {days.map(day => (
                                            <div key={day.display} className="p-1 min-h-[6rem] border-b">
                                                {getBookingsForCell(day.date, room.id).map(booking => (
                                                    <div 
                                                        key={booking.id} 
                                                        className="bg-blue-100 border-l-4 border-blue-500 rounded p-1 mb-1 text-xs cursor-pointer hover:bg-blue-200"
                                                        onClick={() => handleBookingClick(booking)}
                                                    >
                                                        <p className="font-bold">{formatTime(booking.start_time)} - {formatTime(booking.end_time)}</p>
                                                        <p className="font-semibold">{booking.user_name}</p>
                                                        <p className="text-gray-600 truncate">{booking.details}</p>
                                                    </div>
                                                ))}
                                            </div>
                                        ))}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            {/* モーダル呼び出し */}
            <BookingDetailModal booking={selectedBooking} onClose={handleCloseModal} onEdit={handleEdit} onDelete={handleDelete} onRemind={handleRemind} />
            {isEditModalOpen && <BookingEditModal booking={selectedBooking} onSave={handleSave} onCancel={handleCloseEditModal} />}
        </>
    );
}