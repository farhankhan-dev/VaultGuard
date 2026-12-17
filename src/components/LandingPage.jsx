import { useEffect, useRef, useState } from 'react';
import { AlertCircle, ChevronDown, Lock, ShieldCheck, Cpu, X } from 'lucide-react';

export default function LandingPage({
  onLiveStreaming,
  onFileSelected,
  onNavigate,
  uploadError,
  onDismissError,
  isParsing,
}) {
  const fileInputRef = useRef(null);
  const legalMenuRef = useRef(null);
  const [legalMenuOpen, setLegalMenuOpen] = useState(false);

  useEffect(() => {
    const handleOutside = (event) => {
      if (legalMenuRef.current && !legalMenuRef.current.contains(event.target)) {
        setLegalMenuOpen(false);
      }
    };
    const handleEsc = (event) => {
      if (event.key === 'Escape') setLegalMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const handleUploadClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    if (file) {
      onFileSelected(file);
    }
  };

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div
      id="top"
      className="vg-dark-surface min-h-screen w-full bg-[#000000] text-white relative overflow-x-hidden flex flex-col"
    >
      {/* Above-the-fold Hero Viewport matching reference screenshot structure */}
      <div className="min-h-screen w-full relative flex flex-col justify-between overflow-hidden">
        {/* Exact coordinate-matched twisting ribbons & subtle top-right hairline from reference */}
        <svg
          viewBox="0 0 1054 708"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full z-10"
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

        {/* Top translucent pill navbar: VaultGuard text left | Home, About Us, Legal center | Folder Logo right */}
        <header className="relative z-40 w-full max-w-[1200px] mx-auto px-4 sm:px-8 pt-5 sm:pt-7 shrink-0">
          <nav
            aria-label="Primary landing navigation"
            className="w-full rounded-full border border-white/15 bg-[#0A0B0E]/85 backdrop-blur-md px-6 sm:px-9 py-3 grid grid-cols-[auto_1fr_auto] items-center gap-4 sm:gap-6"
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

            {/* Center navigation: Home, About Us, Legal */}
            <div className="flex items-center justify-center gap-6 sm:gap-10 text-xs sm:text-sm font-normal text-white/80">
              <button
                type="button"
                onClick={() => scrollToSection('top')}
                className="hover:text-white transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#8CF29E] rounded px-1 py-1"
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
                    className="absolute right-0 sm:left-1/2 sm:-translate-x-1/2 mt-3 w-52 rounded-xl border border-white/15 bg-[#0F1117]/95 backdrop-blur-lg shadow-modal py-1.5 z-50"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setLegalMenuOpen(false);
                        onNavigate('/legal/privacy');
                      }}
                      className="w-full text-left px-4 py-2 text-xs sm:text-sm text-white/85 hover:bg-white/10 hover:text-white"
                    >
                      Privacy Policy
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setLegalMenuOpen(false);
                        onNavigate('/legal/terms');
                      }}
                      className="w-full text-left px-4 py-2 text-xs sm:text-sm text-white/85 hover:bg-white/10 hover:text-white"
                    >
                      Terms of Service
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setLegalMenuOpen(false);
                        onNavigate('/legal/data-security');
                      }}
                      className="w-full text-left px-4 py-2 text-xs sm:text-sm text-white/85 hover:bg-white/10 hover:text-white"
                    >
                      Security & Trust
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Right side logo from public folder */}
            <div className="flex items-center justify-end">
              <img
                src="/favicon-192x192.png"
                alt="VaultGuard logo"
                className="w-8 h-8 sm:w-9 sm:h-9 object-contain shrink-0"
              />
            </div>
          </nav>
        </header>

        {/* Main Hero Composition — Exact Reference Structure */}
        <main className="relative z-20 flex-1 flex flex-col items-center justify-center w-full max-w-[1160px] mx-auto px-4 pt-6 sm:pt-8 pb-6 sm:pb-8">
          <div className="relative w-full max-w-[960px] flex flex-col items-center">
            {/* 3-line background headline behind hooded person matching exact reference Questrial geometry & color mix */}
            <div
              className="relative z-10 text-center w-full pointer-events-none select-none"
              style={{ fontFamily: '"Questrial", "Outfit", sans-serif' }}
            >
              <h1
                className="inline-block mx-auto font-normal tracking-[-0.02em] leading-[0.98] bg-clip-text text-transparent"
                style={{
                  backgroundImage:
                    'linear-gradient(90deg, #7EE493 0%, #65E0CD 18%, #5BD2E7 32%, #64C8EC 44%, #9AB0D3 54%, #C5C1EB 64%, #E2E0F0 78%, #F0F0F2 100%)',
                }}
              >
                <span className="block text-[clamp(36px,6.1vw,88px)]">Real-Time</span>
                <span className="block text-[clamp(38px,6.5vw,92px)] uppercase tracking-[0.01em]">
                  LOG FORENSICS
                </span>
                <span className="block text-[clamp(34px,5.9vw,84px)]">Threat Defense</span>
              </h1>
            </div>

            {/* Full unbroken hooded figure + hands + silver chain */}
            <div className="relative z-20 -mt-[14%] sm:-mt-[148px] md:-mt-[172px] w-[min(90vw,510px)] flex justify-center pointer-events-none">
              <img
                src="/hero-person.png"
                alt="Hooded figure breaking a steel chain"
                className="w-full h-auto object-contain block"
              />
            </div>

            {/* Buttons & Quote positioned cleanly BELOW the horizontal chain */}
            <div className="relative z-30 mt-3 sm:-mt-[76px] md:-mt-[82px] w-full flex flex-col items-center text-center px-2">
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 w-full max-w-[420px]">
                <button
                  type="button"
                  onClick={onLiveStreaming}
                  className="select-none w-full sm:w-auto min-w-[185px] min-h-[44px] px-6 py-2.5 rounded-full text-sm font-semibold text-[#0B0D12] bg-gradient-to-r from-[#8CF29E] via-[#B4E4E8] to-[#C2ADFF] hover:brightness-105 active:scale-[0.99] transition-all shadow-[0_0_24px_rgba(140,242,158,0.22)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8CF29E]"
                >
                  Live Log Tracking
                </button>

                <button
                  type="button"
                  onClick={handleUploadClick}
                  disabled={isParsing}
                  className="select-none w-full sm:w-auto min-w-[165px] min-h-[44px] px-6 py-2.5 rounded-full text-sm font-medium text-white bg-black/85 border border-white/30 hover:border-white/60 hover:bg-white/10 active:scale-[0.99] transition-all backdrop-blur-sm disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  {isParsing ? 'Analyzing logs…' : 'Upload Log File'}
                </button>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.json"
                  onChange={handleFileChange}
                  aria-label="Upload CSV or JSON log file"
                  className="sr-only"
                />
              </div>

              {uploadError && (
                <div
                  role="alert"
                  className="mt-3 max-w-md w-full flex items-center justify-between gap-2.5 rounded-xl border border-red-400/50 bg-red-950/75 px-4 py-2 text-xs sm:text-sm text-red-200 backdrop-blur-md"
                >
                  <div className="flex items-center gap-2 text-left">
                    <AlertCircle className="w-4 h-4 shrink-0 text-red-400" aria-hidden="true" />
                    <span>{uploadError}</span>
                  </div>
                  <button
                    type="button"
                    onClick={onDismissError}
                    aria-label="Dismiss error"
                    className="p-1 rounded hover:bg-white/10 shrink-0"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              )}

              <p className="mt-4 max-w-[490px] text-xs sm:text-[14px] text-white/80 leading-relaxed font-normal">
                Detect brute-force breaches, trace lateral movement, and stop data exfiltration before it
                leaves your vault. Real-time forensics and live log defense in one command center.
              </p>

              {/* Mode 1 client-side privacy reassurance badge */}
              <div className="mt-3 inline-flex flex-wrap items-center justify-center gap-1.5 text-[11px] sm:text-xs text-white/60">
                <Lock className="w-3.5 h-3.5 text-[#8CF29E] shrink-0" aria-hidden="true" />
                <span>Processed locally in your browser. Your log file is never uploaded to any server.</span>
                <button
                  type="button"
                  onClick={() => onNavigate('/legal/privacy')}
                  className="text-[#9EE7FF] hover:underline font-medium"
                >
                  Privacy Policy
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* About Us Section */}
      <section
        id="about-vaultguard"
        className="relative z-20 border-t border-white/10 bg-[#050608] py-16 sm:py-20 px-4 sm:px-8"
      >
        <div className="max-w-5xl mx-auto space-y-10">
          <div className="max-w-2xl">
            <p className="text-xs font-mono uppercase tracking-[0.2em] text-[#8CF29E]">
              About VaultGuard
            </p>
            <h2
              className="mt-2 text-2xl sm:text-4xl font-medium tracking-tight text-white"
              style={{ fontFamily: '"Outfit", Inter, sans-serif' }}
            >
              Privacy-first log forensics and zero-trust live monitoring.
            </h2>
            <p className="mt-3 text-sm sm:text-base text-white/70 leading-relaxed">
              VaultGuard separates instant offline investigation from authenticated live defense—so
              sensitive server logs stay in your control at every step.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-6 space-y-2.5">
              <Cpu className="w-5 h-5 text-[#8CF29E]" aria-hidden="true" />
              <h3 className="text-base font-semibold text-white">Mode 1: Local Web Worker</h3>
              <p className="text-xs sm:text-sm text-white/70 leading-relaxed">
                Upload CSV or JSON logs directly in your browser. Parsing, sliding-window brute-force
                detection, and threat heat scoring run locally with zero server upload.
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-6 space-y-2.5">
              <ShieldCheck className="w-5 h-5 text-[#9EE7FF]" aria-hidden="true" />
              <h3 className="text-base font-semibold text-white">Mode 2: Zero-Trust /ingest</h3>
              <p className="text-xs sm:text-sm text-white/70 leading-relaxed">
                Push whitelisted security events over HTTPS using SHA-256 hashed API keys with
                automatic PII masking and per-user WebSocket stream isolation.
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-6 space-y-2.5">
              <Lock className="w-5 h-5 text-[#C4B5FD]" aria-hidden="true" />
              <h3 className="text-base font-semibold text-white">Instant Audit & Control</h3>
              <p className="text-xs sm:text-sm text-white/70 leading-relaxed">
                Inspect attack timelines, isolate compromised vault targets, export sanitized JSON/CSV
                reports, or revoke forwarder API keys in one click.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Minimal Legal Footer */}
      <footer className="relative z-20 border-t border-white/10 bg-[#000000] py-6 px-4 sm:px-8">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/60">
          <span>© {new Date().getFullYear()} VaultGuard. Cyber Forensics & Log Defense.</span>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => onNavigate('/legal/privacy')}
              className="hover:text-white transition-colors"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/legal/terms')}
              className="hover:text-white transition-colors"
            >
              Terms of Service
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/legal/data-security')}
              className="hover:text-white transition-colors"
            >
              Security & Trust
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
