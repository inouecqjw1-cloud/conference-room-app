require('dotenv').config();

const { Pool } = require('pg');
const express = require('express');
const cors = require('cors');
const { google } = require('googleapis');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const bcrypt = require('bcrypt');

const app = express();
const PORT = 3001;

const KEY_FILE_NAME = 'booking-app-server-467805-0487fdec5b83.json';
const KEY_FILE_PATH = path.join(__dirname, KEY_FILE_NAME);

const SCOPES = ['https://www.googleapis.com/auth/calendar'];
const auth = new google.auth.GoogleAuth({ keyFile: KEY_FILE_PATH, scopes: SCOPES });
const calendar = google.calendar({ version: 'v3', auth });

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_DATABASE,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
});

app.use(cors());
app.use(express.json());

app.get('/api/employees', async (req, res) => {
  try {
    const result = await pool.query('SELECT id, name FROM employees ORDER BY name ASC');
    res.json(result.rows);
  } catch (err) {
    console.error('Employee fetch error:', err);
    res.status(500).json({ error: '社員情報の取得に失敗しました。' });
  }
});

app.get('/api/available-start-times', async (req, res) => {
  const { roomId, date, bookingId } = req.query;
  if (!roomId || !date) return res.status(400).json({ error: '会議室と日付を指定してください' });
  try {
    const roomResult = await pool.query('SELECT calendar_id FROM rooms WHERE id = $1', [roomId]);
    if (roomResult.rows.length === 0) return res.status(404).json({ error: '指定された会議室が見つかりません' });
    const calendarId = roomResult.rows[0].calendar_id;
    const timeMin = new Date(date); timeMin.setHours(0, 0, 0, 0);
    const timeMax = new Date(date); timeMax.setHours(23, 59, 59, 999);
    
    const eventsResponse = await calendar.events.list({
      calendarId: calendarId, timeMin: timeMin.toISOString(), timeMax: timeMax.toISOString(),
      singleEvents: true, orderBy: 'startTime',
    });

    const busySlots = eventsResponse.data.items
      .filter(event => !bookingId || !event.description || !event.description.includes(bookingId))
      .map(event => ({
        start: new Date(event.start.dateTime), end: new Date(event.end.dateTime),
      }));

    const availableTimes = [];
    for (let hour = 9; hour < 18; hour++) {
      for (let minute = 0; minute < 60; minute += 30) {
        if (hour === 17 && minute === 30) continue;
        const slotStart = new Date(date); slotStart.setHours(hour, minute, 0, 0);
        const isBusy = busySlots.some(busy => slotStart >= busy.start && slotStart < busy.end);
        if (!isBusy) {
          availableTimes.push(`${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`);
        }
      }
    }
    res.json(availableTimes);
  } catch (err) {
    res.status(500).json({ error: '空き時間の取得中にエラーが発生しました' });
  }
});

app.get('/api/available-end-times', async (req, res) => {
  const { roomId, date, startTime, bookingId } = req.query;
  if (!roomId || !date || !startTime) {
    return res.status(400).json({ error: '会議室、日付、開始時間を指定してください' });
  }
  try {
    const roomResult = await pool.query('SELECT calendar_id FROM rooms WHERE id = $1', [roomId]);
    if (roomResult.rows.length === 0) return res.status(404).json({ error: '指定された会議室が見つかりません' });
    const calendarId = roomResult.rows[0].calendar_id;
    const [startHour, startMinute] = startTime.split(':').map(Number);
    const timeMin = new Date(date);
    timeMin.setHours(startHour, startMinute, 0, 0);
    const timeMax = new Date(date);
    timeMax.setHours(23, 59, 59, 999);
    
    const eventsResponse = await calendar.events.list({
      calendarId: calendarId, timeMin: timeMin.toISOString(), timeMax: timeMax.toISOString(),
      singleEvents: true, orderBy: 'startTime',
    });

    const otherEvents = eventsResponse.data.items
      .filter(event => !bookingId || !event.description || !event.description.includes(bookingId));

    const nextEventStart = otherEvents.length > 0 ? new Date(otherEvents[0].start.dateTime) : null;
    const upperBoundary = new Date(date);
    upperBoundary.setHours(18, 0, 0, 0);
    const limit = nextEventStart && nextEventStart < upperBoundary ? nextEventStart : upperBoundary;
    const availableTimes = [];
    let currentTime = new Date(timeMin.getTime() + 30 * 60 * 1000);
    while (currentTime <= limit) {
      const hour = currentTime.getHours();
      const minute = currentTime.getMinutes();
      availableTimes.push(`${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`);
      currentTime.setMinutes(currentTime.getMinutes() + 30);
    }
    res.json(availableTimes);
  } catch (err) {
    res.status(500).json({ error: '終了時間の取得中にエラーが発生しました' });
  }
});

