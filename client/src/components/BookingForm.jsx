import { useState, useEffect } from 'react';

export default function BookingForm() {
  const [formData, setFormData] = useState({
    userName: '',
    details: '',
    roomId: '',
    useDate: '',
    startTime: '',
    endTime: '',
    attendees: [],
    is_guest: false, // is_guestのstateを追加
  });
  
  const [rooms, setRooms] = useState([]);
  const [availableDates, setAvailableDates] = useState([]);
  const [startTimes, setStartTimes] = useState([]);
  const [endTimes, setEndTimes] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // (初期データ取得部分は変更なし)
    fetch('http://localhost:3001/api/rooms')
      .then(res => res.json())
      .then(data => {
        setRooms(data);
        if (data.length > 0) {
          setFormData(prev => ({ ...prev, roomId: data[0].id }));
        }
      });
    fetch('http://localhost:3001/api/employees')
        .then(res => res.json())
        .then(data => setEmployees(data));
    const dates = [];
    const today = new Date();
    const days = ['日', '月', '火', '水', '木', '金', '土'];
    for (let i = 0; i < 30; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() + i);
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const dayOfWeek = days[date.getDay()];
      dates.push({
        value: `${year}-${month}-${day}`,
        text: `${year}年${month}月${day}日 (${dayOfWeek})`
      });
    }
    setAvailableDates(dates);
    if (dates.length > 0) {
      setFormData(prev => ({ ...prev, useDate: dates[0].value }));
    }
  }, []);

  useEffect(() => {
    // (開始時間の取得部分は変更なし)
    if (formData.roomId && formData.useDate) {
      setIsLoading(true);
      setStartTimes([]);
      setEndTimes([]);
      setFormData(prev => ({...prev, startTime: '', endTime: ''}));
      fetch(`http://localhost:3001/api/available-start-times?roomId=${formData.roomId}&date=${formData.useDate}`)
        .then(res => res.json())
        .then(data => {
          if (Array.isArray(data)) {
            setStartTimes(data);
            if (data.length > 0) {
              setFormData(prev => ({ ...prev, startTime: data[0] }));
            }
          } else {
            setStartTimes([]);
          }
        })
        .finally(() => setIsLoading(false));
    }
  }, [formData.roomId, formData.useDate]);

  useEffect(() => {
    // (終了時間の取得部分は変更なし)
    if (formData.roomId && formData.useDate && formData.startTime) {
      setIsLoading(true);
      setEndTimes([]);
      setFormData(prev => ({...prev, endTime: ''}));
      const params = new URLSearchParams({
        roomId: formData.roomId,
        date: formData.useDate,
        startTime: formData.startTime
      });
      fetch(`http://localhost:3001/api/available-end-times?${params}`)
        .then(res => res.json())
        .then(data => {
          if (Array.isArray(data)) {
            setEndTimes(data);
            if (data.length > 0) {
              setFormData(prev => ({ ...prev, endTime: data[0] }));
            }
          } else {
            setEndTimes([]);
          }
        })
        .finally(() => setIsLoading(false));
    }
  }, [formData.startTime]);

  const handleInputChange = (e) => {
    const { id, value, type, checked } = e.target;
    // is_guestはcheckboxなので、checkedプロパティを見る
    const newValue = type === 'checkbox' ? checked : value;
    setFormData(prev => ({ ...prev, [id]: newValue }));
  };

  const handleAttendeeChange = (employeeId) => {
    setFormData(prev => {
      const currentAttendees = prev.attendees;
      if (currentAttendees.includes(employeeId)) {
        return { ...prev, attendees: currentAttendees.filter(id => id !== employeeId) };
      } else {
        return { ...prev, attendees: [...currentAttendees, employeeId] };
      }
    });
  };
  
  const handleSubmit = async (e) => {
    // (送信処理は変更なし)
    e.preventDefault();
    if (!formData.userName || !formData.endTime) {
      alert('お名前とすべての時間を選択してください。');
      return;
    }
    const selectedRoom = rooms.find(r => r.id === formData.roomId);
    const confirmation = window.confirm(
      `以下の内容で予約します。よろしいですか？\n\n` +
      `お名前: ${formData.userName}\n` +
      `会議室: ${selectedRoom ? selectedRoom.name : ''}\n` +
      `日時: ${formData.useDate} ${formData.startTime} - ${formData.endTime}`
    );
    if (confirmation) {
      setIsLoading(true);
      try {
        const response = await fetch('http://localhost:3001/api/bookings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData)
        });
        const result = await response.json();
        if (response.ok) {
          alert('予約が完了しました！');
          window.location.reload();
        } else {
          alert(`予約に失敗しました: ${result.error}`);
        }
      } catch (err) {
        alert('予約処理中にエラーが発生しました。');
      } finally {
        setIsLoading(false);
      }
    }
  };

  // 選択された通知メンバーの名前を取得
  const selectedEmployeeNames = formData.attendees.map(id => {
      const employee = employees.find(emp => emp.id === id);
      return employee ? employee.name : '';
  });

  return (
    <div className="bg-white p-8 rounded-lg shadow-lg max-w-2xl mx-auto">
      <h2 className="text-2xl font-bold mb-6 text-center">会議室予約</h2>
      <form onSubmit={handleSubmit}>
        <div className="mb-4">
          <label htmlFor="userName" className="block text-gray-700 font-semibold mb-2">お名前</label>
          <input type="text" id="userName" value={formData.userName} onChange={handleInputChange} className="w-full px-4 py-2 border rounded-lg" required />
        </div>
        <div className="mb-4">
          <label htmlFor="details" className="block text-gray-700 font-semibold mb-2">予約内容</label>
          <textarea id="details" value={formData.details} onChange={handleInputChange} rows="3" className="w-full px-4 py-2 border rounded-lg" placeholder="会議の目的などをご記入ください"></textarea>
        </div>

        {/* ▼▼▼ 来客トグルスイッチを追加 ▼▼▼ */}
        <div className="flex items-center justify-between mb-4">
            <label htmlFor="is_guest" className="text-gray-700 font-semibold">来客</label>
            <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" id="is_guest" checked={formData.is_guest} onChange={handleInputChange} className="sr-only peer" />
                <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                <span className="ml-3 text-sm font-medium text-gray-900">{formData.is_guest ? 'あり' : 'なし'}</span>
            </label>
        </div>
        {/* ▲▲▲ 追加ここまで ▲▲▲ */}

        <div className="mb-4">
          <label htmlFor="roomId" className="block text-gray-700 font-semibold mb-2">会議室</label>
          <select id="roomId" value={formData.roomId} onChange={handleInputChange} className="w-full px-4 py-2 border rounded-lg bg-white">
            {rooms.map(room => (<option key={room.id} value={room.id}>{room.name}</option>))}
          </select>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div>
            <label htmlFor="useDate" className="block text-gray-700 font-semibold mb-2">利用日</label>
            <select id="useDate" value={formData.useDate} onChange={handleInputChange} className="w-full px-4 py-2 border rounded-lg bg-white">
              {availableDates.map(date => (<option key={date.value} value={date.value}>{date.text}</option>))}
            </select>
          </div>
          <div>
            <label htmlFor="startTime" className="block text-gray-700 font-semibold mb-2">開始時間</label>
            <select id="startTime" value={formData.startTime} onChange={handleInputChange} className="w-full px-4 py-2 border rounded-lg bg-white" disabled={startTimes.length === 0 || isLoading}>
              {startTimes.length > 0 ? (startTimes.map(time => <option key={time} value={time}>{time}</option>)) : <option>--</option>}
            </select>
          </div>
          <div>
            <label htmlFor="endTime" className="block text-gray-700 font-semibold mb-2">終了時間</label>
            <select id="endTime" value={formData.endTime} onChange={handleInputChange} className="w-full px-4 py-2 border rounded-lg bg-white" disabled={endTimes.length === 0 || isLoading}>
              {endTimes.length > 0 ? (endTimes.map(time => <option key={time} value={time}>{time}</option>)) : <option>--</option>}
            </select>
          </div>
        </div>

        {/* ▼▼▼ 通知メンバー選択UIを修正 (タグ表示) ▼▼▼ */}
        <div className="mb-6">
          <label className="block text-gray-700 font-semibold mb-2">通知メンバー</label>
          <div className="flex flex-wrap gap-2 mb-2">
              {selectedEmployeeNames.map(name => (
                  <span key={name} className="bg-blue-100 text-blue-800 text-sm font-medium px-2.5 py-0.5 rounded">
                      {name}
                  </span>
              ))}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {employees.map(employee => (
              <div key={employee.id}>
                <input
                  type="checkbox"
                  id={`attendee-${employee.id}`}
                  checked={formData.attendees.includes(employee.id)}
                  onChange={() => handleAttendeeChange(employee.id)}
                  className="hidden peer"
                />
                <label
                  htmlFor={`attendee-${employee.id}`}
                  className="inline-block w-full text-center p-2 border rounded-lg cursor-pointer text-sm peer-checked:bg-blue-600 peer-checked:text-white peer-checked:border-blue-600 hover:bg-gray-100"
                >
                  {employee.name}
                </label>
              </div>
            ))}
          </div>
        </div>
        {/* ▲▲▲ 修正ここまで ▲▲▲ */}

        <div className="text-center">
          <button type="submit" className="w-full bg-blue-600 text-white font-bold py-3 px-6 rounded-lg hover:bg-blue-700 transition duration-300 disabled:bg-gray-400" disabled={isLoading}>
            {isLoading ? '処理中...' : '予約内容の確認へ'}
          </button>
        </div>
      </form>
    </div>
  );
}