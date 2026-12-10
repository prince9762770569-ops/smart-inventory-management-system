import {
  AlertTriangle,
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  History,
  LayoutDashboard,
  Package,
  RotateCcw,
  X,
} from 'lucide-react';
import { NavSection } from '../types/inventory';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  lowStockCount: number;
  onResetSampleData: () => void;
}

interface NavItemConfig {
  id: NavSection;
  label: string;
  icon: typeof LayoutDashboard;
}

const NAV_ITEMS: NavItemConfig[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'stock-movement', label: 'Stock Movement', icon: ArrowLeftRight },
  { id: 'low-stock', label: 'Low Stock', icon: AlertTriangle },
  { id: 'movement-history', label: 'Movement History', icon: History },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  lowStockCount,
  onResetSampleData,
}: SidebarProps) {
  const handleNavClick = (section: NavSection) => {
    onSelectSection(section);
    onCloseMobile();
  };

  const sidebarContent = (isMobile: boolean) => {
    const isCompact = !isMobile && collapsed;

    return (
      <div className="flex h-full flex-col bg-[#0F2547] text-slate-100 select-none">
        {/* Brand Header */}
        <div
          className={`flex items-center border-b border-white/10 h-16 shrink-0 ${
            isCompact ? 'justify-center px-3' : 'justify-between px-4'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#1E3A8A] border border-white/15 text-white">
              <GraduationCap className="h-5 w-5" aria-hidden="true" />
            </div>
            {!isCompact && (
              <div className="min-w-0">
                <p className="text-sm font-semibold tracking-tight text-white truncate">
                  Smart Inventory
                </p>
                <p className="text-[11px] text-slate-300 truncate">
                  GLA Campus Store
                </p>
              </div>
            )}
          </div>

          {isMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
              aria-label="Close navigation menu"
            >
              <X className="h-5 w-5" />
            </button>
          ) : (
            !isCompact && (
              <button
                type="button"
                onClick={onToggleCollapse}
                className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
                aria-label="Collapse sidebar"
                title="Collapse sidebar"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            )
          )}
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Main navigation">
          {isCompact && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="mb-3 flex w-full items-center justify-center rounded-lg p-2 text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
              aria-label="Expand sidebar"
              title="Expand sidebar"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          )}

          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            const showLowStockCount = item.id === 'low-stock' && lowStockCount > 0;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                title={isCompact ? item.label : undefined}
                aria-current={isActive ? 'page' : undefined}
                className={`group flex w-full items-center rounded-lg text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                  isCompact ? 'justify-center px-2 py-2.5' : 'justify-between px-3 py-2.5'
                } ${
                  isActive
                    ? 'bg-[#1D4ED8] text-white shadow-sm'
                    : 'text-slate-200 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-white' : 'text-slate-300 group-hover:text-white'
                    }`}
                    aria-hidden="true"
                  />
                  {!isCompact && (
                    <span className="truncate whitespace-nowrap">{item.label}</span>
                  )}
                </span>

                {!isCompact && showLowStockCount && (
                  <span
                    className={`ml-2 font-mono text-xs tabular-nums whitespace-nowrap shrink-0 ${
                      isActive ? 'text-amber-200 font-semibold' : 'text-amber-300 font-semibold'
                    }`}
                  >
                    {lowStockCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Institution Footer & Sample Reset */}
        <div className="border-t border-white/10 p-3 space-y-2.5 shrink-0">
          <button
            type="button"
            onClick={onResetSampleData}
            title={isCompact ? 'Reset Sample Data' : undefined}
            className={`flex w-full items-center rounded-lg text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white transition-colors ${
              isCompact ? 'justify-center p-2' : 'gap-2.5 px-3 py-2'
            }`}
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {!isCompact && <span className="whitespace-nowrap">Reset Sample Data</span>}
          </button>

          {!isCompact && (
            <div className="px-3 pt-1 pb-0.5 text-[11px] leading-relaxed text-slate-400">
              <p className="font-medium text-slate-300">Dept. of CEA</p>
              <p>GLA University, Mathura</p>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 border-r border-slate-200 transition-all duration-200 ${
          collapsed ? 'w-[76px]' : 'w-[260px]'
        }`}
      >
        <div className="sticky top-0 h-screen">{sidebarContent(false)}</div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-[270px] max-w-[85vw] h-full shadow-2xl">
            {sidebarContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
