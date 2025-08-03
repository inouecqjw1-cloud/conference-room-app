import { useState, useEffect } from 'react';

// ユーザー追加・編集用のモーダルコンポーネント
function UserModal({ user, onSave, onCancel }) {
  const [formData, setFormData] = useState({ name: '', chatwork_id: '', chatwork_room_id: '' });

  useEffect(() => {
    // 編集対象のユーザー情報が渡されたら、フォームにセットする
    if (user) {
      setFormData({
        name: user.name || '',
        chatwork_id: user.chatwork_id || '',
        chatwork_room_id: user.chatwork_room_id || '',
      });
    } else {
      // 新規追加の場合はフォームを空にする
      setFormData({ name: '', chatwork_id: '', chatwork_room_id: '' });
    }
  }, [user]);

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
      <div className="bg-white p-8 rounded-lg shadow-xl w-full max-w-md">
        <h2 className="text-xl font-bold mb-6">{user ? 'ユーザー情報の編集' : '新規ユーザー追加'}</h2>
        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label htmlFor="name" className="block text-gray-700 font-semibold mb-2">氏名</label>
            <input type="text" id="name" value={formData.name} onChange={handleChange} className="w-full px-4 py-2 border rounded-lg" required />
          </div>
          <div className="mb-4">
            <label htmlFor="chatwork_id" className="block text-gray-700 font-semibold mb-2">Chatwork ID</label>
            <input type="text" id="chatwork_id" value={formData.chatwork_id} onChange={handleChange} className="w-full px-4 py-2 border rounded-lg" />
          </div>
          <div className="mb-4">
            <label htmlFor="chatwork_room_id" className="block text-gray-700 font-semibold mb-2">Chatwork Room ID</label>
            <input type="text" id="chatwork_room_id" value={formData.chatwork_room_id} onChange={handleChange} className="w-full px-4 py-2 border rounded-lg" />
          </div>
          <div className="flex justify-end gap-4 mt-8">
            <button type="button" onClick={onCancel} className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300">キャンセル</button>
            <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">保存</button>
          </div>
        </form>
      </div>
    </div>
  );
}


export default function AdminUsersPage() {
    const [users, setUsers] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingUser, setEditingUser] = useState(null); // 編集対象のユーザー

    const fetchUsers = () => {
        setIsLoading(true);
        fetch('http://localhost:3001/api/admin/users')
            .then(res => res.json())
            .then(data => {
                setUsers(data);
                setIsLoading(false);
            })
            .catch(err => {
                console.error("ユーザー情報の取得に失敗:", err);
                setIsLoading(false);
            });
    };

    useEffect(() => {
        fetchUsers();
    }, []);

    const handleOpenModal = (user = null) => {
        setEditingUser(user);
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setEditingUser(null);
    };

    const handleSaveUser = async (userData) => {
        const method = editingUser ? 'PUT' : 'POST';
        const url = editingUser 
            ? `http://localhost:3001/api/admin/users/${editingUser.id}` 
            : 'http://localhost:3001/api/admin/users';

        try {
            const response = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(userData),
            });
            if (response.ok) {
                fetchUsers(); // 成功したらリストを再読み込み
                handleCloseModal();
            } else {
                const result = await response.json();
                alert(`保存に失敗しました: ${result.error}`);
            }
        } catch (err) {
            alert('保存処理中にエラーが発生しました。');
        }
    };
    
    const handleDeleteUser = async (userId) => {
        if (window.confirm("このユーザーを本当に削除しますか？")) {
            try {
                const response = await fetch(`http://localhost:3001/api/admin/users/${userId}`, {
                    method: 'DELETE',
                });
                if (response.ok) {
                    fetchUsers(); // 成功したらリストを再読み込み
                } else {
                    const result = await response.json();
                    alert(`削除に失敗しました: ${result.error}`);
                }
            } catch (err) {
                alert('削除処理中にエラーが発生しました。');
            }
        }
    };

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold">ユーザー管理</h1>
                <button onClick={() => handleOpenModal()} className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">
                    新規追加
                </button>
            </div>
            <div className="bg-white p-6 rounded-lg shadow">
                <div className="overflow-x-auto">
                    <table className="min-w-full text-sm text-left">
                        <thead className="bg-gray-50 text-gray-600">
                            <tr>
                                <th className="px-4 py-2">氏名</th>
                                <th className="px-4 py-2">Chatwork ID</th>
                                <th className="px-4 py-2">Chatwork Room ID</th>
                                <th className="px-4 py-2">操作</th>
                            </tr>
                        </thead>
                        <tbody>
                            {isLoading ? (
                                <tr><td colSpan="4" className="text-center py-4">読み込み中...</td></tr>
                            ) : users.map(user => (
                                <tr key={user.id} className="border-b">
                                    <td className="px-4 py-2">{user.name}</td>
                                    <td className="px-4 py-2">{user.chatwork_id}</td>
                                    <td className="px-4 py-2">{user.chatwork_room_id}</td>
                                    <td className="px-4 py-2 space-x-2">
                                        <button onClick={() => handleOpenModal(user)} className="font-medium text-blue-600 hover:underline">編集</button>
                                        <button onClick={() => handleDeleteUser(user.id)} className="font-medium text-red-600 hover:underline">削除</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
            {isModalOpen && <UserModal user={editingUser} onSave={handleSaveUser} onCancel={handleCloseModal} />}
        </div>
    );
}