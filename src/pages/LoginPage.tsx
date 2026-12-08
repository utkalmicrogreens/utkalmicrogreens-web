import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Check,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  User,
} from 'lucide-react';
import {
  AccountKind,
  isStaffRole,
  useAuth,
  UserRole,
} from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { PackSize } from '../data/products';
import { validateEmail } from '../lib/emailValidator';
import { WmContainer, WmSurface } from '../components/ui/WatermelonContainer';

interface PendingCartItem {
  productId: string;
  packSize: PackSize;
  quantity: number;
}

interface LoginLocationState {
  from?: { pathname?: string; search?: string };
  reason?: string;
  pendingItems?: PendingCartItem[];
  preferredTab?: 'login' | 'signup';
}

export function LoginPage() {
  const { signInWithPassword, signUpWithPassword } = useAuth();
  const { addItem } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const state = (location.state as LoginLocationState | null) || {};
  const fromPath =
    (state.from?.pathname || '/shop') + (state.from?.search || '');
  const pendingItems = state.pendingItems || [];

  const [mode, setMode] = useState<'signin' | 'signup'>(
    state.preferredTab === 'signup' ? 'signup' : 'signin'
  );
  const [accountKind, setAccountKind] = useState<AccountKind>('personal');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [businessType, setBusinessType] = useState('Gym / Fitness Studio');

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [emailTouched, setEmailTouched] = useState(false);

  const emailCheck = email.trim()
    ? validateEmail(email, { isPublicSignup: mode === 'signup' })
    : null;

  const completeRedirect = (role: UserRole) => {
    // Automatically check verified Supabase role on EVERY sign-in:
    // Staff (owner / manager / editor / fulfillment) -> /admin
    if (isStaffRole(role)) {
      navigate('/admin', { replace: true });
      return;
    }
    if (pendingItems.length > 0) {
      pendingItems.forEach((item) => {
        addItem(item.productId, item.packSize, item.quantity);
      });
      navigate('/cart', { replace: true });
      return;
    }
    navigate(fromPath, { replace: true });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setEmailTouched(true);

    const check = validateEmail(email, { isPublicSignup: mode === 'signup' });
    if (!check.valid) {
      setError(check.error || 'Please enter a valid email address.');
      return;
    }

    if (mode === 'signup') {
      if (accountKind === 'personal' && !fullName.trim()) {
        setError('Please enter your name.');
        return;
      }
      if (accountKind === 'business' && !businessName.trim()) {
        setError('Please enter your gym, café, or kitchen name.');
        return;
      }
    }

    setBusy(true);
    try {
      if (mode === 'signin') {
        const res = await signInWithPassword(email, password, false);
        if (!res.ok) {
          setError(res.error || 'Invalid email or password.');
          return;
        }
        const role = res.role || 'buyer';
        showToast(
          isStaffRole(role)
            ? 'Signed in to Operations Console'
            : 'Welcome back to Utkal Greens!'
        );
        completeRedirect(role);
        return;
      }

      const res = await signUpWithPassword({
        email,
        password,
        fullName: fullName.trim(),
        businessName: businessName.trim(),
        businessType,
        accountKind,
      });

      if (!res.ok) {
        setError(res.error || 'Unable to create account.');
        return;
      }

      if (res.needsEmailConfirmation) {
        setNotice(
          `Account created for ${email.trim().toLowerCase()}. Please verify your email or sign in below.`
        );
        setMode('signin');
        return;
      }

      showToast('Account created — welcome to Utkal Greens!');
      completeRedirect(res.role || 'buyer');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-paper min-h-[calc(100vh-220px)] flex items-center">
      <WmContainer className="py-10 sm:py-16 w-full">
        <div className="max-w-[430px] mx-auto">
          <WmSurface className="p-6 sm:p-8 shadow-[0_8px_30px_rgba(26,31,28,0.06)]">
            <h1 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight">
              {mode === 'signin' ? 'Sign in' : 'Create account'}
            </h1>
            <p className="mt-1.5 text-sm text-muted leading-relaxed">
              {state.reason ||
                (mode === 'signin'
                  ? 'Welcome back. Enter your email and password to continue.'
                  : 'Quick D2C setup for home kitchens, gyms, cafés, and restaurants.')}
            </p>

            {/* Clean 2-Tab D2C Switcher: Sign in | Create account (Zero Staff Tab) */}
            <div className="mt-5 grid grid-cols-2 gap-1.5 p-1 bg-paper border border-line rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setError('');
                  setNotice('');
                }}
                className={`py-2.5 text-xs sm:text-sm font-bold rounded-lg transition-colors cursor-pointer ${
                  mode === 'signin'
                    ? 'bg-forest text-white'
                    : 'text-muted hover:text-ink'
                }`}
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError('');
                  setNotice('');
                }}
                className={`py-2.5 text-xs sm:text-sm font-bold rounded-lg transition-colors cursor-pointer ${
                  mode === 'signup'
                    ? 'bg-forest text-white'
                    : 'text-muted hover:text-ink'
                }`}
              >
                Create account
              </button>
            </div>

            {/* Proper <form> semantics for native Chrome/Safari/Android "Save password?" popup */}
            <form
              method="post"
              autoComplete="on"
              onSubmit={handleSubmit}
              className="mt-6 space-y-4"
            >
              {/* 1-Time Solo vs. Bulk Selector on Create Account */}
              {mode === 'signup' && (
                <div className="space-y-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-muted mb-2">
                      How are you ordering? (Saved once)
                    </p>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setAccountKind('personal')}
                        className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                          accountKind === 'personal'
                            ? 'bg-forest-soft border-forest text-ink'
                            : 'bg-paper border-line text-muted hover:border-forest/50'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink">
                          <User className="w-3.5 h-3.5 text-forest" aria-hidden="true" />
                          <span>Home Kitchen</span>
                        </span>
                        <span className="block text-[11px] text-muted mt-0.5">
                          100 g packs · Fast checkout
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setAccountKind('business')}
                        className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                          accountKind === 'business'
                            ? 'bg-forest-soft border-forest text-ink'
                            : 'bg-paper border-line text-muted hover:border-forest/50'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink">
                          <Building2 className="w-3.5 h-3.5 text-forest" aria-hidden="true" />
                          <span>Gym / Café / B2B</span>
                        </span>
                        <span className="block text-[11px] text-muted mt-0.5">
                          500 g / 1 kg · 0% GST invoices
                        </span>
                      </button>
                    </div>
                  </div>

                  {accountKind === 'personal' ? (
                    <div>
                      <label
                        htmlFor="d2c-fullname"
                        className="block text-xs font-bold text-ink mb-1.5"
                      >
                        Full Name *
                      </label>
                      <input
                        id="d2c-fullname"
                        name="name"
                        type="text"
                        required
                        autoComplete="name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Rohit Panda"
                        className="w-full min-h-[46px] bg-paper border border-line rounded-xl px-3.5 text-sm text-ink focus:outline-none focus:border-forest"
                      />
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="d2c-bizname"
                          className="block text-xs font-bold text-ink mb-1.5"
                        >
                          Business / Kitchen Name *
                        </label>
                        <input
                          id="d2c-bizname"
                          name="organization"
                          type="text"
                          required
                          autoComplete="organization"
                          value={businessName}
                          onChange={(e) => setBusinessName(e.target.value)}
                          placeholder="e.g. Ironwood Gym"
                          className="w-full min-h-[46px] bg-paper border border-line rounded-xl px-3.5 text-sm text-ink focus:outline-none focus:border-forest"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="d2c-biztype"
                          className="block text-xs font-bold text-ink mb-1.5"
                        >
                          Business Type
                        </label>
                        <select
                          id="d2c-biztype"
                          value={businessType}
                          onChange={(e) => setBusinessType(e.target.value)}
                          className="w-full min-h-[46px] bg-paper border border-line rounded-xl pl-3.5 pr-9 text-sm text-ink appearance-none focus:outline-none focus:border-forest"
                        >
                          <option value="Gym / Fitness Studio">
                            Gym / Fitness Studio
                          </option>
                          <option value="Smoothie Bar / Café">
                            Smoothie Bar / Café
                          </option>
                          <option value="Restaurant / Hotel">
                            Restaurant / Hotel
                          </option>
                          <option value="Cloud Kitchen">Cloud Kitchen</option>
                        </select>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Email / Username Input with Live Lightweight Validator & Typo Alert */}
              <div>
                <label
                  htmlFor="d2c-email"
                  className="block text-xs font-bold text-ink mb-1.5"
                >
                  Email Address *
                </label>
                <div className="relative">
                  <input
                    id="d2c-email"
                    name="email"
                    type="email"
                    required
                    autoFocus
                    autoComplete="username"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError('');
                    }}
                    onBlur={() => setEmailTouched(true)}
                    placeholder="you@example.com"
                    className={`w-full min-h-[48px] bg-paper border rounded-xl pl-3.5 pr-10 text-sm text-ink placeholder:text-muted/70 focus:outline-none ${
                      emailTouched && emailCheck && !emailCheck.valid
                        ? 'border-terracotta'
                        : 'border-line focus:border-forest'
                    }`}
                  />
                  {emailCheck?.valid && !emailCheck.suggestion && (
                    <Check
                      className="w-4 h-4 text-forest absolute right-3.5 top-1/2 -translate-y-1/2 ug-badge-pop"
                      aria-label="Valid email"
                    />
                  )}
                </div>

                {/* Inline Validation Error Alert (on blur) */}
                {emailTouched && emailCheck && !emailCheck.valid && !error && (
                  <p
                    role="alert"
                    className="mt-1.5 text-xs font-semibold text-terracotta flex items-start gap-1.5"
                  >
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{emailCheck.error}</span>
                  </p>
                )}

                {/* 1-Click Typo Suggestion Alert (e.g. gmial.com -> gmail.com) */}
                {emailCheck?.suggestion && (
                  <div
                    role="status"
                    className="mt-2 rounded-lg bg-haldi-soft/80 border border-haldi/30 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="text-ink">
                      Did you mean{' '}
                      <strong className="text-forest">{emailCheck.suggestion}</strong>?
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setEmail(emailCheck.suggestion!);
                        setError('');
                      }}
                      className="px-2.5 py-1 rounded-md bg-forest text-white font-bold text-[11px] shrink-0 cursor-pointer hover:bg-forest-dark"
                    >
                      Fix it
                    </button>
                  </div>
                )}
              </div>

              {/* Password Input with Show/Hide Toggle */}
              <div>
                <label
                  htmlFor="d2c-password"
                  className="block text-xs font-bold text-ink mb-1.5"
                >
                  Password *
                </label>
                <div className="relative">
                  <input
                    id="d2c-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete={
                      mode === 'signin' ? 'current-password' : 'new-password'
                    }
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder={
                      mode === 'signin'
                        ? 'Enter your password'
                        : 'Create a password (min 6 chars)'
                    }
                    className="w-full min-h-[48px] bg-paper border border-line rounded-xl pl-3.5 pr-11 text-sm text-ink placeholder:text-muted/70 focus:outline-none focus:border-forest"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-muted hover:text-ink cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {notice && (
                <div className="rounded-lg bg-forest-soft/75 border border-forest/20 px-3.5 py-2.5 text-xs font-medium text-forest">
                  {notice}
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="rounded-lg bg-terracotta/10 border border-terracotta/25 px-3.5 py-2.5 text-xs font-semibold text-terracotta"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full min-h-[52px] px-6 rounded-xl bg-terracotta hover:bg-terracotta-hover disabled:opacity-60 text-white font-bold text-base inline-flex items-center justify-center gap-2 shadow-[0_8px_20px_rgba(184,59,26,0.22)] active:scale-[0.98] transition-all cursor-pointer"
              >
                {busy ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>
                      {mode === 'signin' ? 'Signing in…' : 'Creating account…'}
                    </span>
                  </>
                ) : (
                  <>
                    <span>
                      {mode === 'signin' ? 'Sign in' : 'Create Account'}
                    </span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </>
                )}
              </button>

              <p className="text-[11px] text-center text-muted">
                Save your password in your browser for 1-tap sign-in next time.
              </p>
            </form>
          </WmSurface>

          <p className="mt-4 text-center text-[11px] text-muted inline-flex items-center justify-center gap-1.5 w-full">
            <ShieldCheck className="w-3.5 h-3.5 text-forest shrink-0" aria-hidden="true" />
            <span>Protected by Supabase Auth · 0% GST Invoices · 2°C–4°C Cold Chain</span>
          </p>
        </div>
      </WmContainer>
    </div>
  );
}
