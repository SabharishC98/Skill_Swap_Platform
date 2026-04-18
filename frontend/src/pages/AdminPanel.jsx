import { useEffect, useState, useCallback } from 'react'
import axios from 'axios'
import { API_URL } from '../services/api'

export default function AdminPanel({ token }) {
    const [users, setUsers] = useState([])
    const [loading, setLoading] = useState(true)
    const [message, setMessage] = useState({ type: '', text: '' })
    const [editingUser, setEditingUser] = useState(null)
    const [editForm, setEditForm] = useState({})
    const [searchTerm, setSearchTerm] = useState('')
    const [confirmDelete, setConfirmDelete] = useState(null)

    const authHeaders = { headers: { Authorization: `Bearer ${token}` } }

    const showMessage = (type, text) => {
        setMessage({ type, text })
        setTimeout(() => setMessage({ type: '', text: '' }), 4000)
    }

    const fetchUsers = useCallback(() => {
        setLoading(true)
        axios.get(`${API_URL}/admin/users`, authHeaders)
            .then(res => {
                setUsers(res.data)
                setLoading(false)
            })
            .catch(err => {
                showMessage('error', err.response?.data?.detail || 'Failed to load users')
                setLoading(false)
            })
    }, [token])

    useEffect(() => { fetchUsers() }, [fetchUsers])

    const handleEdit = (user) => {
        setEditingUser(user.id)
        setEditForm({
            name: user.name || '',
            username: user.username || '',
            email: user.email || '',
            role: user.role || 'user',
            credits_balance: user.credits_balance ?? 0,
        })
    }

    const handleSaveEdit = async (userId) => {
        try {
            await axios.patch(`${API_URL}/admin/users/${userId}`, editForm, authHeaders)
            showMessage('success', 'User updated successfully')
            setEditingUser(null)
            fetchUsers()
        } catch (err) {
            showMessage('error', err.response?.data?.detail || 'Failed to update user')
        }
    }

    const handleDelete = async (userId, email) => {
        if (confirmDelete !== userId) {
            setConfirmDelete(userId)
            return
        }
        try {
            await axios.delete(`${API_URL}/admin/users/${userId}`, authHeaders)
            showMessage('success', `User ${email} deleted`)
            setConfirmDelete(null)
            fetchUsers()
        } catch (err) {
            showMessage('error', err.response?.data?.detail || 'Failed to delete user')
        }
    }

    const filtered = users.filter(u =>
        u.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.username?.toLowerCase().includes(searchTerm.toLowerCase())
    )

    return (
        <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
            {/* Toast */}
            {message.text && (
                <div className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-5 py-4 rounded-xl shadow-xl border text-sm font-medium animate-slide-up ${message.type === 'success'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                    : 'bg-red-500/10 border-red-500/30 text-red-400'}`}>
                    {message.type === 'success' ? '✅' : '❌'} {message.text}
                    <button onClick={() => setMessage({ type: '', text: '' })} className="ml-2 opacity-60 hover:opacity-100">×</button>
                </div>
            )}

            {/* Header */}
            <header className="animate-slide-up">
                <div className="flex items-center gap-3 mb-2">
                    <span className="px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-bold uppercase tracking-wider">
                        Admin Panel
                    </span>
                </div>
                <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-2 text-gradient-dashboard">
                    User Management
                </h1>
                <p className="text-slate-400 font-light">
                    {users.length} registered users · Full CRUD access
                </p>
            </header>

            {/* Search */}
            <div className="dashboard-card p-4 flex items-center gap-3">
                <svg className="w-5 h-5 text-slate-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input
                    id="admin-search"
                    type="text"
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    placeholder="Search by name, email, or username..."
                    className="flex-1 bg-transparent outline-none text-slate-300 placeholder-slate-600 text-sm"
                />
                {searchTerm && (
                    <button onClick={() => setSearchTerm('')} className="text-slate-500 hover:text-slate-300 text-xs">
                        Clear
                    </button>
                )}
            </div>

            {/* Users Table */}
            <div className="dashboard-card overflow-hidden animate-slide-up">
                {loading ? (
                    <div className="flex items-center justify-center p-16">
                        <div className="w-12 h-12 border-4 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin" />
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-white/5 bg-white/[0.02]">
                                    <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">ID</th>
                                    <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">User</th>
                                    <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Email</th>
                                    <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Role</th>
                                    <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Credits</th>
                                    <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                                {filtered.map(user => (
                                    <tr key={user.id} className="hover:bg-white/[0.02] transition-colors">
                                        {editingUser === user.id ? (
                                            <>
                                                <td className="p-3 text-slate-500 text-sm">{user.id}</td>
                                                <td className="p-3">
                                                    <div className="space-y-1.5">
                                                        <input
                                                            value={editForm.name}
                                                            onChange={e => setEditForm({ ...editForm, name: e.target.value })}
                                                            className="w-full bg-black/30 border border-white/10 rounded-lg px-2 py-1 text-slate-200 text-sm outline-none focus:border-cyan-500/40"
                                                            placeholder="Name"
                                                        />
                                                        <input
                                                            value={editForm.username}
                                                            onChange={e => setEditForm({ ...editForm, username: e.target.value })}
                                                            className="w-full bg-black/30 border border-white/10 rounded-lg px-2 py-1 text-slate-400 text-xs outline-none focus:border-cyan-500/40"
                                                            placeholder="Username"
                                                        />
                                                    </div>
                                                </td>
                                                <td className="p-3">
                                                    <input
                                                        value={editForm.email}
                                                        onChange={e => setEditForm({ ...editForm, email: e.target.value })}
                                                        className="w-full bg-black/30 border border-white/10 rounded-lg px-2 py-1 text-slate-300 text-sm outline-none focus:border-cyan-500/40"
                                                        placeholder="Email"
                                                    />
                                                </td>
                                                <td className="p-3">
                                                    <select
                                                        value={editForm.role}
                                                        onChange={e => setEditForm({ ...editForm, role: e.target.value })}
                                                        className="bg-black/30 border border-white/10 rounded-lg px-2 py-1 text-slate-300 text-sm outline-none focus:border-cyan-500/40"
                                                    >
                                                        <option value="user">user</option>
                                                        <option value="admin">admin</option>
                                                    </select>
                                                </td>
                                                <td className="p-3">
                                                    <input
                                                        type="number"
                                                        value={editForm.credits_balance}
                                                        onChange={e => setEditForm({ ...editForm, credits_balance: parseInt(e.target.value) || 0 })}
                                                        className="w-20 bg-black/30 border border-white/10 rounded-lg px-2 py-1 text-slate-300 text-sm outline-none focus:border-cyan-500/40"
                                                    />
                                                </td>
                                                <td className="p-3 text-right">
                                                    <div className="flex items-center justify-end gap-2">
                                                        <button
                                                            onClick={() => handleSaveEdit(user.id)}
                                                            className="px-3 py-1.5 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-400 text-xs font-bold transition-colors"
                                                        >Save</button>
                                                        <button
                                                            onClick={() => setEditingUser(null)}
                                                            className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-400 text-xs font-bold transition-colors"
                                                        >Cancel</button>
                                                    </div>
                                                </td>
                                            </>
                                        ) : (
                                            <>
                                                <td className="p-4 text-slate-500 text-sm font-mono">{user.id}</td>
                                                <td className="p-4">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-500/20 to-blue-500/20 flex items-center justify-center text-cyan-300 text-sm font-bold flex-shrink-0">
                                                            {user.name?.charAt(0) || '?'}
                                                        </div>
                                                        <div>
                                                            <div className="text-slate-200 font-medium text-sm">{user.name}</div>
                                                            <div className="text-slate-500 text-xs">@{user.username || '—'}</div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="p-4 text-slate-400 text-sm">{user.email}</td>
                                                <td className="p-4">
                                                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${user.role === 'admin'
                                                        ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                                                        : 'bg-white/5 border-white/10 text-slate-400'}`}>
                                                        {user.role || 'user'}
                                                    </span>
                                                </td>
                                                <td className="p-4 text-slate-300 text-sm font-mono">{user.credits_balance}</td>
                                                <td className="p-4 text-right">
                                                    <div className="flex items-center justify-end gap-2">
                                                        <button
                                                            onClick={() => handleEdit(user)}
                                                            className="px-3 py-1.5 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 text-blue-400 text-xs font-bold transition-colors"
                                                        >Edit</button>
                                                        <button
                                                            onClick={() => handleDelete(user.id, user.email)}
                                                            className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors ${confirmDelete === user.id
                                                                ? 'bg-red-500/20 border-red-500/40 text-red-300'
                                                                : 'bg-red-500/5 hover:bg-red-500/10 border-red-500/20 text-red-400'}`}
                                                        >
                                                            {confirmDelete === user.id ? 'Confirm?' : 'Delete'}
                                                        </button>
                                                        {confirmDelete === user.id && (
                                                            <button
                                                                onClick={() => setConfirmDelete(null)}
                                                                className="px-2 py-1.5 text-slate-500 hover:text-slate-300 text-xs transition-colors"
                                                            >×</button>
                                                        )}
                                                    </div>
                                                </td>
                                            </>
                                        )}
                                    </tr>
                                ))}
                                {filtered.length === 0 && (
                                    <tr>
                                        <td colSpan="6" className="p-8 text-center text-slate-500 text-sm italic">
                                            {searchTerm ? 'No users match your search.' : 'No users found.'}
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Stats Footer */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 animate-slide-up">
                {[
                    { label: 'Total Users', value: users.length, color: 'cyan' },
                    { label: 'Admins', value: users.filter(u => u.role === 'admin').length, color: 'amber' },
                    { label: 'Normal Users', value: users.filter(u => u.role !== 'admin').length, color: 'blue' },
                    { label: 'Total Credits', value: users.reduce((s, u) => s + (u.credits_balance || 0), 0), color: 'green' },
                ].map(stat => (
                    <div key={stat.label} className="dashboard-card p-4 text-center">
                        <p className={`text-2xl font-bold text-${stat.color}-300`}>{stat.value}</p>
                        <p className="text-xs text-slate-500 mt-1">{stat.label}</p>
                    </div>
                ))}
            </div>
        </div>
    )
}
