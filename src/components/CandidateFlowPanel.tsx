"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  Cpu,
  FileText,
  FileUp,
  Lightbulb,
  Loader2,
  MapPin,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  XCircle,
} from "lucide-react";
import { SAMPLE_RESUME_PRESETS } from "@/data/seedJobs";
import { ApplicationRecord, JobPosting } from "@/types/recruitment";
import { PipelineStepper } from "./PipelineStepper";
import { ScoreRing } from "./ScoreRing";

interface CandidateFlowPanelProps {
  job: JobPosting;
  existingApplication?: ApplicationRecord;
  geminiKey: string;
  onBackToJobs: () => void;
  onApplicationUpdated: (app: ApplicationRecord) => void;
}

export function CandidateFlowPanel({
  job,
  existingApplication,
  geminiKey,
  onBackToJobs,
  onApplicationUpdated,
}: CandidateFlowPanelProps) {
  const [application, setApplication] = useState<ApplicationRecord | undefined>(existingApplication);
  const [viewMode, setViewMode] = useState<"apply" | "analysis" | "assessment" | "result">(() => {
    if (!existingApplication) return "apply";
    if (existingApplication.evaluation) return "result";
    return "analysis";
  });

  // Form state
  const [candidateName, setCandidateName] = useState("");
  const [candidateEmail, setCandidateEmail] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [resumeFileName, setResumeFileName] = useState("");
  const [resumeText, setResumeText] = useState("");
  const [isParsingFile, setIsParsingFile] = useState(false);
  const [isSubmittingApp, setIsSubmittingApp] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Assessment state
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, number>>({});
  const [practicalResponse, setPracticalResponse] = useState("");
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isGrading, setIsGrading] = useState(false);

  // Screening slot state
  const [slotDate, setSlotDate] = useState("2026-12-10");
  const [slotTime, setSlotTime] = useState("11:00 AM EST");
  const [isBookingSlot, setIsBookingSlot] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setApplication(existingApplication);
    if (!existingApplication) {
      setViewMode("apply");
    } else if (existingApplication.evaluation) {
      setViewMode("result");
    } else {
      setViewMode("analysis");
    }
  }, [job.id, existingApplication]);

  useEffect(() => {
    if (viewMode !== "assessment") return;
    const timer = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [viewMode]);

  function applyPreset(presetId: string) {
    const preset = SAMPLE_RESUME_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setErrorMsg("");
    setCandidateName(preset.candidateName);
    setCandidateEmail(preset.candidateEmail);
    setLinkedinUrl(preset.linkedinUrl);
    setResumeFileName(`${preset.candidateName.replace(/\s+/g, "_")}_Resume.pdf`);
    if (presetId === "preset-strong" && job.id !== preset.targetJobId) {
      // Adapt strong preset to include the selected job's top required skills so demo works on ANY role!
      setResumeText(
        `${preset.candidateName.toUpperCase()}\n${job.title} | ${job.minExperienceYears + 1}+ years of hands-on production experience\n\nEXPERIENCE\nSenior Engineer — TechScale Labs (2022 – Present)\n- Designed and shipped production systems using ${job.requiredSkills.join(
          ", "
        )}.\n- Improved reliability, test automation, and latency across ${job.preferredSkills
          .slice(0, 3)
          .join(", ")} workflows.\n\nSKILLS\n${[...job.requiredSkills, ...job.preferredSkills.slice(0, 3)].join(", ")}`
      );
    } else {
      setResumeText(preset.resumeText);
    }
  }

  async function handleFileUpload(file: File) {
    setErrorMsg("");
    setIsParsingFile(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/parse-resume", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not parse resume file.");
      }
      setResumeText(data.text);
      setResumeFileName(data.fileName);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to read file.");
    } finally {
      setIsParsingFile(false);
    }
  }

  async function handleSubmitApplication(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    setIsSubmittingApp(true);

    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (geminiKey) headers["x-gemini-key"] = geminiKey;

      const res = await fetch("/api/applications", {
        method: "POST",
        headers,
        body: JSON.stringify({
          jobId: job.id,
          jobSnapshot: job,
          candidateName,
          candidateEmail,
          linkedinUrl,
          resumeFileName: resumeFileName || "Pasted_Resume.txt",
          resumeText,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Application submission failed.");
      }

      setApplication(data.application);
      onApplicationUpdated(data.application);
      setMcqAnswers({});
      setPracticalResponse("");
      setElapsedSeconds(0);
      setViewMode("analysis");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to submit application.");
    } finally {
      setIsSubmittingApp(false);
    }
  }

  async function handleSubmitAssessment(e: React.FormEvent) {
    e.preventDefault();
    if (!application?.assessment) return;

    const unanswered = application.assessment.mcqs.filter((q) => mcqAnswers[q.id] === undefined);
    if (unanswered.length > 0) {
      setErrorMsg(`Please answer all ${application.assessment.mcqs.length} multiple-choice questions before submitting.`);
      return;
    }

    setErrorMsg("");
    setIsGrading(true);

    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (geminiKey) headers["x-gemini-key"] = geminiKey;

      const res = await fetch("/api/assessment/submit", {
        method: "POST",
        headers,
        body: JSON.stringify({
          applicationId: application.id,
          applicationSnapshot: application,
          mcqAnswers,
          practicalResponse,
          timeSpentSeconds: elapsedSeconds,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Assessment grading failed.");
      }

      setApplication(data.application);
      onApplicationUpdated(data.application);
      setViewMode("result");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to submit assessment.");
    } finally {
      setIsGrading(false);
    }
  }

  async function handleBookScreeningSlot() {
    if (!application) return;
    setIsBookingSlot(true);
    setErrorMsg("");
    try {
      const res = await fetch(`/api/applications/${application.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          applicationSnapshot: application,
          screeningSlot: {
            scheduledDate: slotDate,
            scheduledTime: slotTime,
            format: "45-min Live Technical Screening Test",
            interviewer: `${job.department} Hiring Lead`,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not book screening slot.");
      }
      setApplication(data.application);
      onApplicationUpdated(data.application);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Slot booking failed.");
    } finally {
      setIsBookingSlot(false);
    }
  }

  function fillStrongPracticalAnswer() {
    if (!application?.assessment) return;
    const focus = application.assessment.practical.skillFocus.join(", ");
    setPracticalResponse(
      `1. Architecture & Data Flow:\nWe expose a typed API gateway built with ${focus} that validates every request against a strict schema before dispatching work. Primary state is persisted in a relational database with composite indexes for fast pipeline queries, while a Redis layer handles caching and rate limiting.\n\n2. Validation, Reliability & Edge Cases:\n- Input boundaries enforce strict schema validation, size limits, and idempotency keys to prevent duplicate submissions.\n- External AI or downstream service calls run with bounded timeouts, exponential-backoff retries, and a deterministic fallback pipeline so users never hit silent failures.\n- Sensitive credentials live in Secrets Manager and all endpoints enforce authentication and role-based authorization.\n\n3. Testing, Scalability & Observability:\n- Unit and integration tests cover boundary cases, threshold gates (>=70% vs <70%), and error paths.\n- Structured logging, p95 latency metrics, dead-letter queue alerts, and distributed tracing monitor production health.`
    );
  }

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  return (
    <div className="space-y-6">
      {/* Top Job Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={onBackToJobs}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Open Positions
          </button>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              <Sparkles className="h-3.5 w-3.5" />
              {job.thresholdScore}% Fit Gate Enabled
            </span>
            {application && (
              <button
                onClick={() => {
                  setApplication(undefined);
                  setViewMode("apply");
                  setErrorMsg("");
                }}
                className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                New Application
              </button>
            )}
          </div>
        </div>

        <div className="mt-4 flex flex-col justify-between gap-4 border-b border-slate-100 pb-5 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              {job.company} · {job.department}
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">{job.title}</h2>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-slate-400" />
                {job.location} ({job.workMode})
              </span>
              <span className="inline-flex items-center gap-1">
                <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                {job.minExperienceYears}+ yrs experience
              </span>
              <span className="font-semibold text-slate-800">{job.salaryRange}</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {job.requiredSkills.map((skill) => (
              <span
                key={skill}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
              >
                {skill}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-5">
          <PipelineStepper status={application?.status} threshold={job.thresholdScore} />
        </div>
      </div>

      {errorMsg && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <p>{errorMsg}</p>
        </div>
      )}

      {/* VIEW 1: APPLICATION FORM */}
      {viewMode === "apply" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Left: JD Details */}
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-1">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900">
              Job Description & Criteria
            </h3>
            <p className="text-sm leading-relaxed text-slate-600">{job.summary}</p>
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Key Responsibilities
              </h4>
              <ul className="mt-2 space-y-2 text-xs leading-relaxed text-slate-700">
                {job.responsibilities.map((r, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Preferred / Bonus Skills
              </h4>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {job.preferredSkills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-md bg-indigo-50/70 px-2 py-0.5 text-[11px] font-medium text-indigo-700"
                  >
                    + {skill}
                  </span>
                ))}
              </div>
            </div>
            <div className="rounded-xl bg-slate-900 p-4 text-xs text-slate-200">
              <p className="font-semibold text-white">No-Ghosting Guarantee</p>
              <p className="mt-1 text-slate-300">
                As soon as you submit, our AI compares your resume to this JD. Score{" "}
                <span className="font-bold text-emerald-400">&ge;{job.thresholdScore}%</span> to unlock a
                tailored AI Skill Assessment immediately. Below {job.thresholdScore}%, you get an instant
                skill-gap report instead of silence.
              </p>
            </div>
          </div>

          {/* Right: Application Form */}
          <form
            onSubmit={handleSubmitApplication}
            className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Submit Your Application</h3>
                <p className="text-xs text-slate-500">
                  Upload PDF, DOCX, or TXT — or use a 1-click demo resume to test both &ge;70% and &lt;70% outcomes.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => applyPreset("preset-strong")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Demo: Strong Match (&ge;70%)
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset("preset-weak")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                >
                  <AlertCircle className="h-3.5 w-3.5" />
                  Demo: Mismatched (&lt;70%)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Full Name *</label>
                <input
                  type="text"
                  required
                  value={candidateName}
                  onChange={(e) => setCandidateName(e.target.value)}
                  placeholder="e.g., Aarav Sharma"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Email Address *</label>
                <input
                  type="email"
                  required
                  value={candidateEmail}
                  onChange={(e) => setCandidateEmail(e.target.value)}
                  placeholder="aarav@example.com"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                LinkedIn / Portfolio URL (Optional)
              </label>
              <input
                type="url"
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                placeholder="https://linkedin.com/in/your-profile"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            {/* File Dropzone */}
            <div>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-slate-700">
                  Upload Resume (PDF, DOCX, TXT) or Paste Below *
                </label>
                {resumeFileName && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600">
                    <FileText className="h-3.5 w-3.5" />
                    {resumeFileName}
                  </span>
                )}
              </div>

              <div
                onClick={() => fileInputRef.current?.click()}
                className="mt-1.5 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/60 px-4 py-5 text-center transition hover:border-indigo-400 hover:bg-indigo-50/30"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx,.txt,.md"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFileUpload(file);
                  }}
                />
                {isParsingFile ? (
                  <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Extracting text from resume...
                  </div>
                ) : (
                  <>
                    <FileUp className="h-6 w-6 text-indigo-500" />
                    <p className="mt-1.5 text-xs font-semibold text-slate-700">
                      Click to upload PDF, DOCX, or TXT (Max 5 MB)
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Text is automatically extracted for AI skill & experience matching
                    </p>
                  </>
                )}
              </div>

              <textarea
                required
                rows={8}
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                placeholder="Paste your resume text here (or upload a file / click a Demo button above)..."
                className="mt-3 w-full rounded-xl border border-slate-300 p-3.5 font-mono text-xs leading-relaxed text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-1">
              <button
                type="submit"
                disabled={isSubmittingApp || isParsingFile}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
              >
                {isSubmittingApp ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    AI Evaluating Resume Fit...
                  </>
                ) : (
                  <>
                    Run AI Fit Check & Apply
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* VIEW 2: INSTANT RESUME FIT ANALYSIS */}
      {viewMode === "analysis" && application && (
        <div className="space-y-6">
          <div
            className={`rounded-2xl border p-6 shadow-sm ${
              application.resumeAnalysis.passedThreshold
                ? "border-emerald-200 bg-gradient-to-br from-emerald-50/80 via-white to-white"
                : "border-rose-200 bg-gradient-to-br from-rose-50/80 via-white to-white"
            }`}
          >
            <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
              <div className="flex items-center gap-5">
                <ScoreRing
                  score={application.resumeAnalysis.overallScore}
                  threshold={application.resumeAnalysis.thresholdScore}
                  size={116}
                  label="JD Match"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    {application.resumeAnalysis.passedThreshold ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                        <CheckCircle2 className="h-4 w-4" />
                        ACCEPTED (&ge;{application.resumeAnalysis.thresholdScore}% Match)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-800">
                        <XCircle className="h-4 w-4" />
                        NOT SELECTED (&lt;{application.resumeAnalysis.thresholdScore}% Match)
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">
                      <Cpu className="h-3 w-3" />
                      {application.resumeAnalysis.engineUsed === "gemini-ai"
                        ? "Gemini 2.5 Flash"
                        : "VeriHire NLP Engine"}
                    </span>
                  </div>
                  <h3 className="mt-2 text-xl font-bold text-slate-900">
                    {application.resumeAnalysis.passedThreshold
                      ? `Great fit, ${application.candidateName}! Your tailored AI Skill Assessment is ready.`
                      : `Transparent Feedback for ${application.candidateName}`}
                  </h3>
                  <p className="mt-1 max-w-2xl text-sm text-slate-600">
                    {application.resumeAnalysis.verdictSummary}
                  </p>
                </div>
              </div>

              {application.resumeAnalysis.passedThreshold && application.assessment && (
                <button
                  onClick={() => setViewMode("assessment")}
                  className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3.5 text-sm font-bold text-white shadow-md shadow-emerald-600/20 transition hover:bg-emerald-700"
                >
                  Start AI Skill Assessment
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Score Breakdown Bars */}
            <div className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-200/80 pt-5 sm:grid-cols-4">
              {[
                { label: "Required Skills", val: application.resumeAnalysis.breakdown.requiredSkillsScore },
                { label: "Preferred Skills", val: application.resumeAnalysis.breakdown.preferredSkillsScore },
                { label: "Experience Match", val: application.resumeAnalysis.breakdown.experienceScore },
                { label: "Role Alignment", val: application.resumeAnalysis.breakdown.roleAlignmentScore },
              ].map((item) => (
                <div key={item.label} className="rounded-xl border border-slate-200/80 bg-white p-3">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                    <span>{item.label}</span>
                    <span>{item.val}%</span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all ${
                        item.val >= 70 ? "bg-emerald-500" : item.val >= 45 ? "bg-amber-500" : "bg-rose-500"
                      }`}
                      style={{ width: `${item.val}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Detailed Skill Evidence & Gaps */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h4 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Matched Skills & Resume Evidence
              </h4>
              {application.resumeAnalysis.matchedSkills.length === 0 ? (
                <p className="mt-3 text-xs text-slate-500">No direct JD skill matches detected in resume.</p>
              ) : (
                <div className="mt-3 space-y-2.5">
                  {application.resumeAnalysis.matchedSkills.map((m) => (
                    <div key={m.skill} className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-emerald-900">{m.skill}</span>
                        <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-emerald-700">
                          {m.weight}
                        </span>
                      </div>
                      {m.evidence && (
                        <p className="mt-1 font-mono text-[11px] text-slate-600">&ldquo;{m.evidence}&rdquo;</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h4 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <TrendingUp className="h-4 w-4 text-amber-600" />
                  Missing Skills & Gap Analysis
                </h4>
                {application.resumeAnalysis.missingSkills.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {application.resumeAnalysis.missingSkills.map((s) => (
                      <span
                        key={s}
                        className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700"
                      >
                        Missing: {s}
                      </span>
                    ))}
                  </div>
                )}
                <ul className="mt-3 space-y-2 text-xs text-slate-700">
                  {application.resumeAnalysis.gaps.map((g, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500" />
                      <span>{g}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-5">
                <h4 className="flex items-center gap-2 text-sm font-bold text-indigo-950">
                  <Lightbulb className="h-4 w-4 text-indigo-600" />
                  Actionable Recommendations
                </h4>
                <ul className="mt-2.5 space-y-2 text-xs text-indigo-900">
                  {application.resumeAnalysis.improvementTips.map((tip, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="font-bold text-indigo-600">{i + 1}.</span>
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 3: AI SKILL ASSESSMENT */}
      {viewMode === "assessment" && application?.assessment && (
        <form onSubmit={handleSubmitAssessment} className="space-y-6">
          <div className="rounded-2xl border border-indigo-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
                  Stage 2 · AI Skill Verification
                </span>
                <h3 className="mt-1 text-xl font-bold text-slate-900">{application.assessment.title}</h3>
                <p className="mt-1 text-xs text-slate-600">{application.assessment.tailoredReason}</p>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 font-mono text-xs font-semibold text-slate-700">
                  <Clock className="h-3.5 w-3.5 text-indigo-600" />
                  {formatTimer(elapsedSeconds)}
                </div>
                <div className="rounded-xl bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800">
                  Pass Mark: {application.assessment.passingScore}%
                </div>
              </div>
            </div>

            {/* Part A: MCQs */}
            <div className="mt-6 space-y-5">
              <h4 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                Part A — Targeted Technical Scenarios (45% Weight)
              </h4>
              {application.assessment.mcqs.map((q, idx) => (
                <div key={q.id} className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-indigo-700">
                      Question {idx + 1} · {q.skill}
                    </span>
                    <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 ring-1 ring-slate-200">
                      {q.difficulty}
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-slate-900">{q.question}</p>
                  <div className="mt-3 space-y-2">
                    {q.options.map((opt, optIdx) => {
                      const selected = mcqAnswers[q.id] === optIdx;
                      return (
                        <label
                          key={optIdx}
                          className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-xs transition ${
                            selected
                              ? "border-indigo-500 bg-indigo-50/80 text-indigo-950 ring-1 ring-indigo-500"
                              : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                          }`}
                        >
                          <input
                            type="radio"
                            name={q.id}
                            checked={selected}
                            onChange={() => setMcqAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                            className="mt-0.5 accent-indigo-600"
                          />
                          <span className="leading-relaxed">{opt}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Part B: Practical Assignment */}
            <div className="mt-8 space-y-4 border-t border-slate-200 pt-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                    Part B — Practical Role Assignment (55% Weight)
                  </h4>
                  <p className="text-xs text-slate-500">{application.assessment.practical.title}</p>
                </div>
                <button
                  type="button"
                  onClick={fillStrongPracticalAnswer}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Demo: Fill Sample Strong Answer
                </button>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-900 p-4 text-xs text-slate-100">
                <p className="font-semibold text-indigo-300">Scenario</p>
                <p className="mt-1 leading-relaxed text-slate-200">
                  {application.assessment.practical.scenario}
                </p>
                <p className="mt-3 font-semibold text-indigo-300">Assignment Prompt</p>
                <p className="mt-1 whitespace-pre-line leading-relaxed text-slate-100">
                  {application.assessment.practical.prompt}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {application.assessment.practical.rubric.map((r) => (
                  <div key={r.criterion} className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs">
                    <span className="font-bold text-slate-800">{r.criterion}</span>
                    <span className="ml-1.5 text-[11px] font-semibold text-indigo-600">({r.weight} pts)</span>
                  </div>
                ))}
              </div>

              <textarea
                required
                rows={8}
                value={practicalResponse}
                onChange={(e) => setPracticalResponse(e.target.value)}
                placeholder={application.assessment.practical.starterHint}
                className="w-full rounded-xl border border-slate-300 p-4 text-sm leading-relaxed text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setViewMode("analysis")}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Back to Fit Report
              </button>
              <button
                type="submit"
                disabled={isGrading}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
              >
                {isGrading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    AI Grading Submission...
                  </>
                ) : (
                  <>
                    Submit Assessment for Grading
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* VIEW 4: ASSESSMENT EVALUATION & ACTUAL JOB SCREENING TEST GATE */}
      {viewMode === "result" && application?.evaluation && (
        <div className="space-y-6">
          <div
            className={`rounded-2xl border p-6 shadow-sm ${
              application.evaluation.passed
                ? "border-emerald-300 bg-gradient-to-br from-emerald-50 via-white to-indigo-50/40"
                : "border-rose-200 bg-gradient-to-br from-rose-50/70 via-white to-white"
            }`}
          >
            <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
              <div className="flex items-center gap-5">
                <ScoreRing
                  score={application.evaluation.totalScore}
                  threshold={application.evaluation.passingScore}
                  size={118}
                  label="Test Score"
                />
                <div>
                  {application.evaluation.passed ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                      <Award className="h-4 w-4" />
                      PROMOTED TO ACTUAL JOB SCREENING TEST
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-800">
                      <XCircle className="h-4 w-4" />
                      ASSESSMENT SCORE BELOW {application.evaluation.passingScore}%
                    </span>
                  )}
                  <h3 className="mt-2 text-xl font-bold text-slate-900">
                    {application.evaluation.passed
                      ? "Assessment Cleared — Actual Screening Test Unlocked!"
                      : "Assessment Evaluation Complete"}
                  </h3>
                  <p className="mt-1 max-w-2xl text-sm text-slate-600">
                    {application.evaluation.overallFeedback}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-3 text-xs font-semibold">
                    <span className="rounded-lg bg-white px-3 py-1.5 text-slate-700 ring-1 ring-slate-200">
                      MCQ Score: {application.evaluation.mcqScore}%
                    </span>
                    <span className="rounded-lg bg-white px-3 py-1.5 text-slate-700 ring-1 ring-slate-200">
                      Practical Rubric: {application.evaluation.practicalScore}%
                    </span>
                    <span className="rounded-lg bg-white px-3 py-1.5 text-slate-700 ring-1 ring-slate-200">
                      Resume Match: {application.resumeAnalysis.overallScore}%
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Screening Test Slot Booking */}
            {application.evaluation.passed && (
              <div className="mt-6 rounded-2xl border border-emerald-200 bg-white p-5">
                {application.screeningSlot ? (
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700">
                        <ShieldCheck className="h-4 w-4" />
                        Actual Job Screening Test Confirmed
                      </div>
                      <h4 className="mt-1 text-base font-bold text-slate-900">
                        {application.screeningSlot.format} — {application.jobTitle}
                      </h4>
                      <p className="mt-1 text-xs text-slate-600">
                        Scheduled for <span className="font-semibold">{application.screeningSlot.scheduledDate}</span> at{" "}
                        <span className="font-semibold">{application.screeningSlot.scheduledTime}</span> with{" "}
                        {application.screeningSlot.interviewer}
                      </p>
                    </div>
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-center">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                        Verified Screening Pass
                      </p>
                      <p className="mt-0.5 font-mono text-base font-bold text-emerald-950">
                        {application.screeningSlot.passCode}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div>
                    <h4 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                      <Calendar className="h-4 w-4 text-emerald-600" />
                      Schedule Your Actual Job Screening Test
                    </h4>
                    <p className="mt-1 text-xs text-slate-600">
                      You passed both the {application.resumeAnalysis.thresholdScore}% Resume Fit Gate and the AI Skill Assessment. Pick a live screening slot:
                    </p>
                    <div className="mt-3 flex flex-wrap items-end gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600">Date</label>
                        <input
                          type="date"
                          value={slotDate}
                          onChange={(e) => setSlotDate(e.target.value)}
                          className="mt-1 rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600">Time Slot</label>
                        <select
                          value={slotTime}
                          onChange={(e) => setSlotTime(e.target.value)}
                          className="mt-1 rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium"
                        >
                          <option>10:00 AM EST</option>
                          <option>11:00 AM EST</option>
                          <option>02:00 PM EST</option>
                          <option>04:30 PM EST</option>
                        </select>
                      </div>
                      <button
                        type="button"
                        onClick={handleBookScreeningSlot}
                        disabled={isBookingSlot}
                        className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                      >
                        {isBookingSlot ? "Confirming..." : "Confirm Screening Slot"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Rubric & MCQ Breakdown */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h4 className="text-sm font-bold text-slate-900">Practical Assignment Rubric Breakdown</h4>
              <div className="mt-3 space-y-3">
                {application.evaluation.rubricBreakdown.map((item) => (
                  <div key={item.criterion} className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                      <span>{item.criterion}</span>
                      <span className="text-indigo-700">
                        {item.awardedScore} / {item.maxScore} pts
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{item.feedback}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h4 className="text-sm font-bold text-slate-900">Technical MCQ Review</h4>
              <div className="mt-3 space-y-2.5">
                {application.evaluation.mcqResults.map((r, i) => (
                  <div
                    key={r.questionId}
                    className={`rounded-xl border p-3 text-xs ${
                      r.isCorrect ? "border-emerald-200 bg-emerald-50/50" : "border-rose-200 bg-rose-50/50"
                    }`}
                  >
                    <div className="flex items-center justify-between font-bold">
                      <span>
                        Q{i + 1} · {r.skill}
                      </span>
                      <span className={r.isCorrect ? "text-emerald-700" : "text-rose-700"}>
                        {r.isCorrect ? "Correct" : "Incorrect"}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-600">{r.explanation}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
