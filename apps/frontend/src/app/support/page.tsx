'use client';

import {
  CheckCircle2,
  Clock,
  Headphones,
  Mail,
  MessageSquare,
  Package,
  Radio,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { InvoiceButton } from '@/components/InvoiceButton';
import { AuthUser, getAuthToken, getAuthUser } from '@/lib/client-auth';
import { API_GATEWAY_URL, WS_URL } from '@/lib/config';
import {
  appendLocalSupportMessage,
  readLocalSupportMessages,
  SharedSupportMsg,
} from '@/lib/support-sync';

interface SupportOrder {
  _id: string;
  orderNumber: string;
  customerEmail: string;
  totalAmount: number;
  subtotalAmount?: number;
  discountAmount?: number;
  promoCode?: string;
  status: string;
  shippingAddress: string;
  createdAt: string;
  items: Array<{ sku: string; name: string; unitPrice: number; quantity: number }>;
  timeline: Array<{ status: string; note: string; timestamp: string }>;
}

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

const QUICK_REPLIES = [
  'Hello! Your order has been verified and confirmed for dispatch.',
  'Your package is currently being prepared by our warehouse team.',
  'Refund processed — reserved items have been returned to stock.',
];

export default function CustomerServicePortalPage() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [orders, setOrders] = useState<SupportOrder[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // Helpdesk CRM filters & tabs
  const [sectionView, setSectionView] = useState<'split' | 'chats' | 'orders'>('split');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Real-time chat state
  const [chatMessages, setChatMessages] = useState<SupportChatMessage[]>([]);
  const [selectedThread, setSelectedThread] = useState('');
  const [replyText, setReplyText] = useState('');
  const [chatLive, setChatLive] = useState(false);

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

  const loadChatMessages = useCallback(async (authToken: string) => {
    const mergeWithLocal = (serverList: SupportChatMessage[]) => {
      const localList = readLocalSupportMessages();
      const map = new Map<string, SupportChatMessage>();
      [...serverList, ...localList].forEach((m) => {
        const key = String(m._id || m.id || `${m.createdAt}-${m.message}`);
        map.set(key, m);
      });
      const merged = Array.from(map.values()).sort(
        (a, b) =>
          new Date(a.createdAt || 0).getTime() -
          new Date(b.createdAt || 0).getTime(),
      );
      setChatMessages(merged);
      if (merged.length > 0) {
        setSelectedThread((prev) => prev || merged[0].threadId);
      }
    };

    try {
      const res = await fetch(`${API_GATEWAY_URL}/notifications/support/messages`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const body = await res.json().catch(() => null);
      if (res.ok && Array.isArray(body?.data)) {
        mergeWithLocal(body.data as SupportChatMessage[]);
        return;
      }
    } catch {
      // fall through to local sync
    }
    mergeWithLocal([]);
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
      const onBridge = () => loadChatMessages(t);
      window.addEventListener('shehab-support-bridge', onBridge);
      return () => {
        window.removeEventListener('shehab-support-bridge', onBridge);
        socket.disconnect();
      };
    }
  }, [loadOrders, loadChatMessages]);

  const sendReplyMessage = async (text: string) => {
    if (!token || !selectedThread || !text.trim() || !user) return;
    let savedMsg: SharedSupportMsg | null = null;
    try {
      const res = await fetch(`${API_GATEWAY_URL}/notifications/support/messages`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ threadId: selectedThread, message: text.trim() }),
      });
      const body = await res.json().catch(() => null);
      if (res.ok && body?.data) {
        savedMsg = body.data as SharedSupportMsg;
      }
    } catch {
      // fallback below
    }

    const finalMsg = appendLocalSupportMessage(
      savedMsg || {
        threadId: selectedThread,
        senderId: user.id,
        senderName: user.fullName,
        senderEmail: user.email,
        senderRole: user.role,
        message: text.trim(),
      },
    );

    const msgId = String(finalMsg._id || finalMsg.id || `${Date.now()}`);
    setChatMessages((prev) =>
      prev.some((m) => String(m._id || m.id) === msgId) ? prev : [...prev, finalMsg],
    );
    setReplyText('');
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
      setNotice(`Ticket updated: Order moved to ${status}`);
      setTimeout(() => setNotice(''), 3000);
      await loadOrders(token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update order');
    } finally {
      setBusyId('');
    }
  };

  const threadIds = useMemo(
    () => Array.from(new Set(chatMessages.map((m) => m.threadId))),
    [chatMessages],
  );

  const filteredOrders = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return orders.filter((o) => {
      const matchesStatus = statusFilter === 'ALL' || o.status === statusFilter;
      const matchesQuery =
        !q ||
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerEmail.toLowerCase().includes(q) ||
        o.shippingAddress.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [orders, statusFilter, searchTerm]);

  const kpis = useMemo(() => {
    const pending = orders.filter((o) => o.status === 'PENDING').length;
    const inTransit = orders.filter(
      (o) => o.status === 'CONFIRMED' || o.status === 'PACKING' || o.status === 'SHIPPED',
    ).length;
    const refunded = orders.filter((o) => o.status === 'CANCELLED').length;
    return {
      total: orders.length,
      pending,
      inTransit,
      refunded,
      chats: threadIds.length,
    };
  }, [orders, threadIds]);

  if (!user || !['customer_service', 'admin'].includes(user.role)) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white/95 p-10 text-center shadow-lg">
        <Headphones className="mx-auto h-12 w-12 text-cyan-700" />
        <h1 className="mt-3 text-2xl font-black text-slate-900">
          Customer Service Workspace Required
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Sign in with a Customer Service agent account (<code>shehab.support@hotmail.com</code>)
          to open the dedicated Helpdesk CRM and Live Customer Chat Inbox.
        </p>
        <Link
          href="/login"
          className="mt-5 inline-block rounded-xl bg-[#0B162C] px-6 py-2.5 text-sm font-bold text-white hover:bg-cyan-700"
        >
          Sign In as Agent
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Dedicated Customer Service Command Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-cyan-900/30 bg-gradient-to-r from-[#0B162C] via-[#102542] to-[#0E7490] p-6 text-white shadow-xl">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-cyan-300/30 bg-cyan-400/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-cyan-200">
            <Headphones className="h-3.5 w-3.5" />
            <span>SHEHAB CARE • Agent CRM &amp; Resolution Workspace</span>
          </div>
          <h1 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">
            Customer Service Helpdesk
          </h1>
          <p className="mt-1 text-xs text-cyan-100/80">
            Signed in as <strong>{user.fullName}</strong> ({user.email}) — Manage live
            customer chats, verify orders, and handle refunds.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold ${
              chatLive
                ? 'bg-emerald-400/20 text-emerald-200 ring-1 ring-emerald-400/40'
                : 'bg-white/10 text-slate-300'
            }`}
          >
            <Radio className="h-3.5 w-3.5" />
            {chatLive ? 'Agent Socket Online' : 'Connecting Socket...'}
          </span>
          <button
            type="button"
            onClick={() => {
              if (token) {
                loadOrders(token);
                loadChatMessages(token);
              }
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-bold text-white hover:bg-white/20"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Sync Queue</span>
          </button>
        </div>
      </div>

      {/* Helpdesk KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-400">
            <span>Needs Review</span>
            <Clock className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 text-3xl font-black text-slate-900">{kpis.pending}</div>
          <div className="mt-0.5 text-xs text-amber-700">Pending confirmation</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-400">
            <span>Active Fulfillments</span>
            <Package className="h-4 w-4 text-cyan-600" />
          </div>
          <div className="mt-2 text-3xl font-black text-slate-900">{kpis.inTransit}</div>
          <div className="mt-0.5 text-xs text-slate-500">Confirmed / Packing / Shipped</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-400">
            <span>Live Chat Threads</span>
            <MessageSquare className="h-4 w-4 text-teal-600" />
          </div>
          <div className="mt-2 text-3xl font-black text-slate-900">{kpis.chats}</div>
          <div className="mt-0.5 text-xs text-teal-700">Real-time WebSocket inbox</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-400">
            <span>Cancelled / Refunded</span>
            <ShieldAlert className="h-4 w-4 text-rose-500" />
          </div>
          <div className="mt-2 text-3xl font-black text-slate-900">{kpis.refunded}</div>
          <div className="mt-0.5 text-xs text-slate-500">Out of {kpis.total} total orders</div>
        </div>
      </div>

      {/* View Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/95 p-2.5 shadow-sm">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'split', label: 'Unified Helpdesk (Chats + Orders)' },
            { id: 'chats', label: `Live Chats (${kpis.chats})` },
            { id: 'orders', label: `Order Tickets (${orders.length})` },
          ].map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setSectionView(v.id as typeof sectionView)}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                sectionView === v.id
                  ? 'bg-[#0B162C] text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-bold text-emerald-800">
          {notice}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-bold text-rose-700">
          {error}
        </div>
      )}

      {/* SECTION A: LIVE CUSTOMER CHAT INBOX */}
      {(sectionView === 'split' || sectionView === 'chats') && (
        <section className="rounded-3xl border border-cyan-200/80 bg-white/95 p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B162C] text-cyan-300">
                <MessageSquare className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-base font-black text-slate-900">
                  Live Customer Chat Inbox
                </h2>
                <p className="text-xs text-slate-500">
                  Direct bidirectional WebSocket conversations with signed-in shoppers
                </p>
              </div>
            </div>
          </div>

          {threadIds.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">
              No active customer chat threads yet. When a customer sends a message from the
              storefront chat widget, their conversation appears here instantly.
            </p>
          ) : (
            <div className="mt-4 grid gap-4 lg:grid-cols-12">
              <div className="space-y-2 lg:col-span-4">
                {threadIds.map((tid) => {
                  const threadMsgs = chatMessages.filter((m) => m.threadId === tid);
                  const customerMsg =
                    threadMsgs.find((m) => m.senderRole === 'customer') || threadMsgs[0];
                  const lastMsg = threadMsgs[threadMsgs.length - 1];
                  return (
                    <button
                      key={tid}
                      type="button"
                      onClick={() => setSelectedThread(tid)}
                      className={`w-full rounded-2xl border p-3.5 text-left text-xs transition ${
                        selectedThread === tid
                          ? 'border-cyan-600 bg-cyan-50/70 shadow-sm'
                          : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="truncate font-black text-slate-900">
                          {customerMsg?.senderName || 'Shopper'}
                        </span>
                        <span className="rounded-full bg-[#0B162C] px-2 py-0.5 text-[10px] font-bold text-cyan-300">
                          {threadMsgs.length}
                        </span>
                      </div>
                      <div className="mt-0.5 truncate text-[11px] text-slate-500">
                        {customerMsg?.senderEmail || tid}
                      </div>
                      {lastMsg && (
                        <div className="mt-1.5 truncate text-[11px] font-medium text-slate-600">
                          &ldquo;{lastMsg.message}&rdquo;
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/70 p-4 lg:col-span-8">
                <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1 text-xs">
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
                            className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 shadow-sm ${
                              isAgent
                                ? 'rounded-br-sm bg-[#0B162C] text-white'
                                : 'rounded-bl-sm border border-cyan-100 bg-white text-slate-800'
                            }`}
                          >
                            <div className="mb-0.5 text-[10px] font-bold opacity-75">
                              {m.senderName} • {isAgent ? 'Support Agent' : 'Customer'}
                            </div>
                            <div>{m.message}</div>
                          </div>
                        </div>
                      );
                    })}
                </div>

                {/* One-Click Quick Agent Reply Macros */}
                <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-200 pt-3">
                  {QUICK_REPLIES.map((macro) => (
                    <button
                      key={macro}
                      type="button"
                      onClick={() => sendReplyMessage(macro)}
                      className="rounded-full border border-cyan-200 bg-white px-2.5 py-1 text-[10px] font-bold text-cyan-800 hover:bg-cyan-50"
                    >
                      + {macro.slice(0, 42)}...
                    </button>
                  ))}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    sendReplyMessage(replyText);
                  }}
                  className="mt-3 flex gap-2"
                >
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Write custom reply to customer..."
                    className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs focus:border-cyan-600 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B162C] px-4 py-2 text-xs font-bold text-white hover:bg-cyan-700"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Send Reply</span>
                  </button>
                </form>
              </div>
            </div>
          )}
        </section>
      )}

      {/* SECTION B: ORDER RESOLUTION & TICKET QUEUE */}
      {(sectionView === 'split' || sectionView === 'orders') && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-sm">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by Order #, Customer Email, or Destination..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs focus:border-cyan-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {['ALL', 'PENDING', 'CONFIRMED', 'PACKING', 'SHIPPED', 'DELIVERED', 'CANCELLED'].map(
                (st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                      statusFilter === st
                        ? 'bg-[#0B162C] text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {st}
                  </button>
                ),
              )}
            </div>
          </div>

          <div className="space-y-4">
            {filteredOrders.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white/95 p-10 text-center text-xs text-slate-500">
                No matching customer orders found.
              </div>
            ) : (
              filteredOrders.map((order) => (
                <div
                  key={order._id}
                  className="rounded-2xl border border-slate-200 bg-white/95 p-6 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                    <div>
                      <div className="flex items-center gap-2 font-mono text-base font-black text-slate-900">
                        <span>{order.orderNumber}</span>
                        <span className="text-cyan-700">• ${order.totalAmount.toFixed(2)}</span>
                        {order.promoCode && (
                          <span className="rounded-md bg-emerald-100 px-2 py-0.5 font-sans text-[10px] font-bold text-emerald-700">
                            {order.promoCode}
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                        <Mail className="h-3.5 w-3.5 text-cyan-600" />
                        <span>{order.customerEmail}</span>
                        <span className="text-slate-300">•</span>
                        <span>{order.shippingAddress}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <InvoiceButton order={order} />
                      <Link
                        href={`/track?orderId=${order._id}`}
                        className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
                      >
                        Inspect Timeline
                      </Link>
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold ${
                          order.status === 'CANCELLED'
                            ? 'bg-rose-100 text-rose-700'
                            : order.status === 'DELIVERED'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-cyan-100 text-cyan-800'
                        }`}
                      >
                        {order.status}
                      </span>
                    </div>
                  </div>

                  {order.status !== 'DELIVERED' && order.status !== 'CANCELLED' && (
                    <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
                      <input
                        type="text"
                        value={notes[order._id] || ''}
                        onChange={(e) =>
                          setNotes((prev) => ({ ...prev, [order._id]: e.target.value }))
                        }
                        placeholder="Add internal support note for customer timeline..."
                        className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs focus:border-cyan-600 focus:outline-none"
                      />
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={busyId === order._id}
                          onClick={() => handleAction(order._id, 'CONFIRMED')}
                          className="inline-flex items-center gap-1 rounded-xl bg-cyan-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-cyan-700"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Confirm Order</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyId === order._id}
                          onClick={() => handleAction(order._id, 'PACKING')}
                          className="rounded-xl bg-[#0B162C] px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800"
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
              ))
            )}
          </div>
        </section>
      )}
    </div>
  );
}
