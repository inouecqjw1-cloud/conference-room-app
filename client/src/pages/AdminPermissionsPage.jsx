import { useState, useEffect } from 'react';

// 管理者追加・編集用のモーダルコンポーネント
function AdminModal({ admin, onSave, onCancel }) {
  const [formData, setFormData] = useState({ name: '', email: '', password: '' });

  useEffect(() => {
    if (admin) {
      setFormData({
        name: admin.name || '',
        email: admin.email || '',
        password: '', // パスワードは常に空で表示
      });
    } else {
      setFormData({ name: '', email: '', password: '' });
    }
  }, [admin]);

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
        <h2 className="text-xl font-bold mb-6">{admin ? '管理者情報の編集' : '新規管理者追加'}</h2>
        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label htmlFor="name" className="block text-gray-700 font-semibold mb-2">氏名</label>
            <input type="text" id="name" value={formData.name} onChange={handleChange} className="w-full px-4 py-2 border rounded-lg" required />
          </div>
          <div className="mb-4">
            <label htmlFor="email" className="block text-gray-700 font-semibold mb-2">メールアドレス</label>
            <input type="email" id="email" value={formData.email} onChange={handleChange} className="w-full px-4 py-2 border rounded-lg" required />
          </div>
          <div className="mb-4">
            <label htmlFor="password" className="block text-gray-700 font-semibold mb-2">パスワード</label>
            <input type="password" id="password" value={formData.password} onChange={handleChange} className="w-full px-4 py-2 border rounded-lg" placeholder={admin ? '変更する場合のみ入力' : ''} required={!admin} />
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


export default function AdminPermissionsPage() {
    const [admins, setAdmins] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingAdmin, setEditingAdmin] = useState(null);

    const fetchAdmins = () => {
        setIsLoading(true);
        fetch('http://localhost:3001/api/admin/admins')
            .then(res => res.json())
            .then(data => {
                setAdmins(data);
                setIsLoading(false);
            })
            .catch(err => {
                console.error("管理者情報の取得に失敗:", err);
                setIsLoading(false);
            });
    };

    useEffect(() => {
        fetchAdmins();
    }, []);

    const handleOpenModal = (admin = null) => {
        setEditingAdmin(admin);
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setEditingAdmin(null);
    };

    const handleSaveAdmin = async (adminData) => {
        const method = editingAdmin ? 'PUT' : 'POST';
        const url = editingAdmin 
            ? `http://localhost:3001/api/admin/admins/${editingAdmin.id}` 
            : 'http://localhost:3001/api/admin/admins';

        try {
            const response = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(adminData),
            });
            if (response.ok) {
                fetchAdmins();
                handleCloseModal();
            } else {
                const result = await response.json();
                alert(`保存に失敗しました: ${result.error}`);
            }
        } catch (err) {
            alert('保存処理中にエラーが発生しました。');
        }
    };
    
    const handleDeleteAdmin = async (adminId) => {
        if (window.confirm("この管理者を本当に削除しますか？この操作は取り消せません。")) {
            try {
                const response = await fetch(`http://localhost:3001/api/admin/admins/${adminId}`, {
                    method: 'DELETE',
                });
                if (response.ok) {
                    fetchAdmins();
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
                <h1 className="text-2xl font-bold">権限管理</h1>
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
                                <th className="px-4 py-2">メールアドレス</th>
                                <th className="px-4 py-2">操作</th>
                            </tr>
                        </thead>
                        <tbody>
                            {isLoading ? (
                                <tr><td colSpan="3" className="text-center py-4">読み込み中...</td></tr>
                            ) : admins.map(admin => (
                                <tr key={admin.id} className="border-b">
                                    <td className="px-4 py-2">{admin.name}</td>
                                    <td className="px-4 py-2">{admin.email}</td>
                                    <td className="px-4 py-2 space-x-2">
                                        <button onClick={() => handleOpenModal(admin)} className="font-medium text-blue-600 hover:underline">編集</button>
                                        <button onClick={() => handleDeleteAdmin(admin.id)} className="font-medium text-red-600 hover:underline">削除</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
            {isModalOpen && <AdminModal admin={editingAdmin} onSave={handleSaveAdmin} onCancel={handleCloseModal} />}
        </div>
    );
}