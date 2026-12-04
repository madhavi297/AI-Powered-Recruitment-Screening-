import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { evaluateAssessmentWithAI } from "@/lib/ai/engine";
import { getApplicationById, upsertApplication } from "@/lib/storage";
import { ApplicationRecord, AssessmentSubmission } from "@/types/recruitment";

const SubmitSchema = z.object({
  applicationId: z.string().min(1),
  applicationSnapshot: z.any().optional(),
  mcqAnswers: z.record(z.string(), z.number().int().min(0).max(3)),
  practicalResponse: z.string().min(1, "Please provide a response for the practical assignment."),
  timeSpentSeconds: z.number().min(0).default(120),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = SubmitSchema.parse(body);
    const apiKeyOverride = request.headers.get("x-gemini-key") || undefined;

    const existing: ApplicationRecord | undefined =
      (await getApplicationById(parsed.applicationId)) || parsed.applicationSnapshot;

    if (!existing || !existing.assessment) {
      return NextResponse.json(
        { error: "Application or AI assessment not found." },
        { status: 404 }
      );
    }

    const submission: AssessmentSubmission = {
      mcqAnswers: parsed.mcqAnswers,
      practicalResponse: parsed.practicalResponse,
      submittedAt: new Date().toISOString(),
      timeSpentSeconds: parsed.timeSpentSeconds,
    };

    const evaluation = await evaluateAssessmentWithAI(
      existing.assessment,
      submission,
      apiKeyOverride
    );

    const updated: ApplicationRecord = {
      ...existing,
      submission,
      evaluation,
      status: evaluation.passed ? "ADVANCED_TO_SCREENING" : "ASSESSMENT_FAILED",
      updatedAt: new Date().toISOString(),
    };

    await upsertApplication(updated);
    return NextResponse.json({ application: updated, evaluation });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { error: err.errors[0]?.message || "Invalid assessment submission" },
        { status: 400 }
      );
    }
    console.error("Error in POST /api/assessment/submit:", err);
    return NextResponse.json({ error: "Failed to evaluate assessment" }, { status: 500 });
  }
}
