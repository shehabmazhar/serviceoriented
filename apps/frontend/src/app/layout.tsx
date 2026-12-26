import type { Metadata } from 'next';
import { AnimatedBackground } from '@/components/AnimatedBackground';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { SupportChatWidget } from '@/components/SupportChatWidget';
import './globals.css';

export const metadata: Metadata = {
  title: 'SHEHAB STORE | Modern Electronics & Express Delivery',
  description:
    'Shop curated laptops, studio audio, 4K displays, and desk gear at SHEHAB STORE with express delivery and live package tracking in Egypt and the United States.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" dir="ltr" data-theme="sage" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('shehab_store_theme');var valid=(t==='sand'||t==='dusk'||t==='dark'||t==='sage')?t:'sage';document.documentElement.setAttribute('data-theme',valid);if(valid==='dark'){document.documentElement.classList.add('dark');}var l=localStorage.getItem('shehab_store_lang');if(l==='ar'){document.documentElement.lang='ar';document.documentElement.dir='rtl';}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="relative flex min-h-screen flex-col text-slate-900 antialiased">
        <AnimatedBackground />
        <Navbar />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-7 pb-20 sm:pb-7">{children}</main>
        <Footer />
        <SupportChatWidget />
      </body>
    </html>
  );
}
