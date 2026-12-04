"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  KeyRound,
  Loader2,
  Lock,
  ShieldCheck,
} from "lucide-react";
import { RecruiterDashboard } from "@/components/RecruiterDashboard";
import { SEED_JOBS } from "@/data/seedJobs";
import { ApplicationRecord, JobPosting } from "@/types/recruitment";

export default function RecruiterPage() {
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [customCodeConfigured, setCustomCodeConfigured] = useState(false);
  const [accessCode, setAccessCode] = useState("");
  const [authError, setAuthError] = useState("");
  const [submittingAuth, setSubmittingAuth] = useState(false);

  const [jobs, setJobs] = useState<JobPosting[]>(SEED_JOBS);
  const [applications, setApplications] = useState<ApplicationRecord[]>([]);
  const [cloudStorageActive, setCloudStorageActive] = useState(false);

  async function loadRecruiterData() {
    const [healthRes, jobsRes, appsRes] = await Promise.all([
      fetch("/api/health"),
      fetch("/api/jobs"),
      fetch("/api/applications"),
    ]);

    if (healthRes.ok) {
      const h = await healthRes.json();
      setCloudStorageActive(Boolean(h.cloudStorageActive));
    }
    if (jobsRes.ok) {
      const j = await jobsRes.json();
      if (Array.isArray(j.jobs)) setJobs(j.jobs);
    }
    if (appsRes.ok) {
      const a = await appsRes.json();
      if (Array.isArray(a.applications)) setApplications(a.applications);
    }
  }

  useEffect(() => {
    async function init() {
      try {
        const res = await fetch("/api/recruiter/auth");
        const data = await res.json();
        setCustomCodeConfigured(Boolean(data.customCodeConfigured));
        if (data.authenticated) {
          setAuthenticated(true);
          await loadRecruiterData();
        }
      } finally {
        setCheckingAuth(false);
      }
    }
    init();
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError("");
    setSubmittingAuth(true);
    try {
      const res = await fetch("/api/recruiter/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accessCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Invalid recruiter passcode.");
      }
      setAuthenticated(true);
      await loadRecruiterData();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Sign-in failed.");
    } finally {
      setSubmittingAuth(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/recruiter/auth", { method: "DELETE" });
    setAuthenticated(false);
    setApplications([]);
    setAccessCode("");
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <span className="text-base font-extrabold tracking-tight text-slate-900">
                VeriHire <span className="text-indigo-600">Recruiter</span>
              </span>
              <p className="text-[10px] font-medium text-slate-500">
                Hiring Manager &amp; Job Posting Portal
              </p>
            </div>
          </div>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Student / Applicant Portal
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {checkingAuth ? (
          <div className="flex items-center justify-center py-24 text-sm text-slate-500">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Verifying recruiter session...
          </div>
        ) : !authenticated ? (
          <div className="mx-auto max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              <Lock className="h-6 w-6" />
            </div>
            <h1 className="mt-4 text-xl font-extrabold text-slate-900">
              Recruiter Portal Sign-In
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              This portal is separated from the Student Application Portal. Sign in with your
              recruiter access code to post jobs, copy shareable student links, and inspect
              candidate evaluations.
            </p>

            {!customCodeConfigured && (
              <div className="mt-4 rounded-xl border border-indigo-200 bg-indigo-50/70 p-3 text-xs text-indigo-950">
                <p className="font-bold">Showcase Demo Passcode</p>
                <p className="mt-0.5 text-indigo-800">
                  Use <code className="rounded bg-white px-1.5 py-0.5 font-mono font-bold">RECRUITER-2026</code>{" "}
                  (or set <code className="font-mono">RECRUITER_ACCESS_CODE</code> in Vercel env vars for private access).
                </p>
                <button
                  type="button"
                  onClick={() => setAccessCode("RECRUITER-2026")}
                  className="mt-2 inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-indigo-700"
                >
                  <ShieldCheck className="h-3 w-3" />
                  Fill Demo Passcode
                </button>
              </div>
            )}

            {authError && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
                {authError}
              </div>
            )}

            <form onSubmit={handleLogin} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Recruiter Access Code
                </label>
                <div className="relative mt-1.5">
                  <KeyRound className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="password"
                    required
                    value={accessCode}
                    onChange={(e) => setAccessCode(e.target.value)}
                    placeholder="Enter recruiter access code..."
                    className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-3.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={submittingAuth}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-2.5 text-sm font-bold text-white hover:bg-indigo-600 disabled:opacity-60"
              >
                {submittingAuth && <Loader2 className="h-4 w-4 animate-spin" />}
                Unlock Recruiter Dashboard
              </button>
            </form>
          </div>
        ) : (
          <RecruiterDashboard
            jobs={jobs}
            applications={applications}
            cloudStorageActive={cloudStorageActive}
            onJobCreated={(newJob) => setJobs((prev) => [newJob, ...prev])}
            onLogout={handleLogout}
          />
        )}
      </main>
    </div>
  );
}
