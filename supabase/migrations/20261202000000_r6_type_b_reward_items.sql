-- 就労継続支援B型 加算・減算項目マスタ (reward_items) を令和6年度報酬改定の状態へ更新
-- ・既存ID（体制届出・請求明細から参照）は維持し、名称・単位数・率を令和6年度値へ補正
-- ・定員規模で単位数が異なる加算は定員区分ごとに別行で登録
-- ・code 列は既存の内部コード体系（52xxxx）を継続使用（国保連公式サービスコードへの移行は別途）
-- ・減算の calc_rate は「所定単位数から減じる率(%)」（例: 所定単位数の70%算定 → 30）
-- ※ 単位数・率は令和6年度報酬告示・サービスコード表で最終確認すること

DO $$
DECLARE
  st uuid := '11111111-0000-0000-0000-000000000001'; -- 就労継続支援B型
BEGIN
-- 新規環境（seed 投入前）では支援種別が未作成のためスキップ（seed.sql 側で同内容を投入）
IF NOT EXISTS (SELECT 1 FROM public.service_types WHERE id = st) THEN
  RETURN;
END IF;

INSERT INTO public.reward_items
  (id, service_type_id, code, name, item_category, occurrence_type, calc_type, unit_value, calc_rate, monthly_limit_count, valid_from, valid_to)
VALUES
-- ===== 利用者個別加算 =====
-- 送迎加算（片道につき）。同一敷地内等は所定単位の70%（四捨五入）
('66666666-0000-0000-0000-000000000001', st, '521111', '送迎加算(I)',                         'member_addition', 'one_way',  'fixed_units',  21, 0, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000002', st, '521112', '送迎加算(II)',                        'member_addition', 'one_way',  'fixed_units',  10, 0, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000101', st, '521113', '送迎加算(I)(同一敷地内等)',           'member_addition', 'one_way',  'fixed_units',  15, 0, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000102', st, '521114', '送迎加算(II)(同一敷地内等)',          'member_addition', 'one_way',  'fixed_units',   7, 0, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000003', st, '521121', '欠席時対応加算',                      'member_addition', 'per_time', 'fixed_units',  94, 0,    4, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000006', st, '521141', '食事提供体制加算',                    'member_addition', 'daily',    'fixed_units',  30, 0, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000103', st, '521201', '初期加算',                            'member_addition', 'daily',    'fixed_units',  30, 0,   30, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000104', st, '521211', '訪問支援特別加算(所要時間1時間未満)', 'member_addition', 'per_time', 'fixed_units', 187, 0,    2, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000105', st, '521212', '訪問支援特別加算(所要時間1時間以上)', 'member_addition', 'per_time', 'fixed_units', 280, 0,    2, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000106', st, '521221', '利用者負担上限額管理加算',            'member_addition', 'monthly',  'fixed_units', 150, 0,    1, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000107', st, '521231', '障害福祉サービスの体験利用支援加算(I)',  'member_addition', 'daily', 'fixed_units', 500, 0, 5,  '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000108', st, '521232', '障害福祉サービスの体験利用支援加算(II)', 'member_addition', 'daily', 'fixed_units', 250, 0, 10, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000109', st, '521241', '在宅時生活支援サービス加算',          'member_addition', 'daily',    'fixed_units', 300, 0, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000110', st, '521251', '社会生活支援特別加算',                'member_addition', 'daily',    'fixed_units', 480, 0, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000111', st, '521261', '医療連携体制加算(I)',                 'member_addition', 'daily',    'fixed_units',  32, 0, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000112', st, '521262', '医療連携体制加算(II)',                'member_addition', 'daily',    'fixed_units',  63, 0, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000113', st, '521263', '医療連携体制加算(III)',               'member_addition', 'daily',    'fixed_units', 125, 0, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000114', st, '521264', '医療連携体制加算(IV)(看護対象者1人)', 'member_addition', 'daily',    'fixed_units', 800, 0, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000115', st, '521265', '医療連携体制加算(IV)(看護対象者2人)', 'member_addition', 'daily',    'fixed_units', 500, 0, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000116', st, '521266', '医療連携体制加算(IV)(看護対象者3人以上8人以下)', 'member_addition', 'daily', 'fixed_units', 400, 0, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000117', st, '521267', '医療連携体制加算(V)',                 'member_addition', 'daily',    'fixed_units', 500, 0, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000118', st, '521268', '医療連携体制加算(VI)',                'member_addition', 'daily',    'fixed_units', 100, 0, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000119', st, '521269', '医療連携体制加算(VII)',               'member_addition', 'daily',    'fixed_units', 250, 0, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000120', st, '521271', '喀痰吸引等実施加算',                  'member_addition', 'daily',    'fixed_units',  30, 0, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000121', st, '521281', '就労移行連携加算',                    'member_addition', 'per_time', 'fixed_units',1000, 0,    1, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000122', st, '521291', '地域協働加算',                        'member_addition', 'daily',    'fixed_units',  30, 0, NULL, '2024-04-01', NULL),

