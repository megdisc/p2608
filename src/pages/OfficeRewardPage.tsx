import { useState, useEffect, useCallback, useMemo } from 'react';
import { DataPage, Button, type Column } from '../components';
import { supabase } from '../lib';
import { useAlert } from '../contexts';
import { TABLE_COLUMNS, MESSAGES, BUTTON_LABELS } from '../constants';
import { getCurrentJSTDateOnly, recomputeHistoryPeriods, findDuplicatePeriodStartDates } from '../utils';
import type { OfficeTableItem, ServiceTypeTableItem, OfficeServiceTypeSettingTableItem } from '../types';

const B_TYPE_SERVICE_TYPE_ID = '11111111-0000-0000-0000-000000000001';

// B型 体制届出項目の定義（令和6年度改定）
// 各グループは排他選択（なし／いずれか1区分）。選択肢の名称は reward_items マスタから取得する。
type NotificationGroup = { key: string; header: string; codes: string[] };

const NOTIFICATION_GROUPS: NotificationGroup[] = [
  { key: 'target_wage_instructor', header: '目標工賃達成指導員配置加算', codes: ['521131', '521132', '521133', '521134', '521135'] },
  { key: 'target_wage_achievement', header: '目標工賃達成加算', codes: ['521136'] },
  { key: 'welfare_specialist', header: '福祉専門職員配置等加算', codes: ['521151', '521152', '521153'] },
  { key: 'severe_support', header: '重度者支援体制加算', codes: ['521161', '521163', '521164', '521165', '521166', '521162', '521167', '521168', '521169', '521170'] },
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
  // 届出グループごとの選択サービスコード（キー: NotificationGroup.key、値: 空文字＝なし）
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

/** マスタ名称からグループ名を除いた区分ラベルを生成（例: 送迎加算(I)(同一敷地内等) → (I)(同一敷地内等)） */
const buildOptions = (group: NotificationGroup, items: RewardItemMinimal[]) => [
  { value: '', label: 'なし' },
  ...group.codes
    .map(code => items.find(ri => ri.service_type_id === B_TYPE_SERVICE_TYPE_ID && ri.code === code))
    .filter((ri): ri is RewardItemMinimal => Boolean(ri))
    .map(ri => {
      const suffix = ri.name.startsWith(group.header) ? ri.name.slice(group.header.length).trim() : ri.name;
      return { value: ri.code, label: suffix || '届出あり' };
    }),
];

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
        officeSettingsRes,
      ] = await Promise.all([
        supabase.from('office_reward_setting_summaries').select('*').order('valid_from', { ascending: false }),
        supabase.from('office_reward_setting_details').select('*'),
        supabase.from('offices').select('*').eq('is_deleted', false).order('code', { ascending: true }),
        supabase.from('service_types').select('*').order('code', { ascending: true }),
        supabase.from('reward_items').select('*').order('code', { ascending: true }),
        supabase.from('office_service_type_settings').select('*').eq('is_deleted', false),
      ]);

      if (summariesRes.error) throw summariesRes.error;
      if (detailsRes.error) throw detailsRes.error;
      if (officesRes.error) throw officesRes.error;
      if (serviceTypesRes.error) throw serviceTypesRes.error;
      if (rewardItemsRes.error) throw rewardItemsRes.error;
      if (officeSettingsRes.error) throw officeSettingsRes.error;

      const loadedOffices: OfficeTableItem[] = officesRes.data || [];
      const loadedSTs: ServiceTypeTableItem[] = serviceTypesRes.data || [];
      const loadedRewardItems: RewardItemMinimal[] = (rewardItemsRes.data || []).map((ri: any) => ({
        id: ri.id,
        service_type_id: ri.service_type_id,
        code: (ri.code || '').trim(),
        name: ri.name || '',
        item_category: ri.item_category || 'office_addition',
      }));
      const loadedSettings: OfficeServiceTypeSettingTableItem[] = officeSettingsRes.data || [];
      const summaries = summariesRes.data || [];
      const details = detailsRes.data || [];

      setRewardItems(loadedRewardItems);
      setServiceTypes(loadedSTs);

      const rewardItemById = new Map<string, RewardItemMinimal>(
        loadedRewardItems.map(ri => [ri.id, ri])
      );

      // 事業所×支援種別のペア一覧を構成
      const groupMap = new Map<string, OfficeServiceTypeRewardGroup>();

      // 1. office_service_type_settings から登録済みの事業所・支援種別を網羅
      loadedSettings.forEach(setting => {
        const office = loadedOffices.find(o => o.id === setting.office_id);
        const st = loadedSTs.find(t => t.id === setting.service_type_id);
        if (office && st) {
          const groupId = `${office.id}__${st.id}`;
          if (!groupMap.has(groupId)) {
            groupMap.set(groupId, {
              id: groupId,
              office_id: office.id,
              office_code: office.code || '',
              office_name: office.short_name || office.name,
              service_type_id: st.id,
              service_type_code: st.code || '',
              service_type_name: st.name,
              rewards: [],
            });
          }
        }
      });

      // 2. 既存の office_reward_setting_summaries にあるペアも確実に含める
      summaries.forEach((s: any) => {
        if (!s.office_id || !s.service_type_id) return;
        const groupId = `${s.office_id}__${s.service_type_id}`;
        if (!groupMap.has(groupId)) {
          const office = loadedOffices.find(o => o.id === s.office_id);
          const st = loadedSTs.find(t => t.id === s.service_type_id);
          groupMap.set(groupId, {
            id: groupId,
            office_id: s.office_id,
            office_code: office?.code || '',
            office_name: office ? (office.short_name || office.name) : '',
            service_type_id: s.service_type_id,
            service_type_code: st?.code || '',
            service_type_name: st ? st.name : '',
            rewards: [],
          });
        }
      });

      // 3. 各グループに該当する届出履歴データを展開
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
            groupSelections[g.key] = g.codes.find(code => selectedCodes.has(code)) || '';
          });

          return {
            id: s.id,
            office_id: s.office_id,
            service_type_id: s.service_type_id,
            valid_from: s.valid_from || getCurrentJSTDateOnly(),
            valid_to: s.valid_to || null,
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
      showAlert(err instanceof Error ? err.message : '体制届出データの取得に失敗しました', 'error');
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
      ...Object.fromEntries(NOTIFICATION_GROUPS.map(g => [g.key, latest?.[g.key] ?? ''])),
      preservedOtherRewardItemIds: latest?.preservedOtherRewardItemIds ? [...latest.preservedOtherRewardItemIds] : [],
    };
  };

  const columns: Column<any>[] = useMemo(() => {
    const isEditableBTypeRow = (subItem: OfficeRewardHistoryItem) => isBTypeId(subItem.service_type_id, serviceTypes);

    return [
      {
        key: 'office_name',
        header: TABLE_COLUMNS.OFFICE,
        rowType: 'main',
        sortable: true,
        sortKey: 'office_code',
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
  }, [serviceTypes, rewardItems]);

  const handleBatchSave = async (drafts: OfficeServiceTypeRewardGroup[], deletedIds: string[]) => {
    try {
      const deletedSet = new Set(deletedIds);

      // 0. 保存前バリデーション（削除実行前に未入力・同一開始日重複を検出）
      for (const group of drafts) {
        const activeRewards = (group.rewards || []).filter(r => !deletedSet.has(r.id));
        if (activeRewards.length === 0) continue;

        if (activeRewards.some(r => !String(r.valid_from || '').trim())) {
          throw new Error(`${group.office_name}（${group.service_type_name}）の適用開始日を入力してください`);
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
          if (!reward.valid_from) {
            throw new Error(`${group.office_name}（${group.service_type_name}）の適用開始日を入力してください`);
          }

          const summaryId = reward.id.startsWith('NEW-') ? generateId() : reward.id;
          const validToVal = reward.valid_to ? reward.valid_to : null;

          // 2a. 概要テーブルのUpsert
          const { error: summaryErr } = await supabase
            .from('office_reward_setting_summaries')
            .upsert({
              id: summaryId,
              office_id: group.office_id,
              service_type_id: group.service_type_id,
              valid_from: reward.valid_from,
              valid_to: validToVal,
            });
          if (summaryErr) throw summaryErr;

          // 2b. チェックボックス・プルダウン選択状態から reward_item_id 一覧を組み立て
          const selectedIds = new Set<string>(reward.preservedOtherRewardItemIds || []);

          if (isBType) {
            const addCodeIfPresent = (code: string) => {
              const id = codeToRewardId.get(`${group.service_type_id}__${code}`);
              if (id) selectedIds.add(id);
            };

            NOTIFICATION_GROUPS.forEach(g => {
              const code = reward[g.key];
              if (code && g.codes.includes(code)) addCodeIfPresent(code);
            });
          }

          // 2c. 詳細テーブルの同期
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
      showAlert(err instanceof Error ? err.message : '体制届出データの保存に失敗しました', 'error');
      throw err;
    }
  };

  if (loading) return <div className="loading-container">Loading...</div>;

  return (
    <DataPage
      title="体制届出"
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
