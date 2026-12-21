import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Boxes,
  Check,
  ClipboardList,
  Copy,
  ExternalLink,
  Eye,
  Globe,
  KeyRound,
  Loader2,
  Lock,
  MessageCircle,
  PackagePlus,
  Pencil,
  Printer,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sprout,
  Star,
  Tag,
  Trash2,
  TrendingUp,
  UserCheck,
  UserPlus,
  Users,
} from '../components/icons/FarmIcons';
import {
  isStaffRole,
  ROLE_META,
  ROOT_OWNER_EMAIL,
  StaffRole,
  useAuth,
} from '../context/AuthContext';
import { DEFAULT_SETTINGS, useCatalog } from '../context/CatalogContext';
import { B2BOrder, OrderStatus, useOrders } from '../context/OrdersContext';
import {
  getAllowedNextStatuses,
  ORDER_STATUS_META,
} from '../lib/orderLifecycle';
import { useReviews } from '../context/ReviewsContext';
import { AdminReviewsPanel } from '../components/admin/AdminReviewsPanel';
import {
  buildWhatsAppOrderLink,
  OrderDetailDrawer,
} from '../components/admin/OrderDetailDrawer';
import {
  BuyerFocus,
  FlavourProfile,
  formatINR,
  MicrogreenProduct,
  PackSize,
} from '../data/products';
import {
  WmCard,
  WmContainer,
  WmSurface,
} from '../components/ui/WatermelonContainer';

type AdminTab =
  | 'analytics'
  | 'products'
  | 'orders'
  | 'harvest'
  | 'reviews'
  | 'team'
  | 'controls'
  | 'audit';

const PACK_WEIGHT_KG: Record<PackSize, number> = {
  '100g': 0.1,
  '500g': 0.5,
  '1kg': 1.0,
};

const IMAGE_OPTIONS = [
  { label: 'Sunflower', value: '/images/sunflower.webp' },
  { label: 'Pea Shoots', value: '/images/pea-shoots.webp' },
  { label: 'Crimson Radish', value: '/images/radish.webp' },
  { label: 'Broccoli', value: '/images/broccoli.webp' },
  { label: 'Indian Mustard', value: '/images/mustard.webp' },
  { label: 'Red Amaranth', value: '/images/amaranth.webp' },
  { label: 'Fenugreek (Methi)', value: '/images/methi.webp' },
  { label: 'Wheatgrass', value: '/images/wheatgrass.webp' },
];

const PERMISSION_ROWS: Array<{
  label: string;
  owner: boolean;
  manager: boolean;
  editor: boolean;
  fulfillment: boolean;
}> = [
  { label: 'Revenue & Sales Analytics', owner: true, manager: true, editor: false, fulfillment: false },
  { label: 'Edit Product Copy & Media', owner: true, manager: true, editor: true, fulfillment: false },
  { label: 'Edit Pricing & Stock Status', owner: true, manager: true, editor: false, fulfillment: false },
  { label: 'Create / Delete Products', owner: true, manager: true, editor: false, fulfillment: false },
  { label: 'Orders Queue & Status Updates', owner: true, manager: true, editor: false, fulfillment: true },
  { label: 'Website Copy & Controls', owner: true, manager: true, editor: false, fulfillment: false },
  { label: 'Assign / Revoke Staff Roles', owner: true, manager: false, editor: false, fulfillment: false },
  { label: 'View Activity Audit Log', owner: true, manager: true, editor: false, fulfillment: false },
];

