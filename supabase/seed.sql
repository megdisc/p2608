-- ==========================================
-- システム統合シードデータ (Single Consolidated Seed)
-- ==========================================

-- 1. Auth Users (auth.users スキーマ)
INSERT INTO auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, recovery_sent_at, last_sign_in_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, email_change, email_change_token_new, recovery_token) VALUES 
('00000000-0000-0000-0000-000000000000', '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', 'authenticated', 'authenticated', 'staff-001@example.com', '', NOW(), NULL, NOW(), '{"provider":"email","providers":["email"]}', '{}', NOW(), NOW(), '', '', '', ''),
('00000000-0000-0000-0000-000000000000', 'de2d336b-254d-4af7-8e49-5acbda340e67', 'authenticated', 'authenticated', 'staff-002@example.com', '', NOW(), NULL, NOW(), '{"provider":"email","providers":["email"]}', '{}', NOW(), NOW(), '', '', '', ''),
('00000000-0000-0000-0000-000000000000', '5ff5e55e-186f-43ce-84d2-aa751d8341b5', 'authenticated', 'authenticated', 'staff-003@example.com', '', NOW(), NULL, NOW(), '{"provider":"email","providers":["email"]}', '{}', NOW(), NOW(), '', '', '', ''),
('00000000-0000-0000-0000-000000000000', 'b362ad61-3ab9-42b3-a53c-1b77f985b85a', 'authenticated', 'authenticated', 'member-001@example.com', '', NOW(), NULL, NOW(), '{"provider":"email","providers":["email"]}', '{}', NOW(), NOW(), '', '', '', ''),
('00000000-0000-0000-0000-000000000000', 'e98c7634-1eb3-4e42-b062-841f39c043e0', 'authenticated', 'authenticated', 'member-002@example.com', '', NOW(), NULL, NOW(), '{"provider":"email","providers":["email"]}', '{}', NOW(), NOW(), '', '', '', ''),
('00000000-0000-0000-0000-000000000000', 'a1b2c3d4-e5f6-7890-1234-56789abcdef0', 'authenticated', 'authenticated', 'member-003@example.com', '', NOW(), NULL, NOW(), '{"provider":"email","providers":["email"]}', '{}', NOW(), NOW(), '', '', '', ''),
('00000000-0000-0000-0000-000000000000', 'f0e9d8c7-b6a5-4321-0987-6543210fedc2', 'authenticated', 'authenticated', 'member-004@example.com', '', NOW(), NULL, NOW(), '{"provider":"email","providers":["email"]}', '{}', NOW(), NOW(), '', '', '', ''),
('00000000-0000-0000-0000-000000000000', 'c5555555-5555-5555-5555-555555555555', 'authenticated', 'authenticated', 'member-005@example.com', '', NOW(), NULL, NOW(), '{"provider":"email","providers":["email"]}', '{}', NOW(), NOW(), '', '', '', ''),
('00000000-0000-0000-0000-000000000000', 'c6666666-6666-6666-6666-666666666666', 'authenticated', 'authenticated', 'member-006@example.com', '', NOW(), NULL, NOW(), '{"provider":"email","providers":["email"]}', '{}', NOW(), NOW(), '', '', '', '')
ON CONFLICT (id) DO NOTHING;

-- 2. Public Auth Users (public.auth_users テーブル)
INSERT INTO public.auth_users (id, email, role, user_type) VALUES
('563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', 'staff-001@example.com', 'Administrator', 'staff'),
('de2d336b-254d-4af7-8e49-5acbda340e67', 'staff-002@example.com', 'Staff', 'staff'),
('5ff5e55e-186f-43ce-84d2-aa751d8341b5', 'staff-003@example.com', 'Staff', 'staff'),
('b362ad61-3ab9-42b3-a53c-1b77f985b85a', 'member-001@example.com', 'Member', 'member'),
('e98c7634-1eb3-4e42-b062-841f39c043e0', 'member-002@example.com', 'Member', 'member'),
('a1b2c3d4-e5f6-7890-1234-56789abcdef0', 'member-003@example.com', 'Member', 'member'),
('f0e9d8c7-b6a5-4321-0987-6543210fedc2', 'member-004@example.com', 'Member', 'member'),
('c5555555-5555-5555-5555-555555555555', 'member-005@example.com', 'Member', 'member'),
('c6666666-6666-6666-6666-666666666666', 'member-006@example.com', 'Member', 'member')
ON CONFLICT (id) DO UPDATE SET
  email = EXCLUDED.email,
  role = EXCLUDED.role,
  user_type = EXCLUDED.user_type;

-- 3. 法人 & 事業所マスタ (organizations / offices)
INSERT INTO public.organizations (id, name, representative_name, corporate_number, fiscal_year_closing_month, fiscal_year_closing_day, valid_from, valid_to) VALUES
('11111111-1111-1111-1111-111111111111', '社会福祉法人未来福祉会', '理事長 山田太郎', '1234567890123', 3, 31, '2020-04-01', NULL)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  representative_name = EXCLUDED.representative_name,
  corporate_number = EXCLUDED.corporate_number,
  fiscal_year_closing_month = EXCLUDED.fiscal_year_closing_month,
  fiscal_year_closing_day = EXCLUDED.fiscal_year_closing_day,
  valid_from = EXCLUDED.valid_from,
  valid_to = EXCLUDED.valid_to;

INSERT INTO public.offices (id, code, name, short_name, valid_from, valid_to) VALUES
('22222222-2222-2222-2222-222222222222', 'OFF-001', '指定多機能型障害者就労支援事業所 ワークステーション未来あかすみ', 'WS未来', '2024-07-01', NULL),
('33333333-3333-3333-3333-333333333333', 'OFF-002', '指定障害福祉サービス事業所 就労継続支援B型 未来ワークスあすか', '未来ワークス', '2024-07-01', NULL),
('44444444-4444-4444-4444-444444444444', 'OFF-003', '就労移行・定着・自立複合支援センター 未来オアシスガーデン', '未来オアシス', '2024-07-01', NULL)
ON CONFLICT (id) DO UPDATE SET
  code = EXCLUDED.code,
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  valid_from = EXCLUDED.valid_from,
  valid_to = EXCLUDED.valid_to;

INSERT INTO public.addresses (id, postal_code_prefix, postal_code_suffix, prefecture, city, town_street, building) VALUES
('aaaaa111-1111-1111-1111-111111111111', '730', '0051', '広島県', '広島市中区', '大手町2-1-1', '広島平和ビル 5F'),
('aaaaa222-2222-2222-2222-222222222222', '730', '0036', '広島県', '広島市中区', '袋町3-1', 'ワークステーション未来あかすみ 1F'),
('aaaaa333-3333-3333-3333-333333333333', '732', '0822', '広島県', '広島市南区', '松原町5-2', '未来ワークスビル 2F'),
('aaaaa444-4444-4444-4444-444444444444', '733', '0011', '広島県', '広島市西区', '横川町2-7', 'オアシスプラザ 3F')
ON CONFLICT (id) DO UPDATE SET
  postal_code_prefix = EXCLUDED.postal_code_prefix,
  postal_code_suffix = EXCLUDED.postal_code_suffix,
  prefecture = EXCLUDED.prefecture,
  city = EXCLUDED.city,
  town_street = EXCLUDED.town_street,
  building = EXCLUDED.building;

DELETE FROM public.entity_address_settings WHERE owner_id IN (
  '11111111-1111-1111-1111-111111111111',
  '22222222-2222-2222-2222-222222222222',
  '33333333-3333-3333-3333-333333333333',
  '44444444-4444-4444-4444-444444444444'
);
INSERT INTO public.entity_address_settings (owner_type, owner_id, address_id) VALUES
('organization', '11111111-1111-1111-1111-111111111111', 'aaaaa111-1111-1111-1111-111111111111'),
('office', '22222222-2222-2222-2222-222222222222', 'aaaaa222-2222-2222-2222-222222222222'),
('office', '33333333-3333-3333-3333-333333333333', 'aaaaa333-3333-3333-3333-333333333333'),
('office', '44444444-4444-4444-4444-444444444444', 'aaaaa444-4444-4444-4444-444444444444');

INSERT INTO public.phone_numbers (id, phone_type, phone_number) VALUES
('bbbbb111-1111-1111-1111-111111111111', 'phone', '082-241-1111'),
('bbbbb222-2222-2222-2222-222222222222', 'fax', '082-241-1112'),
('bbbbb333-3333-3333-3333-333333333333', 'phone', '082-247-5001'),
('bbbbb444-4444-4444-4444-444444444444', 'fax', '082-247-5002'),
('bbbbb555-5555-5555-5555-555555555555', 'phone', '082-261-6001'),
('bbbbb666-6666-6666-6666-666666666666', 'phone', '082-295-7001'),
-- 取引先担当者連絡先
('bbbbb777-1000-0000-0000-000000000001', 'phone', '03-1234-5678'),
('bbbbb777-1000-0000-0000-000000000002', 'phone', '03-1234-5679'),
('bbbbb777-1000-0000-0000-000000000003', 'fax', '03-1234-5680'),
('bbbbb777-2000-0000-0000-000000000001', 'phone', '06-9876-5432'),
('bbbbb777-2000-0000-0000-000000000002', 'phone', '06-9876-5433'),
('bbbbb777-2000-0000-0000-000000000003', 'fax', '06-9876-5434'),
('bbbbb777-3000-0000-0000-000000000001', 'phone', '052-111-2222')
ON CONFLICT (id) DO UPDATE SET
  phone_type = EXCLUDED.phone_type,
  phone_number = EXCLUDED.phone_number;

DELETE FROM public.entity_phone_settings WHERE owner_id IN (
  '11111111-1111-1111-1111-111111111111',
  '22222222-2222-2222-2222-222222222222',
  '33333333-3333-3333-3333-333333333333',
  '44444444-4444-4444-4444-444444444444',
  'c1000000-0000-0000-0000-000000000001',
  'c1000000-0000-0000-0000-000000000002',
  'c2000000-0000-0000-0000-000000000001',
  'c2000000-0000-0000-0000-000000000002',
  'c3000000-0000-0000-0000-000000000001'
);
INSERT INTO public.entity_phone_settings (owner_type, owner_id, phone_number_id) VALUES
('organization', '11111111-1111-1111-1111-111111111111', 'bbbbb111-1111-1111-1111-111111111111'),
('organization', '11111111-1111-1111-1111-111111111111', 'bbbbb222-2222-2222-2222-222222222222'),
('office', '22222222-2222-2222-2222-222222222222', 'bbbbb333-3333-3333-3333-333333333333'),
('office', '22222222-2222-2222-2222-222222222222', 'bbbbb444-4444-4444-4444-444444444444'),
('office', '33333333-3333-3333-3333-333333333333', 'bbbbb555-5555-5555-5555-555555555555'),
('office', '44444444-4444-4444-4444-444444444444', 'bbbbb666-6666-6666-6666-666666666666'),
-- 取引先担当者割当
('partner_contact', 'c1000000-0000-0000-0000-000000000001', 'bbbbb777-1000-0000-0000-000000000001'),
('partner_contact', 'c1000000-0000-0000-0000-000000000002', 'bbbbb777-1000-0000-0000-000000000002'),
('partner_contact', 'c1000000-0000-0000-0000-000000000002', 'bbbbb777-1000-0000-0000-000000000003'),
('partner_contact', 'c2000000-0000-0000-0000-000000000001', 'bbbbb777-2000-0000-0000-000000000001'),
('partner_contact', 'c2000000-0000-0000-0000-000000000002', 'bbbbb777-2000-0000-0000-000000000002'),
('partner_contact', 'c2000000-0000-0000-0000-000000000002', 'bbbbb777-2000-0000-0000-000000000003'),
('partner_contact', 'c3000000-0000-0000-0000-000000000001', 'bbbbb777-3000-0000-0000-000000000001');

-- 2.1 所在地級数上乗せ割合マスタ (regional_grade_rates)
INSERT INTO public.regional_grade_rates (grade, premium_rate) VALUES
('1級地', 0.2000),
('2級地', 0.1600),
('3級地', 0.1500),
('4級地', 0.1200),
('5級地', 0.1000),
('6級地', 0.0600),
('7級地', 0.0300),
('その他', 0.0000)
ON CONFLICT (grade) DO UPDATE SET
  premium_rate = EXCLUDED.premium_rate;

-- 2.2 所在地級数所在地マスタ (regional_grade_locations)
INSERT INTO public.regional_grade_locations (prefecture, city, grade) VALUES
('広島県', '広島市', '5級地'),
('広島県', '安芸郡府中町', '5級地'),
('広島県', '福山市', 'その他')
ON CONFLICT (prefecture, city) DO UPDATE SET
  grade = EXCLUDED.grade;

INSERT INTO public.email_addresses (id, email) VALUES
('ccccc222-2222-2222-2222-222222222222', 'office@mirai-fukushi.or.jp'),
('ccccc333-3333-3333-3333-333333333333', 'asuka@mirai-fukushi.or.jp'),
('ccccc444-4444-4444-4444-444444444444', 'oasis@mirai-fukushi.or.jp'),
-- 取引先担当者メール
('ccccc777-1000-0000-0000-000000000001', 'sasaki@tech-sol.example.com'),
('ccccc777-1000-0000-0000-000000000002', 'takahashi@tech-sol.example.com'),
('ccccc777-2000-0000-0000-000000000001', 'shimizu@global-ind.example.com'),
('ccccc777-2000-0000-0000-000000000002', 'watanabe@global-ind.example.com'),
('ccccc777-3000-0000-0000-000000000001', 'sugiyama@innolab.example.com')
ON CONFLICT (id) DO UPDATE SET
  email = EXCLUDED.email;

DELETE FROM public.entity_email_settings WHERE owner_id IN (
  '22222222-2222-2222-2222-222222222222',
  '33333333-3333-3333-3333-333333333333',
  '44444444-4444-4444-4444-444444444444',
  'c1000000-0000-0000-0000-000000000001',
  'c1000000-0000-0000-0000-000000000002',
  'c2000000-0000-0000-0000-000000000001',
  'c2000000-0000-0000-0000-000000000002',
  'c3000000-0000-0000-0000-000000000001'
);
INSERT INTO public.entity_email_settings (owner_type, owner_id, email_address_id) VALUES
('office', '22222222-2222-2222-2222-222222222222', 'ccccc222-2222-2222-2222-222222222222'),
('office', '33333333-3333-3333-3333-333333333333', 'ccccc333-3333-3333-3333-333333333333'),
('office', '44444444-4444-4444-4444-444444444444', 'ccccc444-4444-4444-4444-444444444444'),
-- 取引先担当者割当
('partner_contact', 'c1000000-0000-0000-0000-000000000001', 'ccccc777-1000-0000-0000-000000000001'),
('partner_contact', 'c1000000-0000-0000-0000-000000000002', 'ccccc777-1000-0000-0000-000000000002'),
('partner_contact', 'c2000000-0000-0000-0000-000000000001', 'ccccc777-2000-0000-0000-000000000001'),
('partner_contact', 'c2000000-0000-0000-0000-000000000002', 'ccccc777-2000-0000-0000-000000000002'),
('partner_contact', 'c3000000-0000-0000-0000-000000000001', 'ccccc777-3000-0000-0000-000000000001');

-- 3.1 支援種別マスタ (service_types) 全28件
INSERT INTO public.service_types (id, code, name, personnel_cost_ratio) VALUES
('11111111-0000-0000-0000-000000000001', '21', '就労継続支援B型', 0.5700),
('11111111-0000-0000-0000-000000000002', '22', '就労継続支援A型', 0.5700),
('11111111-0000-0000-0000-000000000003', '15', '就労移行支援', 0.5900),
('11111111-0000-0000-0000-000000000004', '16', '就労定着支援', 0.6000),
('11111111-0000-0000-0000-000000000005', '14', '生活介護', 0.6100),
('11111111-0000-0000-0000-000000000006', '12', '自立訓練（生活訓練）', 0.5900),
('11111111-0000-0000-0000-000000000007', '11', '自立訓練（機能訓練）', 0.5900),
('11111111-0000-0000-0000-000000000008', '31', '共同生活援助（グループホーム）', 0.8000),
('11111111-0000-0000-0000-000000000009', '32', '施設入所支援', 0.6600),
('11111111-0000-0000-0000-000000000010', '41', '居宅介護（ホームヘルプ）', 0.6000),
('11111111-0000-0000-0000-000000000011', '42', '重度訪問介護', 0.6000),
('11111111-0000-0000-0000-000000000012', '43', '同行援護', 0.6000),
('11111111-0000-0000-0000-000000000013', '44', '行動援護', 0.6000),
('11111111-0000-0000-0000-000000000014', '45', '重度障害者等包括支援', 0.6000),
('11111111-0000-0000-0000-000000000015', '46', '短期入所（ショートステイ）', 0.6000),
('11111111-0000-0000-0000-000000000016', '13', '療養介護', 0.0000),
('11111111-0000-0000-0000-000000000017', '17', '自立生活援助', 0.8000),
('11111111-0000-0000-0000-000000000018', '51', '計画相談支援', 0.6000),
('11111111-0000-0000-0000-000000000019', '52', '地域移行支援', 0.6000),
('11111111-0000-0000-0000-000000000020', '53', '地域定着支援', 0.6000),
('11111111-0000-0000-0000-000000000021', '61', '児童発達支援', 0.6000),
('11111111-0000-0000-0000-000000000022', '62', '放課後等デイサービス', 0.6000),
('11111111-0000-0000-0000-000000000023', '63', '居宅訪問型児童発達支援', 0.6000),
('11111111-0000-0000-0000-000000000024', '64', '保育所等訪問支援', 0.6000),
('11111111-0000-0000-0000-000000000025', '65', '児童発達支援センター', 0.6000),
('11111111-0000-0000-0000-000000000026', '71', '障害児入所施設（福祉型）', 0.6600),
('11111111-0000-0000-0000-000000000027', '72', '障害児入所施設（医療型）', 0.0000),
('11111111-0000-0000-0000-000000000028', '54', '障害児相談支援', 0.6000)
ON CONFLICT (id) DO UPDATE SET
  code = EXCLUDED.code,
  name = EXCLUDED.name,
  personnel_cost_ratio = EXCLUDED.personnel_cost_ratio;

-- 3.1.1 事業所支援種別割当概要 (office_service_type_setting_summaries：事業所×支援種別ごとの期間履歴)
INSERT INTO public.office_service_type_setting_summaries (id, office_id, service_type_id, valid_from, valid_to) VALUES
('33333333-1111-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222', '11111111-0000-0000-0000-000000000001', '2024-07-01', NULL),
('33333333-1111-0000-0000-000000000002', '33333333-3333-3333-3333-333333333333', '11111111-0000-0000-0000-000000000001', '2024-07-01', NULL),
('33333333-1111-0000-0000-000000000004', '33333333-3333-3333-3333-333333333333', '11111111-0000-0000-0000-000000000002', '2024-07-01', NULL),
('33333333-1111-0000-0000-000000000003', '44444444-4444-4444-4444-444444444444', '11111111-0000-0000-0000-000000000001', '2024-07-01', NULL)
ON CONFLICT (id) DO UPDATE SET
  office_id = EXCLUDED.office_id,
  service_type_id = EXCLUDED.service_type_id,
  valid_from = EXCLUDED.valid_from,
  valid_to = EXCLUDED.valid_to;

-- 3.1.2 事業所支援種別割当詳細 (office_service_type_setting_details：支援種別ごとの定員・指定事業所番号)
INSERT INTO public.office_service_type_setting_details (id, summary_id, service_type_id, capacity, office_number) VALUES
('33333333-0000-0000-0000-000000000001', '33333333-1111-0000-0000-000000000001', '11111111-0000-0000-0000-000000000001', 20, '3410100001'),
('33333333-0000-0000-0000-000000000002', '33333333-1111-0000-0000-000000000002', '11111111-0000-0000-0000-000000000001', 20, '3410200002'),
('33333333-0000-0000-0000-000000000004', '33333333-1111-0000-0000-000000000004', '11111111-0000-0000-0000-000000000002', 10, '3410200002'),
('33333333-0000-0000-0000-000000000003', '33333333-1111-0000-0000-000000000003', '11111111-0000-0000-0000-000000000001', 20, '3410300003')
ON CONFLICT (id) DO UPDATE SET
  summary_id = EXCLUDED.summary_id,
  service_type_id = EXCLUDED.service_type_id,
  capacity = EXCLUDED.capacity,
  office_number = EXCLUDED.office_number;

-- 3.2 資格マスタ (qualifications) 全24件
INSERT INTO public.qualifications (id, code, name, category) VALUES
('22222222-0000-0000-0000-000000000001', 'QUAL-001', 'サービス管理責任者（サビ管）', '人員配置・必置資格'),
('22222222-0000-0000-0000-000000000002', 'QUAL-002', '児童発達支援管理責任者（児発管）', '人員配置・必置資格'),
('22222222-0000-0000-0000-000000000003', 'QUAL-003', '社会福祉士', '国家資格・配置加算要件'),
('22222222-0000-0000-0000-000000000004', 'QUAL-004', '精神保健福祉士', '国家資格・配置加算要件'),
('22222222-0000-0000-0000-000000000005', 'QUAL-005', '介護福祉士', '国家資格・処遇改善要件'),
('22222222-0000-0000-0000-000000000006', 'QUAL-006', '公認心理師', '国家資格・配置加算要件'),
('22222222-0000-0000-0000-000000000007', 'QUAL-007', '看護師・准看護師', '医療資格・看護配置加算'),
('22222222-0000-0000-0000-000000000008', 'QUAL-008', '理学療法士（PT）', 'リハビリ専門資格'),
('22222222-0000-0000-0000-000000000009', 'QUAL-009', '作業療法士（OT）', 'リハビリ専門資格'),
('22222222-0000-0000-0000-000000000010', 'QUAL-010', '言語聴覚士（ST）', 'リハビリ専門資格'),
('22222222-0000-0000-0000-000000000011', 'QUAL-011', '目標工賃達成指導員', '就労支援・配置加算要件'),
('22222222-0000-0000-0000-000000000012', 'QUAL-012', '職業指導員', '基準配置資格'),
('22222222-0000-0000-0000-000000000013', 'QUAL-013', '生活支援員', '基準配置資格'),
('22222222-0000-0000-0000-000000000014', 'QUAL-014', '強度行動障害支援者養成研修修了者', '専門研修修了資格'),
('22222222-0000-0000-0000-000000000015', 'QUAL-015', '相談支援専門員', '相談支援必置資格'),
('22222222-0000-0000-0000-000000000016', 'QUAL-016', '保育士', '児童福祉専門資格'),
('22222222-0000-0000-0000-000000000017', 'QUAL-017', '児童指導員', '児童福祉基準配置資格'),
('22222222-0000-0000-0000-000000000018', 'QUAL-018', '訪問介護員（ヘルパー2級・初任者研修）', '介護基礎資格'),
('22222222-0000-0000-0000-000000000019', 'QUAL-019', '実務者研修修了者', '介護中堅資格'),
('22222222-0000-0000-0000-000000000020', 'QUAL-020', '同行援護従業者養成研修修了者', '専門訪問支援資格'),
('22222222-0000-0000-0000-000000000021', 'QUAL-021', '行動援護従業者養成研修修了者', '専門訪問支援資格'),
('22222222-0000-0000-0000-000000000022', 'QUAL-022', '喀痰吸引等研修修了者（医療的ケア）', '医療的ケア研修資格'),
('22222222-0000-0000-0000-000000000023', 'QUAL-023', '就労定着支援員', '就労支援専門資格'),
('22222222-0000-0000-0000-000000000024', 'QUAL-024', '自立生活支援員', '地域生活支援資格')
ON CONFLICT (id) DO UPDATE SET
  code = EXCLUDED.code,
  name = EXCLUDED.name,
  category = EXCLUDED.category;

