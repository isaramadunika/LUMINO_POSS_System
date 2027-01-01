import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/utils";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    app: "LUMINO POS",
    version: "1.0.0",
    supabaseConfigured: isSupabaseConfigured(),
    timestamp: new Date().toISOString(),
  });
}
