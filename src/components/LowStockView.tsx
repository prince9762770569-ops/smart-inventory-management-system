import { useMemo } from 'react';
import { AlertTriangle, ArrowDownLeft, CheckCircle2, PackageCheck } from 'lucide-react';
import { Product } from '../types/inventory';
import { formatCurrency, formatInteger } from '../utils/formatters';

interface LowStockViewProps {
  products: Product[];
  onRestockProduct: (productId: string) => void;
  onGoToProducts: () => void;
}

export function LowStockView({
  products,
  onRestockProduct,
  onGoToProducts,
}: LowStockViewProps) {
  const lowStockItems = useMemo(() => {
    return products
      .filter((p) => p.availableQuantity <= p.reorderLevel)
      .sort((a, b) => a.availableQuantity - b.availableQuantity);
  }, [products]);

  const outOfStockCount = lowStockItems.filter(
    (p) => p.availableQuantity === 0
  ).length;

  const estimatedRestockBudget = useMemo(() => {
    return lowStockItems.reduce((sum, item) => {
      const targetQty = Math.max(item.reorderLevel * 2, item.reorderLevel + 10);
      const unitsNeeded = Math.max(0, targetQty - item.availableQuantity);
      return sum + unitsNeeded * item.purchasePrice;
    }, 0);
  }, [lowStockItems]);

  return (
    <div className="space-y-5">
      {/* Summary Header */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Items Requiring Restock</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-amber-700">
            {formatInteger(lowStockItems.length)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            At or below configured reorder threshold
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Critical Out of Stock</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-red-700">
            {formatInteger(outOfStockCount)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Products with zero available units
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">
            Suggested Replenishment Estimate
          </p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {formatCurrency(estimatedRestockBudget)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Based on 2x reorder level target at purchase price
          </p>
        </div>
      </section>

      {/* Low Stock Alert Table */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <AlertTriangle
              className={`h-5 w-5 shrink-0 ${
                lowStockItems.length > 0 ? 'text-amber-600' : 'text-emerald-600'
              }`}
              aria-hidden="true"
            />
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Low Stock Alert Queue
              </h2>
              <p className="text-xs text-slate-500">
                Prioritized from lowest available quantity to highest
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onGoToProducts}
            className="self-start sm:self-auto rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            Manage Reorder Levels
          </button>
        </div>

        {lowStockItems.length === 0 ? (
          <div className="p-12 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <PackageCheck className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="mt-3 text-sm font-semibold text-slate-900">
              Zero Low Stock Alerts
            </h3>
            <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
              All campus stationery products currently exceed their reorder thresholds.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-5">Product Name</th>
                  <th className="py-3 px-4 whitespace-nowrap">SKU & ID</th>
                  <th className="py-3 px-4 whitespace-nowrap">Category</th>
                  <th className="py-3 px-4 whitespace-nowrap">Alert Severity</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Available Qty</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Reorder Level</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Shortfall</th>
                  <th className="py-3 px-5 text-right whitespace-nowrap">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {lowStockItems.map((item) => {
                  const isOut = item.availableQuantity === 0;
                  const shortfall = Math.max(
                    0,
                    item.reorderLevel - item.availableQuantity
                  );

                  return (
                    <tr
                      key={item.id}
                      className={
                        isOut
                          ? 'bg-red-50/60 hover:bg-red-50 transition-colors'
                          : 'bg-amber-50/40 hover:bg-amber-50/70 transition-colors'
                      }
                    >
                      <td className="py-3.5 px-5 min-w-[220px]">
                        <p className="font-semibold text-slate-900">{item.name}</p>
                        <p className="text-xs text-slate-500 mt-0.5 font-mono">
                          Unit cost: {formatCurrency(item.purchasePrice)}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                        <div>{item.sku}</div>
                        <div className="text-slate-400">{item.id}</div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {item.category}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                            isOut ? 'text-red-700' : 'text-amber-700'
                          }`}
                        >
                          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                          {isOut ? 'Critical · Out of Stock' : 'Warning · Below Reorder'}
                        </span>
                      </td>
                      <td
                        className={`py-3.5 px-4 text-right font-mono font-bold tabular-nums whitespace-nowrap ${
                          isOut ? 'text-red-700' : 'text-amber-800'
                        }`}
                      >
                        {formatInteger(item.availableQuantity)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        {formatInteger(item.reorderLevel)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                        {shortfall === 0 ? 'At threshold' : `-${formatInteger(shortfall)}`}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onRestockProduct(item.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2547] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1E3A8A] transition-colors whitespace-nowrap shrink-0"
                        >
                          <ArrowDownLeft className="h-3.5 w-3.5" aria-hidden="true" />
                          Restock IN
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {lowStockItems.length > 0 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-slate-200 bg-slate-50 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              Clicking Restock IN opens the Stock Movement form pre-filled for that SKU.
            </span>
            <span className="font-mono tabular-nums">
              {lowStockItems.length} alert{lowStockItems.length === 1 ? '' : 's'}
            </span>
          </div>
        )}
      </section>
    </div>
  );
}