app.get('/api/rooms', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM rooms ORDER BY name ASC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/available-start-times', async (req, res) => {
  const { roomId, date } = req.query;
  if (!roomId || !date) return res.status(400).json({ error: '会議室と日付を指定してください' });
  try {
    const roomResult = await pool.query('SELECT calendar_id FROM rooms WHERE id = $1', [roomId]);
    if (roomResult.rows.length === 0) return res.status(404).json({ error: '指定された会議室が見つかりません' });
    const calendarId = roomResult.rows[0].calendar_id;
    const timeMin = new Date(date); timeMin.setHours(0, 0, 0, 0);
    const timeMax = new Date(date); timeMax.setHours(23, 59, 59, 999);
    const eventsResponse = await calendar.events.list({
      calendarId: calendarId, timeMin: timeMin.toISOString(), timeMax: timeMax.toISOString(),
      singleEvents: true, orderBy: 'startTime',
    });
    const busySlots = eventsResponse.data.items.map(event => ({
      start: new Date(event.start.dateTime), end: new Date(event.end.dateTime),
    }));
    const availableTimes = [];
    for (let hour = 9; hour < 18; hour++) {
      for (let minute = 0; minute < 60; minute += 30) {
        if (hour === 17 && minute === 30) continue;
        const slotStart = new Date(date); slotStart.setHours(hour, minute, 0, 0);
        const isBusy = busySlots.some(busy => slotStart >= busy.start && slotStart < busy.end);
        if (!isBusy) {
          availableTimes.push(`${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`);
        }
      }
    }
    res.json(availableTimes);
  } catch (err) {
    res.status(500).json({ error: '空き時間の取得中にエラーが発生しました' });
  }
});

app.get('/api/available-end-times', async (req, res) => {
  const { roomId, date, startTime } = req.query;
  if (!roomId || !date || !startTime) {
    return res.status(400).json({ error: '会議室、日付、開始時間を指定してください' });
  }
  try {
    const roomResult = await pool.query('SELECT calendar_id FROM rooms WHERE id = $1', [roomId]);
    if (roomResult.rows.length === 0) return res.status(404).json({ error: '指定された会議室が見つかりません' });
    const calendarId = roomResult.rows[0].calendar_id;
    const [startHour, startMinute] = startTime.split(':').map(Number);
    const timeMin = new Date(date);
    timeMin.setHours(startHour, startMinute, 0, 0);
    const timeMax = new Date(date);
    timeMax.setHours(23, 59, 59, 999);
    const eventsResponse = await calendar.events.list({
      calendarId: calendarId, timeMin: timeMin.toISOString(), timeMax: timeMax.toISOString(),
      singleEvents: true, orderBy: 'startTime',
    });
    const nextEventStart = eventsResponse.data.items.length > 0 ? new Date(eventsResponse.data.items[0].start.dateTime) : null;
    const upperBoundary = new Date(date);
    upperBoundary.setHours(18, 0, 0, 0);
    const limit = nextEventStart && nextEventStart < upperBoundary ? nextEventStart : upperBoundary;
    const availableTimes = [];
    let currentTime = new Date(timeMin.getTime() + 30 * 60 * 1000);
    while (currentTime <= limit) {
      const hour = currentTime.getHours();
      const minute = currentTime.getMinutes();
      availableTimes.push(`${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`);
      currentTime.setMinutes(currentTime.getMinutes() + 30);
    }
    res.json(availableTimes);
  } catch (err) {
    res.status(500).json({ error: '終了時間の取得中にエラーが発生しました' });
  }
});

