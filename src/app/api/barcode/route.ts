import { NextRequest, NextResponse } from "next/server";
import bwipjs from "bwip-js";
import type { BarcodeFormat } from "@/types/database";

const BWIP_MAP: Record<BarcodeFormat, string> = {
  ean13: "ean13",
  ean8: "ean8",
  upca: "upca",
  upce: "upce",
  code128: "code128",
  code39: "code39",
  qrcode: "qrcode",
};

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const text = searchParams.get("text")?.trim();
  const format = (searchParams.get("format") || "code128") as BarcodeFormat;
  const output = searchParams.get("output") === "svg" ? "svg" : "png";

  if (!text) {
    return NextResponse.json({ error: "Missing barcode text" }, { status: 400 });
  }

  const bcid = BWIP_MAP[format] || "code128";

  const tryGenerate = async (symbology: string) => {
    const opts = {
      bcid: symbology,
      text,
      scale: 3,
      height: symbology === "qrcode" ? 28 : 12,
      includetext: symbology !== "qrcode",
      textxalign: "center" as const,
      backgroundcolor: "ffffff",
      paddingwidth: 8,
      paddingheight: 6,
    };

    if (output === "svg") {
      return bwipjs.toSVG(opts);
    }
    return bwipjs.toBuffer(opts);
  };

  try {
    let result: Buffer | string;
    try {
      result = await tryGenerate(bcid);
    } catch {
      // Fallback to code128 if user's custom barcode string does not match strict EAN/UPC digit lengths
      result = await tryGenerate("code128");
    }

    if (output === "svg" && typeof result === "string") {
      return new NextResponse(result, {
        status: 200,
        headers: {
          "Content-Type": "image/svg+xml",
          "Cache-Control": "public, max-age=3600",
        },
      });
    }

    return new NextResponse(new Uint8Array(result as Buffer), {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to generate barcode" },
      { status: 422 }
    );
  }
}
