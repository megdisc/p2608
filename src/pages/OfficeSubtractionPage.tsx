import { useState, useEffect, useCallback, useMemo } from 'react';
import { DataPage, type Column } from '../components';
import { supabase } from '../lib';
import { useAlert, useOffice } from '../contexts';
import { TABLE_COLUMNS, MESSAGES, PAGE_NAMES } from '../constants';
import { getCurrentJSTMonth } from '../utils';
import {
  SUBTRACTION_CODES,
  addMonths,
  judgeServiceTypeCapacityExcess,
  judgeStaffShortage,
  judgeManagerShortage,
  type ServiceTypeCapacityPeriod,
  type StaffingMonth,
  type ManagerMonth,
} from '../utils/subtractionJudgement';
import type { OfficeTableItem, ServiceTypeTableItem } from '../types';

const B_TYPE_SERVICE_TYPE_ID = '11111111-0000-0000-0000-000000000001';

const MANAGER_ROLE_VALUES = new Set(['02', 'service_manager', 'サービス管理責任者']);

const formatAutoLabel = (code: string, dates: string[]): string => {
  switch (code) {
    case SUBTRACTION_CODES.CAPACITY_EXCESS:
      return dates.length > 0 ? `該当 (30%・${dates.length}日)` : '該当 (30%)';
    case SUBTRACTION_CODES.STAFF_SHORTAGE_1:
      return '1〜2月目 (30%)';
    case SUBTRACTION_CODES.STAFF_SHORTAGE_2:
      return '3月目以降 (50%)';
    case SUBTRACTION_CODES.MANAGER_SHORTAGE_1:
      return '1〜4月目 (30%)';
    case SUBTRACTION_CODES.MANAGER_SHORTAGE_2:
      return '5月目以降 (50%)';
    default:
      return 'なし';
  }
};

export type OfficeMonthlySubtractionRow = {
  id: string; // `${office_id}__${service_type_id}`
  office_id: string;
  office_code: string;
  office_name: string;
  service_type_id: string;
  service_type_code: string;
  service_type_name: string;
  target_period: string;
  // 自動判定系（UIから変更不可・実績より自動算出）
  capacity_excess: string;
  capacity_excess_dates: string[];
  capacity_excess_reason: string;
  staff_shortage: string;
  staff_shortage_reason: string;
  manager_shortage: string;
  manager_shortage_reason: string;
  // 手動確認4項目（チェックボックス）
  restraint: boolean;
  abuse_prevention: boolean;
  bcp: boolean;
  info_disclosure: boolean;
};

const isMissingTableError = (err: any): boolean => {
  if (!err) return false;
  const code = String(err.code || '');
  const msg = String(err.message || '');
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    (msg.includes('office_subtraction_records') && (msg.includes('does not exist') || msg.includes('schema cache')))
  );
};

/** 対象月が属する会計年度の前年度（4月〜翌3月）の範囲を返す */
const getPreviousFiscalYearRange = (targetMonth: string): { start: string; end: string } => {
  const [y, m] = targetMonth.split('-').map(Number);
  const currentFy = m >= 4 ? y : y - 1;
  const prevFy = currentFy - 1;
  return {
    start: `${prevFy}-04-01`,
    end: `${prevFy + 1}-04-01`,
  };
};

