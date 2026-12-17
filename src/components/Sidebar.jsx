import { useEffect, useState } from 'react';
import { Home, BarChart2, AlignJustify, FileText, Settings, Menu, X } from 'lucide-react';
import BrandLogo from './BrandLogo';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: Home },
  { id: 'analytics', label: 'Analytics', icon: BarChart2 },
  { id: 'logs', label: 'Logs', icon: AlignJustify },
  { id: 'reports', label: 'Reports', icon: FileText },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({ activeTab, onSelectTab }) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (!drawerOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [drawerOpen]);

  const handleSelect = (id) => {
    onSelectTab(id);
    setDrawerOpen(false);
  };

  return (
    <>
<<<<<<< HEAD
      {/* Mobile & Tablet (<1024px) top bar */}
      <div className="lg:hidden bg-sidebar text-white px-4 py-2.5 flex items-center justify-between sticky top-0 z-30 border-b border-white/10">
        <span className="font-brand text-2xl tracking-tight text-white">VaultGuard</span>
=======
      {/* Mobile / Tablet top bar */}
      <div className="md:hidden bg-sidebar text-white px-4 py-3 flex items-center justify-between sticky top-0 z-30 border-b border-white/10">
        <span className="font-brand text-2xl tracking-tight text-white inline-flex items-center gap-2.5">
          <BrandLogo className="w-7 h-7" />
          <span>VaultGuard</span>
        </span>
>>>>>>> d2f1da9b831cb16763db6f9debf113a8df7f62a4
        <button
          type="button"
          onClick={() => setDrawerOpen((prev) => !prev)}
          aria-expanded={drawerOpen}
          aria-controls="mobile-sidebar-drawer"
          aria-label={drawerOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-stone hover:text-white hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sienna"
        >
          {drawerOpen ? (
            <X className="w-5 h-5" aria-hidden="true" />
          ) : (
            <Menu className="w-5 h-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Off-canvas dark backdrop overlay (<1024px) */}
      <div
        aria-hidden="true"
        onClick={() => setDrawerOpen(false)}
        className={`lg:hidden fixed inset-0 z-40 bg-black/55 backdrop-blur-[1px] transition-opacity duration-200 ${
          drawerOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* Off-canvas slide-in drawer (<1024px) */}
      <aside
        id="mobile-sidebar-drawer"
        aria-label="Mobile navigation"
        aria-hidden={!drawerOpen}
        className={`lg:hidden fixed inset-y-0 left-0 z-50 w-[240px] bg-sidebar text-white flex flex-col shadow-modal transform transition-transform duration-200 ease-out ${
          drawerOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="px-5 py-4 flex items-center justify-between border-b border-white/10">
          <span className="font-brand text-2xl tracking-tight text-white leading-none">
            VaultGuard
          </span>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close navigation drawer"
            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg text-stone hover:text-white hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sienna"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <nav className="pt-3 flex-1 overflow-y-auto" aria-label="Drawer sections">
          <ul className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    tabIndex={drawerOpen ? 0 : -1}
                    onClick={() => handleSelect(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full min-h-[44px] flex items-center gap-3.5 px-6 py-3 text-[15px] font-medium transition-colors text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-white ${
                      isActive
                        ? 'bg-sienna text-white'
                        : 'text-[#D6CFC7] hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <Icon className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>

      {/* Desktop (>=1024px) always-visible fixed 240px left sidebar */}
      <aside
        aria-label="Main navigation"
        className="hidden lg:flex lg:flex-col lg:w-[240px] shrink-0 bg-sidebar text-white min-h-screen sticky top-0 h-screen select-none"
      >
        <div className="px-6 pt-6 pb-5 border-b border-white/10">
          <span className="font-brand text-[26px] tracking-tight text-white leading-none flex items-center gap-2.5">
            <BrandLogo className="w-8 h-8" />
            <span>VaultGuard</span>
          </span>
        </div>
        <nav className="pt-4 flex-1" aria-label="Primary sections">
          <ul className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full flex items-center gap-3.5 px-6 py-3 text-[15px] font-medium transition-colors text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-white ${
                      isActive
                        ? 'bg-sienna text-white'
                        : 'text-[#D6CFC7] hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <Icon className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>
    </>
  );
}
