import { SEED_MOVEMENTS, SEED_PRODUCTS } from '../data/seedData';
import {
  DashboardMetrics,
  MovementType,
  Product,
  ProductInput,
  ServiceResult,
  StockMovement,
  StockMovementInput,
} from '../types/inventory';

const PRODUCTS_STORAGE_KEY = 'gla_sims_products_v1';
const MOVEMENTS_STORAGE_KEY = 'gla_sims_movements_v1';

/**
 * Backend-ready repository contract.
 * Replace LocalStorageInventoryService with an HTTP/REST or database client
 * (e.g., fetch('/api/products'), Firebase, or PostgreSQL API) without modifying UI components.
 */
export interface InventoryRepository {
  getProducts(): Promise<Product[]>;
  getMovements(): Promise<StockMovement[]>;
  createProduct(input: ProductInput): Promise<ServiceResult<Product>>;
  updateProduct(id: string, input: ProductInput): Promise<ServiceResult<Product>>;
  deleteProduct(id: string): Promise<ServiceResult<{ deletedId: string }>>;
  recordStockMovement(input: StockMovementInput): Promise<ServiceResult<{
    movement: StockMovement;
    updatedProduct: Product;
  }>>;
  resetSampleData(): Promise<{ products: Product[]; movements: StockMovement[] }>;
}

function loadProductsSync(): Product[] {
  try {
    const raw = localStorage.getItem(PRODUCTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Fallback to seed data if storage is unreadable
  }
  localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(SEED_PRODUCTS));
  return [...SEED_PRODUCTS];
}

function loadMovementsSync(): StockMovement[] {
  try {
    const raw = localStorage.getItem(MOVEMENTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Fallback to seed data if storage is unreadable
  }
  localStorage.setItem(MOVEMENTS_STORAGE_KEY, JSON.stringify(SEED_MOVEMENTS));
  return [...SEED_MOVEMENTS];
}

function saveProductsSync(products: Product[]): void {
  localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(products));
}

function saveMovementsSync(movements: StockMovement[]): void {
  localStorage.setItem(MOVEMENTS_STORAGE_KEY, JSON.stringify(movements));
}

export function generateNextProductId(products: Product[]): string {
  const maxNum = products.reduce((max, p) => {
    const match = p.id.match(/PRD-(\d+)/i);
    if (!match) return max;
    const num = parseInt(match[1], 10);
    return Number.isNaN(num) ? max : Math.max(max, num);
  }, 1000);
  return `PRD-${maxNum + 1}`;
}

export function generateNextTransactionId(movements: StockMovement[]): string {
  const year = new Date().getFullYear();
  const maxNum = movements.reduce((max, m) => {
    const match = m.transactionId.match(/TXN-\d{4}-(\d+)/i);
    if (!match) return max;
    const num = parseInt(match[1], 10);
    return Number.isNaN(num) ? max : Math.max(max, num);
  }, 0);
  return `TXN-${year}-${String(maxNum + 1).padStart(3, '0')}`;
}

export function computeDashboardMetrics(
  products: Product[],
  movements: StockMovement[]
): DashboardMetrics {
  const totalProducts = products.length;
  const totalStockQuantity = products.reduce((sum, p) => sum + p.availableQuantity, 0);
  const lowStockProductsCount = products.filter(
    (p) => p.availableQuantity <= p.reorderLevel
  ).length;
  const outOfStockCount = products.filter((p) => p.availableQuantity === 0).length;
  const totalStockIn = movements
    .filter((m) => m.type === MovementType.IN)
    .reduce((sum, m) => sum + m.quantity, 0);
  const totalStockOut = movements
    .filter((m) => m.type === MovementType.OUT)
    .reduce((sum, m) => sum + m.quantity, 0);
  const totalInventoryValue = products.reduce(
    (sum, p) => sum + p.availableQuantity * p.purchasePrice,
    0
  );

  return {
    totalProducts,
    totalStockQuantity,
    lowStockProductsCount,
    outOfStockCount,
    totalStockIn,
    totalStockOut,
    totalInventoryValue,
  };
}

class LocalStorageInventoryService implements InventoryRepository {
  async getProducts(): Promise<Product[]> {
    return loadProductsSync();
  }

  async getMovements(): Promise<StockMovement[]> {
    return loadMovementsSync();
  }

  async createProduct(input: ProductInput): Promise<ServiceResult<Product>> {
    const products = loadProductsSync();
    const trimmedName = input.name.trim();
    const trimmedSku = input.sku.trim().toUpperCase();
    const candidateId = (input.id?.trim() || generateNextProductId(products)).toUpperCase();

    if (!trimmedName) {
      return { ok: false, error: 'Product name is required.' };
    }
    if (!trimmedSku) {
      return { ok: false, error: 'SKU is required.' };
    }
    if (products.some((p) => p.id.toUpperCase() === candidateId)) {
      return { ok: false, error: `Product ID "${candidateId}" already exists.` };
    }
    if (products.some((p) => p.sku.toUpperCase() === trimmedSku)) {
      return { ok: false, error: `SKU "${trimmedSku}" is already assigned to another product.` };
    }
    if (input.purchasePrice < 0 || input.sellingPrice < 0) {
      return { ok: false, error: 'Prices cannot be negative.' };
    }
    if (input.availableQuantity < 0 || input.reorderLevel < 0) {
      return { ok: false, error: 'Quantities and reorder levels cannot be negative.' };
    }

    const newProduct: Product = {
      id: candidateId,
      name: trimmedName,
      sku: trimmedSku,
      category: input.category,
      purchasePrice: Number(input.purchasePrice),
      sellingPrice: Number(input.sellingPrice),
      availableQuantity: Math.floor(Number(input.availableQuantity)),
      reorderLevel: Math.floor(Number(input.reorderLevel)),
      updatedAt: new Date().toISOString(),
    };

    const nextProducts = [newProduct, ...products];
    saveProductsSync(nextProducts);

    return { ok: true, data: newProduct };
  }

