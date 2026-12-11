import * as XLSX from 'xlsx';
import {
  DataQualityReport,
  DictionaryRow,
  EmployeeRecord,
  ParsedDataset,
  REQUIRED_COLUMNS,
  RequiredColumn,
} from '../types/hr';

export const DEFAULT_DATASET_URL = '/assets/aistudio/HR_Attrition_Employee_Data_44ac881b.csv';
export const DEFAULT_DATASET_LABEL = 'HR_Attrition_Employee_Data.csv (Built-in synthetic dataset)';

export const DEFAULT_DICTIONARY: DictionaryRow[] = [
  { variable: 'Employee_ID', type: 'Identifier', valuesOrUnit: 'Unique code', description: 'Unique synthetic employee code. Kept strictly out of public insights and visual tables.' },
  { variable: 'Department', type: 'Categorical', valuesOrUnit: '7 departments', description: 'Primary business function (Customer Support, Finance, HR, Marketing, Operations, Sales, Technology).' },
  { variable: 'Job_Level', type: 'Ordinal', valuesOrUnit: 'L1 Entry – L4 Senior Manager', description: 'Organizational career band indicating role seniority.' },
  { variable: 'Location', type: 'Categorical', valuesOrUnit: '5 Indian hubs', description: 'Assigned office location (Bengaluru, Gurugram, Hyderabad, Noida, Pune).' },
  { variable: 'Gender', type: 'Demographic', valuesOrUnit: 'Female / Male', description: 'Recorded synthetic demographic attribute. Excluded from risk profiling and action rules.' },
  { variable: 'Age', type: 'Numeric', valuesOrUnit: 'Years', description: 'Employee age in years. Excluded from risk profiling and non-discriminatory decisions.' },
  { variable: 'Tenure_Years', type: 'Numeric', valuesOrUnit: 'Years', description: 'Total years spent at the organization at snapshot or exit date.' },
  { variable: 'Annual_CTC_Lakh', type: 'Numeric', valuesOrUnit: 'INR Lakh / year', description: 'Annual Cost-to-Company compensation expressed in ₹ Lakh.' },
  { variable: 'Work_Mode', type: 'Categorical', valuesOrUnit: 'Office / Hybrid / Remote', description: 'Primary working arrangement.' },
  { variable: 'Commute_Minutes', type: 'Numeric', valuesOrUnit: 'Minutes (one-way)', description: 'Estimated one-way commute duration; recorded as 0 for Remote employees.' },
  { variable: 'Overtime', type: 'Binary', valuesOrUnit: 'Yes / No', description: 'Indicates whether the employee regularly works overtime hours.' },
  { variable: 'Job_Satisfaction', type: 'Ordinal rating', valuesOrUnit: '1 (Low) – 5 (High)', description: 'Survey-style job satisfaction rating on a five-point scale.' },
  { variable: 'Work_Life_Balance', type: 'Ordinal rating', valuesOrUnit: '1 (Low) – 5 (High)', description: 'Perceived work-life balance rating on a five-point scale.' },
  { variable: 'Manager_Rating', type: 'Ordinal rating', valuesOrUnit: '1 (Low) – 5 (High)', description: 'Rating reflecting perceived manager support and effectiveness.' },
  { variable: 'Performance_Rating', type: 'Ordinal rating', valuesOrUnit: '1 (Low) – 5 (High)', description: 'Annual performance evaluation score. Ratings 4 and 5 define high performers.' },
  { variable: 'Years_Since_Promotion', type: 'Numeric', valuesOrUnit: 'Years', description: 'Elapsed years since the employee’s last promotion (promotion gap).' },
  { variable: 'Training_Hours', type: 'Numeric', valuesOrUnit: 'Hours / year', description: 'Completed annual learning and training hours.' },
  { variable: 'Attrition', type: 'Binary target', valuesOrUnit: 'Yes / No', description: 'Marks whether the employee exited during the observed period.' },
  { variable: 'Exit_Date', type: 'Date', valuesOrUnit: 'YYYY-MM-DD (blank if active)', description: 'Recorded departure date for employees with Attrition = Yes.' },
  { variable: 'Exit_Type', type: 'Categorical', valuesOrUnit: 'Voluntary / Involuntary', description: 'Separates employee-initiated resignations from employer-initiated separations.' },
  { variable: 'Exit_Reason', type: 'Categorical', valuesOrUnit: 'Blank if active', description: 'Primary exit reason logged during offboarding (e.g. Better pay, Manager relationship).' },
];

