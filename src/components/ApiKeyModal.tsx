"use client";

import React, { useState } from "react";
import { KeyRound, ShieldCheck, X } from "lucide-react";

interface ApiKeyModalProps {
  open: boolean;
  currentKey: string;
  serverGeminiActive: boolean;
  onSave: (key: string) => void;
  onClose: () => void;
}

export function ApiKeyModal({
  open,
  currentKey,
  serverGeminiActive,
  onSave,
  onClose,
}: ApiKeyModalProps) {
  const [draft, setDraft] = useState(currentKey);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">AI Engine Configuration</h3>
              <p className="text-xs text-slate-500">Optional Gemini API (BYOK) or Built-in NLP</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-900">
          <div className="flex items-center gap-1.5 font-semibold">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            Zero-Config Reliability Active
          </div>
          <p className="mt-1 text-emerald-800">
            {serverGeminiActive
              ? "Server Gemini API key is configured. All resume matching & assessment grading use live Gemini 2.5 Flash with automatic fallback."
              : "No API key is required! VeriHire's built-in Deterministic Skill-Ontology NLP Engine runs automatically. Optionally paste a Gemini API key below for live LLM generation during this session."}
          </p>
        </div>

        <div className="mt-4">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
            Session Gemini API Key (Optional)
          </label>
          <input
            type="password"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="AIza..."
            className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          <p className="mt-1.5 text-[11px] text-slate-500">
            Stored only in your browser&apos;s sessionStorage and cleared when you close the tab.
          </p>
        </div>

        <div className="mt-5 flex items-center justify-end gap-2">
          {currentKey && (
            <button
              onClick={() => {
                setDraft("");
                onSave("");
                onClose();
              }}
              className="rounded-xl border border-rose-200 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
            >
              Clear Key
            </button>
          )}
          <button
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              onSave(draft.trim());
              onClose();
            }}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            Save Configuration
          </button>
        </div>
      </div>
    </div>
  );
}
