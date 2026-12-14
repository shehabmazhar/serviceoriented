'use client';

import {
  CheckCircle2,
  Headphones,
  Mail,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { AuthUser, getAuthToken, getAuthUser } from '@/lib/client-auth';
import { API_GATEWAY_URL } from '@/lib/config';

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
    }
  }, [loadOrders]);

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
