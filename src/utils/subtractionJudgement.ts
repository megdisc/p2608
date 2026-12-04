/**
 * 報酬の減算 自動判定ロジック（就労継続支援B型・令和6年度報酬改定）
 *
 * - 本モジュールは純粋関数のみで構成し、DBアクセス・UIに依存しない。
 * - 減算率は reward_items マスタの calc_rate を正とし、ここでは判定結果としてサービスコードを返す。
 *   （DEFAULT_SUBTRACTION_RATES はマスタ未取得時のフォールバック）
 * - 請求計算への組み込み順序（基本報酬→減算→加算→処遇改善）は別途検討。
 */

/** 減算項目のサービスコード（reward_items.code） */
export const SUBTRACTION_CODES = {
  CAPACITY_EXCESS: '521191',            // 定員超過利用減算
  STAFF_SHORTAGE_1: '521192',           // サービス提供職員欠如減算(減算適用1月目から2月目)
  STAFF_SHORTAGE_2: '521195',           // サービス提供職員欠如減算(減算適用3月目以降)
  MANAGER_SHORTAGE_1: '521193',         // サービス管理責任者欠如減算(減算適用1月目から4月目)
  MANAGER_SHORTAGE_2: '521196',         // サービス管理責任者欠如減算(減算適用5月目以降)
  RESTRAINT: '521197',                  // 身体拘束廃止未実施減算（手動入力）
  ABUSE_PREVENTION: '521198',           // 虐待防止措置未実施減算（手動入力）
  BCP: '521199',                        // 業務継続計画未策定減算（手動入力）
  INFO_DISCLOSURE: '521200',            // 情報公表未報告減算（手動入力）
  SUPPORT_PLAN_1: '521194',             // 個別支援計画未作成減算(減算適用1月目から2月目)
  SUPPORT_PLAN_2: '521190',             // 個別支援計画未作成減算(減算適用3月目以降)
} as const;

/** 減算率(%)：所定単位数から減じる率。マスタ未取得時のフォールバック */
export const DEFAULT_SUBTRACTION_RATES: Record<string, number> = {
  [SUBTRACTION_CODES.CAPACITY_EXCESS]: 30,
  [SUBTRACTION_CODES.STAFF_SHORTAGE_1]: 30,
  [SUBTRACTION_CODES.STAFF_SHORTAGE_2]: 50,
  [SUBTRACTION_CODES.MANAGER_SHORTAGE_1]: 30,
  [SUBTRACTION_CODES.MANAGER_SHORTAGE_2]: 50,
  [SUBTRACTION_CODES.RESTRAINT]: 1,
  [SUBTRACTION_CODES.ABUSE_PREVENTION]: 1,
  [SUBTRACTION_CODES.BCP]: 1,
  [SUBTRACTION_CODES.INFO_DISCLOSURE]: 5,
  [SUBTRACTION_CODES.SUPPORT_PLAN_1]: 30,
  [SUBTRACTION_CODES.SUPPORT_PLAN_2]: 50,
};

/** 手動入力が必要な事業所体制減算（判定根拠をシステムで取得できないもの） */
export const MANUAL_OFFICE_SUBTRACTION_CODES = [
  SUBTRACTION_CODES.RESTRAINT,
  SUBTRACTION_CODES.ABUSE_PREVENTION,
  SUBTRACTION_CODES.BCP,
  SUBTRACTION_CODES.INFO_DISCLOSURE,
] as const;

export type SubtractionJudgement = {
  code: string;
  /** 減算率(%)。DEFAULT_SUBTRACTION_RATES 由来。マスタ値で上書きして使用すること */
  rate: number;
  /** 対象日（YYYY-MM-DD）。月単位で全日適用の場合は scope='month' */
  scope: 'month' | 'dates';
  dates?: string[];
  reason: string;
};

// ---------- 日付ユーティリティ ----------

/** 'YYYY-MM' 形式へ */
const toMonth = (date: string) => date.substring(0, 7);

/** 月の加算（'YYYY-MM' → 'YYYY-MM'） */
export const addMonths = (month: string, n: number): string => {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
};

