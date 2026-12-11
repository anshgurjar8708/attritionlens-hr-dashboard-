import { AnalyticsSummary, DynamicStory, FilterState, InsightPoint, ReasonMetric, RecommendationItem } from '../types/hr';
import { formatDec, formatInt, formatPct, formatSignedPp } from './analytics';

function plural(count: number, singular: string, pluralForm = `${singular}s`): string {
  return `${formatInt(count)} ${count === 1 ? singular : pluralForm}`;
}

function formatTiedReasons(reasons: ReasonMetric[]): { summaryText: string; leadLabel: string; leadCount: number } {
  if (reasons.length === 0) {
    return { summaryText: 'no recorded exit reasons', leadLabel: 'None', leadCount: 0 };
  }
  const topCount = reasons[0].count;
  const tied = reasons.filter((r) => r.count === topCount);
  if (tied.length === 1) {
    const r = tied[0];
    return {
      summaryText: `${r.reason} (${plural(r.count, 'exit')}, ${formatPct(r.share)})`,
      leadLabel: r.reason,
      leadCount: r.count,
    };
  }
  const names = tied.map((r) => r.reason).join(' and ');
  return {
    summaryText: `${names} (tied at ${plural(topCount, 'exit')} each, ${formatPct(tied[0].share)} each)`,
    leadLabel: names,
    leadCount: topCount,
  };
}

function exitNoun(filters: FilterState, count = 2): string {
  const word = count === 1 ? 'exit' : 'exits';
  if (filters.attritionType === 'Voluntary') return `voluntary ${word}`;
  if (filters.attritionType === 'Involuntary') return `involuntary ${word}`;
  return `employee ${word}`;
}

function rateNoun(filters: FilterState): string {
  if (filters.attritionType === 'Voluntary') return 'voluntary attrition rate';
  if (filters.attritionType === 'Involuntary') return 'involuntary attrition rate';
  return 'overall attrition rate';
}