export function OfficeSubtractionPage() {
  const { selectedOfficeId } = useOffice();
  const { showAlert } = useAlert();

  const [currentMonth, setCurrentMonth] = useState<string>(getCurrentJSTMonth());
  const [data, setData] = useState<OfficeMonthlySubtractionRow[]>([]);
  const [rewardItemIdByCode, setRewardItemIdByCode] = useState<Map<string, string>>(new Map());
  const [loading, setLoading] = useState<boolean>(true);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      // 連続欠如月数判定用に直近12か月（対象月を含む）、前年度平均利用人数用に前年度開始日から取得
      const start12m = `${addMonths(currentMonth, -11)}-01`;
      const prevFyRange = getPreviousFiscalYearRange(currentMonth);
      const workFetchStart = prevFyRange.start < start12m ? prevFyRange.start : start12m;
      const endNext = `${addMonths(currentMonth, 1)}-01`;

      let officesQuery = supabase
        .from('offices')
        .select('*')
        .eq('is_deleted', false)
        .order('code', { ascending: true });
      let summariesQuery = supabase
        .from('office_reward_setting_summaries')
        .select('*');
      let workQuery = supabase
        .from('member_work_records')
        .select('office_id, member_id, target_period, work_time')
        .gte('target_period', workFetchStart)
        .lt('target_period', endNext);
      let staffAttQuery = supabase
        .from('staff_attendance_records')
        .select('office_id, staff_id, work_date, actual_work_hours, assigned_role')
        .gte('work_date', start12m)
        .lt('work_date', endNext);
      let officeStaffQuery = supabase
        .from('office_staff_settings')
        .select('id, office_id, staff_id, valid_from, valid_to');
      let savedSubQuery = supabase
        .from('office_subtraction_records')
        .select('*')
        .eq('target_period', currentMonth);

      const isSingleOffice = Boolean(selectedOfficeId && selectedOfficeId !== 'all');
      if (isSingleOffice && selectedOfficeId) {
        officesQuery = officesQuery.eq('id', selectedOfficeId);
        summariesQuery = summariesQuery.eq('office_id', selectedOfficeId);
        workQuery = workQuery.eq('office_id', selectedOfficeId);
        staffAttQuery = staffAttQuery.eq('office_id', selectedOfficeId);
        officeStaffQuery = officeStaffQuery.eq('office_id', selectedOfficeId);
        savedSubQuery = savedSubQuery.eq('office_id', selectedOfficeId);
      }

      const [
        officesRes,
        serviceTypesRes,
        summariesRes,
        rewardItemsRes,
        staffRolesRes,
        workRes,
        staffAttRes,
        officeStaffRes,
        roleSummariesRes,
        roleDetailsRes,
        savedSubRes,
      ] = await Promise.all([
        officesQuery,
        supabase.from('service_types').select('*').order('code', { ascending: true }),
        summariesQuery,
        supabase.from('reward_items').select('id, service_type_id, code, item_category').eq('service_type_id', B_TYPE_SERVICE_TYPE_ID),
        supabase.from('staff_roles').select('id, code, name, is_direct_care'),
        workQuery,
        staffAttQuery,
        officeStaffQuery,
        supabase.from('staff_role_setting_summaries').select('*'),
        supabase.from('staff_role_setting_details').select('*'),
        savedSubQuery,
      ]);

      if (officesRes.error) throw officesRes.error;
      if (serviceTypesRes.error) throw serviceTypesRes.error;
      if (summariesRes.error) throw summariesRes.error;

      const loadedOffices: OfficeTableItem[] = officesRes.data || [];
      const loadedSTs: ServiceTypeTableItem[] = serviceTypesRes.data || [];
      const loadedSummaries: any[] = summariesRes.data || [];
      const loadedWork: any[] = workRes.data || [];
      const loadedStaffAtt: any[] = staffAttRes.data || [];
      const loadedOfficeStaff: any[] = officeStaffRes.data || [];
      const loadedRoleSummaries: any[] = !roleSummariesRes.error && roleSummariesRes.data ? roleSummariesRes.data : [];
      const loadedRoleDetails: any[] = !roleDetailsRes.error && roleDetailsRes.data ? roleDetailsRes.data : [];

      const idByCode = new Map<string, string>();
      const codeById = new Map<string, string>();
      (rewardItemsRes.data || []).forEach((ri: any) => {
        const code = String(ri.code || '').trim();
        if (code && ri.id) {
          idByCode.set(code, ri.id);
          codeById.set(ri.id, code);
        }
      });
      setRewardItemIdByCode(idByCode);

      // 直接処遇職種・サビ管職種の識別セット
      const directCareRoles = new Set<string>(['03', '04', 'vocational_instructor', 'life_supporter']);
      const directCareRoleIds = new Set<string>();
      const managerRoleIds = new Set<string>();
      (staffRolesRes.data || []).forEach((r: any) => {
        const code = String(r.code || '').trim();
        if (r.is_direct_care || code === '03' || code === '04') {
          if (code) directCareRoles.add(code);
          if (r.id) directCareRoleIds.add(r.id);
        }
        if (code === '02' || String(r.name || '').includes('サービス管理責任者')) {
          if (r.id) managerRoleIds.add(r.id);
        }
      });

      // office_staff_setting_id -> { office_id, staff_id }
      const officeStaffById = new Map<string, { office_id: string; staff_id: string }>();
      loadedOfficeStaff.forEach(os => {
        if (os.id && os.office_id && os.staff_id) {
          officeStaffById.set(os.id, { office_id: os.office_id, staff_id: os.staff_id });
        }
      });

      const roleDetailsBySummaryId = new Map<string, any[]>();
      loadedRoleDetails.forEach(d => {
        const list = roleDetailsBySummaryId.get(d.summary_id) || [];
        list.push(d);
        roleDetailsBySummaryId.set(d.summary_id, list);
      });

      // 事業所別の勤務形態・職種履歴（staff_role_setting_summaries + details）
      type EnrichedRoleSummary = {
        office_id: string;
        staff_id: string;
        employment_type: string;
        weekly_working_hours: number;
        valid_from: string;
        valid_to: string | null;
        details: any[];
      };
      const roleSummariesByOffice = new Map<string, EnrichedRoleSummary[]>();
      loadedRoleSummaries.forEach(rs => {
        const link = officeStaffById.get(rs.office_staff_setting_id);
        if (!link) return;
        const list = roleSummariesByOffice.get(link.office_id) || [];
        list.push({
          office_id: link.office_id,
          staff_id: link.staff_id,
          employment_type: String(rs.employment_type || ''),
          weekly_working_hours: Number(rs.weekly_working_hours) || 0,
          valid_from: String(rs.valid_from || ''),
          valid_to: rs.valid_to ? String(rs.valid_to) : null,
          details: roleDetailsBySummaryId.get(rs.id) || [],
        });
        roleSummariesByOffice.set(link.office_id, list);
      });

      // 保存済み手動確認データ（マイグレーション未適用時はエラーにせず空配列扱い）
      const savedRows: any[] = !savedSubRes.error && savedSubRes.data ? savedSubRes.data : [];
      if (savedSubRes.error && !isMissingTableError(savedSubRes.error)) {
        console.warn('office_subtraction_records error:', savedSubRes.error);
      }

      // 事業所×支援種別ごとの定員履歴
      const capacityPeriods: ServiceTypeCapacityPeriod[] = loadedSummaries
        .filter(s => Number(s.capacity) > 0)
        .map(s => ({
          office_id: s.office_id,
          service_type_id: s.service_type_id,
          capacity: Number(s.capacity),
          valid_from: s.valid_from || null,
          valid_to: s.valid_to || null,
        }));

      // 事業所別の日別ユニーク利用者数
      const dailyMembersByOffice = new Map<string, Map<string, Set<string>>>();
      loadedWork.forEach(w => {
        if (!w.office_id || !w.target_period || !w.member_id || !(Number(w.work_time) > 0)) return;
        const date = String(w.target_period).substring(0, 10);
        let dateMap = dailyMembersByOffice.get(w.office_id);
        if (!dateMap) {
          dateMap = new Map();
          dailyMembersByOffice.set(w.office_id, dateMap);
        }
        let members = dateMap.get(date);
        if (!members) {
          members = new Set();
          dateMap.set(date, members);
        }
        members.add(String(w.member_id));
      });
      const dailyCountsByOffice = new Map<string, Record<string, number>>();
      dailyMembersByOffice.forEach((dateMap, oid) => {
        const counts: Record<string, number> = {};
        dateMap.forEach((members, date) => {
          counts[date] = members.size;
        });
        dailyCountsByOffice.set(oid, counts);
      });

      // 直近12か月の月配列（古い順）
      const evalMonths: string[] = [];
      for (let i = -11; i <= 0; i++) {
        evalMonths.push(addMonths(currentMonth, i));
      }

      const bTypeST = loadedSTs.find(t => t.id === B_TYPE_SERVICE_TYPE_ID || t.code === '21');

      // 事業所×支援種別の行一覧を構築
      const pairMap = new Map<string, { office: OfficeTableItem; st: ServiceTypeTableItem }>();
      if (bTypeST) {
        loadedOffices.forEach(office => {
          pairMap.set(`${office.id}__${bTypeST.id}`, { office, st: bTypeST });
        });
      }
      loadedSummaries.forEach(s => {
        const office = loadedOffices.find(o => o.id === s.office_id);
        const st = loadedSTs.find(t => t.id === s.service_type_id);
        if (office && st) {
          pairMap.set(`${office.id}__${st.id}`, { office, st });
        }
      });

      const rows: OfficeMonthlySubtractionRow[] = Array.from(pairMap.entries()).map(([key, { office, st }]) => {
        const officeDailyCounts = dailyCountsByOffice.get(office.id) || {};
        const officeAttAll = loadedStaffAtt.filter(a => a.office_id === office.id);
        const officeRoleSummaries = roleSummariesByOffice.get(office.id) || [];
        const standardWeeklyHours = Number(office.standard_weekly_hours) || 40.0;

        // 1. 定員超過利用減算の自動判定（1日150%超／直近3か月125%超）
        const autoCap = judgeServiceTypeCapacityExcess({
          periods: capacityPeriods,
          targetMonth: currentMonth,
          officeId: office.id,
          serviceTypeId: st.id,
          allDailyCounts: officeDailyCounts,
          fallbackCapacity: 20,
        });

        // 前年度1日平均利用者数（前年度実績が無ければ当該月の平均を利用）
        let prevFyDays = 0;
        let prevFyUsers = 0;
        Object.entries(officeDailyCounts).forEach(([date, cnt]) => {
          if (date >= prevFyRange.start && date < prevFyRange.end && cnt > 0) {
            prevFyDays += 1;
            prevFyUsers += cnt;
          }
        });
        const prevFyAvgUsers = prevFyDays > 0 ? prevFyUsers / prevFyDays : 0;

        // 2 & 3. 直近12か月の人員配置（サービス提供職員・サービス管理責任者）を自動評価
        const staffingHistory: StaffingMonth[] = [];
        const managerHistory: ManagerMonth[] = [];
        let targetMonthDetailNote = '';

        evalMonths.forEach(monthStr => {
          const monthStart = `${monthStr}-01`;
          const nextMonthStart = `${addMonths(monthStr, 1)}-01`;
          const [y, m] = monthStr.split('-').map(Number);
          const daysInMonth = new Date(y, m, 0).getDate();
          const standardMonthlyHours = (standardWeeklyHours / 7) * daysInMonth;

          // 月間の利用実績（開所日数・延べ人数）
          let monthOpenDays = 0;
          let monthTotalUsers = 0;
          Object.entries(officeDailyCounts).forEach(([date, cnt]) => {
            if (date.startsWith(monthStr) && cnt > 0) {
              monthOpenDays += 1;
              monthTotalUsers += cnt;
            }
          });
          const monthAtt = officeAttAll.filter(a => a.work_date && String(a.work_date).startsWith(monthStr));

          // 利用実績も出勤実績も無い月（未稼働／未来月）は欠如判定対象外（充足扱い）
          if (monthOpenDays === 0 && monthAtt.length === 0) {
            staffingHistory.push({ month: monthStr, requiredFte: 0, actualFte: 0 });
            managerHistory.push({ month: monthStr, hasManager: true });
            return;
          }

          // 当該月に有効な職員勤務形態・職種設定
          const activeRoleSummaries = officeRoleSummaries.filter(
            rs => (!rs.valid_from || rs.valid_from < nextMonthStart) && (!rs.valid_to || rs.valid_to >= monthStart)
          );
          const employmentByStaffId = new Map<string, string>();
          activeRoleSummaries.forEach(rs => {
            employmentByStaffId.set(rs.staff_id, rs.employment_type);
          });

          // 必要常勤換算数（B型最低配置基準 10:1）
          const avgUsers = prevFyAvgUsers > 0
            ? prevFyAvgUsers
            : (monthOpenDays > 0 ? monthTotalUsers / monthOpenDays : 0);
          const requiredFte = avgUsers > 0 ? avgUsers / 10 : 0;

          // 実配置常勤換算数（出勤簿の直接処遇実働時間優先、出勤簿未入力月は勤務形態設定の配分時間から算出）
          let actualFte = 0;
          const directAtt = monthAtt.filter(a => directCareRoles.has(String(a.assigned_role || '').trim()));
          if (directAtt.length > 0) {
            const hoursByStaff = new Map<string, number>();
            directAtt.forEach(a => {
              const sid = String(a.staff_id || '');
              if (!sid) return;
              hoursByStaff.set(sid, (hoursByStaff.get(sid) || 0) + (Number(a.actual_work_hours) || 0));
            });
            hoursByStaff.forEach((hours, sid) => {
              const isFullTime = employmentByStaffId.get(sid) === 'full_time';
              if (isFullTime && hours >= standardMonthlyHours * 0.8) {
                actualFte += 1.0;
              } else if (standardMonthlyHours > 0) {
                actualFte += hours / standardMonthlyHours;
              }
            });
          } else if (activeRoleSummaries.length > 0) {
            activeRoleSummaries.forEach(rs => {
              const directDetails = rs.details.filter(d =>
                directCareRoles.has(String(d.staff_role || '').trim()) ||
                (d.staff_role_id && directCareRoleIds.has(d.staff_role_id))
              );
              if (directDetails.length === 0) return;
              const allocated = directDetails.reduce((sum, d) => sum + (Number(d.allocated_hours) || 0), 0);
              const hours = allocated > 0 ? allocated : (rs.weekly_working_hours || 0);
              if (rs.employment_type === 'full_time' && hours >= standardWeeklyHours * 0.8) {
                actualFte += 1.0;
              } else if (standardWeeklyHours > 0) {
                actualFte += hours / standardWeeklyHours;
              }
            });
          }

          staffingHistory.push({ month: monthStr, requiredFte, actualFte });
          if (monthStr === currentMonth) {
            targetMonthDetailNote = `必要FTE: ${requiredFte.toFixed(2)} / 実配置FTE: ${actualFte.toFixed(2)}`;
          }

          // サービス管理責任者配置の有無（勤務形態設定または出勤簿実績のいずれかに配置あり）
          const hasManagerInSetting = activeRoleSummaries.some(rs =>
            rs.details.some(d =>
              MANAGER_ROLE_VALUES.has(String(d.staff_role || '').trim()) ||
              (d.staff_role_id && managerRoleIds.has(d.staff_role_id))
            )
          );
          const hasManagerInAtt = monthAtt.some(
            a => MANAGER_ROLE_VALUES.has(String(a.assigned_role || '').trim()) && (Number(a.actual_work_hours) || 0) > 0
          );
          managerHistory.push({ month: monthStr, hasManager: hasManagerInSetting || hasManagerInAtt });
        });

        const autoStaff = judgeStaffShortage(staffingHistory, currentMonth);
        const autoManager = judgeManagerShortage(managerHistory, currentMonth);

        // 手動確認4項目（保存済みレコードから復元）
        let restraint = false;
        let abusePrevention = false;
        let bcp = false;
        let infoDisclosure = false;

        const matchedSaved = savedRows.filter(
          r => r.office_id === office.id && r.service_type_id === st.id
        );
        if (matchedSaved.length > 0) {
          const appliedCodes = new Set(
            matchedSaved.filter(r => r.is_applied).map(r => codeById.get(r.reward_item_id) || '')
          );
          restraint = appliedCodes.has(SUBTRACTION_CODES.RESTRAINT);
          abusePrevention = appliedCodes.has(SUBTRACTION_CODES.ABUSE_PREVENTION);
          bcp = appliedCodes.has(SUBTRACTION_CODES.BCP);
          infoDisclosure = appliedCodes.has(SUBTRACTION_CODES.INFO_DISCLOSURE);
        }

        return {
          id: key,
          office_id: office.id,
          office_code: office.code || '',
          office_name: office.short_name || office.name,
          service_type_id: st.id,
          service_type_code: st.code || '',
          service_type_name: st.name,
          target_period: currentMonth,
          capacity_excess: autoCap ? autoCap.code : '',
          capacity_excess_dates: autoCap?.dates || [],
          capacity_excess_reason: autoCap
            ? `${autoCap.reason}${autoCap.dates?.length ? `（対象日: ${autoCap.dates.join(', ')}）` : ''}`
            : '実績より自動判定（基準内）',
          staff_shortage: autoStaff ? autoStaff.code : '',
          staff_shortage_reason: autoStaff
            ? `${autoStaff.reason}${targetMonthDetailNote ? `（${targetMonthDetailNote}）` : ''}`
            : `実績より自動判定（基準充足${targetMonthDetailNote ? `・${targetMonthDetailNote}` : ''}）`,
          manager_shortage: autoManager ? autoManager.code : '',
          manager_shortage_reason: autoManager
            ? autoManager.reason
            : '勤務形態・出勤実績より自動判定（配置あり）',
          restraint,
          abuse_prevention: abusePrevention,
          bcp,
          info_disclosure: infoDisclosure,
        };
      });

      rows.sort((a, b) => {
        const c = a.office_code.localeCompare(b.office_code);
        return c !== 0 ? c : a.service_type_code.localeCompare(b.service_type_code);
      });
      setData(rows);
    } catch (err) {
      showAlert(err instanceof Error ? err.message : MESSAGES.FETCH_ERROR, 'error');
    } finally {
      setLoading(false);
    }
  }, [currentMonth, selectedOfficeId, showAlert]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const columns: Column<OfficeMonthlySubtractionRow>[] = useMemo(() => [
    {
      key: 'office_code',
      header: TABLE_COLUMNS.OFFICE_ID,
      sortable: true,
      editable: false,
      style: { width: '100px' },
      render: item => item.office_code || '-',
    },
    {
      key: 'office_name',
      header: TABLE_COLUMNS.OFFICE,
      sortable: true,
      editable: false,
      style: { minWidth: '140px' },
    },
    {
      key: 'service_type_name',
      header: TABLE_COLUMNS.SERVICE_TYPE,
      sortable: true,
      editable: false,
      style: { minWidth: '150px' },
    },
    {
      key: 'capacity_excess',
      header: '定員超過利用減算',
      sortable: false,
      editable: false,
      style: { minWidth: '140px', textAlign: 'center' },
      render: item => (
        <span
          title={item.capacity_excess_reason}
          style={item.capacity_excess ? { color: 'var(--color-error)', fontWeight: 600 } : undefined}
        >
          {formatAutoLabel(item.capacity_excess, item.capacity_excess_dates)}
        </span>
      ),
    },
    {
      key: 'staff_shortage',
      header: 'サービス提供職員欠如減算',
      sortable: false,
      editable: false,
      style: { minWidth: '150px', textAlign: 'center' },
      render: item => (
        <span
          title={item.staff_shortage_reason}
          style={item.staff_shortage ? { color: 'var(--color-error)', fontWeight: 600 } : undefined}
        >
          {formatAutoLabel(item.staff_shortage, [])}
        </span>
      ),
    },
    {
      key: 'manager_shortage',
      header: 'サービス管理責任者欠如減算',
      sortable: false,
      editable: false,
      style: { minWidth: '150px', textAlign: 'center' },
      render: item => (
        <span
          title={item.manager_shortage_reason}
          style={item.manager_shortage ? { color: 'var(--color-error)', fontWeight: 600 } : undefined}
        >
          {formatAutoLabel(item.manager_shortage, [])}
        </span>
      ),
    },
    {
      key: 'restraint',
      header: '身体拘束廃止未実施減算',
      sortable: false,
      editable: true,
      inputType: 'checkbox',
      style: { width: '110px', textAlign: 'center' },
    },
    {
      key: 'abuse_prevention',
      header: '虐待防止措置未実施減算',
      sortable: false,
      editable: true,
      inputType: 'checkbox',
      style: { width: '110px', textAlign: 'center' },
    },
    {
      key: 'bcp',
      header: '業務継続計画未策定減算',
      sortable: false,
      editable: true,
      inputType: 'checkbox',
      style: { width: '110px', textAlign: 'center' },
    },
    {
      key: 'info_disclosure',
      header: '情報公表未報告減算',
      sortable: false,
      editable: true,
      inputType: 'checkbox',
      style: { width: '110px', textAlign: 'center' },
    },
  ], []);

  const handleBatchSave = async (drafts: OfficeMonthlySubtractionRow[]) => {
    try {
      const payloads: any[] = [];
      const allManagedCodes = [
        SUBTRACTION_CODES.CAPACITY_EXCESS,
        SUBTRACTION_CODES.STAFF_SHORTAGE_1,
        SUBTRACTION_CODES.STAFF_SHORTAGE_2,
        SUBTRACTION_CODES.MANAGER_SHORTAGE_1,
        SUBTRACTION_CODES.MANAGER_SHORTAGE_2,
        SUBTRACTION_CODES.RESTRAINT,
        SUBTRACTION_CODES.ABUSE_PREVENTION,
        SUBTRACTION_CODES.BCP,
        SUBTRACTION_CODES.INFO_DISCLOSURE,
      ];

      drafts.forEach(row => {
        const appliedMap: Record<string, { isApplied: boolean; source: 'auto' | 'manual'; dates: string[] | null }> = {
          [SUBTRACTION_CODES.CAPACITY_EXCESS]: {
            isApplied: row.capacity_excess === SUBTRACTION_CODES.CAPACITY_EXCESS,
            source: 'auto',
            dates: row.capacity_excess_dates.length > 0 ? row.capacity_excess_dates : null,
          },
          [SUBTRACTION_CODES.STAFF_SHORTAGE_1]: {
            isApplied: row.staff_shortage === SUBTRACTION_CODES.STAFF_SHORTAGE_1,
            source: 'auto',
            dates: null,
          },
          [SUBTRACTION_CODES.STAFF_SHORTAGE_2]: {
            isApplied: row.staff_shortage === SUBTRACTION_CODES.STAFF_SHORTAGE_2,
            source: 'auto',
            dates: null,
          },
          [SUBTRACTION_CODES.MANAGER_SHORTAGE_1]: {
            isApplied: row.manager_shortage === SUBTRACTION_CODES.MANAGER_SHORTAGE_1,
            source: 'auto',
            dates: null,
          },
          [SUBTRACTION_CODES.MANAGER_SHORTAGE_2]: {
            isApplied: row.manager_shortage === SUBTRACTION_CODES.MANAGER_SHORTAGE_2,
            source: 'auto',
            dates: null,
          },
          [SUBTRACTION_CODES.RESTRAINT]: { isApplied: Boolean(row.restraint), source: 'manual', dates: null },
          [SUBTRACTION_CODES.ABUSE_PREVENTION]: { isApplied: Boolean(row.abuse_prevention), source: 'manual', dates: null },
          [SUBTRACTION_CODES.BCP]: { isApplied: Boolean(row.bcp), source: 'manual', dates: null },
          [SUBTRACTION_CODES.INFO_DISCLOSURE]: { isApplied: Boolean(row.info_disclosure), source: 'manual', dates: null },
        };

        allManagedCodes.forEach(code => {
          const rewardItemId = rewardItemIdByCode.get(code);
          if (!rewardItemId) return;
          const entry = appliedMap[code];
          payloads.push({
            office_id: row.office_id,
            service_type_id: row.service_type_id,
            target_period: currentMonth,
            reward_item_id: rewardItemId,
            is_applied: entry.isApplied,
            judgement_source: entry.source,
            target_dates: entry.dates,
          });
        });
      });

      if (payloads.length > 0) {
        const { error } = await supabase
          .from('office_subtraction_records')
          .upsert(payloads, { onConflict: 'office_id,service_type_id,target_period,reward_item_id' });
        if (error) {
          if (isMissingTableError(error)) {
            showAlert('事業所体制減算レコード（office_subtraction_records）のマイグレーション未適用のため、DB保存はマイグレーション作成後に有効になります', 'error');
            return;
          }
          throw error;
        }
      }

      showAlert(MESSAGES.SAVE_SUCCESS, 'success');
      await fetchData();
    } catch (err) {
      showAlert(err instanceof Error ? err.message : MESSAGES.SAVE_ERROR, 'error');
      throw err;
    }
  };

  if (loading) return <div className="loading-container">Loading...</div>;

  return (
    <DataPage
      title={PAGE_NAMES.OFFICE_SUBTRACTION}
      data={data}
      columns={columns}
      emptyMessage="対象の事業所・支援種別データがありません"
      initialSort={{ key: 'office_code', direction: 'asc' }}
      showMonthFilter={true}
      singleMonth={currentMonth}
      onSingleMonthChange={setCurrentMonth}
      onBatchSave={handleBatchSave}
      hideAddButton={true}
      hideDeleteColumn={true}
      hideHeader={true}
    />
  );
}