/** 月差（b - a） */
const monthDiff = (a: string, b: string): number => {
  const [ay, am] = a.split('-').map(Number);
  const [by, bm] = b.split('-').map(Number);
  return (by - ay) * 12 + (bm - am);
};

const judgement = (code: string, scope: 'month' | 'dates', reason: string, dates?: string[]): SubtractionJudgement => ({
  code,
  rate: DEFAULT_SUBTRACTION_RATES[code] ?? 0,
  scope,
  dates,
  reason,
});

// =====================================================================
// 1. 定員超過利用減算（自動判定）
// =====================================================================

/** 事業所×支援種別ごとの利用定員履歴（office_service_type_settings 相当） */
export type ServiceTypeCapacityPeriod = {
  office_id?: string | null;
  service_type_id?: string | null;
  capacity: number;
  valid_from?: string | null; // 'YYYY-MM-DD'
  valid_to?: string | null;   // 'YYYY-MM-DD' | null
  is_deleted?: boolean | null;
};

/** 定員規模区分マスタ（capacity_tiers 相当） */
export type CapacityTierDefinition = {
  id?: string;
  service_type_id?: string | null;
  code: string;
  name: string;
  min_capacity: number;
  max_capacity: number | null;
  valid_from?: string | null;
  valid_to?: string | null;
};

/** デフォルトの定員規模区分（capacity_tiers 未取得時のフォールバック） */
export const DEFAULT_CAPACITY_TIER_DEFINITIONS: CapacityTierDefinition[] = [
  { code: 'CAP_20',      name: '20人以下',         min_capacity: 1,  max_capacity: 20,   valid_from: '2024-04-01', valid_to: null },
  { code: 'CAP_21_40',   name: '21人以上40人以下', min_capacity: 21, max_capacity: 40,   valid_from: '2024-04-01', valid_to: null },
  { code: 'CAP_41_60',   name: '41人以上60人以下', min_capacity: 41, max_capacity: 60,   valid_from: '2024-04-01', valid_to: null },
  { code: 'CAP_61_80',   name: '61人以上80人以下', min_capacity: 61, max_capacity: 80,   valid_from: '2024-04-01', valid_to: null },
  { code: 'CAP_81_PLUS', name: '81人以上',         min_capacity: 81, max_capacity: null, valid_from: '2024-04-01', valid_to: null },
];

/** 定員から5区分インデックス（0=20人以下, 1=21-40, 2=41-60, 3=61-80, 4=81人以上）を返す */
export const getCapacityTierIndex = (capacity: number): number =>
  capacity <= 20 ? 0 : capacity <= 40 ? 1 : capacity <= 60 ? 2 : capacity <= 80 ? 3 : 4;

/** 定員数値から該当する定員規模区分マスタを解決する */
export function resolveCapacityTier(
  capacity: number,
  tiers?: CapacityTierDefinition[],
  targetDate?: string,
  serviceTypeId?: string
): CapacityTierDefinition | null {
  if (!capacity || capacity <= 0) return null;
  const source = tiers && tiers.length > 0 ? tiers : DEFAULT_CAPACITY_TIER_DEFINITIONS;
  const matched = source
    .filter(t => !serviceTypeId || !t.service_type_id || t.service_type_id === serviceTypeId)
    .filter(t => !targetDate || ((!t.valid_from || t.valid_from <= targetDate) && (!t.valid_to || t.valid_to >= targetDate)))
    .filter(t => capacity >= t.min_capacity && (t.max_capacity === null || capacity <= t.max_capacity))
    .sort((a, b) => String(b.valid_from || '').localeCompare(String(a.valid_from || '')))[0];
  if (matched) return matched;
  return DEFAULT_CAPACITY_TIER_DEFINITIONS[getCapacityTierIndex(capacity)] || null;
}

