import { ShieldCheck, Star, Truck } from 'lucide-react';
import Link from 'next/link';
import { AddToCartButton } from '@/components/AddToCartButton';
import { PriceDisplay } from '@/components/PriceDisplay';
import { T } from '@/components/T';
import { getProductVisual, ProductItem } from '@/lib/config';

export function ProductCard({ product }: { product: ProductItem }) {
  const visual = getProductVisual(product.sku, product.price, product.imageUrl);
  const discountPct =
    visual.listPrice > product.price
      ? Math.round(((visual.listPrice - product.price) / visual.listPrice) * 100)
      : 0;

  return (
    <div className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-200/80 bg-white/95 shadow-sm backdrop-blur-md transition duration-300 hover:-translate-y-1 hover:border-brand-400/70 hover:shadow-xl">
      <Link
        href={`/catalog/${encodeURIComponent(product.sku)}`}
        className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-gradient-to-b from-[#EBE6DC] to-[#F3EFE6] p-6"
      >
        <img
          src={visual.image}
          alt={product.name}
          className="h-full w-full object-contain transition duration-300 group-hover:scale-105"
        />
        <span className="absolute left-3.5 top-3.5 rounded-xl bg-[#1E2430]/90 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur">
          {visual.badge}
        </span>
        {discountPct > 0 && (
          <span className="absolute right-3.5 top-3.5 rounded-xl bg-brand-700 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
            -{discountPct}%
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-center justify-between text-[11px] font-semibold">
            <span className="uppercase tracking-wider text-brand-700">
              {visual.brand} • {product.category}
            </span>
            <span className="inline-flex items-center gap-1 text-slate-700">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              <span>{product.rating.toFixed(1)}</span>
              <span className="text-slate-400">({visual.reviews.toLocaleString()})</span>
            </span>
          </div>

          <Link
            href={`/catalog/${encodeURIComponent(product.sku)}`}
            className="mt-2 line-clamp-1 block text-lg font-extrabold text-[#1E2430] transition group-hover:text-brand-700"
          >
            {product.name}
          </Link>

          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
            {product.description}
          </p>
        </div>

        <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
          <div className="flex items-end justify-between">
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-black tracking-tight text-[#1E2430]">
                  <PriceDisplay amountUsd={product.price} />
                </span>
                {discountPct > 0 && (
                  <span className="text-xs text-slate-400 line-through">
                    <PriceDisplay amountUsd={visual.listPrice} />
                  </span>
                )}
              </div>
              <div className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-slate-500">
                <ShieldCheck className="h-3 w-3 text-brand-600" />
                <span><T en="Sealed & Verified" ar="أصلي ومفحوص" /></span>
              </div>
            </div>

            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                product.stock > 0
                  ? 'bg-brand-50 text-brand-800'
                  : 'bg-rose-50 text-rose-700'
              }`}
            >
              <ShieldCheck className="h-3 w-3" />
              {product.stock > 0 ? (
                <>
                  {product.stock} <T en="in stock" ar="متاح" />
                </>
              ) : (
                <T en="Sold out" ar="نفذت الكمية" />
              )}
            </span>
          </div>

          <AddToCartButton
            sku={product.sku}
            name={product.name}
            price={product.price}
            disabled={product.stock <= 0}
          />
        </div>
      </div>
    </div>
  );
}
