-- LUMINO POS v1.0 — Atomic Database RPC Functions
-- PostgreSQL / Supabase Migration 0003

-- ============================================================================
-- 1. Register Store & Owner Profile Atomically After Supabase Auth Signup
-- ============================================================================
CREATE OR REPLACE FUNCTION public.register_store_and_owner(
  p_store_name TEXT,
  p_owner_name TEXT,
  p_email TEXT,
  p_phone TEXT DEFAULT NULL,
  p_address TEXT DEFAULT NULL,
  p_language TEXT DEFAULT 'en'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_store_id UUID;
  v_slug TEXT;
  v_lang TEXT;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  -- Prevent duplicate store creation if user already has a profile
  SELECT store_id INTO v_store_id
  FROM public.user_profiles
  WHERE id = v_user_id;

  IF v_store_id IS NOT NULL THEN
    RETURN v_store_id;
  END IF;

  v_lang := CASE WHEN p_language IN ('en', 'si', 'ta') THEN p_language ELSE 'en' END;
  v_slug := lower(regexp_replace(trim(p_store_name), '[^a-zA-Z0-9]+', '-', 'g'))
            || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 6);

  INSERT INTO public.stores (name, slug, address, phone, email, currency_code)
  VALUES (trim(p_store_name), v_slug, p_address, p_phone, lower(trim(p_email)), 'LKR')
  RETURNING id INTO v_store_id;

  INSERT INTO public.store_settings (store_id, default_language, currency_symbol, invoice_prefix)
  VALUES (v_store_id, v_lang, 'Rs.', 'INV');

  INSERT INTO public.user_profiles (id, store_id, full_name, email, role, preferred_language)
  VALUES (v_user_id, v_store_id, trim(p_owner_name), lower(trim(p_email)), 'owner', v_lang);

  INSERT INTO public.audit_logs (store_id, user_id, action, entity_type, entity_id, metadata)
  VALUES (
    v_store_id,
    v_user_id,
    'store.registered',
    'store',
    v_store_id,
    jsonb_build_object('store_name', trim(p_store_name), 'language', v_lang)
  );

  RETURN v_store_id;
END;
$$;

