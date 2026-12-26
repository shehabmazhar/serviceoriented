import { Award, Globe2, Headphones, Mail, MapPin, Phone, ShieldCheck, Truck } from 'lucide-react';
import Link from 'next/link';
import { T } from '@/components/T';

export const dynamic = 'force-static';

export default function AboutPage() {
  return (
    <div className="space-y-8">
      <div className="rounded-3xl border border-slate-200/80 bg-white/95 p-8 shadow-sm backdrop-blur md:p-10">
        <span className="inline-block rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-800">
          <T en="About SHEHAB STORE" ar="عن متجر شهاب" />
        </span>
        <h1 className="mt-3 text-3xl font-black tracking-tight text-slate-900">
          <T
            en="Built for Creators, Engineers & Everyday Performance"
            ar="مصمم لصنّاع المحتوى والمهندسين وعشاق الأداء"
          />
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-600">
          <T
            en="Founded with a focus on studio-grade hardware and effortless fulfillment, SHEHAB STORE curates high-performance laptops, wireless audio, 4K IPS displays, gaming consoles, and precision peripherals with regional hubs in Cairo and New York."
            ar="نقدم في متجر شهاب مظهر أحدث أجهزة الألعاب واللابتوبات الاحترافية والشاشات والصوتيات مع شحن سريع وتتبع مباشر من مراكزنا في القاهرة ونيويورك."
          />
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-6 shadow-sm">
          <Globe2 className="h-6 w-6 text-brand-700" />
          <h2 className="mt-3 text-base font-bold text-slate-900">Egypt &amp; US Hubs</h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            GPS-aware regional storefront serving customers across Cairo, Giza, Alexandria,
            and all 50 US states.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-6 shadow-sm">
          <Truck className="h-6 w-6 text-brand-700" />
          <h2 className="mt-3 text-base font-bold text-slate-900">Express Courier Fleet</h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            Dedicated delivery specialists update every milestone from warehouse dispatch to
            doorstep handoff.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-6 shadow-sm">
          <Headphones className="h-6 w-6 text-brand-700" />
          <h2 className="mt-3 text-base font-bold text-slate-900">Customer Service Desk</h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            Direct support specialists available 7 days a week for order adjustments,
            warranty claims, and returns.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-6 shadow-sm">
          <Award className="h-6 w-6 text-brand-700" />
          <h2 className="mt-3 text-base font-bold text-slate-900">Verified Warranty</h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            Every product includes an official 2-year hardware warranty and a 30-day
            no-questions-asked return policy.
          </p>
        </div>
      </div>

      {/* Contact Us Section */}
      <div className="grid gap-6 rounded-3xl border border-slate-200/80 bg-white/95 p-8 shadow-sm md:grid-cols-2">
        <div className="space-y-3">
          <h2 className="text-xl font-black text-slate-900">
            <T en="Contact Us" ar="تواصل معنا" />
          </h2>
          <p className="text-xs leading-relaxed text-slate-600">
            <T
              en="Have a question about an order, bulk corporate pricing, or product compatibility? Reach our regional customer care hubs directly."
              ar="هل لديك استفسار عن طلب أو ضمان أو توافق أجهزة؟ تواصل مع فريق خدمة العملاء مباشرة."
            />
          </p>
          <div className="space-y-2.5 pt-2 text-sm text-slate-700">
            <div className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 text-brand-700" />
              <span>support@shehabstore.com</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 text-brand-700" />
              <span>+20 2 5550 1940 (Egypt) • +1 (800) 555-0194 (USA)</span>
            </div>
            <div className="flex items-center gap-2.5">
              <MapPin className="h-4 w-4 text-brand-700" />
              <span>Maadi Tech Hub, Cairo • Fifth Ave Suite, New York</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-slate-100 bg-slate-50 p-6">
          <div>
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <ShieldCheck className="h-5 w-5 text-brand-700" />
              <span>Ready to explore?</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Browse our full electronics collection or track an active shipment in real
              time.
            </p>
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/catalog"
              className="store-btn-accent rounded-xl px-5 py-2.5 text-xs font-bold"
            >
              <T en="Browse Catalog" ar="تصفح الكتالوج" />
            </Link>
            <Link
              href="/track"
              className="store-btn-primary rounded-xl px-5 py-2.5 text-xs font-bold"
            >
              <T en="Track Order" ar="تتبع الطلب" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
