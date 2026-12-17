'use client';

import { useStorePreferences } from '@/lib/preferences';

export function T({ en, ar }: { en: string; ar: string }) {
  const { isAr } = useStorePreferences();
  return <>{isAr ? ar : en}</>;
}
