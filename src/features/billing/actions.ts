"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { checkoutSchema } from "@/lib/validations/schemas";
import type { ActionResult } from "@/features/authentication/actions";
import type { Sale } from "@/types/database";

export async function completeSaleAction(
  payload: unknown
): Promise<ActionResult<Sale>> {
  const parsed = checkoutSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid checkout payload",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Unauthorized" };

  // Server-side atomic checkout via PostgreSQL RPC
  const { data: rpcResult, error: rpcError } = await supabase.rpc("complete_sale", {
    p_items: parsed.data.items,
    p_payment_method: parsed.data.payment_method,
    p_amount_tendered: parsed.data.amount_tendered ?? null,
    p_additional_charges: parsed.data.additional_charges,
    p_reference_number: parsed.data.reference_number || null,
    p_notes: parsed.data.notes || null,
  });

  if (rpcError || !rpcResult?.sale_id) {
    return {
      success: false,
      error: rpcError?.message ?? "Failed to complete sale",
    };
  }

  const { data: sale, error: fetchError } = await supabase
    .from("sales")
    .select("*, sale_items(*), payments(*)")
    .eq("id", rpcResult.sale_id)
    .single();

  if (fetchError || !sale) {
    return { success: false, error: fetchError?.message ?? "Sale created but could not load receipt" };
  }

  revalidatePath("/pos");
  revalidatePath("/sales");
  revalidatePath("/dashboard");
  revalidatePath("/products");
  revalidatePath("/inventory");
  revalidatePath("/analytics");

  return { success: true, data: sale as Sale };
}
