"use client";

import { useState, useRef, useCallback } from "react";
import UploadBox from "@/components/UploadBox";
import DocumentCard from "@/components/DocumentCard";
import ChatBox from "@/components/ChatBox";
import EvidencePanel from "@/components/EvidencePanel";
import SummaryCard, { languagePromptValue } from "@/components/SummaryCard";
import UploadProgressCard from "@/components/UploadProgressCard";
import type { UploadPhase } from "@/components/UploadProgressCard";

interface EvidenceItem {
  page: number;
  text: string;
}

interface ChatResponse {
  answer: string;
  grounded: boolean;
  confidence: string;
  citations: { page: number; chunk: number }[];
  evidence: EvidenceItem[];
}

function buildSummaryPrompt(langCode: string): string {
  const lang = languagePromptValue(langCode);

  return (
    "Summarize this uploaded document.\n" +
    `Return the entire response ONLY in ${lang}.\n` +
    "Structure the response exactly like this:\n\n" +
    "Document Type\n\n" +
    "Summary\n\n" +
    "Key Topics\n\n" +
    "Important Parties (if applicable)\n\n" +
    "Important Dates (if applicable)\n\n" +
    "Potential Risks (if applicable)\n\n" +
    "Use only information present in the uploaded document.\n" +
    "Do not hallucinate.\n" +
    "Keep the response under 150 words.\n" +
    "Do not mention page numbers.\n" +
    "Do not mention chunk numbers.\n" +
    "Use headings and bullet points where appropriate."
  );
}

export default function Home() {
  const [documentId, setDocumentId] = useState<string | null>(null);
  const [filename, setFilename] = useState<string>("");
  const [pages, setPages] = useState<number>(0);
  const [latestResponse, setLatestResponse] = useState<ChatResponse | null>(null);
  const [summaryCache, setSummaryCache] = useState<Record<string, string>>({});
  const [summaryLang, setSummaryLang] = useState("auto");
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [lastGoodSummary, setLastGoodSummary] = useState<string | null>(null);
  const [uploadPhase, setUploadPhase] = useState<UploadPhase | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fetchingRef = useRef<string | null>(null);

  const fetchSummary = useCallback(async (docId: string, lang: string) => {
    const cacheKey = `${docId}::${lang}`;
    if (fetchingRef.current === cacheKey) return;
    fetchingRef.current = cacheKey;

    setSummaryLoading(true);

    try {
      const prompt = buildSummaryPrompt(lang);
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ document_id: docId, message: prompt }),
      });

      if (!res.ok) throw new Error("Summary request failed");

      const data = await res.json();
      if (fetchingRef.current === cacheKey) {
        setSummaryCache((prev) => ({ ...prev, [cacheKey]: data.answer }));
        setLastGoodSummary(data.answer);
      }
    } catch {
      if (fetchingRef.current === cacheKey) {
        setSummaryCache((prev) => ({ ...prev, [cacheKey]: "" }));
      }
    } finally {
      if (fetchingRef.current === cacheKey) {
        setSummaryLoading(false);
        fetchingRef.current = null;
      }
    }
  }, []);

  const handleLanguageChange = (lang: string) => {
    setSummaryLang(lang);
    if (!documentId) return;

    const cacheKey = `${documentId}::${lang}`;
    if (summaryCache[cacheKey] !== undefined) {
      return;
    }

    fetchSummary(documentId, lang);
  };

  const handleChatResponse = (answer: string, confidence: string, evidence: EvidenceItem[]) => {
    setLatestResponse({ answer, grounded: confidence !== "low", confidence, citations: [], evidence });
  };

  const handleUploadStart = () => {
    setUploadError(null);
    setUploadPhase("uploading");
  };

  const handleUploadError = (error: string) => {
    setUploadError(error);
    setUploadPhase(null);
  };

  const handleUploadSuccess = (docId: string, name: string, pageCount: number) => {
    setDocumentId(docId);
    setFilename(name);
    setPages(pageCount);
    setLatestResponse(null);
    setSummaryCache({});
    setLastGoodSummary(null);
    setSummaryLang("auto");
    setUploadPhase("done");

    queueMicrotask(() => fetchSummary(docId, "auto"));
  };

  const handleClear = () => {
    setDocumentId(null);
    setFilename("");
    setPages(0);
    setLatestResponse(null);
    setSummaryCache({});
    setLastGoodSummary(null);
    setSummaryLoading(false);
    setUploadError(null);
    setUploadPhase(null);
    fetchingRef.current = null;
  };

  const cacheKey = documentId ? `${documentId}::${summaryLang}` : null;
  const summaryContent = cacheKey && summaryCache[cacheKey] !== undefined
    ? summaryCache[cacheKey]
    : null;

  const showProgress =
    uploadPhase === "uploading" ||
    uploadPhase === "processing" ||
    uploadPhase === "done";

  return (
    <div className="mx-auto flex min-h-screen max-w-7xl flex-col px-6 py-8">
      <header className="mb-8 text-center">
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">
          PolyMind AI
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Multilingual Document Intelligence
        </p>
      </header>

      <div className="grid flex-1 grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Left Column */}
        <div className="flex flex-col gap-6">
          {showProgress ? (
            <UploadProgressCard
              phase={uploadPhase}
              onFadeOutComplete={() => setUploadPhase(null)}
            />
          ) : (
            <UploadBox
              onUploadStart={handleUploadStart}
              onUploadSuccess={handleUploadSuccess}
              onUploadError={handleUploadError}
              uploadError={uploadError}
            />
          )}
          {documentId && !showProgress && (
            <DocumentCard
              filename={filename}
              pages={pages}
              onClear={handleClear}
            />
          )}
          {!documentId && !showProgress && (
            <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-white p-10 text-center shadow-sm">
              <svg className="mb-4 h-12 w-12 text-gray-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <p className="text-sm text-gray-400">Upload a document to get started with document intelligence.</p>
            </div>
          )}
        </div>

        {/* Right Column */}
        <div className="flex flex-col gap-6">
          {documentId && (
            <SummaryCard
              content={summaryContent ?? lastGoodSummary ?? ""}
              loading={summaryLoading}
              language={summaryLang}
              onLanguageChange={handleLanguageChange}
            />
          )}
          <div className="flex-1">
            <ChatBox documentId={documentId} onResponse={handleChatResponse} />
          </div>
          {latestResponse && latestResponse.evidence.length > 0 ? (
            <EvidencePanel evidence={latestResponse.evidence} />
          ) : (
            <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-white p-10 text-center shadow-sm">
              <svg className="mb-4 h-12 w-12 text-gray-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
              </svg>
              <p className="text-sm text-gray-400">
                {documentId ? "Ask a question to see evidence." : "Upload a document to begin."}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
