-- 送迎加算の同一敷地内等（521113 / 521114）は届出区分ではなく、
-- 日報（利用者タブ）の「送迎同一敷地内等」チェックにより所定単位の70%で算定するため、マスタ項目を削除する。
-- office_reward_setting_details は ON DELETE CASCADE、service_billing_details は ON DELETE SET NULL。
DELETE FROM public.reward_items WHERE code IN ('521113', '521114');
