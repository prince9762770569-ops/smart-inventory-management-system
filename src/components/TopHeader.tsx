import { Menu, Plus, ArrowLeftRight } from 'lucide-react';
import { NavSection } from '../types/inventory';

interface TopHeaderProps {
  activeSection: NavSection;
  onOpenMobileMenu: () => void;
  onOpenAddProduct: () => void;
  onGoToMovement: () => void;
}

const SECTION_META: Record<NavSection, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Dashboard',
    subtitle: 'Overview of stationery stock levels, inflows, outflows, and alerts',
  },
  products: {
    title: 'Products Catalog',
    subtitle: 'Manage campus stationery SKUs, pricing, quantities, and reorder thresholds',
  },
  'stock-movement': {
    title: 'Stock Movement',
    subtitle: 'Record Stock IN deliveries and Stock OUT counter or department issues',
  },
  'low-stock': {
    title: 'Low Stock Alerts',
    subtitle: 'Products at or below their reorder level requiring restock attention',
  },
  'movement-history': {
    title: 'Movement History',
    subtitle: 'Audit trail of all inventory transactions with search and filters',
  },
};

export function TopHeader({
  activeSection,
  onOpenMobileMenu,
  onOpenAddProduct,
  onGoToMovement,
}: TopHeaderProps) {
  const meta = SECTION_META[activeSection];

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
      {/* Left: Mobile toggle + Breadcrumb / Page title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="hidden sm:inline whitespace-nowrap">Smart Inventory Management System</span>
            <span className="hidden sm:inline" aria-hidden="true">/</span>
            <span className="font-medium text-slate-700 truncate">{meta.title}</span>
          </div>
          <p className="hidden md:block text-xs text-slate-500 truncate mt-0.5">
            {meta.subtitle}
          </p>
        </div>
      </div>

      {/* Right: Primary quick actions */}
      <div className="flex items-center gap-2.5 shrink-0">
        {activeSection !== 'stock-movement' && (
          <button
            type="button"
            onClick={onGoToMovement}
            className="hidden sm:inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeftRight className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            Record Movement
          </button>
        )}

        <button
          type="button"
          onClick={onOpenAddProduct}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0F2547] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E3A8A] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add Product
        </button>
      </div>
    </header>
  );
}
