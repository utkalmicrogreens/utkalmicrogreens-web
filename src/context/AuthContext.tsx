import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import type { Session } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export type StaffRole = 'owner' | 'manager' | 'editor' | 'fulfillment';
export type UserRole = 'buyer' | StaffRole;
export type AccountKind = 'personal' | 'business';

export interface AuthUser {
  id?: string;
  email: string;
  businessName: string;
  businessType: string;
  role: UserRole;
  accountKind?: AccountKind;
  needsOnboarding?: boolean;
  isDemo?: boolean;
}

export interface StaffMember {
  id?: string;
  email: string;
  fullName: string;
  role: StaffRole;
  active: boolean;
  assignedBy: string;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorEmail: string;
  /**
   * Known only for entries written in this session. Rows loaded from the
   * `audit_logs` table do not store a role, so callers resolve it from the
   * staff directory instead of assuming `owner`.
   */
  actorRole: UserRole | null;
  action: string;
  target: string;
  createdAt: string;
}

export interface RolePermissions {
  canViewAnalytics: boolean;
  canEditProductContent: boolean;
  canEditPricingAndStock: boolean;
  canCreateOrDeleteProducts: boolean;
  canViewAndUpdateOrders: boolean;
  canViewHarvestPickList: boolean;
  canManageSiteControls: boolean;
  canManageTeamRoles: boolean;
  canViewAuditLog: boolean;
}

export const ROLE_META: Record<
  StaffRole,
  { label: string; shortLabel: string; description: string }
> = {
  owner: {
    label: 'Owner (Super Admin)',
    shortLabel: 'Owner',
    description:
      'Full access to revenue, catalog, orders, SEO/controls, audit logs, and assigning staff roles.',
  },
  manager: {
    label: 'Store Manager',
    shortLabel: 'Manager',
    description:
      'Manages products, pricing, orders, analytics, and storefront copy. Cannot manage staff roles.',
  },
  editor: {
    label: 'Catalog Editor',
    shortLabel: 'Editor',
    description:
      'Edits product descriptions, flavour notes, nutrients, and images only. No revenue, orders, or deletes.',
  },
  fulfillment: {
    label: 'Fulfillment / Farm Ops',
    shortLabel: 'Fulfillment',
    description:
      'Views incoming orders, 5:00 AM harvest pick-list, and updates dispatch statuses only.',
  },
};

export function isStaffRole(role?: UserRole | null): role is StaffRole {
  return (
    role === 'owner' ||
    role === 'manager' ||
    role === 'editor' ||
    role === 'fulfillment'
  );
}

export function getRolePermissions(role?: UserRole | null): RolePermissions {
  switch (role) {
    case 'owner':
      return {
        canViewAnalytics: true,
        canEditProductContent: true,
        canEditPricingAndStock: true,
        canCreateOrDeleteProducts: true,
        canViewAndUpdateOrders: true,
        canViewHarvestPickList: true,
        canManageSiteControls: true,
        canManageTeamRoles: true,
        canViewAuditLog: true,
      };
    case 'manager':
      return {
        canViewAnalytics: true,
        canEditProductContent: true,
        canEditPricingAndStock: true,
        canCreateOrDeleteProducts: true,
        canViewAndUpdateOrders: true,
        canViewHarvestPickList: true,
        canManageSiteControls: true,
        canManageTeamRoles: false,
        canViewAuditLog: true,
      };
    case 'editor':
      return {
        canViewAnalytics: false,
        canEditProductContent: true,
        canEditPricingAndStock: false,
        canCreateOrDeleteProducts: false,
        canViewAndUpdateOrders: false,
        canViewHarvestPickList: false,
        canManageSiteControls: false,
        canManageTeamRoles: false,
        canViewAuditLog: false,
      };
    case 'fulfillment':
      return {
        canViewAnalytics: false,
        canEditProductContent: false,
        canEditPricingAndStock: false,
        canCreateOrDeleteProducts: false,
        canViewAndUpdateOrders: true,
        canViewHarvestPickList: true,
        canManageSiteControls: false,
        canManageTeamRoles: false,
        canViewAuditLog: false,
      };
    default:
      return {
        canViewAnalytics: false,
        canEditProductContent: false,
        canEditPricingAndStock: false,
        canCreateOrDeleteProducts: false,
        canViewAndUpdateOrders: false,
        canViewHarvestPickList: false,
        canManageSiteControls: false,
        canManageTeamRoles: false,
        canViewAuditLog: false,
      };
  }
}