-- 3.2.1 職種マスタ (staff_roles) 全7件
INSERT INTO public.staff_roles (id, code, name, category, is_direct_care) VALUES
('33333333-0000-0000-0000-000000000001', '01', '管理者', '必置職種', false),
('33333333-0000-0000-0000-000000000002', '02', 'サービス管理責任者', '必置職種', false),
('33333333-0000-0000-0000-000000000003', '03', '職業指導員', '必置職種', true),
('33333333-0000-0000-0000-000000000004', '04', '生活支援員', '必置職種', true),
('33333333-0000-0000-0000-000000000005', '05', '目標工賃達成指導員', '加算職種', true),
('33333333-0000-0000-0000-000000000006', '06', '就労支援員', '関連職種', true),
('33333333-0000-0000-0000-000000000007', '07', 'ピアサポート専門員', '加算職種', true)
ON CONFLICT (code) DO UPDATE SET
  name = EXCLUDED.name,
  category = EXCLUDED.category,
  is_direct_care = EXCLUDED.is_direct_care;

-- 3.3 加算・減算項目マスタ (reward_items) 全30件
INSERT INTO public.reward_items (id, service_type_id, code, name, item_category, occurrence_type, unit_value, calc_rate, monthly_limit_count) VALUES
-- 就労継続支援B型 (21): 令和6年度改定値は migrations/20261202000000_r6_type_b_reward_items.sql で登録
-- 就労継続支援A型 (22)
('66666666-0000-0000-0000-000000000021', '11111111-0000-0000-0000-000000000002', '522111', '賃金向上達成指導員配置加算', 'office_addition', 'daily', 45.00, 0.00, NULL),
('66666666-0000-0000-0000-000000000022', '11111111-0000-0000-0000-000000000002', '522191', '定員超過減算(A型)', 'office_subtraction', 'daily', 0.00, 30.00, NULL),
('66666666-0000-0000-0000-000000000023', '11111111-0000-0000-0000-000000000002', '522192', '人員基準欠如減算(A型)', 'office_subtraction', 'daily', 0.00, 30.00, NULL),
-- 就労移行支援 (15)
('66666666-0000-0000-0000-000000000031', '11111111-0000-0000-0000-000000000003', '515111', '就労移行支援体制加算', 'office_addition', 'daily', 42.00, 0.00, NULL),
('66666666-0000-0000-0000-000000000032', '11111111-0000-0000-0000-000000000003', '515121', '就労定着実績加算', 'office_addition', 'daily', 100.00, 0.00, NULL),
-- 生活介護 (14)
('66666666-0000-0000-0000-000000000041', '11111111-0000-0000-0000-000000000005', '514111', 'リハビリテーション加算', 'member_addition', 'daily', 20.00, 0.00, NULL),
('66666666-0000-0000-0000-000000000042', '11111111-0000-0000-0000-000000000005', '514121', '入浴介助加算', 'member_addition', 'daily', 80.00, 0.00, NULL),
-- 共同生活援助 (31)
('66666666-0000-0000-0000-000000000051', '11111111-0000-0000-0000-000000000008', '531111', '夜間支援等体制加算(I)', 'office_addition', 'daily', 150.00, 0.00, NULL),
('66666666-0000-0000-0000-000000000052', '11111111-0000-0000-0000-000000000008', '531121', '帰宅時支援加算', 'member_addition', 'per_time', 187.00, 0.00, 1),
-- 児童発達支援 (61)
('66666666-0000-0000-0000-000000000061', '11111111-0000-0000-0000-000000000021', '561111', '児童指導員等加配加算', 'office_addition', 'daily', 90.00, 0.00, NULL),
('66666666-0000-0000-0000-000000000062', '11111111-0000-0000-0000-000000000021', '561121', '専門リーダー等配置加算', 'office_addition', 'daily', 15.00, 0.00, NULL),
-- 放課後等デイサービス (62)
('66666666-0000-0000-0000-000000000071', '11111111-0000-0000-0000-000000000022', '562111', '看護職員加配加算', 'office_addition', 'daily', 120.00, 0.00, NULL),
('66666666-0000-0000-0000-000000000072', '11111111-0000-0000-0000-000000000022', '562121', '個別サポート加算(I)', 'member_addition', 'daily', 100.00, 0.00, NULL)
ON CONFLICT (id) DO UPDATE SET
  service_type_id = EXCLUDED.service_type_id,
  code = EXCLUDED.code,
  name = EXCLUDED.name,
  item_category = EXCLUDED.item_category,
  occurrence_type = EXCLUDED.occurrence_type,
  unit_value = EXCLUDED.unit_value,
  calc_rate = EXCLUDED.calc_rate,
  monthly_limit_count = EXCLUDED.monthly_limit_count;

-- 3.3b 就労継続支援B型 加算・減算項目（令和6年度改定）※ migrations/20261202000000_r6_type_b_reward_items.sql と同内容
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
-- 送迎加算（片道につき）。同一敷地内等は日報のチェックにより所定単位の70%（四捨五入）で算定（マスタ項目は持たない）
('66666666-0000-0000-0000-000000000001', st, '521111', '送迎加算(I)',                         'member_addition', 'one_way',  'fixed_units',  21, 0, NULL, '2024-04-01', NULL),
('66666666-0000-0000-0000-000000000002', st, '521112', '送迎加算(II)',                        'member_addition', 'one_way',  'fixed_units',  10, 0, NULL, '2024-04-01', NULL),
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

-- 3.4 事業所加算・減算割当概要 (office_reward_setting_summaries)
INSERT INTO public.office_reward_setting_summaries (id, office_id, service_type_id, valid_from, valid_to) VALUES
('77777777-2222-0000-0000-000000000000', '22222222-2222-2222-2222-222222222222', '11111111-0000-0000-0000-000000000001', '2024-04-01', '2026-03-31'),
('77777777-2222-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222', '11111111-0000-0000-0000-000000000001', '2026-04-01', NULL),
('77777777-3333-0000-0000-000000000001', '33333333-3333-3333-3333-333333333333', '11111111-0000-0000-0000-000000000001', '2026-04-01', NULL),
('77777777-4444-0000-0000-000000000001', '44444444-4444-4444-4444-444444444444', '11111111-0000-0000-0000-000000000001', '2026-04-01', NULL)
ON CONFLICT (id) DO UPDATE SET
  office_id = EXCLUDED.office_id,
  service_type_id = EXCLUDED.service_type_id,
  valid_from = EXCLUDED.valid_from,
  valid_to = EXCLUDED.valid_to;

-- 3.5 事業所加算・減算割当詳細 (office_reward_setting_details)
INSERT INTO public.office_reward_setting_details (id, summary_id, reward_item_id) VALUES
-- WS未来 過去履歴 (2024-04-01 ~ 2026-03-31)
('77777777-2222-0000-0001-000000000001', '77777777-2222-0000-0000-000000000000', '66666666-0000-0000-0000-000000000001'),
('77777777-2222-0000-0001-000000000002', '77777777-2222-0000-0000-000000000000', '66666666-0000-0000-0000-000000000006'),
('77777777-2222-0000-0001-000000000003', '77777777-2222-0000-0000-000000000000', '66666666-0000-0000-0000-000000000005'),
-- WS未来 現在 (2026-04-01 ~ )
('77777777-2222-0001-0000-000000000001', '77777777-2222-0000-0000-000000000001', '66666666-0000-0000-0000-000000000001'),
('77777777-2222-0001-0000-000000000002', '77777777-2222-0000-0000-000000000001', '66666666-0000-0000-0000-000000000006'),
('77777777-2222-0001-0000-000000000003', '77777777-2222-0000-0000-000000000001', '66666666-0000-0000-0000-000000000005'),
('77777777-2222-0001-0000-000000000004', '77777777-2222-0000-0000-000000000001', '66666666-0000-0000-0000-000000000007'),
('77777777-2222-0001-0000-000000000005', '77777777-2222-0000-0000-000000000001', '66666666-0000-0000-0000-000000000013'),

-- 未来ワークス (3333)
('77777777-3333-0001-0000-000000000001', '77777777-3333-0000-0000-000000000001', '66666666-0000-0000-0000-000000000001'),
('77777777-3333-0001-0000-000000000002', '77777777-3333-0000-0000-000000000001', '66666666-0000-0000-0000-000000000006'),
('77777777-3333-0001-0000-000000000003', '77777777-3333-0000-0000-000000000001', '66666666-0000-0000-0000-000000000005'),
('77777777-3333-0001-0000-000000000004', '77777777-3333-0000-0000-000000000001', '66666666-0000-0000-0000-000000000007'),
('77777777-3333-0001-0000-000000000005', '77777777-3333-0000-0000-000000000001', '66666666-0000-0000-0000-000000000013'),

-- 未来オアシス (4444)
('77777777-4444-0001-0000-000000000001', '77777777-4444-0000-0000-000000000001', '66666666-0000-0000-0000-000000000005'),
('77777777-4444-0001-0000-000000000002', '77777777-4444-0000-0000-000000000001', '66666666-0000-0000-0000-000000000006'),
('77777777-4444-0001-0000-000000000003', '77777777-4444-0000-0000-000000000001', '66666666-0000-0000-0000-000000000007'),
('77777777-4444-0001-0000-000000000004', '77777777-4444-0000-0000-000000000001', '66666666-0000-0000-0000-000000000012'),
('77777777-4444-0001-0000-000000000005', '77777777-4444-0000-0000-000000000001', '66666666-0000-0000-0000-000000000013')
ON CONFLICT (id) DO UPDATE SET
  summary_id = EXCLUDED.summary_id,
  reward_item_id = EXCLUDED.reward_item_id;



-- 4. 加算手当・控除項目マスタ (allowance_deduction_items)
INSERT INTO public.allowance_deduction_items (id, office_id, name, item_category, occurrence_type, calc_trigger_basis, threshold_value, threshold_unit, threshold_operator, unit_price, sort_order) VALUES
-- 事業所1: ワークステーション未来
('44444444-2222-4444-4444-444444444401', '22222222-2222-2222-2222-222222222222', '精勤手当', 'allowance', 'monthly', 'attendance_days', 15.00, 'days', 'gte', 3000.00, 0),
('44444444-2222-4444-4444-444444444402', '22222222-2222-2222-2222-222222222222', '皆勤手当', 'allowance', 'monthly', 'attendance_days', 20.00, 'days', 'gte', 2000.00, 1),
('44444444-2222-4444-4444-444444444403', '22222222-2222-2222-2222-222222222222', '昼食代', 'deduction', 'daily', 'meal_count', NULL, 'times', '', 200.00, 0),
('44444444-2222-4444-4444-444444444404', '22222222-2222-2222-2222-222222222222', '飲料設備代', 'deduction', 'daily', 'attendance_days', NULL, 'days', '', 30.00, 1),
-- 事業所2: 未来ワークスあすか
('44444444-3333-4444-4444-444444444401', '33333333-3333-3333-3333-333333333333', '精勤手当', 'allowance', 'monthly', 'attendance_days', 15.00, 'days', 'gte', 3000.00, 0),
('44444444-3333-4444-4444-444444444402', '33333333-3333-3333-3333-333333333333', '皆勤手当', 'allowance', 'monthly', 'attendance_days', 20.00, 'days', 'gte', 2000.00, 1),
('44444444-3333-4444-4444-444444444403', '33333333-3333-3333-3333-333333333333', '昼食代', 'deduction', 'daily', 'meal_count', NULL, 'times', '', 200.00, 0),
('44444444-3333-4444-4444-444444444404', '33333333-3333-3333-3333-333333333333', '飲料設備代', 'deduction', 'daily', 'attendance_days', NULL, 'days', '', 30.00, 1),
-- 事業所3: 未来オアシス
('44444444-4444-4444-4444-444444444401', '44444444-4444-4444-4444-444444444444', '精勤手当', 'allowance', 'monthly', 'attendance_days', 15.00, 'days', 'gte', 3000.00, 0),
('44444444-4444-4444-4444-444444444402', '44444444-4444-4444-4444-444444444444', '皆勤手当', 'allowance', 'monthly', 'attendance_days', 20.00, 'days', 'gte', 2000.00, 1),
('44444444-4444-4444-4444-444444444403', '44444444-4444-4444-4444-444444444444', '昼食代', 'deduction', 'daily', 'meal_count', NULL, 'times', '', 200.00, 0),
('44444444-4444-4444-4444-444444444404', '44444444-4444-4444-4444-444444444444', '飲料設備代', 'deduction', 'daily', 'attendance_days', NULL, 'days', '', 30.00, 1)
ON CONFLICT (id) DO UPDATE SET
  office_id = EXCLUDED.office_id,
  name = EXCLUDED.name,
  item_category = EXCLUDED.item_category,
  occurrence_type = EXCLUDED.occurrence_type,
  calc_trigger_basis = EXCLUDED.calc_trigger_basis,
  threshold_value = EXCLUDED.threshold_value,
  threshold_unit = EXCLUDED.threshold_unit,
  threshold_operator = EXCLUDED.threshold_operator,
  unit_price = EXCLUDED.unit_price,
  sort_order = EXCLUDED.sort_order;

-- 4.05 工賃基準日設定 (wage_closing_settings)
INSERT INTO public.wage_closing_settings (id, office_id, closing_day, payment_month_type, payment_day, average_wage_calc_basis, valid_from, valid_to) VALUES
('c1111111-2222-42ea-800b-5e476066c581', '22222222-2222-2222-2222-222222222222', 25, 'next', 10, 'payment_date', '2024-04-01', NULL),
('c1111111-3333-42ea-800b-5e476066c581', '33333333-3333-3333-3333-333333333333', 99, 'next', 15, 'payment_date', '2024-04-01', NULL),
('c1111111-4444-42ea-800b-5e476066c581', '44444444-4444-4444-4444-444444444444', 20, 'current', 28, 'payment_date', '2024-04-01', NULL)
ON CONFLICT (office_id, valid_from) DO UPDATE SET
  closing_day = EXCLUDED.closing_day,
  payment_month_type = EXCLUDED.payment_month_type,
  payment_day = EXCLUDED.payment_day,
  average_wage_calc_basis = EXCLUDED.average_wage_calc_basis;

-- 4.06 給与基準日設定 (salary_closing_settings)
INSERT INTO public.salary_closing_settings (id, office_id, closing_day, payment_month_type, payment_day, valid_from, valid_to) VALUES
('d1111111-2222-42ea-800b-5e476066c581', '22222222-2222-2222-2222-222222222222', 20, 'next', 5, '2024-04-01', NULL),
('d1111111-3333-42ea-800b-5e476066c581', '33333333-3333-3333-3333-333333333333', 99, 'next', 25, '2024-04-01', NULL),
('d1111111-4444-42ea-800b-5e476066c581', '44444444-4444-4444-4444-444444444444', 15, 'current', 25, '2024-04-01', NULL)
ON CONFLICT (office_id, valid_from) DO UPDATE SET
  closing_day = EXCLUDED.closing_day,
  payment_month_type = EXCLUDED.payment_month_type,
  payment_day = EXCLUDED.payment_day;

-- 4.1 積立金項目マスタ (reserve_items)
INSERT INTO public.reserve_items (id, office_id, name, calc_type, fixed_amount, fixed_rate, transfer_in_month_type, transfer_in_day, transfer_out_month_type, transfer_out_day, initial_balance) VALUES
('77777777-7777-7777-7777-777777777777', '22222222-2222-2222-2222-222222222222', '工賃変動積立金', 'fixed_amount', 1000.00, 0.00, 'next', 99, 'next', 99, 0.00),
('77777777-7777-7777-7777-777777777778', '22222222-2222-2222-2222-222222222222', '設備等修繕維持積立金', 'fixed_amount', 500.00, 0.00, 'next', 99, 'next', 99, 0.00),
('77777777-3333-7777-7777-777777777777', '33333333-3333-3333-3333-333333333333', '工賃変動積立金', 'fixed_amount', 2000.00, 0.00, 'next', 99, 'next', 99, 0.00),
('77777777-3333-7777-7777-777777777778', '33333333-3333-3333-3333-333333333333', '設備等修繕維持積立金', 'fixed_amount', 500.00, 0.00, 'next', 99, 'next', 99, 0.00),
('77777777-4444-7777-7777-777777777777', '44444444-4444-4444-4444-444444444444', '工賃変動積立金', 'fixed_amount', 3000.00, 0.00, 'next', 99, 'next', 99, 0.00),
('77777777-4444-7777-7777-777777777778', '44444444-4444-4444-4444-444444444444', '設備等修繕維持積立金', 'fixed_amount', 2500.00, 0.00, 'next', 99, 'next', 99, 0.00)
ON CONFLICT (id) DO UPDATE SET
  calc_type = EXCLUDED.calc_type,
  fixed_amount = EXCLUDED.fixed_amount,
  fixed_rate = EXCLUDED.fixed_rate,
  transfer_in_month_type = EXCLUDED.transfer_in_month_type,
  transfer_in_day = EXCLUDED.transfer_in_day,
  transfer_out_month_type = EXCLUDED.transfer_out_month_type,
  transfer_out_day = EXCLUDED.transfer_out_day,
  initial_balance = EXCLUDED.initial_balance;

-- 5. 職員マスタ (staffs)
INSERT INTO public.staffs (id, user_id, code, name, yomigana) VALUES
('563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', 'S-000001', '相澤翔太', 'あいざわしょうた'),
('de2d336b-254d-4af7-8e49-5acbda340e67', 'de2d336b-254d-4af7-8e49-5acbda340e67', 'S-000002', '井上結衣', 'いのうえゆい'),
('5ff5e55e-186f-43ce-84d2-aa751d8341b5', '5ff5e55e-186f-43ce-84d2-aa751d8341b5', 'S-000003', '上田拓海', 'うえだたくみ')
ON CONFLICT (id) DO UPDATE SET
  user_id = EXCLUDED.user_id,
  code = EXCLUDED.code,
  name = EXCLUDED.name,
  yomigana = EXCLUDED.yomigana;

-- 5.1 職員資格割当 (staff_qualification_settings)
INSERT INTO public.staff_qualification_settings (id, staff_id, qualification_id, license_number, acquired_on, valid_until, is_primary) VALUES
('55555555-1111-0000-0000-000000000001', '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', '22222222-0000-0000-0000-000000000001', 'SVR-2020-001', '2020-04-01', NULL, true),
('55555555-1111-0000-0000-000000000002', '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', '22222222-0000-0000-0000-000000000003', 'SW-2015-1234', '2015-03-31', NULL, false),
('55555555-1111-0000-0000-000000000003', 'de2d336b-254d-4af7-8e49-5acbda340e67', '22222222-0000-0000-0000-000000000004', 'PSW-2018-5678', '2018-03-31', NULL, true),
('55555555-1111-0000-0000-000000000004', '5ff5e55e-186f-43ce-84d2-aa751d8341b5', '22222222-0000-0000-0000-000000000011', NULL, '2021-04-01', NULL, true),
('55555555-1111-0000-0000-000000000005', '5ff5e55e-186f-43ce-84d2-aa751d8341b5', '22222222-0000-0000-0000-000000000012', NULL, '2021-04-01', NULL, false)
ON CONFLICT (id) DO UPDATE SET
  staff_id = EXCLUDED.staff_id,
  qualification_id = EXCLUDED.qualification_id,
  license_number = EXCLUDED.license_number,
  acquired_on = EXCLUDED.acquired_on,
  valid_until = EXCLUDED.valid_until,
  is_primary = EXCLUDED.is_primary;

-- 5.2.1 事業所職員割当概要 (office_staff_setting_summaries)
INSERT INTO public.office_staff_setting_summaries (id, office_id, valid_from, valid_to) VALUES
('77777777-1111-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222', '2024-04-01', NULL),
('77777777-1111-0000-0000-000000000002', '33333333-3333-3333-3333-333333333333', '2024-04-01', NULL),
('77777777-1111-0000-0000-000000000003', '44444444-4444-4444-4444-444444444444', '2024-04-01', NULL)
ON CONFLICT (id) DO UPDATE SET
  valid_from = EXCLUDED.valid_from,
  valid_to = EXCLUDED.valid_to;

-- 5.2.2 事業所職員割当詳細 (office_staff_setting_details)
INSERT INTO public.office_staff_setting_details (id, summary_id, staff_id) VALUES
-- 相澤翔太 (S-000001): WS未来, 未来ワークス
('77777777-2222-0000-0000-000000000001', '77777777-1111-0000-0000-000000000001', '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa'),
('77777777-3333-0000-0000-000000000001', '77777777-1111-0000-0000-000000000002', '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa'),
-- 井上結衣 (S-000002): WS未来
('77777777-2222-0000-0000-000000000002', '77777777-1111-0000-0000-000000000001', 'de2d336b-254d-4af7-8e49-5acbda340e67'),
-- 上田拓海 (S-000003): 未来ワークス, 未来オアシス
('77777777-3333-0000-0000-000000000002', '77777777-1111-0000-0000-000000000002', '5ff5e55e-186f-43ce-84d2-aa751d8341b5'),
('77777777-4444-0000-0000-000000000001', '77777777-1111-0000-0000-000000000003', '5ff5e55e-186f-43ce-84d2-aa751d8341b5')
ON CONFLICT (id) DO UPDATE SET
  summary_id = EXCLUDED.summary_id,
  staff_id = EXCLUDED.staff_id;

-- 6. 工賃単価項目マスタ (wage_rate_items)
INSERT INTO public.wage_rate_items (id, office_id, wage, description, sort_order) VALUES
('a1b2c3d4-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222', 100, '新人レベル', 0),
('a1b2c3d4-0000-0000-0000-000000000002', '22222222-2222-2222-2222-222222222222', 250, '中堅レベル', 1),
('a1b2c3d4-0000-0000-0000-000000000003', '22222222-2222-2222-2222-222222222222', 500, 'ベテランレベル', 2),
('a1b2c3d4-3333-0000-0000-000000000001', '33333333-3333-3333-3333-333333333333', 120, 'ステップ1（見習い）', 0),
('a1b2c3d4-3333-0000-0000-000000000002', '33333333-3333-3333-3333-333333333333', 300, 'ステップ2（標準作業）', 1),
('a1b2c3d4-3333-0000-0000-000000000003', '33333333-3333-3333-3333-333333333333', 450, 'ステップ3（熟練作業）', 2),
('a1b2c3d4-4444-0000-0000-000000000001', '44444444-4444-4444-4444-444444444444', 400, '専門クリエイティブ単価', 0),
('a1b2c3d4-4444-0000-0000-000000000002', '44444444-4444-4444-4444-444444444444', 800, '高度制作単価', 1)
ON CONFLICT (id) DO UPDATE SET
  office_id = EXCLUDED.office_id,
  wage = EXCLUDED.wage,
  description = EXCLUDED.description,
  sort_order = EXCLUDED.sort_order;

