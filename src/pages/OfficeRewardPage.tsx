import { useState, useEffect, useCallback, useMemo } from 'react';
import { DataPage, Button, type Column } from '../components';
import { supabase } from '../lib';
import { useAlert } from '../contexts';
import { TABLE_COLUMNS, MESSAGES, BUTTON_LABELS } from '../constants';
import { getCurrentJSTDateOnly, recomputeHistoryPeriods } from '../utils';
import type { OfficeTableItem, ServiceTypeTableItem, OfficeServiceTypeSettingTableItem } from '../types';

const B_TYPE_SERVICE_TYPE_ID = '11111111-0000-0000-0000-000000000001';

// B型 体制届出項目のサービスコード定義
const CODES = {
  TARGET_WAGE_INSTRUCTOR: '521131', // 目標工賃達成指導員配置加算
  VISUAL_HEARING_SUPPORT: '521171', // 視覚・聴覚言語障害者支援体制加算
  MEAL_PROVISION: '521141',         // 食事提供体制加算

  WELFARE_SPECIALIST_1: '521151',   // 福祉専門職員配置等加算(I)
  WELFARE_SPECIALIST_2: '521152',   // 福祉専門職員配置等加算(II)
  WELFARE_SPECIALIST_3: '521153',   // 福祉専門職員配置等加算(III)

  SEVERE_SUPPORT_1: '521161',       // 重度者支援体制加算(I)
  SEVERE_SUPPORT_2: '521162',       // 重度者支援体制加算(II)

  TREATMENT_IMPROVEMENT_1: '521181', // 福祉・介護職員等処遇改善加算(I)
  TREATMENT_IMPROVEMENT_2: '521182', // 福祉・介護職員等処遇改善加算(II)

  TRANSPORT_ONE_WAY: '521111',       // 送迎加算(片道)
  TRANSPORT_SAME_SITE: '521112',     // 送迎加算(同一敷地内等)
} as const;

const MANAGED_B_TYPE_CODES = new Set<string>(Object.values(CODES));

