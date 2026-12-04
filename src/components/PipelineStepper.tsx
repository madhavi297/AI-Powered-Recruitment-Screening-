"use client";

import React from "react";
import { CheckCircle2, Circle, FileCheck, ShieldCheck, Sparkles, XCircle } from "lucide-react";
import { ApplicationStatus } from "@/types/recruitment";

interface PipelineStepperProps {
  status?: ApplicationStatus;
  threshold?: number;
}

export function PipelineStepper({ status, threshold = 70 }: PipelineStepperProps) {
  const steps = [
    {
      id: 1,
      title: "Resume Submitted",
      subtitle: "Parsed & indexed",
      icon: FileCheck,
    },
    {
      id: 2,
      title: `AI Fit Gate (>=${threshold}%)`,
      subtitle:
        status === "REJECTED_LOW_MATCH"
          ? "Below threshold — feedback sent"
          : status
          ? "Passed resume match"
          : "Instant scoring",
      icon: Sparkles,
    },
    {
      id: 3,
      title: "AI Skill Assessment",
      subtitle:
        status === "ASSESSMENT_FAILED"
          ? "Below 70% pass mark"
          : status === "ADVANCED_TO_SCREENING"
          ? "Passed skill check"
          : "Tailored MCQs + Practical",
      icon: ShieldCheck,
    },
    {
      id: 4,
      title: "Actual Screening Test",
      subtitle:
        status === "ADVANCED_TO_SCREENING"
          ? "Unlocked & Ready"
          : "Live technical screen",
      icon: CheckCircle2,
    },
  ];

  function getStepState(stepId: number): "done" | "active" | "failed" | "upcoming" {
    if (!status) {
      return stepId === 1 ? "active" : "upcoming";
    }
    if (status === "REJECTED_LOW_MATCH") {
      if (stepId === 1) return "done";
      if (stepId === 2) return "failed";
      return "upcoming";
    }
    if (status === "ACCEPTED_FOR_ASSESSMENT") {
      if (stepId <= 2) return "done";
      if (stepId === 3) return "active";
      return "upcoming";
    }
    if (status === "ASSESSMENT_FAILED") {
      if (stepId <= 2) return "done";
      if (stepId === 3) return "failed";
      return "upcoming";
    }
    if (status === "ADVANCED_TO_SCREENING") {
      return "done";
    }
    return "upcoming";
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
      {steps.map((step) => {
        const state = getStepState(step.id);
        const styles =
          state === "done"
            ? "border-emerald-200 bg-emerald-50/70 text-emerald-900"
            : state === "active"
            ? "border-indigo-300 bg-indigo-50 text-indigo-950 ring-2 ring-indigo-500/15"
            : state === "failed"
            ? "border-rose-200 bg-rose-50 text-rose-900"
            : "border-slate-200 bg-white text-slate-400";

        return (
          <div key={step.id} className={`rounded-xl border p-3 transition-all ${styles}`}>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider opacity-75">
                Step {step.id}
              </span>
              {state === "done" ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              ) : state === "failed" ? (
                <XCircle className="h-4 w-4 text-rose-600" />
              ) : state === "active" ? (
                <step.icon className="h-4 w-4 text-indigo-600" />
              ) : (
                <Circle className="h-4 w-4 text-slate-300" />
              )}
            </div>
            <p className="mt-1 text-xs font-semibold">{step.title}</p>
            <p className="mt-0.5 text-[11px] opacity-80">{step.subtitle}</p>
          </div>
        );
      })}
    </div>
  );
}
