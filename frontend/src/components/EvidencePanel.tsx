"use client";

import { useState } from "react";

interface EvidenceItem {
  page: number;
  text: string;
}

interface EvidencePanelProps {
  evidence: EvidenceItem[];
}

const TRUNCATE_LENGTH = 200;

export default function EvidencePanel({ evidence }: EvidencePanelProps) {
  if (evidence.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-white p-8 text-center">
        <svg className="mb-3 h-8 w-8 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
        <p className="text-sm text-gray-400">Ask a question to see evidence</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-sm font-semibold text-gray-800 px-1">Evidence</h3>
      {evidence.map((item, i) => (
        <EvidenceCard key={i} item={item} />
      ))}
    </div>
  );
}

function EvidenceCard({ item }: { item: EvidenceItem }) {
  const [expanded, setExpanded] = useState(false);
  const isLong = item.text.length > TRUNCATE_LENGTH;
  const displayText = expanded || !isLong ? item.text : item.text.slice(0, TRUNCATE_LENGTH) + "...";

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="mb-2 inline-flex items-center rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-600 border border-indigo-100">
        Page {item.page}
      </div>
      <p className="text-sm leading-relaxed text-gray-600 whitespace-pre-wrap break-words">
        {displayText}
      </p>
      {isLong && (
        <button
          onClick={() => setExpanded(!expanded)}
          className="mt-2 text-xs font-medium text-indigo-600 hover:text-indigo-700 transition-colors"
        >
          {expanded ? "Show less" : "Show more"}
        </button>
      )}
    </div>
  );
}
