"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { inventoryAdjustmentSchema } from "@/lib/validations/schemas";
import type { ActionResult } from "@/features/authentication/actions";

export async function adjustStockAction(payload: unknown): Promise<ActionResult> {
  const parsed = inventoryAdjustmentSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid stock adjustment",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("adjust_product_stock", {
    p_product_id: parsed.data.product_id,
    p_quantity_change: parsed.data.quantity_change,
    p_type: parsed.data.type,
    p_notes: parsed.data.notes || null,
  });

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath("/inventory");
  revalidatePath("/products");
  revalidatePath("/pos");
  revalidatePath("/dashboard");
  return { success: true, data };
}