export function buildFallbackNotes(isDefault: boolean, rowCount: number, sourceName: string): string[] {
  const formattedRows = rowCount.toLocaleString('en-IN');
  const firstNote = isDefault
    ? `Synthetic classroom dataset containing ${formattedRows} employee records and 21 attributes prepared for the Bennett University Business Storytelling End-Term Project (MBBA3070L).`
    : `Uploaded dataset "${sourceName}" containing ${formattedRows} valid employee records and all 21 required HR attrition attributes.`;

  return [
    firstNote,
    'Attrition Rate is computed strictly as (Employees with Attrition = Yes ÷ Total Employees in selected base cohort) × 100.',
    'When the Attrition Type filter is set to Voluntary or Involuntary, the numerator narrows to that exit category against the same base workforce cohort so rates remain comparable across departments and levels.',
    'High-performing employees are defined as records with Performance_Rating of 4 or 5.',
    'All missing numeric values are preserved as blank (null) rather than replaced with zero so group averages and distributions remain unbiased.',
    'If you upload an Excel workbook (.xlsx) that includes Data_Dictionary and Notes sheets, their contents will automatically appear here.',
  ];
}

export const ETHICAL_RULES: string[] = [
  'Report associations, not proven causes. Co-occurring metrics do not prove that one variable directly causes attrition.',
  'Keep all analysis, visual summaries, and recommendations strictly at the aggregate level — never target or take action against individual employees.',
  'Do not expose Employee_IDs or person-level employee records in public-facing insights, tables, or briefing narratives.',
  'Never use Gender or Age to rank, judge, score, or discriminate against employees.',
  'Clearly separate Voluntary exits from Involuntary exits when diagnosing workplace sentiment and prioritizing retention actions.',
  'Ground every number, pattern, and recommendation strictly in the loaded dataset without inventing unsupported statistics.',
];

function normalizeHeader(value: unknown): string {
  return String(value ?? '')
    .replace(/^\uFEFF/, '')
    .trim()
    .toLowerCase()
    .replace(/[\s\-]+/g, '_')
    .replace(/[^a-z0-9_]/g, '');
}

const MISSING_TOKENS = new Set(['', 'na', 'n/a', 'null', 'none', 'nan', '-', '--', 'undefined']);

function cleanText(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const trimmed = String(value).replace(/^\uFEFF/, '').trim();
  if (MISSING_TOKENS.has(trimmed.toLowerCase())) return null;
  return trimmed;
}

function parseNumber(value: unknown): { value: number | null; wasMissing: boolean } {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? { value, wasMissing: false } : { value: null, wasMissing: true };
  }
  const text = cleanText(value);
  if (text === null) return { value: null, wasMissing: true };
  const cleaned = text.replace(/,/g, '').replace(/[₹$%]/g, '').trim();
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? { value: parsed, wasMissing: false } : { value: null, wasMissing: true };
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function isValidYmd(year: number, month: number, day: number): boolean {
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) return false;
  const d = new Date(Date.UTC(year, month - 1, day));
  return d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day;
}

