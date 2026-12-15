import { Suspense } from 'react';
import { CatalogBrowser } from '@/components/CatalogBrowser';
import {
  API_GATEWAY_INTERNAL_URL,
  FALLBACK_PRODUCTS,
  ProductItem,
} from '@/lib/config';

export const revalidate = 60;

async function fetchCatalogProducts(): Promise<ProductItem[]> {
  try {
    const res = await fetch(`${API_GATEWAY_INTERNAL_URL}/inventory/products`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as ProductItem[];
    if (Array.isArray(data) && data.length > 0) {
      return data;
    }
  } catch {
    // Graceful fallback when offline
  }
  return FALLBACK_PRODUCTS;
}

export default async function CatalogPage() {
  const products = await fetchCatalogProducts();

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-violet-100/90 bg-white/95 px-6 py-5 shadow-sm backdrop-blur">
        <h1 className="text-2xl font-black tracking-tight text-slate-900">
          SHEHAB STORE Catalog
        </h1>
        <p className="mt-1 text-xs text-slate-600">
          Explore our PlayStation, Xbox, Nintendo Switch, Wii, PSP consoles, physical
          games, laptops, and studio essentials with express delivery in Egypt &amp; the
          United States.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="rounded-2xl bg-white/90 p-10 text-center text-sm text-slate-500">
            Loading catalog...
          </div>
        }
      >
        <CatalogBrowser products={products} />
      </Suspense>
    </div>
  );
}
