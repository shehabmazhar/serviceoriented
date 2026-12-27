import { Suspense } from 'react';
import { CatalogBrowser } from '@/components/CatalogBrowser';
import { T } from '@/components/T';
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
      <div className="rounded-2xl border border-slate-200/80 bg-white/95 px-6 py-5 shadow-sm backdrop-blur">
        <h1 className="text-2xl font-black tracking-tight text-slate-900">
          <T en="SHEHAB STUDIO Catalog" ar="كتالوج استوديو شهاب" />
        </h1>
        <p className="mt-1 text-xs text-slate-600">
          <T
            en="Explore PlayStation 5, Xbox Series X, Nintendo Switch, Wii, PSP consoles, physical games, monitors, and pro gear."
            ar="تصفح أجهزة بلايستيشن وإكس بوكس وسويتش وWii وPSP والألعاب والشاشات واللابتوبات."
          />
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