function parseExcelDate(value: unknown): string | null {
  if (value === null || value === undefined) return null;

  if (typeof value === 'number' && Number.isFinite(value) && value > 20000 && value < 80000) {
    const parsed = XLSX.SSF.parse_date_code(value);
    if (parsed && isValidYmd(parsed.y, parsed.m, parsed.d)) {
      return `${parsed.y}-${pad2(parsed.m)}-${pad2(parsed.d)}`;
    }
    return null;
  }

  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return `${value.getFullYear()}-${pad2(value.getMonth() + 1)}-${pad2(value.getDate())}`;
  }

  const text = cleanText(value);
  if (!text) return null;

  // ISO YYYY-MM-DD (optionally with timestamp)
  const isoMatch = text.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T\s].*)?$/);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]);
    const d = Number(isoMatch[3]);
    if (isValidYmd(y, m, d)) return `${y}-${pad2(m)}-${pad2(d)}`;
  }

  // DD-MM-YYYY or DD/MM/YYYY or MM/DD/YYYY (prefer ISO-like / day-first when first > 12)
  const dmyMatch = text.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})$/);
  if (dmyMatch) {
    const a = Number(dmyMatch[1]);
    const b = Number(dmyMatch[2]);
    const rawY = Number(dmyMatch[3]);
    const y = rawY < 100 ? 2000 + rawY : rawY;
    if (a > 12 && isValidYmd(y, b, a)) return `${y}-${pad2(b)}-${pad2(a)}`;
    if (b > 12 && isValidYmd(y, a, b)) return `${y}-${pad2(a)}-${pad2(b)}`;
    if (isValidYmd(y, b, a)) return `${y}-${pad2(b)}-${pad2(a)}`;
  }

  // Named month formats like "05-Aug-2025" or "Aug 5, 2025"
  const fallbackMs = Date.parse(text);
  if (!Number.isNaN(fallbackMs)) {
    const dt = new Date(fallbackMs);
    const y = dt.getFullYear();
    const m = dt.getMonth() + 1;
    const d = dt.getDate();
    if (isValidYmd(y, m, d)) return `${y}-${pad2(m)}-${pad2(d)}`;
  }

  return null;
}

function parseYesNo(value: unknown): 'Yes' | 'No' | null {
  const text = cleanText(value);
  if (!text) return null;
  const low = text.toLowerCase();
  if (low === 'yes' || low === 'y' || low === 'true' || low === '1') return 'Yes';
  if (low === 'no' || low === 'n' || low === 'false' || low === '0') return 'No';
  return null;
}

function parseExitType(value: unknown): 'Voluntary' | 'Involuntary' | null {
  const text = cleanText(value);
  if (!text) return null;
  const low = text.toLowerCase();
  if (low.startsWith('vol')) return 'Voluntary';
  if (low.startsWith('invol')) return 'Involuntary';
  return null;
}

function mapColumns(headerRow: unknown[]): {
  mapping: Partial<Record<RequiredColumn, number>>;
  missing: RequiredColumn[];
} {
  const normalizedToIndex = new Map<string, number>();
  headerRow.forEach((cell, idx) => {
    const key = normalizeHeader(cell);
    if (key && !normalizedToIndex.has(key)) {
      normalizedToIndex.set(key, idx);
    }
  });

  const mapping: Partial<Record<RequiredColumn, number>> = {};
  const missing: RequiredColumn[] = [];

  for (const col of REQUIRED_COLUMNS) {
    const idx = normalizedToIndex.get(normalizeHeader(col));
    if (idx === undefined) {
      missing.push(col);
    } else {
      mapping[col] = idx;
    }
  }

  return { mapping, missing };
}

function extractOptionalDictionary(workbook: XLSX.WorkBook): DictionaryRow[] | null {
  const matchName = workbook.SheetNames.find((name) => {
    const norm = normalizeHeader(name);
    return norm.includes('dictionary') || norm.includes('data_dict') || norm.includes('metadata');
  });
  if (!matchName) return null;
  const sheet = workbook.Sheets[matchName];
  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });
  const nonEmpty = rows.filter((r) => Array.isArray(r) && r.some((c) => cleanText(c) !== null));
  if (nonEmpty.length < 2) return null;

  const header = nonEmpty[0].map((c) => String(c ?? '').trim().toLowerCase());
  const varIdx = Math.max(0, header.findIndex((h) => h.includes('col') || h.includes('var') || h.includes('field') || h.includes('name')));
  const typeIdx = header.findIndex((h) => h.includes('type'));
  const valIdx = header.findIndex((h) => h.includes('val') || h.includes('range') || h.includes('unit') || h.includes('example') || h.includes('format'));
  const descIdx = header.findIndex((h) => h.includes('desc') || h.includes('meaning') || h.includes('note') || h.includes('detail'));

  const result: DictionaryRow[] = [];
  for (let i = 1; i < nonEmpty.length; i++) {
    const r = nonEmpty[i];
    const variable = cleanText(r[varIdx]);
    if (!variable) continue;
    const type = typeIdx >= 0 ? (cleanText(r[typeIdx]) ?? '—') : '—';
    const valuesOrUnit = valIdx >= 0 ? (cleanText(r[valIdx]) ?? '—') : '—';
    const description =
      descIdx >= 0
        ? (cleanText(r[descIdx]) ?? '—')
        : (cleanText(r[1]) ?? '—');
    result.push({ variable, type, valuesOrUnit, description });
  }
  return result.length > 0 ? result : null;
}

