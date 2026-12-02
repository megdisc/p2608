-- 支援種別毎に定員・指定事業所番号の履歴を独立管理できるようにスキーマを拡張
-- office_service_type_setting_summaries に service_type_id を追加し、
-- 「事業所 × 支援種別 × 有効期間」単位で定員履歴を管理可能にする。

-- 1. office_service_type_setting_summaries に service_type_id カラムを追加
ALTER TABLE public.office_service_type_setting_summaries
  ADD COLUMN IF NOT EXISTS service_type_id uuid REFERENCES public.service_types(id) ON DELETE RESTRICT;

COMMENT ON COLUMN public.office_service_type_setting_summaries.service_type_id IS '支援種別ID（FK -> service_types.id。支援種別毎の定員・指定番号履歴管理用）';

-- 2. 既存データのバックフィル
-- 1つの summary に複数支援種別の detail が紐づいていた場合は支援種別ごとに summary を分離し、
-- 全 summary の service_type_id を埋める。
DO $$
DECLARE
  rec RECORD;
  v_new_summary_id uuid;
  v_first_detail_id uuid;
BEGIN
  FOR rec IN
    SELECT s.id AS summary_id, s.office_id, s.valid_from, s.valid_to
    FROM public.office_service_type_setting_summaries s
    WHERE s.service_type_id IS NULL
  LOOP
    SELECT d.id INTO v_first_detail_id
    FROM public.office_service_type_setting_details d
    WHERE d.summary_id = rec.summary_id
    ORDER BY d.created_at ASC, d.id ASC
    LIMIT 1;

    IF v_first_detail_id IS NOT NULL THEN
      -- 最初の detail の service_type_id を既存 summary に設定
      UPDATE public.office_service_type_setting_summaries s
      SET service_type_id = (
        SELECT d.service_type_id FROM public.office_service_type_setting_details d WHERE d.id = v_first_detail_id
      )
      WHERE s.id = rec.summary_id;

      -- 同一 summary に紐づく2件目以降の detail は独立した summary を新設して付け替え
      FOR v_new_summary_id IN
        SELECT d.id
        FROM public.office_service_type_setting_details d
        WHERE d.summary_id = rec.summary_id AND d.id <> v_first_detail_id
      LOOP
        DECLARE
          v_split_summary_id uuid := gen_random_uuid();
          v_st_id uuid;
        BEGIN
          SELECT service_type_id INTO v_st_id
          FROM public.office_service_type_setting_details
          WHERE id = v_new_summary_id;

          INSERT INTO public.office_service_type_setting_summaries (id, office_id, service_type_id, valid_from, valid_to)
          VALUES (v_split_summary_id, rec.office_id, v_st_id, rec.valid_from, rec.valid_to);

          UPDATE public.office_service_type_setting_details
          SET summary_id = v_split_summary_id,
              updated_at = timezone('utc'::text, now())
          WHERE id = v_new_summary_id;
        END;
      END LOOP;
    END IF;
  END LOOP;
END $$;

-- 3. 検索用複合インデックスを追加
CREATE INDEX IF NOT EXISTS idx_office_service_type_summaries_office_st_valid
  ON public.office_service_type_setting_summaries USING btree (office_id, service_type_id, valid_from);

-- 4. 既存ビュー office_service_type_settings はそのまま後方互換を維持（d.service_type_id, s.valid_from, s.valid_to を出力）
CREATE OR REPLACE VIEW public.office_service_type_settings AS
 SELECT d.id,
    s.office_id,
    COALESCE(s.service_type_id, d.service_type_id) AS service_type_id,
    d.capacity,
    d.office_number,
    d.is_deleted,
    d.deleted_at,
    s.valid_from,
    s.valid_to,
    d.created_at,
    d.updated_at
   FROM (public.office_service_type_setting_details d
     JOIN public.office_service_type_setting_summaries s ON ((s.id = d.summary_id)));
