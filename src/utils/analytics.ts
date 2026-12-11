import {
  AnalyticsSummary,
  AttritionTypeFilter,
  CohortStatComparison,
  EmployeeRecord,
  ExitTypeSummary,
  FactorGapItem,
  FilterOptions,
  FilterState,
  GroupMetric,
  HeatmapCell,
  LevelCtcComparison,
  MonthlyMetric,
  NumericBucket,
  QuarterMetric,
  RatingBucket,
  ReasonMetric,
} from '../types/hr';

export const DEFAULT_FILTERS: FilterState = {
  department: 'All',
  jobLevel: 'All',
  location: 'All',
  workMode: 'All',
  attritionType: 'All',
};

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const RATING_LABELS: Record<number, string> = {
  1: '1 · Very Low',
  2: '2 · Low',
  3: '3 · Moderate',
  4: '4 · High',
  5: '5 · Very High',
};

export function mean(values: (number | null | undefined)[]): number | null {
  let sum = 0;
  let count = 0;
  for (const v of values) {
    if (typeof v === 'number' && Number.isFinite(v)) {
      sum += v;
      count++;
    }
  }
  return count > 0 ? sum / count : null;
}

export function median(values: (number | null | undefined)[]): number | null {
  const valid = values
    .filter((v): v is number => typeof v === 'number' && Number.isFinite(v))
    .sort((a, b) => a - b);
  if (valid.length === 0) return null;
  const mid = Math.floor(valid.length / 2);
  return valid.length % 2 === 1 ? valid[mid] : (valid[mid - 1] + valid[mid]) / 2;
}

export function pct(numerator: number, denominator: number): number {
  return denominator > 0 ? (numerator / denominator) * 100 : 0;
}

export function formatPct(value: number, decimals = 1): string {
  return `${value.toFixed(decimals)}%`;
}

export function formatInt(value: number): string {
  return Math.round(value).toLocaleString('en-IN');
}

export function formatDec(value: number | null, decimals = 2, fallback = '—'): string {
  if (value === null || !Number.isFinite(value)) return fallback;
  return value.toFixed(decimals);
}

export function formatSignedPp(value: number, decimals = 1): string {
  const threshold = Math.pow(10, -decimals) / 2;
  const normalized = Math.abs(value) < threshold ? 0 : value;
  const sign = normalized > 0 ? '+' : '';
  return `${sign}${normalized.toFixed(decimals)} pp`;
}

export function formatMonthLabel(ym: string): { label: string; shortLabel: string } {
  const [yStr, mStr] = ym.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  const mon = MONTH_NAMES[m - 1] ?? mStr;
  return {
    label: `${mon} ${y}`,
    shortLabel: `${mon} '${String(y).slice(-2)}`,
  };
}

export function formatIsoDateShort(iso: string): string {
  const [yStr, mStr, dStr] = iso.split('-');
  const m = Number(mStr);
  const d = Number(dStr);
  const mon = MONTH_NAMES[m - 1] ?? mStr;
  return `${d} ${mon} ${yStr}`;
}

export function isHighPerformer(record: EmployeeRecord): boolean {
  return record.Performance_Rating !== null && record.Performance_Rating >= 4;
}

function isSelectedExit(record: EmployeeRecord, attritionType: AttritionTypeFilter): boolean {
  if (record.Attrition !== 'Yes') return false;
  if (attritionType === 'Voluntary') return record.Exit_Type === 'Voluntary';
  if (attritionType === 'Involuntary') return record.Exit_Type === 'Involuntary';
  return true;
}

export function sortJobLevels(levels: string[]): string[] {
  const rank = (lvl: string) => {
    const match = lvl.match(/^l(\d+)/i);
    return match ? Number(match[1]) : 99;
  };
  return [...levels].sort((a, b) => {
    const diff = rank(a) - rank(b);
    return diff !== 0 ? diff : a.localeCompare(b);
  });
}

export function getFilterOptions(records: EmployeeRecord[]): FilterOptions {
  const uniq = (fn: (r: EmployeeRecord) => string) =>
    Array.from(new Set(records.map(fn))).filter(Boolean);

  return {
    departments: uniq((r) => r.Department).sort((a, b) => a.localeCompare(b)),
    jobLevels: sortJobLevels(uniq((r) => r.Job_Level)),
    locations: uniq((r) => r.Location).sort((a, b) => a.localeCompare(b)),
    workModes: uniq((r) => r.Work_Mode).sort((a, b) => a.localeCompare(b)),
  };
}

export function countActiveFilters(filters: FilterState): number {
  let count = 0;
  if (filters.department !== 'All') count++;
  if (filters.jobLevel !== 'All') count++;
  if (filters.location !== 'All') count++;
  if (filters.workMode !== 'All') count++;
  if (filters.attritionType !== 'All') count++;
  return count;
}

