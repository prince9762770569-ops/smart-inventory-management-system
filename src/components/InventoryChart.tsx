import { useMemo, useState } from 'react';
import {
  MovementType,
  Product,
  ProductCategory,
  StockMovement,
} from '../types/inventory';
import { formatInteger } from '../utils/formatters';

interface InventoryChartProps {
  products: Product[];
  movements: StockMovement[];
}

type ChartMode = 'category' | 'flow';

export function InventoryChart({ products, movements }: InventoryChartProps) {
  const [mode, setMode] = useState<ChartMode>('category');
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const categoryData = useMemo(() => {
    const categories = Object.values(ProductCategory);
    return categories.map((cat) => {
      const items = products.filter((p) => p.category === cat);
      const stock = items.reduce((sum, p) => sum + p.availableQuantity, 0);
      const reorder = items.reduce((sum, p) => sum + p.reorderLevel, 0);
      const shortLabel = cat
        .replace('Writing Instruments', 'Writing')
        .replace('Paper & Notebooks', 'Paper & Notes')
        .replace('Files & Folders', 'Files')
        .replace('Art & Drafting', 'Drafting')
        .replace('Desk Accessories', 'Desk Acc.')
        .replace('Exam & Lab Supplies', 'Exam & Lab');

      return {
        label: shortLabel,
        fullLabel: cat,
        primary: stock,
        secondary: reorder,
        itemCount: items.length,
      };
    });
  }, [products]);

  const flowData = useMemo(() => {
    const days: { dateKey: string; label: string; fullLabel: string; primary: number; secondary: number }[] = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      const key = `${yyyy}-${mm}-${dd}`;
      const label = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
      const fullLabel = d.toLocaleDateString('en-IN', {
        weekday: 'short',
        day: '2-digit',
        month: 'short',
      });

      const dayMovements = movements.filter((m) => m.date === key);
      const stockIn = dayMovements
        .filter((m) => m.type === MovementType.IN)
        .reduce((sum, m) => sum + m.quantity, 0);
      const stockOut = dayMovements
        .filter((m) => m.type === MovementType.OUT)
        .reduce((sum, m) => sum + m.quantity, 0);

      days.push({
        dateKey: key,
        label,
        fullLabel,
        primary: stockIn,
        secondary: stockOut,
      });
    }
    return days;
  }, [movements]);

  const activeSeries = mode === 'category' ? categoryData : flowData;
  const maxVal = useMemo(() => {
    const rawMax = Math.max(
      10,
      ...activeSeries.flatMap((d) => [d.primary, d.secondary])
    );
    const step = rawMax > 100 ? 50 : 10;
    return Math.ceil(rawMax / step) * step;
  }, [activeSeries]);

  const hoveredItem = hoveredIndex !== null ? activeSeries[hoveredIndex] : null;

  const chartHeight = 220;
  const chartWidth = 640;
  const padLeft = 44;
  const padRight = 16;
  const padTop = 16;
  const padBottom = 34;
  const plotWidth = chartWidth - padLeft - padRight;
  const plotHeight = chartHeight - padTop - padBottom;

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
    value: Math.round(maxVal * ratio),
    y: padTop + plotHeight * (1 - ratio),
  }));

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Inventory Overview
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {mode === 'category'
              ? 'Available stock units versus reorder threshold across stationery categories'
              : 'Daily Stock IN and Stock OUT units over the last 7 days'}
          </p>
        </div>

        <div
          className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 self-start sm:self-auto"
          role="tablist"
          aria-label="Chart view mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'category'}
            onClick={() => {
              setMode('category');
              setHoveredIndex(null);
            }}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              mode === 'category'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Category Stock
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'flow'}
            onClick={() => {
              setMode('flow');
              setHoveredIndex(null);
            }}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              mode === 'flow'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            7-Day IN vs OUT
          </button>
        </div>
      </div>

      {/* Legend & Active Readout */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3 text-xs">
        <div className="flex items-center gap-5 text-slate-600">
          <span className="inline-flex items-center gap-2">
            <span
              className={`h-2.5 w-2.5 rounded-xs ${
                mode === 'category' ? 'bg-[#0F2547]' : 'bg-emerald-600'
              }`}
              aria-hidden="true"
            />
            <span>{mode === 'category' ? 'Available Stock' : 'Stock IN'}</span>
          </span>
          <span className="inline-flex items-center gap-2">
            <span
              className={`h-2.5 w-2.5 rounded-xs ${
                mode === 'category' ? 'bg-amber-500' : 'bg-[#3B82F6]'
              }`}
              aria-hidden="true"
            />
            <span>{mode === 'category' ? 'Reorder Threshold' : 'Stock OUT'}</span>
          </span>
        </div>

        <div className="min-h-[18px] text-xs font-mono tabular-nums text-slate-700">
          {hoveredItem ? (
            <span>
              {hoveredItem.fullLabel}:{' '}
              <strong className="text-slate-900">
                {formatInteger(hoveredItem.primary)}
              </strong>{' '}
              {mode === 'category' ? 'avail' : 'IN'} ·{' '}
              <strong className="text-slate-900">
                {formatInteger(hoveredItem.secondary)}
              </strong>{' '}
              {mode === 'category' ? 'reorder' : 'OUT'}
            </span>
          ) : (
            <span className="text-slate-400">Hover bars to inspect exact unit counts</span>
          )}
        </div>
      </div>

      {/* Responsive SVG Bar Chart */}
      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="w-full min-w-[460px] h-auto block"
          role="img"
          aria-label={
            mode === 'category'
              ? 'Bar chart of available stock versus reorder level by category'
              : 'Bar chart of 7-day Stock IN versus Stock OUT'
          }
        >
          {/* Horizontal grid lines & Y axis labels */}
          {yTicks.map((tick) => (
            <g key={tick.value}>
              <line
                x1={padLeft}
                y1={tick.y}
                x2={chartWidth - padRight}
                y2={tick.y}
                stroke="#E2E8F0"
                strokeWidth="1"
                strokeDasharray={tick.value === 0 ? undefined : '3 3'}
              />
              <text
                x={padLeft - 8}
                y={tick.y + 4}
                textAnchor="end"
                className="fill-slate-400 text-[10px] font-mono tabular-nums"
              >
                {tick.value}
              </text>
            </g>
          ))}

          {/* Grouped Bars */}
          {activeSeries.map((item, idx) => {
            const slotWidth = plotWidth / activeSeries.length;
            const groupCenterX = padLeft + slotWidth * idx + slotWidth / 2;
            const barWidth = Math.min(22, slotWidth * 0.28);
            const gap = 4;

            const h1 = (item.primary / maxVal) * plotHeight;
            const h2 = (item.secondary / maxVal) * plotHeight;
            const y1 = padTop + plotHeight - h1;
            const y2 = padTop + plotHeight - h2;

            const isHovered = hoveredIndex === idx;

            return (
              <g
                key={item.label}
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
                className="cursor-pointer"
              >
                {/* Hover highlight band */}
                <rect
                  x={padLeft + slotWidth * idx + 4}
                  y={padTop}
                  width={Math.max(0, slotWidth - 8)}
                  height={plotHeight}
                  rx={6}
                  fill={isHovered ? '#F1F5F9' : 'transparent'}
                />

                {/* Primary bar */}
                <rect
                  x={groupCenterX - barWidth - gap / 2}
                  y={y1}
                  width={barWidth}
                  height={Math.max(item.primary > 0 ? 2 : 0, h1)}
                  rx={3}
                  fill={mode === 'category' ? '#0F2547' : '#16A34A'}
                  opacity={hoveredIndex === null || isHovered ? 1 : 0.6}
                />

                {/* Secondary bar */}
                <rect
                  x={groupCenterX + gap / 2}
                  y={y2}
                  width={barWidth}
                  height={Math.max(item.secondary > 0 ? 2 : 0, h2)}
                  rx={3}
                  fill={mode === 'category' ? '#F59E0B' : '#3B82F6'}
                  opacity={hoveredIndex === null || isHovered ? 1 : 0.6}
                />

                {/* X-axis label */}
                <text
                  x={groupCenterX}
                  y={chartHeight - 10}
                  textAnchor="middle"
                  className={`text-[10.5px] font-medium ${
                    isHovered ? 'fill-slate-900' : 'fill-slate-500'
                  }`}
                >
                  {item.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </section>
  );
}