export const ROOT_OWNER_EMAIL = 'soumyajeetchakra@gmail.com';

const DEFAULT_STAFF: StaffMember[] = [
  {
    email: ROOT_OWNER_EMAIL,
    fullName: 'Utkal Greens Owner',
    role: 'owner',
    active: true,
    assignedBy: 'system',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    email: 'admin@utkalgreens.in',
    fullName: 'Utkal Greens Admin',
    role: 'owner',
    active: true,
    assignedBy: ROOT_OWNER_EMAIL,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    email: 'manager@utkalgreens.in',
    fullName: 'Store Operations Manager',
    role: 'manager',
    active: true,
    assignedBy: ROOT_OWNER_EMAIL,
    createdAt: '2026-01-02T00:00:00.000Z',
  },
  {
    email: 'editor@utkalgreens.in',
    fullName: 'Priya (Catalog Editor)',
    role: 'editor',
    active: true,
    assignedBy: ROOT_OWNER_EMAIL,
    createdAt: '2026-01-03T00:00:00.000Z',
  },
  {
    email: 'ops@utkalgreens.in',
    fullName: 'Bhubaneswar Farm Ops',
    role: 'fulfillment',
    active: true,
    assignedBy: ROOT_OWNER_EMAIL,
    createdAt: '2026-01-04T00:00:00.000Z',
  },
];

export interface ProfilePatch {
  fullName?: string;
  businessName?: string;
  businessType?: string;
  accountKind?: AccountKind;
}

export interface AsyncAuthResult {
  ok: boolean;
  error?: string;
  role?: UserRole;
  needsOnboarding?: boolean;
  needsEmailConfirmation?: boolean;
}

interface AuthContextValue {
  user: AuthUser | null;
  authLoading: boolean;
  isSupabaseLive: boolean;
  permissions: RolePermissions;
  staffMembers: StaffMember[];
  auditLogs: AuditLogEntry[];
  // Live Supabase Auth methods
  sendEmailOtp: (
    email: string,
    profileMeta?: ProfilePatch
  ) => Promise<AsyncAuthResult>;
  verifyEmailOtp: (
    email: string,
    token: string,
    profilePatch?: ProfilePatch
  ) => Promise<AsyncAuthResult>;
  signInWithPassword: (
    email: string,
    password: string,
    staffPortal?: boolean
  ) => Promise<AsyncAuthResult>;
  signUpWithPassword: (params: {
    email: string;
    password: string;
    fullName?: string;
    businessName?: string;
    businessType?: string;
    accountKind: AccountKind;
  }) => Promise<AsyncAuthResult>;
  completeProfileSetup: (params: {
    accountKind: AccountKind;
    fullName?: string;
    businessName?: string;
    businessType?: string;
  }) => Promise<AsyncAuthResult>;
  // Local/demo fallbacks preserved for instant testing
  login: (
    email: string,
    password: string,
    businessName?: string,
    businessType?: string,
    staffPortal?: boolean,
    accountKind?: AccountKind
  ) => { ok: boolean; error?: string; role?: UserRole };
  loginSoloDemo: () => void;
  loginDemo: () => void;
  loginAdminDemo: () => void;
  loginStaffDemo: (role: StaffRole) => void;
  logout: () => void;
  assignStaffRole: (
    memberId: string | undefined,
    email: string,
    fullName: string,
    role: StaffRole
  ) => Promise<{ ok: boolean; error?: string; warning?: string }>;
  createStaffAccount: (params: {
    email: string;
    fullName: string;
    password: string;
    role: StaffRole;
  }) => Promise<{ ok: boolean; error?: string; warning?: string; provisionedLive?: boolean }>;
  removeStaffMember: (memberId: string | undefined, email: string) => Promise<{ ok: boolean; error?: string; warning?: string }>;
  logAudit: (action: string, target: string) => Promise<{ ok: boolean; error?: string }>;
}

