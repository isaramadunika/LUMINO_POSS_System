"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { utilityPaymentSchema } from "@/lib/validations/schemas";
import type { ActionResult } from "@/features/authentication/actions";
import type { UtilityPayment, UtilityPaymentStatus } from "@/types/database";

export async function createUtilityPaymentAction(
  payload: unknown
): Promise<ActionResult<UtilityPayment>> {
  const parsed = utilityPaymentSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid utility payment data",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Unauthorized" };

  const { data: profile } = await supabase
    .from("user_profiles")
    .select("store_id, full_name")
    .eq("id", user.id)
    .single();
  if (!profile) return { success: false, error: "Store profile not found" };

  const receiptNumber = `UTL-${new Date()
    .toISOString()
    .slice(0, 10)
    .replace(/-/g, "")}-${Math.floor(1000 + Math.random() * 9000)}`;

  const isAuthorized = parsed.data.status === "authorized";

  const { data, error } = await supabase
    .from("utility_payments")
    .insert({
      store_id: profile.store_id,
      utility_type: parsed.data.utility_type,
      provider_name: parsed.data.provider_name,
      customer_name: parsed.data.customer_name,
      account_reference: parsed.data.account_reference,
      amount: parsed.data.amount,
      payment_date: new Date(parsed.data.payment_date).toISOString(),
      payment_method: parsed.data.payment_method,
      transaction_reference: parsed.data.transaction_reference,
      receipt_number: receiptNumber,
      status: parsed.data.status,
      recorded_by: user.id,
      authorized_by: isAuthorized ? user.id : null,
      authorized_by_name: isAuthorized ? profile.full_name : null,
      authorized_at: isAuthorized ? new Date().toISOString() : null,
      notes: parsed.data.notes || null,
    })
    .select("*")
    .single();

  if (error) return { success: false, error: error.message };

  await supabase.from("audit_logs").insert({
    store_id: profile.store_id,
    user_id: user.id,
    action: "utility_payment.created",
    entity_type: "utility_payment",
    entity_id: data.id,
    metadata: {
      receipt_number: receiptNumber,
      amount: parsed.data.amount,
      status: parsed.data.status,
    },
  });

  revalidatePath("/utility-payments");
  revalidatePath("/reports");
  return { success: true, data: data as UtilityPayment };
}

export async function updateUtilityPaymentStatusAction(
  id: string,
  status: UtilityPaymentStatus
): Promise<ActionResult<UtilityPayment>> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Unauthorized" };

  const { data: profile } = await supabase
    .from("user_profiles")
    .select("store_id, full_name")
    .eq("id", user.id)
    .single();
  if (!profile) return { success: false, error: "Store profile not found" };

  const updatePayload: Record<string, unknown> = { status };
  if (status === "authorized") {
    updatePayload.authorized_by = user.id;
    updatePayload.authorized_by_name = profile.full_name;
    updatePayload.authorized_at = new Date().toISOString();
  }

  const { data, error } = await supabase
    .from("utility_payments")
    .update(updatePayload)
    .eq("id", id)
    .eq("store_id", profile.store_id)
    .select("*")
    .single();

  if (error) return { success: false, error: error.message };

  await supabase.from("audit_logs").insert({
    store_id: profile.store_id,
    user_id: user.id,
    action: `utility_payment.${status}`,
    entity_type: "utility_payment",
    entity_id: id,
    metadata: { status, authorized_by: profile.full_name },
  });

  revalidatePath("/utility-payments");
  revalidatePath("/reports");
  return { success: true, data: data as UtilityPayment };
}
