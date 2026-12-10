import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  ShieldCheck,
  Wand2,
} from 'lucide-react';
import {
  MovementType,
  Product,
  ServiceResult,
  StockMovement,
  StockMovementInput,
} from '../types/inventory';
import {
  formatInteger,
  getTodayDateInputValue,
} from '../utils/formatters';

interface StockMovementViewProps {
  products: Product[];
  initialProductId?: string;
  initialType?: MovementType;
  onSubmitMovement: (
    input: StockMovementInput
  ) => Promise<ServiceResult<{ movement: StockMovement; updatedProduct: Product }>>;
  onViewHistory: () => void;
}

export function StockMovementView({
  products,
  initialProductId,
  initialType,
  onSubmitMovement,
  onViewHistory,
}: StockMovementViewProps) {
  const [selectedProductId, setSelectedProductId] = useState<string>(
    initialProductId || products[0]?.id || ''
  );
  const [movementType, setMovementType] = useState<MovementType>(
    initialType || MovementType.IN
  );
  const [quantity, setQuantity] = useState<string>('10');
  const [referenceNumber, setReferenceNumber] = useState<string>('');
  const [date, setDate] = useState<string>(getTodayDateInputValue());
  const [notes, setNotes] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (initialProductId && products.some((p) => p.id === initialProductId)) {
      setSelectedProductId(initialProductId);
    } else if (
      !products.some((p) => p.id === selectedProductId) &&
      products.length > 0
    ) {
      setSelectedProductId(products[0].id);
    }
  }, [initialProductId, products, selectedProductId]);

  useEffect(() => {
    if (initialType) {
      setMovementType(initialType);
    }
  }, [initialType]);

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId) || null,
    [products, selectedProductId]
  );

  const parsedQty = Number(quantity);
  const isValidQty =
    quantity !== '' &&
    Number.isFinite(parsedQty) &&
    Number.isInteger(parsedQty) &&
    parsedQty > 0;

  const projectedBalance = useMemo(() => {
    if (!selectedProduct || !isValidQty) return null;
    return movementType === MovementType.IN
      ? selectedProduct.availableQuantity + parsedQty
      : selectedProduct.availableQuantity - parsedQty;
  }, [selectedProduct, isValidQty, movementType, parsedQty]);

  const wouldGoNegative =
    projectedBalance !== null && projectedBalance < 0;

  const generateReference = () => {
    const prefix = movementType === MovementType.IN ? 'PO-2026' : 'POS';
    const randomCode = Math.floor(100 + Math.random() * 900);
    setReferenceNumber(`${prefix}-${randomCode}`);
    setErrorMsg('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!selectedProduct) {
      setErrorMsg('Please select a product from the catalog.');
      return;
    }
    if (!isValidQty) {
      setErrorMsg('Please enter a valid positive whole number for quantity.');
      return;
    }
    if (movementType === MovementType.OUT && parsedQty > selectedProduct.availableQuantity) {
      setErrorMsg(
        `Negative inventory blocked: Available stock is ${selectedProduct.availableQuantity} units, cannot issue ${parsedQty} units.`
      );
      return;
    }
    if (!referenceNumber.trim()) {
      setErrorMsg('Please enter a reference number (e.g., PO-2026-112 or POS-8850).');
      return;
    }
    if (!date) {
      setErrorMsg('Please select a transaction date.');
      return;
    }

    setSubmitting(true);
    const result = await onSubmitMovement({
      productId: selectedProduct.id,
      type: movementType,
      quantity: parsedQty,
      referenceNumber: referenceNumber.trim(),
      date,
      notes: notes.trim() || undefined,
    });
    setSubmitting(false);

    if (!result.ok) {
      setErrorMsg(result.error || 'Failed to record stock movement.');
      return;
    }

    setQuantity('10');
    setReferenceNumber('');
    setNotes('');
  };

  if (products.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center shadow-xs">
        <p className="text-sm font-semibold text-slate-900">
          No products available for stock movement
        </p>
        <p className="text-xs text-slate-500 mt-1">
          Add at least one stationery product in the Products section before recording stock IN or OUT movements.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Main Movement Form */}
      <section className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="border-b border-slate-100 pb-4 mb-5">
          <h2 className="text-base font-semibold text-slate-900">
            Record Stock Movement
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Log incoming supplier deliveries (Stock IN) or counter & department issues (Stock OUT)
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Movement Type Selector */}
          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-2">
              Movement Type
            </span>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setMovementType(MovementType.IN);
                  setErrorMsg('');
                }}
                className={`flex items-center justify-center gap-2 rounded-lg border px-4 py-3 text-sm font-semibold transition-colors ${
                  movementType === MovementType.IN
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <ArrowDownLeft className="h-4 w-4" aria-hidden="true" />
                Stock IN (Restock)
              </button>

              <button
                type="button"
                onClick={() => {
                  setMovementType(MovementType.OUT);
                  setErrorMsg('');
                }}
                className={`flex items-center justify-center gap-2 rounded-lg border px-4 py-3 text-sm font-semibold transition-colors ${
                  movementType === MovementType.OUT
                    ? 'border-red-600 bg-red-50 text-red-800'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                Stock OUT (Issue / Sale)
              </button>
            </div>
          </div>

          {/* Select Product */}
          <div>
            <label
              htmlFor="movement-product"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Select Product
            </label>
            <select
              id="movement-product"
              value={selectedProductId}
              onChange={(e) => {
                setSelectedProductId(e.target.value);
                setErrorMsg('');
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.sku}) — {p.availableQuantity} avail
                </option>
              ))}
            </select>
          </div>

          {/* Quantity & Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="movement-qty"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Quantity (Units)
              </label>
              <input
                id="movement-qty"
                type="number"
                min="1"
                step="1"
                value={quantity}
                onChange={(e) => {
                  setQuantity(e.target.value);
                  setErrorMsg('');
                }}
                placeholder="Enter positive quantity"
                className={`w-full rounded-lg border bg-white px-3 py-2.5 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 ${
                  wouldGoNegative
                    ? 'border-red-400 focus:border-red-600 focus:ring-red-600/20'
                    : 'border-slate-300 focus:border-[#1E3A8A] focus:ring-blue-600/20'
                }`}
              />
              {wouldGoNegative && selectedProduct && (
                <p className="mt-1.5 text-xs font-medium text-red-600">
                  Exceeds available stock ({selectedProduct.availableQuantity} units). Negative inventory is prevented.
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="movement-date"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Date
              </label>
              <input
                id="movement-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-mono text-slate-900 focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>
          </div>

          {/* Reference Number */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="movement-ref"
                className="block text-xs font-semibold text-slate-700"
              >
                Reference Number
              </label>
              <button
                type="button"
                onClick={generateReference}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#1E3A8A] hover:underline"
              >
                <Wand2 className="h-3 w-3" aria-hidden="true" />
                Auto-generate
              </button>
            </div>
            <input
              id="movement-ref"
              type="text"
              value={referenceNumber}
              onChange={(e) => {
                setReferenceNumber(e.target.value);
                setErrorMsg('');
              }}
              placeholder={
                movementType === MovementType.IN
                  ? 'e.g. PO-2026-114'
                  : 'e.g. POS-8852 or DEPT-CEA-045'
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-mono uppercase text-slate-900 placeholder:normal-case placeholder:text-slate-400 focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          {/* Optional Remarks */}
          <div>
            <label
              htmlFor="movement-notes"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Remarks (Optional)
            </label>
            <input
              id="movement-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Supplier name, classroom batch, or counter bill note..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onViewHistory}
              className="text-xs font-semibold text-slate-600 hover:text-slate-900 hover:underline"
            >
              View Movement History
            </button>

            <button
              type="submit"
              disabled={submitting || wouldGoNegative}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F2547] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1E3A8A] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {submitting
                ? 'Recording...'
                : movementType === MovementType.IN
                ? 'Submit Stock IN'
                : 'Submit Stock OUT'}
            </button>
          </div>
        </form>
      </section>

      {/* Right Column: Live Stock Impact & Negative Inventory Guard */}
      <aside className="space-y-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Live Stock Preview
            </h3>
            <span className="font-mono text-xs text-slate-500">
              {selectedProduct?.id}
            </span>
          </div>

          {selectedProduct && (
            <div className="space-y-3 text-xs">
              <div>
                <p className="text-slate-500">Selected Item</p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900">
                  {selectedProduct.name}
                </p>
                <p className="mt-0.5 font-mono text-slate-500">
                  {selectedProduct.sku} · {selectedProduct.category}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                <div>
                  <p className="text-slate-500">Current Stock</p>
                  <p className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                    {formatInteger(selectedProduct.availableQuantity)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Reorder Level</p>
                  <p className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-600">
                    {formatInteger(selectedProduct.reorderLevel)}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100">
                <p className="text-slate-500">Projected Balance After Submit</p>
                {projectedBalance === null ? (
                  <p className="mt-1 text-sm font-mono text-slate-400">
                    Enter quantity to preview
                  </p>
                ) : (
                  <div className="mt-1 flex items-center justify-between">
                    <span
                      className={`text-xl font-bold font-mono tabular-nums ${
                        wouldGoNegative
                          ? 'text-red-600'
                          : projectedBalance <= selectedProduct.reorderLevel
                          ? 'text-amber-700'
                          : 'text-emerald-700'
                      }`}
                    >
                      {formatInteger(projectedBalance)} units
                    </span>
                    <span
                      className={`text-xs font-semibold ${
                        wouldGoNegative
                          ? 'text-red-700'
                          : projectedBalance <= selectedProduct.reorderLevel
                          ? 'text-amber-700'
                          : 'text-emerald-700'
                      }`}
                    >
                      {wouldGoNegative
                        ? 'Blocked (< 0)'
                        : projectedBalance === 0
                        ? 'Will Deplete'
                        : projectedBalance <= selectedProduct.reorderLevel
                        ? 'Low Stock'
                        : 'Healthy'}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-start gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-[#1E3A8A]">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h4 className="text-xs font-semibold text-slate-900">
                Negative Inventory Protection Active
              </h4>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                Stock OUT requests exceeding available units are automatically blocked before ledger commit, keeping physical shelf counts accurate.
              </p>
              <div className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Atomic balance validation enforced</span>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