-- ===== 事業所体制加算 =====
('66666666-0000-0000-0000-000000000005', st, '521131', '目標工賃達成指導員配置加算(定員20人以下)',    'office_addition', 'daily', 'fixed_units', 45, 0, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000123', st, '521132', '目標工賃達成指導員配置加算(定員21人以上40人以下)', 'office_addition', 'daily', 'fixed_units', 40, 0, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000124', st, '521133', '目標工賃達成指導員配置加算(定員41人以上60人以下)', 'office_addition', 'daily', 'fixed_units', 38, 0, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000125', st, '521134', '目標工賃達成指導員配置加算(定員61人以上80人以下)', 'office_addition', 'daily', 'fixed_units', 37, 0, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000126', st, '521135', '目標工賃達成指導員配置加算(定員81人以上)',    'office_addition', 'daily', 'fixed_units', 36, 0, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000127', st, '521136', '目標工賃達成加算',                    'office_addition', 'daily', 'fixed_units', 10, 0, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000007', st, '521151', '福祉専門職員配置等加算(I)',           'office_addition', 'daily', 'fixed_units', 15, 0, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000008', st, '521152', '福祉専門職員配置等加算(II)',          'office_addition', 'daily', 'fixed_units', 10, 0, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000009', st, '521153', '福祉専門職員配置等加算(III)',         'office_addition', 'daily', 'fixed_units',  6, 0, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000010', st, '521161', '重度者支援体制加算(I)(定員20人以下)', 'office_addition', 'daily', 'fixed_units', 56, 0, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000128', st, '521163', '重度者支援体制加算(I)(定員21人以上40人以下)', 'office_addition', 'daily', 'fixed_units', 50, 0, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000129', st, '521164', '重度者支援体制加算(I)(定員41人以上60人以下)', 'office_addition', 'daily', 'fixed_units', 47, 0, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000130', st, '521165', '重度者支援体制加算(I)(定員61人以上80人以下)', 'office_addition', 'daily', 'fixed_units', 46, 0, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000131', st, '521166', '重度者支援体制加算(I)(定員81人以上)', 'office_addition', 'daily', 'fixed_units', 45, 0, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000011', st, '521162', '重度者支援体制加算(II)(定員20人以下)','office_addition', 'daily', 'fixed_units', 28, 0, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000132', st, '521167', '重度者支援体制加算(II)(定員21人以上40人以下)', 'office_addition', 'daily', 'fixed_units', 25, 0, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000133', st, '521168', '重度者支援体制加算(II)(定員41人以上60人以下)', 'office_addition', 'daily', 'fixed_units', 24, 0, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000134', st, '521169', '重度者支援体制加算(II)(定員61人以上80人以下)', 'office_addition', 'daily', 'fixed_units', 23, 0, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000135', st, '521170', '重度者支援体制加算(II)(定員81人以上)','office_addition', 'daily', 'fixed_units', 22, 0, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000136', st, '521172', '視覚・聴覚言語障害者支援体制加算(I)', 'office_addition', 'daily', 'fixed_units', 51, 0, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000012', st, '521171', '視覚・聴覚言語障害者支援体制加算(II)','office_addition', 'daily', 'fixed_units', 41, 0, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000137', st, '521173', '高次脳機能障害者支援体制加算',        'office_addition', 'daily', 'fixed_units', 41, 0, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000138', st, '521174', 'ピアサポート実施加算',                'office_addition', 'monthly','fixed_units',100, 0,    1, '2024-04-01', NULL),
-- 福祉・介護職員等処遇改善加算（令和6年6月施行・総単位数×加算率）
('66666666-0000-0000-0000-000000000013', st, '521181', '福祉・介護職員等処遇改善加算(I)',     'office_addition', 'monthly', 'fixed_rate', 0, 9.3, NULL, '2024-06-01', NULL),
('66666666-0000-0000-0000-000000000014', st, '521182', '福祉・介護職員等処遇改善加算(II)',    'office_addition', 'monthly', 'fixed_rate', 0, 9.1, NULL, '2024-06-01', NULL),
('66666666-0000-0000-0000-000000000139', st, '521183', '福祉・介護職員等処遇改善加算(III)',   'office_addition', 'monthly', 'fixed_rate', 0, 7.6, NULL, '2024-06-01', NULL),
('66666666-0000-0000-0000-000000000140', st, '521184', '福祉・介護職員等処遇改善加算(IV)',    'office_addition', 'monthly', 'fixed_rate', 0, 6.2, NULL, '2024-06-01', NULL),

