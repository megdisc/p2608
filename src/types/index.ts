
export * from './supabase';
export * from './db';

export interface UserItem {
  id: string;
  email?: string;
  role: string;
  user_type: 'staff' | 'member';
  deleted_at?: string | null;
  is_deleted?: boolean;
  created_at?: string;
  updated_at?: string;
}

export type StaffItem = {
  id: string;
  user_id?: string;
  code?: string;
  name: string;
  yomigana: string;
  email?: string;
  password?: string;
  role: string;
  deleted_at?: string | null;
  is_deleted?: boolean;
};

export interface MemberItem {
  id: string;
  user_id?: string;
  code?: string;
  name: string;
  yomigana?: string;
  role: string;
  email?: string;
  password?: string;
  baseWageId?: string;
  deleted_at?: string | null;
  is_deleted?: boolean;
};



export type TaskSkill = {
  id: string;
  skillId: string;
  skill?: string;
  levelId?: string;
  levelValue?: number;
};

export type ProjectTask = {
  id: string;
  task: string;
  taskYomigana?: string;
  requiredSkills: TaskSkill[];
  assigneeIds?: string[];
  assigneeType?: string;
  isCompleted?: boolean;
  completedAt?: string;
  laborBudget?: number;
  deleted_at?: string | null;
  is_deleted?: boolean;
};

export type ProjectItem = {
  id: string;
  code?: string;
  name: string;
  officeId?: string;
  yomigana?: string;
  projectType: 'one-off' | 'ongoing' | 'その他';
  settlementYearMonth?: string;
  startDate?: string | null;
  endDate?: string | null;
  createdAt?: string;
  projectTypeSortKey?: string;
  customerId?: string;
  tasks: ProjectTask[];
  deleted_at?: string | null;
  is_deleted?: boolean;
};

export type SkillCategoryItem = {
  id: string;
  office_id?: string;
  name: string;
  description?: string;
  sort_order?: number;
  deleted_at?: string | null;
  is_deleted?: boolean;
};

export type SkillItem = {
  id: string;
  office_id?: string;
  category_id?: string | null;
  categoryName?: string;
  name: string;
  yomigana?: string;
  description: string;
  sort_order?: number;
  deleted_at?: string | null;
  is_deleted?: boolean;
};

export type BaseWageItem = {
  id: string;
  wage: number;
  description: string;
  sort_order?: number;
  deleted_at?: string | null;
  is_deleted?: boolean;
};

export type AllowanceItem = {
  id: string;
  office_id?: string;
  name: string;
  occurrence_type: 'daily' | 'monthly';
  calc_trigger_basis?: string;
  threshold_value?: number | null;
  threshold_unit?: string | null;
  threshold_operator?: string | null;
  unit_price: number;
  sort_order?: number;
  deleted_at?: string | null;
  is_deleted?: boolean;
};

export type DeductionItem = {
  id: string;
  office_id?: string;
  name: string;
  occurrence_type: 'daily' | 'monthly';
  calc_trigger_basis?: string;
  threshold_value?: number | null;
  threshold_unit?: string | null;
  threshold_operator?: string | null;
  unit_price: number;
  sort_order?: number;
  deleted_at?: string | null;
  is_deleted?: boolean;
};

export type PartnerContactItem = {
  id: string;
  partnerId?: string;
  contactName: string;
  yomigana?: string;
  department?: string;
  position?: string;
  contactPhone?: string;
  contactFax?: string;
  email?: string;
  deleted_at?: string | null;
  is_deleted?: boolean;
};

export type ClientItem = {
  id: string;
  code?: string;
  name: string;
  yomigana: string;
  isCustomer?: boolean;
  isSubcontractor?: boolean;
  isOther?: boolean;
  customerPaymentMonthType?: 'current' | 'next' | 'next_next' | null;
  customerPaymentDay?: number | null;
  subcontractorPaymentMonthType?: 'current' | 'next' | 'next_next' | null;
  subcontractorPaymentDay?: number | null;
  contacts?: PartnerContactItem[];
  deleted_at?: string | null;
  is_deleted?: boolean;
};

export type DailyWorkRecordItem = {
  id: string;
  targetPeriod: string;
  userId: string;
  taskId: string;
  workTime: number;
};

export type DailyWorkConfirmationItem = {
  id: string;
  targetPeriod: string;
  isConfirmed: boolean;
  confirmedBy?: string;
  confirmedAt?: string;
};

export type MonthlyIncentiveConfirmationItem = {
  id: string;
  targetPeriod: string;
  isConfirmed: boolean;
  confirmedBy?: string;
  confirmedAt?: string;
};

export type MonthlyIncentiveRecordItem = {
  id: string;
  targetPeriod: string;
  memberId?: string;
  taskId?: string;
  allocationAmount: number;
};

export type MonthlyIncentiveAllocationItem = MonthlyIncentiveRecordItem;

