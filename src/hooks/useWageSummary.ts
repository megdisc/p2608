import { useState, useCallback, useMemo } from 'react';
import { supabase } from '../lib';
import { getCurrentJSTMonth, compareValues, getPeriodForClosingMonth } from '../utils';

export type WageRow = {
  id: string;
  code: string;
  name: string;
  yomigana: string;
  wageRate: number | null;
  workTime: number;
  basicWage: number | null;
  taskIncentives: { projectName: string; taskName: string; amount: number }[];
  incentiveTotal: number;
  allowanceItems: { name: string; amount: number; remarks?: string }[];
  allowanceTotal: number;
  wageTotal: number;
  autoServiceFeeCopayment: number;
  manualServiceFeeCopayment: number | null;
  serviceFeeCopayment: number;
  autoServiceFeeRemarks?: string;
  serviceFeeRemarks?: string;
  actualExpenseTotal: number;
  deductionItems: { name: string; amount: number; remarks?: string }[];
  dedA: number | null;
  dedB: number | null;
  dedTotal: number;
  payment: number;
};

export function useWageSummary() {
  const [data, setData] = useState<WageRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(() => getCurrentJSTMonth());
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 50;
  const [sortConfig, setSortConfig] = useState<{ key: string, direction: 'asc' | 'desc' } | null>({ key: 'name', direction: 'asc' });

  const [isMonthlySettlementConfirmed, setIsMonthlySettlementConfirmed] = useState(false);
  const [hasProvisionalDailyWork, setHasProvisionalDailyWork] = useState(false);
  const [isWageSummaryConfirmedState, setIsWageSummaryConfirmedState] = useState(false);
  const [closingPeriod, setClosingPeriod] = useState<{ startDate: string; endDate: string; closingDay: number }>({
    startDate: '',
    endDate: '',
    closingDay: 25,
  });

  const canConfirmWageSummary = useMemo(() => {
    return isMonthlySettlementConfirmed && !hasProvisionalDailyWork;
  }, [isMonthlySettlementConfirmed, hasProvisionalDailyWork]);

  const isWageSummaryConfirmed = isWageSummaryConfirmedState;

  const fetchWageSummary = useCallback(async (monthStr: string, officeId?: string) => {
    try {
      setLoading(true);

      // 締め日設定の取得
      const { data: closingSettingsData } = await supabase.from('wage_closing_settings').select('*');
      const closingSettings = closingSettingsData || [];

      const officeClosingMap = new Map<string, number>();
      closingSettings.forEach((cs: any) => {
        const startYm = cs.valid_from ? cs.valid_from.substring(0, 7) : '1900-01';
        const endYm = cs.valid_to ? cs.valid_to.substring(0, 7) : '2999-12';
        if (monthStr >= startYm && monthStr <= endYm) {
          officeClosingMap.set(cs.office_id, Number(cs.closing_day) || 25);
        } else if (!officeClosingMap.has(cs.office_id)) {
          officeClosingMap.set(cs.office_id, Number(cs.closing_day) || 25);
        }
      });

      let currentClosingDay = 25;
      if (officeId && officeId !== 'all') {
        currentClosingDay = officeClosingMap.get(officeId) || 25;
      } else if (closingSettings.length > 0) {
        currentClosingDay = Number(closingSettings[0].closing_day) || 25;
      }

      const activePeriod = getPeriodForClosingMonth(monthStr, currentClosingDay);
      setClosingPeriod({
        startDate: activePeriod.startDate,
        endDate: activePeriod.endDate,
        closingDay: currentClosingDay,
      });

      let queryStartDate = activePeriod.startDate;
      let queryEndDate = activePeriod.endDate;
      if (!officeId || officeId === 'all') {
        closingSettings.forEach((cs: any) => {
          const p = getPeriodForClosingMonth(monthStr, Number(cs.closing_day) || 25);
          if (p.startDate < queryStartDate) queryStartDate = p.startDate;
          if (p.endDate > queryEndDate) queryEndDate = p.endDate;
        });
      }

      let officeMembersQuery = supabase.from('office_member_settings').select('*');
      if (officeId) {
        officeMembersQuery = officeMembersQuery.eq('office_id', officeId);
      }

      const [
        membersRes,
        wageRatesRes,
        wageEvalsRes,
        projectsRes,
        budgetsRes,
        workRes,
        attendanceRes,
        allowancesMasterRes,
        deductionsMasterRes,
        dailyConfirmRes,
        monthlyIncentiveConfirmRes,
        monthlyIncentiveRecordsRes,
        wageConfirmRes,
        wageHeaderConfirmRes,
        officeSettingsRes,
        monthlyIncentiveDetailsRes,
        allowanceDeductionDetailsRes,
        recipientCertificatesRes,
        serviceBillingSummariesRes,
        staffAttendanceRes
      ] = await Promise.all([
        supabase.from('members').select('*').order('yomigana', { ascending: true }),
        supabase.from('wage_rates').select('*').eq('is_deleted', false).order('sort_order', { ascending: true }),
        supabase.from('member_wage_evaluations').select('*').order('created_at', { ascending: false }),
        supabase.from('projects').select(`
          id, name, code, project_type, office_id,
          project_tasks (
            id, name, is_deleted, is_completed, completed_at,
            project_task_assignees ( member_id, staff_id )
          )
        `).eq('is_deleted', false),
        supabase.from('financial_records').select('*').gte('target_period', queryStartDate).lte('target_period', queryEndDate).eq('type', 'expense'),
        supabase.from('daily_work_records').select('target_period, member_id, task_id, work_time, office_id').gte('target_period', queryStartDate).lte('target_period', queryEndDate),
        supabase.from('member_attendance_records').select('*').gte('target_period', queryStartDate).lte('target_period', queryEndDate),
        supabase.from('allowances').select('*').eq('is_deleted', false).order('sort_order', { ascending: true }),
        supabase.from('deductions').select('*').eq('is_deleted', false).order('sort_order', { ascending: true }),
        supabase.from('daily_closings').select('target_period').gte('target_period', queryStartDate).lte('target_period', queryEndDate).eq('is_confirmed', true),
        supabase.from('monthly_closings').select('target_period').eq('target_period', monthStr).eq('is_settlement_confirmed', true),
        supabase.from('incentive_records').select('*').eq('target_period', monthStr),
        supabase.from('wage_snapshot').select('*').eq('target_period', monthStr),
        supabase.from('monthly_closings').select('target_period').eq('target_period', monthStr).eq('is_financial_confirmed', true),
        officeMembersQuery,
        supabase.from('incentive_snapshot').select('*'),
        supabase.from('allowance_deduction_snapshot').select('*'),
        supabase.from('member_recipient_certificates').select('*').or('is_deleted.eq.false,is_deleted.is.null'),
        supabase.from('service_billing_snapshot').select('*').eq('target_period', monthStr),
        supabase.from('staff_attendance_records').select('*').gte('work_date', queryStartDate).lte('work_date', queryEndDate)
      ]);

      if (membersRes.error) throw membersRes.error;
      if (projectsRes.error) throw projectsRes.error;
      if (budgetsRes.error) throw budgetsRes.error;
      if (workRes.error) throw workRes.error;

      const dbWageRecordMap = new Map((wageConfirmRes.data || []).map((r: any) => [r.member_id, r]));

      // Check monthly wage confirmation
      let wageConfirmed = Boolean(wageHeaderConfirmRes.data && wageHeaderConfirmRes.data.length > 0);
      if (!wageConfirmed) {
        try {
          const savedWage = localStorage.getItem('monthly_wage_confirmations');
          const listWage = savedWage ? JSON.parse(savedWage) : [];
          wageConfirmed = listWage.includes(monthStr);
        } catch {}
      }
      setIsWageSummaryConfirmedState(wageConfirmed);

      // Check monthly settlement confirmation
      let monthlyConfirmed = false;
      if (monthlyIncentiveConfirmRes.data && monthlyIncentiveConfirmRes.data.length > 0) {
        monthlyConfirmed = true;
      } else {
        try {
          const saved = localStorage.getItem('monthly_settlement_confirmed');
          const list = saved ? JSON.parse(saved) : ['2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06', '2026-07', '2027-07'];
          monthlyConfirmed = list.includes(monthStr);
        } catch {
          monthlyConfirmed = ['2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06', '2026-07', '2027-07'].includes(monthStr);
        }
      }
      setIsMonthlySettlementConfirmed(monthlyConfirmed);

      const memberOfficeSettingsMap = new Map<string, string>(
        (officeSettingsRes.data || []).map((s: any) => [s.member_id, s.office_id])
      );

      // Check daily work confirmations for dates with work_time > 0 within the closing period
      const workRecords = workRes.data || [];
      const confirmedDateSet = new Set((dailyConfirmRes.data || []).map((d: any) => d.target_period || d.date));

      try {
        const savedDaily = localStorage.getItem('daily_work_confirmations');
        if (savedDaily) {
          JSON.parse(savedDaily).forEach((d: string) => confirmedDateSet.add(d));
        }
      } catch {}

      let provisionalDaily = false;
      for (const w of workRecords) {
        if (Number(w.work_time) > 0) {
          const wOfficeId = w.office_id || memberOfficeSettingsMap.get(w.member_id) || officeId;
          const wClosingDay = (wOfficeId && officeClosingMap.get(wOfficeId)) || currentClosingDay;
          const wPeriod = getPeriodForClosingMonth(monthStr, wClosingDay);
          const wDate = w.target_period;
          if (wDate >= wPeriod.startDate && wDate <= wPeriod.endDate) {
            if (!confirmedDateSet.has(wDate)) {
              provisionalDaily = true;
              break;
            }
          }
        }
      }
      setHasProvisionalDailyWork(provisionalDaily);

      const allMembers = membersRes.data || [];
      const projects = (projectsRes.data || []).filter((p: any) => !officeId || p.office_id === officeId);
      const allowanceMasterList = allowancesMasterRes.data || [];
      const deductionMasterList = deductionsMasterRes.data || [];
      const attendanceRecords = attendanceRes.data || [];

      const activeOfficeMemberIds = new Set((officeSettingsRes.data || []).map((s: any) => s.member_id));

      const members = allMembers.filter((m: any) => {
        if (officeId && !activeOfficeMemberIds.has(m.id)) {
          return false;
        }
        if (!m.is_deleted) return true;
        const mOfficeId = memberOfficeSettingsMap.get(m.id) || officeId;
        const mClosingDay = (mOfficeId && officeClosingMap.get(mOfficeId)) || currentClosingDay;
        const mPeriod = getPeriodForClosingMonth(monthStr, mClosingDay);
        const memberWorks = (workRes.data || []).filter((w: any) =>
          w.member_id === m.id &&
          w.target_period >= mPeriod.startDate &&
          w.target_period <= mPeriod.endDate
        );
        const totalWorkTime = memberWorks.reduce((sum: number, w: any) => sum + Number(w.work_time), 0);
        return totalWorkTime > 0;
      }).map((m: any) => ({
        ...m,
        name: m.is_deleted ? `${m.name} (削除済)` : m.name
      }));

      const wageRateInfoMap = new Map<string, { wage: number; officeId: string | null }>(
        (wageRatesRes.data || []).map((w: any) => [w.id, { wage: Number(w.wage), officeId: w.office_id || null }])
      );

      const memberOfficeWageMap = new Map<string, number>();
      const memberDefaultWageMap = new Map<string, number>();

      const filteredWageEvals = (wageEvalsRes.data || []).filter((ev: any) => {
        const start = ev.start_period || '';
        const end = ev.end_period || '';
        if (start && monthStr < start) return false;
        if (end && monthStr > end) return false;
        return true;
      });
      const evalsToUse = filteredWageEvals.length > 0 ? filteredWageEvals : (wageEvalsRes.data || []);

      evalsToUse.forEach((ev: any) => {
        const wageInfo = wageRateInfoMap.get(ev.wage_rate_id);
        if (wageInfo) {
          if (!memberDefaultWageMap.has(ev.member_id)) {
            memberDefaultWageMap.set(ev.member_id, wageInfo.wage);
          }
          if (wageInfo.officeId) {
            const key = `${ev.member_id}_${wageInfo.officeId}`;
            if (!memberOfficeWageMap.has(key)) {
              memberOfficeWageMap.set(key, wageInfo.wage);
            }
          }
        }
      });



      const taskMap = new Map<string, { taskName: string; projectName: string }>();
      (projectsRes.data || []).forEach((p: any) => {
        (p.project_tasks || []).forEach((t: any) => {
          taskMap.set(t.id, { taskName: t.name, projectName: p.name });
        });
      });

      const dbIncentiveDetailsMap = new Map<string, any[]>();
      (monthlyIncentiveDetailsRes.data || []).forEach((d: any) => {
        if (!dbIncentiveDetailsMap.has(d.summary_id)) dbIncentiveDetailsMap.set(d.summary_id, []);
        dbIncentiveDetailsMap.get(d.summary_id)!.push(d);
      });

      const dbAllowanceDetailsMap = new Map<string, any[]>();
      const dbDeductionDetailsMap = new Map<string, any[]>();

      (allowanceDeductionDetailsRes.data || []).forEach((d: any) => {
        if (d.item_category === 'allowance' || d.allowance_name) {
          if (!dbAllowanceDetailsMap.has(d.summary_id)) dbAllowanceDetailsMap.set(d.summary_id, []);
          dbAllowanceDetailsMap.get(d.summary_id)!.push({
            ...d,
            allowance_name: d.item_name || d.allowance_name,
          });
        } else if (d.item_category === 'deduction' || d.deduction_name) {
          if (!dbDeductionDetailsMap.has(d.summary_id)) dbDeductionDetailsMap.set(d.summary_id, []);
          dbDeductionDetailsMap.get(d.summary_id)!.push({
            ...d,
            deduction_name: d.item_name || d.deduction_name,
          });
        }
      });

      const memberCertMap = new Map<string, any>();
      const sortedCerts = [...(recipientCertificatesRes.data || [])].sort((a: any, b: any) => 
        (b.valid_from || '').localeCompare(a.valid_from || '')
      );
      sortedCerts.forEach((c: any) => {
        const start = c.valid_from ? c.valid_from.substring(0, 7) : '1900-01';
        const end = c.valid_to ? c.valid_to.substring(0, 7) : '2999-12';
        if (monthStr >= start && monthStr <= end) {
          memberCertMap.set(c.member_id, c);
        } else if (!memberCertMap.has(c.member_id)) {
          memberCertMap.set(c.member_id, c);
        }
      });

      const serviceBillingMap = new Map<string, any>(
        (serviceBillingSummariesRes.data || []).map((b: any) => [b.member_id, b])
      );

      const staffAttendanceRecords = staffAttendanceRes.data || [];

      const rows: WageRow[] = members.map((member: any) => {
        const dbRecord: any = dbWageRecordMap.get(member.id);

        const memberOfficeIdRaw = memberOfficeSettingsMap.get(member.id) || officeId || null;
        const memberClosingDay = (memberOfficeIdRaw && officeClosingMap.get(memberOfficeIdRaw)) || currentClosingDay;
        const memberPeriod = getPeriodForClosingMonth(monthStr, memberClosingDay);

        const memberWorks = (workRes.data || []).filter((w: any) => 
          w.member_id === member.id &&
          w.target_period >= memberPeriod.startDate &&
          w.target_period <= memberPeriod.endDate
        );
        const memberAttendances = attendanceRecords.filter((a: any) => 
          a.member_id === member.id &&
          a.target_period >= memberPeriod.startDate &&
          a.target_period <= memberPeriod.endDate
        );
        const totalWorkTime = memberWorks.reduce((sum: number, w: any) => sum + Number(w.work_time), 0);

        let calculatedBasicWage = 0;
        let hasValidRate = false;

        memberWorks.forEach((w: any) => {
          const time = Number(w.work_time);
          if (time > 0) {
            let rate: number | null = null;
            if (w.office_id && memberOfficeWageMap.has(`${member.id}_${w.office_id}`)) {
              rate = memberOfficeWageMap.get(`${member.id}_${w.office_id}`)!;
            } else if (memberDefaultWageMap.has(member.id)) {
              rate = memberDefaultWageMap.get(member.id)!;
            }

            if (rate !== null) {
              hasValidRate = true;
              calculatedBasicWage += rate * time;
            }
          }
        });

        const basicWage = hasValidRate ? Math.floor(calculatedBasicWage) : null;
        let wageRate: number | null = memberDefaultWageMap.get(member.id) ?? null;
        const primaryWorkOfficeId = memberWorks.find((w: any) => w.office_id && Number(w.work_time) > 0)?.office_id;
        const memberOfficeId = primaryWorkOfficeId || memberOfficeSettingsMap.get(member.id) || null;

        if (primaryWorkOfficeId && memberOfficeWageMap.has(`${member.id}_${primaryWorkOfficeId}`)) {
          wageRate = memberOfficeWageMap.get(`${member.id}_${primaryWorkOfficeId}`)!;
        }

        const finalWorkTime = dbRecord?.work_time !== undefined && dbRecord?.work_time !== null ? Number(dbRecord.work_time) : totalWorkTime;
        const finalWageRate = dbRecord?.wage_rate !== undefined && dbRecord?.wage_rate !== null ? Number(dbRecord.wage_rate) : wageRate;
        const finalBasicWage = dbRecord?.basic_wage !== undefined && dbRecord?.basic_wage !== null ? Number(dbRecord.basic_wage) : basicWage;

        // --- インセンティブ明細 & 合計 ---
        let taskIncentives: { projectName: string; taskName: string; amount: number }[] = [];
        const savedIncentiveDetails = dbRecord ? dbIncentiveDetailsMap.get(dbRecord.id) : undefined;

        if (savedIncentiveDetails && savedIncentiveDetails.length > 0) {
          taskIncentives = savedIncentiveDetails.map((d: any) => {
            const taskInfo = taskMap.get(d.task_id);
            return {
              projectName: taskInfo?.projectName || '精算案件',
              taskName: taskInfo?.taskName || 'インセンティブ',
              amount: Number(d.allocation_amount) || 0
            };
          }).filter(t => t.amount > 0);
        }

        if (taskIncentives.length === 0) {
          let savedAllocationDrafts: Record<string, number> = {};
          try {
            const savedStr = localStorage.getItem(`monthly_allocation_drafts_${monthStr}`);
            if (savedStr) savedAllocationDrafts = JSON.parse(savedStr);
          } catch {}

          for (const project of projects) {
            const projectTasks = (project as any).project_tasks || [];
            for (const task of projectTasks) {
              if (task.is_deleted || task.is_canceled) continue;

              const assignees = task.project_task_assignees || [];
              const isAssigned = assignees.some((a: any) => a.member_id === member.id);
              const memberWorksOnTask = (workRes.data || []).some((w: any) => w.member_id === member.id && w.task_id === task.id && Number(w.work_time) > 0);

              if (!isAssigned && !memberWorksOnTask) continue;

              let allocatedAmount = 0;
              const draftKey = `TASK-${task.id}-member_${member.id}`;
              if (savedAllocationDrafts[draftKey] !== undefined && Number(savedAllocationDrafts[draftKey]) > 0) {
                allocatedAmount = Number(savedAllocationDrafts[draftKey]);
              } else {
                const dbAlloc = (monthlyIncentiveRecordsRes.data || []).find((a: any) => a.task_id === task.id && (!a.member_id || a.member_id === member.id));
                if (dbAlloc && Number(dbAlloc.allocation_amount) > 0) {
                  // すでに確定されたメンバー配分額なのでそのまま適用
                  allocatedAmount = Number(dbAlloc.allocation_amount);
                } else {
                  const pureTaskName = (task.name || '')
                    .replace(/^労務費（利用者工賃・/, '')
                    .replace(/^労務費（利用者工賃）/, '')
                    .replace(/^労務費（利用者工賃以外）/, '')
                    .replace(/^労務費・外注加工費/, '')
                    .replace(/^労務費/, '')
                    .replace(/^外注加工費/, '')
                    .replace(/^[（\(]/, '')
                    .replace(/[）\)]+$/, '')
                    .trim();

                  const finRecord = (budgetsRes.data || []).find((f: any) => 
                    f.project_id === project.id && 
                    f.type === 'expense' &&
                    (
                      f.task_id === task.id || 
                      f.subject === `労務費（利用者工賃・${pureTaskName}）` || 
                      f.subject === `労務費（${pureTaskName}）` || 
                      f.subject === `労務費（${task.name}）`
                    )
                  );
                  if (finRecord && Number(finRecord.amount) > 0) {
                    const taskExpenseAmt = Number(finRecord.amount);
                    const memberAssignees = assignees.filter((a: any) => a.member_id);
                    const numMems = memberAssignees.length || 1;
                    const hasStaff = assignees.some((a: any) => a.staff_id);
                    const ratio = (numMems > 0 && hasStaff) ? 0.75 : 1.0;
                    allocatedAmount = Math.floor(((taskExpenseAmt * ratio) / numMems) / 1000) * 1000;
                  }
                }
              }

              if (allocatedAmount > 0) {
                const pureTaskName = (task.name || '')
                  .replace(/^労務費（利用者工賃・/, '')
                  .replace(/^労務費（利用者工賃）/, '')
                  .replace(/^労務費（利用者工賃以外）/, '')
                  .replace(/^労務費・外注加工費/, '')
                  .replace(/^労務費/, '')
                  .replace(/^外注加工費/, '')
                  .replace(/^[（\(]/, '')
                  .replace(/[）\)]+$/, '')
                  .trim();

                taskIncentives.push({
                  projectName: project.name || '',
                  taskName: pureTaskName || task.name || '',
                  amount: allocatedAmount
                });
              }
            }
          }
        }

        // DBにインセンティブ合計があるのに明細が空の場合のフォールバック
        const dbIncentiveTotal = dbRecord?.incentive_total !== undefined && dbRecord?.incentive_total !== null ? Number(dbRecord.incentive_total) : 0;
        if (taskIncentives.length === 0 && dbIncentiveTotal > 0) {
          taskIncentives.push({
            projectName: '精算案件',
            taskName: '成果インセンティブ',
            amount: dbIncentiveTotal
          });
        }

        const finalIncentiveTotal = taskIncentives.reduce((sum, t) => sum + t.amount, 0);

        // --- 加算手当 & 控除の動的計算ロジック ---
        const attendanceDates = new Set<string>();
        const absenceDates = new Set<string>();
        let mealCount = 0;
        let transportRoundCount = 0;
        let transportOneWayCount = 0;
        let transportOutboundCount = 0;
        let transportInboundCount = 0;

        memberAttendances.forEach((a: any) => {
          const status = a.status || 'present';
          const isPresent = ['present', '通所利用', '在宅利用', '施設外利用'].includes(status);
          const isAbsent = ['absent', '非利用／欠席'].includes(status);

          if (isPresent) {
            attendanceDates.add(a.target_period);
          } else if (isAbsent) {
            absenceDates.add(a.target_period);
          }

          if (a.has_meal) mealCount++;
          if (a.has_pickup && a.has_dropoff) {
            transportRoundCount++;
          } else if (a.has_pickup || a.has_dropoff) {
            transportOneWayCount++;
          }
          if (a.has_pickup) transportOutboundCount++;
          if (a.has_dropoff) transportInboundCount++;
        });

        memberWorks.forEach((w: any) => {
          if (Number(w.work_time) > 0 && w.target_period) {
            attendanceDates.add(w.target_period);
          }
        });

        const attendanceDaysCount = attendanceDates.size;
        const absenceDaysCount = absenceDates.size;
        const totalDays = attendanceDaysCount + absenceDaysCount;
        const attendanceRate = totalDays > 0 ? (attendanceDaysCount / totalDays) * 100 : 0;
        const absenceRate = totalDays > 0 ? (absenceDaysCount / totalDays) * 100 : 0;

        const evalItems = (masterList: any[]) => {
          const resList: { name: string; amount: number; remarks?: string }[] = [];
          const seenNames = new Set<string>();

          const officeFilteredList = masterList.filter((item: any) => {
            if (memberOfficeId && item.office_id) {
              return item.office_id === memberOfficeId;
            }
            return true;
          });

          for (const item of officeFilteredList) {
            if (seenNames.has(item.name)) continue;
            seenNames.add(item.name);

            const basis = item.calc_trigger_basis || 'manual';
            const unitPrice = Number(item.unit_price) || 0;
            const thresholdVal = item.threshold_value !== null && item.threshold_value !== undefined ? Number(item.threshold_value) : null;
            const operator = item.threshold_operator || '';
            const occurrence = item.occurrence_type || 'daily';

            let basisVal = 0;
            let multiplier = 0;

            switch (basis) {
              case 'work_hours':
                basisVal = totalWorkTime;
                multiplier = totalWorkTime;
                break;
              case 'attendance_days':
                basisVal = attendanceDaysCount;
                multiplier = attendanceDaysCount;
                break;
              case 'absence_days':
                basisVal = absenceDaysCount;
                multiplier = absenceDaysCount;
                break;
              case 'attendance_rate':
                basisVal = attendanceRate;
                multiplier = attendanceDaysCount;
                break;
              case 'absence_rate':
                basisVal = absenceRate;
                multiplier = attendanceDaysCount;
                break;
              case 'meal_count':
                basisVal = mealCount;
                multiplier = mealCount;
                break;
              case 'transport_round':
                basisVal = transportRoundCount;
                multiplier = transportRoundCount;
                break;
              case 'transport_one_way':
                basisVal = transportOneWayCount;
                multiplier = transportOneWayCount;
                break;
              case 'transport_outbound':
                basisVal = transportOutboundCount;
                multiplier = transportOutboundCount;
                break;
              case 'transport_inbound':
                basisVal = transportInboundCount;
                multiplier = transportInboundCount;
                break;
              case 'manual':
              default:
                basisVal = 0;
                multiplier = 0;
                break;
            }

            let isMatched = false;
            if (thresholdVal === null || !operator) {
              isMatched = basis === 'manual' ? false : multiplier > 0;
            } else {
              switch (operator) {
                case 'gte': isMatched = basisVal >= thresholdVal; break;
                case 'lte': isMatched = basisVal <= thresholdVal; break;
                case 'gt': isMatched = basisVal > thresholdVal; break;
                case 'lt': isMatched = basisVal < thresholdVal; break;
                case 'eq': isMatched = basisVal === thresholdVal; break;
                default: isMatched = false; break;
              }
            }

            if (isMatched) {
              let amount = 0;
              let remarks = '';
              if (occurrence === 'daily') {
                const qty = multiplier > 0 ? multiplier : 1;
                amount = Math.round(qty * unitPrice);
                if (basis === 'meal_count') {
                  remarks = `単価¥${unitPrice.toLocaleString()}*利用回数${qty}回`;
                } else if (basis === 'attendance_days' || basis === 'work_hours') {
                  remarks = `単価¥${unitPrice.toLocaleString()}*利用日数${qty}日`;
                } else {
                  remarks = `単価¥${unitPrice.toLocaleString()}*利用日数${qty}日`;
                }
              } else {
                amount = Math.round(unitPrice);
                if (basis === 'attendance_days' || basis === 'work_hours') {
                  remarks = `単価¥${unitPrice.toLocaleString()}`;
                }
              }
              if (amount > 0) {
                resList.push({ name: item.name, amount, remarks });
              }
            }
          }
          return resList;
        };

        // --- 加算手当明細 & 合計 ---
        let allowanceItems: { name: string; amount: number; remarks?: string }[] = [];
        const savedAllowanceDetails = dbRecord ? dbAllowanceDetailsMap.get(dbRecord.id) : undefined;
        if (savedAllowanceDetails && savedAllowanceDetails.length > 0) {
          allowanceItems = savedAllowanceDetails.map((d: any) => ({
            name: d.allowance_name,
            amount: Number(d.amount) || 0,
            remarks: ''
          })).filter(a => a.amount > 0);
        } else {
          allowanceItems = evalItems(allowanceMasterList);
        }

        const dbAllowanceTotal = dbRecord?.other_allowance_total !== undefined && dbRecord?.other_allowance_total !== null ? Number(dbRecord.other_allowance_total) : 0;
        if (allowanceItems.length === 0 && dbAllowanceTotal > 0) {
          allowanceItems.push({
            name: '精勤手当',
            amount: dbAllowanceTotal,
            remarks: ''
          });
        }
        const finalOtherAllowanceTotal = allowanceItems.reduce((sum, item) => sum + item.amount, 0);

        // --- 控除明細 & 合計 ---
        let deductionItems: { name: string; amount: number; remarks?: string }[] = [];
        const savedDeductionDetails = dbRecord ? dbDeductionDetailsMap.get(dbRecord.id) : undefined;
        if (savedDeductionDetails && savedDeductionDetails.length > 0) {
          deductionItems = savedDeductionDetails.map((d: any) => {
            const amount = Number(d.amount) || 0;
            let unitPrice = Number(d.unit_price) || 0;
            let quantity = Number(d.quantity) || 1;
            if (d.deduction_name.includes('昼食')) {
              unitPrice = unitPrice > 0 ? unitPrice : 200;
              quantity = Math.max(1, Math.round(amount / unitPrice));
              if (unitPrice * quantity !== amount) {
                if (amount % quantity === 0) {
                  unitPrice = amount / quantity;
                } else if (amount % unitPrice === 0) {
                  quantity = amount / unitPrice;
                }
              }
            } else if (d.deduction_name.includes('飲料')) {
              unitPrice = unitPrice > 0 ? unitPrice : 30;
              quantity = Math.max(1, Math.round(amount / unitPrice));
              if (unitPrice * quantity !== amount) {
                if (amount % quantity === 0) {
                  unitPrice = amount / quantity;
                } else if (amount % unitPrice === 0) {
                  quantity = amount / unitPrice;
                }
              }
            } else if (unitPrice > 0) {
              quantity = Math.max(1, Math.round(amount / unitPrice));
            }
            let remarks = '';
            if (d.deduction_name.includes('昼食')) {
              remarks = `単価¥${unitPrice.toLocaleString()}*利用回数${quantity}回`;
            } else if (unitPrice > 0 && quantity > 0) {
              remarks = `単価¥${unitPrice.toLocaleString()}*利用日数${quantity}日`;
            }
            return {
              name: d.deduction_name,
              amount,
              remarks
            };
          }).filter(d => d.amount > 0);
        } else {
          deductionItems = evalItems(deductionMasterList);
        }

        const dbDedTotal = dbRecord?.deduction_total !== undefined && dbRecord?.deduction_total !== null ? Number(dbRecord.deduction_total) : 0;
        if (deductionItems.length === 0 && dbDedTotal > 0) {
          const unit = 200;
          const qty = Math.max(1, Math.round(dbDedTotal / unit));
          deductionItems.push({
            name: '昼食代',
            amount: dbDedTotal,
            remarks: `単価¥${unit.toLocaleString()}*利用回数${qty}回`
          });
        }
        const actualExpenseTotal = deductionItems.reduce((sum, item) => sum + item.amount, 0);

        // --- サービス利用料 (自己負担額) ---
        let totalMemberServiceHours = 0;
        let serviceDaysCount = 0;
        memberAttendances.forEach((a: any) => {
          const sHours = a.service_hours !== undefined && a.service_hours !== null ? Number(a.service_hours) : 0;
          if (sHours > 0) {
            totalMemberServiceHours += sHours;
            serviceDaysCount++;
          }
        });
        const effectiveAttendanceDays = attendanceDaysCount > 0 
          ? attendanceDaysCount 
          : (serviceDaysCount > 0 ? serviceDaysCount : (finalWorkTime > 0 ? Math.max(1, Math.round(finalWorkTime / 5)) : 0));
        const effectiveServiceHours = totalMemberServiceHours > 0 ? totalMemberServiceHours : effectiveAttendanceDays * 5.0;

        // 職員実勤務時間の確認（人員配置基準・支援体制確認用）
        const relevantStaffRecords = staffAttendanceRecords.filter((s: any) => !memberOfficeId || s.office_id === memberOfficeId);
        const totalStaffActualWorkHours = relevantStaffRecords.reduce((sum: number, s: any) => sum + (Number(s.actual_work_hours) || 0), 0);

        const cert = memberCertMap.get(member.id);
        const copaymentLimit = cert?.copayment_limit_amount !== undefined && cert?.copayment_limit_amount !== null
          ? Number(cert.copayment_limit_amount)
          : 0;

        let autoCopaymentAmount: number;
        let autoServiceFeeRemarks: string;

        const serviceBilling = serviceBillingMap.get(member.id);
        if (serviceBilling && serviceBilling.final_copayment_amount !== undefined && serviceBilling.final_copayment_amount !== null) {
          // 自動算定値はサービス費スナップショットの算定額（上限適用後）を優先参照
          const billingAutoCalc =
            serviceBilling.calculated_copayment_amount !== undefined && serviceBilling.calculated_copayment_amount !== null
              ? Math.min(Number(serviceBilling.calculated_copayment_amount), copaymentLimit)
              : Number(serviceBilling.final_copayment_amount);
          autoCopaymentAmount =
            serviceBilling.calculated_copayment_amount !== undefined && serviceBilling.calculated_copayment_amount !== null && Number(serviceBilling.calculated_copayment_amount) > 0
              ? billingAutoCalc
              : Number(serviceBilling.final_copayment_amount);
          if (copaymentLimit > 0 && autoCopaymentAmount >= copaymentLimit) {
            autoServiceFeeRemarks = `負担上限月額適用（上限¥${copaymentLimit.toLocaleString()}）`;
          } else if (copaymentLimit === 0) {
            autoServiceFeeRemarks = '負担上限月額: ¥0（自己負担なし）';
          } else {
            autoServiceFeeRemarks = `利用${effectiveAttendanceDays}日（実提供${effectiveServiceHours.toFixed(1)}h）・1割負担`;
          }
        } else if (wageConfirmed && dbRecord && dbRecord.service_fee_copayment !== undefined && dbRecord.service_fee_copayment !== null && Number(dbRecord.service_fee_copayment) > 0) {
          autoCopaymentAmount = Number(dbRecord.service_fee_copayment);
          if (copaymentLimit > 0 && autoCopaymentAmount >= copaymentLimit) {
            autoServiceFeeRemarks = `負担上限月額適用（上限¥${copaymentLimit.toLocaleString()}）`;
          } else {
            autoServiceFeeRemarks = `利用${effectiveAttendanceDays}日（実提供${effectiveServiceHours.toFixed(1)}h）・1割負担`;
          }
        } else {
          // Calculate dynamically based on attendance and recipient certificate
          if (copaymentLimit === 0) {
            autoCopaymentAmount = 0;
            autoServiceFeeRemarks = '負担上限月額: ¥0（自己負担なし）';
          } else if (effectiveAttendanceDays > 0) {
            // 就労継続支援B型 人員配置基準（職員actual_work_hoursに基づく常勤換算判定）
            const staffFte = totalStaffActualWorkHours > 0 ? totalStaffActualWorkHours / 160 : 1.0;
            // 常勤換算1.0人以上（7.5:1配置体制）は584単位/日、標準配置は550単位/日
            const baseDailyUnits = staffFte >= 1.0 ? 584 : 550;
            const unitPrice = 10.0;
            const calculatedStandardCopayment = Math.floor(effectiveAttendanceDays * baseDailyUnits * unitPrice * 0.1);
            autoCopaymentAmount = Math.min(calculatedStandardCopayment, copaymentLimit);
            if (autoCopaymentAmount >= copaymentLimit) {
              autoServiceFeeRemarks = `負担上限月額適用（上限¥${copaymentLimit.toLocaleString()}）`;
            } else {
              autoServiceFeeRemarks = `利用${effectiveAttendanceDays}日（実提供${effectiveServiceHours.toFixed(1)}h）・1割負担`;
            }
          } else {
            autoCopaymentAmount = 0;
            autoServiceFeeRemarks = '当月利用実績なし';
          }
        }

        // 手動入力値の復元（wage_snapshot.manual_service_fee_copayment 優先、未マイグレーションDB互換フォールバック付き）
        let manualCopaymentAmount: number | null = null;
        if (dbRecord && dbRecord.manual_service_fee_copayment !== undefined && dbRecord.manual_service_fee_copayment !== null) {
          manualCopaymentAmount = Number(dbRecord.manual_service_fee_copayment);
        } else if (
          dbRecord &&
          dbRecord.service_fee_deduction !== undefined &&
          dbRecord.service_fee_deduction !== null &&
          dbRecord.service_fee_copayment !== undefined &&
          dbRecord.service_fee_copayment !== null &&
          Number(dbRecord.service_fee_deduction) !== Number(dbRecord.service_fee_copayment)
        ) {
          manualCopaymentAmount = Number(dbRecord.service_fee_deduction);
        }

        const copaymentAmount = manualCopaymentAmount !== null ? manualCopaymentAmount : autoCopaymentAmount;
        const serviceFeeRemarks = manualCopaymentAmount !== null ? '手動入力' : autoServiceFeeRemarks;

        const finalDedTotal = copaymentAmount + actualExpenseTotal;

        // --- 工賃合計 & 支給額 ---
        const finalWageTotal = (finalBasicWage || 0) + finalIncentiveTotal + finalOtherAllowanceTotal;
        const finalPayment = finalWageTotal - finalDedTotal;

        const dedA = null;
        const dedB = null;

        return {
          id: member.id,
          code: member.code || '',
          name: member.name,
          yomigana: member.yomigana || '',
          wageRate: finalWageRate,
          workTime: finalWorkTime,
          basicWage: finalBasicWage,
          taskIncentives,
          incentiveTotal: finalIncentiveTotal,
          allowanceItems,
          allowanceTotal: finalOtherAllowanceTotal,
          wageTotal: finalWageTotal,
          autoServiceFeeCopayment: autoCopaymentAmount,
          manualServiceFeeCopayment: manualCopaymentAmount,
          serviceFeeCopayment: copaymentAmount,
          autoServiceFeeRemarks,
          serviceFeeRemarks,
          actualExpenseTotal,
          deductionItems,
          dedA,
          dedB,
          dedTotal: finalDedTotal,
          payment: finalPayment
        };
      });

      setData(rows);
      setCurrentPage(1);

    } catch (err) {
      console.error('Error fetching wage summary:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const handleSort = useCallback((key: string) => {
    setSortConfig(current => {
      if (current && current.key === key) {
        return { key, direction: current.direction === 'asc' ? 'desc' : 'asc' };
      }
      return { key, direction: 'asc' };
    });
  }, []);

  const sortedData = useMemo(() => {
    if (!sortConfig) return data;
    return [...data].sort((a: any, b: any) => {
      let aVal = a[sortConfig.key];
      let bVal = b[sortConfig.key];
      if (sortConfig.key === 'name') {
        aVal = a.yomigana || a.name;
        bVal = b.yomigana || b.name;
      }
      return compareValues(aVal, bVal, sortConfig.direction, a, b);
    });
  }, [data, sortConfig]);

  const totalPages = Math.ceil(sortedData.length / pageSize);
  const paginatedRows = useMemo(() => {
    return sortedData.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  }, [sortedData, currentPage, pageSize]);

  const updateManualServiceFee = useCallback((memberId: string, rawValue: string) => {
    setData(prev =>
      prev.map(row => {
        if (row.id !== memberId) return row;

        const trimmed = rawValue.trim();
        let nextManual: number | null;
        if (trimmed === '') {
          nextManual = null;
        } else {
          const parsed = Number(trimmed);
          if (Number.isNaN(parsed)) return row;
          const sanitized = Math.max(0, Math.round(parsed));
          nextManual = sanitized === row.autoServiceFeeCopayment ? null : sanitized;
        }

        const nextEffective = nextManual !== null ? nextManual : row.autoServiceFeeCopayment;
        const nextDedTotal = nextEffective + (row.actualExpenseTotal || 0);
        const nextPayment = (row.wageTotal || 0) - nextDedTotal;
        const nextRemarks = nextManual !== null ? '手動入力' : (row.autoServiceFeeRemarks || '');

        return {
          ...row,
          manualServiceFeeCopayment: nextManual,
          serviceFeeCopayment: nextEffective,
          serviceFeeRemarks: nextRemarks,
          dedTotal: nextDedTotal,
          payment: nextPayment,
        };
      })
    );
  }, []);

  const confirmWageSummary = useCallback(async (monthStr: string, officeId?: string) => {
    try {
      setLoading(true);

      const wageRecords = data.map(r => ({
        target_period: monthStr,
        office_id: officeId || null,
        member_id: r.id,
        work_time: r.workTime,
        wage_rate: r.wageRate,
        basic_wage: r.basicWage,
        incentive_total: r.incentiveTotal,
        other_allowance_total: r.allowanceTotal || 0,
        wage_total: r.wageTotal,
        service_fee_copayment: r.autoServiceFeeCopayment || 0,
        manual_service_fee_copayment: r.manualServiceFeeCopayment,
        service_fee_deduction: r.serviceFeeCopayment || 0,
        actual_expense_deduction: r.actualExpenseTotal || 0,
        deduction_total: r.dedTotal,
        payment: r.payment
      }));

      if (wageRecords.length > 0) {
        try {
          let insertedSummaries: { id: string; member_id: string }[] | null = null;
          const firstRes = await supabase
            .from('wage_snapshot')
            .upsert(wageRecords, { onConflict: 'office_id,target_period,member_id' })
            .select('id, member_id');

          if (firstRes.error) {
            const errMsg = firstRes.error.message || '';
            if (errMsg.includes('manual_service_fee_copayment') || firstRes.error.code === '42703') {
              // 未マイグレーション環境へのフォールバック（service_fee_copayment=自動値, service_fee_deduction=最終適用値）
              const fallbackRecords = wageRecords.map(({ manual_service_fee_copayment: _omit, ...rest }) => rest);
              const retryRes = await supabase
                .from('wage_snapshot')
                .upsert(fallbackRecords, { onConflict: 'office_id,target_period,member_id' })
                .select('id, member_id');
              insertedSummaries = retryRes.data as { id: string; member_id: string }[] | null;
            } else {
              console.warn('Could not upsert wage_snapshot:', firstRes.error);
            }
          } else {
            insertedSummaries = firstRes.data as { id: string; member_id: string }[] | null;
          }

          const summaryMap = new Map((insertedSummaries || []).map((s: any) => [s.member_id, s.id]));

          const allAllowanceDeductionDetails: any[] = [];
          const allIncentiveDetails: any[] = [];

          data.forEach(r => {
            const summaryId = summaryMap.get(r.id);
            if (!summaryId) return;

            (r.allowanceItems || []).forEach(a => {
              allAllowanceDeductionDetails.push({
                summary_id: summaryId,
                item_category: 'allowance',
                item_name: a.name,
                unit_price: a.amount,
                quantity: 1,
                amount: a.amount
              });
            });

            (r.deductionItems || []).forEach(d => {
              allAllowanceDeductionDetails.push({
                summary_id: summaryId,
                item_category: 'deduction',
                item_name: d.name,
                unit_price: d.amount,
                quantity: 1,
                amount: d.amount
              });
            });

            (r.taskIncentives || []).forEach(t => {
              allIncentiveDetails.push({
                summary_id: summaryId,
                allocation_amount: t.amount
              });
            });
          });

          const summaryIds = Array.from(summaryMap.values());
          if (summaryIds.length > 0) {
            try {
              // 統合テーブル allowance_deduction_snapshot へ保存
              await supabase.from('allowance_deduction_snapshot').delete().in('summary_id', summaryIds);
              if (allAllowanceDeductionDetails.length > 0) {
                await supabase.from('allowance_deduction_snapshot').insert(allAllowanceDeductionDetails);
              }

              // インセンティブスナップショット (incentive_snapshot) へ保存
              await supabase.from('incentive_snapshot').delete().in('summary_id', summaryIds);
              if (allIncentiveDetails.length > 0) {
                await supabase.from('incentive_snapshot').insert(allIncentiveDetails);
              }
            } catch (detailErr) {
              console.warn('Could not sync details records:', detailErr);
            }
          }
        } catch (e) {
          console.warn('Could not upsert wage_snapshot:', e);
        }
      }

      // サービス費用総額スナップショット (service_billing_snapshot) への確定状態同期
      // ※既存レコードが存在する場合のみ利用者自己負担額(final_copayment_amount)を更新し、
      //   サービス費用画面の確定前に 0円 の不完全スナップショット行を新規作成しないようにする
      try {
        let existingBillingQuery = supabase
          .from('service_billing_snapshot')
          .select('id, member_id')
          .eq('target_period', monthStr);
        if (officeId) {
          existingBillingQuery = existingBillingQuery.eq('office_id', officeId);
        }
        const { data: existingBillings } = await existingBillingQuery;
        const existingByMember = new Map<string, string>(
          (existingBillings || []).map((b: any) => [b.member_id, b.id])
        );

        for (const r of data) {
          const existingId = existingByMember.get(r.id);
          if (!existingId) continue;
          await supabase
            .from('service_billing_snapshot')
            .update({
              final_copayment_amount: r.serviceFeeCopayment || 0,
              status: 'confirmed',
              updated_at: new Date().toISOString(),
            })
            .eq('id', existingId);
        }
      } catch (billingErr) {
        console.warn('Could not sync service_billing_snapshot status:', billingErr);
      }

      // 月次収支確定 (monthly_closings) の更新
      try {
        await supabase
          .from('monthly_closings')
          .upsert(
            {
              target_period: monthStr,
              office_id: officeId || null,
              is_financial_confirmed: true,
              financial_confirmed_at: new Date().toISOString()
            },
            { onConflict: 'office_id,target_period' }
          );
      } catch (e) {
        console.warn('Could not update monthly_closings:', e);
      }

      try {
        const saved = localStorage.getItem('monthly_wage_confirmations');
        const list = saved ? JSON.parse(saved) : [];
        if (!list.includes(monthStr)) {
          list.push(monthStr);
          localStorage.setItem('monthly_wage_confirmations', JSON.stringify(list));
        }
      } catch {}

      setIsWageSummaryConfirmedState(true);
    } catch (err) {
      console.error('Error confirming wage summary:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [data]);

  const cancelWageSummary = useCallback(async (monthStr: string, officeId?: string) => {
    try {
      setLoading(true);

      try {
        let q1 = supabase
          .from('monthly_closings')
          .update({
            is_financial_confirmed: false,
            financial_confirmed_at: null,
            financial_confirmed_by: null
          })
          .eq('target_period', monthStr);
        if (officeId) q1 = q1.eq('office_id', officeId);
        await q1;

        let q2 = supabase.from('monthly_wage_confirmations').delete().eq('target_period', monthStr);
        if (officeId) q2 = q2.eq('office_id', officeId);
        await q2;
      } catch (e) {
        console.warn('Could not update wage confirmation records:', e);
      }

      try {
        const saved = localStorage.getItem('monthly_wage_confirmations');
        if (saved) {
          const list = JSON.parse(saved).filter((m: string) => m !== monthStr);
          localStorage.setItem('monthly_wage_confirmations', JSON.stringify(list));
        }
      } catch {}

      setIsWageSummaryConfirmedState(false);
    } catch (err) {
      console.error('Error canceling wage summary:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    data,
    loading,
    currentMonth,
    setCurrentMonth,
    currentPage,
    setCurrentPage,
    sortConfig,
    handleSort,
    fetchWageSummary,
    updateManualServiceFee,
    confirmWageSummary,
    cancelWageSummary,
    sortedData,
    totalPages,
    paginatedRows,
    pageSize,
    canConfirmWageSummary,
    isWageSummaryConfirmed,
    isMonthlySettlementConfirmed,
    hasProvisionalDailyWork,
    closingPeriod
  };
}

