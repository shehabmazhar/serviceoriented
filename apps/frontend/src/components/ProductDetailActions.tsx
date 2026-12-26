'use client';

import { ArrowRight, ShieldAlert } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AddToCartButton } from '@/components/AddToCartButton';
import { AuthUser, getAuthUser } from '@/lib/client-auth';
import { useStorePreferences } from '@/lib/preferences';

export function ProductDetailActions({
  sku,
  name,
  price,
  stock,
}: {
  sku: string;
  name: string;
  price: number;
  stock: number;
}) {
  const { isAr } = useStorePreferences();
  const [staffRole, setStaffRole] = useState<AuthUser['role'] | null>(null);

  useEffect(() => {
    const sync = () => {
      const u = getAuthUser();
      setStaffRole(
        u && ['admin', 'delivery', 'customer_service'].includes(u.role)
          ? u.role
          : null,
      );
    };
    sync();
    window.addEventListener('novacart-auth-changed', sync);
    return () => window.removeEventListener('novacart-auth-changed', sync);
  }, []);

  if (staffRole) {
    const portalHref =
      staffRole === 'admin'
        ? '/admin'
        : staffRole === 'delivery'
          ? '/delivery'
          : '/support';
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 text-xs">
        <div className="flex items-center gap-2 font-semibold text-slate-600">
          <ShieldAlert className="h-4 w-4 text-brand-600" />
          <span>
            {isAr
              ? `مسجل كموظف (${staffRole.replace('_', ' ')}) — الشراء متاح للعملاء فقط`
              : `Signed in as Staff (${staffRole.replace('_', ' ')}) — Customer checkout disabled`}
          </span>
        </div>
        <Link
          href={portalHref}
          className="inline-flex items-center gap-1 rounded-lg bg-[#262D27] px-3.5 py-2 font-bold text-white hover:bg-brand-700"
        >
          <span>{isAr ? 'العودة للوحة التحكم' : 'Return to Dashboard'}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-2.5 sm:grid-cols-2">
      <AddToCartButton sku={sku} name={name} price={price} disabled={stock <= 0} />
      <Link
        href="/checkout"
        className="store-btn-accent flex items-center justify-center rounded-xl px-4 py-2.5 text-sm font-bold shadow-sm transition"
      >
        {isAr ? 'إتمام الشراء الآن' : 'Go to Checkout'}
      </Link>
    </div>
  );
}
