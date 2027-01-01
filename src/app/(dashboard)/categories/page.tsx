import { requireStoreContext } from "@/features/authentication/queries";
import { createClient } from "@/lib/supabase/server";
import { CategoriesClient } from "@/components/products/categories-client";
import type { Category } from "@/types/database";

export default async function CategoriesPage() {
  const ctx = await requireStoreContext();
  const supabase = await createClient();

  const { data: categories } = await supabase
    .from("categories")
    .select("*")
    .eq("store_id", ctx.store.id)
    .order("name", { ascending: true });

  return <CategoriesClient initialCategories={(categories as Category[]) ?? []} />;
}
