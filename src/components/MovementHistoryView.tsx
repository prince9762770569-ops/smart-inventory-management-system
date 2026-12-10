import { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Download,
  Plus,
  Search,
} from 'lucide-react';
import { MovementType, StockMovement } from '../types/inventory';
import {
  downloadCsv,
  formatDateTime,
  formatInteger,
  formatShortDate,
} from '../utils/formatters';

interface MovementHistoryViewProps {
  movements: StockMovement[];
  onRecordMovement: () => void;
}

type TypeFilter = 'ALL' | MovementType;
type DateRangeFilter = 'all' | 'today' | '7d' | '30d';

export function MovementHistoryView({
  movements,
  onRecordMovement,
}: MovementHistoryViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('ALL');
  const [dateRange, setDateRange] = useState<DateRangeFilter>('all');

  const filteredMovements = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}`;

    const cutoffDate = (days: number) => {
      const d = new Date();
      d.setDate(d.getDate() - days);
      d.setHours(0, 0, 0, 0);
      return d.getTime();
    };

    return movements.filter((m) => {
      const matchesQuery =
        !q ||
        m.transactionId.toLowerCase().includes(q) ||
        m.productName.toLowerCase().includes(q) ||
        m.sku.toLowerCase().includes(q) ||
        m.referenceNumber.toLowerCase().includes(q) ||
        (m.notes && m.notes.toLowerCase().includes(q));

      const matchesType = typeFilter === 'ALL' || m.type === typeFilter;

      let matchesDate = true;
      if (dateRange === 'today') {
        matchesDate = m.date === todayStr;
      } else if (dateRange === '7d') {
        const mTime = new Date(`${m.date}T00:00:00`).getTime();
        matchesDate = mTime >= cutoffDate(7);
      } else if (dateRange === '30d') {
        const mTime = new Date(`${m.date}T00:00:00`).getTime();
        matchesDate = mTime >= cutoffDate(30);
      }

      return matchesQuery && matchesType && matchesDate;
    });
  }, [movements, searchQuery, typeFilter, dateRange]);

  const summary = useMemo(() => {
    const totalIn = filteredMovements
      .filter((m) => m.type === MovementType.IN)
      .reduce((sum, m) => sum + m.quantity, 0);
    const totalOut = filteredMovements
      .filter((m) => m.type === MovementType.OUT)
      .reduce((sum, m) => sum + m.quantity, 0);
    return { totalIn, totalOut };
  }, [filteredMovements]);

  const handleExportCsv = () => {
    downloadCsv(
      'gla-stationery-movement-history.csv',
      [
        'Transaction ID',
        'Product ID',
        'Product Name',
        'SKU',
        'Movement Type',
        'Quantity',
        'Balance After',
        'Reference Number',
        'Movement Date',
        'Recorded Timestamp',
        'Notes',
      ],
      filteredMovements.map((m) => [
        m.transactionId,
        m.productId,
        m.productName,
        m.sku,
        m.type === MovementType.IN ? 'Stock IN' : 'Stock OUT',
        m.quantity,
        m.balanceAfter,
        m.referenceNumber,
        m.date,
        m.createdAt,
        m.notes || '',
      ])
    );
  };

  return (
    <div className="space-y-5">
      {/* Search & Filters */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Transaction ID, Product, SKU, or Reference..."
              aria-label="Search movement history"
              className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as DateRangeFilter)}
              aria-label="Filter by date range"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            >
              <option value="all">All Dates</option>
              <option value="today">Today</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
            </select>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              Export CSV
            </button>

            <button
              type="button"
              onClick={onRecordMovement}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2547] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1E3A8A] transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              New Movement
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 border-t border-slate-100">
          <div
            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 self-start"
            role="tablist"
            aria-label="Filter by movement type"
          >
            {(
              [
                { id: 'ALL', label: 'All Movements' },
                { id: MovementType.IN, label: 'Stock IN' },
                { id: MovementType.OUT, label: 'Stock OUT' },
              ] as { id: TypeFilter; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={typeFilter === tab.id}
                onClick={() => setTypeFilter(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  typeFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums text-slate-600">
            <span>{formatInteger(filteredMovements.length)} transactions</span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className="text-emerald-700 font-semibold">
              IN: +{formatInteger(summary.totalIn)}
            </span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className="text-red-700 font-semibold">
              OUT: -{formatInteger(summary.totalOut)}
            </span>
          </div>
        </div>
      </section>

      {/* History Table */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {filteredMovements.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-slate-900">
              No movement transactions match your filters
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Adjust your search criteria or record a new Stock IN / Stock OUT transaction.
            </p>
            <div className="mt-4 flex items-center justify-center gap-2.5">
              {(searchQuery || typeFilter !== 'ALL' || dateRange !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setTypeFilter('ALL');
                    setDateRange('all');
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Clear Filters
                </button>
              )}
              <button
                type="button"
                onClick={onRecordMovement}
                className="rounded-lg bg-[#0F2547] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1E3A8A]"
              >
                Record Movement
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-5 whitespace-nowrap">Transaction ID</th>
                  <th className="py-3 px-4 min-w-[220px]">Product Name</th>
                  <th className="py-3 px-4 whitespace-nowrap">Movement Type</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Quantity</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Balance After</th>
                  <th className="py-3 px-4 whitespace-nowrap">Reference Number</th>
                  <th className="py-3 px-5 text-right whitespace-nowrap">Date and Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredMovements.map((m) => {
                  const isIn = m.type === MovementType.IN;
                  const { time } = formatDateTime(m.createdAt);
                  const displayDate = formatShortDate(m.date);

                  return (
                    <tr
                      key={m.transactionId}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-3.5 px-5 font-mono text-xs font-medium text-slate-700 whitespace-nowrap tabular-nums">
                        {m.transactionId}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-slate-900">{m.productName}</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          <span className="font-mono">{m.sku}</span>
                          {m.notes ? (
                            <>
                              <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
                              <span>{m.notes}</span>
                            </>
                          ) : null}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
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
                      <td
                        className={`py-3.5 px-4 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${
                          isIn ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {isIn ? `+${formatInteger(m.quantity)}` : `-${formatInteger(m.quantity)}`}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        {formatInteger(m.balanceAfter)}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-700 whitespace-nowrap">
                        {m.referenceNumber}
                      </td>
                      <td className="py-3.5 px-5 text-right text-xs text-slate-600 whitespace-nowrap tabular-nums">
                        <span>{displayDate}</span>
                        <span className="text-slate-400"> · {time}</span>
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