function buildReasons(exitRows: EmployeeRecord[]): ReasonMetric[] {
  const total = exitRows.length;
  const map = new Map<string, EmployeeRecord[]>();
  for (const r of exitRows) {
    const key = r.Exit_Reason ?? 'Not recorded';
    const arr = map.get(key);
    if (arr) arr.push(r);
    else map.set(key, [r]);
  }
  return Array.from(map.entries())
    .map(([reason, rows]) => ({
      reason,
      count: rows.length,
      share: pct(rows.length, total),
      voluntaryCount: rows.filter((r) => r.Exit_Type === 'Voluntary').length,
      involuntaryCount: rows.filter((r) => r.Exit_Type === 'Involuntary').length,
      highPerformerCount: rows.filter(isHighPerformer).length,
      avgTenure: mean(rows.map((r) => r.Tenure_Years)),
    }))
    .sort((a, b) => (b.count !== a.count ? b.count - a.count : a.reason.localeCompare(b.reason)));
}

function buildGroupMetrics(
  records: EmployeeRecord[],
  keyFn: (r: EmployeeRecord) => string,
  attritionType: AttritionTypeFilter,
  overallRate: number
): GroupMetric[] {
  const grouped = new Map<string, EmployeeRecord[]>();
  for (const r of records) {
    const key = keyFn(r);
    const arr = grouped.get(key);
    if (arr) arr.push(r);
    else grouped.set(key, [r]);
  }

  return Array.from(grouped.entries()).map(([label, rows]) => {
    const headcount = rows.length;
    const exitsList = rows.filter((r) => isSelectedExit(r, attritionType));
    const retainedList = rows.filter((r) => r.Attrition === 'No');
    const exits = exitsList.length;
    const rate = pct(exits, headcount);
    const voluntaryExits = exitsList.filter((r) => r.Exit_Type === 'Voluntary').length;
    const involuntaryExits = exitsList.filter((r) => r.Exit_Type === 'Involuntary').length;
    const otherExits = exits - voluntaryExits - involuntaryExits;
    const hpAll = rows.filter(isHighPerformer);
    const hpExits = exitsList.filter(isHighPerformer);
    const otKnown = rows.filter((r) => r.Overtime !== 'Unknown');
    const otYes = otKnown.filter((r) => r.Overtime === 'Yes').length;
    const reasons = buildReasons(exitsList);

    let topExitReason = '—';
    let topExitReasonCount = 0;
    if (reasons.length > 0) {
      topExitReasonCount = reasons[0].count;
      const tied = reasons.filter((x) => x.count === topExitReasonCount).map((x) => x.reason);
      topExitReason = tied.length > 1 ? `${tied.slice(0, 2).join(' / ')}` : tied[0];
    }

    return {
      label,
      headcount,
      exits,
      retained: retainedList.length,
      attritionRate: rate,
      diffFromOverall: rate - overallRate,
      voluntaryExits,
      involuntaryExits,
      otherExits,
      highPerformerTotal: hpAll.length,
      highPerformerExits: hpExits.length,
      highPerformerRate: pct(hpExits.length, hpAll.length),
      overtimeShare: pct(otYes, otKnown.length),
      avgSatisfaction: mean(rows.map((r) => r.Job_Satisfaction)),
      avgWlb: mean(rows.map((r) => r.Work_Life_Balance)),
      avgManagerRating: mean(rows.map((r) => r.Manager_Rating)),
      avgCtc: mean(rows.map((r) => r.Annual_CTC_Lakh)),
      avgTenureLeft: mean(exitsList.map((r) => r.Tenure_Years)),
      avgTenureStayed: mean(retainedList.map((r) => r.Tenure_Years)),
      avgPromoGapLeft: mean(exitsList.map((r) => r.Years_Since_Promotion)),
      topExitReason,
      topExitReasonCount,
    };
  });
}

function buildRatingBuckets(
  records: EmployeeRecord[],
  getter: (r: EmployeeRecord) => number | null,
  attritionType: AttritionTypeFilter
): RatingBucket[] {
  const rated = records.filter((r) => {
    const v = getter(r);
    return v !== null && v >= 1 && v <= 5;
  });
  return [1, 2, 3, 4, 5].map((rating) => {
    const rows = rated.filter((r) => Math.round(getter(r)!) === rating);
    const exitsList = rows.filter((r) => isSelectedExit(r, attritionType));
    return {
      rating,
      label: String(rating),
      headcount: rows.length,
      exits: exitsList.length,
      attritionRate: pct(exitsList.length, rows.length),
      voluntaryExits: exitsList.filter((r) => r.Exit_Type === 'Voluntary').length,
      involuntaryExits: exitsList.filter((r) => r.Exit_Type === 'Involuntary').length,
      shareOfHeadcount: pct(rows.length, rated.length),
    };
  });
}