const AUTH_STORAGE_KEY = 'utkal-greens-auth-v2';
const STAFF_STORAGE_KEY = 'utkal-greens-staff-v1';
const AUDIT_STORAGE_KEY = 'utkal-greens-audit-v1';
const CUSTOMERS_STORAGE_KEY = 'utkal-greens-customers-v1';

async function getEdgeFunctionErrorMessage(error: unknown): Promise<string | undefined> {
  if (!error || typeof error !== 'object') return undefined;
  const functionError = error as { message?: unknown; context?: unknown };
  if (functionError.context instanceof Response) {
    try {
      const body = (await functionError.context.clone().json()) as {
        error?: unknown;
      };
      if (typeof body.error === 'string' && body.error.trim()) {
        return body.error;
      }
    } catch {
      // Use the SDK message when the response has no JSON error body.
    }
  }
  return typeof functionError.message === 'string'
    ? functionError.message
    : undefined;
}

interface CustomerRecord {
  email: string;
  businessName: string;
  businessType: string;
  accountKind: AccountKind;
}

interface ProfileRow {
  id: string;
  email: string;
  full_name: string | null;
  account_kind: AccountKind | null;
  role: string | null;
  business_name: string | null;
  business_type: string | null;
}

function mapDbRole(dbRole?: string | null): UserRole {
  if (
    dbRole === 'owner' ||
    dbRole === 'manager' ||
    dbRole === 'editor' ||
    dbRole === 'fulfillment'
  ) {
    return dbRole;
  }
  return 'buyer';
}

