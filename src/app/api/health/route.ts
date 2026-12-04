import { NextResponse } from "next/server";
import { isGeminiConfigured } from "@/lib/ai/engine";

export async function GET() {
  return NextResponse.json({
    ok: true,
    geminiConfigured: isGeminiConfigured(),
    engine: isGeminiConfigured() ? "gemini-ai" : "verihire-nlp",
    timestamp: new Date().toISOString(),
  });
}
