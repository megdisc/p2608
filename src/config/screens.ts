import { PAGE_NAMES } from '../constants';
import type { Tab } from '../types';

export type ScreenTabConfig = {
  id: Tab;
  label: string;
};

export type ScreenConfig = {
  screenName: string;
  tabs: ScreenTabConfig[];
};

export const SCREEN_CONFIGS: Record<string, ScreenConfig> = {
  SCREEN_DASHBOARD: {
    screenName: PAGE_NAMES.SCREEN_DASHBOARD,
    tabs: [
      { id: 'dashboard', label: PAGE_NAMES.SCREEN_DASHBOARD },
    ],
  },
  SCREEN_WELFARE: {
    screenName: PAGE_NAMES.SCREEN_WELFARE,
    tabs: [
      { id: 'serviceType', label: PAGE_NAMES.SERVICE_TYPE },
      { id: 'capacityTier', label: PAGE_NAMES.CAPACITY_TIER },
      { id: 'staffingRatioTier', label: PAGE_NAMES.STAFFING_RATIO_TIER },
      { id: 'wageAchievementTier', label: PAGE_NAMES.WAGE_ACHIEVEMENT_TIER },
      { id: 'baseReward', label: PAGE_NAMES.BASE_REWARD },
      { id: 'rewardItem', label: PAGE_NAMES.REWARD_ITEM },
      { id: 'qualification', label: PAGE_NAMES.QUALIFICATION },
      { id: 'staffRole', label: PAGE_NAMES.STAFF_ROLE },
      { id: 'regionalGradeRate', label: PAGE_NAMES.REGIONAL_GRADE_RATE },
      { id: 'regionalGradeLocation', label: PAGE_NAMES.REGIONAL_GRADE_LOCATION },
    ],
  },
  SCREEN_FACILITY: {
    screenName: PAGE_NAMES.SCREEN_FACILITY,
    tabs: [
      { id: 'organization', label: PAGE_NAMES.ORGANIZATION },
      { id: 'office', label: PAGE_NAMES.OFFICE },
      { id: 'officeReward', label: PAGE_NAMES.SERVICE_SYSTEM },
    ],
  },
  SCREEN_CLIENT: {
    screenName: PAGE_NAMES.SCREEN_CLIENT,
    tabs: [
      { id: 'client', label: PAGE_NAMES.CLIENT },
    ],
  },
  SCREEN_SKILL: {
    screenName: PAGE_NAMES.SCREEN_SKILL,
    tabs: [
      { id: 'skillCategory', label: PAGE_NAMES.SKILL_CATEGORY },
      { id: 'skill', label: PAGE_NAMES.SKILL },
      { id: 'skillLevel', label: PAGE_NAMES.SKILL_LEVEL },
    ],
  },
  SCREEN_WAGE: {
    screenName: PAGE_NAMES.SCREEN_WAGE,
    tabs: [
      { id: 'baseWage', label: PAGE_NAMES.BASE_WAGE },
      { id: 'allowance', label: PAGE_NAMES.ALLOWANCE },
      { id: 'deduction', label: PAGE_NAMES.DEDUCTION },
      { id: 'closingDate', label: PAGE_NAMES.TAB_CLOSING_DATE },
    ],
  },
  SCREEN_SALARY: {
    screenName: PAGE_NAMES.SCREEN_SALARY,
    tabs: [
      { id: 'salaryClosingDate', label: PAGE_NAMES.TAB_CLOSING_DATE },
    ],
  },
  SCREEN_RESERVE: {
    screenName: PAGE_NAMES.SCREEN_RESERVE,
    tabs: [
      { id: 'reserveSetting', label: PAGE_NAMES.TAB_RESERVE_SETTING },
    ],
  },
  SCREEN_USER: {
    screenName: PAGE_NAMES.SCREEN_USER,
    tabs: [
      { id: 'projectUser', label: PAGE_NAMES.PROJECT_USER },
      { id: 'memberRecipientCertificate', label: PAGE_NAMES.RECIPIENT_CERTIFICATE },
      { id: 'memberSupportPlan', label: PAGE_NAMES.SUPPORT_PLAN },
      { id: 'memberOffice', label: PAGE_NAMES.OFFICE },
      { id: 'memberSchedule', label: PAGE_NAMES.SERVICE_SCHEDULE },
      { id: 'skillEvaluation', label: PAGE_NAMES.SKILL_EVALUATION },
      { id: 'baseWageAssignment', label: PAGE_NAMES.BASE_WAGE_ASSIGNMENT },
    ],
  },
  SCREEN_STAFF: {
    screenName: PAGE_NAMES.SCREEN_STAFF,
    tabs: [
      { id: 'staff', label: PAGE_NAMES.STAFF },
      { id: 'staffQualification', label: PAGE_NAMES.QUALIFICATION },
      { id: 'staffOffice', label: PAGE_NAMES.OFFICE },
      { id: 'staffWorkStyle', label: PAGE_NAMES.WORK_STYLE },
      { id: 'staffSchedule', label: PAGE_NAMES.WORK_SCHEDULE },
    ],
  },
  SCREEN_PROJECT: {
    screenName: PAGE_NAMES.SCREEN_PROJECT,
    tabs: [
      { id: 'project', label: PAGE_NAMES.PROJECT_INFO },
      { id: 'budgetPlanning', label: PAGE_NAMES.BUDGET_PLANNING },
      { id: 'assigneeAllocation', label: PAGE_NAMES.ASSIGNEE_ALLOCATION },
      { id: 'progressRecord', label: PAGE_NAMES.PROGRESS_RECORD },
    ],
  },
  SCREEN_ACCOUNTING: {
    screenName: PAGE_NAMES.SCREEN_ACCOUNTING,
    tabs: [
      { id: 'expenseLedger', label: PAGE_NAMES.EXPENSE_LEDGER },
      { id: 'rewardAllocation', label: PAGE_NAMES.REWARD_ALLOCATION },
    ],
  },
  SCREEN_SCHEDULE: {
    screenName: PAGE_NAMES.SCREEN_SCHEDULE,
    tabs: [
      { id: 'attendanceMonth', label: PAGE_NAMES.TAB_CALENDAR },
      { id: 'scheduleMember', label: PAGE_NAMES.TAB_MEMBER },
      { id: 'scheduleStaff', label: PAGE_NAMES.TAB_STAFF },
    ],
  },
  SCREEN_DAILY_REPORT: {
    screenName: PAGE_NAMES.SCREEN_DAILY_REPORT,
    tabs: [
      { id: 'dailyWorkRecord', label: PAGE_NAMES.TAB_MEMBER },
      { id: 'staffAttendanceRecord', label: PAGE_NAMES.TAB_STAFF },
    ],
  },
  SCREEN_OFFICE_SUBTRACTION: {
    screenName: PAGE_NAMES.SCREEN_OFFICE_SUBTRACTION,
    tabs: [
      { id: 'officeSubtraction', label: PAGE_NAMES.OFFICE_SUBTRACTION },
    ],
  },
  SCREEN_WAGE_SUMMARY: {
    screenName: PAGE_NAMES.SCREEN_WAGE_SUMMARY,
    tabs: [
      { id: 'wageSummary', label: PAGE_NAMES.WAGE_SUMMARY },
    ],
  },
  SCREEN_AVERAGE_WAGE: {
    screenName: PAGE_NAMES.SCREEN_AVERAGE_WAGE,
    tabs: [
      { id: 'averageWage', label: PAGE_NAMES.AVERAGE_WAGE_SUMMARY },
    ],
  },
  SCREEN_SERVICE_PROVISION_SYSTEM: {
    screenName: PAGE_NAMES.SCREEN_SERVICE_PROVISION_SYSTEM,
    tabs: [
      { id: 'serviceProvisionSystem', label: PAGE_NAMES.TAB_SERVICE_PROVISION_SYSTEM },
    ],
  },
  SCREEN_PRODUCTION_BUSINESS: {
    screenName: PAGE_NAMES.SCREEN_PRODUCTION_BUSINESS,
    tabs: [
      { id: 'financialSummary', label: PAGE_NAMES.TAB_PERIOD_FINANCIAL },
      { id: 'projectFinancialSummary', label: PAGE_NAMES.TAB_PROJECT_FINANCIAL },
    ],
  },
  SCREEN_WELFARE_BUSINESS: {
    screenName: PAGE_NAMES.SCREEN_WELFARE_BUSINESS,
    tabs: [
      { id: 'welfareFinancialSummary', label: PAGE_NAMES.TAB_WELFARE_FINANCIAL },
    ],
  },
  SCREEN_RESERVE_REPORT: {
    screenName: PAGE_NAMES.SCREEN_RESERVE_REPORT,
    tabs: [
      { id: 'reserveSummary', label: PAGE_NAMES.TAB_RESERVE_SUMMARY },
    ],
  },
  SCREEN_SERVICE_BILLING: {
    screenName: PAGE_NAMES.SCREEN_SERVICE_BILLING,
    tabs: [
      { id: 'serviceBilling', label: PAGE_NAMES.SERVICE_BILLING },
    ],
  },
  SCREEN_TAB_COMPOSITION: {
    screenName: PAGE_NAMES.TAB_SCREEN_COMPOSITION,
    tabs: [
      { id: 'screenComposition', label: PAGE_NAMES.TAB_SCREEN_COMPOSITION },
    ],
  },
  SCREEN_TABLE_COMPOSITION: {
    screenName: PAGE_NAMES.TAB_TABLE_COMPOSITION,
    tabs: [
      { id: 'tableComposition', label: PAGE_NAMES.TAB_TABLE_COMPOSITION },
    ],
  },
  SCREEN_CALCULATION_FORMULA: {
    screenName: PAGE_NAMES.CALCULATION_FORMULA,
    tabs: [
      { id: 'calculationFormula', label: PAGE_NAMES.CALCULATION_FORMULA },
    ],
  }
};

