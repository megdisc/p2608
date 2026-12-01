-- 1. 欠席時対応加算の適正化（公定規則準拠：就労継続支援B型は区分なし「欠席時対応加算」の1種類のみ）
UPDATE public.reward_items
SET name = '欠席時対応加算',
    item_category = 'member_addition',
    occurrence_type = 'per_time',
    unit_value = 94.00,
    calc_rate = 0.00,
    monthly_limit_count = 4,
    updated_at = timezone('utc'::text, now())
WHERE code = '521121';

DELETE FROM public.reward_items
WHERE code = '521122';

-- 2. 個別支援計画テーブル (member_support_plans) の新設
CREATE TABLE IF NOT EXISTS public.member_support_plans (
    id uuid DEFAULT gen_random_uuid() NOT NULL PRIMARY KEY,
    member_id uuid NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
    valid_from date NOT NULL,
    valid_to date,
    is_delivered boolean DEFAULT true NOT NULL,
    remarks text,
    deleted_at timestamp with time zone,
    is_deleted boolean GENERATED ALWAYS AS ((deleted_at IS NOT NULL)) STORED,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

COMMENT ON TABLE public.member_support_plans IS '利用者個別支援計画（適用期間履歴管理・個別支援計画未作成減算の自動判定用）';
COMMENT ON COLUMN public.member_support_plans.id IS '計画履歴ID';
COMMENT ON COLUMN public.member_support_plans.member_id IS '利用者ID（FK -> members.id）';
COMMENT ON COLUMN public.member_support_plans.valid_from IS '適用開始日（計画期間開始年月日）';
COMMENT ON COLUMN public.member_support_plans.valid_to IS '適用終了日（計画期間終了年月日。NULL: 継続中）';
COMMENT ON COLUMN public.member_support_plans.is_delivered IS '同意・交付済フラグ（true: 作成・同意・交付完了 / false: 未交付・下書き）';
COMMENT ON COLUMN public.member_support_plans.remarks IS '備考';
COMMENT ON COLUMN public.member_support_plans.deleted_at IS '論理削除日時';
COMMENT ON COLUMN public.member_support_plans.is_deleted IS '論理削除フラグ';

CREATE INDEX IF NOT EXISTS idx_member_support_plans_member_id
  ON public.member_support_plans USING btree (member_id, valid_from);

ALTER TABLE public.member_support_plans ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'member_support_plans' AND policyname = 'Allow all access'
  ) THEN
    CREATE POLICY "Allow all access" ON public.member_support_plans USING (true) WITH CHECK (true);
  END IF;
END
$$;
