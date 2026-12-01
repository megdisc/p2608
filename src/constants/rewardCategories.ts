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
  '521111', // 送迎加算(片道)
  '521112', // 送迎加算(同一敷地内等)
  '521121', // 欠席時対応加算(I)
  '521122', // 欠席時対応加算(II)
  '521141', // 食事提供体制加算
  '514111', // リハビリテーション加算
  '514121', // 入浴介助加算
  '531121', // 帰宅時支援加算
  '562121', // 個別サポート加算(I)
]);

const MEMBER_SUBTRACTION_CODES = new Set<string>([
  '521194', // 個別支援計画未作成減算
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
