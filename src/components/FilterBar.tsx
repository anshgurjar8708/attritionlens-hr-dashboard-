import { RotateCcw } from 'lucide-react';
import { AttritionTypeFilter, FilterOptions, FilterState } from '../types/hr';
import { countActiveFilters, formatInt } from '../utils/analytics';

interface FilterBarProps {
  filters: FilterState;
  options: FilterOptions;
  onChange: (next: FilterState) => void;
  onReset: () => void;
  totalBaseHeadcount: number;
  selectedExits: number;
  sourceName: string;
  isDefaultDataset: boolean;
  onRestoreDefault: () => void;
  warningCount: number;
  onOpenDictionary: () => void;
}

export function FilterBar({
  filters,
  options,
  onChange,
  onReset,
  totalBaseHeadcount,
  selectedExits,
  sourceName,
  isDefaultDataset,
  onRestoreDefault,
  warningCount,
  onOpenDictionary,
}: FilterBarProps) {
  const activeCount = countActiveFilters(filters);

  const selectClass =
    'h-9 w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 text-xs font-medium text-[#0F1B2D] transition-colors hover:border-slate-400 focus:border-[#1D4ED8] focus:outline-none';

  return (
    <section
      aria-label="Interactive dataset filters"
      className="border-b border-[#E2E6EC] bg-white px-4 py-4 sm:px-6 lg:px-8"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6 xl:items-end">
        <div>
          <label htmlFor="filter-department" className="mb-1 block text-xs font-medium text-slate-600">
            Department
          </label>
          <select
            id="filter-department"
            value={filters.department}
            onChange={(e) => onChange({ ...filters, department: e.target.value })}
            className={selectClass}
          >
            <option value="All">All departments</option>
            {options.departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-level" className="mb-1 block text-xs font-medium text-slate-600">
            Job Level
          </label>
          <select
            id="filter-level"
            value={filters.jobLevel}
            onChange={(e) => onChange({ ...filters, jobLevel: e.target.value })}
            className={selectClass}
          >
            <option value="All">All levels</option>
            {options.jobLevels.map((lvl) => (
              <option key={lvl} value={lvl}>
                {lvl}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-location" className="mb-1 block text-xs font-medium text-slate-600">
            Location
          </label>
          <select
            id="filter-location"
            value={filters.location}
            onChange={(e) => onChange({ ...filters, location: e.target.value })}
            className={selectClass}
          >
            <option value="All">All locations</option>
            {options.locations.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-workmode" className="mb-1 block text-xs font-medium text-slate-600">
            Work Mode
          </label>
          <select
            id="filter-workmode"
            value={filters.workMode}
            onChange={(e) => onChange({ ...filters, workMode: e.target.value })}
            className={selectClass}
          >
            <option value="All">All work modes</option>
            {options.workModes.map((wm) => (
              <option key={wm} value={wm}>
                {wm}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-attrition-type" className="mb-1 block text-xs font-medium text-slate-600">
            Attrition Type
          </label>
          <select
            id="filter-attrition-type"
            value={filters.attritionType}
            onChange={(e) =>
              onChange({ ...filters, attritionType: e.target.value as AttritionTypeFilter })
            }
            className={selectClass}
          >
            <option value="All">All exit types</option>
            <option value="Voluntary">Voluntary exits</option>
            <option value="Involuntary">Involuntary exits</option>
          </select>
        </div>

        <div className="flex items-end">
          <button
            type="button"
            onClick={onReset}
            disabled={activeCount === 0}
            className={`inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors duration-150 whitespace-nowrap ${
              activeCount > 0
                ? 'border-[#0F1B2D] bg-[#F1F5F9] text-[#0F1B2D] hover:bg-slate-200'
                : 'border-[#E2E6EC] bg-slate-50 text-slate-400 cursor-not-allowed'
            }`}
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              {activeCount > 0 ? `Reset Filters (${activeCount})` : 'Reset Filters'}
            </span>
          </button>
        </div>
      </div>

      {/* Quiet unboxed scope metadata strip */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-slate-500">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
          <span className="font-medium text-slate-700">
            {formatInt(totalBaseHeadcount)} base employees
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {formatInt(selectedExits)}{' '}
            {filters.attritionType === 'All'
              ? 'total exits'
              : `${filters.attritionType.toLowerCase()} exits`}
          </span>
          {filters.attritionType !== 'All' && (
            <>
              <span aria-hidden="true">·</span>
              <span>Rate measured against full filtered cohort</span>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
          <span className="truncate max-w-[300px]" title={sourceName}>
            {sourceName}
          </span>
          {!isDefaultDataset && (
            <>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={onRestoreDefault}
                className="font-medium text-[#1D4ED8] hover:underline whitespace-nowrap"
              >
                Restore default
              </button>
            </>
          )}
          {warningCount > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={onOpenDictionary}
                className="font-medium text-[#B45309] hover:underline whitespace-nowrap"
              >
                {warningCount} data note{warningCount === 1 ? '' : 's'}
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
