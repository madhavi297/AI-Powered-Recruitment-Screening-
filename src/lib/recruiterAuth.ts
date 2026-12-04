import crypto from "node:crypto";
import { cookies } from "next/headers";

export const RECRUITER_COOKIE_NAME = "verihire_recruiter_session";

export function getExpectedRecruiterCode(): string {
  return (process.env.RECRUITER_ACCESS_CODE || "RECRUITER-2026").trim();
}

export function isCustomRecruiterCodeSet(): boolean {
  return Boolean((process.env.RECRUITER_ACCESS_CODE || "").trim());
}

function getSessionSignature(): string {
  const secret = `${getExpectedRecruiterCode()}:verihire-recruiter-v1`;
  return crypto.createHash("sha256").update(secret).digest("hex");
}

export function isValidRecruiterSession(token?: string): boolean {
  if (!token) return false;
  const expected = getSessionSignature();
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function isRecruiterRequestAuthenticated(): boolean {
  const cookieStore = cookies();
  const token = cookieStore.get(RECRUITER_COOKIE_NAME)?.value;
  return isValidRecruiterSession(token);
}

export function createRecruiterCookieValue(): string {
  return getSessionSignature();
}
