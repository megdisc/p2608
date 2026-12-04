-- 施設画面の「支援種別」タブと「体制届出」タブを「サービス体制」タブへ統合するマイグレーション
-- 1. 指定事業所番号 (office_number) を offices へ移管
-- 2. 利用定員 (capacity) を office_reward_setting_summaries（事業所サービス体制割当概要）へ統合
-- 3. 旧 office_service_type_setting_summaries / details / ビュー office_service_type_settings を廃止

-- 1. offices へ指定事業所番号カラムを追加
ALTER TABLE public.offices
  ADD COLUMN IF NOT EXISTS office_number text;

COMMENT ON COLUMN public.offices.office_number IS '指定事業所番号（都道府県等から付与された10桁コード。国保連請求・代理受領通知書用）';

-- 旧 office_service_type_setting_details から指定事業所番号をバックフィル
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'office_service_type_setting_details'
  ) AND EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'office_service_type_setting_summaries'
  ) THEN
    UPDATE public.offices o
    SET office_number = src.office_number
    FROM (
      SELECT DISTINCT ON (s.office_id)
        s.office_id,
        d.office_number
      FROM public.office_service_type_setting_details d
      JOIN public.office_service_type_setting_summaries s ON s.id = d.summary_id
      WHERE d.deleted_at IS NULL
        AND d.office_number IS NOT NULL
        AND btrim(d.office_number) <> ''
      ORDER BY s.office_id, s.valid_from DESC, d.updated_at DESC
    ) src
    WHERE o.id = src.office_id
      AND (o.office_number IS NULL OR btrim(o.office_number) = '');
  END IF;
END $$;

-- 2. office_reward_setting_summaries（事業所サービス体制割当概要）へ利用定員カラムを追加
ALTER TABLE public.office_reward_setting_summaries
  ADD COLUMN IF NOT EXISTS capacity integer NOT NULL DEFAULT 20;

COMMENT ON TABLE public.office_reward_setting_summaries IS '事業所サービス体制割当概要（事業所×支援種別ごとの有効期間・利用定員・体制届出履歴）';
COMMENT ON TABLE public.office_reward_setting_details IS '事業所サービス体制割当詳細（事業所サービス体制割当概要に紐づく届出済みの加算項目一覧）';
COMMENT ON COLUMN public.office_reward_setting_summaries.capacity IS '利用定員（人。定員規模区分および定員超過利用減算の判定母数）';

CREATE INDEX IF NOT EXISTS idx_office_reward_summaries_office_st_valid
  ON public.office_reward_setting_summaries (office_id, service_type_id, valid_from DESC);

-- 旧 office_service_type_setting_details から利用定員をバックフィル
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'office_service_type_setting_details'
  ) AND EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'office_service_type_setting_summaries'
  ) THEN
    UPDATE public.office_reward_setting_summaries r
    SET capacity = COALESCE((
      SELECT d.capacity
      FROM public.office_service_type_setting_details d
      JOIN public.office_service_type_setting_summaries s ON s.id = d.summary_id
      WHERE d.deleted_at IS NULL
        AND d.capacity > 0
        AND s.office_id = r.office_id
        AND d.service_type_id = r.service_type_id
        AND s.valid_from <= r.valid_from
        AND (s.valid_to IS NULL OR s.valid_to >= r.valid_from)
      ORDER BY s.valid_from DESC
      LIMIT 1
    ), (
      SELECT d.capacity
      FROM public.office_service_type_setting_details d
      JOIN public.office_service_type_setting_summaries s ON s.id = d.summary_id
      WHERE d.deleted_at IS NULL
        AND d.capacity > 0
        AND s.office_id = r.office_id
        AND d.service_type_id = r.service_type_id
      ORDER BY s.valid_from DESC
      LIMIT 1
    ), r.capacity);
  END IF;
END $$;

-- 3. ビュー office_reward_settings に capacity を追加（CREATE OR REPLACE VIEW の既存列順を維持するため末尾へ追加）
CREATE OR REPLACE VIEW public.office_reward_settings AS
SELECT
  d.id,
  s.id AS summary_id,
  s.office_id,
  s.service_type_id,
  d.reward_item_id,
  s.valid_from,
  s.valid_to,
  NULL::text AS remarks,
  d.created_at,
  d.updated_at,
  s.capacity
FROM public.office_reward_setting_summaries s
JOIN public.office_reward_setting_details d ON s.id = d.summary_id;

-- 4. 旧 事業所支援種別割当テーブル・ビュー・トリガー関数の廃止
DROP VIEW IF EXISTS public.office_service_type_settings;
DROP FUNCTION IF EXISTS public.handle_office_service_type_settings_insert() CASCADE;
DROP FUNCTION IF EXISTS public.handle_office_service_type_settings_update() CASCADE;
DROP FUNCTION IF EXISTS public.handle_office_service_type_settings_delete() CASCADE;
DROP TABLE IF EXISTS public.office_service_type_setting_details;
DROP TABLE IF EXISTS public.office_service_type_setting_summaries;