-- 7. 利用者マスタ & 事業所割当 (members / office_member_settings)
INSERT INTO public.members (id, user_id, code, name, yomigana) VALUES
('b362ad61-3ab9-42b3-a53c-1b77f985b85a', 'b362ad61-3ab9-42b3-a53c-1b77f985b85a', 'M-000001', '江口春奈', 'えぐちはるな'),
('e98c7634-1eb3-4e42-b062-841f39c043e0', 'e98c7634-1eb3-4e42-b062-841f39c043e0', 'M-000002', '大西智也', 'おおにしともや'),
('a1b2c3d4-e5f6-7890-1234-56789abcdef0', 'a1b2c3d4-e5f6-7890-1234-56789abcdef0', 'M-000003', '佐藤健太', 'さとうけんた'),
('f0e9d8c7-b6a5-4321-0987-6543210fedc2', 'f0e9d8c7-b6a5-4321-0987-6543210fedc2', 'M-000004', '高橋結衣', 'たかはしゆい'),
('c5555555-5555-5555-5555-555555555555', 'c5555555-5555-5555-5555-555555555555', 'M-000005', '渡辺修', 'わたなべおさむ'),
('c6666666-6666-6666-6666-666666666666', 'c6666666-6666-6666-6666-666666666666', 'M-000006', '小林さくら', 'こばやしさくら')
ON CONFLICT (id) DO UPDATE SET
  user_id = EXCLUDED.user_id,
  code = EXCLUDED.code,
  name = EXCLUDED.name,
  yomigana = EXCLUDED.yomigana;

-- 7.2.1 事業所利用者割当概要 (office_member_setting_summaries)
INSERT INTO public.office_member_setting_summaries (id, office_id, valid_from, valid_to) VALUES
('88888888-1111-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222', '2024-04-01', NULL),
('88888888-1111-0000-0000-000000000002', '33333333-3333-3333-3333-333333333333', '2024-04-01', NULL),
('88888888-1111-0000-0000-000000000003', '44444444-4444-4444-4444-444444444444', '2024-04-01', NULL)
ON CONFLICT (id) DO UPDATE SET
  valid_from = EXCLUDED.valid_from,
  valid_to = EXCLUDED.valid_to;

-- 7.2.2 事業所利用者割当詳細 (office_member_setting_details)
INSERT INTO public.office_member_setting_details (summary_id, member_id) VALUES
('88888888-1111-0000-0000-000000000001', 'b362ad61-3ab9-42b3-a53c-1b77f985b85a'),
('88888888-1111-0000-0000-000000000001', 'e98c7634-1eb3-4e42-b062-841f39c043e0'),
('88888888-1111-0000-0000-000000000002', 'a1b2c3d4-e5f6-7890-1234-56789abcdef0'),
('88888888-1111-0000-0000-000000000002', 'f0e9d8c7-b6a5-4321-0987-6543210fedc2'),
('88888888-1111-0000-0000-000000000003', 'c5555555-5555-5555-5555-555555555555'),
('88888888-1111-0000-0000-000000000003', 'c6666666-6666-6666-6666-666666666666')
ON CONFLICT (summary_id, member_id) DO NOTHING;

INSERT INTO public.member_recipient_certificates (id, member_id, certificate_number, issuing_municipality, income_category, copayment_limit_amount, disability_support_class, copayment_management_type, copayment_office_id, copayment_office_code, copayment_office_name, valid_from, valid_to, remarks) VALUES
('99000000-0000-0000-0000-000000000001', 'b362ad61-3ab9-42b3-a53c-1b77f985b85a', '1234567890', '横浜市中区', 'low_income', 0, 'class_2', 'self_internal', '22222222-2222-2222-2222-222222222222', NULL, '', '2025-04-01', '2027-03-31', '継続申請済み'),
('99000000-0000-0000-0000-000000000002', 'b362ad61-3ab9-42b3-a53c-1b77f985b85a', '1234567890', '横浜市中区', 'low_income', 0, 'class_2', 'self_internal', '22222222-2222-2222-2222-222222222222', NULL, '', '2024-04-01', '2025-03-31', '前年度更新分'),
('99000000-0000-0000-0000-000000000003', 'e98c7634-1eb3-4e42-b062-841f39c043e0', '9876543210', '川崎市川崎区', 'general_1', 9300, 'class_1', 'other', NULL, '1410100001', 'ワークステーションみらい', '2025-04-01', '2027-03-31', '他法人上限額管理'),
('99000000-0000-0000-0000-000000000012', 'e98c7634-1eb3-4e42-b062-841f39c043e0', '9876543210', '川崎市川崎区', 'general_1', 9300, 'class_1', 'other', NULL, '1410100001', 'ワークステーションみらい', '2024-04-01', '2025-03-31', '前年度更新分'),
('99000000-0000-0000-0000-000000000004', 'a1b2c3d4-e5f6-7890-1234-56789abcdef0', '1122334455', '東京都千代田区', 'welfare', 0, 'none', 'none', NULL, NULL, '', '2025-04-01', '2027-03-31', '新規支給決定'),
('99000000-0000-0000-0000-000000000005', 'f0e9d8c7-b6a5-4321-0987-6543210fedc2', '5566778899', '東京都世田谷区', 'general_2', 37200, 'class_3', 'self_internal', '33333333-3333-3333-3333-333333333333', NULL, '', '2025-04-01', '2027-03-31', '自法人にて上限管理実施'),
('99000000-0000-0000-0000-000000000006', 'c5555555-5555-5555-5555-555555555555', '6677889900', '東京都新宿区', 'low_income', 0, 'class_1', 'self_internal', '44444444-4444-4444-4444-444444444444', NULL, '', '2025-04-01', '2027-03-31', '新規決定'),
('99000000-0000-0000-0000-000000000007', 'c6666666-6666-6666-6666-666666666666', '7788990011', '東京都渋谷区', 'general_1', 9300, 'class_2', 'self_internal', '44444444-4444-4444-4444-444444444444', NULL, '', '2025-04-01', '2027-03-31', '新規決定')
ON CONFLICT (id) DO UPDATE SET
  member_id = EXCLUDED.member_id,
  certificate_number = EXCLUDED.certificate_number,
  issuing_municipality = EXCLUDED.issuing_municipality,
  income_category = EXCLUDED.income_category,
  copayment_limit_amount = EXCLUDED.copayment_limit_amount,
  disability_support_class = EXCLUDED.disability_support_class,
  copayment_management_type = EXCLUDED.copayment_management_type,
  copayment_office_id = EXCLUDED.copayment_office_id,
  copayment_office_code = EXCLUDED.copayment_office_code,
  copayment_office_name = EXCLUDED.copayment_office_name,
  valid_from = EXCLUDED.valid_from,
  valid_to = EXCLUDED.valid_to,
  remarks = EXCLUDED.remarks;

-- 7.2 利用者個別支援計画 (member_support_plans)
INSERT INTO public.member_support_plans (id, member_id, valid_from, valid_to, is_delivered, remarks) VALUES
('99100000-0000-0000-0000-000000000001', 'b362ad61-3ab9-42b3-a53c-1b77f985b85a', '2024-07-01', '2025-06-30', true, '初回計画作成・交付済'),
('99100000-0000-0000-0000-000000000002', 'b362ad61-3ab9-42b3-a53c-1b77f985b85a', '2025-07-01', NULL, true, '更新計画作成・交付済'),
('99100000-0000-0000-0000-000000000003', 'e98c7634-1eb3-4e42-b062-841f39c043e0', '2024-07-01', '2025-06-30', true, '初回計画作成・交付済'),
('99100000-0000-0000-0000-000000000004', 'e98c7634-1eb3-4e42-b062-841f39c043e0', '2025-07-01', NULL, true, '更新計画作成・交付済'),
('99100000-0000-0000-0000-000000000005', 'a1b2c3d4-e5f6-7890-1234-56789abcdef0', '2024-07-01', NULL, true, '計画作成・交付済'),
('99100000-0000-0000-0000-000000000006', 'f0e9d8c7-b6a5-4321-0987-6543210fedc2', '2024-07-01', NULL, true, '計画作成・交付済'),
('99100000-0000-0000-0000-000000000007', 'c5555555-5555-5555-5555-555555555555', '2024-07-01', NULL, true, '計画作成・交付済'),
('99100000-0000-0000-0000-000000000008', 'c6666666-6666-6666-6666-666666666666', '2024-07-01', NULL, true, '計画作成・交付済')
ON CONFLICT (id) DO UPDATE SET
  member_id = EXCLUDED.member_id,
  valid_from = EXCLUDED.valid_from,
  valid_to = EXCLUDED.valid_to,
  is_delivered = EXCLUDED.is_delivered,
  remarks = EXCLUDED.remarks;

-- 8. 利用者工賃単価割当 (member_wage_settings)
INSERT INTO public.member_wage_settings (id, member_id, wage_rate_id, start_period, end_period, remarks) VALUES
('98000000-0000-0000-0000-000000000001', 'b362ad61-3ab9-42b3-a53c-1b77f985b85a', 'a1b2c3d4-0000-0000-0000-000000000001', '2026-01', NULL, '利用開始時基本単価設定（新人レベル）'),
('98000000-0000-0000-0000-000000000002', 'e98c7634-1eb3-4e42-b062-841f39c043e0', 'a1b2c3d4-0000-0000-0000-000000000001', '2025-04', '2025-12', '初期設定（新人レベル）'),
('98000000-0000-0000-0000-000000000003', 'e98c7634-1eb3-4e42-b062-841f39c043e0', 'a1b2c3d4-0000-0000-0000-000000000002', '2026-01', NULL, '2026年度評価見直しによる昇給（中堅レベル）'),
('98000000-0000-0000-0000-000000000004', 'a1b2c3d4-e5f6-7890-1234-56789abcdef0', 'a1b2c3d4-3333-0000-0000-000000000001', '2025-04', '2025-12', '初期ステップ（見習い）'),
('98000000-0000-0000-0000-000000000005', 'a1b2c3d4-e5f6-7890-1234-56789abcdef0', 'a1b2c3d4-3333-0000-0000-000000000002', '2026-01', NULL, 'ステップアップ評価認定（標準作業）'),
('98000000-0000-0000-0000-000000000006', 'f0e9d8c7-b6a5-4321-0987-6543210fedc2', 'a1b2c3d4-3333-0000-0000-000000000003', '2026-01', NULL, 'ステップ3熟練作業者単価適用'),
('98000000-0000-0000-0000-000000000007', 'c5555555-5555-5555-5555-555555555555', 'a1b2c3d4-4444-0000-0000-000000000001', '2026-01', NULL, 'Web制作専門単価適用'),
('98000000-0000-0000-0000-000000000008', 'c6666666-6666-6666-6666-666666666666', 'a1b2c3d4-4444-0000-0000-000000000002', '2026-01', NULL, '高度デザイン制作単価適用')
ON CONFLICT (id) DO UPDATE SET
  member_id = EXCLUDED.member_id,
  wage_rate_id = EXCLUDED.wage_rate_id,
  start_period = EXCLUDED.start_period,
  end_period = EXCLUDED.end_period,
  remarks = EXCLUDED.remarks;

-- 9. 取引先マスタ (partners)
INSERT INTO public.partners (id, code, name, yomigana, is_customer, is_subcontractor, is_other, customer_payment_month_type, customer_payment_day, subcontractor_payment_month_type, subcontractor_payment_day) VALUES 
('73ab0c05-9915-4894-a083-6bccf7a66d2a', 'C-000001', '株式会社テクノソリューションズ', 'かぶしきがいしゃてくのそりゅーしょんず', true, false, false, 'next', 99, NULL, NULL),
('bac1fb37-abfa-4eb3-9454-d72fb7b3b7e8', 'C-000002', 'グローバルインダストリー株式会社', 'ぐろーばるいんだすとりーかぶしきがいしゃ', true, true, false, 'next', 99, 'next', 99),
('0ff5f11e-b752-4b06-aaab-86984a67eec7', 'C-000003', '合同会社イノベーションラボ', 'ごうどうがいしゃいのべーしょんらぼ', false, true, false, NULL, NULL, 'next', 99)
ON CONFLICT (id) DO UPDATE SET
  customer_payment_month_type = EXCLUDED.customer_payment_month_type,
  customer_payment_day = EXCLUDED.customer_payment_day,
  subcontractor_payment_month_type = EXCLUDED.subcontractor_payment_month_type,
  subcontractor_payment_day = EXCLUDED.subcontractor_payment_day;

-- 9.1 取引先担当者マスタ (partner_contacts)
INSERT INTO public.partner_contacts (id, partner_id, name, yomigana, department, position) VALUES
('c1000000-0000-0000-0000-000000000001', '73ab0c05-9915-4894-a083-6bccf7a66d2a', '佐々木凛', 'ささき りん', '営業部', '部長'),
('c1000000-0000-0000-0000-000000000002', '73ab0c05-9915-4894-a083-6bccf7a66d2a', '高橋健太', 'たかはし けんた', '開発部', '課長'),
('c2000000-0000-0000-0000-000000000001', 'bac1fb37-abfa-4eb3-9454-d72fb7b3b7e8', '清水蒼', 'しみず あおい', '購買部', '主任'),
('c2000000-0000-0000-0000-000000000002', 'bac1fb37-abfa-4eb3-9454-d72fb7b3b7e8', '渡辺裕樹', 'わたなべ ひろき', '総務部', '係長'),
('c3000000-0000-0000-0000-000000000001', '0ff5f11e-b752-4b06-aaab-86984a67eec7', '杉山結愛', 'すぎやま ゆあ', '企画部', 'マネージャー')
ON CONFLICT (id) DO UPDATE SET
  partner_id = EXCLUDED.partner_id,
  name = EXCLUDED.name,
  yomigana = EXCLUDED.yomigana,
  department = EXCLUDED.department,
  position = EXCLUDED.position;

-- 10. スキルカテゴリ・項目マスタ (skill_categories / skill_items / skill_level_items)
INSERT INTO public.skill_categories (id, office_id, name, description, sort_order) VALUES
-- 事業所1: ワークステーション未来
('55555555-1111-4444-8888-000000000001', '22222222-2222-2222-2222-222222222222', 'IT・インフラ構築', 'ネットワーク、サーバー、セキュリティ等に関するスキル', 0),
('55555555-1111-4444-8888-000000000002', '22222222-2222-2222-2222-222222222222', 'ソフトウェア開発', 'フロントエンド、バックエンド、データベース等に関するスキル', 1),
('55555555-1111-4444-8888-000000000003', '22222222-2222-2222-2222-222222222222', 'セキュリティ・監査', '情報セキュリティの評価・監査および脆弱性診断に関するスキル', 2),
('55555555-1111-4444-8888-000000000004', '22222222-2222-2222-2222-222222222222', '店舗・販売業務', 'パン製造および店舗での接客・販売業務に関するスキル', 3),
-- 事業所2: 未来ワークスあすか
('55555555-2222-4444-8888-000000000001', '33333333-3333-3333-3333-333333333333', '事務・軽作業', 'PCデータ入力、印刷製本、封入梱包等の事務補助・軽作業スキル', 0),
('55555555-2222-4444-8888-000000000002', '33333333-3333-3333-3333-333333333333', '施設作業・手業', 'ハンドメイドクラフト制作、農作業、清掃等の作業スキル', 1),
-- 事業所3: 未来オアシス
('55555555-3333-4444-8888-000000000001', '44444444-4444-4444-4444-444444444444', 'Web・デザイン', 'Webサイト制作、WebライティングおよびSNSマーケティングに関するスキル', 0),
('55555555-3333-4444-8888-000000000002', '44444444-4444-4444-4444-444444444444', 'デジタルコンテンツ制作', '動画編集および3D CADモデリングに関するスキル', 1)
ON CONFLICT (id) DO UPDATE SET
  office_id = EXCLUDED.office_id,
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  sort_order = EXCLUDED.sort_order;

INSERT INTO public.skill_items (id, office_id, category_id, name, description, sort_order) VALUES
-- 事業所1: ワークステーション未来
('ec4310ed-27ab-4cb7-a13a-8c937bfc2a42', '22222222-2222-2222-2222-222222222222', '55555555-1111-4444-8888-000000000001', 'ネットワーク設計', 'ネットワーク構成の設計・構築', 0),
('817f8df7-05bc-4610-8a37-9609ff4ae89d', '22222222-2222-2222-2222-222222222222', '55555555-1111-4444-8888-000000000001', 'Cisco', 'Cisco製ネットワーク機器の設定・管理', 1),
('f3b0d9b2-ab80-48e1-abf2-7f7b6653b6d2', '22222222-2222-2222-2222-222222222222', '55555555-1111-4444-8888-000000000001', 'Linux', 'Linuxサーバーの構築・運用', 2),
('8172c05b-207d-4ca4-82e5-c8e51328accc', '22222222-2222-2222-2222-222222222222', '55555555-1111-4444-8888-000000000001', 'Windows Server', 'Windows Serverの構築・運用', 3),
('676fa8f0-b4d8-4035-ae3f-de391ece3a63', '22222222-2222-2222-2222-222222222222', '55555555-1111-4444-8888-000000000002', 'React', 'Reactによるフロントエンド開発', 0),
('38eb7141-55bd-43d0-a6a5-7d028233eb17', '22222222-2222-2222-2222-222222222222', '55555555-1111-4444-8888-000000000002', 'TypeScript', 'TypeScriptによる静的型付け', 1),
('9322b5f6-fbb0-4a6e-a365-b814fbca7d49', '22222222-2222-2222-2222-222222222222', '55555555-1111-4444-8888-000000000002', 'Figma', 'Figmaを用いたUI/UXデザイン', 2),
('3beb5767-f4b8-4c92-a9b8-be10e94ac7d6', '22222222-2222-2222-2222-222222222222', '55555555-1111-4444-8888-000000000002', 'Oracle', 'Oracle Databaseの設計・運用', 3),
('740001dd-4b33-4d53-8b05-f08d178a408c', '22222222-2222-2222-2222-222222222222', '55555555-1111-4444-8888-000000000002', 'PL/SQL', 'PL/SQLによるデータベースプログラミング', 4),
('baf4f0c2-954d-46ac-a3e4-a0ad211155c8', '22222222-2222-2222-2222-222222222222', '55555555-1111-4444-8888-000000000002', 'Python', 'Pythonによるバックエンド開発・データ処理', 5),
('074ce5ed-005a-4a3d-8681-a9eed17c4986', '22222222-2222-2222-2222-222222222222', '55555555-1111-4444-8888-000000000003', 'セキュリティ監査', '情報セキュリティの監査・評価', 0),
('f0624c11-e56b-4267-a730-75dd6980b578', '22222222-2222-2222-2222-222222222222', '55555555-1111-4444-8888-000000000003', 'ペネトレーションテスト', 'システムへの侵入テスト', 1),
('128b9cc4-7e82-4f3b-b2ab-94f83b1c67d3', '22222222-2222-2222-2222-222222222222', '55555555-1111-4444-8888-000000000004', '製パン技術', 'パンの製造および関連技術', 0),
('874c9f1a-5d6b-4e2c-9a3e-781f2a5b0c9d', '22222222-2222-2222-2222-222222222222', '55555555-1111-4444-8888-000000000004', '接客・販売', '店舗での接客、販売業務全般', 1),
-- 事業所2: 未来ワークスあすか
('ec4310ed-3333-4cb7-a13a-8c937bfc2a42', '33333333-3333-3333-3333-333333333333', '55555555-2222-4444-8888-000000000001', 'データ入力・タイピング', 'PCを用いたデータ入力および確認作業', 0),
('817f8df7-3333-4610-8a37-9609ff4ae89d', '33333333-3333-3333-3333-333333333333', '55555555-2222-4444-8888-000000000001', '印刷・製本作業', 'チラシ・冊子の印刷および製本仕上げ', 1),
('f3b0d9b2-3333-48e1-abf2-7f7b6653b6d2', '33333333-3333-3333-3333-333333333333', '55555555-2222-4444-8888-000000000002', 'クラフト・手芸制作', 'ハンドメイド雑貨やアクセサリーの制作', 0),
('8172c05b-3333-4ca4-82e5-c8e51328accc', '33333333-3333-3333-3333-333333333333', '55555555-2222-4444-8888-000000000002', '農作物栽培・収穫', '自主農園での野菜・ハーブの栽培と収穫', 1),
('676fa8f0-3333-4035-ae3f-de391ece3a63', '33333333-3333-3333-3333-333333333333', '55555555-2222-4444-8888-000000000002', '施設内清掃・除菌', '施設内および提携事業所の日常清掃作業', 2),
('38eb7141-3333-43d0-a6a5-7d028233eb17', '33333333-3333-3333-3333-333333333333', '55555555-2222-4444-8888-000000000001', 'DM封入・梱包発送', 'DMチラシの封入、封かん、ラベル貼り作業', 2),
-- 事業所3: 未来オアシス
('ec4310ed-4444-4cb7-a13a-8c937bfc2a42', '44444444-4444-4444-4444-444444444444', '55555555-3333-4444-8888-000000000002', '動画編集 (Premiere Pro)', '動画コンテンツのカット・字幕・エフェクト編集', 0),
('817f8df7-4444-4610-8a37-9609ff4ae89d', '44444444-4444-4444-4444-444444444444', '55555555-3333-4444-8888-000000000001', 'Webデザイン (HTML/CSS)', 'Webサイトのレイアウト制作およびコーディング', 0),
('f3b0d9b2-4444-48e1-abf2-7f7b6653b6d2', '44444444-4444-4444-4444-444444444444', '55555555-3333-4444-8888-000000000001', 'Webライティング', 'SEO記事およびPR記事の執筆・ライティング', 1),
('8172c05b-4444-4ca4-82e5-c8e51328accc', '44444444-4444-4444-4444-444444444444', '55555555-3333-4444-8888-000000000001', 'SNSマーケティング', '公式SNSアカウントの投稿作成・運用管理', 2),
('676fa8f0-4444-4035-ae3f-de391ece3a63', '44444444-4444-4444-4444-444444444444', '55555555-3333-4444-8888-000000000002', '3D CADモデリング', '3Dプリンタ用CADデータの作成・修正', 1)
ON CONFLICT (id) DO UPDATE SET
  office_id = EXCLUDED.office_id,
  category_id = EXCLUDED.category_id,
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  sort_order = EXCLUDED.sort_order;

INSERT INTO public.skill_level_items (id, office_id, level_value, description) VALUES
-- 事業所1: ワークステーション未来
('e24bd35c-7833-41c3-ab5b-5136db6d75d1', '22222222-2222-2222-2222-222222222222', 1, '基本的な作業はできるが、サポートが必要'),
('cdfc7a4d-c124-41d3-98cb-fb1b15ad39bb', '22222222-2222-2222-2222-222222222222', 2, '日常的な作業を自立して行える'),
('9b139db0-a352-4f38-89c0-9dff60a4f66a', '22222222-2222-2222-2222-222222222222', 3, '他者のサポートやトラブルシューティングができる'),
-- 事業所2: 未来ワークスあすか
('e24bd35c-3333-41c3-ab5b-5136db6d75d1', '33333333-3333-3333-3333-333333333333', 1, 'スタッフの直接指導のもと作業を開始できる'),
('cdfc7a4d-3333-41c3-ab5b-5136db6d75d1', '33333333-3333-3333-3333-333333333333', 2, '作業手順書通りに正確に遂行できる'),
('9b139db0-3333-41c3-ab5b-5136db6d75d1', '33333333-3333-3333-3333-333333333333', 3, '検品・最終チェックおよび新人サポートが可能'),
-- 事業所3: 未来オアシス
('e24bd35c-4444-41c3-ab5b-5136db6d75d1', '44444444-4444-4444-4444-444444444444', 1, '基礎知識があり指示通りの制作ができる'),
('cdfc7a4d-4444-41c3-ab5b-5136db6d75d1', '44444444-4444-4444-4444-444444444444', 2, '単独で一定品質の制作物を納品できる'),
('9b139db0-4444-41c3-ab5b-5136db6d75d1', '44444444-4444-4444-4444-444444444444', 3, '高度な作品制作・ディレクションができる')
ON CONFLICT (id) DO UPDATE SET
  office_id = EXCLUDED.office_id,
  level_value = EXCLUDED.level_value,
  description = EXCLUDED.description;

