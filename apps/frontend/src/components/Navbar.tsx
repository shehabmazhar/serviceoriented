'use client';

import {
  Bell,
  ChevronDown,
  Crosshair,
  Headphones,
  LogIn,
  LogOut,
  MapPin,
  Search,
  Shield,
  ShoppingBag,
  Truck,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { BrandLogo } from '@/components/BrandLogo';
import {
  AuthUser,
  clearAuthSession,
  getAuthToken,
  getAuthUser,
  getCart,
} from '@/lib/client-auth';
import { API_GATEWAY_URL, WS_URL } from '@/lib/config';
import {
  COUNTRY_PRESETS,
  CountryCode,
  detectCountryViaGPS,
  inferInitialLocation,
  saveStoreLocation,
  StoreLocation,
} from '@/lib/location';

interface LiveNotification {
  id?: string;
  _id?: string;
  orderId: string;
  orderNumber: string;
  title: string;
  message: string;
  status: string;
  read?: boolean;
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [cartCount, setCartCount] = useState(0);
  const [notifications, setNotifications] = useState<LiveNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [liveToast, setLiveToast] = useState<LiveNotification | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [location, setLocation] = useState<StoreLocation>({
    ...COUNTRY_PRESETS.EG,
    source: 'timezone',
  });
  const [locationMenuOpen, setLocationMenuOpen] = useState(false);
  const [gpsBusy, setGpsBusy] = useState(false);
  const [gpsMessage, setGpsMessage] = useState('');

  const syncLocalState = () => {
    setUser(getAuthUser());
    const total = getCart().reduce((sum, item) => sum + item.quantity, 0);
    setCartCount(total);
  };

  useEffect(() => {
    syncLocalState();
    setLocation(inferInitialLocation());

    const syncLocation = () => setLocation(inferInitialLocation());
    window.addEventListener('novacart-auth-changed', syncLocalState);
    window.addEventListener('novacart-cart-changed', syncLocalState);
    window.addEventListener('shehab-location-changed', syncLocation);
    return () => {
      window.removeEventListener('novacart-auth-changed', syncLocalState);
      window.removeEventListener('novacart-cart-changed', syncLocalState);
      window.removeEventListener('shehab-location-changed', syncLocation);
    };
  }, []);

  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    fetch(`${API_GATEWAY_URL}/notifications`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((body) => {
        const list: LiveNotification[] = body?.data || [];
        setNotifications(list);
        setUnreadCount(list.filter((n) => !n.read).length);
      })
      .catch(() => {});

    const socket: Socket = io(WS_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    socket.on('notification:new', (event: LiveNotification) => {
      setNotifications((prev) => [event, ...prev].slice(0, 15));
      setUnreadCount((prev) => prev + 1);
      setLiveToast(event);
      setTimeout(() => {
        setLiveToast((current) =>
          current && current.orderNumber === event.orderNumber && current.status === event.status
            ? null
            : current,
        );
      }, 6500);
    });

    return () => {
      socket.disconnect();
    };
  }, [user]);

  const markAllRead = async () => {
    const token = getAuthToken();
    if (!token) return;
    await fetch(`${API_GATEWAY_URL}/notifications/read-all`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
    }).catch(() => {});
    setUnreadCount(0);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    router.push(q ? `/catalog?q=${encodeURIComponent(q)}` : '/catalog');
  };

  const handleDetectGps = async () => {
    setGpsBusy(true);
    setGpsMessage('');
    try {
      const detected = await detectCountryViaGPS();
      setLocation(detected);
      setGpsMessage(`Detected ${detected.name} via GPS`);
      setTimeout(() => setLocationMenuOpen(false), 900);
    } catch (err) {
      setGpsMessage(
        err instanceof Error
          ? err.message
          : 'GPS unavailable. Please choose Egypt or United States.',
      );
    } finally {
      setGpsBusy(false);
    }
  };

  const selectCountryManually = (code: CountryCode) => {
    const next: StoreLocation = { ...COUNTRY_PRESETS[code], source: 'manual' };
    saveStoreLocation(next);
    setLocation(next);
    setGpsMessage('');
    setLocationMenuOpen(false);
  };

  const navLinks = [
    { href: '/catalog', label: 'Catalog' },
    { href: '/orders', label: 'Orders' },
    { href: '/track', label: 'Track Order' },
    { href: '/about', label: 'About Us' },
  ];

  const rolePortal =
    user?.role === 'admin'
      ? { href: '/admin', label: 'Admin Dashboard', icon: Shield }
      : user?.role === 'delivery'
        ? { href: '/delivery', label: 'Delivery Portal', icon: Truck }
        : user?.role === 'customer_service'
          ? { href: '/support', label: 'Support Desk', icon: Headphones }
          : null;

  const isAdmin = user?.role === 'admin';
  const isCustomerService = user?.role === 'customer_service';
  const isDelivery = user?.role === 'delivery';
  const isStaffWorkspace = isAdmin || isCustomerService || isDelivery;

  useEffect(() => {
    if (pathname === '/' && isAdmin) {
      router.replace('/admin');
    } else if (pathname === '/' && isCustomerService) {
      router.replace('/support');
    } else if (pathname === '/' && isDelivery) {
      router.replace('/delivery');
    }
  }, [pathname, isAdmin, isCustomerService, isDelivery, router]);

  if (isStaffWorkspace) {
    const primaryHref = isAdmin ? '/admin' : isCustomerService ? '/support' : '/delivery';
    const workspaceBadge = isAdmin
      ? 'Executive Admin Console'
      : isCustomerService
        ? 'Customer Service CRM'
        : 'Delivery Operations Portal';
    const workspaceTitle = isAdmin
      ? 'Admin Console'
      : isCustomerService
        ? 'Support Inbox & Tickets'
        : 'Dispatch Queue';

    return (
      <header
        className={`sticky top-0 z-50 text-white shadow-lg ${
          isAdmin
            ? 'border-b border-violet-800/50 bg-[#140B33]'
            : isDelivery
              ? 'border-b border-emerald-900/40 bg-[#0A1F24]'
              : 'border-b border-cyan-900/40 bg-[#0B162C]'
        }`}
      >
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-5">
            <BrandLogo darkText={false} showTagline={false} href={primaryHref} />
            <span className="hidden rounded-full border border-cyan-400/40 bg-cyan-500/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-cyan-300 sm:inline-flex">
              {workspaceBadge}
            </span>

            <nav className="hidden items-center gap-1.5 md:flex">
              <Link
                href={primaryHref}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  pathname?.startsWith(primaryHref)
                    ? 'bg-cyan-500 text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                {isAdmin ? (
                  <Shield className="h-3.5 w-3.5" />
                ) : isCustomerService ? (
                  <Headphones className="h-3.5 w-3.5" />
                ) : (
                  <Truck className="h-3.5 w-3.5" />
                )}
                <span>{workspaceTitle}</span>
              </Link>

              {isAdmin && (
                <>
                  <Link
                    href="/delivery"
                    className={`rounded-xl px-3 py-2 text-xs font-bold transition ${
                      pathname?.startsWith('/delivery')
                        ? 'bg-white/20 text-white'
                        : 'text-slate-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    Delivery Queue
                  </Link>
                  <Link
                    href="/support"
                    className={`rounded-xl px-3 py-2 text-xs font-bold transition ${
                      pathname?.startsWith('/support')
                        ? 'bg-white/20 text-white'
                        : 'text-slate-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    Support Desk
                  </Link>
                </>
              )}

              <Link
                href="/track"
                className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  pathname?.startsWith('/track')
                    ? 'bg-white/20 text-white'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                Shipment Lookup
              </Link>
              <Link
                href="/catalog"
                className="rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-400 hover:bg-white/10 hover:text-white"
              >
                Inventory Reference
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="relative">
              <button
                type="button"
                onClick={() => setDropdownOpen((o) => !o)}
                className="relative flex items-center justify-center rounded-xl border border-white/15 bg-white/10 p-2 text-slate-200 hover:bg-white/20"
                aria-label="Live Alerts"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-cyan-400 px-1 text-[10px] font-black text-slate-950">
                    {unreadCount}
                  </span>
                )}
              </button>

              {dropdownOpen && (
                <div className="absolute right-0 z-50 mt-2 w-80 rounded-2xl border border-slate-700 bg-[#0F1E3A] p-3.5 text-white shadow-2xl">
                  <div className="mb-2 flex items-center justify-between border-b border-slate-700 pb-2">
                    <span className="text-xs font-bold uppercase tracking-wide text-cyan-300">
                      Operations Alerts
                    </span>
                    <button
                      type="button"
                      onClick={markAllRead}
                      className="text-xs font-semibold text-cyan-300 hover:underline"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-64 space-y-2 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="py-4 text-center text-xs text-slate-400">
                        No recent alerts.
                      </p>
                    ) : (
                      notifications.map((n, idx) => (
                        <Link
                          key={n.id || n._id || idx}
                          href={`/track?orderId=${n.orderId}`}
                          onClick={() => setDropdownOpen(false)}
                          className="block rounded-xl border border-slate-700 bg-slate-900/70 p-2.5 text-xs hover:border-cyan-400"
                        >
                          <div className="font-bold text-white">{n.title}</div>
                          <div className="mt-0.5 text-slate-300">{n.message}</div>
                        </Link>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <span className="hidden rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 sm:inline">
              {isAdmin ? 'Admin' : isCustomerService ? 'Agent' : 'Courier'}:{' '}
              {user?.fullName.split(' ')[0]}
            </span>

            <button
              type="button"
              onClick={() => {
                clearAuthSession();
                router.push('/login');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-rose-700"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-50 border-b border-violet-100/80 bg-white/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-6">
          <BrandLogo darkText showTagline />

          <nav className="hidden items-center gap-1 lg:flex">
            {navLinks.map((link) => {
              const active = pathname?.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
                    active
                      ? 'bg-[#120D2D] text-white shadow-sm'
                      : 'text-slate-600 hover:bg-violet-50 hover:text-violet-700'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
            {rolePortal && (
              <Link
                href={rolePortal.href}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-bold transition ${
                  pathname?.startsWith(rolePortal.href)
                    ? 'bg-violet-700 text-white shadow-sm'
                    : 'bg-violet-50 text-violet-800 hover:bg-violet-100'
                }`}
              >
                <rolePortal.icon className="h-3.5 w-3.5" />
                <span>{rolePortal.label}</span>
              </Link>
            )}
          </nav>
        </div>

        <form
          onSubmit={handleSearch}
          className="order-last flex w-full flex-1 items-center rounded-2xl border border-violet-100 bg-white/95 px-3.5 py-1.5 shadow-sm focus-within:border-violet-500 focus-within:ring-2 focus-within:ring-violet-500/20 md:order-none md:max-w-xs lg:max-w-sm"
        >
          <Search className="mr-2 h-4 w-4 shrink-0 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search laptops, headphones, 4K gear..."
            className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="submit"
            className="store-btn-accent ml-2 rounded-xl px-3.5 py-1 text-xs font-bold transition"
          >
            Find
          </button>
        </form>

        <div className="flex items-center gap-2">
          {/* GPS Country + Currency Selector */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setLocationMenuOpen((o) => !o)}
              className="flex items-center gap-1.5 rounded-2xl border border-violet-100 bg-white px-3 py-2 text-xs font-semibold text-slate-800 shadow-sm transition hover:border-violet-400"
              title="Delivery country via GPS"
            >
              <MapPin className="h-3.5 w-3.5 text-violet-600" />
              <span className="text-sm leading-none">{location.flag}</span>
              <span className="hidden sm:inline">{location.name}</span>
              <span className="rounded-md bg-violet-50 px-1.5 py-0.5 text-[10px] font-bold text-violet-700">
                {location.currency}
              </span>
              <ChevronDown className="h-3 w-3 text-slate-400" />
            </button>

            {locationMenuOpen && (
              <div className="absolute right-0 z-50 mt-2 w-72 rounded-2xl border border-violet-100 bg-white p-4 shadow-2xl">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Delivery Country
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  Current: <strong>{location.flag} {location.name}</strong>{' '}
                  <span className="text-slate-400">
                    ({location.source === 'gps' ? 'GPS verified' : location.source})
                  </span>
                </p>

                <button
                  type="button"
                  disabled={gpsBusy}
                  onClick={handleDetectGps}
                  className="store-btn-accent mt-3 flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition disabled:opacity-50"
                >
                  <Crosshair className="h-3.5 w-3.5" />
                  <span>{gpsBusy ? 'Detecting GPS...' : 'Detect Country via GPS'}</span>
                </button>

                {gpsMessage && (
                  <p className="mt-2 rounded-lg bg-slate-50 p-2 text-[11px] font-medium text-slate-700">
                    {gpsMessage}
                  </p>
                )}

                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => selectCountryManually('EG')}
                    className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                      location.code === 'EG'
                        ? 'border-violet-600 bg-violet-50 text-violet-800'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    🇪🇬 Egypt (ج.م)
                  </button>
                  <button
                    type="button"
                    onClick={() => selectCountryManually('US')}
                    className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                      location.code === 'US'
                        ? 'border-violet-600 bg-violet-50 text-violet-800'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    🇺🇸 USA ($)
                  </button>
                </div>
              </div>
            )}
          </div>

          <Link
            href="/checkout"
            className="relative flex items-center gap-1.5 rounded-2xl border border-violet-100 bg-white px-3 py-2 text-xs font-bold text-slate-800 shadow-sm transition hover:border-violet-300"
          >
            <ShoppingBag className="h-4 w-4 text-violet-700" />
            <span className="hidden sm:inline">Bag</span>
            <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-gradient-to-r from-violet-600 to-cyan-500 px-1.5 text-[11px] font-bold text-white">
              {cartCount}
            </span>
          </Link>

          {user && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setDropdownOpen((o) => !o)}
                className="relative flex items-center justify-center rounded-2xl border border-violet-100 bg-white p-2 text-slate-700 shadow-sm hover:bg-violet-50"
                aria-label="Order Updates"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {dropdownOpen && (
                <div className="absolute right-0 z-50 mt-2 w-80 rounded-2xl border border-violet-100 bg-white p-3.5 shadow-xl">
                  <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
                      Order Updates
                    </span>
                    <button
                      type="button"
                      onClick={markAllRead}
                      className="text-xs font-semibold text-violet-700 hover:underline"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-64 space-y-2 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="py-4 text-center text-xs text-slate-500">
                        No order updates yet.
                      </p>
                    ) : (
                      notifications.map((n, idx) => (
                        <Link
                          key={n.id || n._id || idx}
                          href={`/track?orderId=${n.orderId}`}
                          onClick={() => setDropdownOpen(false)}
                          className="block rounded-xl border border-slate-100 bg-slate-50 p-2.5 text-xs transition hover:border-violet-200 hover:bg-violet-50/40"
                        >
                          <div className="font-bold text-slate-900">{n.title}</div>
                          <div className="mt-0.5 text-slate-600">{n.message}</div>
                        </Link>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {user ? (
            <div className="flex items-center gap-2">
              <span className="hidden text-xs font-semibold text-slate-600 xl:inline">
                {user.fullName.split(' ')[0]}
              </span>
              <button
                type="button"
                onClick={() => {
                  clearAuthSession();
                  router.push('/login');
                }}
                className="store-btn-primary flex items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-semibold transition"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="store-btn-accent flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-bold shadow-sm transition"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Sign In</span>
            </Link>
          )}
        </div>
      </div>

      {/* Mobile Navigation */}
      <div className="border-t border-violet-100/70 bg-white/80 px-4 py-1.5 lg:hidden">
        <div className="mx-auto flex max-w-7xl items-center gap-2 overflow-x-auto text-xs">
          {navLinks.map((link) => {
            const active = pathname?.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`shrink-0 rounded-full px-3 py-1 font-semibold ${
                  active ? 'bg-[#120D2D] text-white' : 'text-slate-600 hover:bg-violet-50'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
          {rolePortal && (
            <Link
              href={rolePortal.href}
              className="shrink-0 rounded-full bg-violet-50 px-3 py-1 font-bold text-violet-800"
            >
              {rolePortal.label}
            </Link>
          )}
        </div>
      </div>

      {liveToast && (
        <div className="fixed bottom-5 left-5 z-50 max-w-xs rounded-2xl border border-cyan-400/50 bg-[#110B29] p-4 text-white shadow-2xl">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-block rounded-full bg-cyan-500/20 px-2 py-0.5 text-[10px] font-bold text-cyan-300">
                Live Update • {liveToast.status}
              </span>
              <div className="mt-1 text-xs font-black">{liveToast.title}</div>
              <p className="mt-0.5 text-[11px] text-slate-300">{liveToast.message}</p>
              <Link
                href={`/track?orderId=${liveToast.orderId}`}
                onClick={() => setLiveToast(null)}
                className="mt-2 inline-block text-[11px] font-bold text-cyan-300 hover:underline"
              >
                Open Live Tracker →
              </Link>
            </div>
            <button
              type="button"
              onClick={() => setLiveToast(null)}
              aria-label="Dismiss notification"
              className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
