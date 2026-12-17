import Link from 'next/link';

export function BrandLogo({
  darkText = true,
  showTagline = false,
  href = '/',
}: {
  darkText?: boolean;
  showTagline?: boolean;
  href?: string;
}) {
  const content = (
    <span className="group inline-flex items-center gap-2.5 select-none">
      {/* Battlefield 3 Tactical Glitch S-M Emblem */}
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
              <stop offset="0%" stopColor="#07111E" />
              <stop offset="52%" stopColor="#0284C7" />
              <stop offset="100%" stopColor="#EA580C" />
            </linearGradient>
            <linearGradient id="shehabAccentGrad" x1="8" y1="8" x2="32" y2="32" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#E0F2FE" />
            </linearGradient>
          </defs>
          <rect x="0" y="0" width="40" height="40" rx="10" fill="url(#shehabLogoGrad)" />
          {/* Chromatic Glitch Offset Ghosts inside Emblem */}
          <path
            d="M27.5 13.5C27.5 11.567 25.933 10 24 10H15.5C13.015 10 11 12.015 11 14.5C11 16.985 13.015 19 15.5 19H24.5C26.985 19 29 21.015 29 23.5C29 25.985 26.985 28 24.5 28H15C13.067 28 11.5 26.433 11.5 24.5"
            transform="translate(-1.4, 0)"
            stroke="#38BDF8"
            strokeOpacity="0.6"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M27.5 13.5C27.5 11.567 25.933 10 24 10H15.5C13.015 10 11 12.015 11 14.5C11 16.985 13.015 19 15.5 19H24.5C26.985 19 29 21.015 29 23.5C29 25.985 26.985 28 24.5 28H15C13.067 28 11.5 26.433 11.5 24.5"
            transform="translate(1.4, 0)"
            stroke="#FB923C"
            strokeOpacity="0.65"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M27.5 13.5C27.5 11.567 25.933 10 24 10H15.5C13.015 10 11 12.015 11 14.5C11 16.985 13.015 19 15.5 19H24.5C26.985 19 29 21.015 29 23.5C29 25.985 26.985 28 24.5 28H15C13.067 28 11.5 26.433 11.5 24.5"
            stroke="url(#shehabAccentGrad)"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          {/* Horizontal Glitch Cut Bar */}
          <rect x="3" y="18.5" width="34" height="1.5" fill="#FB923C" fillOpacity="0.7" />
          <circle cx="29" cy="11.5" r="2.1" fill="#FB923C" />
        </svg>
        <span aria-hidden="true" className="bf3-scanlines pointer-events-none absolute inset-0 opacity-40" />
      </span>

      <span className="leading-none">
        <span className="bf3-glitch-wrap whitespace-nowrap">
          <span className="relative z-10 flex items-baseline gap-1.5 whitespace-nowrap uppercase">
            <span
              className={`text-base font-black tracking-[0.06em] sm:text-lg ${
                darkText ? 'text-[#07111E]' : 'text-white'
              }`}
            >
              SHEHAB
            </span>
            <span className="bg-gradient-to-r from-sky-500 via-cyan-400 to-orange-500 bg-clip-text text-base font-black tracking-[0.06em] text-transparent sm:text-lg">
              MAZHAR
            </span>
          </span>

          {/* BF3 Cyan Signal Glitch Layer */}
          <span
            aria-hidden="true"
            className="bf3-glitch-layer-cyan flex items-baseline gap-1.5 whitespace-nowrap text-base font-black uppercase tracking-[0.06em] sm:text-lg"
          >
            <span>SHEHAB</span>
            <span>MAZHAR</span>
          </span>

          {/* BF3 Ember Orange Signal Glitch Layer */}
          <span
            aria-hidden="true"
            className="bf3-glitch-layer-orange flex items-baseline gap-1.5 whitespace-nowrap text-base font-black uppercase tracking-[0.06em] sm:text-lg"
          >
            <span>SHEHAB</span>
            <span>MAZHAR</span>
          </span>

          {/* BF3 Signature Optical Flare Line */}
          <span
            aria-hidden="true"
            className="bf3-flare-line pointer-events-none absolute -bottom-0.5 left-0 right-0 h-[2px] bg-gradient-to-r from-sky-500 via-white to-orange-500"
          />
        </span>

        {showTagline && (
          <span
            className={`mt-1 block text-[9.5px] font-bold tracking-[0.16em] uppercase ${
              darkText ? 'text-slate-500' : 'text-slate-400'
            }`}
          >
            SHEHAB STORE • TECH &amp; GEAR
          </span>
        )}
      </span>
    </span>
  );

  return href ? <Link href={href}>{content}</Link> : content;
}
