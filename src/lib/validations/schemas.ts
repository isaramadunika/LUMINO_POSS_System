import { z } from "zod";

export const localeSchema = z.enum(["en", "si", "ta"]);

export const barcodeFormatSchema = z.enum([
  "ean13",
  "ean8",
  "upca",
  "upce",
  "code128",
  "code39",
  "qrcode",
]);

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  language: localeSchema.optional(),
});

export const registerSchema = z.object({
  storeName: z.string().trim().min(2, "Store name must be at least 2 characters").max(100),
  ownerName: z.string().trim().min(2, "Full name must be at least 2 characters").max(100),
  email: z.string().trim().toLowerCase().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  address: z.string().trim().max(250).optional().or(z.literal("")),
  language: localeSchema.default("en"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email("Invalid email address"),
});

export const resetPasswordSchema = z
  .object({
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().min(8, "Please confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const categorySchema = z.object({
  name: z.string().trim().min(1, "Category name is required").max(80),
  description: z.string().trim().max(300).optional().or(z.literal("")),
  color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Invalid color hex code")
    .default("#6366f1"),
});

export const productSchema = z.object({
  name: z.string().trim().min(1, "Product name is required").max(140),
  description: z.string().trim().max(500).optional().or(z.literal("")),
  category_id: z.string().uuid().nullable().optional(),
  barcode: z.string().trim().min(3, "Barcode must be at least 3 characters").max(64),
  barcode_format: barcodeFormatSchema.default("code128"),
  selling_price: z.coerce
    .number()
    .min(0, "Selling price cannot be negative")
    .max(99999999, "Selling price is too high"),
  cost_price: z.coerce
    .number()
    .min(0, "Cost price cannot be negative")
    .max(99999999, "Cost price is too high")
    .default(0),
  discount_percent: z.coerce
    .number()
    .min(0, "Discount cannot be negative")
    .max(100, "Discount cannot exceed 100%")
    .default(0),
  stock_quantity: z.coerce
    .number()
    .int("Stock must be a whole number")
    .min(0, "Stock cannot be negative")
    .default(0),
  min_stock_level: z.coerce
    .number()
    .int("Minimum stock must be a whole number")
    .min(0, "Minimum stock cannot be negative")
    .default(5),
  image_url: z.string().url().nullable().optional().or(z.literal("")),
});

export const checkoutSchema = z.object({
  items: z
    .array(
      z.object({
        product_id: z.string().uuid(),
        quantity: z.number().int().positive(),
      })
    )
    .min(1, "Add at least one product to the bill"),
  payment_method: z.string().trim().min(1, "Payment method is required").max(50),
  amount_tendered: z.coerce.number().min(0).optional(),
  additional_charges: z.coerce.number().min(0).default(0),
  reference_number: z.string().trim().max(100).optional().or(z.literal("")),
  notes: z.string().trim().max(300).optional().or(z.literal("")),
});

export const inventoryAdjustmentSchema = z.object({
  product_id: z.string().uuid(),
  quantity_change: z.coerce
    .number()
    .int()
    .refine((n) => n !== 0, "Quantity change cannot be zero"),
  type: z.enum(["restock", "adjustment", "return"]),
  notes: z.string().trim().max(250).optional().or(z.literal("")),
});

export const utilityPaymentSchema = z.object({
  utility_type: z.enum(["electricity", "water", "telecom", "other"]).default("electricity"),
  provider_name: z.string().trim().min(2, "Provider name is required").max(100),
  customer_name: z.string().trim().min(2, "Customer name is required").max(120),
  account_reference: z.string().trim().min(3, "Account reference is required").max(80),
  amount: z.coerce.number().positive("Amount must be greater than zero"),
  payment_date: z.string().min(1, "Payment date is required"),
  payment_method: z.string().trim().min(1, "Payment method is required").max(50),
  transaction_reference: z.string().trim().min(2, "Transaction reference is required").max(100),
  status: z.enum(["pending", "paid", "authorized", "cancelled"]).default("paid"),
  notes: z.string().trim().max(300).optional().or(z.literal("")),
});

export const storeSettingsSchema = z.object({
  name: z.string().trim().min(2, "Store name is required").max(100),
  address: z.string().trim().max(250).optional().or(z.literal("")),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  email: z.string().trim().toLowerCase().email("Invalid email").optional().or(z.literal("")),
  currency_symbol: z.string().trim().min(1).max(10).default("Rs."),
  invoice_prefix: z.string().trim().min(1).max(12).default("INV"),
  receipt_header: z.string().trim().max(200).optional().or(z.literal("")),
  receipt_footer: z.string().trim().max(200).optional().or(z.literal("")),
  low_stock_threshold: z.coerce.number().int().min(0).default(5),
  default_language: localeSchema.default("en"),
  custom_payment_methods: z.array(z.string().trim().min(1).max(40)).default([]),
});
