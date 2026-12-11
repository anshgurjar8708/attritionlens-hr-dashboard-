import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AnalyticsSummary, FilterState } from '../../types/hr';
import { formatDec, formatInt, formatPct, formatSignedPp } from '../../utils/analytics';
import { CHART_COLORS, ChartTooltipBox, EmptyCohortState, PageHeader, Panel } from '../ChartHelpers';

interface AttritionAnalysisViewProps {
  summary: AnalyticsSummary;
  filters: FilterState;
  onResetFilters: () => void;
}

export function AttritionAnalysisView({
  summary,
  filters,
  onResetFilters,
}: AttritionAnalysisViewProps) {
  const [levelMode, setLevelMode] = useState<'rate' | 'split'>('rate');

  if (summary.totalHeadcount === 0) {
    return <EmptyCohortState onReset={onResetFilters} />;
  }

  const maxLocRate = Math.max(10, ...summary.byLocation.map((l) => l.attritionRate));
  const hpDeptData = [...summary.byDepartment]
    .sort((a, b) => b.highPerformerRate - a.highPerformerRate)
    .map((d) => ({
      label: d.label,
      hpRate: Number(d.highPerformerRate.toFixed(1)),
      hpExits: d.highPerformerExits,
      hpTotal: d.highPerformerTotal,
    }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attrition Analysis"
        description="Aggregate breakdown of departures across job levels, office hubs, work modes, high-performing cohorts, and fiscal quarters."
        meta={`Cohort: ${formatInt(summary.totalHeadcount)} employees · ${formatInt(summary.totalExits)} ${
          filters.attritionType === 'All' ? 'total' : filters.attritionType.toLowerCase()
        } exits (${formatPct(summary.attritionRate)}) · Age and gender are excluded from risk comparisons`}
      />

      {/* Job Level + Location */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        <Panel
          title="Attrition by Job Level"
          subtitle="Ordered from entry band (L1) through senior leadership (L4)."
          className="lg:col-span-6"
          action={
            <div className="inline-flex rounded-md bg-slate-100 p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setLevelMode('rate')}
                className={`rounded px-2.5 py-1 font-medium transition-colors whitespace-nowrap ${
                  levelMode === 'rate' ? 'bg-white text-[#0F1B2D] shadow-xs' : 'text-slate-600 hover:text-[#0F1B2D]'
                }`}
              >
                Rate (%)
              </button>
              <button
                type="button"
                onClick={() => setLevelMode('split')}
                className={`rounded px-2.5 py-1 font-medium transition-colors whitespace-nowrap ${
                  levelMode === 'split' ? 'bg-white text-[#0F1B2D] shadow-xs' : 'text-slate-600 hover:text-[#0F1B2D]'
                }`}
              >
                Exit Count
              </button>
            </div>
          }
          footer="Dashed horizontal line marks the active cohort baseline."
        >
          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              {levelMode === 'rate' ? (
                <BarChart data={summary.byJobLevel} margin={{ top: 20, right: 12, left: -10, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={CHART_COLORS.grid} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: '#0F1B2D' }}
                    axisLine={{ stroke: '#CBD5E1' }}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={(v) => `${v}%`}
                    domain={[0, (m: number) => Math.min(100, Math.ceil((Math.max(m, summary.attritionRate) + 10) / 10) * 10)]}
                    tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono, monospace' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: '#F1F5F9' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const g = payload[0].payload as (typeof summary.byJobLevel)[number];
                      return (
                        <ChartTooltipBox
                          title={g.label}
                          subtitle={`vs. baseline: ${formatSignedPp(g.diffFromOverall)}`}
                          rows={[
                            { label: 'Attrition rate', value: formatPct(g.attritionRate), tone: g.diffFromOverall > 0.05 ? 'crimson' : 'navy' },
                            { label: 'Exits / Headcount', value: `${formatInt(g.exits)} / ${formatInt(g.headcount)}` },
                            { label: 'Voluntary / Invol.', value: `${g.voluntaryExits} / ${g.involuntaryExits}` },
                            { label: 'Avg. CTC', value: g.avgCtc !== null ? `₹${formatDec(g.avgCtc)}L` : '—' },
                            { label: 'Overtime share', value: formatPct(g.overtimeShare) },
                          ]}
                        />
                      );
                    }}
                  />
                  <ReferenceLine y={summary.attritionRate} stroke={CHART_COLORS.reference} strokeDasharray="4 4" />
                  <Bar dataKey="attritionRate" maxBarSize={56} radius={[3, 3, 0, 0]}>
                    {summary.byJobLevel.map((g) => (
                      <Cell
                        key={g.label}
                        fill={g.attritionRate > summary.attritionRate + 0.05 ? CHART_COLORS.crimson : CHART_COLORS.slateBlue}
                      />
                    ))}
                    <LabelList
                      dataKey="attritionRate"
                      position="top"
                      formatter={(v: unknown) => `${Number(v).toFixed(1)}%`}
                      style={{ fontSize: 11, fontWeight: 600, fill: '#0F1B2D', fontFamily: 'IBM Plex Mono, monospace' }}
                    />
                  </Bar>
                </BarChart>
              ) : (
                <BarChart data={summary.byJobLevel} margin={{ top: 20, right: 12, left: -10, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={CHART_COLORS.grid} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#0F1B2D' }} axisLine={{ stroke: '#CBD5E1' }} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono, monospace' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    cursor={{ fill: '#F1F5F9' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const g = payload[0].payload as (typeof summary.byJobLevel)[number];
                      return (
                        <ChartTooltipBox
                          title={g.label}
                          rows={[
                            { label: 'Total exits', value: formatInt(g.exits), tone: 'navy' },
                            { label: 'Voluntary', value: formatInt(g.voluntaryExits), tone: 'crimson' },
                            { label: 'Involuntary', value: formatInt(g.involuntaryExits) },
                            { label: 'Headcount', value: formatInt(g.headcount), tone: 'muted' },
                          ]}
                        />
                      );
                    }}
                  />
                  <Bar dataKey="voluntaryExits" stackId="a" name="Voluntary" fill={CHART_COLORS.crimson} maxBarSize={56} />
                  <Bar dataKey="involuntaryExits" stackId="a" name="Involuntary" fill={CHART_COLORS.slateBlue} maxBarSize={56} radius={[3, 3, 0, 0]} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel
          title="Attrition by Office Location"
          subtitle="Ranked by attrition rate (%) across operating hubs."
          className="lg:col-span-6"
          footer="Compare both rate (%) and raw departure count before allocating local retention budgets."
        >
          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.byLocation} layout="vertical" margin={{ top: 10, right: 64, left: 4, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={CHART_COLORS.grid} />
                <XAxis
                  type="number"
                  domain={[0, Math.min(100, Math.ceil((maxLocRate + 8) / 5) * 5)]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono, monospace' }}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tickLine={false}
                />
                <YAxis type="category" dataKey="label" width={92} tick={{ fontSize: 12, fill: '#0F1B2D', fontWeight: 500 }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: '#F1F5F9' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const g = payload[0].payload as (typeof summary.byLocation)[number];
                    return (
                      <ChartTooltipBox
                        title={g.label}
                        subtitle={`vs. baseline: ${formatSignedPp(g.diffFromOverall)}`}
                        rows={[
                          { label: 'Attrition rate', value: formatPct(g.attritionRate), tone: g.diffFromOverall > 0.05 ? 'crimson' : 'navy' },
                          { label: 'Exits / Headcount', value: `${formatInt(g.exits)} / ${formatInt(g.headcount)}` },
                          { label: 'Voluntary / Invol.', value: `${g.voluntaryExits} / ${g.involuntaryExits}` },
                          { label: 'High-perf. exits', value: formatInt(g.highPerformerExits) },
                          { label: 'Top reason', value: g.topExitReason, tone: 'muted' },
                        ]}
                      />
                    );
                  }}
                />
                <ReferenceLine x={summary.attritionRate} stroke={CHART_COLORS.reference} strokeDasharray="4 4" />
                <Bar dataKey="attritionRate" barSize={26} radius={[0, 3, 3, 0]}>
                  {summary.byLocation.map((g) => (
                    <Cell
                      key={g.label}
                      fill={g.attritionRate > summary.attritionRate + 0.05 ? CHART_COLORS.crimson : CHART_COLORS.slateBlue}
                    />
                  ))}
                  <LabelList
                    dataKey="attritionRate"
                    position="right"
                    formatter={(v: unknown) => `${Number(v).toFixed(1)}%`}
                    style={{ fontSize: 11, fontWeight: 600, fill: '#0F1B2D', fontFamily: 'IBM Plex Mono, monospace' }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      {/* Dedicated High-Performer Departures Section */}
      <Panel
        title="High-Performer Attrition Deep Dive (Performance Rating 4 & 5)"
        subtitle="Tracks whether top-rated talent leaves at rates comparable to, or higher than, the rest of the workforce."
      >
        <div className="grid grid-cols-1 gap-4 border-b border-slate-100 pb-5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-xs text-slate-500">High-performer headcount</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#0F1B2D]">
              {formatInt(summary.highPerformerTotal)}
            </p>
            <p className="text-xs text-slate-500 tabular-nums">
              {formatPct((summary.highPerformerTotal / Math.max(1, summary.totalHeadcount)) * 100)} of workforce
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">High-performer exits</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#BE123C]">
              {formatInt(summary.highPerformerExits)}
            </p>
            <p className="text-xs text-slate-500 tabular-nums">
              {formatPct(summary.highPerformerShareOfExits)} of all selected exits
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">High-performer attrition rate</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#0F1B2D]">
              {summary.highPerformerTotal > 0 ? formatPct(summary.highPerformerRate) : '—'}
            </p>
            <p className="text-xs text-slate-500 tabular-nums">
              {summary.highPerformerTotal > 0
                ? `${formatSignedPp(summary.highPerformerRate - summary.attritionRate)} vs. overall average`
                : 'No rating 4–5 employees'}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Ratings 1–3 attrition rate</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#0F1B2D]">
              {summary.nonHighPerformerTotal > 0 ? formatPct(summary.nonHighPerformerRate) : '—'}
            </p>
            <p className="text-xs text-slate-500 tabular-nums">
              {formatInt(summary.nonHighPerformerExits)} of {formatInt(summary.nonHighPerformerTotal)} employees
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h3 className="text-xs font-semibold text-[#0F1B2D]">
              High-performer attrition rate by department
            </h3>
            <div className="mt-3 h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={hpDeptData} layout="vertical" margin={{ top: 4, right: 58, left: 4, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={CHART_COLORS.grid} />
                  <XAxis
                    type="number"
                    tickFormatter={(v) => `${v}%`}
                    domain={[0, (m: number) => Math.min(100, Math.ceil((Math.max(m, summary.highPerformerRate) + 10) / 10) * 10)]}
                    tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono, monospace' }}
                    axisLine={{ stroke: '#CBD5E1' }}
                    tickLine={false}
                  />
                  <YAxis type="category" dataKey="label" width={114} tick={{ fontSize: 11, fill: '#0F1B2D' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    cursor={{ fill: '#F1F5F9' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const d = payload[0].payload as (typeof hpDeptData)[number];
                      return (
                        <ChartTooltipBox
                          title={`${d.label} — High Performers`}
                          rows={[
                            {
                              label: 'HP attrition rate',
                              value: d.hpTotal > 0 ? `${d.hpRate.toFixed(1)}%` : '—',
                              tone: d.hpTotal > 0 ? 'crimson' : 'muted',
                            },
                            { label: 'HP exits / total HP', value: `${formatInt(d.hpExits)} / ${formatInt(d.hpTotal)}` },
                          ]}
                        />
                      );
                    }}
                  />
                  <ReferenceLine x={summary.highPerformerRate} stroke={CHART_COLORS.reference} strokeDasharray="4 4" />
                  <Bar dataKey="hpRate" barSize={20} radius={[0, 3, 3, 0]}>
                    {hpDeptData.map((d) => (
                      <Cell
                        key={d.label}
                        fill={d.hpRate > summary.highPerformerRate + 0.05 ? CHART_COLORS.crimson : CHART_COLORS.slateBlue}
                      />
                    ))}
                    <LabelList
                      dataKey="hpRate"
                      content={(props) => {
                        const idx = typeof props.index === 'number' ? props.index : -1;
                        const row = hpDeptData[idx];
                        if (!row) return null;
                        const lx = Number(props.x ?? 0) + Number(props.width ?? 0) + 6;
                        const ly = Number(props.y ?? 0) + Number(props.height ?? 0) / 2 + 3.5;
                        return (
                          <text
                            x={lx}
                            y={ly}
                            textAnchor="start"
                            fill={row.hpTotal === 0 ? '#94A3B8' : '#0F1B2D'}
                            fontSize={11}
                            fontWeight={600}
                            fontFamily="IBM Plex Mono, monospace"
                          >
                            {row.hpTotal === 0 ? 'n=0' : `${row.hpRate.toFixed(1)}%`}
                          </text>
                        );
                      }}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-5">
            <h3 className="text-xs font-semibold text-[#0F1B2D]">
              Recorded exit reasons among high performers
            </h3>
            {summary.reasonsHighPerformer.length === 0 ? (
              <p className="mt-4 text-xs text-slate-500">No high-performer exits in this selection.</p>
            ) : (
              <div className="mt-3 space-y-3">
                {summary.reasonsHighPerformer.map((r) => (
                  <div key={r.reason}>
                    <div className="flex items-baseline justify-between gap-2 text-xs">
                      <span className="truncate font-medium text-slate-700">{r.reason}</span>
                      <span className="font-mono tabular-nums text-[#0F1B2D] whitespace-nowrap shrink-0">
                        {formatInt(r.count)}{' '}
                        <span className="text-slate-500">({formatPct(r.share)})</span>
                      </span>
                    </div>
                    <div className="mt-1 h-2 w-full rounded-full bg-slate-100">
                      <div
                        className="h-2 rounded-full bg-[#1E3A5F]"
                        style={{ width: `${Math.max(2, r.share)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </Panel>

      {/* Work Mode Comparison + Fiscal Quarter Summary */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        <Panel
          title="Work Mode Breakdown"
          subtitle="Aggregate attrition rates across Office, Hybrid, and Remote cohorts."
          className="lg:col-span-5"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E6EC] text-slate-500">
                  <th className="py-2 pr-3 font-semibold">Work Mode</th>
                  <th className="py-2 px-2 text-right font-semibold">Headcount</th>
                  <th className="py-2 px-2 text-right font-semibold">Exits</th>
                  <th className="py-2 px-2 text-right font-semibold">Rate</th>
                  <th className="py-2 pl-2 text-right font-semibold">vs. Avg</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {summary.byWorkMode.map((w) => (
                  <tr key={w.label} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-3 font-medium text-[#0F1B2D]">{w.label}</td>
                    <td className="py-3 px-2 text-right font-mono text-slate-700">{formatInt(w.headcount)}</td>
                    <td className="py-3 px-2 text-right font-mono text-slate-700">{formatInt(w.exits)}</td>
                    <td
                      className={`py-3 px-2 text-right font-mono font-semibold ${
                        w.diffFromOverall > 0.05 ? 'text-[#BE123C]' : 'text-[#0F1B2D]'
                      }`}
                    >
                      {formatPct(w.attritionRate)}
                    </td>
                    <td className="py-3 pl-2 text-right font-mono text-slate-500">
                      {formatSignedPp(w.diffFromOverall)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel
          title="Quarterly Exit Pace"
          subtitle="Grouped into fiscal quarters (Apr–Jun = Q1, Jul–Sep = Q2, Oct–Dec = Q3, Jan–Mar = Q4)."
          className="lg:col-span-7"
        >
          {summary.quarterlyExits.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">No dated exits available.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E2E6EC] text-slate-500">
                    <th className="py-2 pr-3 font-semibold">Quarter</th>
                    <th className="py-2 px-2 font-semibold">Span</th>
                    <th className="py-2 px-2 text-right font-semibold">Total</th>
                    <th className="py-2 px-2 text-right font-semibold">Voluntary</th>
                    <th className="py-2 px-2 text-right font-semibold">Involuntary</th>
                    <th className="py-2 pl-2 text-right font-semibold">Share</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {summary.quarterlyExits.map((q) => (
                    <tr key={q.label} className="hover:bg-slate-50/70">
                      <td className="py-3 pr-3 font-medium text-[#0F1B2D] whitespace-nowrap">{q.label}</td>
                      <td className="py-3 px-2 text-slate-500 whitespace-nowrap">{q.months}</td>
                      <td className="py-3 px-2 text-right font-mono font-semibold text-[#0F1B2D]">
                        {formatInt(q.total)}
                      </td>
                      <td className="py-3 px-2 text-right font-mono text-slate-700">
                        {formatInt(q.voluntary)}
                      </td>
                      <td className="py-3 px-2 text-right font-mono text-slate-700">
                        {formatInt(q.involuntary)}
                      </td>
                      <td className="py-3 pl-2 text-right font-mono text-slate-500">
                        {formatPct(q.shareOfExits)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}
