export type RewardItemCategory =
  | 'office_addition'
  | 'office_subtraction'
  | 'member_addition'
  | 'member_subtraction';

export const REWARD_ITEM_CATEGORY_LABELS: Record<RewardItemCategory, string> = {
  office_addition: '事業所体制加算',
  office_subtraction: '事業所体制減算',
  member_addition: '利用者個別加算',
  member_subtraction: '利用者個別減算',
};

const VALID_CATEGORIES = new Set<string>([
  'office_addition',
  'office_subtraction',
  'member_addition',
  'member_subtraction',
]);

// 旧区分値 ('addition' / 'subtraction') からのフォールバック判定用マッピング
const MEMBER_ADDITION_CODES = new Set<string>([
  '521111', // 送迎加算(I)
  '521112', // 送迎加算(II)
  '521113', // 送迎加算(I)(同一敷地内等)
  '521114', // 送迎加算(II)(同一敷地内等)
  '521121', // 欠席時対応加算
  '521141', // 食事提供体制加算
  '514111', // リハビリテーション加算
  '514121', // 入浴介助加算
  '531121', // 帰宅時支援加算
  '562121', // 個別サポート加算(I)
]);

const MEMBER_SUBTRACTION_CODES = new Set<string>([
  '521194', // 個別支援計画未作成減算(1〜2月目)
  '521190', // 個別支援計画未作成減算(3月目以降)
]);

const MEMBER_ADDITION_NAME_KEYWORDS = [
  '送迎',
  '欠席時対応',
  '食事提供',
  'リハビリテーション',
  '入浴介助',
  '帰宅時支援',
  '個別サポート',
  '訪問支援',
  '初期加算',
  '上限額管理',
  '在宅時',
  '医療連携',
];

const MEMBER_SUBTRACTION_NAME_KEYWORDS = [
  '個別支援計画',
  '同一敷地内',
];

/**
 * DBの item_category 値を4分類（事業所体制加算 / 事業所体制減算 / 利用者個別加算 / 利用者個別減算）へ正規化する。
 * DBがすでに4分類値の場合はそのまま返し、旧区分値（addition / subtraction 等）の場合はコード・名称から適切に判定する。
 */
export function resolveRewardItemCategory(
  rawCategory?: string | null,
  code?: string | null,
  name?: string | null
): RewardItemCategory {
  if (rawCategory && VALID_CATEGORIES.has(rawCategory)) {
    return rawCategory as RewardItemCategory;
  }

  const trimmedCode = (code || '').trim();
  const trimmedName = (name || '').trim();
  const isSubtraction =
    (rawCategory || '').includes('subtraction') ||
    trimmedName.endsWith('減算') ||
    trimmedName.includes('減算(');

  if (isSubtraction) {
    if (
      MEMBER_SUBTRACTION_CODES.has(trimmedCode) ||
      MEMBER_SUBTRACTION_NAME_KEYWORDS.some(kw => trimmedName.includes(kw))
    ) {
      return 'member_subtraction';
    }
    return 'office_subtraction';
  }

  if (
    MEMBER_ADDITION_CODES.has(trimmedCode) ||
    MEMBER_ADDITION_NAME_KEYWORDS.some(kw => trimmedName.includes(kw))
  ) {
    return 'member_addition';
  }

  return 'office_addition';
}

export function getRewardItemCategoryLabel(category: RewardItemCategory): string {
  return REWARD_ITEM_CATEGORY_LABELS[category] || REWARD_ITEM_CATEGORY_LABELS.office_addition;
}

export function isRewardSubtractionCategory(category?: string | null): boolean {
  return category === 'office_subtraction' ||
    category === 'member_subtraction' ||
    category === 'subtraction' ||
    category === 'reward_subtraction';
}

export type RewardOccurrenceType = 'daily' | 'per_time' | 'one_way' | 'monthly';

export const REWARD_OCCURRENCE_TYPE_LABELS: Record<RewardOccurrenceType, string> = {
  daily: '1日につき',
  per_time: '1回につき',
  one_way: '片道につき',
  monthly: '1月につき',
};

const ONE_WAY_OCCURRENCE_CODES = new Set<string>([
  '521111', // 送迎加算(I)
  '521112', // 送迎加算(II)
  '521113', // 送迎加算(I)(同一敷地内等)
  '521114', // 送迎加算(II)(同一敷地内等)
]);

const PER_TIME_OCCURRENCE_CODES = new Set<string>([
  '521121', // 欠席時対応加算
  '531121', // 帰宅時支援加算
]);

const MONTHLY_OCCURRENCE_CODES = new Set<string>([
  '521181', // 福祉・介護職員等処遇改善加算(I)
  '521182', // 福祉・介護職員等処遇改善加算(II)
  '521183', // 福祉・介護職員等処遇改善加算(III)
  '521184', // 福祉・介護職員等処遇改善加算(IV)
]);

const DAILY_SUBTRACTION_CODES = new Set<string>([
  '521191', // 定員超過減算
  '521192', // 人員基準欠如減算
  '521193', // サービス管理責任者欠如減算
  '521194', // 個別支援計画未作成減算
  '522191', // 定員超過減算(A型)
  '522192', // 人員基準欠如減算(A型)
]);

/**
 * DBの occurrence_type 値を公的算定単位（1日につき / 1回につき / 片道につき / 1月につき）へ正規化する。
 * DBがすでに新値 (per_time / one_way) の場合はそのまま返し、旧値 (daily / monthly) の場合はコード・名称に基づき公的算定単位へ補正する。
 */
export function resolveRewardOccurrenceType(
  rawOccurrence?: string | null,
  code?: string | null,
  name?: string | null,
  rawCategory?: string | null
): RewardOccurrenceType {
  if (rawOccurrence === 'per_time' || rawOccurrence === 'one_way') {
    return rawOccurrence;
  }

  const trimmedCode = (code || '').trim();
  const trimmedName = (name || '').trim();

  if (ONE_WAY_OCCURRENCE_CODES.has(trimmedCode) || trimmedName.includes('送迎加算')) {
    return 'one_way';
  }

  if (
    PER_TIME_OCCURRENCE_CODES.has(trimmedCode) ||
    trimmedName.includes('欠席時対応') ||
    trimmedName.includes('帰宅時支援') ||
    trimmedName.includes('訪問支援特別')
  ) {
    return 'per_time';
  }

  if (
    DAILY_SUBTRACTION_CODES.has(trimmedCode) ||
    isRewardSubtractionCategory(rawCategory) ||
    trimmedName.endsWith('減算') ||
    trimmedName.includes('減算(')
  ) {
    return 'daily';
  }

  if (
    MONTHLY_OCCURRENCE_CODES.has(trimmedCode) ||
    trimmedName.includes('処遇改善') ||
    trimmedName.includes('上限額管理') ||
    rawOccurrence === 'monthly'
  ) {
    return 'monthly';
  }

  return 'daily';
}

export function getRewardOccurrenceTypeLabel(occurrenceType: RewardOccurrenceType): string {
  return REWARD_OCCURRENCE_TYPE_LABELS[occurrenceType] || REWARD_OCCURRENCE_TYPE_LABELS.daily;
}
