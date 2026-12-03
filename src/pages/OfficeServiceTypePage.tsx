import { useState, useEffect, useCallback, useMemo } from 'react';
import { DataPage, Button, type Column } from '../components';
import { supabase } from '../lib';
import { useAlert } from '../contexts';
import { getCurrentJSTDateOnly, recomputeHistoryPeriods, findDuplicatePeriodStartDates } from '../utils';
import {
  MESSAGES,
  TABLE_COLUMNS,
} from '../constants';
import type {
  OfficeTableItem,
  ServiceTypeTableItem,
} from '../types';

export type OfficeServiceTypeRow = {
  id: string; // UUID of office_service_type_setting_details
  summary_id?: string; // UUID of office_service_type_setting_summaries
  office_id: string;
  service_type_id: string;
  office_number: string;
  capacity: number;
  valid_from?: string;
  valid_to?: string | null;
};

export type OfficeServiceTypeGroup = {
  id: string; // `${office_id}__${service_type_id}` or `NEW-GRP-xxx`
  office_id: string;
  code: string;
  name: string;
  short_name: string;
  service_type_id: string;
  service_type_code: string;
  service_type_name: string;
  isNewGroup?: boolean;
  serviceTypes: OfficeServiceTypeRow[];
};

const isBTypeServiceType = (st: { code?: string; name?: string }) => {
  return st.code === '21' || st.name === '就労継続支援B型' || st.name === '就労支援B型';
};

const generateId = () => {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
        const r = (Math.random() * 16) | 0;
        return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
      });
};

