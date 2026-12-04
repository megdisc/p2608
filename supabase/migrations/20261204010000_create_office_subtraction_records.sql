-- 事業所体制減算レコード (office_subtraction_records) の新設
-- 各事業所の支援種別ごとに、対象月における事業所体制減算の適用有無を管理する。
-- ・自動判定3系統（定員超過・サービス提供職員欠如・サービス管理責任者欠如）
-- ・手動確認4項目（身体拘束廃止未実施・虐待防止措置未実施・業務継続計画未策定・情報公表未報告）

CREATE TABLE IF NOT EXISTS public.office_subtraction_records (
    id uuid DEFAULT gen_random_uuid() NOT NULL PRIMARY KEY,
    office_id uuid NOT NULL REFERENCES public.offices(id) ON DELETE CASCADE,
    service_type_id uuid NOT NULL REFERENCES public.service_types(id) ON DELETE RESTRICT,
    target_period text NOT NULL,
    reward_item_id uuid NOT NULL REFERENCES public.reward_items(id) ON DELETE RESTRICT,
    is_applied boolean DEFAULT false NOT NULL,
    judgement_source text DEFAULT 'manual' NOT NULL CHECK (judgement_source IN ('auto', 'manual')),
    target_dates date[],
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT uq_office_subtraction_records_key UNIQUE (office_id, service_type_id, target_period, reward_item_id)
);

COMMENT ON TABLE public.office_subtraction_records IS '事業所体制減算レコード（各事業所×支援種別の対象月における事業所体制減算の適用有無）';
COMMENT ON COLUMN public.office_subtraction_records.id IS '月次減算記録ID';
COMMENT ON COLUMN public.office_subtraction_records.office_id IS '事業所ID（FK -> offices.id）';
COMMENT ON COLUMN public.office_subtraction_records.service_type_id IS '支援種別ID（FK -> service_types.id）';
COMMENT ON COLUMN public.office_subtraction_records.target_period IS '対象年月（YYYY-MM）';
COMMENT ON COLUMN public.office_subtraction_records.reward_item_id IS '減算項目ID（FK -> reward_items.id）';
COMMENT ON COLUMN public.office_subtraction_records.is_applied IS '減算適用フラグ（true: 減算該当 / false: 該当なし）';
COMMENT ON COLUMN public.office_subtraction_records.judgement_source IS '判定元区分（auto: 実績より自動判定 / manual: 手動チェック入力）';
COMMENT ON COLUMN public.office_subtraction_records.target_dates IS '適用対象日配列（定員超過の1日単位超過時のみ日付配列、月全日適用時はNULL）';
COMMENT ON COLUMN public.office_subtraction_records.created_at IS '作成日時';
COMMENT ON COLUMN public.office_subtraction_records.updated_at IS '更新日時';

CREATE INDEX IF NOT EXISTS idx_office_subtraction_records_office_period
  ON public.office_subtraction_records USING btree (office_id, service_type_id, target_period);

ALTER TABLE public.office_subtraction_records ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'office_subtraction_records' AND policyname = 'Allow all access'
  ) THEN
    CREATE POLICY "Allow all access" ON public.office_subtraction_records USING (true) WITH CHECK (true);
  END IF;
END
$$;
