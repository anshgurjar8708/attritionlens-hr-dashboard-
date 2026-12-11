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
import { AnalyticsSummary, NumericBucket, RatingBucket } from '../../types/hr';
import { formatDec, formatInt, formatPct, formatSignedPp, RATING_LABELS } from '../../utils/analytics';
import { CHART_COLORS, ChartTooltipBox, EmptyCohortState, PageHeader, Panel } from '../ChartHelpers';

interface EmployeeExperienceViewProps {
  summary: AnalyticsSummary;
  onResetFilters: () => void;
}

function RatingMiniChart({
  title,
  subtitle,
  data,
  baseline,
  summarySplit,
}: {
  title: string;
  subtitle: string;
  data: RatingBucket[];
  baseline: number;
  summarySplit: { lowRate: number; lowExits: number; lowN: number; highRate: number; highExits: number; highN: number };
}) {
  const hasBoth = summarySplit.lowN > 0 && summarySplit.highN > 0;
  const gap = summarySplit.lowRate - summarySplit.highRate;
  return (
    <Panel
      title={title}
      subtitle={subtitle}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2 tabular-nums">
          <span>
            Low (1–2):{' '}
            <strong className="font-mono text-[#0F1B2D]">
              {summarySplit.lowN > 0 ? formatPct(summarySplit.lowRate) : '—'}
            </strong>{' '}
            ({summarySplit.lowExits}/{summarySplit.lowN})
          </span>
          <span>
            Mod–High (3–5):{' '}
            <strong className="font-mono text-[#0F1B2D]">
              {summarySplit.highN > 0 ? formatPct(summarySplit.highRate) : '—'}
            </strong>
            {hasBoth && (
              <>
                {' '}·{' '}
                <span className={gap > 0.05 ? 'font-mono text-[#BE123C]' : 'font-mono text-slate-600'}>
                  {formatSignedPp(gap)}
                </span>
              </>
            )}
          </span>
        </div>
      }
    >
      <div className="h-[220px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 18, right: 8, left: -14, bottom: 2 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={CHART_COLORS.grid} />
            <XAxis dataKey="label" tick={{ fontSize: 11.5, fill: '#0F1B2D' }} axisLine={{ stroke: '#CBD5E1' }} tickLine={false} />
            <YAxis
              tickFormatter={(v) => `${v}%`}
              domain={[0, (m: number) => Math.min(100, Math.ceil((Math.max(m, baseline) + 10) / 10) * 10)]}
              tick={{ fontSize: 10.5, fill: '#64748B', fontFamily: 'IBM Plex Mono, monospace' }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: '#F1F5F9' }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const b = payload[0].payload as RatingBucket;
                return (
                  <ChartTooltipBox
                    title={RATING_LABELS[b.rating] ?? `Rating ${b.rating}`}
                    subtitle={title}
                    rows={[
                      { label: 'Attrition rate', value: formatPct(b.attritionRate), tone: b.attritionRate > baseline + 0.05 ? 'crimson' : 'navy' },
                      { label: 'Exits / Headcount', value: `${formatInt(b.exits)} / ${formatInt(b.headcount)}` },
                      { label: 'Voluntary / Invol.', value: `${b.voluntaryExits} / ${b.involuntaryExits}` },
                      { label: 'vs. baseline', value: formatSignedPp(b.attritionRate - baseline) },
                    ]}
                  />
                );
              }}
            />
            <ReferenceLine y={baseline} stroke={CHART_COLORS.reference} strokeDasharray="4 4" />
            <Bar dataKey="attritionRate" maxBarSize={42} radius={[3, 3, 0, 0]}>
              {data.map((b) => (
                <Cell
                  key={b.rating}
                  fill={b.attritionRate > baseline + 0.05 ? CHART_COLORS.crimson : CHART_COLORS.slateBlue}
                />
              ))}
              <LabelList
                dataKey="attritionRate"
                content={(props) => {
                  const idx = typeof props.index === 'number' ? props.index : -1;
                  const bucket = data[idx];
                  if (!bucket) return null;
                  const cx = Number(props.x ?? 0) + Number(props.width ?? 0) / 2;
                  const cy = Number(props.y ?? 0) - 6;
                  return (
                    <text
                      x={cx}
                      y={cy}
                      textAnchor="middle"
                      fill={bucket.headcount === 0 ? '#94A3B8' : '#0F1B2D'}
                      fontSize={10.5}
                      fontWeight={600}
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      {bucket.headcount === 0 ? '—' : `${bucket.attritionRate.toFixed(0)}%`}
                    </text>
                  );
                }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Panel>
  );
}

