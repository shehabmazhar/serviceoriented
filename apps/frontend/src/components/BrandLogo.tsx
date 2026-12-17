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
    <span className="group inline-flex items-center gap-2.5">
      {/* Custom Geometric S-Prism Emblem */}
      <svg
        width="38"
        height="38"
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 drop-shadow-sm transition duration-300 group-hover:scale-105 group-hover:rotate-3"
      >
        <defs>
          <linearGradient id="shehabLogoGrad" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0A1628" />
            <stop offset="52%" stopColor="#0284C7" />
            <stop offset="100%" stopColor="#EA580C" />
          </linearGradient>
          <linearGradient id="shehabAccentGrad" x1="10" y1="8" x2="30" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#E0F2FE" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="36" height="36" rx="11" fill="url(#shehabLogoGrad)" />
        <path
          d="M27.5 13.5C27.5 11.567 25.933 10 24 10H15.5C13.015 10 11 12.015 11 14.5C11 16.985 13.015 19 15.5 19H24.5C26.985 19 29 21.015 29 23.5C29 25.985 26.985 28 24.5 28H15C13.067 28 11.5 26.433 11.5 24.5"
          stroke="url(#shehabAccentGrad)"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <circle cx="28" cy="12" r="2.2" fill="#FB923C" />
      </svg>

      <span className="leading-none">
        <span className="flex items-baseline gap-1">
          <span
            className={`text-base font-black tracking-tight sm:text-lg ${
              darkText ? 'text-[#0A1628]' : 'text-white'
            }`}
          >
            SHEHAB
          </span>
          <span className="bg-gradient-to-r from-sky-600 via-cyan-500 to-orange-500 bg-clip-text text-base font-black tracking-tight text-transparent sm:text-lg">
            STORE
          </span>
        </span>
        {showTagline && (
          <span
            className={`mt-0.5 block text-[10px] font-semibold tracking-wider ${
              darkText ? 'text-slate-500' : 'text-slate-400'
            }`}
          >
            STUDIO TECH &amp; GEAR
          </span>
        )}
      </span>
    </span>
  );

  return href ? <Link href={href}>{content}</Link> : content;
}
