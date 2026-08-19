/** Shared TypeScript types aligned with backend Pydantic schemas. */

export type User = {
  id: number;
  email: string;
  full_name: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type Product = {
  id: number;
  reference: string;
  name: string;
  image_url: string | null;
  normal_price: string;
  created_at: string;
  updated_at: string;
};

export type Client = {
  id: number;
  name: string;
  phone: string | null;
  created_at: string;
};

export type SaleStatus =
  | "unpaid"
  | "partially_paid"
  | "paid"
  | "cancelled";

export type SaleItem = {
  id: number;
  sale_id: number;
  product_id: number | null;
  product_name: string;
  product_reference: string | null;
  unit_price: string;
  quantity: number;
  discount_amount: string;
  line_total: string;
  created_at: string;
};

export type Sale = {
  id: number;
  client_id: number | null;
  user_id: number | null;
  invoice_number: string;
  status: SaleStatus;
  subtotal: string;
  discount_amount: string;
  tax_rate: string;
  tax_amount: string;
  total_amount: string;
  amount_paid: string;
  notes: string | null;
  sale_date: string;
  items: SaleItem[];
  created_at: string;
  updated_at: string;
  remaining_amount?: string;
  payments?: Payment[];
};

export type PaymentMethod =
  | "cash"
  | "mobile_money"
  | "card"
  | "bank_transfer"
  | "other";

export type Payment = {
  id: number;
  sale_id: number;
  amount: string;
  payment_method: PaymentMethod;
  payment_date: string;
  reference: string | null;
  notes: string | null;
  created_at: string;
};

export type ShopSettings = {
  id: number;
  user_id: number | null;
  shop_name: string;
  phone: string | null;
  address: string | null;
  email: string | null;
  created_at: string;
  updated_at: string;
};
