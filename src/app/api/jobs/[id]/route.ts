import { NextRequest, NextResponse } from "next/server";
import { getJobById } from "@/lib/storage";

export async function GET(
  _request: NextRequest,
  context: { params: { id: string } }
) {
  const job = await getJobById(context.params.id);
  if (!job) {
    return NextResponse.json({ error: "Job posting not found." }, { status: 404 });
  }
  return NextResponse.json({ job });
}