-- 10.1 利用者スキル割当概要 (member_skill_setting_summaries)
INSERT INTO public.member_skill_setting_summaries (id, member_id, valid_from, valid_to) VALUES
('99999999-1111-0000-0000-000000000001', 'b362ad61-3ab9-42b3-a53c-1b77f985b85a', '2025-04-01', NULL),
('99999999-1111-0000-0000-000000000002', 'e98c7634-1eb3-4e42-b062-841f39c043e0', '2025-04-01', NULL),
('99999999-2222-0000-0000-000000000001', 'a1b2c3d4-e5f6-7890-1234-56789abcdef0', '2025-04-01', NULL),
('99999999-2222-0000-0000-000000000002', 'f0e9d8c7-b6a5-4321-0987-6543210fedc2', '2025-04-01', NULL),
('99999999-3333-0000-0000-000000000001', 'c5555555-5555-5555-5555-555555555555', '2025-04-01', NULL),
('99999999-3333-0000-0000-000000000002', 'c6666666-6666-6666-6666-666666666666', '2025-04-01', NULL)
ON CONFLICT (id) DO UPDATE SET
  member_id = EXCLUDED.member_id,
  valid_from = EXCLUDED.valid_from,
  valid_to = EXCLUDED.valid_to;

-- 10.2 利用者スキル割当詳細 (member_skill_setting_details)
INSERT INTO public.member_skill_setting_details (summary_id, skill_id, skill_level_id) VALUES
-- 江口春奈 (WS未来)
('99999999-1111-0000-0000-000000000001', 'ec4310ed-27ab-4cb7-a13a-8c937bfc2a42', 'cdfc7a4d-c124-41d3-98cb-fb1b15ad39bb'),
('99999999-1111-0000-0000-000000000001', '817f8df7-05bc-4610-8a37-9609ff4ae89d', '9b139db0-a352-4f38-89c0-9dff60a4f66a'),
('99999999-1111-0000-0000-000000000001', '676fa8f0-b4d8-4035-ae3f-de391ece3a63', 'e24bd35c-7833-41c3-ab5b-5136db6d75d1'),
-- 大西智也 (WS未来)
('99999999-1111-0000-0000-000000000002', 'f3b0d9b2-ab80-48e1-abf2-7f7b6653b6d2', '9b139db0-a352-4f38-89c0-9dff60a4f66a'),
('99999999-1111-0000-0000-000000000002', '8172c05b-207d-4ca4-82e5-c8e51328accc', 'cdfc7a4d-c124-41d3-98cb-fb1b15ad39bb'),
('99999999-1111-0000-0000-000000000002', '38eb7141-55bd-43d0-a6a5-7d028233eb17', 'cdfc7a4d-c124-41d3-98cb-fb1b15ad39bb'),
-- 佐藤健太 (未来ワークス)
('99999999-2222-0000-0000-000000000001', 'ec4310ed-3333-4cb7-a13a-8c937bfc2a42', 'cdfc7a4d-3333-41c3-ab5b-5136db6d75d1'),
('99999999-2222-0000-0000-000000000001', '817f8df7-3333-4610-8a37-9609ff4ae89d', '9b139db0-3333-41c3-ab5b-5136db6d75d1'),
-- 高橋結衣 (未来ワークス)
('99999999-2222-0000-0000-000000000002', 'f3b0d9b2-3333-48e1-abf2-7f7b6653b6d2', '9b139db0-3333-41c3-ab5b-5136db6d75d1'),
('99999999-2222-0000-0000-000000000002', '38eb7141-3333-43d0-a6a5-7d028233eb17', 'cdfc7a4d-3333-41c3-ab5b-5136db6d75d1'),
-- 渡辺修 (未来オアシス)
('99999999-3333-0000-0000-000000000001', '817f8df7-4444-4610-8a37-9609ff4ae89d', 'cdfc7a4d-4444-41c3-ab5b-5136db6d75d1'),
('99999999-3333-0000-0000-000000000001', 'f3b0d9b2-4444-48e1-abf2-7f7b6653b6d2', '9b139db0-4444-41c3-ab5b-5136db6d75d1'),
-- 小林さくら (未来オアシス)
('99999999-3333-0000-0000-000000000002', 'ec4310ed-4444-4cb7-a13a-8c937bfc2a42', 'cdfc7a4d-4444-41c3-ab5b-5136db6d75d1'),
('99999999-3333-0000-0000-000000000002', '676fa8f0-4444-4035-ae3f-de391ece3a63', 'e24bd35c-4444-41c3-ab5b-5136db6d75d1')
ON CONFLICT (summary_id, skill_id) DO UPDATE SET
  skill_level_id = EXCLUDED.skill_level_id;

-- 11. 案件 & タスク (projects / project_tasks)
INSERT INTO public.projects (id, office_id, name, code, project_type, start_date, end_date) VALUES 
('00000000-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222', 'その他', 'P-000000', 'other', '2024-04-01', NULL) 
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.project_tasks (id, project_id, name) VALUES 
('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', 'その他作業') 
ON CONFLICT (id) DO NOTHING;

-- 事業所1 (WS未来) 案件
INSERT INTO public.projects (id, office_id, name, code, client_id, project_type, settlement_year_month, start_date, end_date) VALUES 
('418efd88-75c7-4b89-8fe9-f1fb40fc3f6d', '22222222-2222-2222-2222-222222222222', '本社オフィスネットワーク構築', 'P-000001', '73ab0c05-9915-4894-a083-6bccf7a66d2a', 'one-off', '2026-10', '2026-10-01', '2026-10-31'),
('d8c0b5c1-1e3c-4c7b-b384-5f5a8947f631', '22222222-2222-2222-2222-222222222222', 'パンの販売・カフェ運営', 'P-000005', NULL, 'ongoing', NULL, '2024-04-01', NULL) 
ON CONFLICT (id) DO UPDATE SET
  office_id = EXCLUDED.office_id,
  name = EXCLUDED.name,
  code = EXCLUDED.code,
  client_id = EXCLUDED.client_id,
  project_type = EXCLUDED.project_type,
  settlement_year_month = EXCLUDED.settlement_year_month,
  start_date = EXCLUDED.start_date,
  end_date = EXCLUDED.end_date;

INSERT INTO public.project_tasks (id, project_id, name, assignee_type, is_completed, completed_at) VALUES 
('aaceaea1-43df-42c1-bfc6-1794a4eb9e16', '418efd88-75c7-4b89-8fe9-f1fb40fc3f6d', '要件定義', 'internal', true, '2026-10-10 17:00:00+09'),
('3334e7a8-684e-4695-a503-5cccdc2b0e50', '418efd88-75c7-4b89-8fe9-f1fb40fc3f6d', '基本・詳細設計', 'external', true, '2026-10-15 17:00:00+09'),
('8daa6b8b-ddb2-462a-9594-1738f004832f', '418efd88-75c7-4b89-8fe9-f1fb40fc3f6d', '構築・テスト', 'internal', true, '2026-10-25 17:00:00+09'),
('e2d4d8c2-3f1a-4d9c-a123-1b94d1f0e21a', 'd8c0b5c1-1e3c-4c7b-b384-5f5a8947f631', '製造業務', 'internal', false, NULL),
('1b8d2b7a-9a6c-4f5c-8b1a-2e3d4f5a6b7c', 'd8c0b5c1-1e3c-4c7b-b384-5f5a8947f631', '販売・接客業務', 'internal', false, NULL)
ON CONFLICT (id) DO UPDATE SET
  project_id = EXCLUDED.project_id,
  name = EXCLUDED.name,
  assignee_type = EXCLUDED.assignee_type,
  is_completed = EXCLUDED.is_completed,
  completed_at = EXCLUDED.completed_at;

INSERT INTO public.task_assignee_settings (task_id, member_id, staff_id, client_id, assignee_type) VALUES 
('aaceaea1-43df-42c1-bfc6-1794a4eb9e16', 'b362ad61-3ab9-42b3-a53c-1b77f985b85a', NULL, NULL, 'member'),
('aaceaea1-43df-42c1-bfc6-1794a4eb9e16', NULL, '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', NULL, 'staff'),
('3334e7a8-684e-4695-a503-5cccdc2b0e50', NULL, NULL, '0ff5f11e-b752-4b06-aaab-86984a67eec7', 'outsource'),
('8daa6b8b-ddb2-462a-9594-1738f004832f', 'e98c7634-1eb3-4e42-b062-841f39c043e0', NULL, NULL, 'member'),
('8daa6b8b-ddb2-462a-9594-1738f004832f', NULL, 'de2d336b-254d-4af7-8e49-5acbda340e67', NULL, 'staff'),
('e2d4d8c2-3f1a-4d9c-a123-1b94d1f0e21a', 'b362ad61-3ab9-42b3-a53c-1b77f985b85a', NULL, NULL, 'member'),
('1b8d2b7a-9a6c-4f5c-8b1a-2e3d4f5a6b7c', 'e98c7634-1eb3-4e42-b062-841f39c043e0', NULL, NULL, 'member')
ON CONFLICT DO NOTHING;

-- 事業所2 (未来ワークス) 案件
INSERT INTO public.projects (id, office_id, name, code, client_id, project_type, settlement_year_month, start_date, end_date) VALUES 
('52532aea-8f77-478e-ae37-c0ef57ee5cf5', '33333333-3333-3333-3333-333333333333', '支社サーバーリプレイス', 'P-000002', 'bac1fb37-abfa-4eb3-9454-d72fb7b3b7e8', 'one-off', '2026-08', '2026-08-01', '2026-08-31'),
('33333333-0000-0000-0000-000000000003', '33333333-3333-3333-3333-333333333333', '軽作業・封入梱包受託', 'P-000003', 'bac1fb37-abfa-4eb3-9454-d72fb7b3b7e8', 'ongoing', NULL, '2024-04-01', NULL)
ON CONFLICT (id) DO UPDATE SET
  office_id = EXCLUDED.office_id,
  name = EXCLUDED.name,
  code = EXCLUDED.code,
  client_id = EXCLUDED.client_id,
  project_type = EXCLUDED.project_type,
  settlement_year_month = EXCLUDED.settlement_year_month,
  start_date = EXCLUDED.start_date,
  end_date = EXCLUDED.end_date;

INSERT INTO public.project_tasks (id, project_id, name, assignee_type) VALUES 
('adc26f10-909b-4ae1-b255-a86a5014dd3d', '52532aea-8f77-478e-ae37-c0ef57ee5cf5', 'サーバー構築', 'internal'),
('33333333-1111-0000-0000-000000000003', '33333333-0000-0000-0000-000000000003', '封入・封かん作業', 'internal')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.task_assignee_settings (task_id, member_id) VALUES 
('adc26f10-909b-4ae1-b255-a86a5014dd3d', 'a1b2c3d4-e5f6-7890-1234-56789abcdef0'),
('33333333-1111-0000-0000-000000000003', 'f0e9d8c7-b6a5-4321-0987-6543210fedc2')
ON CONFLICT DO NOTHING;

-- 事業所3 (未来オアシス) 案件
INSERT INTO public.projects (id, office_id, name, code, client_id, project_type, start_date, end_date) VALUES 
('44444444-0000-0000-0000-000000000004', '44444444-4444-4444-4444-444444444444', 'Webサイト制作・デザイン', 'P-000004', '73ab0c05-9915-4894-a083-6bccf7a66d2a', 'ongoing', '2024-04-01', NULL),
('44444444-0000-0000-0000-000000000006', '44444444-4444-4444-4444-444444444444', '動画編集・制作受託', 'P-000006', '0ff5f11e-b752-4b06-aaab-86984a67eec7', 'ongoing', '2024-04-01', NULL)
ON CONFLICT (id) DO UPDATE SET
  office_id = EXCLUDED.office_id,
  name = EXCLUDED.name,
  code = EXCLUDED.code,
  client_id = EXCLUDED.client_id,
  project_type = EXCLUDED.project_type,
  start_date = EXCLUDED.start_date,
  end_date = EXCLUDED.end_date;

INSERT INTO public.project_tasks (id, project_id, name, assignee_type) VALUES 
('44444444-1111-0000-0000-000000000004', '44444444-0000-0000-0000-000000000004', 'Webデザイン・コーディング', 'internal'),
('44444444-1111-0000-0000-000000000006', '44444444-0000-0000-0000-000000000006', 'テロップ・字幕編集', 'internal')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.task_assignee_settings (task_id, member_id) VALUES 
('44444444-1111-0000-0000-000000000004', 'c5555555-5555-5555-5555-555555555555'),
('44444444-1111-0000-0000-000000000006', 'c6666666-6666-6666-6666-666666666666')
ON CONFLICT DO NOTHING;

-- 11.1 タスクスキル要件割当 (task_skill_settings)
INSERT INTO public.task_skill_settings (task_id, skill_id, skill_level_id) VALUES 
('aaceaea1-43df-42c1-bfc6-1794a4eb9e16', 'ec4310ed-27ab-4cb7-a13a-8c937bfc2a42', 'cdfc7a4d-c124-41d3-98cb-fb1b15ad39bb'),
('aaceaea1-43df-42c1-bfc6-1794a4eb9e16', '817f8df7-05bc-4610-8a37-9609ff4ae89d', '9b139db0-a352-4f38-89c0-9dff60a4f66a'),
('3334e7a8-684e-4695-a503-5cccdc2b0e50', 'ec4310ed-27ab-4cb7-a13a-8c937bfc2a42', 'cdfc7a4d-c124-41d3-98cb-fb1b15ad39bb'),
('3334e7a8-684e-4695-a503-5cccdc2b0e50', '817f8df7-05bc-4610-8a37-9609ff4ae89d', '9b139db0-a352-4f38-89c0-9dff60a4f66a'),
('8daa6b8b-ddb2-462a-9594-1738f004832f', '817f8df7-05bc-4610-8a37-9609ff4ae89d', '9b139db0-a352-4f38-89c0-9dff60a4f66a'),
('8daa6b8b-ddb2-462a-9594-1738f004832f', 'f3b0d9b2-ab80-48e1-abf2-7f7b6653b6d2', '9b139db0-a352-4f38-89c0-9dff60a4f66a'),
('e2d4d8c2-3f1a-4d9c-a123-1b94d1f0e21a', '128b9cc4-7e82-4f3b-b2ab-94f83b1c67d3', 'cdfc7a4d-c124-41d3-98cb-fb1b15ad39bb'),
('1b8d2b7a-9a6c-4f5c-8b1a-2e3d4f5a6b7c', '874c9f1a-5d6b-4e2c-9a3e-781f2a5b0c9d', 'cdfc7a4d-c124-41d3-98cb-fb1b15ad39bb'),
('adc26f10-909b-4ae1-b255-a86a5014dd3d', 'ec4310ed-3333-4cb7-a13a-8c937bfc2a42', 'cdfc7a4d-3333-41c3-ab5b-5136db6d75d1'),
('33333333-1111-0000-0000-000000000003', '38eb7141-3333-43d0-a6a5-7d028233eb17', 'cdfc7a4d-3333-41c3-ab5b-5136db6d75d1'),
('44444444-1111-0000-0000-000000000004', '817f8df7-4444-4610-8a37-9609ff4ae89d', 'cdfc7a4d-4444-41c3-ab5b-5136db6d75d1'),
('44444444-1111-0000-0000-000000000006', 'ec4310ed-4444-4cb7-a13a-8c937bfc2a42', 'cdfc7a4d-4444-41c3-ab5b-5136db6d75d1')
ON CONFLICT DO NOTHING;

-- 11.2 案件予算 (project_budgets)
INSERT INTO public.project_budgets (id, project_id, task_id, category, subject, amount) VALUES 
-- WS未来: 本社オフィスネットワーク構築 (418efd88-75c7-4b89-8fe9-f1fb40fc3f6d)
('b1111111-0000-0000-0000-000000000001', '418efd88-75c7-4b89-8fe9-f1fb40fc3f6d', NULL, 'revenue', '就労支援事業収益', 600000),
('b1111111-0000-0000-0000-000000000002', '418efd88-75c7-4b89-8fe9-f1fb40fc3f6d', NULL, 'expense', '材料費', 50000),
('b1111111-0000-0000-0000-000000000003', '418efd88-75c7-4b89-8fe9-f1fb40fc3f6d', 'aaceaea1-43df-42c1-bfc6-1794a4eb9e16', 'expense', '労務費（利用者工賃・要件定義）', 120000),
('b1111111-0000-0000-0000-000000000004', '418efd88-75c7-4b89-8fe9-f1fb40fc3f6d', '3334e7a8-684e-4695-a503-5cccdc2b0e50', 'expense', '外注加工費（基本・詳細設計）', 150000),
('b1111111-0000-0000-0000-000000000005', '418efd88-75c7-4b89-8fe9-f1fb40fc3f6d', '8daa6b8b-ddb2-462a-9594-1738f004832f', 'expense', '労務費（利用者工賃・構築・テスト）', 160000),
('b1111111-0000-0000-0000-000000000006', '418efd88-75c7-4b89-8fe9-f1fb40fc3f6d', NULL, 'expense', 'その他経費', 20000),
('b1111111-0000-0000-0000-000000000007', '418efd88-75c7-4b89-8fe9-f1fb40fc3f6d', NULL, 'reserve', '工賃変動積立金', 60000),
('b1111111-0000-0000-0000-000000000008', '418efd88-75c7-4b89-8fe9-f1fb40fc3f6d', NULL, 'reserve', '設備等修繕維持積立金', 40000),
-- 未来ワークス: 支社サーバーリプレイス (52532aea-8f77-478e-ae37-c0ef57ee5cf5)
('b2222222-0000-0000-0000-000000000001', '52532aea-8f77-478e-ae37-c0ef57ee5cf5', NULL, 'revenue', '就労支援事業収益', 500000),
('b2222222-0000-0000-0000-000000000002', '52532aea-8f77-478e-ae37-c0ef57ee5cf5', NULL, 'expense', '材料費', 40000),
('b2222222-0000-0000-0000-000000000003', '52532aea-8f77-478e-ae37-c0ef57ee5cf5', 'adc26f10-909b-4ae1-b255-a86a5014dd3d', 'expense', '労務費（利用者工賃・サーバー構築）', 200000),
('b2222222-0000-0000-0000-000000000004', '52532aea-8f77-478e-ae37-c0ef57ee5cf5', NULL, 'expense', 'その他経費', 30000),
('b2222222-0000-0000-0000-000000000005', '52532aea-8f77-478e-ae37-c0ef57ee5cf5', NULL, 'reserve', '工賃変動積立金', 130000),
('b2222222-0000-0000-0000-000000000006', '52532aea-8f77-478e-ae37-c0ef57ee5cf5', NULL, 'reserve', '設備等修繕維持積立金', 100000)
ON CONFLICT (id) DO UPDATE SET
  project_id = EXCLUDED.project_id,
  task_id = EXCLUDED.task_id,
  category = EXCLUDED.category,
  subject = EXCLUDED.subject,
  amount = EXCLUDED.amount;

-- 12. 職員職種割当概要 (staff_role_setting_summaries)
INSERT INTO public.staff_role_setting_summaries (id, office_staff_setting_id, employment_type, duty_type, weekly_working_hours, valid_from, valid_to) VALUES
-- 相澤翔太 (S-000001): WS未来 過去履歴 (生活支援員)
('88888888-2222-0000-0000-000000000001', '77777777-2222-0000-0000-000000000001', 'full_time', 'dedicated', 40.0, '2024-04-01', '2026-03-31'),
-- 相澤翔太 (S-000001): WS未来 現在 (管理者・サビ管兼務)
('88888888-2222-0000-0000-000000000002', '77777777-2222-0000-0000-000000000001', 'full_time', 'dedicated', 40.0, '2026-04-01', NULL),
-- 相澤翔太 (S-000001): 未来ワークス 現在 (生活支援員兼務)
('88888888-3333-0000-0000-000000000001', '77777777-3333-0000-0000-000000000001', 'part_time', 'concurrent', 8.0, '2026-04-01', NULL),
-- 井上結衣 (S-000002): WS未来 現在 (職業指導員・生活支援員兼務)
('88888888-2222-0000-0000-000000000003', '77777777-2222-0000-0000-000000000002', 'full_time', 'dedicated', 40.0, '2025-04-01', NULL),
-- 上田拓海 (S-000003): 未来ワークス 現在 (生活支援員専従)
('88888888-3333-0000-0000-000000000002', '77777777-3333-0000-0000-000000000002', 'full_time', 'dedicated', 40.0, '2025-04-01', NULL),
-- 上田拓海 (S-000003): 未来オアシス 現在 (職業指導員兼務)
('88888888-4444-0000-0000-000000000001', '77777777-4444-0000-0000-000000000001', 'part_time', 'concurrent', 10.0, '2025-04-01', NULL)
ON CONFLICT (id) DO UPDATE SET
  office_staff_setting_id = EXCLUDED.office_staff_setting_id,
  employment_type = EXCLUDED.employment_type,
  duty_type = EXCLUDED.duty_type,
  weekly_working_hours = EXCLUDED.weekly_working_hours,
  valid_from = EXCLUDED.valid_from,
  valid_to = EXCLUDED.valid_to;

-- 12.1 職員職種割当詳細 (staff_role_setting_details)
INSERT INTO public.staff_role_setting_details (id, summary_id, staff_role, staff_role_id) VALUES
-- 相澤翔太 WS未来 過去
('88888888-0001-0000-0000-000000000001', '88888888-2222-0000-0000-000000000001', '04', '33333333-0000-0000-0000-000000000004'),
-- 相澤翔太 WS未来 現在 (兼務: 管理者 + サービス管理責任者)
('88888888-0001-0000-0000-000000000002', '88888888-2222-0000-0000-000000000002', '01', '33333333-0000-0000-0000-000000000001'),
('88888888-0001-0000-0000-000000000003', '88888888-2222-0000-0000-000000000002', '02', '33333333-0000-0000-0000-000000000002'),
-- 相澤翔太 未来ワークス 現在
('88888888-0001-0000-0000-000000000004', '88888888-3333-0000-0000-000000000001', '04', '33333333-0000-0000-0000-000000000004'),
-- 井上結衣 WS未来 現在 (兼務: 職業指導員 + 生活支援員)
('88888888-0001-0000-0000-000000000005', '88888888-2222-0000-0000-000000000003', '03', '33333333-0000-0000-0000-000000000003'),
('88888888-0001-0000-0000-000000000006', '88888888-2222-0000-0000-000000000003', '04', '33333333-0000-0000-0000-000000000004'),
-- 上田拓海 未来ワークス 現在
('88888888-0001-0000-0000-000000000007', '88888888-3333-0000-0000-000000000002', '04', '33333333-0000-0000-0000-000000000004'),
-- 上田拓海 未来オアシス 現在
('88888888-0001-0000-0000-000000000008', '88888888-4444-0000-0000-000000000001', '03', '33333333-0000-0000-0000-000000000003')
ON CONFLICT (id) DO UPDATE SET
  summary_id = EXCLUDED.summary_id,
  staff_role = EXCLUDED.staff_role,
  staff_role_id = EXCLUDED.staff_role_id;