export type ResolvedCapacityTierSummary = {
  /** 代表定員（validFrom 時点で有効な定員、なければ期間内最新。該当なしは 0） */
  capacity: number;
  /** 代表定員に対応する定員規模区分 */
  tier: CapacityTierDefinition | null;
  /** 対象期間中に該当する定員規模区分名（推移順・連続重複除去） */
  tierNames: string[];
  /** 対象期間中に該当する定員数値一覧（推移順・連続重複除去） */
  capacities: number[];
  /** 画面表示用ラベル（例: '20人以下'、期間内で変化時は '20人以下 → 21人以上40人以下'、未登録時は '-'） */
  label: string;
};

/**
 * 体制届出の有効期間（validFrom 〜 validTo）に該当する支援種別定員履歴から、
 * 適用される定員規模区分を自動算出する。
 */
export function resolveCapacityTierForPeriod(params: {
  periods: ServiceTypeCapacityPeriod[];
  tiers?: CapacityTierDefinition[];
  officeId: string;
  serviceTypeId: string;
  validFrom?: string | null;
  validTo?: string | null;
}): ResolvedCapacityTierSummary {
  const { periods, tiers, officeId, serviceTypeId, validFrom, validTo } = params;
  const overlapping = periods
    .filter(p => !p.is_deleted && Number(p.capacity) > 0)
    .filter(p => p.office_id === officeId && p.service_type_id === serviceTypeId)
    .filter(p => {
      if (validTo && p.valid_from && p.valid_from > validTo) return false;
      if (validFrom && p.valid_to && p.valid_to < validFrom) return false;
      return true;
    })
    .sort((a, b) => String(a.valid_from || '').localeCompare(String(b.valid_from || '')));

  if (overlapping.length === 0) {
    return { capacity: 0, tier: null, tierNames: [], capacities: [], label: '-' };
  }

  const capacities: number[] = [];
  const tierNames: string[] = [];
  overlapping.forEach(p => {
    const cap = Number(p.capacity) || 0;
    if (cap <= 0) return;
    if (capacities[capacities.length - 1] !== cap) {
      capacities.push(cap);
    }
    const refDate = p.valid_from || validFrom || undefined;
    const tier = resolveCapacityTier(cap, tiers, refDate, serviceTypeId);
    const tierName = tier?.name || '';
    if (tierName && tierNames[tierNames.length - 1] !== tierName) {
      tierNames.push(tierName);
    }
  });

  // 代表定員は validFrom 時点で有効な履歴を優先（なければ期間内最新）
  const atStartCap = validFrom
    ? resolveCapacityForDate(overlapping, validFrom, officeId, serviceTypeId)
    : 0;
  const capacity = atStartCap || capacities[capacities.length - 1] || 0;
  const tier = resolveCapacityTier(capacity, tiers, validFrom || undefined, serviceTypeId);
  const label = tierNames.length > 0 ? tierNames.join(' → ') : (tier?.name || '-');

  return { capacity, tier, tierNames, capacities, label };
}

/** 指定日（YYYY-MM-DD）時点で有効な支援種別定員を履歴から解決する（該当なしは 0） */
export function resolveCapacityForDate(
  periods: ServiceTypeCapacityPeriod[],
  targetDate: string,
  officeId?: string,
  serviceTypeId?: string
): number {
  const matched = periods
    .filter(p => !p.is_deleted && Number(p.capacity) > 0)
    .filter(p => !officeId || p.office_id === officeId)
    .filter(p => !serviceTypeId || p.service_type_id === serviceTypeId)
    .filter(p => (!p.valid_from || p.valid_from <= targetDate) && (!p.valid_to || p.valid_to >= targetDate))
    .sort((a, b) => String(a.valid_from || '').localeCompare(String(b.valid_from || '')));
  if (matched.length === 0) return 0;
  return Number(matched[matched.length - 1].capacity) || 0;
}

