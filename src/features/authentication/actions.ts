"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { LOCALE_COOKIE, normalizeLocale } from "@/lib/i18n/config";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  storeSettingsSchema,
} from "@/lib/validations/schemas";
import { isSupabaseConfigured } from "@/lib/utils";
import type { Locale } from "@/types/database";

export interface ActionResult<T = unknown> {
  success: boolean;
  error?: string;
  data?: T;
}

export async function setUserLocaleAction(locale: Locale): Promise<ActionResult> {
  const safeLocale = normalizeLocale(locale);
  const cookieStore = await cookies();
  cookieStore.set(LOCALE_COOKIE, safeLocale, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        await supabase
          .from("user_profiles")
          .update({ preferred_language: safeLocale })
          .eq("id", user.id);
      }
    } catch {
      // Cookie is already updated even if DB sync is skipped
    }
  }

  return { success: true };
}

export async function loginAction(formData: {
  email: string;
  password: string;
  language?: Locale;
}): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return {
      success: false,
      error:
        "Supabase environment variables are not configured. Copy .env.example to .env.local and add your Supabase URL and Anon Key.",
    };
  }

  const parsed = loginSchema.safeParse(formData);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error || !data.user) {
    const msg = error?.message ?? "Invalid email or password";
    if (msg.toLowerCase().includes("email not confirmed")) {
      return {
        success: false,
        error:
          "Please confirm your email address from the verification link sent to your inbox (or disable 'Confirm email' in Supabase Auth settings).",
        data: { needsConfirmation: true },
      };
    }
    return { success: false, error: msg };
  }

  const cookieStore = await cookies();
  if (parsed.data.language) {
    const lang = normalizeLocale(parsed.data.language);
    cookieStore.set(LOCALE_COOKIE, lang, {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
    });
    await supabase
      .from("user_profiles")
      .update({ preferred_language: lang })
      .eq("id", data.user.id);
  } else {
    const { data: profile } = await supabase
      .from("user_profiles")
      .select("preferred_language")
      .eq("id", data.user.id)
      .single();
    if (profile?.preferred_language) {
      cookieStore.set(LOCALE_COOKIE, normalizeLocale(profile.preferred_language), {
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
        sameSite: "lax",
      });
    }
  }

  return { success: true };
}

export async function registerStoreAction(formData: {
  storeName: string;
  ownerName: string;
  email: string;
  password: string;
  phone?: string;
  address?: string;
  language: Locale;
}): Promise<ActionResult<{ needsEmailConfirmation?: boolean }>> {
  if (!isSupabaseConfigured()) {
    return {
      success: false,
      error:
        "Supabase environment variables are not configured. Copy .env.example to .env.local and add your Supabase credentials.",
    };
  }

  const parsed = registerSchema.safeParse(formData);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: {
        full_name: parsed.data.ownerName,
        store_name: parsed.data.storeName,
        preferred_language: parsed.data.language,
      },
    },
  });

  if (signUpError || !signUpData.user) {
    const msg = signUpError?.message ?? "Failed to create account";
    if (msg.toLowerCase().includes("rate limit")) {
      return {
        success: false,
        error:
          "Supabase email rate limit reached (free tier allows ~2–3 emails/hour). Turn OFF 'Confirm email' in Supabase Dashboard → Authentication → Sign In / Providers → Email to allow unlimited instant signups.",
      };
    }
    if (msg.toLowerCase().includes("invalid") && msg.toLowerCase().includes("email")) {
      return {
        success: false,
        error:
          "Supabase rejected this email address. Please use a valid real email domain (for example @gmail.com or your business domain — test domains like @example.com are blocked by Supabase).",
      };
    }
    return {
      success: false,
      error: msg,
    };
  }

  const cookieStore = await cookies();
  cookieStore.set(LOCALE_COOKIE, normalizeLocale(parsed.data.language), {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });

  // If email confirmation is disabled, session is immediately active -> create store via RPC
  if (signUpData.session) {
    const { error: rpcError } = await supabase.rpc("register_store_and_owner", {
      p_store_name: parsed.data.storeName,
      p_owner_name: parsed.data.ownerName,
      p_email: parsed.data.email,
      p_phone: parsed.data.phone || null,
      p_address: parsed.data.address || null,
      p_language: parsed.data.language,
    });

    if (rpcError) {
      return { success: false, error: rpcError.message };
    }

    return { success: true, data: { needsEmailConfirmation: false } };
  }

  return { success: true, data: { needsEmailConfirmation: true } };
}

export async function resendConfirmationEmailAction(
  email: string
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { success: false, error: "Supabase is not configured." };
  }

  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) {
    return { success: false, error: "Please enter your email address first." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email: cleanEmail,
  });

  if (error) {
    return { success: false, error: error.message };
  }
  return { success: true };
}

export async function forgotPasswordAction(email: string): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { success: false, error: "Supabase is not configured." };
  }

  const parsed = forgotPasswordSchema.safeParse({ email });
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid email" };
  }

  const supabase = await createClient();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${appUrl}/reset-password`,
  });

  if (error) {
    return { success: false, error: error.message };
  }
  return { success: true };
}

export async function resetPasswordAction(formData: {
  password: string;
  confirmPassword: string;
}): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { success: false, error: "Supabase is not configured." };
  }

  const parsed = resetPasswordSchema.safeParse(formData);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    return { success: false, error: error.message };
  }
  return { success: true };
}

export async function logoutAction() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/login");
}

export async function updateStoreSettingsAction(
  payload: unknown
): Promise<ActionResult> {
  const parsed = storeSettingsSchema.safeParse(payload);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid settings" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Unauthorized" };

  const { data: profile } = await supabase
    .from("user_profiles")
    .select("store_id")
    .eq("id", user.id)
    .single();
  if (!profile) return { success: false, error: "Store profile not found" };

  const { error: storeError } = await supabase
    .from("stores")
    .update({
      name: parsed.data.name,
      address: parsed.data.address || null,
      phone: parsed.data.phone || null,
      email: parsed.data.email || null,
    })
    .eq("id", profile.store_id);

  if (storeError) return { success: false, error: storeError.message };

  const { error: settingsError } = await supabase
    .from("store_settings")
    .update({
      currency_symbol: parsed.data.currency_symbol,
      invoice_prefix: parsed.data.invoice_prefix,
      receipt_header: parsed.data.receipt_header || null,
      receipt_footer: parsed.data.receipt_footer || null,
      low_stock_threshold: parsed.data.low_stock_threshold,
      default_language: parsed.data.default_language,
      custom_payment_methods: parsed.data.custom_payment_methods,
    })
    .eq("store_id", profile.store_id);

  if (settingsError) return { success: false, error: settingsError.message };

  await supabase
    .from("user_profiles")
    .update({ preferred_language: parsed.data.default_language })
    .eq("id", user.id);

  const cookieStore = await cookies();
  cookieStore.set(LOCALE_COOKIE, parsed.data.default_language, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });

  revalidatePath("/", "layout");
  return { success: true };
}

export async function updateStoreLogoAction(logoUrl: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Unauthorized" };

  const { data: profile } = await supabase
    .from("user_profiles")
    .select("store_id")
    .eq("id", user.id)
    .single();
  if (!profile) return { success: false, error: "Store profile not found" };

  const { error } = await supabase
    .from("stores")
    .update({ logo_url: logoUrl })
    .eq("id", profile.store_id);

  if (error) return { success: false, error: error.message };
  revalidatePath("/", "layout");
  return { success: true };
}
