export const REQUIRED_COLUMNS = [
  'Employee_ID',
  'Department',
  'Job_Level',
  'Location',
  'Gender',
  'Age',
  'Tenure_Years',
  'Annual_CTC_Lakh',
  'Work_Mode',
  'Commute_Minutes',
  'Overtime',
  'Job_Satisfaction',
  'Work_Life_Balance',
  'Manager_Rating',
  'Performance_Rating',
  'Years_Since_Promotion',
  'Training_Hours',
  'Attrition',
  'Exit_Date',
  'Exit_Type',
  'Exit_Reason',
] as const;

export type RequiredColumn = (typeof REQUIRED_COLUMNS)[number];

export type AttritionTypeFilter = 'All' | 'Voluntary' | 'Involuntary';

export type NavSection =
  | 'executive'
  | 'attrition'
  | 'departments'
  | 'experience'
  | 'exits'
  | 'story';

export interface EmployeeRecord {
  Employee_ID: string;
  Department: string;
  Job_Level: string;
  Location: string;
  Gender: string;
  Age: number | null;
  Tenure_Years: number | null;
  Annual_CTC_Lakh: number | null;
  Work_Mode: string;
  Commute_Minutes: number | null;
  Overtime: 'Yes' | 'No' | 'Unknown';
  Job_Satisfaction: number | null;
  Work_Life_Balance: number | null;
  Manager_Rating: number | null;
  Performance_Rating: number | null;
  Years_Since_Promotion: number | null;
  Training_Hours: number | null;
  Attrition: 'Yes' | 'No';
  Exit_Date: string | null; // YYYY-MM-DD
  Exit_Type: 'Voluntary' | 'Involuntary' | null;
  Exit_Reason: string | null;
}

export interface DictionaryRow {
  variable: string;
  type: string;
  valuesOrUnit: string;
  description: string;
}

export interface DataQualityReport {
  totalRawRows: number;
  validRows: number;
  skippedRows: number;
  missingNumericCells: number;
  missingExitDatesOnExits: number;
  missingExitTypesOnExits: number;
  missingExitReasonsOnExits: number;
  warnings: string[];
  sheetUsed: string;
}

export interface ParsedDataset {
  sourceName: string;
  isDefault: boolean;
  loadedAt: string;
  records: EmployeeRecord[];
  dictionary: DictionaryRow[];
  hasUploadedDictionary: boolean;
  notes: string[];
  hasUploadedNotes: boolean;
  quality: DataQualityReport;
}

export interface FilterState {
  department: string;
  jobLevel: string;
  location: string;
  workMode: string;
  attritionType: AttritionTypeFilter;
}

export interface FilterOptions {
  departments: string[];
  jobLevels: string[];
  locations: string[];
  workModes: string[];
}

export interface GroupMetric {
  label: string;
  headcount: number;
  exits: number;
  retained: number;
  attritionRate: number;
  diffFromOverall: number;
  voluntaryExits: number;
  involuntaryExits: number;
  otherExits: number;
  highPerformerTotal: number;
  highPerformerExits: number;
  highPerformerRate: number;
  overtimeShare: number;
  avgSatisfaction: number | null;
  avgWlb: number | null;
  avgManagerRating: number | null;
  avgCtc: number | null;
  avgTenureLeft: number | null;
  avgTenureStayed: number | null;
  avgPromoGapLeft: number | null;
  topExitReason: string;
  topExitReasonCount: number;
}

export interface MonthlyMetric {
  key: string; // YYYY-MM
  label: string; // e.g. Apr 2025
  shortLabel: string; // e.g. Apr '25
  total: number;
  voluntary: number;
  involuntary: number;
  cumulative: number;
  highPerformer: number;
  shareOfExits: number;
}

export interface QuarterMetric {
  label: string;
  months: string;
  total: number;
  voluntary: number;
  involuntary: number;
  voluntaryShare: number;
  shareOfExits: number;
}

export interface RatingBucket {
  rating: number;
  label: string;
  headcount: number;
  exits: number;
  attritionRate: number;
  voluntaryExits: number;
  involuntaryExits: number;
  shareOfHeadcount: number;
}

export interface NumericBucket {
  label: string;
  headcount: number;
  exits: number;
  attritionRate: number;
  voluntaryExits: number;
  involuntaryExits: number;
}

export interface ReasonMetric {
  reason: string;
  count: number;
  share: number;
  voluntaryCount: number;
  involuntaryCount: number;
  highPerformerCount: number;
  avgTenure: number | null;
}

