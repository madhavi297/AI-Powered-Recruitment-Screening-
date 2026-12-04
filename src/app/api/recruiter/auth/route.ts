import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  createRecruiterCookieValue,
  getExpectedRecruiterCode,
  isCustomRecruiterCodeSet,
  isRecruiterRequestAuthenticated,
  RECRUITER_COOKIE_NAME,
} from "@/lib/recruiterAuth";

const LoginSchema = z.object({
  accessCode: z.string().min(1, "Access code is required"),
});

export async function GET() {
  return NextResponse.json({
    authenticated: isRecruiterRequestAuthenticated(),
    customCodeConfigured: isCustomRecruiterCodeSet(),
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { accessCode } = LoginSchema.parse(body);

    if (accessCode.trim() !== getExpectedRecruiterCode()) {
      return NextResponse.json(
        { error: "Invalid recruiter access code." },
        { status: 401 }
      );
    }

    const isHttps =
      request.nextUrl.protocol === "https:" ||
      request.headers.get("x-forwarded-proto") === "https";

    const response = NextResponse.json({ authenticated: true });
    response.cookies.set(RECRUITER_COOKIE_NAME, createRecruiterCookieValue(), {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });
    return response;
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { error: err.errors[0]?.message || "Invalid request" },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: "Authentication failed" }, { status: 500 });
  }
}

export async function DELETE() {
  const response = NextResponse.json({ authenticated: false });
  response.cookies.set(RECRUITER_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
