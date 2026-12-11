import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AnalyticsSummary, DynamicStory, FilterState, NavSection } from '../../types/hr';
import { formatDec, formatInt, formatPct, formatSignedPp } from '../../utils/analytics';
import { CHART_COLORS, ChartTooltipBox, EmptyCohortState, PageHeader, Panel } from '../ChartHelpers';

interface ExecutiveDashboardProps {
  summary: AnalyticsSummary;
  story: DynamicStory;
  filters: FilterState;
  onToggleDepartment: (dept: string) => void;
  onNavigate: (section: NavSection) => void;
  onResetFilters: () => void;
}

type QuickFactorKey = 'overtime' | 'satisfaction' | 'wlb' | 'manager' | 'ctc' | 'tenure' | 'promotion';

const QUICK_FACTORS: { key: QuickFactorKey; label: string; caption: string }[] = [
  { key: 'overtime', label: 'Overtime', caption: 'Regular overtime status vs. observed attrition rate' },
  { key: 'satisfaction', label: 'Satisfaction', caption: 'Job Satisfaction rating (1 = very low, 5 = very high)' },
  { key: 'wlb', label: 'Work-Life', caption: 'Work-Life Balance rating (1 = very low, 5 = very high)' },
  { key: 'manager', label: 'Manager', caption: 'Manager Rating (1 = very low, 5 = very high)' },
  { key: 'ctc', label: 'CTC', caption: 'Annual CTC bracket in ₹ Lakh (includes level mix)' },
  { key: 'tenure', label: 'Tenure', caption: 'Years at the organization grouped into bands' },
  { key: 'promotion', label: 'Promotion', caption: 'Years elapsed since last promotion' },
];

