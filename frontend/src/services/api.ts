/**
 * Central API client for Adem$tore frontend.
 * Base URL is configured via VITE_API_URL environment variable.
 * Automatically adds JWT Authorization header for authenticated requests.
 */

import type { Product, Client, Sale, Payment, PaymentMethod, ShopSettings } from "../types";
import { getToken, logout } from "./auth";

const API_BASE_URL = import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000";

type RequestOptions = RequestInit & {
  params?: Record<string, string | number | boolean | undefined>;
};

function buildUrl(path: string, params?: RequestOptions["params"]): string {
  const url = new URL(path.startsWith("http") ? path : `${API_BASE_URL}${path}`);

  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) {
        url.searchParams.set(key, String(value));
      }
    });
  }

  return url.toString();
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { params, headers, ...rest } = options;

  const token = getToken();
  const requestHeaders: Record<string, string> = {
    "Content-Type": "application/json",
    ...(headers as Record<string, string>),
  };

  if (token) {
    requestHeaders.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(buildUrl(path, params), {
    headers: requestHeaders,
    ...rest,
  });

  if (response.status === 401) {
    logout();
    window.location.href = "/login";
    throw new Error("Session expired");
  }

  if (!response.ok) {
    // Try to extract error message from response body
    let errorMessage = `API error: ${response.status} ${response.statusText}`;
    try {
      const errorData = await response.json();
      if (errorData.detail) {
        errorMessage = errorData.detail;
      } else if (errorData.message) {
        errorMessage = errorData.message;
      } else if (typeof errorData === 'string') {
        errorMessage = errorData;
      }
    } catch {
      // If response is not JSON, use status text
    }
    throw new Error(errorMessage);
  }

  return response.json() as Promise<T>;
}

export type HealthResponse = {
  message: string;
};

export function checkApiHealth(): Promise<HealthResponse> {
  return apiRequest<HealthResponse>("/");
}

// Product API functions
export type ProductCreate = {
  name: string;
  reference: string;
  normal_price: number;
  image_url?: string;
};

export type ProductUpdate = Partial<ProductCreate>;

export function getProducts(): Promise<Product[]> {
  return apiRequest<Product[]>("/api/products");
}

export function getProduct(id: number): Promise<Product> {
  return apiRequest<Product>(`/api/products/${id}`);
}

