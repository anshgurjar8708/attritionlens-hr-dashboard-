import { Download, FileSpreadsheet, FileText, Table2 } from 'lucide-react';
import { AnalyticsSummary, DynamicStory } from '../../types/hr';
import { formatDec, formatInt, formatPct } from '../../utils/analytics';
import { ETHICAL_RULES } from '../../utils/dataParser';
import { EmptyCohortState } from '../ChartHelpers';

interface StoryDeskViewProps {
  summary: AnalyticsSummary;
  story: DynamicStory;
  sourceName: string;
  onExportPdf: () => void;
  onExportCsv: () => void;
  onExportSummary: () => void;
  onResetFilters: () => void;
}

export function StoryDeskView({
  summary,
  story,
  sourceName,
  onExportPdf,
  onExportCsv,
  onExportSummary,
  onResetFilters,
}: StoryDeskViewProps) {
  if (summary.totalHeadcount === 0) {
    return <EmptyCohortState onReset={onResetFilters} />;
  }

  return (
    <article className="mx-auto max-w-5xl space-y-6">
      {/* Editorial Header */}
      <header className="rounded-lg border border-[#E2E6EC] bg-white p-6 sm:p-8">
        <p className="text-xs font-medium text-[#1D4ED8]">
          Executive Business Storytelling Brief · Context → Insight → Action
        </p>
        <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#0F1B2D] sm:text-3xl">
          The Attrition Story: What Happened, Why It Matters and What HR Should Do
        </h1>
        <p className="mt-3 text-xs leading-relaxed text-slate-500">
          Active scope: <span className="font-medium text-slate-700">{story.scopeSummary}</span> · Window:{' '}
          <span className="tabular-nums">{summary.dateRangeLabel}</span> · Source: {sourceName}
        </p>

        {/* Direct Export Toolbar */}
        <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t border-slate-100 pt-5">
          <button
            type="button"
            onClick={onExportPdf}
            className="inline-flex h-10 items-center gap-2 rounded-md bg-[#0F1B2D] px-4 text-xs font-medium text-white transition-colors hover:bg-[#1E2E47] whitespace-nowrap"
          >
            <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Download Story Report (PDF)</span>
          </button>
          <button
            type="button"
            onClick={onExportSummary}
            className="inline-flex h-10 items-center gap-2 rounded-md border border-[#CBD5E1] bg-white px-4 text-xs font-medium text-[#0F1B2D] transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 shrink-0 text-[#1D4ED8]" aria-hidden="true" />
            <span>Export KPI &amp; Insights Summary</span>
          </button>
          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex h-10 items-center gap-2 rounded-md border border-[#CBD5E1] bg-white px-4 text-xs font-medium text-[#0F1B2D] transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            <Table2 className="h-3.5 w-3.5 shrink-0 text-slate-600" aria-hidden="true" />
            <span>
              Download Filtered CSV ({formatInt(summary.exportRecords.length)})
            </span>
          </button>
        </div>

        {/* Clean chapter jump links */}
        <nav
          aria-label="Story sections"
          className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-slate-100 pt-4 text-xs font-medium text-slate-600"
        >
          <a href="#story-context" className="hover:text-[#0F1B2D] hover:underline whitespace-nowrap">
            A. Context
          </a>
          <a href="#story-insight" className="hover:text-[#0F1B2D] hover:underline whitespace-nowrap">
            B. Insight ({story.insights.length})
          </a>
          <a href="#story-action" className="hover:text-[#0F1B2D] hover:underline whitespace-nowrap">
            C. Action ({story.recommendations.length})
          </a>
          <a href="#story-ethics" className="hover:text-[#0F1B2D] hover:underline whitespace-nowrap">
            Ethical &amp; Methodological Note
          </a>
        </nav>
      </header>

      {story.sampleSizeCaution && (
        <div className="rounded-md bg-amber-50 px-5 py-3.5 text-xs leading-relaxed text-amber-900">
          {story.sampleSizeCaution}
        </div>
      )}

      {/* A. CONTEXT */}
      <section
        id="story-context"
        className="scroll-mt-20 rounded-lg border border-[#E2E6EC] bg-white p-6 sm:p-8"
      >
        <p className="text-xs font-semibold text-[#1D4ED8]">A. Context</p>
        <h2 className="mt-1 font-display text-xl font-bold tracking-tight text-[#0F1B2D]">
          Overall Employee Attrition Situation
        </h2>

        {/* Compact inline evidence strip adjacent to narrative */}
        <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 border-y border-slate-100 py-4 text-xs sm:grid-cols-5 tabular-nums">
          <div>
            <dt className="text-slate-500">Headcount</dt>
            <dd className="mt-0.5 font-mono text-lg font-semibold text-[#0F1B2D]">
              {formatInt(summary.totalHeadcount)}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Selected exits</dt>
            <dd className="mt-0.5 font-mono text-lg font-semibold text-[#0F1B2D]">
              {formatInt(summary.totalExits)}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Attrition rate</dt>
            <dd className="mt-0.5 font-mono text-lg font-semibold text-[#BE123C]">
              {formatPct(summary.attritionRate)}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Voluntary share</dt>
            <dd className="mt-0.5 font-mono text-lg font-semibold text-[#0F1B2D]">
              {summary.totalExits > 0 ? formatPct(summary.voluntaryShareOfExits) : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Avg. exit tenure</dt>
            <dd className="mt-0.5 font-mono text-lg font-semibold text-[#0F1B2D]">
              {summary.avgTenureLeft !== null ? `${formatDec(summary.avgTenureLeft, 2)} yrs` : '—'}
            </dd>
          </div>
        </dl>

        <div className="mt-5 max-w-3xl space-y-4 text-[15px] leading-[1.7] text-slate-700">
          {story.contextParagraphs.map((paragraph, idx) => (
            <p key={idx}>{paragraph}</p>
          ))}
        </div>
      </section>

      {/* B. INSIGHT */}
      <section
        id="story-insight"
        className="scroll-mt-20 rounded-lg border border-[#E2E6EC] bg-white p-6 sm:p-8"
      >
        <p className="text-xs font-semibold text-[#BE123C]">B. Insight</p>
        <h2 className="mt-1 font-display text-xl font-bold tracking-tight text-[#0F1B2D]">
          Key Patterns Observed Across the Workforce
        </h2>
        <p className="mt-1.5 text-xs text-slate-500">
          Findings describe observed associations in the currently selected cohort and automatically recalculate whenever filters change.
        </p>

        {story.insights.length === 0 ? (
          <p className="mt-6 text-sm text-slate-500">
            No exit records fall inside the current filter selection. Reset filters to generate comparative insights.
          </p>
        ) : (
          <ol className="mt-6 divide-y divide-slate-100 border-t border-slate-100">
            {story.insights.map((insight, index) => (
              <li key={insight.id} className="py-5 first:pt-5 last:pb-1">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <h3 className="font-display text-base font-semibold text-[#0F1B2D]">
                    <span className="mr-2 font-mono text-xs font-medium tabular-nums text-slate-400">
                      0{index + 1}.
                    </span>
                    {insight.heading}
                  </h3>
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#BE123C] whitespace-nowrap">
                    {insight.headlineMetric}
                  </span>
                </div>
                <p className="mt-2 max-w-3xl text-sm leading-[1.68] text-slate-600 sm:pl-7">
                  {insight.body}
                </p>
              </li>
            ))}
          </ol>
        )}
      </section>

      {/* C. ACTION */}
      <section
        id="story-action"
        className="scroll-mt-20 rounded-lg border border-[#E2E6EC] bg-white p-6 sm:p-8"
      >
        <p className="text-xs font-semibold text-[#0F766E]">C. Action</p>
        <h2 className="mt-1 font-display text-xl font-bold tracking-tight text-[#0F1B2D]">
          Three Practical HR Recommendations
        </h2>
        <p className="mt-1.5 text-xs text-slate-500">
          Prioritized dynamically from the strongest observed signals in the active dataset. All interventions target aggregate cohorts, teams, or processes — never individual employees.
        </p>

        {story.recommendations.length === 0 ? (
          <p className="mt-6 text-sm text-slate-500">
            No recommendations are generated when zero exits are selected.
          </p>
        ) : (
          <div className="mt-6 divide-y divide-[#E2E6EC] border-t border-[#E2E6EC]">
            {story.recommendations.map((rec) => (
              <div key={rec.id} className="py-7 first:pt-6 last:pb-1">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-xs font-semibold text-[#0F766E]">
                    Recommendation 0{rec.rank}
                  </p>
                  <p className="font-mono text-xs tabular-nums text-slate-500">
                    {rec.priorityBasis}
                  </p>
                </div>
                <h3 className="mt-1 font-display text-lg font-bold tracking-tight text-[#0F1B2D]">
                  {rec.title}
                </h3>

                <dl className="mt-4 divide-y divide-slate-100 bg-[#F8FAFC] rounded-md px-5 py-1 text-sm">
                  <div className="grid grid-cols-1 gap-1.5 py-3.5 md:grid-cols-12 md:gap-6">
                    <dt className="text-xs font-semibold text-[#0F1B2D] md:col-span-3">
                      What HR should do
                    </dt>
                    <dd className="text-sm leading-relaxed text-slate-700 md:col-span-9">
                      {rec.whatToDo}
                    </dd>
                  </div>
                  <div className="grid grid-cols-1 gap-1.5 py-3.5 md:grid-cols-12 md:gap-6">
                    <dt className="text-xs font-semibold text-[#0F1B2D] md:col-span-3">
                      Why this action is required
                    </dt>
                    <dd className="text-sm leading-relaxed text-slate-700 md:col-span-9">
                      {rec.whyRequired}
                    </dd>
                  </div>
                  <div className="grid grid-cols-1 gap-1.5 py-3.5 md:grid-cols-12 md:gap-6">
                    <dt className="text-xs font-semibold text-[#0F1B2D] md:col-span-3">
                      Aggregate scope
                    </dt>
                    <dd className="text-sm leading-relaxed text-slate-700 md:col-span-9">
                      {rec.aggregateScope}
                    </dd>
                  </div>
                  <div className="grid grid-cols-1 gap-1.5 py-3.5 md:grid-cols-12 md:gap-6">
                    <dt className="text-xs font-semibold text-[#0F1B2D] md:col-span-3">
                      How HR can measure success
                    </dt>
                    <dd className="text-sm leading-relaxed text-slate-700 md:col-span-9">
                      {rec.howToMeasure}
                    </dd>
                  </div>
                  <div className="grid grid-cols-1 gap-1.5 py-3.5 md:grid-cols-12 md:gap-6">
                    <dt className="text-xs font-semibold text-[#0F1B2D] md:col-span-3">
                      Suggested KPI
                    </dt>
                    <dd className="md:col-span-9">
                      <p className="text-sm font-semibold text-[#0F1B2D]">{rec.suggestedKpi}</p>
                      <p className="mt-0.5 font-mono text-xs tabular-nums text-slate-500">
                        Current baseline: {rec.currentBaseline}
                      </p>
                    </dd>
                  </div>
                </dl>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Ethical & Methodological Rules Disclosure */}
      <section
        id="story-ethics"
        className="scroll-mt-20 rounded-lg border border-[#E2E6EC] bg-white p-6 sm:p-8"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-[#0F1B2D]">
            Business &amp; Ethical Guardrails
          </h2>
          <button
            type="button"
            onClick={onExportPdf}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] hover:underline whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Save full brief as PDF</span>
          </button>
        </div>
        <ul className="mt-3 grid grid-cols-1 gap-x-8 gap-y-2 border-t border-slate-100 pt-4 text-xs leading-relaxed text-slate-600 md:grid-cols-2">
          {ETHICAL_RULES.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>
      </section>
    </article>
  );
}
