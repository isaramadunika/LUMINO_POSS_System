-- LUMINO POS v1.0 — Multi-Tenant Row Level Security (RLS) & Storage Policies
-- PostgreSQL / Supabase Migration 0002

-- ============================================================================
-- 1. Security Definer Helper to Resolve Current Authenticated User's Store
-- ============================================================================
CREATE OR REPLACE FUNCTION public.current_store_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT store_id
  FROM public.user_profiles
  WHERE id = auth.uid()
  LIMIT 1;
$$;

-- ============================================================================
-- 2. Enable RLS on Every Tenant Table
-- ============================================================================
ALTER TABLE public.stores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sale_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.utility_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 3. Stores Policies
-- ============================================================================
CREATE POLICY "stores_select_own" ON public.stores
  FOR SELECT USING (id = public.current_store_id());

CREATE POLICY "stores_update_own" ON public.stores
  FOR UPDATE USING (id = public.current_store_id())
  WITH CHECK (id = public.current_store_id());

-- ============================================================================
-- 4. User Profiles Policies
-- ============================================================================
CREATE POLICY "user_profiles_select_same_store" ON public.user_profiles
  FOR SELECT USING (id = auth.uid() OR store_id = public.current_store_id());

CREATE POLICY "user_profiles_update_self" ON public.user_profiles
  FOR UPDATE USING (id = auth.uid())
  WITH CHECK (id = auth.uid() AND store_id = public.current_store_id());

-- ============================================================================
-- 5. Store Settings Policies
-- ============================================================================
CREATE POLICY "store_settings_all_own" ON public.store_settings
  FOR ALL USING (store_id = public.current_store_id())
  WITH CHECK (store_id = public.current_store_id());

-- ============================================================================
-- 6. Categories Policies
-- ============================================================================
CREATE POLICY "categories_all_own" ON public.categories
  FOR ALL USING (store_id = public.current_store_id())
  WITH CHECK (store_id = public.current_store_id());

-- ============================================================================
-- 7. Products Policies
-- ============================================================================
CREATE POLICY "products_all_own" ON public.products
  FOR ALL USING (store_id = public.current_store_id())
  WITH CHECK (store_id = public.current_store_id());

-- ============================================================================
-- 8. Sales, Sale Items, Payments Policies
-- ============================================================================
CREATE POLICY "sales_all_own" ON public.sales
  FOR ALL USING (store_id = public.current_store_id())
  WITH CHECK (store_id = public.current_store_id());

CREATE POLICY "sale_items_all_own" ON public.sale_items
  FOR ALL USING (store_id = public.current_store_id())
  WITH CHECK (store_id = public.current_store_id());

CREATE POLICY "payments_all_own" ON public.payments
  FOR ALL USING (store_id = public.current_store_id())
  WITH CHECK (store_id = public.current_store_id());

-- ============================================================================
-- 9. Utility Payments Policies
-- ============================================================================
CREATE POLICY "utility_payments_all_own" ON public.utility_payments
  FOR ALL USING (store_id = public.current_store_id())
  WITH CHECK (store_id = public.current_store_id());

-- ============================================================================
-- 10. Inventory Transactions Policies
-- ============================================================================
CREATE POLICY "inventory_transactions_all_own" ON public.inventory_transactions
  FOR ALL USING (store_id = public.current_store_id())
  WITH CHECK (store_id = public.current_store_id());

-- ============================================================================
-- 11. Audit Logs Policies (Append-only for store members, readable by store)
-- ============================================================================
CREATE POLICY "audit_logs_select_own" ON public.audit_logs
  FOR SELECT USING (store_id = public.current_store_id());

CREATE POLICY "audit_logs_insert_own" ON public.audit_logs
  FOR INSERT WITH CHECK (store_id = public.current_store_id());

-- ============================================================================
-- 12. Supabase Storage Buckets & Tenant-Scoped Policies
-- ============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('store-logos', 'store-logos', TRUE),
  ('product-images', 'product-images', TRUE)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "storage_read_public_assets" ON storage.objects
  FOR SELECT USING (bucket_id IN ('store-logos', 'product-images'));

CREATE POLICY "storage_upload_own_store_folder" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id IN ('store-logos', 'product-images')
    AND (storage.foldername(name))[1] = public.current_store_id()::text
  );

CREATE POLICY "storage_update_own_store_folder" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id IN ('store-logos', 'product-images')
    AND (storage.foldername(name))[1] = public.current_store_id()::text
  );

CREATE POLICY "storage_delete_own_store_folder" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id IN ('store-logos', 'product-images')
    AND (storage.foldername(name))[1] = public.current_store_id()::text
  );
