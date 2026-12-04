"use client";

import React, { useMemo, useState } from "react";
import {
  Award,
  BarChart3,
  Briefcase,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Database,
  ExternalLink,
  FileText,
  Filter,
  Loader2,
  LogOut,
  Plus,
  Sparkles,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { ApplicationRecord, ApplicationStatus, JobPosting } from "@/types/recruitment";
import { ScoreRing } from "./ScoreRing";

interface RecruiterDashboardProps {
  jobs: JobPosting[];
  applications: ApplicationRecord[];
  cloudStorageActive: boolean;
  onJobCreated: (job: JobPosting) => void;
  onLogout: () => void;
}

const STATUS_META: Record<ApplicationStatus, { label: string; badgeClass: string }> = {
  ADVANCED_TO_SCREENING: {
    label: "Actual Screening Test",
    badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
  },
  ACCEPTED_FOR_ASSESSMENT: {
    label: "AI Assessment Unlocked",
    badgeClass: "bg-indigo-100 text-indigo-800 border-indigo-200",
  },
  ASSESSMENT_FAILED: {
    label: "Assessment Not Passed",
    badgeClass: "bg-amber-100 text-amber-800 border-amber-200",
  },
  REJECTED_LOW_MATCH: {
    label: "Rejected (<70% Fit)",
    badgeClass: "bg-rose-100 text-rose-800 border-rose-200",
  },
};

export function RecruiterDashboard({
  jobs,
  applications,
  cloudStorageActive,
  onJobCreated,
  onLogout,
}: RecruiterDashboardProps) {
  const [statusFilter, setStatusFilter] = useState<ApplicationStatus | "ALL">("ALL");
  const [jobFilter, setJobFilter] = useState<string>("ALL");
  const [selectedApp, setSelectedApp] = useState<ApplicationRecord | null>(
    applications[0] || null
  );
  const [showNewJobForm, setShowNewJobForm] = useState(false);
  const [copiedJobId, setCopiedJobId] = useState<string | null>(null);

  // Create job form state
  const [title, setTitle] = useState("");
  const [company, setCompany] = useState("VeriHire Partner Co.");
  const [department, setDepartment] = useState("Engineering");
  const [location, setLocation] = useState("Remote");
  const [salaryRange, setSalaryRange] = useState("$130,000 – $170,000");
  const [minExp, setMinExp] = useState(3);
  const [thresholdScore, setThresholdScore] = useState(70);
  const [summary, setSummary] = useState("");
  const [requiredSkillsRaw, setRequiredSkillsRaw] = useState(
    "TypeScript, React, Node.js, PostgreSQL, Docker"
  );
  const [preferredSkillsRaw, setPreferredSkillsRaw] = useState("AWS, Redis, CI/CD");
  const [responsibilitiesRaw, setResponsibilitiesRaw] = useState(
    "Design and ship scalable full-stack features.\nCollaborate on API architecture and automated testing."
  );
  const [creatingJob, setCreatingJob] = useState(false);
  const [jobError, setJobError] = useState("");

  const stats = useMemo(() => {
    const total = applications.length;
    const acceptedResume = applications.filter((a) => a.resumeAnalysis.passedThreshold).length;
    const screeningReady = applications.filter(
      (a) => a.status === "ADVANCED_TO_SCREENING"
    ).length;
    const avgFit =
      total > 0
        ? Math.round(
            applications.reduce((sum, a) => sum + a.resumeAnalysis.overallScore, 0) / total
          )
        : 0;
    return { total, acceptedResume, screeningReady, avgFit };
  }, [applications]);

  const filteredApps = useMemo(() => {
    return applications.filter((a) => {
      if (statusFilter !== "ALL" && a.status !== statusFilter) return false;
      if (jobFilter !== "ALL" && a.jobId !== jobFilter) return false;
      return true;
    });
  }, [applications, statusFilter, jobFilter]);

  function copyShareLink(jobId: string) {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const url = `${origin}/jobs/${jobId}`;
    navigator.clipboard?.writeText(url);
    setCopiedJobId(jobId);
    setTimeout(() => setCopiedJobId(null), 2200);
  }

  async function handleCreateJob(e: React.FormEvent) {
    e.preventDefault();
    setJobError("");
    setCreatingJob(true);
    try {
      const requiredSkills = requiredSkillsRaw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const preferredSkills = preferredSkillsRaw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const responsibilities = responsibilitiesRaw
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          company,
          department,
          location,
          workMode: "Remote",
          employmentType: "Full-time",
          salaryRange,
          minExperienceYears: minExp,
          thresholdScore,
          summary,
          requiredSkills,
          preferredSkills,
          responsibilities,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not create job posting");
      }

      onJobCreated(data.job);
      setShowNewJobForm(false);
      setTitle("");
      setSummary("");
      copyShareLink(data.job.id);
    } catch (err) {
      setJobError(err instanceof Error ? err.message : "Failed to create job");
    } finally {
      setCreatingJob(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Recruiter Command Center</h2>
          <p className="text-xs text-slate-500">
            Post jobs, share direct student apply links, and review skill-verified applicants.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowNewJobForm((v) => !v)}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-indigo-700"
          >
            {showNewJobForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {showNewJobForm ? "Close Job Builder" : "Post New Job"}
          </button>
          <button
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Cloud Database Status Banner */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3.5 text-xs ${
          cloudStorageActive
            ? "border-emerald-200 bg-emerald-50 text-emerald-900"
            : "border-amber-200 bg-amber-50 text-amber-900"
        }`}
      >
        <div className="flex items-center gap-2">
          <Database className="h-4 w-4 shrink-0" />
          <span>
            {cloudStorageActive ? (
              <>
                <strong>Shared Cloud Database Active:</strong> Jobs you post and student
                applications sync across all devices in real time.
              </>
            ) : (
              <>
                <strong>Temporary Serverless Storage Mode:</strong> To sync jobs and applications
                between separate recruiters &amp; students on Vercel, connect free{" "}
                <strong>Upstash Redis</strong> in Vercel Dashboard -&gt; Storage.
              </>
            )}
          </span>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: "Total Applications",
            value: stats.total,
            sub: "100% received instant reply",
            icon: Users,
            tone: "text-indigo-600 bg-indigo-50",
          },
          {
            label: "Cleared 70% Resume Gate",
            value: stats.acceptedResume,
            sub: `${stats.total ? Math.round((stats.acceptedResume / stats.total) * 100) : 0}% pass rate`,
            icon: CheckCircle2,
            tone: "text-emerald-600 bg-emerald-50",
          },
          {
            label: "Ready for Screening Test",
            value: stats.screeningReady,
            sub: "Passed AI Skill Assessment",
            icon: Award,
            tone: "text-amber-600 bg-amber-50",
          },
          {
            label: "Avg Resume Fit Score",
            value: `${stats.avgFit}%`,
            sub: `Across ${jobs.length} active roles`,
            icon: BarChart3,
            tone: "text-slate-700 bg-slate-100",
          },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">{kpi.label}</span>
              <div className={`rounded-xl p-2 ${kpi.tone}`}>
                <kpi.icon className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">{kpi.value}</p>
            <p className="mt-0.5 text-[11px] text-slate-500">{kpi.sub}</p>
          </div>
        ))}
      </div>

      {/* Create New Job Drawer */}
      {showNewJobForm && (
        <form
          onSubmit={handleCreateJob}
          className="space-y-4 rounded-2xl border border-indigo-200 bg-white p-6 shadow-sm"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Briefcase className="h-4 w-4 text-indigo-600" />
              Create Custom Job Posting
            </h3>
            <span className="text-xs font-semibold text-indigo-600">
              Generates shareable Student Apply Link automatically
            </span>
          </div>

          {jobError && (
            <div className="rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700">
              {jobError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Job Title *</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Junior Full-Stack Developer"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Company *</label>
              <input
                required
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Department</label>
              <input
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Location</label>
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Min Experience (Yrs)
              </label>
              <input
                type="number"
                min={0}
                max={20}
                value={minExp}
                onChange={(e) => setMinExp(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Fit Gate Threshold (%)
              </label>
              <input
                type="number"
                min={50}
                max={95}
                value={thresholdScore}
                onChange={(e) => setThresholdScore(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Required Skills (comma-separated) *
              </label>
              <input
                required
                value={requiredSkillsRaw}
                onChange={(e) => setRequiredSkillsRaw(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Preferred Skills (comma-separated)
              </label>
              <input
                value={preferredSkillsRaw}
                onChange={(e) => setPreferredSkillsRaw(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Role Summary *</label>
              <textarea
                required
                rows={3}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Describe the core mission and technical impact of this role..."
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Responsibilities (one per line) *
              </label>
              <textarea
                required
                rows={3}
                value={responsibilitiesRaw}
                onChange={(e) => setResponsibilitiesRaw(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNewJobForm(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creatingJob}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {creatingJob && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Publish Job &amp; Copy Apply Link
            </button>
          </div>
        </form>
      )}

      {/* Shareable Job Links Strip */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
          <h3 className="text-sm font-bold text-slate-900">
            Active Job Postings &amp; Shareable Student Links ({jobs.length})
          </h3>
          <span className="text-[11px] text-slate-500">
            Copy a direct job link to share in LinkedIn posts, college groups, or emails
          </span>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {jobs.map((job) => {
            const count = applications.filter((a) => a.jobId === job.id).length;
            const copied = copiedJobId === job.id;
            return (
              <div
                key={job.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-slate-900">{job.title}</p>
                  <p className="truncate text-[11px] text-slate-500">
                    {job.company} · {job.thresholdScore}% gate · {count} applicant(s)
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    onClick={() => copyShareLink(job.id)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition ${
                      copied
                        ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    {copied ? "Copied Link!" : "Copy Apply Link"}
                  </button>
                  <a
                    href={`/jobs/${job.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:text-indigo-600"
                    title="Preview student apply page"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Pipeline Table + Inspector */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Filter className="h-4 w-4 text-slate-400" />
              Candidate Pipeline ({filteredApps.length})
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={jobFilter}
                onChange={(e) => setJobFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700"
              >
                <option value="ALL">All Jobs</option>
                {jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 border-b border-slate-100 px-4 py-2.5">
            {(
              [
                { id: "ALL", label: "All" },
                { id: "ADVANCED_TO_SCREENING", label: "Screening Ready" },
                { id: "ACCEPTED_FOR_ASSESSMENT", label: "In Assessment" },
                { id: "REJECTED_LOW_MATCH", label: "Rejected (<70%)" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                  statusFilter === tab.id
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="divide-y divide-slate-100">
            {filteredApps.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No applications match this filter yet.
              </div>
            ) : (
              filteredApps.map((app) => {
                const meta = STATUS_META[app.status];
                const isSelected = selectedApp?.id === app.id;
                return (
                  <button
                    key={app.id}
                    onClick={() => setSelectedApp(app)}
                    className={`flex w-full items-center justify-between gap-3 p-4 text-left transition hover:bg-slate-50 ${
                      isSelected ? "bg-indigo-50/50" : ""
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-bold text-slate-900">
                          {app.candidateName}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-slate-600">
                        {app.jobTitle} · {app.company}
                      </p>
                      <p className="mt-1 text-[11px] text-slate-400">
                        {app.candidateEmail} · {app.resumeFileName || "Resume"}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-3">
                      <div className="text-right">
                        <p className="text-[10px] font-semibold uppercase text-slate-400">
                          JD Match
                        </p>
                        <p
                          className={`text-sm font-bold ${
                            app.resumeAnalysis.overallScore >= app.resumeAnalysis.thresholdScore
                              ? "text-emerald-600"
                              : "text-rose-600"
                          }`}
                        >
                          {app.resumeAnalysis.overallScore}%
                        </p>
                      </div>
                      {app.evaluation && (
                        <div className="text-right">
                          <p className="text-[10px] font-semibold uppercase text-slate-400">
                            AI Test
                          </p>
                          <p
                            className={`text-sm font-bold ${
                              app.evaluation.passed ? "text-indigo-600" : "text-amber-600"
                            }`}
                          >
                            {app.evaluation.totalScore}%
                          </p>
                        </div>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Candidate Inspector */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5">
          {!selectedApp ? (
            <div className="flex h-full flex-col items-center justify-center py-16 text-center text-xs text-slate-400">
              <FileText className="h-8 w-8 text-slate-300" />
              <p className="mt-2">
                Select a candidate from the pipeline to inspect AI evaluation details.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h4 className="text-base font-bold text-slate-900">
                    {selectedApp.candidateName}
                  </h4>
                  <p className="text-xs text-slate-500">
                    Applied for{" "}
                    <span className="font-semibold text-slate-700">{selectedApp.jobTitle}</span>
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">{selectedApp.candidateEmail}</p>
                </div>
                <ScoreRing
                  score={selectedApp.resumeAnalysis.overallScore}
                  threshold={selectedApp.resumeAnalysis.thresholdScore}
                  size={78}
                  label="Fit"
                />
              </div>

              <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                <p className="font-semibold text-slate-900">AI Screening Verdict</p>
                <p className="mt-1 leading-relaxed">{selectedApp.resumeAnalysis.verdictSummary}</p>
              </div>

              <div>
                <p className="text-xs font-bold text-slate-800">Matched Skills</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {selectedApp.resumeAnalysis.matchedSkills.map((s) => (
                    <span
                      key={s.skill}
                      className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700"
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      {s.skill}
                    </span>
                  ))}
                </div>
              </div>

              {selectedApp.resumeAnalysis.missingSkills.length > 0 && (
                <div>
                  <p className="text-xs font-bold text-slate-800">Missing Skills</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {selectedApp.resumeAnalysis.missingSkills.slice(0, 8).map((s) => (
                      <span
                        key={s}
                        className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700"
                      >
                        <XCircle className="h-3 w-3" />
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {selectedApp.evaluation && (
                <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5 text-xs">
                  <div className="flex items-center justify-between font-bold text-indigo-950">
                    <span className="flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
                      AI Skill Assessment Result
                    </span>
                    <span>{selectedApp.evaluation.totalScore}%</span>
                  </div>
                  <p className="mt-1 text-indigo-900">{selectedApp.evaluation.overallFeedback}</p>
                </div>
              )}

              {selectedApp.submission?.practicalResponse && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                  <p className="font-bold text-slate-800">Candidate Practical Submission</p>
                  <p className="mt-1 max-h-32 overflow-y-auto whitespace-pre-line text-slate-600">
                    {selectedApp.submission.practicalResponse}
                  </p>
                </div>
              )}

              {selectedApp.screeningSlot && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900">
                  <div className="flex items-center gap-1.5 font-bold">
                    <Clock className="h-3.5 w-3.5 text-emerald-600" />
                    Screening Booked · Pass {selectedApp.screeningSlot.passCode}
                  </div>
                  <p className="mt-1">
                    {selectedApp.screeningSlot.scheduledDate} at{" "}
                    {selectedApp.screeningSlot.scheduledTime} ({selectedApp.screeningSlot.format})
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
