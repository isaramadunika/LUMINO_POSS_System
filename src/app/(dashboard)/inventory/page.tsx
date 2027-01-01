import { requireStoreContext } from "@/features/authentication/queries";
import { createClient } from "@/lib/supabase/server";
import { InventoryClient } from "@/components/products/inventory-client";
import type { InventoryTransaction, Product } from "@/types/database";

export default async function InventoryPage() {
  const ctx = await requireStoreContext();
  const supabase = await createClient();

  const [{ data: products }, { data: transactions }] = await Promise.all([
    supabase
      .from("products")
      .select("*")
      .eq("store_id", ctx.store.id)
      .order("name", { ascending: true }),
    supabase
      .from("inventory_transactions")
      .select("*, product:products(id, name, barcode)")
      .eq("store_id", ctx.store.id)
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  return (
    <InventoryClient
      products={(products as Product[]) ?? []}
      transactions={(transactions as InventoryTransaction[]) ?? []}
    />
  );
}
