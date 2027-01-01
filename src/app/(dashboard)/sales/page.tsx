import { requireStoreContext } from "@/features/authentication/queries";
import { createClient } from "@/lib/supabase/server";
import { SalesHistoryClient } from "@/components/billing/sales-history-client";
import type { Sale } from "@/types/database";

export default async function SalesPage() {
  const ctx = await requireStoreContext();
  const supabase = await createClient();

  const { data: sales } = await supabase
    .from("sales")
    .select("*, sale_items(*), payments(*)")
    .eq("store_id", ctx.store.id)
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <SalesHistoryClient
      sales={(sales as Sale[]) ?? []}
      store={ctx.store}
      settings={ctx.settings}
    />
  );
}
