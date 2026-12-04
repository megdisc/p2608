import { useState, useCallback, useEffect } from 'react';
import { supabase } from '../lib';
import { getCurrentJSTMonth, calculateRegionalUnitPrice } from '../utils';
import { resolveRewardItemCategory } from '../constants';
import {
  judgeSupportPlanSubtraction,
  resolveCapacityForMonth,
  getCapacityTierIndex,
  SUBTRACTION_CODES,
  DEFAULT_SUBTRACTION_RATES,
  type SupportPlanPeriod,
  type ServiceTypeCapacityPeriod,
} from '../utils/subtractionJudgement';
import type { RegionalGradeTableItem, ServiceTypeTableItem } from '../types';

const B_TYPE_SERVICE_TYPE_ID = '11111111-0000-0000-0000-000000000001';

/** 事業所の体制届出が算定要件となる利用者個別加算（日報入力分） */
const NOTIFICATION_REQUIRED_MEMBER_CODES = new Set<string>([
  '521251', // 社会生活支援特別加算
  '521269', // 医療連携体制加算(VII)
  '521291', // 地域協働加算
]);

/** 定員規模で単位数が異なる事業所体制加算（index: 0=20人以下,1=21-40,2=41-60,3=61-80,4=81人以上） */
const CAPACITY_TIER_GROUPS: string[][] = [
  ['521131', '521132', '521133', '521134', '521135'], // 目標工賃達成指導員配置加算
  ['521161', '521163', '521164', '521165', '521166'], // 重度者支援体制加算(I)
  ['521162', '521167', '521168', '521169', '521170'], // 重度者支援体制加算(II)
];

/** 1日につき1区分のみ算定可能な排他グループ */
const DAILY_EXCLUSIVE_GROUPS: string[][] = [
  ['521211', '521212'], // 訪問支援特別加算
  ['521261', '521262', '521263', '521264', '521265', '521266', '521267', '521268', '521269'], // 医療連携体制加算(I)〜(VII)
];
const MEDICAL_CODES = new Set(DAILY_EXCLUSIVE_GROUPS[1]);
const INITIAL_ADDITION_CODE = '521201';
const UPPER_LIMIT_MGMT_CODE = '521221';
const SUCTION_CODE = '521271';
/** 食事提供体制加算の対象となる所得区分（生活保護・低所得・一般1） */
const MEAL_ELIGIBLE_INCOME = new Set(['welfare', 'public_assistance', 'low_income', 'general_1']);

const addDays = (date: string, n: number): string => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().substring(0, 10);
};
import type { 
  ServiceBillingRow, 
  ServiceBillingSummary, 
  RewardBreakdownItem, 
  ServiceBillingDetailItem 
} from '../types';