function extractOptionalNotes(workbook: XLSX.WorkBook): string[] | null {
  const matchName = workbook.SheetNames.find((name) => {
    const norm = normalizeHeader(name);
    return norm === 'notes' || norm.includes('note') || norm.includes('readme') || norm.includes('assumption') || norm.includes('instruction');
  });
  if (!matchName) return null;
  const sheet = workbook.Sheets[matchName];
  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });
  const lines: string[] = [];
  for (const r of rows) {
    if (!Array.isArray(r)) continue;
    const parts = r.map((c) => cleanText(c)).filter((c): c is string => c !== null);
    if (parts.length === 0) continue;
    lines.push(parts.join(' — '));
  }
  return lines.length > 0 ? lines : null;
}

export class DatasetValidationError extends Error {
  missingColumns?: string[];
  details?: string;

  constructor(message: string, options?: { missingColumns?: string[]; details?: string }) {
    super(message);
    this.name = 'DatasetValidationError';
    this.missingColumns = options?.missingColumns;
    this.details = options?.details;
  }
}

export function parseWorkbookBuffer(
  data: ArrayBuffer | string,
  sourceName: string,
  isDefault: boolean
): ParsedDataset {
  let workbook: XLSX.WorkBook;
  try {
    workbook =
      typeof data === 'string'
        ? XLSX.read(data.replace(/^\uFEFF/, ''), { type: 'string', raw: true })
        : XLSX.read(data, { type: 'array', cellDates: false });
  } catch {
    throw new DatasetValidationError(
      'Unable to read this file. Please upload a valid Excel (.xlsx, .xls) or UTF-8 CSV (.csv) workbook.'
    );
  }

  if (!workbook.SheetNames.length) {
    throw new DatasetValidationError('The uploaded file contains no readable worksheets.');
  }

  // Locate best matching sheet
  let chosenSheetName = workbook.SheetNames[0];
  let chosenRows: unknown[][] = [];
  let chosenHeaderRowIdx = 0;
  let chosenMapping: Partial<Record<RequiredColumn, number>> = {};
  let fewestMissing: RequiredColumn[] = [...REQUIRED_COLUMNS];

  // Prioritize sheets whose name hints at employee data
  const orderedSheets = [...workbook.SheetNames].sort((a, b) => {
    const score = (n: string) => {
      const low = normalizeHeader(n);
      if (low.includes('employee') || low === 'data' || low.includes('attrition')) return 0;
      if (low.includes('dict') || low.includes('note')) return 2;
      return 1;
    };
    return score(a) - score(b);
  });

  for (const sheetName of orderedSheets) {
    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });
    const scanLimit = Math.min(rows.length, 6);
    for (let rIdx = 0; rIdx < scanLimit; rIdx++) {
      const row = rows[rIdx];
      if (!Array.isArray(row) || row.length < 2) continue;
      const { mapping, missing } = mapColumns(row);
      if (missing.length < fewestMissing.length) {
        fewestMissing = missing;
        chosenSheetName = sheetName;
        chosenRows = rows;
        chosenHeaderRowIdx = rIdx;
        chosenMapping = mapping;
      }
      if (missing.length === 0) break;
    }
    if (fewestMissing.length === 0) break;
  }

  if (fewestMissing.length > 0) {
    throw new DatasetValidationError(
      `Missing ${fewestMissing.length} required column${fewestMissing.length === 1 ? '' : 's'} in sheet "${chosenSheetName}".`,
      {
        missingColumns: fewestMissing,
        details: 'Ensure your CSV or Excel file includes all 21 official HR Attrition Dataset columns without altering variable names.',
      }
    );
  }

  const dataRows = chosenRows.slice(chosenHeaderRowIdx + 1);
  if (dataRows.length === 0) {
    throw new DatasetValidationError(
      `Sheet "${chosenSheetName}" contains column headers but no employee rows.`
    );
  }

  const colIdx = chosenMapping as Record<RequiredColumn, number>;
  const records: EmployeeRecord[] = [];
  let totalRawRows = 0;
  let skippedRows = 0;
  let missingNumericCells = 0;
  let missingExitDatesOnExits = 0;
  let missingExitTypesOnExits = 0;
  let missingExitReasonsOnExits = 0;
  let invalidExitDateCount = 0;

  for (const raw of dataRows) {
    if (!Array.isArray(raw)) continue;
    const hasAnyValue = raw.some((cell) => cleanText(cell) !== null);
    if (!hasAnyValue) continue;
    totalRawRows++;

    const attrition = parseYesNo(raw[colIdx.Attrition]);
    if (!attrition) {
      skippedRows++;
      continue;
    }

    const age = parseNumber(raw[colIdx.Age]);
    const tenure = parseNumber(raw[colIdx.Tenure_Years]);
    const ctc = parseNumber(raw[colIdx.Annual_CTC_Lakh]);
    const commute = parseNumber(raw[colIdx.Commute_Minutes]);
    const jobSat = parseNumber(raw[colIdx.Job_Satisfaction]);
    const wlb = parseNumber(raw[colIdx.Work_Life_Balance]);
    const mgrRating = parseNumber(raw[colIdx.Manager_Rating]);
    const perfRating = parseNumber(raw[colIdx.Performance_Rating]);
    const yrsPromo = parseNumber(raw[colIdx.Years_Since_Promotion]);
    const training = parseNumber(raw[colIdx.Training_Hours]);

    for (const num of [age, tenure, ctc, commute, jobSat, wlb, mgrRating, perfRating, yrsPromo, training]) {
      if (num.wasMissing) missingNumericCells++;
    }

    const overtimeParsed = parseYesNo(raw[colIdx.Overtime]);
    const rawExitDate = raw[colIdx.Exit_Date];
    const parsedExitDate = attrition === 'Yes' ? parseExcelDate(rawExitDate) : null;
    if (attrition === 'Yes') {
      if (cleanText(rawExitDate) !== null && parsedExitDate === null) {
        invalidExitDateCount++;
      }
      if (parsedExitDate === null) {
        missingExitDatesOnExits++;
      }
    }

    const exitType = attrition === 'Yes' ? parseExitType(raw[colIdx.Exit_Type]) : null;
    const exitReason = attrition === 'Yes' ? cleanText(raw[colIdx.Exit_Reason]) : null;

    if (attrition === 'Yes' && exitType === null) missingExitTypesOnExits++;
    if (attrition === 'Yes' && exitReason === null) missingExitReasonsOnExits++;

    records.push({
      Employee_ID: cleanText(raw[colIdx.Employee_ID]) ?? `ROW_${totalRawRows}`,
      Department: cleanText(raw[colIdx.Department]) ?? 'Unspecified',
      Job_Level: cleanText(raw[colIdx.Job_Level]) ?? 'Unspecified',
      Location: cleanText(raw[colIdx.Location]) ?? 'Unspecified',
      Gender: cleanText(raw[colIdx.Gender]) ?? 'Unspecified',
      Age: age.value,
      Tenure_Years: tenure.value,
      Annual_CTC_Lakh: ctc.value,
      Work_Mode: cleanText(raw[colIdx.Work_Mode]) ?? 'Unspecified',
      Commute_Minutes: commute.value,
      Overtime: overtimeParsed ?? 'Unknown',
      Job_Satisfaction: jobSat.value,
      Work_Life_Balance: wlb.value,
      Manager_Rating: mgrRating.value,
      Performance_Rating: perfRating.value,
      Years_Since_Promotion: yrsPromo.value,
      Training_Hours: training.value,
      Attrition: attrition,
      Exit_Date: parsedExitDate,
      Exit_Type: exitType,
      Exit_Reason: exitReason,
    });
  }

  if (records.length === 0) {
    throw new DatasetValidationError(
      'No valid employee records were found. Verify that the "Attrition" column contains Yes or No values.'
    );
  }

  const warnings: string[] = [];
  if (skippedRows > 0) {
    warnings.push(`${skippedRows} row${skippedRows === 1 ? ' was' : 's were'} skipped due to missing or invalid Attrition values (expected Yes or No).`);
  }
  if (missingNumericCells > 0) {
    warnings.push(`${missingNumericCells} blank or non-numeric cell${missingNumericCells === 1 ? '' : 's'} preserved as missing (excluded from averages).`);
  }
  if (invalidExitDateCount > 0) {
    warnings.push(`${invalidExitDateCount} exit date${invalidExitDateCount === 1 ? '' : 's'} could not be parsed and ${invalidExitDateCount === 1 ? 'is' : 'are'} excluded from the monthly trend chart.`);
  } else if (missingExitDatesOnExits > 0) {
    warnings.push(`${missingExitDatesOnExits} exit record${missingExitDatesOnExits === 1 ? ' is' : 's are'} missing an Exit_Date and excluded from the monthly trend chart.`);
  }
  if (missingExitTypesOnExits > 0) {
    warnings.push(`${missingExitTypesOnExits} exit record${missingExitTypesOnExits === 1 ? ' has' : 's have'} an unspecified Exit_Type.`);
  }

  const uploadedDict = extractOptionalDictionary(workbook);
  const uploadedNotes = extractOptionalNotes(workbook);

  const quality: DataQualityReport = {
    totalRawRows,
    validRows: records.length,
    skippedRows,
    missingNumericCells,
    missingExitDatesOnExits,
    missingExitTypesOnExits,
    missingExitReasonsOnExits,
    warnings,
    sheetUsed: chosenSheetName,
  };

  return {
    sourceName,
    isDefault,
    loadedAt: new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }),
    records,
    dictionary: uploadedDict ?? DEFAULT_DICTIONARY,
    hasUploadedDictionary: uploadedDict !== null,
    notes: uploadedNotes ?? buildFallbackNotes(isDefault, records.length, sourceName),
    hasUploadedNotes: uploadedNotes !== null,
    quality,
  };
}

