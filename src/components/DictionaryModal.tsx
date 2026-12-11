import { X } from 'lucide-react';
import { useState } from 'react';
import { ParsedDataset } from '../types/hr';
import { ETHICAL_RULES } from '../utils/dataParser';

interface DictionaryModalProps {
  open: boolean;
  onClose: () => void;
  dataset: ParsedDataset | null;
}

type TabId = 'dictionary' | 'notes' | 'ethics';

export function DictionaryModal({ open, onClose, dataset }: DictionaryModalProps) {
  const [tab, setTab] = useState<TabId>('dictionary');

  if (!open || !dataset) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1B2D]/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dict-modal-title"
    >
      <div className="flex max-h-[85vh] w-full max-w-4xl flex-col rounded-lg border border-[#E2E6EC] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E2E6EC] px-6 py-4">
          <div>
            <h2 id="dict-modal-title" className="font-display text-base font-semibold text-[#0F1B2D]">
              Data Dictionary, Methodology &amp; Ethics
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {dataset.sourceName} · {dataset.quality.validRows.toLocaleString('en-IN')} valid rows · Sheet: {dataset.quality.sheetUsed}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reference dialog"
            className="flex h-9 w-9 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-[#0F1B2D]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Interactive segmented tab strip */}
        <div className="border-b border-[#E2E6EC] px-6 py-2.5 bg-[#F8FAFC]">
          <div className="inline-flex items-center gap-1 rounded-md bg-slate-200/70 p-1">
            {(
              [
                { id: 'dictionary', label: `Data Dictionary (${dataset.dictionary.length})` },
                { id: 'notes', label: 'Notes & Quality' },
                { id: 'ethics', label: 'Ethical Guardrails' },
              ] as { id: TabId; label: string }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  tab === item.id
                    ? 'bg-white text-[#0F1B2D] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F1B2D]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {tab === 'dictionary' && (
            <div>
              <p className="mb-3 text-xs text-slate-500">
                {dataset.hasUploadedDictionary
                  ? 'Displayed directly from the Data_Dictionary sheet inside your uploaded workbook.'
                  : 'Standard 21-column schema reference for the HR Attrition synthetic classroom dataset.'}
              </p>
              <div className="overflow-x-auto border-t border-[#E2E6EC]">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E2E6EC] text-slate-500">
                      <th className="py-2.5 pr-4 font-semibold">Variable</th>
                      <th className="py-2.5 pr-4 font-semibold">Type</th>
                      <th className="py-2.5 pr-4 font-semibold">Values / Unit</th>
                      <th className="py-2.5 font-semibold">Description</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {dataset.dictionary.map((row) => (
                      <tr key={row.variable} className="align-top hover:bg-slate-50/70">
                        <td className="py-2.5 pr-4 font-mono font-medium text-[#0F1B2D] whitespace-nowrap">
                          {row.variable}
                        </td>
                        <td className="py-2.5 pr-4 text-slate-600 whitespace-nowrap">{row.type}</td>
                        <td className="py-2.5 pr-4 text-slate-600 whitespace-nowrap">{row.valuesOrUnit}</td>
                        <td className="py-2.5 text-slate-600 leading-relaxed">{row.description}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'notes' && (
            <div className="space-y-6 text-sm text-slate-700">
              <div>
                <h3 className="font-display text-sm font-semibold text-[#0F1B2D]">
                  Core Attrition Formulas
                </h3>
                <dl className="mt-3 divide-y divide-slate-100 border-t border-[#E2E6EC] text-xs">
                  <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-3">
                    <dt className="font-semibold text-[#0F1B2D]">Overall Attrition Rate</dt>
                    <dd className="font-mono text-slate-600 sm:col-span-2">
                      (Employees with Attrition = Yes ÷ Total Employees in selected cohort) × 100
                    </dd>
                  </div>
                  <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-3">
                    <dt className="font-semibold text-[#0F1B2D]">Voluntary Share of Exits</dt>
                    <dd className="font-mono text-slate-600 sm:col-span-2">
                      (Voluntary Exits ÷ Total Selected Exits) × 100
                    </dd>
                  </div>
                  <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-3">
                    <dt className="font-semibold text-[#0F1B2D]">High-Performer Exit Rate</dt>
                    <dd className="font-mono text-slate-600 sm:col-span-2">
                      (Rating 4–5 Employees Who Left ÷ Total Rating 4–5 Employees) × 100
                    </dd>
                  </div>
                </dl>
              </div>

              <div>
                <h3 className="font-display text-sm font-semibold text-[#0F1B2D]">
                  Active File Validation Check
                </h3>
                <div className="mt-3 grid grid-cols-2 gap-4 border-t border-[#E2E6EC] pt-3 text-xs sm:grid-cols-4">
                  <div>
                    <p className="text-slate-500">Valid rows</p>
                    <p className="mt-0.5 font-mono text-base font-semibold tabular-nums text-[#0F1B2D]">
                      {dataset.quality.validRows.toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Skipped rows</p>
                    <p className="mt-0.5 font-mono text-base font-semibold tabular-nums text-[#0F1B2D]">
                      {dataset.quality.skippedRows.toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Blank numeric cells</p>
                    <p className="mt-0.5 font-mono text-base font-semibold tabular-nums text-[#0F1B2D]">
                      {dataset.quality.missingNumericCells.toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Exits missing date</p>
                    <p className="mt-0.5 font-mono text-base font-semibold tabular-nums text-[#0F1B2D]">
                      {dataset.quality.missingExitDatesOnExits.toLocaleString('en-IN')}
                    </p>
                  </div>
                </div>
                {dataset.quality.warnings.length > 0 && (
                  <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-[#B45309]">
                    {dataset.quality.warnings.map((w) => (
                      <li key={w}>{w}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <h3 className="font-display text-sm font-semibold text-[#0F1B2D]">
                  {dataset.hasUploadedNotes ? 'Workbook Notes Sheet' : 'Dataset Notes'}
                </h3>
                <ul className="mt-2.5 space-y-2 border-t border-[#E2E6EC] pt-3 text-xs leading-relaxed text-slate-600">
                  {dataset.notes.map((note, idx) => (
                    <li key={idx}>{note}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {tab === 'ethics' && (
            <div className="space-y-4">
              <p className="text-xs leading-relaxed text-slate-600">
                AttritionLens applies the following analytical and ethical standards across every chart, table, dynamic narrative, and exported briefing.
              </p>
              <ol className="divide-y divide-slate-100 border-t border-[#E2E6EC] text-xs leading-relaxed text-slate-700">
                {ETHICAL_RULES.map((rule, idx) => (
                  <li key={rule} className="flex gap-3.5 py-3">
                    <span className="font-mono font-semibold tabular-nums text-[#1D4ED8]">
                      0{idx + 1}.
                    </span>
                    <span>{rule}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>

        <div className="flex justify-end border-t border-[#E2E6EC] bg-[#F8FAFC] px-6 py-3 rounded-b-lg">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 items-center rounded-md bg-[#0F1B2D] px-4 text-xs font-medium text-white hover:bg-[#1E2E47]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