/** 指定月（YYYY-MM）時点で有効な最新の支援種別定員を履歴から解決する（該当なしは 0） */
export function resolveCapacityForMonth(
  periods: ServiceTypeCapacityPeriod[],
  targetMonth: string,
  officeId?: string,
  serviceTypeId?: string
): number {
  const monthStart = `${targetMonth}-01`;
  const nextMonthStart = `${addMonths(targetMonth, 1)}-01`;
  const matched = periods
    .filter(p => !p.is_deleted && Number(p.capacity) > 0)
    .filter(p => !officeId || p.office_id === officeId)
    .filter(p => !serviceTypeId || p.service_type_id === serviceTypeId)
    .filter(p => (!p.valid_from || p.valid_from < nextMonthStart) && (!p.valid_to || p.valid_to >= monthStart))
    .sort((a, b) => String(a.valid_from || '').localeCompare(String(b.valid_from || '')));
  if (matched.length === 0) return 0;
  return Number(matched[matched.length - 1].capacity) || 0;
}

export type CapacityExcessInput = {
  /** 利用定員（日別履歴未指定時のデフォルト） */
  capacity: number;
  /** 対象月の日別利用者数（YYYY-MM-DD → 人数） */
  dailyCounts: Record<string, number>;
  /** 日別の利用定員（月途中で支援種別の定員が変更された場合に使用） */
  capacityByDate?: Record<string, number>;
  /** 直近3か月（対象月を含む）の延べ利用者数 */
  last3MonthsTotalUsers?: number;
  /** 直近3か月（対象月を含む）の開所日数 */
  last3MonthsOpenDays?: number;
  /** 直近3か月（対象月を含む）の受入上限延べ人数（期間中に定員変更がある場合に直接指定） */
  last3MonthsCapacityLimit?: number;
};

/** 1日あたりの受入上限人数（これを超えると当該日が減算） */
export const dailyCapacityLimit = (capacity: number): number =>
  capacity <= 50
    ? Math.floor(capacity * 1.5)
    : Math.floor(capacity + (capacity - 50) * 0.25 + 25);

/** 直近3か月平均の受入上限（延べ人数）。超えると当該月の全利用者が減算 */
export const threeMonthCapacityLimit = (capacity: number, openDays: number): number =>
  capacity <= 11 ? (capacity + 3) * openDays : Math.floor(capacity * 1.25 * openDays);

export function judgeCapacityExcess(input: CapacityExcessInput): SubtractionJudgement | null {
  const {
    capacity,
    dailyCounts,
    capacityByDate,
    last3MonthsTotalUsers,
    last3MonthsOpenDays,
    last3MonthsCapacityLimit,
  } = input;

  // 直近3か月の平均で超過 → 当該月の全利用者・全日が減算
  if (last3MonthsTotalUsers !== undefined) {
    const limit3m =
      last3MonthsCapacityLimit !== undefined && last3MonthsCapacityLimit > 0
        ? last3MonthsCapacityLimit
        : last3MonthsOpenDays && last3MonthsOpenDays > 0 && capacity > 0
          ? threeMonthCapacityLimit(capacity, last3MonthsOpenDays)
          : 0;
    if (limit3m > 0 && last3MonthsTotalUsers > limit3m) {
      return judgement(SUBTRACTION_CODES.CAPACITY_EXCESS, 'month', '直近3か月の延べ利用者数が受入上限を超過');
    }
  }

  // 1日単位の超過 → 当該日の全利用者が減算（月途中の定員変更時は日別定員で判定）
  const excessDates: string[] = [];
  const excessLimits = new Set<number>();
  Object.entries(dailyCounts).forEach(([date, count]) => {
    const dayCap = capacityByDate?.[date] ?? capacity;
    if (!dayCap || dayCap <= 0) return;
    const limit = dailyCapacityLimit(dayCap);
    if (count > limit) {
      excessDates.push(date);
      excessLimits.add(limit);
    }
  });
  excessDates.sort();

  if (excessDates.length > 0) {
    const limitLabel =
      excessLimits.size === 1 ? `${Array.from(excessLimits)[0]}人` : '日別上限';
    return judgement(SUBTRACTION_CODES.CAPACITY_EXCESS, 'dates', `1日の利用者数が上限(${limitLabel})を超過`, excessDates);
  }
  return null;
}

/**
 * 支援種別ごとの定員履歴と日別利用者数（対象月＋前2か月分）から定員超過を判定する
 */
