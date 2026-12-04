import { useState, useEffect, useCallback, useMemo } from 'react';
import { DataPage, Button, type Column } from '../components';
import { supabase } from '../lib';
import { useAlert } from '../contexts';
import { TABLE_COLUMNS, MESSAGES, BUTTON_LABELS, PAGE_NAMES } from '../constants';
import { getCurrentJSTDateOnly, recomputeHistoryPeriods, findDuplicatePeriodStartDates } from '../utils';
import {
  DEFAULT_CAPACITY_TIER_DEFINITIONS,
  getCapacityTierIndex,
  resolveCapacityForDate,
  resolveCapacityTier,
  type CapacityTierDefinition,
  type ServiceTypeCapacityPeriod,
} from '../utils/subtractionJudgement';
import type { OfficeTableItem, ServiceTypeTableItem } from '../types';

const B_TYPE_SERVICE_TYPE_ID = '11111111-0000-0000-0000-000000000001';
const DEFAULT_CAPACITY = 20;

// 定員規模連動加算のバケット定義（codesは 0:20人以下, 1:21-40, 2:41-60, 3:61-80, 4:81人以上 の順）
type CapacityTierBucket = { value: string; label: string; codes: string[] };

// B型 サービス体制届出項目の定義（令和6年度改定）
// 各グループは排他選択（なし／いずれか1区分）。定員規模別加算は区分のみ選択し、定員規模コードは当該履歴の定員から自動決定する。
type NotificationGroup = {
  key: string;
  header: string;
  codes: string[];
  capacityTierBuckets?: CapacityTierBucket[];
};

const NOTIFICATION_GROUPS: NotificationGroup[] = [
  {
    key: 'target_wage_instructor',
    header: '目標工賃達成指導員配置加算',
    codes: ['521131', '521132', '521133', '521134', '521135'],
    capacityTierBuckets: [
      { value: 'enabled', label: '届出あり', codes: ['521131', '521132', '521133', '521134', '521135'] },
    ],
  },
  { key: 'target_wage_achievement', header: '目標工賃達成加算', codes: ['521136'] },
  { key: 'welfare_specialist', header: '福祉専門職員配置等加算', codes: ['521151', '521152', '521153'] },
  {
    key: 'severe_support',
    header: '重度者支援体制加算',
    codes: ['521161', '521163', '521164', '521165', '521166', '521162', '521167', '521168', '521169', '521170'],
    capacityTierBuckets: [
      { value: 'tier_1', label: '(I)', codes: ['521161', '521163', '521164', '521165', '521166'] },
      { value: 'tier_2', label: '(II)', codes: ['521162', '521167', '521168', '521169', '521170'] },
    ],
  },
  { key: 'visual_hearing_support', header: '視覚・聴覚言語障害者支援体制加算', codes: ['521172', '521171'] },
  { key: 'higher_brain_support', header: '高次脳機能障害者支援体制加算', codes: ['521173'] },
  { key: 'peer_support', header: 'ピアサポート実施加算', codes: ['521174'] },
  { key: 'treatment_improvement', header: '福祉・介護職員等処遇改善加算', codes: ['521181', '521182', '521183', '521184'] },
  { key: 'meal_provision', header: '食事提供体制加算', codes: ['521141'] },
  { key: 'transport_type', header: '送迎加算', codes: ['521111', '521112'] },
  { key: 'community_collaboration', header: '地域協働加算', codes: ['521291'] },
  { key: 'social_life_support', header: '社会生活支援特別加算', codes: ['521251'] },
  { key: 'medical_collaboration_7', header: '医療連携体制加算', codes: ['521269'] },
];

const MANAGED_B_TYPE_CODES = new Set<string>(NOTIFICATION_GROUPS.flatMap(g => g.codes));

export type OfficeRewardHistoryItem = {
  id: string; // summary_id (UUID or NEW-xxx)
  office_id: string;
  service_type_id: string;
  valid_from: string;
  valid_to: string | null;
  capacity: number;
  // 届出グループごとの選択値（キー: NotificationGroup.key、値: 空文字＝なし）
  [groupKey: string]: any;
  // 画面上の管理列に含まれない項目IDの保持用（B型以外の支援種別や減算等を破壊しないため）
  preservedOtherRewardItemIds: string[];
};