function deriveNameFromEmail(email: string): string {
  return email
    .split('@')[0]
    .replace(/[._-]/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authLoading, setAuthLoading] = useState<boolean>(isSupabaseConfigured);

  const [staffMembers, setStaffMembers] = useState<StaffMember[]>(() => {
    try {
      const raw = localStorage.getItem(STAFF_STORAGE_KEY);
      if (!raw) return DEFAULT_STAFF;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_STAFF;
    } catch {
      return DEFAULT_STAFF;
    }
  });

  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() => {
    try {
      const raw = localStorage.getItem(AUDIT_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [customers, setCustomers] = useState<CustomerRecord[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOMERS_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [user, setUser] = useState<AuthUser | null>(() => {
    try {
      const raw = localStorage.getItem(AUTH_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as AuthUser) : null;
    } catch {
      return null;
    }
  });

  const hydrateFromSupabaseSession = useCallback(
    async (session: Session | null): Promise<AuthUser | null> => {
      if (!supabase || !session?.user) {
        return null;
      }

      const authUser = session.user;
      const email = (authUser.email || '').toLowerCase();

      const { data: profile } = await supabase
        .from('profiles')
        .select('id, email, full_name, account_kind, role, business_name, business_type')
        .eq('id', authUser.id)
        .maybeSingle<ProfileRow>();

      const role = mapDbRole(profile?.role);
      const dbKind = profile?.account_kind;
      const needsOnboarding = !isStaffRole(role) && !dbKind;
      const accountKind: AccountKind =
        dbKind === 'business'
          ? 'business'
          : (authUser.user_metadata?.account_kind as AccountKind) === 'business'
            ? 'business'
            : 'personal';

      const displayName =
        (accountKind === 'business'
          ? profile?.business_name || profile?.full_name
          : profile?.full_name) ||
        (authUser.user_metadata?.business_name as string | undefined) ||
        (authUser.user_metadata?.full_name as string | undefined) ||
        deriveNameFromEmail(email);

      const resolvedType = isStaffRole(role)
        ? ROLE_META[role].label
        : accountKind === 'business'
          ? profile?.business_type ||
            (authUser.user_metadata?.business_type as string | undefined) ||
            'Gym / Fitness Studio'
          : 'Personal / Home';

      const hydrated: AuthUser = {
        id: authUser.id,
        email,
        businessName: displayName,
        businessType: resolvedType,
        role,
        accountKind,
        needsOnboarding,
        isDemo: false,
      };
      setUser(hydrated);
      return hydrated;
    },
    []
  );

  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        if (!mounted) return;
        if (data.session) {
          await hydrateFromSupabaseSession(data.session);
        } else {
          // A cached/demo user must not remain authorized when Supabase has no session.
          setUser(null);
        }
      })
      .finally(() => {
        if (mounted) setAuthLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (!mounted) return;
        if (event === 'SIGNED_OUT') {
          setUser(null);
          return;
        }
        if (session) {
          await hydrateFromSupabaseSession(session);
        }
      }
    );

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [hydrateFromSupabaseSession]);

  useEffect(() => {
    try {
      if (user) {
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
      } else {
        localStorage.removeItem(AUTH_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, [user]);

  useEffect(() => {
    try {
      localStorage.setItem(STAFF_STORAGE_KEY, JSON.stringify(staffMembers));
    } catch {
      // Ignore storage errors
    }
  }, [staffMembers]);

  useEffect(() => {
    try {
      localStorage.setItem(AUDIT_STORAGE_KEY, JSON.stringify(auditLogs));
    } catch {
      // Ignore storage errors
    }
  }, [auditLogs]);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOMERS_STORAGE_KEY, JSON.stringify(customers));
    } catch {
      // Ignore storage errors
    }
  }, [customers]);

  const permissions = getRolePermissions(user?.role);

  // Hydrate live Postgres audit_logs & staff profiles when a real Supabase staff member signs in
  useEffect(() => {
    if (!supabase || !user?.id || !isStaffRole(user.role)) return;
    const db = supabase;
    let active = true;
    const refreshStaff = async () => {
      // Every staff role needs the directory to label audit-log actors
      // correctly; the Team Roles UI itself stays owner-only.
      const { data, error } = await db.from('profiles').select('id, email, full_name, role, created_at')
        .in('role', ['owner', 'manager', 'editor', 'fulfillment']).order('created_at', { ascending: true });
      if (!active || error || !Array.isArray(data)) return;
      setStaffMembers(data.filter((row) => isStaffRole(mapDbRole(row.role))).map((row) => ({
        id: String(row.id),
        email: String(row.email || '').toLowerCase(),
        fullName: String(row.full_name || '').trim() || deriveNameFromEmail(String(row.email || 'staff@utkalgreens.in')),
        role: mapDbRole(row.role) as StaffRole, active: true, assignedBy: 'supabase-db',
        createdAt: String(row.created_at || new Date().toISOString()),
      })));
    };

    if (permissions.canViewAuditLog) {
      db
        .from('audit_logs')
        .select('id, actor_email, action, target, created_at')
        .order('created_at', { ascending: false })
        .limit(100)
        .then(({ data, error }) => {
          if (!active || error || !Array.isArray(data) || data.length === 0) return;
          setAuditLogs(
            data.map((row) => ({
              id: String(row.id),
              actorEmail: String(row.actor_email || ''),
              actorRole: null,
              action: String(row.action || ''),
              target: String(row.target || ''),
              createdAt: String(row.created_at || new Date().toISOString()),
            }))
          );
        });
    }

    void refreshStaff();
    if (permissions.canManageTeamRoles) window.addEventListener('focus', refreshStaff);

    const channel = db.channel(`staff-admin-live-${user.id}`);
    if (permissions.canViewAuditLog) {
      channel.on('postgres_changes', { event: '*', schema: 'public', table: 'audit_logs' }, () => {
        void db.from('audit_logs').select('id, actor_email, action, target, created_at')
          .order('created_at', { ascending: false }).limit(100)
          .then(({ data, error }) => {
            if (!active || error || !Array.isArray(data)) return;
            setAuditLogs(data.map((row) => ({
              id: String(row.id), actorEmail: String(row.actor_email || ''), actorRole: null,
              action: String(row.action || ''), target: String(row.target || ''),
              createdAt: String(row.created_at || new Date().toISOString()),
            })));
            void refreshStaff();
          });
      });
    }
    void channel.subscribe();

    return () => {
      active = false;
      if (permissions.canManageTeamRoles) window.removeEventListener('focus', refreshStaff);
      void db.removeChannel(channel);
    };
  }, [user?.id, user?.role, permissions.canViewAuditLog, permissions.canManageTeamRoles]);

  const logAudit = useCallback(
    async (action: string, target: string): Promise<{ ok: boolean; error?: string }> => {
      if (!supabase || !user?.id || !isStaffRole(user.role) || user.isDemo) {
        return { ok: false, error: 'A live staff session is required to write audit history.' };
      }
      try {
        const { error } = await supabase.from('audit_logs').insert({
          actor_id: user.id,
          actor_email: user.email,
          action,
          target,
        });
        if (error) return { ok: false, error: error.message };
      } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : 'Audit history could not be saved.' };
      }
      const entry: AuditLogEntry = {
        id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        actorEmail: user.email,
        actorRole: user.role,
        action,
        target,
        createdAt: new Date().toISOString(),
      };
      setAuditLogs((prev) => [entry, ...prev].slice(0, 100));
      return { ok: true };
    },
    [user]
  );

  // 1. Send 6-Digit Passwordless Email OTP
  const sendEmailOtp = async (
    email: string,
    profileMeta?: ProfilePatch
  ): Promise<AsyncAuthResult> => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      return { ok: false, error: 'Please enter a valid email address.' };
    }
    if (!supabase) {
      return {
        ok: false,
        error: 'Supabase is not configured. Check .env.local.',
      };
    }

    const { error } = await supabase.auth.signInWithOtp({
      email: cleanEmail,
      options: {
        shouldCreateUser: true,
        ...(profileMeta
          ? {
              data: {
                full_name: profileMeta.fullName || profileMeta.businessName || '',
                account_kind: profileMeta.accountKind || '',
                business_name: profileMeta.businessName || '',
                business_type: profileMeta.businessType || '',
              },
            }
          : {}),
      },
    });

    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true };
  };

  // 2. Verify 6-Digit Email OTP & Sync Profile
  const verifyEmailOtp = async (
    email: string,
    token: string,
    profilePatch?: ProfilePatch
  ): Promise<AsyncAuthResult> => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanToken = token.trim();
    if (cleanToken.length < 6) {
      return { ok: false, error: 'Enter the verification code from your email.' };
    }
    if (!supabase) {
      return { ok: false, error: 'Supabase is not configured.' };
    }

    const { data, error } = await supabase.auth.verifyOtp({
      email: cleanEmail,
      token: cleanToken,
      type: 'email',
    });

    if (error || !data.session) {
      return {
        ok: false,
        error: error?.message || 'Invalid or expired code. Please try again.',
      };
    }

    if (profilePatch && data.user) {
      const updatePayload: Record<string, string> = {};
      if (profilePatch.fullName?.trim()) {
        updatePayload.full_name = profilePatch.fullName.trim();
      }
      if (profilePatch.accountKind) {
        updatePayload.account_kind = profilePatch.accountKind;
      }
      if (profilePatch.businessName?.trim()) {
        updatePayload.business_name = profilePatch.businessName.trim();
      }
      if (profilePatch.businessType?.trim()) {
        updatePayload.business_type = profilePatch.businessType.trim();
      }
      if (Object.keys(updatePayload).length > 0) {
        await supabase
          .from('profiles')
          .update(updatePayload)
          .eq('id', data.user.id);
      }
    }

    const hydrated = await hydrateFromSupabaseSession(data.session);
    return {
      ok: true,
      role: hydrated?.role || 'buyer',
      needsOnboarding: hydrated?.needsOnboarding,
    };
  };

  // 3. Sign In with Email + Password (Live Supabase Auth)
  const signInWithPassword = async (
    email: string,
    password: string,
    staffPortal = false
  ): Promise<AsyncAuthResult> => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      return { ok: false, error: 'Enter a valid email address.' };
    }
    if (password.length < 6) {
      return { ok: false, error: 'Password must be at least 6 characters.' };
    }
    if (!supabase) {
      return { ok: false, error: 'Supabase is not configured.' };
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (error || !data.session) {
      return {
        ok: false,
        error: error?.message || 'Invalid email or password.',
      };
    }

    const hydrated = await hydrateFromSupabaseSession(data.session);
    if (staffPortal && !isStaffRole(hydrated?.role)) {
      await supabase.auth.signOut();
      setUser(null);
      return {
        ok: false,
        error:
          'This account does not have an assigned staff role. Ask the Owner to promote it in Supabase.',
      };
    }

    return {
      ok: true,
      role: hydrated?.role || 'buyer',
      needsOnboarding: hydrated?.needsOnboarding,
    };
  };

  // 5. Complete 1-Time Profile Setup (Step 3 for Brand-New Users Only)
  const completeProfileSetup = async (params: {
    accountKind: AccountKind;
    fullName?: string;
    businessName?: string;
    businessType?: string;
  }): Promise<AsyncAuthResult> => {
    if (!supabase || !user?.id) {
      return { ok: false, error: 'Please sign in first.' };
    }
    const isBulk = params.accountKind === 'business';
    const displayName = isBulk
      ? params.businessName?.trim() || ''
      : params.fullName?.trim() || '';

    if (!displayName) {
      return {
        ok: false,
        error: isBulk
          ? 'Please enter your gym, café, or kitchen name.'
          : 'Please enter your name.',
      };
    }

    const resolvedType = isBulk
      ? params.businessType?.trim() || 'Gym / Fitness Studio'
      : 'Personal / Home';

    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: displayName,
        account_kind: params.accountKind,
        business_name: isBulk ? displayName : '',
        business_type: resolvedType,
      })
      .eq('id', user.id);

    if (error) {
      return { ok: false, error: error.message };
    }

    setUser((prev) =>
      prev
        ? {
            ...prev,
            businessName: displayName,
            businessType: resolvedType,
            accountKind: params.accountKind,
            needsOnboarding: false,
          }
        : prev
    );
    return { ok: true, role: user.role, needsOnboarding: false };
  };

  // 4. Sign Up with Email + Password + 1-Time Solo/Bulk Choice
  const signUpWithPassword = async (params: {
    email: string;
    password: string;
    fullName?: string;
    businessName?: string;
    businessType?: string;
    accountKind: AccountKind;
  }): Promise<AsyncAuthResult> => {
    const cleanEmail = params.email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      return { ok: false, error: 'Enter a valid email address.' };
    }
    if (params.password.length < 6) {
      return { ok: false, error: 'Password must be at least 6 characters.' };
    }
    if (!supabase) {
      return { ok: false, error: 'Supabase is not configured.' };
    }

    const displayName =
      params.accountKind === 'business'
        ? params.businessName?.trim() || ''
        : params.fullName?.trim() || '';

    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password: params.password,
      options: {
        data: {
          full_name: displayName,
          account_kind: params.accountKind,
          business_name: params.businessName?.trim() || '',
          business_type:
            params.accountKind === 'business'
              ? params.businessType?.trim() || 'Gym / Fitness Studio'
              : 'Personal / Home',
        },
      },
    });

    if (error) {
      return { ok: false, error: error.message };
    }

    if (data.session && data.user) {
      await supabase
        .from('profiles')
        .update({
          full_name: displayName,
          account_kind: params.accountKind,
          business_name: params.businessName?.trim() || '',
          business_type:
            params.accountKind === 'business'
              ? params.businessType?.trim() || 'Gym / Fitness Studio'
              : 'Personal / Home',
        })
        .eq('id', data.user.id);

      const hydrated = await hydrateFromSupabaseSession(data.session);
      return { ok: true, role: hydrated?.role || 'buyer' };
    }

    // Email confirmation enabled in Supabase project settings
    return { ok: true, needsEmailConfirmation: true };
  };

  // Legacy/local fallback login (kept for backwards compatibility)
  const login = (
    email: string,
    password: string,
    businessName?: string,
    businessType?: string,
    staffPortal?: boolean,
    accountKind: AccountKind = 'personal'
  ): { ok: boolean; error?: string; role?: UserRole } => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      return { ok: false, error: 'Enter a valid email address.' };
    }
    if (password.trim().length < 4) {
      return { ok: false, error: 'Password must be at least 4 characters.' };
    }

    const matchedStaff = staffMembers.find(
      (m) => m.email.toLowerCase() === cleanEmail
    );

    if (staffPortal) {
      if (!matchedStaff) {
        return {
          ok: false,
          error:
            'This email is not assigned a staff role. Ask the Owner to add it in Team & Roles.',
        };
      }
      if (!matchedStaff.active) {
        return {
          ok: false,
          error: 'This staff account is currently suspended by the Owner.',
        };
      }
      setUser({
        email: matchedStaff.email,
        businessName: matchedStaff.fullName,
        businessType: ROLE_META[matchedStaff.role].label,
        role: matchedStaff.role,
        isDemo: true,
      });
      return { ok: true, role: matchedStaff.role };
    }

    if (matchedStaff && matchedStaff.active) {
      setUser({
        email: matchedStaff.email,
        businessName: matchedStaff.fullName,
        businessType: ROLE_META[matchedStaff.role].label,
        role: matchedStaff.role,
        isDemo: true,
      });
      return { ok: true, role: matchedStaff.role };
    }

    const existingCustomer = customers.find(
      (c) => c.email.toLowerCase() === cleanEmail
    );

    const isExplicitSignup = Boolean(businessName?.trim());
    const resolvedKind: AccountKind = isExplicitSignup
      ? accountKind
      : existingCustomer?.accountKind || accountKind;

    const derivedName =
      businessName?.trim() ||
      existingCustomer?.businessName ||
      deriveNameFromEmail(cleanEmail);

    const resolvedType =
      resolvedKind === 'business'
        ? (isExplicitSignup ? businessType?.trim() : existingCustomer?.businessType) ||
          'Gym / Fitness Studio'
        : 'Personal / Home';

    const customerProfile: CustomerRecord = {
      email: cleanEmail,
      businessName: derivedName,
      businessType: resolvedType,
      accountKind: resolvedKind,
    };

    setCustomers((prev) => {
      const rest = prev.filter((c) => c.email.toLowerCase() !== cleanEmail);
      return [customerProfile, ...rest];
    });

    setUser({
      email: cleanEmail,
      businessName: derivedName,
      businessType: resolvedType,
      role: 'buyer',
      accountKind: resolvedKind,
      isDemo: true,
    });
    return { ok: true, role: 'buyer' };
  };

  const loginSoloDemo = () => {
    setUser({
      email: 'rohit.home@gmail.com',
      businessName: 'Rohit Panda',
      businessType: 'Personal / Home',
      role: 'buyer',
      accountKind: 'personal',
      isDemo: true,
    });
  };

  const loginDemo = () => {
    setUser({
      email: 'demo@utkalgreens.in',
      businessName: 'Kalinga Barbell & Café',
      businessType: 'Gym & Smoothie Bar',
      role: 'buyer',
      accountKind: 'business',
      isDemo: true,
    });
  };

  const loginStaffDemo = (role: StaffRole) => {
    const match =
      staffMembers.find((m) => m.role === role && m.active) ||
      DEFAULT_STAFF.find((m) => m.role === role)!;
    setUser({
      email: match.email,
      businessName: match.fullName,
      businessType: ROLE_META[match.role].label,
      role: match.role,
      isDemo: true,
    });
  };

  const loginAdminDemo = () => loginStaffDemo('owner');

  const logout = () => {
    if (supabase) {
      void supabase.auth.signOut();
    }
    setUser(null);
  };

  const assignStaffRole = async (
    memberId: string | undefined,
    email: string,
    fullName: string,
    role: StaffRole
  ): Promise<{ ok: boolean; error?: string; warning?: string }> => {
    if (!permissions.canManageTeamRoles) {
      return { ok: false, error: 'Only the Owner can assign staff roles.' };
    }
    if (!memberId) return { ok: false, error: "Refresh the team directory before changing access." };
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      return { ok: false, error: 'Enter a valid staff email address.' };
    }
    if (cleanEmail === ROOT_OWNER_EMAIL && role !== 'owner') {
      return { ok: false, error: 'Root owner role cannot be downgraded.' };
    }

    if (!supabase || !user?.id || user.isDemo) {
      return { ok: false, error: 'A live Supabase owner session is required to change staff roles.' };
    }

    const cleanName = fullName.trim() || deriveNameFromEmail(cleanEmail);

    const { data, error } = await supabase
      .from('profiles')
      .update({ role, full_name: cleanName })
      .eq('id', memberId)
      .select('id')
      .maybeSingle();
    if (error || !data) {
      return { ok: false, error: error?.message || 'No matching profile was updated. Confirm the staff account exists.' };
    }

    setStaffMembers((prev) => {
      const exists = prev.some((m) => m.id === memberId);
      if (exists) {
        return prev.map((m) =>
          m.id === memberId
            ? { ...m, fullName: cleanName, role, active: true }
            : m
        );
      }
      return [
        ...prev,
        {
          id: memberId, email: cleanEmail,
          fullName: cleanName,
          role,
          active: true,
          assignedBy: user?.email || ROOT_OWNER_EMAIL,
          createdAt: new Date().toISOString(),
        },
      ];
    });

    const audit = await logAudit(`Assigned ${ROLE_META[role].shortLabel} role`, cleanEmail);
    return { ok: true, warning: audit.ok ? undefined : audit.error };
  };

  const createStaffAccount = async (params: {
    email: string;
    fullName: string;
    password: string;
    role: StaffRole;
  }): Promise<{ ok: boolean; error?: string; warning?: string; provisionedLive?: boolean }> => {
    if (!permissions.canManageTeamRoles) {
      return { ok: false, error: 'Only the Owner can create staff accounts.' };
    }
    const cleanEmail = params.email.trim().toLowerCase();
    const cleanPassword = params.password.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      return { ok: false, error: 'Enter a valid staff email address.' };
    }
    if (cleanPassword.length < 6) {
      return {
        ok: false,
        error: 'Initial password must be at least 6 characters.',
      };
    }

    if (supabase && user?.id && user.role === 'owner') {
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getUser();
      if (sessionError || !sessionData.user) {
        return {
          ok: false,
          error: 'Your Supabase session has expired. Sign in again and retry.',
        };
      }
      if (sessionData.user.id !== user.id) {
        return {
          ok: false,
          error:
            'The admin page and Supabase session belong to different accounts. Sign out, sign back in, and retry.',
        };
      }

      const { data, error } = await supabase.functions.invoke(
        'admin-create-staff',
        {
          body: {
            email: cleanEmail,
            fullName: params.fullName.trim(),
            password: cleanPassword,
            role: params.role,
          },
        }
      );

      if (error || !data?.ok) {
        const functionErrorMessage = await getEdgeFunctionErrorMessage(error);
        return {
          ok: false,
          error:
            data?.error ||
            functionErrorMessage ||
            'Staff creation could not be completed. Please try again.',
        };
      }

      const createdAt = new Date().toISOString();
      setStaffMembers((prev) => [
        ...prev.filter((member) => member.email.toLowerCase() !== cleanEmail),
        { id: data.userId, email: cleanEmail, fullName: params.fullName.trim() || deriveNameFromEmail(cleanEmail), role: params.role, active: true, assignedBy: user.email, createdAt },
      ]);
      const audit = await logAudit(`Created ${ROLE_META[params.role].shortLabel} staff account`, cleanEmail);
      return { ok: true, warning: audit.ok ? undefined : audit.error, provisionedLive: true };
    }

    return { ok: false, error: 'Staff accounts must be created through a live Supabase owner session.' };
  };

  const removeStaffMember = async (memberId: string | undefined, email: string): Promise<{ ok: boolean; error?: string; warning?: string }> => {
    if (!permissions.canManageTeamRoles) return { ok: false, error: 'Only the Owner can revoke staff access.' };
    if (!memberId) return { ok: false, error: "Refresh the team directory before changing access." };
    const clean = email.toLowerCase();
    if (clean === ROOT_OWNER_EMAIL) return { ok: false, error: 'Root owner access cannot be revoked here.' };
    if (!supabase || !user?.id || user.isDemo) return { ok: false, error: 'A live Supabase owner session is required to revoke staff access.' };
    const { data, error } = await supabase.from('profiles').update({ role: 'customer' }).eq('id', memberId).in('role', ['owner', 'manager', 'editor', 'fulfillment']).select('id').maybeSingle();
    if (error || !data) return { ok: false, error: error?.message || 'No staff profile was changed. Refresh and retry.' };
    setStaffMembers((prev) =>
      prev.filter((m) => m.id !== memberId)
    );
    const audit = await logAudit('Revoked staff access', clean);
    return { ok: true, warning: audit.ok ? undefined : audit.error };
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading,
        isSupabaseLive: isSupabaseConfigured,
        permissions,
        staffMembers,
        auditLogs,
        sendEmailOtp,
        verifyEmailOtp,
        signInWithPassword,
        signUpWithPassword,
        completeProfileSetup,
        login,
        loginSoloDemo,
        loginDemo,
        loginAdminDemo,
        loginStaffDemo,
        logout,
        assignStaffRole,
        createStaffAccount,
        removeStaffMember,
        logAudit,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
