'use client';

import { CheckCircle2, MessageSquarePlus, Star } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { getAuthToken } from '@/lib/client-auth';
import { API_GATEWAY_URL } from '@/lib/config';
import { useStorePreferences } from '@/lib/preferences';

interface ReviewItem {
  _id: string;
  authorName: string;
  rating: number;
  comment: string;
  verifiedPurchase?: boolean;
  createdAt: string;
}

export function ProductReviews({
  sku,
  initialRating,
}: {
  sku: string;
  initialRating: number;
}) {
  const { isAr } = useStorePreferences();
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [avgRating, setAvgRating] = useState(initialRating);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [hasToken, setHasToken] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const loadReviews = useCallback(async () => {
    try {
      const res = await fetch(
        `${API_GATEWAY_URL}/inventory/products/${encodeURIComponent(sku)}/reviews`,
      );
      if (!res.ok) return;
      const body = await res.json();
      if (Array.isArray(body?.reviews)) {
        setReviews(body.reviews);
      }
      if (typeof body?.averageRating === 'number') {
        setAvgRating(body.averageRating);
      }
    } catch {
      // ignore offline
    }
  }, [sku]);

  useEffect(() => {
    setHasToken(Boolean(getAuthToken()));
    loadReviews();
  }, [loadReviews]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getAuthToken();
    if (!token) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const res = await fetch(
        `${API_GATEWAY_URL}/inventory/products/${encodeURIComponent(sku)}/reviews`,
        {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ rating, comment: comment.trim() }),
        },
      );
      const body = await res.json();
      if (!res.ok) {
        throw new Error(body?.message || 'Unable to submit review');
      }
      setComment('');
      setNotice('Thank you! Your verified review has been published.');
      await loadReviews();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to post review');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-3xl border border-slate-200/80 bg-white/95 p-6 shadow-sm backdrop-blur md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <h2 className="text-xl font-black text-slate-900">
            {isAr ? 'تقييمات العملاء الموثقة' : 'Verified Customer Reviews'}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            {isAr ? `آراء مباشرة للمنتج ${sku}` : `Live feedback stored for SKU ${sku}`}
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-2xl bg-brand-50/70 px-4 py-2.5">
          <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
          <div>
            <div className="text-lg font-black text-slate-900">
              {avgRating.toFixed(1)} / 5.0
            </div>
            <div className="text-[11px] font-semibold text-brand-800">
              {reviews.length}{' '}
              {isAr ? 'تقييم' : `customer ${reviews.length === 1 ? 'review' : 'reviews'}`}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-5">
          {hasToken ? (
            <form
              onSubmit={handleSubmit}
              className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/80 p-5"
            >
              <div className="flex items-center gap-2 text-sm font-black text-slate-900">
                <MessageSquarePlus className="h-4 w-4 text-brand-700" />
                <span>{isAr ? 'اكتب تقييمك' : 'Write a Review'}</span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600">
                  {isAr ? 'تقييمك' : 'Your Rating'}
                </label>
                <div className="mt-1.5 flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      aria-label={`Rate ${star} stars`}
                      className="rounded-lg p-1 transition hover:scale-110"
                    >
                      <Star
                        className={`h-6 w-6 ${
                          star <= rating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-xs font-bold text-slate-700">
                    {rating} / 5
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600">
                  {isAr ? 'تجربتك مع المنتج' : 'Your Experience'}
                </label>
                <textarea
                  rows={3}
                  required
                  minLength={4}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder={
                    isAr
                      ? 'شاركنا رأيك في جودة التصنيع والأداء وسرعة التوصيل...'
                      : 'Share build quality, performance, or delivery speed...'
                  }
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-brand-600 focus:outline-none"
                />
              </div>

              {notice && (
                <div className="rounded-xl bg-brand-50 px-3 py-2 text-xs font-bold text-brand-800">
                  {notice}
                </div>
              )}
              {error && (
                <div className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="store-btn-accent w-full rounded-xl py-2.5 text-xs font-bold shadow-sm disabled:opacity-50"
              >
                {busy
                  ? isAr ? 'جاري النشر...' : 'Publishing...'
                  : isAr ? 'نشر التقييم' : 'Post Verified Review'}
              </button>
            </form>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-6 text-center">
              <p className="text-xs font-semibold text-slate-700">
                {isAr
                  ? 'سجّل الدخول لتقييم هذا المنتج ومشاركة تجربتك.'
                  : 'Sign in to rate this product and share your review.'}
              </p>
              <Link
                href="/login"
                className="store-btn-accent mt-3 inline-block rounded-xl px-5 py-2 text-xs font-bold"
              >
                {isAr ? 'سجّل الدخول للتقييم' : 'Sign In to Review'}
              </Link>
            </div>
          )}
        </div>

        <div className="space-y-3 lg:col-span-7">
          {reviews.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500">
              {isAr
                ? 'لا توجد تقييمات بعد لهذا المنتج. كن أول من يقيّمه!'
                : 'No reviews yet for this product. Be the first to review it!'}
            </div>
          ) : (
            reviews.map((rev) => (
              <div
                key={rev._id}
                className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black text-slate-900">
                      {rev.authorName}
                    </span>
                    {rev.verifiedPurchase && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-bold text-brand-800">
                        <CheckCircle2 className="h-3 w-3" />
                        {isAr ? 'مشتري موثق' : 'Verified Buyer'}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`h-3.5 w-3.5 ${
                          i < rev.rating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-200'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-700">
                  {rev.comment}
                </p>
                <div className="mt-1.5 text-[10px] text-slate-400">
                  {new Date(rev.createdAt).toLocaleDateString()}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
