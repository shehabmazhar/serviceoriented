'use client';

import {
  CheckCircle2,
  FastForward,
  Package,
  Radio,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';
import { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { io, Socket } from 'socket.io-client';
import { InvoiceButton } from '@/components/InvoiceButton';
import { getAuthToken } from '@/lib/client-auth';
import { API_GATEWAY_URL, getProductVisual, WS_URL } from '@/lib/config';
import { formatStorePrice, useStoreLocation } from '@/lib/location';
import { useStorePreferences } from '@/lib/preferences';

interface OrderItem {
  sku: string;
  name: string;
  unitPrice: number;
  quantity: number;
}

interface OrderRecord {
  _id: string;
  orderNumber: string;
  customerEmail?: string;
  status: string;
  subtotalAmount?: number;
  discountAmount?: number;
  promoCode?: string;
  totalAmount: number;
  shippingAddress: string;
  items: OrderItem[];
  timeline: Array<{ status: string; note: string; timestamp: string }>;
}

interface LiveEvent {
  eventType: string;
  orderNumber: string;
  status: string;
  title: string;
  message: string;
  timestamp: string;
}

const STEPS = ['PENDING', 'CONFIRMED', 'PACKING', 'SHIPPED', 'DELIVERED'];

function TrackContent() {
  const location = useStoreLocation();
  const { isAr } = useStorePreferences();
  const searchParams = useSearchParams();
  const initialOrderId = searchParams.get('orderId') || '';

  const [token, setToken] = useState<string | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState(initialOrderId);
  const [activeOrder, setActiveOrder] = useState<OrderRecord | null>(null);
  const [liveReady, setLiveReady] = useState(false);
  const [liveEvents, setLiveEvents] = useState<LiveEvent[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const loadOrders = useCallback(
    async (authToken: string) => {
      try {
        const res = await fetch(`${API_GATEWAY_URL}/orders`, {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        const body = await res.json();
        if (res.ok && Array.isArray(body?.data)) {
          setOrders(body.data);
          if (!selectedOrderId && body.data.length > 0) {
            setSelectedOrderId(body.data[0]._id);
          }
        }
      } catch {
        setError('Unable to load your orders right now.');
      }
    },
    [selectedOrderId],
  );

  const loadOrderDetail = useCallback(async (authToken: string, orderId: string) => {
    if (!orderId) return;
    try {
      const res = await fetch(`${API_GATEWAY_URL}/orders/${orderId}`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const body = await res.json();
      if (res.ok && body?.data) {
        setActiveOrder(body.data);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    const t = getAuthToken();
    setToken(t);
    if (t) {
      loadOrders(t);
    }
  }, [loadOrders]);

  useEffect(() => {
    if (token && selectedOrderId) {
      loadOrderDetail(token, selectedOrderId);
    }
  }, [token, selectedOrderId, loadOrderDetail]);

  useEffect(() => {
    if (!token || !selectedOrderId) return;

    const socket: Socket = io(WS_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    socket.on('connect', () => {
      setLiveReady(true);
      socket.emit('subscribeOrder', { orderId: selectedOrderId });
    });

    socket.on('disconnect', () => {
      setLiveReady(false);
    });

    socket.on('order:update', (event: LiveEvent) => {
      setLiveEvents((prev) => [event, ...prev]);
      loadOrderDetail(token, selectedOrderId);
    });

    return () => {
      socket.emit('unsubscribeOrder', { orderId: selectedOrderId });
      socket.disconnect();
    };
  }, [token, selectedOrderId, loadOrderDetail]);

  const handleAdvanceStatus = async () => {
    if (!token || !selectedOrderId) return;
    setBusy(true);
    setError('');
    try {
      const res = await fetch(
        `${API_GATEWAY_URL}/orders/${selectedOrderId}/advance-demo`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      const body = await res.json();
      if (!res.ok) throw new Error(body?.message || 'Cannot advance status');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to advance');
    } finally {
      setBusy(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!token || !selectedOrderId) return;
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`${API_GATEWAY_URL}/orders/${selectedOrderId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body?.message || 'Cannot cancel order');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to cancel');
    } finally {
      setBusy(false);
    }
  };

  if (!token) {
    return (
      <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-12 text-center shadow-sm">
        <Package className="mx-auto h-12 w-12 text-slate-300" />
        <h2 className="mt-3 text-lg font-bold text-slate-900">
          {isAr ? 'سجّل الدخول لتتبع شحنتك' : 'Sign in to track your delivery'}
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          {isAr
            ? 'ادخل لحسابك لمتابعة تحديثات الشحن والتوصيل لحظة بلحظة.'
            : 'Log in to your account to follow real-time dispatch and courier arrival updates.'}
        </p>
        <Link
          href="/login"
          className="store-btn-accent mt-5 inline-block rounded-xl px-6 py-2.5 text-sm font-bold shadow-sm"
        >
          {isAr ? 'تسجيل الدخول' : 'Sign In'}
        </Link>
      </div>
    );
  }

  const currentStepIdx = activeOrder ? STEPS.indexOf(activeOrder.status) : -1;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200/80 bg-white/95 px-6 py-5 shadow-sm backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black tracking-tight text-slate-900">
              {isAr ? 'التتبع المباشر للشحنة' : 'Live Shipment Tracking'}
            </h1>
            <p className="mt-1 text-xs text-slate-600">
              {isAr
                ? 'تابع تقدم شحنتك تلقائياً دون الحاجة لتحديث الصفحة.'
                : 'Monitor your package progress automatically without refreshing the page.'}
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
              liveReady
                ? 'bg-brand-700 text-white'
                : 'bg-slate-200 text-slate-700'
            }`}
          >
            <Radio className="h-3.5 w-3.5" />
            {liveReady
              ? isAr ? 'التتبع المباشر نشط' : 'Live Tracking Active'
              : isAr ? 'جاري الاتصال...' : 'Connecting...'}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-xs font-bold uppercase tracking-wide text-slate-500">
            {isAr ? 'اختر الطلب:' : 'Select Order:'}
          </label>
          <select
            value={selectedOrderId}
            onChange={(e) => {
              setSelectedOrderId(e.target.value);
              setLiveEvents([]);
            }}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-900"
          >
            {orders.length === 0 && <option value="">No orders found</option>}
            {orders.map((o) => (
              <option key={o._id} value={o._id}>
                {o.orderNumber} — {o.status} ({formatStorePrice(o.totalAmount, location.code, true)})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => loadOrders(token)}
            className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
            title="Refresh order list"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>

        {activeOrder && (
          <div className="flex flex-wrap gap-2">
            <InvoiceButton order={activeOrder} />
            <button
              type="button"
              disabled={
                busy ||
                activeOrder.status === 'DELIVERED' ||
                activeOrder.status === 'CANCELLED'
              }
              onClick={handleAdvanceStatus}
              className="store-btn-accent inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold shadow-sm disabled:opacity-40"
            >
              <FastForward className="h-3.5 w-3.5" />
              <span>{isAr ? 'محاكاة الخطوة التالية' : 'Simulate Next Step'}</span>
            </button>
            <button
              type="button"
              disabled={
                busy ||
                activeOrder.status === 'SHIPPED' ||
                activeOrder.status === 'DELIVERED' ||
                activeOrder.status === 'CANCELLED'
              }
              onClick={handleCancelOrder}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-40"
            >
              <XCircle className="h-3.5 w-3.5" />
              <span>{isAr ? 'إلغاء الطلب' : 'Cancel Order'}</span>
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      {activeOrder && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-5 lg:col-span-2">
            <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                <div>
                  <div className="font-mono text-lg font-black text-slate-900">
                    {activeOrder.orderNumber}
                  </div>
                  <div className="text-xs text-slate-600">
                    Shipping to: <span className="font-medium">{activeOrder.shippingAddress}</span>
                  </div>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    activeOrder.status === 'CANCELLED'
                      ? 'bg-rose-100 text-rose-700'
                      : activeOrder.status === 'DELIVERED'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-brand-100 text-brand-800'
                  }`}
                >
                  {activeOrder.status}
                </span>
              </div>

              <div className="mt-6 grid grid-cols-5 gap-2">
                {STEPS.map((step, idx) => {
                  const completed =
                    activeOrder.status !== 'CANCELLED' && currentStepIdx >= idx;
                  return (
                    <div key={step} className="text-center">
                      <div className="mb-2 flex justify-center">
                        <CheckCircle2
                          className={`h-5 w-5 ${
                            completed ? 'text-brand-700' : 'text-slate-300'
                          }`}
                        />
                      </div>
                      <div
                        className={`h-2 rounded-full transition-all ${
                          completed ? 'bg-brand-600' : 'bg-slate-200'
                        }`}
                      />
                      <div
                        className={`mt-2 text-[11px] font-bold ${
                          completed ? 'text-brand-800' : 'text-slate-400'
                        }`}
                      >
                        {step}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 border-t border-slate-100 pt-4">
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  Items in This Shipment
                </h3>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {activeOrder.items.map((item, idx) => {
                    const visual = getProductVisual(item.sku, item.unitPrice);
                    return (
                      <div
                        key={idx}
                        className="flex items-center gap-3 rounded-xl border border-slate-100 bg-[#F7F8FA] p-2.5"
                      >
                        <img
                          src={visual.image}
                          alt={item.name}
                          className="h-12 w-12 rounded-lg bg-white object-contain p-1"
                        />
                        <div className="min-w-0 text-xs">
                          <div className="truncate font-bold text-slate-900">
                            {item.name}
                          </div>
                          <div className="text-slate-500">
                            Qty {item.quantity} • {formatStorePrice(item.unitPrice, location.code, true)}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-6 border-t border-slate-100 pt-4">
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  Shipment Activity Timeline
                </h3>
                <ul className="mt-3 space-y-2">
                  {activeOrder.timeline.map((entry, idx) => (
                    <li
                      key={idx}
                      className="flex items-start justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <span className="font-bold text-slate-900">{entry.status}</span>
                        <span className="ml-2 text-slate-600">{entry.note}</span>
                      </div>
                      <span className="text-slate-400">
                        {new Date(entry.timestamp).toLocaleTimeString()}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-5 shadow-sm">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Radio className="h-4 w-4 text-brand-700" />
              <span>{isAr ? 'سجل التحديثات المباشر' : 'Live Status Feed'}</span>
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              {isAr
                ? 'تظهر الإشعارات الفورية هنا فور تحرك شحنتك.'
                : 'Instant notifications appear here as your package moves.'}
            </p>
            <div className="mt-4 space-y-2.5">
              {liveEvents.length === 0 ? (
                <p className="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">
                  {isAr ? 'بانتظار تحديثات الشحنة الجديدة...' : 'Waiting for new shipment updates...'}
                </p>
              ) : (
                liveEvents.map((ev, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-brand-200 bg-brand-50/70 p-3 text-xs"
                  >
                    <div className="flex items-center justify-between font-bold text-brand-900">
                      <span>{ev.title}</span>
                      <span>{ev.status}</span>
                    </div>
                    <div className="mt-1 text-brand-800">{ev.message}</div>
                    <div className="mt-1 text-[10px] text-brand-700">
                      {new Date(ev.timestamp).toLocaleTimeString()}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function TrackPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-sm text-slate-500">
          Loading package tracker...
        </div>
      }
    >
      <TrackContent />
    </Suspense>
  );
}
