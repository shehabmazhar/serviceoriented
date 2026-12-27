'use client';

import {
  Crosshair,
  Lock,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Trash2,
  Truck,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AuthUser, CartItem, getAuthToken, getAuthUser, getCart, saveCart } from '@/lib/client-auth';
import { API_GATEWAY_URL, getProductVisual } from '@/lib/config';
import {
  COUNTRY_PRESETS,
  detectCountryViaGPS,
  formatStorePrice,
  inferInitialLocation,
  StoreLocation,
} from '@/lib/location';
import { useStorePreferences } from '@/lib/preferences';

export default function CheckoutPage() {
  const router = useRouter();
  const { isAr } = useStorePreferences();
  const [staffUser, setStaffUser] = useState<AuthUser | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [location, setLocation] = useState<StoreLocation>({
    ...COUNTRY_PRESETS.EG,
    source: 'timezone',
  });
  const [shippingAddress, setShippingAddress] = useState(
    COUNTRY_PRESETS.EG.defaultAddress,
  );
  const [gpsBusy, setGpsBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<{
    code: string;
    label: string;
    discountPercent: number;
    discountAmount: number;
  } | null>(null);
  const [promoBusy, setPromoBusy] = useState(false);
  const [promoMsg, setPromoMsg] = useState('');

  useEffect(() => {
    const syncAuth = () => {
      const u = getAuthUser();
      setStaffUser(
        u && ['admin', 'delivery', 'customer_service'].includes(u.role) ? u : null,
      );
    };
    syncAuth();
    setCart(getCart());
    const init = inferInitialLocation();
    setLocation(init);
    setShippingAddress(init.defaultAddress);

    const handleLocChange = () => {
      const updated = inferInitialLocation();
      setLocation(updated);
      setShippingAddress(updated.defaultAddress);
    };
    window.addEventListener('novacart-auth-changed', syncAuth);
    window.addEventListener('shehab-location-changed', handleLocChange);
    return () => {
      window.removeEventListener('novacart-auth-changed', syncAuth);
      window.removeEventListener('shehab-location-changed', handleLocChange);
    };
  }, []);

  const updateQty = (sku: string, delta: number) => {
    const next = cart
      .map((item) =>
        item.sku === sku ? { ...item, quantity: item.quantity + delta } : item,
      )
      .filter((item) => item.quantity > 0);
    setCart(next);
    saveCart(next);
  };

  const handleUseGps = async () => {
    setGpsBusy(true);
    try {
      const detected = await detectCountryViaGPS();
      setLocation(detected);
      setShippingAddress(detected.defaultAddress);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not detect GPS location. You can enter your address manually.',
      );
    } finally {
      setGpsBusy(false);
    }
  };

  const totalCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const discountAmount = appliedPromo
    ? Math.round(subtotal * (appliedPromo.discountPercent / 100) * 100) / 100
    : 0;
  const total = Math.max(0, Math.round((subtotal - discountAmount) * 100) / 100);

  const handleApplyPromo = async (rawCode?: string) => {
    const code = (rawCode ?? promoInput).trim().toUpperCase();
    if (!code) return;
    if (rawCode) setPromoInput(code);
    const token = getAuthToken();
    if (!token) {
      setPromoMsg('Sign in first to validate promo codes.');
      return;
    }
    setPromoBusy(true);
    setPromoMsg('');
    try {
      const res = await fetch(`${API_GATEWAY_URL}/orders/validate-promo`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ code, subtotal }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body?.message || 'Invalid promo code');
      const data = body?.data;
      setAppliedPromo({
        code: data.code,
        label: data.label,
        discountPercent: data.discountPercent,
        discountAmount: data.discountAmount,
      });
      setPromoMsg(`${data.code} applied: ${data.label}`);
    } catch (err) {
      setAppliedPromo(null);
      setPromoMsg(err instanceof Error ? err.message : 'Unable to apply promo code');
    } finally {
      setPromoBusy(false);
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getAuthToken();
    if (!token) {
      router.push('/login');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const formattedAddress = shippingAddress.includes(location.name)
        ? shippingAddress
        : `${shippingAddress} (${location.name})`;

      const res = await fetch(`${API_GATEWAY_URL}/orders`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          items: cart.map((i) => ({ sku: i.sku, quantity: i.quantity })),
          shippingAddress: formattedAddress,
          ...(appliedPromo ? { promoCode: appliedPromo.code } : {}),
        }),
      });

      const body = await res.json();
      if (!res.ok) {
        throw new Error(body?.message || 'Failed to place order');
      }

      const createdOrder = body?.data;
      saveCart([]);
      setCart([]);
      router.push(`/track?orderId=${createdOrder._id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit order');
    } finally {
      setLoading(false);
    }
  };

  if (staffUser) {
    const portalHref =
      staffUser.role === 'admin'
        ? '/admin'
        : staffUser.role === 'delivery'
          ? '/delivery'
          : '/support';
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white/95 p-10 text-center shadow-lg">
        <ShieldAlert className="mx-auto h-12 w-12 text-brand-700" />
        <h1 className="mt-3 text-2xl font-black text-slate-900">
          {isAr ? 'حسابات الموظفين لا يمكنها إنشاء طلبات' : 'Staff Accounts Cannot Place Orders'}
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          {isAr ? 'أنت مسجل الدخول بحساب' : 'You are signed in as'}{' '}
          <strong>{staffUser.fullName}</strong> (
          <code>{staffUser.role.replace('_', ' ')}</code>).{' '}
          {isAr
            ? 'إتمام الطلبات متاح لحسابات العملاء فقط.'
            : 'Ordering and checkout are reserved exclusively for Customer accounts.'}
        </p>
        <Link
          href={portalHref}
          className="mt-5 inline-block rounded-xl bg-[#282220] px-6 py-2.5 text-sm font-bold text-white hover:bg-brand-700"
        >
          {isAr ? 'العودة إلى لوحة التحكم' : `Return to ${staffUser.role.replace('_', ' ').toUpperCase()} Dashboard`}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200/80 bg-white/95 px-6 py-5 shadow-sm backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-2xl font-black tracking-tight text-slate-900">
              {isAr ? 'حقيبة التسوق وإتمام الطلب' : 'Shopping Bag & Checkout'}
            </h1>
            <p className="mt-1 text-xs text-slate-600">
              {isAr
                ? 'راجع منتجاتك وأكد دولة التوصيل لإتمام الطلب.'
                : 'Review your items, confirm your delivery country, and complete your order.'}
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-800">
            <MapPin className="h-3.5 w-3.5 text-brand-700" />
            <span>
              {location.flag} {isAr ? 'التوصيل إلى' : 'Delivering to'}{' '}
              {isAr ? (location.code === 'EG' ? 'مصر' : 'أمريكا') : location.name}
            </span>
          </div>
        </div>
      </div>

      {cart.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-12 text-center shadow-sm">
          <ShoppingBag className="mx-auto h-12 w-12 text-slate-300" />
          <h2 className="mt-3 text-lg font-bold text-slate-900">
            {isAr ? 'حقيبة التسوق فارغة' : 'Your SHEHAB STUDIO bag is empty'}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {isAr
              ? 'تصفح أجهزة الألعاب واللابتوبات والشاشات لإضافة منتجات.'
              : 'Browse workstations, audio gear, monitors, and accessories to add items.'}
          </p>
          <Link
            href="/catalog"
            className="store-btn-accent mt-5 inline-block rounded-xl px-6 py-2.5 text-sm font-bold shadow-sm"
          >
            {isAr ? 'تصفح الكتالوج' : 'Browse Catalog'}
          </Link>
        </div>
      ) : (
        <form onSubmit={handlePlaceOrder} className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200/80 bg-white/95 shadow-sm">
              {cart.map((item) => {
                const visual = getProductVisual(item.sku, item.price);
                return (
                  <div
                    key={item.sku}
                    className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-center gap-4">
                      <Link
                        href={`/catalog/${encodeURIComponent(item.sku)}`}
                        className="flex h-24 w-24 shrink-0 items-center justify-center rounded-xl bg-[#F7F8FA] p-2"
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
                          className="text-base font-bold text-slate-900 hover:text-brand-700"
                        >
                          {item.name}
                        </Link>
                        <div className="mt-0.5 text-xs font-semibold text-brand-700">
                          In Stock • Express Dispatch
                        </div>
                        <div className="mt-1 text-[11px] text-slate-500">
                          {formatStorePrice(item.price, location.code, true)} each
                        </div>

                        <div className="mt-3 flex items-center gap-3">
                          <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50">
                            <button
                              type="button"
                              onClick={() => updateQty(item.sku, -1)}
                              className="rounded-l-xl px-3 py-1 text-sm font-bold hover:bg-slate-200"
                            >
                              -
                            </button>
                            <span className="px-3 text-xs font-bold">
                              Qty: {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQty(item.sku, 1)}
                              className="rounded-r-xl px-3 py-1 text-sm font-bold hover:bg-slate-200"
                            >
                              +
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => updateQty(item.sku, -item.quantity)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-lg font-black text-slate-900">
                        {formatStorePrice(item.price * item.quantity, location.code, true)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-4">
            <div className="sticky top-24 space-y-4 rounded-2xl border border-slate-200/80 bg-white/95 p-6 shadow-sm">
              <div className="flex items-center gap-2 rounded-xl bg-brand-50 p-3 text-xs font-semibold text-brand-900">
                <Truck className="h-4 w-4 shrink-0 text-brand-700" />
                <span>
                  {isAr
                    ? `تتبع مباشر للطلب إلى ${location.code === 'EG' ? 'مصر' : 'أمريكا'}.`
                    : `Live tracked fulfillment to ${location.name}.`}
                </span>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold uppercase tracking-wide text-slate-600">
                    {isAr ? 'عنوان التوصيل' : 'Shipping Address'}
                  </label>
                  <button
                    type="button"
                    disabled={gpsBusy}
                    onClick={handleUseGps}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-700 hover:underline"
                  >
                    <Crosshair className="h-3 w-3" />
                    <span>
                      {gpsBusy
                        ? isAr ? 'جاري التحديد...' : 'Locating...'
                        : isAr ? 'تحديد بالـ GPS' : 'Use GPS'}
                    </span>
                  </button>
                </div>
                <input
                  type="text"
                  required
                  minLength={5}
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
                />
              </div>

              <div className="border-t border-slate-100 pt-3">
                <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-600">
                  <Tag className="h-3.5 w-3.5 text-brand-700" />
                  <span>{isAr ? 'كود الخصم' : 'Promo Code'}</span>
                </label>
                <div className="mt-1.5 flex gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="SHEHAB10"
                    className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold uppercase focus:border-brand-600 focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={promoBusy}
                    onClick={() => handleApplyPromo()}
                    className="rounded-xl bg-[#282220] px-3.5 py-2 text-xs font-bold text-white hover:bg-brand-700 disabled:opacity-50"
                  >
                    {promoBusy ? '...' : isAr ? 'تطبيق' : 'Apply'}
                  </button>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {['SHEHAB10', 'GAMER20', 'VIP15'].map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => handleApplyPromo(code)}
                      className="rounded-full border border-brand-200 bg-brand-50 px-2.5 py-0.5 text-[10px] font-bold text-brand-800 hover:bg-brand-100"
                    >
                      {code}
                    </button>
                  ))}
                </div>
                {promoMsg && (
                  <p
                    className={`mt-2 text-[11px] font-semibold ${
                      appliedPromo ? 'text-emerald-700' : 'text-rose-600'
                    }`}
                  >
                    {promoMsg}
                  </p>
                )}
              </div>

              <div className="space-y-2 border-t border-slate-100 pt-3 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>{isAr ? `المنتجات (${totalCount})` : `Items (${totalCount})`}</span>
                  <span>{formatStorePrice(subtotal, location.code, true)}</span>
                </div>
                {appliedPromo && discountAmount > 0 && (
                  <div className="flex justify-between font-semibold text-emerald-700">
                    <span>Promo ({appliedPromo.code} -{appliedPromo.discountPercent}%)</span>
                    <span>-{formatStorePrice(discountAmount, location.code, true)}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>{isAr ? `التجهيز والتوصيل (${location.code})` : `Fulfillment (${location.code})`}</span>
                  <span className="font-semibold text-brand-700">{isAr ? 'مجاني' : 'Included'}</span>
                </div>
                <div className="flex justify-between border-t border-slate-100 pt-2.5 text-lg font-black text-slate-900">
                  <span>{isAr ? 'إجمالي الطلب' : 'Order Total'}</span>
                  <span>{formatStorePrice(total, location.code, true)}</span>
                </div>
              </div>

              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="store-btn-accent flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold shadow-sm disabled:opacity-50"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>
                  {loading
                    ? isAr ? 'جاري تنفيذ الطلب...' : 'Processing Order...'
                    : isAr ? 'تأكيد وإتمام الطلب' : 'Complete Order'}
                </span>
              </button>

              <div className="space-y-1 pt-1 text-[11px] text-slate-500">
                <div className="flex items-center gap-1.5">
                  <Lock className="h-3 w-3" />
                  <span>256-bit Encrypted Checkout</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="h-3 w-3" />
                  <span>Instant order tracking upon confirmation</span>
                </div>
              </div>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
