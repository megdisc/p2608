export type InventoryTableItem = {
  id: string; // UUID
  item_id: string; // UUID
  location_id: string; // UUID
  quantity: number;
  updated_at?: string;
};

export type MasterTableItem = {
  id: string; // UUID
  code: string; // e.g., ING-001
  name: string;
  yomigana: string;
  description: string;
  supplier_id: string; // UUID
  standard_price: number;
  standard_purchase_qty: number;
  category_id: string; // UUID
  location_id: string; // UUID
  is_deleted?: boolean;
  created_at?: string;
  updated_at?: string;
};

export type LocationTableItem = {
  id: string; // UUID
  code: string;
  name: string;
  yomigana: string;
  description: string;
  is_deleted?: boolean;
  created_at?: string;
  updated_at?: string;
};

export type CategoryTableItem = {
  id: string; // UUID
  code: string;
  name: string;
  yomigana: string;
  description: string;
  is_deleted?: boolean;
  created_at?: string;
  updated_at?: string;
};

export type SupplierTableItem = {
  id: string; // UUID
  code: string;
  name: string;
  yomigana: string;
  is_customer?: boolean;
  is_subcontractor?: boolean;
  is_other?: boolean;
  is_deleted?: boolean;
  created_at?: string;
  updated_at?: string;
};

export type TransactionTableItem = {
  id: string; // UUID
  date: string;
  item_id: string; // UUID
  type: '受入' | '払出';
  quantity: number;
  location_id: string; // UUID
  staff_id: string; // UUID
  created_at?: string;
};

export type UserTableItem = {
  id: string; // UUID
  email?: string;
  role: string;
  user_type: 'staff' | 'member';
  is_deleted?: boolean;
  created_at?: string;
  updated_at?: string;
};

