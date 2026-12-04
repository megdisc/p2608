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
  type ServiceTypeCapacityPeriod,
} from '../utils/subtractionJudgement';
import type { OfficeTableItem, ServiceTypeTableItem } from '../types';

const B_TYPE_SERVICE_TYPE_ID = '11111111-0000-0000-0000-000000000001';

const CAPACITY_EXCESS_OPTIONS = [
  { value: '', label: 'なし' },
  { value: SUBTRACTION_CODES.CAPACITY_EXCESS, label: '該当 (30%)' },
];

const STAFF_SHORTAGE_OPTIONS = [
  { value: '', label: 'なし' },
  { value: SUBTRACTION_CODES.STAFF_SHORTAGE_1, label: '1〜2月目 (30%)' },
  { value: SUBTRACTION_CODES.STAFF_SHORTAGE_2, label: '3月目以降 (50%)' },
];

const MANAGER_SHORTAGE_OPTIONS = [
  { value: '', label: 'なし' },
  { value: SUBTRACTION_CODES.MANAGER_SHORTAGE_1, label: '1〜4月目 (30%)' },
  { value: SUBTRACTION_CODES.MANAGER_SHORTAGE_2, label: '5月目以降 (50%)' },
];

export type OfficeMonthlySubtractionRow = {
  id: string; // `${office_id}__${service_type_id}`
  office_id: string;
  office_code: string;
  office_name: string;
  service_type_id: string;
  service_type_code: string;
  service_type_name: string;
  target_period: string;
  // 自動判定系（サービスコード文字列、'' = なし）
  capacity_excess: string;
  capacity_excess_dates: string[];
  capacity_excess_reason: string;
  staff_shortage: string;
  manager_shortage: string;
  // 手動確認4項目（チェックボックス）
  restraint: boolean;
  abuse_prevention: boolean;
  bcp: boolean;
  info_disclosure: boolean;
  remarks: string;
};

