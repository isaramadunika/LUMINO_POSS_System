import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/utils";
import type { Store, StoreContext, StoreSettings, UserProfile } from "@/types/database";

export async function getStoreContext(): Promise<StoreContext | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = await createClient();

  // Check if a Supabase Auth session exists; otherwise fall back to the default store directly
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let profile: UserProfile | null = null;
  let storeId: string | null = null;

  if (user) {
    const { data } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();
    if (data) {
      profile = data as UserProfile;
      storeId = profile.store_id;
    }
  }

  if (!storeId) {
    const { data: defaultStore } = await supabase
      .from("stores")
      .select("id")
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();
    storeId = defaultStore?.id ?? null;
  }

  if (!storeId) return null;

  const [{ data: store }, { data: settings }, { data: fallbackProfile }] =
    await Promise.all([
      supabase.from("stores").select("*").eq("id", storeId).single(),
      supabase
        .from("store_settings")
        .select("*")
        .eq("store_id", storeId)
        .single(),
      profile
        ? Promise.resolve({ data: profile })
        : supabase
            .from("user_profiles")
            .select("*")
            .eq("store_id", storeId)
            .order("created_at", { ascending: true })
            .limit(1)
            .maybeSingle(),
    ]);

  if (!store || !settings) return null;

  const resolvedProfile: UserProfile = (fallbackProfile as UserProfile) ?? {
    id: store.id,
    store_id: store.id,
    full_name: "Store Owner",
    email: store.email || "owner@luminopos.com",
    role: "owner",
    preferred_language: (settings.default_language as "en" | "si" | "ta") || "en",
    is_active: true,
    created_at: store.created_at,
    updated_at: store.updated_at,
  };

  return {
    user: resolvedProfile,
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
    throw new Error(
      "Could not load store from Supabase. Ensure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are configured and migrations are applied."
    );
  }
  return ctx;
}
