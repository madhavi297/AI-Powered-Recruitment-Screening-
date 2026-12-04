import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import {
  analyzeResumeDeterministic,
  evaluateAssessmentDeterministic,
  generateAssessmentDeterministic,
} from "@/lib/ai/deterministicEngine";
import {
  Assessment,
  AssessmentEvaluation,
  AssessmentSubmission,
  JobPosting,
  ResumeAnalysis,
} from "@/types/recruitment";

const GEMINI_MODEL = "gemini-2.5-flash";

function getGeminiClient(apiKeyOverride?: string): GoogleGenAI | null {
  const key = (apiKeyOverride || process.env.GEMINI_API_KEY || "").trim();
  if (!key) return null;
  return new GoogleGenAI({ apiKey: key });
}

export function isGeminiConfigured(apiKeyOverride?: string): boolean {
  return Boolean((apiKeyOverride || process.env.GEMINI_API_KEY || "").trim());
}

const GeminiResumeSchema = z.object({
  overallScore: z.number().min(0).max(100),
  breakdown: z.object({
    requiredSkillsScore: z.number().min(0).max(100),
    preferredSkillsScore: z.number().min(0).max(100),
    experienceScore: z.number().min(0).max(100),
    roleAlignmentScore: z.number().min(0).max(100),
  }),
  detectedExperienceYears: z.number().min(0).max(50),
  matchedSkills: z.array(
    z.object({
      skill: z.string(),
      weight: z.enum(["required", "preferred"]),
      evidence: z.string().optional(),
    })
  ),
  missingSkills: z.array(z.string()),
  strengths: z.array(z.string()).min(1),
  gaps: z.array(z.string()),
  improvementTips: z.array(z.string()).min(1),
  verdictSummary: z.string(),
});

const GeminiAssessmentSchema = z.object({
  title: z.string(),
  tailoredReason: z.string(),
  mcqs: z
    .array(
      z.object({
        skill: z.string(),
        difficulty: z.enum(["Core", "Senior"]),
        question: z.string(),
        options: z.array(z.string()).length(4),
        correctIndex: z.number().int().min(0).max(3),
        explanation: z.string(),
      })
    )
    .length(4),
  practical: z.object({
    title: z.string(),
    skillFocus: z.array(z.string()).min(1),
    scenario: z.string(),
    prompt: z.string(),
    starterHint: z.string(),
    rubric: z
      .array(
        z.object({
          criterion: z.string(),
          weight: z.number().min(10).max(60),
          keywords: z.array(z.string()),
        })
      )
      .min(2)
      .max(4),
  }),
});

const GeminiPracticalGradeSchema = z.object({
  rubricBreakdown: z.array(
    z.object({
      criterion: z.string(),
      maxScore: z.number(),
      awardedScore: z.number().min(0),
      feedback: z.string(),
    })
  ),
  overallFeedback: z.string(),
});

