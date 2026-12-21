import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  ExternalLink,
  Film,
  Image as ImageIcon,
  Lock,
  Plus,
  Star,
  Trash2,
  Upload,
} from '../components/icons/FarmIcons';
import {
  BuyerFocus,
  FlavourProfile,
  formatINR,
  MicrogreenProduct,
} from '../data/products';
import { useCatalog } from '../context/CatalogContext';
import { useAuth } from '../context/AuthContext';
import { WmContainer, WmSurface } from '../components/ui/WatermelonContainer';

const BUYER_OPTIONS: BuyerFocus[] = [
  'Gyms & Smoothies',
  'Cafés & Plating',
  'Indian Kitchens',
];

const PRESET_IMAGES = [
  { label: 'Sunflower', value: '/images/sunflower.webp' },
  { label: 'Pea Shoots', value: '/images/pea-shoots.webp' },
  { label: 'Crimson Radish', value: '/images/radish.webp' },
  { label: 'Broccoli', value: '/images/broccoli.webp' },
  { label: 'Indian Mustard', value: '/images/mustard.webp' },
  { label: 'Red Amaranth', value: '/images/amaranth.webp' },
  { label: 'Fenugreek (Methi)', value: '/images/methi.webp' },
  { label: 'Wheatgrass', value: '/images/wheatgrass.webp' },
  { label: 'Farm Racks', value: '/images/carousel-farm.webp' },
  { label: 'Gym Smoothie', value: '/images/carousel-gym.webp' },
  { label: 'Kitchen Plating', value: '/images/carousel-kitchen.webp' },
  { label: 'Chilled Pack', value: '/images/carousel-pack.webp' },
];

function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const maxWidth = 960;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const webp = canvas.toDataURL('image/webp', 0.82);
        resolve(
          webp.startsWith('data:image/webp')
            ? webp
            : canvas.toDataURL('image/jpeg', 0.82)
        );
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

function getYouTubeEmbedUrl(url: string): string | null {
  const m = url.match(
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/
  );
  return m ? `https://www.youtube.com/embed/${m[1]}` : null;
}

