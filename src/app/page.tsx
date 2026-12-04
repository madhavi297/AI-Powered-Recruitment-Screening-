"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  Cpu,
  FileCheck2,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { ApiKeyModal } from "@/components/ApiKeyModal";
import { CandidateFlowPanel } from "@/components/CandidateFlowPanel";
import { SEED_JOBS } from "@/data/seedJobs";
import { ApplicationRecord, JobPosting } from "@/types/recruitment";

const STORAGE_MY_APPS_KEY = "verihire_my_applications_v1";
const SESSION_GEMINI_KEY = "verihire_session_gemini_key";

export default function StudentPortalPage() {
  const [view, setView] = useState<"jobs" | "my-apps">("jobs");
  const [jobs, setJobs] = useState<JobPosting[]>(SEED_JOBS);
  const [applicantCounts, setApplicantCounts] = useState<Record<string, number>>({});
  const [myApplications, setMyApplications] = useState<ApplicationRecord[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [selectedApplicationId, setSelectedApplicationId] = useState<string | undefined>(undefined);
  const [searchQuery, setSearchQuery] = useState("");
  const [workModeFilter, setWorkModeFilter] = useState<"ALL" | "Remote" | "Hybrid" | "On-site">(
    "ALL"
  );

  const [geminiKey, setGeminiKey] = useState("");
  const [serverGeminiActive, setServerGeminiActive] = useState(false);
  const [showApiModal, setShowApiModal] = useState(false);

  useEffect(() => {
    const savedKey = window.sessionStorage.getItem(SESSION_GEMINI_KEY) || "";
    setGeminiKey(savedKey);

    async function hydrate() {
      try {
        const localRaw = window.localStorage.getItem(STORAGE_MY_APPS_KEY);
        const localApps: ApplicationRecord[] = localRaw ? JSON.parse(localRaw) : [];
        if (localApps.length > 0) {
          setMyApplications(localApps);
        }

        const idsParam = localApps.map((a) => a.id).join(",");
        const [healthRes, jobsRes, myAppsRes] = await Promise.all([
          fetch("/api/health"),
          fetch("/api/jobs"),
          idsParam
            ? fetch(`/api/applications?ids=${encodeURIComponent(idsParam)}`)
            : Promise.resolve(null),
        ]);

        if (healthRes.ok) {
          const health = await healthRes.json();
          setServerGeminiActive(Boolean(health.geminiConfigured));
        }

        if (jobsRes.ok) {
          const jData = await jobsRes.json();
          if (Array.isArray(jData.jobs)) setJobs(jData.jobs);
          if (jData.applicantCounts) setApplicantCounts(jData.applicantCounts);
        }

        if (myAppsRes && myAppsRes.ok) {
          const aData = await myAppsRes.json();
          if (Array.isArray(aData.applications) && aData.applications.length > 0) {
            const mergedMap = new Map<string, ApplicationRecord>();
            [...localApps, ...aData.applications].forEach((a) => {
              const prev = mergedMap.get(a.id);
              if (!prev || new Date(a.updatedAt) > new Date(prev.updatedAt)) {
                mergedMap.set(a.id, a);
              }
            });
            setMyApplications(
              Array.from(mergedMap.values()).sort(
                (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
              )
            );
          }
        }
      } catch (err) {
        console.warn("Student portal hydration fallback:", err);
      }
    }

    hydrate();
  }, []);

  function handleSaveGeminiKey(key: string) {
    setGeminiKey(key);
    if (key) {
      window.sessionStorage.setItem(SESSION_GEMINI_KEY, key);
    } else {
      window.sessionStorage.removeItem(SESSION_GEMINI_KEY);
    }
  }

  function handleApplicationUpdated(app: ApplicationRecord) {
    setMyApplications((prev) => {
      const next = [app, ...prev.filter((a) => a.id !== app.id)];
      try {
        window.localStorage.setItem(STORAGE_MY_APPS_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota errors
      }
      return next;
    });
    setSelectedApplicationId(app.id);
  }

  const filteredJobs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return jobs.filter((job) => {
      const matchesMode = workModeFilter === "ALL" || job.workMode === workModeFilter;
      if (!matchesMode) return false;
      if (!q) return true;
      return (
        job.title.toLowerCase().includes(q) ||
        job.company.toLowerCase().includes(q) ||
        job.requiredSkills.some((s) => s.toLowerCase().includes(q)) ||
        job.department.toLowerCase().includes(q)
      );
    });
  }, [jobs, searchQuery, workModeFilter]);

  const selectedJob = useMemo(
    () => jobs.find((j) => j.id === selectedJobId) || null,
    [jobs, selectedJobId]
  );

  const selectedApp = useMemo(
    () => myApplications.find((a) => a.id === selectedApplicationId),
    [myApplications, selectedApplicationId]
  );

  const geminiLive = Boolean(geminiKey || serverGeminiActive);

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div
            onClick={() => {
              setView("jobs");
              setSelectedJobId(null);
              setSelectedApplicationId(undefined);
            }}
            className="flex cursor-pointer items-center gap-2.5"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-600/30">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <span className="text-base font-extrabold tracking-tight text-slate-900">
                VeriHire <span className="text-indigo-600">AI</span>
              </span>
              <p className="text-[10px] font-medium text-slate-500">
                Student &amp; Applicant Career Portal
              </p>
            </div>
          </div>

          <nav className="flex items-center gap-1.5 rounded-xl bg-slate-100 p-1">
            <button
              onClick={() => {
                setView("jobs");
                setSelectedJobId(null);
                setSelectedApplicationId(undefined);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                view === "jobs"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <UserCheck className="h-3.5 w-3.5 text-indigo-600" />
              Open Jobs
            </button>
            <button
              onClick={() => {
                setView("my-apps");
                setSelectedJobId(null);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                view === "my-apps"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <FileCheck2 className="h-3.5 w-3.5 text-indigo-600" />
              My Applications
              {myApplications.length > 0 && (
                <span className="rounded-full bg-indigo-100 px-1.5 py-0.5 text-[10px] font-extrabold text-indigo-700">
                  {myApplications.length}
                </span>
              )}
            </button>
          </nav>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowApiModal(true)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                geminiLive
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Cpu className="h-3.5 w-3.5" />
              {geminiLive ? "Gemini AI Active" : "Built-in NLP Engine"}
            </button>
            <Link
              href="/recruiter"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-600"
            >
              <Building2 className="h-3.5 w-3.5" />
              Recruiter Portal
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
        {selectedJob ? (
          <CandidateFlowPanel
            job={selectedJob}
            existingApplication={selectedApp}
            geminiKey={geminiKey}
            onBackToJobs={() => {
              setSelectedJobId(null);
              setSelectedApplicationId(undefined);
            }}
            onApplicationUpdated={handleApplicationUpdated}
          />
        ) : view === "my-apps" ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-xl font-bold text-slate-900">My Applications</h1>
                <p className="text-xs text-slate-500">
                  Track your resume fit reports, unlock AI assessments, and view screening slots.
                </p>
              </div>
              <button
                onClick={() => setView("jobs")}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700"
              >
                Browse Open Jobs
              </button>
            </div>

            {myApplications.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
                <p className="text-sm font-semibold text-slate-800">
                  You haven&apos;t submitted an application yet.
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Pick any open job and upload your resume for an instant 70% AI fit check.
                </p>
                <button
                  onClick={() => setView("jobs")}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white"
                >
                  Explore Jobs
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {myApplications.map((app) => (
                  <div
                    key={app.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-bold text-indigo-600">{app.company}</p>
                          <h3 className="text-base font-bold text-slate-900">{app.jobTitle}</h3>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                            app.status === "ADVANCED_TO_SCREENING"
                              ? "bg-emerald-100 text-emerald-800"
                              : app.status === "ACCEPTED_FOR_ASSESSMENT"
                              ? "bg-indigo-100 text-indigo-800"
                              : "bg-rose-100 text-rose-800"
                          }`}
                        >
                          {app.resumeAnalysis.overallScore}% Fit
                        </span>
                      </div>
                      <p className="mt-2 text-xs text-slate-600">
                        {app.resumeAnalysis.verdictSummary}
                      </p>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                      <span className="text-[11px] font-medium text-slate-500">
                        {app.screeningSlot
                          ? `Screening Pass: ${app.screeningSlot.passCode}`
                          : app.evaluation
                          ? `Assessment Score: ${app.evaluation.totalScore}%`
                          : app.resumeAnalysis.passedThreshold
                          ? "AI Assessment Ready"
                          : "Feedback Available"}
                      </span>
                      <button
                        onClick={() => {
                          setSelectedJobId(app.jobId);
                          setSelectedApplicationId(app.id);
                        }}
                        className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-indigo-600"
                      >
                        Open Details
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-8">
            {/* Hero Section */}
            <section className="bg-grid-slate relative overflow-hidden rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm sm:p-10">
              <div className="max-w-3xl">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
                  <Sparkles className="h-3.5 w-3.5" />
                  Built to Fix the Career Portal &ldquo;No-Reply&rdquo; Problem
                </div>
                <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                  Apply with confidence. Get an{" "}
                  <span className="text-indigo-600">instant AI fit verdict</span>—never radio
                  silence.
                </h1>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                  Upload your resume to any job posting. Our AI detects whether your resume matches{" "}
                  <span className="font-bold text-slate-900">&ge; 70%</span> of the JD
                  requirements:
                </p>

                <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5">
                    <p className="text-xs font-bold text-slate-900">1. Instant 70% Fit Gate</p>
                    <p className="mt-1 text-xs text-slate-600">
                      Below 70%? Immediate transparent rejection with missing skills &amp; tips—never
                      ghosted.
                    </p>
                  </div>
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3.5">
                    <p className="text-xs font-bold text-emerald-950">2. Tailored AI Assessment</p>
                    <p className="mt-1 text-xs text-emerald-800">
                      &ge; 70% match? Resume is accepted and unlocks a custom skill-matched AI
                      assignment.
                    </p>
                  </div>
                  <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-3.5">
                    <p className="text-xs font-bold text-indigo-950">3. Actual Job Screening</p>
                    <p className="mt-1 text-xs text-indigo-900">
                      Pass the AI assessment to automatically advance to the live screening test
                      &amp; book a slot.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Job Search & Filters */}
            <section className="space-y-4">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    Open Roles ({filteredJobs.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Select any role to check your resume fit and unlock your AI skill assessment.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search role or skill (e.g. React, Python)..."
                      className="w-64 rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>
                  <div className="flex rounded-xl border border-slate-200 bg-white p-1">
                    {(["ALL", "Remote", "Hybrid"] as const).map((mode) => (
                      <button
                        key={mode}
                        onClick={() => setWorkModeFilter(mode)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                          workModeFilter === mode
                            ? "bg-indigo-600 text-white"
                            : "text-slate-600 hover:bg-slate-100"
                        }`}
                      >
                        {mode === "ALL" ? "All" : mode}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Job Cards Grid */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {filteredJobs.map((job) => {
                  const count = applicantCounts[job.id] || 0;
                  return (
                    <div
                      key={job.id}
                      className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-300 hover:shadow-md"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                              {job.company} · {job.department}
                            </p>
                            <h3 className="mt-1 text-lg font-bold text-slate-900 group-hover:text-indigo-700">
                              {job.title}
                            </h3>
                          </div>
                          <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                            {job.thresholdScore}% Gate
                          </span>
                        </div>

                        <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-slate-400" />
                            {job.location}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                            {job.minExperienceYears}+ yrs exp
                          </span>
                          <span className="font-semibold text-slate-700">{job.salaryRange}</span>
                        </div>

                        <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-600">
                          {job.summary}
                        </p>

                        <div className="mt-4 flex flex-wrap gap-1.5">
                          {job.requiredSkills.slice(0, 6).map((skill) => (
                            <span
                              key={skill}
                              className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700"
                            >
                              {skill}
                            </span>
                          ))}
                          {job.requiredSkills.length > 6 && (
                            <span className="rounded-lg bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-500">
                              +{job.requiredSkills.length - 6} more
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                          {count} instant AI screen(s) completed
                        </span>
                        <button
                          onClick={() => {
                            setSelectedJobId(job.id);
                            setSelectedApplicationId(undefined);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white transition group-hover:bg-indigo-600"
                        >
                          Apply &amp; Check Fit
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}
      </main>

      <ApiKeyModal
        open={showApiModal}
        currentKey={geminiKey}
        serverGeminiActive={serverGeminiActive}
        onSave={handleSaveGeminiKey}
        onClose={() => setShowApiModal(false)}
      />
    </div>
  );
}
