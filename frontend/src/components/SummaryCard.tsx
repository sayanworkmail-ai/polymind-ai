"use client";

import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface Language {
  code: string;
  label: string;
  promptValue: string;
}

export const LANGUAGES: Language[] = [
  { code: "auto", label: "Auto (Browser Language)", promptValue: "Auto" },
  { code: "en", label: "English", promptValue: "English" },
  { code: "bn", label: "বাংলা (Bengali)", promptValue: "Bengali" },
  { code: "hi", label: "हिन्दी (Hindi)", promptValue: "Hindi" },
  { code: "ta", label: "தமிழ் (Tamil)", promptValue: "Tamil" },
  { code: "te", label: "తెలుగు (Telugu)", promptValue: "Telugu" },
  { code: "mr", label: "मराठी (Marathi)", promptValue: "Marathi" },
  { code: "gu", label: "ગુજરાતી (Gujarati)", promptValue: "Gujarati" },
  { code: "kn", label: "ಕನ್ನಡ (Kannada)", promptValue: "Kannada" },
  { code: "ml", label: "മലയാളം (Malayalam)", promptValue: "Malayalam" },
  { code: "ur", label: "اردو (Urdu)", promptValue: "Urdu" },
];

const BROWSER_LOCALE_MAP: Record<string, string> = {
  en: "en",
  "en-IN": "en",
  "en-US": "en",
  "en-GB": "en",
  bn: "bn",
  "bn-IN": "bn",
  hi: "hi",
  "hi-IN": "hi",
  ta: "ta",
  "ta-IN": "ta",
  te: "te",
  "te-IN": "te",
  mr: "mr",
  "mr-IN": "mr",
  gu: "gu",
  "gu-IN": "gu",
  kn: "kn",
  "kn-IN": "kn",
  ml: "ml",
  "ml-IN": "ml",
  ur: "ur",
};

export function detectBrowserLanguage(): string {
  if (typeof navigator === "undefined") return "en";
  const lang = navigator.language;
  return BROWSER_LOCALE_MAP[lang] || "en";
}

export function languagePromptValue(code: string): string {
  const lang = LANGUAGES.find((l) => l.code === code);
  if (!lang) return "English";
  if (code === "auto") {
    const detected = detectBrowserLanguage();
    return LANGUAGES.find((l) => l.code === detected)?.promptValue || "English";
  }
  return lang.promptValue;
}

interface SummaryCardProps {
  content: string | null;
  loading: boolean;
  language: string;
  onLanguageChange: (lang: string) => void;
}