export function getScreenConfigForTab(tabId: Tab): ScreenConfig | null {
  if (tabId === 'screenProject') return SCREEN_CONFIGS.SCREEN_PROJECT;
  if (
    tabId === 'screenAccounting' ||
    tabId === 'accounting' ||
    tabId === 'screenRewardAllocation' ||
    tabId === 'rewardAllocation' ||
    tabId === 'screenExpenseLedger' ||
    tabId === 'expenseLedger' ||
    tabId === 'projectFinancialRecord'
  ) {
    return SCREEN_CONFIGS.SCREEN_ACCOUNTING;
  }
  if (tabId === 'screenCalendar' || tabId === 'attendanceMonth' || tabId === 'screenSchedule' || tabId === 'scheduleStaff' || tabId === 'scheduleMember' || tabId === 'attendanceDay' || tabId === 'screenAttendance' || tabId === 'screenCalendarDailyReport' || tabId === 'calendarDailyReportCalendar' || tabId === 'calendarDailyReportDay') return SCREEN_CONFIGS.SCREEN_SCHEDULE;
  if (tabId === 'screenDailyReport' || tabId === 'staffAttendanceRecord' || tabId === 'dailyWorkRecord' || tabId === 'screenStaffDailyReport' || tabId === 'screenDailyWork') return SCREEN_CONFIGS.SCREEN_DAILY_REPORT;
  if (tabId === 'screenWageSummary' || tabId === 'wageSummary') return SCREEN_CONFIGS.SCREEN_WAGE_SUMMARY;
  if (tabId === 'screenAverageWage' || tabId === 'averageWage') return SCREEN_CONFIGS.SCREEN_AVERAGE_WAGE;
  if (tabId === 'screenServiceProvisionSystem' || tabId === 'serviceProvisionSystem') return SCREEN_CONFIGS.SCREEN_SERVICE_PROVISION_SYSTEM;
  if (tabId === 'screenProductionBusiness' || tabId === 'financialSummary' || tabId === 'projectFinancialSummary' || tabId === 'financialRecord' || tabId === 'screenFinance') return SCREEN_CONFIGS.SCREEN_PRODUCTION_BUSINESS;
  if (tabId === 'screenWelfareBusiness' || tabId === 'welfareFinancialSummary') return SCREEN_CONFIGS.SCREEN_WELFARE_BUSINESS;
  if (tabId === 'screenReserveReport' || tabId === 'reserveSummary') return SCREEN_CONFIGS.SCREEN_RESERVE_REPORT;
  if (tabId === 'screenServiceBilling' || tabId === 'serviceBilling') return SCREEN_CONFIGS.SCREEN_SERVICE_BILLING;
  if (tabId === 'screenUser') return SCREEN_CONFIGS.SCREEN_USER;
  if (tabId === 'screenStaff') return SCREEN_CONFIGS.SCREEN_STAFF;
  if (tabId === 'screenClient') return SCREEN_CONFIGS.SCREEN_CLIENT;
  if (
    tabId === 'screenWelfare' ||
    tabId === 'serviceType' ||
    tabId === 'baseReward' ||
    tabId === 'rewardItem' ||
    tabId === 'qualification' ||
    tabId === 'staffRole' ||
    tabId === 'regionalGrade' ||
    tabId === 'regionalGradeRate' ||
    tabId === 'regionalGradeLocation' ||
    tabId === 'capacityTier' ||
    tabId === 'staffingRatioTier' ||
    tabId === 'wageAchievementTier'
  ) return SCREEN_CONFIGS.SCREEN_WELFARE;
  if (tabId === 'screenFacility') return SCREEN_CONFIGS.SCREEN_FACILITY;
  if (tabId === 'screenSkill') return SCREEN_CONFIGS.SCREEN_SKILL;
  if (tabId === 'screenWage' || tabId === 'baseWage' || tabId === 'allowance' || tabId === 'deduction' || tabId === 'closingDate') return SCREEN_CONFIGS.SCREEN_WAGE;
  if (tabId === 'screenSalary' || tabId === 'salaryClosingDate') return SCREEN_CONFIGS.SCREEN_SALARY;
  if (tabId === 'screenReserve') return SCREEN_CONFIGS.SCREEN_RESERVE;
  if (tabId === 'screenComposition') return SCREEN_CONFIGS.SCREEN_TAB_COMPOSITION;
  if (tabId === 'tableComposition') return SCREEN_CONFIGS.SCREEN_TABLE_COMPOSITION;
  if (tabId === 'screenCalculationFormula' || tabId === 'calculationFormula') return SCREEN_CONFIGS.SCREEN_CALCULATION_FORMULA;

  for (const config of Object.values(SCREEN_CONFIGS)) {
    if (config.tabs.some(t => t.id === tabId)) {
      return config;
    }
  }
  return null;
}