-- 13. 利用者作業レコード (member_work_records) 2026年1月〜12月 各事業所
INSERT INTO public.member_work_records (office_id, target_period, member_id, task_id, work_time, work_location_id) VALUES
-- 事業所1 (WS未来)
('22222222-2222-2222-2222-222222222222', '2026-01-15', 'b362ad61-3ab9-42b3-a53c-1b77f985b85a', 'aaceaea1-43df-42c1-bfc6-1794a4eb9e16', 4, '73ab0c05-9915-4894-a083-6bccf7a66d2a'),
('22222222-2222-2222-2222-222222222222', '2026-01-16', 'b362ad61-3ab9-42b3-a53c-1b77f985b85a', 'aaceaea1-43df-42c1-bfc6-1794a4eb9e16', 4, '73ab0c05-9915-4894-a083-6bccf7a66d2a'),
('22222222-2222-2222-2222-222222222222', '2026-01-15', 'e98c7634-1eb3-4e42-b062-841f39c043e0', '8daa6b8b-ddb2-462a-9594-1738f004832f', 5, '73ab0c05-9915-4894-a083-6bccf7a66d2a'),
('22222222-2222-2222-2222-222222222222', '2026-01-16', 'e98c7634-1eb3-4e42-b062-841f39c043e0', '8daa6b8b-ddb2-462a-9594-1738f004832f', 5, '73ab0c05-9915-4894-a083-6bccf7a66d2a'),

('22222222-2222-2222-2222-222222222222', '2026-06-15', 'b362ad61-3ab9-42b3-a53c-1b77f985b85a', 'aaceaea1-43df-42c1-bfc6-1794a4eb9e16', 4, '73ab0c05-9915-4894-a083-6bccf7a66d2a'),
('22222222-2222-2222-2222-222222222222', '2026-06-16', 'b362ad61-3ab9-42b3-a53c-1b77f985b85a', 'aaceaea1-43df-42c1-bfc6-1794a4eb9e16', 4, '73ab0c05-9915-4894-a083-6bccf7a66d2a'),
('22222222-2222-2222-2222-222222222222', '2026-06-15', 'e98c7634-1eb3-4e42-b062-841f39c043e0', '8daa6b8b-ddb2-462a-9594-1738f004832f', 5, '73ab0c05-9915-4894-a083-6bccf7a66d2a'),
('22222222-2222-2222-2222-222222222222', '2026-06-16', 'e98c7634-1eb3-4e42-b062-841f39c043e0', '8daa6b8b-ddb2-462a-9594-1738f004832f', 5, '73ab0c05-9915-4894-a083-6bccf7a66d2a'),

-- 2026年10月（精算対象作業実績）
('22222222-2222-2222-2222-222222222222', '2026-10-05', 'b362ad61-3ab9-42b3-a53c-1b77f985b85a', 'aaceaea1-43df-42c1-bfc6-1794a4eb9e16', 5, '73ab0c05-9915-4894-a083-6bccf7a66d2a'),
('22222222-2222-2222-2222-222222222222', '2026-10-06', 'b362ad61-3ab9-42b3-a53c-1b77f985b85a', 'aaceaea1-43df-42c1-bfc6-1794a4eb9e16', 5, '73ab0c05-9915-4894-a083-6bccf7a66d2a'),
('22222222-2222-2222-2222-222222222222', '2026-10-15', 'e98c7634-1eb3-4e42-b062-841f39c043e0', '8daa6b8b-ddb2-462a-9594-1738f004832f', 6, '73ab0c05-9915-4894-a083-6bccf7a66d2a'),
('22222222-2222-2222-2222-222222222222', '2026-10-16', 'e98c7634-1eb3-4e42-b062-841f39c043e0', '8daa6b8b-ddb2-462a-9594-1738f004832f', 6, '73ab0c05-9915-4894-a083-6bccf7a66d2a'),

-- 事業所2 (未来ワークス) 2026年1月〜12月
('33333333-3333-3333-3333-333333333333', '2026-01-15', 'a1b2c3d4-e5f6-7890-1234-56789abcdef0', 'adc26f10-909b-4ae1-b255-a86a5014dd3d', 5, 'bac1fb37-abfa-4eb3-9454-d72fb7b3b7e8'),
('33333333-3333-3333-3333-333333333333', '2026-01-16', 'a1b2c3d4-e5f6-7890-1234-56789abcdef0', 'adc26f10-909b-4ae1-b255-a86a5014dd3d', 5, 'bac1fb37-abfa-4eb3-9454-d72fb7b3b7e8'),
('33333333-3333-3333-3333-333333333333', '2026-01-15', 'f0e9d8c7-b6a5-4321-0987-6543210fedc2', '33333333-1111-0000-0000-000000000003', 4, 'bac1fb37-abfa-4eb3-9454-d72fb7b3b7e8'),
('33333333-3333-3333-3333-333333333333', '2026-01-16', 'f0e9d8c7-b6a5-4321-0987-6543210fedc2', '33333333-1111-0000-0000-000000000003', 4, 'bac1fb37-abfa-4eb3-9454-d72fb7b3b7e8'),

('33333333-3333-3333-3333-333333333333', '2026-06-15', 'a1b2c3d4-e5f6-7890-1234-56789abcdef0', 'adc26f10-909b-4ae1-b255-a86a5014dd3d', 5, 'bac1fb37-abfa-4eb3-9454-d72fb7b3b7e8'),
('33333333-3333-3333-3333-333333333333', '2026-06-16', 'a1b2c3d4-e5f6-7890-1234-56789abcdef0', 'adc26f10-909b-4ae1-b255-a86a5014dd3d', 5, 'bac1fb37-abfa-4eb3-9454-d72fb7b3b7e8'),
('33333333-3333-3333-3333-333333333333', '2026-06-15', 'f0e9d8c7-b6a5-4321-0987-6543210fedc2', '33333333-1111-0000-0000-000000000003', 4, 'bac1fb37-abfa-4eb3-9454-d72fb7b3b7e8'),
('33333333-3333-3333-3333-333333333333', '2026-06-16', 'f0e9d8c7-b6a5-4321-0987-6543210fedc2', '33333333-1111-0000-0000-000000000003', 4, 'bac1fb37-abfa-4eb3-9454-d72fb7b3b7e8'),

-- 事業所3 (未来オアシス) 2026年1月〜12月
('44444444-4444-4444-4444-444444444444', '2026-01-15', 'c5555555-5555-5555-5555-555555555555', '44444444-1111-0000-0000-000000000004', 6, '73ab0c05-9915-4894-a083-6bccf7a66d2a'),
('44444444-4444-4444-4444-444444444444', '2026-01-16', 'c5555555-5555-5555-5555-555555555555', '44444444-1111-0000-0000-000000000004', 6, '73ab0c05-9915-4894-a083-6bccf7a66d2a'),
('44444444-4444-4444-4444-444444444444', '2026-01-15', 'c6666666-6666-6666-6666-666666666666', '44444444-1111-0000-0000-000000000006', 5, '0ff5f11e-b752-4b06-aaab-86984a67eec7'),
('44444444-4444-4444-4444-444444444444', '2026-01-16', 'c6666666-6666-6666-6666-666666666666', '44444444-1111-0000-0000-000000000006', 5, '0ff5f11e-b752-4b06-aaab-86984a67eec7'),

('44444444-4444-4444-4444-444444444444', '2026-06-15', 'c5555555-5555-5555-5555-555555555555', '44444444-1111-0000-0000-000000000004', 6, '73ab0c05-9915-4894-a083-6bccf7a66d2a'),
('44444444-4444-4444-4444-444444444444', '2026-06-16', 'c5555555-5555-5555-5555-555555555555', '44444444-1111-0000-0000-000000000004', 6, '73ab0c05-9915-4894-a083-6bccf7a66d2a'),
('44444444-4444-4444-4444-444444444444', '2026-06-15', 'c6666666-6666-6666-6666-666666666666', '44444444-1111-0000-0000-000000000006', 5, '0ff5f11e-b752-4b06-aaab-86984a67eec7'),
('44444444-4444-4444-4444-444444444444', '2026-06-16', 'c6666666-6666-6666-6666-666666666666', '44444444-1111-0000-0000-000000000006', 5, '0ff5f11e-b752-4b06-aaab-86984a67eec7')
ON CONFLICT DO NOTHING;

-- 14. 工賃・控除総額スナップショット (wage_snapshot) 各事業所 2026年1月〜12月
INSERT INTO public.wage_snapshot (id, office_id, target_period, payment_date, member_id, work_time, wage_rate, basic_wage, incentive_total, other_allowance_total, wage_total, service_fee_deduction, actual_expense_deduction, deduction_total, payment) VALUES
-- WS未来 (支給日: 翌月10日)
('a0000001-2222-42ea-800b-5e476066c581', '22222222-2222-2222-2222-222222222222', '2026-01', '2026-02-10', 'b362ad61-3ab9-42b3-a53c-1b77f985b85a', 50, 100, 5000, 8000, 3000, 16000, 0, 200, 200, 15800),
('a0000001-2222-42ea-800b-5e476066c582', '22222222-2222-2222-2222-222222222222', '2026-01', '2026-02-10', 'e98c7634-1eb3-4e42-b062-841f39c043e0', 60, 250, 15000, 10000, 3000, 28000, 9300, 200, 9500, 18500),
('a0000006-2222-42ea-800b-5e476066c581', '22222222-2222-2222-2222-222222222222', '2026-06', '2026-07-10', 'b362ad61-3ab9-42b3-a53c-1b77f985b85a', 52, 100, 5200, 8500, 3000, 16700, 0, 200, 200, 16500),
('a0000006-2222-42ea-800b-5e476066c582', '22222222-2222-2222-2222-222222222222', '2026-06', '2026-07-10', 'e98c7634-1eb3-4e42-b062-841f39c043e0', 64, 250, 16000, 10500, 3000, 29500, 9300, 200, 9500, 20000),
('a0000010-2222-42ea-800b-5e476066c581', '22222222-2222-2222-2222-222222222222', '2026-10', '2026-11-10', 'b362ad61-3ab9-42b3-a53c-1b77f985b85a', 55, 100, 5500, 90000, 3000, 98500, 0, 200, 200, 98300),
('a0000010-2222-42ea-800b-5e476066c582', '22222222-2222-2222-2222-222222222222', '2026-10', '2026-11-10', 'e98c7634-1eb3-4e42-b062-841f39c043e0', 65, 250, 16250, 120000, 3000, 139250, 9300, 200, 9500, 129750),

-- 未来ワークス (支給日: 翌月15日)
('a0000001-3333-42ea-800b-5e476066c581', '33333333-3333-3333-3333-333333333333', '2026-01', '2026-02-15', 'a1b2c3d4-e5f6-7890-1234-56789abcdef0', 55, 300, 16500, 7000, 3000, 26500, 0, 200, 200, 26300),
('a0000001-3333-42ea-800b-5e476066c582', '33333333-3333-3333-3333-333333333333', '2026-01', '2026-02-15', 'f0e9d8c7-b6a5-4321-0987-6543210fedc2', 65, 450, 29250, 9000, 3000, 41250, 6200, 200, 6400, 34850),
('a0000006-3333-42ea-800b-5e476066c581', '33333333-3333-3333-3333-333333333333', '2026-06', '2026-07-15', 'a1b2c3d4-e5f6-7890-1234-56789abcdef0', 58, 300, 17400, 7500, 3000, 27900, 0, 200, 200, 27700),
('a0000006-3333-42ea-800b-5e476066c582', '33333333-3333-3333-3333-333333333333', '2026-06', '2026-07-15', 'f0e9d8c7-b6a5-4321-0987-6543210fedc2', 68, 450, 30600, 9500, 3000, 43100, 6200, 200, 6400, 36700),

-- 未来オアシス (支給日: 当月28日)
('a0000001-4444-42ea-800b-5e476066c581', '44444444-4444-4444-4444-444444444444', '2026-01', '2026-01-28', 'c5555555-5555-5555-5555-555555555555', 70, 400, 28000, 12000, 3000, 43000, 0, 200, 200, 42800),
('a0000001-4444-4444-800b-5e476066c582', '44444444-4444-4444-4444-444444444444', '2026-01', '2026-01-28', 'c6666666-6666-6666-6666-666666666666', 75, 800, 60000, 15000, 3000, 78000, 12400, 200, 12600, 65400),
('a0000006-4444-42ea-800b-5e476066c581', '44444444-4444-4444-4444-444444444444', '2026-06', '2026-06-28', 'c5555555-5555-5555-5555-555555555555', 72, 400, 28800, 12500, 3000, 44300, 0, 200, 200, 44100),
('a0000006-4444-4444-800b-5e476066c582', '44444444-4444-4444-4444-444444444444', '2026-06', '2026-06-28', 'c6666666-6666-6666-6666-666666666666', 78, 800, 62400, 16000, 3000, 81400, 12400, 200, 12600, 68800)
ON CONFLICT (office_id, target_period, member_id) DO UPDATE SET
  payment_date = EXCLUDED.payment_date,
  work_time = EXCLUDED.work_time,
  wage_rate = EXCLUDED.wage_rate,
  basic_wage = EXCLUDED.basic_wage,
  incentive_total = EXCLUDED.incentive_total,
  other_allowance_total = EXCLUDED.other_allowance_total,
  wage_total = EXCLUDED.wage_total,
  service_fee_deduction = EXCLUDED.service_fee_deduction,
  actual_expense_deduction = EXCLUDED.actual_expense_deduction,
  deduction_total = EXCLUDED.deduction_total,
  payment = EXCLUDED.payment;

-- 15. 収支明細スナップショット (financial_snapshot) 各事業所 2026年1月〜12月
-- 事業所1: ワークステーション未来あかすみ (22222222-2222-2222-2222-222222222222)
INSERT INTO public.financial_snapshot (id, office_id, target_period, project_id, client_id, recorded_by, type, activity_category, cost_category, subject, amount, remarks) VALUES
-- 2026年1月〜12月の月次データ
-- 1月
('f1111111-2222-0101-a111-111111111111', '22222222-2222-2222-2222-222222222222', '2026-01-01', '418efd88-75c7-4b89-8fe9-f1fb40fc3f6d', '73ab0c05-9915-4894-a083-6bccf7a66d2a', '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', 'revenue', 'production', 'manufacturing', '就労支援事業収益', 520000, 'ネットワーク構築受託売上(1月)'),
('f1111111-2222-0105-a111-111111111111', '22222222-2222-2222-2222-222222222222', '2026-01-05', 'd8c0b5c1-1e3c-4c7b-b384-5f5a8947f631', NULL, 'de2d336b-254d-4af7-8e49-5acbda340e67', 'revenue', 'production', 'manufacturing', '就労支援事業収益', 310000, 'パン販売売上(1月)'),
('f1111111-2222-0110-a111-111111111111', '22222222-2222-2222-2222-222222222222', '2026-01-10', '418efd88-75c7-4b89-8fe9-f1fb40fc3f6d', NULL, '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', 'expense', 'production', 'manufacturing', '材料費', 48000, 'ネットワーク資材費'),
('f1111111-2222-0112-a111-111111111111', '22222222-2222-2222-2222-222222222222', '2026-01-12', 'd8c0b5c1-1e3c-4c7b-b384-5f5a8947f631', NULL, 'de2d336b-254d-4af7-8e49-5acbda340e67', 'expense', 'production', 'manufacturing', '材料費', 78000, '製パン材料費'),
('f1111111-2222-0125-a111-222222222222', '22222222-2222-2222-2222-222222222222', '2026-01-25', NULL, NULL, '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', 'expense', 'production', 'manufacturing', '労務費（その他）', 120000, '1月度指導員人件費'),
('f1111111-2222-0128-a111-111111111111', '22222222-2222-2222-2222-222222222222', '2026-01-28', '418efd88-75c7-4b89-8fe9-f1fb40fc3f6d', NULL, '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', 'expense', 'production', 'manufacturing', '外注加工費', 28000, '1月度外部技術委託'),
('f1111111-2222-0128-a111-222222222222', '22222222-2222-2222-2222-222222222222', '2026-01-28', NULL, NULL, '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', 'expense', 'production', 'manufacturing', 'その他経費', 38000, '1月度消耗品・水道光熱費'),
('f1111111-2222-0128-a111-333333333333', '22222222-2222-2222-2222-222222222222', '2026-01-28', '418efd88-75c7-4b89-8fe9-f1fb40fc3f6d', NULL, '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', 'reserve', 'production', 'manufacturing', '工賃変動積立金', 10000, '1月度工賃変動積立'),
('f1111111-2222-0128-a111-444444444444', '22222222-2222-2222-2222-222222222222', '2026-01-28', 'd8c0b5c1-1e3c-4c7b-b384-5f5a8947f631', NULL, 'de2d336b-254d-4af7-8e49-5acbda340e67', 'reserve', 'production', 'manufacturing', '設備等修繕維持積立金', 5000, '1月度設備修繕積立'),
('f1111111-2222-0120-a111-555555555555', '22222222-2222-2222-2222-222222222222', '2026-01-20', NULL, NULL, '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', 'reserve', 'production', 'manufacturing', '設備等修繕維持積立金', 12000, 'オーブン機器点検修理費払い出し'),

-- 6月
('f1111111-2222-0601-a111-111111111111', '22222222-2222-2222-2222-222222222222', '2026-06-01', '418efd88-75c7-4b89-8fe9-f1fb40fc3f6d', 'bac1fb37-abfa-4eb3-9454-d72fb7b3b7e8', '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', 'revenue', 'production', 'manufacturing', '就労支援事業収益', 500000, 'ECサイト制作売上(6月)'),
('f1111111-2222-0615-a111-111111111111', '22222222-2222-2222-2222-222222222222', '2026-06-15', '418efd88-75c7-4b89-8fe9-f1fb40fc3f6d', NULL, '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', 'expense', 'production', 'manufacturing', '材料費', 50000, '開発用消耗品費'),
('f1111111-2222-0630-a111-222222222222', '22222222-2222-2222-2222-222222222222', '2026-06-30', NULL, NULL, '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', 'expense', 'production', 'manufacturing', '労務費（その他）', 125000, '6月度人件費'),
('f1111111-2222-0630-a111-333333333333', '22222222-2222-2222-2222-222222222222', '2026-06-30', '418efd88-75c7-4b89-8fe9-f1fb40fc3f6d', NULL, '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', 'reserve', 'production', 'manufacturing', '工賃変動積立金', 10000, '6月度工賃変動積立'),
('f1111111-2222-0630-a111-444444444444', '22222222-2222-2222-2222-222222222222', '2026-06-30', 'd8c0b5c1-1e3c-4c7b-b384-5f5a8947f631', NULL, 'de2d336b-254d-4af7-8e49-5acbda340e67', 'reserve', 'production', 'manufacturing', '設備等修繕維持積立金', 5000, '6月度設備修繕積立'),

-- 10月 (本社オフィスネットワーク構築 最終精算)
('f1111111-2222-1001-a111-111111111111', '22222222-2222-2222-2222-222222222222', '2026-10-01', '418efd88-75c7-4b89-8fe9-f1fb40fc3f6d', '73ab0c05-9915-4894-a083-6bccf7a66d2a', '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', 'revenue', 'production', 'manufacturing', '就労支援事業収益', 600000, '本社オフィスネットワーク構築受託売上(10月精算)'),
('f1111111-2222-1005-a111-111111111111', '22222222-2222-2222-2222-222222222222', '2026-10-05', 'd8c0b5c1-1e3c-4c7b-b384-5f5a8947f631', NULL, 'de2d336b-254d-4af7-8e49-5acbda340e67', 'revenue', 'production', 'manufacturing', '就労支援事業収益', 320000, 'パン販売売上(10月)'),
('f1111111-2222-1010-a111-111111111111', '22222222-2222-2222-2222-222222222222', '2026-10-10', '418efd88-75c7-4b89-8fe9-f1fb40fc3f6d', NULL, '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', 'expense', 'production', 'manufacturing', '材料費', 50000, 'ネットワーク部材・配線資材費(10月精算)'),
('f1111111-2222-1012-a111-111111111111', '22222222-2222-2222-2222-222222222222', '2026-10-12', '418efd88-75c7-4b89-8fe9-f1fb40fc3f6d', NULL, '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', 'expense', 'production', 'manufacturing', 'その他経費', 20000, 'ネットワーク機器設定・ツールライセンス費(10月精算)'),
('f1111111-2222-1015-a111-111111111111', '22222222-2222-2222-2222-222222222222', '2026-10-15', '418efd88-75c7-4b89-8fe9-f1fb40fc3f6d', '0ff5f11e-b752-4b06-aaab-86984a67eec7', '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', 'expense', 'production', 'manufacturing', '外注加工費', 150000, '基本・詳細設計外部委託(10月精算)'),
('f1111111-2222-1025-a111-222222222222', '22222222-2222-2222-2222-222222222222', '2026-10-25', '418efd88-75c7-4b89-8fe9-f1fb40fc3f6d', NULL, '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', 'expense', 'production', 'manufacturing', '労務費（その他）', 70000, 'ネットワーク構築案件職員指導配分(10月精算)'),
('f1111111-2222-1028-a111-333333333333', '22222222-2222-2222-2222-222222222222', '2026-10-28', '418efd88-75c7-4b89-8fe9-f1fb40fc3f6d', NULL, '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', 'reserve', 'production', 'manufacturing', '工賃変動積立金', 60000, 'ネットワーク構築案件工賃変動積立(10月精算)'),
('f1111111-2222-1028-a111-444444444444', '22222222-2222-2222-2222-222222222222', '2026-10-28', '418efd88-75c7-4b89-8fe9-f1fb40fc3f6d', NULL, '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', 'reserve', 'production', 'manufacturing', '設備等修繕維持積立金', 40000, 'ネットワーク構築案件設備修繕積立(10月精算)'),
('f1111111-2222-1018-a111-555555555555', '22222222-2222-2222-2222-222222222222', '2026-10-18', NULL, NULL, '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', 'reserve', 'production', 'manufacturing', '設備等修繕維持積立金', 25000, '作業場照明器具交換・修繕費払い出し'),

-- 事業所2: 未来ワークスあすか (33333333-3333-3333-3333-333333333333)
-- 1月
('f2222222-3333-0101-a111-111111111111', '33333333-3333-3333-3333-333333333333', '2026-01-01', '52532aea-8f77-478e-ae37-c0ef57ee5cf5', 'bac1fb37-abfa-4eb3-9454-d72fb7b3b7e8', '5ff5e55e-186f-43ce-84d2-aa751d8341b5', 'revenue', 'production', 'manufacturing', '就労支援事業収益', 450000, 'サーバー構築売上(1月)'),
('f2222222-3333-0105-a111-111111111111', '33333333-3333-3333-3333-333333333333', '2026-01-05', '33333333-0000-0000-0000-000000000003', 'bac1fb37-abfa-4eb3-9454-d72fb7b3b7e8', '5ff5e55e-186f-43ce-84d2-aa751d8341b5', 'revenue', 'production', 'manufacturing', '就労支援事業収益', 280000, 'DM封入受託売上(1月)'),
('f2222222-3333-0110-a111-111111111111', '33333333-3333-3333-3333-333333333333', '2026-01-10', '33333333-0000-0000-0000-000000000003', NULL, '5ff5e55e-186f-43ce-84d2-aa751d8341b5', 'expense', 'production', 'manufacturing', '材料費', 35000, '梱包資材費(1月)'),
('f2222222-3333-0125-a111-222222222222', '33333333-3333-3333-3333-333333333333', '2026-01-25', NULL, NULL, '5ff5e55e-186f-43ce-84d2-aa751d8341b5', 'expense', 'production', 'manufacturing', '労務費（その他）', 95000, '1月度指導員人件費'),
('f2222222-3333-0128-a111-111111111111', '33333333-3333-3333-3333-333333333333', '2026-01-28', '52532aea-8f77-478e-ae37-c0ef57ee5cf5', NULL, '5ff5e55e-186f-43ce-84d2-aa751d8341b5', 'expense', 'production', 'manufacturing', '外注加工費', 25000, '1月度外部技術支援'),
('f2222222-3333-0128-a111-222222222222', '33333333-3333-3333-3333-333333333333', '2026-01-28', NULL, NULL, '5ff5e55e-186f-43ce-84d2-aa751d8341b5', 'expense', 'production', 'manufacturing', 'その他経費', 30000, '1月度作業所水光熱費'),
('f2222222-3333-0128-a111-333333333333', '33333333-3333-3333-3333-333333333333', '2026-01-28', '52532aea-8f77-478e-ae37-c0ef57ee5cf5', NULL, '5ff5e55e-186f-43ce-84d2-aa751d8341b5', 'reserve', 'production', 'manufacturing', '工賃変動積立金', 8000, '1月度積立金'),
('f2222222-3333-0128-a111-444444444444', '33333333-3333-3333-3333-333333333333', '2026-01-28', '33333333-0000-0000-0000-000000000003', NULL, '5ff5e55e-186f-43ce-84d2-aa751d8341b5', 'reserve', 'production', 'manufacturing', '設備等修繕維持積立金', 4000, '1月度設備修繕積立'),

