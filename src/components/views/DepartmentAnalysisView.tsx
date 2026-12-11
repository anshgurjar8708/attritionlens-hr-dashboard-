import { ArrowUpDown } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AnalyticsSummary, FilterState } from '../../types/hr';
import { computeAnalytics, formatDec, formatInt, formatPct, formatSignedPp } from '../../utils/analytics';
import { CHART_COLORS, ChartTooltipBox, EmptyCohortState, PageHeader, Panel } from '../ChartHelpers';

interface DepartmentAnalysisViewProps {
  summary: AnalyticsSummary;
  filters: FilterState;
  onResetFilters: () => void;
}

type SortKey =
  | 'label'
  | 'headcount'
  | 'exits'
  | 'attritionRate'
  | 'voluntaryExits'
  | 'highPerformerExits'
  | 'overtimeShare'
  | 'avgSatisfaction'
  | 'avgTenureLeft';

function heatmapCellStyle(rate: number | null): string {
  if (rate === null) return 'bg-slate-50 text-slate-400';
  if (rate >= 40) return 'bg-[#9F1239] text-white';
  if (rate >= 30) return 'bg-[#E11D48]/18 text-[#881337]';
  if (rate >= 22) return 'bg-[#1E3A5F]/10 text-[#0F1B2D]';
  if (rate > 0) return 'bg-slate-100 text-slate-700';
  return 'bg-slate-50 text-slate-500';
}