export function useServiceBilling(selectedOfficeId: string | null, initialMonth?: string) {
  const [currentMonth, setCurrentMonth] = useState<string>(initialMonth || getCurrentJSTMonth());
  const [loading, setLoading] = useState<boolean>(true);
  const [data, setData] = useState<ServiceBillingRow[]>([]);
  const [summary, setSummary] = useState<ServiceBillingSummary>({
    targetPeriod: currentMonth,
    totalMembersCount: 0,
    activeMembersCount: 0,
    totalAttendanceDays: 0,
    averageAttendanceDays: 0,
    totalBaseRewardUnits: 0,
    totalAdditionUnits: 0,
    totalSubtractionUnits: 0,
    totalUnits: 0,
    totalCostAmount: 0,
    totalBenefitAmount: 0,
    totalCopaymentAmount: 0,
    totalActualExpenseAmount: 0,
    totalMemberBilledAmount: 0,
    status: 'draft',
    confirmedAt: null,
    confirmedBy: null,
  });
  const [rewardBreakdown, setRewardBreakdown] = useState<RewardBreakdownItem[]>([]);
  const [isConfirmed, setIsConfirmed] = useState<boolean>(false);
  const [confirmedAt, setConfirmedAt] = useState<string | null>(null);

  const fetchBillingData = useCallback(async (monthStr: string, officeId: string | null) => {
    setLoading(true);
    try {
      const [year, month] = monthStr.split('-').map(Number);
      const nextMonth = month === 12 ? 1 : month + 1;
      const nextYear = month === 12 ? year + 1 : year;
      const nextMonthStr = `${nextYear}-${String(nextMonth).padStart(2, '0')}`;
      const periodStartDate = `${monthStr}-01`;
      const periodNextStartDate = `${nextMonthStr}-01`;

      // 対象月に有効な受給者証を優先して取得するヘルパー
      const buildActiveCertMap = (certRows: any[]) => {
        const grouped = new Map<string, any[]>();
        (certRows || []).forEach((c: any) => {
          if (c.is_deleted) return;
          const list = grouped.get(c.member_id) || [];
          list.push(c);
          grouped.set(c.member_id, list);
        });

        const result = new Map<string, any>();
        grouped.forEach((list, memberId) => {
          const sorted = [...list].sort((a, b) =>
            String(b.valid_from || '').localeCompare(String(a.valid_from || ''))
          );
          const activeInMonth = sorted.find(
            c =>
              (!c.valid_from || c.valid_from < periodNextStartDate) &&
              (!c.valid_to || c.valid_to >= periodStartDate)
          );
          result.set(memberId, activeInMonth || sorted[0]);
        });
        return result;
      };

      // 1. 月次確定状態の確認
      let closingQuery = supabase
        .from('monthly_closings')
        .select('*')
        .eq('target_period', monthStr);
      if (officeId) {
        closingQuery = closingQuery.eq('office_id', officeId);
      }
      const { data: closingData } = await closingQuery;
      const isFinConfirmed = Boolean(closingData && closingData.length > 0 && closingData[0].is_financial_confirmed);
      setIsConfirmed(isFinConfirmed);
      setConfirmedAt(closingData && closingData.length > 0 ? closingData[0].financial_confirmed_at : null);

      // 2. サービス費用スナップショット (service_billing_snapshot) の取得
      let snapshotQuery = supabase
        .from('service_billing_snapshot')
        .select('*')
        .eq('target_period', monthStr);
      if (officeId) {
        snapshotQuery = snapshotQuery.eq('office_id', officeId);
      }
      const { data: snapshotRows } = await snapshotQuery;

      // 3. 利用者マスタ
      const { data: membersData } = await supabase
        .from('members')
        .select('*')
        .order('yomigana', { ascending: true });

      // 利用者事業所割当の取得（office_member_settings：全事業所表示時の事業所特定にも利用）
      const { data: allOfficeMembers } = await supabase
        .from('office_member_settings')
        .select('member_id, office_id, valid_from, valid_to');

      const memberOfficeMap = new Map<string, string>();
      const memberOfficeGrouped = new Map<string, any[]>();
      (allOfficeMembers || []).forEach((om: any) => {
        const list = memberOfficeGrouped.get(om.member_id) || [];
        list.push(om);
        memberOfficeGrouped.set(om.member_id, list);
      });
      memberOfficeGrouped.forEach((list, memberId) => {
        const sorted = [...list].sort((a, b) =>
          String(b.valid_from || '').localeCompare(String(a.valid_from || ''))
        );
        const active = sorted.find(
          om =>
            (!om.valid_from || om.valid_from < periodNextStartDate) &&
            (!om.valid_to || om.valid_to >= periodStartDate)
        );
        const chosen = active || sorted[0];
        if (chosen?.office_id) memberOfficeMap.set(memberId, chosen.office_id);
      });

      let officeMemberIds: Set<string> | null = null;
      if (officeId) {
        const matchedMembers = (allOfficeMembers || []).filter((m: any) => m.office_id === officeId);
        if (matchedMembers.length > 0) {
          officeMemberIds = new Set(matchedMembers.map((m: any) => m.member_id));
        }
      }

      const relevantMembers = (membersData || []).filter(m => {
        if (!officeMemberIds) return true;
        return officeMemberIds.has(m.id);
      });

      // 確定済みスナップショットが存在する場合のみスナップショットを採用（未確定・確定解除時は最新データから動的再算定）
      const confirmedSnapshotRows = (snapshotRows || []).filter((s: any) => s.status === 'confirmed');
      const hasSnapshot = confirmedSnapshotRows.length > 0;

      if (hasSnapshot) {
        // スナップショット詳細の取得
        const snapshotIds = confirmedSnapshotRows.map(r => r.id);
        const { data: detailRows } = await supabase
          .from('service_billing_snapshot_details')
          .select('*')
          .in('summary_id', snapshotIds);

        const detailsBySummaryId = new Map<string, ServiceBillingDetailItem[]>();
        (detailRows || []).forEach((d: any) => {
          const list = detailsBySummaryId.get(d.summary_id) || [];
          list.push({
            id: d.id,
            summaryId: d.summary_id,
            rewardItemId: d.reward_item_id,
            serviceCode: d.service_code || '',
            itemName: d.item_name || '',
            itemCategory: d.item_category || 'addition',
            unitValue: Number(d.unit_value) || 0,
            count: Number(d.count) || 0,
            totalItemUnits: Number(d.total_item_units) || 0,
          });
          detailsBySummaryId.set(d.summary_id, list);
        });

        // 受給者証情報のマップ（対象月に有効な履歴を優先）
        const { data: certData } = await supabase
          .from('member_recipient_certificates')
          .select('*');
        const certMap = buildActiveCertMap(certData || []);

        const rows: ServiceBillingRow[] = confirmedSnapshotRows.map((s: any) => {
          const member = (membersData || []).find(m => m.id === s.member_id) || {
            code: '',
            name: '利用者',
            yomigana: '',
          };
          const cert = certMap.get(s.member_id);
          const details = detailsBySummaryId.get(s.id) || [];

          // 明細が保存されていない場合はサマリ値のみを表示する（根拠のない推測明細は生成しない）
          return {
            id: s.id,
            memberId: s.member_id,
            memberCode: member.code || '',
            memberName: member.name || '',
            memberYomigana: member.yomigana || '',
            recipientNumber: cert?.certificate_number || cert?.recipient_number || '',
            attendanceDays: Number(s.attendance_days) || 0,
            baseRewardUnits: Number(s.base_reward_units) || 0,
            additionUnits: Number(s.addition_units) || 0,
            subtractionUnits: Number(s.subtraction_units) || 0,
            totalUnits: Number(s.total_units) || 0,
            unitPrice: Number(s.unit_price) || 10.0,
            totalCostAmount: Number(s.total_cost_amount) || 0,
            calculatedCopaymentAmount: Number(s.calculated_copayment_amount) || 0,
            copaymentLimitAmount: Number(s.copayment_limit_amount) || 0,
            finalCopaymentAmount: Number(s.final_copayment_amount) || 0,
            benefitBillingAmount: Number(s.benefit_billing_amount) || 0,
            actualExpenseAmount: Number(s.actual_expense_amount) || 0,
            totalMemberBilledAmount: Number(s.total_member_billed_amount) || 0,
            status: s.status || (isFinConfirmed ? 'confirmed' : 'draft'),
            details,
          };
        });

        setData(rows);
        computeAndSetSummaries(rows, monthStr, isFinConfirmed, closingData?.[0]?.financial_confirmed_at, closingData?.[0]?.financial_confirmed_by);
        computeAndSetRewardBreakdown(rows);
      } else {
        // スナップショット未作成時：出勤記録・設定マスタから動的算出
        let attendanceQuery = supabase
          .from('member_attendance_records')
          .select('*')
          .gte('target_period', `${monthStr}-01`)
          .lt('target_period', `${nextMonthStr}-01`);
        if (officeId) {
          attendanceQuery = attendanceQuery.eq('office_id', officeId);
        }

        const [
          attendancesRes,
          certsRes,
          officeRewardRes,
          officeRewardSummariesRes,
          officeSubtractionsRes,
          _memberRewardRes,
          rewardItemsRes,
          baseRewardRes,
          systemSnapshotRes,
          supportPlansRes,
          entityAddrRes,
          addressesRes,
          regionalLocsRes,
          regionalRatesRes,
          serviceTypesRes,
        ] = await Promise.all([
          attendanceQuery,
          supabase.from('member_recipient_certificates').select('*'),
          supabase.from('office_reward_settings').select('*'),
          supabase.from('office_reward_setting_summaries').select('*').eq('service_type_id', B_TYPE_SERVICE_TYPE_ID),
          supabase.from('office_subtraction_records').select('*').eq('target_period', monthStr).eq('service_type_id', B_TYPE_SERVICE_TYPE_ID).eq('is_applied', true),
          supabase.from('member_reward_settings').select('*'),
          supabase.from('reward_items').select('*'),
          supabase.from('base_reward_items').select('*'),
          supabase.from('service_provision_system_snapshot').select('*').eq('target_period', monthStr).eq('service_type_id', B_TYPE_SERVICE_TYPE_ID),
          supabase.from('member_support_plans').select('*').or('is_deleted.eq.false,is_deleted.is.null'),
          supabase.from('entity_address_settings').select('owner_id, address_id, is_primary').eq('owner_type', 'office'),
          supabase.from('addresses').select('id, prefecture, city').or('is_deleted.eq.false,is_deleted.is.null'),
          supabase.from('regional_grade_locations').select('*'),
          supabase.from('regional_grade_rates').select('*'),
          supabase.from('service_types').select('*'),
        ]);

        // 地域区分単価マスタの構築（対象月に有効な級地×上乗せ率）
        const activeRateByGrade = new Map<string, number>();
        (regionalRatesRes.data || [])
          .filter((r: any) => (!r.valid_from || r.valid_from < periodNextStartDate) && (!r.valid_to || r.valid_to >= periodStartDate))
          .sort((a: any, b: any) => String(a.valid_from || '').localeCompare(String(b.valid_from || '')))
          .forEach((r: any) => activeRateByGrade.set(r.grade, Number(r.premium_rate) || 0));

        const regionalGrades: RegionalGradeTableItem[] = (regionalLocsRes.data || [])
          .filter((l: any) => (!l.valid_from || l.valid_from < periodNextStartDate) && (!l.valid_to || l.valid_to >= periodStartDate))
          .map((l: any) => ({
            id: l.id,
            prefecture: l.prefecture,
            city: l.city,
            grade: l.grade,
            premium_rate: activeRateByGrade.get(l.grade) ?? 0,
            valid_from: l.valid_from,
            valid_to: l.valid_to,
          }));

        const bTypeServiceType = (serviceTypesRes.data || []).find(
          (st: any) => st.id === '11111111-0000-0000-0000-000000000001' || st.code === '21'
        ) as ServiceTypeTableItem | undefined;

        const addrById = new Map<string, { prefecture?: string; city?: string }>(
          (addressesRes.data || []).map((a: any) => [a.id, { prefecture: a.prefecture, city: a.city }])
        );
        const officeUnitPriceMap = new Map<string, number>();
        const primaryAddrByOffice = new Map<string, { prefecture?: string; city?: string }>();
        (entityAddrRes.data || []).forEach((ea: any) => {
          const addr = addrById.get(ea.address_id);
          if (!addr || !ea.owner_id) return;
          if (ea.is_primary || !primaryAddrByOffice.has(ea.owner_id)) {
            primaryAddrByOffice.set(ea.owner_id, addr);
          }
        });
        primaryAddrByOffice.forEach((addr, oId) => {
          const { unit_price } = calculateRegionalUnitPrice(addr, bTypeServiceType, regionalGrades);
          officeUnitPriceMap.set(oId, unit_price);
        });

        // 体験利用支援加算の通算日数算出用：対象月より前の体験利用実績（事業所別・日付付きで90日以内判定）
        let priorTrialQuery = supabase
          .from('member_attendance_records')
          .select('member_id, office_id, target_period, status')
          .eq('is_trial_use', true)
          .lt('target_period', periodStartDate);
        if (officeId) {
          priorTrialQuery = priorTrialQuery.eq('office_id', officeId);
        }
        const { data: priorTrialRows } = await priorTrialQuery;
        const priorTrialDatesByKey = new Map<string, string[]>();
        (priorTrialRows || []).forEach((r: any) => {
          if (r.status === 'absent' || !r.target_period) return;
          const d = String(r.target_period).substring(0, 10);
          const key = `${r.member_id}__${r.office_id || ''}`;
          const list = priorTrialDatesByKey.get(key) || [];
          list.push(d);
          priorTrialDatesByKey.set(key, list);
        });

        // 事業所の利用定員（定員規模別加算の区分判定用）：事業所サービス体制割当概要（office_reward_setting_summaries）から対象月のB型定員を解決
        const summaryRows = officeRewardSummariesRes.data || [];
        let capacitySourceRows: any[] = summaryRows.filter((r: any) => Number(r.capacity) > 0);
        if (capacitySourceRows.length === 0) {
          // 未マイグレーションDB向けフォールバック
          const legacyRes = await supabase
            .from('office_service_type_settings')
            .select('office_id, service_type_id, capacity, valid_from, valid_to, is_deleted')
            .eq('service_type_id', B_TYPE_SERVICE_TYPE_ID);
          if (!legacyRes.error && legacyRes.data) {
            capacitySourceRows = legacyRes.data;
          }
        }
        const capacityPeriods: ServiceTypeCapacityPeriod[] = capacitySourceRows.map((r: any) => ({
          office_id: r.office_id,
          service_type_id: r.service_type_id,
          capacity: Number(r.capacity) || 0,
          valid_from: r.valid_from,
          valid_to: r.valid_to,
          is_deleted: r.is_deleted,
        }));
        const capacityByOffice = new Map<string, number>();
        const capacityOfficeIds = new Set(capacityPeriods.map(p => p.office_id).filter(Boolean) as string[]);
        capacityOfficeIds.forEach(oid => {
          const cap = resolveCapacityForMonth(capacityPeriods, monthStr, oid, B_TYPE_SERVICE_TYPE_ID);
          if (cap > 0) capacityByOffice.set(oid, cap);
        });

        const certMap = buildActiveCertMap(certsRes.data || []);
        const rewardItemMap = new Map((rewardItemsRes.data || []).map(r => [r.id, r]));
        // B型の加算・減算マスタ（サービスコード → 項目）
        const bTypeItemByCode = new Map<string, any>(
          (rewardItemsRes.data || [])
            .filter((r: any) => r.service_type_id === B_TYPE_SERVICE_TYPE_ID)
            .map((r: any) => [String(r.code || '').trim(), r])
        );
        const supportPlansAvailable = !supportPlansRes.error;
        if (supportPlansRes.error) {
          console.warn('個別支援計画を取得できないため、個別支援計画未作成減算を判定できません:', supportPlansRes.error);
        }
        const allSupportPlans: any[] = supportPlansAvailable ? (supportPlansRes.data || []) : [];

        // 対象月の事業所体制減算レコード（office_subtraction_records）を事業所ID別にマップ化
        type ActiveOfficeSubtraction = {
          rewardItemId: string;
          code: string;
          name: string;
          rate: number;
          targetDates: Set<string> | null;
        };
        const officeSubtractionsByOffice = new Map<string, ActiveOfficeSubtraction[]>();
        if (!officeSubtractionsRes.error && officeSubtractionsRes.data) {
          (officeSubtractionsRes.data || []).forEach((rec: any) => {
            if (!rec.office_id || !rec.is_applied) return;
            if (officeId && rec.office_id !== officeId) return;
            const item = rewardItemMap.get(rec.reward_item_id);
            if (!item) return;
            const code = String(item.code || '').trim();
            const rate = Number(item.calc_rate) > 0 ? Number(item.calc_rate) : (DEFAULT_SUBTRACTION_RATES[code] || 0);
            if (rate <= 0) return;
            const targetDates = Array.isArray(rec.target_dates) && rec.target_dates.length > 0
              ? new Set<string>(rec.target_dates.map((d: any) => String(d).substring(0, 10)))
              : null;
            const list = officeSubtractionsByOffice.get(rec.office_id) || [];
            list.push({
              rewardItemId: item.id,
              code,
              name: item.name || `事業所体制減算（${rate}%）`,
              rate,
              targetDates,
            });
            officeSubtractionsByOffice.set(rec.office_id, list);
          });
        }

        // サービス提供体制スナップショットを事業所ID別にマップ化
        const snapshotByOffice = new Map<string, any>();
        (systemSnapshotRes.data || []).forEach((s: any) => {
          if (s.office_id) snapshotByOffice.set(s.office_id, s);
        });
        const defaultSnapshot = (systemSnapshotRes.data || []).find((s: any) => !officeId || s.office_id === officeId);

        // 対象月に有効な事業所体制届出（B型）を事業所ID別に解決
        // ・多機能型事業所での他支援種別混入を防ぐため service_type_id = B型 で絞り込む
        // ・月途中で届出履歴が切り替わった場合の二重計上や、届出全解除（詳細0件履歴）の見落としを防ぐため、
        //   summaries を基準に対象月と重なる最新1履歴(summary_id)のみを採用する
        const latestSummaryIdByOffice = new Map<string, string>();
        const summaryCandidatesByOffice = new Map<string, any[]>();
        (officeRewardSummariesRes.data || []).forEach((s: any) => {
          if (!s.office_id) return;
          if (officeId && s.office_id !== officeId) return;
          if (s.valid_from && s.valid_from >= periodNextStartDate) return;
          if (s.valid_to && s.valid_to < periodStartDate) return;
          const list = summaryCandidatesByOffice.get(s.office_id) || [];
          list.push(s);
          summaryCandidatesByOffice.set(s.office_id, list);
        });
        summaryCandidatesByOffice.forEach((list, oid) => {
          const latest = [...list].sort((a, b) => {
            const fromDiff = String(b.valid_from || '').localeCompare(String(a.valid_from || ''));
            if (fromDiff !== 0) return fromDiff;
            return String(b.updated_at || b.created_at || '').localeCompare(String(a.updated_at || a.created_at || ''));
          })[0];
          if (latest?.id) latestSummaryIdByOffice.set(oid, String(latest.id));
        });

        const officeRewardsByOffice = new Map<string, any[]>();
        const historyBucketsByOffice = new Map<
          string,
          Map<string, { validFrom: string; updatedAt: string; items: Map<string, any> }>
        >();
        (officeRewardRes.data || []).forEach((r: any) => {
          if (officeId && r.office_id !== officeId) return;
          if (!r.office_id) return;
          if (r.service_type_id && r.service_type_id !== B_TYPE_SERVICE_TYPE_ID) return;
          if (r.valid_from && r.valid_from >= periodNextStartDate) return;
          if (r.valid_to && r.valid_to < periodStartDate) return;

          // summaries から最新履歴が確定している事業所は、その summary_id のみ採用（詳細0件履歴への切替も正確に反映）
          const targetSummaryId = latestSummaryIdByOffice.get(r.office_id);
          if (targetSummaryId && r.summary_id && String(r.summary_id) !== targetSummaryId) return;

          const item = rewardItemMap.get(r.reward_item_id);
          if (!item) return;
          if (item.service_type_id && item.service_type_id !== B_TYPE_SERVICE_TYPE_ID) return;

          let officeBuckets = historyBucketsByOffice.get(r.office_id);
          if (!officeBuckets) {
            officeBuckets = new Map();
            historyBucketsByOffice.set(r.office_id, officeBuckets);
          }

          const historyKey = String(r.summary_id || r.valid_from || '__default__');
          let bucket = officeBuckets.get(historyKey);
          if (!bucket) {
            bucket = {
              validFrom: String(r.valid_from || ''),
              updatedAt: String(r.updated_at || r.created_at || ''),
              items: new Map<string, any>(),
            };
            officeBuckets.set(historyKey, bucket);
          }
          bucket.items.set(item.id, item);
        });

        historyBucketsByOffice.forEach((officeBuckets, oid) => {
          const latestBucket = Array.from(officeBuckets.values()).sort((a, b) => {
            const fromDiff = b.validFrom.localeCompare(a.validFrom);
            if (fromDiff !== 0) return fromDiff;
            return b.updatedAt.localeCompare(a.updatedAt);
          })[0];
          if (latestBucket) {
            officeRewardsByOffice.set(oid, Array.from(latestBucket.items.values()));
          }
        });

        const rows: ServiceBillingRow[] = relevantMembers.map(member => {
          const cert = certMap.get(member.id);
          const memberAttendances = (attendancesRes.data || []).filter((a: any) => a.member_id === member.id);

          // 利用者の所属事業所を特定（指定事業所 > 出勤実績の事業所 > 事業所割当）
          const memberOfficeId =
            officeId ||
            memberAttendances.find((a: any) => a.office_id)?.office_id ||
            memberOfficeMap.get(member.id) ||
            '';

          // 所属事業所の地域区分単価（所在地級地 × B型人件費割合）
          const unitPrice = (memberOfficeId ? officeUnitPriceMap.get(memberOfficeId) : undefined) ?? 10.0;

          // 所属事業所のサービス提供体制スナップショットから基本報酬を特定
          const targetSnapshot = (memberOfficeId ? snapshotByOffice.get(memberOfficeId) : null) || defaultSnapshot;
          const rawRatio = targetSnapshot?.determined_staffing_ratio || '7.5:1';
          const staffingRatio = rawRatio.replace('配置', '').trim() || '7.5:1';
          const wageTier = targetSnapshot?.determined_wage_tier;

          const matchedBaseReward = (baseRewardRes.data || []).find((b: any) =>
            b.staffing_ratio === staffingRatio && (!wageTier || b.wage_achievement_tier === wageTier)
          ) || (baseRewardRes.data || []).find((b: any) => b.staffing_ratio === staffingRatio);

          const baseDailyUnit = matchedBaseReward ? matchedBaseReward.base_units : (staffingRatio === '7.5:1' ? 584 : 520);
          const serviceCode = matchedBaseReward?.service_code || (staffingRatio === '7.5:1' ? '111111' : '111211');

          // 所属事業所の体制届出一覧を取得
          const rawOfficeRewards = memberOfficeId ? (officeRewardsByOffice.get(memberOfficeId) || []) : [];
          // 定員規模別加算は事業所の利用定員に応じた区分へ補正（届出区分と定員の不一致を吸収）
          const officeCapacity =
            (memberOfficeId ? capacityByOffice.get(memberOfficeId) : 0) || Number(targetSnapshot?.capacity) || 0;
          const officeRewards: any[] = [];
          const officeRewardIds = new Set<string>();
          rawOfficeRewards.forEach((item: any) => {
            let resolved = item;
            const code = String(item.code || '').trim();
            const group = CAPACITY_TIER_GROUPS.find(g => g.includes(code));
            if (group && officeCapacity > 0) {
              resolved = bTypeItemByCode.get(group[getCapacityTierIndex(officeCapacity)]) || item;
            }
            if (officeRewardIds.has(resolved.id)) return;
            officeRewardIds.add(resolved.id);
            officeRewards.push(resolved);
          });

          // サービス利用開始日：利用者画面の事業所タブで登録した最初の契約開始日（初期加算・個別支援計画未作成減算の起点）
          const memberAssignments = (allOfficeMembers || []).filter(
            (om: any) => om.member_id === member.id && (!memberOfficeId || om.office_id === memberOfficeId)
          );
          const serviceStartDate: string | undefined = memberAssignments
            .map((om: any) => String(om.valid_from || ''))
            .filter(Boolean)
            .sort()[0] || cert?.valid_from || undefined;
          const officeRewardCodes = new Set<string>(officeRewards.map((item: any) => (item.code || '').trim()));

          // 出席レコードと出席日数（通所・施設外就労・在宅利用、またはサービス提供時間>0 の非欠席日）
          const presentAttendances = memberAttendances.filter(
            (a: any) =>
              a.status !== 'absent' &&
              (['present', 'offsite', 'remote'].includes(a.status) || (Number(a.service_hours) || 0) > 0)
          );
          const attendanceDays = presentAttendances.length;
          
          // 食事提供日数
          const mealDays = memberAttendances.filter((a: any) => a.has_meal && a.status !== 'absent').length;
          // 送迎回数 (片道合計)
          const pickupCount = memberAttendances.reduce((acc: number, a: any) => {
            if (a.status === 'absent') return acc;
            return acc + (a.has_pickup ? 1 : 0) + (a.has_dropoff ? 1 : 0);
          }, 0);
          // 欠席時対応日数（欠席かつ対応済み）
          const absenteeDays = memberAttendances.filter((a: any) => a.is_absentee_supported && a.status === 'absent').length;

          const details: ServiceBillingDetailItem[] = [];

          // 1. 基本報酬明細
          const baseRewardUnits = attendanceDays * baseDailyUnit;
          if (attendanceDays > 0) {
            details.push({
              serviceCode,
              itemName: `就労継続支援Ｂ型サービス費 (${staffingRatio})`,
              itemCategory: 'base_reward',
              unitValue: baseDailyUnit,
              count: attendanceDays,
              totalItemUnits: baseRewardUnits,
            });
          }

          // 2. 事業所体制加算（日額加算・月額定額加算・月額定率加算の抽出）
          let additionUnits = 0;
          const officeOnlyAdditions = officeRewards.filter(
            (item: any) => resolveRewardItemCategory(item.item_category, item.code, item.name) === 'office_addition'
          );
          // 福祉・介護職員等処遇改善加算（月次定率）は、欠席時対応加算等のみで総単位数が発生した月も公定どおり算定対象とするため、
          // attendanceDays > 0 の外で抽出しておく（最終的な算定は L818 以降で subTotalUnitsBeforeRate > 0 の場合に実施）
          const monthlyRateAdditions = officeOnlyAdditions.filter(
            (item: any) => item.occurrence_type === 'monthly' && Number(item.calc_rate) > 0
          );

          if (attendanceDays > 0) {
            // 体制加算は指定権者への届出が算定要件のため、届出済み項目のみ算定する（未届出時のフォールバック計上は行わない）
            officeOnlyAdditions.forEach((item: any) => {
              if (item.occurrence_type === 'monthly' && Number(item.calc_rate) > 0) return;
              if (Number(item.unit_value) > 0) {
                // 1月につき算定の定額加算は月1回、それ以外（1日につき）は出席日数分
                const itemCount = item.occurrence_type === 'monthly' ? 1 : attendanceDays;
                const itemUnits = Math.round(Number(item.unit_value) * itemCount);
                additionUnits += itemUnits;
                details.push({
                  rewardItemId: item.id,
                  serviceCode: item.code || '',
                  itemName: item.name,
                  itemCategory: 'addition',
                  unitValue: Number(item.unit_value),
                  count: itemCount,
                  totalItemUnits: itemUnits,
                });
              }
            });
          }

          // 3. 利用者個別加算（食事提供・送迎・欠席時対応）
          // 食事提供体制加算：事業所届出あり かつ 低所得要件（生活保護・低所得・一般1のみ対象、一般2は対象外）かつ 月上限30回
          // 受給者証未登録・所得区分未設定の場合は要件確認不可のため算定しない
          const isMealIncomeEligible = MEAL_ELIGIBLE_INCOME.has(String(cert?.income_category || ''));
          // 体制届出（食事提供体制加算）が登録されている場合のみ算定
          const mealMaster = bTypeItemByCode.get('521141');
          const mealUnit = Number(mealMaster?.unit_value) || 30;
          const mealLimit = Number(mealMaster?.monthly_limit_count) || 30;
          const canApplyMeal = officeRewardCodes.has('521141') && isMealIncomeEligible;
          const effectiveMealDays = canApplyMeal ? Math.min(mealDays, mealLimit) : 0;
          if (effectiveMealDays > 0) {
            const mealUnits = effectiveMealDays * mealUnit;
            additionUnits += mealUnits;
            details.push({
              rewardItemId: mealMaster?.id || '66666666-0000-0000-0000-000000000006',
              serviceCode: '521141',
              itemName: mealMaster?.name || '食事提供体制加算',
              itemCategory: 'addition',
              unitValue: mealUnit,
              count: effectiveMealDays,
              totalItemUnits: mealUnits,
            });
          }

          // 送迎加算（令和6年度）：体制届出に登録された区分 (I)/(II) のみ算定（排他）
          // 521111: 送迎加算(I) 21単位 / 521112: 送迎加算(II) 10単位
          const transportItem = ['521111', '521112']
            .map(code => officeRewards.find((item: any) => (item.code || '').trim() === code))
            .find((item: any) => item && Number(item.unit_value) > 0);
          const transportLimit = Number(transportItem?.monthly_limit_count) || 0;
          // 同一敷地内等は届出不要。日報（利用者タブ）の「送迎同一敷地内等」チェックがある日の送迎を
          // 所定単位の70%（四捨五入）で定率減算して算定する
          const sameSitePickupCount = memberAttendances.reduce((acc: number, a: any) => {
            if (a.status === 'absent' || !a.is_transport_same_site) return acc;
            return acc + (a.has_pickup ? 1 : 0) + (a.has_dropoff ? 1 : 0);
          }, 0);
          if (transportItem) {
            const baseUnit = Number(transportItem.unit_value);
            const sameSiteUnit = Math.round(baseUnit * 0.7);
            const normalCount = Math.max(pickupCount - sameSitePickupCount, 0);
            let remaining = transportLimit > 0 ? transportLimit : Number.MAX_SAFE_INTEGER;
            ([
              [transportItem.name, baseUnit, normalCount],
              [`${transportItem.name}(同一敷地内等)`, sameSiteUnit, sameSitePickupCount],
            ] as [string, number, number][]).forEach(([name, unit, rawCount]) => {
              const count = Math.min(rawCount, remaining);
              remaining -= count;
              if (count <= 0) return;
              const units = count * unit;
              additionUnits += units;
              details.push({
                rewardItemId: transportItem.id,
                serviceCode: transportItem.code || '',
                itemName: name,
                itemCategory: 'addition',
                unitValue: unit,
                count,
                totalItemUnits: units,
              });
            });
          }

          // 欠席時対応加算（公定規則：就労B型は区分なし1種類・94単位/回・月上限4回）
          const absenteeMaster = bTypeItemByCode.get('521121');
          const absenteeUnit = Number(absenteeMaster?.unit_value) || 94;
          const absenteeLimit = Number(absenteeMaster?.monthly_limit_count) || 4;
          const effectiveAbsenteeDays = Math.min(absenteeDays, absenteeLimit);
          if (effectiveAbsenteeDays > 0) {
            const absenteeUnits = effectiveAbsenteeDays * absenteeUnit;
            additionUnits += absenteeUnits;
            details.push({
              rewardItemId: absenteeMaster?.id || '66666666-0000-0000-0000-000000000003',
              serviceCode: '521121',
              itemName: absenteeMaster?.name || '欠席時対応加算',
              itemCategory: 'addition',
              unitValue: absenteeUnit,
              count: effectiveAbsenteeDays,
              totalItemUnits: absenteeUnits,
            });
          }

          // 3b. 日報（利用者タブ）で入力した都度算定の利用者個別加算
          {
            const codeCounts = new Map<string, number>();
            const unitOf = (code: string) => Number(bTypeItemByCode.get(code)?.unit_value) || 0;
            memberAttendances.forEach((att: any) => {
              const rawCodes: string[] = Array.isArray(att.member_addition_codes) ? att.member_addition_codes : [];
              // 初期加算は日報チェック日のうち利用開始日から30日以内の利用日のみ算定（別途判定）
              let codes = Array.from(new Set(rawCodes.map(c => String(c).trim()))).filter(c => c !== INITIAL_ADDITION_CODE);
              // 排他グループは同一日に1区分のみ（単位数の高い区分を採用）
              DAILY_EXCLUSIVE_GROUPS.forEach(group => {
                const hits = codes.filter(c => group.includes(c));
                if (hits.length <= 1) return;
                const keep = hits.reduce((a, b) => (unitOf(b) > unitOf(a) ? b : a));
                codes = codes.filter(c => !group.includes(c) || c === keep);
              });
              // 喀痰吸引等実施加算は医療連携体制加算と同一日に併算定不可
              if (codes.includes(SUCTION_CODE) && codes.some(c => MEDICAL_CODES.has(c))) {
                codes = codes.filter(c => c !== SUCTION_CODE);
              }
              codes.forEach(code => {
                // 訪問支援特別加算は欠席日（居宅訪問）、それ以外は利用日に算定
                const isVisit = code === '521211' || code === '521212';
                if (!isVisit && att.status === 'absent') return;
                codeCounts.set(code, (codeCounts.get(code) || 0) + 1);
              });
            });

            // 初期加算：日報でチェックされた利用日のうち、サービス利用開始日から起算して30日以内の日
            // （過去3か月に同一事業所の利用実績がないことは入力者が確認してチェックする）
            if (serviceStartDate) {
              const initialEnd = addDays(serviceStartDate, 29);
              const initialDays = presentAttendances.filter((a: any) => {
                const checked = Array.isArray(a.member_addition_codes) && a.member_addition_codes.includes(INITIAL_ADDITION_CODE);
                if (!checked) return false;
                const d = String(a.target_period || '').substring(0, 10);
                return d >= serviceStartDate && d <= initialEnd;
              }).length;
              if (initialDays > 0) codeCounts.set(INITIAL_ADDITION_CODE, initialDays);
            }

            // 利用者負担上限額管理加算：当事業所が上限額管理事業所として管理を行った月に1回
            const mgmtType = String(cert?.copayment_management_type || '');
            const isMgmtOffice =
              (mgmtType === 'self_internal' || mgmtType === 'self') &&
              (!cert?.copayment_office_id || !memberOfficeId || cert.copayment_office_id === memberOfficeId);
            if (isMgmtOffice && attendanceDays > 0) codeCounts.set(UPPER_LIMIT_MGMT_CODE, 1);

            // 体験利用支援加算：体験利用開始日から90日以内の体験利用日の通算1〜5日目(I)、6〜15日目(II)
            const currentTrialDates = memberAttendances
              .filter((a: any) => a.is_trial_use && a.status !== 'absent' && a.target_period)
              .map((a: any) => String(a.target_period).substring(0, 10))
              .sort();
            if (currentTrialDates.length > 0) {
              const priorKey = `${member.id}__${memberOfficeId}`;
              const priorDates = [...(priorTrialDatesByKey.get(priorKey) || [])].sort();
              const allTrialDates = [...priorDates, ...currentTrialDates].sort();
              const firstTrialDate = allTrialDates[0];
              const trialLimitEnd = addDays(firstTrialDate, 89); // 開始日から90日以内
              const eligiblePrior = priorDates.filter(d => d <= trialLimitEnd).length;
              const eligibleCurrent = currentTrialDates.filter(d => d <= trialLimitEnd).length;
              if (eligibleCurrent > 0) {
                const firstIn = Math.max(0, Math.min(eligiblePrior + eligibleCurrent, 5) - Math.min(eligiblePrior, 5));
                const secondIn = Math.max(0, Math.min(eligiblePrior + eligibleCurrent, 15) - Math.max(Math.min(eligiblePrior, 15), 5));
                if (firstIn > 0) codeCounts.set('521231', firstIn);
                if (secondIn > 0) codeCounts.set('521232', secondIn);
              }
            }

            // 訪問支援特別加算(1時間未満 521211 / 1時間以上 521212)は合算で月2回上限（単位数の高い521212を優先充当）
            {
              const visitLong = codeCounts.get('521212') || 0;
              const visitShort = codeCounts.get('521211') || 0;
              if (visitLong + visitShort > 2) {
                const cappedLong = Math.min(visitLong, 2);
                const cappedShort = Math.max(0, Math.min(visitShort, 2 - cappedLong));
                if (cappedLong > 0) codeCounts.set('521212', cappedLong);
                else codeCounts.delete('521212');
                if (cappedShort > 0) codeCounts.set('521211', cappedShort);
                else codeCounts.delete('521211');
              }
            }
            codeCounts.forEach((rawCount, code) => {
              const master = bTypeItemByCode.get(code);
              if (!master || Number(master.unit_value) <= 0) return;
              if (NOTIFICATION_REQUIRED_MEMBER_CODES.has(code) && !officeRewardCodes.has(code)) return; // 届出なし
              const limit = Number(master.monthly_limit_count) || 0;
              const count = limit > 0 ? Math.min(rawCount, limit) : rawCount;
              const unit = Number(master.unit_value);
              const units = unit * count;
              additionUnits += units;
              details.push({
                rewardItemId: master.id,
                serviceCode: code,
                itemName: master.name,
                itemCategory: 'addition',
                unitValue: unit,
                count,
                totalItemUnits: units,
              });
            });
          }

          // 4a. 事業所体制減算（office_subtraction_records：定員超過・職員欠如・サビ管欠如・身体拘束・虐待防止・BCP・情報公表）
          let subtractionUnits = 0;
          const presentDates = presentAttendances
            .map((att: any) => String(att.target_period || '').substring(0, 10))
            .filter(Boolean);
          if (attendanceDays > 0 && memberOfficeId) {
            const rawSubs = officeSubtractionsByOffice.get(memberOfficeId) || [];
            // 公定併算定調整：定員超過とサービス提供職員欠如が重複する場合は減算率の大きい方のみ適用
            const capSub = rawSubs.find(s => s.code === SUBTRACTION_CODES.CAPACITY_EXCESS);
            const staffSub = rawSubs.find(
              s => s.code === SUBTRACTION_CODES.STAFF_SHORTAGE_1 || s.code === SUBTRACTION_CODES.STAFF_SHORTAGE_2
            );
            const resolvedSubs = rawSubs.filter(s => {
              if (!capSub || !staffSub) return true;
              if (s === capSub && staffSub.rate > capSub.rate) return false;
              if (s === staffSub && capSub.rate >= staffSub.rate) return false;
              return true;
            });

            resolvedSubs.forEach(sub => {
              const targetCount = sub.targetDates
                ? presentDates.filter(d => sub.targetDates?.has(d)).length
                : attendanceDays;
              if (targetCount <= 0) return;
              const dailySub = Math.round(baseDailyUnit * sub.rate / 100);
              const subUnits = dailySub * targetCount;
              if (subUnits <= 0) return;
              subtractionUnits += subUnits;
              details.push({
                rewardItemId: sub.rewardItemId,
                serviceCode: sub.code,
                itemName: sub.name,
                itemCategory: 'subtraction',
                unitValue: dailySub,
                count: targetCount,
                totalItemUnits: subUnits,
              });
            });
          }

          // 4b. 利用者個別減算（個別支援計画未作成減算：減算適用1〜2月目30%／3月目以降50%を自動判定）
          if (supportPlansAvailable && attendanceDays > 0) {
            const memberPlans: SupportPlanPeriod[] = allSupportPlans
              .filter((p: any) => p.member_id === member.id && !p.is_deleted && p.is_delivered !== false)
              .map((p: any) => ({ valid_from: p.valid_from, valid_to: p.valid_to || null }));
            const dayJudgements = judgeSupportPlanSubtraction(memberPlans, presentDates, serviceStartDate);

            const countByCode = new Map<string, number>();
            dayJudgements.forEach(j => countByCode.set(j.code, (countByCode.get(j.code) || 0) + 1));
            countByCode.forEach((count, code) => {
              const master = bTypeItemByCode.get(code);
              const rate = master && Number(master.calc_rate) > 0 ? Number(master.calc_rate) : DEFAULT_SUBTRACTION_RATES[code];
              const dailySub = Math.round(baseDailyUnit * rate / 100);
              const subUnits = dailySub * count;
              subtractionUnits += subUnits;
              details.push({
                rewardItemId: master?.id,
                serviceCode: code,
                itemName: master?.name || `個別支援計画未作成減算（${rate}%）`,
                itemCategory: 'subtraction',
                unitValue: dailySub,
                count,
                totalItemUnits: subUnits,
              });
            });
          }

          // 5. 月次定率体制加算（福祉・介護職員等処遇改善加算：基本報酬＋加算−減算の総単位数 × 加算率%）
          const subTotalUnitsBeforeRate = Math.max(0, baseRewardUnits + additionUnits - subtractionUnits);
          if (subTotalUnitsBeforeRate > 0 && monthlyRateAdditions.length > 0) {
            monthlyRateAdditions.forEach((item: any) => {
              const rate = Number(item.calc_rate) || 0;
              const rateUnits = Math.round(subTotalUnitsBeforeRate * (rate / 100));
              if (rateUnits > 0) {
                additionUnits += rateUnits;
                details.push({
                  rewardItemId: item.id,
                  serviceCode: item.code || '',
                  itemName: item.name,
                  itemCategory: 'addition',
                  unitValue: rate,
                  count: 1,
                  totalItemUnits: rateUnits,
                });
              }
            });
          }

          const totalUnits = Math.max(0, baseRewardUnits + additionUnits - subtractionUnits);
          const totalCostAmount = Math.floor(totalUnits * unitPrice);
          const calculatedCopaymentAmount = Math.floor(totalCostAmount * 0.1);
          const copaymentLimitAmount = cert?.copayment_limit_amount !== undefined && cert?.copayment_limit_amount !== null
            ? Number(cert.copayment_limit_amount)
            : 0;

          const finalCopaymentAmount = Math.min(calculatedCopaymentAmount, copaymentLimitAmount);
          const benefitBillingAmount = totalCostAmount - finalCopaymentAmount;
          const actualExpenseAmount = mealDays * 200;
          const totalMemberBilledAmount = finalCopaymentAmount + actualExpenseAmount;

          return {
            id: member.id,
            memberId: member.id,
            memberCode: member.code || '',
            memberName: member.name || '',
            memberYomigana: member.yomigana || '',
            recipientNumber: cert?.certificate_number || cert?.recipient_number || '',
            attendanceDays,
            baseRewardUnits,
            additionUnits,
            subtractionUnits,
            totalUnits,
            unitPrice,
            totalCostAmount,
            calculatedCopaymentAmount,
            copaymentLimitAmount,
            finalCopaymentAmount,
            benefitBillingAmount,
            actualExpenseAmount,
            totalMemberBilledAmount,
            status: isFinConfirmed ? 'confirmed' : 'draft',
            details,
          };
        });

        setData(rows);
        computeAndSetSummaries(rows, monthStr, isFinConfirmed, closingData?.[0]?.financial_confirmed_at, closingData?.[0]?.financial_confirmed_by);
        computeAndSetRewardBreakdown(rows);
      }

    } catch (err) {
      console.error('Error fetching service billing:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const computeAndSetSummaries = (
    rows: ServiceBillingRow[], 
    period: string, 
    confirmed: boolean,
    confAt?: string | null,
    confBy?: string | null
  ) => {
    const activeRows = rows.filter(r => r.attendanceDays > 0 || r.totalUnits > 0);
    const totalDays = rows.reduce((acc, r) => acc + r.attendanceDays, 0);

    setSummary({
      targetPeriod: period,
      totalMembersCount: rows.length,
      activeMembersCount: activeRows.length,
      totalAttendanceDays: totalDays,
      averageAttendanceDays: activeRows.length > 0 ? Number((totalDays / activeRows.length).toFixed(1)) : 0,
      totalBaseRewardUnits: rows.reduce((acc, r) => acc + r.baseRewardUnits, 0),
      totalAdditionUnits: rows.reduce((acc, r) => acc + r.additionUnits, 0),
      totalSubtractionUnits: rows.reduce((acc, r) => acc + r.subtractionUnits, 0),
      totalUnits: rows.reduce((acc, r) => acc + r.totalUnits, 0),
      totalCostAmount: rows.reduce((acc, r) => acc + r.totalCostAmount, 0),
      totalBenefitAmount: rows.reduce((acc, r) => acc + r.benefitBillingAmount, 0),
      totalCopaymentAmount: rows.reduce((acc, r) => acc + r.finalCopaymentAmount, 0),
      totalActualExpenseAmount: rows.reduce((acc, r) => acc + r.actualExpenseAmount, 0),
      totalMemberBilledAmount: rows.reduce((acc, r) => acc + r.totalMemberBilledAmount, 0),
      status: confirmed ? 'confirmed' : 'draft',
      confirmedAt: confAt || null,
      confirmedBy: confBy || null,
    });
  };

  const computeAndSetRewardBreakdown = (rows: ServiceBillingRow[]) => {
    const itemMap = new Map<string, RewardBreakdownItem>();

    rows.forEach(row => {
      row.details.forEach(item => {
        const key = `${item.serviceCode}_${item.itemName}`;
        const existing = itemMap.get(key) || {
          rewardItemId: item.rewardItemId,
          serviceCode: item.serviceCode,
          itemName: item.itemName,
          itemCategory: item.itemCategory,
          unitValue: item.unitValue,
          targetMembersCount: 0,
          totalCount: 0,
          totalUnits: 0,
          estimatedAmount: 0,
          memberNames: [],
        };

        if (item.count > 0 && !existing.memberNames.includes(row.memberName)) {
          existing.targetMembersCount += 1;
          existing.memberNames.push(row.memberName);
        }
        existing.totalCount += item.count;
        const signedUnits = item.itemCategory === 'subtraction' ? -Math.abs(item.totalItemUnits) : item.totalItemUnits;
        existing.totalUnits += signedUnits;
        existing.estimatedAmount = Math.trunc(existing.totalUnits * row.unitPrice);

        itemMap.set(key, existing);
      });
    });

    const breakdown = Array.from(itemMap.values()).sort((a, b) => {
      if (a.itemCategory === 'base_reward' && b.itemCategory !== 'base_reward') return -1;
      if (b.itemCategory === 'base_reward' && a.itemCategory !== 'base_reward') return 1;
      return b.totalUnits - a.totalUnits;
    });

    setRewardBreakdown(breakdown);
  };

  // 確定処理 (確定保存)
  const confirmBilling = async (officeId: string | null) => {
    try {
      setLoading(true);

      const snapshotPayloads = data.map(r => ({
        office_id: officeId || null,
        member_id: r.memberId,
        target_period: currentMonth,
        attendance_days: r.attendanceDays,
        base_reward_units: r.baseRewardUnits,
        addition_units: r.additionUnits,
        subtraction_units: r.subtractionUnits,
        total_units: r.totalUnits,
        unit_price: r.unitPrice,
        total_cost_amount: r.totalCostAmount,
        calculated_copayment_amount: r.calculatedCopaymentAmount,
        copayment_limit_amount: r.copaymentLimitAmount,
        final_copayment_amount: r.finalCopaymentAmount,
        benefit_billing_amount: r.benefitBillingAmount,
        actual_expense_amount: r.actualExpenseAmount,
        total_member_billed_amount: r.totalMemberBilledAmount,
        status: 'confirmed',
      }));

      const { data: insertedSnapshots, error: snapErr } = await supabase
        .from('service_billing_snapshot')
        .upsert(snapshotPayloads, { onConflict: 'office_id,target_period,member_id' })
        .select();

      if (snapErr) throw snapErr;

      if (insertedSnapshots && insertedSnapshots.length > 0) {
        const snapMap = new Map(insertedSnapshots.map((s: any) => [s.member_id, s.id]));

        const snapshotIds = insertedSnapshots.map((s: any) => s.id);
        await supabase
          .from('service_billing_snapshot_details')
          .delete()
          .in('summary_id', snapshotIds);

        const detailPayloads: any[] = [];
        data.forEach(r => {
          const summaryId = snapMap.get(r.memberId);
          if (summaryId && r.details.length > 0) {
            r.details.forEach(d => {
              detailPayloads.push({
                summary_id: summaryId,
                reward_item_id: d.rewardItemId || null,
                service_code: d.serviceCode,
                item_name: d.itemName,
                item_category: d.itemCategory,
                unit_value: d.unitValue,
                count: d.count,
                total_item_units: d.totalItemUnits,
              });
            });
          }
        });

        if (detailPayloads.length > 0) {
          const { error: detailErr } = await supabase
            .from('service_billing_snapshot_details')
            .insert(detailPayloads);
          if (detailErr) console.warn('Could not insert billing snapshot details:', detailErr);
        }
      }

      await supabase
        .from('monthly_closings')
        .upsert({
          office_id: officeId || null,
          target_period: currentMonth,
          is_financial_confirmed: true,
          financial_confirmed_at: new Date().toISOString(),
        }, { onConflict: 'office_id,target_period' });

      setIsConfirmed(true);
      await fetchBillingData(currentMonth, officeId);
      return true;
    } catch (err) {
      console.error('Error confirming service billing:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // 確定解除処理
  const cancelBilling = async (officeId: string | null) => {
    try {
      setLoading(true);

      let snapUpdate = supabase
        .from('service_billing_snapshot')
        .update({ status: 'draft' })
        .eq('target_period', currentMonth);
      if (officeId) {
        snapUpdate = snapUpdate.eq('office_id', officeId);
      }
      await snapUpdate;

      let closingUpdate = supabase
        .from('monthly_closings')
        .update({
          is_financial_confirmed: false,
          financial_confirmed_at: null,
        })
        .eq('target_period', currentMonth);
      if (officeId) {
        closingUpdate = closingUpdate.eq('office_id', officeId);
      }
      await closingUpdate;

      setIsConfirmed(false);
      await fetchBillingData(currentMonth, officeId);
      return true;
    } catch (err) {
      console.error('Error canceling service billing:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBillingData(currentMonth, selectedOfficeId);
  }, [currentMonth, selectedOfficeId, fetchBillingData]);

  return {
    currentMonth,
    setCurrentMonth,
    loading,
    data,
    summary,
    rewardBreakdown,
    isConfirmed,
    confirmedAt,
    confirmBilling,
    cancelBilling,
    fetchBillingData,
  };
}