app.get('/api/bookings', async (req, res) => {
  const { startDate, endDate } = req.query;
  try {
    let query;
    let queryParams = [];
    if (startDate && endDate) {
      query = `
        SELECT b.id, b.user_name, b.details, b.start_time, b.end_time, b.room_id, r.name as room_name
        FROM bookings b
        JOIN rooms r ON b.room_id = r.id
        WHERE b.start_time BETWEEN $1 AND $2
        ORDER BY b.start_time ASC;
      `;
      queryParams = [startDate, endDate];
    } else {
      query = `
        SELECT b.id, b.user_name, b.details, b.start_time, b.end_time, r.name as room_name
        FROM bookings b
        JOIN rooms r ON b.room_id = r.id
        WHERE b.start_time >= date_trunc('day', NOW() AT TIME ZONE 'Asia/Tokyo')
        ORDER BY b.start_time ASC;
      `;
    }
    const result = await pool.query(query, queryParams);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: '予約情報の取得中にエラーが発生しました。' });
  }
});

app.post('/api/bookings', async (req, res) => {
  const { userName, details, roomId, useDate, startTime, endTime, attendees, is_guest } = req.body; // is_guestを受け取る
  if (!userName || !roomId || !useDate || !startTime || !endTime) {
    return res.status(400).json({ error: '必須項目が不足しています' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const bookingId = `bkid-${uuidv4()}`;
    const startDateTime = new Date(`${useDate}T${startTime}`);
    const endDateTime = new Date(`${useDate}T${endTime}`);
    
    // is_guest列を追加
    const insertQuery = `
      INSERT INTO bookings (id, user_name, details, room_id, start_time, end_time, is_guest)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
    `;
    await client.query(insertQuery, [bookingId, userName, details, roomId, startDateTime, endDateTime, is_guest]);

    const roomResult = await client.query('SELECT name, calendar_id FROM rooms WHERE id = $1', [roomId]);
    const room = roomResult.rows[0];
    
    // Googleカレンダーのタイトルに来客情報を追加
    const summary = is_guest ? `【来客】${userName}` : `【予約】${userName}`;

    await calendar.events.insert({
      calendarId: room.calendar_id,
      requestBody: {
        summary: summary,
        description: `予約内容: ${details || '特記事項なし'}\n予約ID: ${bookingId}`,
        start: { dateTime: startDateTime.toISOString(), timeZone: 'Asia/Tokyo' },
        end: { dateTime: endDateTime.toISOString(), timeZone: 'Asia/Tokyo' },
      },
    });
    await client.query('COMMIT');
    
    // sendChatworkNotification({ room, attendees, userName, useDate, startTime, endTime, details });

    res.status(201).json({ success: true, message: '予約が完了しました。' });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Booking Error:', err);
    res.status(500).json({ error: '予約処理中にエラーが発生しました。' });
  } finally {
    client.release();
  }
});

app.delete('/api/bookings/:id', async (req, res) => {
  const { id } = req.params;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const bookingResult = await client.query('SELECT room_id FROM bookings WHERE id = $1', [id]);
    if (bookingResult.rows.length === 0) {
      return res.status(404).json({ error: '指定された予約が見つかりません' });
    }
    const { room_id } = bookingResult.rows[0];
    const roomResult = await client.query('SELECT calendar_id FROM rooms WHERE id = $1', [room_id]);
    const { calendar_id } = roomResult.rows[0];
    const eventsResponse = await calendar.events.list({
      calendarId: calendar_id,
      q: id,
      singleEvents: true,
    });
    if (eventsResponse.data.items.length > 0) {
      const eventId = eventsResponse.data.items[0].id;
      await calendar.events.delete({
        calendarId: calendar_id,
        eventId: eventId,
      });
    }
    await client.query('DELETE FROM bookings WHERE id = $1', [id]);
    await client.query('COMMIT');
    res.status(200).json({ success: true, message: '予約をキャンセルしました。' });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: 'キャンセル処理中にエラーが発生しました。' });
  } finally {
    client.release();
  }
});

app.post('/api/admin/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'メールアドレスとパスワードを入力してください。' });
  }
  try {
    const result = await pool.query('SELECT * FROM admins WHERE email = $1', [email]);
    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'メールアドレスまたはパスワードが違います。' });
    }
    const admin = result.rows[0];
    const isMatch = await bcrypt.compare(password, admin.password_hash);
    if (isMatch) {
      res.json({ success: true, message: 'ログインに成功しました。' });
    } else {
      res.status(401).json({ error: 'メールアドレスまたはパスワードが違います。' });
    }
  } catch (err) {
    res.status(500).json({ error: 'ログイン処理中にエラーが発生しました。' });
  }
});

