'use client';

import { CheckCircle2, MapPin, Package, RefreshCw, Truck } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { AuthUser, getAuthToken, getAuthUser } from '@/lib/client-auth';
import { API_GATEWAY_URL } from '@/lib/config';

interface DeliveryOrder {
  _id: string;
  orderNumber: string;
  customerEmail: string;
  totalAmount: number;
  status: string;
  shippingAddress: string;
  createdAt: string;
  items: Array<{ sku: string; name: string; quantity: number }>;
}

export default function DeliveryPortalPage() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [orders, setOrders] = useState<DeliveryOrder[]>([]);
  const [filter, setFilter] = useState<'active' | 'delivered' | 'all'>('active');
  const [busyId, setBusyId] = useState('');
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
      setError('Unable to load assigned deliveries.');
    }
  }, []);

  useEffect(() => {
    const u = getAuthUser();
    const t = getAuthToken();
    setUser(u);
    setToken(t);
    if (t && (u?.role === 'delivery' || u?.role === 'admin')) {
      loadOrders(t);
    }
  }, [loadOrders]);

  const updateDeliveryStep = async (
    orderId: string,
    status: 'PACKING' | 'SHIPPED' | 'DELIVERED',
  ) => {
    if (!token) return;
    setBusyId(orderId);
    setError('');
    try {
      const noteMap = {
        PACKING: 'Package inspected & prepared by courier hub',
        SHIPPED: 'Courier departed with express shipment',
        DELIVERED: 'Package delivered and signed at destination',
      };
      const res = await fetch(`${API_GATEWAY_URL}/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: {
          'content-type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status, note: noteMap[status] }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body?.message || 'Status update failed');
      await loadOrders(token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update shipment');
    } finally {
      setBusyId('');
    }
  };

  if (!user || !['delivery', 'admin'].includes(user.role)) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white/95 p-10 text-center shadow-lg">
        <Truck className="mx-auto h-12 w-12 text-emerald-700" />
        <h1 className="mt-3 text-2xl font-black text-slate-900">
          Delivery Team Access Only
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Sign in with a Delivery Driver or Admin account to dispatch and complete
          shipments.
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

  const visibleOrders = orders.filter((o) => {
    if (filter === 'active') {
      return ['PENDING', 'CONFIRMED', 'PACKING', 'SHIPPED'].includes(o.status);
    }
    if (filter === 'delivered') {
      return o.status === 'DELIVERED';
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-emerald-900/30 bg-gradient-to-r from-[#0A1F24] via-[#0F2F36] to-[#047857] p-6 text-white shadow-xl">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/30 bg-emerald-400/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-200">
            <Truck className="h-3.5 w-3.5" />
            <span>SHEHAB LOGISTICS • Courier Operations Console</span>
          </div>
          <h1 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">
            Active Dispatch &amp; Drop-Off Queue
          </h1>
          <p className="mt-1 text-xs text-emerald-100/80">
            Courier Agent: <strong>{user.fullName}</strong> ({user.email}) — Customer ordering disabled in Logistics view.
          </p>
        </div>

        <button
          type="button"
          onClick={() => token && loadOrders(token)}
          className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-bold hover:bg-white/20"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Refresh Route</span>
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-sm">
          <div className="text-xs font-bold uppercase text-slate-400">Active Deliveries</div>
          <div className="mt-1 text-3xl font-black text-slate-900">
            {orders.filter((o) => ['PENDING', 'CONFIRMED', 'PACKING', 'SHIPPED'].includes(o.status)).length}
          </div>
          <div className="mt-0.5 text-xs text-emerald-700">Ready for packing or transit</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-sm">
          <div className="text-xs font-bold uppercase text-slate-400">In Transit Now</div>
          <div className="mt-1 text-3xl font-black text-slate-900">
            {orders.filter((o) => o.status === 'SHIPPED').length}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">Out for customer drop-off</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-sm">
          <div className="text-xs font-bold uppercase text-slate-400">Completed Drop-Offs</div>
          <div className="mt-1 text-3xl font-black text-slate-900">
            {orders.filter((o) => o.status === 'DELIVERED').length}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">Signed at destination</div>
        </div>
      </div>

      <div className="flex gap-2 rounded-2xl border border-slate-200 bg-white/95 p-2 shadow-sm">
        {[
          { key: 'active', label: 'Active Queue' },
          { key: 'delivered', label: 'Completed' },
          { key: 'all', label: 'All Shipments' },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setFilter(item.key as typeof filter)}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              filter === item.key
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-bold text-rose-700">
          {error}
        </div>
      )}

      {visibleOrders.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white/95 p-10 text-center text-sm text-slate-500">
          No shipments in this queue right now.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {visibleOrders.map((order) => (
            <div
              key={order._id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-sm"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-base font-black text-slate-900">
                    {order.orderNumber}
                  </span>
                  <span
                    className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                      order.status === 'DELIVERED'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-sky-100 text-sky-700'
                    }`}
                  >
                    {order.status}
                  </span>
                </div>

                <div className="mt-3 flex items-start gap-2 text-xs text-slate-700">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span className="font-semibold">{order.shippingAddress}</span>
                </div>

                <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                  <Package className="h-3.5 w-3.5" />
                  <span>
                    {order.items.map((i) => `${i.name} ×${i.quantity}`).join(', ')}
                  </span>
                </div>
              </div>

              {order.status !== 'DELIVERED' && order.status !== 'CANCELLED' ? (
                <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    disabled={busyId === order._id}
                    onClick={() => updateDeliveryStep(order._id, 'PACKING')}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100"
                  >
                    Mark Packing
                  </button>
                  <button
                    type="button"
                    disabled={busyId === order._id}
                    onClick={() => updateDeliveryStep(order._id, 'SHIPPED')}
                    className="rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800"
                  >
                    Out for Delivery
                  </button>
                  <button
                    type="button"
                    disabled={busyId === order._id}
                    onClick={() => updateDeliveryStep(order._id, 'DELIVERED')}
                    className="store-btn-accent inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-bold"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Mark Delivered</span>
                  </button>
                </div>
              ) : (
                <div className="mt-4 border-t border-slate-100 pt-3 text-xs font-semibold text-emerald-700">
                  {order.status === 'DELIVERED' ? '✓ Drop-off completed' : 'Order cancelled'}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