const isMissingTableError = (err: any): boolean => {
  if (!err) return false;
  const code = String(err.code || '');
  const msg = String(err.message || '');
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes('office_monthly_subtractions') && (msg.includes('does not exist') || msg.includes('schema cache'))
  );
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
      const start3m = `${addMonths(currentMonth, -2)}-01`;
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
        .gte('target_period', start3m)
        .lt('target_period', endNext);
      let savedSubQuery = supabase
        .from('office_monthly_subtractions')
        .select('*')
        .eq('target_period', currentMonth);

      const isSingleOffice = Boolean(selectedOfficeId && selectedOfficeId !== 'all');
      if (isSingleOffice && selectedOfficeId) {
        officesQuery = officesQuery.eq('id', selectedOfficeId);
        summariesQuery = summariesQuery.eq('office_id', selectedOfficeId);
        workQuery = workQuery.eq('office_id', selectedOfficeId);
        savedSubQuery = savedSubQuery.eq('office_id', selectedOfficeId);
      }

      const [
        officesRes,
        serviceTypesRes,
        summariesRes,
        rewardItemsRes,
        workRes,
        savedSubRes,
      ] = await Promise.all([
        officesQuery,
        supabase.from('service_types').select('*').order('code', { ascending: true }),
        summariesQuery,
        supabase.from('reward_items').select('id, service_type_id, code, item_category').eq('service_type_id', B_TYPE_SERVICE_TYPE_ID),
        workQuery,
        savedSubQuery,
      ]);

      if (officesRes.error) throw officesRes.error;
      if (serviceTypesRes.error) throw serviceTypesRes.error;
      if (summariesRes.error) throw summariesRes.error;

      const loadedOffices: OfficeTableItem[] = officesRes.data || [];
      const loadedSTs: ServiceTypeTableItem[] = serviceTypesRes.data || [];
      const loadedSummaries: any[] = summariesRes.data || [];
      const loadedWork: any[] = workRes.data || [];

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

      // 保存済み月次体制減算（マイグレーション未適用時はエラーにせず空配列扱い）
      const savedRows: any[] = !savedSubRes.error && savedSubRes.data ? savedSubRes.data : [];
      if (savedSubRes.error && !isMissingTableError(savedSubRes.error)) {
        console.warn('office_monthly_subtractions error:', savedSubRes.error);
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

      // 事業所別の日別ユニーク利用者数（直近3か月分）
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
        // 実績からの定員超過自動判定
        const autoCap = judgeServiceTypeCapacityExcess({
          periods: capacityPeriods,
          targetMonth: currentMonth,
          officeId: office.id,
          serviceTypeId: st.id,
          allDailyCounts: dailyCountsByOffice.get(office.id) || {},
          fallbackCapacity: 20,
        });

        let capacityExcess = autoCap ? SUBTRACTION_CODES.CAPACITY_EXCESS : '';
        let capacityExcessDates = autoCap?.dates || [];
        const capacityExcessReason = autoCap?.reason || '';
        let staffShortage = '';
        let managerShortage = '';
        let restraint = false;
        let abusePrevention = false;
        let bcp = false;
        let infoDisclosure = false;
        let remarks = '';

        // 保存済みレコードがあれば反映
        const matchedSaved = savedRows.filter(
          r => r.office_id === office.id && r.service_type_id === st.id
        );
        if (matchedSaved.length > 0) {
          const capSaved = matchedSaved.find(r => codeById.get(r.reward_item_id) === SUBTRACTION_CODES.CAPACITY_EXCESS);
          if (capSaved) {
            capacityExcess = capSaved.is_applied ? SUBTRACTION_CODES.CAPACITY_EXCESS : '';
            if (Array.isArray(capSaved.target_dates)) capacityExcessDates = capSaved.target_dates;
          }

          const staffSaved = matchedSaved.find(
            r => r.is_applied && (
              codeById.get(r.reward_item_id) === SUBTRACTION_CODES.STAFF_SHORTAGE_1 ||
              codeById.get(r.reward_item_id) === SUBTRACTION_CODES.STAFF_SHORTAGE_2
            )
          );
          if (staffSaved) staffShortage = codeById.get(staffSaved.reward_item_id) || '';

          const mgrSaved = matchedSaved.find(
            r => r.is_applied && (
              codeById.get(r.reward_item_id) === SUBTRACTION_CODES.MANAGER_SHORTAGE_1 ||
              codeById.get(r.reward_item_id) === SUBTRACTION_CODES.MANAGER_SHORTAGE_2
            )
          );
          if (mgrSaved) managerShortage = codeById.get(mgrSaved.reward_item_id) || '';

          const appliedCodes = new Set(
            matchedSaved.filter(r => r.is_applied).map(r => codeById.get(r.reward_item_id) || '')
          );
          restraint = appliedCodes.has(SUBTRACTION_CODES.RESTRAINT);
          abusePrevention = appliedCodes.has(SUBTRACTION_CODES.ABUSE_PREVENTION);
          bcp = appliedCodes.has(SUBTRACTION_CODES.BCP);
          infoDisclosure = appliedCodes.has(SUBTRACTION_CODES.INFO_DISCLOSURE);

          const noteRow = matchedSaved.find(r => r.remarks);
          if (noteRow?.remarks) remarks = String(noteRow.remarks);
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
          capacity_excess: capacityExcess,
          capacity_excess_dates: capacityExcessDates,
          capacity_excess_reason: capacityExcessReason,
          staff_shortage: staffShortage,
          manager_shortage: managerShortage,
          restraint,
          abuse_prevention: abusePrevention,
          bcp,
          info_disclosure: infoDisclosure,
          remarks,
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
      editable: true,
      inputType: 'select',
      options: CAPACITY_EXCESS_OPTIONS,
      style: { minWidth: '130px' },
      render: item => {
        const label = CAPACITY_EXCESS_OPTIONS.find(o => o.value === item.capacity_excess)?.label || 'なし';
        const suffix = item.capacity_excess && item.capacity_excess_dates.length > 0
          ? ` (${item.capacity_excess_dates.length}日)`
          : '';
        return (
          <span title={item.capacity_excess_reason || '実績より自動判定'}>
            {label}{suffix}
          </span>
        );
      },
    },
    {
      key: 'staff_shortage',
      header: 'サービス提供職員欠如減算',
      sortable: false,
      editable: true,
      inputType: 'select',
      options: STAFF_SHORTAGE_OPTIONS,
      style: { minWidth: '150px' },
    },
    {
      key: 'manager_shortage',
      header: 'サービス管理責任者欠如減算',
      sortable: false,
      editable: true,
      inputType: 'select',
      options: MANAGER_SHORTAGE_OPTIONS,
      style: { minWidth: '150px' },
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
    {
      key: 'remarks',
      header: TABLE_COLUMNS.REMARKS,
      sortable: false,
      editable: true,
      inputType: 'text',
      style: { minWidth: '160px' },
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
            source: 'manual',
            dates: null,
          },
          [SUBTRACTION_CODES.STAFF_SHORTAGE_2]: {
            isApplied: row.staff_shortage === SUBTRACTION_CODES.STAFF_SHORTAGE_2,
            source: 'manual',
            dates: null,
          },
          [SUBTRACTION_CODES.MANAGER_SHORTAGE_1]: {
            isApplied: row.manager_shortage === SUBTRACTION_CODES.MANAGER_SHORTAGE_1,
            source: 'manual',
            dates: null,
          },
          [SUBTRACTION_CODES.MANAGER_SHORTAGE_2]: {
            isApplied: row.manager_shortage === SUBTRACTION_CODES.MANAGER_SHORTAGE_2,
            source: 'manual',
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
            remarks: row.remarks || null,
          });
        });
      });

      if (payloads.length > 0) {
        const { error } = await supabase
          .from('office_monthly_subtractions')
          .upsert(payloads, { onConflict: 'office_id,service_type_id,target_period,reward_item_id' });
        if (error) {
          if (isMissingTableError(error)) {
            showAlert('事業所月次体制減算テーブル（office_monthly_subtractions）のマイグレーション未適用のため、DB保存はマイグレーション作成後に有効になります', 'error');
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
