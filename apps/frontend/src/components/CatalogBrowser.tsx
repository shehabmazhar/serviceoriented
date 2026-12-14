'use client';

import { SlidersHorizontal, X } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { ProductCard } from '@/components/ProductCard';
import { ProductItem } from '@/lib/config';

export function CatalogBrowser({ products }: { products: ProductItem[] }) {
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
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-100 bg-white/90 px-5 py-3.5 shadow-sm backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
            <SlidersHorizontal className="h-3.5 w-3.5 text-violet-600" />
            Category:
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
                    ? 'bg-[#120D2D] text-white shadow-sm'
                    : 'bg-violet-50/70 text-slate-600 hover:bg-violet-100 hover:text-violet-800'
                }`}
              >
                {cat}
              </button>
            );
          })}

          {urlQuery && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 rounded-full border border-violet-200 bg-violet-50 px-3 py-1.5 text-xs font-bold text-violet-800 hover:bg-violet-100"
            >
              <span>&ldquo;{urlQuery}&rdquo;</span>
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-3 text-xs">
          <span className="font-medium text-slate-500">
            <strong className="text-[#120D2D]">{filtered.length}</strong> items
          </span>
          <select
            aria-label="Sort products"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="rounded-xl border border-violet-100 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-violet-600 focus:outline-none"
          >
            <option value="featured">Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="rating">Highest Rated</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-violet-100 bg-white/90 p-12 text-center shadow-sm">
          <p className="text-sm font-semibold text-slate-700">
            No products match your search or selected category.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="store-btn-accent mt-4 rounded-2xl px-5 py-2.5 text-xs font-bold"
          >
            Show All Products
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