-- 6月
('f2222222-3333-0601-a111-111111111111', '33333333-3333-3333-3333-333333333333', '2026-06-01', '52532aea-8f77-478e-ae37-c0ef57ee5cf5', 'bac1fb37-abfa-4eb3-9454-d72fb7b3b7e8', '5ff5e55e-186f-43ce-84d2-aa751d8341b5', 'revenue', 'production', 'manufacturing', '就労支援事業収益', 470000, 'サーバー構築売上(6月)'),
('f2222222-3333-0605-a111-111111111111', '33333333-3333-3333-3333-333333333333', '2026-06-05', '33333333-0000-0000-0000-000000000003', 'bac1fb37-abfa-4eb3-9454-d72fb7b3b7e8', '5ff5e55e-186f-43ce-84d2-aa751d8341b5', 'revenue', 'production', 'manufacturing', '就労支援事業収益', 290000, 'DM封入受託売上(6月)'),
('f2222222-3333-0610-a111-111111111111', '33333333-3333-3333-3333-333333333333', '2026-06-10', '33333333-0000-0000-0000-000000000003', NULL, '5ff5e55e-186f-43ce-84d2-aa751d8341b5', 'expense', 'production', 'manufacturing', '材料費', 38000, '梱包資材費(6月)'),
('f2222222-3333-0625-a111-222222222222', '33333333-3333-3333-3333-333333333333', '2026-06-25', NULL, NULL, '5ff5e55e-186f-43ce-84d2-aa751d8341b5', 'expense', 'production', 'manufacturing', '労務費（その他）', 98000, '6月度人件費'),
('f2222222-3333-0628-a111-333333333333', '33333333-3333-3333-3333-333333333333', '2026-06-28', '52532aea-8f77-478e-ae37-c0ef57ee5cf5', NULL, '5ff5e55e-186f-43ce-84d2-aa751d8341b5', 'reserve', 'production', 'manufacturing', '工賃変動積立金', 8000, '6月度積立金'),
('f2222222-3333-0628-a111-444444444444', '33333333-3333-3333-3333-333333333333', '2026-06-28', '33333333-0000-0000-0000-000000000003', NULL, '5ff5e55e-186f-43ce-84d2-aa751d8341b5', 'reserve', 'production', 'manufacturing', '設備等修繕維持積立金', 4000, '6月度設備修繕積立'),

-- 事業所3: 未来オアシスガーデン (44444444-4444-4444-4444-444444444444)
-- 1月
('f3333333-4444-0101-a111-111111111111', '44444444-4444-4444-4444-444444444444', '2026-01-01', '44444444-0000-0000-0000-000000000004', '73ab0c05-9915-4894-a083-6bccf7a66d2a', '5ff5e55e-186f-43ce-84d2-aa751d8341b5', 'revenue', 'production', 'manufacturing', '就労支援事業収益', 650000, 'Web制作受託売上(1月)'),
('f3333333-4444-0105-a111-111111111111', '44444444-4444-4444-4444-444444444444', '2026-01-05', '44444444-0000-0000-0000-000000000006', '0ff5f11e-b752-4b06-aaab-86984a67eec7', '5ff5e55e-186f-43ce-84d2-aa751d8341b5', 'revenue', 'production', 'manufacturing', '就労支援事業収益', 420000, '動画制作受託売上(1月)'),
('f3333333-4444-0110-a111-111111111111', '44444444-4444-4444-4444-444444444444', '2026-01-10', '44444444-0000-0000-0000-000000000004', NULL, '5ff5e55e-186f-43ce-84d2-aa751d8341b5', 'expense', 'production', 'manufacturing', '材料費', 60000, 'サーバー・ドメイン・素材費(1月)'),
('f3333333-4444-0125-a111-222222222222', '44444444-4444-4444-4444-444444444444', '2026-01-25', NULL, NULL, '5ff5e55e-186f-43ce-84d2-aa751d8341b5', 'expense', 'production', 'manufacturing', '労務費（その他）', 150000, '1月度クリエイティブ指導員人件費'),
('f3333333-4444-0128-a111-111111111111', '44444444-4444-4444-4444-444444444444', '2026-01-28', '44444444-0000-0000-0000-000000000006', NULL, '5ff5e55e-186f-43ce-84d2-aa751d8341b5', 'expense', 'production', 'manufacturing', '外注加工費', 40000, '1月度ナレーション外部委託'),
('f3333333-4444-0128-a111-222222222222', '44444444-4444-4444-4444-444444444444', '2026-01-28', NULL, NULL, '5ff5e55e-186f-43ce-84d2-aa751d8341b5', 'expense', 'production', 'manufacturing', 'その他経費', 50000, '1月度デザインソフトライセンス費'),
('f3333333-4444-0128-a111-333333333333', '44444444-4444-4444-4444-444444444444', '2026-01-28', '44444444-0000-0000-0000-000000000004', NULL, '5ff5e55e-186f-43ce-84d2-aa751d8341b5', 'reserve', 'production', 'manufacturing', '工賃変動積立金', 12000, '1月度工賃積立'),
('f3333333-4444-0128-a111-444444444444', '44444444-4444-4444-4444-444444444444', '2026-01-28', '44444444-0000-0000-0000-000000000006', NULL, '5ff5e55e-186f-43ce-84d2-aa751d8341b5', 'reserve', 'production', 'manufacturing', '設備等修繕維持積立金', 8000, '1月度PC機材修繕積立'),

-- 6月
('f3333333-4444-0601-a111-111111111111', '44444444-4444-4444-4444-444444444444', '2026-06-01', '44444444-0000-0000-0000-000000000004', '73ab0c05-9915-4894-a083-6bccf7a66d2a', '5ff5e55e-186f-43ce-84d2-aa751d8341b5', 'revenue', 'production', 'manufacturing', '就労支援事業収益', 680000, 'Web制作受託売上(6月)'),
('f3333333-4444-0605-a111-111111111111', '44444444-4444-4444-4444-444444444444', '2026-06-05', '44444444-0000-0000-0000-000000000006', '0ff5f11e-b752-4b06-aaab-86984a67eec7', '5ff5e55e-186f-43ce-84d2-aa751d8341b5', 'revenue', 'production', 'manufacturing', '就労支援事業収益', 450000, '動画制作受託売上(6月)'),
('f3333333-4444-0610-a111-111111111111', '44444444-4444-4444-4444-444444444444', '2026-06-10', '44444444-0000-0000-0000-000000000004', NULL, '5ff5e55e-186f-43ce-84d2-aa751d8341b5', 'expense', 'production', 'manufacturing', '材料費', 65000, '素材ライセンス費(6月)'),
('f3333333-4444-0625-a111-222222222222', '44444444-4444-4444-4444-444444444444', '2026-06-25', NULL, NULL, '5ff5e55e-186f-43ce-84d2-aa751d8341b5', 'expense', 'production', 'manufacturing', '労務費（その他）', 155000, '6月度指導員人件費'),
('f3333333-4444-0628-a111-333333333333', '44444444-4444-4444-4444-444444444444', '2026-06-28', '44444444-0000-0000-0000-000000000004', NULL, '5ff5e55e-186f-43ce-84d2-aa751d8341b5', 'reserve', 'production', 'manufacturing', '工賃変動積立金', 12000, '6月度工賃積立'),
('f3333333-4444-0628-a111-444444444444', '44444444-4444-4444-4444-444444444444', '2026-06-28', '44444444-0000-0000-0000-000000000006', NULL, '5ff5e55e-186f-43ce-84d2-aa751d8341b5', 'reserve', 'production', 'manufacturing', '設備等修繕維持積立金', 8000, '6月度PC機材修繕積立')
ON CONFLICT (id) DO NOTHING;

-- 15.1 収支レコード (financial_records) 各事業所 2026年1月〜12月（月次実績層）
INSERT INTO public.financial_records (id, office_id, target_period, project_id, client_id, recorded_by, type, activity_category, cost_category, subject, amount, remarks)
SELECT id, office_id, target_period, project_id, client_id, recorded_by, type, activity_category, cost_category, subject, amount, remarks
FROM public.financial_snapshot
ON CONFLICT (id) DO NOTHING;

-- 15.2 サービス費用総額スナップショット (service_billing_snapshot)
INSERT INTO public.service_billing_snapshot (id, office_id, member_id, target_period, attendance_days, base_reward_units, addition_units, subtraction_units, total_units, unit_price, total_cost_amount, calculated_copayment_amount, copayment_limit_amount, final_copayment_amount, benefit_billing_amount, actual_expense_amount, total_member_billed_amount, status) VALUES
-- WS未来 2026年1月
('b0000001-2222-42ea-800b-5e476066c581', '22222222-2222-2222-2222-222222222222', 'b362ad61-3ab9-42b3-a53c-1b77f985b85a', '2026-01', 15, 8760, 240, 0, 9000, 10.00, 90000, 9000, 0, 0, 90000, 200, 200, 'confirmed'),
('b0000001-2222-42ea-800b-5e476066c582', '22222222-2222-2222-2222-222222222222', 'e98c7634-1eb3-4e42-b062-841f39c043e0', '2026-01', 15, 8760, 540, 0, 9300, 10.00, 93000, 9300, 9300, 9300, 83700, 200, 9500, 'confirmed'),
-- WS未来 2026年6月
('b0000006-2222-42ea-800b-5e476066c581', '22222222-2222-2222-2222-222222222222', 'b362ad61-3ab9-42b3-a53c-1b77f985b85a', '2026-06', 16, 9344, 256, 0, 9600, 10.00, 96000, 9600, 0, 0, 96000, 200, 200, 'confirmed'),
('b0000006-2222-42ea-800b-5e476066c582', '22222222-2222-2222-2222-222222222222', 'e98c7634-1eb3-4e42-b062-841f39c043e0', '2026-06', 16, 9344, 576, 0, 9920, 10.00, 99200, 9920, 9300, 9300, 89900, 200, 9500, 'confirmed'),
-- WS未来 2026年10月
('b0000010-2222-42ea-800b-5e476066c581', '22222222-2222-2222-2222-222222222222', 'b362ad61-3ab9-42b3-a53c-1b77f985b85a', '2026-10', 17, 9928, 272, 0, 10200, 10.00, 102000, 10200, 0, 0, 102000, 200, 200, 'draft'),
('b0000010-2222-42ea-800b-5e476066c582', '22222222-2222-2222-2222-222222222222', 'e98c7634-1eb3-4e42-b062-841f39c043e0', '2026-10', 17, 9928, 612, 0, 10540, 10.00, 105400, 10540, 9300, 9300, 96100, 200, 9500, 'draft'),

-- 未来ワークス 2026年1月
('b0000001-3333-42ea-800b-5e476066c581', '33333333-3333-3333-3333-333333333333', 'a1b2c3d4-e5f6-7890-1234-56789abcdef0', '2026-01', 15, 8760, 240, 0, 9000, 10.00, 90000, 9000, 0, 0, 90000, 200, 200, 'confirmed'),
('b0000001-3333-42ea-800b-5e476066c582', '33333333-3333-3333-3333-333333333333', 'f0e9d8c7-b6a5-4321-0987-6543210fedc2', '2026-01', 12, 7008, 432, 0, 7440, 10.00, 74400, 7440, 6200, 6200, 68200, 200, 6400, 'confirmed'),
-- 未来ワークス 2026年6月
('b0000006-3333-42ea-800b-5e476066c581', '33333333-3333-3333-3333-333333333333', 'a1b2c3d4-e5f6-7890-1234-56789abcdef0', '2026-06', 16, 9344, 256, 0, 9600, 10.00, 96000, 9600, 0, 0, 96000, 200, 200, 'confirmed'),
('b0000006-3333-42ea-800b-5e476066c582', '33333333-3333-3333-3333-333333333333', 'f0e9d8c7-b6a5-4321-0987-6543210fedc2', '2026-06', 13, 7592, 468, 0, 8060, 10.00, 80600, 8060, 6200, 6200, 74400, 200, 6400, 'confirmed'),

-- 未来オアシス 2026年1月
('b0000001-4444-42ea-800b-5e476066c581', '44444444-4444-4444-4444-444444444444', 'c5555555-5555-5555-5555-555555555555', '2026-01', 15, 8760, 240, 0, 9000, 10.00, 90000, 9000, 0, 0, 90000, 200, 200, 'confirmed'),
('b0000001-4444-4444-800b-5e476066c582', '44444444-4444-4444-4444-444444444444', 'c6666666-6666-6666-6666-666666666666', '2026-01', 15, 8760, 540, 0, 9300, 10.00, 93000, 9300, 12400, 12400, 80600, 200, 12600, 'confirmed'),
-- 未来オアシス 2026年6月
('b0000006-4444-42ea-800b-5e476066c581', '44444444-4444-4444-4444-444444444444', 'c5555555-5555-5555-5555-555555555555', '2026-06', 16, 9344, 256, 0, 9600, 10.00, 96000, 9600, 0, 0, 96000, 200, 200, 'confirmed'),
('b0000006-4444-4444-800b-5e476066c582', '44444444-4444-4444-4444-444444444444', 'c6666666-6666-6666-6666-666666666666', '2026-06', 16, 9344, 576, 0, 9920, 10.00, 99200, 9920, 12400, 12400, 86800, 200, 12600, 'confirmed'),
-- WS未来 2026年11月
('b0000011-2222-42ea-800b-5e476066c581', '22222222-2222-2222-2222-222222222222', 'b362ad61-3ab9-42b3-a53c-1b77f985b85a', '2026-11', 15, 8760, 240, 0, 9000, 10.00, 90000, 9000, 0, 0, 90000, 200, 200, 'draft'),
('b0000011-2222-42ea-800b-5e476066c582', '22222222-2222-2222-2222-222222222222', 'e98c7634-1eb3-4e42-b062-841f39c043e0', '2026-11', 15, 8760, 540, 0, 9300, 10.00, 93000, 9300, 9300, 9300, 83700, 200, 9500, 'draft'),
-- 未来ワークス 2026年11月
('b0000011-3333-42ea-800b-5e476066c581', '33333333-3333-3333-3333-333333333333', 'a1b2c3d4-e5f6-7890-1234-56789abcdef0', '2026-11', 15, 8760, 240, 0, 9000, 10.00, 90000, 9000, 0, 0, 90000, 200, 200, 'draft'),
('b0000011-3333-42ea-800b-5e476066c582', '33333333-3333-3333-3333-333333333333', 'f0e9d8c7-b6a5-4321-0987-6543210fedc2', '2026-11', 12, 7008, 432, 0, 7440, 10.00, 74400, 7440, 6200, 6200, 68200, 200, 6400, 'draft'),
-- 未来オアシス 2026年11月
('b0000011-4444-42ea-800b-5e476066c581', '44444444-4444-4444-4444-444444444444', 'c5555555-5555-5555-5555-555555555555', '2026-11', 15, 8760, 240, 0, 9000, 10.00, 90000, 9000, 0, 0, 90000, 200, 200, 'draft'),
('b0000011-4444-4444-800b-5e476066c582', '44444444-4444-4444-4444-444444444444', 'c6666666-6666-6666-6666-666666666666', '2026-11', 15, 8760, 540, 0, 9300, 10.00, 93000, 9300, 12400, 12400, 80600, 200, 12600, 'draft')
ON CONFLICT (office_id, target_period, member_id) DO UPDATE SET
  attendance_days = EXCLUDED.attendance_days,
  total_units = EXCLUDED.total_units,
  total_cost_amount = EXCLUDED.total_cost_amount,
  calculated_copayment_amount = EXCLUDED.calculated_copayment_amount,
  copayment_limit_amount = EXCLUDED.copayment_limit_amount,
  final_copayment_amount = EXCLUDED.final_copayment_amount,
  benefit_billing_amount = EXCLUDED.benefit_billing_amount,
  actual_expense_amount = EXCLUDED.actual_expense_amount,
  total_member_billed_amount = EXCLUDED.total_member_billed_amount,
  status = EXCLUDED.status;

-- 16. 月次締め確定 (monthly_closings)
-- WS未来 2026年1月, 6月は確定済、2026年10月は未確定
INSERT INTO public.monthly_closings (id, office_id, target_period, is_settlement_confirmed, settlement_confirmed_at, settlement_confirmed_by, is_financial_confirmed, financial_confirmed_at, financial_confirmed_by) VALUES
('c1111111-2222-0101-a111-111111111111', '22222222-2222-2222-2222-222222222222', '2026-01', true, '2026-01-31 18:00:00+09', '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', true, '2026-01-31 19:00:00+09', '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa'),
('c1111111-2222-0601-a111-111111111111', '22222222-2222-2222-2222-222222222222', '2026-06', true, '2026-06-30 18:00:00+09', '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', true, '2026-06-30 19:00:00+09', '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa'),
('c1111111-2222-1001-a111-111111111111', '22222222-2222-2222-2222-222222222222', '2026-10', false, NULL, NULL, false, NULL, NULL)
ON CONFLICT (office_id, target_period) DO UPDATE SET
  is_settlement_confirmed = EXCLUDED.is_settlement_confirmed,
  settlement_confirmed_at = EXCLUDED.settlement_confirmed_at,
  settlement_confirmed_by = EXCLUDED.settlement_confirmed_by,
  is_financial_confirmed = EXCLUDED.is_financial_confirmed,
  financial_confirmed_at = EXCLUDED.financial_confirmed_at,
  financial_confirmed_by = EXCLUDED.financial_confirmed_by;

-- 16.1 日次締め (daily_closings)
INSERT INTO public.daily_closings (target_period, confirmed_at, confirmed_by, is_confirmed) VALUES
('2026-06-15', '2026-06-15 18:00:00+09', '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', true),
('2026-06-16', '2026-06-16 18:00:00+09', '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', true),
('2026-06-17', '2026-06-17 18:00:00+09', '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', true),
('2026-06-29', '2026-06-29 18:00:00+09', '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', true),
('2026-06-30', '2026-06-30 18:00:00+09', '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', true),
('2026-10-15', '2026-10-15 18:00:00+09', '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', true),
('2026-10-16', '2026-10-16 18:00:00+09', '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', true),
('2026-10-19', '2026-10-19 18:00:00+09', '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', true),
('2026-10-20', '2026-10-20 18:00:00+09', '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', true),
('2026-10-21', '2026-10-21 18:00:00+09', '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', true)
ON CONFLICT (target_period) DO UPDATE SET
  confirmed_at = EXCLUDED.confirmed_at,
  confirmed_by = EXCLUDED.confirmed_by,
  is_confirmed = EXCLUDED.is_confirmed;

-- 17. インセンティブ配分レコード (incentive_records)
-- WS未来 2026年10月精算案件のタスク別インセンティブ配分 (取引時期: 2026-10-10)
INSERT INTO public.incentive_records (id, target_period, member_id, task_id, allocation_amount) VALUES
('e1111111-2222-1001-a111-111111111111', '2026-10-10', 'b362ad61-3ab9-42b3-a53c-1b77f985b85a', 'aaceaea1-43df-42c1-bfc6-1794a4eb9e16', 90000),
('e1111111-2222-1002-a111-111111111111', '2026-10-10', 'e98c7634-1eb3-4e42-b062-841f39c043e0', '8daa6b8b-ddb2-462a-9594-1738f004832f', 120000)
ON CONFLICT (id) DO UPDATE SET
  allocation_amount = EXCLUDED.allocation_amount;

-- 18. インセンティブスナップショット (incentive_snapshot)
-- 工賃・控除総額スナップショット(wage_snapshot)とタスクの紐付け明細
INSERT INTO public.incentive_snapshot (id, summary_id, target_period, task_id, allocation_amount) VALUES
-- 2026年1月
('d1111111-2222-0101-a111-111111111111', 'a0000001-2222-42ea-800b-5e476066c581', '2026-02-10', 'e2d4d8c2-3f1a-4d9c-a123-1b94d1f0e21a', 8000),
('d1111111-2222-0102-a111-111111111111', 'a0000001-2222-42ea-800b-5e476066c582', '2026-02-10', '1b8d2b7a-9a6c-4f5c-8b1a-2e3d4f5a6b7c', 10000),
('d1111111-3333-0101-a111-111111111111', 'a0000001-3333-42ea-800b-5e476066c581', '2026-02-15', '33333333-1111-0000-0000-000000000003', 7000),
('d1111111-3333-0102-a111-111111111111', 'a0000001-3333-42ea-800b-5e476066c582', '2026-02-15', '33333333-1111-0000-0000-000000000003', 9000),
('d1111111-4444-0101-a111-111111111111', 'a0000001-4444-42ea-800b-5e476066c581', '2026-01-28', '44444444-1111-0000-0000-000000000004', 12000),
('d1111111-4444-0102-a111-111111111111', 'a0000001-4444-4444-800b-5e476066c582', '2026-01-28', '44444444-1111-0000-0000-000000000006', 15000),
-- 2026年6月
('d1111111-2222-0601-a111-111111111111', 'a0000006-2222-42ea-800b-5e476066c581', '2026-07-10', 'e2d4d8c2-3f1a-4d9c-a123-1b94d1f0e21a', 8500),
('d1111111-2222-0602-a111-111111111111', 'a0000006-2222-42ea-800b-5e476066c582', '2026-07-10', '1b8d2b7a-9a6c-4f5c-8b1a-2e3d4f5a6b7c', 10500),
('d1111111-3333-0601-a111-111111111111', 'a0000006-3333-42ea-800b-5e476066c581', '2026-07-15', '33333333-1111-0000-0000-000000000003', 7500),
('d1111111-3333-0602-a111-111111111111', 'a0000006-3333-42ea-800b-5e476066c582', '2026-07-15', '33333333-1111-0000-0000-000000000003', 9500),
('d1111111-4444-0601-a111-111111111111', 'a0000006-4444-42ea-800b-5e476066c581', '2026-06-28', '44444444-1111-0000-0000-000000000004', 12500),
('d1111111-4444-0602-a111-111111111111', 'a0000006-4444-4444-800b-5e476066c582', '2026-06-28', '44444444-1111-0000-0000-000000000006', 16000),
-- 2026年10月
('d1111111-2222-1001-a111-111111111111', 'a0000010-2222-42ea-800b-5e476066c581', '2026-11-10', 'aaceaea1-43df-42c1-bfc6-1794a4eb9e16', 90000),
('d1111111-2222-1002-a111-111111111111', 'a0000010-2222-42ea-800b-5e476066c582', '2026-11-10', '8daa6b8b-ddb2-462a-9594-1738f004832f', 120000)
ON CONFLICT (id) DO UPDATE SET
  target_period = EXCLUDED.target_period,
  allocation_amount = EXCLUDED.allocation_amount;

