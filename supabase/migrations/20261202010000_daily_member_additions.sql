-- 日報（利用者タブ）で都度算定の利用者個別加算を管理するための列追加
ALTER TABLE public.member_attendance_records
  ADD COLUMN IF NOT EXISTS is_transport_same_site boolean DEFAULT false NOT NULL,
  ADD COLUMN IF NOT EXISTS member_addition_codes text[] DEFAULT '{}'::text[] NOT NULL;

COMMENT ON COLUMN public.member_attendance_records.is_transport_same_site IS '送迎が同一敷地内等（所定単位の70%算定）か否か';
COMMENT ON COLUMN public.member_attendance_records.member_addition_codes IS '当日算定する利用者個別加算のサービスコード一覧（初期加算・訪問支援特別加算・医療連携体制加算等。reward_items.code）';
