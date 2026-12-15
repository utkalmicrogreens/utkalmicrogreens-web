import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { supabase } from '../lib/supabase';
import { AccountKind, useAuth } from './AuthContext';

export interface CustomerReview {
  id: string;
  userId: string;
  authorName: string;
  authorCity: string;
  accountKind: AccountKind;
  productId: string | null;
  rating: number;
  title: string;
  comment: string;
  photoUrl: string;
  approved: boolean;
  featuredOnHome: boolean;
  createdAt: string;
}

interface DbReviewRow {
  id: string;
  user_id: string;
  author_name: string;
  author_city: string | null;
  account_kind: AccountKind | null;
  product_id: string | null;
  rating: number;
  title: string | null;
  comment: string;
  photo_url?: string | null;
  approved: boolean;
  featured_on_home: boolean;
  created_at: string;
}

function mapDbReview(row: DbReviewRow): CustomerReview {
  return {
    id: row.id,
    userId: row.user_id,
    authorName: row.author_name || 'Verified Customer',
    authorCity: row.author_city || '',
    accountKind: row.account_kind === 'business' ? 'business' : 'personal',
    productId: row.product_id || null,
    rating: Math.min(5, Math.max(1, Number(row.rating) || 5)),
    title: row.title || '',
    comment: row.comment || '',
    photoUrl: row.photo_url || '',
    approved: Boolean(row.approved),
    featuredOnHome: Boolean(row.featured_on_home),
    createdAt: row.created_at,
  };
}

/**
 * Compresses any uploaded customer review photo client-side into a lightweight,
 * low-resolution WebP thumbnail (max 480px on longest side, quality 0.62 → ~15-35 KB).
 */
export async function compressReviewPhoto(
  file: File
): Promise<{ dataUrl: string; sizeKb: number }> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }
  const MAX_DIM = 480;
  const QUALITY = 0.62;

  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read image file.'));
      el.src = bitmapUrl;
    });

    const scale = Math.min(1, MAX_DIM / Math.max(img.width, img.height));
    const targetW = Math.max(1, Math.round(img.width * scale));
    const targetH = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas not supported in this browser.');

    ctx.drawImage(img, 0, 0, targetW, targetH);
    const dataUrl = canvas.toDataURL('image/webp', QUALITY);
    const sizeKb = Math.max(1, Math.round((dataUrl.length * 3) / 4 / 1024));
    return { dataUrl, sizeKb };
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

interface SubmitProductReviewInput {
  productId: string;
  rating: number;
  title?: string;
  comment: string;
  authorCity?: string;
  photoUrl?: string;
}

interface AdminHomeReviewInput {
  authorName: string;
  authorCity?: string;
  accountKind: AccountKind;
  rating: number;
  title?: string;
  comment: string;
  productId?: string | null;
  photoUrl?: string;
}

interface ReviewsContextValue {
  reviews: CustomerReview[];
  reviewsLoading: boolean;
  featuredHomeReviews: CustomerReview[];
  refreshReviews: () => Promise<void>;
  getProductReviews: (productId: string) => CustomerReview[];
  getProductRating: (productId: string) => { avg: number; count: number } | null;
  submitProductReview: (
    input: SubmitProductReviewInput
  ) => Promise<{ ok: boolean; error?: string }>;
  createAdminHomeReview: (
    input: AdminHomeReviewInput
  ) => Promise<{ ok: boolean; error?: string; warning?: string }>;
  toggleApproveReview: (id: string, approved: boolean) => Promise<{ ok: boolean; error?: string; warning?: string }>;
  toggleFeatureOnHome: (id: string, featured: boolean) => Promise<{ ok: boolean; error?: string; warning?: string }>;
  deleteReview: (id: string) => Promise<{ ok: boolean; error?: string; warning?: string }>;
}

const ReviewsContext = createContext<ReviewsContextValue | null>(null);

