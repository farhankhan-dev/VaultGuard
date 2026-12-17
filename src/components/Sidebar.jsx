import { useState } from 'react';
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
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSelect = (id) => {
    onSelectTab(id);
    setMobileOpen(false);
  };

  return (
    <>
      {/* Mobile / Tablet top bar */}
      <div className="md:hidden bg-sidebar text-white px-4 py-3 flex items-center justify-between sticky top-0 z-30 border-b border-white/10">
        <span className="font-brand text-2xl tracking-tight text-white inline-flex items-center gap-2.5">
          <BrandLogo className="w-7 h-7" />
          <span>VaultGuard</span>
        </span>
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-sidebar-nav"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="p-2 rounded-md text-stone hover:text-white hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sienna"
        >
          {mobileOpen ? <X className="w-5 h-5" aria-hidden="true" /> : <Menu className="w-5 h-5" aria-hidden="true" />}
        </button>
      </div>

      {/* Mobile collapsible drawer */}
      {mobileOpen && (
        <nav
          id="mobile-sidebar-nav"
          aria-label="Mobile navigation"
          className="md:hidden bg-sidebar text-white border-b border-white/10 py-2 sticky top-[53px] z-20"
        >
          <ul className="space-y-0.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full flex items-center gap-3.5 px-5 py-3 text-sm font-medium transition-colors text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-white ${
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
      )}

      {/* Desktop fixed left dark sidebar */}
      <aside
        aria-label="Main navigation"
        className="hidden md:flex md:flex-col md:w-56 lg:w-60 shrink-0 bg-sidebar text-white min-h-screen sticky top-0 h-screen select-none"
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