app.get('/api/admin/stats', async (req, res) => {
  try {
    const totalBookingsRes = await pool.query('SELECT COUNT(*) FROM bookings');
    const thisMonthBookingsRes = await pool.query(
      "SELECT COUNT(*) FROM bookings WHERE date_trunc('month', start_time AT TIME ZONE 'Asia/Tokyo') = date_trunc('month', NOW() AT TIME ZONE 'Asia/Tokyo')"
    );
    const roomCountRes = await pool.query('SELECT COUNT(*) FROM rooms');
    
    const topRoomRes = await pool.query(`
      SELECT r.name, COUNT(b.id) as count
      FROM bookings b
      JOIN rooms r ON b.room_id = r.id
      GROUP BY r.name
      ORDER BY count DESC
      LIMIT 1;
    `);

    res.json({
      totalBookings: totalBookingsRes.rows[0].count,
      thisMonthBookings: thisMonthBookingsRes.rows[0].count,
      roomCount: roomCountRes.rows[0].count,
      topRoomName: topRoomRes.rows.length > 0 ? topRoomRes.rows[0].name : 'データなし',
    });
  } catch (err) {
    res.status(500).json({ error: '統計情報の取得に失敗しました。' });
  }
});

app.get('/api/admin/recent-bookings', async (req, res) => {
    try {
        const query = `
            SELECT b.id, b.user_name, b.start_time, r.name as room_name
            FROM bookings b
            JOIN rooms r ON b.room_id = r.id
            ORDER BY b.created_at DESC
            LIMIT 5;
        `;
        const result = await pool.query(query);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: '最新の予約取得に失敗しました。' });
    }
});

app.get('/api/admin/all-bookings', async (req, res) => {
  try {
    const query = `
      SELECT
        b.id, b.user_name, b.details, b.start_time, b.end_time, r.name as room_name
      FROM bookings b
      JOIN rooms r ON b.room_id = r.id
      ORDER BY b.start_time DESC;
    `;
    const result = await pool.query(query);
    res.json(result.rows);
  } catch (err) {
    console.error('Admin all bookings fetch error:', err);
    res.status(500).json({ error: '全予約履歴の取得に失敗しました。' });
  }
});

app.get('/api/admin/users', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM employees ORDER BY name ASC');
    res.json(result.rows);
  } catch (err) {
    console.error('Users fetch error:', err);
    res.status(500).json({ error: 'ユーザー情報の取得に失敗しました。' });
  }
});

app.post('/api/admin/users', async (req, res) => {
  const { name, chatwork_id, chatwork_room_id } = req.body;
  if (!name) {
    return res.status(400).json({ error: '氏名は必須です。' });
  }
  try {
    const query = 'INSERT INTO employees (name, chatwork_id, chatwork_room_id) VALUES ($1, $2, $3) RETURNING *';
    const result = await pool.query(query, [name, chatwork_id, chatwork_room_id]);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('User add error:', err);
    res.status(500).json({ error: 'ユーザーの追加に失敗しました。' });
  }
});

app.put('/api/admin/users/:id', async (req, res) => {
  const { id } = req.params;
  const { name, chatwork_id, chatwork_room_id } = req.body;
  if (!name) {
    return res.status(400).json({ error: '氏名は必須です。' });
  }
  try {
    const query = 'UPDATE employees SET name = $1, chatwork_id = $2, chatwork_room_id = $3 WHERE id = $4 RETURNING *';
    const result = await pool.query(query, [name, chatwork_id, chatwork_room_id, id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: '指定されたユーザーが見つかりません。' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error('User update error:', err);
    res.status(500).json({ error: 'ユーザーの更新に失敗しました。' });
  }
});

app.delete('/api/admin/users/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query('DELETE FROM employees WHERE id = $1', [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ error: '指定されたユーザーが見つかりません。' });
    }
    res.status(204).send();
  } catch (err) {
    console.error('User delete error:', err);
    res.status(500).json({ error: 'ユーザーの削除に失敗しました。' });
  }
});