export function OfficeServiceTypePage() {
  const [offices, setOffices] = useState<OfficeTableItem[]>([]);
  const [serviceTypes, setServiceTypes] = useState<ServiceTypeTableItem[]>([]);
  const [data, setData] = useState<OfficeServiceTypeGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const { showAlert } = useAlert();

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [officeRes, serviceTypeRes, summaryRes, detailRes] = await Promise.all([
        supabase.from('offices').select('*').eq('is_deleted', false).order('code', { ascending: true }),
        supabase.from('service_types').select('*').order('code', { ascending: true }),
        supabase.from('office_service_type_setting_summaries').select('*'),
        supabase.from('office_service_type_setting_details').select('*').eq('is_deleted', false),
      ]);

      if (officeRes.error) throw officeRes.error;
      if (serviceTypeRes.error) throw serviceTypeRes.error;
      if (summaryRes.error) throw summaryRes.error;
      if (detailRes.error) throw detailRes.error;

      const activeOffices: OfficeTableItem[] = officeRes.data || [];
      const activeSTs: ServiceTypeTableItem[] = serviceTypeRes.data || [];
      const summaries: any[] = summaryRes.data || [];
      const details: any[] = detailRes.data || [];

      setOffices(activeOffices);
      setServiceTypes(activeSTs);

      const officeMap = new Map<string, OfficeTableItem>(activeOffices.map(o => [o.id, o]));
      const stMap = new Map<string, ServiceTypeTableItem>(activeSTs.map(st => [st.id, st]));
      const summaryMap = new Map<string, any>(summaries.map(s => [s.id, s]));
      const defaultBType = activeSTs.find(isBTypeServiceType) || activeSTs[0];

      // 事業所 × 支援種別 単位でグループ化（各支援種別ごとに独立した定員・期間履歴を保持）
      const groupMap = new Map<string, OfficeServiceTypeGroup>();

      details.forEach(d => {
        const s = summaryMap.get(d.summary_id);
        if (!s) return;
        const office = officeMap.get(s.office_id);
        if (!office) return;

        const stId: string = d.service_type_id || s.service_type_id;
        const st = stMap.get(stId);
        if (!stId) return;

        const groupId = `${office.id}__${stId}`;
        if (!groupMap.has(groupId)) {
          groupMap.set(groupId, {
            id: groupId,
            office_id: office.id,
            code: office.code || '',
            name: office.name,
            short_name: office.short_name || '',
            service_type_id: stId,
            service_type_code: st?.code || '',
            service_type_name: st?.name || '就労継続支援B型',
            serviceTypes: [],
          });
        }

        groupMap.get(groupId)!.serviceTypes.push({
          id: d.id,
          summary_id: d.summary_id,
          office_id: office.id,
          service_type_id: stId,
          office_number: d.office_number || '',
          capacity: d.capacity ?? 20,
          valid_from: s.valid_from || '2024-07-01',
          valid_to: s.valid_to || null,
        });
      });

      // 支援種別割当がまだ1件も登録されていない事業所は、デフォルト支援種別（B型）で空グループを補完
      const officesWithGroups = new Set<string>(Array.from(groupMap.values()).map(g => g.office_id));
      activeOffices.forEach(office => {
        if (!officesWithGroups.has(office.id) && defaultBType) {
          const groupId = `${office.id}__${defaultBType.id}`;
          groupMap.set(groupId, {
            id: groupId,
            office_id: office.id,
            code: office.code || '',
            name: office.name,
            short_name: office.short_name || '',
            service_type_id: defaultBType.id,
            service_type_code: defaultBType.code || '',
            service_type_name: defaultBType.name,
            serviceTypes: [],
          });
        }
      });

      // 各事業所×支援種別グループ内の履歴を降順ソート
      groupMap.forEach(group => {
        group.serviceTypes.sort((a, b) => (b.valid_from || '').localeCompare(a.valid_from || ''));
      });

      const rows = Array.from(groupMap.values()).sort((a, b) => {
        const codeDiff = (a.code || '').localeCompare(b.code || '');
        if (codeDiff !== 0) return codeDiff;
        return (a.service_type_code || '').localeCompare(b.service_type_code || '');
      });

      setData(rows);
    } catch (err) {
      showAlert(err instanceof Error ? err.message : '事業所支援種別割当データの取得に失敗しました', 'error');
    } finally {
      setLoading(false);
    }
  }, [showAlert]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // 新規の「事業所 × 支援種別」グループを追加（多機能型事業所での支援種別追加対応）
  const handleAddGroupRow = (): OfficeServiceTypeGroup => {
    const defaultOffice = offices[0];
    const defaultST = serviceTypes.find(isBTypeServiceType) || serviceTypes[0];
    const officeId = defaultOffice?.id || '';
    const stId = defaultST?.id || '';
    const today = getCurrentJSTDateOnly();

    return {
      id: `NEW-GRP-${generateId()}`,
      office_id: officeId,
      code: defaultOffice?.code || '',
      name: defaultOffice?.name || '',
      short_name: defaultOffice?.short_name || '',
      service_type_id: stId,
      service_type_code: defaultST?.code || '',
      service_type_name: defaultST?.name || '',
      isNewGroup: true,
      serviceTypes: [
        {
          id: generateId(),
          office_id: officeId,
          service_type_id: stId,
          office_number: '',
          capacity: 20,
          valid_from: today,
          valid_to: null,
        },
      ],
    };
  };

  // 選択された「事業所 × 支援種別」グループ配下に定員・期間の履歴行を追加
  const handleAddSubRow = (parentId: string): OfficeServiceTypeRow => {
    const parent = data.find(p => p.id === parentId);
    const existing = parent?.serviceTypes || [];
    const sortedDesc = [...existing].sort((a, b) => (b.valid_from || '').localeCompare(a.valid_from || ''));

    const today = getCurrentJSTDateOnly();
    let defaultStart = today;
    let latestRow: Partial<OfficeServiceTypeRow> = {};

    if (sortedDesc.length > 0) {
      latestRow = sortedDesc[0];
      if (latestRow.valid_from && latestRow.valid_from >= today) {
        const [y, m, d] = latestRow.valid_from.split('-').map(Number);
        const nextDate = new Date(Date.UTC(y, m - 1, d + 1));
        defaultStart = nextDate.toISOString().substring(0, 10);
      }
    }

    const targetOfficeId = parent?.office_id || latestRow.office_id || offices[0]?.id || '';
    const targetStId = parent?.service_type_id || latestRow.service_type_id || serviceTypes[0]?.id || '';

    return {
      id: generateId(),
      office_id: targetOfficeId,
      service_type_id: targetStId,
      office_number: latestRow.office_number || '',
      capacity: latestRow.capacity ?? 20,
      valid_from: defaultStart,
      valid_to: null,
    };
  };

  const handleRecomputeSubItems = (
    subItems: OfficeServiceTypeRow[],
    parent: OfficeServiceTypeGroup,
    deletedIds?: Set<string> | string[]
  ): OfficeServiceTypeRow[] => {
    // 親行の office_id / service_type_id と同期しつつ、当該支援種別内のみで期間連動計算
    const synced = subItems.map(sub => ({
      ...sub,
      office_id: parent.office_id || sub.office_id,
      service_type_id: parent.service_type_id || sub.service_type_id,
    }));
    const recomputed = recomputeHistoryPeriods(synced, {
      fromKey: 'valid_from',
      toKey: 'valid_to',
      deletedIds,
    });
    return recomputed.sort((a, b) => (b.valid_from || '').localeCompare(a.valid_from || ''));
  };

  const officeOptions = useMemo(
    () => offices.map(o => ({ value: o.id, label: o.name })),
    [offices]
  );

  const serviceTypeOptions = useMemo(
    () => serviceTypes.map(st => ({ value: st.id, label: st.name })),
    [serviceTypes]
  );

  const columns: Column<any>[] = useMemo(() => {
    return [
      {
        key: 'code',
        header: TABLE_COLUMNS.OFFICE_ID,
        sortable: true,
        sortKey: 'code',
        editable: false,
        rowType: 'main',
        render: (item: OfficeServiceTypeGroup) => {
          const office = offices.find(o => o.id === item.office_id);
          return office?.code || item.code || '-';
        },
      },
      {
        key: 'office_id',
        header: TABLE_COLUMNS.OFFICE_NAME,
        sortable: true,
        sortKey: 'name',
        editable: (item: OfficeServiceTypeGroup) => Boolean(item.isNewGroup),
        inputType: 'select',
        options: officeOptions,
        rowType: 'main',
        render: (item: OfficeServiceTypeGroup) => {
          const office = offices.find(o => o.id === item.office_id);
          return office?.name || item.name || '';
        },
        onCellChange: (value: string) => {
          const office = offices.find(o => o.id === value);
          return office
            ? { code: office.code || '', name: office.name, short_name: office.short_name || '' }
            : {};
        },
      },
      {
        key: 'service_type_id',
        header: TABLE_COLUMNS.SERVICE_TYPE,
        sortable: true,
        sortKey: 'service_type_code',
        editable: (item: OfficeServiceTypeGroup) => Boolean(item.isNewGroup),
        inputType: 'select',
        options: serviceTypeOptions,
        rowType: 'main',
        render: (item: OfficeServiceTypeGroup) => {
          const st = serviceTypes.find(s => s.id === item.service_type_id);
          return st ? st.name : (item.service_type_name || '');
        },
        onCellChange: (value: string) => {
          const st = serviceTypes.find(s => s.id === value);
          return st
            ? { service_type_code: st.code || '', service_type_name: st.name }
            : {};
        },
        style: { minWidth: '170px' },
      },
      {
        key: 'valid_from',
        header: TABLE_COLUMNS.SERVICE_TYPE_VALID_FROM,
        sortable: false,
        rowType: 'sub',
        editable: true,
        inputType: 'date',
        style: { minWidth: '130px' },
        mainRender: (_item, addSubRow) => (
          <Button onClick={addSubRow}>
            ＋ 履歴追加
          </Button>
        ),
      },
      {
        key: 'valid_to',
        header: TABLE_COLUMNS.SERVICE_TYPE_VALID_TO,
        sortable: false,
        rowType: 'sub',
        editable: true,
        inputType: 'date',
        style: { minWidth: '130px' },
      },
      {
        key: 'office_number',
        header: TABLE_COLUMNS.OFFICE_NUMBER,
        sortable: false,
        rowType: 'sub',
        editable: true,
        inputType: 'text',
        placeholder: '10桁番号',
        style: { minWidth: '130px' },
      },
      {
        key: 'capacity',
        header: TABLE_COLUMNS.CAPACITY,
        sortable: false,
        rowType: 'sub',
        editable: true,
        inputType: 'number',
        className: 'quantity',
        style: { width: '80px', textAlign: 'right' },
      },
    ];
  }, [offices, serviceTypes, officeOptions, serviceTypeOptions]);

  const handleBatchSave = async (drafts: OfficeServiceTypeGroup[], deletedIds: string[] = []) => {
    try {
      const deletedSet = new Set(deletedIds);

      // 0. 保存前バリデーション（削除実行前に未入力・グループ重複・同一開始日重複を検出）
      const seenGroupKeys = new Set<string>();
      for (const group of drafts) {
        if (deletedSet.has(group.id)) continue;
        const subItems = (group.serviceTypes || []).filter(st => !deletedSet.has(st.id));
        if (subItems.length === 0) continue;

        if (!group.office_id || !group.service_type_id) {
          throw new Error('事業所と支援種別を選択してください');
        }

        const groupKey = `${group.office_id}__${group.service_type_id}`;
        if (seenGroupKeys.has(groupKey)) {
          throw new Error(`${group.name}（${group.service_type_name}）が重複しています`);
        }
        seenGroupKeys.add(groupKey);

        if (subItems.some(st => !String(st.valid_from || '').trim())) {
          throw new Error(`${group.name}（${group.service_type_name}）の適用開始日を入力してください`);
        }

        const duplicateDates = findDuplicatePeriodStartDates(subItems, {
          fromKey: 'valid_from',
          deletedIds: deletedSet,
        });
        if (duplicateDates.length > 0) {
          throw new Error(
            `${group.name}（${group.service_type_name}）で同じ適用開始日（${duplicateDates.join(', ')}）が重複しています`
          );
        }
      }

      // 1. 削除処理（detail ID のみ対象：グループIDは '__' や 'NEW-GRP-' を含むため除外）
      const detailIdsToDelete = deletedIds.filter(id => !id.includes('__') && !id.startsWith('NEW-GRP-'));
      if (detailIdsToDelete.length > 0) {
        const { data: detailsToDelete, error: selDelErr } = await supabase
          .from('office_service_type_setting_details')
          .select('id, summary_id')
          .in('id', detailIdsToDelete);
        if (selDelErr) throw selDelErr;

        const summaryIdsToCheck = Array.from(new Set((detailsToDelete || []).map(d => d.summary_id)));

        const { error: delDetailErr } = await supabase
          .from('office_service_type_setting_details')
          .delete()
          .in('id', detailIdsToDelete);
        if (delDetailErr) throw delDetailErr;

        // 紐づく detail が他に存在しない孤立 summary を削除
        if (summaryIdsToCheck.length > 0) {
          const { data: remainingDetails, error: remErr } = await supabase
            .from('office_service_type_setting_details')
            .select('summary_id')
            .in('summary_id', summaryIdsToCheck);
          if (remErr) throw remErr;

          const remainingSummaryIds = new Set((remainingDetails || []).map(d => d.summary_id));
          const summariesToDelete = summaryIdsToCheck.filter(sId => !remainingSummaryIds.has(sId));
          if (summariesToDelete.length > 0) {
            const { error: delSumErr } = await supabase
              .from('office_service_type_setting_summaries')
              .delete()
              .in('id', summariesToDelete);
            if (delSumErr) throw delSumErr;
          }
        }
      }

      // 2. 事業所 × 支援種別ごとの履歴を保存
      let supportsSummaryServiceTypeId = true;
      for (const group of drafts) {
        if (deletedSet.has(group.id)) continue;
        const subItems = (group.serviceTypes || []).filter(st => !deletedSet.has(st.id));
        if (subItems.length === 0) continue;

        if (!group.office_id || !group.service_type_id) {
          throw new Error('事業所と支援種別を選択してください');
        }

        // 当該「事業所 × 支援種別」内だけで適用期間（前日設定）を独立計算
        const computedSubItems = recomputeHistoryPeriods(subItems, {
          fromKey: 'valid_from',
          toKey: 'valid_to',
          deletedIds,
        });

        for (const st of computedSubItems) {
          if (!st.valid_from) {
            throw new Error(`${group.name}（${group.service_type_name}）の適用開始日を入力してください`);
          }

          const summaryId = st.summary_id || generateId();
          const nowIso = new Date().toISOString();

          // 2a. 概要テーブル (office_service_type_setting_summaries) の upsert
          const baseSummaryPayload = {
            id: summaryId,
            office_id: group.office_id,
            valid_from: st.valid_from,
            valid_to: st.valid_to || null,
            updated_at: nowIso,
          };

          if (supportsSummaryServiceTypeId) {
            const { error: summaryErr } = await supabase
              .from('office_service_type_setting_summaries')
              .upsert({
                ...baseSummaryPayload,
                service_type_id: group.service_type_id,
              });
            if (summaryErr) {
              if (summaryErr.code === '42703' || (summaryErr.message || '').includes('service_type_id')) {
                supportsSummaryServiceTypeId = false;
                const { error: fallbackErr } = await supabase
                  .from('office_service_type_setting_summaries')
                  .upsert(baseSummaryPayload);
                if (fallbackErr) throw fallbackErr;
              } else {
                throw summaryErr;
              }
            }
          } else {
            const { error: fallbackErr } = await supabase
              .from('office_service_type_setting_summaries')
              .upsert(baseSummaryPayload);
            if (fallbackErr) throw fallbackErr;
          }

          // 2b. 詳細テーブル (office_service_type_setting_details) の upsert
          const detailId = st.id || generateId();
          const { error: detailErr } = await supabase
            .from('office_service_type_setting_details')
            .upsert({
              id: detailId,
              summary_id: summaryId,
              service_type_id: group.service_type_id,
              capacity: Number(st.capacity) || 0,
              office_number: st.office_number ? String(st.office_number).trim() : null,
              is_deleted: false,
              deleted_at: null,
              updated_at: nowIso,
            });
          if (detailErr) throw detailErr;
        }
      }

      showAlert(MESSAGES.SAVE_SUCCESS, 'success');
      await fetchData();
    } catch (err) {
      showAlert(err instanceof Error ? err.message : MESSAGES.SAVE_ERROR, 'error');
      throw err;
    }
  };

  if (loading) return <div className="loading-container">Loading...</div>;

  return (
    <DataPage
      title="事業所支援種別割当"
      data={data}
      columns={columns}
      subItemsKey="serviceTypes"
      onAddRow={handleAddGroupRow}
      onAddSubRow={handleAddSubRow}
      recomputeSubItems={handleRecomputeSubItems}
      onBatchSave={handleBatchSave}
      emptyMessage="事業所データがありません"
      initialSort={{ key: 'code', direction: 'asc' }}
      hideAddButton={false}
      hideDeleteColumn={false}
      canDeleteRow={(item: any) => !item.code || Boolean(item.isNewGroup)}
      hideHeader={true}
    />
  );
}
