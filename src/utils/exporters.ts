import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { AnalyticsSummary, DynamicStory, REQUIRED_COLUMNS } from '../types/hr';
import { formatDec, formatInt, formatPct, formatSignedPp } from './analytics';
import { ETHICAL_RULES } from './dataParser';

function slugifyScope(labels: string[]): string {
  if (labels.length === 0) return 'full-dataset';
  return labels
    .map((l) => l.split(':')[1]?.trim() ?? l)
    .join('_')
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

function todayStamp(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  let str = String(value);
  // Neutralize CSV formula injection in spreadsheet software
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadFilteredCsv(summary: AnalyticsSummary): void {
  const header = REQUIRED_COLUMNS.join(',');
  const lines = summary.exportRecords.map((rec) =>
    REQUIRED_COLUMNS.map((col) => escapeCsvCell(rec[col])).join(',')
  );
  const csvContent = `\uFEFF${header}\r\n${lines.join('\r\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const filename = `attritionlens_filtered_${slugifyScope(summary.activeFilterLabels)}_${todayStamp()}.csv`;
  triggerDownload(blob, filename);
}

export function downloadSummaryBrief(
  summary: AnalyticsSummary,
  story: DynamicStory,
  sourceName: string
): void {
  const divider = '========================================================================';
  const subDivider = '------------------------------------------------------------------------';

  const lines: string[] = [
    divider,
    'ATTRITIONLENS: HR ATTRITION STORY DESK',
    'The Attrition Story: What Happened, Why It Matters and What HR Should Do',
    divider,
    `Dataset Source : ${sourceName}`,
    `Active Filters : ${story.scopeSummary}`,
    `Exit Window    : ${summary.dateRangeLabel}`,
    `Generated On   : ${new Date().toLocaleString('en-IN')}`,
    '',
    'KEY PERFORMANCE INDICATORS',
    subDivider,
    `Total Base Headcount            : ${formatInt(summary.totalHeadcount)}`,
    `Selected Employee Exits         : ${formatInt(summary.totalExits)}`,
    `Attrition Rate                  : ${formatPct(summary.attritionRate, 2)} (${formatInt(summary.totalExits)} / ${formatInt(summary.totalHeadcount)} x 100)`,
    `Average Tenure at Exit          : ${formatDec(summary.avgTenureLeft)} years (Retained avg: ${formatDec(summary.avgTenureStayed)} years)`,
    `Voluntary Exits                 : ${formatInt(summary.voluntaryExits)} (${formatPct(summary.voluntaryShareOfExits)} of exits | ${formatPct(summary.voluntaryRateOfHeadcount)} of headcount)`,
    `Involuntary Exits               : ${formatInt(summary.involuntaryExits)} (${formatPct(summary.involuntaryShareOfExits)} of exits | ${formatPct(summary.involuntaryRateOfHeadcount)} of headcount)`,
    `High-Performer Exits (4 or 5)   : ${formatInt(summary.highPerformerExits)} of ${formatInt(summary.highPerformerTotal)} (${formatPct(summary.highPerformerRate)} rate | ${formatPct(summary.highPerformerShareOfExits)} of exits)`,
    '',
    'DEPARTMENT SNAPSHOT',
    subDivider,
    ...summary.byDepartment.map(
      (d) =>
        `${d.label.padEnd(20)} | Headcount: ${String(d.headcount).padStart(4)} | Exits: ${String(d.exits).padStart(3)} | Rate: ${formatPct(d.attritionRate).padStart(6)} (${formatSignedPp(d.diffFromOverall)}) | HP Exits: ${d.highPerformerExits}`
    ),
    '',
    'A. CONTEXT',
    subDivider,
    ...story.contextParagraphs.flatMap((p) => [p, '']),
    ...(story.sampleSizeCaution ? [`Note: ${story.sampleSizeCaution}`, ''] : []),
    'B. INSIGHT',
    subDivider,
    ...(story.insights.length > 0
      ? story.insights.flatMap((ins, i) => [
          `${i + 1}. ${ins.heading} [${ins.headlineMetric}]`,
          `   ${ins.body}`,
          '',
        ])
      : ['No exit records are available in the active filter selection to derive comparative insights.', '']),
    'C. ACTION — TOP HR RECOMMENDATIONS',
    subDivider,
    ...(story.recommendations.length > 0
      ? story.recommendations.flatMap((rec) => [
          `Action ${rec.rank}: ${rec.title}`,
          `  Priority Basis  : ${rec.priorityBasis}`,
          `  What HR should do: ${rec.whatToDo}`,
          `  Why required    : ${rec.whyRequired}`,
          `  Aggregate scope : ${rec.aggregateScope}`,
          `  How to measure  : ${rec.howToMeasure}`,
          `  Suggested KPI   : ${rec.suggestedKpi}`,
          `  Current baseline: ${rec.currentBaseline}`,
          '',
        ])
      : ['No targeted departure recommendations are generated because there are zero exits in the active filter selection.', '']),
    'BUSINESS & ETHICAL GUARDRAILS',
    subDivider,
    ...ETHICAL_RULES.map((rule) => `- ${rule}`),
    '',
  ];

  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8;' });
  const filename = `attritionlens_summary_${slugifyScope(summary.activeFilterLabels)}_${todayStamp()}.txt`;
  triggerDownload(blob, filename);
}

// Replace non-WinAnsi symbols like ₹ and — safely for built-in jsPDF Helvetica
function pdfText(input: string): string {
  return input
    .replace(/₹/g, 'INR ')
    .replace(/—/g, ' - ')
    .replace(/–/g, '-')
    .replace(/×/g, 'x')
    .replace(/÷/g, '/')
    .replace(/·/g, '|')
    .replace(/−/g, '-')
    .replace(/→/g, '->')
    .replace(/≥/g, '>=')
    .replace(/≤/g, '<=')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'");
}

export function downloadStoryPdf(
  summary: AnalyticsSummary,
  story: DynamicStory,
  sourceName: string
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 42;
  const contentWidth = pageWidth - margin * 2;
  let y = 0;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 48) {
      doc.addPage();
      y = 48;
    }
  };

  // Header band
  doc.setFillColor(15, 27, 45);
  doc.rect(0, 0, pageWidth, 108, 'F');
  doc.setTextColor(191, 219, 254);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('ATTRITIONLENS  |  HR ATTRITION STORY DESK  |  BENNETT UNIVERSITY (MBBA3070L)', margin, 32);

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  const titleLines = doc.splitTextToSize(
    'The Attrition Story: What Happened, Why It Matters and What HR Should Do',
    contentWidth
  );
  doc.text(titleLines, margin, 54);

  doc.setTextColor(203, 213, 225);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    pdfText(`Scope: ${story.scopeSummary}`),
    margin,
    92,
    { maxWidth: contentWidth }
  );

  y = 128;

  // Source meta row
  doc.setTextColor(100, 116, 139);
  doc.setFontSize(8.5);
  doc.text(
    pdfText(`Source: ${sourceName}   |   Exit Window: ${summary.dateRangeLabel}   |   Exported: ${todayStamp()}`),
    margin,
    y,
    { maxWidth: contentWidth }
  );
  y += 18;

  // KPI Summary Table
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    theme: 'grid',
    headStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 27, 45],
      fontStyle: 'bold',
      fontSize: 8.5,
      lineColor: [203, 213, 225],
      lineWidth: 0.5,
    },
    bodyStyles: {
      textColor: [15, 27, 45],
      fontSize: 9,
      lineColor: [226, 232, 240],
      lineWidth: 0.5,
      cellPadding: 6,
    },
    head: [['Key Metric', 'Value', 'Benchmark / Detail']],
    body: [
      ['Total Headcount (Base Cohort)', formatInt(summary.totalHeadcount), pdfText(`${formatInt(summary.retainedCount)} retained employees`)],
      ['Total Selected Exits', formatInt(summary.totalExits), pdfText(`Formula base: ${formatInt(summary.totalHeadcount)} records`)],
      ['Attrition Rate', formatPct(summary.attritionRate, 2), pdfText(`(${formatInt(summary.totalExits)} / ${formatInt(summary.totalHeadcount)}) x 100`)],
      ['Average Tenure of Exits', `${formatDec(summary.avgTenureLeft)} yrs`, pdfText(`Retained avg: ${formatDec(summary.avgTenureStayed)} yrs | Median exit: ${formatDec(summary.medianTenureLeft)} yrs`)],
      ['Voluntary Exits', formatInt(summary.voluntaryExits), pdfText(`${formatPct(summary.voluntaryShareOfExits)} of exits | ${formatPct(summary.voluntaryRateOfHeadcount)} of headcount`)],
      ['Involuntary Exits', formatInt(summary.involuntaryExits), pdfText(`${formatPct(summary.involuntaryShareOfExits)} of exits | ${formatPct(summary.involuntaryRateOfHeadcount)} of headcount`)],
      ['High-Performer Exits (Rating 4-5)', formatInt(summary.highPerformerExits), pdfText(`${formatPct(summary.highPerformerRate)} of ${formatInt(summary.highPerformerTotal)} high performers | ${formatPct(summary.highPerformerShareOfExits)} of exits`)],
    ],
  });

  y = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 180;
  y += 22;

  const renderSectionTitle = (kicker: string, title: string) => {
    ensureSpace(46);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.75);
    doc.line(margin, y, pageWidth - margin, y);
    y += 14;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(29, 78, 216);
    doc.text(kicker.toUpperCase(), margin, y);
    y += 15;
    doc.setFontSize(13);
    doc.setTextColor(15, 27, 45);
    doc.text(pdfText(title), margin, y);
    y += 14;
  };

  // A. CONTEXT
  renderSectionTitle('Section A', 'Context: What Happened');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  for (const para of story.contextParagraphs) {
    const lines = doc.splitTextToSize(pdfText(para), contentWidth);
    ensureSpace(lines.length * 13 + 8);
    doc.text(lines, margin, y);
    y += lines.length * 13 + 7;
  }

  if (story.sampleSizeCaution) {
    const lines = doc.splitTextToSize(pdfText(story.sampleSizeCaution), contentWidth - 16);
    ensureSpace(lines.length * 12 + 18);
    doc.setFillColor(254, 243, 199);
    doc.rect(margin, y, contentWidth, lines.length * 12 + 12, 'F');
    doc.setTextColor(146, 64, 14);
    doc.setFontSize(8.5);
    doc.text(lines, margin + 8, y + 14);
    y += lines.length * 12 + 20;
  }

  // B. INSIGHT
  y += 8;
  renderSectionTitle('Section B', 'Insight: Key Patterns Observed in the Data');
  for (let i = 0; i < story.insights.length; i++) {
    const ins = story.insights[i];
    const headingText = pdfText(`${i + 1}. ${ins.heading}`);
    const metricText = pdfText(ins.headlineMetric);
    const bodyLines = doc.splitTextToSize(pdfText(ins.body), contentWidth);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    const headingW = doc.getTextWidth(headingText);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    const metricW = doc.getTextWidth(metricText);
    const wrapMetric = headingW + metricW + 16 > contentWidth;

    ensureSpace(bodyLines.length * 12.5 + (wrapMetric ? 36 : 24));
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 27, 45);
    doc.text(headingText, margin, y);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(190, 18, 60);
    if (wrapMetric) {
      y += 11.5;
      doc.text(metricText, margin, y, { maxWidth: contentWidth });
    } else {
      doc.text(metricText, pageWidth - margin, y, { align: 'right' });
    }
    y += 13;
    doc.setFontSize(9);
    doc.setTextColor(51, 65, 85);
    doc.text(bodyLines, margin, y);
    y += bodyLines.length * 12.5 + 9;
  }
  if (story.insights.length === 0) {
    ensureSpace(20);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text('No exit records are available in the active filter selection to derive comparative insights.', margin, y);
    y += 16;
  }

  // Department Breakdown Table
  if (summary.byDepartment.length > 0) {
    ensureSpace(120);
    y += 6;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 27, 45);
    doc.text('Department-wise Attrition Summary', margin, y);
    y += 8;
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      theme: 'striped',
      headStyles: { fillColor: [15, 27, 45], textColor: [255, 255, 255], fontSize: 8 },
      bodyStyles: { fontSize: 8, textColor: [30, 41, 59], cellPadding: 4.5 },
      columnStyles: {
        1: { halign: 'right' },
        2: { halign: 'right' },
        3: { halign: 'right' },
        4: { halign: 'right' },
        5: { halign: 'right' },
        6: { halign: 'right' },
      },
      head: [['Department', 'Headcount', 'Exits', 'Rate', 'vs. Avg', 'Vol / Invol', 'HP Exits', 'Top Reason']],
      body: summary.byDepartment.map((d) => [
        pdfText(d.label),
        formatInt(d.headcount),
        formatInt(d.exits),
        formatPct(d.attritionRate),
        pdfText(formatSignedPp(d.diffFromOverall)),
        `${d.voluntaryExits} / ${d.involuntaryExits}`,
        formatInt(d.highPerformerExits),
        pdfText(d.topExitReason),
      ]),
    });
    y = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 120;
    y += 18;
  }

  // C. ACTION
  renderSectionTitle('Section C', 'Action: Recommended HR Priorities');
  for (const rec of story.recommendations) {
    ensureSpace(135);
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      theme: 'grid',
      headStyles: {
        fillColor: [241, 245, 249],
        textColor: [15, 27, 45],
        fontStyle: 'bold',
        fontSize: 9.2,
        cellPadding: 6,
      },
      bodyStyles: {
        fontSize: 8.5,
        textColor: [51, 65, 85],
        cellPadding: 5,
        lineColor: [226, 232, 240],
      },
      columnStyles: {
        0: { cellWidth: 118, fontStyle: 'bold', textColor: [15, 27, 45] },
      },
      head: [[{ content: pdfText(`Priority ${rec.rank}: ${rec.title}`), colSpan: 2 }]],
      body: [
        ['What HR should do', pdfText(rec.whatToDo)],
        ['Why it is required', pdfText(rec.whyRequired)],
        ['Aggregate scope', pdfText(rec.aggregateScope)],
        ['How to measure success', pdfText(rec.howToMeasure)],
        ['Suggested KPI', pdfText(`${rec.suggestedKpi} (Baseline: ${rec.currentBaseline})`)],
      ],
    });
    y = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 120;
    y += 12;
  }
  if (story.recommendations.length === 0) {
    ensureSpace(20);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(
      'No targeted departure recommendations are generated because there are zero exits in the active filter selection.',
      margin,
      y,
      { maxWidth: contentWidth }
    );
    y += 16;
  }

  // Ethical & methodological disclosure
  ensureSpace(96);
  y += 6;
  doc.setDrawColor(203, 213, 225);
  doc.line(margin, y, pageWidth - margin, y);
  y += 14;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text('METHODOLOGICAL & ETHICAL DISCLOSURE', margin, y);
  y += 12;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  for (const rule of ETHICAL_RULES) {
    const lines = doc.splitTextToSize(pdfText(`- ${rule}`), contentWidth);
    ensureSpace(lines.length * 10 + 4);
    doc.text(lines, margin, y);
    y += lines.length * 10 + 2.5;
  }

  // Footer with page numbers
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(pdfText(`AttritionLens: HR Attrition Story Desk  |  ${sourceName}`), margin, pageHeight - 22);
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin, pageHeight - 22, { align: 'right' });
  }

  const filename = `attritionlens_story_report_${slugifyScope(summary.activeFilterLabels)}_${todayStamp()}.pdf`;
  doc.save(filename);
}
