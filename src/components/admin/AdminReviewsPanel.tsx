import React, { useMemo, useState } from 'react';
import {
  Camera,
  Check,
  Home,
  Loader2,
  Plus,
  RefreshCw,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { AccountKind } from '../../context/AuthContext';
import { useCatalog } from '../../context/CatalogContext';
import {
  compressReviewPhoto,
  useReviews,
} from '../../context/ReviewsContext';
import { WmSurface } from '../ui/WatermelonContainer';

interface AdminReviewsPanelProps {
  onNotify: (msg: string) => void;
}

type ReviewFilter = 'all' | 'pending' | 'approved' | 'home';

export function AdminReviewsPanel({ onNotify }: AdminReviewsPanelProps) {
  const { products } = useCatalog();
  const {
    reviews,
    reviewsLoading,
    refreshReviews,
    createAdminHomeReview,
    toggleApproveReview,
    toggleFeatureOnHome,
    deleteReview,
  } = useReviews();

  const [filter, setFilter] = useState<ReviewFilter>('all');
  const [showAddForm, setShowAddForm] = useState(false);

  // Admin-only Home Review creator form
  const [authorName, setAuthorName] = useState('');
  const [authorCity, setAuthorCity] = useState('');
  const [accountKind, setAccountKind] = useState<AccountKind>('business');
  const [productId, setProductId] = useState('');
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoKb, setPhotoKb] = useState(0);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const counts = useMemo(() => {
    const pending = reviews.filter((r) => !r.approved).length;
    const approved = reviews.filter((r) => r.approved).length;
    const home = reviews.filter((r) => r.approved && r.featuredOnHome).length;
    return { total: reviews.length, pending, approved, home };
  }, [reviews]);

  const filteredReviews = useMemo(() => {
    switch (filter) {
      case 'pending':
        return reviews.filter((r) => !r.approved);
      case 'approved':
        return reviews.filter((r) => r.approved);
      case 'home':
        return reviews.filter((r) => r.approved && r.featuredOnHome);
      default:
        return reviews;
    }
  }, [reviews, filter]);

  const getProductName = (id: string | null) => {
    if (!id) return 'General / Home Page';
    return products.find((p) => p.id === id)?.name || id;
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError('');
    setPhotoBusy(true);
    try {
      const { dataUrl, sizeKb } = await compressReviewPhoto(file);
      setPhotoUrl(dataUrl);
      setPhotoKb(sizeKb);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Invalid image file.');
    } finally {
      setPhotoBusy(false);
      e.target.value = '';
    }
  };

  const handleCreateHomeReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      const res = await createAdminHomeReview({
        authorName,
        authorCity,
        accountKind,
        rating,
        title,
        comment,
        productId: productId || null,
        photoUrl: photoUrl || undefined,
      });
      if (!res.ok) {
        setFormError(res.error || 'Could not publish Home review.');
        return;
      }
      if (res.warning) onNotify(`Review saved, but audit history did not save: ${res.warning}`);
      setAuthorName('');
      setAuthorCity('');
      setProductId('');
      setRating(5);
      setTitle('');
      setComment('');
      setPhotoUrl('');
      setPhotoKb(0);
      setShowAddForm(false);
      onNotify('Published new featured Home Page review.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Add Home Review CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-ink">
            Customer Reviews &amp; Home Page Curation
          </h2>
          <p className="text-xs text-muted mt-0.5">
            Approve product reviews from signed-in users, inspect low-res pack
            photos, or publish verified Home Page reviews (Admin-only).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void refreshReviews()}
            disabled={reviewsLoading}
            className="min-h-[40px] px-3.5 rounded-lg border border-line bg-surface hover:border-forest text-xs font-semibold text-ink inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${reviewsLoading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="min-h-[40px] px-4 rounded-lg bg-forest hover:bg-forest-dark text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{showAddForm ? 'Close Form' : 'Add Home Page Review'}</span>
          </button>
        </div>
      </div>

      {/* 4 Compact Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <WmSurface className="p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            Total Reviews
          </p>
          <p className="mt-1 text-2xl font-bold text-ink tabular-nums">
            {counts.total}
          </p>
        </WmSurface>
        <WmSurface className="p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-haldi">
            Pending Approval
          </p>
          <p className="mt-1 text-2xl font-bold text-haldi tabular-nums">
            {counts.pending}
          </p>
        </WmSurface>
        <WmSurface className="p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-forest">
            Published Live
          </p>
          <p className="mt-1 text-2xl font-bold text-forest tabular-nums">
            {counts.approved}
          </p>
        </WmSurface>
        <WmSurface className="p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            Featured on Home
          </p>
          <p className="mt-1 text-2xl font-bold text-ink tabular-nums">
            {counts.home}
          </p>
        </WmSurface>
      </div>

      {/* Admin-Only Home Page Review Creator */}
      {showAddForm && (
        <WmSurface className="p-5 sm:p-6 border-2 border-forest/25">
          <p className="text-xs font-bold uppercase tracking-wider text-forest mb-1">
            Admin-Only · Direct Home Page Review
          </p>
          <h3 className="text-lg font-bold text-ink">
            Publish a verified customer review to the Home Page
          </h3>

          <form onSubmit={handleCreateHomeReview} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  Customer / Chef Name *
                </label>
                <input
                  type="text"
                  required
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="e.g. Rohan Mohanty"
                  className="w-full min-h-[42px] px-3 rounded-lg border border-line bg-paper text-sm text-ink focus:outline-none focus:border-forest"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  City / Business Context
                </label>
                <input
                  type="text"
                  value={authorCity}
                  onChange={(e) => setAuthorCity(e.target.value)}
                  placeholder="e.g. Patia, Bhubaneswar"
                  className="w-full min-h-[42px] px-3 rounded-lg border border-line bg-paper text-sm text-ink focus:outline-none focus:border-forest"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  Buyer Type
                </label>
                <select
                  value={accountKind}
                  onChange={(e) => setAccountKind(e.target.value as AccountKind)}
                  className="w-full min-h-[42px] pl-3 pr-9 rounded-lg border border-line bg-paper text-sm text-ink appearance-none focus:outline-none focus:border-forest"
                >
                  <option value="business">Verified B2B Buyer</option>
                  <option value="personal">Verified Home Buyer</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  Linked Variety (optional)
                </label>
                <select
                  value={productId}
                  onChange={(e) => setProductId(e.target.value)}
                  className="w-full min-h-[42px] pl-3 pr-9 rounded-lg border border-line bg-paper text-sm text-ink appearance-none focus:outline-none focus:border-forest"
                >
                  <option value="">Home Page Only (General)</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  Headline (optional)
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Zero mid-week spoilage"
                  className="w-full min-h-[42px] px-3 rounded-lg border border-line bg-paper text-sm text-ink focus:outline-none focus:border-forest"
                />
              </div>

              <div>
                <p className="text-xs font-semibold text-ink mb-1">Rating</p>
                <div className="flex items-center gap-1 min-h-[42px]">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRating(n)}
                      className="p-1 cursor-pointer"
                      aria-label={`Set ${n} stars`}
                    >
                      <Star
                        className={`w-5 h-5 ${
                          n <= rating ? 'fill-haldi text-haldi' : 'text-line'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Review Quote *
              </label>
              <textarea
                rows={3}
                required
                minLength={10}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Paste verified customer feedback from WhatsApp, phone, or delivery..."
                className="w-full px-3 py-2.5 rounded-lg border border-line bg-paper text-sm text-ink focus:outline-none focus:border-forest"
              />
            </div>

            {/* Optional Low-Res Photo */}
            <div className="flex flex-wrap items-center gap-3">
              {photoUrl ? (
                <div className="flex items-center gap-2.5 p-2 rounded-lg bg-paper border border-line">
                  <img
                    src={photoUrl}
                    alt="Low-res preview"
                    className="w-12 h-12 rounded object-cover"
                  />
                  <span className="text-xs text-forest font-semibold tabular-nums">
                    WebP · ~{photoKb} KB
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setPhotoUrl('');
                      setPhotoKb(0);
                    }}
                    className="p-1 text-muted hover:text-terracotta cursor-pointer"
                    aria-label="Remove photo"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <label className="min-h-[40px] px-3.5 rounded-lg border border-dashed border-line hover:border-forest bg-paper inline-flex items-center gap-2 text-xs font-semibold text-muted hover:text-forest cursor-pointer">
                  {photoBusy ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Camera className="w-4 h-4" />
                  )}
                  <span>Attach Low-Res Photo (optional)</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="sr-only"
                  />
                </label>
              )}

              <button
                type="submit"
                disabled={submitting || photoBusy}
                className="ml-auto min-h-[44px] px-6 rounded-xl bg-terracotta hover:bg-terracotta-hover text-white font-bold text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Publish to Home Page</span>
              </button>
            </div>

            {formError && (
              <p className="text-xs font-semibold text-terracotta">{formError}</p>
            )}
          </form>
        </WmSurface>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'all', label: `All (${counts.total})` },
            { id: 'pending', label: `Pending (${counts.pending})` },
            { id: 'approved', label: `Approved (${counts.approved})` },
            { id: 'home', label: `Featured on Home (${counts.home})` },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
              filter === item.id
                ? 'bg-forest text-white border-forest'
                : 'bg-surface text-muted border-line hover:border-forest hover:text-ink'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Reviews List */}
      {filteredReviews.length === 0 ? (
        <WmSurface className="p-8 text-center">
          <p className="font-semibold text-ink">No reviews in this view yet</p>
          <p className="mt-1 text-xs text-muted">
            When logged-in customers submit product reviews—or when you add a
            Home Page review above—they appear here for moderation.
          </p>
        </WmSurface>
      ) : (
        <div className="space-y-3.5">
          {filteredReviews.map((review) => (
            <WmSurface key={review.id} className="p-5">
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-0.5 text-haldi">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`w-3.5 h-3.5 ${
                            i < review.rating
                              ? 'fill-haldi text-haldi'
                              : 'text-line'
                          }`}
                        />
                      ))}
                    </div>

                    <span className="px-2 py-0.5 rounded bg-stone text-ink text-[11px] font-semibold">
                      {getProductName(review.productId)}
                    </span>

                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                        review.approved
                          ? 'bg-forest-soft text-forest'
                          : 'bg-haldi-soft text-haldi'
                      }`}
                    >
                      {review.approved ? 'Published' : 'Pending Approval'}
                    </span>

                    {review.featuredOnHome && (
                      <span className="px-2 py-0.5 rounded bg-forest text-white text-[11px] font-bold inline-flex items-center gap-1">
                        <Home className="w-3 h-3" />
                        <span>On Home</span>
                      </span>
                    )}
                  </div>

                  {review.title && (
                    <p className="mt-2 font-bold text-sm text-ink">
                      {review.title}
                    </p>
                  )}
                  <p className="mt-1 text-sm text-ink leading-relaxed">
                    &ldquo;{review.comment}&rdquo;
                  </p>

                  {review.photoUrl && (
                    <img
                      src={review.photoUrl}
                      alt={`Review photo by ${review.authorName}`}
                      className="mt-3 w-24 h-24 rounded-lg object-cover border border-line bg-stone"
                    />
                  )}

                  <p className="mt-3 text-xs text-muted">
                    <strong className="text-ink">{review.authorName}</strong>
                    {review.authorCity ? ` · ${review.authorCity}` : ''} ·{' '}
                    {review.accountKind === 'business' ? 'B2B Buyer' : 'Home Buyer'}{' '}
                    ·{' '}
                    {new Date(review.createdAt).toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </p>
                </div>

                {/* 1-Click Moderation Actions */}
                <div className="flex flex-wrap md:flex-col gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        const result = await toggleApproveReview(review.id, !review.approved);
                        onNotify(!result.ok ? `Could not update review: ${result.error || 'Please retry.'}` : result.warning ? `Review updated, but audit history did not save: ${result.warning}` : (review.approved ? 'Review unpublished.' : 'Review approved and published live.'));
                      } catch (error) { onNotify(`Could not update review: ${error instanceof Error ? error.message : 'Check the connection and retry.'}`); }
                    }}
                    className={`min-h-[38px] px-3.5 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      review.approved
                        ? 'border border-line bg-paper text-muted hover:text-ink'
                        : 'bg-forest hover:bg-forest-dark text-white'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{review.approved ? 'Unpublish' : 'Approve'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        const result = await toggleFeatureOnHome(review.id, !review.featuredOnHome);
                        onNotify(!result.ok ? `Could not update review: ${result.error || 'Please retry.'}` : result.warning ? `Review updated, but audit history did not save: ${result.warning}` : (review.featuredOnHome ? 'Removed review from Home Page.' : 'Featured review on Home Page.'));
                      } catch (error) { onNotify(`Could not update review: ${error instanceof Error ? error.message : 'Check the connection and retry.'}`); }
                    }}
                    className={`min-h-[38px] px-3.5 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 border transition-colors cursor-pointer ${
                      review.featuredOnHome
                        ? 'bg-haldi-soft border-haldi/30 text-haldi'
                        : 'bg-surface border-line text-ink hover:border-forest'
                    }`}
                  >
                    <Home className="w-3.5 h-3.5" />
                    <span>
                      {review.featuredOnHome ? 'Remove Home' : 'Feature Home'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        const result = await deleteReview(review.id);
                        onNotify(!result.ok ? `Could not delete review: ${result.error || 'Please retry.'}` : result.warning ? `Review deleted, but audit history did not save: ${result.warning}` : 'Review deleted.');
                      } catch (error) { onNotify(`Could not delete review: ${error instanceof Error ? error.message : 'Check the connection and retry.'}`); }
                    }}
                    className="min-h-[38px] px-3.5 rounded-lg border border-line bg-surface hover:border-terracotta text-terracotta text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            </WmSurface>
          ))}
        </div>
      )}
    </div>
  );
}
