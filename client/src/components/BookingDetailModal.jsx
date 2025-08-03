const formatDateTime = (isoString) => {
    if (!isoString) return '';
    const date = new Date(isoString);
    return date.toLocaleString('ja-JP', {
        year: 'numeric', month: 'long', day: 'numeric', weekday: 'short',
        hour: '2-digit', minute: '2-digit'
    });
};

export default function BookingDetailModal({ booking, onClose, onEdit, onDelete, onRemind }) {
    if (!booking) return null;

    const handleBackdropClick = (e) => {
        if (e.target === e.currentTarget) {
            onClose();
        }
    };

    return (
        <div 
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" 
            onClick={handleBackdropClick}
        >
            <div className="bg-white p-8 rounded-lg shadow-xl w-full max-w-lg" onClick={(e) => e.stopPropagation()}>
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-xl font-bold">予約の詳細</h2>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-800 text-2xl">&times;</button>
                </div>
                
                <table className="w-full text-sm">
                    <tbody>
                        <tr className="border-b"><th className="text-left font-semibold p-2 bg-gray-50 w-1/3">予約者</th><td className="p-2">{booking.user_name}</td></tr>
                        <tr className="border-b"><th className="text-left font-semibold p-2 bg-gray-50">会議室</th><td className="p-2">{booking.room_name}</td></tr>
                        <tr className="border-b"><th className="text-left font-semibold p-2 bg-gray-50">利用日時</th><td className="p-2">{formatDateTime(booking.start_time)}</td></tr>
                        <tr className="border-b"><th className="text-left font-semibold p-2 bg-gray-50">予約内容</th><td className="p-2 whitespace-pre-wrap">{booking.details || '特記事項なし'}</td></tr>
                    </tbody>
                </table>

                {/* ▼▼▼ ボタンを追加 ▼▼▼ */}
                <div className="flex justify-between items-center mt-8">
                    <div>
                        <button onClick={onDelete} className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700">予約取消</button>
                    </div>
                    <div className="flex gap-4">
                        <button onClick={onRemind} className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600">リマインド</button>
                        <button onClick={onEdit} className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">内容を編集</button>
                        <button onClick={onClose} className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300">閉じる</button>
                    </div>
                </div>
                {/* ▲▲▲ 追加ここまで ▲▲▲ */}
            </div>
        </div>
    );
}