-- 19. 加算手当・実費控除スナップショット (allowance_deduction_snapshot) 各事業所 2026年1月, 6月, 10月
INSERT INTO public.allowance_deduction_snapshot (id, summary_id, item_category, item_name, unit_price, quantity, amount) VALUES
-- 加算手当: WS未来
('d2222222-2222-0101-a111-111111111111', 'a0000001-2222-42ea-800b-5e476066c581', 'allowance', '精勤手当', 3000, 1, 3000),
('d2222222-2222-0102-a111-111111111111', 'a0000001-2222-42ea-800b-5e476066c582', 'allowance', '精勤手当', 3000, 1, 3000),
('d2222222-2222-0601-a111-111111111111', 'a0000006-2222-42ea-800b-5e476066c581', 'allowance', '精勤手当', 3000, 1, 3000),
('d2222222-2222-0602-a111-111111111111', 'a0000006-2222-42ea-800b-5e476066c582', 'allowance', '精勤手当', 3000, 1, 3000),
('d2222222-2222-1001-a111-111111111111', 'a0000010-2222-42ea-800b-5e476066c581', 'allowance', '精勤手当', 3000, 1, 3000),
('d2222222-2222-1002-a111-111111111111', 'a0000010-2222-42ea-800b-5e476066c582', 'allowance', '精勤手当', 3000, 1, 3000),
-- 加算手当: 未来ワークス
('d2222222-3333-0101-a111-111111111111', 'a0000001-3333-42ea-800b-5e476066c581', 'allowance', '精勤手当', 3000, 1, 3000),
('d2222222-3333-0102-a111-111111111111', 'a0000001-3333-42ea-800b-5e476066c582', 'allowance', '精勤手当', 3000, 1, 3000),
('d2222222-3333-0601-a111-111111111111', 'a0000006-3333-42ea-800b-5e476066c581', 'allowance', '精勤手当', 3000, 1, 3000),
('d2222222-3333-0602-a111-111111111111', 'a0000006-3333-42ea-800b-5e476066c582', 'allowance', '精勤手当', 3000, 1, 3000),
-- 加算手当: 未来オアシス
('d2222222-4444-0101-a111-111111111111', 'a0000001-4444-42ea-800b-5e476066c581', 'allowance', '精勤手当', 3000, 1, 3000),
('d2222222-4444-0102-a111-111111111111', 'a0000001-4444-4444-800b-5e476066c582', 'allowance', '精勤手当', 3000, 1, 3000),
('d2222222-4444-0601-a111-111111111111', 'a0000006-4444-42ea-800b-5e476066c581', 'allowance', '精勤手当', 3000, 1, 3000),
('d2222222-4444-0602-a111-111111111111', 'a0000006-4444-4444-800b-5e476066c582', 'allowance', '精勤手当', 3000, 1, 3000),
-- 控除: WS未来
('d3333333-2222-0101-a111-111111111111', 'a0000001-2222-42ea-800b-5e476066c581', 'deduction', '昼食代', 200, 1, 200),
('d3333333-2222-0102-a111-111111111111', 'a0000001-2222-42ea-800b-5e476066c582', 'deduction', '昼食代', 200, 1, 200),
('d3333333-2222-0601-a111-111111111111', 'a0000006-2222-42ea-800b-5e476066c581', 'deduction', '昼食代', 200, 1, 200),
('d3333333-2222-0602-a111-111111111111', 'a0000006-2222-42ea-800b-5e476066c582', 'deduction', '昼食代', 200, 1, 200),
('d3333333-2222-1001-a111-111111111111', 'a0000010-2222-42ea-800b-5e476066c581', 'deduction', '昼食代', 200, 1, 200),
('d3333333-2222-1002-a111-111111111111', 'a0000010-2222-42ea-800b-5e476066c582', 'deduction', '昼食代', 200, 1, 200),
-- 控除: 未来ワークス
('d3333333-3333-0101-a111-111111111111', 'a0000001-3333-42ea-800b-5e476066c581', 'deduction', '昼食代', 200, 1, 200),
('d3333333-3333-0102-a111-111111111111', 'a0000001-3333-42ea-800b-5e476066c582', 'deduction', '昼食代', 200, 1, 200),
('d3333333-3333-0601-a111-111111111111', 'a0000006-3333-42ea-800b-5e476066c581', 'deduction', '昼食代', 200, 1, 200),
('d3333333-3333-0602-a111-111111111111', 'a0000006-3333-42ea-800b-5e476066c582', 'deduction', '昼食代', 200, 1, 200),
-- 控除: 未来オアシス
('d3333333-4444-0101-a111-111111111111', 'a0000001-4444-42ea-800b-5e476066c581', 'deduction', '昼食代', 200, 1, 200),
('d3333333-4444-0102-a111-111111111111', 'a0000001-4444-4444-800b-5e476066c582', 'deduction', '昼食代', 200, 1, 200),
('d3333333-4444-0601-a111-111111111111', 'a0000006-4444-42ea-800b-5e476066c581', 'deduction', '昼食代', 200, 1, 200),
('d3333333-4444-0602-a111-111111111111', 'a0000006-4444-4444-800b-5e476066c582', 'deduction', '昼食代', 200, 1, 200)
ON CONFLICT (id) DO UPDATE SET
  item_category = EXCLUDED.item_category,
  item_name = EXCLUDED.item_name,
  amount = EXCLUDED.amount;

-- 21. 利用者出欠レコード (member_attendance_records) 2026年1月, 6月, 10月
INSERT INTO public.member_attendance_records (office_id, target_period, member_id, status, start_time, end_time, break_minutes, service_hours, has_meal, is_absentee_supported, has_pickup, has_dropoff)
SELECT 
  m.office_id,
  d::date AS target_period,
  m.member_id,
  'present' AS status,
  '09:30:00'::time AS start_time,
  '15:30:00'::time AS end_time,
  60 AS break_minutes,
  5.00 AS service_hours,
  (EXTRACT(DAY FROM d) = 15) AS has_meal,
  false AS is_absentee_supported,
  false AS has_pickup,
  false AS has_dropoff
FROM (
  SELECT '22222222-2222-2222-2222-222222222222'::uuid AS office_id, 'b362ad61-3ab9-42b3-a53c-1b77f985b85a'::uuid AS member_id UNION ALL
  SELECT '22222222-2222-2222-2222-222222222222'::uuid, 'e98c7634-1eb3-4e42-b062-841f39c043e0'::uuid UNION ALL
  SELECT '33333333-3333-3333-3333-333333333333'::uuid, 'a1b2c3d4-e5f6-7890-1234-56789abcdef0'::uuid UNION ALL
  SELECT '33333333-3333-3333-3333-333333333333'::uuid, 'f0e9d8c7-b6a5-4321-0987-6543210fedc2'::uuid UNION ALL
  SELECT '44444444-4444-4444-4444-444444444444'::uuid, 'c5555555-5555-5555-5555-555555555555'::uuid UNION ALL
  SELECT '44444444-4444-4444-4444-444444444444'::uuid, 'c6666666-6666-6666-6666-666666666666'::uuid
) m
CROSS JOIN (
  SELECT generate_series('2026-01-01'::date, '2026-01-22'::date, '1 day'::interval) AS d UNION ALL
  SELECT generate_series('2026-06-01'::date, '2026-06-22'::date, '1 day'::interval) AS d UNION ALL
  SELECT generate_series('2026-10-01'::date, '2026-10-23'::date, '1 day'::interval) AS d UNION ALL
  SELECT generate_series('2026-11-01'::date, '2026-11-20'::date, '1 day'::interval) AS d
) days
WHERE EXTRACT(DOW FROM d) BETWEEN 1 AND 5
ON CONFLICT DO NOTHING;

-- 22. 職員勤務レコード (staff_attendance_records) 2026年1月, 6月, 10月
INSERT INTO public.staff_attendance_records (office_id, staff_id, work_date, start_time, end_time, break_minutes, actual_work_hours, assigned_role)
-- 1. WS未来: 相澤翔太 (専従・サビ管)
SELECT 
  '22222222-2222-2222-2222-222222222222'::uuid,
  '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa'::uuid,
  d::date,
  '08:45:00'::time,
  '17:45:00'::time,
  60,
  8.00,
  '02'
FROM (
  SELECT generate_series('2026-01-01'::date, '2026-01-22'::date, '1 day'::interval) AS d UNION ALL
  SELECT generate_series('2026-06-01'::date, '2026-06-22'::date, '1 day'::interval) AS d UNION ALL
  SELECT generate_series('2026-10-01'::date, '2026-10-23'::date, '1 day'::interval) AS d UNION ALL
  SELECT generate_series('2026-11-01'::date, '2026-11-20'::date, '1 day'::interval) AS d
) days
WHERE EXTRACT(DOW FROM d) BETWEEN 1 AND 5

UNION ALL

-- 2. WS未来: 井上結衣 (専従・職業指導員 / 生活支援員兼務)
SELECT 
  '22222222-2222-2222-2222-222222222222'::uuid,
  'de2d336b-254d-4af7-8e49-5acbda340e67'::uuid,
  d::date,
  '09:00:00'::time,
  '18:00:00'::time,
  60,
  8.00,
  CASE WHEN (EXTRACT(DAY FROM d)::int % 2 = 1) THEN '03' ELSE '04' END
FROM (
  SELECT generate_series('2026-01-01'::date, '2026-01-22'::date, '1 day'::interval) AS d UNION ALL
  SELECT generate_series('2026-06-01'::date, '2026-06-22'::date, '1 day'::interval) AS d UNION ALL
  SELECT generate_series('2026-10-01'::date, '2026-10-23'::date, '1 day'::interval) AS d UNION ALL
  SELECT generate_series('2026-11-01'::date, '2026-11-20'::date, '1 day'::interval) AS d
) days
WHERE EXTRACT(DOW FROM d) BETWEEN 1 AND 5

UNION ALL

-- 3. 未来ワークス: 上田拓海 (専従・生活支援員)
SELECT 
  '33333333-3333-3333-3333-333333333333'::uuid,
  '5ff5e55e-186f-43ce-84d2-aa751d8341b5'::uuid,
  d::date,
  '09:00:00'::time,
  '18:00:00'::time,
  60,
  8.00,
  '04'
FROM (
  SELECT generate_series('2026-01-01'::date, '2026-01-22'::date, '1 day'::interval) AS d UNION ALL
  SELECT generate_series('2026-06-01'::date, '2026-06-22'::date, '1 day'::interval) AS d UNION ALL
  SELECT generate_series('2026-10-01'::date, '2026-10-23'::date, '1 day'::interval) AS d UNION ALL
  SELECT generate_series('2026-11-01'::date, '2026-11-20'::date, '1 day'::interval) AS d
) days
WHERE EXTRACT(DOW FROM d) BETWEEN 1 AND 5

UNION ALL

-- 4. 未来ワークス: 相澤翔太 (兼務・生活支援員、毎週木曜)
SELECT 
  '33333333-3333-3333-3333-333333333333'::uuid,
  '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa'::uuid,
  d::date,
  '13:00:00'::time,
  '17:00:00'::time,
  0,
  4.00,
  '04'
FROM (
  SELECT generate_series('2026-01-01'::date, '2026-01-22'::date, '1 day'::interval) AS d UNION ALL
  SELECT generate_series('2026-06-01'::date, '2026-06-22'::date, '1 day'::interval) AS d UNION ALL
  SELECT generate_series('2026-10-01'::date, '2026-10-23'::date, '1 day'::interval) AS d UNION ALL
  SELECT generate_series('2026-11-01'::date, '2026-11-20'::date, '1 day'::interval) AS d
) days
WHERE EXTRACT(DOW FROM d) = 4

UNION ALL

-- 5. 未来オアシス: 上田拓海 (兼務・職業指導員、毎週金曜)
SELECT 
  '44444444-4444-4444-4444-444444444444'::uuid,
  '5ff5e55e-186f-43ce-84d2-aa751d8341b5'::uuid,
  d::date,
  '13:00:00'::time,
  '18:00:00'::time,
  0,
  5.00,
  '03'
FROM (
  SELECT generate_series('2026-01-01'::date, '2026-01-22'::date, '1 day'::interval) AS d UNION ALL
  SELECT generate_series('2026-06-01'::date, '2026-06-22'::date, '1 day'::interval) AS d UNION ALL
  SELECT generate_series('2026-10-01'::date, '2026-10-23'::date, '1 day'::interval) AS d UNION ALL
  SELECT generate_series('2026-11-01'::date, '2026-11-20'::date, '1 day'::interval) AS d
) days
WHERE EXTRACT(DOW FROM d) = 5;

-- 23. 職員基本勤務予定 (staff_basic_schedules)
INSERT INTO public.staff_basic_schedules (office_id, staff_id, day_of_week, is_work_day, start_time, end_time, break_minutes, remarks) VALUES
-- 1. WS未来: 相澤翔太 (月〜水、金 勤務 / 木は未来ワークス兼務 / 土日公休)
('22222222-2222-2222-2222-222222222222', '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', 0, false, NULL, NULL, 0, '法定休日'),
('22222222-2222-2222-2222-222222222222', '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', 1, true, '08:30:00', '17:30:00', 60, '通常勤務（サビ管専従）'),
('22222222-2222-2222-2222-222222222222', '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', 2, true, '08:30:00', '17:30:00', 60, '通常勤務（サビ管専従）'),
('22222222-2222-2222-2222-222222222222', '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', 3, true, '08:30:00', '17:30:00', 60, '通常勤務（サビ管専従）'),
('22222222-2222-2222-2222-222222222222', '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', 4, false, NULL, NULL, 0, '他事業所（未来ワークス）兼務日'),
('22222222-2222-2222-2222-222222222222', '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', 5, true, '08:30:00', '17:30:00', 60, '通常勤務（サビ管専従）'),
('22222222-2222-2222-2222-222222222222', '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', 6, false, NULL, NULL, 0, '公休'),
-- 2. 未来ワークス: 相澤翔太 (木曜午後のみ兼務)
('33333333-3333-3333-3333-333333333333', '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', 0, false, NULL, NULL, 0, '非勤務日'),
('33333333-3333-3333-3333-333333333333', '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', 1, false, NULL, NULL, 0, '他事業所勤務日'),
('33333333-3333-3333-3333-333333333333', '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', 2, false, NULL, NULL, 0, '他事業所勤務日'),
('33333333-3333-3333-3333-333333333333', '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', 3, false, NULL, NULL, 0, '他事業所勤務日'),
('33333333-3333-3333-3333-333333333333', '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', 4, true, '13:00:00', '17:00:00', 0, '兼務生活支援員'),
('33333333-3333-3333-3333-333333333333', '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', 5, false, NULL, NULL, 0, '他事業所勤務日'),
('33333333-3333-3333-3333-333333333333', '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', 6, false, NULL, NULL, 0, '非勤務日'),
-- 3. WS未来: 井上結衣 (月〜金 週5日フルタイム常勤 / 土日公休)
('22222222-2222-2222-2222-222222222222', 'de2d336b-254d-4af7-8e49-5acbda340e67', 0, false, NULL, NULL, 0, '法定休日'),
('22222222-2222-2222-2222-222222222222', 'de2d336b-254d-4af7-8e49-5acbda340e67', 1, true, '08:30:00', '17:30:00', 60, '通常勤務（職業指導員専従）'),
('22222222-2222-2222-2222-222222222222', 'de2d336b-254d-4af7-8e49-5acbda340e67', 2, true, '08:30:00', '17:30:00', 60, '通常勤務（職業指導員専従）'),
('22222222-2222-2222-2222-222222222222', 'de2d336b-254d-4af7-8e49-5acbda340e67', 3, true, '08:30:00', '17:30:00', 60, '通常勤務（職業指導員専従）'),
('22222222-2222-2222-2222-222222222222', 'de2d336b-254d-4af7-8e49-5acbda340e67', 4, true, '08:30:00', '17:30:00', 60, '通常勤務（職業指導員専従）'),
('22222222-2222-2222-2222-222222222222', 'de2d336b-254d-4af7-8e49-5acbda340e67', 5, true, '08:30:00', '17:30:00', 60, '通常勤務（職業指導員専従）'),
('22222222-2222-2222-2222-222222222222', 'de2d336b-254d-4af7-8e49-5acbda340e67', 6, false, NULL, NULL, 0, '公休'),
-- 4. 未来ワークス: 上田拓海 (月〜木 専従常勤 / 金は未来オアシス兼務)
('33333333-3333-3333-3333-333333333333', '5ff5e55e-186f-43ce-84d2-aa751d8341b5', 0, false, NULL, NULL, 0, '法定休日'),
('33333333-3333-3333-3333-333333333333', '5ff5e55e-186f-43ce-84d2-aa751d8341b5', 1, true, '09:00:00', '18:00:00', 60, '通常勤務（生活支援員）'),
('33333333-3333-3333-3333-333333333333', '5ff5e55e-186f-43ce-84d2-aa751d8341b5', 2, true, '09:00:00', '18:00:00', 60, '通常勤務（生活支援員）'),
('33333333-3333-3333-3333-333333333333', '5ff5e55e-186f-43ce-84d2-aa751d8341b5', 3, true, '09:00:00', '18:00:00', 60, '通常勤務（生活支援員）'),
('33333333-3333-3333-3333-333333333333', '5ff5e55e-186f-43ce-84d2-aa751d8341b5', 4, true, '09:00:00', '18:00:00', 60, '通常勤務（生活支援員）'),
('33333333-3333-3333-3333-333333333333', '5ff5e55e-186f-43ce-84d2-aa751d8341b5', 5, false, NULL, NULL, 0, '他事業所（未来オアシス）兼務日'),
('33333333-3333-3333-3333-333333333333', '5ff5e55e-186f-43ce-84d2-aa751d8341b5', 6, false, NULL, NULL, 0, '公休'),
-- 5. 未来オアシス: 上田拓海 (金曜午後のみ兼務)
('44444444-4444-4444-4444-444444444444', '5ff5e55e-186f-43ce-84d2-aa751d8341b5', 0, false, NULL, NULL, 0, '非勤務日'),
('44444444-4444-4444-4444-444444444444', '5ff5e55e-186f-43ce-84d2-aa751d8341b5', 1, false, NULL, NULL, 0, '他事業所勤務日'),
('44444444-4444-4444-4444-444444444444', '5ff5e55e-186f-43ce-84d2-aa751d8341b5', 2, false, NULL, NULL, 0, '他事業所勤務日'),
('44444444-4444-4444-4444-444444444444', '5ff5e55e-186f-43ce-84d2-aa751d8341b5', 3, false, NULL, NULL, 0, '他事業所勤務日'),
('44444444-4444-4444-4444-444444444444', '5ff5e55e-186f-43ce-84d2-aa751d8341b5', 4, false, NULL, NULL, 0, '他事業所勤務日'),
('44444444-4444-4444-4444-444444444444', '5ff5e55e-186f-43ce-84d2-aa751d8341b5', 5, true, '13:00:00', '18:00:00', 0, '兼務職業指導員'),
('44444444-4444-4444-4444-444444444444', '5ff5e55e-186f-43ce-84d2-aa751d8341b5', 6, false, NULL, NULL, 0, '非勤務日')
ON CONFLICT (office_id, staff_id, day_of_week) DO UPDATE SET
  is_work_day = EXCLUDED.is_work_day,
  start_time = EXCLUDED.start_time,
  end_time = EXCLUDED.end_time,
  break_minutes = EXCLUDED.break_minutes,
  remarks = EXCLUDED.remarks;

-- 24. 職員例外勤務予定 (staff_exception_schedules)
INSERT INTO public.staff_exception_schedules (office_id, staff_id, target_date, is_work_day, start_time, end_time, break_minutes, remarks) VALUES
-- 相澤翔太: 10/14 有休取得
('22222222-2222-2222-2222-222222222222', '563bb18c-8d3b-44ca-8fec-1fb32a71c8aa', '2026-10-14', false, NULL, NULL, 0, '私用のため有給休暇取得'),
-- 井上結衣: 10/21 午後更新研修受講（午前のみ時短勤務）
('22222222-2222-2222-2222-222222222222', 'de2d336b-254d-4af7-8e49-5acbda340e67', '2026-10-21', true, '08:30:00', '12:30:00', 0, '午後サービス管理責任者更新研修受講のため時短'),
-- 上田拓海: 10/24 土曜地域イベント特別出勤
('33333333-3333-3333-3333-333333333333', '5ff5e55e-186f-43ce-84d2-aa751d8341b5', '2026-10-24', true, '09:00:00', '15:00:00', 60, '地域福祉バザーイベント対応特別出勤')
ON CONFLICT (office_id, staff_id, target_date) DO UPDATE SET
  is_work_day = EXCLUDED.is_work_day,
  start_time = EXCLUDED.start_time,
  end_time = EXCLUDED.end_time,
  break_minutes = EXCLUDED.break_minutes,
  remarks = EXCLUDED.remarks;