export function ExecutiveDashboard({
  summary,
  story,
  filters,
  onToggleDepartment,
  onNavigate,
  onResetFilters,
}: ExecutiveDashboardProps) {
  const [showSplitLines, setShowSplitLines] = useState(false);
  const [activeFactor, setActiveFactor] = useState<QuickFactorKey>('overtime');

  if (summary.totalHeadcount === 0) {
    return <EmptyCohortState onReset={onResetFilters} />;
  }

  const exitLabel =
    filters.attritionType === 'Voluntary'
      ? 'Voluntary Exits'
      : filters.attritionType === 'Involuntary'
        ? 'Involuntary Exits'
        : 'Total Employee Exits';

  const rateLabel =
    filters.attritionType === 'Voluntary'
      ? 'Voluntary Attrition Rate'
      : filters.attritionType === 'Involuntary'
        ? 'Involuntary Attrition Rate'
        : 'Overall Attrition Rate';

  const donutData = [
    {
      name: 'Voluntary',
      value: summary.voluntaryExits,
      share: summary.voluntaryShareOfExits,
      rateOfHc: summary.voluntaryRateOfHeadcount,
      color: CHART_COLORS.crimson,
    },
    {
      name: 'Involuntary',
      value: summary.involuntaryExits,
      share: summary.involuntaryShareOfExits,
      rateOfHc: summary.involuntaryRateOfHeadcount,
      color: CHART_COLORS.slateBlue,
    },
  ].filter((d) => d.value > 0);

  if (summary.unspecifiedTypeExits > 0) {
    donutData.push({
      name: 'Unspecified',
      value: summary.unspecifiedTypeExits,
      share: (summary.unspecifiedTypeExits / Math.max(1, summary.totalExits)) * 100,
      rateOfHc: (summary.unspecifiedTypeExits / Math.max(1, summary.totalHeadcount)) * 100,
      color: CHART_COLORS.mutedLight,
    });
  }

  const factorSeries = (() => {
    switch (activeFactor) {
      case 'overtime':
        return summary.byOvertime.map((g) => ({
          name: g.label === 'Yes' ? 'Overtime: Yes' : 'Overtime: No',
          rate: Number(g.attritionRate.toFixed(1)),
          exits: g.exits,
          headcount: g.headcount,
        }));
      case 'satisfaction':
        return summary.byJobSatisfaction.map((b) => ({
          name: `Rating ${b.rating}`,
          rate: Number(b.attritionRate.toFixed(1)),
          exits: b.exits,
          headcount: b.headcount,
        }));
      case 'wlb':
        return summary.byWorkLifeBalance.map((b) => ({
          name: `Rating ${b.rating}`,
          rate: Number(b.attritionRate.toFixed(1)),
          exits: b.exits,
          headcount: b.headcount,
        }));
      case 'manager':
        return summary.byManagerRating.map((b) => ({
          name: `Rating ${b.rating}`,
          rate: Number(b.attritionRate.toFixed(1)),
          exits: b.exits,
          headcount: b.headcount,
        }));
      case 'ctc':
        return summary.byCtcBracket
          .filter((b) => b.headcount > 0)
          .map((b) => ({
            name: b.label.replace('Under ', '<'),
            rate: Number(b.attritionRate.toFixed(1)),
            exits: b.exits,
            headcount: b.headcount,
          }));
      case 'tenure':
        return summary.byTenureBracket
          .filter((b) => b.headcount > 0)
          .map((b) => ({
            name: b.label,
            rate: Number(b.attritionRate.toFixed(1)),
            exits: b.exits,
            headcount: b.headcount,
          }));
      case 'promotion':
        return summary.byPromotionGapBracket
          .filter((b) => b.headcount > 0)
          .map((b) => ({
            name: b.label,
            rate: Number(b.attritionRate.toFixed(1)),
            exits: b.exits,
            headcount: b.headcount,
          }));
    }
  })();

  const activeFactorMeta = QUICK_FACTORS.find((f) => f.key === activeFactor)!;
  const maxDeptRate = Math.max(10, ...summary.byDepartment.map((d) => d.attritionRate));
  const peakMonth =
    summary.monthlyExits.length > 0
      ? [...summary.monthlyExits].sort((a, b) => b.total - a.total)[0]
      : null;

  const tenureDiff =
    summary.avgTenureLeft !== null && summary.avgTenureStayed !== null
      ? summary.avgTenureLeft - summary.avgTenureStayed
      : null;

  const hpTopDept = [...summary.byDepartment]
    .filter((d) => d.highPerformerExits > 0)
    .sort((a, b) => b.highPerformerExits - a.highPerformerExits)[0];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Executive Attrition Overview"
        description={story.executiveOneLiner}
        meta={`Observed exits: ${summary.dateRangeLabel} · Aggregate metrics only · Associations do not establish causation`}
      />

      {story.sampleSizeCaution && (
        <div className="rounded-md bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900">
          {story.sampleSizeCaution}
        </div>
      )}

      {/* Primary KPI Strip + Secondary Breakdown (single elevated surface, zero nested bordered boxes) */}
      <section
        aria-label="Key attrition metrics"
        className="rounded-lg border border-[#E2E6EC] bg-white"
      >
        <div className="grid grid-cols-1 divide-y divide-[#E8ECF1] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
          <div className="p-5 sm:border-b sm:border-r sm:border-[#E8ECF1] lg:border-b-0 lg:border-r-0">
            <p className="text-xs font-medium text-slate-500">Total Headcount</p>
            <p className="mt-2 font-mono text-3xl font-semibold tracking-tight tabular-nums text-[#0F1B2D]">
              {formatInt(summary.totalHeadcount)}
            </p>
            <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
              {formatInt(summary.retainedCount)} active retained
            </p>
          </div>

          <div className="p-5 sm:border-b sm:border-[#E8ECF1] lg:border-b-0">
            <p className="text-xs font-medium text-slate-500">{exitLabel}</p>
            <p className="mt-2 font-mono text-3xl font-semibold tracking-tight tabular-nums text-[#0F1B2D]">
              {formatInt(summary.totalExits)}
            </p>
            <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
              {formatInt(summary.voluntaryExits)} voluntary · {formatInt(summary.involuntaryExits)} involuntary
            </p>
          </div>

          <div className="p-5 sm:border-r sm:border-[#E8ECF1] lg:border-r-0">
            <p className="text-xs font-medium text-slate-500">{rateLabel}</p>
            <p className="mt-2 font-mono text-3xl font-semibold tracking-tight tabular-nums text-[#BE123C]">
              {formatPct(summary.attritionRate, 1)}
            </p>
            <p className="mt-1.5 font-mono text-[11px] text-slate-500 tabular-nums">
              {formatInt(summary.totalExits)} ÷ {formatInt(summary.totalHeadcount)} × 100
            </p>
          </div>

          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">Avg. Tenure of Exits</p>
            <p className="mt-2 font-mono text-3xl font-semibold tracking-tight tabular-nums text-[#0F1B2D]">
              {summary.avgTenureLeft !== null ? `${formatDec(summary.avgTenureLeft, 2)} yrs` : '—'}
            </p>
            <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
              {summary.avgTenureStayed !== null
                ? `Retained avg ${formatDec(summary.avgTenureStayed, 2)} yrs${
                    tenureDiff !== null
                      ? ` (${tenureDiff > 0.004 ? '+' : tenureDiff < -0.004 ? '−' : ''}${formatDec(Math.abs(tenureDiff), 2)})`
                      : ''
                  }`
                : 'No retained benchmark'}
            </p>
          </div>
        </div>

        {/* Secondary required KPI row */}
        <div className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-[#E8ECF1] bg-[#F8FAFC] px-5 py-3.5 rounded-b-lg lg:grid-cols-4">
          <div>
            <p className="text-xs text-slate-500">Voluntary exits</p>
            <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[#0F1B2D]">
              {formatInt(summary.voluntaryExits)}{' '}
              <span className="font-sans text-xs font-normal text-slate-500">
                ({formatPct(summary.voluntaryRateOfHeadcount)} of staff)
              </span>
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Involuntary exits</p>
            <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[#0F1B2D]">
              {formatInt(summary.involuntaryExits)}{' '}
              <span className="font-sans text-xs font-normal text-slate-500">
                ({formatPct(summary.involuntaryRateOfHeadcount)} of staff)
              </span>
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Voluntary share of exits</p>
            <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[#0F1B2D]">
              {summary.totalExits > 0 ? formatPct(summary.voluntaryShareOfExits) : '—'}{' '}
              <span className="font-sans text-xs font-normal text-slate-500">
                {summary.totalExits > 0 ? `of ${formatInt(summary.totalExits)} exits` : ''}
              </span>
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">High-performer exits (4–5)</p>
            <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[#0F1B2D]">
              {formatInt(summary.highPerformerExits)}{' '}
              <span className="font-sans text-xs font-normal text-slate-500">
                {summary.highPerformerTotal > 0
                  ? `(${formatPct(summary.highPerformerRate)} rate · ${formatPct(summary.highPerformerShareOfExits)} of exits)`
                  : '(no rating 4–5 records)'}
              </span>
            </p>
          </div>
        </div>
      </section>

      {/* Row 1: Chart 1 (Department Attrition — focal anchor) & Chart 2 (Exit Type Donut) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        <Panel
          title="Department-wise Attrition Rate"
          subtitle="Ranked highest to lowest. Crimson bars exceed the cohort average; click any bar to cross-filter."
          className="lg:col-span-8"
          action={
            <div className="flex items-center gap-4 text-[11px] text-slate-600">
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="h-2.5 w-2.5 rounded-[2px] bg-[#BE123C]" aria-hidden="true" />
                Above average
              </span>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="h-2.5 w-2.5 rounded-[2px] bg-[#1E3A5F]" aria-hidden="true" />
                At / below average
              </span>
            </div>
          }
          footer={
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="tabular-nums">
                Dashed line marks cohort baseline ({formatPct(summary.attritionRate)}).
                {filters.department !== 'All' ? ` Active filter: ${filters.department}.` : ''}
              </span>
              <button
                type="button"
                onClick={() => onNavigate('departments')}
                className="inline-flex items-center gap-1 font-medium text-[#1D4ED8] hover:underline whitespace-nowrap"
              >
                <span>Open Department Matrix</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          }
        >
          <div className="h-[310px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={summary.byDepartment.map((d) => ({
                  ...d,
                  rateRounded: Number(d.attritionRate.toFixed(1)),
                }))}
                layout="vertical"
                margin={{ top: 8, right: 68, left: 8, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={CHART_COLORS.grid} />
                <XAxis
                  type="number"
                  domain={[0, Math.min(100, Math.ceil((maxDeptRate + 8) / 5) * 5)]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono, monospace' }}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="label"
                  width={126}
                  tick={{ fontSize: 12, fill: '#0F1B2D', fontWeight: 500 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#F1F5F9' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0].payload as (typeof summary.byDepartment)[number];
                    return (
                      <ChartTooltipBox
                        title={d.label}
                        subtitle={
                          d.diffFromOverall > 0.05
                            ? `Above baseline (${formatSignedPp(d.diffFromOverall)})`
                            : `At or below baseline (${formatSignedPp(d.diffFromOverall)})`
                        }
                        rows={[
                          {
                            label: 'Attrition rate',
                            value: formatPct(d.attritionRate, 1),
                            tone: d.diffFromOverall > 0.05 ? 'crimson' : 'navy',
                          },
                          { label: 'Exits / Headcount', value: `${formatInt(d.exits)} / ${formatInt(d.headcount)}` },
                          { label: 'Voluntary / Invol.', value: `${d.voluntaryExits} / ${d.involuntaryExits}` },
                          { label: 'High-perf. exits', value: `${d.highPerformerExits} (${formatPct(d.highPerformerRate)})` },
                          { label: 'Top exit reason', value: d.topExitReason, tone: 'muted' },
                        ]}
                      />
                    );
                  }}
                />
                <ReferenceLine
                  x={summary.attritionRate}
                  stroke={CHART_COLORS.reference}
                  strokeDasharray="4 4"
                  strokeWidth={1.5}
                />
                <Bar
                  dataKey="attritionRate"
                  barSize={24}
                  radius={[0, 3, 3, 0]}
                  className="cursor-pointer"
                  onClick={(entry) => {
                    const item = entry as unknown as { label?: string; payload?: { label?: string } };
                    const label = item?.payload?.label ?? item?.label;
                    if (label) onToggleDepartment(label);
                  }}
                >
                  {summary.byDepartment.map((d) => {
                    const above = d.attritionRate > summary.attritionRate + 0.05;
                    const isSelected = filters.department === d.label;
                    return (
                      <Cell
                        key={d.label}
                        fill={above ? CHART_COLORS.crimson : CHART_COLORS.slateBlue}
                        fillOpacity={filters.department === 'All' || isSelected ? 1 : 0.45}
                      />
                    );
                  })}
                  <LabelList
                    dataKey="attritionRate"
                    position="right"
                    formatter={(val: unknown) => `${Number(val).toFixed(1)}%`}
                    style={{
                      fontSize: 11,
                      fontWeight: 600,
                      fill: '#0F1B2D',
                      fontFamily: 'IBM Plex Mono, monospace',
                    }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel
          title="Exit Type Distribution"
          subtitle="Distinguishes employee-initiated resignations from employer-initiated separations."
          className="lg:col-span-4"
          footer={
            <button
              type="button"
              onClick={() => onNavigate('exits')}
              className="inline-flex items-center gap-1 font-medium text-[#1D4ED8] hover:underline whitespace-nowrap"
            >
              <span>Inspect exit reasons</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          }
        >
          {summary.totalExits === 0 ? (
            <div className="flex h-[290px] items-center justify-center text-xs text-slate-500">
              No exits in the selected cohort.
            </div>
          ) : (
            <div className="flex h-full flex-col justify-between">
              <div className="relative h-[205px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={donutData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={86}
                      paddingAngle={donutData.length > 1 ? 2 : 0}
                      stroke="none"
                    >
                      {donutData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const item = payload[0].payload as (typeof donutData)[number];
                        return (
                          <ChartTooltipBox
                            title={`${item.name} Exits`}
                            rows={[
                              { label: 'Count', value: formatInt(item.value), tone: 'navy' },
                              { label: 'Share of exits', value: formatPct(item.share) },
                              { label: '% of headcount', value: formatPct(item.rateOfHc) },
                            ]}
                          />
                        );
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="font-mono text-2xl font-semibold tabular-nums text-[#0F1B2D]">
                    {formatInt(summary.totalExits)}
                  </span>
                  <span className="text-[11px] text-slate-500">exits</span>
                </div>
              </div>

              <dl className="mt-3 divide-y divide-slate-100 border-t border-slate-100 text-xs">
                {donutData.map((item) => (
                  <div key={item.name} className="flex items-center justify-between py-2">
                    <dt className="flex items-center gap-2 text-slate-700 font-medium">
                      <span
                        className="h-2.5 w-2.5 rounded-[2px] shrink-0"
                        style={{ backgroundColor: item.color }}
                        aria-hidden="true"
                      />
                      <span>{item.name}</span>
                    </dt>
                    <dd className="font-mono tabular-nums text-[#0F1B2D]">
                      <span className="font-semibold">{formatInt(item.value)}</span>
                      <span className="ml-2 text-slate-500">{formatPct(item.share)}</span>
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </Panel>
      </div>

      {/* Row 2: Chart 3 (Monthly Exits Line Chart) & Chart 4 (Interactive Factor Comparison) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        <Panel
          title="Monthly Employee Exits"
          subtitle={
            peakMonth
              ? `Chronological exits from Exit_Date · Peak: ${peakMonth.label} (${peakMonth.total} exits)`
              : 'Chronological exits plotted from Exit_Date.'
          }
          className="lg:col-span-6"
          action={
            <div className="inline-flex rounded-md bg-slate-100 p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setShowSplitLines(false)}
                className={`rounded px-2.5 py-1 font-medium transition-colors whitespace-nowrap ${
                  !showSplitLines ? 'bg-white text-[#0F1B2D] shadow-xs' : 'text-slate-600 hover:text-[#0F1B2D]'
                }`}
              >
                Total
              </button>
              <button
                type="button"
                onClick={() => setShowSplitLines(true)}
                className={`rounded px-2.5 py-1 font-medium transition-colors whitespace-nowrap ${
                  showSplitLines ? 'bg-white text-[#0F1B2D] shadow-xs' : 'text-slate-600 hover:text-[#0F1B2D]'
                }`}
              >
                Vol / Invol
              </button>
            </div>
          }
          footer={
            <span className="tabular-nums">
              {summary.monthlyExits.length > 0
                ? `Monthly mean: ${formatDec(summary.totalExits / summary.monthlyExits.length, 1)} exits across ${summary.monthlyExits.length} month${summary.monthlyExits.length === 1 ? '' : 's'}.`
                : 'No dated exit records available.'}
              {summary.missingExitDateCount > 0
                ? ` (${summary.missingExitDateCount} exits lack a valid Exit_Date.)`
                : ''}
            </span>
          }
        >
          {summary.monthlyExits.length === 0 ? (
            <div className="flex h-[270px] items-center justify-center text-xs text-slate-500">
              No dated exits available for this filter selection.
            </div>
          ) : (
            <div className="h-[270px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={summary.monthlyExits} margin={{ top: 14, right: 16, left: -12, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={CHART_COLORS.grid} />
                  <XAxis
                    dataKey="shortLabel"
                    tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono, monospace' }}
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
                          title={m.label}
                          subtitle={`${formatPct(m.shareOfExits)} of dated exits`}
                          rows={[
                            { label: 'Total exits', value: formatInt(m.total), tone: 'navy' },
                            { label: 'Voluntary', value: formatInt(m.voluntary), tone: 'crimson' },
                            { label: 'Involuntary', value: formatInt(m.involuntary) },
                            { label: 'High performers', value: formatInt(m.highPerformer), tone: 'muted' },
                          ]}
                        />
                      );
                    }}
                  />
                  {!showSplitLines ? (
                    <Line
                      type="monotone"
                      dataKey="total"
                      name="Total exits"
                      stroke={CHART_COLORS.navy}
                      strokeWidth={2.25}
                      dot={{ r: 3.5, fill: CHART_COLORS.navy, strokeWidth: 0 }}
                      activeDot={{ r: 5.5, fill: CHART_COLORS.crimson }}
                    />
                  ) : (
                    <>
                      <Line
                        type="monotone"
                        dataKey="voluntary"
                        name="Voluntary"
                        stroke={CHART_COLORS.crimson}
                        strokeWidth={2}
                        dot={{ r: 3, fill: CHART_COLORS.crimson, strokeWidth: 0 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="involuntary"
                        name="Involuntary"
                        stroke={CHART_COLORS.slateBlue}
                        strokeWidth={2}
                        strokeDasharray="4 3"
                        dot={{ r: 3, fill: CHART_COLORS.slateBlue, strokeWidth: 0 }}
                      />
                    </>
                  )}
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </Panel>

        <Panel
          title="Factors Associated with Attrition"
          subtitle={activeFactorMeta.caption}
          className="lg:col-span-6"
          footer={
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>Compare attrition rate (%) against baseline ({formatPct(summary.attritionRate)}).</span>
              <button
                type="button"
                onClick={() => onNavigate('experience')}
                className="inline-flex items-center gap-1 font-medium text-[#1D4ED8] hover:underline whitespace-nowrap"
              >
                <span>Explore all 7 factors</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          }
        >
          <div className="mb-4 flex flex-wrap gap-1 rounded-md bg-slate-100 p-1">
            {QUICK_FACTORS.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveFactor(item.key)}
                className={`rounded px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                  activeFactor === item.key
                    ? 'bg-white text-[#0F1B2D] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F1B2D]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {factorSeries.length === 0 ? (
            <div className="flex h-[222px] items-center justify-center text-xs text-slate-500">
              No valid {activeFactorMeta.label.toLowerCase()} records in this filter selection.
            </div>
          ) : (
            <div className="h-[222px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={factorSeries} margin={{ top: 18, right: 12, left: -12, bottom: 2 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={CHART_COLORS.grid} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: '#334155' }}
                    axisLine={{ stroke: '#CBD5E1' }}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={(v) => `${v}%`}
                    domain={[0, (dataMax: number) => Math.min(100, Math.ceil((Math.max(dataMax, summary.attritionRate) + 10) / 10) * 10)]}
                    tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono, monospace' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: '#F1F5F9' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const row = payload[0].payload as (typeof factorSeries)[number];
                      return (
                        <ChartTooltipBox
                          title={row.name}
                          subtitle={`${activeFactorMeta.label} cohort`}
                          rows={[
                            {
                              label: 'Attrition rate',
                              value: row.headcount > 0 ? `${row.rate.toFixed(1)}%` : '—',
                              tone: row.headcount > 0 && row.rate > summary.attritionRate + 0.05 ? 'crimson' : 'navy',
                            },
                            { label: 'Exits / Headcount', value: `${formatInt(row.exits)} / ${formatInt(row.headcount)}` },
                            {
                              label: 'vs. baseline',
                              value: row.headcount > 0 ? formatSignedPp(row.rate - summary.attritionRate) : '—',
                            },
                          ]}
                        />
                      );
                    }}
                  />
                  <ReferenceLine
                    y={summary.attritionRate}
                    stroke={CHART_COLORS.reference}
                    strokeDasharray="4 4"
                    strokeWidth={1.25}
                  />
                  <Bar dataKey="rate" maxBarSize={54} radius={[3, 3, 0, 0]}>
                    {factorSeries.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={entry.rate > summary.attritionRate + 0.05 ? CHART_COLORS.crimson : CHART_COLORS.slateBlue}
                      />
                    ))}
                    <LabelList
                      dataKey="rate"
                      content={(props) => {
                        const idx = typeof props.index === 'number' ? props.index : -1;
                        const row = factorSeries[idx];
                        if (!row) return null;
                        const cx = Number(props.x ?? 0) + Number(props.width ?? 0) / 2;
                        const cy = Number(props.y ?? 0) - 6;
                        return (
                          <text
                            x={cx}
                            y={cy}
                            textAnchor="middle"
                            fill={row.headcount === 0 ? '#94A3B8' : '#0F1B2D'}
                            fontSize={11}
                            fontWeight={600}
                            fontFamily="IBM Plex Mono, monospace"
                          >
                            {row.headcount === 0 ? 'n=0' : `${row.rate.toFixed(1)}%`}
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
      </div>

      {/* Row 3: High-Performer Departures + Dynamic Context -> Insight -> Action Summary */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        <Panel
          title="High-Performing Employees Who Left"
          subtitle="Attrition rate by annual performance rating (1–5). Ratings 4 and 5 mark high performers."
          className="lg:col-span-5"
          footer={
            <div className="flex flex-wrap items-center justify-between gap-2 tabular-nums">
              <span>
                Rating 4–5: {formatInt(summary.highPerformerExits)} of {formatInt(summary.highPerformerTotal)} ({formatPct(summary.highPerformerRate)})
                {hpTopDept ? ` · Highest count in ${hpTopDept.label}` : ''}
              </span>
              <button
                type="button"
                onClick={() => onNavigate('attrition')}
                className="inline-flex items-center gap-1 font-medium text-[#1D4ED8] hover:underline whitespace-nowrap"
              >
                <span>Deep dive</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          }
        >
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.byPerformanceRating} margin={{ top: 18, right: 8, left: -14, bottom: 2 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={CHART_COLORS.grid} />
                <XAxis
                  dataKey="rating"
                  tickFormatter={(r) => (r >= 4 ? `R${r} (High)` : `R${r}`)}
                  tick={{ fontSize: 11, fill: '#334155' }}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(v) => `${v}%`}
                  domain={[0, (dataMax: number) => Math.min(100, Math.ceil((Math.max(dataMax, summary.attritionRate) + 10) / 10) * 10)]}
                  tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono, monospace' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#F1F5F9' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const b = payload[0].payload as (typeof summary.byPerformanceRating)[number];
                    return (
                      <ChartTooltipBox
                        title={`Performance Rating ${b.rating}`}
                        subtitle={b.rating >= 4 ? 'High-performer cohort' : 'Core / developing performance band'}
                        rows={[
                          { label: 'Attrition rate', value: formatPct(b.attritionRate), tone: b.rating >= 4 ? 'crimson' : 'navy' },
                          { label: 'Exits / Headcount', value: `${formatInt(b.exits)} / ${formatInt(b.headcount)}` },
                          { label: 'Voluntary / Invol.', value: `${b.voluntaryExits} / ${b.involuntaryExits}` },
                        ]}
                      />
                    );
                  }}
                />
                <ReferenceLine
                  y={summary.attritionRate}
                  stroke={CHART_COLORS.reference}
                  strokeDasharray="4 4"
                />
                <Bar dataKey="attritionRate" maxBarSize={44} radius={[3, 3, 0, 0]}>
                  {summary.byPerformanceRating.map((b) => (
                    <Cell
                      key={b.rating}
                      fill={b.rating >= 4 ? CHART_COLORS.crimson : '#64748B'}
                    />
                  ))}
                  <LabelList
                    dataKey="attritionRate"
                    content={(props) => {
                      const idx = typeof props.index === 'number' ? props.index : -1;
                      const bucket = summary.byPerformanceRating[idx];
                      if (!bucket) return null;
                      const cx = Number(props.x ?? 0) + Number(props.width ?? 0) / 2;
                      const cy = Number(props.y ?? 0) - 6;
                      return (
                        <text
                          x={cx}
                          y={cy}
                          textAnchor="middle"
                          fill={bucket.headcount === 0 ? '#94A3B8' : '#0F1B2D'}
                          fontSize={11}
                          fontWeight={600}
                          fontFamily="IBM Plex Mono, monospace"
                        >
                          {bucket.headcount === 0 ? 'n=0' : `${bucket.attritionRate.toFixed(1)}%`}
                        </text>
                      );
                    }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel
          title="The Attrition Story at a Glance"
          subtitle="Live briefing updating automatically with your active filters."
          className="lg:col-span-7"
          action={
            <button
              type="button"
              onClick={() => onNavigate('story')}
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#0F1B2D] px-3 text-xs font-medium text-white transition-colors hover:bg-[#1E2E47] whitespace-nowrap"
            >
              <span>Read Full Story</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          }
        >
          {summary.totalExits === 0 ? (
            <p className="text-sm text-slate-600">{story.contextParagraphs[0]}</p>
          ) : (
            <div className="divide-y divide-slate-100 text-xs leading-relaxed">
              <div className="pb-3.5">
                <p className="font-display font-semibold text-[#1D4ED8]">A. Context</p>
                <p className="mt-1 text-slate-700">{story.contextParagraphs[0]}</p>
              </div>
              <div className="py-3.5">
                <p className="font-display font-semibold text-[#BE123C]">B. Top Insight Signals</p>
                <ul className="mt-1.5 space-y-1 text-slate-700">
                  {story.insights.slice(0, 3).map((ins) => (
                    <li key={ins.id} className="flex items-baseline justify-between gap-4">
                      <span className="truncate">{ins.heading}</span>
                      <span className="font-mono text-[11px] font-medium tabular-nums text-[#0F1B2D] whitespace-nowrap shrink-0">
                        {ins.headlineMetric}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="pt-3.5">
                <p className="font-display font-semibold text-[#0F766E]">C. First Recommended Action</p>
                {story.recommendations[0] && (
                  <p className="mt-1 text-slate-700">
                    <span className="font-semibold text-[#0F1B2D]">
                      {story.recommendations[0].title}:{' '}
                    </span>
                    {story.recommendations[0].whatToDo}
                  </p>
                )}
              </div>
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}