app.get('/api/admin/admins', async (req, res) => {
  try {
    const result = await pool.query('SELECT id, name, email FROM admins ORDER BY name ASC');
    res.json(result.rows);
  } catch (err) {
    console.error('Admins fetch error:', err);
    res.status(500).json({ error: '管理者情報の取得に失敗しました。' });
  }
});

app.post('/api/admin/admins', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: '氏名、メールアドレス、パスワードは必須です。' });
  }
  try {
    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);
    
    const query = 'INSERT INTO admins (name, email, password_hash, password_salt) VALUES ($1, $2, $3, $4) RETURNING id, name, email';
    const result = await pool.query(query, [name, email, password_hash, salt]);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Admin add error:', err);
    res.status(500).json({ error: '管理者の追加に失敗しました。メールアドレスが重複している可能性があります。' });
  }
});

app.put('/api/admin/admins/:id', async (req, res) => {
  const { id } = req.params;
  const { name, email, password } = req.body;
  if (!name || !email) {
    return res.status(400).json({ error: '氏名とメールアドレスは必須です。' });
  }
  try {
    if (password) {
      const salt = await bcrypt.genSalt(10);
      const password_hash = await bcrypt.hash(password, salt);
      const query = 'UPDATE admins SET name = $1, email = $2, password_hash = $3, password_salt = $4 WHERE id = $5 RETURNING id, name, email';
      const result = await pool.query(query, [name, email, password_hash, salt, id]);
      res.json(result.rows[0]);
    } else {
      const query = 'UPDATE admins SET name = $1, email = $2 WHERE id = $3 RETURNING id, name, email';
      const result = await pool.query(query, [name, email, id]);
      res.json(result.rows[0]);
    }
  } catch (err) {
    console.error('Admin update error:', err);
    res.status(500).json({ error: '管理者の更新に失敗しました。' });
  }
});

app.delete('/api/admin/admins/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query('DELETE FROM admins WHERE id = $1', [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ error: '指定された管理者が見つかりません。' });
    }
    res.status(204).send();
  } catch (err) {
    console.error('Admin delete error:', err);
    res.status(500).json({ error: '管理者の削除に失敗しました。' });
  }
});

app.put('/api/bookings/:id', async (req, res) => {
  const { id } = req.params;
  const { userName, details, roomId, useDate, startTime, endTime } = req.body;
  if (!userName || !roomId || !useDate || !startTime || !endTime) {
    return res.status(400).json({ error: '必須項目が不足しています' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const startDateTime = new Date(`${useDate}T${startTime}`);
    const endDateTime = new Date(`${useDate}T${endTime}`);
    const updateQuery = `
      UPDATE bookings 
      SET user_name = $1, details = $2, room_id = $3, start_time = $4, end_time = $5
      WHERE id = $6
    `;
    await client.query(updateQuery, [userName, details, roomId, startDateTime, endDateTime, id]);

    const roomResult = await client.query('SELECT name, calendar_id FROM rooms WHERE id = $1', [roomId]);
    const room = roomResult.rows[0];

    const eventsResponse = await calendar.events.list({
      calendarId: room.calendar_id,
      q: id,
      singleEvents: true,
    });

    if (eventsResponse.data.items.length > 0) {
      const eventId = eventsResponse.data.items[0].id;
      await calendar.events.update({
        calendarId: room.calendar_id,
        eventId: eventId,
        requestBody: {
          summary: `【予約】${userName}`,
          description: `予約内容: ${details || '特記事項なし'}\n予約ID: ${id}`,
          start: { dateTime: startDateTime.toISOString(), timeZone: 'Asia/Tokyo' },
          end: { dateTime: endDateTime.toISOString(), timeZone: 'Asia/Tokyo' },
        },
      });
    }

    await client.query('COMMIT');
    res.json({ success: true, message: '予約を更新しました。' });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Booking Update Error:', err);
    res.status(500).json({ error: '予約の更新中にエラーが発生しました。' });
  } finally {
    client.release();
  }
});

app.post('/api/bookings/:id/remind', async (req, res) => {
  const { id } = req.params;
  console.log(`Booking ID ${id} のリマインドがリクエストされました。`);
  // Chatwork連携は後日実装するため、ここでは常に成功メッセージを返す
  res.json({ success: true, message: 'リマインド機能は後日実装されます。' });
});



app.listen(PORT, () => {
  console.log(`Backend server is running on http://localhost:${PORT}`);
});