export async function parseUploadedFile(file: File): Promise<ParsedDataset> {
  const lower = file.name.toLowerCase();
  const allowed = lower.endsWith('.xlsx') || lower.endsWith('.xls') || lower.endsWith('.csv');
  if (!allowed) {
    throw new DatasetValidationError(
      'Unsupported file format. Please choose an .xlsx, .xls, or .csv file.'
    );
  }
  if (file.size === 0) {
    throw new DatasetValidationError('The selected file is empty.');
  }
  if (file.size > 25 * 1024 * 1024) {
    throw new DatasetValidationError('File exceeds the 25 MB browser processing limit.');
  }

  if (lower.endsWith('.csv')) {
    const text = await file.text();
    return parseWorkbookBuffer(text, file.name, false);
  }
  const buffer = await file.arrayBuffer();
  return parseWorkbookBuffer(buffer, file.name, false);
}

export async function loadDefaultDataset(): Promise<ParsedDataset> {
  const response = await fetch(DEFAULT_DATASET_URL);
  if (!response.ok) {
    throw new DatasetValidationError(
      `Could not load the built-in HR dataset (HTTP ${response.status}). You can upload an Excel or CSV file manually.`
    );
  }
  const csvText = await response.text();
  return parseWorkbookBuffer(csvText, DEFAULT_DATASET_LABEL, true);
}
