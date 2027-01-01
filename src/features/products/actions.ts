"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { categorySchema, productSchema } from "@/lib/validations/schemas";
import type { ActionResult } from "@/features/authentication/actions";
import type { Category, Product } from "@/types/database";

async function getAuthStore() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, storeId: null };

  const { data: profile } = await supabase
    .from("user_profiles")
    .select("store_id")
    .eq("id", user.id)
    .single();

  return { supabase, user, storeId: profile?.store_id ?? null };
}

export async function createCategoryAction(
  payload: unknown
): Promise<ActionResult<Category>> {
  const parsed = categorySchema.safeParse(payload);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid category" };
  }

  const { supabase, user, storeId } = await getAuthStore();
  if (!user || !storeId) return { success: false, error: "Unauthorized" };

  const { data, error } = await supabase
    .from("categories")
    .insert({
      store_id: storeId,
      name: parsed.data.name,
      description: parsed.data.description || null,
      color: parsed.data.color,
    })
    .select("*")
    .single();

  if (error) return { success: false, error: error.message };

  revalidatePath("/categories");
  revalidatePath("/products");
  revalidatePath("/pos");
  return { success: true, data: data as Category };
}

export async function updateCategoryAction(
  id: string,
  payload: unknown
): Promise<ActionResult<Category>> {
  const parsed = categorySchema.safeParse(payload);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid category" };
  }

  const { supabase, user, storeId } = await getAuthStore();
  if (!user || !storeId) return { success: false, error: "Unauthorized" };

  const { data, error } = await supabase
    .from("categories")
    .update({
      name: parsed.data.name,
      description: parsed.data.description || null,
      color: parsed.data.color,
    })
    .eq("id", id)
    .eq("store_id", storeId)
    .select("*")
    .single();

  if (error) return { success: false, error: error.message };

  revalidatePath("/categories");
  revalidatePath("/products");
  return { success: true, data: data as Category };
}

export async function deleteCategoryAction(id: string): Promise<ActionResult> {
  const { supabase, user, storeId } = await getAuthStore();
  if (!user || !storeId) return { success: false, error: "Unauthorized" };

  const { error } = await supabase
    .from("categories")
    .delete()
    .eq("id", id)
    .eq("store_id", storeId);

  if (error) return { success: false, error: error.message };
  revalidatePath("/categories");
  revalidatePath("/products");
  return { success: true };
}

export async function findProductByBarcodeAction(
  barcode: string
): Promise<ActionResult<Product | null>> {
  const clean = barcode.trim();
  if (!clean) return { success: true, data: null };

  const { supabase, storeId } = await getAuthStore();
  if (!storeId) return { success: false, error: "Unauthorized" };

  const { data, error } = await supabase
    .from("products")
    .select("*, category:categories(id, name, color)")
    .eq("store_id", storeId)
    .eq("barcode", clean)
    .maybeSingle();

  if (error) return { success: false, error: error.message };
  return { success: true, data: (data as Product) ?? null };
}

export async function createProductAction(
  payload: unknown
): Promise<ActionResult<Product>> {
  const parsed = productSchema.safeParse(payload);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid product" };
  }

  const { supabase, user, storeId } = await getAuthStore();
  if (!user || !storeId) return { success: false, error: "Unauthorized" };

  const { data, error } = await supabase
    .from("products")
    .insert({
      store_id: storeId,
      category_id: parsed.data.category_id || null,
      name: parsed.data.name,
      description: parsed.data.description || null,
      barcode: parsed.data.barcode,
      barcode_format: parsed.data.barcode_format,
      selling_price: parsed.data.selling_price,
      cost_price: parsed.data.cost_price,
      discount_percent: parsed.data.discount_percent,
      stock_quantity: parsed.data.stock_quantity,
      min_stock_level: parsed.data.min_stock_level,
      image_url: parsed.data.image_url || null,
    })
    .select("*, category:categories(id, name, color)")
    .single();

  if (error) {
    if (error.code === "23505") {
      return {
        success: false,
        error: "A product with this barcode already exists in your store.",
      };
    }
    return { success: false, error: error.message };
  }

  if (parsed.data.stock_quantity > 0) {
    await supabase.from("inventory_transactions").insert({
      store_id: storeId,
      product_id: data.id,
      type: "initial",
      quantity_change: parsed.data.stock_quantity,
      previous_stock: 0,
      new_stock: parsed.data.stock_quantity,
      notes: "Initial stock on product creation",
      created_by: user.id,
    });
  }

  await supabase.from("audit_logs").insert({
    store_id: storeId,
    user_id: user.id,
    action: "product.created",
    entity_type: "product",
    entity_id: data.id,
    metadata: { name: data.name, barcode: data.barcode },
  });

  revalidatePath("/products");
  revalidatePath("/pos");
  revalidatePath("/dashboard");
  revalidatePath("/inventory");
  return { success: true, data: data as Product };
}

export async function updateProductAction(
  id: string,
  payload: unknown
): Promise<ActionResult<Product>> {
  const parsed = productSchema.safeParse(payload);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid product" };
  }

  const { supabase, user, storeId } = await getAuthStore();
  if (!user || !storeId) return { success: false, error: "Unauthorized" };

  const { data, error } = await supabase
    .from("products")
    .update({
      category_id: parsed.data.category_id || null,
      name: parsed.data.name,
      description: parsed.data.description || null,
      barcode: parsed.data.barcode,
      barcode_format: parsed.data.barcode_format,
      selling_price: parsed.data.selling_price,
      cost_price: parsed.data.cost_price,
      discount_percent: parsed.data.discount_percent,
      stock_quantity: parsed.data.stock_quantity,
      min_stock_level: parsed.data.min_stock_level,
      image_url: parsed.data.image_url || null,
    })
    .eq("id", id)
    .eq("store_id", storeId)
    .select("*, category:categories(id, name, color)")
    .single();

  if (error) {
    if (error.code === "23505") {
      return {
        success: false,
        error: "A product with this barcode already exists in your store.",
      };
    }
    return { success: false, error: error.message };
  }

  revalidatePath("/products");
  revalidatePath("/pos");
  revalidatePath("/dashboard");
  revalidatePath("/inventory");
  return { success: true, data: data as Product };
}

export async function deleteProductAction(id: string): Promise<ActionResult> {
  const { supabase, user, storeId } = await getAuthStore();
  if (!user || !storeId) return { success: false, error: "Unauthorized" };

  const { error } = await supabase
    .from("products")
    .delete()
    .eq("id", id)
    .eq("store_id", storeId);

  if (error) return { success: false, error: error.message };

  revalidatePath("/products");
  revalidatePath("/pos");
  revalidatePath("/dashboard");
  revalidatePath("/inventory");
  return { success: true };
}