interface BracketDef {
  label: string;
  test: (val: number) => boolean;
}

const CTC_BRACKETS: BracketDef[] = [
  { label: 'Under ₹5L', test: (v) => v < 5 },
  { label: '₹5–8L', test: (v) => v >= 5 && v < 8 },
  { label: '₹8–12L', test: (v) => v >= 8 && v < 12 },
  { label: '₹12–18L', test: (v) => v >= 12 && v < 18 },
  { label: '₹18–25L', test: (v) => v >= 18 && v < 25 },
  { label: '₹25L+', test: (v) => v >= 25 },
];

const TENURE_BRACKETS: BracketDef[] = [
  { label: '<1 yr', test: (v) => v < 1 },
  { label: '1–2 yrs', test: (v) => v >= 1 && v < 2 },
  { label: '2–4 yrs', test: (v) => v >= 2 && v < 4 },
  { label: '4–6 yrs', test: (v) => v >= 4 && v < 6 },
  { label: '6+ yrs', test: (v) => v >= 6 },
];

const PROMO_BRACKETS: BracketDef[] = [
  { label: '<0.5 yr', test: (v) => v < 0.5 },
  { label: '0.5–1 yr', test: (v) => v >= 0.5 && v < 1 },
  { label: '1–2 yrs', test: (v) => v >= 1 && v < 2 },
  { label: '2–4 yrs', test: (v) => v >= 2 && v < 4 },
  { label: '4+ yrs', test: (v) => v >= 4 },
];

function buildNumericBuckets(
  records: EmployeeRecord[],
  getter: (r: EmployeeRecord) => number | null,
  brackets: BracketDef[],
  attritionType: AttritionTypeFilter
): NumericBucket[] {
  return brackets.map((b) => {
    const rows = records.filter((r) => {
      const v = getter(r);
      return v !== null && b.test(v);
    });
    const exitsList = rows.filter((r) => isSelectedExit(r, attritionType));
    return {
      label: b.label,
      headcount: rows.length,
      exits: exitsList.length,
      attritionRate: pct(exitsList.length, rows.length),
      voluntaryExits: exitsList.filter((r) => r.Exit_Type === 'Voluntary').length,
      involuntaryExits: exitsList.filter((r) => r.Exit_Type === 'Involuntary').length,
    };
  });
}

function buildMonthlySeries(exitRows: EmployeeRecord[]): MonthlyMetric[] {
  const dated = exitRows.filter((r): r is EmployeeRecord & { Exit_Date: string } => r.Exit_Date !== null);
  if (dated.length === 0) return [];

  const buckets = new Map<string, EmployeeRecord[]>();
  for (const r of dated) {
    const ym = r.Exit_Date.slice(0, 7);
    const arr = buckets.get(ym);
    if (arr) arr.push(r);
    else buckets.set(ym, [r]);
  }

  const keys = Array.from(buckets.keys()).sort();
  const [startY, startM] = keys[0].split('-').map(Number);
  const [endY, endM] = keys[keys.length - 1].split('-').map(Number);

  const fullKeys: string[] = [];
  let y = startY;
  let m = startM;
  let guard = 0;
  while ((y < endY || (y === endY && m <= endM)) && guard < 120) {
    fullKeys.push(`${y}-${String(m).padStart(2, '0')}`);
    m++;
    if (m > 12) {
      m = 1;
      y++;
    }
    guard++;
  }

  let cumulative = 0;
  return fullKeys.map((key) => {
    const rows = buckets.get(key) ?? [];
    const total = rows.length;
    const voluntary = rows.filter((r) => r.Exit_Type === 'Voluntary').length;
    const involuntary = rows.filter((r) => r.Exit_Type === 'Involuntary').length;
    const highPerformer = rows.filter(isHighPerformer).length;
    cumulative += total;
    const { label, shortLabel } = formatMonthLabel(key);
    return {
      key,
      label,
      shortLabel,
      total,
      voluntary,
      involuntary,
      cumulative,
      highPerformer,
      shareOfExits: pct(total, dated.length),
    };
  });
}

