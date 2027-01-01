import { requireStoreContext } from "@/features/authentication/queries";
import { createClient } from "@/lib/supabase/server";
import { UtilityPaymentsClient } from "@/components/utility-payments/utility-payments-client";
import type { UtilityPayment } from "@/types/database";

export default async function UtilityPaymentsPage() {
  const ctx = await requireStoreContext();
  const supabase = await createClient();

  const { data: payments } = await supabase
    .from("utility_payments")
    .select("*")
    .eq("store_id", ctx.store.id)
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <UtilityPaymentsClient
      initialPayments={(payments as UtilityPayment[]) ?? []}
      store={ctx.store}
      settings={ctx.settings}
    />
  );
}