export type OfficeRewardHistoryItem = {
  id: string; // summary_id (UUID or NEW-xxx)
  office_id: string;
  service_type_id: string;
  valid_from: string;
  valid_to: string | null;
  // 単独適用項目（チェックボックス）
  target_wage_instructor: boolean;
  visual_hearing_support: boolean;
  meal_provision: boolean;
  // 排他適用項目（プルダウン：空文字＝なし、または該当サービスコード）
  welfare_specialist: string;
  severe_support: string;
  treatment_improvement: string;
  transport_type: string;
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

const WELFARE_SPECIALIST_OPTIONS = [
  { value: '', label: 'なし' },
  { value: CODES.WELFARE_SPECIALIST_1, label: '加算(I)' },
  { value: CODES.WELFARE_SPECIALIST_2, label: '加算(II)' },
  { value: CODES.WELFARE_SPECIALIST_3, label: '加算(III)' },
];

const SEVERE_SUPPORT_OPTIONS = [
  { value: '', label: 'なし' },
  { value: CODES.SEVERE_SUPPORT_1, label: '加算(I)' },
  { value: CODES.SEVERE_SUPPORT_2, label: '加算(II)' },
];

const TREATMENT_IMPROVEMENT_OPTIONS = [
  { value: '', label: 'なし' },
  { value: CODES.TREATMENT_IMPROVEMENT_1, label: '加算(I)' },
  { value: CODES.TREATMENT_IMPROVEMENT_2, label: '加算(II)' },
];

const TRANSPORT_OPTIONS = [
  { value: '', label: 'なし' },
  { value: CODES.TRANSPORT_ONE_WAY, label: '片道' },
  { value: CODES.TRANSPORT_SAME_SITE, label: '同一敷地内等' },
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

          const welfareSpecialist =
            selectedCodes.has(CODES.WELFARE_SPECIALIST_1) ? CODES.WELFARE_SPECIALIST_1 :
            selectedCodes.has(CODES.WELFARE_SPECIALIST_2) ? CODES.WELFARE_SPECIALIST_2 :
            selectedCodes.has(CODES.WELFARE_SPECIALIST_3) ? CODES.WELFARE_SPECIALIST_3 : '';

          const severeSupport =
            selectedCodes.has(CODES.SEVERE_SUPPORT_1) ? CODES.SEVERE_SUPPORT_1 :
            selectedCodes.has(CODES.SEVERE_SUPPORT_2) ? CODES.SEVERE_SUPPORT_2 : '';

          const treatmentImprovement =
            selectedCodes.has(CODES.TREATMENT_IMPROVEMENT_1) ? CODES.TREATMENT_IMPROVEMENT_1 :
            selectedCodes.has(CODES.TREATMENT_IMPROVEMENT_2) ? CODES.TREATMENT_IMPROVEMENT_2 : '';

          const transportType =
            selectedCodes.has(CODES.TRANSPORT_ONE_WAY) ? CODES.TRANSPORT_ONE_WAY :
            selectedCodes.has(CODES.TRANSPORT_SAME_SITE) ? CODES.TRANSPORT_SAME_SITE : '';

          return {
            id: s.id,
            office_id: s.office_id,
            service_type_id: s.service_type_id,
            valid_from: s.valid_from || getCurrentJSTDateOnly(),
            valid_to: s.valid_to || null,
            target_wage_instructor: selectedCodes.has(CODES.TARGET_WAGE_INSTRUCTOR),
            visual_hearing_support: selectedCodes.has(CODES.VISUAL_HEARING_SUPPORT),
            meal_provision: selectedCodes.has(CODES.MEAL_PROVISION),
            welfare_specialist: welfareSpecialist,
            severe_support: severeSupport,
            treatment_improvement: treatmentImprovement,
            transport_type: transportType,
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
      target_wage_instructor: latest?.target_wage_instructor ?? false,
      visual_hearing_support: latest?.visual_hearing_support ?? false,
      meal_provision: latest?.meal_provision ?? false,
      welfare_specialist: latest?.welfare_specialist ?? '',
      severe_support: latest?.severe_support ?? '',
      treatment_improvement: latest?.treatment_improvement ?? '',
      transport_type: latest?.transport_type ?? '',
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
        render: (subItem: OfficeRewardHistoryItem) => subItem.valid_to || '-',
      },
      {
        key: 'target_wage_instructor',
        header: '目標工賃達成指導員配置加算',
        rowType: 'sub',
        sortable: false,
        editable: isEditableBTypeRow,
        inputType: 'checkbox',
        style: { textAlign: 'center', minWidth: '120px' },
        render: (subItem: OfficeRewardHistoryItem) =>
          isEditableBTypeRow(subItem) ? (subItem.target_wage_instructor ? '○' : '-') : '-',
      },
      {
        key: 'welfare_specialist',
        header: '福祉専門職員配置等加算',
        rowType: 'sub',
        sortable: false,
        editable: isEditableBTypeRow,
        inputType: 'select',
        options: WELFARE_SPECIALIST_OPTIONS,
        style: { minWidth: '130px' },
        render: (subItem: OfficeRewardHistoryItem) => {
          if (!isEditableBTypeRow(subItem)) return '-';
          const found = WELFARE_SPECIALIST_OPTIONS.find(o => o.value === subItem.welfare_specialist);
          return found ? found.label : 'なし';
        },
      },
      {
        key: 'severe_support',
        header: '重度者支援体制加算',
        rowType: 'sub',
        sortable: false,
        editable: isEditableBTypeRow,
        inputType: 'select',
        options: SEVERE_SUPPORT_OPTIONS,
        style: { minWidth: '120px' },
        render: (subItem: OfficeRewardHistoryItem) => {
          if (!isEditableBTypeRow(subItem)) return '-';
          const found = SEVERE_SUPPORT_OPTIONS.find(o => o.value === subItem.severe_support);
          return found ? found.label : 'なし';
        },
      },
      {
        key: 'visual_hearing_support',
        header: '視覚・聴覚言語障害者支援体制加算',
        rowType: 'sub',
        sortable: false,
        editable: isEditableBTypeRow,
        inputType: 'checkbox',
        style: { textAlign: 'center', minWidth: '130px' },
        render: (subItem: OfficeRewardHistoryItem) =>
          isEditableBTypeRow(subItem) ? (subItem.visual_hearing_support ? '○' : '-') : '-',
      },
      {
        key: 'treatment_improvement',
        header: '処遇改善加算',
        rowType: 'sub',
        sortable: false,
        editable: isEditableBTypeRow,
        inputType: 'select',
        options: TREATMENT_IMPROVEMENT_OPTIONS,
        style: { minWidth: '120px' },
        render: (subItem: OfficeRewardHistoryItem) => {
          if (!isEditableBTypeRow(subItem)) return '-';
          const found = TREATMENT_IMPROVEMENT_OPTIONS.find(o => o.value === subItem.treatment_improvement);
          return found ? found.label : 'なし';
        },
      },
      {
        key: 'meal_provision',
        header: '食事提供体制加算',
        rowType: 'sub',
        sortable: false,
        editable: isEditableBTypeRow,
        inputType: 'checkbox',
        style: { textAlign: 'center', minWidth: '110px' },
        render: (subItem: OfficeRewardHistoryItem) =>
          isEditableBTypeRow(subItem) ? (subItem.meal_provision ? '○' : '-') : '-',
      },
      {
        key: 'transport_type',
        header: '送迎加算',
        rowType: 'sub',
        sortable: false,
        editable: isEditableBTypeRow,
        inputType: 'select',
        options: TRANSPORT_OPTIONS,
        style: { minWidth: '130px' },
        render: (subItem: OfficeRewardHistoryItem) => {
          if (!isEditableBTypeRow(subItem)) return '-';
          const found = TRANSPORT_OPTIONS.find(o => o.value === subItem.transport_type);
          return found ? found.label : 'なし';
        },
      },
    ];
  }, [serviceTypes]);

  const handleBatchSave = async (drafts: OfficeServiceTypeRewardGroup[], deletedIds: string[]) => {
    try {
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

            if (reward.target_wage_instructor) addCodeIfPresent(CODES.TARGET_WAGE_INSTRUCTOR);
            if (reward.visual_hearing_support) addCodeIfPresent(CODES.VISUAL_HEARING_SUPPORT);
            if (reward.meal_provision) addCodeIfPresent(CODES.MEAL_PROVISION);
            if (reward.welfare_specialist) addCodeIfPresent(reward.welfare_specialist);
            if (reward.severe_support) addCodeIfPresent(reward.severe_support);
            if (reward.treatment_improvement) addCodeIfPresent(reward.treatment_improvement);
            if (reward.transport_type) addCodeIfPresent(reward.transport_type);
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
