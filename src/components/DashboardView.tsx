import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Boxes,
  Package,
  Plus,
} from 'lucide-react';
import {
  DashboardMetrics,
  MovementType,
  NavSection,
  Product,
  StockMovement,
} from '../types/inventory';
import {
  formatCurrency,
  formatDateTime,
  formatInteger,
} from '../utils/formatters';
import { InventoryChart } from './InventoryChart';

interface DashboardViewProps {
  metrics: DashboardMetrics;
  products: Product[];
  movements: StockMovement[];
  onNavigate: (section: NavSection) => void;
  onOpenAddProduct: () => void;
  onQuickStockAction: (type: MovementType, productId?: string) => void;
}

export function DashboardView({
  metrics,
  products,
  movements,
  onNavigate,
  onOpenAddProduct,
  onQuickStockAction,
}: DashboardViewProps) {
  const lowStockProducts = products
    .filter((p) => p.availableQuantity <= p.reorderLevel)
    .sort((a, b) => a.availableQuantity - b.availableQuantity);

  const recentMovements = movements.slice(0, 6);

  const statCards = [
    {
      label: 'Total Products',
      value: formatInteger(metrics.totalProducts),
      subtext: `Inventory value ${formatCurrency(metrics.totalInventoryValue)}`,
      icon: Package,
      accent: 'text-[#0F2547]',
      bg: 'bg-slate-100',
    },
    {
      label: 'Total Stock Quantity',
      value: formatInteger(metrics.totalStockQuantity),
      subtext: 'Units currently in store',
      icon: Boxes,
      accent: 'text-[#1E3A8A]',
      bg: 'bg-blue-50',
    },
    {
      label: 'Low Stock Products',
      value: formatInteger(metrics.lowStockProductsCount),
      subtext:
        metrics.outOfStockCount > 0
          ? `${metrics.outOfStockCount} out of stock`
          : 'At or below reorder level',
      icon: AlertTriangle,
      accent: metrics.lowStockProductsCount > 0 ? 'text-amber-700' : 'text-emerald-700',
      bg: metrics.lowStockProductsCount > 0 ? 'bg-amber-50' : 'bg-emerald-50',
    },
    {
      label: 'Total Stock IN',
      value: formatInteger(metrics.totalStockIn),
      subtext: 'Cumulative units received',
      icon: ArrowDownLeft,
      accent: 'text-emerald-700',
      bg: 'bg-emerald-50',
    },
    {
      label: 'Total Stock OUT',
      value: formatInteger(metrics.totalStockOut),
      subtext: 'Cumulative units issued',
      icon: ArrowUpRight,
      accent: 'text-red-700',
      bg: 'bg-red-50',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Quick Action Bar */}
      <section
        aria-label="Quick Actions"
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-xs"
      >
        <div>
          <h1 className="text-lg font-semibold text-slate-900">
            Campus Stationery Operations
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Department of Computer Engineering and Applications · GLA University
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenAddProduct}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2547] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1E3A8A] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Product
          </button>

          <button
            type="button"
            onClick={() => onQuickStockAction(MovementType.IN)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowDownLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Stock IN
          </button>

          <button
            type="button"
            onClick={() => onQuickStockAction(MovementType.OUT)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowUpRight className="h-3.5 w-3.5 text-red-600" aria-hidden="true" />
            Stock OUT
          </button>

          <button
            type="button"
            onClick={() => onNavigate('low-stock')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 transition-colors whitespace-nowrap shrink-0"
          >
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            Low Stock ({metrics.lowStockProductsCount})
          </button>
        </div>
      </section>

      {/* 5 Core KPI Metric Cards */}
      <section
        aria-label="Inventory summary metrics"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4"
      >
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500">
                  {card.label}
                </span>
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${card.bg} ${card.accent}`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
              </div>
              <div className="mt-3">
                <p className="text-2xl font-bold tracking-tight text-slate-900 font-mono tabular-nums">
                  {card.value}
                </p>
                <p className="mt-1 text-xs text-slate-500 truncate">
                  {card.subtext}
                </p>
              </div>
            </div>
          );
        })}
      </section>

      {/* Main Content Grid: Chart + Low Stock Notifications */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2">
          <InventoryChart products={products} movements={movements} />
        </div>

        {/* Low Stock Notifications Panel */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Low Stock Notifications
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Items at or below reorder threshold
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('low-stock')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E3A8A] hover:underline whitespace-nowrap shrink-0"
            >
              View All
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {lowStockProducts.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8 px-4 rounded-lg bg-slate-50 border border-slate-100">
              <p className="text-sm font-medium text-slate-800">
                All stock levels are healthy
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Every stationery item is currently above its reorder level.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 flex-1">
              {lowStockProducts.slice(0, 5).map((item) => {
                const isOut = item.availableQuantity === 0;
                return (
                  <li
                    key={item.id}
                    className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {item.name}
                      </p>
                      <div className="mt-0.5 flex items-center gap-2 text-xs font-mono tabular-nums">
                        <span
                          className={`font-semibold ${
                            isOut ? 'text-red-700' : 'text-amber-700'
                          }`}
                        >
                          {isOut ? 'Out of Stock (0)' : `${item.availableQuantity} left`}
                        </span>
                        <span className="text-slate-300" aria-hidden="true">/</span>
                        <span className="text-slate-500">
                          Reorder at {item.reorderLevel}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onQuickStockAction(MovementType.IN, item.id)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F2547] hover:bg-slate-50 hover:border-slate-300 transition-colors whitespace-nowrap shrink-0"
                    >
                      Restock
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* Recent Stock Movements Table */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-200">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Recent Stock Movements
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Latest incoming deliveries and outgoing store transactions
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('movement-history')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E3A8A] hover:underline whitespace-nowrap shrink-0"
          >
            Full History
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {recentMovements.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm font-medium text-slate-800">
              No stock movements recorded yet
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Record a Stock IN or Stock OUT entry to see transaction activity.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-5 whitespace-nowrap">Transaction ID</th>
                  <th className="py-2.5 px-4">Product</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Type</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Quantity</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Reference</th>
                  <th className="py-2.5 px-5 text-right whitespace-nowrap">Date & Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {recentMovements.map((m) => {
                  const isIn = m.type === MovementType.IN;
                  const { date, time } = formatDateTime(m.createdAt);

                  return (
                    <tr
                      key={m.transactionId}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-3 px-5 font-mono text-xs text-slate-600 whitespace-nowrap tabular-nums">
                        {m.transactionId}
                      </td>
                      <td className="py-3 px-4 min-w-[200px]">
                        <p className="font-medium text-slate-900 truncate max-w-xs">
                          {m.productName}
                        </p>
                        <p className="text-xs font-mono text-slate-500">{m.sku}</p>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-semibold ${
                            isIn ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {isIn ? (
                            <ArrowDownLeft className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          {isIn ? 'Stock IN' : 'Stock OUT'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums whitespace-nowrap text-slate-900">
                        {isIn ? `+${m.quantity}` : `-${m.quantity}`}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                        {m.referenceNumber}
                      </td>
                      <td className="py-3 px-5 text-right text-xs text-slate-500 whitespace-nowrap tabular-nums">
                        {date} · {time}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
