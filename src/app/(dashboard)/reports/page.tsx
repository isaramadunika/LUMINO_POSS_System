import { requireStoreContext } from "@/features/authentication/queries";
import { createClient } from "@/lib/supabase/server";
import { ReportsClient } from "@/components/analytics/reports-client";
import type { Product, Sale, UtilityPayment } from "@/types/database";

export default async function ReportsPage() {
  const ctx = await requireStoreContext();
  const supabase = await createClient();

  const [{ data: sales }, { data: products }, { data: utilityPayments }] =
    await Promise.all([
      supabase
        .from("sales")
        .select("*")
        .eq("store_id", ctx.store.id)
        .order("created_at", { ascending: false })
        .limit(500),
      supabase
        .from("products")
        .select("*")
        .eq("store_id", ctx.store.id)
        .order("name", { ascending: true }),
      supabase
        .from("utility_payments")
        .select("*")
        .eq("store_id", ctx.store.id)
        .order("created_at", { ascending: false })
        .limit(500),
    ]);

  return (
    <ReportsClient
      sales={(sales as Sale[]) ?? []}
      products={(products as Product[]) ?? []}
      utilityPayments={(utilityPayments as UtilityPayment[]) ?? []}
      currencySymbol={ctx.settings.currency_symbol}
    />
  );
}
