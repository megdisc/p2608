-- 加算・減算項目マスタ (reward_items) の occurrence_type を公的算定単位へ正規化
-- daily: 1日につき / per_time: 1回につき / one_way: 片道につき / monthly: 1月につき

COMMENT ON COLUMN public.reward_items.occurrence_type IS '算定単位（daily: 1日につき / per_time: 1回につき / one_way: 片道につき / monthly: 1月につき）';

-- 送迎加算: 片道につき (one_way)
UPDATE public.reward_items
SET occurrence_type = 'one_way',
    updated_at = timezone('utc'::text, now())
WHERE code IN ('521111', '521112');

-- 欠席時対応加算: 1回につき (per_time)
UPDATE public.reward_items
SET occurrence_type = 'per_time',
    updated_at = timezone('utc'::text, now())
WHERE code IN ('521121', '521122');

-- 帰宅時支援加算: 1回につき (per_time) かつ 月1回限度
UPDATE public.reward_items
SET occurrence_type = 'per_time',
    monthly_limit_count = 1,
    updated_at = timezone('utc'::text, now())
WHERE code = '531121';

-- 各種減算（基本報酬日額に対する定率減算）: 1日につき (daily)
UPDATE public.reward_items
SET occurrence_type = 'daily',
    updated_at = timezone('utc'::text, now())
WHERE code IN ('521191', '521192', '521193', '521194', '522191', '522192');