export function judgeServiceTypeCapacityExcess(params: {
  periods: ServiceTypeCapacityPeriod[];
  targetMonth: string; // 'YYYY-MM'
  officeId?: string;
  serviceTypeId?: string;
  /** 日別利用者数（YYYY-MM-DD → 人数）。対象月および前2か月分を含めること */
  allDailyCounts: Record<string, number>;
  /** 履歴未登録時のフォールバック定員（0 の場合は判定しない） */
  fallbackCapacity?: number;
}): SubtractionJudgement | null {
  const { periods, targetMonth, officeId, serviceTypeId, allDailyCounts, fallbackCapacity = 0 } = params;
  const monthCapacity = resolveCapacityForMonth(periods, targetMonth, officeId, serviceTypeId) || fallbackCapacity;

  const targetMonths3 = new Set([
    addMonths(targetMonth, -2),
    addMonths(targetMonth, -1),
    targetMonth,
  ]);

  const dailyCounts: Record<string, number> = {};
  const capacityByDate: Record<string, number> = {};
  let last3MonthsTotalUsers = 0;
  let last3MonthsOpenDays = 0;
  let raw3mLimitSum = 0;
  const distinct3mCapacities = new Set<number>();

  Object.entries(allDailyCounts).forEach(([date, count]) => {
    if (!date || count <= 0) return;
    const month = toMonth(date);
    const dayCap = resolveCapacityForDate(periods, date, officeId, serviceTypeId) || monthCapacity;

    if (month === targetMonth) {
      dailyCounts[date] = count;
      if (dayCap > 0) capacityByDate[date] = dayCap;
    }

    if (targetMonths3.has(month)) {
      last3MonthsTotalUsers += count;
      last3MonthsOpenDays += 1;
      if (dayCap > 0) {
        distinct3mCapacities.add(dayCap);
        raw3mLimitSum += dayCap <= 11 ? dayCap + 3 : dayCap * 1.25;
      }
    }
  });

  if (monthCapacity <= 0 && Object.keys(capacityByDate).length === 0) {
    return null;
  }

  let last3MonthsCapacityLimit: number | undefined;
  if (last3MonthsOpenDays > 0 && distinct3mCapacities.size > 0) {
    if (distinct3mCapacities.size === 1) {
      const singleCap = Array.from(distinct3mCapacities)[0];
      last3MonthsCapacityLimit = threeMonthCapacityLimit(singleCap, last3MonthsOpenDays);
    } else {
      last3MonthsCapacityLimit = Math.floor(raw3mLimitSum);
    }
  }

  return judgeCapacityExcess({
    capacity: monthCapacity,
    dailyCounts,
    capacityByDate,
    last3MonthsTotalUsers: last3MonthsOpenDays > 0 ? last3MonthsTotalUsers : undefined,
    last3MonthsOpenDays: last3MonthsOpenDays > 0 ? last3MonthsOpenDays : undefined,
    last3MonthsCapacityLimit,
  });
}

// =====================================================================
// 2. サービス提供職員欠如減算（自動判定）
//    ・1割を超えて欠如：翌月から解消月まで減算
//    ・1割以内で欠如：翌々月から解消月まで減算（翌月末までに解消した場合を除く）
//    ・減算適用1月目〜2月目 30%、3月目以降 50%
// =====================================================================

export type StaffingMonth = {
  month: string;        // 'YYYY-MM'
  requiredFte: number;  // 人員基準上必要な常勤換算数
  actualFte: number;    // 実配置の常勤換算数
};

const shortageRatio = (m: StaffingMonth): number =>
  m.requiredFte > 0 ? Math.max(0, (m.requiredFte - m.actualFte) / m.requiredFte) : 0;

