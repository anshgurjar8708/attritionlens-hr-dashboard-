import { AlertCircle, CheckCircle2, RotateCcw, Upload, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, DragEvent } from 'react';
import { ParsedDataset, REQUIRED_COLUMNS } from '../types/hr';
import { DatasetValidationError, parseUploadedFile } from '../utils/dataParser';

interface UploadModalProps {
  open: boolean;
  onClose: () => void;
  onDatasetLoaded: (dataset: ParsedDataset) => void;
  onRestoreDefault: () => Promise<void>;
  currentDataset: ParsedDataset | null;
}

export function UploadModal({
  open,
  onClose,
  onDatasetLoaded,
  onRestoreDefault,
  currentDataset,
}: UploadModalProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [error, setError] = useState<{ message: string; missing?: string[]; details?: string } | null>(null);
  const [successInfo, setSuccessInfo] = useState<ParsedDataset | null>(null);

  useEffect(() => {
    if (!open) {
      setError(null);
      setSuccessInfo(null);
      setDragging(false);
    }
  }, [open]);

  if (!open) return null;

  const processFile = async (file: File) => {
    setError(null);
    setSuccessInfo(null);
    setParsing(true);
    try {
      const parsed = await parseUploadedFile(file);
      setSuccessInfo(parsed);
      onDatasetLoaded(parsed);
    } catch (err) {
      if (err instanceof DatasetValidationError) {
        setError({
          message: err.message,
          missing: err.missingColumns,
          details: err.details,
        });
      } else {
        setError({
          message: 'An unexpected error occurred while reading the file. Please check the file format and try again.',
        });
      }
    } finally {
      setParsing(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void processFile(file);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void processFile(file);
  };

  const handleRestore = async () => {
    setError(null);
    setSuccessInfo(null);
    setParsing(true);
    try {
      await onRestoreDefault();
      onClose();
    } catch {
      setError({ message: 'Failed to reload the built-in dataset.' });
    } finally {
      setParsing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1B2D]/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
    >
      <div className="w-full max-w-xl rounded-lg border border-[#E2E6EC] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E2E6EC] px-6 py-4">
          <div>
            <h2 id="upload-modal-title" className="font-display text-base font-semibold text-[#0F1B2D]">
              Upload HR Attrition Dataset
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Supports Excel (.xlsx, .xls) and CSV (.csv). Parsed locally in your browser.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close upload dialog"
            className="flex h-9 w-9 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-[#0F1B2D]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 px-6 py-5 max-h-[75vh] overflow-y-auto">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            className={`flex flex-col items-center justify-center rounded-lg border border-dashed px-6 py-8 text-center transition-colors ${
              dragging
                ? 'border-[#1D4ED8] bg-blue-50/60'
                : 'border-[#CBD5E1] bg-[#F8FAFC] hover:border-slate-400'
            }`}
          >
            <Upload className="h-6 w-6 text-slate-500" aria-hidden="true" />
            <p className="mt-3 text-sm font-medium text-[#0F1B2D]">
              {parsing ? 'Reading and validating records…' : 'Drop an Excel or CSV file here'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Workbooks with Data_Dictionary and Notes sheets are detected automatically.
            </p>
            <input
              ref={inputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFileChange}
              disabled={parsing}
              className="sr-only"
              id="dataset-file-input"
            />
            <label
              htmlFor="dataset-file-input"
              className="mt-4 inline-flex h-9 cursor-pointer items-center rounded-md bg-[#0F1B2D] px-4 text-xs font-medium text-white transition-colors hover:bg-[#1E2E47]"
            >
              Choose File
            </label>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-900"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#BE123C]" aria-hidden="true" />
                <div className="space-y-1.5 min-w-0">
                  <p className="font-semibold text-[#BE123C]">{error.message}</p>
                  {error.details && <p className="text-rose-800">{error.details}</p>}
                  {error.missing && error.missing.length > 0 && (
                    <p className="font-mono text-[11px] leading-relaxed text-rose-900 break-words">
                      Missing: {error.missing.join(', ')}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {successInfo && (
            <div
              role="status"
              className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-950"
            >
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" aria-hidden="true" />
                <div className="space-y-1">
                  <p className="font-semibold text-[#0F766E]">
                    Loaded {successInfo.quality.validRows.toLocaleString('en-IN')} valid employee records
                  </p>
                  <p className="text-emerald-900">
                    File: {successInfo.sourceName} · Sheet: {successInfo.quality.sheetUsed}
                    {successInfo.hasUploadedDictionary ? ' · Data Dictionary imported' : ''}
                    {successInfo.hasUploadedNotes ? ' · Notes sheet imported' : ''}
                  </p>
                  {successInfo.quality.warnings.map((w) => (
                    <p key={w} className="text-amber-800">
                      Note: {w}
                    </p>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="border-t border-slate-100 pt-4">
            <p className="text-xs font-semibold text-[#0F1B2D]">
              Required columns ({REQUIRED_COLUMNS.length})
            </p>
            <p className="mt-1.5 font-mono text-[11px] leading-relaxed text-slate-600">
              {REQUIRED_COLUMNS.join(', ')}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E6EC] px-6 py-3.5 bg-[#F8FAFC] rounded-b-lg">
          {currentDataset && !currentDataset.isDefault ? (
            <button
              type="button"
              onClick={() => void handleRestore()}
              disabled={parsing}
              className="inline-flex h-9 items-center gap-1.5 text-xs font-medium text-[#1D4ED8] hover:underline"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Restore built-in dataset</span>
            </button>
          ) : (
            <span className="text-xs text-slate-500">Built-in dataset active</span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 items-center rounded-md border border-[#CBD5E1] bg-white px-4 text-xs font-medium text-[#0F1B2D] hover:bg-slate-50"
          >
            {successInfo ? 'View Dashboard' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
}
