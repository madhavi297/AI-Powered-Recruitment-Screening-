import { NextResponse } from "next/server";
import { isGeminiConfigured } from "@/lib/ai/engine";
import { isCloudStorageConfigured } from "@/lib/storage";

export async function GET() {
  return NextResponse.json({
    ok: true,
    geminiConfigured: isGeminiConfigured(),
    cloudStorageActive: isCloudStorageConfigured(),
    engine: isGeminiConfigured() ? "gemini-ai" : "verihire-nlp",
    timestamp: new Date().toISOString(),
  });
}