  async updateProduct(id: string, input: ProductInput): Promise<ServiceResult<Product>> {
    const products = loadProductsSync();
    const index = products.findIndex((p) => p.id === id);
    if (index === -1) {
      return { ok: false, error: 'Product not found.' };
    }

    const trimmedName = input.name.trim();
    const trimmedSku = input.sku.trim().toUpperCase();

    if (!trimmedName) {
      return { ok: false, error: 'Product name is required.' };
    }
    if (!trimmedSku) {
      return { ok: false, error: 'SKU is required.' };
    }
    if (
      products.some(
        (p) => p.id !== id && p.sku.toUpperCase() === trimmedSku
      )
    ) {
      return { ok: false, error: `SKU "${trimmedSku}" is already used by another product.` };
    }
    if (input.purchasePrice < 0 || input.sellingPrice < 0) {
      return { ok: false, error: 'Prices cannot be negative.' };
    }
    if (input.availableQuantity < 0 || input.reorderLevel < 0) {
      return { ok: false, error: 'Quantities and reorder levels cannot be negative.' };
    }

    const updated: Product = {
      ...products[index],
      name: trimmedName,
      sku: trimmedSku,
      category: input.category,
      purchasePrice: Number(input.purchasePrice),
      sellingPrice: Number(input.sellingPrice),
      availableQuantity: Math.floor(Number(input.availableQuantity)),
      reorderLevel: Math.floor(Number(input.reorderLevel)),
      updatedAt: new Date().toISOString(),
    };

    const nextProducts = [...products];
    nextProducts[index] = updated;
    saveProductsSync(nextProducts);

    return { ok: true, data: updated };
  }

  async deleteProduct(id: string): Promise<ServiceResult<{ deletedId: string }>> {
    const products = loadProductsSync();
    const exists = products.some((p) => p.id === id);
    if (!exists) {
      return { ok: false, error: 'Product not found.' };
    }
    const nextProducts = products.filter((p) => p.id !== id);
    saveProductsSync(nextProducts);
    return { ok: true, data: { deletedId: id } };
  }

  async recordStockMovement(
    input: StockMovementInput
  ): Promise<ServiceResult<{ movement: StockMovement; updatedProduct: Product }>> {
    const products = loadProductsSync();
    const movements = loadMovementsSync();

    const productIndex = products.findIndex((p) => p.id === input.productId);
    if (productIndex === -1) {
      return { ok: false, error: 'Selected product was not found.' };
    }

    const qty = Math.floor(Number(input.quantity));
    if (!Number.isFinite(qty) || qty <= 0) {
      return { ok: false, error: 'Quantity must be a positive whole number.' };
    }

    const ref = input.referenceNumber.trim();
    if (!ref) {
      return { ok: false, error: 'Reference number is required.' };
    }

    if (!input.date) {
      return { ok: false, error: 'Movement date is required.' };
    }

    const product = products[productIndex];

    // Critical requirement: Prevent negative inventory
    if (input.type === MovementType.OUT && qty > product.availableQuantity) {
      return {
        ok: false,
        error: `Insufficient stock for "${product.name}". Available: ${product.availableQuantity} units, requested OUT: ${qty} units.`,
      };
    }

    const nextQuantity =
      input.type === MovementType.IN
        ? product.availableQuantity + qty
        : product.availableQuantity - qty;

    const nowIso = new Date().toISOString();
    const updatedProduct: Product = {
      ...product,
      availableQuantity: nextQuantity,
      updatedAt: nowIso,
    };

    const newMovement: StockMovement = {
      transactionId: generateNextTransactionId(movements),
      productId: product.id,
      productName: product.name,
      sku: product.sku,
      type: input.type,
      quantity: qty,
      referenceNumber: ref.toUpperCase(),
      date: input.date,
      createdAt: nowIso,
      balanceAfter: nextQuantity,
      notes: input.notes?.trim() || undefined,
    };

    const nextProducts = [...products];
    nextProducts[productIndex] = updatedProduct;
    const nextMovements = [newMovement, ...movements];

    saveProductsSync(nextProducts);
    saveMovementsSync(nextMovements);

    return {
      ok: true,
      data: {
        movement: newMovement,
        updatedProduct,
      },
    };
  }

  async resetSampleData(): Promise<{ products: Product[]; movements: StockMovement[] }> {
    saveProductsSync([...SEED_PRODUCTS]);
    saveMovementsSync([...SEED_MOVEMENTS]);
    return {
      products: [...SEED_PRODUCTS],
      movements: [...SEED_MOVEMENTS],
    };
  }
}

export const inventoryService: InventoryRepository = new LocalStorageInventoryService();