export type OfficeServiceTypeRewardGroup = {
  id: string; // composite key: `${office_id}__${service_type_id}`
  office_id: string;
  office_code: string;
  office_name: string;
  service_type_id: string;
  service_type_code: string;
  service_type_name: string;
  rewards: OfficeRewardHistoryItem[];
};

type RewardItemMinimal = {
  id: string;
  service_type_id: string;
  code: string;
  name: string;
  item_category: string;
};

/** 選択肢を生成（定員規模連動加算は区分のみ表示、それ以外はマスタ名称からグループ名を除いた区分ラベル） */
const buildOptions = (group: NotificationGroup, items: RewardItemMinimal[]) => {
  if (group.capacityTierBuckets && group.capacityTierBuckets.length > 0) {
    return [
      { value: '', label: 'なし' },
      ...group.capacityTierBuckets.map(b => ({ value: b.value, label: b.label })),
    ];
  }
  return [
    { value: '', label: 'なし' },
    ...group.codes
      .map(code => items.find(ri => ri.service_type_id === B_TYPE_SERVICE_TYPE_ID && ri.code === code))
      .filter((ri): ri is RewardItemMinimal => Boolean(ri))
      .map(ri => {
        const suffix = ri.name.startsWith(group.header) ? ri.name.slice(group.header.length).trim() : ri.name;
        return { value: ri.code, label: suffix || '届出あり' };
      }),
  ];
};

const isBTypeId = (serviceTypeId: string, serviceTypes?: ServiceTypeTableItem[]): boolean => {
  if (serviceTypeId === B_TYPE_SERVICE_TYPE_ID) return true;
  const st = serviceTypes?.find(t => t.id === serviceTypeId);
  return Boolean(st && (st.code === '21' || st.name.includes('B型')));
};

const generateId = () => {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
        const r = (Math.random() * 16) | 0;
        return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
      });
};

