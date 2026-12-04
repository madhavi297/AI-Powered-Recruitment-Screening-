import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isRecruiterRequestAuthenticated } from "@/lib/recruiterAuth";
import { createJob, listApplications, listJobs } from "@/lib/storage";
import { JobPosting } from "@/types/recruitment";

const CreateJobSchema = z.object({
  title: z.string().min(3, "Job title must be at least 3 characters"),
  company: z.string().min(2, "Company name is required"),
  department: z.string().min(2).default("Engineering"),
  location: z.string().min(2).default("Remote"),
  workMode: z.enum(["Remote", "Hybrid", "On-site"]).default("Remote"),
  employmentType: z.enum(["Full-time", "Contract"]).default("Full-time"),
  salaryRange: z.string().min(2).default("$120,000 – $160,000"),
  minExperienceYears: z.coerce.number().min(0).max(25).default(2),
  thresholdScore: z.coerce.number().min(50).max(95).default(70),
  summary: z.string().min(15, "Provide a brief job summary (at least 15 chars)"),
  responsibilities: z.array(z.string().min(3)).min(1),
  requiredSkills: z.array(z.string().min(1)).min(1, "Add at least one required skill"),
  preferredSkills: z.array(z.string()).default([]),
});

export async function GET() {
  const [jobs, apps] = await Promise.all([listJobs(), listApplications()]);
  const applicantCounts: Record<string, number> = {};
  for (const app of apps) {
    applicantCounts[app.jobId] = (applicantCounts[app.jobId] || 0) + 1;
  }
  return NextResponse.json({ jobs, applicantCounts });
}

export async function POST(request: NextRequest) {
  if (!isRecruiterRequestAuthenticated()) {
    return NextResponse.json(
      { error: "Recruiter authentication required to post jobs." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const parsed = CreateJobSchema.parse(body);

    const newJob: JobPosting = {
      id: `job-${Date.now().toString(36)}`,
      ...parsed,
      createdAt: new Date().toISOString(),
      isCustom: true,
    };

    await createJob(newJob);
    return NextResponse.json({ job: newJob }, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { error: err.errors[0]?.message || "Invalid job payload" },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: "Failed to create job posting" }, { status: 500 });
  }
}