export type OrganizationTableItem = {
  id?: string; // UUID
  name: string;
  representative_name?: string | null;
  corporate_number?: string | null;
  fiscal_year_closing_month?: number;
  fiscal_year_closing_day?: number;
  valid_from?: string;
  valid_to?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type OfficeTableItem = {
  id: string; // UUID
  code?: string;
  name: string;
  short_name?: string;
  office_number?: string | null;
  standard_weekly_hours?: number;
  valid_from?: string;
  valid_to?: string | null;
  is_deleted?: boolean;
  created_at?: string;
  updated_at?: string;
};

export type OfficeSubtractionRecordTableItem = {
  id: string; // UUID
  office_id: string; // UUID
  service_type_id: string; // UUID
  target_period: string; // 'YYYY-MM'
  reward_item_id: string; // UUID
  is_applied: boolean;
  judgement_source: 'auto' | 'manual';
  target_dates?: string[] | null;
  created_at?: string;
  updated_at?: string;
};

export type StaffTableItem = {
  id: string; // UUID
  user_id?: string; // UUID
  code?: string;
  name: string;
  yomigana: string;
  is_deleted?: boolean;
  created_at?: string;
  updated_at?: string;
};

export type MemberTableItem = {
  id: string; // UUID
  user_id?: string; // UUID
  code?: string;
  name: string;
  yomigana?: string;
  is_deleted?: boolean;
  created_at?: string;
  updated_at?: string;
};

export type StocktakingTableItem = {
  id: string; // UUID
  date: string;
  item_id: string; // UUID
  system_qty: number;
  actual_qty: number;
  difference: number;
  staff_id: string; // UUID
  location_id: string; // UUID
  created_at?: string;
};

export type QualificationTableItem = {
  id: string; // UUID
  code: string;
  name: string;
  category?: string;
  description?: string;
  valid_from?: string;
  valid_to?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type StaffQualificationSettingTableItem = {
  id?: string; // UUID
  staff_id: string; // UUID
  qualification_id: string; // UUID
  license_number?: string;
  acquired_on?: string;
  valid_until?: string;
  is_primary?: boolean;
  created_at?: string;
  updated_at?: string;
};

export type StaffRoleSettingSummaryTableItem = {
  id?: string; // UUID
  office_staff_setting_id: string; // UUID (FK -> office_staff_settings.id)
  employment_type?: string;
  duty_type?: string;
  weekly_working_hours?: number;
  valid_from: string;
  valid_to?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type StaffRoleTableItem = {
  id: string; // UUID
  code: string;
  name: string;
  category: string;
  is_direct_care?: boolean;
  description?: string;
  sort_order?: number;
  valid_from?: string;
  valid_to?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type StaffRoleSettingDetailTableItem = {
  id?: string; // UUID
  summary_id: string; // UUID
  staff_role: string;
  staff_role_id?: string; // UUID (FK -> staff_roles.id)
  allocated_hours?: number | null;
  created_at?: string;
  updated_at?: string;
};

// 後方互換用エイリアス
export type StaffRoleSummaryTableItem = StaffRoleSettingSummaryTableItem;
export type StaffRoleDetailTableItem = StaffRoleSettingDetailTableItem;
export type StaffWorkStyleSummaryTableItem = StaffRoleSettingSummaryTableItem;
export type StaffWorkStyleDetailTableItem = StaffRoleSettingDetailTableItem;

export type OfficeStaffSettingSummaryTableItem = {
  id?: string; // UUID
  office_id: string; // UUID
  valid_from: string;
  valid_to?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type OfficeStaffSettingDetailTableItem = {
  id?: string; // UUID
  summary_id: string; // UUID
  staff_id: string; // UUID
  created_at?: string;
  updated_at?: string;
};

export type OfficeStaffSettingTableItem = {
  id?: string; // UUID
  office_id: string; // UUID
  staff_id: string; // UUID
  valid_from?: string;
  valid_to?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type ServiceTypeTableItem = {
  id: string; // UUID
  code: string;
  name: string;
  description?: string;
  personnel_cost_ratio?: number;
  valid_from?: string;
  valid_to?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type BaseRewardItemTableItem = {
  id: string; // UUID
  service_type_id: string; // UUID
  service_code?: string; // サービスコード（国保連請求公定コード 例: 111111）
  capacity_tier: string;
  staffing_ratio: string;
  wage_achievement_tier: string;
  base_units: number;
  valid_from: string;
  valid_to?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type RewardItemTableItem = {
  id: string; // UUID
  service_type_id: string; // UUID
  code: string;
  name: string;
  item_category?: string;
  calc_type?: string;
  unit_value?: number;
  calc_rate?: number;
  occurrence_type?: string;
  monthly_limit_count?: number;
  valid_from?: string;
  valid_to?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type RegionalGradeRateTableItem = {
  id: string; // UUID
  grade: string;
  premium_rate: number;
  display_order: number;
  valid_from?: string;
  valid_to?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type RegionalGradeLocationTableItem = {
  id: string; // UUID
  prefecture: string;
  city: string;
  grade: string;
  valid_from?: string;
  valid_to?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type RegionalGradeTableItem = {
  id: string; // UUID
  prefecture: string;
  city: string;
  grade: string;
  premium_rate: number;
  display_order?: number;
  valid_from?: string;
  valid_to?: string | null;
  deleted_at?: string | null;
  is_deleted?: boolean;
  created_at?: string;
  updated_at?: string;
};

export type OfficeServiceTypeSettingSummaryTableItem = {
  id?: string; // UUID
  office_id: string; // UUID
  service_type_id?: string; // UUID
  valid_from: string;
  valid_to?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type OfficeServiceTypeSettingDetailTableItem = {
  id?: string; // UUID
  summary_id: string; // UUID
  service_type_id: string; // UUID
  capacity?: number;
  office_number?: string | null;
  staffing_ratio?: string | null;
  is_deleted?: boolean;
  deleted_at?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type OfficeServiceTypeSettingTableItem = {
  id?: string; // UUID
  office_id: string; // UUID
  service_type_id: string; // UUID
  capacity?: number;
  office_number?: string | null;
  staffing_ratio?: string | null;
  valid_from?: string;
  valid_to?: string | null;
  deleted_at?: string | null;
  is_deleted?: boolean;
  created_at?: string;
  updated_at?: string;
};

export type PartnerContactTableItem = {
  id: string; // UUID
  partner_id: string; // UUID
  name: string;
  yomigana?: string;
  department?: string;
  position?: string;
  deleted_at?: string | null;
  is_deleted?: boolean;
  created_at?: string;
  updated_at?: string;
};

export type OfficeMemberSettingSummaryTableItem = {
  id?: string; // UUID
  office_id: string; // UUID
  valid_from: string;
  valid_to?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type OfficeMemberSettingDetailTableItem = {
  id?: string; // UUID
  summary_id: string; // UUID
  member_id: string; // UUID
  created_at?: string;
  updated_at?: string;
};

export type OfficeMemberSettingTableItem = {
  id?: string; // UUID
  office_id: string; // UUID
  member_id: string; // UUID
  valid_from?: string;
  valid_to?: string | null;
  is_primary?: boolean;
  created_at?: string;
  updated_at?: string;
};

export type ProjectTableItem = {
  id?: string; // UUID
  office_id: string; // UUID
  name: string;
  code: string;
  client_id?: string | null;
  project_type?: string;
  settlement_year_month?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  deleted_at?: string | null;
  is_deleted?: boolean;
  created_at?: string;
  updated_at?: string;
};

export type MemberRecipientCertificateTableItem = {
  id: string; // UUID
  member_id: string; // UUID
  certificate_number?: string;
  issuing_municipality?: string;
  income_category?: string;
  copayment_limit_amount: number;
  disability_support_class?: string;
  copayment_management_type?: string;
  copayment_office_id?: string | null;
  copayment_office_code?: string | null;
  copayment_office_name?: string;
  valid_from: string;
  valid_to: string;
  remarks?: string;
  deleted_at?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type SkillCategoryTableItem = {
  id: string; // UUID
  office_id?: string; // UUID
  name: string;
  description?: string;
  deleted_at?: string | null;
  is_deleted?: boolean;
  created_at?: string;
  updated_at?: string;
};

export type OfficeRewardSummaryTableItem = {
  id: string; // UUID
  office_id: string; // UUID
  service_type_id: string; // UUID
  valid_from: string;
  valid_to?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type OfficeRewardDetailTableItem = {
  id: string; // UUID
  summary_id: string; // UUID
  reward_item_id: string; // UUID
  created_at?: string;
  updated_at?: string;
};

// スケジュール（基本予定・例外予定）
export type StaffBasicScheduleTableItem = {
  id?: string; // UUID
  office_id: string; // UUID
  staff_id: string; // UUID
  day_of_week: number; // 0: 日曜日 〜 6: 土曜日
  is_work_day: boolean;
  start_time?: string | null;
  end_time?: string | null;
  break_minutes: number;
  scheduled_hours?: number | null; // 自動算出
  remarks?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type StaffExceptionScheduleTableItem = {
  id?: string; // UUID
  office_id: string; // UUID
  staff_id: string; // UUID
  target_date: string; // YYYY-MM-DD
  is_work_day: boolean;
  start_time?: string | null;
  end_time?: string | null;
  break_minutes: number;
  scheduled_hours?: number | null; // 自動算出
  remarks?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type MemberBasicScheduleTableItem = {
  id?: string; // UUID
  office_id: string; // UUID
  member_id: string; // UUID
  day_of_week: number; // 0: 日曜日 〜 6: 土曜日
  is_scheduled: boolean;
  status: string; // 'present' | 'absent' | 'offsite' | 'remote' 等
  start_time?: string | null;
  end_time?: string | null;
  break_minutes: number;
  service_hours?: number | null; // 自動算出
  has_meal: boolean;
  has_pickup: boolean;
  has_dropoff: boolean;
  remarks?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type MemberExceptionScheduleTableItem = {
  id?: string; // UUID
  office_id: string; // UUID
  member_id: string; // UUID
  target_date: string; // YYYY-MM-DD
  is_scheduled: boolean;
  status: string; // 'present' | 'absent' | 'offsite' | 'remote' 等
  start_time?: string | null;
  end_time?: string | null;
  break_minutes: number;
  service_hours?: number | null; // 自動算出
  has_meal: boolean;
  has_pickup: boolean;
  has_dropoff: boolean;
  remarks?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type MemberSkillSettingSummaryTableItem = {
  id?: string; // UUID
  member_id: string; // UUID (FK -> members.id)
  valid_from: string; // YYYY-MM-DD
  valid_to?: string | null; // YYYY-MM-DD
  created_at?: string;
  updated_at?: string;
};

export type MemberSkillSettingDetailTableItem = {
  id?: string; // UUID
  summary_id: string; // UUID (FK -> member_skill_setting_summaries.id)
  skill_id: string; // UUID (FK -> skill_items.id)
  skill_level_id: string; // UUID (FK -> skill_level_items.id)
  created_at?: string;
  updated_at?: string;
};

// 後方互換用エイリアス
export type MemberSkillSettingTableItem = MemberSkillSettingDetailTableItem;

export type AllowanceDeductionDetailTableItem = {
  id?: string; // UUID
  summary_id: string; // UUID (FK -> wage_snapshot.id)
  item_id?: string | null; // UUID (FK -> allowance_deduction_items.id)
  item_category: 'allowance' | 'deduction';
  item_name: string;
  unit_price: number;
  quantity: number;
  amount: number;
  created_at?: string;
  updated_at?: string;
};

// 後方互換用エイリアス
export type AllowanceDetailTableItem = AllowanceDeductionDetailTableItem;
export type DeductionDetailTableItem = AllowanceDeductionDetailTableItem;

// 工賃基準日設定
export type WageClosingSettingTableItem = {
  id?: string; // UUID
  office_id: string; // UUID (FK -> offices.id)
  closing_day: number; // 1-31, 99:末日
  payment_month_type: 'current' | 'next' | 'next_next';
  payment_day: number; // 1-31, 99:末日
  average_wage_calc_basis: 'closing_date' | 'payment_date';
  valid_from: string; // YYYY-MM-DD
  valid_to?: string | null; // YYYY-MM-DD
  created_at?: string;
  updated_at?: string;
};

// 6. 日次実績の記録
export type DailyClosingTableItem = {
  id?: string;
  target_period: string; // YYYY-MM-DD
  confirmed_at: string;
  confirmed_by?: string | null;
  is_confirmed: boolean;
  created_at?: string;
  updated_at?: string;
};
export type DailyRecordClosingTableItem = DailyClosingTableItem;
export type DailyWorkConfirmationTableItem = DailyClosingTableItem;

// 7. 月次実績の記録
export type FinancialRecordTableItem = {
  id?: string;
  office_id: string;
  target_period: string;
  project_id?: string | null;
  client_id?: string | null;
  recorded_by?: string | null;
  type: 'revenue' | 'expense' | 'reserve';
  activity_category: 'production' | 'welfare';
  cost_category?: 'manufacturing' | 'selling_general_admin' | 'none' | null;
  subject: string;
  amount: number;
  remarks?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type IncentiveRecordTableItem = {
  id?: string;
  target_period: string; // YYYY-MM-DD (取引時期)
  member_id: string;
  task_id: string;
  allocation_amount: number;
  created_at?: string;
  updated_at?: string;
};

// 8. 集計結果の記録（スナップショット）
export type MonthlyClosingTableItem = {
  id?: string;
  office_id: string;
  target_period: string; // YYYY-MM
  is_settlement_confirmed: boolean;
  settlement_confirmed_at?: string | null;
  settlement_confirmed_by?: string | null;
  is_financial_confirmed: boolean;
  financial_confirmed_at?: string | null;
  financial_confirmed_by?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type FinancialSnapshotTableItem = FinancialRecordTableItem;

export type ServiceBillingSnapshotTableItem = {
  id?: string;
  office_id: string;
  member_id: string;
  target_period: string; // YYYY-MM
  attendance_days: number;
  base_reward_units: number;
  addition_units: number;
  subtraction_units: number;
  total_units: number;
  unit_price: number;
  total_cost_amount: number;
  calculated_copayment_amount: number;
  copayment_limit_amount: number;
  final_copayment_amount: number;
  benefit_billing_amount: number;
  actual_expense_amount: number;
  total_member_billed_amount: number;
  status: 'draft' | 'confirmed';
  created_at?: string;
  updated_at?: string;
};

// 利用者個別支援計画
export type MemberSupportPlanTableItem = {
  id: string; // UUID
  member_id: string; // UUID
  valid_from: string; // YYYY-MM-DD
  valid_to?: string | null; // YYYY-MM-DD
  is_delivered: boolean;
  remarks?: string | null;
  deleted_at?: string | null;
  is_deleted?: boolean;
  created_at?: string;
  updated_at?: string;
};

// 工賃・控除総額スナップショット
export type WageSnapshotTableItem = {
  id?: string;
  office_id: string;
  target_period: string; // YYYY-MM
  payment_date?: string; // YYYY-MM-DD (工賃支給日・取引時期)
  member_id: string;
  work_time: number;
  wage_rate: number;
  basic_wage: number;
  incentive_total: number;
  other_allowance_total: number;
  wage_total: number;
  service_fee_copayment?: number;
  manual_service_fee_copayment?: number | null;
  service_fee_deduction: number;
  actual_expense_deduction: number;
  deduction_total: number;
  payment: number;
  created_at?: string;
  updated_at?: string;
};

// インセンティブスナップショット
export type IncentiveSnapshotTableItem = {
  id?: string;
  summary_id: string; // FK -> wage_snapshot.id (工賃・控除総額スナップショット)
  target_period?: string; // YYYY-MM-DD (取引時期)
  task_id: string;
  allocation_amount: number;
  created_at?: string;
  updated_at?: string;
};

// 加算手当・実費控除スナップショット
export type AllowanceDeductionSnapshotTableItem = AllowanceDeductionDetailTableItem;








