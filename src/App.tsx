/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ConfirmDeleteModal } from './components/ConfirmDeleteModal';
import { DashboardView } from './components/DashboardView';
import { LowStockView } from './components/LowStockView';
import { MovementHistoryView } from './components/MovementHistoryView';
import { ProductFormModal } from './components/ProductFormModal';
import { ProductsView } from './components/ProductsView';
import { Sidebar } from './components/Sidebar';
import { StockMovementView } from './components/StockMovementView';
import { ToastContainer } from './components/ToastContainer';
import { TopHeader } from './components/TopHeader';
import {
  computeDashboardMetrics,
  inventoryService,
} from './services/inventoryService';
import {
  MovementType,
  NavSection,
  Product,
  ProductInput,
  StockMovement,
  StockMovementInput,
  ToastMessage,
} from './types/inventory';

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals state
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);

  // Pre-filled Stock Movement state when launched from Dashboard or Low Stock Alerts
  const [movementPresetProductId, setMovementPresetProductId] = useState<
    string | undefined
  >(undefined);
  const [movementPresetType, setMovementPresetType] = useState<
    MovementType | undefined
  >(undefined);

  // Toast notifications
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { ...toast, id }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshData = useCallback(async () => {
    const [loadedProducts, loadedMovements] = await Promise.all([
      inventoryService.getProducts(),
      inventoryService.getMovements(),
    ]);
    setProducts(loadedProducts);
    setMovements(loadedMovements);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await refreshData();
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [refreshData]);

  const metrics = useMemo(
    () => computeDashboardMetrics(products, movements),
    [products, movements]
  );

  const handleOpenAddProduct = () => {
    setEditingProduct(null);
    setProductModalOpen(true);
  };

  const handleOpenEditProduct = (product: Product) => {
    setEditingProduct(product);
    setProductModalOpen(true);
  };

  const handleSaveProduct = async (
    input: ProductInput,
    editingId?: string
  ): Promise<{ ok: boolean; error?: string }> => {
    if (editingId) {
      const res = await inventoryService.updateProduct(editingId, input);
      if (res.ok && res.data) {
        await refreshData();
        pushToast({
          type: 'success',
          title: 'Product updated',
          description: `${res.data.name} (${res.data.sku}) has been saved.`,
        });
        return { ok: true };
      }
      pushToast({
        type: 'error',
        title: 'Update failed',
        description: res.error,
      });
      return { ok: false, error: res.error };
    }

    const res = await inventoryService.createProduct(input);
    if (res.ok && res.data) {
      await refreshData();
      pushToast({
        type: 'success',
        title: 'Product added',
        description: `${res.data.name} added to inventory catalog.`,
      });
      return { ok: true };
    }
    pushToast({
      type: 'error',
      title: 'Could not add product',
      description: res.error,
    });
    return { ok: false, error: res.error };
  };

  const handleConfirmDeleteProduct = async (id: string) => {
    const targetName = deletingProduct?.name || id;
    const res = await inventoryService.deleteProduct(id);
    setDeletingProduct(null);

    if (res.ok) {
      await refreshData();
      pushToast({
        type: 'success',
        title: 'Product removed',
        description: `${targetName} was deleted from the catalog.`,
      });
    } else {
      pushToast({
        type: 'error',
        title: 'Delete failed',
        description: res.error,
      });
    }
  };

  const handleRecordMovement = async (input: StockMovementInput) => {
    const res = await inventoryService.recordStockMovement(input);
    if (res.ok && res.data) {
      await refreshData();
      const { movement, updatedProduct } = res.data;
      pushToast({
        type: 'success',
        title:
          movement.type === MovementType.IN
            ? 'Stock IN recorded'
            : 'Stock OUT recorded',
        description: `${movement.productName}: ${
          movement.type === MovementType.IN ? '+' : '-'
        }${movement.quantity} units. New balance: ${updatedProduct.availableQuantity}.`,
      });
    } else {
      pushToast({
        type: 'error',
        title: 'Movement rejected',
        description: res.error,
      });
    }
    return res;
  };

  const handleQuickStockAction = (type: MovementType, productId?: string) => {
    setMovementPresetType(type);
    setMovementPresetProductId(productId);
    setActiveSection('stock-movement');
  };

  const handleResetSampleData = async () => {
    await inventoryService.resetSampleData();
    await refreshData();
    pushToast({
      type: 'info',
      title: 'Sample data restored',
      description: 'Campus stationery catalog and movements reset to initial dataset.',
    });
  };

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-slate-900">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={(sec) => {
          if (sec !== 'stock-movement') {
            setMovementPresetProductId(undefined);
            setMovementPresetType(undefined);
          }
          setActiveSection(sec);
        }}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        lowStockCount={metrics.lowStockProductsCount}
        onResetSampleData={handleResetSampleData}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopHeader
          activeSection={activeSection}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenAddProduct={handleOpenAddProduct}
          onGoToMovement={() => {
            setMovementPresetProductId(undefined);
            setMovementPresetType(undefined);
            setActiveSection('stock-movement');
          }}
        />

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1400px] w-full mx-auto">
          {loading ? (
            <div className="space-y-6" aria-busy="true" aria-label="Loading inventory">
              <div className="h-20 rounded-xl bg-slate-200/70" />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {[1, 2, 3, 4, 5].map((n) => (
                  <div key={n} className="h-28 rounded-xl bg-slate-200/70" />
                ))}
              </div>
              <div className="h-72 rounded-xl bg-slate-200/70" />
            </div>
          ) : (
            <>
              {activeSection === 'dashboard' && (
                <DashboardView
                  metrics={metrics}
                  products={products}
                  movements={movements}
                  onNavigate={setActiveSection}
                  onOpenAddProduct={handleOpenAddProduct}
                  onQuickStockAction={handleQuickStockAction}
                />
              )}

              {activeSection === 'products' && (
                <ProductsView
                  products={products}
                  onAddProduct={handleOpenAddProduct}
                  onEditProduct={handleOpenEditProduct}
                  onRequestDelete={setDeletingProduct}
                />
              )}

              {activeSection === 'stock-movement' && (
                <StockMovementView
                  products={products}
                  initialProductId={movementPresetProductId}
                  initialType={movementPresetType}
                  onSubmitMovement={handleRecordMovement}
                  onViewHistory={() => setActiveSection('movement-history')}
                />
              )}

              {activeSection === 'low-stock' && (
                <LowStockView
                  products={products}
                  onRestockProduct={(productId) =>
                    handleQuickStockAction(MovementType.IN, productId)
                  }
                  onGoToProducts={() => setActiveSection('products')}
                />
              )}

              {activeSection === 'movement-history' && (
                <MovementHistoryView
                  movements={movements}
                  onRecordMovement={() => {
                    setMovementPresetProductId(undefined);
                    setMovementPresetType(undefined);
                    setActiveSection('stock-movement');
                  }}
                />
              )}
            </>
          )}
        </main>
      </div>

      <ProductFormModal
        isOpen={productModalOpen}
        editingProduct={editingProduct}
        existingProducts={products}
        onClose={() => {
          setProductModalOpen(false);
          setEditingProduct(null);
        }}
        onSubmit={handleSaveProduct}
      />

      <ConfirmDeleteModal
        product={deletingProduct}
        onCancel={() => setDeletingProduct(null)}
        onConfirm={handleConfirmDeleteProduct}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