export function OfficeRewardPage() {
  const [data, setData] = useState<OfficeServiceTypeRewardGroup[]>([]);
  const [rewardItems, setRewardItems] = useState<RewardItemMinimal[]>([]);
  const [serviceTypes, setServiceTypes] = useState<ServiceTypeTableItem[]>([]);
  const [capacityTiers, setCapacityTiers] = useState<CapacityTierDefinition[]>(DEFAULT_CAPACITY_TIER_DEFINITIONS);
  const [loading, setLoading] = useState(true);

  const { showAlert } = useAlert();

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [
        summariesRes,
        detailsRes,
        officesRes,
        serviceTypesRes,
        rewardItemsRes,
        capacityTiersRes,
      ] = await Promise.all([
        supabase.from('office_reward_setting_summaries').select('*').order('valid_from', { ascending: false }),
        supabase.from('office_reward_setting_details').select('*'),
        supabase.from('offices').select('*').eq('is_deleted', false).order('code', { ascending: true }),
        supabase.from('service_types').select('*').order('code', { ascending: true }),
        supabase.from('reward_items').select('*').order('code', { ascending: true }),
        supabase.from('capacity_tiers').select('*').order('min_capacity', { ascending: true }),
      ]);

      if (summariesRes.error) throw summariesRes.error;
      if (detailsRes.error) throw detailsRes.error;
      if (officesRes.error) throw officesRes.error;
      if (serviceTypesRes.error) throw serviceTypesRes.error;
      if (rewardItemsRes.error) throw rewardItemsRes.error;

      const loadedOffices: OfficeTableItem[] = officesRes.data || [];
      const loadedSTs: ServiceTypeTableItem[] = serviceTypesRes.data || [];
      const loadedRewardItems: RewardItemMinimal[] = (rewardItemsRes.data || []).map((ri: any) => ({
        id: ri.id,
        service_type_id: ri.service_type_id,
        code: (ri.code || '').trim(),
        name: ri.name || '',
        item_category: ri.item_category || 'office_addition',
      }));
      const loadedCapacityTiers: CapacityTierDefinition[] =
        !capacityTiersRes.error && capacityTiersRes.data && capacityTiersRes.data.length > 0
          ? capacityTiersRes.data.map((t: any) => ({
              id: t.id,
              service_type_id: t.service_type_id || null,
              code: t.code,
              name: t.name,
              min_capacity: Number(t.min_capacity) || 0,
              max_capacity: t.max_capacity !== null && t.max_capacity !== undefined ? Number(t.max_capacity) : null,
              valid_from: t.valid_from || null,
              valid_to: t.valid_to || null,
            }))
          : DEFAULT_CAPACITY_TIER_DEFINITIONS;

      const summaries = summariesRes.data || [];
      const details = detailsRes.data || [];

      // 未マイグレーションDB向けフォールバック：summaries に capacity カラムが無い場合のみ旧ビューから定員補完
      const hasSummaryCapacityColumn = summaries.some((s: any) => 'capacity' in s);
      let legacyCapacityPeriods: ServiceTypeCapacityPeriod[] = [];
      if (!hasSummaryCapacityColumn) {
        const legacyRes = await supabase
          .from('office_service_type_settings')
          .select('office_id, service_type_id, capacity, valid_from, valid_to, is_deleted');
        if (!legacyRes.error && legacyRes.data) {
          legacyCapacityPeriods = (legacyRes.data || [])
            .filter((r: any) => !r.is_deleted && Number(r.capacity) > 0)
            .map((r: any) => ({
              office_id: r.office_id,
              service_type_id: r.service_type_id,
              capacity: Number(r.capacity),
              valid_from: r.valid_from || null,
              valid_to: r.valid_to || null,
              is_deleted: r.is_deleted,
            }));
        }
      }

      setRewardItems(loadedRewardItems);
      setServiceTypes(loadedSTs);
      setCapacityTiers(loadedCapacityTiers);

      const rewardItemById = new Map<string, RewardItemMinimal>(
        loadedRewardItems.map(ri => [ri.id, ri])
      );

      const bTypeST = loadedSTs.find(t => isBTypeId(t.id, loadedSTs));

      // 事業所×支援種別のペア一覧を構成（現状は全有効事業所に対して就労継続支援B型を標準表示）
      const groupMap = new Map<string, OfficeServiceTypeRewardGroup>();

      // 1. すべての有効事業所に対してB型行を標準生成
      if (bTypeST) {
        loadedOffices.forEach(office => {
          const groupId = `${office.id}__${bTypeST.id}`;
          groupMap.set(groupId, {
            id: groupId,
            office_id: office.id,
            office_code: office.code || '',
            office_name: office.short_name || office.name,
            service_type_id: bTypeST.id,
            service_type_code: bTypeST.code || '',
            service_type_name: bTypeST.name,
            rewards: [],
          });
        });
      }

      // 2. 既存の office_reward_setting_summaries にあるペアも確実に含める（将来の他支援種別拡張対応）
      summaries.forEach((s: any) => {
        if (!s.office_id || !s.service_type_id) return;
        const office = loadedOffices.find(o => o.id === s.office_id);
        if (!office) return;
        const groupId = `${s.office_id}__${s.service_type_id}`;
        if (!groupMap.has(groupId)) {
          const st = loadedSTs.find(t => t.id === s.service_type_id);
          groupMap.set(groupId, {
            id: groupId,
            office_id: s.office_id,
            office_code: office.code || '',
            office_name: office.short_name || office.name,
            service_type_id: s.service_type_id,
            service_type_code: st?.code || '',
            service_type_name: st ? st.name : '',
            rewards: [],
          });
        }
      });

      // 3. 各グループに該当するサービス体制履歴データを展開
      groupMap.forEach(group => {
        const matchingSummaries = summaries.filter(
          (s: any) => s.office_id === group.office_id && s.service_type_id === group.service_type_id
        );

        const isBType = isBTypeId(group.service_type_id, loadedSTs);

        const rewardItemsList: OfficeRewardHistoryItem[] = matchingSummaries.map((s: any) => {
          const matchingDetails = details.filter((d: any) => d.summary_id === s.id);
          const selectedCodes = new Set<string>();
          const preservedOtherIds: string[] = [];

          matchingDetails.forEach((d: any) => {
            const ri = rewardItemById.get(d.reward_item_id);
            if (isBType && ri && MANAGED_B_TYPE_CODES.has(ri.code)) {
              selectedCodes.add(ri.code);
            } else if (d.reward_item_id) {
              preservedOtherIds.push(d.reward_item_id);
            }
          });

          const groupSelections: Record<string, string> = {};
          NOTIFICATION_GROUPS.forEach(g => {
            if (g.capacityTierBuckets && g.capacityTierBuckets.length > 0) {
              const matchedBucket = g.capacityTierBuckets.find(b => b.codes.some(code => selectedCodes.has(code)));
              groupSelections[g.key] = matchedBucket ? matchedBucket.value : '';
            } else {
              groupSelections[g.key] = g.codes.find(code => selectedCodes.has(code)) || '';
            }
          });

          const validFrom = s.valid_from || getCurrentJSTDateOnly();
          const resolvedCapacity =
            Number(s.capacity) > 0
              ? Number(s.capacity)
              : resolveCapacityForDate(legacyCapacityPeriods, validFrom, s.office_id, s.service_type_id) || DEFAULT_CAPACITY;

          return {
            id: s.id,
            office_id: s.office_id,
            service_type_id: s.service_type_id,
            valid_from: validFrom,
            valid_to: s.valid_to || null,
            capacity: resolvedCapacity,
            ...groupSelections,
            preservedOtherRewardItemIds: preservedOtherIds,
          };
        });

        group.rewards = recomputeHistoryPeriods(rewardItemsList, {
          fromKey: 'valid_from',
          toKey: 'valid_to',
        });
      });

      const rows = Array.from(groupMap.values()).sort((a, b) => {
        const codeDiff = (a.office_code || '').localeCompare(b.office_code || '');
        if (codeDiff !== 0) return codeDiff;
        return (a.service_type_code || '').localeCompare(b.service_type_code || '');
      });

      setData(rows);
    } catch (err) {
      showAlert(err instanceof Error ? err.message : 'サービス体制データの取得に失敗しました', 'error');
    } finally {
      setLoading(false);
    }
  }, [showAlert]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleAddSubRow = (parentId: string): OfficeRewardHistoryItem => {
    const parent = data.find(p => p.id === parentId);
    if (!parent) {
      throw new Error('対象の事業所・支援種別が見つかりません');
    }

    const today = getCurrentJSTDateOnly();
    let defaultStart = today;

    const existing = parent.rewards || [];
    const sortedDesc = [...existing].sort((a, b) => (b.valid_from || '').localeCompare(a.valid_from || ''));
    const latest = sortedDesc[0];
    if (latest && latest.valid_from >= today) {
      const [y, m, d] = latest.valid_from.split('-').map(Number);
      const nextDate = new Date(Date.UTC(y, m - 1, d + 1));
      defaultStart = nextDate.toISOString().substring(0, 10);
    }

    return {
      id: `NEW-${generateId()}`,
      office_id: parent.office_id,
      service_type_id: parent.service_type_id,
      valid_from: defaultStart,
      valid_to: null,
      capacity: latest && Number(latest.capacity) > 0 ? Number(latest.capacity) : DEFAULT_CAPACITY,
      ...Object.fromEntries(NOTIFICATION_GROUPS.map(g => [g.key, latest?.[g.key] ?? ''])),
      preservedOtherRewardItemIds: latest?.preservedOtherRewardItemIds ? [...latest.preservedOtherRewardItemIds] : [],
    };
  };

  const columns: Column<any>[] = useMemo(() => {
    const isEditableBTypeRow = (subItem: OfficeRewardHistoryItem) => isBTypeId(subItem.service_type_id, serviceTypes);

    return [
      {
        key: 'office_code',
        header: TABLE_COLUMNS.OFFICE_ID,
        rowType: 'main',
        sortable: true,
        editable: false,
        style: { width: '100px' },
        render: (item: OfficeServiceTypeRewardGroup) => item.office_code || '-',
      },
      {
        key: 'office_name',
        header: TABLE_COLUMNS.OFFICE,
        rowType: 'main',
        sortable: true,
        sortKey: 'office_name',
        editable: false,
        style: { minWidth: '150px' },
        render: (item: OfficeServiceTypeRewardGroup) => item.office_name,
      },
      {
        key: 'service_type_name',
        header: TABLE_COLUMNS.SERVICE_TYPE,
        rowType: 'main',
        sortable: true,
        sortKey: 'service_type_code',
        editable: false,
        style: { minWidth: '150px' },
        render: (item: OfficeServiceTypeRewardGroup) => item.service_type_name,
      },
      {
        key: 'valid_from',
        header: TABLE_COLUMNS.VALID_PERIOD_FROM,
        rowType: 'sub',
        sortable: false,
        editable: true,
        inputType: 'date',
        style: { width: '140px' },
        mainRender: (_parentItem, addSubRow) => (
          <Button onClick={addSubRow}>
            {BUTTON_LABELS.ADD_NOTIFICATION_HISTORY}
          </Button>
        ),
      },
      {
        key: 'valid_to',
        header: TABLE_COLUMNS.VALID_PERIOD_TO,
        rowType: 'sub',
        sortable: false,
        editable: false,
        inputType: 'date',
        style: { width: '140px' },
      },
      {
        key: 'capacity',
        header: TABLE_COLUMNS.CAPACITY,
        rowType: 'sub',
        sortable: false,
        editable: true,
        inputType: 'number',
        className: 'quantity',
        style: { width: '90px', textAlign: 'right' },
      },
      {
        key: 'capacity_tier_label',
        header: TABLE_COLUMNS.CAPACITY_TIER,
        rowType: 'sub',
        sortable: false,
        editable: false,
        style: { minWidth: '140px' },
        render: (subItem: OfficeRewardHistoryItem) => {
          const cap = Number(subItem.capacity) || 0;
          const tier = resolveCapacityTier(cap, capacityTiers, subItem.valid_from || undefined, subItem.service_type_id);
          const tooltip = cap > 0
            ? `利用定員 ${cap}人 から自動算出`
            : '利用定員を1以上の整数で入力してください';
          return <span title={tooltip}>{tier?.name || '-'}</span>;
        },
      },
      ...NOTIFICATION_GROUPS.map(group => {
        const options = buildOptions(group, rewardItems);
        return {
          key: group.key,
          header: group.header,
          rowType: 'sub',
          sortable: false,
          editable: isEditableBTypeRow,
          inputType: 'select',
          options,
          style: { minWidth: '130px' },
          render: (subItem: OfficeRewardHistoryItem) => {
            if (!isEditableBTypeRow(subItem)) return '-';
            const found = options.find(o => o.value === subItem[group.key]);
            return found ? found.label : 'なし';
          },
        } as Column<any>;
      }),
    ];
  }, [serviceTypes, rewardItems, capacityTiers]);

  const handleBatchSave = async (drafts: OfficeServiceTypeRewardGroup[], deletedIds: string[]) => {
    try {
      const deletedSet = new Set(deletedIds);

      // 0. 保存前バリデーション（削除実行前に未入力・定員不正・同一開始日重複を検出）
      for (const group of drafts) {
        const activeRewards = (group.rewards || []).filter(r => !deletedSet.has(r.id));
        if (activeRewards.length === 0) continue;

        if (activeRewards.some(r => !String(r.valid_from || '').trim())) {
          throw new Error(`${group.office_name}（${group.service_type_name}）の適用開始日を入力してください`);
        }

        const invalidCap = activeRewards.find(r => {
          const n = Number(r.capacity);
          return !Number.isInteger(n) || n < 1;
        });
        if (invalidCap) {
          throw new Error(`${group.office_name}（${group.service_type_name}）の定員は1以上の整数で入力してください`);
        }

        const duplicateDates = findDuplicatePeriodStartDates(activeRewards, {
          fromKey: 'valid_from',
          deletedIds: deletedSet,
        });
        if (duplicateDates.length > 0) {
          throw new Error(
            `${group.office_name}（${group.service_type_name}）で同じ適用開始日（${duplicateDates.join(', ')}）が重複しています`
          );
        }
      }

      // サービスコード -> reward_item_id のマップを構築
      const codeToRewardId = new Map<string, string>();
      rewardItems.forEach(ri => {
        if (ri.code) codeToRewardId.set(`${ri.service_type_id}__${ri.code}`, ri.id);
      });

      // 1. 削除処理
      const realDeletedIds = deletedIds.filter(id => !id.startsWith('NEW-') && id.includes('-'));
      if (realDeletedIds.length > 0) {
        const { error: delDetailsErr } = await supabase
          .from('office_reward_setting_details')
          .delete()
          .in('summary_id', realDeletedIds);
        if (delDetailsErr) throw delDetailsErr;

        const { error: delSummariesErr } = await supabase
          .from('office_reward_setting_summaries')
          .delete()
          .in('id', realDeletedIds);
        if (delSummariesErr) throw delSummariesErr;
      }

      // 2. 有効な履歴の保存処理
      let supportsSummaryCapacity = true;
      for (const group of drafts) {
        if (!group.rewards || group.rewards.length === 0) continue;

        const computedRewards = recomputeHistoryPeriods(group.rewards, {
          fromKey: 'valid_from',
          toKey: 'valid_to',
          deletedIds,
        });

        const isBType = isBTypeId(group.service_type_id, serviceTypes);

        for (const reward of computedRewards) {
          if (deletedIds.includes(reward.id)) continue;

          const summaryId = reward.id.startsWith('NEW-') ? generateId() : reward.id;
          const validToVal = reward.valid_to ? reward.valid_to : null;
          const capacityVal = Math.max(1, Math.trunc(Number(reward.capacity) || DEFAULT_CAPACITY));

          // 2a. 概要テーブル (office_reward_setting_summaries：事業所サービス体制割当概要) のUpsert
          const basePayload = {
            id: summaryId,
            office_id: group.office_id,
            service_type_id: group.service_type_id,
            valid_from: reward.valid_from,
            valid_to: validToVal,
          };

          if (supportsSummaryCapacity) {
            const { error: summaryErr } = await supabase
              .from('office_reward_setting_summaries')
              .upsert({ ...basePayload, capacity: capacityVal });
            if (summaryErr) {
              if (
                summaryErr.code === '42703' ||
                summaryErr.code === 'PGRST204' ||
                String(summaryErr.message || '').includes('capacity')
              ) {
                supportsSummaryCapacity = false;
                const { error: fallbackErr } = await supabase
                  .from('office_reward_setting_summaries')
                  .upsert(basePayload);
                if (fallbackErr) throw fallbackErr;
              } else {
                throw summaryErr;
              }
            }
          } else {
            const { error: fallbackErr } = await supabase
              .from('office_reward_setting_summaries')
              .upsert(basePayload);
            if (fallbackErr) throw fallbackErr;
          }

          // 2b. 選択状態から reward_item_id 一覧を組み立て（定員規模別加算は当該行の定員からコード自動決定）
          const selectedIds = new Set<string>(reward.preservedOtherRewardItemIds || []);

          if (isBType) {
            const addCodeIfPresent = (code: string) => {
              const id = codeToRewardId.get(`${group.service_type_id}__${code}`);
              if (id) selectedIds.add(id);
            };

            const tierIdx = getCapacityTierIndex(capacityVal);

            NOTIFICATION_GROUPS.forEach(g => {
              const selectedVal = reward[g.key];
              if (!selectedVal) return;
              if (g.capacityTierBuckets && g.capacityTierBuckets.length > 0) {
                const bucket = g.capacityTierBuckets.find(b => b.value === selectedVal);
                const resolvedCode = bucket?.codes[tierIdx] || bucket?.codes[0];
                if (resolvedCode) addCodeIfPresent(resolvedCode);
              } else if (g.codes.includes(selectedVal)) {
                addCodeIfPresent(selectedVal);
              }
            });
          }

          // 2c. 詳細テーブル (office_reward_setting_details：事業所サービス体制割当詳細) の同期
          const { error: delDetErr } = await supabase
            .from('office_reward_setting_details')
            .delete()
            .eq('summary_id', summaryId);
          if (delDetErr) throw delDetErr;

          const detailRows = Array.from(selectedIds).map(riId => ({
            id: generateId(),
            summary_id: summaryId,
            reward_item_id: riId,
          }));

          if (detailRows.length > 0) {
            const { error: insDetailsErr } = await supabase
              .from('office_reward_setting_details')
              .insert(detailRows);
            if (insDetailsErr) throw insDetailsErr;
          }
        }
      }

      showAlert(MESSAGES.SAVE_SUCCESS, 'success');
      await fetchData();
    } catch (err) {
      showAlert(err instanceof Error ? err.message : 'サービス体制データの保存に失敗しました', 'error');
      throw err;
    }
  };

  if (loading) return <div className="loading-container">Loading...</div>;

  return (
    <DataPage
      title={PAGE_NAMES.SERVICE_SYSTEM}
      data={data}
      columns={columns}
      emptyMessage="事業所・支援種別データがありません"
      initialSort={{ key: 'office_code', direction: 'asc' }}
      subItemsKey="rewards"
      onAddSubRow={handleAddSubRow}
      recomputeSubItems={(subItems, _parent, deletedIds) =>
        recomputeHistoryPeriods(subItems, { fromKey: 'valid_from', toKey: 'valid_to', deletedIds })
      }
      onBatchSave={handleBatchSave}
      hideAddButton={true}
      hideHeader={true}
      canDeleteRow={(item: any) => !item.office_code}
    />
  );
}
