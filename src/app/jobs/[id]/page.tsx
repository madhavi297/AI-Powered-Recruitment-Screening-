"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Loader2, ShieldCheck } from "lucide-react";
import { CandidateFlowPanel } from "@/components/CandidateFlowPanel";
import { SEED_JOBS } from "@/data/seedJobs";
import { ApplicationRecord, JobPosting } from "@/types/recruitment";

const STORAGE_MY_APPS_KEY = "verihire_my_applications_v1";
const SESSION_GEMINI_KEY = "verihire_session_gemini_key";

export default function DirectJobApplyPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [job, setJob] = useState<JobPosting | null>(null);
  const [loading, setLoading] = useState(true);
  const [geminiKey, setGeminiKey] = useState("");

  useEffect(() => {
    setGeminiKey(window.sessionStorage.getItem(SESSION_GEMINI_KEY) || "");

    async function loadJob() {
      try {
        const res = await fetch(`/api/jobs/${params.id}`);
        if (res.ok) {
          const data = await res.json();
          setJob(data.job);
          return;
        }
        const fallback = SEED_JOBS.find((j) => j.id === params.id) || null;
        setJob(fallback);
      } finally {
        setLoading(false);
      }
    }

    loadJob();
  }, [params.id]);

  function handleApplicationUpdated(app: ApplicationRecord) {
    try {
      const raw = window.localStorage.getItem(STORAGE_MY_APPS_KEY);
      const existing: ApplicationRecord[] = raw ? JSON.parse(raw) : [];
      const next = [app, ...existing.filter((a) => a.id !== app.id)];
      window.localStorage.setItem(STORAGE_MY_APPS_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <span className="text-base font-extrabold tracking-tight text-slate-900">
                VeriHire <span className="text-indigo-600">AI</span>
              </span>
              <p className="text-[10px] font-medium text-slate-500">Student &amp; Applicant Portal</p>
            </div>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Browse All Jobs
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {loading ? (
          <div className="flex items-center justify-center py-24 text-sm text-slate-500">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Loading job posting...
          </div>
        ) : !job ? (
          <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <h1 className="text-lg font-bold text-slate-900">Job Posting Not Found</h1>
            <p className="mt-1 text-xs text-slate-500">
              This role may have closed or the link is incorrect.
            </p>
            <Link
              href="/"
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white"
            >
              View Open Positions
            </Link>
          </div>
        ) : (
          <CandidateFlowPanel
            job={job}
            geminiKey={geminiKey}
            onBackToJobs={() => router.push("/")}
            onApplicationUpdated={handleApplicationUpdated}
          />
        )}
      </main>
    </div>
  );
}
