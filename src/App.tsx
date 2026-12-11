import { AlertCircle, Upload } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { LoadingSkeleton } from './components/ChartHelpers';
import { DictionaryModal } from './components/DictionaryModal';
import { FilterBar } from './components/FilterBar';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { UploadModal } from './components/UploadModal';
import { AttritionAnalysisView } from './components/views/AttritionAnalysisView';
import { DepartmentAnalysisView } from './components/views/DepartmentAnalysisView';
import { EmployeeExperienceView } from './components/views/EmployeeExperienceView';
import { ExecutiveDashboard } from './components/views/ExecutiveDashboard';
import { ExitAnalysisView } from './components/views/ExitAnalysisView';
import { StoryDeskView } from './components/views/StoryDeskView';
import { FilterState, NavSection, ParsedDataset } from './types/hr';
import { computeAnalytics, DEFAULT_FILTERS, getFilterOptions } from './utils/analytics';
import { loadDefaultDataset } from './utils/dataParser';
import { downloadFilteredCsv, downloadStoryPdf, downloadSummaryBrief } from './utils/exporters';
import { generateDynamicStory } from './utils/storyEngine';

export default function App() {
  const [dataset, setDataset] = useState<ParsedDataset | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<NavSection>('executive');
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [dictionaryOpen, setDictionaryOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const showNotice = useCallback((message: string) => {
    setNotice(message);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const id = window.setTimeout(() => setNotice(null), 3600);
    return () => window.clearTimeout(id);
  }, [notice]);

  const fetchDefault = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const parsed = await loadDefaultDataset();
      setDataset(parsed);
      setFilters(DEFAULT_FILTERS);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : 'Unable to load the default dataset. Upload an Excel or CSV file to continue.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchDefault();
  }, [fetchDefault]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileNavOpen(false);
        setUploadOpen(false);
        setDictionaryOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const records = dataset?.records ?? [];

  const filterOptions = useMemo(() => getFilterOptions(records), [records]);

  const summary = useMemo(() => computeAnalytics(records, filters), [records, filters]);

  const story = useMemo(() => generateDynamicStory(summary, filters), [summary, filters]);

  const handleNavigate = useCallback((section: NavSection) => {
    setActiveSection(section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
  }, []);

  const handleToggleDepartment = useCallback((dept: string) => {
    setFilters((prev) => ({
      ...prev,
      department: prev.department === dept ? 'All' : dept,
    }));
  }, []);

  const handleDatasetLoaded = useCallback(
    (next: ParsedDataset) => {
      setDataset(next);
      setLoadError(null);
      setFilters(DEFAULT_FILTERS);
      showNotice(`Loaded ${next.quality.validRows.toLocaleString('en-IN')} records from ${next.sourceName}.`);
    },
    [showNotice]
  );

  const handleRestoreDefault = useCallback(async () => {
    await fetchDefault();
    showNotice('Restored the built-in 1,200-row HR attrition dataset.');
  }, [fetchDefault, showNotice]);

  const handleExportPdf = useCallback(() => {
    if (!dataset || summary.totalHeadcount === 0) return;
    downloadStoryPdf(summary, story, dataset.sourceName);
    showNotice('Downloaded business storytelling report as PDF.');
  }, [dataset, summary, story, showNotice]);

  const handleExportCsv = useCallback(() => {
    if (!dataset || summary.exportRecords.length === 0) return;
    downloadFilteredCsv(summary);
    showNotice(`Downloaded ${summary.exportRecords.length.toLocaleString('en-IN')} filtered rows as CSV.`);
  }, [dataset, summary, showNotice]);

  const handleExportSummary = useCallback(() => {
    if (!dataset || summary.totalHeadcount === 0) return;
    downloadSummaryBrief(summary, story, dataset.sourceName);
    showNotice('Downloaded KPI and insights summary brief.');
  }, [dataset, summary, story, showNotice]);

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#0F1B2D]">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={handleNavigate}
        onOpenUpload={() => setUploadOpen(true)}
        onOpenDictionary={() => setDictionaryOpen(true)}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
        recordCount={records.length}
        isDefaultDataset={dataset?.isDefault ?? true}
      />

      <div className="flex min-h-screen flex-col lg:pl-64">
        <TopBar
          activeSection={activeSection}
          onOpenMobileNav={() => setMobileNavOpen(true)}
          onOpenUpload={() => setUploadOpen(true)}
          onExportPdf={handleExportPdf}
          onExportCsv={handleExportCsv}
          onExportSummary={handleExportSummary}
          exportDisabled={loading || !dataset || summary.totalHeadcount === 0}
          csvRowCount={summary.exportRecords.length}
        />

        {dataset && !loading && (
          <FilterBar
            filters={filters}
            options={filterOptions}
            onChange={setFilters}
            onReset={handleResetFilters}
            totalBaseHeadcount={summary.totalHeadcount}
            selectedExits={summary.totalExits}
            sourceName={dataset.sourceName}
            isDefaultDataset={dataset.isDefault}
            onRestoreDefault={() => void handleRestoreDefault()}
            warningCount={dataset.quality.warnings.length}
            onOpenDictionary={() => setDictionaryOpen(true)}
          />
        )}

        <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
          {loading ? (
            <LoadingSkeleton />
          ) : loadError || !dataset ? (
            <div className="mx-auto max-w-lg rounded-lg border border-rose-200 bg-white p-8 text-center">
              <AlertCircle className="mx-auto h-7 w-7 text-[#BE123C]" aria-hidden="true" />
              <h1 className="mt-3 font-display text-lg font-semibold text-[#0F1B2D]">
                Unable to load default dataset
              </h1>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                {loadError ?? 'Please upload an HR attrition CSV or Excel file to begin analysis.'}
              </p>
              <div className="mt-5 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => void fetchDefault()}
                  className="inline-flex h-9 items-center rounded-md border border-[#CBD5E1] bg-white px-4 text-xs font-medium text-[#0F1B2D] hover:bg-slate-50"
                >
                  Retry
                </button>
                <button
                  type="button"
                  onClick={() => setUploadOpen(true)}
                  className="inline-flex h-9 items-center gap-2 rounded-md bg-[#0F1B2D] px-4 text-xs font-medium text-white hover:bg-[#1E2E47]"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Upload Excel / CSV</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              {activeSection === 'executive' && (
                <ExecutiveDashboard
                  summary={summary}
                  story={story}
                  filters={filters}
                  onToggleDepartment={handleToggleDepartment}
                  onNavigate={handleNavigate}
                  onResetFilters={handleResetFilters}
                />
              )}
              {activeSection === 'attrition' && (
                <AttritionAnalysisView
                  summary={summary}
                  filters={filters}
                  onResetFilters={handleResetFilters}
                />
              )}
              {activeSection === 'departments' && (
                <DepartmentAnalysisView
                  summary={summary}
                  filters={filters}
                  onResetFilters={handleResetFilters}
                />
              )}
              {activeSection === 'experience' && (
                <EmployeeExperienceView
                  summary={summary}
                  onResetFilters={handleResetFilters}
                />
              )}
              {activeSection === 'exits' && (
                <ExitAnalysisView
                  summary={summary}
                  onResetFilters={handleResetFilters}
                />
              )}
              {activeSection === 'story' && (
                <StoryDeskView
                  summary={summary}
                  story={story}
                  sourceName={dataset.sourceName}
                  onExportPdf={handleExportPdf}
                  onExportCsv={handleExportCsv}
                  onExportSummary={handleExportSummary}
                  onResetFilters={handleResetFilters}
                />
              )}
            </>
          )}
        </main>

        <footer className="border-t border-[#E2E6EC] bg-white px-4 py-3.5 text-xs text-slate-500 sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-2">
            <span>
              AttritionLens: HR Attrition Story Desk · Bennett University (MBBA3070L) · Synthetic classroom dataset
            </span>
            <button
              type="button"
              onClick={() => setDictionaryOpen(true)}
              className="font-medium text-slate-700 hover:text-[#0F1B2D] hover:underline whitespace-nowrap"
            >
              Data Dictionary &amp; Ethical Rules
            </button>
          </div>
        </footer>
      </div>

      {/* Transient download / upload toast */}
      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 rounded-md bg-[#0F1B2D] px-4 py-2.5 text-xs font-medium text-white shadow-lg"
        >
          {notice}
        </div>
      )}

      <UploadModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onDatasetLoaded={handleDatasetLoaded}
        onRestoreDefault={handleRestoreDefault}
        currentDataset={dataset}
      />

      <DictionaryModal
        open={dictionaryOpen}
        onClose={() => setDictionaryOpen(false)}
        dataset={dataset}
      />
    </div>
  );
}
