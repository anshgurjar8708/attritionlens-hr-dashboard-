import {
  BarChart3,
  BookOpen,
  Building2,
  FileSpreadsheet,
  FileText,
  HeartHandshake,
  LayoutDashboard,
  LogOut,
  TrendingDown,
  X,
} from 'lucide-react';
import type { ComponentType } from 'react';
import { NavSection } from '../types/hr';

export interface NavItemConfig {
  id: NavSection;
  label: string;
  shortLabel: string;
  breadcrumb: string;
  icon: ComponentType<{ className?: string }>;
}

export const NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'executive',
    label: 'Executive Dashboard',
    shortLabel: 'Executive',
    breadcrumb: 'Executive Dashboard',
    icon: LayoutDashboard,
  },
  {
    id: 'attrition',
    label: 'Attrition Analysis',
    shortLabel: 'Attrition',
    breadcrumb: 'Attrition Analysis',
    icon: TrendingDown,
  },
  {
    id: 'departments',
    label: 'Department Analysis',
    shortLabel: 'Departments',
    breadcrumb: 'Department Analysis',
    icon: Building2,
  },
  {
    id: 'experience',
    label: 'Employee Experience',
    shortLabel: 'Experience',
    breadcrumb: 'Employee Experience',
    icon: HeartHandshake,
  },
  {
    id: 'exits',
    label: 'Exit Analysis',
    shortLabel: 'Exits',
    breadcrumb: 'Exit Analysis',
    icon: LogOut,
  },
  {
    id: 'story',
    label: 'Business Insights & Recommendations',
    shortLabel: 'Story Desk',
    breadcrumb: 'Business Insights and Recommendations',
    icon: FileText,
  },
];

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  onOpenUpload: () => void;
  onOpenDictionary: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  recordCount: number;
  isDefaultDataset: boolean;
}

export function Sidebar({
  activeSection,
  onSelectSection,
  onOpenUpload,
  onOpenDictionary,
  mobileOpen,
  onCloseMobile,
  recordCount,
  isDefaultDataset,
}: SidebarProps) {
  const handleSelect = (id: NavSection) => {
    onSelectSection(id);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex h-full flex-col bg-[#0F1B2D] text-slate-200">
      {/* Brand header */}
      <div className="flex h-14 items-center justify-between border-b border-white/10 px-5">
        <button
          type="button"
          onClick={() => handleSelect('executive')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:rounded"
        >
          <BarChart3 className="h-5 w-5 text-blue-300 shrink-0" aria-hidden="true" />
          <span className="font-display text-base font-bold tracking-tight text-white">
            AttritionLens
          </span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="flex h-9 w-9 items-center justify-center rounded-md text-slate-300 hover:bg-white/10 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Subtitle block inside rail */}
      <div className="border-b border-white/10 px-5 py-3.5">
        <p className="text-xs font-medium text-slate-200">HR Attrition Story Desk</p>
        <p className="mt-0.5 text-xs text-slate-400">
          Context · Insight · Action
        </p>
      </div>

      {/* Primary Navigation */}
      <nav aria-label="Main sections" className="flex-1 overflow-y-auto px-3 py-4">
        <p className="px-2.5 pb-2 text-xs font-medium text-slate-400">Workspace</p>
        <ul className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex w-full items-center gap-3 rounded-md px-2.5 py-2.5 text-left text-sm transition-colors duration-150 ${
                    isActive
                      ? 'bg-white/12 font-semibold text-white'
                      : 'font-normal text-slate-300 hover:bg-white/6 hover:text-white'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${isActive ? 'text-blue-300' : 'text-slate-400'}`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{item.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Utility links & academic metadata */}
      <div className="border-t border-white/10 px-3 py-3.5 space-y-1">
        <button
          type="button"
          onClick={() => {
            onCloseMobile();
            onOpenUpload();
          }}
          className="flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left text-sm text-slate-300 transition-colors duration-150 hover:bg-white/6 hover:text-white"
        >
          <FileSpreadsheet className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          <span className="truncate">Upload Excel or CSV</span>
        </button>
        <button
          type="button"
          onClick={() => {
            onCloseMobile();
            onOpenDictionary();
          }}
          className="flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left text-sm text-slate-300 transition-colors duration-150 hover:bg-white/6 hover:text-white"
        >
          <BookOpen className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          <span className="truncate">Data Dictionary &amp; Ethics</span>
        </button>

        <div className="mt-3 border-t border-white/10 px-2.5 pt-3 text-xs text-slate-400 space-y-0.5">
          <p className="text-slate-300 font-medium">Bennett University</p>
          <p>MBBA3070L End-Term Project</p>
          <p className="font-mono tabular-nums text-[11px] text-slate-400 pt-0.5">
            {recordCount.toLocaleString('en-IN')} rows · {isDefaultDataset ? 'Built-in' : 'Uploaded'}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop rail */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col">
        {navContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <button
            type="button"
            aria-label="Dismiss navigation overlay"
            onClick={onCloseMobile}
            className="fixed inset-0 bg-[#0F1B2D]/50 transition-opacity"
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col shadow-xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
