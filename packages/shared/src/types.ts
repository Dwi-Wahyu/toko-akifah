export interface ApiUser {
  id: string;
  name: string;
  email: string;
  role: "OWNER" | "KASIR";
  isActive?: boolean;
  createdAt?: string;
}

export interface ApiCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sortOrder: number;
  _count?: { products: number };
}

export interface ApiProduct {
  id: string;
  name: string;
  slug?: string;
  sku: string | null;
  barcode: string | null;
  categoryId: string;
  category?: { id?: string; name: string; slug?: string };
  unit: string;
  costPrice: number;
  sellPrice: number;
  stock: number;
  minStock: number;
  imageUrl: string | null;
  description: string | null;
  isActive: boolean;
  showOnLanding: boolean;
}

export interface ApiTransactionItem {
  id: string;
  productId: string;
  productName: string;
  unit: string;
  qty: number;
  unitPrice: number;
  costPrice?: number;
  subtotal: number;
}

export interface ApiTransaction {
  id: string;
  invoiceNo: string;
  paymentMethod: "CASH" | "QRIS" | "TRANSFER";
  totalAmount: number;
  totalCost: number;
  paidAmount: number;
  changeAmount: number;
  customerName: string | null;
  customerPhone: string | null;
  note?: string | null;
  createdAt: string;
  cashier?: { id?: string; name: string } | null;
  items: ApiTransactionItem[];
}

export interface ApiPurchase {
  id: string;
  purchaseNo: string;
  supplierName: string | null;
  totalAmount: number;
  note: string | null;
  receiptImageUrl: string | null;
  purchasedAt: string;
  user?: { id?: string; name: string } | null;
  items: Array<{
    id: string;
    productId?: string;
    productName: string;
    unit: string;
    qty: number;
    unitCost: number;
    subtotal: number;
  }>;
}

export interface ApiExpense {
  id: string;
  category: string;
  title: string;
  amount: number;
  note: string | null;
  receiptImageUrl: string | null;
  spentAt: string;
  user?: { id?: string; name: string } | null;
}

export interface ApiOpname {
  id: string;
  opnameNo: string;
  note: string | null;
  itemCount: number;
  totalDiffQty: number;
  totalDiffValue: number;
  createdAt: string;
  user?: { id?: string; name: string } | null;
  category?: { id?: string; name: string } | null;
  items: Array<{
    id: string;
    productName: string;
    unit: string;
    systemStock: number;
    actualStock: number;
    diffQty: number;
    reason: string | null;
  }>;
}

export interface ApiMovement {
  id: string;
  type: "PURCHASE" | "SALE" | "OPNAME" | "ADJUSTMENT";
  qtyChange: number;
  balanceAfter: number;
  referenceNo: string | null;
  note: string | null;
  createdAt: string;
  product: { id?: string; name: string; unit: string };
  user?: { id?: string; name: string } | null;
}

export interface ApiStoreSettings {
  id?: string;
  storeName: string;
  tagline: string;
  address: string;
  regency: string;
  province: string;
  latitude: number;
  longitude: number;
  whatsappNumber: string;
  openingTime: string;
  closingTime: string;
  openingHours: string;
  heroImageUrl: string | null;
  qrisImageUrl: string | null;
  bankInfo: string | null;
  receiptFooter: string;
  lowStockThreshold: number;
}

export interface ApiDashboardResponse {
  range: { from: string; to: string };
  summary: {
    revenue: number;
    totalCost: number;
    grossProfit: number;
    totalPurchases: number;
    totalExpenses: number;
    netEstimate: number;
    transactionCount: number;
    avgOrderValue: number;
    activeProducts: number;
    lowStockCount: number;
  };
  daily: Array<{
    date: string;
    omzet: number;
    belanja: number;
    beban: number;
    laba: number;
  }>;
  netProfitWeekly?: Array<{
    label: string;
    labaBersih: number;
    labaKotor: number;
    beban: number;
  }>;
  netProfitMonthly?: Array<{
    label: string;
    labaBersih: number;
    labaKotor: number;
    beban: number;
  }>;
  paymentBreakdown: Array<{ method: string; total: number; count: number }>;
  topProducts: Array<{
    productId: string;
    name: string;
    unit: string;
    qty: number;
    revenue: number;
  }>;
  lowStockProducts: Array<{
    id: string;
    name: string;
    categoryName: string;
    stock: number;
    minStock: number;
    unit: string;
  }>;
}
