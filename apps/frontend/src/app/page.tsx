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
import { T } from '@/components/T';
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
      titleEn: 'Next-Gen Consoles',
      titleAr: 'أجهزة الجيل الجديد',
      category: 'Consoles',
      image: '/images/products/ps5.svg',
      subEn: 'PS5, Xbox Series X & Switch',
      subAr: 'بلايستيشن 5، إكس بوكس وسويتش',
    },
    {
      titleEn: 'Nintendo Wii & PSP',
      titleAr: 'نينتندو Wii وPSP',
      category: 'Retro & Wii',
      image: '/images/products/psp.svg',
      subEn: 'Classic Handheld & Motion',
      subAr: 'أجهزة كلاسيكية ومحمولة',
    },
    {
      titleEn: 'Games & Controllers',
      titleAr: 'الألعاب وأذرع التحكم',
      category: 'Games',
      image: '/images/products/games-showcase.jpg',
      subEn: 'Discs, Cartridges & Pads',
      subAr: 'أسطوانات وكارتريدج ويد تحكم',
    },
    {
      titleEn: 'Workstations',
      titleAr: 'لابتوبات العمل',
      category: 'Laptops',
      image: '/images/products/laptop.jpg',
      subEn: 'Pro Aluminum Laptops',
      subAr: 'أجهزة ألومنيوم احترافية',
    },
    {
      titleEn: 'Studio Audio',
      titleAr: 'صوتيات الاستوديو',
      category: 'Audio',
      image: '/images/products/headphones.jpg',
      subEn: 'ANC Wireless Gear',
      subAr: 'سماعات لاسلكية بعزل الضوضاء',
    },
    {
      titleEn: '4K Monitors & Desk',
      titleAr: 'شاشات 4K ومعدات المكتب',
      category: 'Monitors',
      image: '/images/products/monitor.jpg',
      subEn: 'Displays, Keyboards & Docks',
      subAr: 'شاشات وكيبوردات ووصلات',
    },
  ];

  return (
    <div className="space-y-10">
      {/* Asymmetric Editorial Bento Hero */}
      <section className="grid gap-5 lg:grid-cols-12">
        <div className="relative flex flex-col justify-between overflow-hidden rounded-3xl bg-[#282220] p-8 text-white shadow-xl sm:p-12 lg:col-span-8">
          <div className="pointer-events-none absolute -left-16 -top-16 h-72 w-72 rounded-full bg-brand-500/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 right-8 h-72 w-72 rounded-full bg-amber-300/10 blur-3xl" />

          <div className="relative z-10 space-y-5">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-brand-300/30 bg-brand-500/15 px-3.5 py-1 text-xs font-bold text-brand-200">
              <Sparkles className="h-3.5 w-3.5" />
              <span>
                <T
                  en="SHEHAB STUDIO • Consoles, Games & Pro Gear"
                  ar="استوديو شهاب • أجهزة ألعاب وكونسول وإلكترونيات"
                />
              </span>
            </div>

            <h1 className="text-3xl font-black tracking-tight sm:text-5xl">
              <T
                en="Next-Gen Consoles & Video Games."
                ar="أجهزة الكونسول وألعاب الفيديو."
              />{' '}
              <span className="bg-gradient-to-r from-brand-200 via-slate-100 to-brand-300 bg-clip-text text-transparent">
                <T en="Tracked Live." ar="بتتبع مباشر لحظة بلحظة." />
              </span>
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
              <T
                en="Shop PlayStation 5, Xbox Series X, Nintendo Switch OLED, Wii bundles, collector PSPs, physical games, and pro setups — priced in EGP or USD with live order tracking."
                ar="تسوق بلايستيشن 5 وإكس بوكس وسويتش وWii وPSP والألعاب واللابتوبات والشاشات — بأسعار الجنيه المصري أو الدولار مع تتبع مباشر للطلبات."
              />
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/catalog?category=Consoles"
                className="store-btn-accent inline-flex items-center gap-2 rounded-2xl px-6 py-3 text-sm font-bold shadow-lg transition"
              >
                <Gamepad2 className="h-4 w-4" />
                <span><T en="Shop Gaming Consoles" ar="تسوّق أجهزة الألعاب" /></span>
              </Link>
              <Link
                href="/catalog"
                className="inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
              >
                <span><T en="All Products" ar="كل المنتجات" /></span>
                <ArrowRight className="h-4 w-4 rtl:rotate-180" />
              </Link>
              <Link
                href="/track"
                className="inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
              >
                <Radio className="h-4 w-4 text-brand-300" />
                <span><T en="Track Order" ar="تتبّع طلبك" /></span>
              </Link>
            </div>
          </div>

          <div className="relative z-10 mt-8 flex flex-wrap gap-6 border-t border-white/10 pt-5 text-xs text-slate-300">
            <div>
              <span className="block text-lg font-black text-white">Live WS</span>
              <span><T en="Real-Time Order Updates" ar="تحديثات مباشرة بالـ WebSockets" /></span>
            </div>
            <div>
              <span className="block text-lg font-black text-brand-200">🇪🇬 &amp; 🇺🇸</span>
              <span><T en="EGP & USD Pricing" ar="تحويل تلقائي للعملة" /></span>
            </div>
            <div>
              <span className="block text-lg font-black text-slate-200">PS5 • Xbox • Switch</span>
              <span><T en="Consoles, Games & Wii/PSP" ar="أحدث الكونسول والألعاب" /></span>
            </div>
          </div>
        </div>

        {/* Right Hero Column: Gaming Lounge Setup + Spotlight Drop Card */}
        <div className="flex flex-col gap-5 lg:col-span-4">
          <div className="relative min-h-[210px] flex-1 overflow-hidden rounded-3xl border border-slate-200/80 bg-[#282220] shadow-lg">
            <img
              src="/images/hero-gaming.jpg"
              alt="Gaming Battle-Station, Fantasy Game Showcase & Pro Controllers"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#282220]/90 via-transparent to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-xs text-white">
              <span className="font-bold">
                <T en="Pro Gaming Lounge & Titles" ar="عالم الألعاب وأقوى الإصدارات" />
              </span>
              <Link href="/catalog?category=Games" className="font-bold text-brand-200 hover:underline">
                <T en="Explore →" ar="استكشف ←" />
              </Link>
            </div>
          </div>

          {spotlight && spotlightVisual && (
            <Link
              href={`/catalog/${encodeURIComponent(spotlight.sku)}`}
              className="group flex items-center gap-4 rounded-3xl border border-slate-200/80 bg-white/95 p-4 shadow-sm backdrop-blur transition hover:border-brand-400/80 hover:shadow-lg"
            >
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-[#EBE6DC] p-2">
                <img
                  src={spotlightVisual.image}
                  alt={spotlight.name}
                  className="h-full w-full object-contain transition group-hover:scale-105"
                />
              </div>
              <div className="min-w-0 flex-1">
                <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-bold text-brand-800">
                  <T en="Gaming Spotlight" ar="نجم الألعاب" />
                </span>
                <div className="mt-1 truncate text-sm font-black text-[#26201D]">
                  {spotlight.name}
                </div>
                <div className="mt-0.5 text-base font-black text-brand-700">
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
            className="group flex items-center gap-4 rounded-3xl border border-slate-200/80 bg-white/95 p-4 shadow-sm backdrop-blur-md transition hover:-translate-y-0.5 hover:border-brand-400/70 hover:shadow-md"
          >
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-b from-[#EBE6DC] to-[#F3EFE6] p-2">
              <img
                src={cat.image}
                alt={cat.titleEn}
                className="h-full w-full object-contain transition duration-300 group-hover:scale-105"
              />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-[#26201D] group-hover:text-brand-700">
                <T en={cat.titleEn} ar={cat.titleAr} />
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                <T en={cat.subEn} ar={cat.subAr} />
              </p>
              <span className="mt-2 inline-block text-xs font-bold text-brand-700">
                <T en="Shop now →" ar="تسوق الآن ←" />
              </span>
            </div>
          </Link>
        ))}
      </section>

      {/* Trust Strip */}
      <section className="grid gap-4 rounded-3xl border border-slate-200/80 bg-white/95 px-6 py-5 text-xs shadow-sm backdrop-blur-md sm:grid-cols-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
            <Truck className="h-5 w-5" />
          </span>
          <div>
            <div className="font-bold text-[#26201D]">
              <T en="Tracked Delivery" ar="تتبع مراحل الطلب" />
            </div>
            <div className="text-slate-500">
              <T en="Follow every stage live until arrival" ar="تابع طلبك خطوة بخطوة حتى التسليم" />
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
            <Globe2 className="h-5 w-5" />
          </span>
          <div>
            <div className="font-bold text-[#26201D]">
              <T en="Region & Currency Switch" ar="تبديل الدولة والعملة" />
            </div>
            <div className="text-slate-500">
              <T en="Auto-switches between EGP ج.م and USD $" ar="تحويل تلقائي بين الجنيه ج.م والدولار $" />
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <div className="font-bold text-[#26201D]">
              <T en="Authentic Consoles & Games" ar="أجهزة وألعاب أصلية" />
            </div>
            <div className="text-slate-500">
              <T en="Tested hardware, verified reviews & PDF invoices" ar="أجهزة مفحوصة وتقييمات حقيقية وفاتورة PDF" />
            </div>
          </div>
        </div>
      </section>

      {/* Gaming Consoles & Games Section */}
      {gamingConsoles.length > 0 && (
        <section className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-0.5 text-[11px] font-bold text-brand-800">
                <Gamepad2 className="h-3.5 w-3.5" />
                <span>PlayStation • Xbox • Nintendo • Wii • PSP</span>
              </div>
              <div className="mt-2 text-2xl font-black tracking-tight text-[#26201D]">
                <T en="Gaming Consoles, Handhelds & Games" ar="أجهزة الكونسول والمحمولة والألعاب" />
              </div>
              <p className="text-xs text-slate-500">
                <T
                  en="Current-gen powerhouses, classic motion & handheld consoles, and collector titles"
                  ar="أقوى أجهزة الجيل الجديد، وأجهزة Wii وPSP الكلاسيكية، والإصدارات المميزة"
                />
              </p>
            </div>
            <Link
              href="/catalog?category=Consoles"
              className="text-sm font-bold text-brand-700 hover:text-brand-800 hover:underline"
            >
              <T en="Browse gaming catalog →" ar="تصفح قسم الألعاب ←" />
            </Link>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {gamingConsoles.map((product) => (
              <ProductCard key={product.sku} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* Featured Laptops & Desk Setup Grid */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-2xl font-black tracking-tight text-[#26201D]">
              <T en="Displays, Audio & Workstations" ar="الشاشات والصوتيات واللابتوبات" />
            </h2>
            <p className="text-xs text-slate-500">
              <T
                en="Monitors, headsets, mechanical keyboards, and workstations ready to order"
                ar="شاشات 4K وسماعات وكيبوردات ولابتوبات جاهزة للطلب"
              />
            </p>
          </div>
          <Link
            href="/catalog"
            className="text-sm font-bold text-brand-700 hover:text-brand-800 hover:underline"
          >
            <T en="Explore all products →" ar="عرض جميع المنتجات ←" />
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
          <Award className="h-6 w-6 text-brand-700" />
          <h3 className="text-base font-bold text-[#26201D]">
            <T en="Curated Quality" ar="جودة مختارة بعناية" />
          </h3>
          <p className="text-xs leading-relaxed text-slate-600">
            <T
              en="Every console, game edition, laptop, and display is verified for build precision, authenticity, and long-term durability before joining our catalog."
              ar="يتم فحص كل جهاز ولعبة ولابتوب وشاشة للتحقق من الأصالة ودقة التصنيع قبل إضافته للمتجر."
            />
          </p>
        </div>
        <div className="space-y-2">
          <Radio className="h-6 w-6 text-slate-700" />
          <h3 className="text-base font-bold text-[#26201D]">
            <T en="Live Shipment Tracking" ar="تتبع مباشر للشحنات" />
          </h3>
          <p className="text-xs leading-relaxed text-slate-600">
            <T
              en="Follow your order step by step from warehouse packing to your courier's doorstep arrival in real time."
              ar="تابع طلبك لحظة بلحظة من التجهيز في المخزن حتى وصول المندوب إلى باب منزلك."
            />
          </p>
        </div>
        <div className="space-y-2">
          <ShieldCheck className="h-6 w-6 text-brand-700" />
          <h3 className="text-base font-bold text-[#26201D]">
            <T en="Dedicated Care Team" ar="فريق دعم متخصص" />
          </h3>
          <p className="text-xs leading-relaxed text-slate-600">
            <T
              en="Need help choosing specs, consoles, or adjusting a shipment? Our support specialists and delivery coordinators are here to help every day."
              ar="تحتاج مساعدة في اختيار المواصفات أو تعديل الشحنة؟ فريق الدعم والتوصيل معك يومياً."
            />
          </p>
        </div>
      </section>
    </div>
  );
}