function BucketMiniChart({
  title,
  subtitle,
  data,
  baseline,
  footerText,
}: {
  title: string;
  subtitle: string;
  data: NumericBucket[];
  baseline: number;
  footerText: string;
}) {
  const nonEmpty = data.filter((d) => d.headcount > 0);
  return (
    <Panel title={title} subtitle={subtitle} footer={<span className="tabular-nums">{footerText}</span>}>
      {nonEmpty.length === 0 ? (
        <div className="flex h-[230px] items-center justify-center text-xs text-slate-500">
          No valid records in this selection.
        </div>
      ) : (
        <div className="h-[230px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={nonEmpty} margin={{ top: 18, right: 8, left: -14, bottom: 2 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={CHART_COLORS.grid} />
            <XAxis
              dataKey="label"
              tickFormatter={(v: string) => v.replace('Under ', '<')}
              tick={{ fontSize: 10.5, fill: '#0F1B2D' }}
              axisLine={{ stroke: '#CBD5E1' }}
              tickLine={false}
            />
            <YAxis
              tickFormatter={(v) => `${v}%`}
              domain={[0, (m: number) => Math.min(100, Math.ceil((Math.max(m, baseline) + 10) / 10) * 10)]}
              tick={{ fontSize: 10.5, fill: '#64748B', fontFamily: 'IBM Plex Mono, monospace' }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: '#F1F5F9' }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const b = payload[0].payload as NumericBucket;
                return (
                  <ChartTooltipBox
                    title={b.label}
                    subtitle={title}
                    rows={[
                      { label: 'Attrition rate', value: formatPct(b.attritionRate), tone: b.attritionRate > baseline + 0.05 ? 'crimson' : 'navy' },
                      { label: 'Exits / Headcount', value: `${formatInt(b.exits)} / ${formatInt(b.headcount)}` },
                      { label: 'vs. baseline', value: formatSignedPp(b.attritionRate - baseline) },
                    ]}
                  />
                );
              }}
            />
            <ReferenceLine y={baseline} stroke={CHART_COLORS.reference} strokeDasharray="4 4" />
            <Bar dataKey="attritionRate" maxBarSize={42} radius={[3, 3, 0, 0]}>
              {nonEmpty.map((b) => (
                <Cell
                  key={b.label}
                  fill={b.attritionRate > baseline + 0.05 ? CHART_COLORS.crimson : CHART_COLORS.slateBlue}
                />
              ))}
              <LabelList
                dataKey="attritionRate"
                position="top"
                formatter={(v: unknown) => `${Number(v).toFixed(1)}%`}
                style={{ fontSize: 10, fontWeight: 600, fill: '#0F1B2D', fontFamily: 'IBM Plex Mono, monospace' }}
              />
            </Bar>
          </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Panel>
  );
}

