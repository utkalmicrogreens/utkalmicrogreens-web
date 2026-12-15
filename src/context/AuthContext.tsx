import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import type { Session } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { isPostHogConfigured, posthog } from '../lib/posthog';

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
  actorRole: UserRole;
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
    email: string,
    fullName: string,
    role: StaffRole
  ) => { ok: boolean; error?: string };
  createStaffAccount: (params: {
    email: string;
    fullName: string;
    password: string;
    role: StaffRole;
  }) => Promise<{ ok: boolean; error?: string; provisionedLive?: boolean }>;
  toggleStaffActive: (email: string) => void;
  removeStaffMember: (email: string) => void;
  logAudit: (action: string, target: string) => void;
}

const AUTH_STORAGE_KEY = 'utkal-greens-auth-v2';
const STAFF_STORAGE_KEY = 'utkal-greens-staff-v1';
const AUDIT_STORAGE_KEY = 'utkal-greens-audit-v1';
const CUSTOMERS_STORAGE_KEY = 'utkal-greens-customers-v1';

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
          // Keep demo user only if explicitly flagged as demo; otherwise clear stale session
          setUser((prev) => (prev?.isDemo ? prev : null));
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

  // PostHog identity: the Supabase auth user id is the stable distinct id.
  // Email and names are PII, so they go on the person as properties only.
  // Demo/local users have no id and stay anonymous.
  const identifiedIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (!isPostHogConfigured) return;
    const id = user?.id;
    if (id) {
      if (identifiedIdRef.current === id) return;
      if (identifiedIdRef.current) {
        // Switching directly between accounts
        posthog.reset();
      }
      posthog.identify(id, {
        email: user.email,
        name: user.businessName,
        role: user.role,
        account_kind: user.accountKind,
        business_type: user.businessType,
      });
      identifiedIdRef.current = id;
    } else if (identifiedIdRef.current) {
      // Transition out of an identified session
      posthog.reset();
      identifiedIdRef.current = null;
    }
  }, [user]);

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
    let active = true;

    if (permissions.canViewAuditLog) {
      supabase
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
              actorRole: 'owner' as UserRole,
              action: String(row.action || ''),
              target: String(row.target || ''),
              createdAt: String(row.created_at || new Date().toISOString()),
            }))
          );
        });
    }

    if (permissions.canManageTeamRoles) {
      supabase
        .from('profiles')
        .select('email, full_name, role, created_at')
        .in('role', ['owner', 'manager', 'editor', 'fulfillment'])
        .order('created_at', { ascending: true })
        .then(({ data, error }) => {
          if (!active || error || !Array.isArray(data) || data.length === 0) return;
          const dbStaff: StaffMember[] = data
            .filter((row) => isStaffRole(mapDbRole(row.role)))
            .map((row) => ({
              email: String(row.email || '').toLowerCase(),
              fullName:
                String(row.full_name || '').trim() ||
                deriveNameFromEmail(String(row.email || 'staff@utkalgreens.in')),
              role: mapDbRole(row.role) as StaffRole,
              active: true,
              assignedBy: 'supabase-db',
              createdAt: String(row.created_at || new Date().toISOString()),
            }));
          if (dbStaff.length > 0) {
            setStaffMembers(dbStaff);
          }
        });
    }

    return () => {
      active = false;
    };
  }, [user?.id, user?.role, permissions.canViewAuditLog, permissions.canManageTeamRoles]);

  const logAudit = useCallback(
    (action: string, target: string) => {
      if (!user) return;
      const entry: AuditLogEntry = {
        id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        actorEmail: user.email,
        actorRole: user.role,
        action,
        target,
        createdAt: new Date().toISOString(),
      };
      setAuditLogs((prev) => [entry, ...prev].slice(0, 100));

      if (supabase && user.id && isStaffRole(user.role)) {
        void supabase.from('audit_logs').insert({
          actor_id: user.id,
          actor_email: user.email,
          action,
          target,
        });
      }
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

    posthog.capture('user_logged_in', {
      method: 'password',
      role: hydrated?.role || 'buyer',
      staff_portal: staffPortal,
    });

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
    posthog.capture('profile_setup_completed', {
      account_kind: params.accountKind,
      business_type: resolvedType,
    });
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

    posthog.capture('user_signed_up', {
      method: 'password',
      account_kind: params.accountKind,
      needs_email_confirmation: !data.session,
    });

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
    posthog.capture('user_logged_out');
    if (supabase) {
      void supabase.auth.signOut();
    }
    setUser(null);
  };

  const assignStaffRole = (
    email: string,
    fullName: string,
    role: StaffRole
  ): { ok: boolean; error?: string } => {
    if (!permissions.canManageTeamRoles) {
      return { ok: false, error: 'Only the Owner can assign staff roles.' };
    }
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      return { ok: false, error: 'Enter a valid staff email address.' };
    }
    if (cleanEmail === ROOT_OWNER_EMAIL && role !== 'owner') {
      return { ok: false, error: 'Root owner role cannot be downgraded.' };
    }

    const cleanName = fullName.trim() || deriveNameFromEmail(cleanEmail);

    setStaffMembers((prev) => {
      const exists = prev.some((m) => m.email.toLowerCase() === cleanEmail);
      if (exists) {
        return prev.map((m) =>
          m.email.toLowerCase() === cleanEmail
            ? { ...m, fullName: cleanName, role, active: true }
            : m
        );
      }
      return [
        ...prev,
        {
          email: cleanEmail,
          fullName: cleanName,
          role,
          active: true,
          assignedBy: user?.email || ROOT_OWNER_EMAIL,
          createdAt: new Date().toISOString(),
        },
      ];
    });

    if (supabase && user?.id && user.role === 'owner') {
      void supabase
        .from('profiles')
        .update({ role, full_name: cleanName })
        .eq('email', cleanEmail);
    }

    logAudit(`Assigned ${ROLE_META[role].shortLabel} role`, cleanEmail);
    return { ok: true };
  };

  const createStaffAccount = async (params: {
    email: string;
    fullName: string;
    password: string;
    role: StaffRole;
  }): Promise<{ ok: boolean; error?: string; provisionedLive?: boolean }> => {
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
        return {
          ok: false,
          error:
            data?.error ||
            error?.message ||
            'Deploy the admin-create-staff Edge Function in Supabase to create live staff logins.',
        };
      }

      assignStaffRole(cleanEmail, params.fullName, params.role);
      return { ok: true, provisionedLive: true };
    }

    const fallback = assignStaffRole(cleanEmail, params.fullName, params.role);
    return { ...fallback, provisionedLive: false };
  };

  const toggleStaffActive = (email: string) => {
    if (!permissions.canManageTeamRoles) return;
    const clean = email.toLowerCase();
    if (clean === ROOT_OWNER_EMAIL) return;
    setStaffMembers((prev) =>
      prev.map((m) =>
        m.email.toLowerCase() === clean ? { ...m, active: !m.active } : m
      )
    );
    logAudit('Toggled staff account status', clean);
  };

  const removeStaffMember = (email: string) => {
    if (!permissions.canManageTeamRoles) return;
    const clean = email.toLowerCase();
    if (clean === ROOT_OWNER_EMAIL) return;
    setStaffMembers((prev) =>
      prev.filter((m) => m.email.toLowerCase() !== clean)
    );
    if (supabase && user?.id && user.role === 'owner') {
      void supabase
        .from('profiles')
        .update({ role: 'customer' })
        .eq('email', clean);
    }
    logAudit('Revoked staff access', clean);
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
        toggleStaffActive,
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
