export type NavSection =
  | 'dashboard'
  | 'products'
  | 'stock-movement'
  | 'low-stock'
  | 'movement-history';

export enum ProductCategory {
  WritingInstruments = 'Writing Instruments',
  PaperNotebooks = 'Paper & Notebooks',
  FilesFolders = 'Files & Folders',
  ArtDrafting = 'Art & Drafting',
  DeskAccessories = 'Desk Accessories',
  ExamLabSupplies = 'Exam & Lab Supplies',
}

export enum MovementType {
  IN = 'IN',
  OUT = 'OUT',
}

export interface Product {
  id: string; // e.g., PRD-1001
  name: string;
  sku: string;
  category: ProductCategory;
  purchasePrice: number;
  sellingPrice: number;
  availableQuantity: number;
  reorderLevel: number;
  updatedAt: string;
}

export interface ProductInput {
  id?: string;
  name: string;
  sku: string;
  category: ProductCategory;
  purchasePrice: number;
  sellingPrice: number;
  availableQuantity: number;
  reorderLevel: number;
}

export interface StockMovement {
  transactionId: string; // e.g., TXN-2026-001
  productId: string;
  productName: string;
  sku: string;
  type: MovementType;
  quantity: number;
  referenceNumber: string;
  date: string; // YYYY-MM-DD
  createdAt: string; // ISO timestamp
  balanceAfter: number;
  notes?: string;
}

export interface StockMovementInput {
  productId: string;
  type: MovementType;
  quantity: number;
  referenceNumber: string;
  date: string;
  notes?: string;
}

export interface DashboardMetrics {
  totalProducts: number;
  totalStockQuantity: number;
  lowStockProductsCount: number;
  outOfStockCount: number;
  totalStockIn: number;
  totalStockOut: number;
  totalInventoryValue: number;
}

export interface ServiceResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}
