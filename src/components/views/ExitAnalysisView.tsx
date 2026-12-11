import { useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AnalyticsSummary, ReasonMetric } from '../../types/hr';
import { formatDec, formatInt, formatPct } from '../../utils/analytics';
import { CHART_COLORS, ChartTooltipBox, EmptyCohortState, PageHeader, Panel } from '../ChartHelpers';

interface ExitAnalysisViewProps {
  summary: AnalyticsSummary;
  onResetFilters: () => void;
}

type ReasonScope = 'all' | 'voluntary' | 'involuntary' | 'hp';

export function ExitAnalysisView({ summary, onResetFilters }: ExitAnalysisViewProps) {
  const [reasonScope, setReasonScope] = useState<ReasonScope>('voluntary');
  const [timelineMode, setTimelineMode] = useState<'monthly' | 'cumulative'>('monthly');

  if (summary.totalHeadcount === 0) {
    return <EmptyCohortState onReset={onResetFilters} />;
  }

  if (summary.totalExits === 0) {
    return (
      <EmptyCohortState
        title="No employee exits in this selection"
        description={`All ${formatInt(summary.totalHeadcount)} matching employees remain active under the active filters. Reset filters or choose All exit types to analyze departures.`}
        onReset={onResetFilters}
      />
    );
  }

  const effectiveReasonScope: ReasonScope = (() => {
    if (reasonScope === 'voluntary' && summary.voluntaryExits === 0) {
      return summary.involuntaryExits > 0 ? 'involuntary' : 'all';
    }
    if (reasonScope === 'involuntary' && summary.involuntaryExits === 0) {
      return summary.voluntaryExits > 0 ? 'voluntary' : 'all';
    }
    if (reasonScope === 'hp' && summary.highPerformerExits === 0) {
      return summary.voluntaryExits > 0 ? 'voluntary' : 'all';
    }
    return reasonScope;
  })();

  const activeReasons: ReasonMetric[] = (() => {
    switch (effectiveReasonScope) {
      case 'voluntary':
        return summary.reasonsVoluntary;
      case 'involuntary':
        return summary.reasonsInvoluntary;
      case 'hp':
        return summary.reasonsHighPerformer;
      default:
        return summary.reasonsAll;
    }
  })();

  const maxReasonCount = Math.max(2, ...activeReasons.map((r) => r.count));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Exit Analysis"
        description="Separates voluntary resignations from involuntary separations, ranks recorded exit reasons, and maps departure timing and cross-department patterns."
        meta={`${formatInt(summary.totalExits)} recorded exits · ${summary.dateRangeLabel}`}
      />

      {/* Side-by-side Voluntary vs Involuntary Comparison Strip */}
      <section className="grid grid-cols-1 divide-y divide-[#E8ECF1] rounded-lg border border-[#E2E6EC] bg-white md:grid-cols-2 md:divide-x md:divide-y-0">
        {summary.exitTypeBreakdown.map((item) => (
          <div key={item.type} className="p-5 sm:p-6">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="font-display text-base font-semibold text-[#0F1B2D]">
                {item.type} Exits
              </h2>
              <span
                className={`font-mono text-xs font-medium tabular-nums ${
                  item.type === 'Voluntary' ? 'text-[#BE123C]' : 'text-[#1E3A5F]'
                }`}
              >
                {formatPct(item.shareOfExits)} of selected exits
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              {item.type === 'Voluntary'
                ? 'Employee-initiated resignations reflecting pull/push retention factors.'
                : 'Employer-initiated separations (performance or restructuring).'}
            </p>
            <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 text-xs sm:grid-cols-4 tabular-nums">
              <div>
                <dt className="text-slate-500">Count</dt>
                <dd className="mt-0.5 font-mono text-lg font-semibold text-[#0F1B2D]">
                  {formatInt(item.count)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">% of staff</dt>
                <dd className="mt-0.5 font-mono text-lg font-semibold text-[#0F1B2D]">
                  {formatPct(item.rateOfHeadcount)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Avg. tenure</dt>
                <dd className="mt-0.5 font-mono text-lg font-semibold text-[#0F1B2D]">
                  {item.avgTenure !== null ? `${formatDec(item.avgTenure, 2)}y` : '—'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">High perf.</dt>
                <dd className="mt-0.5 font-mono text-lg font-semibold text-[#0F1B2D]">
                  {formatInt(item.highPerformerCount)}{' '}
                  <span className="font-sans text-[11px] font-normal text-slate-500">
                    ({formatPct(item.highPerformerShare, 0)})
                  </span>
                </dd>
              </div>
            </dl>
          </div>
        ))}
      </section>

      {/* Exit Reasons + Monthly / Cumulative Timeline */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        <Panel
          title="Recorded Exit Reasons"
          subtitle="Ranked by exit count. Ties share identical bar lengths and are noted verbatim in the story desk."
          className="lg:col-span-6"
          footer="Based on primary Exit_Reason logged during offboarding."
        >
          <div className="mb-4 flex flex-wrap gap-1 rounded-md bg-slate-100 p-1">
            {(
              [
                { id: 'voluntary', label: `Voluntary (${summary.voluntaryExits})`, count: summary.voluntaryExits },
                { id: 'all', label: `All Exits (${summary.totalExits})`, count: summary.totalExits },
                { id: 'involuntary', label: `Involuntary (${summary.involuntaryExits})`, count: summary.involuntaryExits },
                { id: 'hp', label: `High Perf. (${summary.highPerformerExits})`, count: summary.highPerformerExits },
              ] as { id: ReasonScope; label: string; count: number }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                disabled={opt.count === 0}
                onClick={() => setReasonScope(opt.id)}
                className={`rounded px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap tabular-nums disabled:cursor-not-allowed disabled:opacity-45 ${
                  effectiveReasonScope === opt.id
                    ? 'bg-white text-[#0F1B2D] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F1B2D]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {activeReasons.length === 0 ? (
            <div className="flex h-[240px] items-center justify-center text-xs text-slate-500">
              No exit reasons recorded for this exit subgroup.
            </div>
          ) : (
            <div className="h-[270px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={activeReasons} layout="vertical" margin={{ top: 4, right: 76, left: 4, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={CHART_COLORS.grid} />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    domain={[0, Math.ceil((maxReasonCount + 5) / 5) * 5]}
                    tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono, monospace' }}
                    axisLine={{ stroke: '#CBD5E1' }}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="reason"
                    width={132}
                    tickFormatter={(v: string) => (v.length > 22 ? `${v.slice(0, 21)}…` : v)}
                    tick={{ fontSize: 11, fill: '#0F1B2D' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: '#F1F5F9' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const r = payload[0].payload as ReasonMetric;
                      return (
                        <ChartTooltipBox
                          title={r.reason}
                          rows={[
                            { label: 'Exit count', value: formatInt(r.count), tone: 'navy' },
                            { label: 'Share of view', value: formatPct(r.share), tone: 'crimson' },
                            { label: 'High performers', value: formatInt(r.highPerformerCount) },
                            { label: 'Avg. tenure', value: r.avgTenure !== null ? `${formatDec(r.avgTenure, 2)} yrs` : '—' },
                          ]}
                        />
                      );
                    }}
                  />
                  <Bar
                    dataKey="count"
                    barSize={22}
                    radius={[0, 3, 3, 0]}
                    fill={effectiveReasonScope === 'involuntary' ? CHART_COLORS.slateBlue : CHART_COLORS.crimson}
                  >
                    <LabelList
                      dataKey="count"
                      content={(props) => {
                        const idx = typeof props.index === 'number' ? props.index : -1;
                        const row = activeReasons[idx];
                        if (!row) return null;
                        const lx = Number(props.x ?? 0) + Number(props.width ?? 0) + 6;
                        const ly = Number(props.y ?? 0) + Number(props.height ?? 0) / 2 + 3.5;
                        return (
                          <text
                            x={lx}
                            y={ly}
                            textAnchor="start"
                            fill="#0F1B2D"
                            fontSize={10.5}
                            fontWeight={600}
                            fontFamily="IBM Plex Mono, monospace"
                          >
                            {`${row.count} (${row.share.toFixed(1)}%)`}
                          </text>
                        );
                      }}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Panel>

        <Panel
          title="Exit Timeline & Cumulative Departures"
          subtitle="Monthly stacked voluntary vs. involuntary exits or cumulative exit count across the period."
          className="lg:col-span-6"
          action={
            <div className="inline-flex rounded-md bg-slate-100 p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setTimelineMode('monthly')}
                className={`rounded px-2.5 py-1 font-medium transition-colors whitespace-nowrap ${
                  timelineMode === 'monthly' ? 'bg-white text-[#0F1B2D] shadow-xs' : 'text-slate-600 hover:text-[#0F1B2D]'
                }`}
              >
                Monthly Split
              </button>
              <button
                type="button"
                onClick={() => setTimelineMode('cumulative')}
                className={`rounded px-2.5 py-1 font-medium transition-colors whitespace-nowrap ${
                  timelineMode === 'cumulative' ? 'bg-white text-[#0F1B2D] shadow-xs' : 'text-slate-600 hover:text-[#0F1B2D]'
                }`}
              >
                Cumulative
              </button>
            </div>
          }
          footer={
            summary.missingExitDateCount > 0
              ? `Note: ${summary.missingExitDateCount} exit record${summary.missingExitDateCount === 1 ? ' is' : 's are'} excluded here due to missing or unparseable Exit_Date.`
              : 'All selected exit records contain valid departure dates.'
          }
        >
          {summary.monthlyExits.length === 0 ? (
            <div className="flex h-[270px] items-center justify-center text-xs text-slate-500">
              No valid Exit_Date values available in this slice.
            </div>
          ) : (
            <div className="h-[314px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                {timelineMode === 'monthly' ? (
                  <BarChart data={summary.monthlyExits} margin={{ top: 14, right: 12, left: -14, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={CHART_COLORS.grid} />
                    <XAxis
                      dataKey="shortLabel"
                      tick={{ fontSize: 10.5, fill: '#64748B', fontFamily: 'IBM Plex Mono, monospace' }}
                      axisLine={{ stroke: '#CBD5E1' }}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono, monospace' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: '#F1F5F9' }}
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const m = payload[0].payload as (typeof summary.monthlyExits)[number];
                        return (
                          <ChartTooltipBox
                            title={m.label}
                            rows={[
                              { label: 'Voluntary', value: formatInt(m.voluntary), tone: 'crimson' },
                              { label: 'Involuntary', value: formatInt(m.involuntary) },
                              { label: 'Total month', value: formatInt(m.total), tone: 'navy' },
                              { label: 'Cumulative', value: formatInt(m.cumulative), tone: 'muted' },
                            ]}
                          />
                        );
                      }}
                    />
                    <Bar dataKey="voluntary" stackId="m" name="Voluntary" fill={CHART_COLORS.crimson} maxBarSize={28} />
                    <Bar
                      dataKey="involuntary"
                      stackId="m"
                      name="Involuntary"
                      fill={CHART_COLORS.slateBlue}
                      maxBarSize={28}
                      radius={[2, 2, 0, 0]}
                    />
                  </BarChart>
                ) : (
                  <AreaChart data={summary.monthlyExits} margin={{ top: 14, right: 12, left: -8, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={CHART_COLORS.grid} />
                    <XAxis
                      dataKey="shortLabel"
                      tick={{ fontSize: 10.5, fill: '#64748B', fontFamily: 'IBM Plex Mono, monospace' }}
                      axisLine={{ stroke: '#CBD5E1' }}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono, monospace' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const m = payload[0].payload as (typeof summary.monthlyExits)[number];
                        return (
                          <ChartTooltipBox
                            title={`Through ${m.label}`}
                            rows={[
                              { label: 'Cumulative exits', value: formatInt(m.cumulative), tone: 'navy' },
                              { label: 'Added this month', value: `+${formatInt(m.total)}` },
                            ]}
                          />
                        );
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="cumulative"
                      stroke={CHART_COLORS.navy}
                      strokeWidth={2.25}
                      fill="#1E3A5F"
                      fillOpacity={0.1}
                    />
                  </AreaChart>
                )}
              </ResponsiveContainer>
            </div>
          )}
        </Panel>
      </div>

      {/* Department x Exit Reason Matrix */}
      <Panel
        title="Exit Reasons by Department"
        subtitle="Aggregate departure count matrix showing which recorded reasons cluster inside each function."
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E6EC] text-slate-500">
                <th className="py-2.5 pr-3 font-semibold">Department</th>
                {summary.deptReasonMatrix.reasons.map((reason) => (
                  <th key={reason} className="py-2.5 px-2 text-right font-semibold whitespace-nowrap">
                    {reason === 'Performance / restructuring' ? 'Perf. / Restr.' : reason}
                  </th>
                ))}
                <th className="py-2.5 pl-3 text-right font-semibold text-[#0F1B2D]">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {summary.deptReasonMatrix.rows.map((row) => {
                const maxVal = Math.max(0, ...summary.deptReasonMatrix.reasons.map((r) => row.counts[r] ?? 0));
                return (
                  <tr key={row.department} className="hover:bg-slate-50/70">
                    <td className="py-2.5 pr-3 font-medium text-[#0F1B2D] whitespace-nowrap">
                      {row.department}
                    </td>
                    {summary.deptReasonMatrix.reasons.map((reason) => {
                      const val = row.counts[reason] ?? 0;
                      const isPeak = maxVal > 0 && val === maxVal;
                      return (
                        <td
                          key={reason}
                          className={`py-2.5 px-2 text-right font-mono ${
                            val === 0
                              ? 'text-slate-300'
                              : isPeak
                                ? 'font-semibold text-[#BE123C]'
                                : 'text-slate-700'
                          }`}
                        >
                          {val}
                        </td>
                      );
                    })}
                    <td className="py-2.5 pl-3 text-right font-mono font-semibold text-[#0F1B2D]">
                      {row.totalExits}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>

      {/* Tenure Band x Exit Reason Matrix */}
      <Panel
        title="Exit Reasons by Tenure Band"
        subtitle="Compares primary exit reasons cited by early-tenure departures versus longer-tenured employees."
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E6EC] text-slate-500">
                <th className="py-2.5 pr-3 font-semibold">Tenure Band</th>
                {summary.tenureReasonMatrix.reasons.map((reason) => (
                  <th key={reason} className="py-2.5 px-2 text-right font-semibold whitespace-nowrap">
                    {reason === 'Performance / restructuring' ? 'Perf. / Restr.' : reason}
                  </th>
                ))}
                <th className="py-2.5 pl-3 text-right font-semibold text-[#0F1B2D]">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {summary.tenureReasonMatrix.rows.map((row) => {
                const maxVal = Math.max(0, ...summary.tenureReasonMatrix.reasons.map((r) => row.counts[r] ?? 0));
                return (
                  <tr key={row.bracket} className="hover:bg-slate-50/70">
                    <td className="py-2.5 pr-3 font-medium text-[#0F1B2D] whitespace-nowrap">
                      {row.bracket}
                    </td>
                    {summary.tenureReasonMatrix.reasons.map((reason) => {
                      const val = row.counts[reason] ?? 0;
                      const isPeak = maxVal > 0 && val === maxVal;
                      return (
                        <td
                          key={reason}
                          className={`py-2.5 px-2 text-right font-mono ${
                            val === 0
                              ? 'text-slate-300'
                              : isPeak
                                ? 'font-semibold text-[#BE123C]'
                                : 'text-slate-700'
                          }`}
                        >
                          {val}
                        </td>
                      );
                    })}
                    <td className="py-2.5 pl-3 text-right font-mono font-semibold text-[#0F1B2D]">
                      {row.totalExits}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
