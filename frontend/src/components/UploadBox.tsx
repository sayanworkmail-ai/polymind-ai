"use client";

import { useState, useRef } from "react";

interface UploadBoxProps {
  onUploadStart?: () => void;
  onUploadSuccess: (docId: string, filename: string, pages: number) => void;
  onUploadError?: (error: string) => void;
  uploadError?: string | null;
}

export default function UploadBox({ onUploadStart, onUploadSuccess, onUploadError, uploadError }: UploadBoxProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [hasUploaded, setHasUploaded] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleUpload = async (file: File) => {
    setError(null);
    setUploading(true);
    onUploadStart?.();

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/upload`, {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Upload failed");
      }

      const data = await res.json();
      setHasUploaded(true);
      onUploadSuccess(data.document_id, data.filename, data.pages);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Upload failed";
      setError(msg);
      onUploadError?.(msg);
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleUpload(file);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleUpload(file);
  };

  return (
    <div
      onDrop={handleDrop}
      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      className={`rounded-xl border-2 border-dashed p-8 text-center transition-all ${dragOver
        ? "border-indigo-500 bg-indigo-50"
        : "border-gray-300 bg-white hover:border-gray-400"
        }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.docx,.txt"
        onChange={handleChange}
        className="hidden"
      />

      {uploading ? (
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent" />
          <p className="text-sm text-gray-500">Uploading and processing...</p>
        </div>
      ) : (
        <>
          <div className="mb-4 text-gray-400">
            <svg className="mx-auto h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
          </div>
          <button
            onClick={() => inputRef.current?.click()}
            className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-medium text-white hover:bg-indigo-700 transition-colors"
          >
            {hasUploaded ? "Upload another document" : "Choose File"}
          </button>
          <p className="mt-3 text-xs text-gray-400">PDF, DOCX, or TXT</p>
        </>
      )}

      {(error || uploadError) && (
        <p className="mt-3 text-sm text-red-600">{error || uploadError}</p>
      )}
    </div>
  );
}
