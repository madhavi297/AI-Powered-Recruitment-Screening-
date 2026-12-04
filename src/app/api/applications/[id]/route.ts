import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getApplicationById, upsertApplication } from "@/lib/storage";
import { ApplicationRecord } from "@/types/recruitment";

const PatchSchema = z.object({
  applicationSnapshot: z.any().optional(),
  screeningSlot: z.object({
    scheduledDate: z.string().min(4),
    scheduledTime: z.string().min(3),
    format: z.string().min(3).default("45-min Live Technical Screening Test"),
    interviewer: z.string().min(2).default("Hiring Engineering Panel"),
  }),
});

export async function PATCH(
  request: NextRequest,
  context: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const parsed = PatchSchema.parse(body);

    const existing: ApplicationRecord | undefined =
      (await getApplicationById(context.params.id)) || parsed.applicationSnapshot;

    if (!existing) {
      return NextResponse.json({ error: "Application not found" }, { status: 404 });
    }

    const updated: ApplicationRecord = {
      ...existing,
      screeningSlot: {
        ...parsed.screeningSlot,
        passCode: `VH-SCR-${Math.floor(1000 + Math.random() * 9000)}`,
        bookedAt: new Date().toISOString(),
      },
      updatedAt: new Date().toISOString(),
    };

    await upsertApplication(updated);
    return NextResponse.json({ application: updated });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { error: err.errors[0]?.message || "Invalid booking payload" },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: "Failed to update application" }, { status: 500 });
  }
}
