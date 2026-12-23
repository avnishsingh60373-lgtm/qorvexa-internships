'use client';

import { useEffect, useState } from 'react';
import AdminShell from '../../../components/AdminShell';
import { apiFetch } from '../../../lib/api';

export default function AdminMessagesPage() {
  const [messages, setMessages] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [broadcast, setBroadcast] = useState({ subject: '', message: '' });
  const [sendingBroadcast, setSendingBroadcast] = useState(false);

  async function handleBroadcast(e) {
    e.preventDefault();
    setSendingBroadcast(true);
    setErr('');
    setMsg('');
    try {
      const res = await apiFetch('/admin/broadcast', {
        method: 'POST',
        body: JSON.stringify(broadcast),
      });
      setMsg(res.message);
      setBroadcast({ subject: '', message: '' });
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setSendingBroadcast(false);
    }
  }

  async function loadMessages(filter = statusFilter) {
    setLoading(true);
    setErr('');
    try {
      const data = await apiFetch(`/admin/messages?status=${encodeURIComponent(filter)}`);
      setMessages(data.messages || []);
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadMessages('all');
  }, []);

  async function toggleResolve(id) {
    setErr('');
    setMsg('');
    try {
      const data = await apiFetch(`/admin/messages/${id}/resolve`, { method: 'PATCH' });
      setMsg(data.message);
      await loadMessages(statusFilter);
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="bg-white border border-cyan-100 rounded-2xl p-6 shadow-xs flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#0e2a33]">Contact Inbox ({messages.length})</h1>
            <p className="text-sm text-slate-600 mt-1">
              Messages submitted from the public Contact page.
            </p>
          </div>
          <div className="flex gap-2 text-xs">
            {[
              { id: 'all', label: 'All' },
              { id: 'open', label: 'Open' },
              { id: 'resolved', label: 'Resolved' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.id);
                  loadMessages(tab.id);
                }}
                className={`px-3.5 py-1.5 rounded-lg font-semibold cursor-pointer ${
                  statusFilter === tab.id
                    ? 'bg-cyan-600 text-white'
                    : 'bg-cyan-50 border border-cyan-200 text-cyan-800 hover:bg-cyan-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {err && <p className="text-sm text-red-600 bg-red-50 border border-red-200 p-3 rounded-lg">{err}</p>}
        {msg && <p className="text-sm text-green-700 bg-green-50 border border-green-200 p-3 rounded-lg">{msg}</p>}

        {/* One-Click Email Broadcast */}
        <form onSubmit={handleBroadcast} className="bg-white border border-cyan-100 rounded-2xl p-6 shadow-xs space-y-3">
          <div>
            <h2 className="text-lg font-bold text-[#0e2a33]">One-Click Email Broadcast</h2>
            <p className="text-xs text-slate-500">Send an announcement email to all OTP-verified students.</p>
          </div>
          <input
            type="text"
            required
            minLength={3}
            placeholder="Email Subject (e.g. New Cohort & Internship Tips)"
            value={broadcast.subject}
            onChange={(e) => setBroadcast({ ...broadcast, subject: e.target.value })}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          />
          <textarea
            rows={3}
            required
            minLength={10}
            placeholder="Write your announcement message..."
            value={broadcast.message}
            onChange={(e) => setBroadcast({ ...broadcast, message: e.target.value })}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={sendingBroadcast}
            className="bg-cyan-600 text-white px-4 py-2 rounded-lg text-xs font-semibold hover:bg-cyan-700 disabled:opacity-50 cursor-pointer"
          >
            {sendingBroadcast ? 'Sending...' : 'Send Broadcast to All Students'}
          </button>
        </form>

        {loading ? (
          <p className="text-sm text-slate-600">Loading messages...</p>
        ) : messages.length === 0 ? (
          <div className="bg-white border border-cyan-100 rounded-xl p-6 text-sm text-slate-600">
            No contact messages in this view.
          </div>
        ) : (
          <div className="space-y-3">
            {messages.map((m, idx) => (
              <div
                key={m._id}
                className={`bg-white border rounded-xl p-5 shadow-xs space-y-2 ${
                  m.isResolved ? 'border-slate-200 opacity-85' : 'border-cyan-200 border-l-4 border-l-cyan-600'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-500">#{idx + 1}</span>
                      <h2 className="font-bold text-base text-[#0e2a33]">{m.subject}</h2>
                      <span
                        className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                          m.isResolved ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {m.isResolved ? 'Resolved' : 'Open'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      From: <strong>{m.name}</strong> ({m.email}) •{' '}
                      {new Date(m.createdAt).toLocaleString('en-IN')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleResolve(m._id)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      m.isResolved
                        ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        : 'bg-cyan-600 text-white hover:bg-cyan-700'
                    }`}
                  >
                    {m.isResolved ? 'Reopen' : 'Mark Resolved'}
                  </button>
                </div>
                <p className="text-sm text-slate-700 whitespace-pre-line pt-1">{m.message}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
