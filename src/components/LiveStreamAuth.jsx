import { useState } from 'react';
import { Eye, EyeOff, ArrowLeft, Shield, Mail, AlertCircle } from 'lucide-react';
import BrandLogo from './BrandLogo';

const GMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@(gmail\.com|googlemail\.com)$/i;

export default function LiveStreamAuth({ fileName, onAuthenticated, onBackToDashboard }) {
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({ email: '', password: '', form: '' });

  const validate = () => {
    const nextErrors = { email: '', password: '', form: '' };
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      nextErrors.email = 'Gmail address is required.';
    } else if (!GMAIL_REGEX.test(trimmedEmail)) {
      nextErrors.email = 'Please enter a valid Gmail address (e.g. analyst@gmail.com).';
    }

    if (!password) {
      nextErrors.password = 'Password is required.';
    } else if (password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.';
    }

    setErrors(nextErrors);
    return !nextErrors.email && !nextErrors.password;
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!validate()) return;
    onAuthenticated({
      email: email.trim(),
      authMethod: mode === 'login' ? 'Gmail login' : 'Gmail sign up',
    });
  };

  const handleContinueWithGmail = () => {
    const trimmedEmail = email.trim();
    const resolvedEmail = GMAIL_REGEX.test(trimmedEmail)
      ? trimmedEmail
      : 'security.analyst@gmail.com';
    onAuthenticated({
      email: resolvedEmail,
      authMethod: 'Continue with Gmail',
    });
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setErrors({ email: '', password: '', form: '' });
  };

  return (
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
        </div>

        <div className="hidden md:block pt-8 border-t border-white/10">
          <button
            type="button"
            onClick={onBackToDashboard}
            className="inline-flex items-center gap-2 text-sm text-stone hover:text-white transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-sienna rounded"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Dashboard</span>
          </button>
        </div>
      </aside>

      {/* Main off-white authentication card area */}
      <main className="flex-1 flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md bg-white rounded-[12px] border border-warmborder shadow-card p-7 sm:p-8">
          <div className="mb-6">
            <h1 className="font-serif-lining text-[28px] font-medium text-ink leading-tight">
              {mode === 'login' ? 'Sign in to Live Stream' : 'Create VaultGuard Account'}
            </h1>
            <p className="mt-1.5 text-sm text-muted">
              {fileName
                ? `Authenticate with Gmail to stream ${fileName}.`
                : 'Authenticate with Gmail to access live log streaming.'}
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
              onClick={() => switchMode('login')}
              className={`py-2 text-sm font-medium rounded-md transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-sienna ${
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
              onClick={() => switchMode('signup')}
              className={`py-2 text-sm font-medium rounded-md transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-sienna ${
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
            className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-lg border border-stone bg-white hover:bg-canvas text-ink text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sienna"
          >
            <Mail className="w-4 h-4 text-sienna" aria-hidden="true" />
            <span>Continue with Gmail</span>
          </button>

          <div className="relative my-5 flex items-center">
            <div className="flex-grow border-t border-warmborder" />
            <span className="mx-3 text-xs uppercase tracking-wider text-muted">or with email</span>
            <div className="flex-grow border-t border-warmborder" />
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label htmlFor="vg-gmail-input" className="block text-sm font-medium text-ink mb-1.5">
                Gmail address
              </label>
              <input
                id="vg-gmail-input"
                type="email"
                autoComplete="email"
                placeholder="name@gmail.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
                }}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'vg-gmail-error' : undefined}
                className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/60 bg-white focus:outline-none focus:ring-2 focus:ring-sienna/30 ${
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

            <div>
              <label htmlFor="vg-password-input" className="block text-sm font-medium text-ink mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="vg-password-input"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) setErrors((prev) => ({ ...prev, password: '' }));
                  }}
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? 'vg-password-error' : undefined}
                  className={`w-full rounded-lg border pl-3.5 pr-10 py-2.5 text-sm text-ink placeholder:text-muted/60 bg-white focus:outline-none focus:ring-2 focus:ring-sienna/30 ${
                    errors.password ? 'border-threat-red' : 'border-stone focus:border-sienna'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-muted hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-sienna"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p id="vg-password-error" role="alert" className="mt-1.5 flex items-center gap-1.5 text-xs text-threat-red">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{errors.password}</span>
                </p>
              )}
            </div>

            <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
              {mode === 'login' ? (
                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-lg bg-sienna text-white hover:bg-sienna-hover text-sm font-medium transition-colors shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sienna"
                >
                  Login
                </button>
              ) : (
                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-lg bg-sienna text-white hover:bg-sienna-hover text-sm font-medium transition-colors shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sienna"
                >
                  Sign up
                </button>
              )}
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