export function ReviewsProvider({ children }: { children: React.ReactNode }) {
  const { user, logAudit } = useAuth();
  const [reviews, setReviews] = useState<CustomerReview[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);

  const refreshReviews = useCallback(async () => {
    if (!supabase) return;
    setReviewsLoading(true);
    try {
      const { data, error } = await supabase
        .from('reviews')
        .select('*')
        .order('created_at', { ascending: false });

      if (!error && Array.isArray(data)) {
        setReviews((data as DbReviewRow[]).map(mapDbReview));
      }
    } finally {
      setReviewsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshReviews();
  }, [user?.id, user?.role, refreshReviews]);

  useEffect(() => {
    if (!supabase) return;
    const db = supabase;
    const channel = db
      .channel('reviews-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reviews' }, () => void refreshReviews())
      .subscribe();
    return () => { void db.removeChannel(channel); };
  }, [refreshReviews]);

  const featuredHomeReviews = useMemo(
    () => reviews.filter((r) => r.approved && r.featuredOnHome),
    [reviews]
  );

  const getProductReviews = useCallback(
    (productId: string) =>
      reviews.filter(
        (r) =>
          r.productId === productId &&
          (r.approved || (user?.id && r.userId === user.id))
      ),
    [reviews, user?.id]
  );

  const getProductRating = useCallback(
    (productId: string) => {
      const approved = reviews.filter(
        (r) => r.productId === productId && r.approved
      );
      if (approved.length === 0) return null;
      const sum = approved.reduce((acc, r) => acc + r.rating, 0);
      return {
        avg: Number((sum / approved.length).toFixed(1)),
        count: approved.length,
      };
    },
    [reviews]
  );

  const submitProductReview = async (
    input: SubmitProductReviewInput
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!supabase) {
      return { ok: false, error: 'Database connection is not configured.' };
    }
    if (!user?.id) {
      return {
        ok: false,
        error: 'Please sign in with your account to submit a product review.',
      };
    }
    const cleanComment = input.comment.trim();
    if (cleanComment.length < 10) {
      return {
        ok: false,
        error: 'Please write at least 10 characters in your review.',
      };
    }

    const basePayload = {
      user_id: user.id,
      author_name: user.businessName || user.email.split('@')[0],
      author_city: (input.authorCity || '').trim(),
      account_kind: user.accountKind === 'business' ? 'business' : 'personal',
      product_id: input.productId,
      rating: Math.min(5, Math.max(1, input.rating)),
      title: (input.title || '').trim(),
      comment: cleanComment,
      approved: false,
      featured_on_home: false,
    };

    const withPhoto = input.photoUrl
      ? { ...basePayload, photo_url: input.photoUrl }
      : basePayload;

    let { data, error } = await supabase
      .from('reviews')
      .insert(withPhoto)
      .select('*')
      .single<DbReviewRow>();

    // Fallback gracefully if photo_url column hasn't been added via ALTER TABLE yet
    if (error && input.photoUrl && error.message.toLowerCase().includes('photo_url')) {
      const retry = await supabase
        .from('reviews')
        .insert(basePayload)
        .select('*')
        .single<DbReviewRow>();
      data = retry.data;
      error = retry.error;
    }

    if (error) {
      return { ok: false, error: error.message };
    }
    if (data) {
      setReviews((prev) => [mapDbReview(data), ...prev]);
    }
    return { ok: true };
  };

  const createAdminHomeReview = async (
    input: AdminHomeReviewInput
  ): Promise<{ ok: boolean; error?: string; warning?: string }> => {
    if (!supabase || !user?.id) {
      return { ok: false, error: 'Sign in as Owner or Manager to add Home reviews.' };
    }
    const cleanComment = input.comment.trim();
    if (!input.authorName.trim() || cleanComment.length < 10) {
      return {
        ok: false,
        error: 'Provide an author name and at least 10 characters of review text.',
      };
    }

    // Insert as pending first to satisfy INSERT RLS, then immediately approve & feature as Owner/Manager
    const payload = {
      user_id: user.id,
      author_name: input.authorName.trim(),
      author_city: (input.authorCity || '').trim(),
      account_kind: input.accountKind,
      product_id: input.productId || null,
      rating: Math.min(5, Math.max(1, input.rating)),
      title: (input.title || '').trim(),
      comment: cleanComment,
      ...(input.photoUrl ? { photo_url: input.photoUrl } : {}),
      approved: false,
      featured_on_home: false,
    };

    const { data: inserted, error: insErr } = await supabase
      .from('reviews')
      .insert(payload)
      .select('*')
      .single<DbReviewRow>();

    if (insErr || !inserted) {
      return { ok: false, error: insErr?.message || 'Could not save review.' };
    }

    const { data: updated, error: updErr } = await supabase
      .from('reviews')
      .update({ approved: true, featured_on_home: true })
      .eq('id', inserted.id)
      .select('*')
      .single<DbReviewRow>();

    if (updErr) {
      return { ok: false, error: updErr.message };
    }

    if (updated) {
      setReviews((prev) => [mapDbReview(updated), ...prev]);
      const audit = await logAudit('Added featured Home review', input.authorName.trim());
      return { ok: true, warning: audit.ok ? undefined : audit.error };
    }
    return { ok: true };
  };

  const toggleApproveReview = async (id: string, approved: boolean): Promise<{ ok: boolean; error?: string; warning?: string }> => {
    if (!supabase) return { ok: false, error: 'Supabase is not configured.' };
    const { data, error } = await supabase.from('reviews').update({ approved, ...(approved ? {} : { featured_on_home: false }) }).eq('id', id).select('id').maybeSingle();
    if (error || !data) return { ok: false, error: error?.message || 'No review was updated. Refresh and retry.' };
    setReviews((prev) => prev.map((r) => r.id === id ? { ...r, approved, featuredOnHome: approved ? r.featuredOnHome : false } : r));
    const audit = await logAudit(approved ? 'Approved review' : 'Unpublished review', id);
    return { ok: true, warning: audit.ok ? undefined : audit.error };
  };

  const toggleFeatureOnHome = async (id: string, featured: boolean): Promise<{ ok: boolean; error?: string; warning?: string }> => {
    if (!supabase) return { ok: false, error: 'Supabase is not configured.' };
    const { data, error } = await supabase.from('reviews').update({ featured_on_home: featured, ...(featured ? { approved: true } : {}) }).eq('id', id).select('id').maybeSingle();
    if (error || !data) return { ok: false, error: error?.message || 'No review was updated. Refresh and retry.' };
    setReviews((prev) => prev.map((r) => r.id === id ? { ...r, featuredOnHome: featured, approved: featured ? true : r.approved } : r));
    const audit = await logAudit(featured ? 'Featured review on Home' : 'Removed from Home', id);
    return { ok: true, warning: audit.ok ? undefined : audit.error };
  };

  const deleteReview = async (id: string): Promise<{ ok: boolean; error?: string; warning?: string }> => {
    if (!supabase) return { ok: false, error: 'Supabase is not configured.' };
    const { data, error } = await supabase.from('reviews').delete().eq('id', id).select('id').maybeSingle();
    if (error || !data) return { ok: false, error: error?.message || 'No review was deleted. Refresh and retry.' };
    setReviews((prev) => prev.filter((r) => r.id !== id));
    const audit = await logAudit('Deleted review', id);
    return { ok: true, warning: audit.ok ? undefined : audit.error };
  };

  return (
    <ReviewsContext.Provider
      value={{
        reviews,
        reviewsLoading,
        featuredHomeReviews,
        refreshReviews,
        getProductReviews,
        getProductRating,
        submitProductReview,
        createAdminHomeReview,
        toggleApproveReview,
        toggleFeatureOnHome,
        deleteReview,
      }}
    >
      {children}
    </ReviewsContext.Provider>
  );
}

export function useReviews() {
  const ctx = useContext(ReviewsContext);
  if (!ctx) {
    throw new Error('useReviews must be used within a ReviewsProvider');
  }
  return ctx;
}
