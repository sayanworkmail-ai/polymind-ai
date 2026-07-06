"use client";

import { useEffect, useState } from "react";

export type UploadPhase = "uploading" | "processing" | "summarizing" | "done";

interface Step {
  icon: string;
  label: string;
}

const STEPS: Step[] = [
  { icon: "📄", label: "Parsing Document" },
  { icon: "🧩", label: "Creating Semantic Chunks" },
  { icon: "🧠", label: "Generating AI Embeddings" },
  { icon: "✨", label: "Generating AI Document Insights" },
];

interface UploadProgressCardProps {
  phase: UploadPhase;
  onFadeOutComplete: () => void;
}

export default function UploadProgressCard({ phase, onFadeOutComplete }: UploadProgressCardProps) {
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    if (phase === "done") {
      const timer = setTimeout(() => setFadingOut(true), 500);
      return () => clearTimeout(timer);
    }
    setFadingOut(false);
  }, [phase]);

  useEffect(() => {
    if (!fadingOut) return;
    const timer = setTimeout(onFadeOutComplete, 400);
    return () => clearTimeout(timer);
  }, [fadingOut, onFadeOutComplete]);

  const activeIndex = phase === "uploading" ? 0 : phase === "done" ? 4 : 3;

  return (
    <div
      className={`rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition-all duration-400 ${
        fadingOut ? "opacity-0 scale-[0.98]" : "opacity-100 scale-100"
      }`}
    >
      <h3 className="text-sm font-semibold text-gray-800 mb-5">Analyzing Document...</h3>

      <div className="space-y-4">
        {STEPS.map((step, i) => {
          const isComplete = i < activeIndex;
          const isActive = i === activeIndex;
          const isPending = i > activeIndex;

          return (
            <div key={step.label} className="flex items-center gap-3">
              {/* Status indicator */}
              <div className="flex h-6 w-6 shrink-0 items-center justify-center">
                {isComplete && (
                  <svg className="h-5 w-5 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                  </svg>
                )}
                {isActive && (
                  <div className="h-5 w-5 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
                )}
                {isPending && (
                  <span className="text-base text-gray-300">⏳</span>
                )}
              </div>

              {/* Label */}
              <span
                className={`text-sm transition-colors ${
                  isComplete
                    ? "text-gray-600"
                    : isActive
                      ? "text-indigo-700 font-medium"
                      : "text-gray-400"
                }`}
              >
                {step.icon} {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