export interface FactorGapItem {
  id: string;
  factor: string;
  higherRiskLabel: string;
  comparisonLabel: string;
  higherRate: number;
  higherCount: number;
  higherTotal: number;
  comparisonRate: number;
  comparisonCount: number;
  comparisonTotal: number;
  gapPp: number;
}

export interface CohortStatComparison {
  key: string;
  label: string;
  unit: string;
  leftMean: number | null;
  stayedMean: number | null;
  diffMean: number | null;
  leftMedian: number | null;
  stayedMedian: number | null;
  leftCount: number;
  stayedCount: number;
  note?: string;
}

export interface LevelCtcComparison {
  level: string;
  leftMean: number | null;
  stayedMean: number | null;
  diffMean: number | null;
  leftCount: number;
  stayedCount: number;
}

export interface HeatmapCell {
  department: string;
  jobLevel: string;
  headcount: number;
  exits: number;
  rate: number | null;
}

export interface ExitTypeSummary {
  type: 'Voluntary' | 'Involuntary';
  count: number;
  shareOfExits: number;
  rateOfHeadcount: number;
  avgTenure: number | null;
  avgSatisfaction: number | null;
  highPerformerCount: number;
  highPerformerShare: number;
}

export interface AnalyticsSummary {
  totalHeadcount: number;
  allAttritionCount: number;
  totalExits: number;
  retainedCount: number;
  attritionRate: number;
  voluntaryExits: number;
  involuntaryExits: number;
  unspecifiedTypeExits: number;
  voluntaryShareOfExits: number;
  involuntaryShareOfExits: number;
  voluntaryRateOfHeadcount: number;
  involuntaryRateOfHeadcount: number;
  avgTenureLeft: number | null;
  avgTenureStayed: number | null;
  medianTenureLeft: number | null;
  highPerformerTotal: number;
  highPerformerExits: number;
  highPerformerRate: number;
  highPerformerShareOfExits: number;
  nonHighPerformerTotal: number;
  nonHighPerformerExits: number;
  nonHighPerformerRate: number;
  dateRangeLabel: string;
  minExitDate: string | null;
  maxExitDate: string | null;
  missingExitDateCount: number;
  byDepartment: GroupMetric[];
  byJobLevel: GroupMetric[];
  byLocation: GroupMetric[];
  byWorkMode: GroupMetric[];
  byOvertime: GroupMetric[];
  byJobSatisfaction: RatingBucket[];
  byWorkLifeBalance: RatingBucket[];
  byManagerRating: RatingBucket[];
  byPerformanceRating: RatingBucket[];
  byCtcBracket: NumericBucket[];
  byTenureBracket: NumericBucket[];
  byPromotionGapBracket: NumericBucket[];
  withinLevelCtc: LevelCtcComparison[];
  factorGaps: FactorGapItem[];
  cohortComparisons: CohortStatComparison[];
  monthlyExits: MonthlyMetric[];
  quarterlyExits: QuarterMetric[];
  exitTypeBreakdown: ExitTypeSummary[];
  reasonsAll: ReasonMetric[];
  reasonsVoluntary: ReasonMetric[];
  reasonsInvoluntary: ReasonMetric[];
  reasonsHighPerformer: ReasonMetric[];
  deptJobLevelMatrix: HeatmapCell[];
  deptReasonMatrix: {
    reasons: string[];
    rows: { department: string; totalExits: number; counts: Record<string, number> }[];
  };
  tenureReasonMatrix: {
    reasons: string[];
    rows: { bracket: string; totalExits: number; counts: Record<string, number> }[];
  };
  lowVsHighSatisfaction: { lowRate: number; lowExits: number; lowN: number; highRate: number; highExits: number; highN: number };
  lowVsHighWlb: { lowRate: number; lowExits: number; lowN: number; highRate: number; highExits: number; highN: number };
  lowVsHighManager: { lowRate: number; lowExits: number; lowN: number; highRate: number; highExits: number; highN: number };
  cohortRecords: EmployeeRecord[];
  exportRecords: EmployeeRecord[];
  activeFilterLabels: string[];
}

export interface InsightPoint {
  id: string;
  heading: string;
  headlineMetric: string;
  body: string;
}

export interface RecommendationItem {
  id: string;
  rank: number;
  title: string;
  priorityBasis: string;
  whatToDo: string;
  whyRequired: string;
  aggregateScope: string;
  howToMeasure: string;
  suggestedKpi: string;
  currentBaseline: string;
}

export interface DynamicStory {
  scopeSummary: string;
  executiveOneLiner: string;
  contextParagraphs: string[];
  insights: InsightPoint[];
  recommendations: RecommendationItem[];
  sampleSizeCaution: string | null;
}
