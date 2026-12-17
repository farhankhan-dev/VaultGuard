<<<<<<< HEAD
import { useRef, useState } from 'react';
import { Eye, EyeOff, Mail, AlertCircle, Loader2 } from 'lucide-react';
import { login, signup } from '../utils/apiClient';
import { LegalModal } from './LegalPages';
=======
import { useState } from 'react';
import { Eye, EyeOff, ArrowLeft, Shield, Mail, AlertCircle } from 'lucide-react';
import BrandLogo from './BrandLogo';
>>>>>>> d2f1da9b831cb16763db6f9debf113a8df7f62a4

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
  const [legalModalDoc, setLegalModalDoc] = useState(null); // 'terms' | 'privacy' | null
  const [errors, setErrors] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    consent: '',
    form: '',
  });

  const emailInputRef = useRef(null);

  const validate = () => {
    const nextErrors = { email: '', password: '', confirmPassword: '', consent: '', form: '' };
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      nextErrors.email = 'Gmail address is required.';
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      nextErrors.email = 'Please enter a valid email address (e.g. name@gmail.com).';
    }

    if (!password) {
      nextErrors.password = mode === 'signup' ? 'New password is required.' : 'Password is required.';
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
    if (!validate() || isSubmitting) return;
    const trimmedEmail = email.trim();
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

      onAuthenticated({
        email: trimmedEmail,
        accessToken: result.access_token,
        tokenType: result.token_type || 'bearer',
      });
    } catch (err) {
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

  const handleContinueWithGmail = () => {
    if (EMAIL_REGEX.test(email.trim()) && password.length >= 6 && (mode === 'login' || acceptedConsent)) {
      executeAuth();
      return;
    }
    setErrors((prev) => ({
      ...prev,
      form: 'Enter your Gmail address and password below to sign in with VaultGuard.',
    }));
    emailInputRef.current?.focus();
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
<<<<<<< HEAD
    <main className="min-h-screen bg-canvas flex items-center justify-center px-4 py-8 sm:px-6">
      <div className="w-full max-w-[420px] bg-white rounded-[12px] border border-warmborder shadow-card p-6 sm:p-7">
        <div className="mb-6">
          <h1 className="font-serif-lining text-[28px] font-medium text-ink leading-tight">
            {mode === 'login' ? 'Sign in to Live Stream' : 'Create VaultGuard Account'}
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            {fileName
              ? `Authenticate with Gmail to stream ${fileName}.`
              : 'Authenticate with Gmail to access live log streaming.'}
          </p>
=======
    <div className="min-h-screen bg-canvas flex flex-col md:flex-row">
      {/* Left dark sidebar-style branding panel */}
      <aside className="bg-sidebar text-white md:w-72 lg:w-80 shrink-0 px-6 py-6 md:py-10 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between md:block">
            <div>
              <span className="font-brand text-2xl sm:text-3xl tracking-tight text-white inline-flex items-center gap-2.5">
                <BrandLogo className="w-8 h-8" />
                <span>VaultGuard</span>
              </span>
              <p className="mt-1.5 text-xs uppercase tracking-[0.14em] text-stone/80">
                Live Stream Gateway
              </p>
            </div>
            <button
              type="button"
              onClick={onBackToDashboard}
              className="md:hidden inline-flex items-center gap-1.5 text-xs text-stone hover:text-white px-3 py-1.5 rounded-md border border-white/15"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Dashboard</span>
            </button>
          </div>

          <div className="hidden md:block mt-10 space-y-5 text-sm text-stone/90">
            <div className="p-4 rounded-lg bg-white/5 border border-white/10">
              <div className="flex items-center gap-2 text-white font-medium">
                <Shield className="w-4 h-4 text-sienna" aria-hidden="true" />
                <span>Authenticated Ingestion</span>
              </div>
              <p className="mt-2 text-xs text-stone/80 leading-relaxed">
                Sign in with your Gmail account to start real-time log streaming and continuous threat scoring
                {fileName ? ` for ${fileName}` : ''}.
              </p>
            </div>

            <ul className="space-y-2.5 text-xs text-stone/80">
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-sienna" aria-hidden="true" />
                Real-time anomaly & brute-force scoring
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-sienna" aria-hidden="true" />
                Live Vault map state transitions
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-sienna" aria-hidden="true" />
                Instant suspicious IP block list actions
              </li>
            </ul>
          </div>
>>>>>>> d2f1da9b831cb16763db6f9debf113a8df7f62a4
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

        {/* Continue with Gmail */}
        <button
          type="button"
          onClick={handleContinueWithGmail}
          disabled={isSubmitting}
          className="w-full min-h-[44px] inline-flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-lg border border-stone bg-white hover:bg-canvas text-ink text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sienna disabled:opacity-60"
        >
          <Mail className="w-4 h-4 text-sienna" aria-hidden="true" />
          <span>Continue with Gmail</span>
        </button>

        <div className="relative my-5 flex items-center">
          <div className="flex-grow border-t border-warmborder" />
          <span className="mx-3 text-xs uppercase tracking-wider text-muted">or with email</span>
          <div className="flex-grow border-t border-warmborder" />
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
            <label htmlFor="vg-gmail-input" className="block text-sm font-medium text-ink mb-1.5">
              Gmail address
            </label>
            <input
              ref={emailInputRef}
              id="vg-gmail-input"
              type="email"
              autoComplete="email"
              placeholder="name@gmail.com"
              value={email}
              disabled={isSubmitting}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email || errors.form) {
                  setErrors((prev) => ({ ...prev, email: '', form: '' }));
                }
              }}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'vg-gmail-error' : undefined}
              className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/60 bg-white focus:outline-none focus:ring-2 focus:ring-sienna/30 disabled:opacity-60 ${
                errors.email ? 'border-threat-red' : 'border-stone focus:border-sienna'
              }`}
            />
            {errors.email && (
              <p id="vg-gmail-error" role="alert" className="mt-1.5 flex items-center gap-1.5 text-xs text-threat-red">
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
                    <button
                      type="button"
                      onClick={() => setLegalModalDoc('terms')}
                      className="text-sienna font-medium hover:underline"
                    >
                      Terms of Service
                    </button>{' '}
                    and{' '}
                    <button
                      type="button"
                      onClick={() => setLegalModalDoc('privacy')}
                      className="text-sienna font-medium hover:underline"
                    >
                      Privacy Policy
                    </button>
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

          <div className="pt-2">
            <button
              type="submit"
              disabled={isSubmitting || (mode === 'signup' && !acceptedConsent)}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-sienna text-white hover:bg-sienna-hover text-sm font-medium transition-colors shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sienna disabled:opacity-55"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>
                {isSubmitting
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

      {/* Modal viewer preserves typed form inputs while reading Terms / Privacy */}
      <LegalModal
        docKey={legalModalDoc}
        onClose={() => setLegalModalDoc(null)}
        onOpenFullPage={onNavigate}
      />
    </main>
  );
}
