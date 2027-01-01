import { requireStoreContext } from "@/features/authentication/queries";
import { createClient } from "@/lib/supabase/server";
import { ProductsClient } from "@/components/products/products-client";
import type { Category, Product } from "@/types/database";

export default async function ProductsPage() {
  const ctx = await requireStoreContext();
  const supabase = await createClient();

  const [{ data: products }, { data: categories }] = await Promise.all([
    supabase
      .from("products")
      .select("*, category:categories(id, name, color)")
      .eq("store_id", ctx.store.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("categories")
      .select("*")
      .eq("store_id", ctx.store.id)
      .order("name", { ascending: true }),
  ]);

  return (
    <ProductsClient
      initialProducts={(products as Product[]) ?? []}
      categories={(categories as Category[]) ?? []}
      storeId={ctx.store.id}
      storeName={ctx.store.name}
      currencySymbol={ctx.settings.currency_symbol}
    />
  );
}
