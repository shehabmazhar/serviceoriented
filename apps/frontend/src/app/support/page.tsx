'use client';

import {
  CheckCircle2,
  Headphones,
  Mail,
  MessageSquare,
  Radio,
  RefreshCw,
  Send,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { AuthUser, getAuthToken, getAuthUser } from '@/lib/client-auth';
import { API_GATEWAY_URL, WS_URL } from '@/lib/config';

interface SupportChatMessage {
  _id?: string;
  id?: string;
  threadId: string;
  senderId: string;
  senderName: string;
  senderEmail: string;
  senderRole: string;
  message: string;
  createdAt?: string;
}

interface SupportOrder {
  _id: string;
  orderNumber: string;
  customerEmail: string;
  totalAmount: number;
  status: string;
  shippingAddress: string;
  createdAt: string;
  timeline: Array<{ status: string; note: string; timestamp: string }>;
}

export default function CustomerServicePortalPage() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [orders, setOrders] = useState<SupportOrder[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [chatMessages, setChatMessages] = useState<SupportChatMessage[]>([]);
  const [selectedThread, setSelectedThread] = useState('');
  const [replyText, setReplyText] = useState('');
  const [chatLive, setChatLive] = useState(false);

  const loadChatMessages = useCallback(async (authToken: string) => {
    try {
      const res = await fetch(`${API_GATEWAY_URL}/notifications/support/messages`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const body = await res.json();
      if (res.ok && Array.isArray(body?.data)) {
        const list = body.data as SupportChatMessage[];
        setChatMessages(list);
        if (list.length > 0) {
          setSelectedThread((prev) => prev || list[0].threadId);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const loadOrders = useCallback(async (authToken: string) => {
    setError('');
    try {
      const res = await fetch(`${API_GATEWAY_URL}/orders`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const body = await res.json();
      if (res.ok && Array.isArray(body?.data)) {
        setOrders(body.data);
      }
    } catch {
      setError('Unable to load customer orders.');
    }
  }, []);

  useEffect(() => {
    const u = getAuthUser();
    const t = getAuthToken();
    setUser(u);
    setToken(t);
    if (t && (u?.role === 'customer_service' || u?.role === 'admin')) {
      loadOrders(t);
      loadChatMessages(t);

      const socket: Socket = io(WS_URL, {
        auth: { token: t },
        transports: ['websocket', 'polling'],
      });
      socket.on('connect', () => setChatLive(true));
      socket.on('disconnect', () => setChatLive(false));
      socket.on('support:message', (msg: SupportChatMessage) => {
        const msgId = String(msg._id || msg.id || `${Date.now()}`);
        setChatMessages((prev) =>
          prev.some((m) => String(m._id || m.id) === msgId) ? prev : [...prev, msg],
        );
        setSelectedThread((prev) => prev || msg.threadId);
      });
      return () => {
        socket.disconnect();
      };
    }
  }, [loadOrders, loadChatMessages]);

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !selectedThread || !replyText.trim()) return;
    try {
      const res = await fetch(`${API_GATEWAY_URL}/notifications/support/messages`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ threadId: selectedThread, message: replyText.trim() }),
      });
      const body = await res.json();
      if (res.ok && body?.data) {
        const saved = body.data as SupportChatMessage;
        const msgId = String(saved._id || saved.id || `${Date.now()}`);
        setChatMessages((prev) =>
          prev.some((m) => String(m._id || m.id) === msgId) ? prev : [...prev, saved],
        );
        setReplyText('');
      }
    } catch {
      setError('Unable to send live chat reply.');
    }
  };

  const handleAction = async (
    orderId: string,
    status: 'CONFIRMED' | 'PACKING' | 'CANCELLED',
  ) => {
    if (!token) return;
    setBusyId(orderId);
    setError('');
    try {
      const customNote = notes[orderId]?.trim();
      const res = await fetch(`${API_GATEWAY_URL}/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: {
          'content-type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          status,
          note: customNote || `Customer Care updated order to ${status}`,
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body?.message || 'Action failed');
      setNotice(`Order updated to ${status}`);
      setTimeout(() => setNotice(''), 3000);
      await loadOrders(token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update order');
    } finally {
      setBusyId('');
    }
  };

  if (!user || !['customer_service', 'admin'].includes(user.role)) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white/95 p-10 text-center shadow-lg">
        <Headphones className="mx-auto h-12 w-12 text-violet-700" />
        <h1 className="mt-3 text-2xl font-black text-slate-900">
          Customer Service Access Required
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Sign in with a Customer Service or Admin account to assist shoppers, confirm
          orders, and process refunds.
        </p>
        <Link
          href="/login"
          className="store-btn-accent mt-5 inline-block rounded-xl px-6 py-2.5 text-sm font-bold"
        >
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-[#110B29] p-6 text-white shadow-xl">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/20 px-3 py-1 text-[11px] font-bold text-sky-300">
            <Headphones className="h-3.5 w-3.5" />
            <span>Customer Care &amp; Resolution Desk</span>
          </div>
          <h1 className="mt-2 text-2xl font-black tracking-tight">
            Customer Orders &amp; Support Actions
          </h1>
          <p className="mt-0.5 text-xs text-slate-400">
            Verify pending purchases, attach customer notes, or cancel and refund
            requests instantly.
          </p>
        </div>

        <button
          type="button"
          onClick={() => token && loadOrders(token)}
          className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold hover:bg-white/20"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Refresh Tickets</span>
        </button>
      </div>

      {notice && (
        <div className="rounded-xl border border-violet-200 bg-violet-50 p-3 text-xs font-bold text-violet-800">
          {notice}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-bold text-rose-700">
          {error}
        </div>
      )}

      {/* Real-Time WebSocket Customer Support Chat Desk */}
      <section className="rounded-2xl border border-violet-200/80 bg-white/95 p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-violet-700" />
            <div>
              <h2 className="text-base font-black text-slate-900">
                Live Customer Chat Inbox
              </h2>
              <p className="text-xs text-slate-500">
                Messages from the storefront Customer Service widget arrive here via WebSockets
              </p>
            </div>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
              chatLive ? 'bg-violet-600 text-white' : 'bg-slate-200 text-slate-700'
            }`}
          >
            <Radio className="h-3.5 w-3.5" />
            {chatLive ? 'Live Support Socket Connected' : 'Connecting...'}
          </span>
        </div>

        {chatMessages.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500">
            No customer chat messages yet. Messages sent by signed-in shoppers from the chat widget appear here in real time.
          </p>
        ) : (
          <div className="mt-4 grid gap-4 lg:grid-cols-12">
            <div className="space-y-2 lg:col-span-4">
              {Array.from(new Set(chatMessages.map((m) => m.threadId))).map((tid) => {
                const sample = chatMessages.find(
                  (m) => m.threadId === tid && m.senderRole === 'customer',
                ) || chatMessages.find((m) => m.threadId === tid);
                return (
                  <button
                    key={tid}
                    type="button"
                    onClick={() => setSelectedThread(tid)}
                    className={`w-full rounded-xl border p-3 text-left text-xs transition ${
                      selectedThread === tid
                        ? 'border-violet-600 bg-violet-50 font-bold text-violet-900'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <div className="truncate font-bold">{sample?.senderName || 'Customer'}</div>
                    <div className="truncate text-[11px] text-slate-500">
                      {sample?.senderEmail || tid}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/70 p-4 lg:col-span-8">
              <div className="max-h-60 space-y-2 overflow-y-auto pr-1 text-xs">
                {chatMessages
                  .filter((m) => m.threadId === selectedThread)
                  .map((m, idx) => {
                    const isAgent =
                      m.senderRole === 'customer_service' || m.senderRole === 'admin';
                    return (
                      <div
                        key={m._id || m.id || idx}
                        className={`flex flex-col ${isAgent ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl px-3.5 py-2 shadow-sm ${
                            isAgent
                              ? 'bg-[#110B29] text-white'
                              : 'border border-violet-100 bg-white text-slate-800'
                          }`}
                        >
                          <div className="text-[10px] font-bold opacity-75">
                            {m.senderName} ({m.senderRole})
                          </div>
                          <div>{m.message}</div>
                        </div>
                      </div>
                    );
                  })}
              </div>

              <form onSubmit={handleSendReply} className="mt-3 flex gap-2">
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Reply to customer in real time..."
                  className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs focus:border-violet-600 focus:outline-none"
                />
                <button
                  type="submit"
                  className="store-btn-accent inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Send Reply</span>
                </button>
              </form>
            </div>
          </div>
        )}
      </section>

      <div className="space-y-4">
        {orders.map((order) => (
          <div
            key={order._id}
            className="rounded-2xl border border-slate-200 bg-white/95 p-6 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <div className="font-mono text-base font-black text-slate-900">
                  {order.orderNumber} • ${order.totalAmount.toFixed(2)}
                </div>
                <div className="mt-1 flex items-center gap-2 text-xs text-slate-600">
                  <Mail className="h-3.5 w-3.5 text-violet-600" />
                  <span>{order.customerEmail}</span>
                  <span className="text-slate-300">•</span>
                  <span>{order.shippingAddress}</span>
                </div>
              </div>

              <span
                className={`rounded-full px-3 py-1 text-xs font-bold ${
                  order.status === 'CANCELLED'
                    ? 'bg-rose-100 text-rose-700'
                    : order.status === 'DELIVERED'
                      ? 'bg-violet-100 text-violet-700'
                      : 'bg-sky-100 text-sky-700'
                }`}
              >
                {order.status}
              </span>
            </div>

            {order.status !== 'DELIVERED' && order.status !== 'CANCELLED' && (
              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
                <input
                  type="text"
                  value={notes[order._id] || ''}
                  onChange={(e) =>
                    setNotes((prev) => ({ ...prev, [order._id]: e.target.value }))
                  }
                  placeholder="Optional customer service note..."
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs focus:border-violet-600 focus:outline-none"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busyId === order._id}
                    onClick={() => handleAction(order._id, 'CONFIRMED')}
                    className="store-btn-accent inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-bold"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Confirm Order</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyId === order._id}
                    onClick={() => handleAction(order._id, 'PACKING')}
                    className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800"
                  >
                    Send to Warehouse
                  </button>
                  <button
                    type="button"
                    disabled={busyId === order._id || order.status === 'SHIPPED'}
                    onClick={() => handleAction(order._id, 'CANCELLED')}
                    className="inline-flex items-center gap-1 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-40"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    <span>Cancel &amp; Refund</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
