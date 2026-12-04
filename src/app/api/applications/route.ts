import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { analyzeResumeWithAI, generateAssessmentWithAI } from "@/lib/ai/engine";
import { isRecruiterRequestAuthenticated } from "@/lib/recruiterAuth";
import { getJobById, listApplications, upsertApplication } from "@/lib/storage";
import { ApplicationRecord, JobPosting } from "@/types/recruitment";

const ApplySchema = z.object({
  jobId: z.string().min(1),
  jobSnapshot: z.any().optional(),
  candidateName: z.string().min(2, "Candidate name is required"),
  candidateEmail: z.string().email("Valid email address is required"),
  linkedinUrl: z.string().optional(),
  resumeFileName: z.string().optional(),
  resumeText: z.string().min(40, "Please provide resume content (at least 40 characters)"),
});

export async function GET(request: NextRequest) {
  const allApps = await listApplications();
  if (isRecruiterRequestAuthenticated()) {
    return NextResponse.json({ applications: allApps });
  }

  const idsParam = request.nextUrl.searchParams.get("ids");
  if (idsParam) {
    const allowedIds = new Set(
      idsParam
        .split(",")
        .map((id) => id.trim())
        .filter(Boolean)
    );
    return NextResponse.json({
      applications: allApps.filter((a) => allowedIds.has(a.id)),
    });
  }

  return NextResponse.json({ applications: [] });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = ApplySchema.parse(body);
    const apiKeyOverride = request.headers.get("x-gemini-key") || undefined;

    const job: JobPosting | undefined = (await getJobById(parsed.jobId)) || parsed.jobSnapshot;
    if (!job) {
      return NextResponse.json({ error: "Selected job posting not found." }, { status: 404 });
    }

    const applicationId = `app-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const resumeAnalysis = await analyzeResumeWithAI(parsed.resumeText, job, apiKeyOverride);

    let assessment = undefined;
    if (resumeAnalysis.passedThreshold) {
      const matchedSkillNames = resumeAnalysis.matchedSkills.map((s) => s.skill);
      assessment = await generateAssessmentWithAI(job, applicationId, matchedSkillNames, apiKeyOverride);
    }

    const now = new Date().toISOString();
    const record: ApplicationRecord = {
      id: applicationId,
      jobId: job.id,
      jobTitle: job.title,
      company: job.company,
      candidateName: parsed.candidateName.trim(),
      candidateEmail: parsed.candidateEmail.trim(),
      linkedinUrl: parsed.linkedinUrl?.trim() || undefined,
      resumeFileName: parsed.resumeFileName || "Pasted_Resume.txt",
      resumeText: parsed.resumeText,
      status: resumeAnalysis.passedThreshold ? "ACCEPTED_FOR_ASSESSMENT" : "REJECTED_LOW_MATCH",
      resumeAnalysis,
      assessment,
      createdAt: now,
      updatedAt: now,
    };

    await upsertApplication(record);
    return NextResponse.json({ application: record }, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { error: err.errors[0]?.message || "Invalid application input" },
        { status: 400 }
      );
    }
    console.error("Error in POST /api/applications:", err);
    return NextResponse.json({ error: "Failed to process application" }, { status: 500 });
  }
}
