import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/utils";
import type { Store, StoreContext, StoreSettings, UserProfile } from "@/types/database";

export async function getStoreContext(): Promise<StoreContext | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  let { data: profile } = await supabase
    .from("user_profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  // Auto-provision store if user confirmed email and logged in for the first time
  if (!profile) {
    const meta = user.user_metadata ?? {};
    const storeName = (meta.store_name as string) || "My LUMINO Store";
    const ownerName = (meta.full_name as string) || user.email?.split("@")[0] || "Store Owner";
    const language = (meta.preferred_language as string) || "en";

    const { error: rpcError } = await supabase.rpc("register_store_and_owner", {
      p_store_name: storeName,
      p_owner_name: ownerName,
      p_email: user.email ?? "",
      p_phone: null,
      p_address: null,
      p_language: language,
    });

    if (!rpcError) {
      const refetch = await supabase
        .from("user_profiles")
        .select("*")
        .eq("id", user.id)
        .single();
      profile = refetch.data;
    }
  }

  if (!profile) return null;

  const [{ data: store }, { data: settings }] = await Promise.all([
    supabase.from("stores").select("*").eq("id", profile.store_id).single(),
    supabase
      .from("store_settings")
      .select("*")
      .eq("store_id", profile.store_id)
      .single(),
  ]);

  if (!store || !settings) return null;

  return {
    user: profile as UserProfile,
    store: store as Store,
    settings: {
      ...(settings as StoreSettings),
      custom_payment_methods: Array.isArray(settings.custom_payment_methods)
        ? (settings.custom_payment_methods as string[])
        : [],
    },
  };
}

export async function requireStoreContext(): Promise<StoreContext> {
  const ctx = await getStoreContext();
  if (!ctx) {
    redirect("/login");
  }
  return ctx;
}