export function AdminPage() {
  const {
    user,
    permissions,
    staffMembers,
    auditLogs,
    assignStaffRole,
    createStaffAccount,
    removeStaffMember,
    logAudit,
  } = useAuth();

  const {
    products,
    settings,
    settingsSyncStatus,
    settingsLoadError,
    coupons,
    addProduct,
    toggleStock,
    deleteProduct,
    saveSettings,
    addCoupon,
    toggleCoupon,
    deleteCoupon,
  } = useCatalog();
  const { orders, updateOrderStatus, seedTestOrders, clearOrders } = useOrders();
  const { reviews } = useReviews();

  const allowedTabs = useMemo(() => {
    const list: Array<{
      id: AdminTab;
      label: string;
      icon: React.ComponentType<{ className?: string }>;
      badge?: string;
    }> = [];
    if (permissions.canViewAnalytics) {
      list.push({ id: 'analytics', label: 'Overview & Sales', icon: BarChart3 });
    }
    if (permissions.canEditProductContent) {
      list.push({
        id: 'products',
        label: 'Products & Media',
        icon: Boxes,
        badge: String(products.length),
      });
    }
    if (permissions.canViewAndUpdateOrders) {
      list.push({
        id: 'orders',
        label: 'Orders Queue',
        icon: ClipboardList,
        badge: String(orders.length),
      });
    }
    if (permissions.canViewHarvestPickList) {
      const activeHarvestCount = orders.filter(
        (o) => o.status === 'Pending' || o.status === 'Harvesting'
      ).length;
      list.push({
        id: 'harvest',
        label: '5:00 AM Harvest Sheet',
        icon: Sprout,
        badge: activeHarvestCount > 0 ? String(activeHarvestCount) : undefined,
      });
    }
    if (permissions.canManageSiteControls) {
      const pendingReviews = reviews.filter((r) => !r.approved).length;
      list.push({
        id: 'reviews',
        label: 'Reviews & Home',
        icon: Star,
        badge:
          pendingReviews > 0
            ? `${pendingReviews} new`
            : reviews.length > 0
              ? String(reviews.length)
              : undefined,
      });
    }
    if (permissions.canManageTeamRoles) {
      list.push({
        id: 'team',
        label: 'Team & Roles',
        icon: Users,
        badge: String(staffMembers.length),
      });
    }
    if (permissions.canManageSiteControls) {
      list.push({ id: 'controls', label: 'Website Controls', icon: Settings });
    }
    if (permissions.canViewAuditLog) {
      list.push({
        id: 'audit',
        label: 'Audit Log',
        icon: Activity,
        badge: auditLogs.length > 0 ? String(auditLogs.length) : undefined,
      });
    }
    return list;
  }, [permissions, products.length, orders.length, reviews, staffMembers.length, auditLogs.length]);

  const [tab, setTab] = useState<AdminTab>(() => allowedTabs[0]?.id || 'products');
  const [savedNotice, setSavedNotice] = useState('');
  const [adminMutationBusy, setAdminMutationBusy] = useState(false);
  const [orderStatusSaving, setOrderStatusSaving] = useState<string | null>(null);

  // Ensure active tab is always permitted if role changes
  useEffect(() => {
    if (!allowedTabs.some((t) => t.id === tab) && allowedTabs[0]) {
      setTab(allowedTabs[0].id);
    }
  }, [allowedTabs, tab]);

  // New product form
  const [newName, setNewName] = useState('');
  const [newBotanical, setNewBotanical] = useState('');
  const [newDays, setNewDays] = useState('7–10 days');
  const [newFlavour, setNewFlavour] = useState<FlavourProfile>('Mild & Nutty');
  const [newNote, setNewNote] = useState('');
  const [newPrice100, setNewPrice100] = useState('150');
  const [newPrice500, setNewPrice500] = useState('640');
  const [newPrice1k, setNewPrice1k] = useState('1180');
  const [newBuyer, setNewBuyer] = useState<BuyerFocus>('Gyms & Smoothies');
  const [newImage, setNewImage] = useState('/images/sunflower.webp');

  // Product table search & filter
  const [productSearch, setProductSearch] = useState('');
  const [stockFilter, setStockFilter] = useState<'all' | 'active' | 'paused'>('all');

  // Orders search, status filter, type filter & detail drawer
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'All' | OrderStatus>('All');
  const [orderTypeFilter, setOrderTypeFilter] = useState<'all' | 'solo' | 'bulk'>('all');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  // Site content, SEO & GA4 form
  const [headlineDraft, setHeadlineDraft] = useState(settings.heroHeadline);
  const [subtextDraft, setSubtextDraft] = useState(settings.heroSubtext);
  const [announcementDraft, setAnnouncementDraft] = useState(settings.announcementText);
  const [seoTitleDraft, setSeoTitleDraft] = useState(settings.seoTitle);
  const [seoDescDraft, setSeoDescDraft] = useState(settings.seoDescription);
  const [ga4Draft, setGa4Draft] = useState(settings.ga4MeasurementId);
  const [settingsDraftDirty, setSettingsDraftDirty] = useState(false);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsSaveError, setSettingsSaveError] = useState('');

  useEffect(() => {
    if (settingsDraftDirty) return;
    setHeadlineDraft(settings.heroHeadline);
    setSubtextDraft(settings.heroSubtext);
    setAnnouncementDraft(settings.announcementText);
    setSeoTitleDraft(settings.seoTitle);
    setSeoDescDraft(settings.seoDescription);
    setGa4Draft(settings.ga4MeasurementId);
  }, [settings, settingsDraftDirty]);

  // Promo coupon form
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponPct, setNewCouponPct] = useState('10');
  const [newCouponMin, setNewCouponMin] = useState('499');
  const [newCouponDesc, setNewCouponDesc] = useState('');

  // Team role & custom staff account creation form (Owner only)
  const [staffEmail, setStaffEmail] = useState('');
  const [staffName, setStaffName] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [staffRole, setStaffRole] = useState<StaffRole>('editor');
  const [teamBusy, setTeamBusy] = useState(false);
  const [teamError, setTeamError] = useState('');
  const [createdStaffCreds, setCreatedStaffCreds] = useState<{
    email: string;
    password: string;
    roleLabel: string;
  } | null>(null);
  const [copiedCreds, setCopiedCreds] = useState(false);

  const stats = useMemo(() => {
    let totalUnitsSold = 0;
    let totalKgSold = 0;
    let totalRevenueINR = 0;

    const byProduct = new Map<
      string,
      { name: string; units: number; kg: number; revenue: number }
    >();

    products.forEach((p) => {
      byProduct.set(p.id, { name: p.name, units: 0, kg: 0, revenue: 0 });
    });

    const activeOrders = orders.filter((o) => o.status !== 'Cancelled');

    activeOrders.forEach((order) => {
      totalRevenueINR += order.totalINR;
      order.items.forEach((item) => {
        totalUnitsSold += item.quantity;
        const itemKg = PACK_WEIGHT_KG[item.packSize] * item.quantity;
        totalKgSold += itemKg;
        const existing = byProduct.get(item.productId) || {
          name: item.productName,
          units: 0,
          kg: 0,
          revenue: 0,
        };
        existing.units += item.quantity;
        existing.kg += itemKg;
        existing.revenue += item.unitPriceINR * item.quantity;
        byProduct.set(item.productId, existing);
      });
    });

    const ranked = Array.from(byProduct.entries())
      .map(([id, val]) => ({ id, ...val }))
      .sort((a, b) => b.units - a.units || b.revenue - a.revenue);

    const topProduct = ranked[0]?.units > 0 ? ranked[0] : null;
    const maxUnits = Math.max(1, ...ranked.map((r) => r.units));
    const avgOrderValue =
      activeOrders.length > 0
        ? Math.round(totalRevenueINR / activeOrders.length)
        : 0;

    return {
      totalProducts: products.length,
      inStockCount: products.filter((p) => p.inStock !== false).length,
      totalOrders: activeOrders.length,
      totalUnitsSold,
      totalKgSold: Number(totalKgSold.toFixed(1)),
      totalRevenueINR,
      avgOrderValue,
      ranked,
      topProduct,
      maxUnits,
    };
  }, [products, orders]);

  const flashNotice = (msg: string) => {
    setSavedNotice(msg);
    window.setTimeout(() => setSavedNotice(''), 2800);
  };

  const handleOrderStatusChange = async (orderId: string, nextStatus: OrderStatus) => {
    if (orderStatusSaving) return;
    setOrderStatusSaving(orderId);
    try {
      const result = await updateOrderStatus(orderId, nextStatus);
      if (!result.ok) {
        flashNotice(`Could not update order: ${result.error || 'Supabase did not confirm the change.'}`);
        return;
      }
      const statusLabel = ORDER_STATUS_META[nextStatus]?.label ?? nextStatus;
      const audit = await logAudit(`Marked order ${statusLabel}`, orderId);
      flashNotice(audit.ok ? `Updated ${orderId} to ${statusLabel}.` : `Updated ${orderId} to ${statusLabel}, but audit history did not save: ${audit.error || 'retry the audit later.'}`);
    } catch (error) {
      flashNotice(`Could not update order: ${error instanceof Error ? error.message : 'Check the connection and retry.'}`);
    } finally {
      setOrderStatusSaving(null);
    }
  };

  const renderOrderStatusControl = (order: B2BOrder, className: string) => {
    const nextStatuses = getAllowedNextStatuses(
      order.status,
      user?.role || 'buyer'
    );
    const isFinal = nextStatuses.length === 0;

    return (
      <select
        value={order.status}
        disabled={Boolean(orderStatusSaving) || isFinal}
        onChange={(e) =>
          void handleOrderStatusChange(
            order.orderId,
            e.target.value as OrderStatus
          )
        }
        aria-label={`Order status for ${order.orderId}`}
        title={
          isFinal
            ? `${ORDER_STATUS_META[order.status].label} is final`
            : ORDER_STATUS_META[order.status].staffHint
        }
        className={`${className} disabled:opacity-70`}
      >
        <option value={order.status}>
          {ORDER_STATUS_META[order.status].label}
        </option>
        {nextStatuses.map((status) => (
          <option key={status} value={status}>
            {ORDER_STATUS_META[status].label}
          </option>
        ))}
      </select>
    );
  };

  const runCatalogAction = async (
    action: () => Promise<{ ok: boolean; error?: string }>,
    success: string,
    auditAction: string,
    target: string
  ) => {
    if (adminMutationBusy) return;
    setAdminMutationBusy(true);
    try {
      const result = await action();
      if (!result.ok) {
        flashNotice(`Could not save: ${result.error || 'Supabase did not confirm the change.'}`);
        return;
      }
      const audit = await logAudit(auditAction, target);
      flashNotice(audit.ok ? success : `${success} Audit history did not save: ${audit.error || 'retry the audit later.'}`);
    } catch (error) {
      flashNotice(`Could not save: ${error instanceof Error ? error.message : 'Check your connection and retry.'}`);
    } finally {
      setAdminMutationBusy(false);
    }
  };

  const handleToggleStock = (id: string, active: boolean, name: string) =>
    runCatalogAction(() => toggleStock(id), active ? `Paused "${name}".` : `Restored "${name}" to stock.`, active ? 'Paused variety' : 'Restored variety', name);

  const handleDeleteProduct = (id: string, name: string) =>
    runCatalogAction(() => deleteProduct(id), `Removed "${name}".`, 'Deleted variety', name);

  const handleToggleCoupon = (code: string, active: boolean) =>
    runCatalogAction(() => toggleCoupon(code), `Coupon "${code}" ${active ? 'paused' : 'activated'}.`, active ? 'Paused coupon' : 'Activated coupon', code);

  const handleDeleteCoupon = (code: string) =>
    runCatalogAction(() => deleteCoupon(code), `Deleted coupon "${code}".`, 'Deleted coupon', code);

  const handleStaffRoleChange = async (memberId: string | undefined, email: string, fullName: string, role: StaffRole) => {
    if (adminMutationBusy) return;
    setAdminMutationBusy(true);
    try {
      const result = await assignStaffRole(memberId, email, fullName, role);
      if (!result.ok) { flashNotice(`Could not update staff role: ${result.error || 'Please retry.'}`); return; }
      flashNotice(result.warning ? `Updated ${email}, but audit history did not save: ${result.warning}` : `Updated ${email} to ${ROLE_META[role].shortLabel}.`);
    } catch (error) {
      flashNotice(`Could not update staff role: ${error instanceof Error ? error.message : 'Please retry.'}`);
    } finally { setAdminMutationBusy(false); }
  };

  const handleRevokeStaff = async (memberId: string | undefined, email: string) => {
    if (adminMutationBusy) return;
    setAdminMutationBusy(true);
    try {
      const result = await removeStaffMember(memberId, email);
      if (!result.ok) { flashNotice(`Could not revoke access: ${result.error || 'Please retry.'}`); return; }
      flashNotice(result.warning ? `Revoked access for ${email}, but audit history did not save: ${result.warning}` : `Revoked access for ${email}.`);
    } catch (error) {
      flashNotice(`Could not revoke access: ${error instanceof Error ? error.message : 'Please retry.'}`);
    } finally { setAdminMutationBusy(false); }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!permissions.canCreateOrDeleteProducts || !newName.trim()) return;

    const slug = newName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const created: MicrogreenProduct = {
      id: `${slug}-${Date.now().toString().slice(-4)}`,
      slug: `${slug}-${Date.now().toString().slice(-4)}`,
      name: newName.trim(),
      botanicalName: newBotanical.trim() || 'Micro-green cultivar',
      harvestDays: newDays.trim() || '7–10 days',
      shelfLifeDays: '7–9 days refrigerated',
      storageTemp: '2°C – 4°C',
      flavour: newFlavour,
      flavourNote: newNote.trim() || 'Freshly harvested indoor micro-greens',
      description:
        newNote.trim() ||
        'Grown to order in food-grade coco-peat trays and packed chilled across India.',
      keyNutrients: ['Vitamin C', 'Vitamin K', 'Dietary fibre'],
      culinaryUses: ['Salad bowls', 'Smoothies', 'Kitchen garnish'],
      buyerFocus: [newBuyer],
      prices: {
        '100g': Math.max(50, Number(newPrice100) || 150),
        '500g': Math.max(100, Number(newPrice500) || 640),
        '1kg': Math.max(200, Number(newPrice1k) || 1180),
      },
      stemColor: '#6aa84f',
      leafColor: '#3f7d4b',
      trayBg: '#e4ece2',
      image: newImage,
      inStock: true,
    };

    if (adminMutationBusy) return;
    setAdminMutationBusy(true);
    let result: { ok: boolean; error?: string };
    try { result = await addProduct(created); }
    catch (error) { flashNotice(`Could not add product: ${error instanceof Error ? error.message : 'Check your connection and retry.'}`); return; }
    finally { setAdminMutationBusy(false); }
    if (!result.ok) { flashNotice(`Could not add product: ${result.error || 'Save failed.'}`); return; }
    const audit = await logAudit('Added new variety', created.name);
    setNewName('');
    setNewBotanical('');
    setNewNote('');
    flashNotice(audit.ok ? `Added "${created.name}" to the live catalog.` : `Added "${created.name}", but audit history did not save: ${audit.error || 'retry the audit later.'}`);
  };

  const handleSaveSiteSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!permissions.canManageSiteControls || settingsSaving) return;
    setSettingsSaving(true);
    setSettingsSaveError('');
    const result = await saveSettings({
      heroHeadline: headlineDraft.trim() || settings.heroHeadline,
      heroSubtext: subtextDraft.trim() || settings.heroSubtext,
      announcementText: announcementDraft.trim() || settings.announcementText,
      seoTitle: seoTitleDraft.trim() || settings.seoTitle,
      seoDescription: seoDescDraft.trim() || settings.seoDescription,
      ga4MeasurementId: ga4Draft.trim().toUpperCase(),
    });
    setSettingsSaving(false);
    if (!result.ok) {
      setSettingsSaveError(result.error || 'Could not save shared settings.');
      return;
    }
    setSettingsDraftDirty(false);
    const audit = await logAudit('Updated storefront copy, SEO & GA4', 'Website Controls');
    flashNotice(audit.ok ? 'Shared storefront, SEO, and analytics settings are saved.' : `Settings saved, but audit history did not save: ${audit.error || 'retry the audit later.'}`);
  };

  const handleResetSiteSettings = async () => {
    if (!permissions.canManageSiteControls || settingsSaving) return;
    const confirmed = window.confirm(
      'Restore the shared hero, announcement, SEO, and GA4 settings to their defaults for every visitor? Product and coupon data will not change.'
    );
    if (!confirmed) return;

    setSettingsSaving(true);
    setSettingsSaveError('');
    const result = await saveSettings(DEFAULT_SETTINGS);
    setSettingsSaving(false);
    if (!result.ok) {
      setSettingsSaveError(result.error || 'Could not reset shared settings.');
      return;
    }
    setSettingsDraftDirty(false);
    const audit = await logAudit('Restored shared storefront settings to defaults', 'Website Controls');
    flashNotice(audit.ok ? 'Shared storefront settings are back to defaults.' : `Settings restored, but audit history did not save: ${audit.error || 'retry the audit later.'}`);
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!permissions.canManageSiteControls || !newCouponCode.trim()) return;
    const code = newCouponCode.trim().toUpperCase().replace(/\s+/g, '');
    if (adminMutationBusy) return;
    setAdminMutationBusy(true);
    let result: { ok: boolean; error?: string };
    try { result = await addCoupon({
      code,
      discountPercent: Math.min(50, Math.max(5, Number(newCouponPct) || 10)),
      minOrderINR: Math.max(0, Number(newCouponMin) || 0),
      description: newCouponDesc.trim() || `${newCouponPct}% off orders`,
      active: true,
    }); } catch (error) { flashNotice(`Could not add coupon: ${error instanceof Error ? error.message : 'Check your connection and retry.'}`); return; }
    finally { setAdminMutationBusy(false); }
    if (!result.ok) {
      flashNotice(`Could not add coupon: ${result.error || 'Save failed.'}`);
      return;
    }
    const audit = await logAudit('Created promo coupon', code);
    flashNotice(audit.ok ? `Added promo coupon "${code}".` : `Added promo coupon "${code}", but audit history did not save: ${audit.error || 'retry the audit later.'}`);
    setNewCouponCode('');
    setNewCouponDesc('');
  };

  const handleGenerateStaffPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789@#';
    let pwd = 'UG-';
    for (let i = 0; i < 8; i++) {
      pwd += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setStaffPassword(pwd);
  };

  const handleAssignStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setTeamError('');
    setCreatedStaffCreds(null);
    setTeamBusy(true);
    try {
      const cleanEmail = staffEmail.trim().toLowerCase();
      const cleanPass = staffPassword.trim();
      const res = await createStaffAccount({
        email: cleanEmail,
        fullName: staffName,
        password: cleanPass,
        role: staffRole,
      });
      if (!res.ok) {
        setTeamError(res.error || 'Could not create staff account.');
        return;
      }
      setCreatedStaffCreds({
        email: cleanEmail,
        password: cleanPass,
        roleLabel: ROLE_META[staffRole].label,
      });
      flashNotice(res.warning
        ? `Created ${ROLE_META[staffRole].shortLabel} login for ${cleanEmail}, but audit history did not save: ${res.warning}`
        : `Created ${ROLE_META[staffRole].shortLabel} login for ${cleanEmail}.`);
      setStaffEmail('');
      setStaffName('');
      setStaffPassword('');
    } catch (error) {
      setTeamError(error instanceof Error ? error.message : 'Could not create staff account. Check the connection and retry.');
    } finally {
      setTeamBusy(false);
    }
  };

  const filteredAdminProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return products.filter((p) => {
      const active = p.inStock !== false;
      if (stockFilter === 'active' && !active) return false;
      if (stockFilter === 'paused' && active) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.botanicalName.toLowerCase().includes(q) &&
        !p.flavour.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [products, productSearch, stockFilter]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      const resolvedType =
        o.orderType || (o.businessType === 'Personal / Home' ? 'solo' : 'bulk');
      if (orderTypeFilter !== 'all' && resolvedType !== orderTypeFilter) return false;
      if (orderStatusFilter !== 'All' && o.status !== orderStatusFilter) return false;
      if (
        q &&
        !o.orderId.toLowerCase().includes(q) &&
        !o.businessName.toLowerCase().includes(q) &&
        !o.city.toLowerCase().includes(q) &&
        !o.pinCode.includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [orders, orderSearch, orderStatusFilter, orderTypeFilter]);

  const harvestPickList = useMemo(() => {
    const activeOrders = orders.filter(
      (o) => o.status === 'Pending' || o.status === 'Harvesting'
    );
    const byVariety = new Map<
      string,
      {
        name: string;
        totalKg: number;
        packs100: number;
        packs500: number;
        packs1k: number;
      }
    >();

    activeOrders.forEach((order) => {
      order.items.forEach((item) => {
        const entry = byVariety.get(item.productId) || {
          name: item.productName,
          totalKg: 0,
          packs100: 0,
          packs500: 0,
          packs1k: 0,
        };
        entry.totalKg += PACK_WEIGHT_KG[item.packSize] * item.quantity;
        if (item.packSize === '100g') entry.packs100 += item.quantity;
        if (item.packSize === '500g') entry.packs500 += item.quantity;
        if (item.packSize === '1kg') entry.packs1k += item.quantity;
        byVariety.set(item.productId, entry);
      });
    });

    const rows = Array.from(byVariety.entries())
      .map(([id, val]) => ({ id, ...val }))
      .sort((a, b) => b.totalKg - a.totalKg);

    const grandTotalKg = rows.reduce((sum, r) => sum + r.totalKg, 0);
    return { activeOrders, rows, grandTotalKg };
  }, [orders]);

  const selectedOrder: B2BOrder | null = useMemo(
    () => orders.find((o) => o.orderId === selectedOrderId) || null,
    [orders, selectedOrderId]
  );

  const roleMeta = user && isStaffRole(user.role) ? ROLE_META[user.role] : null;

  return (
    <div className="bg-paper min-h-[calc(100vh-140px)]">
      {/* Top Operations Header */}
      <div className="bg-stone/60 border-b border-line">
        <WmContainer className="py-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-forest text-white text-[11px] font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{roleMeta ? roleMeta.label : 'Staff Console'}</span>
              </span>
              <span className="text-xs text-muted font-mono">{user?.email}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold text-ink">
              Utkal Greens Operations Console
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {savedNotice && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest bg-forest-soft border border-forest/20 px-3 py-2 rounded-lg">
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{savedNotice}</span>
              </span>
            )}
            <Link
              to="/shop"
              className="inline-flex items-center gap-1.5 border border-line bg-surface hover:border-forest text-ink text-xs font-semibold px-3.5 py-2.5 rounded-lg transition-colors"
            >
              <span>View live shop</span>
              <ExternalLink className="w-3.5 h-3.5 text-muted" aria-hidden="true" />
            </Link>
          </div>
        </WmContainer>
      </div>

      {/* Main Shell: Sidebar + Content */}
      <WmContainer className="py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Left Navigation Sidebar (Desktop) + Horizontal Tabs (Mobile) */}
          <aside className="lg:col-span-3 lg:sticky lg:top-24">
            <WmSurface className="p-2.5">
              <p className="hidden lg:block px-3 pt-1.5 pb-2 text-[11px] font-semibold uppercase tracking-wider text-muted">
                Workspace Modules
              </p>
              <nav
                className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible no-scrollbar"
                aria-label="Admin sections"
              >
                {allowedTabs.map((item) => {
                  const Icon = item.icon;
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTab(item.id)}
                      className={`shrink-0 lg:w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-forest text-white'
                          : 'text-ink hover:bg-paper'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span className="whitespace-nowrap">{item.label}</span>
                      </span>
                      {item.badge && (
                        <span
                          className={`text-[11px] px-1.5 py-0.5 rounded tabular-nums ${
                            active
                              ? 'bg-white/20 text-white'
                              : 'bg-stone text-muted'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>

              {/* Active Role Scope Summary */}
              {roleMeta && (
                <div className="hidden lg:block mt-3 pt-3 px-3 pb-1 border-t border-line">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted mb-1">
                    Active Scope
                  </p>
                  <p className="text-xs text-muted leading-relaxed">
                    {roleMeta.description}
                  </p>
                </div>
              )}
            </WmSurface>
          </aside>

          {/* Right Workspace Content */}
          <div className="lg:col-span-9 min-w-0">
            {/* TAB 1: OVERVIEW & ANALYTICS */}
            {tab === 'analytics' && permissions.canViewAnalytics && (
              <div className="space-y-6">
                {/* KPI Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                  <WmCard className="p-5">
                    <div className="flex items-center justify-between text-muted text-xs font-semibold uppercase tracking-wider">
                      <span>Total Revenue</span>
                      <BarChart3 className="w-4 h-4 text-forest" aria-hidden="true" />
                    </div>
                    <p className="mt-2.5 text-2xl font-semibold text-ink tabular-nums">
                      {formatINR(stats.totalRevenueINR)}
                    </p>
                    <p className="mt-1 text-xs text-muted tabular-nums">
                      Avg order: {formatINR(stats.avgOrderValue)}
                    </p>
                  </WmCard>

                  <WmCard className="p-5">
                    <div className="flex items-center justify-between text-muted text-xs font-semibold uppercase tracking-wider">
                      <span>Quantity Sold</span>
                      <ShoppingBag className="w-4 h-4 text-forest" aria-hidden="true" />
                    </div>
                    <p className="mt-2.5 text-2xl font-semibold text-ink tabular-nums">
                      {stats.totalUnitsSold}{' '}
                      <span className="text-sm font-normal text-muted">packs</span>
                    </p>
                    <p className="mt-1 text-xs text-muted tabular-nums">
                      {stats.totalKgSold} kg · {stats.totalOrders} orders
                    </p>
                  </WmCard>

                  <WmCard className="p-5">
                    <div className="flex items-center justify-between text-muted text-xs font-semibold uppercase tracking-wider">
                      <span>Active Catalog</span>
                      <Boxes className="w-4 h-4 text-forest" aria-hidden="true" />
                    </div>
                    <p className="mt-2.5 text-2xl font-semibold text-ink tabular-nums">
                      {stats.inStockCount} / {stats.totalProducts}
                    </p>
                    <p className="mt-1 text-xs text-muted tabular-nums">
                      {stats.totalProducts - stats.inStockCount} paused SKUs
                    </p>
                  </WmCard>

                  <WmCard className="p-5">
                    <div className="flex items-center justify-between text-muted text-xs font-semibold uppercase tracking-wider">
                      <span>Top Variety</span>
                      <TrendingUp className="w-4 h-4 text-terracotta" aria-hidden="true" />
                    </div>
                    <p className="mt-2.5 text-xl font-semibold text-ink truncate">
                      {stats.topProduct ? stats.topProduct.name : 'No orders yet'}
                    </p>
                    <p className="mt-1 text-xs text-muted tabular-nums">
                      {stats.topProduct
                        ? `${stats.topProduct.units} packs (${stats.topProduct.kg.toFixed(1)} kg)`
                        : 'Load sample orders below'}
                    </p>
                  </WmCard>
                </div>

                {/* Sales Velocity */}
                <WmSurface className="p-6">
                  <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
                    <div>
                      <h2 className="text-lg font-semibold text-ink">
                        Product Popularity &amp; Volume
                      </h2>
                      <p className="text-xs text-muted mt-0.5">
                        Ranked by pack units sold across recorded orders.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        seedTestOrders();
                        logAudit('Seeded sample test orders', 'Orders Queue');
                        flashNotice('Loaded 3 sample test orders.');
                      }}
                      className="bg-terracotta hover:bg-terracotta-hover text-white text-xs font-semibold px-3.5 py-2 rounded-lg transition-colors cursor-pointer"
                    >
                      Load sample orders
                    </button>
                  </div>

                  {stats.totalOrders === 0 ? (
                    <div className="py-8 border-t border-line text-sm text-muted">
                      No orders recorded yet. Place an order through Checkout or click{' '}
                      <strong className="text-ink">Load sample orders</strong> to preview live analytics.
                    </div>
                  ) : (
                    <div className="space-y-4 border-t border-line pt-5">
                      {stats.ranked.map((row) => {
                        const pct = Math.round((row.units / stats.maxUnits) * 100);
                        return (
                          <div key={row.id} className="space-y-1.5">
                            <div className="flex justify-between text-sm gap-3">
                              <span className="font-semibold text-ink">{row.name}</span>
                              <span className="text-muted tabular-nums text-xs sm:text-sm">
                                {row.units} packs ({row.kg.toFixed(1)} kg) ·{' '}
                                <strong className="text-ink">{formatINR(row.revenue)}</strong>
                              </span>
                            </div>
                            <div className="h-2 bg-stone rounded-full overflow-hidden">
                              <div
                                className="h-full bg-forest rounded-full transition-all duration-300"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </WmSurface>
              </div>
            )}

            {/* TAB 2: PRODUCTS & MEDIA */}
            {tab === 'products' && permissions.canEditProductContent && (
              <div className="space-y-6">
                {!permissions.canEditPricingAndStock && (
                  <div className="p-4 rounded-xl bg-haldi-soft border border-haldi/25 flex items-start gap-3 text-xs text-ink">
                    <Lock className="w-4 h-4 text-haldi shrink-0 mt-0.5" aria-hidden="true" />
                    <p>
                      <span className="font-semibold">Catalog Editor Scope:</span> You can edit
                      product notes and botanical copy. Pricing, stock status, and deleting
                      products are locked to Owners and Managers.
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                  <WmSurface
                    className={`${
                      permissions.canCreateOrDeleteProducts ? 'xl:col-span-8' : 'xl:col-span-12'
                    } p-5 overflow-x-auto`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                      <h2 className="text-lg font-semibold text-ink">
                        Micro-Green Varieties ({filteredAdminProducts.length})
                      </h2>
                      <div className="flex items-center gap-2 w-full sm:w-auto">
                        <div className="relative flex-1 sm:flex-initial">
                          <Search
                            className="w-3.5 h-3.5 text-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                            aria-hidden="true"
                          />
                          <input
                            type="search"
                            value={productSearch}
                            onChange={(e) => setProductSearch(e.target.value)}
                            placeholder="Search SKU..."
                            aria-label="Search admin products"
                            className="h-9 w-full sm:w-44 bg-paper border border-line rounded-lg pl-8 pr-2.5 text-xs text-ink focus:outline-none focus:border-forest"
                          />
                        </div>
                        <select
                          value={stockFilter}
                          onChange={(e) =>
                            setStockFilter(e.target.value as 'all' | 'active' | 'paused')
                          }
                          aria-label="Filter by stock status"
                          className="h-9 py-0 bg-paper border border-line rounded-lg px-2.5 text-xs font-semibold text-ink shrink-0"
                        >
                          <option value="all">All Status</option>
                          <option value="active">In Stock</option>
                          <option value="paused">Paused</option>
                        </select>
                      </div>
                    </div>

                    {/* Mobile Stacked Product Cards (no horizontal clipping) */}
                    <div className="sm:hidden space-y-3">
                      {filteredAdminProducts.map((p) => {
                        const active = p.inStock !== false;
                        return (
                          <div
                            key={p.id}
                            className="p-3.5 rounded-xl border border-line bg-paper space-y-3"
                          >
                            <div className="flex items-center gap-3">
                              <img
                                src={p.image}
                                alt={p.name}
                                className="w-12 h-12 rounded-lg object-cover border border-line shrink-0"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="font-semibold text-ink text-sm truncate">
                                  {p.name}
                                </p>
                                <p className="text-xs text-muted truncate">
                                  {p.flavour} · {p.harvestDays}
                                </p>
                                <p className="text-xs tabular-nums text-muted mt-0.5">
                                  <span className="font-semibold text-ink">
                                    {formatINR(p.prices['100g'])}
                                  </span>{' '}
                                  / {formatINR(p.prices['500g'])} / {formatINR(p.prices['1kg'])}
                                </p>
                              </div>
                            </div>

                            <div className="pt-2.5 border-t border-line flex items-center justify-between gap-2">
                              {permissions.canEditPricingAndStock ? (
                                <button
                                  type="button"
                                  onClick={() => void handleToggleStock(p.id, active, p.name)}
                                  disabled={adminMutationBusy}
                                  className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                                    active
                                      ? 'bg-forest-soft text-forest'
                                      : 'bg-stone text-muted'
                                  }`}
                                >
                                  {active ? 'In Stock' : 'Paused'}
                                </button>
                              ) : (
                                <span
                                  className={`px-3 py-1.5 rounded-md text-xs font-semibold ${
                                    active
                                      ? 'bg-forest-soft text-forest'
                                      : 'bg-stone text-muted'
                                  }`}
                                >
                                  {active ? 'In Stock' : 'Paused'}
                                </span>
                              )}

                              <div className="flex items-center gap-1.5">
                                <Link
                                  to={`/admin/products/${p.id}/edit`}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-line bg-surface hover:border-forest text-xs font-semibold text-ink"
                                >
                                  <Pencil className="w-3.5 h-3.5 text-forest" aria-hidden="true" />
                                  <span>Edit</span>
                                </Link>
                                {permissions.canCreateOrDeleteProducts && (
                                  <button
                                    type="button"
                                    onClick={() => void handleDeleteProduct(p.id, p.name)}
                                    disabled={adminMutationBusy}
                                    aria-label={`Delete ${p.name}`}
                                    className="p-2 text-muted hover:text-terracotta cursor-pointer"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Desktop Table */}
                    <div className="hidden sm:block overflow-x-auto">
                    <table className="w-full min-w-[560px] text-sm text-left border-collapse">
                      <thead>
                        <tr className="border-b border-line text-xs uppercase tracking-wider text-muted">
                          <th className="py-3 pr-3">Product</th>
                          <th className="py-3 pr-3">100g / 500g / 1kg</th>
                          <th className="py-3 pr-3">Status</th>
                          <th className="py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {filteredAdminProducts.map((p) => {
                          const active = p.inStock !== false;
                          return (
                            <tr key={p.id}>
                              <td className="py-3.5 pr-3">
                                <div className="flex items-center gap-3">
                                  <img
                                    src={p.image}
                                    alt={p.name}
                                    className="w-11 h-11 rounded-lg object-cover border border-line shrink-0"
                                  />
                                  <div className="min-w-0">
                                    <p className="font-semibold text-ink truncate">{p.name}</p>
                                    <p className="text-xs text-muted truncate max-w-[220px]">
                                      {p.flavour} · {p.harvestDays}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3.5 pr-3 text-xs tabular-nums text-muted whitespace-nowrap">
                                <span className="text-ink font-semibold">
                                  {formatINR(p.prices['100g'])}
                                </span>{' '}
                                / {formatINR(p.prices['500g'])} / {formatINR(p.prices['1kg'])}
                              </td>
                              <td className="py-3.5 pr-3">
                                {permissions.canEditPricingAndStock ? (
                                  <button
                                    type="button"
                                    onClick={() => void handleToggleStock(p.id, active, p.name)}
                                    disabled={adminMutationBusy}
                                    className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                                      active
                                        ? 'bg-forest-soft text-forest'
                                        : 'bg-stone text-muted'
                                    }`}
                                  >
                                    {active ? 'In Stock' : 'Paused'}
                                  </button>
                                ) : (
                                  <span
                                    className={`px-2.5 py-1 rounded-md text-xs font-semibold ${
                                      active
                                        ? 'bg-forest-soft text-forest'
                                        : 'bg-stone text-muted'
                                    }`}
                                  >
                                    {active ? 'In Stock' : 'Paused'}
                                  </span>
                                )}
                              </td>
                              <td className="py-3.5 text-right whitespace-nowrap">
                                <Link
                                  to={`/admin/products/${p.id}/edit`}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-line bg-paper hover:border-forest text-xs font-semibold text-ink transition-colors mr-1"
                                >
                                  <Pencil className="w-3.5 h-3.5 text-forest" aria-hidden="true" />
                                  <span>Edit</span>
                                </Link>
                                {permissions.canCreateOrDeleteProducts && (
                                  <button
                                    type="button"
                                    onClick={() => void handleDeleteProduct(p.id, p.name)}
                                    disabled={adminMutationBusy}
                                    aria-label={`Delete ${p.name}`}
                                    className="p-1.5 text-muted hover:text-terracotta transition-colors cursor-pointer align-middle"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                    </div>
                  </WmSurface>

                  {permissions.canCreateOrDeleteProducts && (
                    <WmSurface className="xl:col-span-4 p-5">
                      <div className="flex items-center gap-2 text-forest mb-4">
                        <PackagePlus className="w-5 h-5" aria-hidden="true" />
                        <h2 className="text-lg font-semibold text-ink">
                          Add New Variety
                        </h2>
                      </div>

                      <form onSubmit={handleCreateProduct} className="space-y-3 text-sm">
                        <div>
                          <label htmlFor="np-name" className="block text-xs font-semibold mb-1">
                            Variety name *
                          </label>
                          <input
                            id="np-name"
                            type="text"
                            required
                            value={newName}
                            onChange={(e) => setNewName(e.target.value)}
                            placeholder="e.g. Purple Kohlrabi"
                            className="w-full bg-paper border border-line rounded-lg px-3 py-2 focus:outline-none focus:border-forest"
                          />
                        </div>

                        <div>
                          <label htmlFor="np-bot" className="block text-xs font-semibold mb-1">
                            Botanical name
                          </label>
                          <input
                            id="np-bot"
                            type="text"
                            value={newBotanical}
                            onChange={(e) => setNewBotanical(e.target.value)}
                            placeholder="e.g. Brassica oleracea"
                            className="w-full bg-paper border border-line rounded-lg px-3 py-2 focus:outline-none focus:border-forest"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label htmlFor="np-days" className="block text-xs font-semibold mb-1">
                              Harvest days
                            </label>
                            <input
                              id="np-days"
                              type="text"
                              value={newDays}
                              onChange={(e) => setNewDays(e.target.value)}
                              className="w-full bg-paper border border-line rounded-lg px-3 py-2"
                            />
                          </div>
                          <div>
                            <label htmlFor="np-flav" className="block text-xs font-semibold mb-1">
                              Flavour
                            </label>
                            <select
                              id="np-flav"
                              value={newFlavour}
                              onChange={(e) => setNewFlavour(e.target.value as FlavourProfile)}
                              className="w-full bg-paper border border-line rounded-lg px-2.5 py-2"
                            >
                              <option>Mild &amp; Nutty</option>
                              <option>Peppery &amp; Sharp</option>
                              <option>Sweet &amp; Fresh</option>
                            </select>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <label htmlFor="np-100" className="block text-[11px] font-semibold mb-1">
                              100g (₹)
                            </label>
                            <input
                              id="np-100"
                              type="number"
                              value={newPrice100}
                              onChange={(e) => setNewPrice100(e.target.value)}
                              className="w-full bg-paper border border-line rounded-lg px-2 py-2 tabular-nums"
                            />
                          </div>
                          <div>
                            <label htmlFor="np-500" className="block text-[11px] font-semibold mb-1">
                              500g (₹)
                            </label>
                            <input
                              id="np-500"
                              type="number"
                              value={newPrice500}
                              onChange={(e) => setNewPrice500(e.target.value)}
                              className="w-full bg-paper border border-line rounded-lg px-2 py-2 tabular-nums"
                            />
                          </div>
                          <div>
                            <label htmlFor="np-1k" className="block text-[11px] font-semibold mb-1">
                              1kg (₹)
                            </label>
                            <input
                              id="np-1k"
                              type="number"
                              value={newPrice1k}
                              onChange={(e) => setNewPrice1k(e.target.value)}
                              className="w-full bg-paper border border-line rounded-lg px-2 py-2 tabular-nums"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label htmlFor="np-buy" className="block text-xs font-semibold mb-1">
                              Buyer focus
                            </label>
                            <select
                              id="np-buy"
                              value={newBuyer}
                              onChange={(e) => setNewBuyer(e.target.value as BuyerFocus)}
                              className="w-full bg-paper border border-line rounded-lg px-2.5 py-2"
                            >
                              <option>Gyms &amp; Smoothies</option>
                              <option>Cafés &amp; Plating</option>
                              <option>Indian Kitchens</option>
                            </select>
                          </div>
                          <div>
                            <label htmlFor="np-img" className="block text-xs font-semibold mb-1">
                              Image
                            </label>
                            <select
                              id="np-img"
                              value={newImage}
                              onChange={(e) => setNewImage(e.target.value)}
                              className="w-full bg-paper border border-line rounded-lg px-2.5 py-2"
                            >
                              {IMAGE_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div>
                          <label htmlFor="np-note" className="block text-xs font-semibold mb-1">
                            Flavour note
                          </label>
                          <input
                            id="np-note"
                            type="text"
                            value={newNote}
                            onChange={(e) => setNewNote(e.target.value)}
                            placeholder="Crisp, mildly sweet brassica shoots"
                            className="w-full bg-paper border border-line rounded-lg px-3 py-2"
                          />
                        </div>

                        <button
                          type="submit"
                          disabled={adminMutationBusy}
                          className="w-full bg-terracotta hover:bg-terracotta-hover disabled:opacity-60 text-white font-semibold py-2.5 rounded-lg transition-colors cursor-pointer"
                        >
                          {adminMutationBusy ? 'Saving…' : 'Add product to shop'}
                        </button>
                      </form>
                    </WmSurface>
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: ORDERS QUEUE */}
            {tab === 'orders' && permissions.canViewAndUpdateOrders && (
              <WmSurface className="p-5 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
                  <div>
                    <h2 className="text-lg font-semibold text-ink">
                      Orders Queue ({filteredOrders.length})
                    </h2>
                    <p className="text-xs text-muted mt-0.5">
                      Search orders, update dispatch status, send WhatsApp updates, or print invoices.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        seedTestOrders();
                        logAudit('Seeded sample orders', 'Orders Queue');
                        flashNotice('Loaded sample test orders.');
                      }}
                      className="bg-forest hover:bg-forest-dark text-white text-xs font-semibold px-3.5 py-2 rounded-lg cursor-pointer"
                    >
                      Load sample orders
                    </button>
                    {orders.length > 0 && permissions.canViewAnalytics && (
                      <button
                        type="button"
                        onClick={() => {
                          clearOrders();
                          logAudit('Cleared orders queue', 'All Orders');
                          flashNotice('Cleared order history.');
                        }}
                        className="border border-line text-xs font-semibold px-3.5 py-2 rounded-lg text-muted hover:text-terracotta cursor-pointer"
                      >
                        Clear orders
                      </button>
                    )}
                  </div>
                </div>

                {/* Search + Type & Status Filter Pills */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 mb-4 border-b border-line">
                  <div className="flex flex-wrap items-center gap-2 flex-1">
                    <div className="relative flex-1 min-w-[200px] max-w-sm">
                      <Search
                        className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        type="search"
                        value={orderSearch}
                        onChange={(e) => setOrderSearch(e.target.value)}
                        placeholder="Search Order ID, buyer, city, or PIN..."
                        aria-label="Search orders"
                        className="h-9 w-full bg-paper border border-line rounded-lg pl-8 pr-3 text-xs text-ink focus:outline-none focus:border-forest"
                      />
                    </div>

                    <select
                      value={orderTypeFilter}
                      onChange={(e) =>
                        setOrderTypeFilter(e.target.value as 'all' | 'solo' | 'bulk')
                      }
                      aria-label="Filter by buyer type"
                      className="h-9 py-0 bg-paper border border-line rounded-lg px-2.5 text-xs font-semibold text-ink"
                    >
                      <option value="all">All Buyers</option>
                      <option value="solo">Solo / Home</option>
                      <option value="bulk">Bulk / B2B</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 no-scrollbar">
                    {(['All', 'Pending', 'Harvesting', 'Dispatched', 'Delivered'] as const).map(
                      (st) => {
                        const active = orderStatusFilter === st;
                        return (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setOrderStatusFilter(st)}
                            className={`shrink-0 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                              active
                                ? 'bg-forest text-white border-forest'
                                : 'bg-paper text-ink border-line hover:border-forest'
                            }`}
                          >
                            {st}
                          </button>
                        );
                      }
                    )}
                  </div>
                </div>

                {filteredOrders.length === 0 ? (
                  <p className="text-sm text-muted py-8">
                    {orders.length === 0
                      ? 'No orders recorded yet. Orders placed via Checkout appear here automatically.'
                      : 'No orders match your current search or status filter.'}
                  </p>
                ) : (
                  <>
                    {/* Mobile Stacked Order Cards */}
                    <div className="sm:hidden space-y-3">
                      {filteredOrders.map((o) => (
                        <div
                          key={o.orderId}
                          className="p-4 rounded-xl border border-line bg-paper space-y-3"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-1.5">
                                <p className="font-mono text-xs font-semibold text-forest">
                                  {o.orderId}
                                </p>
                                <span
                                  className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                                    (o.orderType ||
                                      (o.businessType === 'Personal / Home'
                                        ? 'solo'
                                        : 'bulk')) === 'solo'
                                      ? 'bg-forest-soft text-forest'
                                      : 'bg-haldi-soft text-haldi'
                                  }`}
                                >
                                  {(o.orderType ||
                                    (o.businessType === 'Personal / Home'
                                      ? 'solo'
                                      : 'bulk')) === 'solo'
                                    ? 'Solo'
                                    : 'Bulk B2B'}
                                </span>
                              </div>
                              <p className="font-semibold text-ink text-sm mt-0.5">
                                {o.businessName}
                              </p>
                              <p className="text-xs text-muted">
                                {o.city}, {o.state} ({o.pinCode})
                              </p>
                            </div>
                            {permissions.canViewAnalytics && (
                              <span className="text-sm font-semibold text-ink tabular-nums">
                                {formatINR(o.totalINR)}
                              </span>
                            )}
                          </div>

                          <p className="text-xs text-muted leading-relaxed">
                            {o.items
                              .map((i) => `${i.productName} (${i.packSize} × ${i.quantity})`)
                              .join(', ')}
                          </p>

                          <div className="pt-2.5 border-t border-line flex flex-wrap items-center justify-between gap-2">
                            {renderOrderStatusControl(
                              o,
                              'h-9 py-0 bg-surface border border-line rounded-lg px-2.5 text-xs font-semibold text-ink'
                            )}

                            <div className="flex items-center gap-1.5">
                              <a
                                href={buildWhatsAppOrderLink(o)}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`WhatsApp notify ${o.orderId}`}
                                className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-forest-soft text-forest"
                              >
                                <MessageCircle className="w-4 h-4" />
                              </a>
                              <button
                                type="button"
                                onClick={() => setSelectedOrderId(o.orderId)}
                                className="inline-flex items-center gap-1 px-3 h-9 rounded-lg border border-line bg-surface text-xs font-semibold text-ink"
                              >
                                <Eye className="w-3.5 h-3.5 text-forest" aria-hidden="true" />
                                <span>Inspect</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Desktop Orders Table */}
                    <div className="hidden sm:block overflow-x-auto">
                      <table className="w-full min-w-[680px] text-sm text-left border-collapse">
                        <thead>
                          <tr className="border-b border-line text-xs uppercase tracking-wider text-muted">
                            <th className="py-3 pr-3">Order ID</th>
                            <th className="py-3 pr-3">Customer / Business</th>
                            <th className="py-3 pr-3">Location</th>
                            <th className="py-3 pr-3">Items</th>
                            {permissions.canViewAnalytics && (
                              <th className="py-3 pr-3">Total</th>
                            )}
                            <th className="py-3 pr-3">Status</th>
                            <th className="py-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-line">
                          {filteredOrders.map((o) => (
                            <tr key={o.orderId}>
                              <td className="py-3.5 pr-3 font-mono text-xs text-ink whitespace-nowrap">
                                {o.orderId}
                              </td>
                              <td className="py-3.5 pr-3">
                                <div className="flex items-center gap-1.5">
                                  <p className="font-semibold text-ink">{o.businessName}</p>
                                  <span
                                    className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                                      (o.orderType ||
                                        (o.businessType === 'Personal / Home'
                                          ? 'solo'
                                          : 'bulk')) === 'solo'
                                        ? 'bg-forest-soft text-forest'
                                        : 'bg-haldi-soft text-haldi'
                                    }`}
                                  >
                                    {(o.orderType ||
                                      (o.businessType === 'Personal / Home'
                                        ? 'solo'
                                        : 'bulk')) === 'solo'
                                      ? 'Solo'
                                      : 'Bulk B2B'}
                                  </span>
                                </div>
                                <p className="text-xs text-muted">{o.businessType}</p>
                              </td>
                              <td className="py-3.5 pr-3 text-xs text-muted">
                                {o.city}, {o.state} ({o.pinCode})
                              </td>
                              <td className="py-3.5 pr-3 text-xs text-muted max-w-[200px]">
                                {o.items
                                  .map((i) => `${i.productName} (${i.packSize} × ${i.quantity})`)
                                  .join(', ')}
                              </td>
                              {permissions.canViewAnalytics && (
                                <td className="py-3.5 pr-3 font-semibold text-ink tabular-nums whitespace-nowrap">
                                  {formatINR(o.totalINR)}
                                </td>
                              )}
                              <td className="py-3.5 pr-3">
                                {renderOrderStatusControl(
                                  o,
                                  'h-9 py-0 bg-paper border border-line rounded-lg px-2.5 text-xs font-semibold text-ink'
                                )}
                              </td>
                              <td className="py-3.5 text-right whitespace-nowrap">
                                <a
                                  href={buildWhatsAppOrderLink(o)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Notify via WhatsApp"
                                  aria-label={`Notify ${o.businessName} on WhatsApp`}
                                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-forest-soft text-forest hover:bg-forest hover:text-white transition-colors mr-1.5 align-middle"
                                >
                                  <MessageCircle className="w-3.5 h-3.5" />
                                </a>
                                <button
                                  type="button"
                                  onClick={() => setSelectedOrderId(o.orderId)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-line bg-paper hover:border-forest text-xs font-semibold text-ink transition-colors cursor-pointer align-middle"
                                >
                                  <Eye className="w-3.5 h-3.5 text-forest" aria-hidden="true" />
                                  <span>Inspect</span>
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </WmSurface>
            )}

            {/* TAB 3B: 5:00 AM HARVEST PICK-LIST */}
            {tab === 'harvest' && permissions.canViewHarvestPickList && (
              <WmSurface className="p-5 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
                  <div>
                    <div className="flex items-center gap-2 text-forest mb-0.5">
                      <Sprout className="w-5 h-5" aria-hidden="true" />
                      <h2 className="text-lg font-semibold text-ink">
                        5:00 AM Morning Harvest Cut Sheet
                      </h2>
                    </div>
                    <p className="text-xs text-muted">
                      Auto-aggregated across all <strong className="text-ink">Pending</strong> and{' '}
                      <strong className="text-ink">Harvesting</strong> orders ({harvestPickList.activeOrders.length} active).
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1.5 rounded-lg bg-forest-soft text-forest text-xs font-semibold tabular-nums">
                      Total to cut: {harvestPickList.grandTotalKg.toFixed(1)} kg
                    </span>
                    {harvestPickList.rows.length > 0 && (
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-line bg-paper hover:border-forest text-xs font-semibold text-ink cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5 text-forest" aria-hidden="true" />
                        <span>Print Sheet</span>
                      </button>
                    )}
                  </div>
                </div>

                {harvestPickList.rows.length === 0 ? (
                  <div className="py-8 border-t border-line text-sm text-muted">
                    No Pending or Harvesting orders right now. Load sample orders in the Orders Queue
                    to preview the morning harvest pick-list.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 border-t border-line pt-5">
                    {harvestPickList.rows.map((row) => (
                      <div
                        key={row.id}
                        className="p-4 rounded-xl bg-paper border border-line flex flex-col justify-between gap-3"
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <h3 className="text-base font-semibold text-ink">{row.name}</h3>
                          <span className="text-lg font-semibold text-forest tabular-nums">
                            {row.totalKg.toFixed(1)} kg
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5 text-xs text-muted tabular-nums">
                          {row.packs100 > 0 && (
                            <span className="px-2 py-0.5 rounded bg-surface border border-line">
                              {row.packs100} × 100 g
                            </span>
                          )}
                          {row.packs500 > 0 && (
                            <span className="px-2 py-0.5 rounded bg-surface border border-line">
                              {row.packs500} × 500 g
                            </span>
                          )}
                          {row.packs1k > 0 && (
                            <span className="px-2 py-0.5 rounded bg-surface border border-line">
                              {row.packs1k} × 1 kg
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </WmSurface>
            )}

            {/* TAB 4: TEAM & ROLES (OWNER ONLY) */}
            {tab === 'team' && permissions.canManageTeamRoles && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                  {/* Staff Directory */}
                  <WmSurface className="xl:col-span-8 p-5 sm:p-6">
                    <div className="flex items-center gap-2 text-forest mb-1">
                      <Users className="w-5 h-5" aria-hidden="true" />
                      <h2 className="text-lg font-semibold text-ink">
                        Assigned Staff Emails ({staffMembers.length})
                      </h2>
                    </div>
                    <p className="text-xs text-muted mb-5">
                      Any email below can sign in via the Staff / Admin tab and automatically
                      receives the scoped permissions for its role.
                    </p>

                    {/* Mobile Stacked Staff Cards */}
                    <div className="sm:hidden space-y-3">
                      {staffMembers.map((m) => {
                        const isRoot = m.email.toLowerCase() === ROOT_OWNER_EMAIL;
                        return (
                          <div
                            key={m.email}
                            className="p-3.5 rounded-xl border border-line bg-paper space-y-3"
                          >
                            <div>
                              <p className="font-semibold text-ink text-sm">{m.fullName}</p>
                              <p className="text-xs font-mono text-muted break-all">{m.email}</p>
                            </div>

                            <div className="pt-2.5 border-t border-line flex flex-wrap items-center justify-between gap-2">
                              {isRoot ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-forest text-white text-xs font-semibold">
                                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>Root Owner</span>
                                </span>
                              ) : (
                                <select
                                  value={m.role}
                                  onChange={(e) => {
                                    const nextRole = e.target.value as StaffRole;
                                    void handleStaffRoleChange(m.id, m.email, m.fullName, nextRole);
                                  }}
                                  aria-label={`Role for ${m.email}`}
                                  className="h-9 bg-surface border border-line rounded-lg px-2.5 text-xs font-semibold text-ink"
                                >
                                  <option value="owner">Owner</option>
                                  <option value="manager">Manager</option>
                                  <option value="editor">Catalog Editor</option>
                                  <option value="fulfillment">Fulfillment / Ops</option>
                                </select>
                              )}

                              <div className="flex items-center gap-1.5">
                                {isRoot ? (
                                  <span className="text-xs font-semibold text-forest">
                                    Active
                                  </span>
                                ) : (
                                  <>
                                    <button
                                      type="button"
                                      disabled
                                      title="Staff suspension is not yet stored in Supabase."
                                      className={`px-2.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                                        m.active
                                          ? 'bg-forest-soft text-forest'
                                          : 'bg-terracotta/10 text-terracotta'
                                      }`}
                                    >
                                      {m.active ? 'Active' : 'Suspended'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => void handleRevokeStaff(m.id, m.email)}
                                      aria-label={`Revoke ${m.email}`}
                                      className="p-2 text-muted hover:text-terracotta cursor-pointer"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Desktop Staff Table */}
                    <div className="hidden sm:block overflow-x-auto">
                      <table className="w-full min-w-[540px] text-sm text-left border-collapse">
                      <thead>
                        <tr className="border-b border-line text-xs uppercase tracking-wider text-muted">
                          <th className="py-3 pr-3">Staff Member</th>
                          <th className="py-3 pr-3">Role</th>
                          <th className="py-3 pr-3">Access</th>
                          <th className="py-3 text-right">Revoke</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {staffMembers.map((m) => {
                          const isRoot = m.email.toLowerCase() === ROOT_OWNER_EMAIL;
                          return (
                            <tr key={m.email}>
                              <td className="py-3.5 pr-3">
                                <p className="font-semibold text-ink">{m.fullName}</p>
                                <p className="text-xs font-mono text-muted">{m.email}</p>
                              </td>
                              <td className="py-3.5 pr-3">
                                {isRoot ? (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-forest text-white text-xs font-semibold">
                                    <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>Root Owner</span>
                                  </span>
                                ) : (
                                  <select
                                    value={m.role}
                                    onChange={(e) => {
                                      const nextRole = e.target.value as StaffRole;
                                      void handleStaffRoleChange(m.id, m.email, m.fullName, nextRole);
                                    }}
                                    aria-label={`Role for ${m.email}`}
                                    className="h-9 bg-paper border border-line rounded-lg px-2.5 text-xs font-semibold text-ink"
                                  >
                                    <option value="owner">Owner</option>
                                    <option value="manager">Manager</option>
                                    <option value="editor">Catalog Editor</option>
                                    <option value="fulfillment">Fulfillment / Ops</option>
                                  </select>
                                )}
                              </td>
                              <td className="py-3.5 pr-3">
                                {isRoot ? (
                                  <span className="text-xs font-semibold text-forest">
                                    Active
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    disabled
                                    title="Staff suspension is not yet stored in Supabase."
                                    className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                                      m.active
                                        ? 'bg-forest-soft text-forest'
                                        : 'bg-terracotta/10 text-terracotta'
                                    }`}
                                  >
                                    {m.active ? 'Active' : 'Suspended'}
                                  </button>
                                )}
                              </td>
                              <td className="py-3.5 text-right">
                                {!isRoot && (
                                  <button
                                    type="button"
                                    onClick={() => void handleRevokeStaff(m.id, m.email)}
                                    aria-label={`Revoke ${m.email}`}
                                    className="p-2 text-muted hover:text-terracotta cursor-pointer"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                    </div>
                  </WmSurface>

                  {/* Assign New Staff Role Form */}
                  <WmSurface className="xl:col-span-4 p-6">
                    <div className="flex items-center gap-2 text-forest mb-4">
                      <UserPlus className="w-5 h-5" aria-hidden="true" />
                      <h2 className="text-lg font-semibold text-ink">
                        Create Staff Login
                      </h2>
                    </div>

                    <form onSubmit={handleAssignStaff} className="space-y-3.5 text-sm">
                      <div>
                        <label htmlFor="st-email" className="block text-xs font-semibold mb-1">
                          Custom Staff Email *
                        </label>
                        <input
                          id="st-email"
                          type="email"
                          required
                          value={staffEmail}
                          onChange={(e) => setStaffEmail(e.target.value)}
                          placeholder="ashutosh@utkalmicrogreens.com"
                          className="w-full bg-paper border border-line rounded-lg px-3.5 py-2.5 focus:outline-none focus:border-forest"
                        />
                      </div>

                      <div>
                        <label htmlFor="st-name" className="block text-xs font-semibold mb-1">
                          Full Name
                        </label>
                        <input
                          id="st-name"
                          type="text"
                          value={staffName}
                          onChange={(e) => setStaffName(e.target.value)}
                          placeholder="e.g. Ashutosh"
                          className="w-full bg-paper border border-line rounded-lg px-3.5 py-2.5 focus:outline-none focus:border-forest"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label htmlFor="st-pass" className="block text-xs font-semibold">
                            Initial Password *
                          </label>
                          <button
                            type="button"
                            onClick={handleGenerateStaffPassword}
                            className="text-[11px] font-bold text-forest hover:underline inline-flex items-center gap-1 cursor-pointer"
                          >
                            <KeyRound className="w-3 h-3" aria-hidden="true" />
                            <span>Generate</span>
                          </button>
                        </div>
                        <input
                          id="st-pass"
                          type="text"
                          required
                          minLength={6}
                          value={staffPassword}
                          onChange={(e) => setStaffPassword(e.target.value)}
                          placeholder="Min 6 characters"
                          className="w-full bg-paper border border-line rounded-lg px-3.5 py-2.5 font-mono text-xs focus:outline-none focus:border-forest"
                        />
                      </div>

                      <div>
                        <label htmlFor="st-role" className="block text-xs font-semibold mb-1">
                          Assigned Role
                        </label>
                        <select
                          id="st-role"
                          value={staffRole}
                          onChange={(e) => setStaffRole(e.target.value as StaffRole)}
                          className="w-full h-10 bg-paper border border-line rounded-lg pl-3 pr-9 text-sm font-medium appearance-none focus:outline-none focus:border-forest"
                        >
                          <option value="editor">Catalog Editor (Products &amp; Images)</option>
                          <option value="fulfillment">Fulfillment / Farm Ops (Orders)</option>
                          <option value="manager">Store Manager (Full Ops)</option>
                          <option value="owner">Co-Owner (Full Admin)</option>
                        </select>
                        <p className="mt-1.5 text-[11px] text-muted leading-relaxed">
                          {ROLE_META[staffRole].description}
                        </p>
                      </div>

                      {teamError && (
                        <p className="text-xs font-semibold text-terracotta">{teamError}</p>
                      )}

                      {createdStaffCreds && (
                        <div className="rounded-xl bg-forest-soft/75 border border-forest/20 p-3.5 text-xs space-y-1.5">
                          <p className="font-bold text-forest">
                            Staff Login Ready — Share With Team Member:
                          </p>
                          <p className="font-mono text-ink break-all">
                            Email: {createdStaffCreds.email}
                          </p>
                          <p className="font-mono text-ink">
                            Password: {createdStaffCreds.password}
                          </p>
                          <p className="text-muted">Role: {createdStaffCreds.roleLabel}</p>
                          <button
                            type="button"
                            onClick={() => {
                              const text = `Utkal Greens Staff Login\nURL: ${window.location.origin}/login\nEmail: ${createdStaffCreds.email}\nPassword: ${createdStaffCreds.password}\nRole: ${createdStaffCreds.roleLabel}`;
                              navigator.clipboard?.writeText(text).catch(() => {});
                              setCopiedCreds(true);
                              window.setTimeout(() => setCopiedCreds(false), 1800);
                            }}
                            className="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-forest text-white font-bold text-[11px] cursor-pointer"
                          >
                            <Copy className="w-3 h-3" aria-hidden="true" />
                            <span>{copiedCreds ? 'Copied!' : 'Copy Credentials'}</span>
                          </button>
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={teamBusy}
                        className="w-full inline-flex items-center justify-center gap-2 bg-terracotta hover:bg-terracotta-hover disabled:opacity-60 text-white font-semibold py-2.5 rounded-lg transition-colors cursor-pointer"
                      >
                        {teamBusy ? (
                          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        ) : (
                          <UserCheck className="w-4 h-4" aria-hidden="true" />
                        )}
                        <span>{teamBusy ? 'Creating Account…' : 'Create Staff Login'}</span>
                      </button>
                    </form>
                  </WmSurface>
                </div>

                {/* Role Permission Matrix Reference */}
                <WmSurface className="p-5 sm:p-6">
                  <h3 className="text-base font-semibold text-ink mb-3">
                    Role Permission Matrix
                  </h3>

                  {/* Mobile Role Summary Cards */}
                  <div className="sm:hidden space-y-3">
                    {(['owner', 'manager', 'editor', 'fulfillment'] as const).map(
                      (roleKey) => {
                        const allowedList = PERMISSION_ROWS.filter((r) => r[roleKey]);
                        return (
                          <div
                            key={roleKey}
                            className="p-3.5 rounded-xl bg-paper border border-line"
                          >
                            <p className="text-sm font-semibold text-ink mb-2">
                              {ROLE_META[roleKey].label}
                            </p>
                            <ul className="space-y-1.5 text-xs text-muted">
                              {allowedList.map((perm) => (
                                <li
                                  key={perm.label}
                                  className="flex items-center gap-2 text-ink"
                                >
                                  <Check
                                    className="w-3.5 h-3.5 text-forest shrink-0"
                                    aria-hidden="true"
                                  />
                                  <span>{perm.label}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        );
                      }
                    )}
                  </div>

                  {/* Desktop Matrix Table */}
                  <div className="hidden sm:block overflow-x-auto">
                    <table className="w-full min-w-[540px] text-xs text-left border-collapse">
                      <thead>
                        <tr className="border-b border-line text-muted uppercase tracking-wider">
                          <th className="py-2.5 pr-4">Capability</th>
                          <th className="py-2.5 px-3 text-center">Owner</th>
                          <th className="py-2.5 px-3 text-center">Manager</th>
                          <th className="py-2.5 px-3 text-center">Catalog Editor</th>
                          <th className="py-2.5 px-3 text-center">Fulfillment</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {PERMISSION_ROWS.map((row) => (
                          <tr key={row.label}>
                            <td className="py-2.5 pr-4 font-medium text-ink">{row.label}</td>
                            {([row.owner, row.manager, row.editor, row.fulfillment] as const).map(
                              (allowed, idx) => (
                                <td key={idx} className="py-2.5 px-3 text-center">
                                  {allowed ? (
                                    <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-forest-soft text-forest">
                                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                    </span>
                                  ) : (
                                    <span className="text-muted/40">—</span>
                                  )}
                                </td>
                              )
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </WmSurface>
              </div>
            )}

            {/* TAB 5: WEBSITE CONTROLS, SEO, GA4 & COUPONS */}
            {tab === 'controls' && permissions.canManageSiteControls && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <WmSurface className="lg:col-span-7 p-6">
                    <div className="flex items-center gap-2 text-forest mb-4">
                      <Settings className="w-5 h-5" aria-hidden="true" />
                      <h2 className="text-lg font-semibold text-ink">
                        Storefront Copy, SEO &amp; GA4
                      </h2>
                    </div>

                    <div
                      role="status"
                      aria-live="polite"
                      className={`mb-4 rounded-lg border px-3.5 py-3 text-xs leading-relaxed ${
                        settingsSyncStatus === 'shared'
                          ? 'border-forest/20 bg-forest-soft text-forest'
                          : settingsSyncStatus === 'local'
                            ? 'border-amber-300 bg-amber-50 text-amber-900'
                            : 'border-line bg-paper text-muted'
                      }`}
                    >
                      {settingsSyncStatus === 'loading' && 'Loading shared storefront settings…'}
                      {settingsSyncStatus === 'shared' && 'These settings are shared with all visitors.'}
                      {settingsSyncStatus === 'local' &&
                        (settingsLoadError || 'Showing this browser’s saved settings. Save them to share across devices.')}
                      {settingsSyncStatus === 'unavailable' &&
                        'Supabase is not configured. Settings cannot be saved or shared.'}
                    </div>
                    {settingsSaveError && (
                      <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-xs text-red-800">
                        {settingsSaveError}
                      </p>
                    )}

                    <form onSubmit={handleSaveSiteSettings} className="space-y-4 text-sm">
                      <div>
                        <label htmlFor="sc-ann" className="block text-xs font-semibold mb-1.5">
                          Top Announcement Bar Text
                        </label>
                        <input
                          id="sc-ann"
                          type="text"
                          value={announcementDraft}
                          onChange={(e) => {
                            setSettingsDraftDirty(true);
                            setAnnouncementDraft(e.target.value);
                          }}
                          className="w-full bg-paper border border-line rounded-lg px-3.5 py-2.5 focus:outline-none focus:border-forest"
                        />
                      </div>

                      <div>
                        <label htmlFor="sc-head" className="block text-xs font-semibold mb-1.5">
                          Hero Headline
                        </label>
                        <input
                          id="sc-head"
                          type="text"
                          value={headlineDraft}
                          onChange={(e) => {
                            setSettingsDraftDirty(true);
                            setHeadlineDraft(e.target.value);
                          }}
                          className="w-full bg-paper border border-line rounded-lg px-3.5 py-2.5 focus:outline-none focus:border-forest"
                        />
                      </div>

                      <div>
                        <label htmlFor="sc-sub" className="block text-xs font-semibold mb-1.5">
                          Hero Description
                        </label>
                        <textarea
                          id="sc-sub"
                          rows={2}
                          value={subtextDraft}
                          onChange={(e) => {
                            setSettingsDraftDirty(true);
                            setSubtextDraft(e.target.value);
                          }}
                          className="w-full bg-paper border border-line rounded-lg px-3.5 py-2.5 focus:outline-none focus:border-forest"
                        />
                      </div>

                      <div className="pt-4 border-t border-line space-y-4">
                        <div className="flex items-center gap-2 text-forest">
                          <Globe className="w-4 h-4" aria-hidden="true" />
                          <h3 className="text-sm font-semibold text-ink">
                            SEO Meta &amp; Google Analytics 4
                          </h3>
                        </div>

                        <div>
                          <div className="flex justify-between mb-1">
                            <label htmlFor="sc-seotitle" className="text-xs font-semibold">
                              SEO Page Title
                            </label>
                            <span className="text-[11px] text-muted tabular-nums">
                              {seoTitleDraft.length} / 60 chars
                            </span>
                          </div>
                          <input
                            id="sc-seotitle"
                            type="text"
                            value={seoTitleDraft}
                            onChange={(e) => {
                              setSettingsDraftDirty(true);
                              setSeoTitleDraft(e.target.value);
                            }}
                            className="w-full bg-paper border border-line rounded-lg px-3.5 py-2.5 text-xs focus:outline-none focus:border-forest"
                          />
                        </div>

                        <div>
                          <div className="flex justify-between mb-1">
                            <label htmlFor="sc-seodesc" className="text-xs font-semibold">
                              SEO Meta Description
                            </label>
                            <span className="text-[11px] text-muted tabular-nums">
                              {seoDescDraft.length} / 160 chars
                            </span>
                          </div>
                          <textarea
                            id="sc-seodesc"
                            rows={2}
                            value={seoDescDraft}
                            onChange={(e) => {
                              setSettingsDraftDirty(true);
                              setSeoDescDraft(e.target.value);
                            }}
                            className="w-full bg-paper border border-line rounded-lg px-3.5 py-2.5 text-xs focus:outline-none focus:border-forest"
                          />
                        </div>

                        <div>
                          <label htmlFor="sc-ga4" className="block text-xs font-semibold mb-1.5">
                            GA4 Measurement ID (Google Analytics)
                          </label>
                          <input
                            id="sc-ga4"
                            type="text"
                            value={ga4Draft}
                            onChange={(e) => {
                              setSettingsDraftDirty(true);
                              setGa4Draft(e.target.value);
                            }}
                            placeholder="G-XXXXXXXXXX"
                            className="w-full bg-paper border border-line rounded-lg px-3.5 py-2.5 text-xs font-mono uppercase focus:outline-none focus:border-forest"
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={settingsSaving || settingsSyncStatus === 'loading' || settingsSyncStatus === 'unavailable'}
                        className="bg-terracotta hover:bg-terracotta-hover disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold px-5 py-2.5 rounded-lg transition-colors cursor-pointer"
                      >
                        {settingsSaving ? 'Saving shared settings…' : 'Save Shared Storefront Settings'}
                      </button>
                    </form>
                  </WmSurface>

                  {/* Promo Coupons Manager */}
                  <div className="lg:col-span-5 space-y-6">
                    <WmSurface className="p-6">
                      <div className="flex items-center gap-2 text-forest mb-3">
                        <Tag className="w-4 h-4" aria-hidden="true" />
                        <h2 className="text-lg font-semibold text-ink">
                          Promo Coupons ({coupons.length})
                        </h2>
                      </div>

                      <ul className="divide-y divide-line mb-4">
                        {coupons.map((c) => (
                          <li
                            key={c.code}
                            className="py-2.5 flex items-center justify-between gap-2 text-xs"
                          >
                            <div>
                              <span className="font-mono font-semibold text-ink">
                                {c.code}
                              </span>
                              <span className="ml-2 text-forest font-semibold">
                                -{c.discountPercent}%
                              </span>
                              <p className="text-muted text-[11px] mt-0.5 tabular-nums">
                                Min order {formatINR(c.minOrderINR)}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => void handleToggleCoupon(c.code, c.active)}
                                disabled={adminMutationBusy}
                                className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                                  c.active
                                    ? 'bg-forest-soft text-forest'
                                    : 'bg-stone text-muted'
                                }`}
                              >
                                {c.active ? 'Active' : 'Paused'}
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteCoupon(c.code)}
                                disabled={adminMutationBusy}
                                aria-label={`Delete coupon ${c.code}`}
                                className="p-1 text-muted hover:text-terracotta cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>

                      <form
                        onSubmit={handleCreateCoupon}
                        className="pt-4 border-t border-line space-y-2.5 text-xs"
                      >
                        <p className="font-semibold text-ink">Create New Coupon</p>
                        <div className="grid grid-cols-3 gap-2">
                          <input
                            type="text"
                            required
                            value={newCouponCode}
                            onChange={(e) => setNewCouponCode(e.target.value.toUpperCase())}
                            placeholder="CODE"
                            aria-label="Coupon code"
                            className="bg-paper border border-line rounded-lg px-2.5 py-2 font-mono uppercase"
                          />
                          <input
                            type="number"
                            min={5}
                            max={50}
                            value={newCouponPct}
                            onChange={(e) => setNewCouponPct(e.target.value)}
                            placeholder="% off"
                            aria-label="Discount percent"
                            className="bg-paper border border-line rounded-lg px-2.5 py-2 tabular-nums"
                          />
                          <input
                            type="number"
                            min={0}
                            value={newCouponMin}
                            onChange={(e) => setNewCouponMin(e.target.value)}
                            placeholder="Min ₹"
                            aria-label="Minimum order INR"
                            className="bg-paper border border-line rounded-lg px-2.5 py-2 tabular-nums"
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={adminMutationBusy}
                          className="w-full bg-forest hover:bg-forest-dark disabled:opacity-60 text-white font-semibold py-2 rounded-lg transition-colors cursor-pointer"
                        >
                          {adminMutationBusy ? 'Saving…' : 'Add Promo Coupon'}
                        </button>
                      </form>
                    </WmSurface>

                    <WmSurface className="p-6">
                      <h2 className="text-base font-semibold text-ink mb-2">
                        Restore Default Storefront Settings
                      </h2>
                      <p className="text-xs text-muted leading-relaxed mb-4">
                        Restore the shared hero copy, announcement, SEO, and GA4 settings for all visitors. Product and coupon data will not change.
                      </p>
                      <button
                        type="button"
                        onClick={() => void handleResetSiteSettings()}
                        disabled={settingsSaving || settingsSyncStatus === 'loading' || settingsSyncStatus === 'unavailable'}
                        className="inline-flex items-center gap-2 border border-line bg-paper hover:border-forest disabled:opacity-60 disabled:cursor-not-allowed text-ink text-xs font-semibold px-4 py-2.5 rounded-lg transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-4 h-4" aria-hidden="true" />
                        <span>Restore shared defaults</span>
                      </button>
                    </WmSurface>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 6: AUDIT LOG */}
            {tab === 'audit' && permissions.canViewAuditLog && (
              <WmSurface className="p-6">
                <div className="flex items-center gap-2 text-forest mb-1">
                  <Activity className="w-5 h-5" aria-hidden="true" />
                  <h2 className="text-lg font-semibold text-ink">
                    Staff Activity Audit Log
                  </h2>
                </div>
                <p className="text-xs text-muted mb-5">
                  Tracks every catalog update, order status change, and role assignment made
                  by staff members.
                </p>

                {auditLogs.length === 0 ? (
                  <p className="text-sm text-muted py-8 border-t border-line">
                    No staff activity recorded yet in this session. Edit a product, update an
                    order, or assign a role to see entries logged here automatically.
                  </p>
                ) : (
                  <ul className="divide-y divide-line border-t border-line">
                    {auditLogs.map((entry) => {
                      const actorRole =
                        entry.actorRole ??
                        staffMembers.find(
                          (member) =>
                            member.email.toLowerCase() ===
                            entry.actorEmail.toLowerCase()
                        )?.role ??
                        (entry.actorEmail.toLowerCase() ===
                        user?.email.toLowerCase()
                          ? user?.role
                          : null);
                      const actorLabel = isStaffRole(actorRole)
                        ? ROLE_META[actorRole].shortLabel
                        : actorRole === 'buyer'
                          ? 'Customer'
                          : 'Staff';
                      return (
                      <li
                        key={entry.id}
                        className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm"
                      >
                        <div>
                          <span className="font-semibold text-ink">{entry.action}</span>
                          <span className="text-muted"> — {entry.target}</span>
                          <p className="text-xs text-muted mt-0.5 font-mono">
                            {entry.actorEmail} ({actorLabel})
                          </p>
                        </div>
                        <span className="text-xs text-muted tabular-nums shrink-0">
                          {new Date(entry.createdAt).toLocaleString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </li>
                      );
                    })}
                  </ul>
                )}
              </WmSurface>
            )}

            {tab === 'reviews' && permissions.canManageSiteControls && (
              <AdminReviewsPanel onNotify={flashNotice} />
            )}
          </div>
        </div>
      </WmContainer>
      <OrderDetailDrawer
        order={selectedOrder}
        canViewPricing={permissions.canViewAnalytics}
        statusSaving={Boolean(orderStatusSaving)}
        allowedStatuses={
          selectedOrder
            ? getAllowedNextStatuses(
                selectedOrder.status,
                user?.role || 'buyer'
              )
            : []
        }
        onClose={() => setSelectedOrderId(null)}
        onStatusChange={handleOrderStatusChange}
      />
    </div>
  );
}