export type AllowanceDeductionRecordItem = {
  id: string;
  targetPeriod: string;
  memberId: string;
  itemId: string;
  quantity: number;
  unitPrice: number;
  createdAt?: string;
  updatedAt?: string;
};

export type DailyAllowanceRecordItem = {
  id: string;
  workRecordId: string;
  allowanceId: string;
  quantity: number;
  unitPrice: number;
};

export type DailyDeductionRecordItem = {
  id: string;
  workRecordId: string;
  deductionId: string;
  quantity: number;
  unitPrice: number;
};

export type FinancialRecordItem = {
  id: string;
  targetPeriod: string;
  period?: string;
  recordedDate?: string;
  projectId: string;
  clientId?: string;
  type: 'revenue' | 'expense' | 'reserve';
  subject: string;
  amount: number;
  remarks?: string;
  recordedBy?: string;
  activity_category?: 'production' | 'welfare';
  costCategory?: 'manufacturing' | 'sga';
  isLimited?: boolean;
};

export type MonthlyWageSummaryItem = {
  id: string;
  targetPeriod: string;
  memberId: string;
  workTime: number;
  wageRate: number | null;
  basicWage: number | null;
  incentiveTotal: number;
  otherAllowanceTotal: number;
  wageTotal: number;
  deductionTotal: number;
  payment: number;
};

export type MonthlyWageRecord = MonthlyWageSummaryItem;

export type MonthlyIncentiveDetailItem = {
  id: string;
  summaryId: string;
  taskId?: string;
  allocationAmount: number;
};

export type MonthlyAllowanceDeductionDetailItem = {
  id: string;
  summaryId: string;
  itemId?: string;
  itemCategory: 'allowance' | 'deduction';
  itemName: string;
  unitPrice: number;
  quantity: number;
  amount: number;
};

export type MonthlyAllowanceDetailItem = {
  id: string;
  summaryId: string;
  allowanceId?: string;
  allowanceName: string;
  unitPrice: number;
  quantity: number;
  amount: number;
};

export type MonthlyDeductionDetailItem = {
  id: string;
  summaryId: string;
  deductionId?: string;
  deductionName: string;
  unitPrice: number;
  quantity: number;
  amount: number;
};

export type MonthlyWageConfirmationItem = {
  id: string;
  targetPeriod: string;
  isConfirmed: boolean;
  confirmedBy?: string;
  confirmedAt?: string;
};


export type BudgetCategory = 'revenue' | 'expense' | 'reserve';

export type ProjectBudgetItem = {
  id: string;
  projectId: string;
  category: BudgetCategory;
  subject: string;
  taskId?: string;
  amount: number;
};

// UI usage: Represents a single row in the spreadsheet-like UI grid
export type ProjectBudgetGridRow = {
  id: string; // pseudo-id for rendering
  projectId: string;
  projectName?: string;
  projectType?: 'one-off' | 'ongoing';
  isTotalRow?: boolean;
  revenueSubject?: string;
  revenueAmount?: number;
  expenseSubject?: string;
  expenseAmount?: number;
  reserveSubject?: string;
  reserveAmount?: number;
  // Metadata for saving back
  revenueItemId?: string;
  expenseItemId?: string;
  expenseTaskId?: string;
  reserveItemId?: string;
};

export type SkillLevelItem = {
  id: string;
  office_id?: string;
  levelValue: number;
  description: string;
};

export type SkillEvaluationItem = {
  id: string;
  memberId: string;
  skillId: string;
  skillLevelId?: string;
};

// UI usage: cross-tabulation table row for skill evaluations
export type SkillEvaluationGridRow = {
  id: string; // memberId serves as row id
  memberCode?: string;
  memberName: string;
  memberYomigana?: string;
  evaluations: Record<string, string>; // mapping from skillId to skillLevelId
};

// スキル割当履歴（サブ行）
export type MemberSkillSettingRow = {
  id: string; // summary_id (UUID or NEW-xxx)
  member_id: string;
  valid_from: string;
  valid_to: string | null;
  evaluations: Record<string, string>; // skill_id -> skill_level_id
  [skillId: string]: any; // 動的スキルのフラットアクセス用
};

// 利用者＋スキル割当履歴（メイン行）
export type MemberWithSkillSettings = {
  id: string; // member_id
  code: string;
  name: string;
  yomigana: string;
  settings: MemberSkillSettingRow[];
};

export type ProjectFinancialRecordSubRow = {
  id: string;
  type: 'revenue' | 'expense' | 'reserve';
  subject: string;
  amount: number;
  period: string;
  recordedDate: string;
};

export type ProjectFinancialSummaryRow = {
  id: string; // projectId
  projectName: string;
  projectType: string;
  totalRevenue: number;
  totalExpense: number;
  totalReserve: number;
  records: ProjectFinancialRecordSubRow[];
};

