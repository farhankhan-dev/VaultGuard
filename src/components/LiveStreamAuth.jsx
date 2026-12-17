import { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, AlertCircle, Loader2, Check, Shield } from 'lucide-react';
import { login, signup } from '../utils/apiClient';

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const INJECTION_CHAR_REGEX = /['";\\<>]|--|\/\*|\*\//;
const MAX_EMAIL_LENGTH = 120;
const MAX_PASSWORD_LENGTH = 128;
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_SECONDS = 30;

function hasControlChars(str) {
  for (let i = 0; i < str.length; i += 1) {
    const code = str.charCodeAt(i);
    if (code <= 31 || code === 127) return true;
  }
  return false;
}

function getPasswordChecks(pw) {
  return {
    length: pw.length >= 8 && pw.length <= MAX_PASSWORD_LENGTH,
    upper: /[A-Z]/.test(pw),
    lower: /[a-z]/.test(pw),
    number: /[0-9]/.test(pw),
    special: /[^A-Za-z0-9]/.test(pw),
  };
}

function PasswordField({
  id,
  label,
  placeholder,
  autoComplete,
  value,
  onChange,
  showValue,
  onToggleShow,
  error,
  errorId,
  disabled,
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-ink mb-1.5">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={showValue ? 'text' : 'password'}
          autoComplete={autoComplete}
          placeholder={placeholder}
          maxLength={MAX_PASSWORD_LENGTH}
          value={value}
          disabled={disabled}
          onChange={onChange}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className={`w-full rounded-lg border pl-3.5 pr-10 py-2.5 text-sm text-ink placeholder:text-muted/60 bg-white focus:outline-none focus:ring-2 focus:ring-sienna/30 disabled:opacity-60 ${
            error ? 'border-threat-red' : 'border-stone focus:border-sienna'
          }`}
        />
        <button
          type="button"
          onClick={onToggleShow}
          disabled={disabled}
          aria-label={showValue ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-muted hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-sienna"
        >
          {showValue ? (
            <EyeOff className="w-4 h-4" aria-hidden="true" />
          ) : (
            <Eye className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      </div>
      {error && (
        <p id={errorId} role="alert" className="mt-1.5 flex items-center gap-1.5 text-xs text-threat-red">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

export default function LiveStreamAuth({ fileName, onAuthenticated, onNavigate }) {
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedConsent, setAcceptedConsent] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockoutSeconds, setLockoutSeconds] = useState(0);
  const [errors, setErrors] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    consent: '',
    form: '',
  });

  const emailInputRef = useRef(null);

  useEffect(() => {
    if (lockoutSeconds <= 0) return undefined;
    const timer = window.setInterval(() => {
      setLockoutSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lockoutSeconds]);

  const pwChecks = getPasswordChecks(password);

  const validate = () => {
    const nextErrors = { email: '', password: '', confirmPassword: '', consent: '', form: '' };
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      nextErrors.email = 'Email address is required.';
    } else if (trimmedEmail.length > MAX_EMAIL_LENGTH) {
      nextErrors.email = `Email must be under ${MAX_EMAIL_LENGTH} characters.`;
    } else if (hasControlChars(trimmedEmail) || INJECTION_CHAR_REGEX.test(trimmedEmail)) {
      nextErrors.email = 'Email contains disallowed characters.';
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      nextErrors.email = 'Please enter a valid email address (e.g. name@company.com).';
    }

    if (!password) {
      nextErrors.password = mode === 'signup' ? 'New password is required.' : 'Password is required.';
    } else if (hasControlChars(password)) {
      nextErrors.password = 'Password contains invalid control characters.';
    } else if (password.length > MAX_PASSWORD_LENGTH) {
      nextErrors.password = `Password cannot exceed ${MAX_PASSWORD_LENGTH} characters.`;
    } else if (mode === 'signup') {
      if (!pwChecks.length || !pwChecks.upper || !pwChecks.lower || !pwChecks.number || !pwChecks.special) {
        nextErrors.password =
          'Use 8+ chars with uppercase, lowercase, number, and special character.';
      }
    } else if (password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.';
    }

    if (mode === 'signup') {
      if (!confirmPassword) {
        nextErrors.confirmPassword = 'Please confirm your password.';
      } else if (confirmPassword !== password) {
        nextErrors.confirmPassword = 'Passwords do not match.';
      }

      if (!acceptedConsent) {
        nextErrors.consent =
          'You must agree to the Terms of Service, Privacy Policy, and security alert consent.';
      }
    }

    setErrors(nextErrors);
    return (
      !nextErrors.email &&
      !nextErrors.password &&
      !nextErrors.confirmPassword &&
      !nextErrors.consent
    );
  };

  const executeAuth = async () => {
    if (lockoutSeconds > 0 || !validate() || isSubmitting) return;
    const trimmedEmail = email.trim().toLowerCase();
    setIsSubmitting(true);
    setErrors((prev) => ({ ...prev, form: '' }));

    try {
      const result =
        mode === 'login'
          ? await login(trimmedEmail, password)
          : await signup(trimmedEmail, password);

      if (!result?.access_token) {
        throw new Error('Server did not return an access token.');
      }

      setFailedAttempts(0);
      onAuthenticated({
        email: trimmedEmail,
        accessToken: result.access_token,
        tokenType: result.token_type || 'bearer',
      });
    } catch (err) {
      const nextFails = failedAttempts + 1;
      setFailedAttempts(nextFails);
      if (nextFails >= MAX_FAILED_ATTEMPTS) {
        setLockoutSeconds(LOCKOUT_SECONDS);
        setFailedAttempts(0);
      }
      setErrors((prev) => ({
        ...prev,
        form: err instanceof Error ? err.message : 'Authentication failed. Please try again.',
      }));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    executeAuth();
  };

  const switchMode = (nextMode) => {
    if (isSubmitting) return;
    setMode(nextMode);
    setPassword('');
    setConfirmPassword('');
    setAcceptedConsent(false);
    setShowPassword(false);
    setShowConfirmPassword(false);
    setErrors({ email: '', password: '', confirmPassword: '', consent: '', form: '' });
  };

  return (
    <main className="min-h-screen vg-dashboard-bg flex items-center justify-center px-4 py-8 sm:px-6">
      <div className="w-full max-w-[420px] bg-white rounded-[12px] border border-warmborder shadow-card p-6 sm:p-7">
        <div className="mb-6">
          <h1 className="font-serif-lining text-[28px] font-medium text-ink leading-tight">
            {mode === 'login' ? 'Sign in to Live Log Tracking' : 'Create VaultGuard Account'}
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            {fileName
              ? `Sign in to track ${fileName} in real time.`
              : 'Sign in to access live log tracking and alerts.'}
          </p>
        </div>

        {/* Login / Sign up toggle */}
        <div
          role="tablist"
          aria-label="Authentication mode"
          className="grid grid-cols-2 p-1 rounded-lg bg-canvas border border-warmborder mb-6"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            disabled={isSubmitting}
            onClick={() => switchMode('login')}
            className={`min-h-[44px] py-2 text-sm font-medium rounded-md transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-sienna ${
              mode === 'login'
                ? 'bg-white text-ink shadow-sm border border-warmborder'
                : 'text-muted hover:text-ink'
            }`}
          >
            Login
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signup'}
            disabled={isSubmitting}
            onClick={() => switchMode('signup')}
            className={`min-h-[44px] py-2 text-sm font-medium rounded-md transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-sienna ${
              mode === 'signup'
                ? 'bg-white text-ink shadow-sm border border-warmborder'
                : 'text-muted hover:text-ink'
            }`}
          >
            Sign up
          </button>
        </div>

        {errors.form && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2 rounded-lg border border-threat-red/40 bg-threat-red/5 px-3.5 py-2.5 text-xs text-threat-red"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{errors.form}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="vg-email-input" className="block text-sm font-medium text-ink mb-1.5">
              Email address
            </label>
            <input
              ref={emailInputRef}
              id="vg-email-input"
              type="email"
              autoComplete="email"
              maxLength={MAX_EMAIL_LENGTH}
              placeholder="name@company.com"
              value={email}
              disabled={isSubmitting}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email || errors.form) {
                  setErrors((prev) => ({ ...prev, email: '', form: '' }));
                }
              }}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'vg-email-error' : undefined}
              className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/60 bg-white focus:outline-none focus:ring-2 focus:ring-sienna/30 disabled:opacity-60 ${
                errors.email ? 'border-threat-red' : 'border-stone focus:border-sienna'
              }`}
            />
            {errors.email && (
              <p id="vg-email-error" role="alert" className="mt-1.5 flex items-center gap-1.5 text-xs text-threat-red">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{errors.email}</span>
              </p>
            )}
          </div>

          {mode === 'login' ? (
            <PasswordField
              id="vg-password-input"
              label="Password"
              placeholder="Enter your password"
              autoComplete="current-password"
              value={password}
              disabled={isSubmitting}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errors.password || errors.form) {
                  setErrors((prev) => ({ ...prev, password: '', form: '' }));
                }
              }}
              showValue={showPassword}
              onToggleShow={() => setShowPassword((prev) => !prev)}
              error={errors.password}
              errorId="vg-password-error"
            />
          ) : (
            <>
              <PasswordField
                id="vg-new-password-input"
                label="New password"
                placeholder="Enter new password"
                autoComplete="new-password"
                value={password}
                disabled={isSubmitting}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errors.password || errors.confirmPassword || errors.form) {
                    setErrors((prev) => ({ ...prev, password: '', confirmPassword: '', form: '' }));
                  }
                }}
                showValue={showPassword}
                onToggleShow={() => setShowPassword((prev) => !prev)}
                error={errors.password}
                errorId="vg-new-password-error"
              />

              {/* Live Password Strength Checklist */}
              <div className="rounded-lg border border-warmborder bg-canvas/70 px-3 py-2.5 grid grid-cols-2 gap-1.5 text-[11px]">
                {[
                  { ok: pwChecks.length, label: '8+ characters' },
                  { ok: pwChecks.upper, label: 'Uppercase (A-Z)' },
                  { ok: pwChecks.lower, label: 'Lowercase (a-z)' },
                  { ok: pwChecks.number, label: 'Number (0-9)' },
                  { ok: pwChecks.special, label: 'Special (!@#$)' },
                ].map((rule) => (
                  <span
                    key={rule.label}
                    className={`inline-flex items-center gap-1.5 ${
                      rule.ok ? 'text-threat-safe font-medium' : 'text-muted'
                    }`}
                  >
                    <Check className={`w-3 h-3 shrink-0 ${rule.ok ? 'opacity-100' : 'opacity-30'}`} aria-hidden="true" />
                    <span>{rule.label}</span>
                  </span>
                ))}
              </div>
              <PasswordField
                id="vg-confirm-password-input"
                label="Confirm password"
                placeholder="Confirm your password"
                autoComplete="new-password"
                value={confirmPassword}
                disabled={isSubmitting}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (errors.confirmPassword || errors.form) {
                    setErrors((prev) => ({ ...prev, confirmPassword: '', form: '' }));
                  }
                }}
                showValue={showConfirmPassword}
                onToggleShow={() => setShowConfirmPassword((prev) => !prev)}
                error={errors.confirmPassword}
                errorId="vg-confirm-password-error"
              />

              {/* Mandatory Sign Up Legal & Email Alert Consent */}
              <div className="pt-1">
                <label className="flex items-start gap-2.5 text-xs text-muted leading-relaxed cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptedConsent}
                    disabled={isSubmitting}
                    onChange={(e) => {
                      setAcceptedConsent(e.target.checked);
                      if (errors.consent) setErrors((prev) => ({ ...prev, consent: '' }));
                    }}
                    aria-invalid={Boolean(errors.consent)}
                    className="mt-0.5 h-4 w-4 rounded border-stone text-sienna focus:ring-sienna shrink-0"
                  />
                  <span>
                    I agree to the{' '}
                    <a
                      href="/legal/terms"
                      onClick={(e) => {
                        if (onNavigate) {
                          e.preventDefault();
                          onNavigate('/legal/terms');
                        }
                      }}
                      className="text-sienna font-medium hover:underline"
                    >
                      Terms of Service
                    </a>{' '}
                    and{' '}
                    <a
                      href="/legal/privacy"
                      onClick={(e) => {
                        if (onNavigate) {
                          e.preventDefault();
                          onNavigate('/legal/privacy');
                        }
                      }}
                      className="text-sienna font-medium hover:underline"
                    >
                      Privacy Policy
                    </a>
                    , and I consent to receive security breach email alerts.
                  </span>
                </label>
                {errors.consent && (
                  <p role="alert" className="mt-1.5 flex items-center gap-1.5 text-xs text-threat-red">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{errors.consent}</span>
                  </p>
                )}
              </div>
            </>
          )}

          {lockoutSeconds > 0 && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-lg border border-threat-amber/40 bg-amber-50 px-3.5 py-2.5 text-xs text-threat-amber"
            >
              <Shield className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Too many failed attempts. Please wait {lockoutSeconds}s before trying again.</span>
            </div>
          )}

          <div className="pt-2">
            <button
              type="submit"
              disabled={isSubmitting || lockoutSeconds > 0 || (mode === 'signup' && !acceptedConsent)}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-sienna text-white hover:bg-sienna-hover text-sm font-medium transition-colors shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sienna disabled:opacity-55"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>
                {lockoutSeconds > 0
                  ? `Locked (${lockoutSeconds}s)`
                  : isSubmitting
                    ? mode === 'login'
                      ? 'Signing in…'
                      : 'Creating account…'
                    : mode === 'login'
                      ? 'Login'
                      : 'Sign up'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
