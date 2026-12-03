import { useEffect } from 'react';
import { DataPage, DateDisplay, type Column } from '../components';
import { useAlert } from '../contexts';
import { TABLE_COLUMNS } from '../constants';
import type { RegionalGradeTableItem } from '../types';
import { useRegionalGrades } from '../hooks';

export function RegionalGradePage() {
  const { items, loading, fetchRegionalGrades } = useRegionalGrades();
  const { showAlert } = useAlert();

  useEffect(() => {
    fetchRegionalGrades().catch((err) => {
      showAlert(err instanceof Error ? err.message : '所在地級数データの取得に失敗しました', 'error');
    });
  }, [fetchRegionalGrades, showAlert]);

  const columns: Column<RegionalGradeTableItem>[] = [
    {
      key: 'prefecture',
      header: TABLE_COLUMNS.PREFECTURE,
      sortable: true,
    },
    {
      key: 'city',
      header: TABLE_COLUMNS.CITY,
      sortable: true,
    },
    {
      key: 'grade',
      header: TABLE_COLUMNS.REGIONAL_GRADE,
      sortable: true,
      style: { textAlign: 'center' },
    },
    {
      key: 'premium_rate',
      header: TABLE_COLUMNS.PREMIUM_RATE,
      sortable: true,
      className: 'quantity',
      style: { textAlign: 'right' },
      render: (item: RegionalGradeTableItem) => {
        if (item.premium_rate === null || item.premium_rate === undefined) {
          return '-';
        }
        const rate = Number(item.premium_rate) || 0;
        return (rate * 100).toFixed(1);
      },
    },
    {
      key: 'valid_from',
      header: TABLE_COLUMNS.SERVICE_TYPE_VALID_FROM,
      sortable: true,
      style: { width: '130px', textAlign: 'center' },
      render: (item: RegionalGradeTableItem) => <DateDisplay value={item.valid_from} fallback="-" />,
    },
    {
      key: 'valid_to',
      header: TABLE_COLUMNS.SERVICE_TYPE_VALID_TO,
      sortable: true,
      style: { width: '130px', textAlign: 'center' },
      render: (item: RegionalGradeTableItem) => <DateDisplay value={item.valid_to} fallback="-" />,
    },
  ];

  if (loading) return <div className="loading-container">Loading...</div>;

  return (
    <DataPage
      title="所在地級数"
      data={items}
      columns={columns}
      initialSort={{ key: 'city', direction: 'asc' }}
      emptyMessage="登録されている所在地級数データがありません"
      hideHeader={true}
      hideAddButton={true}
      hideDeleteColumn={true}
      canDeleteRow={() => false}
    />
  );
}
