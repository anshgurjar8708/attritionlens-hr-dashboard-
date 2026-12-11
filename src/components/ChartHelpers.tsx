import { RotateCcw } from 'lucide-react';
import type { ReactNode } from 'react';

export const CHART_COLORS = {
  navy: '#0F1B2D',
  slateBlue: '#1E3A5F',
  royal: '#1D4ED8',
  crimson: '#BE123C',
  amber: '#B45309',
  teal: '#0F766E',
  muted: '#64748B',
  mutedLight: '#94A3B8',
  grid: '#E8ECF1',
  reference: '#475569',
};

interface PanelProps {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function Panel({ title, subtitle, action, footer, children, className = '' }: PanelProps) {
  return (
    <div className={`flex flex-col rounded-lg border border-[#E2E6EC] bg-white p-5 sm:p-6 ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-display text-base font-semibold tracking-tight text-[#0F1B2D]">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-1 text-xs leading-relaxed text-slate-500">{subtitle}</p>
          )}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      <div className="mt-5 flex-1">{children}</div>
      {footer && (
        <div className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
          {footer}
        </div>
      )}
    </div>
  );
}

interface TooltipRow {
  label: string;
  value: string;
  tone?: 'default' | 'crimson' | 'navy' | 'teal' | 'muted';
}

export function ChartTooltipBox({
  title,
  subtitle,
  rows,
}: {
  title: string;
  subtitle?: string;
  rows: TooltipRow[];
}) {
  const toneClass = (tone?: TooltipRow['tone']) => {
    switch (tone) {
      case 'crimson':
        return 'text-[#BE123C] font-semibold';
      case 'teal':
        return 'text-[#0F766E] font-semibold';
      case 'navy':
        return 'text-[#0F1B2D] font-semibold';
      case 'muted':
        return 'text-slate-500';
      default:
        return 'text-[#0F1B2D] font-medium';
    }
  };

  return (
    <div className="min-w-[190px] rounded-md border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-xs shadow-md">
      <p className="font-display font-semibold text-[#0F1B2D]">{title}</p>
      {subtitle && <p className="mt-0.5 text-[11px] text-slate-500">{subtitle}</p>}
      <dl className="mt-2 space-y-1 border-t border-slate-100 pt-2">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center justify-between gap-4">
            <dt className="text-slate-500">{row.label}</dt>
            <dd className={`font-mono tabular-nums text-right ${toneClass(row.tone)}`}>
              {row.value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function PageHeader({
  title,
  description,
  meta,
}: {
  title: string;
  description: string;
  meta?: string;
}) {
  return (
    <div className="mb-6">
      <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F1B2D] sm:text-[26px]">
        {title}
      </h1>
      <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-600">{description}</p>
      {meta && <p className="mt-1.5 text-xs text-slate-500 tabular-nums">{meta}</p>}
    </div>
  );
}

export function EmptyCohortState({
  title = 'No employee records match these filters',
  description = 'Try clearing one or more active filters to restore charts, KPIs, and dynamic storytelling insights.',
  onReset,
}: {
  title?: string;
  description?: string;
  onReset: () => void;
}) {
  return (
    <div className="rounded-lg border border-[#E2E6EC] bg-white px-6 py-14 text-center">
      <h2 className="font-display text-lg font-semibold text-[#0F1B2D]">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">{description}</p>
      <button
        type="button"
        onClick={onReset}
        className="mt-5 inline-flex h-10 items-center gap-2 rounded-md bg-[#0F1B2D] px-4 text-xs font-medium text-white transition-colors hover:bg-[#1E2E47]"
      >
        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Reset Filters</span>
      </button>
    </div>
  );
}

export function LoadingSkeleton() {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Loading HR analytics dataset">
      <div className="space-y-2">
        <div className="h-7 w-72 rounded bg-slate-200" />
        <div className="h-4 w-full max-w-xl rounded bg-slate-200" />
      </div>
      <div className="grid grid-cols-1 divide-y divide-slate-100 rounded-lg border border-[#E2E6EC] bg-white sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-y-0">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="p-5 space-y-2.5">
            <div className="h-3.5 w-28 rounded bg-slate-200" />
            <div className="h-8 w-24 rounded bg-slate-200" />
            <div className="h-3 w-36 rounded bg-slate-100" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="h-80 rounded-lg border border-[#E2E6EC] bg-white p-6 lg:col-span-8" />
        <div className="h-80 rounded-lg border border-[#E2E6EC] bg-white p-6 lg:col-span-4" />
      </div>
    </div>
  );
}
