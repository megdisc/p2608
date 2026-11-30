import { useState, useEffect, useCallback, useMemo } from 'react';
import { DataPage, Button, type Column } from '../components';
import { supabase } from '../lib';
import { useAlert } from '../contexts';
import { getCurrentJSTDateOnly, recomputeHistoryPeriods } from '../utils';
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

export type OfficeWithServiceTypes = {
  id: string; // office_id
  code: string;
  name: string;
  short_name: string;
  service_type_name?: string;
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
  const [serviceTypes, setServiceTypes] = useState<ServiceTypeTableItem[]>([]);
  const [data, setData] = useState<OfficeWithServiceTypes[]>([]);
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

      setServiceTypes(activeSTs);

      const summaryMap = new Map<string, any>(summaries.map(s => [s.id, s]));

      const rows: OfficeWithServiceTypes[] = activeOffices.map(office => {
        const officeSummaries = summaries.filter(s => s.office_id === office.id);
        const officeSummaryIds = new Set(officeSummaries.map(s => s.id));
        const officeDetails = details.filter(d => officeSummaryIds.has(d.summary_id));

        const formattedSettings: OfficeServiceTypeRow[] = officeDetails.map(d => {
          const s = summaryMap.get(d.summary_id);
          return {
            id: d.id,
            summary_id: d.summary_id,
            office_id: office.id,
            service_type_id: d.service_type_id,
            office_number: d.office_number || '',
            capacity: d.capacity ?? 20,
            valid_from: s?.valid_from || '2024-07-01',
            valid_to: s?.valid_to || null,
          };
        });
        formattedSettings.sort((a, b) => (b.valid_from || '').localeCompare(a.valid_from || ''));

        const firstStId = formattedSettings[0]?.service_type_id;
        const firstSt = activeSTs.find(s => s.id === firstStId);

        return {
          id: office.id,
          code: office.code || '',
          name: office.name,
          short_name: office.short_name || '',
          service_type_name: firstSt ? firstSt.name : '就労継続支援B型',
          serviceTypes: formattedSettings,
        };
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

    const bType = serviceTypes.find(isBTypeServiceType);

    return {
      id: generateId(),
      office_id: parentId,
      service_type_id: bType ? bType.id : (latestRow.service_type_id || '11111111-0000-0000-0000-000000000001'),
      office_number: latestRow.office_number || '',
      capacity: latestRow.capacity ?? 20,
      valid_from: defaultStart,
      valid_to: null,
    };
  };

  const handleRecomputeSubItems = (
    subItems: OfficeServiceTypeRow[],
    _parent: OfficeWithServiceTypes,
    deletedIds?: Set<string> | string[]
  ): OfficeServiceTypeRow[] => {
    const recomputed = recomputeHistoryPeriods(subItems, {
      fromKey: 'valid_from',
      toKey: 'valid_to',
      deletedIds,
    });
    return recomputed.sort((a, b) => (b.valid_from || '').localeCompare(a.valid_from || ''));
  };

  const columns: Column<any>[] = useMemo(() => {
    return [
      {
        key: 'code',
        header: TABLE_COLUMNS.OFFICE_ID,
        sortable: true,
        sortKey: 'code',
        editable: false,
        rowType: 'main',
      },
      {
        key: 'name',
        header: TABLE_COLUMNS.OFFICE_NAME,
        sortable: true,
        sortKey: 'name',
        editable: false,
        rowType: 'main',
      },
      {
        key: 'service_type_name',
        header: TABLE_COLUMNS.SERVICE_TYPE,
        sortable: false,
        editable: false,
        rowType: 'main',
        render: (item: any) => {
          const stId = item.serviceTypes?.[0]?.service_type_id;
          const st = serviceTypes.find(s => s.id === stId);
          return st ? st.name : (item.service_type_name || '就労継続支援B型');
        },
        style: { minWidth: '160px' },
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
  }, [serviceTypes]);

  const handleBatchSave = async (drafts: OfficeWithServiceTypes[], deletedIds: string[] = []) => {
    try {
      const deletedSet = new Set(deletedIds);

      // 1. 削除処理
      if (deletedIds.length > 0) {
        // 削除対象の detail から紐づく summary_id を取得
        const { data: detailsToDelete, error: selDelErr } = await supabase
          .from('office_service_type_setting_details')
          .select('id, summary_id')
          .in('id', deletedIds);
        if (selDelErr) throw selDelErr;

        const summaryIdsToCheck = Array.from(new Set((detailsToDelete || []).map(d => d.summary_id)));

        // detail レコードの削除
        const { error: delDetailErr } = await supabase
          .from('office_service_type_setting_details')
          .delete()
          .in('id', deletedIds);
        if (delDetailErr) throw delDetailErr;

        // 紐づく detail が他に存在しない孤立した summary を削除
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

      // 2. 有効なサブ行の保存処理
      for (const office of drafts) {
        const subItems = (office.serviceTypes || []).filter(st => !deletedSet.has(st.id));
        if (subItems.length === 0) continue;

        // 共通履歴期間ロジックで適用期間の終了日を連動計算
        const computedSubItems = recomputeHistoryPeriods(subItems, {
          fromKey: 'valid_from',
          toKey: 'valid_to',
          deletedIds,
        });

        for (const st of computedSubItems) {
          if (!st.valid_from) {
            throw new Error(`${office.name}の適用開始日を入力してください`);
          }

          // summary_id の決定
          let summaryId = st.summary_id;
          if (!summaryId) {
            summaryId = generateId();
          }

          // 2a. 概要テーブル (office_service_type_setting_summaries) の upsert
          const { error: summaryErr } = await supabase
            .from('office_service_type_setting_summaries')
            .upsert({
              id: summaryId,
              office_id: office.id,
              valid_from: st.valid_from,
              valid_to: st.valid_to || null,
              updated_at: new Date().toISOString(),
            });
          if (summaryErr) throw summaryErr;

          // 2b. 詳細テーブル (office_service_type_setting_details) の upsert
          const detailId = st.id || generateId();
          const { error: detailErr } = await supabase
            .from('office_service_type_setting_details')
            .upsert({
              id: detailId,
              summary_id: summaryId,
              service_type_id: st.service_type_id,
              capacity: Number(st.capacity) || 0,
              office_number: st.office_number ? String(st.office_number).trim() : null,
              is_deleted: false,
              deleted_at: null,
              updated_at: new Date().toISOString(),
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
      onAddSubRow={handleAddSubRow}
      recomputeSubItems={handleRecomputeSubItems}
      onBatchSave={handleBatchSave}
      emptyMessage="事業所データがありません"
      initialSort={{ key: 'code', direction: 'asc' }}
      hideAddButton={true}
      hideDeleteColumn={false}
      canDeleteRow={(item: any) => !item.code}
      hideHeader={true}
    />
  );
}
