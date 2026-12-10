import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Product, ProductCategory, ProductInput } from '../types/inventory';
import { generateNextProductId } from '../services/inventoryService';

interface ProductFormModalProps {
  isOpen: boolean;
  editingProduct: Product | null;
  existingProducts: Product[];
  onClose: () => void;
  onSubmit: (
    input: ProductInput,
    editingId?: string
  ) => Promise<{ ok: boolean; error?: string }>;
}

interface FormErrors {
  id?: string;
  name?: string;
  sku?: string;
  purchasePrice?: string;
  sellingPrice?: string;
  availableQuantity?: string;
  reorderLevel?: string;
  general?: string;
}

export function ProductFormModal({
  isOpen,
  editingProduct,
  existingProducts,
  onClose,
  onSubmit,
}: ProductFormModalProps) {
  const [productId, setProductId] = useState('');
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [category, setCategory] = useState<ProductCategory>(
    ProductCategory.WritingInstruments
  );
  const [purchasePrice, setPurchasePrice] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [availableQuantity, setAvailableQuantity] = useState('');
  const [reorderLevel, setReorderLevel] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setErrors({});
    setSubmitting(false);

    if (editingProduct) {
      setProductId(editingProduct.id);
      setName(editingProduct.name);
      setSku(editingProduct.sku);
      setCategory(editingProduct.category);
      setPurchasePrice(String(editingProduct.purchasePrice));
      setSellingPrice(String(editingProduct.sellingPrice));
      setAvailableQuantity(String(editingProduct.availableQuantity));
      setReorderLevel(String(editingProduct.reorderLevel));
    } else {
      setProductId(generateNextProductId(existingProducts));
      setName('');
      setSku('');
      setCategory(ProductCategory.WritingInstruments);
      setPurchasePrice('');
      setSellingPrice('');
      setAvailableQuantity('0');
      setReorderLevel('15');
    }
  }, [isOpen, editingProduct, existingProducts]);

  if (!isOpen) return null;

  const validate = (): FormErrors => {
    const nextErrors: FormErrors = {};
    const trimmedId = productId.trim().toUpperCase();
    const trimmedName = name.trim();
    const trimmedSku = sku.trim().toUpperCase();

    if (!trimmedId) {
      nextErrors.id = 'Product ID is required.';
    } else if (
      !editingProduct &&
      existingProducts.some((p) => p.id.toUpperCase() === trimmedId)
    ) {
      nextErrors.id = `Product ID "${trimmedId}" already exists.`;
    }

    if (!trimmedName) {
      nextErrors.name = 'Product name is required.';
    } else if (trimmedName.length < 2) {
      nextErrors.name = 'Product name must be at least 2 characters.';
    }

    if (!trimmedSku) {
      nextErrors.sku = 'SKU is required.';
    } else if (
      existingProducts.some(
        (p) =>
          p.sku.toUpperCase() === trimmedSku &&
          (!editingProduct || p.id !== editingProduct.id)
      )
    ) {
      nextErrors.sku = `SKU "${trimmedSku}" is already assigned.`;
    }

    const pPrice = Number(purchasePrice);
    const sPrice = Number(sellingPrice);
    const qty = Number(availableQuantity);
    const reorder = Number(reorderLevel);

    if (purchasePrice === '' || Number.isNaN(pPrice) || pPrice < 0) {
      nextErrors.purchasePrice = 'Enter a valid non-negative purchase price.';
    }
    if (sellingPrice === '' || Number.isNaN(sPrice) || sPrice < 0) {
      nextErrors.sellingPrice = 'Enter a valid non-negative selling price.';
    }
    if (
      availableQuantity === '' ||
      Number.isNaN(qty) ||
      qty < 0 ||
      !Number.isInteger(qty)
    ) {
      nextErrors.availableQuantity = 'Quantity must be a whole number (0 or higher).';
    }
    if (
      reorderLevel === '' ||
      Number.isNaN(reorder) ||
      reorder < 0 ||
      !Number.isInteger(reorder)
    ) {
      nextErrors.reorderLevel = 'Reorder level must be a whole number (0 or higher).';
    }

    return nextErrors;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    const result = await onSubmit(
      {
        id: productId.trim().toUpperCase(),
        name: name.trim(),
        sku: sku.trim().toUpperCase(),
        category,
        purchasePrice: Number(purchasePrice),
        sellingPrice: Number(sellingPrice),
        availableQuantity: Number(availableQuantity),
        reorderLevel: Number(reorderLevel),
      },
      editingProduct?.id
    );
    setSubmitting(false);

    if (!result.ok) {
      setErrors({ general: result.error || 'Could not save product.' });
      return;
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[1px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
    >
      <div className="w-full max-w-xl rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2
              id="product-modal-title"
              className="text-base font-semibold text-slate-900"
            >
              {editingProduct ? 'Edit Product' : 'Add New Product'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {editingProduct
                ? `Updating catalog record ${editingProduct.id}`
                : 'Register a new stationery item in the campus inventory catalog'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4">
          {errors.general && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
            >
              {errors.general}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="prod-id"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Product ID
              </label>
              <input
                id="prod-id"
                type="text"
                value={productId}
                disabled={Boolean(editingProduct)}
                onChange={(e) => setProductId(e.target.value)}
                placeholder="PRD-1015"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-blue-600/20 disabled:bg-slate-100 disabled:text-slate-500"
              />
              {errors.id && (
                <p className="mt-1 text-xs text-red-600">{errors.id}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="prod-sku"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                SKU
              </label>
              <input
                id="prod-sku"
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="e.g. PN-PIL-V5B"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono uppercase text-slate-900 placeholder:text-slate-400 placeholder:normal-case focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
              {errors.sku && (
                <p className="mt-1 text-xs text-red-600">{errors.sku}</p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="prod-name"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Product Name
            </label>
            <input
              id="prod-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Pilot V5 Hi-Tecpoint Pen (Blue)"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
            {errors.name && (
              <p className="mt-1 text-xs text-red-600">{errors.name}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="prod-category"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Category
            </label>
            <select
              id="prod-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as ProductCategory)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            >
              {Object.values(ProductCategory).map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="prod-purchase"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Purchase Price (₹)
              </label>
              <input
                id="prod-purchase"
                type="number"
                min="0"
                step="0.01"
                value={purchasePrice}
                onChange={(e) => setPurchasePrice(e.target.value)}
                placeholder="0.00"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
              {errors.purchasePrice && (
                <p className="mt-1 text-xs text-red-600">{errors.purchasePrice}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="prod-selling"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Selling Price (₹)
              </label>
              <input
                id="prod-selling"
                type="number"
                min="0"
                step="0.01"
                value={sellingPrice}
                onChange={(e) => setSellingPrice(e.target.value)}
                placeholder="0.00"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
              {errors.sellingPrice && (
                <p className="mt-1 text-xs text-red-600">{errors.sellingPrice}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="prod-qty"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Available Quantity
              </label>
              <input
                id="prod-qty"
                type="number"
                min="0"
                step="1"
                value={availableQuantity}
                onChange={(e) => setAvailableQuantity(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
              {errors.availableQuantity && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.availableQuantity}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="prod-reorder"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Reorder Level
              </label>
              <input
                id="prod-reorder"
                type="number"
                min="0"
                step="1"
                value={reorderLevel}
                onChange={(e) => setReorderLevel(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
              {errors.reorderLevel && (
                <p className="mt-1 text-xs text-red-600">{errors.reorderLevel}</p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#0F2547] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E3A8A] disabled:opacity-60 transition-colors"
            >
              {submitting
                ? 'Saving...'
                : editingProduct
                ? 'Save Changes'
                : 'Add Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