export function DepartmentAnalysisView({
  summary,
  filters,
  onResetFilters,
}: DepartmentAnalysisViewProps) {
  const [sortKey, setSortKey] = useState<SortKey>('attritionRate');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [spotlightDept, setSpotlightDept] = useState<string | null>(null);

  const sortedDepartments = useMemo(() => {
    return [...summary.byDepartment].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (typeof av === 'string' && typeof bv === 'string') {
        return sortDir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av);
      }
      const an = typeof av === 'number' ? av : -Infinity;
      const bn = typeof bv === 'number' ? bv : -Infinity;
      return sortDir === 'asc' ? an - bn : bn - an;
    });
  }, [summary.byDepartment, sortKey, sortDir]);

  const effectiveSpotlight = useMemo(() => {
    if (spotlightDept && summary.byDepartment.some((d) => d.label === spotlightDept)) {
      return spotlightDept;
    }
    return summary.byDepartment[0]?.label ?? null;
  }, [spotlightDept, summary.byDepartment]);

  const spotlightSummary = useMemo(() => {
    if (!effectiveSpotlight) return null;
    return computeAnalytics(summary.cohortRecords, {
      ...filters,
      department: effectiveSpotlight,
      jobLevel: 'All',
      location: 'All',
      workMode: 'All',
    });
  }, [effectiveSpotlight, summary.cohortRecords, filters]);

  if (summary.totalHeadcount === 0) {
    return <EmptyCohortState onReset={onResetFilters} />;
  }

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'label' ? 'asc' : 'desc');
    }
  };

  const levelHeaders = summary.byJobLevel.map((l) => l.label);

  const SortButton = ({ col, label, align = 'right' }: { col: SortKey; label: string; align?: 'left' | 'right' }) => (
    <button
      type="button"
      onClick={() => toggleSort(col)}
      className={`inline-flex items-center gap-1 font-semibold hover:text-[#0F1B2D] whitespace-nowrap ${
        align === 'right' ? 'justify-end' : 'justify-start'
      } ${sortKey === col ? 'text-[#0F1B2D]' : 'text-slate-500'}`}
    >
      <span>{label}</span>
      <ArrowUpDown className="h-3 w-3 shrink-0" aria-hidden="true" />
    </button>
  );

  const spotlightRow = summary.byDepartment.find((d) => d.label === effectiveSpotlight);
  const spotOtYes = spotlightSummary?.byOvertime.find((o) => o.label === 'Yes');
  const spotOtNo = spotlightSummary?.byOvertime.find((o) => o.label === 'No');

  return (
    <div className="space-y-6">
      <PageHeader
        title="Department Analysis"
        description="Compare departure rates against raw exit volume, inspect cross-level risk concentration, and select any department row for an aggregate profile."
        meta={`${summary.byDepartment.length} department${summary.byDepartment.length === 1 ? '' : 's'} shown · Click any row below to inspect its spotlight`}
      />

      {/* Rate vs Exit Volume Composed Chart */}
      <Panel
        title="Exit Volume vs. Attrition Rate by Department"
        subtitle="Separates smaller teams with high departure rates from larger functions driving total replacement volume."
        action={
          <div className="flex items-center gap-4 text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="h-2.5 w-2.5 rounded-[2px] bg-[#1E3A5F]" aria-hidden="true" />
              Exit count (left axis)
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="h-0.5 w-3.5 bg-[#BE123C]" aria-hidden="true" />
              Attrition rate % (right axis)
            </span>
          </div>
        }
      >
        <div className="h-[290px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={summary.byDepartment} margin={{ top: 14, right: 12, left: -10, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={CHART_COLORS.grid} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: '#0F1B2D' }}
                axisLine={{ stroke: '#CBD5E1' }}
                tickLine={false}
              />
              <YAxis
                yAxisId="left"
                allowDecimals={false}
                tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono, monospace' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                tickFormatter={(v) => `${v}%`}
                domain={[0, (m: number) => Math.min(100, Math.ceil((m + 10) / 10) * 10)]}
                tick={{ fontSize: 11, fill: '#BE123C', fontFamily: 'IBM Plex Mono, monospace' }}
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
                      rows={[
                        { label: 'Attrition rate', value: formatPct(d.attritionRate), tone: 'crimson' },
                        { label: 'Total exits', value: formatInt(d.exits), tone: 'navy' },
                        { label: 'Headcount', value: formatInt(d.headcount) },
                        { label: 'Share of all exits', value: formatPct((d.exits / Math.max(1, summary.totalExits)) * 100) },
                      ]}
                    />
                  );
                }}
              />
              <Bar yAxisId="left" dataKey="exits" fill={CHART_COLORS.slateBlue} maxBarSize={44} radius={[3, 3, 0, 0]} />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="attritionRate"
                stroke={CHART_COLORS.crimson}
                strokeWidth={2.5}
                dot={{ r: 4.5, fill: '#FFFFFF', stroke: CHART_COLORS.crimson, strokeWidth: 2 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </Panel>

      {/* Sortable Department Matrix Table */}
      <Panel
        title="Department Performance & Attrition Table"
        subtitle="Click any column heading to sort, or click a department row to update the spotlight briefing beneath."
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E6EC]">
                <th className="py-2.5 pr-3"><SortButton col="label" label="Department" align="left" /></th>
                <th className="py-2.5 px-2.5 text-right"><SortButton col="headcount" label="Headcount" /></th>
                <th className="py-2.5 px-2.5 text-right"><SortButton col="exits" label="Exits" /></th>
                <th className="py-2.5 px-2.5 text-right"><SortButton col="attritionRate" label="Rate" /></th>
                <th className="py-2.5 px-2.5 text-right font-semibold text-slate-500 whitespace-nowrap">vs. Avg</th>
                <th className="py-2.5 px-2.5 text-right"><SortButton col="voluntaryExits" label="Vol / Invol" /></th>
                <th className="py-2.5 px-2.5 text-right"><SortButton col="highPerformerExits" label="HP Exits" /></th>
                <th className="py-2.5 px-2.5 text-right"><SortButton col="overtimeShare" label="Overtime" /></th>
                <th className="py-2.5 px-2.5 text-right"><SortButton col="avgSatisfaction" label="Avg Sat." /></th>
                <th className="py-2.5 px-2.5 text-right"><SortButton col="avgTenureLeft" label="Exit Tenure" /></th>
                <th className="py-2.5 pl-3 font-semibold text-slate-500 whitespace-nowrap">Leading Exit Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {sortedDepartments.map((d) => {
                const selected = d.label === effectiveSpotlight;
                return (
                  <tr
                    key={d.label}
                    onClick={() => setSpotlightDept(d.label)}
                    className={`cursor-pointer transition-colors ${
                      selected ? 'bg-blue-50/60' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-3 pr-3 font-medium text-[#0F1B2D] whitespace-nowrap">
                      {d.label}
                    </td>
                    <td className="py-3 px-2.5 text-right font-mono text-slate-700">{formatInt(d.headcount)}</td>
                    <td className="py-3 px-2.5 text-right font-mono text-slate-700">{formatInt(d.exits)}</td>
                    <td
                      className={`py-3 px-2.5 text-right font-mono font-semibold ${
                        d.diffFromOverall > 0.05 ? 'text-[#BE123C]' : 'text-[#0F1B2D]'
                      }`}
                    >
                      {formatPct(d.attritionRate)}
                    </td>
                    <td className="py-3 px-2.5 text-right font-mono text-slate-500 whitespace-nowrap">
                      {formatSignedPp(d.diffFromOverall)}
                    </td>
                    <td className="py-3 px-2.5 text-right font-mono text-slate-600 whitespace-nowrap">
                      {d.voluntaryExits} / {d.involuntaryExits}
                    </td>
                    <td className="py-3 px-2.5 text-right font-mono text-slate-700">
                      {formatInt(d.highPerformerExits)}
                    </td>
                    <td className="py-3 px-2.5 text-right font-mono text-slate-700">
                      {formatPct(d.overtimeShare)}
                    </td>
                    <td className="py-3 px-2.5 text-right font-mono text-slate-700">
                      {formatDec(d.avgSatisfaction, 2)}
                    </td>
                    <td className="py-3 px-2.5 text-right font-mono text-slate-700 whitespace-nowrap">
                      {d.avgTenureLeft !== null ? `${formatDec(d.avgTenureLeft, 2)} y` : '—'}
                    </td>
                    <td className="py-3 pl-3 text-slate-600 whitespace-nowrap">
                      {d.topExitReason}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>

      {/* Selected Department Aggregate Spotlight */}
      {spotlightRow && spotlightSummary && (
        <Panel
          title={`Department Spotlight: ${spotlightRow.label}`}
          subtitle={`${formatInt(spotlightRow.headcount)} employees · ${formatInt(spotlightRow.exits)} exits (${formatPct(spotlightRow.attritionRate)}, ${formatSignedPp(spotlightRow.diffFromOverall)} vs. baseline) · Aggregate profile`}
        >
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
            {/* Level mix */}
            <div>
              <h3 className="text-xs font-semibold text-[#0F1B2D]">Attrition across job levels</h3>
              <dl className="mt-3 divide-y divide-slate-100 text-xs tabular-nums">
                {spotlightSummary.byJobLevel.map((lvl) => (
                  <div key={lvl.label} className="flex items-center justify-between py-2">
                    <dt className="text-slate-600">{lvl.label}</dt>
                    <dd className="font-mono text-[#0F1B2D]">
                      <span className="font-semibold">{formatPct(lvl.attritionRate)}</span>
                      <span className="ml-2 text-slate-500">
                        ({lvl.exits}/{lvl.headcount})
                      </span>
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* Overtime & Sentiment */}
            <div>
              <h3 className="text-xs font-semibold text-[#0F1B2D]">Workload &amp; experience averages</h3>
              <dl className="mt-3 divide-y divide-slate-100 text-xs tabular-nums">
                <div className="flex items-center justify-between py-2">
                  <dt className="text-slate-600">Overtime: Yes attrition</dt>
                  <dd className="font-mono font-semibold text-[#BE123C]">
                    {spotOtYes ? `${formatPct(spotOtYes.attritionRate)} (${spotOtYes.exits}/${spotOtYes.headcount})` : '—'}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2">
                  <dt className="text-slate-600">Overtime: No attrition</dt>
                  <dd className="font-mono text-[#0F1B2D]">
                    {spotOtNo ? `${formatPct(spotOtNo.attritionRate)} (${spotOtNo.exits}/${spotOtNo.headcount})` : '—'}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2">
                  <dt className="text-slate-600">Avg. Job Satisfaction</dt>
                  <dd className="font-mono text-[#0F1B2D]">{formatDec(spotlightRow.avgSatisfaction, 2)} / 5</dd>
                </div>
                <div className="flex items-center justify-between py-2">
                  <dt className="text-slate-600">Avg. Work-Life Balance</dt>
                  <dd className="font-mono text-[#0F1B2D]">{formatDec(spotlightRow.avgWlb, 2)} / 5</dd>
                </div>
                <div className="flex items-center justify-between py-2">
                  <dt className="text-slate-600">Avg. Manager Rating</dt>
                  <dd className="font-mono text-[#0F1B2D]">{formatDec(spotlightRow.avgManagerRating, 2)} / 5</dd>
                </div>
              </dl>
            </div>

            {/* Top exit reasons */}
            <div>
              <h3 className="text-xs font-semibold text-[#0F1B2D]">Top recorded exit reasons</h3>
              {spotlightSummary.reasonsAll.length === 0 ? (
                <p className="mt-3 text-xs text-slate-500">No exits recorded in this department.</p>
              ) : (
                <dl className="mt-3 divide-y divide-slate-100 text-xs tabular-nums">
                  {spotlightSummary.reasonsAll.slice(0, 5).map((r) => (
                    <div key={r.reason} className="flex items-center justify-between gap-3 py-2">
                      <dt className="truncate text-slate-600">{r.reason}</dt>
                      <dd className="font-mono text-[#0F1B2D] whitespace-nowrap">
                        <span className="font-semibold">{formatInt(r.count)}</span>
                        <span className="ml-2 text-slate-500">{formatPct(r.share)}</span>
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          </div>
        </Panel>
      )}

      {/* Department x Job Level Heatmap Matrix */}
      <Panel
        title="Department × Job Level Attrition Heatmap"
        subtitle="Each cell reports the observed attrition rate (%) and exact exits/headcount ratio."
      >
        <div className="overflow-x-auto">
          <table className="w-full border-separate border-spacing-1.5 text-xs">
            <thead>
              <tr className="text-slate-500">
                <th className="py-1.5 pr-3 text-left font-semibold">Department</th>
                {levelHeaders.map((lvl) => (
                  <th key={lvl} className="py-1.5 px-2 text-center font-semibold whitespace-nowrap">
                    {lvl}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {summary.byDepartment.map((dept) => (
                <tr key={dept.label}>
                  <td className="py-2 pr-3 font-medium text-[#0F1B2D] whitespace-nowrap">
                    {dept.label}
                  </td>
                  {levelHeaders.map((lvl) => {
                    const cell = summary.deptJobLevelMatrix.find(
                      (c) => c.department === dept.label && c.jobLevel === lvl
                    );
                    const rate = cell?.rate ?? null;
                    return (
                      <td
                        key={lvl}
                        className={`rounded px-2.5 py-2.5 text-center font-mono ${heatmapCellStyle(rate)}`}
                      >
                        <div className="font-semibold">
                          {rate !== null ? formatPct(rate) : '—'}
                        </div>
                        <div className="mt-0.5 text-[10px] opacity-80">
                          {cell && cell.headcount > 0 ? `${cell.exits}/${cell.headcount}` : 'n=0'}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