function buildQuarterlySeries(monthly: MonthlyMetric[], totalDated: number): QuarterMetric[] {
  if (monthly.length === 0) return [];
  const map = new Map<string, { label: string; months: string[]; total: number; voluntary: number; involuntary: number }>();

  for (const item of monthly) {
    const [yStr, mStr] = item.key.split('-');
    const y = Number(yStr);
    const m = Number(mStr);
    // Fiscal quarter label (Apr-Jun = Q1, Jul-Sep = Q2, Oct-Dec = Q3, Jan-Mar = Q4)
    let q = 1;
    let fyEnd = y + 1;
    if (m >= 4 && m <= 6) {
      q = 1;
      fyEnd = y + 1;
    } else if (m >= 7 && m <= 9) {
      q = 2;
      fyEnd = y + 1;
    } else if (m >= 10 && m <= 12) {
      q = 3;
      fyEnd = y + 1;
    } else {
      q = 4;
      fyEnd = y;
    }
    const sortKey = `${fyEnd}-Q${q}`;
    const label = `Q${q} FY${String(fyEnd - 1).slice(-2)}–${String(fyEnd).slice(-2)}`;
    const existing = map.get(sortKey);
    if (existing) {
      existing.months.push(item.shortLabel);
      existing.total += item.total;
      existing.voluntary += item.voluntary;
      existing.involuntary += item.involuntary;
    } else {
      map.set(sortKey, {
        label,
        months: [item.shortLabel],
        total: item.total,
        voluntary: item.voluntary,
        involuntary: item.involuntary,
      });
    }
  }

  return Array.from(map.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([, q]) => ({
      label: q.label,
      months: q.months.length > 1 ? `${q.months[0]} – ${q.months[q.months.length - 1]}` : q.months[0],
      total: q.total,
      voluntary: q.voluntary,
      involuntary: q.involuntary,
      voluntaryShare: pct(q.voluntary, q.total),
      shareOfExits: pct(q.total, totalDated),
    }));
}

function lowVsHighSplit(
  records: EmployeeRecord[],
  getter: (r: EmployeeRecord) => number | null,
  attritionType: AttritionTypeFilter
) {
  const low = records.filter((r) => {
    const v = getter(r);
    return v !== null && v <= 2;
  });
  const high = records.filter((r) => {
    const v = getter(r);
    return v !== null && v >= 3;
  });
  const lowExits = low.filter((r) => isSelectedExit(r, attritionType)).length;
  const highExits = high.filter((r) => isSelectedExit(r, attritionType)).length;
  return {
    lowRate: pct(lowExits, low.length),
    lowExits,
    lowN: low.length,
    highRate: pct(highExits, high.length),
    highExits,
    highN: high.length,
  };
}

