'use client';

import { Check, Eye, ShoppingBag } from 'lucide-react';
import { useEffect, useState } from 'react';
import { addToCart, AuthUser, getAuthUser } from '@/lib/client-auth';

export function AddToCartButton({
  sku,
  name,
  price,
  disabled,
  label,
}: {
  sku: string;
  name: string;
  price: number;
  disabled?: boolean;
  label?: string;
}) {
  const [added, setAdded] = useState(false);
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
    return (
      <div className="flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-100 px-4 py-2.5 text-xs font-bold text-slate-500">
        <Eye className="h-3.5 w-3.5" />
        <span>Staff View Only (No Ordering)</span>
      </div>
    );
  }

  const handleClick = () => {
    addToCart({ sku, name, price });
    setAdded(true);
    setTimeout(() => setAdded(false), 1600);
  };

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={handleClick}
      className={`flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-bold shadow-sm transition ${
        disabled
          ? 'cursor-not-allowed bg-slate-100 text-slate-400'
          : added
            ? 'bg-cyan-600 text-white'
            : 'store-btn-accent'
      }`}
    >
      {added ? (
        <>
          <Check className="h-4 w-4" />
          <span>Added to Bag</span>
        </>
      ) : (
        <>
          <ShoppingBag className="h-4 w-4" />
          <span>{disabled ? 'Out of Stock' : label || 'Add to Bag'}</span>
        </>
      )}
    </button>
  );
}