export function generateDynamicStory(summary: AnalyticsSummary, filters: FilterState): DynamicStory {
  const scopeSummary =
    summary.activeFilterLabels.length === 0
      ? 'Full organization (all departments, job levels, locations, work modes, and exit types)'
      : summary.activeFilterLabels.join(' · ');

  if (summary.totalHeadcount === 0) {
    return {
      scopeSummary,
      executiveOneLiner: 'No employee records match the currently selected filter combination.',
      contextParagraphs: [
        'No records are available under the active filters. Reset one or more filter controls to inspect headcount, exit patterns, and HR recommendations.',
      ],
      insights: [],
      recommendations: [],
      sampleSizeCaution: null,
    };
  }

  const eNoun = exitNoun(filters, summary.totalExits);
  const rNoun = rateNoun(filters);

  if (summary.totalExits === 0) {
    return {
      scopeSummary,
      executiveOneLiner: `Across ${plural(summary.totalHeadcount, 'employee')} in the selected cohort, 0 ${eNoun} were recorded (0.0% ${rNoun}).`,
      contextParagraphs: [
        `The active selection includes ${plural(summary.totalHeadcount, 'employee record')} (${formatInt(summary.highPerformerTotal)} rated as high performers at performance score 4 or 5) with zero recorded ${eNoun}.`,
        'Broaden the Department, Job Level, Location, Work Mode, or Attrition Type filter to inspect exit drivers and compare retained versus departed cohorts.',
      ],
      insights: [],
      recommendations: [],
      sampleSizeCaution:
        summary.totalHeadcount < 30
          ? `Small-group note: this slice contains ${plural(summary.totalHeadcount, 'employee')}. Interpret a 0.0% exit rate alongside larger organizational benchmarks.`
          : null,
    };
  }

  const sampleSizeCaution =
    summary.totalHeadcount < 30 || summary.totalExits < 10
      ? `Small-sample caution: the active selection includes ${plural(summary.totalHeadcount, 'employee')} and ${formatInt(summary.totalExits)} ${eNoun}. Percentages can shift substantially with only a few departures and should be interpreted alongside broader benchmarks.`
      : null;

  // Context paragraphs
  const exitSplitSentence =
    filters.attritionType === 'All'
      ? `Voluntary departures account for ${formatInt(summary.voluntaryExits)} of those exits (${formatPct(summary.voluntaryShareOfExits)} of exits; ${formatPct(summary.voluntaryRateOfHeadcount)} of headcount), compared with ${plural(summary.involuntaryExits, 'involuntary separation')} (${formatPct(summary.involuntaryShareOfExits)} of exits; ${formatPct(summary.involuntaryRateOfHeadcount)} of headcount).`
      : `This view isolates ${formatInt(summary.totalExits)} ${eNoun} measured against the base cohort of ${plural(summary.totalHeadcount, 'employee')} (${plural(summary.allAttritionCount, 'total exit')} of all types occurred inside this base cohort).`;

  const tenureDelta =
    summary.avgTenureLeft !== null && summary.avgTenureStayed !== null
      ? summary.avgTenureLeft - summary.avgTenureStayed
      : null;
  const tenureComparisonText =
    summary.avgTenureLeft !== null
      ? tenureDelta !== null
        ? Math.abs(tenureDelta) < 0.1
          ? `Employees who exited had an average tenure of ${formatDec(summary.avgTenureLeft)} years (median ${formatDec(summary.medianTenureLeft)} years), virtually matching the ${formatDec(summary.avgTenureStayed)} years observed among retained staff.`
          : `Employees who exited had an average tenure of ${formatDec(summary.avgTenureLeft)} years (median ${formatDec(summary.medianTenureLeft)} years), which is ${formatDec(Math.abs(tenureDelta))} years ${tenureDelta < 0 ? 'shorter' : 'longer'} than the ${formatDec(summary.avgTenureStayed)} years observed among retained employees.`
        : `Employees who exited had an average tenure of ${formatDec(summary.avgTenureLeft)} years.`
      : 'Tenure data is unavailable for the selected exited records.';

  const peakMonth =
    summary.monthlyExits.length > 0
      ? [...summary.monthlyExits].sort((a, b) => (b.total !== a.total ? b.total - a.total : a.key.localeCompare(b.key)))[0]
      : null;
  const lowMonth =
    summary.monthlyExits.length > 0
      ? [...summary.monthlyExits].sort((a, b) => (a.total !== b.total ? a.total - b.total : a.key.localeCompare(b.key)))[0]
      : null;

  const monthlySentence =
    peakMonth && lowMonth && summary.monthlyExits.length > 1
      ? ` Across ${summary.monthlyExits.length} observed months (${summary.dateRangeLabel}), monthly exits averaged ${formatDec(summary.totalExits / summary.monthlyExits.length, 1)}, peaking in ${peakMonth.label} (${plural(peakMonth.total, 'exit')}) and dipping lowest in ${lowMonth.label} (${plural(lowMonth.total, 'exit')}).`
      : ` Recorded exits span ${summary.dateRangeLabel}.`;

  const executiveOneLiner =
    filters.attritionType === 'All'
      ? `Across ${plural(summary.totalHeadcount, 'employee')} (${summary.dateRangeLabel}), ${formatInt(summary.totalExits)} exited — a ${formatPct(summary.attritionRate)} attrition rate, with ${formatPct(summary.voluntaryShareOfExits)} recorded as voluntary.`
      : `Across the ${formatInt(summary.totalHeadcount)}-employee base cohort (${summary.dateRangeLabel}), ${formatInt(summary.totalExits)} ${eNoun} were recorded — a ${formatPct(summary.attritionRate)} ${rNoun}.`;

  const hpContextParagraph =
    summary.highPerformerTotal > 0
      ? `Departures also included ${plural(summary.highPerformerExits, 'high-performing employee')} (Performance Rating 4 or 5), representing ${formatPct(summary.highPerformerShareOfExits)} of selected exits and a ${formatPct(summary.highPerformerRate)} attrition rate within the ${formatInt(summary.highPerformerTotal)}-person high-performer cohort.`
      : 'No employees in the active filter selection carry a high-performer rating (Performance Rating 4 or 5).';

  const contextParagraphs: string[] = [
    `Within the active scope (${scopeSummary}), the organization recorded ${formatInt(summary.totalExits)} ${eNoun} out of ${plural(summary.totalHeadcount, 'employee')}, yielding a ${rNoun} of ${formatPct(summary.attritionRate)}. ${exitSplitSentence}`,
    `${tenureComparisonText}${monthlySentence}`,
    hpContextParagraph,
  ];

  // Build the Insight sections
  const insights: InsightPoint[] = [];

  // 1. Departments
  if (summary.byDepartment.length > 1) {
    const topRateDept = summary.byDepartment[0];
    const secondRateDept = summary.byDepartment[1];
    const lowRateDept = summary.byDepartment[summary.byDepartment.length - 1];
    const topVolDept = [...summary.byDepartment].sort((a, b) => b.exits - a.exits)[0];
    const aboveAvgDepts = summary.byDepartment.filter((d) => d.attritionRate > summary.attritionRate);
    const volDistinction =
      topVolDept.label !== topRateDept.label
        ? ` By headcount volume, ${topVolDept.label} accounts for the largest share of departures with ${plural(topVolDept.exits, 'exit')} (${formatPct(topVolDept.attritionRate)} of ${formatInt(topVolDept.headcount)}).`
        : ` ${topRateDept.label} also accounts for the largest exit volume (${plural(topRateDept.exits, 'departure')}).`;

    insights.push({
      id: 'departments',
      heading: 'Departments with elevated attrition',
      headlineMetric: `${topRateDept.label} · ${formatPct(topRateDept.attritionRate)}`,
      body: `${aboveAvgDepts.length} of ${summary.byDepartment.length} departments exceed the ${formatPct(summary.attritionRate)} cohort average. ${topRateDept.label} records the highest rate at ${formatPct(topRateDept.attritionRate)} (${formatInt(topRateDept.exits)}/${formatInt(topRateDept.headcount)}, ${formatSignedPp(topRateDept.diffFromOverall)} vs. baseline), followed by ${secondRateDept.label} at ${formatPct(secondRateDept.attritionRate)} (${formatInt(secondRateDept.exits)}/${formatInt(secondRateDept.headcount)}).${volDistinction} By contrast, ${lowRateDept.label} shows the lowest rate at ${formatPct(lowRateDept.attritionRate)} (${formatInt(lowRateDept.exits)}/${formatInt(lowRateDept.headcount)}).`,
    });
  } else if (summary.byDepartment.length === 1) {
    const d = summary.byDepartment[0];
    insights.push({
      id: 'departments',
      heading: 'Selected department baseline',
      headlineMetric: `${d.label} · ${formatPct(d.attritionRate)}`,
      body: `The view is filtered to ${d.label}, where ${formatInt(d.exits)} of ${plural(d.headcount, 'employee')} exited (${formatPct(d.attritionRate)}). Overtime participation in this group is ${formatPct(d.overtimeShare)} and high-performer exits total ${formatInt(d.highPerformerExits)}.`,
    });
  }

  // 2. Job Levels
  if (summary.byJobLevel.length > 1) {
    const rankedLevels = [...summary.byJobLevel].sort((a, b) => b.attritionRate - a.attritionRate);
    const highest = rankedLevels[0];
    const lowest = rankedLevels[rankedLevels.length - 1];
    const spread = highest.attritionRate - lowest.attritionRate;
    const juniorExits = summary.byJobLevel
      .filter((l) => /^L[12]\b/i.test(l.label))
      .reduce((sum, l) => sum + l.exits, 0);
    const juniorShareNote =
      juniorExits > 0 && summary.byJobLevel.some((l) => /^L[34]\b/i.test(l.label))
        ? ` Combined, L1 and L2 bands account for ${formatInt(juniorExits)} of ${plural(summary.totalExits, 'exit')} (${formatPct((juniorExits / summary.totalExits) * 100)}).`
        : '';

    insights.push({
      id: 'levels',
      heading: 'Job levels with higher turnover',
      headlineMetric: `${highest.label} · ${formatPct(highest.attritionRate)}`,
      body: `Attrition is highest at ${highest.label} (${formatPct(highest.attritionRate)}, ${formatInt(highest.exits)}/${formatInt(highest.headcount)}) and lowest at ${lowest.label} (${formatPct(lowest.attritionRate)}, ${formatInt(lowest.exits)}/${formatInt(lowest.headcount)}) — a ${formatDec(spread, 1)} percentage-point spread.${juniorShareNote}`,
    });
  }

  // 3. Locations
  if (summary.byLocation.length > 1) {
    const topLoc = summary.byLocation[0];
    const secondLoc = summary.byLocation[1];
    const lowLoc = summary.byLocation[summary.byLocation.length - 1];
    const topLocVol = [...summary.byLocation].sort((a, b) => b.exits - a.exits)[0];
    const locVolNote =
      topLocVol.label !== topLoc.label
        ? ` In raw headcount, ${topLocVol.label} records the most exits (${formatInt(topLocVol.exits)} of ${formatInt(topLocVol.headcount)}, ${formatPct(topLocVol.attritionRate)}).`
        : '';
    insights.push({
      id: 'locations',
      heading: 'Location-level dispersion',
      headlineMetric: `${topLoc.label} · ${formatPct(topLoc.attritionRate)}`,
      body: `${topLoc.label} shows the highest observed rate at ${formatPct(topLoc.attritionRate)} (${formatInt(topLoc.exits)}/${formatInt(topLoc.headcount)}), followed by ${secondLoc.label} at ${formatPct(secondLoc.attritionRate)} (${formatInt(secondLoc.exits)}/${formatInt(secondLoc.headcount)}), while ${lowLoc.label} is lowest at ${formatPct(lowLoc.attritionRate)} (${formatInt(lowLoc.exits)}/${formatInt(lowLoc.headcount)}).${locVolNote}`,
    });
  }

  // 4. Overtime association
  const otYes = summary.byOvertime.find((g) => g.label === 'Yes');
  const otNo = summary.byOvertime.find((g) => g.label === 'No');
  if (otYes && otNo) {
    const gap = otYes.attritionRate - otNo.attritionRate;
    const ratio = otNo.attritionRate > 0 ? otYes.attritionRate / otNo.attritionRate : null;
    const relationText =
      gap > 2
        ? `an observed gap of ${formatSignedPp(gap)}${ratio ? ` (${formatDec(ratio, 2)}× the non-overtime rate)` : ''}. This marks a strong association between overtime workload and higher departure rates, though it does not by itself prove direct causation.`
        : gap < -2
          ? `lower by ${formatDec(Math.abs(gap), 1)} percentage points than non-overtime employees in this slice.`
          : `broadly similar to non-overtime employees (${formatSignedPp(gap)} difference) within this filtered cohort.`;

    insights.push({
      id: 'overtime',
      heading: 'Association between overtime and attrition',
      headlineMetric: `${formatSignedPp(gap)} gap`,
      body: `Employees working overtime show a ${formatPct(otYes.attritionRate)} attrition rate (${formatInt(otYes.exits)}/${formatInt(otYes.headcount)}) versus ${formatPct(otNo.attritionRate)} (${formatInt(otNo.exits)}/${formatInt(otNo.headcount)}) among employees not working overtime — ${relationText}`,
    });
  }

  // 5. Satisfaction, work-life balance, manager rating (only quote non-empty comparison pairs)
  const satGap = summary.lowVsHighSatisfaction.lowRate - summary.lowVsHighSatisfaction.highRate;
  const wlbGap = summary.lowVsHighWlb.lowRate - summary.lowVsHighWlb.highRate;
  const mgrGap = summary.lowVsHighManager.lowRate - summary.lowVsHighManager.highRate;

  const formatSentimentPair = (
    name: string,
    split: { lowRate: number; lowN: number; highRate: number; highN: number }
  ): string | null => {
    if (split.lowN === 0 || split.highN === 0) return null;
    return `${name} (${formatPct(split.lowRate)} vs. ${formatPct(split.highRate)}, ${formatSignedPp(split.lowRate - split.highRate)})`;
  };

  const sentimentParts = [
    formatSentimentPair('Job Satisfaction', summary.lowVsHighSatisfaction),
    formatSentimentPair('Manager Rating', summary.lowVsHighManager),
    formatSentimentPair('Work-Life Balance', summary.lowVsHighWlb),
  ].filter((x): x is string => x !== null);

  if (sentimentParts.length > 0) {
    const leadHeadline =
      summary.lowVsHighSatisfaction.lowN > 0
        ? `Low sat. · ${formatPct(summary.lowVsHighSatisfaction.lowRate)}`
        : summary.lowVsHighManager.lowN > 0
          ? `Low mgr. · ${formatPct(summary.lowVsHighManager.lowRate)}`
          : `Low WLB · ${formatPct(summary.lowVsHighWlb.lowRate)}`;

    insights.push({
      id: 'experience',
      heading: 'Workplace satisfaction, balance, and manager ratings',
      headlineMetric: leadHeadline,
      body: `Comparing lower sentiment ratings (scores 1–2) against moderate-to-high ratings (scores 3–5) in this cohort: ${sentimentParts.join('; ')}.`,
    });
  }

  // 6. Pay & promotion gap patterns (with honest level-mix & flat-gap check)
  const ctcRow = summary.cohortComparisons.find((c) => c.key === 'ctc');
  const promoRow = summary.cohortComparisons.find((c) => c.key === 'promo');
  const ctcGapItem = summary.factorGaps.find((f) => f.id === 'ctc_level');
  const payText =
    ctcRow && ctcRow.leftMean !== null && ctcRow.stayedMean !== null && ctcRow.diffMean !== null
      ? Math.abs(ctcRow.diffMean) < 0.05
        ? `Across the selected cohort, exited and retained employees averaged nearly identical annual CTC (₹${formatDec(ctcRow.leftMean)}L vs. ₹${formatDec(ctcRow.stayedMean)}L).`
        : `Across the selected cohort, exited employees averaged ₹${formatDec(ctcRow.leftMean)}L annual CTC versus ₹${formatDec(ctcRow.stayedMean)}L for retained employees (a difference of ${ctcRow.diffMean < 0 ? '−' : '+'}₹${formatDec(Math.abs(ctcRow.diffMean))}L). Because job-level mix influences overall averages, comparing within each job band shows employees paid below their level median had a ${ctcGapItem ? `${formatPct(ctcGapItem.higherRate)} rate versus ${formatPct(ctcGapItem.comparisonRate)} (${formatSignedPp(ctcGapItem.gapPp)})` : 'comparable profile'} at or above median.`
      : 'Compensation data is insufficient in this slice to compare exited and retained averages.';

  const promoText =
    promoRow && promoRow.leftMean !== null && promoRow.stayedMean !== null && promoRow.diffMean !== null
      ? Math.abs(promoRow.diffMean) < 0.15
        ? ` Meanwhile, average promotion gap is broadly similar overall (${formatDec(promoRow.leftMean)} years for exited staff vs. ${formatDec(promoRow.stayedMean)} years for retained staff), indicating that aggregate time-since-promotion alone shows a weaker overall separation than overtime or satisfaction.`
        : ` Meanwhile, exited employees averaged ${formatDec(promoRow.leftMean)} years since their last promotion compared with ${formatDec(promoRow.stayedMean)} years among retained staff (${promoRow.diffMean > 0 ? '+' : '−'}${formatDec(Math.abs(promoRow.diffMean))} years).`
      : '';

  insights.push({
    id: 'pay_promo',
    heading: 'Pay positioning and promotion gap patterns',
    headlineMetric:
      ctcRow && ctcRow.leftMean !== null && ctcRow.stayedMean !== null
        ? `₹${formatDec(ctcRow.leftMean)}L vs ₹${formatDec(ctcRow.stayedMean)}L`
        : ctcRow && ctcRow.leftMean !== null
          ? `Avg ₹${formatDec(ctcRow.leftMean)}L`
          : 'No retained pair',
    body: `${payText}${promoText}`,
  });

  // 7. High-performing employees leaving
  const hpDiff = summary.highPerformerRate - summary.attritionRate;
  const hpDeptTop = [...summary.byDepartment]
    .filter((d) => d.highPerformerExits > 0)
    .sort((a, b) => b.highPerformerExits - a.highPerformerExits)[0];
  const hpReasonTop = formatTiedReasons(summary.reasonsHighPerformer);

  insights.push({
    id: 'high_performers',
    heading: 'High-performer attrition (Rating 4 or 5)',
    headlineMetric:
      summary.highPerformerTotal > 0
        ? `${plural(summary.highPerformerExits, 'exit')} · ${formatPct(summary.highPerformerRate)}`
        : 'No rated staff',
    body:
      summary.highPerformerTotal === 0
        ? 'No employees with Performance Rating 4 or 5 fall inside the currently selected filter slice.'
        : `Of ${plural(summary.highPerformerTotal, 'high performer')} in this slice, ${formatInt(summary.highPerformerExits)} exited — a ${formatPct(summary.highPerformerRate)} rate (${formatSignedPp(hpDiff)} compared with the ${formatPct(summary.attritionRate)} overall rate, and ${formatPct(summary.highPerformerShareOfExits)} of all exits).${hpDeptTop ? ` The largest count of high-performer departures occurred in ${hpDeptTop.label} (${plural(hpDeptTop.highPerformerExits, 'exit')}, ${formatPct(hpDeptTop.highPerformerRate)} of its high performers).` : ''}${hpReasonTop.leadCount > 0 ? ` Most frequently recorded reason among departing high performers: ${hpReasonTop.summaryText}.` : ''}`,
  });

  // 8. Most frequently recorded exit reasons (distinguishing voluntary vs involuntary + handling ties)
  const volTop = formatTiedReasons(summary.reasonsVoluntary);
  const allTop = formatTiedReasons(summary.reasonsAll);
  const nextVolReasons = summary.reasonsVoluntary
    .filter((r) => r.count < volTop.leadCount)
    .slice(0, 2)
    .map((r) => `${r.reason} (${formatInt(r.count)}, ${formatPct(r.share)})`);

  let reasonBody = '';
  let reasonMetric = '';
  if (filters.attritionType === 'Involuntary') {
    const involTop = formatTiedReasons(summary.reasonsInvoluntary);
    reasonMetric = `${involTop.leadLabel} · ${formatInt(involTop.leadCount)}`;
    reasonBody = `Among ${plural(summary.involuntaryExits, 'involuntary separation')}, the most frequent classification is ${involTop.summaryText}. Because these are employer-initiated exits, they should be reviewed separately from voluntary retention sentiment.`;
  } else if (summary.reasonsVoluntary.length > 0) {
    reasonMetric = `${volTop.leadLabel} · ${formatInt(volTop.leadCount)}`;
    reasonBody = `Within voluntary exits (${plural(summary.voluntaryExits, 'departure')}), the leading recorded reason is ${volTop.summaryText}${nextVolReasons.length > 0 ? `, followed by ${nextVolReasons.join(' and ')}` : ''}.${summary.involuntaryExits > 0 ? ` Separately, ${plural(summary.involuntaryExits, 'involuntary exit')} (${formatPct(summary.involuntaryShareOfExits)} of total exits) ${summary.involuntaryExits === 1 ? 'is' : 'are'} recorded primarily under Performance / restructuring.` : ''}`;
  } else {
    reasonMetric = `${allTop.leadLabel} · ${formatInt(allTop.leadCount)}`;
    reasonBody = `The most frequently recorded exit reason is ${allTop.summaryText}.`;
  }

  insights.push({
    id: 'reasons',
    heading: 'Most frequently recorded exit reasons',
    headlineMetric: reasonMetric,
    body: reasonBody,
  });

  // Section C: 3 Dynamic, Practical HR Recommendations ranked by observed signal strength
  const topDeptsList = summary.byDepartment
    .filter((d) => d.attritionRate >= summary.attritionRate && d.exits > 0)
    .slice(0, 3)
    .map((d) => d.label);
  const scopeDeptsText =
    topDeptsList.length > 0 ? topDeptsList.join(', ') : summary.byDepartment.slice(0, 2).map((d) => d.label).join(', ') || 'selected departments';

  const topLevelsList = [...summary.byJobLevel]
    .filter((l) => l.exits > 0)
    .sort((a, b) => b.attritionRate - a.attritionRate)
    .slice(0, 2)
    .map((l) => l.label);
  const scopeLevelsText = topLevelsList.length > 0 ? topLevelsList.join(' and ') : 'all active job levels';

  const reasonCount = (label: string) =>
    summary.reasonsVoluntary.find((r) => r.reason.toLowerCase() === label.toLowerCase())?.count ?? 0;

  interface ScoredRec {
    score: number;
    item: Omit<RecommendationItem, 'rank'>;
  }

  const candidates: ScoredRec[] = [];

  // Candidate 1: Overtime & Workload Rebalancing
  if (otYes && otNo) {
    const gap = otYes.attritionRate - otNo.attritionRate;
    const wlbReasonCnt = reasonCount('Work-life balance');
    const highOtDepts = [...summary.byDepartment]
      .filter((d) => d.headcount >= 5)
      .sort((a, b) => b.overtimeShare - a.overtimeShare)
      .slice(0, 2)
      .map((d) => `${d.label} (${formatPct(d.overtimeShare)} overtime)`);

    candidates.push({
      score: Math.max(0, gap) * 1.4 + (wlbGap > 0 ? wlbGap * 0.4 : 0) + (wlbReasonCnt / Math.max(1, summary.totalExits)) * 20,
      item: {
        id: 'rec-overtime',
        title: 'Rebalance sustained overtime and shift capacity in high-pressure functions',
        priorityBasis:
          gap >= 5
            ? `Strongest workload signal · ${formatSignedPp(gap)} overtime attrition gap`
            : gap > 0
              ? `Observed workload difference · ${formatSignedPp(gap)} overtime attrition gap`
              : `Preventive workload hygiene · ${formatSignedPp(gap)} overtime difference in slice`,
        whatToDo:
          'Audit peak-hour staffing, redistribute recurring after-hours queues through rotating rosters or flex capacity, introduce soft monthly overtime thresholds with team-level escalations, and expand predictable hybrid/flex scheduling where role operations permit.',
        whyRequired:
          `Employees logging regular overtime show a ${formatPct(otYes.attritionRate)} attrition rate versus ${formatPct(otNo.attritionRate)} among peers without overtime (${formatSignedPp(gap)}).${summary.lowVsHighWlb.lowN > 0 ? ` Low Work-Life Balance ratings (1–2) show ${formatPct(summary.lowVsHighWlb.lowRate)} attrition` : ''}${wlbReasonCnt > 0 ? `${summary.lowVsHighWlb.lowN > 0 ? ', and ' : ' '}${plural(wlbReasonCnt, 'voluntary exit')} cited Work-life balance` : ''}${summary.lowVsHighWlb.lowN > 0 || wlbReasonCnt > 0 ? '.' : ''}`,
        aggregateScope: `Team-level capacity cohorts across ${scopeDeptsText}, prioritizing ${scopeLevelsText}${highOtDepts.length > 0 ? ` — alongside high overtime-share groups such as ${highOtDepts.join(' and ')}` : ''}.`,
        howToMeasure:
          'Track quarterly share of teams regularly logging overtime, monitor pulse Work-Life Balance scores (1–5 scale), and compare rolling voluntary attrition between high-overtime and standard-hours cohorts.',
        suggestedKpi: 'Overtime cohort voluntary attrition rate & % of workforce on recurring overtime',
        currentBaseline: `${formatPct(otYes.attritionRate)} attrition in overtime group · ${formatPct((otYes.headcount / Math.max(1, otYes.headcount + otNo.headcount)) * 100)} on overtime`,
      },
    });
  }

  // Candidate 2: Manager Enablement & Coaching
  {
    const mgrReasonCnt = reasonCount('Manager relationship');
    const score =
      Math.max(0, mgrGap) * 1.15 +
      (satGap > 0 ? satGap * 0.25 : 0) +
      (mgrReasonCnt / Math.max(1, summary.totalExits)) * 32;
    candidates.push({
      score,
      item: {
        id: 'rec-manager',
        title: 'Launch structured people-manager enablement and quarterly feedback cadences',
        priorityBasis:
          mgrReasonCnt > 0
            ? `${plural(mgrReasonCnt, 'voluntary exit')} citing manager relationship · ${formatSignedPp(mgrGap)} rating gap`
            : `${formatSignedPp(mgrGap)} manager-rating attrition difference`,
        whatToDo:
          'Equip first-line and mid-level managers with practical training in structured 1:1 check-ins, fair workload allocation, developmental feedback, and stay interviews. Introduce anonymous upward team pulse surveys evaluated strictly at the team-aggregate level to guide coaching support.',
        whyRequired:
          `${summary.lowVsHighManager.lowN > 0 && summary.lowVsHighManager.highN > 0 ? `Lower Manager Ratings (scores 1–2) are associated with ${formatPct(summary.lowVsHighManager.lowRate)} attrition compared with ${formatPct(summary.lowVsHighManager.highRate)} for scores 3–5 (${formatSignedPp(mgrGap)})` : 'Manager support ratings provide an important leading indicator of team retention'}${mgrReasonCnt > 0 ? `, and Manager relationship was recorded in ${plural(mgrReasonCnt, 'voluntary exit')} (${formatPct((mgrReasonCnt / Math.max(1, summary.voluntaryExits)) * 100)} of voluntary exits)` : ''}.`,
        aggregateScope: `Aggregate L3 Manager and L4 Senior Manager cohorts leading ${scopeDeptsText} teams — particularly those managing large ${scopeLevelsText} spans of control. Support should be program-wide, not punitive against individuals.`,
        howToMeasure:
          'Measure upward manager effectiveness survey scores semi-annually, share of employees rating Manager Rating 1–2, participation in coaching workshops, and voluntary exit-reason share citing manager relationships.',
        suggestedKpi: '% of teams with Manager Rating ≥ 4 & share of voluntary exits citing manager relationship',
        currentBaseline: `${summary.lowVsHighManager.lowN > 0 ? `${formatPct(summary.lowVsHighManager.lowRate)} attrition in 1–2 rating band` : 'No 1–2 ratings in slice'} · ${plural(mgrReasonCnt, 'voluntary exit')} citing manager relationship`,
      },
    });
  }

  // Candidate 3: Targeted Pay Benchmarking & Career-Band Clarity
  {
    const payReasonCnt = reasonCount('Better pay');
    const growthReasonCnt = reasonCount('Career growth');
    const ctcGap = ctcGapItem?.gapPp ?? 0;
    const score =
      (payReasonCnt / Math.max(1, summary.totalExits)) * 34 +
      (growthReasonCnt / Math.max(1, summary.totalExits)) * 12 +
      Math.max(0, ctcGap) * 1.1 +
      (summary.highPerformerTotal > 0 && summary.highPerformerRate >= summary.attritionRate ? 6 : 2);

    candidates.push({
      score,
      item: {
        id: 'rec-pay-career',
        title: 'Run market pay-band benchmarking and transparent progression reviews for high-exit levels',
        priorityBasis:
          payReasonCnt > 0
            ? `${plural(payReasonCnt, 'voluntary exit')} citing better pay · ${plural(summary.highPerformerExits, 'high-performer exit')}`
            : `Level-band pay variance (${formatSignedPp(ctcGap)})`,
        whatToDo:
          'Conduct external compensation benchmarking focused on role families with the largest exit volumes, tighten internal pay-band parity where cohorts sit below band median, publish transparent skill-and-milestone criteria for L1→L2 and L2→L3 progression, and differentiate merit/retention pools for high-performing cohorts (Rating 4–5).',
        whyRequired:
          `${payReasonCnt > 0 ? `Better pay was cited in ${plural(payReasonCnt, 'voluntary exit')} (${formatPct((payReasonCnt / Math.max(1, summary.voluntaryExits)) * 100)} of voluntary exits)` : 'Compensation positioning varies across career bands'}${growthReasonCnt > 0 ? `, alongside ${plural(growthReasonCnt, 'exit')} citing Career growth` : ''}.${summary.highPerformerTotal > 0 ? ` Additionally, ${plural(summary.highPerformerExits, 'high performer')} (Rating 4–5) exited at a ${formatPct(summary.highPerformerRate)} rate` : ''}${ctcGapItem ? `${summary.highPerformerTotal > 0 ? ', and ' : ' '}employees below their job-level median CTC exited at ${formatPct(ctcGapItem.higherRate)} vs. ${formatPct(ctcGapItem.comparisonRate)} at or above median` : ''}${summary.highPerformerTotal > 0 || ctcGapItem ? '.' : ''}`,
        aggregateScope: `Aggregate ${scopeLevelsText} pay bands across ${scopeDeptsText}${summary.highPerformerTotal > 0 ? `, plus high-performer cohorts (Performance Rating 4–5)` : ''}${summary.byLocation.length > 0 ? ` in key hubs (${summary.byLocation.slice(0, 2).map((l) => l.label).join(', ')})` : ''}.`,
        howToMeasure:
          'Compare compa-ratio alignment before and after the review cycle, track offer-decline and exit-survey shares citing pay or career growth, and monitor rolling 12-month retention among Rating 4–5 performers.',
        suggestedKpi: 'High-performer retention rate (Rating 4–5) & % of voluntary exits citing pay/career growth',
        currentBaseline: `${summary.highPerformerTotal > 0 ? `${formatPct(100 - summary.highPerformerRate)} high-performer retention` : 'No rated high performers in slice'} · ${formatInt(payReasonCnt)} Better pay / ${formatInt(growthReasonCnt)} Career growth exits`,
      },
    });
  }

  // Candidate 4: Early-Tenure Enablement
  const tenureGap = summary.factorGaps.find((f) => f.id === 'tenure')?.gapPp ?? 0;
  candidates.push({
    score: Math.max(0, tenureGap) * 1.2 + Math.max(0, satGap) * 0.6,
    item: {
      id: 'rec-onboarding',
      title: 'Strengthen 90-day onboarding, role realism, and first-year check-ins',
      priorityBasis: `${formatSignedPp(tenureGap)} early-tenure (<2 yrs) attrition difference`,
      whatToDo:
        'Refresh realistic job previews during hiring, formalize structured 30-60-90-day onboarding milestones with peer buddies, and conduct aggregate pulse check-ins at 60 and 180 days to surface role-fit or training friction early.',
      whyRequired:
        `Employees with under 2 years of tenure exhibit a ${formatSignedPp(tenureGap)} difference relative to peers with 2+ years${summary.lowVsHighSatisfaction.lowN > 0 ? `, while Job Satisfaction scores of 1–2 correspond to ${formatPct(summary.lowVsHighSatisfaction.lowRate)} attrition` : ''}.`,
      aggregateScope: `Incoming and under-2-year cohorts at ${scopeLevelsText} across ${scopeDeptsText}.`,
      howToMeasure:
        'Review 6-month and 12-month cohort survival rates, onboarding completion, and early-tenure pulse satisfaction quarterly.',
      suggestedKpi: '12-month new-hire retention rate & 6-month Job Satisfaction score (1–5)',
      currentBaseline: `Avg. tenure at exit: ${formatDec(summary.avgTenureLeft)} yrs${summary.lowVsHighSatisfaction.lowN > 0 ? ` · Low-satisfaction attrition: ${formatPct(summary.lowVsHighSatisfaction.lowRate)}` : ''}`,
    },
  });

  // Candidate 5: Involuntary separation governance (when Attrition Type = Involuntary)
  if (filters.attritionType === 'Involuntary' && summary.involuntaryExits > 0) {
    candidates.push({
      score: 95,
      item: {
        id: 'rec-involuntary',
        title: 'Calibrate performance support plans and separate restructuring metrics from hiring fit',
        priorityBasis: `Focused on ${plural(summary.involuntaryExits, 'involuntary separation')}`,
        whatToDo:
          'Split the combined "Performance / restructuring" exit code into two distinct categories so leadership can separate role-redundancy actions from performance separations. Pair this with calibrated pre-separation coaching standards and structured role-expectation scorecards.',
        whyRequired:
          `This filtered view covers ${plural(summary.involuntaryExits, 'involuntary separation')} (${formatPct(summary.attritionRate)} of the ${formatInt(summary.totalHeadcount)}-person cohort). Because performance and restructuring exits share one label in the current schema, root workforce planning signals cannot be isolated reliably.`,
        aggregateScope: `Aggregate HR governance and workforce-planning processes across ${scopeDeptsText} and ${scopeLevelsText}.`,
        howToMeasure:
          'Track taxonomy separation completeness (% of exits coded specifically), post-hire quality indicators at 6–12 months, and year-over-year involuntary separation rate.',
        suggestedKpi: 'Involuntary separation rate & % of involuntary exits with distinct sub-reason coding',
        currentBaseline: `${formatPct(summary.attritionRate)} involuntary rate (${plural(summary.involuntaryExits, 'exit')})`,
      },
    });
  }

  const recommendations: RecommendationItem[] = candidates
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((c, idx) => ({ ...c.item, rank: idx + 1 }));

  return {
    scopeSummary,
    executiveOneLiner,
    contextParagraphs,
    insights,
    recommendations,
    sampleSizeCaution,
  };
}