-- ============================================================================
-- 2. Complete Sale Atomically (Server-Side Price, Discount & Stock Enforcement)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.complete_sale(
  p_items JSONB,
  p_payment_method TEXT,
  p_amount_tendered NUMERIC DEFAULT NULL,
  p_additional_charges NUMERIC DEFAULT 0,
  p_reference_number TEXT DEFAULT NULL,
  p_notes TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_store_id UUID;
  v_invoice_prefix TEXT;
  v_invoice_number TEXT;
  v_seq INTEGER;
  v_sale_id UUID;
  v_item JSONB;
  v_product RECORD;
  v_qty INTEGER;
  v_unit_discount NUMERIC(12,2);
  v_final_unit_price NUMERIC(12,2);
  v_line_subtotal NUMERIC(12,2);
  v_line_discount NUMERIC(12,2);
  v_line_total NUMERIC(12,2);
  v_subtotal NUMERIC(12,2) := 0;
  v_discount_total NUMERIC(12,2) := 0;
  v_charges NUMERIC(12,2);
  v_total_amount NUMERIC(12,2);
  v_tendered NUMERIC(12,2);
  v_change NUMERIC(12,2) := 0;
  v_category_name TEXT;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT store_id INTO v_store_id
  FROM public.user_profiles
  WHERE id = v_user_id;

  IF v_store_id IS NULL THEN
    RAISE EXCEPTION 'User store profile not found';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Sale must contain at least one item';
  END IF;

  v_charges := GREATEST(COALESCE(ROUND(p_additional_charges, 2), 0), 0);

  SELECT COALESCE(invoice_prefix, 'INV') INTO v_invoice_prefix
  FROM public.store_settings
  WHERE store_id = v_store_id;

  SELECT COUNT(*) + 1 INTO v_seq
  FROM public.sales
  WHERE store_id = v_store_id
    AND created_at >= date_trunc('day', NOW());

  v_invoice_number := v_invoice_prefix || '-' || to_char(NOW(), 'YYYYMMDD') || '-' || lpad(v_seq::text, 4, '0');

  -- First pass: lock products, verify stock, and compute authoritative totals
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := (v_item->>'quantity')::INTEGER;
    IF v_qty IS NULL OR v_qty <= 0 THEN
      RAISE EXCEPTION 'Invalid quantity for product %', (v_item->>'product_id');
    END IF;

    SELECT * INTO v_product
    FROM public.products
    WHERE id = (v_item->>'product_id')::UUID
      AND store_id = v_store_id
      AND is_active = TRUE
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Product not found or inactive: %', (v_item->>'product_id');
    END IF;

    IF v_product.stock_quantity < v_qty THEN
      RAISE EXCEPTION 'Insufficient stock for % (available: %, requested: %)',
        v_product.name, v_product.stock_quantity, v_qty;
    END IF;

    v_unit_discount := ROUND((v_product.selling_price * v_product.discount_percent) / 100.0, 2);
    v_final_unit_price := ROUND(v_product.selling_price - v_unit_discount, 2);
    v_line_subtotal := ROUND(v_product.selling_price * v_qty, 2);
    v_line_discount := ROUND(v_unit_discount * v_qty, 2);
    v_line_total := ROUND(v_final_unit_price * v_qty, 2);

    v_subtotal := v_subtotal + v_line_subtotal;
    v_discount_total := v_discount_total + v_line_discount;
  END LOOP;

  v_total_amount := ROUND((v_subtotal - v_discount_total) + v_charges, 2);
  IF v_total_amount < 0 THEN
    v_total_amount := 0;
  END IF;

  v_tendered := COALESCE(ROUND(p_amount_tendered, 2), v_total_amount);
  IF lower(trim(p_payment_method)) = 'cash' AND v_tendered < v_total_amount THEN
    RAISE EXCEPTION 'Amount tendered (%) is less than total payable (%)', v_tendered, v_total_amount;
  END IF;

  IF v_tendered > v_total_amount THEN
    v_change := ROUND(v_tendered - v_total_amount, 2);
  END IF;

  INSERT INTO public.sales (
    store_id, cashier_id, invoice_number, subtotal, discount_total,
    additional_charges, total_amount, status, notes
  ) VALUES (
    v_store_id, v_user_id, v_invoice_number, v_subtotal, v_discount_total,
    v_charges, v_total_amount, 'completed', p_notes
  )
  RETURNING id INTO v_sale_id;

  -- Second pass: insert sale_items, decrement stock, log inventory transactions
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := (v_item->>'quantity')::INTEGER;

    SELECT * INTO v_product
    FROM public.products
    WHERE id = (v_item->>'product_id')::UUID
      AND store_id = v_store_id;

    SELECT name INTO v_category_name
    FROM public.categories
    WHERE id = v_product.category_id;

    v_unit_discount := ROUND((v_product.selling_price * v_product.discount_percent) / 100.0, 2);
    v_final_unit_price := ROUND(v_product.selling_price - v_unit_discount, 2);
    v_line_total := ROUND(v_final_unit_price * v_qty, 2);

    INSERT INTO public.sale_items (
      store_id, sale_id, product_id, product_name_snapshot, barcode_snapshot,
      category_name_snapshot, unit_price, cost_price_snapshot, discount_percent,
      discount_amount, final_unit_price, quantity, line_total
    ) VALUES (
      v_store_id, v_sale_id, v_product.id, v_product.name, v_product.barcode,
      v_category_name, v_product.selling_price, v_product.cost_price, v_product.discount_percent,
      v_unit_discount, v_final_unit_price, v_qty, v_line_total
    );

    UPDATE public.products
    SET stock_quantity = stock_quantity - v_qty
    WHERE id = v_product.id;

    INSERT INTO public.inventory_transactions (
      store_id, product_id, type, quantity_change, previous_stock, new_stock,
      reference_id, notes, created_by
    ) VALUES (
      v_store_id, v_product.id, 'sale', -v_qty, v_product.stock_quantity,
      v_product.stock_quantity - v_qty, v_sale_id,
      'POS Sale ' || v_invoice_number, v_user_id
    );
  END LOOP;

  INSERT INTO public.payments (
    store_id, sale_id, method, amount, amount_tendered, change_given,
    reference_number, status
  ) VALUES (
    v_store_id, v_sale_id, trim(p_payment_method), v_total_amount,
    v_tendered, v_change, p_reference_number, 'completed'
  );

  INSERT INTO public.audit_logs (store_id, user_id, action, entity_type, entity_id, metadata)
  VALUES (
    v_store_id, v_user_id, 'sale.completed', 'sale', v_sale_id,
    jsonb_build_object(
      'invoice_number', v_invoice_number,
      'total_amount', v_total_amount,
      'payment_method', trim(p_payment_method)
    )
  );

  RETURN jsonb_build_object(
    'sale_id', v_sale_id,
    'invoice_number', v_invoice_number,
    'subtotal', v_subtotal,
    'discount_total', v_discount_total,
    'additional_charges', v_charges,
    'total_amount', v_total_amount,
    'amount_tendered', v_tendered,
    'change_given', v_change
  );
END;
$$;

-- ============================================================================
-- 3. Adjust Product Stock Atomically
-- ============================================================================
CREATE OR REPLACE FUNCTION public.adjust_product_stock(
  p_product_id UUID,
  p_quantity_change INTEGER,
  p_type TEXT DEFAULT 'adjustment',
  p_notes TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_store_id UUID;
  v_product RECORD;
  v_new_stock INTEGER;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT store_id INTO v_store_id
  FROM public.user_profiles
  WHERE id = v_user_id;

  SELECT * INTO v_product
  FROM public.products
  WHERE id = p_product_id AND store_id = v_store_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Product not found';
  END IF;

  v_new_stock := v_product.stock_quantity + p_quantity_change;
  IF v_new_stock < 0 THEN
    RAISE EXCEPTION 'Stock cannot be negative (current: %, change: %)',
      v_product.stock_quantity, p_quantity_change;
  END IF;

  UPDATE public.products
  SET stock_quantity = v_new_stock
  WHERE id = v_product.id;

  INSERT INTO public.inventory_transactions (
    store_id, product_id, type, quantity_change, previous_stock, new_stock,
    notes, created_by
  ) VALUES (
    v_store_id, v_product.id,
    CASE WHEN p_type IN ('restock', 'adjustment', 'return', 'initial') THEN p_type ELSE 'adjustment' END,
    p_quantity_change, v_product.stock_quantity, v_new_stock,
    p_notes, v_user_id
  );

  INSERT INTO public.audit_logs (store_id, user_id, action, entity_type, entity_id, metadata)
  VALUES (
    v_store_id, v_user_id, 'inventory.adjusted', 'product', v_product.id,
    jsonb_build_object(
      'previous_stock', v_product.stock_quantity,
      'new_stock', v_new_stock,
      'quantity_change', p_quantity_change
    )
  );

  RETURN jsonb_build_object(
    'product_id', v_product.id,
    'previous_stock', v_product.stock_quantity,
    'new_stock', v_new_stock
  );
END;
$$;
