'use client';

import Link from 'next/link';
import { useStorePreferences } from '@/lib/preferences';

export function BrandLogo({
  darkText = true,
  showTagline = false,
  href = '/',
}: {
  darkText?: boolean;
  showTagline?: boolean;
  href?: string;
}) {
  const { isDark, isAr } = useStorePreferences();
  const useLightTextOnBrand = !darkText || isDark;

  const content = (
    <span dir="ltr" className="group inline-flex items-center gap-2.5 select-none">
      {/* Glitch S-M Emblem */}
      <span className="relative inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center overflow-hidden rounded-xl shadow-md transition duration-300 group-hover:scale-105">
        <svg
          width="38"
          height="38"
          viewBox="0 0 40 40"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-full w-full"
        >
          <defs>
            <linearGradient id="shehabLogoGrad" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#282220" />
              <stop offset="52%" stopColor="#6F3928" />
              <stop offset="100%" stopColor="#A45D44" />
            </linearGradient>
            <linearGradient id="shehabAccentGrad" x1="8" y1="8" x2="32" y2="32" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#F5E5DE" />
            </linearGradient>
          </defs>
          <rect x="0" y="0" width="40" height="40" rx="10" fill="url(#shehabLogoGrad)" />
          <path
            d="M27.5 13.5C27.5 11.567 25.933 10 24 10H15.5C13.015 10 11 12.015 11 14.5C11 16.985 13.015 19 15.5 19H24.5C26.985 19 29 21.015 29 23.5C29 25.985 26.985 28 24.5 28H15C13.067 28 11.5 26.433 11.5 24.5"
            transform="translate(-1.2, 0)"
            stroke="#D6A08B"
            strokeOpacity="0.45"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            d="M27.5 13.5C27.5 11.567 25.933 10 24 10H15.5C13.015 10 11 12.015 11 14.5C11 16.985 13.015 19 15.5 19H24.5C26.985 19 29 21.015 29 23.5C29 25.985 26.985 28 24.5 28H15C13.067 28 11.5 26.433 11.5 24.5"
            transform="translate(1.2, 0)"
            stroke="#E8C6B8"
            strokeOpacity="0.45"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            d="M27.5 13.5C27.5 11.567 25.933 10 24 10H15.5C13.015 10 11 12.015 11 14.5C11 16.985 13.015 19 15.5 19H24.5C26.985 19 29 21.015 29 23.5C29 25.985 26.985 28 24.5 28H15C13.067 28 11.5 26.433 11.5 24.5"
            stroke="url(#shehabAccentGrad)"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <circle cx="29" cy="11.5" r="2.1" fill="#D6A08B" />
        </svg>
        <span aria-hidden="true" className="bf3-scanlines pointer-events-none absolute inset-0 opacity-20" />
      </span>

      <span className="leading-none">
        <span className="bf3-glitch-wrap whitespace-nowrap">
          <span className="relative z-10 flex items-baseline gap-1.5 whitespace-nowrap uppercase">
            <span
              className={`text-base font-black tracking-[0.06em] sm:text-lg ${
                useLightTextOnBrand ? 'text-white' : 'text-[#26201D]'
              }`}
            >
              SHEHAB
            </span>
            <span
              className={`bg-clip-text text-base font-black tracking-[0.06em] text-transparent sm:text-lg ${
                useLightTextOnBrand
                  ? 'bg-gradient-to-r from-brand-200 via-brand-300 to-slate-200'
                  : 'bg-gradient-to-r from-brand-700 via-brand-600 to-slate-600'
              }`}
            >
              MAZHAR
            </span>
          </span>

          <span
            aria-hidden="true"
            className="bf3-glitch-layer-cyan flex items-baseline gap-1.5 whitespace-nowrap text-base font-black uppercase tracking-[0.06em] sm:text-lg"
          >
            <span>SHEHAB</span>
            <span>MAZHAR</span>
          </span>

          <span
            aria-hidden="true"
            className="bf3-glitch-layer-orange flex items-baseline gap-1.5 whitespace-nowrap text-base font-black uppercase tracking-[0.06em] sm:text-lg"
          >
            <span>SHEHAB</span>
            <span>MAZHAR</span>
          </span>

          <span
            aria-hidden="true"
            className="bf3-flare-line pointer-events-none absolute -bottom-0.5 left-0 right-0 h-[1.5px] bg-gradient-to-r from-brand-600/60 via-brand-300/70 to-slate-400/50"
          />
        </span>

        {showTagline && (
          <span
            className={`mt-1 block text-[9.5px] font-bold tracking-[0.14em] uppercase ${
              useLightTextOnBrand ? 'text-slate-400' : 'text-slate-500'
            }`}
          >
            {isAr ? 'استوديو شهاب • ألعاب وتقنية' : 'SHEHAB STUDIO • GAMES & TECH'}
          </span>
        )}
      </span>
    </span>
  );

  return href ? <Link href={href}>{content}</Link> : content;
}
