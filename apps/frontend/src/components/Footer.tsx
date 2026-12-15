'use client';

import { CheckCircle2, Mail, MapPin, Phone, Send } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { BrandLogo } from '@/components/BrandLogo';
import { getAuthUser } from '@/lib/client-auth';

export function Footer() {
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
      <footer className="mt-16 border-t border-cyan-950/30 bg-[#0B162C] text-slate-400">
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
            <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 text-[10px] font-bold uppercase text-cyan-300">
              Internal Staff Workspace ({staffRole.replace('_', ' ')})
            </span>
          </div>
          <div>
            SHEHAB STORE Operations Network • Internal Support &amp; Fulfillment Console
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
    <footer className="mt-16 border-t border-violet-950/20 bg-[#110B29] text-slate-300">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-3">
          <BrandLogo darkText={false} showTagline href="/" />
          <p className="text-xs leading-relaxed text-slate-400">
            Flagship studio electronics, monitors, and custom peripherals delivered across
            Egypt and the United States.
          </p>
          <div className="space-y-1.5 pt-1 text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <Mail className="h-3.5 w-3.5 text-cyan-400" />
              <span>support@shehabstore.com</span>
            </div>
            <div className="flex items-center gap-2">
              <Phone className="h-3.5 w-3.5 text-cyan-400" />
              <span>+20 2 5550 1940 • +1 (800) 555-0194</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 text-cyan-400" />
              <span>Cairo, Egypt &amp; New York, USA</span>
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-white">
            Catalog
          </h3>
          <ul className="mt-3 space-y-2 text-xs text-slate-400">
            <li>
              <Link href="/catalog" className="hover:text-cyan-300">
                All Products
              </Link>
            </li>
            <li>
              <Link href="/catalog?category=Consoles" className="hover:text-cyan-300">
                PS5, Xbox &amp; Nintendo Consoles
              </Link>
            </li>
            <li>
              <Link href="/catalog?category=Retro%20%26%20Wii" className="hover:text-cyan-300">
                Nintendo Wii &amp; PSP Handhelds
              </Link>
            </li>
            <li>
              <Link href="/catalog?category=Games" className="hover:text-cyan-300">
                Games &amp; Controllers
              </Link>
            </li>
            <li>
              <Link href="/catalog?category=Laptops" className="hover:text-cyan-300">
                Laptops &amp; Studio Gear
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-white">
            Customer Care
          </h3>
          <ul className="mt-3 space-y-2 text-xs text-slate-400">
            <li>
              <Link href="/about" className="hover:text-cyan-300">
                About Us &amp; Contact Us
              </Link>
            </li>
            <li>
              <Link href="/track" className="hover:text-cyan-300">
                Track Your Order
              </Link>
            </li>
            <li>
              <Link href="/orders" className="hover:text-cyan-300">
                Order History
              </Link>
            </li>
            <li>
              <Link href="/checkout" className="hover:text-cyan-300">
                Shopping Bag
              </Link>
            </li>
            <li>
              <Link href="/login" className="hover:text-cyan-300">
                Sign In / Create Account
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-white">
            Newsletter
          </h3>
          <p className="mt-3 text-xs leading-relaxed text-slate-400">
            Subscribe to receive early access to limited hardware drops, seasonal deals,
            and tech guides.
          </p>

          {subscribed ? (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-cyan-400/30 bg-cyan-500/10 p-3 text-xs font-semibold text-cyan-200">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>Subscribed! Check your inbox for 10% off your first order.</span>
            </div>
          ) : (
            <form onSubmit={handleSubscribe} className="mt-4 flex gap-2">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@gmail.com"
                className="w-full rounded-xl border border-violet-800/70 bg-[#1B133D] px-3 py-2 text-xs text-white placeholder:text-slate-400 focus:border-cyan-400 focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Subscribe to newsletter"
                className="store-btn-accent inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Join</span>
              </button>
            </form>
          )}
        </div>
      </div>

      <div className="border-t border-violet-900/50 px-4 py-5 text-center text-[11px] text-slate-400">
        © 2026 SHEHAB STORE. All rights reserved. • Express Delivery in Egypt &amp; United States
      </div>
    </footer>
  );
}