export default function SummaryCard({ content, loading, language, onLanguageChange }: SummaryCardProps) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
      {/* Header */}
      <div className="border-b border-gray-100 px-5 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <svg className="h-5 w-5 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <h3 className="text-sm font-semibold text-gray-800">AI Document Insights</h3>
        </div>

        {/* Language Picker */}
        <LanguagePicker
          value={language}
          onChange={onLanguageChange}
          disabled={loading}
        />
      </div>

      {/* Body */}
      <div className="px-5 py-4">
        {loading && !content ? (
          <div className="animate-pulse space-y-4">
            <div className="space-y-2">
              <div className="h-3 w-1/3 rounded bg-gray-200" />
              <div className="h-3 w-5/6 rounded bg-gray-100" />
            </div>
            <div className="space-y-2">
              <div className="h-3 w-1/4 rounded bg-gray-200" />
              <div className="h-3 w-full rounded bg-gray-100" />
              <div className="h-3 w-4/5 rounded bg-gray-100" />
            </div>
            <div className="space-y-2">
              <div className="h-3 w-1/5 rounded bg-gray-200" />
              <div className="h-3 w-2/3 rounded bg-gray-100" />
              <div className="h-3 w-1/2 rounded bg-gray-100" />
            </div>
            <div className="space-y-2">
              <div className="h-3 w-1/4 rounded bg-gray-200" />
              <div className="h-3 w-3/4 rounded bg-gray-100" />
            </div>
            <div className="space-y-2">
              <div className="h-3 w-1/6 rounded bg-gray-200" />
              <div className="h-3 w-1/2 rounded bg-gray-100" />
            </div>
          </div>
        ) : content ? (
          <>
            {loading && (
              <div className="mb-3 flex items-center gap-2">
                <div className="h-3 w-3 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
                <span className="text-xs text-gray-400">Regenerating...</span>
              </div>
            )}
            <div className="space-y-4">
              <Section icon="📄" label="Document Type" content={content} marker="Document Type" />
              <Section icon="📝" label="Summary" content={content} marker="Summary" />
              <Section icon="🏷" label="Key Topics" content={content} marker="Key Topics" />
              <Section icon="👥" label="Parties" content={content} marker="Parties" />
              <Section icon="📅" label="Dates" content={content} marker="Dates" />
              <Section icon="⚠" label="Risks" content={content} marker="Risks" />
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}

/* ─── Language Picker ─────────────────────────────────────────────── */

function LanguagePicker({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (code: string) => void;
  disabled: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selected = LANGUAGES.find((l) => l.code === value);

  const filtered = useMemo(() => {
    if (!search) return LANGUAGES;
    const q = search.toLowerCase();
    return LANGUAGES.filter((l) => l.label.toLowerCase().includes(q));
  }, [search]);

  const handleSelect = useCallback(
    (code: string) => {
      onChange(code);
      setOpen(false);
      setSearch("");
      setHighlightedIndex(-1);
    },
    [onChange],
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!open) {
      if (e.key === "ArrowDown" || e.key === "Enter") {
        setOpen(true);
        e.preventDefault();
      }
      return;
    }

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setHighlightedIndex((prev) =>
          prev < filtered.length - 1 ? prev + 1 : 0,
        );
        break;
      case "ArrowUp":
        e.preventDefault();
        setHighlightedIndex((prev) =>
          prev > 0 ? prev - 1 : filtered.length - 1,
        );
        break;
      case "Enter":
        e.preventDefault();
        if (highlightedIndex >= 0 && highlightedIndex < filtered.length) {
          handleSelect(filtered[highlightedIndex].code);
        }
        break;
      case "Escape":
        e.preventDefault();
        setOpen(false);
        setSearch("");
        setHighlightedIndex(-1);
        inputRef.current?.blur();
        break;
    }
  };

  /* Close on click outside */
  useEffect(() => {
    if (!open) return;
    const handleClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setSearch("");
        setHighlightedIndex(-1);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  /* Reset highlight when filtered list changes */
  useEffect(() => {
    setHighlightedIndex(-1);
  }, [filtered.length]);

  return (
    <div className="flex items-center gap-2" ref={containerRef}>
      <span className="text-[11px] font-medium text-gray-400 whitespace-nowrap">
        Summary Language
      </span>
      <div className="relative">
        {/* Trigger / input */}
        <div
          className={`flex items-center rounded-lg border bg-gray-50 px-2.5 py-1.5 text-xs text-gray-700 cursor-default min-w-[160px] ${
            disabled
              ? "border-gray-200 opacity-50 cursor-not-allowed"
              : "border-gray-200 hover:border-gray-300"
          }`}
          onClick={() => {
            if (!disabled) {
              setOpen(!open);
              if (!open) {
                /* focus input after render */
                requestAnimationFrame(() => inputRef.current?.focus());
              }
            }
          }}
        >
          <span className="flex-1 truncate">{selected?.label || "Select"}</span>
          <svg
            className={`ml-1 h-3.5 w-3.5 text-gray-400 transition-transform ${open ? "rotate-180" : ""}`}
            fill="none" viewBox="0 0 24 24" stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>

        {/* Dropdown */}
        {open && (
          <div className="absolute right-0 z-20 mt-1 w-56 rounded-lg border border-gray-200 bg-white shadow-lg animate-in fade-in">
            <div className="p-1.5">
              <input
                ref={inputRef}
                type="text"
                placeholder="Search language..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={handleKeyDown}
                className="w-full rounded-md border border-gray-200 bg-gray-50 px-2.5 py-1.5 text-xs outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 placeholder:text-gray-400"
              />
            </div>
            <div className="max-h-48 overflow-y-auto">
              {filtered.length === 0 ? (
                <div className="px-3 py-4 text-center text-xs text-gray-400">
                  No languages found
                </div>
              ) : (
                filtered.map((lang, i) => {
                  const isSelected = lang.code === value;
                  const isHighlighted = i === highlightedIndex;
                  return (
                    <div
                      key={lang.code}
                      className={`flex items-center gap-2 px-3 py-2 text-xs cursor-pointer transition-colors ${
                        isHighlighted
                          ? "bg-indigo-50 text-indigo-700"
                          : isSelected
                            ? "bg-gray-50 text-gray-900 font-medium"
                            : "text-gray-700 hover:bg-gray-50"
                      }`}
                      onMouseEnter={() => setHighlightedIndex(i)}
                      onClick={() => handleSelect(lang.code)}
                    >
                      <span className="flex-1 truncate">{lang.label}</span>
                      {isSelected && (
                        <svg className="h-3.5 w-3.5 text-indigo-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ─── Section ─────────────────────────────────────────────────────── */

function Section({ icon, label, content, marker }: { icon: string; label: string; content: string; marker: string }) {
  const regex = new RegExp(`(?:\\*{0,2}${escapeRegex(marker)}\\*{0,2}[\\s\\S]*?)(?=\\n\\s*\\*{0,2}(?:Document Type|Summary|Key Topics|Parties|Dates|Risks)\\*{0,2}|$)`, "i");
  const match = content.match(regex);
  if (!match) return null;

  const sectionText = match[0].trim();
  if (!sectionText) return null;

  return (
    <div>
      <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
        {icon} {label}
      </h4>
      <div className="pl-1">
        <div className="prose prose-sm max-w-none prose-p:text-gray-700 prose-p:leading-relaxed prose-ul:list-disc prose-li:text-gray-700 prose-li:text-sm prose-strong:text-gray-900">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {sectionText.replace(/^\*{0,2}(Document Type|Summary|Key Topics|Parties|Dates|Risks)\*{0,2}:?\s*/i, "").trim()}
          </ReactMarkdown>
        </div>
      </div>
    </div>
  );
}

function escapeRegex(str: string) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