/** 減算が適用される月の集合を算出 */
export function computeStaffShortageMonths(history: StaffingMonth[]): Set<string> {
  const byMonth = new Map(history.map(h => [h.month, h]));
  const applied = new Set<string>();
  const sorted = [...history].sort((a, b) => a.month.localeCompare(b.month));

  sorted.forEach(h => {
    const ratio = shortageRatio(h);
    if (ratio <= 0) return;
    // 減算開始月
    let start: string | null = null;
    if (ratio > 0.1) {
      start = addMonths(h.month, 1);
    } else {
      const next = byMonth.get(addMonths(h.month, 1));
      // 翌月末までに解消していれば減算なし（翌月データが無い場合は継続とみなす）
      if (!next || shortageRatio(next) > 0) start = addMonths(h.month, 2);
    }
    if (!start) return;
    // 前月に欠如がある限り当月を減算（＝欠如が解消された月まで減算）
    let cur = start;
    for (let i = 0; i < 120; i++) {
      const prev = byMonth.get(addMonths(cur, -1));
      if (!prev || shortageRatio(prev) <= 0) break;
      applied.add(cur);
      cur = addMonths(cur, 1);
    }
  });
  return applied;
}

/** 連続適用月数（対象月を含む） */
const consecutiveCount = (months: Set<string>, target: string): number => {
  let n = 0;
  let cur = target;
  while (months.has(cur)) {
    n++;
    cur = addMonths(cur, -1);
  }
  return n;
};

export function judgeStaffShortage(history: StaffingMonth[], targetMonth: string): SubtractionJudgement | null {
  const months = computeStaffShortageMonths(history);
  if (!months.has(targetMonth)) return null;
  const n = consecutiveCount(months, targetMonth);
  return n >= 3
    ? judgement(SUBTRACTION_CODES.STAFF_SHORTAGE_2, 'month', `職員欠如による減算適用${n}月目`)
    : judgement(SUBTRACTION_CODES.STAFF_SHORTAGE_1, 'month', `職員欠如による減算適用${n}月目`);
}

// =====================================================================
// 3. サービス管理責任者欠如減算（自動判定）
//    ・欠如した月の翌々月から解消月まで減算（翌月末までに解消した場合を除く）
//    ・減算適用1月目〜4月目 30%、5月目以降 50%
// =====================================================================

export type ManagerMonth = {
  month: string;          // 'YYYY-MM'
  hasManager: boolean;    // 基準を満たすサービス管理責任者を配置しているか
};

export function computeManagerShortageMonths(history: ManagerMonth[]): Set<string> {
  const byMonth = new Map(history.map(h => [h.month, h]));
  const applied = new Set<string>();
  [...history]
    .sort((a, b) => a.month.localeCompare(b.month))
    .forEach(h => {
      if (h.hasManager) return;
      const next = byMonth.get(addMonths(h.month, 1));
      if (next && next.hasManager) return; // 翌月末までに解消
      // 翌々月から、欠如が継続する限り減算
      let cur = addMonths(h.month, 2);
      for (let i = 0; i < 120; i++) {
        const prev = byMonth.get(addMonths(cur, -1));
        if (!prev || prev.hasManager) break;
        applied.add(cur);
        cur = addMonths(cur, 1);
      }
    });
  return applied;
}

export function judgeManagerShortage(history: ManagerMonth[], targetMonth: string): SubtractionJudgement | null {
  const months = computeManagerShortageMonths(history);
  if (!months.has(targetMonth)) return null;
  const n = consecutiveCount(months, targetMonth);
  return n >= 5
    ? judgement(SUBTRACTION_CODES.MANAGER_SHORTAGE_2, 'month', `サービス管理責任者欠如による減算適用${n}月目`)
    : judgement(SUBTRACTION_CODES.MANAGER_SHORTAGE_1, 'month', `サービス管理責任者欠如による減算適用${n}月目`);
}

// =====================================================================
// 4. 手動入力の事業所体制減算（身体拘束・虐待防止・BCP・情報公表）
//    手動入力画面（後日構築）で登録した該当期間から、対象月の適用有無を判定
// =====================================================================

export type ManualSubtractionEntry = {
  code: string;            // MANUAL_OFFICE_SUBTRACTION_CODES のいずれか
  valid_from: string;      // 'YYYY-MM-DD'
  valid_to: string | null; // NULL: 継続中
};

