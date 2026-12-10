import { useMemo, useState } from 'react';
import {
  Download,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { Product, ProductCategory } from '../types/inventory';
import { downloadCsv, formatCurrency, formatInteger } from '../utils/formatters';

interface ProductsViewProps {
  products: Product[];
  onAddProduct: () => void;
  onEditProduct: (product: Product) => void;
  onRequestDelete: (product: Product) => void;
}

type StockStatusFilter = 'all' | 'healthy' | 'low' | 'out';

export function ProductsView({
  products,
  onAddProduct,
  onEditProduct,
  onRequestDelete,
}: ProductsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<StockStatusFilter>('all');

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);

      const matchesCategory =
        selectedCategory === 'all' || p.category === selectedCategory;

      const matchesStatus =
        statusFilter === 'all'
          ? true
          : statusFilter === 'out'
          ? p.availableQuantity === 0
          : statusFilter === 'low'
          ? p.availableQuantity > 0 && p.availableQuantity <= p.reorderLevel
          : p.availableQuantity > p.reorderLevel;

      return matchesQuery && matchesCategory && matchesStatus;
    });
  }, [products, searchQuery, selectedCategory, statusFilter]);

  const handleExportCsv = () => {
    downloadCsv(
      'gla-stationery-products.csv',
      [
        'Product ID',
        'Product Name',
        'SKU',
        'Category',
        'Purchase Price (INR)',
        'Selling Price (INR)',
        'Available Quantity',
        'Reorder Level',
        'Status',
      ],
      filteredProducts.map((p) => [
        p.id,
        p.name,
        p.sku,
        p.category,
        p.purchasePrice.toFixed(2),
        p.sellingPrice.toFixed(2),
        p.availableQuantity,
        p.reorderLevel,
        p.availableQuantity === 0
          ? 'Out of Stock'
          : p.availableQuantity <= p.reorderLevel
          ? 'Low Stock'
          : 'In Stock',
      ])
    );
  };

  return (
    <div className="space-y-5">
      {/* Filter & Action Toolbar */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by Product Name, ID, or SKU..."
              aria-label="Search products"
              className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Category Filter */}
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              aria-label="Filter by category"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            >
              <option value="all">All Categories</option>
              {Object.values(ProductCategory).map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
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
              onClick={onAddProduct}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2547] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1E3A8A] transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Product
            </button>
          </div>
        </div>

        {/* Status Segmented Tabs & Result Count */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 border-t border-slate-100">
          <div
            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 self-start"
            role="tablist"
            aria-label="Filter products by stock status"
          >
            {(
              [
                { id: 'all', label: 'All Items' },
                { id: 'healthy', label: 'In Stock' },
                { id: 'low', label: 'Low Stock' },
                { id: 'out', label: 'Out of Stock' },
              ] as { id: StockStatusFilter; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={statusFilter === tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <p className="text-xs text-slate-500 font-mono tabular-nums">
            Showing {formatInteger(filteredProducts.length)} of{' '}
            {formatInteger(products.length)} products
          </p>
        </div>
      </section>

      {/* Products Data Table */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {filteredProducts.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-slate-900">
              No matching stationery products found
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {products.length === 0
                ? 'Your inventory catalog is empty. Add your first stationery item.'
                : 'Try adjusting your search query, category filter, or stock status tab.'}
            </p>
            <div className="mt-4 flex items-center justify-center gap-2.5">
              {(searchQuery || selectedCategory !== 'all' || statusFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('all');
                    setStatusFilter('all');
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Clear Filters
                </button>
              )}
              <button
                type="button"
                onClick={onAddProduct}
                className="rounded-lg bg-[#0F2547] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1E3A8A]"
              >
                Add Product
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4 whitespace-nowrap">Product ID</th>
                  <th className="py-3 px-4 min-w-[220px]">Product Name</th>
                  <th className="py-3 px-4 whitespace-nowrap">SKU</th>
                  <th className="py-3 px-4 whitespace-nowrap">Category</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Purchase Price</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Selling Price</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Available Qty</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Reorder Level</th>
                  <th className="py-3 px-4 whitespace-nowrap">Stock State</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredProducts.map((product) => {
                  const isOut = product.availableQuantity === 0;
                  const isLow =
                    product.availableQuantity > 0 &&
                    product.availableQuantity <= product.reorderLevel;

                  return (
                    <tr
                      key={product.id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono text-xs font-medium text-slate-600 whitespace-nowrap tabular-nums">
                        {product.id}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900">
                        {product.name}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                        {product.sku}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {product.category}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        {formatCurrency(product.purchasePrice)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                        {formatCurrency(product.sellingPrice)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums whitespace-nowrap text-slate-900">
                        {formatInteger(product.availableQuantity)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {formatInteger(product.reorderLevel)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-xs font-semibold">
                        {isOut ? (
                          <span className="text-red-700">Out of Stock</span>
                        ) : isLow ? (
                          <span className="text-amber-700">Low Stock</span>
                        ) : (
                          <span className="text-emerald-700">Nominal</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => onEditProduct(product)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#1E3A8A] transition-colors"
                            aria-label={`Edit ${product.name}`}
                            title="Edit product"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onRequestDelete(product)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 transition-colors"
                            aria-label={`Delete ${product.name}`}
                            title="Delete product"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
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
