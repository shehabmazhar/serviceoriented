import { PackageCheck, Radio } from 'lucide-react';
import { cookies } from 'next/headers';
import Link from 'next/link';
import { InvoiceButton } from '@/components/InvoiceButton';
import { PriceDisplay } from '@/components/PriceDisplay';
import { T } from '@/components/T';
import { API_GATEWAY_INTERNAL_URL, getProductVisual } from '@/lib/config';

export const dynamic = 'force-dynamic';

interface OrderRecord {
  _id: string;
  orderNumber: string;
  customerEmail: string;
  subtotalAmount?: number;
  discountAmount?: number;
  promoCode?: string;
  totalAmount: number;
  status: string;
  shippingAddress: string;
  createdAt: string;
  items: Array<{ sku: string; name: string; quantity: number; unitPrice: number }>;
}

async function fetchServerOrders(token: string): Promise<{
  orders: OrderRecord[];
  error?: string;
}> {
  try {
    const res = await fetch(`${API_GATEWAY_INTERNAL_URL}/orders`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    const body = await res.json();
    if (!res.ok) {
      return { orders: [], error: body?.message || `HTTP ${res.status}` };
    }
    return { orders: (body?.data || []) as OrderRecord[] };
  } catch {
    return { orders: [], error: 'Unable to load orders right now. Please try again.' };
  }
}

export default async function OrdersPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get('novacart_token')?.value;

  if (!token) {
    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-slate-200/80 bg-white/95 px-6 py-5 shadow-sm backdrop-blur">
          <h1 className="text-2xl font-black tracking-tight text-slate-900">
            <T en="Your Orders" ar="طلباتك" />
          </h1>
          <p className="mt-1 text-xs text-slate-600">
            <T
              en="View past purchases, shipment details, and live delivery status."
              ar="عرض مشترياتك السابقة وتفاصيل الشحنة وحالة التوصيل المباشرة."
            />
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-12 text-center shadow-sm">
          <PackageCheck className="mx-auto h-12 w-12 text-slate-300" />
          <h2 className="mt-3 text-lg font-bold text-slate-900">
            <T
              en="Sign in to view your SHEHAB STUDIO orders"
              ar="سجّل الدخول لعرض طلباتك في استوديو شهاب"
            />
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            <T
              en="Access your purchase history and real-time shipment tracking."
              ar="اطلع على سجل مشترياتك وتابع حالة التوصيل لحظة بلحظة."
            />
          </p>
          <Link
            href="/login"
            className="store-btn-accent mt-5 inline-block rounded-xl px-6 py-2.5 text-sm font-bold shadow-sm"
          >
            <T en="Sign In to Your Account" ar="تسجيل الدخول لحسابك" />
          </Link>
        </div>
      </div>
    );
  }

  const { orders, error } = await fetchServerOrders(decodeURIComponent(token));

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200/80 bg-white/95 px-6 py-5 shadow-sm backdrop-blur">
        <h1 className="text-2xl font-black tracking-tight text-slate-900">
          <T en="Your Orders" ar="طلباتك" />
        </h1>
        <p className="mt-1 text-xs text-slate-600">
          <T
            en="Review your order history and jump straight into live shipment tracking."
            ar="راجع سجل طلباتك وانتقل مباشرة للتتبع المباشر للشحنة."
          />
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {orders.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-12 text-center shadow-sm">
          <p className="text-sm text-slate-600">
            <T en="You have not placed any orders yet." ar="لم تقم بإجراء أي طلبات بعد." />
          </p>
          <Link
            href="/catalog"
            className="store-btn-accent mt-4 inline-block rounded-xl px-6 py-2.5 text-sm font-bold"
          >
            <T en="Explore Store" ar="استكشف المتجر" />
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div
              key={order._id}
              className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white/95 shadow-sm backdrop-blur"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 bg-slate-50/90 px-6 py-3.5 text-xs text-slate-600">
                <div className="flex flex-wrap items-center gap-6">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Date
                    </div>
                    <div className="font-semibold text-slate-900">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Total
                    </div>
                    <div className="font-bold text-slate-900">
                      <PriceDisplay amountUsd={order.totalAmount} decimals />
                    </div>
                  </div>
                  <div className="hidden sm:block">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Destination
                    </div>
                    <div className="max-w-xs truncate font-semibold text-slate-700">
                      {order.shippingAddress}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Order #
                    </div>
                    <div className="font-mono font-bold text-slate-900">
                      {order.orderNumber}
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                      order.status === 'CANCELLED'
                        ? 'bg-rose-100 text-rose-700'
                        : order.status === 'DELIVERED'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-sky-100 text-sky-700'
                    }`}
                  >
                    {order.status}
                  </span>
                </div>
              </div>

              <div className="flex flex-col justify-between gap-4 p-6 md:flex-row md:items-center">
                <div className="space-y-3">
                  {order.items.map((item, idx) => {
                    const visual = getProductVisual(item.sku, item.unitPrice);
                    return (
                      <div key={idx} className="flex items-center gap-3">
                        <Link
                          href={`/catalog/${encodeURIComponent(item.sku)}`}
                          className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-slate-100 bg-[#F7F8FA] p-1.5"
                        >
                          <img
                            src={visual.image}
                            alt={item.name}
                            className="h-full w-full object-contain"
                          />
                        </Link>
                        <div>
                          <Link
                            href={`/catalog/${encodeURIComponent(item.sku)}`}
                            className="text-sm font-bold text-slate-900 hover:text-brand-700 hover:underline"
                          >
                            {item.name}
                          </Link>
                          <div className="text-xs text-slate-500">
                            Qty: {item.quantity} •{' '}
                            <PriceDisplay amountUsd={item.unitPrice} decimals /> each
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex shrink-0 flex-wrap gap-2">
                  <InvoiceButton order={order} />
                  <Link
                    href={`/track?orderId=${order._id}`}
                    className="store-btn-primary inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-bold shadow-sm"
                  >
                    <Radio className="h-3.5 w-3.5 text-brand-300" />
                    <span><T en="Track Shipment" ar="تتبّع الشحنة" /></span>
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
