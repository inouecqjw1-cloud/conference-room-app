import { useState } from 'react';
import BookingForm from '../components/BookingForm';
import BookingHistory from '../components/BookingHistory';
import CalendarView from '../components/CalendarView';

export default function BookingPage() {
  const [activeView, setActiveView] = useState('form');

  return (
    <div className="bg-slate-100 min-h-screen py-12">
      <main className="container mx-auto px-4">
        
        <div className="max-w-md mx-auto mb-8 p-1 bg-gray-200 rounded-lg flex justify-around">
          <button
            onClick={() => setActiveView('form')}
            className={`w-full py-2 rounded-md transition-colors ${activeView === 'form' ? 'bg-white shadow font-semibold' : 'text-gray-600'}`}
          >
            予約フォーム
          </button>
          <button
            onClick={() => setActiveView('calendar')}
            className={`w-full py-2 rounded-md transition-colors ${activeView === 'calendar' ? 'bg-white shadow font-semibold' : 'text-gray-600'}`}
          >
            予約カレンダー
          </button>
        </div>

        {activeView === 'form' ? (
          <>
            <BookingForm />
            <BookingHistory />
          </>
        ) : (
          <CalendarView />
        )}

      </main>

      {/* ▼▼▼ フローティングアクションボタンを追加 ▼▼▼ */}
      {/* md(768px)以上の画面幅では非表示 (md:hidden) */}
      <button
        onClick={() => setActiveView('form')}
        className="md:hidden fixed bottom-6 right-6 bg-blue-600 text-white w-16 h-16 rounded-full shadow-lg flex items-center justify-center text-2xl font-bold hover:bg-blue-700 transition-colors"
        aria-label="予約フォームを開く"
      >
        予約
      </button>
      {/* ▲▲▲ 追加ここまで ▲▲▲ */}

    </div>
  );
}