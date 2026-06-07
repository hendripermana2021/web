export type DashboardResponse = {
  summary: {
    totalSalesToday: number;
    totalOrdersToday: number;
    soldProductsToday: number;
    profitToday: number;
    lowStockCount: number;
  };
  aiInsights: string[];
  dailySales: Array<{ label: string; sales: number; profit: number }>;
  monthlySales: Array<{ label: string; sales: number; profit: number }>;
  lowStockProducts: Array<{
    sku: string;
    name: string;
    stock: number;
    minStock: number;
  }>;
};

export type AuthResponse = {
  accessToken: string;
  user: {
    id: string;
    tenantId: string;
    role: 'OWNER' | 'MANAGER' | 'WAREHOUSE_STAFF' | 'STORE_STAFF';
    email: string;
    fullName: string;
  };
};

export type Warehouse = {
  id: string;
  code: string;
  name: string;
  city: string;
  address?: string;
};

export type Product = {
  id: string;
  sku: string;
  name: string;
  salePrice: number;
  costPrice: number;
  variants: Array<{
    id: string;
    variantSku: string;
    variantName: string;
    minStock: number;
    inventories: Array<{
      stock: number;
      warehouse: { id: string; name: string };
    }>;
  }>;
};

export type ForecastItem = {
  sku: string;
  productName: string;
  avgDailySales: number;
  currentStock: number;
  daysToStockout: number;
  restockRecommendation: number;
  trend: "up" | "stable" | "down";
};

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

function getToken() {
  if (typeof window === 'undefined') {
    return '';
  }

  return window.localStorage.getItem('omnistock_token') ?? '';
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getToken();
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `Request failed with status ${response.status}`);
  }

  return (await response.json()) as T;
}

export function register(payload: {
  businessName: string;
  fullName: string;
  email: string;
  password: string;
}) {
  return request<AuthResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function login(payload: { email: string; password: string }) {
  return request<AuthResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function loginWithGoogle(payload: { idToken: string }) {
  return request<AuthResponse>('/auth/google', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function getDashboard() {
  return request<DashboardResponse>("/dashboard");
}

export function getForecast() {
  return request<ForecastItem[]>("/forecast");
}

export function getWarehouses() {
  return request<Warehouse[]>('/warehouses');
}

export function createWarehouse(payload: {
  code: string;
  name: string;
  city: string;
  address?: string;
}) {
  return request<Warehouse>('/warehouses', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function getProducts() {
  return request<Product[]>('/products');
}

export function createProduct(payload: {
  sku: string;
  barcode?: string;
  name: string;
  description?: string;
  category?: string;
  brand?: string;
  costPrice: number;
  salePrice: number;
  weightGram: number;
  imageUrl?: string;
  variants: Array<{
    variantSku: string;
    variantName: string;
    attributes: Record<string, string>;
    minStock: number;
    warehouseId?: string;
    initialStock: number;
  }>;
}) {
  return request<Product>('/products', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function createOrder(payload: unknown) {
  return request('/orders', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function createPurchase(payload: unknown) {
  return request<{ id: string; poNumber: string; status: string }>('/purchases', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function receivePurchase(purchaseId: string) {
  return request(`/purchases/${purchaseId}/receive`, {
    method: 'POST',
  });
}

export function getNotifications() {
  return request<Array<{ type: string; title: string; message: string }>>('/notifications');
}

export function getAdvisor() {
  return request<{
    topProducts: Array<{ variantSku: string; soldQty: number }>;
    slowProducts: Array<{ variantSku: string; soldQty: number }>;
    bestPromotionHours: Array<{ hour: number; totalOrders: number }>;
    monthlyRevenueProjection: { revenueSoFar: number; projectedRevenue: number };
    recommendations: string[];
    liveNarrative?: string | null;
    source: 'openai' | 'heuristic';
  }>('/advisor');
}

export function getProfitReport(from?: string, to?: string) {
  const params = new URLSearchParams();
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  const query = params.toString();

  return request<{
    period: { from: string; to: string };
    orders: number;
    revenue: number;
    cogs: number;
    shipping: number;
    discount: number;
    voucher: number;
    marketplaceFee: number;
    tax: number;
    profit: number;
    margin: number;
  }>(`/profit-report${query ? `?${query}` : ''}`);
}

export function getPlans() {
  return request<Array<{ code: string; name: string; productLimit: number; userLimit: number }>>('/plans');
}

export function formatCurrency(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}
