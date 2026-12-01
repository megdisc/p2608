import { useEffect } from 'react';
import { DataPage, Button, type Column } from '../components';
import { useAlert } from '../contexts';
import {
  MESSAGES,
  TABLE_COLUMNS,
  BUTTON_LABELS,
} from '../constants';
import { useSupportPlans, type MemberSupportPlanGridRow } from '../hooks';
import { recomputeHistoryPeriods, getCurrentJSTDateOnly } from '../utils';
import type { MemberSupportPlanItem } from '../types';

export function SupportPlanPage() {
  const { items, loading, fetchSupportPlans, batchSaveSupportPlans } = useSupportPlans();
  const { showAlert } = useAlert();

  useEffect(() => {
    fetchSupportPlans().catch(() => {
      showAlert(MESSAGES.FETCH_ERROR, 'error');
    });
  }, [fetchSupportPlans, showAlert]);

  const columns: Column<any>[] = [
    {
      key: 'code',
      header: TABLE_COLUMNS.MEMBER_ID,
      sortKey: 'code',
      editable: false,
      rowType: 'main',
    },
    {
      key: 'name',
      header: TABLE_COLUMNS.NAME,
      sortKey: 'yomigana',
      editable: false,
      rowType: 'main',
    },
    {
      key: 'validFrom',
      header: TABLE_COLUMNS.VALID_FROM,
      editable: true,
      inputType: 'date',
      rowType: 'sub',
      sortable: false,
      mainRender: (_item, addSubRow) => (
        <Button onClick={addSubRow}>
          {BUTTON_LABELS.ADD_SUPPORT_PLAN}
        </Button>
      ),
    },
    {
      key: 'validTo',
      header: TABLE_COLUMNS.VALID_TO,
      editable: true,
      inputType: 'date',
      rowType: 'sub',
      sortable: false,
    },
    {
      key: 'isDelivered',
      header: TABLE_COLUMNS.SUPPORT_PLAN_DELIVERED,
      editable: true,
      inputType: 'checkbox',
      rowType: 'sub',
      sortable: false,
      style: { textAlign: 'center', width: '120px' },
    },
    {
      key: 'remarks',
      header: TABLE_COLUMNS.REMARKS,
      editable: true,
      inputType: 'text',
      rowType: 'sub',
      sortable: false,
    },
  ];

  const handleBatchSave = async (drafts: MemberSupportPlanGridRow[], deletedIds: string[]) => {
    try {
      await batchSaveSupportPlans(drafts, deletedIds);
      showAlert(MESSAGES.SAVE_SUCCESS, 'success');
    } catch (err) {
      showAlert(err instanceof Error ? err.message : MESSAGES.SAVE_ERROR, 'error');
      throw err;
    }
  };

  const handleAddSubRow = () => {
    const today = getCurrentJSTDateOnly();

    return {
      id: `PLN-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      validFrom: today,
      validTo: '',
      isDelivered: true,
      remarks: '',
    } as MemberSupportPlanItem;
  };

  if (loading) return <div className="loading-container">Loading...</div>;

  return (
    <DataPage
      title="個別支援計画"
      data={items}
      columns={columns}
      emptyMessage="利用者が登録されていません。"
      initialSort={{ key: 'code', direction: 'asc' }}
      onBatchSave={handleBatchSave}
      subItemsKey="plans"
      onAddSubRow={handleAddSubRow}
      recomputeSubItems={(subItems, _parent, deletedIds) =>
        recomputeHistoryPeriods(subItems, { fromKey: 'validFrom', toKey: 'validTo', deletedIds })
      }
      hideAddButton={true}
      hideHeader={true}
    />
  );
}