export function EmployeeExperienceView({ summary, onResetFilters }: EmployeeExperienceViewProps) {
  if (summary.totalHeadcount === 0) {
    return <EmptyCohortState onReset={onResetFilters} />;
  }

  const otYes = summary.byOvertime.find((g) => g.label === 'Yes');
  const otNo = summary.byOvertime.find((g) => g.label === 'No');
  const otGap = otYes && otNo ? otYes.attritionRate - otNo.attritionRate : null;

  const ctcStat = summary.cohortComparisons.find((c) => c.key === 'ctc');
  const tenureStat = summary.cohortComparisons.find((c) => c.key === 'tenure');
  const promoStat = summary.cohortComparisons.find((c) => c.key === 'promo');

  const hasNegativeGap = summary.factorGaps.some((f) => f.gapPp < 0);
  const maxAbsGap = Math.max(5, ...summary.factorGaps.map((f) => Math.abs(f.gapPp)));
  const gapBound = Math.ceil((maxAbsGap + 4) / 5) * 5;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Employee Experience & Associated Factors"
        description="Compares observed attrition rates across overtime, job satisfaction, work-life balance, manager rating, annual CTC, tenure, and promotion gap."
        meta={`Cohort baseline: ${formatPct(summary.attritionRate)} · All comparisons report statistical associations, not proven causation`}
      />

      {/* Row 1: Ranked Factor Strength (pp gap) + Overtime Spotlight */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        <Panel
          title="Observed Attrition Gap Across All 7 Factors"
          subtitle="Percentage-point (pp) difference between the higher-exposure group and its comparison peer group."
          className="lg:col-span-8"
          footer="Positive values indicate higher observed attrition in the named exposure band; bars are ranked by absolute gap size."
        >
          {summary.factorGaps.length === 0 ? (
            <div className="flex h-[290px] items-center justify-center text-xs text-slate-500">
              Insufficient comparison groups in this filter selection to compute factor gaps.
            </div>
          ) : (
            <div className="h-[290px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={summary.factorGaps}
                  layout="vertical"
                  margin={{ top: 8, right: 64, left: hasNegativeGap ? 42 : 4, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={CHART_COLORS.grid} />
                  <XAxis
                    type="number"
                    domain={[hasNegativeGap ? -gapBound : 0, gapBound]}
                    tickFormatter={(v) => `${v > 0 ? '+' : ''}${v} pp`}
                    tick={{ fontSize: 10.5, fill: '#64748B', fontFamily: 'IBM Plex Mono, monospace' }}
                    axisLine={{ stroke: '#CBD5E1' }}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="factor"
                    width={132}
                    tick={{ fontSize: 11, fill: '#0F1B2D', fontWeight: 500 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: '#F1F5F9' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const f = payload[0].payload as (typeof summary.factorGaps)[number];
                      return (
                        <ChartTooltipBox
                          title={f.factor}
                          subtitle="Observed rate gap (association only)"
                          rows={[
                            { label: f.higherRiskLabel, value: `${formatPct(f.higherRate)} (${f.higherCount}/${f.higherTotal})`, tone: 'crimson' },
                            { label: f.comparisonLabel, value: `${formatPct(f.comparisonRate)} (${f.comparisonCount}/${f.comparisonTotal})` },
                            { label: 'Difference', value: formatSignedPp(f.gapPp), tone: f.gapPp > 0 ? 'crimson' : 'teal' },
                          ]}
                        />
                      );
                    }}
                  />
                  <ReferenceLine x={0} stroke="#64748B" strokeWidth={1} />
                  <Bar dataKey="gapPp" barSize={22} radius={[0, 3, 3, 0]}>
                    {summary.factorGaps.map((f) => (
                      <Cell
                        key={f.id}
                        fill={f.gapPp >= 5 ? CHART_COLORS.crimson : f.gapPp >= 0 ? CHART_COLORS.slateBlue : CHART_COLORS.teal}
                      />
                    ))}
                    <LabelList
                      dataKey="gapPp"
                      content={(props) => {
                        const idx = typeof props.index === 'number' ? props.index : -1;
                        const row = summary.factorGaps[idx];
                        if (!row) return null;
                        const nx = Number(props.x ?? 0);
                        const nw = Number(props.width ?? 0);
                        const ny = Number(props.y ?? 0);
                        const nh = Number(props.height ?? 0);
                        const isNegative = row.gapPp < -0.05;
                        const lx = isNegative ? Math.min(nx, nx + nw) - 6 : Math.max(nx, nx + nw) + 6;
                        const ly = ny + nh / 2 + 3.5;
                        return (
                          <text
                            x={lx}
                            y={ly}
                            textAnchor={isNegative ? 'end' : 'start'}
                            fill="#0F1B2D"
                            fontSize={10.5}
                            fontWeight={600}
                            fontFamily="IBM Plex Mono, monospace"
                          >
                            {formatSignedPp(row.gapPp)}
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
          title="Overtime vs. Attrition"
          subtitle="Compares employees regularly logging overtime with standard-hours peers."
          className="lg:col-span-4"
          footer={
            otGap !== null && otNo && otYes ? (
              <span className="tabular-nums">
                Gap:{' '}
                <strong
                  className={`font-mono ${
                    otGap > 0.05 ? 'text-[#BE123C]' : otGap < -0.05 ? 'text-[#0F766E]' : 'text-slate-600'
                  }`}
                >
                  {formatSignedPp(otGap)}
                </strong>
                {otNo.attritionRate > 0 ? ` (${formatDec(otYes.attritionRate / otNo.attritionRate, 2)}× relative rate)` : ''}
              </span>
            ) : (
              'Overtime comparison unavailable in current filter.'
            )
          }
        >
          {summary.byOvertime.length === 0 ? (
            <div className="flex h-[210px] items-center justify-center text-xs text-slate-500">
              No valid overtime records in this selection.
            </div>
          ) : (
          <div className="h-[210px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={summary.byOvertime.map((g) => ({
                  ...g,
                  display: g.label === 'Yes' ? 'Overtime: Yes' : 'Overtime: No',
                }))}
                margin={{ top: 20, right: 16, left: -12, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={CHART_COLORS.grid} />
                <XAxis dataKey="display" tick={{ fontSize: 11.5, fill: '#0F1B2D', fontWeight: 500 }} axisLine={{ stroke: '#CBD5E1' }} tickLine={false} />
                <YAxis
                  tickFormatter={(v) => `${v}%`}
                  domain={[0, (m: number) => Math.min(100, Math.ceil((Math.max(m, summary.attritionRate) + 12) / 10) * 10)]}
                  tick={{ fontSize: 11, fill: '#64748B', fontFamily: 'IBM Plex Mono, monospace' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#F1F5F9' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const g = payload[0].payload as (typeof summary.byOvertime)[number];
                    return (
                      <ChartTooltipBox
                        title={`Overtime: ${g.label}`}
                        rows={[
                          { label: 'Attrition rate', value: formatPct(g.attritionRate), tone: g.label === 'Yes' ? 'crimson' : 'navy' },
                          { label: 'Exits / Headcount', value: `${formatInt(g.exits)} / ${formatInt(g.headcount)}` },
                          { label: 'Voluntary / Invol.', value: `${g.voluntaryExits} / ${g.involuntaryExits}` },
                        ]}
                      />
                    );
                  }}
                />
                <ReferenceLine y={summary.attritionRate} stroke={CHART_COLORS.reference} strokeDasharray="4 4" />
                <Bar dataKey="attritionRate" maxBarSize={68} radius={[3, 3, 0, 0]}>
                  {summary.byOvertime.map((g) => (
                    <Cell
                      key={g.label}
                      fill={g.attritionRate > summary.attritionRate + 0.05 ? CHART_COLORS.crimson : CHART_COLORS.slateBlue}
                    />
                  ))}
                  <LabelList
                    dataKey="attritionRate"
                    position="top"
                    formatter={(v: unknown) => `${Number(v).toFixed(1)}%`}
                    style={{ fontSize: 12, fontWeight: 600, fill: '#0F1B2D', fontFamily: 'IBM Plex Mono, monospace' }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          )}
          {otYes && otNo && (
            <dl className="mt-3 divide-y divide-slate-100 border-t border-slate-100 text-xs tabular-nums">
              <div className="flex justify-between py-1.5">
                <dt className="text-slate-500">Overtime: Yes</dt>
                <dd className="font-mono text-[#0F1B2D]">{formatInt(otYes.exits)} / {formatInt(otYes.headcount)}</dd>
              </div>
              <div className="flex justify-between py-1.5">
                <dt className="text-slate-500">Overtime: No</dt>
                <dd className="font-mono text-[#0F1B2D]">{formatInt(otNo.exits)} / {formatInt(otNo.headcount)}</dd>
              </div>
            </dl>
          )}
        </Panel>
      </div>

      {/* Row 2: Three 1-5 Survey Rating Factors */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 items-stretch">
        <RatingMiniChart
          title="Job Satisfaction (1–5)"
          subtitle="Attrition rate per rating band vs. baseline"
          data={summary.byJobSatisfaction}
          baseline={summary.attritionRate}
          summarySplit={summary.lowVsHighSatisfaction}
        />
        <RatingMiniChart
          title="Work-Life Balance (1–5)"
          subtitle="Attrition rate per rating band vs. baseline"
          data={summary.byWorkLifeBalance}
          baseline={summary.attritionRate}
          summarySplit={summary.lowVsHighWlb}
        />
        <RatingMiniChart
          title="Manager Rating (1–5)"
          subtitle="Attrition rate per rating band vs. baseline"
          data={summary.byManagerRating}
          baseline={summary.attritionRate}
          summarySplit={summary.lowVsHighManager}
        />
      </div>

      {/* Row 3: Annual CTC, Tenure, and Promotion Gap */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 items-stretch">
        <BucketMiniChart
          title="Annual CTC Brackets (₹ Lakh)"
          subtitle="Raw bracket rates reflect seniority mix; see table below for within-level pay"
          data={summary.byCtcBracket}
          baseline={summary.attritionRate}
          footerText={
            ctcStat && ctcStat.leftMean !== null
              ? `Avg CTC — Left: ₹${formatDec(ctcStat.leftMean)}L · Stayed: ₹${formatDec(ctcStat.stayedMean)}L`
              : 'CTC average unavailable'
          }
        />
        <BucketMiniChart
          title="Tenure Bands (Years)"
          subtitle="Attrition rate across total company tenure"
          data={summary.byTenureBracket}
          baseline={summary.attritionRate}
          footerText={
            tenureStat && tenureStat.leftMean !== null
              ? `Avg Tenure — Left: ${formatDec(tenureStat.leftMean)} yrs · Stayed: ${formatDec(tenureStat.stayedMean)} yrs`
              : 'Tenure average unavailable'
          }
        />
        <BucketMiniChart
          title="Years Since Last Promotion"
          subtitle="Attrition rate grouped by elapsed promotion gap"
          data={summary.byPromotionGapBracket}
          baseline={summary.attritionRate}
          footerText={
            promoStat && promoStat.leftMean !== null
              ? `Avg Gap — Left: ${formatDec(promoStat.leftMean)} yrs · Stayed: ${formatDec(promoStat.stayedMean)} yrs`
              : 'Promotion gap unavailable'
          }
        />
      </div>

      {/* Row 4: Within-Level CTC Check + Exited vs Retained Cohort Table */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        <Panel
          title="Within-Level Annual CTC Check"
          subtitle="Controls for seniority mix by comparing exited and retained mean pay inside each career band."
          className="lg:col-span-5"
          footer="Comparing pay within each band prevents junior-heavy exit volume from overstating pay gaps."
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E6EC] text-slate-500">
                  <th className="py-2 pr-2 font-semibold">Job Level</th>
                  <th className="py-2 px-2 text-right font-semibold">Exited Avg</th>
                  <th className="py-2 px-2 text-right font-semibold">Retained Avg</th>
                  <th className="py-2 pl-2 text-right font-semibold">Diff</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {summary.withinLevelCtc.map((row) => (
                  <tr key={row.level} className="hover:bg-slate-50/70">
                    <td className="py-2.5 pr-2 font-medium text-[#0F1B2D] whitespace-nowrap">
                      {row.level}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono text-slate-700 whitespace-nowrap">
                      {row.leftMean !== null ? `₹${formatDec(row.leftMean)}L` : '—'}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono text-slate-700 whitespace-nowrap">
                      {row.stayedMean !== null ? `₹${formatDec(row.stayedMean)}L` : '—'}
                    </td>
                    <td
                      className={`py-2.5 pl-2 text-right font-mono font-medium whitespace-nowrap ${
                        row.diffMean !== null && row.diffMean < -0.2
                          ? 'text-[#BE123C]'
                          : row.diffMean !== null && row.diffMean > 0.2
                            ? 'text-[#0F766E]'
                            : 'text-slate-500'
                      }`}
                    >
                      {row.diffMean !== null
                        ? `${row.diffMean > 0.004 ? '+' : row.diffMean < -0.004 ? '−' : ''}₹${formatDec(Math.abs(row.diffMean))}L`
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel
          title="Exited vs. Retained Cohort Statistics"
          subtitle="Mean and median comparison across numeric workplace indicators (missing cells excluded)."
          className="lg:col-span-7"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E6EC] text-slate-500">
                  <th className="py-2 pr-3 font-semibold">Indicator</th>
                  <th className="py-2 px-2 text-right font-semibold whitespace-nowrap">Exited Mean</th>
                  <th className="py-2 px-2 text-right font-semibold whitespace-nowrap">Retained Mean</th>
                  <th className="py-2 px-2 text-right font-semibold">Difference</th>
                  <th className="py-2 px-2 text-right font-semibold whitespace-nowrap">Exited Med.</th>
                  <th className="py-2 pl-2 text-right font-semibold whitespace-nowrap">Retained Med.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {summary.cohortComparisons.map((row) => (
                  <tr key={row.key} className="hover:bg-slate-50/70">
                    <td className="py-2.5 pr-3">
                      <span className="font-medium text-[#0F1B2D]">{row.label}</span>
                      <span className="ml-1.5 text-[11px] text-slate-400">{row.unit}</span>
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono font-medium text-[#0F1B2D]">
                      {formatDec(row.leftMean)}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono text-slate-700">
                      {formatDec(row.stayedMean)}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono text-slate-600 whitespace-nowrap">
                      {row.diffMean !== null
                        ? `${row.diffMean > 0.004 ? '+' : row.diffMean < -0.004 ? '−' : ''}${formatDec(Math.abs(row.diffMean))}`
                        : '—'}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono text-slate-500">
                      {formatDec(row.leftMedian)}
                    </td>
                    <td className="py-2.5 pl-2 text-right font-mono text-slate-500">
                      {formatDec(row.stayedMedian)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
    </div>
  );
}
