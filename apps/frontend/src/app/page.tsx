import {
  ArrowRight,
  Award,
  Gamepad2,
  Globe2,
  Radio,
  ShieldCheck,
  Sparkles,
  Truck,
} from 'lucide-react';
import Link from 'next/link';
import { PriceDisplay } from '@/components/PriceDisplay';
import { ProductCard } from '@/components/ProductCard';
import {
  API_GATEWAY_INTERNAL_URL,
  FALLBACK_PRODUCTS,
  getProductVisual,
  ProductItem,
} from '@/lib/config';

export const revalidate = 60;

async function fetchFeaturedProducts(): Promise<ProductItem[]> {
  try {
    const res = await fetch(`${API_GATEWAY_INTERNAL_URL}/inventory/products`, {
      next: { revalidate: 60 },
    });
    if (res.ok) {
      const data = (await res.json()) as ProductItem[];
      if (Array.isArray(data) && data.length > 0) return data;
    }
  } catch {
    // Fallback when offline
  }
  return FALLBACK_PRODUCTS;
}

export default async function HomePage() {
  const products = await fetchFeaturedProducts();
  const spotlight =
    products.find((p) => p.sku === 'SH-PS5-07') || products[0];
  const spotlightVisual = spotlight
    ? getProductVisual(spotlight.sku, spotlight.price, spotlight.imageUrl)
    : null;

  const gamingConsoles = products.filter(
    (p) => p.category === 'Consoles' || p.category === 'Retro & Wii' || p.category === 'Games',
  );
  const studioGear = products.filter(
    (p) => p.category !== 'Consoles' && p.category !== 'Retro & Wii' && p.category !== 'Games',
  );

  const categoryShowcases = [
    {
      title: 'Next-Gen Consoles',
      category: 'Consoles',
      image: '/images/products/ps5.svg',
      subtitle: 'PS5, Xbox Series X & Switch',
    },
    {
      title: 'Nintendo Wii & PSP',
      category: 'Retro & Wii',
      image: '/images/products/psp.svg',
      subtitle: 'Classic Handheld & Motion',
    },
    {
      title: 'Games & Controllers',
      category: 'Games',
      image: '/images/products/game-ps5.svg',
      subtitle: 'Discs, Cartridges & Pads',
    },
    {
      title: 'Workstations',
      category: 'Laptops',
      image: '/images/products/laptop.jpg',
      subtitle: 'Pro Aluminum Laptops',
    },
    {
      title: 'Studio Audio',
      category: 'Audio',
      image: '/images/products/headphones.jpg',
      subtitle: 'ANC Wireless Gear',
    },
    {
      title: '4K Monitors & Desk',
      category: 'Monitors',
      image: '/images/products/monitor.jpg',
      subtitle: 'Displays, Keyboards & Docks',
    },
  ];

  return (
    <div className="space-y-10">
      {/* Asymmetric Editorial Bento Hero */}
      <section className="grid gap-5 lg:grid-cols-12">
        <div className="relative flex flex-col justify-between overflow-hidden rounded-3xl bg-[#1B2632] p-8 text-white shadow-xl sm:p-12 lg:col-span-8">
          <div className="pointer-events-none absolute -left-16 -top-16 h-72 w-72 rounded-full bg-teal-500/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 right-8 h-72 w-72 rounded-full bg-sky-400/15 blur-3xl" />

          <div className="relative z-10 space-y-5">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-teal-400/30 bg-teal-500/15 px-3.5 py-1 text-xs font-bold text-teal-200">
              <Sparkles className="h-3.5 w-3.5" />
              <span>SHEHAB STORE • Consoles, Games &amp; Studio Tech</span>
            </div>

            <h1 className="text-3xl font-black tracking-tight sm:text-5xl">
              Gaming Consoles &amp; Studio Gear.{' '}
              <span className="bg-gradient-to-r from-teal-300 via-emerald-200 to-sky-300 bg-clip-text text-transparent">
                Delivered Express.
              </span>
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
              Shop PlayStation 5, Xbox Series X, Nintendo Switch OLED, Wii bundles,
              collector PSPs, physical games, and studio workstations — priced in EGP or
              USD with live delivery tracking in Egypt and the United States.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/catalog?category=Consoles"
                className="store-btn-accent inline-flex items-center gap-2 rounded-2xl px-6 py-3 text-sm font-bold shadow-lg transition"
              >
                <Gamepad2 className="h-4 w-4" />
                <span>Shop Gaming Consoles</span>
              </Link>
              <Link
                href="/catalog"
                className="inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
              >
                <span>All Products</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/track"
                className="inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
              >
                <Radio className="h-4 w-4 text-teal-300" />
                <span>Track Order</span>
              </Link>
            </div>
          </div>

          <div className="relative z-10 mt-8 flex flex-wrap gap-6 border-t border-white/10 pt-5 text-xs text-slate-300">
            <div>
              <span className="block text-lg font-black text-white">24h</span>
              <span>Express Dispatch</span>
            </div>
            <div>
              <span className="block text-lg font-black text-teal-200">🇪🇬 &amp; 🇺🇸</span>
              <span>GPS Auto-Currency</span>
            </div>
            <div>
              <span className="block text-lg font-black text-sky-200">PS5 • Xbox • Wii</span>
              <span>Full Console Lineup</span>
            </div>
          </div>
        </div>

        {/* Right Hero Column: Lifestyle Showcase + Spotlight Drop Card */}
        <div className="flex flex-col gap-5 lg:col-span-4">
          <div className="relative min-h-[210px] flex-1 overflow-hidden rounded-3xl border border-slate-200/80 bg-[#1B2632] shadow-lg">
            <img
              src="/images/hero-banner.jpg"
              alt="SHEHAB STORE Flagship Setup"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#1B2632]/90 via-transparent to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-xs text-white">
              <span className="font-bold">2026 Gaming &amp; Creator Drop</span>
              <Link href="/catalog" className="font-bold text-teal-300 hover:underline">
                Explore →
              </Link>
            </div>
          </div>

          {spotlight && spotlightVisual && (
            <Link
              href={`/catalog/${encodeURIComponent(spotlight.sku)}`}
              className="group flex items-center gap-4 rounded-3xl border border-slate-200/80 bg-white/95 p-4 shadow-sm backdrop-blur transition hover:border-teal-400/80 hover:shadow-lg"
            >
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-[#F1F5F4] p-2">
                <img
                  src={spotlightVisual.image}
                  alt={spotlight.name}
                  className="h-full w-full object-contain transition group-hover:scale-105"
                />
              </div>
              <div className="min-w-0 flex-1">
                <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-teal-800">
                  Gaming Spotlight
                </span>
                <div className="mt-1 truncate text-sm font-black text-[#1E293B]">
                  {spotlight.name}
                </div>
                <div className="mt-0.5 text-base font-black text-teal-700">
                  <PriceDisplay amountUsd={spotlight.price} />
                </div>
              </div>
            </Link>
          )}
        </div>
      </section>

      {/* Department Pills */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categoryShowcases.map((cat) => (
          <Link
            key={cat.category}
            href={`/catalog?category=${encodeURIComponent(cat.category)}`}
            className="group flex items-center gap-4 rounded-3xl border border-slate-200/80 bg-white/95 p-4 shadow-sm backdrop-blur-md transition hover:-translate-y-0.5 hover:border-teal-400/70 hover:shadow-md"
          >
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-b from-[#F1F5F4] to-[#F8FAFA] p-2">
              <img
                src={cat.image}
                alt={cat.title}
                className="h-full w-full object-contain transition duration-300 group-hover:scale-105"
              />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-[#1E293B] group-hover:text-teal-700">
                {cat.title}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">{cat.subtitle}</p>
              <span className="mt-2 inline-block text-xs font-bold text-teal-700">
                Shop now →
              </span>
            </div>
          </Link>
        ))}
      </section>

      {/* Trust Strip */}
      <section className="grid gap-4 rounded-3xl border border-slate-200/80 bg-white/95 px-6 py-5 text-xs shadow-sm backdrop-blur-md sm:grid-cols-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
            <Truck className="h-5 w-5" />
          </span>
          <div>
            <div className="font-bold text-[#1E293B]">Express Delivery</div>
            <div className="text-slate-500">Same-day dispatch across Egypt &amp; US</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
            <Globe2 className="h-5 w-5" />
          </span>
          <div>
            <div className="font-bold text-[#1E293B]">GPS Region &amp; Currency</div>
            <div className="text-slate-500">Auto-switches between EGP ج.م and USD $</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <div className="font-bold text-[#1E293B]">2-Year Official Warranty</div>
            <div className="text-slate-500">30-day returns &amp; live customer care</div>
          </div>
        </div>
      </section>

      {/* Gaming Consoles & Games Section */}
      {gamingConsoles.length > 0 && (
        <section className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-0.5 text-[11px] font-bold text-teal-800">
                <Gamepad2 className="h-3.5 w-3.5" />
                <span>PlayStation • Xbox • Nintendo • Wii • PSP</span>
              </div>
              <h2 className="mt-2 text-2xl font-black tracking-tight text-[#1E293B]">
                Gaming Consoles, Handhelds &amp; Games
              </h2>
              <p className="text-xs text-slate-500">
                Current-gen powerhouses, classic motion &amp; handheld consoles, and collector titles
              </p>
            </div>
            <Link
              href="/catalog?category=Consoles"
              className="text-sm font-bold text-teal-700 hover:text-teal-800 hover:underline"
            >
              Browse gaming catalog →
            </Link>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {gamingConsoles.map((product) => (
              <ProductCard key={product.sku} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* Featured Studio Gear Grid */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-2xl font-black tracking-tight text-[#1E293B]">
              Featured Studio Collection
            </h2>
            <p className="text-xs text-slate-500">
              Hand-picked flagship devices ready for immediate dispatch
            </p>
          </div>
          <Link
            href="/catalog"
            className="text-sm font-bold text-teal-700 hover:text-teal-800 hover:underline"
          >
            Explore all products →
          </Link>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {studioGear.map((product) => (
            <ProductCard key={product.sku} product={product} />
          ))}
        </div>
      </section>

      {/* Editorial Brand Promises */}
      <section className="grid gap-6 rounded-3xl border border-slate-200/80 bg-white/95 p-8 shadow-sm backdrop-blur-md md:grid-cols-3">
        <div className="space-y-2">
          <Award className="h-6 w-6 text-teal-700" />
          <h3 className="text-base font-bold text-[#1E293B]">Curated Quality</h3>
          <p className="text-xs leading-relaxed text-slate-600">
            Every console, game edition, laptop, and display is verified for build precision,
            authenticity, and long-term durability before joining our catalog.
          </p>
        </div>
        <div className="space-y-2">
          <Radio className="h-6 w-6 text-slate-700" />
          <h3 className="text-base font-bold text-[#1E293B]">Live Shipment Tracking</h3>
          <p className="text-xs leading-relaxed text-slate-600">
            Follow your order step by step from warehouse packing to your courier&apos;s
            doorstep arrival in real time.
          </p>
        </div>
        <div className="space-y-2">
          <ShieldCheck className="h-6 w-6 text-emerald-700" />
          <h3 className="text-base font-bold text-[#1E293B]">Dedicated Care Team</h3>
          <p className="text-xs leading-relaxed text-slate-600">
            Need help choosing specs, consoles, or adjusting a shipment? Our support
            specialists and delivery coordinators are here to help every day.
          </p>
        </div>
      </section>
    </div>
  );
}
