import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Lock, Menu, X } from 'lucide-react';

export default function LandingPage({
  onLiveStreaming,
  onUploadPage,
  onNavigate,
}) {
  const legalMenuRef = useRef(null);
  const mobileMenuRef = useRef(null);
  const [legalMenuOpen, setLegalMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleOutside = (event) => {
      if (legalMenuRef.current && !legalMenuRef.current.contains(event.target)) {
        setLegalMenuOpen(false);
      }
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(event.target)) {
        setMobileMenuOpen(false);
      }
    };
    const handleEsc = (event) => {
      if (event.key === 'Escape') {
        setLegalMenuOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div
      id="top"
      className="vg-dark-surface min-h-screen w-full bg-[#000000] text-white relative overflow-x-hidden flex flex-col selection:bg-white/25 selection:text-white"
    >
      {/* Above-the-fold Hero Viewport matching reference screenshot structure */}
      <div className="min-h-screen w-full relative flex flex-col justify-between overflow-hidden">
        {/* Mobile ambient color glow so mint/cyan/violet palette shines on narrow screens too */}
        <div
          aria-hidden="true"
          className="md:hidden pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-[130vw] h-[360px] rounded-full opacity-35 blur-3xl z-0"
          style={{
            background:
              'radial-gradient(circle at 30% 40%, rgba(126,228,147,0.45), transparent 55%), radial-gradient(circle at 75% 45%, rgba(197,193,235,0.4), transparent 55%)',
          }}
        />

        {/* Exact coordinate-matched twisting ribbons & subtle top-right hairline from reference */}
        <svg
          viewBox="0 0 1054 708"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[165%] h-[65%] sm:inset-0 sm:left-0 sm:translate-x-0 sm:w-full sm:h-full z-10"
        >
          <defs>
            <linearGradient id="vgRib1" x1="298" y1="0" x2="515" y2="235" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#DDE2F7" />
              <stop offset="35%" stopColor="#B8D5F5" />
              <stop offset="68%" stopColor="#65D6EC" />
              <stop offset="100%" stopColor="#9EE8FF" />
            </linearGradient>
            <linearGradient id="vgRib2" x1="95" y1="285" x2="342" y2="95" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#7DE592" />
              <stop offset="52%" stopColor="#5FD9C9" />
              <stop offset="100%" stopColor="#7ADCEB" />
            </linearGradient>
            <linearGradient id="vgRib3" x1="640" y1="40" x2="875" y2="395" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#C8C4EA" />
              <stop offset="45%" stopColor="#EAE8F6" />
              <stop offset="100%" stopColor="#F2F2F5" />
            </linearGradient>
            <linearGradient id="vgWire" x1="830" y1="10" x2="1030" y2="180" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="rgba(255,255,255,0.22)" />
              <stop offset="100%" stopColor="rgba(196,181,253,0.06)" />
            </linearGradient>
          </defs>

          {/* Left-center ribbon sweeping from top (x=298..322) across navbar down to hood */}
          <path
            d="M298 0 C318 32 342 64 366 96 C392 128 430 156 472 184 C490 196 502 206 508 214 L496 220 C486 208 468 194 446 178 C405 148 372 118 350 86 C332 58 318 28 322 0 Z"
            fill="url(#vgRib1)"
            opacity="0.92"
          />

          {/* Far-left mint-to-cyan twisting ribbon tail rising toward navbar */}
          <path
            d="M95 278 C130 264 166 244 196 214 C232 178 275 146 314 118 C324 110 332 104 334 94 C324 108 316 122 308 136 C296 154 276 168 250 184 C214 206 174 238 112 276 L98 286 Z"
            fill="url(#vgRib2)"
            opacity="0.92"
          />

          {/* Right lavender-white twisting ribbon descending from navbar past right edge */}
          <path
            d="M642 46 C666 78 692 110 718 144 C752 190 778 238 802 292 C822 336 842 362 874 374 C842 356 822 326 802 276 C780 220 756 172 726 130 C702 98 678 68 660 44 Z"
            fill="url(#vgRib3)"
            opacity="0.9"
          />

          {/* Subtle thin hairline curve at top-right matching reference background */}
          <path
            d="M820 0 C855 48 890 124 945 142 C1002 160 1038 106 1010 56 C985 12 918 30 894 84"
            stroke="url(#vgWire)"
            strokeWidth="1.2"
            fill="none"
          />
        </svg>

        {/* Top translucent pill navbar: VaultGuard left | Home, About Us, Legal center (desktop) | Logo + Mobile Hamburger right */}
        <header ref={mobileMenuRef} className="relative z-40 w-full max-w-[1200px] mx-auto px-4 sm:px-8 pt-4 sm:pt-7 shrink-0">
          <nav
            aria-label="Primary landing navigation"
            className="w-full rounded-full border border-white/20 bg-white/[0.06] backdrop-blur-xl backdrop-saturate-150 shadow-[0_8px_32px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.18)] px-4 sm:px-9 py-2.5 sm:py-3 flex items-center justify-between md:grid md:grid-cols-[1fr_auto_1fr] gap-3 md:gap-6"
          >
            <button
              type="button"
              onClick={() => scrollToSection('top')}
              className="text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#8CF29E] rounded px-1"
            >
              <span
                className="text-base sm:text-[19px] font-medium tracking-tight text-white"
                style={{ fontFamily: '"Outfit", Inter, sans-serif' }}
              >
                VaultGuard
              </span>
            </button>

            {/* Center navigation (Desktop/Tablet): Home, About Us, Legal */}
            <div className="hidden md:flex items-center justify-center gap-10 text-sm font-normal text-white/80">
              <button
                type="button"
                onClick={() => scrollToSection('top')}
                className="hover:text-white transition-colors whitespace-nowrap focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#8CF29E] rounded px-1 py-1"
              >
                Home
              </button>

              <button
                type="button"
                onClick={() => scrollToSection('about-vaultguard')}
                className="hover:text-white transition-colors whitespace-nowrap focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#8CF29E] rounded px-1 py-1"
              >
                About Us
              </button>

              <div className="relative" ref={legalMenuRef}>
                <button
                  type="button"
                  onClick={() => setLegalMenuOpen((prev) => !prev)}
                  aria-expanded={legalMenuOpen}
                  aria-haspopup="menu"
                  className="inline-flex items-center gap-1 hover:text-white transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#8CF29E] rounded px-1 py-1"
                >
                  <span>Legal</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${legalMenuOpen ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </button>

                {legalMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 sm:left-1/2 sm:-translate-x-1/2 mt-3 w-52 rounded-xl border border-white/20 bg-[#0D1017]/80 backdrop-blur-xl backdrop-saturate-150 shadow-[0_12px_40px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.15)] py-1.5 z-50"
                  >
                    <a
                      href="/legal/privacy"
                      role="menuitem"
                      onClick={(e) => {
                        e.preventDefault();
                        setLegalMenuOpen(false);
                        onNavigate('/legal/privacy');
                      }}
                      className="block w-full text-left px-4 py-2 text-xs sm:text-sm text-white/85 hover:bg-white/10 hover:text-white"
                    >
                      Privacy Policy
                    </a>
                    <a
                      href="/legal/terms"
                      role="menuitem"
                      onClick={(e) => {
                        e.preventDefault();
                        setLegalMenuOpen(false);
                        onNavigate('/legal/terms');
                      }}
                      className="block w-full text-left px-4 py-2 text-xs sm:text-sm text-white/85 hover:bg-white/10 hover:text-white"
                    >
                      Terms of Service
                    </a>
                    <a
                      href="/legal/data-security"
                      role="menuitem"
                      onClick={(e) => {
                        e.preventDefault();
                        setLegalMenuOpen(false);
                        onNavigate('/legal/data-security');
                      }}
                      className="block w-full text-left px-4 py-2 text-xs sm:text-sm text-white/85 hover:bg-white/10 hover:text-white"
                    >
                      Security & Trust
                    </a>
                  </div>
                )}
              </div>
            </div>

            {/* Right side logo + mobile hamburger */}
            <div className="flex items-center justify-end gap-2.5">
              <img
                src="/favicon-192x192.png"
                alt="VaultGuard logo"
                className="w-7 h-7 sm:w-9 sm:h-9 object-contain shrink-0"
              />
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-expanded={mobileMenuOpen}
                aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-full border border-white/15 bg-white/[0.06] text-white/90 hover:bg-white/15 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#8CF29E]"
              >
                {mobileMenuOpen ? (
                  <X className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Menu className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </nav>

          {/* Mobile frosted-glass dropdown menu */}
          {mobileMenuOpen && (
            <div className="md:hidden mt-2.5 rounded-2xl border border-white/20 bg-[#0D1017]/90 backdrop-blur-xl backdrop-saturate-150 shadow-[0_16px_40px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.14)] p-2 space-y-1">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  scrollToSection('top');
                }}
                className="w-full text-left px-4 py-2.5 rounded-xl text-sm text-white/90 hover:bg-white/10 transition-colors"
              >
                Home
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  scrollToSection('about-vaultguard');
                }}
                className="w-full text-left px-4 py-2.5 rounded-xl text-sm text-white/90 hover:bg-white/10 transition-colors"
              >
                About Us
              </button>
              <div className="my-1 border-t border-white/10 pt-1">
                <p className="px-4 py-1 text-[10px] font-mono uppercase tracking-wider text-white/45">
                  Legal
                </p>
                <a
                  href="/legal/privacy"
                  onClick={(e) => {
                    e.preventDefault();
                    setMobileMenuOpen(false);
                    onNavigate('/legal/privacy');
                  }}
                  className="block w-full text-left px-4 py-2 rounded-xl text-sm text-white/80 hover:bg-white/10 hover:text-white"
                >
                  Privacy Policy
                </a>
                <a
                  href="/legal/terms"
                  onClick={(e) => {
                    e.preventDefault();
                    setMobileMenuOpen(false);
                    onNavigate('/legal/terms');
                  }}
                  className="block w-full text-left px-4 py-2 rounded-xl text-sm text-white/80 hover:bg-white/10 hover:text-white"
                >
                  Terms of Service
                </a>
                <a
                  href="/legal/data-security"
                  onClick={(e) => {
                    e.preventDefault();
                    setMobileMenuOpen(false);
                    onNavigate('/legal/data-security');
                  }}
                  className="block w-full text-left px-4 py-2 rounded-xl text-sm text-white/80 hover:bg-white/10 hover:text-white"
                >
                  Security &amp; Trust
                </a>
              </div>
            </div>
          )}
        </header>

        {/* Main Hero Composition — Exact Reference Structure */}
        <main className="relative z-20 flex-1 flex flex-col items-center justify-center w-full max-w-[1160px] mx-auto px-4 pt-6 sm:pt-8 pb-6 sm:pb-8">
          <div className="relative w-full max-w-[960px] flex flex-col items-center">
            {/* 3-line background headline behind hooded person with editorial serif + geometric sans pairing */}
            <div
              className="relative z-10 text-center w-full pointer-events-none select-none"
              style={{ fontFamily: '"Outfit", sans-serif' }}
            >
              <h1
                className="inline-block mx-auto tracking-[-0.02em] leading-[0.98] bg-clip-text text-transparent"
                style={{
                  backgroundImage:
                    'linear-gradient(90deg, #7EE493 0%, #65E0CD 18%, #5BD2E7 32%, #64C8EC 44%, #9AB0D3 54%, #C5C1EB 64%, #E2E0F0 78%, #F0F0F2 100%)',
                }}
              >
                <span className="block whitespace-nowrap font-forensic italic font-medium tracking-[0.01em] text-[clamp(38px,9.5vw,108px)]">
                  Real-Time
                </span>
                <span className="block whitespace-nowrap font-semibold uppercase tracking-[0.05em] text-[clamp(32px,8.2vw,102px)]">
                  LOG FORENSICS
                </span>
                <span className="block whitespace-nowrap font-forensic italic font-medium tracking-[0.01em] text-[clamp(36px,9vw,104px)]">
                  Threat Defense
                </span>
              </h1>
            </div>

            {/* Full unbroken hooded figure + hands + silver chain */}
            <div className="relative z-20 -mt-[68px] sm:-mt-[190px] md:-mt-[225px] w-[min(88vw,590px)] flex justify-center pointer-events-none">
              <img
                src="/hero-person.png"
                alt="Hooded figure breaking a steel chain"
                className="w-full h-auto object-contain block"
                style={{
                  WebkitMaskImage:
                    'radial-gradient(ellipse 78% 82% at 50% 42%, black 58%, transparent 100%)',
                  maskImage:
                    'radial-gradient(ellipse 78% 82% at 50% 42%, black 58%, transparent 100%)',
                }}
              />
            </div>

            {/* Buttons & Quote positioned higher with glassmorphism */}
            <div className="relative z-30 mt-3 sm:-mt-12 md:-mt-16 w-full flex flex-col items-center text-center px-2">
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 sm:gap-4 w-full max-w-[540px]">
                <button
                  type="button"
                  onClick={onLiveStreaming}
                  className="select-none w-full sm:w-auto min-w-[235px] min-h-[52px] px-7 py-3.5 rounded-full text-[15px] font-semibold text-white bg-gradient-to-r from-[#8CF29E]/25 via-[#9EE7FF]/20 to-[#C2ADFF]/25 backdrop-blur-xl backdrop-saturate-150 border border-[#8CF29E]/45 hover:from-[#8CF29E]/35 hover:via-[#9EE7FF]/30 hover:to-[#C2ADFF]/35 hover:border-[#8CF29E]/70 active:scale-[0.99] transition-all shadow-[0_8px_32px_rgba(140,242,158,0.18),inset_0_1px_0_rgba(255,255,255,0.28)] whitespace-nowrap focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8CF29E]"
                >
                  Live Log Tracking (Account)
                </button>

                <button
                  type="button"
                  onClick={onUploadPage}
                  className="select-none w-full sm:w-auto min-w-[215px] min-h-[52px] px-7 py-3.5 rounded-full text-[15px] font-medium text-white bg-white/[0.07] backdrop-blur-xl backdrop-saturate-150 border border-white/25 hover:bg-white/[0.14] hover:border-white/45 active:scale-[0.99] transition-all shadow-[0_8px_32px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.2)] whitespace-nowrap focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  Upload &amp; Analyze Log
                </button>
              </div>

              <p className="mt-4 max-w-[490px] text-xs sm:text-[14px] text-white/80 leading-relaxed font-normal">
                Detect brute-force breaches, trace lateral movement, and stop data exfiltration before it
                leaves your vault. Real-time forensics and live log defense in one command center.
              </p>

              {/* Mode 1 & Mode 2 honest access note */}
              <div className="mt-3 inline-flex flex-wrap items-center justify-center gap-1.5 text-[11px] sm:text-xs text-white/60">
                <Lock className="w-3.5 h-3.5 text-[#8CF29E] shrink-0" aria-hidden="true" />
                <span>
                  Live Log Tracking requires an account. Uploaded files are analyzed locally in your browser.
                </span>
                <a
                  href="/legal/privacy"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/legal/privacy');
                  }}
                  className="text-[#9EE7FF] hover:underline font-medium"
                >
                  Privacy Policy
                </a>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* About Us Section — Clean Editorial Rows (No Cards / No Icons) */}
      <section
        id="about-vaultguard"
        className="relative z-20 border-t border-white/10 bg-[#050608] py-16 sm:py-24 px-4 sm:px-8"
      >
        <div className="max-w-5xl mx-auto">
          <div className="max-w-2xl pb-10 sm:pb-12">
            <p className="text-xs font-mono uppercase tracking-[0.2em] text-white/50">
              About VaultGuard
            </p>
            <h2
              className="mt-2.5 text-2xl sm:text-4xl font-medium tracking-tight text-white"
              style={{ fontFamily: '"Outfit", Inter, sans-serif' }}
            >
              Clear log forensics, built for privacy and speed.
            </h2>
            <p className="mt-3 text-sm sm:text-base text-white/65 leading-relaxed">
              Investigate uploaded server logs privately in your browser, or connect live servers for
              real-time threat detection and alerts.
            </p>
          </div>

          <div className="divide-y divide-white/10 border-t border-b border-white/10">
            <div className="py-7 sm:py-8 grid grid-cols-1 md:grid-cols-[72px_260px_1fr] gap-3 md:gap-8 items-baseline">
              <span className="font-mono text-xs text-white/40">01</span>
              <h3 className="text-base font-medium text-white">Browser Log Analysis</h3>
              <p className="text-sm text-white/65 leading-relaxed">
                Upload CSV or JSON server logs and analyze them directly inside your browser. Your
                files stay on your device, and results appear immediately.
              </p>
            </div>

            <div className="py-7 sm:py-8 grid grid-cols-1 md:grid-cols-[72px_260px_1fr] gap-3 md:gap-8 items-baseline">
              <span className="font-mono text-xs text-white/40">02</span>
              <h3 className="text-base font-medium text-white">Live Server Monitoring</h3>
              <p className="text-sm text-white/65 leading-relaxed">
                Connect your server with a private API key to send security events as they happen.
                Sensitive user details are masked automatically, and breach alerts arrive in real time.
              </p>
            </div>

            <div className="py-7 sm:py-8 grid grid-cols-1 md:grid-cols-[72px_260px_1fr] gap-3 md:gap-8 items-baseline">
              <span className="font-mono text-xs text-white/40">03</span>
              <h3 className="text-base font-medium text-white">Timeline &amp; Vault Mapping</h3>
              <p className="text-sm text-white/65 leading-relaxed">
                Trace the full attack sequence step by step, see which systems were affected, export
                clean incident reports, or revoke an API key in one click.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-20 border-t border-white/10 bg-[#030406] py-10 sm:py-12 px-4 sm:px-8">
        <div className="max-w-5xl mx-auto">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 pb-8 border-b border-white/10">
            <div className="space-y-2.5">
              <div className="flex items-center gap-3">
                <img
                  src="/favicon-192x192.png"
                  alt="VaultGuard logo"
                  className="w-10 h-10 sm:w-11 sm:h-11 object-contain"
                />
                <span
                  className="text-2xl sm:text-[26px] font-medium tracking-tight text-white leading-none"
                  style={{ fontFamily: '"Outfit", Inter, sans-serif' }}
                >
                  VaultGuard
                </span>
              </div>
              <p className="text-xs text-white/55 leading-relaxed max-w-xs">
                Local log forensics and real-time server threat monitoring.
              </p>
            </div>

            <div className="space-y-2.5">
              <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-white/45">
                Platform
              </p>
              <ul className="space-y-1.5 text-xs text-white/70">
                <li>
                  <button
                    type="button"
                    onClick={onUploadPage}
                    className="hover:text-white transition-colors"
                  >
                    Upload &amp; Analyze Log
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onLiveStreaming}
                    className="hover:text-white transition-colors"
                  >
                    Live Log Tracking (Account)
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection('about-vaultguard')}
                    className="hover:text-white transition-colors"
                  >
                    About VaultGuard
                  </button>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-white/45">
                Legal &amp; Trust
              </p>
              <ul className="space-y-1.5 text-xs text-white/70">
                <li>
                  <a
                    href="/legal/privacy"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate('/legal/privacy');
                    }}
                    className="hover:text-white transition-colors"
                  >
                    Privacy Policy
                  </a>
                </li>
                <li>
                  <a
                    href="/legal/terms"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate('/legal/terms');
                    }}
                    className="hover:text-white transition-colors"
                  >
                    Terms of Service
                  </a>
                </li>
                <li>
                  <a
                    href="/legal/data-security"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate('/legal/data-security');
                    }}
                    className="hover:text-white transition-colors"
                  >
                    Security &amp; Trust
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-white/50 text-center sm:text-left">
            <span>© {new Date().getFullYear()} VaultGuard. Cyber Forensics &amp; Log Defense.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
