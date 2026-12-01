-- 工賃・控除総額スナップショット (wage_snapshot) にサービス利用料の手動入力値カラムを追加
-- service_fee_copayment: 自動算定値（現行ロジック算出値）
-- manual_service_fee_copayment: 手動入力値（NULL の場合は自動算定値を採用）
-- service_fee_deduction: 最終適用額（COALESCE(manual_service_fee_copayment, service_fee_copayment)）

ALTER TABLE public.wage_snapshot
  ADD COLUMN IF NOT EXISTS manual_service_fee_copayment numeric(12,2) DEFAULT NULL;

COMMENT ON COLUMN public.wage_snapshot.service_fee_copayment IS 'サービス利用料（自動算定値：原則1割の利用者自己負担分）';
COMMENT ON COLUMN public.wage_snapshot.manual_service_fee_copayment IS 'サービス利用料（手動入力値：NULLの場合は自動算定値を採用。将来の完全自動算定化時は入力ロジックを廃止）';
COMMENT ON COLUMN public.wage_snapshot.service_fee_deduction IS 'サービス利用料控除額（最終適用額：手動入力値がある場合は手動入力値、未入力時は自動算定値）';