export function createProduct(data: ProductCreate): Promise<Product> {
  return apiRequest<Product>("/api/products", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function updateProduct(id: number, data: ProductUpdate): Promise<Product> {
  return apiRequest<Product>(`/api/products/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export function deleteProduct(id: number): Promise<void> {
  return apiRequest<void>(`/api/products/${id}`, {
    method: "DELETE",
  });
}

// Client API functions
export type ClientCreate = {
  name: string;
  phone?: string;
};

export type ClientUpdate = Partial<ClientCreate>;

export function getClients(): Promise<Client[]> {
  return apiRequest<Client[]>("/api/clients");
}

export function getClient(id: number): Promise<Client> {
  return apiRequest<Client>(`/api/clients/${id}`);
}

export function createClient(data: ClientCreate): Promise<Client> {
  return apiRequest<Client>("/api/clients", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function updateClient(id: number, data: ClientUpdate): Promise<Client> {
  return apiRequest<Client>(`/api/clients/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export function deleteClient(id: number): Promise<void> {
  return apiRequest<void>(`/api/clients/${id}`, {
    method: "DELETE",
  });
}

// Sale API functions
export type SaleItemCreate = {
  product_id: number;
  quantity: number;
  unit_price: number;
};

export type SaleItemUpdate = {
  quantity: number;
  unit_price: number;
};

export type SaleCreate = {
  client_id?: number | null;
  items: SaleItemCreate[];
};

export function getSales(): Promise<Sale[]> {
  return apiRequest<Sale[]>("/api/sales");
}

export function getSale(id: number): Promise<Sale> {
  return apiRequest<Sale>(`/api/sales/${id}`);
}

export function createSale(data: SaleCreate): Promise<Sale> {
  return apiRequest<Sale>("/api/sales", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function addSaleItem(saleId: number, data: SaleItemCreate): Promise<any> {
  return apiRequest<any>(`/api/sales/${saleId}/items`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function updateSaleItem(saleId: number, itemId: number, data: SaleItemUpdate): Promise<any> {
  return apiRequest<any>(`/api/sales/${saleId}/items/${itemId}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export function deleteSaleItem(saleId: number, itemId: number): Promise<void> {
  return apiRequest<void>(`/api/sales/${saleId}/items/${itemId}`, {
    method: "DELETE",
  });
}

// Payment API functions
export type PaymentCreate = {
  sale_id: number;
  amount: number;
  payment_method: PaymentMethod;
  payment_date?: string;
  reference?: string;
  notes?: string;
};

export function getSalePayments(saleId: number): Promise<Payment[]> {
  return apiRequest<Payment[]>(`/api/sales/${saleId}/payments`);
}

export function addPayment(saleId: number, data: PaymentCreate): Promise<Payment> {
  return apiRequest<Payment>(`/api/sales/${saleId}/payments`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function deletePayment(saleId: number, paymentId: number): Promise<void> {
  return apiRequest<void>(`/api/sales/${saleId}/payments/${paymentId}`, {
    method: "DELETE",
  });
}

export async function downloadInvoice(saleId: number, invoiceNumber: string): Promise<void> {
  const token = getToken();
  const response = await fetch(`${API_BASE_URL}/api/sales/${saleId}/invoice`, {
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  if (response.status === 401) {
    logout();
    window.location.href = "/login";
    throw new Error("Session expired");
  }

  if (!response.ok) {
    // Try to extract detailed error message from response
    let errorMessage = `Failed to download invoice: ${response.status}`;
    try {
      const errorData = await response.json();
      if (errorData.detail) {
        errorMessage = errorData.detail;
      } else if (errorData.message) {
        errorMessage = errorData.message;
      }
    } catch {
      // If response is not JSON, use status text
    }
    throw new Error(errorMessage);
  }

  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `facture-${invoiceNumber}.pdf`;
  document.body.appendChild(a);
  a.click();
  window.URL.revokeObjectURL(url);
  document.body.removeChild(a);
}

// Export API functions
export type ExportFilters = {
  status?: string;
  date_from?: string;
  date_to?: string;
};

async function downloadFile(url: string, filename: string): Promise<void> {
  const token = getToken();
  const response = await fetch(url, {
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  if (response.status === 401) {
    logout();
    window.location.href = "/login";
    throw new Error("Session expired");
  }

  if (!response.ok) {
    throw new Error(`Failed to download file: ${response.status}`);
  }

  const blob = await response.blob();
  const blobUrl = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = blobUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  window.URL.revokeObjectURL(blobUrl);
  document.body.removeChild(a);
}

export async function exportSalesExcel(filters?: ExportFilters): Promise<void> {
  const params = new URLSearchParams();
  if (filters?.status) params.append("status", filters.status);
  if (filters?.date_from) params.append("date_from", filters.date_from);
  if (filters?.date_to) params.append("date_to", filters.date_to);
  
  const url = `${API_BASE_URL}/api/sales/export/excel${params.toString() ? `?${params.toString()}` : ""}`;
  const filename = `ventes-${new Date().toISOString().split('T')[0]}.xlsx`;
  
  await downloadFile(url, filename);
}

export async function exportSalesCSV(filters?: ExportFilters): Promise<void> {
  const params = new URLSearchParams();
  if (filters?.status) params.append("status", filters.status);
  if (filters?.date_from) params.append("date_from", filters.date_from);
  if (filters?.date_to) params.append("date_to", filters.date_to);
  
  const url = `${API_BASE_URL}/api/sales/export/csv${params.toString() ? `?${params.toString()}` : ""}`;
  const filename = `ventes-${new Date().toISOString().split('T')[0]}.csv`;
  
  await downloadFile(url, filename);
}

export async function exportSalesDetailedExcel(filters?: ExportFilters): Promise<void> {
  const params = new URLSearchParams();
  if (filters?.status) params.append("status", filters.status);
  if (filters?.date_from) params.append("date_from", filters.date_from);
  if (filters?.date_to) params.append("date_to", filters.date_to);
  
  const url = `${API_BASE_URL}/api/sales/export/excel/detailed${params.toString() ? `?${params.toString()}` : ""}`;
  const filename = `ventes-detaillees-${new Date().toISOString().split('T')[0]}.xlsx`;
  
  await downloadFile(url, filename);
}

export async function exportSalesDetailedCSV(filters?: ExportFilters): Promise<void> {
  const params = new URLSearchParams();
  if (filters?.status) params.append("status", filters.status);
  if (filters?.date_from) params.append("date_from", filters.date_from);
  if (filters?.date_to) params.append("date_to", filters.date_to);
  
  const url = `${API_BASE_URL}/api/sales/export/csv/detailed${params.toString() ? `?${params.toString()}` : ""}`;
  const filename = `ventes-detaillees-${new Date().toISOString().split('T')[0]}.csv`;
  
  await downloadFile(url, filename);
}

export async function exportPaymentsExcel(filters?: Omit<ExportFilters, 'status'>): Promise<void> {
  const params = new URLSearchParams();
  if (filters?.date_from) params.append("date_from", filters.date_from);
  if (filters?.date_to) params.append("date_to", filters.date_to);
  
  const url = `${API_BASE_URL}/api/payments/export/excel${params.toString() ? `?${params.toString()}` : ""}`;
  const filename = `paiements-${new Date().toISOString().split('T')[0]}.xlsx`;
  
  await downloadFile(url, filename);
}

export async function exportPaymentsCSV(filters?: Omit<ExportFilters, 'status'>): Promise<void> {
  const params = new URLSearchParams();
  if (filters?.date_from) params.append("date_from", filters.date_from);
  if (filters?.date_to) params.append("date_to", filters.date_to);
  
  const url = `${API_BASE_URL}/api/payments/export/csv${params.toString() ? `?${params.toString()}` : ""}`;
  const filename = `paiements-${new Date().toISOString().split('T')[0]}.csv`;
  
  await downloadFile(url, filename);
}

export async function uploadProductImage(file: File): Promise<{ url: string }> {
  const token = getToken();
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${API_BASE_URL}/api/products/upload-image`, {
    method: "POST",
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: formData,
  });

  if (response.status === 401) {
    logout();
    window.location.href = "/login";
    throw new Error("Session expired");
  }

  if (!response.ok) {
    throw new Error(`Upload failed: ${response.status} ${response.statusText}`);
  }

  return response.json();
}

export type ShopSettingsUpdate = {
  shop_name: string;
  phone?: string | null;
  address?: string | null;
  email?: string | null;
};

export function getShopSettings(): Promise<ShopSettings> {
  return apiRequest<ShopSettings>("/api/shop-settings");
}

export function updateShopSettings(data: ShopSettingsUpdate): Promise<ShopSettings> {
  return apiRequest<ShopSettings>("/api/shop-settings", {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

// Dashboard API functions
export type DashboardStats = {
  total_revenue: string;
  today_revenue: string;
  total_sales: number;
  today_sales: number;
  total_products: number;
  total_clients: number;
  total_paid: string;
  total_remaining: string;
  paid_sales_count: number;
  partially_paid_sales_count: number;
  unpaid_sales_count: number;
};

export function getDashboardStats(): Promise<DashboardStats> {
  return apiRequest<DashboardStats>("/api/dashboard/stats");
}

export { API_BASE_URL };
