import { requireStoreContext } from "@/features/authentication/queries";
import { createClient } from "@/lib/supabase/server";
import { PosTerminal } from "@/components/billing/pos-terminal";
import type { Category, Product } from "@/types/database";

export default async function PosPage() {
  const ctx = await requireStoreContext();
  const supabase = await createClient();

  const [{ data: products }, { data: categories }] = await Promise.all([
    supabase
      .from("products")
      .select("*, category:categories(id, name, color)")
      .eq("store_id", ctx.store.id)
      .eq("is_active", true)
      .order("name", { ascending: true }),
    supabase
      .from("categories")
      .select("*")
      .eq("store_id", ctx.store.id)
      .order("name", { ascending: true }),
  ]);

  return (
    <PosTerminal
      initialProducts={(products as Product[]) ?? []}
      categories={(categories as Category[]) ?? []}
      store={ctx.store}
      settings={ctx.settings}
    />
  );
}
