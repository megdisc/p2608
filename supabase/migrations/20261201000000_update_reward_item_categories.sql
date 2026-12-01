-- 加算・減算項目マスタ (reward_items) の item_category を4分類へ細分化
-- office_addition: 事業所体制加算
-- office_subtraction: 事業所体制減算
-- member_addition: 利用者個別加算
-- member_subtraction: 利用者個別減算

COMMENT ON COLUMN public.reward_items.item_category IS '項目区分（office_addition: 事業所体制加算 / office_subtraction: 事業所体制減算 / member_addition: 利用者個別加算 / member_subtraction: 利用者個別減算）';

-- 利用者個別加算
UPDATE public.reward_items
SET item_category = 'member_addition',
    updated_at = timezone('utc'::text, now())
WHERE code IN (
  '521111', -- 送迎加算(片道)
  '521112', -- 送迎加算(同一敷地内等)
  '521121', -- 欠席時対応加算(I)
  '521122', -- 欠席時対応加算(II)
  '521141', -- 食事提供体制加算
  '514111', -- リハビリテーション加算
  '514121', -- 入浴介助加算
  '531121', -- 帰宅時支援加算
  '562121'  -- 個別サポート加算(I)
)
AND item_category IN ('addition', 'reward_addition');

-- 事業所体制加算（その他の加算）
UPDATE public.reward_items
SET item_category = 'office_addition',
    updated_at = timezone('utc'::text, now())
WHERE item_category IN ('addition', 'reward_addition');

-- 利用者個別減算
UPDATE public.reward_items
SET item_category = 'member_subtraction',
    updated_at = timezone('utc'::text, now())
WHERE code IN (
  '521194' -- 個別支援計画未作成減算
)
AND item_category IN ('subtraction', 'reward_subtraction');

-- 事業所体制減算（その他の減算）
UPDATE public.reward_items
SET item_category = 'office_subtraction',
    updated_at = timezone('utc'::text, now())
WHERE item_category IN ('subtraction', 'reward_subtraction');