export function AdminProductEditPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { products, updateProduct } = useCatalog();
  const { permissions, logAudit } = useAuth();

  const product = products.find((p) => p.id === id);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState('');
  const [botanicalName, setBotanicalName] = useState('');
  const [flavour, setFlavour] = useState<FlavourProfile>('Mild & Nutty');
  const [flavourNote, setFlavourNote] = useState('');
  const [description, setDescription] = useState('');
  const [harvestDays, setHarvestDays] = useState('');
  const [shelfLifeDays, setShelfLifeDays] = useState('');
  const [storageTemp, setStorageTemp] = useState('');
  const [buyerFocus, setBuyerFocus] = useState<BuyerFocus[]>([]);
  const [nutrientsText, setNutrientsText] = useState('');
  const [usesText, setUsesText] = useState('');
  const [price100, setPrice100] = useState('150');
  const [price500, setPrice500] = useState('640');
  const [price1k, setPrice1k] = useState('1180');
  const [inStock, setInStock] = useState(true);

  // Multi-image gallery (index 0 is primary cover image) + Video URL
  const [images, setImages] = useState<string[]>([]);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!product) return;
    setName(product.name);
    setBotanicalName(product.botanicalName);
    setFlavour(product.flavour);
    setFlavourNote(product.flavourNote);
    setDescription(product.description);
    setHarvestDays(product.harvestDays);
    setShelfLifeDays(product.shelfLifeDays);
    setStorageTemp(product.storageTemp);
    setBuyerFocus(product.buyerFocus);
    setNutrientsText(product.keyNutrients.join(', '));
    setUsesText(product.culinaryUses.join('\n'));
    setPrice100(String(product.prices['100g']));
    setPrice500(String(product.prices['500g']));
    setPrice1k(String(product.prices['1kg']));
    setInStock(product.inStock !== false);

    const uniqueImages = [
      product.image,
      ...(product.gallery || []).filter((img) => img && img !== product.image),
    ];
    setImages(uniqueImages);
    setVideoUrl(product.videoUrl || '');
    setUploadError('');
  }, [product?.id]);

  if (!permissions.canEditProductContent) {
    return (
      <WmContainer className="py-16">
        <WmSurface className="p-6 max-w-lg mx-auto text-center">
          <Lock className="w-8 h-8 text-terracotta mx-auto mb-3" aria-hidden="true" />
          <h1 className="text-xl font-semibold text-ink">Editor Access Required</h1>
          <p className="mt-2 text-sm text-muted">
            Your current staff role does not have permission to edit catalog products.
          </p>
          <Link
            to="/admin"
            className="mt-5 inline-flex items-center gap-2 bg-forest text-white text-xs font-semibold px-4 py-2.5 rounded-lg"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Admin Console</span>
          </Link>
        </WmSurface>
      </WmContainer>
    );
  }

  if (!product) {
    return (
      <WmContainer className="py-16">
        <h1 className="text-2xl font-semibold text-ink">Product not found</h1>
        <p className="mt-2 text-sm text-muted">
          This variety could not be found in the catalog.
        </p>
        <Link
          to="/admin"
          className="mt-5 inline-flex items-center gap-2 bg-forest text-white text-xs font-semibold px-4 py-2.5 rounded-lg"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Admin Console</span>
        </Link>
      </WmContainer>
    );
  }

  const toggleBuyerFocus = (bf: BuyerFocus) => {
    setBuyerFocus((prev) =>
      prev.includes(bf) ? prev.filter((x) => x !== bf) : [...prev, bf]
    );
  };

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploadError('');
    setUploading(true);
    try {
      const added: string[] = [];
      for (const file of files) {
        if (!file.type.startsWith('image/')) {
          setUploadError('Only image files (PNG, JPG, WebP) can be added to the gallery.');
          continue;
        }
        if (file.size > 5 * 1024 * 1024) {
          setUploadError('Each image must be under 5 MB.');
          continue;
        }
        const dataUrl = await compressImageToDataUrl(file);
        added.push(dataUrl);
      }
      if (added.length > 0) {
        setImages((prev) => [...prev, ...added].slice(0, 8));
      }
    } catch {
      setUploadError('Could not process one or more image files.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAddImageUrl = () => {
    const clean = newImageUrl.trim();
    if (!clean) return;
    setImages((prev) => (prev.includes(clean) ? prev : [...prev, clean].slice(0, 8)));
    setNewImageUrl('');
  };

  const handleMakeCover = (idx: number) => {
    if (idx <= 0 || idx >= images.length) return;
    setImages((prev) => {
      const target = prev[idx];
      return [target, ...prev.filter((_, i) => i !== idx)];
    });
  };

  const handleRemoveImage = (idx: number) => {
    if (images.length <= 1) return;
    setImages((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    const cleanedNutrients = nutrientsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const cleanedUses = usesText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const coverImage = images[0] || product.image;
    const galleryImages = images.slice(1);

    const patch: Partial<MicrogreenProduct> = {
      name: name.trim() || product.name,
      botanicalName: botanicalName.trim() || product.botanicalName,
      flavour,
      flavourNote: flavourNote.trim() || product.flavourNote,
      description: description.trim() || product.description,
      harvestDays: harvestDays.trim() || product.harvestDays,
      shelfLifeDays: shelfLifeDays.trim() || product.shelfLifeDays,
      storageTemp: storageTemp.trim() || product.storageTemp,
      buyerFocus: buyerFocus.length > 0 ? buyerFocus : product.buyerFocus,
      keyNutrients: cleanedNutrients.length > 0 ? cleanedNutrients : product.keyNutrients,
      culinaryUses: cleanedUses.length > 0 ? cleanedUses : product.culinaryUses,
      image: coverImage,
      gallery: galleryImages,
      videoUrl: videoUrl.trim() || undefined,
    };

    if (permissions.canEditPricingAndStock) {
      patch.prices = {
        '100g': Math.max(50, Number(price100) || product.prices['100g']),
        '500g': Math.max(100, Number(price500) || product.prices['500g']),
        '1kg': Math.max(200, Number(price1k) || product.prices['1kg']),
      };
      patch.inStock = inStock;
    }

    let result: { ok: boolean; error?: string };
    try {
      result = await updateProduct(product.id, patch);
    } catch (error) {
      setSavedNotice(`Could not save product: ${error instanceof Error ? error.message : 'Check your connection and retry.'}`);
      setSaving(false);
      return;
    }
    if (!result.ok) {
      setSavedNotice(`Could not save product: ${result.error || 'Save failed.'}`);
      setSaving(false);
      return;
    }
    const audit = await logAudit(
      permissions.canEditPricingAndStock
        ? 'Updated product details, media & pricing'
        : 'Updated product copy & media gallery',
      patch.name || product.name
    );
    setSavedNotice(audit.ok ? 'All changes saved to live storefront.' : `Product saved, but audit history did not save: ${audit.error || 'retry the audit later.'}`);
    window.setTimeout(() => setSavedNotice(''), 3000);
    setSaving(false);
  };

  const ytEmbed = videoUrl.trim() ? getYouTubeEmbedUrl(videoUrl.trim()) : null;
  const p100 = Math.max(50, Number(price100) || product.prices['100g']);
  const p500 = Math.max(100, Number(price500) || product.prices['500g']);
  const p1k = Math.max(200, Number(price1k) || product.prices['1kg']);

  return (
    <div className="bg-paper min-h-[calc(100vh-140px)] pb-24 md:pb-12">
      {/* Top Bar */}
      <div className="bg-stone/60 border-b border-line">
        <WmContainer className="py-5">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-xs text-muted mb-2.5"
          >
            <Link to="/admin" className="hover:text-forest transition-colors">
              Admin Console
            </Link>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="font-semibold text-ink">Edit {product.name}</span>
          </nav>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => navigate('/admin')}
                aria-label="Back to Admin"
                className="w-10 h-10 rounded-lg border border-line bg-surface hover:border-forest inline-flex items-center justify-center text-ink shrink-0 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div className="min-w-0">
                <h1 className="text-2xl sm:text-3xl font-semibold text-ink truncate">
                  {name || product.name}
                </h1>
                <p className="text-xs text-muted italic truncate">
                  {botanicalName || product.botanicalName}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {savedNotice && (
                <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${savedNotice.startsWith('Could not') ? 'text-terracotta bg-terracotta/10 border-terracotta/20' : 'text-forest bg-forest-soft border-forest/20'} border px-3 py-2 rounded-lg`}>
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{savedNotice}</span>
                </span>
              )}
              <Link
                to={`/product/${product.slug}`}
                className="inline-flex items-center gap-1.5 border border-line bg-surface hover:border-forest text-ink text-xs font-semibold px-3.5 min-h-[40px] rounded-lg transition-colors"
              >
                <span>Preview live page</span>
                <ExternalLink className="w-3.5 h-3.5 text-muted" aria-hidden="true" />
              </Link>
              <button
                type="submit"
                form="full-product-edit-form"
                disabled={saving}
                className="hidden sm:inline-flex items-center gap-1.5 bg-terracotta hover:bg-terracotta-hover disabled:opacity-60 text-white text-xs sm:text-sm font-semibold px-5 min-h-[40px] rounded-lg transition-colors cursor-pointer"
              >
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>Save Changes</span>
              </button>
            </div>
          </div>
        </WmContainer>
      </div>

      {/* Main 2-Column Shopify/Seller-Central Style Editor */}
      <WmContainer className="py-7">
        {!permissions.canEditPricingAndStock && (
          <div className="mb-6 p-4 rounded-xl bg-haldi-soft border border-haldi/25 flex items-start gap-3 text-xs text-ink">
            <Lock className="w-4 h-4 text-haldi shrink-0 mt-0.5" aria-hidden="true" />
            <p>
              <span className="font-semibold">Catalog Editor Scope:</span> You have full access
              to edit product details, gallery photos, and video. Pricing and stock visibility are
              read-only for your role.
            </p>
          </div>
        )}

        <form
          id="full-product-edit-form"
          onSubmit={handleSave}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start text-sm"
        >
          {/* Left Main Column (8 cols) */}
          <div className="lg:col-span-8 space-y-6">
            {/* 1. Core Copy & Storytelling */}
            <WmSurface className="p-5 sm:p-6 space-y-4">
              <h2 className="text-lg font-semibold text-ink">Product Details</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="pe-name" className="block text-xs font-semibold mb-1.5">
                    Variety Name *
                  </label>
                  <input
                    id="pe-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-paper border border-line rounded-lg px-3.5 py-2.5 focus:outline-none focus:border-forest"
                  />
                </div>
                <div>
                  <label htmlFor="pe-bot" className="block text-xs font-semibold mb-1.5">
                    Botanical Name
                  </label>
                  <input
                    id="pe-bot"
                    type="text"
                    value={botanicalName}
                    onChange={(e) => setBotanicalName(e.target.value)}
                    className="w-full bg-paper border border-line rounded-lg px-3.5 py-2.5 focus:outline-none focus:border-forest"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="pe-note" className="block text-xs font-semibold mb-1.5">
                  Short Flavour Note (shown on shop cards &amp; search)
                </label>
                <input
                  id="pe-note"
                  type="text"
                  value={flavourNote}
                  onChange={(e) => setFlavourNote(e.target.value)}
                  className="w-full bg-paper border border-line rounded-lg px-3.5 py-2.5 focus:outline-none focus:border-forest"
                />
              </div>

              <div>
                <label htmlFor="pe-desc" className="block text-xs font-semibold mb-1.5">
                  Full Product Description
                </label>
                <textarea
                  id="pe-desc"
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-paper border border-line rounded-lg px-3.5 py-2.5 focus:outline-none focus:border-forest leading-relaxed"
                />
              </div>
            </WmSurface>

            {/* 2. Multi-Image Gallery & Video Manager */}
            <WmSurface className="p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-forest">
                    <ImageIcon className="w-4 h-4" aria-hidden="true" />
                    <h2 className="text-lg font-semibold text-ink">
                      Media Gallery ({images.length}/8 photos)
                    </h2>
                  </div>
                  <p className="text-xs text-muted mt-0.5">
                    Upload multiple close-ups, tray shots, and plating photos. The first image is
                    the primary cover shown on shop cards.
                  </p>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleUploadFiles}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploading || images.length >= 8}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 min-h-[40px] rounded-lg bg-forest hover:bg-forest-dark disabled:bg-stone disabled:text-muted text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{uploading ? 'Optimizing...' : 'Upload Photos'}</span>
                </button>
              </div>

              {uploadError && (
                <p className="text-xs font-semibold text-terracotta">{uploadError}</p>
              )}

              {/* Gallery Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {images.map((src, idx) => (
                  <div
                    key={`${src.slice(0, 32)}-${idx}`}
                    className={`rounded-xl border overflow-hidden bg-paper flex flex-col ${
                      idx === 0 ? 'border-forest ring-1 ring-forest/20' : 'border-line'
                    }`}
                  >
                    <div className="relative w-full aspect-[4/3] overflow-hidden bg-stone">
                      <img
                        src={src}
                        alt={`Gallery item ${idx + 1}`}
                        className="absolute inset-0 w-full h-full object-cover block"
                      />
                      {idx === 0 && (
                        <span className="absolute top-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-forest text-white text-[10px] font-semibold">
                          <Star className="w-2.5 h-2.5 fill-white" aria-hidden="true" />
                          <span>Cover</span>
                        </span>
                      )}
                    </div>

                    <div className="p-2 flex items-center justify-between gap-1 bg-surface border-t border-line">
                      {idx === 0 ? (
                        <span className="text-[11px] font-semibold text-forest">
                          Primary
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleMakeCover(idx)}
                          className="text-[11px] font-semibold text-muted hover:text-forest cursor-pointer"
                        >
                          Set as cover
                        </button>
                      )}
                      {images.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(idx)}
                          aria-label={`Remove photo ${idx + 1}`}
                          className="p-1 text-muted hover:text-terracotta cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Add by URL or Farm Preset */}
              <div className="pt-4 border-t border-line grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newImageUrl}
                    onChange={(e) => setNewImageUrl(e.target.value)}
                    placeholder="Paste image URL (https://...)"
                    aria-label="Add image by URL"
                    className="flex-1 min-w-0 bg-paper border border-line rounded-lg px-3 py-2 text-xs text-ink focus:outline-none focus:border-forest"
                  />
                  <button
                    type="button"
                    onClick={handleAddImageUrl}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-line bg-surface hover:border-forest text-xs font-semibold text-ink cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Add</span>
                  </button>
                </div>

                <select
                  value=""
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val) {
                      setImages((prev) =>
                        prev.includes(val) ? prev : [...prev, val].slice(0, 8)
                      );
                    }
                  }}
                  aria-label="Add a farm preset photo"
                  className="h-10 py-0 bg-paper border border-line rounded-lg px-3 text-xs font-semibold text-ink"
                >
                  <option value="">+ Add from farm photo library...</option>
                  {PRESET_IMAGES.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Product Video Section */}
              <div className="pt-5 border-t border-line space-y-3">
                <div className="flex items-center gap-2 text-forest">
                  <Film className="w-4 h-4" aria-hidden="true" />
                  <h3 className="text-sm font-semibold text-ink">
                    Product Video (Harvest / Plating Reel)
                  </h3>
                </div>
                <p className="text-xs text-muted">
                  Paste a YouTube link or direct MP4/WebM video URL (e.g. from Supabase Storage).
                  It appears right inside the product page gallery.
                </p>
                <input
                  type="url"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://youtube.com/watch?v=... or https://.../harvest.mp4"
                  aria-label="Product video URL"
                  className="w-full bg-paper border border-line rounded-lg px-3.5 py-2.5 text-xs font-mono text-ink focus:outline-none focus:border-forest"
                />

                {videoUrl.trim() && (
                  <div className="rounded-xl overflow-hidden border border-line bg-stone aspect-video max-w-md">
                    {ytEmbed ? (
                      <iframe
                        src={ytEmbed}
                        title={`${name} video preview`}
                        className="w-full h-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    ) : (
                      <video
                        src={videoUrl.trim()}
                        controls
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                )}
              </div>
            </WmSurface>

            {/* 3. Nutrition, Culinary Uses & Buyer Focus */}
            <WmSurface className="p-5 sm:p-6 space-y-5">
              <h2 className="text-lg font-semibold text-ink">
                Nutrition &amp; Culinary Metadata
              </h2>

              <div>
                <p className="text-xs font-semibold mb-2">Buyer Use-Cases</p>
                <div className="flex flex-wrap gap-2">
                  {BUYER_OPTIONS.map((bf) => {
                    const active = buyerFocus.includes(bf);
                    return (
                      <button
                        key={bf}
                        type="button"
                        onClick={() => toggleBuyerFocus(bf)}
                        className={`min-h-[38px] px-3.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'bg-forest text-white border-forest'
                            : 'bg-paper text-ink border-line hover:border-forest'
                        }`}
                      >
                        {bf}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="pe-nut" className="block text-xs font-semibold mb-1.5">
                    Key Nutrients (comma-separated)
                  </label>
                  <textarea
                    id="pe-nut"
                    rows={4}
                    value={nutrientsText}
                    onChange={(e) => setNutrientsText(e.target.value)}
                    className="w-full bg-paper border border-line rounded-lg px-3.5 py-2.5 text-xs focus:outline-none focus:border-forest"
                  />
                </div>
                <div>
                  <label htmlFor="pe-uses" className="block text-xs font-semibold mb-1.5">
                    Culinary Uses (one per line)
                  </label>
                  <textarea
                    id="pe-uses"
                    rows={4}
                    value={usesText}
                    onChange={(e) => setUsesText(e.target.value)}
                    className="w-full bg-paper border border-line rounded-lg px-3.5 py-2.5 text-xs focus:outline-none focus:border-forest"
                  />
                </div>
              </div>
            </WmSurface>
          </div>

          {/* Right Sidebar Column (4 cols) */}
          <div className="lg:col-span-4 space-y-6">
            {/* Status & Pricing */}
            <WmSurface className="p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-ink">
                  Pricing &amp; Availability
                </h2>
                {!permissions.canEditPricingAndStock && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-haldi bg-haldi-soft px-2 py-0.5 rounded">
                    <Lock className="w-3 h-3" aria-hidden="true" />
                    <span>Read-only</span>
                  </span>
                )}
              </div>

              {permissions.canEditPricingAndStock ? (
                <>
                  <label className="flex items-center justify-between p-3 rounded-xl bg-paper border border-line cursor-pointer">
                    <span className="text-xs font-semibold text-ink">
                      Visible &amp; In Stock in Shop
                    </span>
                    <input
                      type="checkbox"
                      checked={inStock}
                      onChange={(e) => setInStock(e.target.checked)}
                      className="w-4 h-4 accent-forest"
                    />
                  </label>

                  <div className="space-y-3">
                    <div>
                      <label htmlFor="pe-100" className="block text-xs font-semibold mb-1">
                        100 g Trial Punnet (₹)
                      </label>
                      <input
                        id="pe-100"
                        type="number"
                        min={50}
                        value={price100}
                        onChange={(e) => setPrice100(e.target.value)}
                        className="w-full bg-paper border border-line rounded-lg px-3 py-2.5 tabular-nums focus:outline-none focus:border-forest"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label htmlFor="pe-500" className="text-xs font-semibold">
                          500 g Kitchen Pack (₹)
                        </label>
                        <span className="text-[11px] text-forest font-semibold tabular-nums">
                          {formatINR(Math.round(p500 / 5))}/100 g
                        </span>
                      </div>
                      <input
                        id="pe-500"
                        type="number"
                        min={100}
                        value={price500}
                        onChange={(e) => setPrice500(e.target.value)}
                        className="w-full bg-paper border border-line rounded-lg px-3 py-2.5 tabular-nums focus:outline-none focus:border-forest"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label htmlFor="pe-1k" className="text-xs font-semibold">
                          1 kg Bulk Tray (₹)
                        </label>
                        <span className="text-[11px] text-forest font-semibold tabular-nums">
                          {formatINR(Math.round(p1k / 10))}/100 g
                        </span>
                      </div>
                      <input
                        id="pe-1k"
                        type="number"
                        min={200}
                        value={price1k}
                        onChange={(e) => setPrice1k(e.target.value)}
                        className="w-full bg-paper border border-line rounded-lg px-3 py-2.5 tabular-nums focus:outline-none focus:border-forest"
                      />
                    </div>
                  </div>
                </>
              ) : (
                <div className="space-y-2.5 text-xs">
                  <div className="flex justify-between py-2 border-b border-line">
                    <span className="text-muted">Status</span>
                    <span className="font-semibold text-forest">
                      {inStock ? 'In Stock' : 'Paused'}
                    </span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-line tabular-nums">
                    <span className="text-muted">100 g Trial</span>
                    <span className="font-semibold text-ink">{formatINR(p100)}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-line tabular-nums">
                    <span className="text-muted">500 g Kitchen</span>
                    <span className="font-semibold text-ink">{formatINR(p500)}</span>
                  </div>
                  <div className="flex justify-between py-2 tabular-nums">
                    <span className="text-muted">1 kg Bulk</span>
                    <span className="font-semibold text-ink">{formatINR(p1k)}</span>
                  </div>
                </div>
              )}
            </WmSurface>

            {/* Farm & Cold-Chain Specs */}
            <WmSurface className="p-5 sm:p-6 space-y-3.5">
              <h2 className="text-base font-semibold text-ink">
                Farm &amp; Cold-Chain Specs
              </h2>

              <div>
                <label htmlFor="pe-flav" className="block text-xs font-semibold mb-1">
                  Flavour Profile
                </label>
                <select
                  id="pe-flav"
                  value={flavour}
                  onChange={(e) => setFlavour(e.target.value as FlavourProfile)}
                  className="w-full h-10 bg-paper border border-line rounded-lg px-3 text-xs font-semibold"
                >
                  <option>Mild &amp; Nutty</option>
                  <option>Peppery &amp; Sharp</option>
                  <option>Sweet &amp; Fresh</option>
                </select>
              </div>

              <div>
                <label htmlFor="pe-days" className="block text-xs font-semibold mb-1">
                  Harvest Cycle
                </label>
                <input
                  id="pe-days"
                  type="text"
                  value={harvestDays}
                  onChange={(e) => setHarvestDays(e.target.value)}
                  className="w-full bg-paper border border-line rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-forest"
                />
              </div>

              <div>
                <label htmlFor="pe-shelf" className="block text-xs font-semibold mb-1">
                  Shelf Life
                </label>
                <input
                  id="pe-shelf"
                  type="text"
                  value={shelfLifeDays}
                  onChange={(e) => setShelfLifeDays(e.target.value)}
                  className="w-full bg-paper border border-line rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-forest"
                />
              </div>

              <div>
                <label htmlFor="pe-temp" className="block text-xs font-semibold mb-1">
                  Storage Temperature
                </label>
                <input
                  id="pe-temp"
                  type="text"
                  value={storageTemp}
                  onChange={(e) => setStorageTemp(e.target.value)}
                  className="w-full bg-paper border border-line rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-forest"
                />
              </div>
            </WmSurface>
          </div>
        </form>
      </WmContainer>

      {/* Mobile Sticky Save Bar */}
      <div className="sm:hidden fixed inset-x-0 bottom-0 z-40 bg-surface/95 backdrop-blur-sm border-t border-line px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex items-center gap-3 shadow-[0_-8px_24px_rgba(26,31,28,0.12)]">
        <button
          type="button"
          onClick={() => navigate('/admin')}
          className="px-4 min-h-[44px] rounded-lg border border-line bg-paper text-xs font-semibold text-ink"
        >
          Back
        </button>
        <button
          type="submit"
          form="full-product-edit-form"
          disabled={saving}
          className="flex-1 inline-flex items-center justify-center gap-2 min-h-[44px] rounded-lg bg-terracotta disabled:opacity-60 text-white text-sm font-semibold"
        >
          <Check className="w-4 h-4" aria-hidden="true" />
          <span>Save Changes</span>
        </button>
      </div>
    </div>
  );
}