-- ===== 事業所体制減算（calc_rate: 減じる率%） =====
('66666666-0000-0000-0000-000000000015', st, '521191', '定員超過利用減算',                    'office_subtraction', 'daily', 'fixed_rate', 0, 30, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000016', st, '521192', 'サービス提供職員欠如減算(減算適用1月目から2月目)', 'office_subtraction', 'daily', 'fixed_rate', 0, 30, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000141', st, '521195', 'サービス提供職員欠如減算(減算適用3月目以降)',     'office_subtraction', 'daily', 'fixed_rate', 0, 50, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000017', st, '521193', 'サービス管理責任者欠如減算(減算適用1月目から4月目)', 'office_subtraction', 'daily', 'fixed_rate', 0, 30, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000142', st, '521196', 'サービス管理責任者欠如減算(減算適用5月目以降)',     'office_subtraction', 'daily', 'fixed_rate', 0, 50, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000143', st, '521197', '身体拘束廃止未実施減算',              'office_subtraction', 'daily', 'fixed_rate', 0,  1, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000144', st, '521198', '虐待防止措置未実施減算',              'office_subtraction', 'daily', 'fixed_rate', 0,  1, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000145', st, '521199', '業務継続計画未策定減算',              'office_subtraction', 'daily', 'fixed_rate', 0,  1, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000146', st, '521200', '情報公表未報告減算',                  'office_subtraction', 'daily', 'fixed_rate', 0,  5, NULL, '2024-04-01', NULL),

-- ===== 利用者個別減算 =====
('66666666-0000-0000-0000-000000000018', st, '521194', '個別支援計画未作成減算(減算適用1月目から2月目)', 'member_subtraction', 'daily', 'fixed_rate', 0, 30, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000147', st, '521190', '個別支援計画未作成減算(減算適用3月目以降)',     'member_subtraction', 'daily', 'fixed_rate', 0, 50, NULL, '2024-04-01', NULL)
ON CONFLICT (id) DO UPDATE SET
  service_type_id = EXCLUDED.service_type_id,
  code = EXCLUDED.code,
  name = EXCLUDED.name,
  item_category = EXCLUDED.item_category,
  occurrence_type = EXCLUDED.occurrence_type,
  calc_type = EXCLUDED.calc_type,
  unit_value = EXCLUDED.unit_value,
  calc_rate = EXCLUDED.calc_rate,
  monthly_limit_count = EXCLUDED.monthly_limit_count,
  valid_from = EXCLUDED.valid_from,
  valid_to = EXCLUDED.valid_to,
  updated_at = now();

END $$;