function extractJsonObject(raw: string): unknown {
  const cleaned = raw.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```\s*$/i, "").trim();
  return JSON.parse(cleaned);
}

export async function analyzeResumeWithAI(
  resumeText: string,
  job: JobPosting,
  apiKeyOverride?: string
): Promise<ResumeAnalysis> {
  const client = getGeminiClient(apiKeyOverride);
  if (!client) {
    return analyzeResumeDeterministic(resumeText, job);
  }

  try {
    const threshold = job.thresholdScore ?? 70;
    const prompt = `You are a strict, fair technical recruiter AI. Evaluate how well the candidate's resume matches the Job Description.
Return ONLY valid JSON matching the requested shape. Do not inflate scores for irrelevant resumes.

JOB POSTING:
Title: ${job.title} (${job.company})
Minimum Experience: ${job.minExperienceYears} years
Passing Threshold: ${threshold}%
Required Skills: ${job.requiredSkills.join(", ")}
Preferred Skills: ${job.preferredSkills.join(", ")}
Summary: ${job.summary}
Responsibilities: ${job.responsibilities.join(" | ")}

CANDIDATE RESUME:
${resumeText.slice(0, 12000)}

Return JSON with keys:
- overallScore (integer 0-100)
- breakdown: { requiredSkillsScore, preferredSkillsScore, experienceScore, roleAlignmentScore } (each 0-100)
- detectedExperienceYears (number)
- matchedSkills: array of { skill, weight ("required"|"preferred"), evidence (short quote from resume) }
- missingSkills: array of strings
- strengths: array of 2-4 concise bullet strings
- gaps: array of concise bullet strings explaining missing requirements
- improvementTips: array of 1-3 actionable tips for the candidate
- verdictSummary: 1-2 sentences transparently explaining why the candidate passed (>=${threshold}%) or was rejected (<${threshold}%).`;

    const response = await client.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        temperature: 0.1,
        responseMimeType: "application/json",
      },
    });

    const parsed = GeminiResumeSchema.parse(extractJsonObject(response.text || "{}"));
    const overallScore = Math.round(parsed.overallScore);

    return {
      overallScore,
      passedThreshold: overallScore >= threshold,
      thresholdScore: threshold,
      engineUsed: "gemini-ai",
      breakdown: {
        requiredSkillsScore: Math.round(parsed.breakdown.requiredSkillsScore),
        preferredSkillsScore: Math.round(parsed.breakdown.preferredSkillsScore),
        experienceScore: Math.round(parsed.breakdown.experienceScore),
        roleAlignmentScore: Math.round(parsed.breakdown.roleAlignmentScore),
      },
      detectedExperienceYears: parsed.detectedExperienceYears,
      matchedSkills: parsed.matchedSkills.map((m) => ({
        skill: m.skill,
        matched: true,
        weight: m.weight,
        evidence: m.evidence,
      })),
      missingSkills: parsed.missingSkills,
      strengths: parsed.strengths,
      gaps: parsed.gaps,
      improvementTips: parsed.improvementTips,
      verdictSummary: parsed.verdictSummary,
      analyzedAt: new Date().toISOString(),
    };
  } catch (err) {
    console.warn("Gemini resume analysis failed, falling back to deterministic NLP engine:", err);
    return analyzeResumeDeterministic(resumeText, job);
  }
}

export async function generateAssessmentWithAI(
  job: JobPosting,
  applicationId: string,
  matchedSkills: string[],
  apiKeyOverride?: string
): Promise<Assessment> {
  const client = getGeminiClient(apiKeyOverride);
  if (!client) {
    return generateAssessmentDeterministic(job, applicationId, matchedSkills);
  }

  try {
    const prompt = `You are a Principal Engineer designing a tailored Stage-2 AI Skill Verification Assessment for a candidate whose resume scored >= ${job.thresholdScore}% for "${job.title}" at ${job.company}.
Return ONLY valid JSON.

Job Required Skills: ${job.requiredSkills.join(", ")}
Candidate Matched Skills: ${matchedSkills.join(", ")}
Job Summary: ${job.summary}

Create:
1. Exactly 4 realistic, non-trivial multiple-choice questions ("Core" or "Senior" difficulty) testing the job's required skills, each with 4 options and correctIndex (0-3) and a concise explanation.
2. One practical architecture/problem-solving prompt tailored to ${job.title} with a 3-item grading rubric whose weights sum to 100.

JSON shape:
{
  "title": string,
  "tailoredReason": string,
  "mcqs": [{ "skill": string, "difficulty": "Core"|"Senior", "question": string, "options": [string, string, string, string], "correctIndex": number, "explanation": string }],
  "practical": {
    "title": string,
    "skillFocus": string[],
    "scenario": string,
    "prompt": string,
    "starterHint": string,
    "rubric": [{ "criterion": string, "weight": number, "keywords": string[] }]
  }
}`;

    const response = await client.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        temperature: 0.3,
        responseMimeType: "application/json",
      },
    });

    const parsed = GeminiAssessmentSchema.parse(extractJsonObject(response.text || "{}"));

    return {
      id: `assess-${Date.now().toString(36)}`,
      jobId: job.id,
      applicationId,
      title: parsed.title,
      estimatedMinutes: 15,
      passingScore: 70,
      engineUsed: "gemini-ai",
      tailoredReason: parsed.tailoredReason,
      mcqs: parsed.mcqs.map((q, idx) => ({
        id: `mcq-${idx + 1}`,
        ...q,
      })),
      practical: {
        id: `prac-${job.id}`,
        ...parsed.practical,
      },
      generatedAt: new Date().toISOString(),
    };
  } catch (err) {
    console.warn("Gemini assessment generation failed, falling back to deterministic generator:", err);
    return generateAssessmentDeterministic(job, applicationId, matchedSkills);
  }
}

export async function evaluateAssessmentWithAI(
  assessment: Assessment,
  submission: AssessmentSubmission,
  apiKeyOverride?: string
): Promise<AssessmentEvaluation> {
  const deterministicBase = evaluateAssessmentDeterministic(assessment, submission);
  const client = getGeminiClient(apiKeyOverride);
  if (!client) {
    return deterministicBase;
  }

  try {
    const prompt = `You are a strict engineering hiring panelist grading a candidate's practical assignment response against a rubric.
Be fair and accurate: empty, vague, or off-topic responses MUST receive low scores (0-25%). Well-structured, technically sound responses score 75-100%.

ASSIGNMENT PROMPT:
${assessment.practical.prompt}

RUBRIC (weights sum to 100):
${assessment.practical.rubric.map((r) => `- ${r.criterion} (maxScore: ${r.weight})`).join("\n")}

CANDIDATE RESPONSE:
${(submission.practicalResponse || "").slice(0, 8000)}

Return ONLY valid JSON:
{
  "rubricBreakdown": [
    { "criterion": string, "maxScore": number, "awardedScore": number, "feedback": string }
  ],
  "overallFeedback": string
}`;

    const response = await client.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        temperature: 0.1,
        responseMimeType: "application/json",
      },
    });

    const parsed = GeminiPracticalGradeSchema.parse(extractJsonObject(response.text || "{}"));
    const practicalScore = Math.min(
      100,
      Math.max(
        0,
        parsed.rubricBreakdown.reduce(
          (sum, r) => sum + Math.min(r.maxScore, Math.max(0, Math.round(r.awardedScore))),
          0
        )
      )
    );

    const totalScore = Math.round(deterministicBase.mcqScore * 0.45 + practicalScore * 0.55);
    const passingScore = assessment.passingScore ?? 70;
    const passed = totalScore >= passingScore;

    return {
      ...deterministicBase,
      totalScore,
      practicalScore,
      passed,
      engineUsed: "gemini-ai",
      rubricBreakdown: parsed.rubricBreakdown.map((r) => ({
        criterion: r.criterion,
        maxScore: r.maxScore,
        awardedScore: Math.min(r.maxScore, Math.max(0, Math.round(r.awardedScore))),
        feedback: r.feedback,
      })),
      overallFeedback: parsed.overallFeedback,
      nextStepRecommendation: passed
        ? "You passed the AI Skill Assessment and are approved for the Actual Job Screening Test! Book your screening slot below."
        : "Your combined assessment score did not meet the 70% threshold. Review the rubric breakdown and MCQ explanations above.",
      evaluatedAt: new Date().toISOString(),
    };
  } catch (err) {
    console.warn("Gemini assessment grading failed, falling back to deterministic grader:", err);
    return deterministicBase;
  }
}
