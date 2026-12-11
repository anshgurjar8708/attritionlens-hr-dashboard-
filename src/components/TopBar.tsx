import { ChevronDown, Download, FileSpreadsheet, FileText, Menu, Table2, Upload } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { NavSection } from '../types/hr';
import { NAV_ITEMS } from './Sidebar';

interface TopBarProps {
  activeSection: NavSection;
  onOpenMobileNav: () => void;
  onOpenUpload: () => void;
  onExportPdf: () => void;
  onExportCsv: () => void;
  onExportSummary: () => void;
  exportDisabled: boolean;
  csvRowCount: number;
}

export function TopBar({
  activeSection,
  onOpenMobileNav,
  onOpenUpload,
  onExportPdf,
  onExportCsv,
  onExportSummary,
  exportDisabled,
  csvRowCount,
}: TopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const currentItem = NAV_ITEMS.find((item) => item.id === activeSection) ?? NAV_ITEMS[0];

  useEffect(() => {
    if (!menuOpen) return;
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-2 border-b border-[#E2E6EC] bg-white px-3 sm:gap-4 sm:px-6 lg:px-8">
      {/* Left: Breadcrumb */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileNav}
          aria-label="Open navigation menu"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-[#E2E6EC] text-slate-700 hover:bg-slate-50 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex min-w-0 items-center gap-2 text-sm">
          <span className="hidden text-slate-500 sm:inline whitespace-nowrap shrink-0">
            AttritionLens
          </span>
          <span className="hidden text-slate-300 sm:inline" aria-hidden="true">
            /
          </span>
          <span className="truncate font-display font-semibold text-[#0F1B2D]">
            {currentItem.breadcrumb}
          </span>
        </div>
      </div>

      {/* Right: 2 concise single-line primary utility actions */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onOpenUpload}
          className="inline-flex h-9 items-center gap-1.5 sm:gap-2 rounded-md border border-[#CBD5E1] bg-white px-2.5 sm:px-3.5 text-xs font-medium text-[#0F1B2D] transition-colors duration-150 hover:bg-slate-50 whitespace-nowrap shrink-0"
        >
          <Upload className="h-3.5 w-3.5 text-slate-600 shrink-0" aria-hidden="true" />
          <span>Upload Data</span>
        </button>

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            disabled={exportDisabled}
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            className="inline-flex h-9 items-center gap-1.5 sm:gap-2 rounded-md bg-[#0F1B2D] px-2.5 sm:px-3.5 text-xs font-medium text-white transition-colors duration-150 hover:bg-[#1E2E47] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Export</span>
            <ChevronDown className="h-3.5 w-3.5 text-slate-300 shrink-0" aria-hidden="true" />
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-1.5 w-64 rounded-lg border border-[#E2E6EC] bg-white py-1.5 shadow-lg"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onExportPdf();
                }}
                className="flex w-full items-start gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-slate-50"
              >
                <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[#BE123C]" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#0F1B2D]">Storytelling Report (PDF)</p>
                  <p className="text-[11px] text-slate-500">Context, Insight, Action &amp; tables</p>
                </div>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onExportSummary();
                }}
                className="flex w-full items-start gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-slate-50"
              >
                <FileSpreadsheet className="mt-0.5 h-4 w-4 shrink-0 text-[#1D4ED8]" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#0F1B2D]">KPI &amp; Insights Summary (TXT)</p>
                  <p className="text-[11px] text-slate-500">Executive plain-text briefing</p>
                </div>
              </button>
              <div className="my-1 border-t border-slate-100" />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onExportCsv();
                }}
                className="flex w-full items-start gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-slate-50"
              >
                <Table2 className="mt-0.5 h-4 w-4 shrink-0 text-slate-600" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#0F1B2D]">Filtered Data (CSV)</p>
                  <p className="font-mono text-[11px] tabular-nums text-slate-500">
                    {csvRowCount.toLocaleString('en-IN')} matching records
                  </p>
                </div>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