export type ReserveSettingItem = {
  id: string;
  reserveType: string;                          // 積立金種別
  calcType: 'fixed_amount' | 'fixed_rate';     // 計算方式区分 ('fixed_amount': 定額, 'fixed_rate': 定率)
  fixedAmount: number;                          // 定額金額（円）
  fixedRate: number;                            // 定率（%）
  transferInMonthType?: 'current' | 'next' | 'next_next'; // 繰入月区分
  transferInDay?: number;                       // 繰入基準日 (1〜28, 99)
  transferOutMonthType?: 'current' | 'next' | 'next_next'; // 取崩月区分
  transferOutDay?: number;                      // 取崩基準日 (1〜28, 99)
  description?: string;                         // 目的・用途
  initialBalance?: number;                      // 初期残高（期首繰越額）
  is_deleted?: boolean;
  office_id?: string;
};

export type MemberRecipientCertificateItem = {
  id: string;
  memberId?: string;
  certificateNumber?: string;
  issuingMunicipality?: string;
  incomeCategory?: string;
  copaymentLimitAmount: number;
  disabilitySupportClass?: string;
  copaymentManagementType?: string;
  copaymentOfficeId?: string | null;
  copaymentOfficeCode?: string | null;
  copaymentOfficeName?: string;
  validFrom: string;
  validTo: string;
  remarks?: string;
  deleted_at?: string | null;
  is_deleted?: boolean;
};

export type MemberSupportPlanItem = {
  id: string;
  memberId?: string;
  validFrom: string;
  validTo: string;
  isDelivered: boolean;
  remarks?: string;
  deleted_at?: string | null;
  is_deleted?: boolean;
};

export type MemberWageSettingItem = {
  id: string;
  memberId?: string;
  wageRateId: string;
  startPeriod: string;
  endPeriod?: string | null;
  remarks?: string;
  deleted_at?: string | null;
  is_deleted?: boolean;
};

export type MemberWageAssignmentGridRow = {
  id: string; // member_id
  code: string;
  name: string;
  yomigana: string;
  wageSettings: MemberWageSettingItem[];
};

export type StaffAttendanceRecordRow = {
  id: string; // attendance record ID or temp id
  office_id: string;
  staff_id: string;
  staff_code: string;
  staff_name: string;
  staff_yomigana?: string;
  default_role?: string;
  date: string; // YYYY-MM-DD for DataTable singleDate filter
  work_date: string;
  start_time: string; // HH:mm
  end_time: string; // HH:mm
  break_minutes: number;
  assigned_role: string;
  actual_work_hours: number;
  remarks?: string;
  is_saved: boolean;
};

export type Tab = 
  | 'dashboard' | 'staff' | 'staffQualification' | 'staffOffice' | 'staffWorkStyle' | 'staffSchedule' | 'project' | 'projectUser' | 'memberRecipientCertificate' | 'memberSupportPlan' | 'memberOffice' | 'memberSchedule' | 'skillCategory' | 'skill' | 'skillLevel' | 'skillEvaluation' | 'baseWage' | 'allowance' | 'deduction' | 'closingDate' | 'salaryClosingDate' | 'baseWageAssignment' | 'client' | 'screenCalendar' | 'screenSchedule' | 'scheduleStaff' | 'scheduleMember' | 'screenAttendance' | 'attendanceMonth' | 'attendanceDay' | 'screenCalendarDailyReport' | 'calendarDailyReportCalendar' | 'calendarDailyReportDay' | 'staffAttendanceRecord' | 'dailyWorkRecord' | 'progressRecord' | 'rewardAllocation' | 'assigneeSummary' | 'budgetPlanning' | 'assigneeAllocation' | 'financialRecord' | 'projectFinancialRecord' | 'financialSummary' | 'projectFinancialSummary' | 'welfareFinancialSummary' | 'wageSummary' | 'averageWage' | 'screenComposition' | 'tableComposition' | 'screenDailyReport' | 'screenStaffDailyReport' | 'screenDailyWork' | 'screenProject' | 'screenRewardAllocation' | 'screenExpenseLedger' | 'expenseLedger' | 'screenAccounting' | 'accounting' | 'screenWageSummary' | 'screenUser' | 'screenStaff' | 'screenClient' | 'screenFinance' | 'screenSkill' | 'screenWage' | 'screenSalary' | 'screenReserve' | 'reserveSetting' | 'reserve'
  | 'screenFacility' | 'organization' | 'office' | 'officeReward' | 'serviceScheme'
  | 'screenOfficeSubtraction' | 'officeSubtraction'
  | 'screenWelfare' | 'serviceType' | 'baseReward' | 'rewardItem' | 'qualification' | 'staffRole' | 'regionalGrade' | 'regionalGradeRate' | 'regionalGradeLocation' | 'capacityTier' | 'staffingRatioTier' | 'wageAchievementTier'
  | 'screenAverageWage' | 'screenProductionBusiness' | 'screenWelfareBusiness' | 'screenReserveReport' | 'reserveSummary' | 'screenServiceProvisionSystem' | 'serviceProvisionSystem'
  | 'screenServiceBilling' | 'serviceBilling'
  | 'screenCalculationFormula' | 'calculationFormula';

export * from './serviceBilling';



