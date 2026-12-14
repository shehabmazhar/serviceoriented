import { Award, Globe2, Headphones, Mail, MapPin, Phone, ShieldCheck, Truck } from 'lucide-react';
import Link from 'next/link';

export const dynamic = 'force-static';

export default function AboutPage() {
  return (
    <div className="space-y-8">
      <div className="rounded-3xl border border-violet-100/90 bg-white/95 p-8 shadow-sm backdrop-blur md:p-10">
        <span className="inline-block rounded-full bg-violet-50 px-3 py-1 text-xs font-bold text-violet-700">
          About SHEHAB STORE
        </span>
        <h1 className="mt-3 text-3xl font-black tracking-tight text-slate-900">
          Built for Creators, Engineers &amp; Everyday Performance
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-600">
          Founded with a focus on studio-grade hardware and effortless fulfillment, SHEHAB
          STORE curates high-performance laptops, wireless audio, 4K IPS displays, and
          precision peripherals. With regional distribution centers in Cairo and New York, we
          deliver verified electronics to your doorstep with real-time order transparency.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-violet-100/90 bg-white/95 p-6 shadow-sm">
          <Globe2 className="h-6 w-6 text-violet-600" />
          <h2 className="mt-3 text-base font-bold text-slate-900">Egypt &amp; US Hubs</h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            GPS-aware regional storefront serving customers across Cairo, Giza, Alexandria,
            and all 50 US states.
          </p>
        </div>
        <div className="rounded-2xl border border-violet-100/90 bg-white/95 p-6 shadow-sm">
          <Truck className="h-6 w-6 text-violet-600" />
          <h2 className="mt-3 text-base font-bold text-slate-900">Express Courier Fleet</h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            Dedicated delivery specialists update every milestone from warehouse dispatch to
            doorstep handoff.
          </p>
        </div>
        <div className="rounded-2xl border border-violet-100/90 bg-white/95 p-6 shadow-sm">
          <Headphones className="h-6 w-6 text-violet-600" />
          <h2 className="mt-3 text-base font-bold text-slate-900">Customer Service Desk</h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            Direct support specialists available 7 days a week for order adjustments,
            warranty claims, and returns.
          </p>
        </div>
        <div className="rounded-2xl border border-violet-100/90 bg-white/95 p-6 shadow-sm">
          <Award className="h-6 w-6 text-violet-600" />
          <h2 className="mt-3 text-base font-bold text-slate-900">Verified Warranty</h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            Every product includes an official 2-year hardware warranty and a 30-day
            no-questions-asked return policy.
          </p>
        </div>
      </div>

      {/* Contact Us Section */}
      <div className="grid gap-6 rounded-3xl border border-violet-100/90 bg-white/95 p-8 shadow-sm md:grid-cols-2">
        <div className="space-y-3">
          <h2 className="text-xl font-black text-slate-900">Contact Us</h2>
          <p className="text-xs leading-relaxed text-slate-600">
            Have a question about an order, bulk corporate pricing, or product compatibility?
            Reach our regional customer care hubs directly.
          </p>
          <div className="space-y-2.5 pt-2 text-sm text-slate-700">
            <div className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 text-violet-600" />
              <span>support@shehabstore.com</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 text-violet-600" />
              <span>+20 2 5550 1940 (Egypt) • +1 (800) 555-0194 (USA)</span>
            </div>
            <div className="flex items-center gap-2.5">
              <MapPin className="h-4 w-4 text-violet-600" />
              <span>Maadi Tech Hub, Cairo • Fifth Ave Suite, New York</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-slate-100 bg-slate-50 p-6">
          <div>
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <ShieldCheck className="h-5 w-5 text-violet-600" />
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
              Browse Catalog
            </Link>
            <Link
              href="/track"
              className="store-btn-primary rounded-xl px-5 py-2.5 text-xs font-bold"
            >
              Track Order
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
