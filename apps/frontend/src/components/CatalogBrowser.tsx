'use client';

import { SlidersHorizontal, X } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { ProductCard } from '@/components/ProductCard';
import { ProductItem } from '@/lib/config';
import { useStorePreferences } from '@/lib/preferences';

const AR_CATEGORIES: Record<string, string> = {
  All: 'الكل',
  Consoles: 'أجهزة الألعاب',
  'Retro & Wii': 'كلاسيك وWii',
  Games: 'الألعاب',
  Laptops: 'اللابتوبات',
  Audio: 'الصوتيات',
  Monitors: 'الشاشات',
  Accessories: 'الإكسسوارات',
};

export function CatalogBrowser({ products }: { products: ProductItem[] }) {
  const { isAr } = useStorePreferences();
  const searchParams = useSearchParams();
  const router = useRouter();
  const urlCategory = searchParams.get('category') || 'All';
  const urlQuery = searchParams.get('q') || '';

  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'rating'>(
    'featured',
  );

  const categories = useMemo(() => {
    const unique = Array.from(new Set(products.map((p) => p.category)));
    return ['All', ...unique];
  }, [products]);

  const filtered = useMemo(() => {
    const q = urlQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      const catMatch = urlCategory === 'All' || p.category === urlCategory;
      const qMatch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q);
      return catMatch && qMatch;
    });

    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.price - a.price);
    if (sortBy === 'rating') return [...list].sort((a, b) => b.rating - a.rating);
    return list;
  }, [products, urlCategory, urlQuery, sortBy]);

  const selectCategory = (cat: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (cat === 'All') {
      params.delete('category');
    } else {
      params.set('category', cat);
    }
    const qs = params.toString();
    router.push(qs ? `/catalog?${qs}` : '/catalog');
  };

  const clearFilters = () => {
    router.push('/catalog');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white/95 px-5 py-3.5 shadow-sm backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
            <SlidersHorizontal className="h-3.5 w-3.5 text-brand-700" />
            {isAr ? 'القسم:' : 'Category:'}
          </span>
          {categories.map((cat) => {
            const active = urlCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => selectCategory(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  active
                    ? 'bg-[#262D27] text-white shadow-sm'
                    : 'bg-slate-100/90 text-slate-700 hover:bg-brand-50 hover:text-brand-800'
                }`}
              >
                {isAr ? AR_CATEGORIES[cat] || cat : cat}
              </button>
            );
          })}

          {urlQuery && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 rounded-full border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-800 hover:bg-brand-100"
            >
              <span>&ldquo;{urlQuery}&rdquo;</span>
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-3 text-xs">
          <span className="font-medium text-slate-500">
            <strong className="text-[#1E241F]">{filtered.length}</strong>{' '}
            {isAr ? 'منتج' : 'items'}
          </span>
          <select
            aria-label="Sort products"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-brand-600 focus:outline-none"
          >
            <option value="featured">{isAr ? 'المميزة' : 'Featured'}</option>
            <option value="price-asc">{isAr ? 'السعر: الأقل للأعلى' : 'Price: Low to High'}</option>
            <option value="price-desc">{isAr ? 'السعر: الأعلى للأقل' : 'Price: High to Low'}</option>
            <option value="rating">{isAr ? 'الأعلى تقييماً' : 'Highest Rated'}</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-slate-200/80 bg-white/95 p-12 text-center shadow-sm">
          <p className="text-sm font-semibold text-slate-700">
            {isAr
              ? 'لا توجد منتجات مطابقة للبحث أو القسم المختار.'
              : 'No products match your search or selected category.'}
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="store-btn-accent mt-4 rounded-2xl px-5 py-2.5 text-xs font-bold"
          >
            {isAr ? 'عرض كل المنتجات' : 'Show All Products'}
          </button>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((product) => (
            <ProductCard key={product.sku} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