-- 25. 利用者基本利用予定 (member_basic_schedules)
INSERT INTO public.member_basic_schedules (office_id, member_id, day_of_week, is_scheduled, status, start_time, end_time, break_minutes, has_meal, has_pickup, has_dropoff, remarks) VALUES
-- 1. WS未来: 江口春奈 (月〜金 週5日通所、昼食あり、送迎なし)
('22222222-2222-2222-2222-222222222222', 'b362ad61-3ab9-42b3-a53c-1b77f985b85a', 0, false, 'absent', NULL, NULL, 0, false, false, false, '休所日'),
('22222222-2222-2222-2222-222222222222', 'b362ad61-3ab9-42b3-a53c-1b77f985b85a', 1, true, 'present', '09:30:00', '15:30:00', 60, true, false, false, '定例通所（自主通勤）'),
('22222222-2222-2222-2222-222222222222', 'b362ad61-3ab9-42b3-a53c-1b77f985b85a', 2, true, 'present', '09:30:00', '15:30:00', 60, true, false, false, '定例通所（自主通勤）'),
('22222222-2222-2222-2222-222222222222', 'b362ad61-3ab9-42b3-a53c-1b77f985b85a', 3, true, 'present', '09:30:00', '15:30:00', 60, true, false, false, '定例通所（自主通勤）'),
('22222222-2222-2222-2222-222222222222', 'b362ad61-3ab9-42b3-a53c-1b77f985b85a', 4, true, 'present', '09:30:00', '15:30:00', 60, true, false, false, '定例通所（自主通勤）'),
('22222222-2222-2222-2222-222222222222', 'b362ad61-3ab9-42b3-a53c-1b77f985b85a', 5, true, 'present', '09:30:00', '15:30:00', 60, true, false, false, '定例通所（自主通勤）'),
('22222222-2222-2222-2222-222222222222', 'b362ad61-3ab9-42b3-a53c-1b77f985b85a', 6, false, 'absent', NULL, NULL, 0, false, false, false, '休所日'),
-- 2. WS未来: 大西智也 (月火木金 週4日通所、水曜休み、昼食あり、送迎往復あり)
('22222222-2222-2222-2222-222222222222', 'e98c7634-1eb3-4e42-b062-841f39c043e0', 0, false, 'absent', NULL, NULL, 0, false, false, false, '休所日'),
('22222222-2222-2222-2222-222222222222', 'e98c7634-1eb3-4e42-b062-841f39c043e0', 1, true, 'present', '09:30:00', '15:30:00', 60, true, true, true, '定例通所（送迎利用）'),
('22222222-2222-2222-2222-222222222222', 'e98c7634-1eb3-4e42-b062-841f39c043e0', 2, true, 'present', '09:30:00', '15:30:00', 60, true, true, true, '定例通所（送迎利用）'),
('22222222-2222-2222-2222-222222222222', 'e98c7634-1eb3-4e42-b062-841f39c043e0', 3, false, 'absent', NULL, NULL, 0, false, false, false, '定例外利用なし（自宅休養日）'),
('22222222-2222-2222-2222-222222222222', 'e98c7634-1eb3-4e42-b062-841f39c043e0', 4, true, 'present', '09:30:00', '15:30:00', 60, true, true, true, '定例通所（送迎利用）'),
('22222222-2222-2222-2222-222222222222', 'e98c7634-1eb3-4e42-b062-841f39c043e0', 5, true, 'present', '09:30:00', '15:30:00', 60, true, true, true, '定例通所（送迎利用）'),
('22222222-2222-2222-2222-222222222222', 'e98c7634-1eb3-4e42-b062-841f39c043e0', 6, false, 'absent', NULL, NULL, 0, false, false, false, '休所日'),
-- 3. 未来ワークス: 佐藤健太 (月〜金 週5日通所、昼食あり、送迎なし)
('33333333-3333-3333-3333-333333333333', 'a1b2c3d4-e5f6-7890-1234-56789abcdef0', 0, false, 'absent', NULL, NULL, 0, false, false, false, '休所日'),
('33333333-3333-3333-3333-333333333333', 'a1b2c3d4-e5f6-7890-1234-56789abcdef0', 1, true, 'present', '09:30:00', '15:30:00', 60, true, false, false, '定例通所（自主通所）'),
('33333333-3333-3333-3333-333333333333', 'a1b2c3d4-e5f6-7890-1234-56789abcdef0', 2, true, 'present', '09:30:00', '15:30:00', 60, true, false, false, '定例通所（自主通所）'),
('33333333-3333-3333-3333-333333333333', 'a1b2c3d4-e5f6-7890-1234-56789abcdef0', 3, true, 'present', '09:30:00', '15:30:00', 60, true, false, false, '定例通所（自主通所）'),
('33333333-3333-3333-3333-333333333333', 'a1b2c3d4-e5f6-7890-1234-56789abcdef0', 4, true, 'present', '09:30:00', '15:30:00', 60, true, false, false, '定例通所（自主通所）'),
('33333333-3333-3333-3333-333333333333', 'a1b2c3d4-e5f6-7890-1234-56789abcdef0', 5, true, 'present', '09:30:00', '15:30:00', 60, true, false, false, '定例通所（自主通所）'),
('33333333-3333-3333-3333-333333333333', 'a1b2c3d4-e5f6-7890-1234-56789abcdef0', 6, false, 'absent', NULL, NULL, 0, false, false, false, '休所日'),
-- 4. 未来ワークス: 高橋結衣 (火・水・木 週3日通所、時短10:00〜15:00、送迎利用)
('33333333-3333-3333-3333-333333333333', 'f0e9d8c7-b6a5-4321-0987-6543210fedc2', 0, false, 'absent', NULL, NULL, 0, false, false, false, '休所日'),
('33333333-3333-3333-3333-333333333333', 'f0e9d8c7-b6a5-4321-0987-6543210fedc2', 1, false, 'absent', NULL, NULL, 0, false, false, false, '定例外利用なし'),
('33333333-3333-3333-3333-333333333333', 'f0e9d8c7-b6a5-4321-0987-6543210fedc2', 2, true, 'present', '10:00:00', '15:00:00', 60, true, true, true, '定例通所（時短・送迎利用）'),
('33333333-3333-3333-3333-333333333333', 'f0e9d8c7-b6a5-4321-0987-6543210fedc2', 3, true, 'present', '10:00:00', '15:00:00', 60, true, true, true, '定例通所（時短・送迎利用）'),
('33333333-3333-3333-3333-333333333333', 'f0e9d8c7-b6a5-4321-0987-6543210fedc2', 4, true, 'present', '10:00:00', '15:00:00', 60, true, true, true, '定例通所（時短・送迎利用）'),
('33333333-3333-3333-3333-333333333333', 'f0e9d8c7-b6a5-4321-0987-6543210fedc2', 5, false, 'absent', NULL, NULL, 0, false, false, false, '定例外利用なし'),
('33333333-3333-3333-3333-333333333333', 'f0e9d8c7-b6a5-4321-0987-6543210fedc2', 6, false, 'absent', NULL, NULL, 0, false, false, false, '休所日'),
-- 5. 未来オアシス: 渡辺修 (月〜金 週5日通所、昼食あり、送迎なし)
('44444444-4444-4444-4444-444444444444', 'c5555555-5555-5555-5555-555555555555', 0, false, 'absent', NULL, NULL, 0, false, false, false, '休所日'),
('44444444-4444-4444-4444-444444444444', 'c5555555-5555-5555-5555-555555555555', 1, true, 'present', '09:30:00', '15:30:00', 60, true, false, false, '定例通所'),
('44444444-4444-4444-4444-444444444444', 'c5555555-5555-5555-5555-555555555555', 2, true, 'present', '09:30:00', '15:30:00', 60, true, false, false, '定例通所'),
('44444444-4444-4444-4444-444444444444', 'c5555555-5555-5555-5555-555555555555', 3, true, 'present', '09:30:00', '15:30:00', 60, true, false, false, '定例通所'),
('44444444-4444-4444-4444-444444444444', 'c5555555-5555-5555-5555-555555555555', 4, true, 'present', '09:30:00', '15:30:00', 60, true, false, false, '定例通所'),
('44444444-4444-4444-4444-444444444444', 'c5555555-5555-5555-5555-555555555555', 5, true, 'present', '09:30:00', '15:30:00', 60, true, false, false, '定例通所'),
('44444444-4444-4444-4444-444444444444', 'c5555555-5555-5555-5555-555555555555', 6, false, 'absent', NULL, NULL, 0, false, false, false, '休所日'),
-- 6. 未来オアシス: 小林さくら (月〜金 週5日通所、昼食あり、送迎往復あり)
('44444444-4444-4444-4444-444444444444', 'c6666666-6666-6666-6666-666666666666', 0, false, 'absent', NULL, NULL, 0, false, false, false, '休所日'),
('44444444-4444-4444-4444-444444444444', 'c6666666-6666-6666-6666-666666666666', 1, true, 'present', '09:30:00', '15:30:00', 60, true, true, true, '定例通所（送迎利用）'),
('44444444-4444-4444-4444-444444444444', 'c6666666-6666-6666-6666-666666666666', 2, true, 'present', '09:30:00', '15:30:00', 60, true, true, true, '定例通所（送迎利用）'),
('44444444-4444-4444-4444-444444444444', 'c6666666-6666-6666-6666-666666666666', 3, true, 'present', '09:30:00', '15:30:00', 60, true, true, true, '定例通所（送迎利用）'),
('44444444-4444-4444-4444-444444444444', 'c6666666-6666-6666-6666-666666666666', 4, true, 'present', '09:30:00', '15:30:00', 60, true, true, true, '定例通所（送迎利用）'),
('44444444-4444-4444-4444-444444444444', 'c6666666-6666-6666-6666-666666666666', 5, true, 'present', '09:30:00', '15:30:00', 60, true, true, true, '定例通所（送迎利用）'),
('44444444-4444-4444-4444-444444444444', 'c6666666-6666-6666-6666-666666666666', 6, false, 'absent', NULL, NULL, 0, false, false, false, '休所日')
ON CONFLICT (office_id, member_id, day_of_week) DO UPDATE SET
  is_scheduled = EXCLUDED.is_scheduled,
  status = EXCLUDED.status,
  start_time = EXCLUDED.start_time,
  end_time = EXCLUDED.end_time,
  break_minutes = EXCLUDED.break_minutes,
  has_meal = EXCLUDED.has_meal,
  has_pickup = EXCLUDED.has_pickup,
  has_dropoff = EXCLUDED.has_dropoff,
  remarks = EXCLUDED.remarks;

-- 27. サービス費用明細スナップショット (service_billing_snapshot_details)
INSERT INTO public.service_billing_snapshot_details (summary_id, reward_item_id, service_code, item_name, item_category, unit_value, count, total_item_units)
SELECT 
  s.id AS summary_id,
  NULL AS reward_item_id,
  '111111' AS service_code,
  '就労継続支援Ｂ型サービス費(7.5:1)' AS item_name,
  'base_reward' AS item_category,
  584.00 AS unit_value,
  s.attendance_days AS count,
  s.base_reward_units AS total_item_units
FROM public.service_billing_snapshot s
ON CONFLICT DO NOTHING;

INSERT INTO public.service_billing_snapshot_details (summary_id, reward_item_id, service_code, item_name, item_category, unit_value, count, total_item_units)
SELECT 
  s.id AS summary_id,
  '66666666-0000-0000-0000-000000000005'::uuid AS reward_item_id,
  '521131' AS service_code,
  '目標工賃達成指導員配置加算' AS item_name,
  'addition' AS item_category,
  16.00 AS unit_value,
  s.attendance_days AS count,
  s.attendance_days * 16 AS total_item_units
FROM public.service_billing_snapshot s
ON CONFLICT DO NOTHING;

INSERT INTO public.service_billing_snapshot_details (summary_id, reward_item_id, service_code, item_name, item_category, unit_value, count, total_item_units)
SELECT 
  s.id AS summary_id,
  '66666666-0000-0000-0000-000000000006'::uuid AS reward_item_id,
  '521141' AS service_code,
  '食事提供体制加算' AS item_name,
  'addition' AS item_category,
  30.00 AS unit_value,
  10 AS count,
  300 AS total_item_units
FROM public.service_billing_snapshot s
WHERE s.addition_units > 250
ON CONFLICT DO NOTHING;

-- 28. サービス提供体制スナップショット (service_provision_system_snapshot)
-- 2026年4月〜10月 確定スナップショット
INSERT INTO public.service_provision_system_snapshot (
  id, office_id, service_type_id, target_period, target_year,
  operating_days, total_utilization, avg_members_per_day, previous_year_avg_members,
  capacity, is_capacity_excess, direct_care_work_hours, standard_monthly_hours,
  direct_care_fte, has_full_time_direct_care, actual_staffing_ratio, determined_staffing_ratio,
  is_staffing_shortage, annual_average_wage, determined_wage_tier, status
) VALUES
('77777777-0000-0000-0000-000000000004', '22222222-2222-2222-2222-222222222222', '11111111-0000-0000-0000-000000000001', '2026-04', '2026', 22, 420, 19.09, 19.50, 20, false, 440.00, 160.00, 2.75, true, 6.94, '7.5:1配置', false, 42000, '4万円以上4万5千円未満', 'confirmed'),
('77777777-0000-0000-0000-000000000005', '22222222-2222-2222-2222-222222222222', '11111111-0000-0000-0000-000000000001', '2026-05', '2026', 20, 390, 19.50, 19.50, 20, false, 432.00, 160.00, 2.70, true, 7.22, '7.5:1配置', false, 42000, '4万円以上4万5千円未満', 'confirmed'),
('77777777-0000-0000-0000-000000000006', '22222222-2222-2222-2222-222222222222', '11111111-0000-0000-0000-000000000001', '2026-06', '2026', 22, 430, 19.55, 19.50, 20, false, 448.00, 160.00, 2.80, true, 6.98, '7.5:1配置', false, 42000, '4万円以上4万5千円未満', 'confirmed'),
('77777777-0000-0000-0000-000000000007', '22222222-2222-2222-2222-222222222222', '11111111-0000-0000-0000-000000000001', '2026-07', '2026', 22, 425, 19.32, 19.50, 20, false, 440.00, 160.00, 2.75, true, 7.03, '7.5:1配置', false, 42000, '4万円以上4万5千円未満', 'confirmed'),
('77777777-0000-0000-0000-000000000008', '22222222-2222-2222-2222-222222222222', '11111111-0000-0000-0000-000000000001', '2026-08', '2026', 21, 410, 19.52, 19.50, 20, false, 435.00, 160.00, 2.72, true, 7.18, '7.5:1配置', false, 42000, '4万円以上4万5千円未満', 'confirmed'),
('77777777-0000-0000-0000-000000000009', '22222222-2222-2222-2222-222222222222', '11111111-0000-0000-0000-000000000001', '2026-09', '2026', 20, 395, 19.75, 19.50, 20, false, 440.00, 160.00, 2.75, true, 7.18, '7.5:1配置', false, 42000, '4万円以上4万5千円未満', 'confirmed'),
('77777777-0000-0000-0000-000000000010', '22222222-2222-2222-2222-222222222222', '11111111-0000-0000-0000-000000000001', '2026-10', '2026', 21, 415, 19.76, 19.50, 20, false, 448.00, 160.00, 2.80, true, 7.06, '7.5:1配置', false, 42000, '4万円以上4万5千円未満', 'confirmed')
ON CONFLICT (office_id, service_type_id, target_period) DO UPDATE SET
  operating_days = EXCLUDED.operating_days,
  total_utilization = EXCLUDED.total_utilization,
  avg_members_per_day = EXCLUDED.avg_members_per_day,
  direct_care_fte = EXCLUDED.direct_care_fte,
  actual_staffing_ratio = EXCLUDED.actual_staffing_ratio,
  determined_staffing_ratio = EXCLUDED.determined_staffing_ratio,
  status = EXCLUDED.status;

-- 29. サービス提供体制スナップショット明細 (service_provision_system_snapshot_details)
INSERT INTO public.service_provision_system_snapshot_details (
  summary_id, role_code, role_name, is_direct_care, total_actual_hours, fte_value, full_time_count, part_time_count
)
SELECT 
  s.id AS summary_id,
  '03' AS role_code,
  '職業指導員' AS role_name,
  true AS is_direct_care,
  240.00 AS total_actual_hours,
  1.50 AS fte_value,
  1 AS full_time_count,
  1 AS part_time_count
FROM public.service_provision_system_snapshot s
ON CONFLICT DO NOTHING;

INSERT INTO public.service_provision_system_snapshot_details (
  summary_id, role_code, role_name, is_direct_care, total_actual_hours, fte_value, full_time_count, part_time_count
)
SELECT 
  s.id AS summary_id,
  '04' AS role_code,
  '生活支援員' AS role_name,
  true AS is_direct_care,
  200.00 AS total_actual_hours,
  1.25 AS fte_value,
  1 AS full_time_count,
  1 AS part_time_count
FROM public.service_provision_system_snapshot s
ON CONFLICT DO NOTHING;


-- 26. 利用者例外利用予定 (member_exception_schedules)
INSERT INTO public.member_exception_schedules (office_id, member_id, target_date, is_scheduled, status, start_time, end_time, break_minutes, has_meal, has_pickup, has_dropoff, remarks) VALUES
-- 江口春奈: 10/15 定期通院のため遅刻通所（11:00〜15:30）
('22222222-2222-2222-2222-222222222222', 'b362ad61-3ab9-42b3-a53c-1b77f985b85a', '2026-10-15', true, 'present', '11:00:00', '15:30:00', 60, true, false, false, '定期通院のため11時通所'),
-- 大西智也: 10/21 祝日振替通所（水曜だが臨時利用、送迎・昼食あり）
('22222222-2222-2222-2222-222222222222', 'e98c7634-1eb3-4e42-b062-841f39c043e0', '2026-10-21', true, 'present', '09:30:00', '15:30:00', 60, true, true, true, '祝日振替による臨時通所利用'),
-- 佐藤健太: 10/23 体調不良による事前欠席届
('33333333-3333-3333-3333-333333333333', 'a1b2c3d4-e5f6-7890-1234-56789abcdef0', '2026-10-23', false, 'absent', NULL, NULL, 0, false, false, false, '体調不良による事前欠席連絡'),
-- 高橋結衣: 10/14 保護者送迎のため事業所送迎不要
('33333333-3333-3333-3333-333333333333', 'f0e9d8c7-b6a5-4321-0987-6543210fedc2', '2026-10-14', true, 'present', '10:00:00', '15:00:00', 60, true, false, false, '家族送迎のため事業所送迎キャンセル')
ON CONFLICT (office_id, member_id, target_date) DO UPDATE SET
  is_scheduled = EXCLUDED.is_scheduled,
  status = EXCLUDED.status,
  start_time = EXCLUDED.start_time,
  end_time = EXCLUDED.end_time,
  break_minutes = EXCLUDED.break_minutes,
  has_meal = EXCLUDED.has_meal,
  has_pickup = EXCLUDED.has_pickup,
  has_dropoff = EXCLUDED.has_dropoff,
  remarks = EXCLUDED.remarks;

-- 27. サービス費用明細スナップショット (service_billing_snapshot_details)
INSERT INTO public.service_billing_snapshot_details (summary_id, reward_item_id, service_code, item_name, item_category, unit_value, count, total_item_units)
SELECT 
  s.id AS summary_id,
  NULL AS reward_item_id,
  '111111' AS service_code,
  '就労継続支援Ｂ型サービス費(7.5:1)' AS item_name,
  'base_reward' AS item_category,
  584.00 AS unit_value,
  s.attendance_days AS count,
  s.base_reward_units AS total_item_units
FROM public.service_billing_snapshot s
ON CONFLICT DO NOTHING;

INSERT INTO public.service_billing_snapshot_details (summary_id, reward_item_id, service_code, item_name, item_category, unit_value, count, total_item_units)
SELECT 
  s.id AS summary_id,
  '66666666-0000-0000-0000-000000000005'::uuid AS reward_item_id,
  '521131' AS service_code,
  '目標工賃達成指導員配置加算' AS item_name,
  'addition' AS item_category,
  16.00 AS unit_value,
  s.attendance_days AS count,
  s.attendance_days * 16 AS total_item_units
FROM public.service_billing_snapshot s
ON CONFLICT DO NOTHING;

INSERT INTO public.service_billing_snapshot_details (summary_id, reward_item_id, service_code, item_name, item_category, unit_value, count, total_item_units)
SELECT 
  s.id AS summary_id,
  '66666666-0000-0000-0000-000000000006'::uuid AS reward_item_id,
  '521141' AS service_code,
  '食事提供体制加算' AS item_name,
  'addition' AS item_category,
  30.00 AS unit_value,
  10 AS count,
  300 AS total_item_units
FROM public.service_billing_snapshot s
WHERE s.addition_units > 250
ON CONFLICT DO NOTHING;

-- 28. サービス提供体制スナップショット (service_provision_system_snapshot)
-- 2026年4月〜10月 確定スナップショット
INSERT INTO public.service_provision_system_snapshot (
  id, office_id, service_type_id, target_period, target_year,
  operating_days, total_utilization, avg_members_per_day, previous_year_avg_members,
  capacity, is_capacity_excess, direct_care_work_hours, standard_monthly_hours,
  direct_care_fte, has_full_time_direct_care, actual_staffing_ratio, determined_staffing_ratio,
  is_staffing_shortage, annual_average_wage, determined_wage_tier, status
) VALUES
('77777777-0000-0000-0000-000000000004', '22222222-2222-2222-2222-222222222222', '11111111-0000-0000-0000-000000000001', '2026-04', '2026', 22, 420, 19.09, 19.50, 20, false, 440.00, 160.00, 2.75, true, 6.94, '7.5:1配置', false, 42000, '4万円以上4万5千円未満', 'confirmed'),
('77777777-0000-0000-0000-000000000005', '22222222-2222-2222-2222-222222222222', '11111111-0000-0000-0000-000000000001', '2026-05', '2026', 20, 390, 19.50, 19.50, 20, false, 432.00, 160.00, 2.70, true, 7.22, '7.5:1配置', false, 42000, '4万円以上4万5千円未満', 'confirmed'),
('77777777-0000-0000-0000-000000000006', '22222222-2222-2222-2222-222222222222', '11111111-0000-0000-0000-000000000001', '2026-06', '2026', 22, 430, 19.55, 19.50, 20, false, 448.00, 160.00, 2.80, true, 6.98, '7.5:1配置', false, 42000, '4万円以上4万5千円未満', 'confirmed'),
('77777777-0000-0000-0000-000000000007', '22222222-2222-2222-2222-222222222222', '11111111-0000-0000-0000-000000000001', '2026-07', '2026', 22, 425, 19.32, 19.50, 20, false, 440.00, 160.00, 2.75, true, 7.03, '7.5:1配置', false, 42000, '4万円以上4万5千円未満', 'confirmed'),
('77777777-0000-0000-0000-000000000008', '22222222-2222-2222-2222-222222222222', '11111111-0000-0000-0000-000000000001', '2026-08', '2026', 21, 410, 19.52, 19.50, 20, false, 435.00, 160.00, 2.72, true, 7.18, '7.5:1配置', false, 42000, '4万円以上4万5千円未満', 'confirmed'),
('77777777-0000-0000-0000-000000000009', '22222222-2222-2222-2222-222222222222', '11111111-0000-0000-0000-000000000001', '2026-09', '2026', 20, 395, 19.75, 19.50, 20, false, 440.00, 160.00, 2.75, true, 7.18, '7.5:1配置', false, 42000, '4万円以上4万5千円未満', 'confirmed'),
('77777777-0000-0000-0000-000000000010', '22222222-2222-2222-2222-222222222222', '11111111-0000-0000-0000-000000000001', '2026-10', '2026', 21, 415, 19.76, 19.50, 20, false, 448.00, 160.00, 2.80, true, 7.06, '7.5:1配置', false, 42000, '4万円以上4万5千円未満', 'confirmed')
ON CONFLICT (office_id, service_type_id, target_period) DO UPDATE SET
  operating_days = EXCLUDED.operating_days,
  total_utilization = EXCLUDED.total_utilization,
  avg_members_per_day = EXCLUDED.avg_members_per_day,
  direct_care_fte = EXCLUDED.direct_care_fte,
  actual_staffing_ratio = EXCLUDED.actual_staffing_ratio,
  determined_staffing_ratio = EXCLUDED.determined_staffing_ratio,
  status = EXCLUDED.status;

-- 29. サービス提供体制スナップショット明細 (service_provision_system_snapshot_details)
INSERT INTO public.service_provision_system_snapshot_details (
  summary_id, role_code, role_name, is_direct_care, total_actual_hours, fte_value, full_time_count, part_time_count
)
SELECT 
  s.id AS summary_id,
  '03' AS role_code,
  '職業指導員' AS role_name,
  true AS is_direct_care,
  240.00 AS total_actual_hours,
  1.50 AS fte_value,
  1 AS full_time_count,
  1 AS part_time_count
FROM public.service_provision_system_snapshot s
ON CONFLICT DO NOTHING;

INSERT INTO public.service_provision_system_snapshot_details (
  summary_id, role_code, role_name, is_direct_care, total_actual_hours, fte_value, full_time_count, part_time_count
)
SELECT 
  s.id AS summary_id,
  '04' AS role_code,
  '生活支援員' AS role_name,
  true AS is_direct_care,
  200.00 AS total_actual_hours,
  1.25 AS fte_value,
  1 AS full_time_count,
  1 AS part_time_count
FROM public.service_provision_system_snapshot s
ON CONFLICT DO NOTHING;


