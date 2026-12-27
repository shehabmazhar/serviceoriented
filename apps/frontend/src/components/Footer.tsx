'use client';

import { CheckCircle2, Mail, MapPin, Phone, Send } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { BrandLogo } from '@/components/BrandLogo';
import { getAuthUser } from '@/lib/client-auth';
import { useStorePreferences } from '@/lib/preferences';

export function Footer() {
  const { isAr } = useStorePreferences();
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [staffRole, setStaffRole] = useState<string | null>(null);

  useEffect(() => {
    const syncRole = () => {
      const u = getAuthUser();
      setStaffRole(
        u && ['customer_service', 'delivery', 'admin'].includes(u.role)
          ? u.role
          : null,
      );
    };
    syncRole();
    window.addEventListener('novacart-auth-changed', syncRole);
    return () => window.removeEventListener('novacart-auth-changed', syncRole);
  }, []);

  if (staffRole) {
    return (
      <footer className="mt-16 border-t border-stone-800/30 bg-[#221D1B] text-slate-400">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-xs">
          <div className="flex items-center gap-3">
            <BrandLogo
              darkText={false}
              showTagline={false}
              href={
                staffRole === 'customer_service'
                  ? '/support'
                  : staffRole === 'delivery'
                    ? '/delivery'
                    : '/admin'
              }
            />
            <span className="rounded-full border border-brand-400/30 bg-brand-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase text-brand-200">
              {isAr ? 'لوحة عمل الفريق' : 'Internal Staff Workspace'} ({staffRole.replace('_', ' ')})
            </span>
          </div>
          <div>
            {isAr
              ? 'شبكة عمليات استوديو شهاب • وحدة الدعم والتنفيذ الداخلي'
              : 'SHEHAB STUDIO Operations Network • Internal Support & Fulfillment Console'}
          </div>
        </div>
      </footer>
    );
  }

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail('');
  };

  return (
    <footer className="mt-16 border-t border-stone-800/30 bg-[#282220] text-slate-300">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-3">
          <BrandLogo darkText={false} showTagline href="/" />
          <p className="text-xs leading-relaxed text-slate-400">
            {isAr
              ? 'أجهزة ألعاب، كونسول PS5 وإكس بوكس وسويتش، وشاشات وإلكترونيات مختارة مع تتبع مباشر للطلبات.'
              : 'Gaming consoles, PS5, Xbox Series X, Nintendo Switch, video games, and curated tech with live order tracking.'}
          </p>
          <div className="space-y-1.5 pt-1 text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <Mail className="h-3.5 w-3.5 text-brand-300" />
              <span>support@shehabstudio.com</span>
            </div>
            <div className="flex items-center gap-2">
              <Phone className="h-3.5 w-3.5 text-brand-300" />
              <span dir="ltr">+20 2 5550 1940 • +1 (800) 555-0194</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 text-brand-300" />
              <span>
                {isAr ? 'القاهرة، مصر ونيويورك، أمريكا' : 'Cairo, Egypt & New York, USA'}
              </span>
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-white">
            {isAr ? 'الكتالوج' : 'Catalog'}
          </h3>
          <ul className="mt-3 space-y-2 text-xs text-slate-400">
            <li>
              <Link href="/catalog" className="hover:text-brand-200">
                {isAr ? 'جميع المنتجات' : 'All Products'}
              </Link>
            </li>
            <li>
              <Link href="/catalog?category=Consoles" className="hover:text-brand-200">
                {isAr ? 'بلايستيشن 5، إكس بوكس وسويتش' : 'PS5, Xbox & Nintendo Consoles'}
              </Link>
            </li>
            <li>
              <Link href="/catalog?category=Retro%20%26%20Wii" className="hover:text-brand-200">
                {isAr ? 'نينتندو Wii وأجهزة PSP' : 'Nintendo Wii & PSP Handhelds'}
              </Link>
            </li>
            <li>
              <Link href="/catalog?category=Games" className="hover:text-brand-200">
                {isAr ? 'الألعاب وأذرع التحكم' : 'Games & Controllers'}
              </Link>
            </li>
            <li>
              <Link href="/catalog?category=Laptops" className="hover:text-brand-200">
                {isAr ? 'لابتوبات ومعدات الاستوديو' : 'Laptops & Studio Gear'}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-white">
            {isAr ? 'خدمة العملاء' : 'Customer Care'}
          </h3>
          <ul className="mt-3 space-y-2 text-xs text-slate-400">
            <li>
              <Link href="/about" className="hover:text-brand-200">
                {isAr ? 'من نحن وتواصل معنا' : 'About Us & Contact Us'}
              </Link>
            </li>
            <li>
              <Link href="/track" className="hover:text-brand-200">
                {isAr ? 'تتبّع طلبك مباشرة' : 'Track Your Order'}
              </Link>
            </li>
            <li>
              <Link href="/orders" className="hover:text-brand-200">
                {isAr ? 'سجل الطلبات' : 'Order History'}
              </Link>
            </li>
            <li>
              <Link href="/checkout" className="hover:text-brand-200">
                {isAr ? 'حقيبة التسوق' : 'Shopping Bag'}
              </Link>
            </li>
            <li>
              <Link href="/login" className="hover:text-brand-200">
                {isAr ? 'تسجيل الدخول / حساب جديد' : 'Sign In / Create Account'}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-white">
            {isAr ? 'النشرة البريدية' : 'Newsletter'}
          </h3>
          <p className="mt-3 text-xs leading-relaxed text-slate-400">
            {isAr
              ? 'اشترك ليصلك إشعار مبكر بتخفيضات الأجهزة الجديدة والعروض الموسمية.'
              : 'Subscribe to receive early access to limited hardware drops, seasonal deals, and tech guides.'}
          </p>

          {subscribed ? (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-brand-400/30 bg-brand-500/15 p-3 text-xs font-semibold text-brand-200">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>
                {isAr
                  ? 'تم الاشتراك! استخدم كود SHEHAB10 لخصم 10%.'
                  : 'Subscribed! Check your inbox for 10% off your first order.'}
              </span>
            </div>
          ) : (
            <form onSubmit={handleSubscribe} className="mt-4 flex gap-2">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@gmail.com"
                className="w-full rounded-xl border border-stone-600/60 bg-[#352D2A] px-3 py-2 text-xs text-white placeholder:text-slate-400 focus:border-brand-400 focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Subscribe to newsletter"
                className="store-btn-accent inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{isAr ? 'اشترك' : 'Join'}</span>
              </button>
            </form>
          )}
        </div>
      </div>

      <div className="border-t border-slate-700/60 px-4 py-5 text-center text-[11px] text-slate-400">
        {isAr
          ? '© 2026 استوديو شهاب مظهر. جميع الحقوق محفوظة • أجهزة ألعاب وإلكترونيات مع تتبع مباشر'
          : '© 2026 SHEHAB STUDIO. All rights reserved. • Gaming Consoles, Titles & Live Order Tracking'}
      </div>
    </footer>
  );
}