export function computeAnalytics(allRecords: EmployeeRecord[], filters: FilterState): AnalyticsSummary {
  const cohortRecords = allRecords.filter((r) => {
    if (filters.department !== 'All' && r.Department !== filters.department) return false;
    if (filters.jobLevel !== 'All' && r.Job_Level !== filters.jobLevel) return false;
    if (filters.location !== 'All' && r.Location !== filters.location) return false;
    if (filters.workMode !== 'All' && r.Work_Mode !== filters.workMode) return false;
    return true;
  });

  const exportRecords =
    filters.attritionType === 'All'
      ? cohortRecords
      : cohortRecords.filter((r) => isSelectedExit(r, filters.attritionType));

  const totalHeadcount = cohortRecords.length;
  const allAttritionRows = cohortRecords.filter((r) => r.Attrition === 'Yes');
  const exitRows = cohortRecords.filter((r) => isSelectedExit(r, filters.attritionType));
  const retainedRows = cohortRecords.filter((r) => r.Attrition === 'No');

  const totalExits = exitRows.length;
  const attritionRate = pct(totalExits, totalHeadcount);
  const voluntaryRows = exitRows.filter((r) => r.Exit_Type === 'Voluntary');
  const involuntaryRows = exitRows.filter((r) => r.Exit_Type === 'Involuntary');
  const voluntaryExits = voluntaryRows.length;
  const involuntaryExits = involuntaryRows.length;
  const unspecifiedTypeExits = totalExits - voluntaryExits - involuntaryExits;

  const hpAll = cohortRecords.filter(isHighPerformer);
  const hpExits = exitRows.filter(isHighPerformer);
  const nonHpAll = cohortRecords.filter((r) => r.Performance_Rating !== null && r.Performance_Rating < 4);
  const nonHpExits = exitRows.filter((r) => r.Performance_Rating !== null && r.Performance_Rating < 4);

  const validDates = exitRows
    .map((r) => r.Exit_Date)
    .filter((d): d is string => d !== null)
    .sort();
  const minExitDate = validDates.length > 0 ? validDates[0] : null;
  const maxExitDate = validDates.length > 0 ? validDates[validDates.length - 1] : null;
  const dateRangeLabel =
    minExitDate && maxExitDate
      ? `${formatIsoDateShort(minExitDate)} – ${formatIsoDateShort(maxExitDate)}`
      : 'No exit dates in selection';
  const missingExitDateCount = totalExits - validDates.length;

  const byDepartment = buildGroupMetrics(cohortRecords, (r) => r.Department, filters.attritionType, attritionRate).sort(
    (a, b) => (b.attritionRate !== a.attritionRate ? b.attritionRate - a.attritionRate : b.exits - a.exits)
  );

  const rawLevels = buildGroupMetrics(cohortRecords, (r) => r.Job_Level, filters.attritionType, attritionRate);
  const levelOrder = sortJobLevels(rawLevels.map((l) => l.label));
  const byJobLevel = levelOrder.map((lbl) => rawLevels.find((l) => l.label === lbl)!);

  const byLocation = buildGroupMetrics(cohortRecords, (r) => r.Location, filters.attritionType, attritionRate).sort(
    (a, b) => (b.attritionRate !== a.attritionRate ? b.attritionRate - a.attritionRate : b.exits - a.exits)
  );

  const byWorkMode = buildGroupMetrics(cohortRecords, (r) => r.Work_Mode, filters.attritionType, attritionRate).sort(
    (a, b) => b.attritionRate - a.attritionRate
  );

  const otKnown = cohortRecords.filter((r) => r.Overtime !== 'Unknown');
  const byOvertime = buildGroupMetrics(otKnown, (r) => r.Overtime, filters.attritionType, attritionRate).sort((a, b) =>
    a.label === 'Yes' ? -1 : b.label === 'Yes' ? 1 : 0
  );

  const byJobSatisfaction = buildRatingBuckets(cohortRecords, (r) => r.Job_Satisfaction, filters.attritionType);
  const byWorkLifeBalance = buildRatingBuckets(cohortRecords, (r) => r.Work_Life_Balance, filters.attritionType);
  const byManagerRating = buildRatingBuckets(cohortRecords, (r) => r.Manager_Rating, filters.attritionType);
  const byPerformanceRating = buildRatingBuckets(cohortRecords, (r) => r.Performance_Rating, filters.attritionType);

  const byCtcBracket = buildNumericBuckets(cohortRecords, (r) => r.Annual_CTC_Lakh, CTC_BRACKETS, filters.attritionType);
  const byTenureBracket = buildNumericBuckets(cohortRecords, (r) => r.Tenure_Years, TENURE_BRACKETS, filters.attritionType);
  const byPromotionGapBracket = buildNumericBuckets(
    cohortRecords,
    (r) => r.Years_Since_Promotion,
    PROMO_BRACKETS,
    filters.attritionType
  );

  // Within-level CTC comparison (prevents level-mix distortion)
  const levelMedians = new Map<string, number>();
  const withinLevelCtc: LevelCtcComparison[] = levelOrder.map((lvl) => {
    const lvlRows = cohortRecords.filter((r) => r.Job_Level === lvl && r.Annual_CTC_Lakh !== null);
    const med = median(lvlRows.map((r) => r.Annual_CTC_Lakh));
    if (med !== null) levelMedians.set(lvl, med);
    const leftVals = lvlRows.filter((r) => isSelectedExit(r, filters.attritionType)).map((r) => r.Annual_CTC_Lakh!);
    const stayVals = lvlRows.filter((r) => r.Attrition === 'No').map((r) => r.Annual_CTC_Lakh!);
    const lMean = mean(leftVals);
    const sMean = mean(stayVals);
    return {
      level: lvl,
      leftMean: lMean,
      stayedMean: sMean,
      diffMean: lMean !== null && sMean !== null ? lMean - sMean : null,
      leftCount: leftVals.length,
      stayedCount: stayVals.length,
    };
  });

  const lowVsHighSatisfaction = lowVsHighSplit(cohortRecords, (r) => r.Job_Satisfaction, filters.attritionType);
  const lowVsHighWlb = lowVsHighSplit(cohortRecords, (r) => r.Work_Life_Balance, filters.attritionType);
  const lowVsHighManager = lowVsHighSplit(cohortRecords, (r) => r.Manager_Rating, filters.attritionType);

  // Factor gaps (High-exposure group minus comparison group, in percentage points)
  const factorGaps: FactorGapItem[] = [];

  const otYesGroup = byOvertime.find((g) => g.label === 'Yes');
  const otNoGroup = byOvertime.find((g) => g.label === 'No');
  if (otYesGroup && otNoGroup && otYesGroup.headcount > 0 && otNoGroup.headcount > 0) {
    factorGaps.push({
      id: 'overtime',
      factor: 'Overtime',
      higherRiskLabel: 'Overtime: Yes',
      comparisonLabel: 'Overtime: No',
      higherRate: otYesGroup.attritionRate,
      higherCount: otYesGroup.exits,
      higherTotal: otYesGroup.headcount,
      comparisonRate: otNoGroup.attritionRate,
      comparisonCount: otNoGroup.exits,
      comparisonTotal: otNoGroup.headcount,
      gapPp: otYesGroup.attritionRate - otNoGroup.attritionRate,
    });
  }

  if (lowVsHighSatisfaction.lowN > 0 && lowVsHighSatisfaction.highN > 0) {
    factorGaps.push({
      id: 'satisfaction',
      factor: 'Job Satisfaction',
      higherRiskLabel: 'Rated 1–2 (Low)',
      comparisonLabel: 'Rated 3–5 (Mod–High)',
      higherRate: lowVsHighSatisfaction.lowRate,
      higherCount: lowVsHighSatisfaction.lowExits,
      higherTotal: lowVsHighSatisfaction.lowN,
      comparisonRate: lowVsHighSatisfaction.highRate,
      comparisonCount: lowVsHighSatisfaction.highExits,
      comparisonTotal: lowVsHighSatisfaction.highN,
      gapPp: lowVsHighSatisfaction.lowRate - lowVsHighSatisfaction.highRate,
    });
  }

  if (lowVsHighManager.lowN > 0 && lowVsHighManager.highN > 0) {
    factorGaps.push({
      id: 'manager',
      factor: 'Manager Rating',
      higherRiskLabel: 'Rated 1–2 (Low)',
      comparisonLabel: 'Rated 3–5 (Mod–High)',
      higherRate: lowVsHighManager.lowRate,
      higherCount: lowVsHighManager.lowExits,
      higherTotal: lowVsHighManager.lowN,
      comparisonRate: lowVsHighManager.highRate,
      comparisonCount: lowVsHighManager.highExits,
      comparisonTotal: lowVsHighManager.highN,
      gapPp: lowVsHighManager.lowRate - lowVsHighManager.highRate,
    });
  }

  if (lowVsHighWlb.lowN > 0 && lowVsHighWlb.highN > 0) {
    factorGaps.push({
      id: 'wlb',
      factor: 'Work-Life Balance',
      higherRiskLabel: 'Rated 1–2 (Low)',
      comparisonLabel: 'Rated 3–5 (Mod–High)',
      higherRate: lowVsHighWlb.lowRate,
      higherCount: lowVsHighWlb.lowExits,
      higherTotal: lowVsHighWlb.lowN,
      comparisonRate: lowVsHighWlb.highRate,
      comparisonCount: lowVsHighWlb.highExits,
      comparisonTotal: lowVsHighWlb.highN,
      gapPp: lowVsHighWlb.lowRate - lowVsHighWlb.highRate,
    });
  }

  // Below-median CTC within same job level
  const ctcWithMed = cohortRecords.filter(
    (r) => r.Annual_CTC_Lakh !== null && levelMedians.has(r.Job_Level)
  );
  const belowMedCtc = ctcWithMed.filter((r) => r.Annual_CTC_Lakh! < levelMedians.get(r.Job_Level)!);
  const atAboveMedCtc = ctcWithMed.filter((r) => r.Annual_CTC_Lakh! >= levelMedians.get(r.Job_Level)!);
  if (belowMedCtc.length > 0 && atAboveMedCtc.length > 0) {
    const bEx = belowMedCtc.filter((r) => isSelectedExit(r, filters.attritionType)).length;
    const aEx = atAboveMedCtc.filter((r) => isSelectedExit(r, filters.attritionType)).length;
    factorGaps.push({
      id: 'ctc_level',
      factor: 'Pay (vs. Level Median)',
      higherRiskLabel: 'Below level median',
      comparisonLabel: 'At/above level median',
      higherRate: pct(bEx, belowMedCtc.length),
      higherCount: bEx,
      higherTotal: belowMedCtc.length,
      comparisonRate: pct(aEx, atAboveMedCtc.length),
      comparisonCount: aEx,
      comparisonTotal: atAboveMedCtc.length,
      gapPp: pct(bEx, belowMedCtc.length) - pct(aEx, atAboveMedCtc.length),
    });
  }

  // Early tenure (<2 yrs vs 2+ yrs)
  const earlyTen = cohortRecords.filter((r) => r.Tenure_Years !== null && r.Tenure_Years < 2);
  const longerTen = cohortRecords.filter((r) => r.Tenure_Years !== null && r.Tenure_Years >= 2);
  if (earlyTen.length > 0 && longerTen.length > 0) {
    const eEx = earlyTen.filter((r) => isSelectedExit(r, filters.attritionType)).length;
    const lEx = longerTen.filter((r) => isSelectedExit(r, filters.attritionType)).length;
    factorGaps.push({
      id: 'tenure',
      factor: 'Tenure (<2 Years)',
      higherRiskLabel: 'Under 2 years',
      comparisonLabel: '2+ years',
      higherRate: pct(eEx, earlyTen.length),
      higherCount: eEx,
      higherTotal: earlyTen.length,
      comparisonRate: pct(lEx, longerTen.length),
      comparisonCount: lEx,
      comparisonTotal: longerTen.length,
      gapPp: pct(eEx, earlyTen.length) - pct(lEx, longerTen.length),
    });
  }

  // Longer promotion gap (3+ yrs vs <3 yrs)
  const longPromo = cohortRecords.filter((r) => r.Years_Since_Promotion !== null && r.Years_Since_Promotion >= 3);
  const recentPromo = cohortRecords.filter((r) => r.Years_Since_Promotion !== null && r.Years_Since_Promotion < 3);
  if (longPromo.length > 0 && recentPromo.length > 0) {
    const lpEx = longPromo.filter((r) => isSelectedExit(r, filters.attritionType)).length;
    const rpEx = recentPromo.filter((r) => isSelectedExit(r, filters.attritionType)).length;
    factorGaps.push({
      id: 'promotion',
      factor: 'Promotion Gap (3+ yrs)',
      higherRiskLabel: '3+ yrs since promo',
      comparisonLabel: 'Under 3 yrs',
      higherRate: pct(lpEx, longPromo.length),
      higherCount: lpEx,
      higherTotal: longPromo.length,
      comparisonRate: pct(rpEx, recentPromo.length),
      comparisonCount: rpEx,
      comparisonTotal: recentPromo.length,
      gapPp: pct(lpEx, longPromo.length) - pct(rpEx, recentPromo.length),
    });
  }

  factorGaps.sort((a, b) => Math.abs(b.gapPp) - Math.abs(a.gapPp));

  // Exited vs retained averages table (excluding Age & Gender per ethical non-discrimination rule)
  const statRow = (
    key: string,
    label: string,
    unit: string,
    leftSource: EmployeeRecord[],
    stayedSource: EmployeeRecord[],
    getter: (r: EmployeeRecord) => number | null,
    note?: string
  ): CohortStatComparison => {
    const lVals = leftSource.map(getter).filter((v): v is number => v !== null);
    const sVals = stayedSource.map(getter).filter((v): v is number => v !== null);
    const lMean = mean(lVals);
    const sMean = mean(sVals);
    return {
      key,
      label,
      unit,
      leftMean: lMean,
      stayedMean: sMean,
      diffMean: lMean !== null && sMean !== null ? lMean - sMean : null,
      leftMedian: median(lVals),
      stayedMedian: median(sVals),
      leftCount: lVals.length,
      stayedCount: sVals.length,
      note,
    };
  };

  const nonRemoteLeft = exitRows.filter((r) => r.Work_Mode !== 'Remote');
  const nonRemoteStayed = retainedRows.filter((r) => r.Work_Mode !== 'Remote');

  const cohortComparisons: CohortStatComparison[] = [
    statRow('ctc', 'Annual CTC', '₹ Lakh', exitRows, retainedRows, (r) => r.Annual_CTC_Lakh, 'Reflects overall pay including level mix'),
    statRow('tenure', 'Tenure', 'Years', exitRows, retainedRows, (r) => r.Tenure_Years),
    statRow('promo', 'Years Since Promotion', 'Years', exitRows, retainedRows, (r) => r.Years_Since_Promotion),
    statRow('sat', 'Job Satisfaction', '1–5 scale', exitRows, retainedRows, (r) => r.Job_Satisfaction),
    statRow('wlb', 'Work-Life Balance', '1–5 scale', exitRows, retainedRows, (r) => r.Work_Life_Balance),
    statRow('mgr', 'Manager Rating', '1–5 scale', exitRows, retainedRows, (r) => r.Manager_Rating),
    statRow('perf', 'Performance Rating', '1–5 scale', exitRows, retainedRows, (r) => r.Performance_Rating),
    statRow('training', 'Training Hours', 'Hrs / yr', exitRows, retainedRows, (r) => r.Training_Hours),
    statRow(
      'commute',
      'Commute (Office & Hybrid)',
      'Minutes',
      nonRemoteLeft,
      nonRemoteStayed,
      (r) => r.Commute_Minutes,
      'Excludes Remote staff recorded as 0 min'
    ),
  ];

  const monthlyExits = buildMonthlySeries(exitRows);
  const quarterlyExits = buildQuarterlySeries(monthlyExits, validDates.length);

  const makeExitTypeSummary = (type: 'Voluntary' | 'Involuntary', rows: EmployeeRecord[]): ExitTypeSummary => {
    const hpCount = rows.filter(isHighPerformer).length;
    return {
      type,
      count: rows.length,
      shareOfExits: pct(rows.length, totalExits),
      rateOfHeadcount: pct(rows.length, totalHeadcount),
      avgTenure: mean(rows.map((r) => r.Tenure_Years)),
      avgSatisfaction: mean(rows.map((r) => r.Job_Satisfaction)),
      highPerformerCount: hpCount,
      highPerformerShare: pct(hpCount, rows.length),
    };
  };

  const exitTypeBreakdown: ExitTypeSummary[] = [
    makeExitTypeSummary('Voluntary', voluntaryRows),
    makeExitTypeSummary('Involuntary', involuntaryRows),
  ];

  const reasonsAll = buildReasons(exitRows);
  const reasonsVoluntary = buildReasons(voluntaryRows);
  const reasonsInvoluntary = buildReasons(involuntaryRows);
  const reasonsHighPerformer = buildReasons(hpExits);

  // Department x Job Level heatmap
  const deptJobLevelMatrix: HeatmapCell[] = [];
  for (const dept of byDepartment) {
    for (const lvl of levelOrder) {
      const sub = cohortRecords.filter((r) => r.Department === dept.label && r.Job_Level === lvl);
      const ex = sub.filter((r) => isSelectedExit(r, filters.attritionType)).length;
      deptJobLevelMatrix.push({
        department: dept.label,
        jobLevel: lvl,
        headcount: sub.length,
        exits: ex,
        rate: sub.length > 0 ? pct(ex, sub.length) : null,
      });
    }
  }

  // Department x Exit Reason cross-tab
  const topReasonsList = reasonsAll.map((r) => r.reason);
  const deptReasonRows = byDepartment.map((dept) => {
    const deptExits = exitRows.filter((r) => r.Department === dept.label);
    const counts: Record<string, number> = {};
    for (const reason of topReasonsList) counts[reason] = 0;
    for (const r of deptExits) {
      const key = r.Exit_Reason ?? 'Not recorded';
      counts[key] = (counts[key] ?? 0) + 1;
    }
    return { department: dept.label, totalExits: deptExits.length, counts };
  });

  // Tenure band x Exit Reason cross-tab
  const tenureReasonRows = TENURE_BRACKETS.map((b) => {
    const bandExits = exitRows.filter((r) => r.Tenure_Years !== null && b.test(r.Tenure_Years));
    const counts: Record<string, number> = {};
    for (const reason of topReasonsList) counts[reason] = 0;
    for (const r of bandExits) {
      const key = r.Exit_Reason ?? 'Not recorded';
      counts[key] = (counts[key] ?? 0) + 1;
    }
    return { bracket: b.label, totalExits: bandExits.length, counts };
  });

  const activeFilterLabels: string[] = [];
  if (filters.department !== 'All') activeFilterLabels.push(`Department: ${filters.department}`);
  if (filters.jobLevel !== 'All') activeFilterLabels.push(`Job Level: ${filters.jobLevel}`);
  if (filters.location !== 'All') activeFilterLabels.push(`Location: ${filters.location}`);
  if (filters.workMode !== 'All') activeFilterLabels.push(`Work Mode: ${filters.workMode}`);
  if (filters.attritionType !== 'All') activeFilterLabels.push(`Attrition Type: ${filters.attritionType}`);

  return {
    totalHeadcount,
    allAttritionCount: allAttritionRows.length,
    totalExits,
    retainedCount: retainedRows.length,
    attritionRate,
    voluntaryExits,
    involuntaryExits,
    unspecifiedTypeExits,
    voluntaryShareOfExits: pct(voluntaryExits, totalExits),
    involuntaryShareOfExits: pct(involuntaryExits, totalExits),
    voluntaryRateOfHeadcount: pct(voluntaryExits, totalHeadcount),
    involuntaryRateOfHeadcount: pct(involuntaryExits, totalHeadcount),
    avgTenureLeft: mean(exitRows.map((r) => r.Tenure_Years)),
    avgTenureStayed: mean(retainedRows.map((r) => r.Tenure_Years)),
    medianTenureLeft: median(exitRows.map((r) => r.Tenure_Years)),
    highPerformerTotal: hpAll.length,
    highPerformerExits: hpExits.length,
    highPerformerRate: pct(hpExits.length, hpAll.length),
    highPerformerShareOfExits: pct(hpExits.length, totalExits),
    nonHighPerformerTotal: nonHpAll.length,
    nonHighPerformerExits: nonHpExits.length,
    nonHighPerformerRate: pct(nonHpExits.length, nonHpAll.length),
    dateRangeLabel,
    minExitDate,
    maxExitDate,
    missingExitDateCount,
    byDepartment,
    byJobLevel,
    byLocation,
    byWorkMode,
    byOvertime,
    byJobSatisfaction,
    byWorkLifeBalance,
    byManagerRating,
    byPerformanceRating,
    byCtcBracket,
    byTenureBracket,
    byPromotionGapBracket,
    withinLevelCtc,
    factorGaps,
    cohortComparisons,
    monthlyExits,
    quarterlyExits,
    exitTypeBreakdown,
    reasonsAll,
    reasonsVoluntary,
    reasonsInvoluntary,
    reasonsHighPerformer,
    deptJobLevelMatrix,
    deptReasonMatrix: { reasons: topReasonsList, rows: deptReasonRows },
    tenureReasonMatrix: { reasons: topReasonsList, rows: tenureReasonRows },
    lowVsHighSatisfaction,
    lowVsHighWlb,
    lowVsHighManager,
    cohortRecords,
    exportRecords,
    activeFilterLabels,
  };
}
