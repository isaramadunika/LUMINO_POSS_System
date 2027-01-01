export type Locale = "en" | "si" | "ta";

export type UserRole = "owner" | "manager" | "cashier";

export type BarcodeFormat =
  | "ean13"
  | "ean8"
  | "upca"
  | "upce"
  | "code128"
  | "code39"
  | "qrcode";

export type SaleStatus = "completed" | "cancelled" | "refunded";
export type UtilityPaymentStatus = "pending" | "paid" | "authorized" | "cancelled";
export type InventoryTransactionType =
  | "sale"
  | "restock"
  | "adjustment"
  | "return"
  | "initial";

export interface Store {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  currency_code: string;
  tax_rate: number;
  created_at: string;
  updated_at: string;
}

export interface UserProfile {
  id: string;
  store_id: string;
  full_name: string;
  email: string;
  role: UserRole;
  preferred_language: Locale;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface StoreSettings {
  id: string;
  store_id: string;
  default_language: Locale;
  currency_symbol: string;
  invoice_prefix: string;
  receipt_header: string | null;
  receipt_footer: string | null;
  low_stock_threshold: number;
  custom_payment_methods: string[];
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  store_id: string;
  name: string;
  description: string | null;
  color: string | null;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  store_id: string;
  category_id: string | null;
  name: string;
  description: string | null;
  image_url: string | null;
  barcode: string;
  barcode_format: BarcodeFormat;
  selling_price: number;
  cost_price: number;
  discount_percent: number;
  discount_amount: number;
  final_price: number;
  stock_quantity: number;
  min_stock_level: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  category?: Pick<Category, "id" | "name" | "color"> | null;
}

export interface Sale {
  id: string;
  store_id: string;
  cashier_id: string | null;
  invoice_number: string;
  subtotal: number;
  discount_total: number;
  additional_charges: number;
  total_amount: number;
  status: SaleStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
  sale_items?: SaleItem[];
  payments?: Payment[];
}

export interface SaleItem {
  id: string;
  store_id: string;
  sale_id: string;
  product_id: string | null;
  product_name_snapshot: string;
  barcode_snapshot: string;
  category_name_snapshot: string | null;
  unit_price: number;
  cost_price_snapshot: number;
  discount_percent: number;
  discount_amount: number;
  final_unit_price: number;
  quantity: number;
  line_total: number;
  created_at: string;
}

export interface Payment {
  id: string;
  store_id: string;
  sale_id: string;
  method: string;
  amount: number;
  amount_tendered: number | null;
  change_given: number;
  reference_number: string | null;
  status: "completed" | "pending" | "failed" | "refunded";
  created_at: string;
  updated_at: string;
}

export interface UtilityPayment {
  id: string;
  store_id: string;
  utility_type: "electricity" | "water" | "telecom" | "other";
  provider_name: string;
  customer_name: string;
  account_reference: string;
  amount: number;
  payment_date: string;
  payment_method: string;
  transaction_reference: string;
  receipt_number: string;
  status: UtilityPaymentStatus;
  recorded_by: string | null;
  authorized_by: string | null;
  authorized_by_name: string | null;
  authorized_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface InventoryTransaction {
  id: string;
  store_id: string;
  product_id: string;
  type: InventoryTransactionType;
  quantity_change: number;
  previous_stock: number;
  new_stock: number;
  reference_id: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  product?: Pick<Product, "id" | "name" | "barcode"> | null;
}

export interface StoreContext {
  user: UserProfile;
  store: Store;
  settings: StoreSettings;
}