export function judgeManualSubtractions(entries: ManualSubtractionEntry[], targetMonth: string): SubtractionJudgement[] {
  const monthStart = `${targetMonth}-01`;
  const monthEnd = `${addMonths(targetMonth, 1)}-01`;
  const manualCodes = new Set<string>(MANUAL_OFFICE_SUBTRACTION_CODES);
  const seen = new Set<string>();
  return entries
    .filter(e => manualCodes.has(e.code))
    .filter(e => e.valid_from < monthEnd && (!e.valid_to || e.valid_to >= monthStart))
    .filter(e => (seen.has(e.code) ? false : (seen.add(e.code), true)))
    .map(e => judgement(e.code, 'month', '手動入力による該当'));
}

/** 事業所体制減算の一括判定 */
export function judgeOfficeSubtractions(params: {
  targetMonth: string;
  capacity?: CapacityExcessInput;
  staffing?: StaffingMonth[];
  manager?: ManagerMonth[];
  manualEntries?: ManualSubtractionEntry[];
}): SubtractionJudgement[] {
  const results: SubtractionJudgement[] = [];
  const cap = params.capacity ? judgeCapacityExcess(params.capacity) : null;
  if (cap) results.push(cap);
  const staff = params.staffing ? judgeStaffShortage(params.staffing, params.targetMonth) : null;
  if (staff) results.push(staff);
  const mgr = params.manager ? judgeManagerShortage(params.manager, params.targetMonth) : null;
  if (mgr) results.push(mgr);
  if (params.manualEntries) results.push(...judgeManualSubtractions(params.manualEntries, params.targetMonth));
  return results;
}

// =====================================================================
// 5. 個別支援計画未作成減算（利用者個別・自動判定）
//    ・個別支援計画が作成されていない期間の利用日が対象
//    ・減算が適用される月から2月目まで 30%、3月目以降 50%
//    ・未作成期間の起点：直前の計画の終了日翌日（計画が一度も無い場合はサービス利用開始日）
// =====================================================================

export type SupportPlanPeriod = {
  valid_from: string;       // 'YYYY-MM-DD'
  valid_to: string | null;  // NULL: 継続中
};

export type SupportPlanDayJudgement = {
  date: string;
  code: typeof SUBTRACTION_CODES.SUPPORT_PLAN_1 | typeof SUBTRACTION_CODES.SUPPORT_PLAN_2;
  rate: number;
  /** 減算適用何月目か（1始まり） */
  monthIndex: number;
};

const nextDay = (date: string): string => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().substring(0, 10);
};

/**
 * @param plans 有効（交付済み・未削除）な個別支援計画の期間
 * @param presentDates 判定対象の利用日（YYYY-MM-DD）
 * @param serviceStartDate サービス利用開始日（契約日等）。未指定時は presentDates の最初の日
 */
export function judgeSupportPlanSubtraction(
  plans: SupportPlanPeriod[],
  presentDates: string[],
  serviceStartDate?: string
): SupportPlanDayJudgement[] {
  const dates = [...presentDates].filter(Boolean).sort();
  if (dates.length === 0) return [];
  const startDate = serviceStartDate || dates[0];

  return dates.flatMap(date => {
    const covered = plans.some(p => p.valid_from <= date && (!p.valid_to || p.valid_to >= date));
    if (covered) return [];

    // 未作成期間の起点
    const prior = plans
      .filter(p => p.valid_to && p.valid_to < date)
      .sort((a, b) => String(b.valid_to).localeCompare(String(a.valid_to)))[0];
    const gapStart = prior ? nextDay(prior.valid_to as string) : startDate;

    const monthIndex = monthDiff(toMonth(gapStart), toMonth(date)) + 1;
    const code = monthIndex >= 3 ? SUBTRACTION_CODES.SUPPORT_PLAN_2 : SUBTRACTION_CODES.SUPPORT_PLAN_1;
    return [{ date, code, rate: DEFAULT_SUBTRACTION_RATES[code], monthIndex }];
  });
}
