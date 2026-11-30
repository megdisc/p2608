import { useEffect, useState, Fragment } from 'react';
import {
  MultiRowHeader,
  type HeaderCell,
  YearInput,
  Button,
  CurrencyDisplay,
  useAccordionTable,
  AccordionToggleIcon,
  AccordionChildCell,
} from '../components/ui';
import { MESSAGES, TABLE_COLUMNS } from '../constants';
import { useAlert, useOffice } from '../contexts';
import { useProjectFinancialSummary } from '../hooks';

const getCurrentFiscalYear = () => {
  const now = new Date();
  return (now.getMonth() + 1 >= 4 ? now.getFullYear() : now.getFullYear() - 1).toString();
};

export function ProjectFinancialSummaryPage() {
  const { selectedOfficeId } = useOffice();
  const [currentYear, setCurrentYear] = useState(getCurrentFiscalYear);
  const { data, loading, fetchSummary } = useProjectFinancialSummary(currentYear, selectedOfficeId);
  const { showAlert } = useAlert();
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' } | null>({
    key: 'projectCode',
    direction: 'asc',
  });

  const { isExpanded, toggleKey, setExpanded } = useAccordionTable();

  useEffect(() => {
    fetchSummary().catch(() => {
      showAlert(MESSAGES.FETCH_ERROR, 'error');
    });
  }, [fetchSummary, showAlert]);

  // データ取得時、先頭案件を初期展開
  useEffect(() => {
    if (data.length > 0) {
      setExpanded(data[0].id, true);
    }
  }, [data, setExpanded]);

  const handleSort = (key: string) => {
    setSortConfig((current) => {
      if (current && current.key === key) {
        return { key, direction: current.direction === 'asc' ? 'desc' : 'asc' };
      }
      return { key, direction: 'asc' };
    });
  };

  const sortedData = [...data].sort((a, b) => {
    if (!sortConfig) return 0;
    if (sortConfig.key === 'projectCode') {
      return sortConfig.direction === 'asc'
        ? a.projectCode.localeCompare(b.projectCode, 'ja')
        : b.projectCode.localeCompare(a.projectCode, 'ja');
    }
    if (sortConfig.key === 'projectName') {
      return sortConfig.direction === 'asc'
        ? a.projectName.localeCompare(b.projectName, 'ja')
        : b.projectName.localeCompare(a.projectName, 'ja');
    }
    return 0;
  });

  const totals = data.reduce(
    (acc, row) => ({
      revSales: acc.revSales + row.revSales,
      revTotal: acc.revTotal + row.revTotal,
      expMaterial: acc.expMaterial + row.expMaterial,
      expLaborMember: acc.expLaborMember + row.expLaborMember,
      expLaborOther: acc.expLaborOther + row.expLaborOther,
      expOutsource: acc.expOutsource + row.expOutsource,
      expOther: acc.expOther + row.expOther,
      expTotal: acc.expTotal + row.expTotal,
      resWage: acc.resWage + row.resWage,
      resEquipment: acc.resEquipment + row.resEquipment,
      resTotal: acc.resTotal + row.resTotal,
    }),
    {
      revSales: 0,
      revTotal: 0,
      expMaterial: 0,
      expLaborMember: 0,
      expLaborOther: 0,
      expOutsource: 0,
      expOther: 0,
      expTotal: 0,
      resWage: 0,
      resEquipment: 0,
      resTotal: 0,
    }
  );

  const headerRows: HeaderCell[][] = [
    [
      { label: TABLE_COLUMNS.PROJECT_ID, rowSpan: 2, width: '120px', sortKey: 'projectCode' },
      { label: TABLE_COLUMNS.PROJECT_NAME, rowSpan: 2, width: '180px', sortKey: 'projectName' },
      { label: TABLE_COLUMNS.REVENUE, colSpan: 2 },
      { label: TABLE_COLUMNS.EXPENSE, colSpan: 6 },
      { label: TABLE_COLUMNS.RESERVE, colSpan: 3 },
      { label: TABLE_COLUMNS.SURPLUS, rowSpan: 2 },
    ],
    [
      { label: TABLE_COLUMNS.SUBJECT_REVENUE_SALES },
      { label: TABLE_COLUMNS.TOTAL },
      { label: TABLE_COLUMNS.SUBJECT_EXPENSE_MATERIAL },
      { label: TABLE_COLUMNS.SUBJECT_EXPENSE_LABOR_MEMBER },
      { label: TABLE_COLUMNS.SUBJECT_EXPENSE_LABOR_OTHER },
      { label: TABLE_COLUMNS.SUBJECT_EXPENSE_OUTSOURCE },
      { label: TABLE_COLUMNS.SUBJECT_EXPENSE_OTHER },
      { label: TABLE_COLUMNS.TOTAL },
      { label: TABLE_COLUMNS.SUBJECT_RESERVE_WAGE },
      { label: TABLE_COLUMNS.SUBJECT_RESERVE_EQUIPMENT },
      { label: TABLE_COLUMNS.TOTAL },
    ],
  ];

  if (loading) return <div>{MESSAGES.LOADING}</div>;

  return (
    <>
      <div className="table-container">
        <table className="inventory-table">
          <MultiRowHeader rows={headerRows} sortConfig={sortConfig} onSort={handleSort} />
          {sortedData.length === 0 ? (
            <tbody>
              <tr>
                <td colSpan={14} className="empty-message">
                  表示するデータがありません
                </td>
              </tr>
            </tbody>
          ) : (
            <tbody>
              {sortedData.map((row) => {
                const expanded = isExpanded(row.id);
                const surplus = row.revTotal - (row.expTotal + row.resTotal);

                return (
                  <Fragment key={row.id}>
                    {/* 案件親行（年合計） */}
                    <tr
                      onClick={() => toggleKey(row.id)}
                      className="accordion-parent-row"
                    >
                      <td>{row.projectCode}</td>
                      <td>
                        <AccordionToggleIcon isExpanded={expanded} />
                        {row.projectName}
                      </td>
                      <td className="text-right">
                        <CurrencyDisplay value={row.revSales} />
                      </td>
                      <td className="text-right font-heading">
                        <CurrencyDisplay value={row.revTotal} />
                      </td>

                      <td className="text-right">
                        <CurrencyDisplay value={row.expMaterial} />
                      </td>
                      <td className="text-right">
                        <CurrencyDisplay value={row.expLaborMember} />
                      </td>
                      <td className="text-right">
                        <CurrencyDisplay value={row.expLaborOther} />
                      </td>
                      <td className="text-right">
                        <CurrencyDisplay value={row.expOutsource} />
                      </td>
                      <td className="text-right">
                        <CurrencyDisplay value={row.expOther} />
                      </td>
                      <td className="text-right font-heading">
                        <CurrencyDisplay value={row.expTotal} />
                      </td>

                      <td className="text-right">
                        <CurrencyDisplay value={row.resWage} />
                      </td>
                      <td className="text-right">
                        <CurrencyDisplay value={row.resEquipment} />
                      </td>
                      <td className="text-right font-heading">
                        <CurrencyDisplay value={row.resTotal} />
                      </td>

                      <td className="text-right font-heading">
                        <CurrencyDisplay value={surplus} />
                      </td>
                    </tr>

                    {/* 案件の月別明細子行（アコーディオン展開） */}
                    {expanded &&
                      row.monthlyDetails.map((month) => {
                        const mSurplus = month.revTotal - (month.expTotal + month.resTotal);
                        return (
                          <tr key={month.month} className="accordion-child-row">
                            <AccordionChildCell colSpan={2} label={month.monthLabel} />
                            <td className="text-right">
                              <CurrencyDisplay value={month.revSales} />
                            </td>
                            <td className="text-right font-heading">
                              <CurrencyDisplay value={month.revTotal} />
                            </td>

                            <td className="text-right">
                              <CurrencyDisplay value={month.expMaterial} />
                            </td>
                            <td className="text-right">
                              <CurrencyDisplay value={month.expLaborMember} />
                            </td>
                            <td className="text-right">
                              <CurrencyDisplay value={month.expLaborOther} />
                            </td>
                            <td className="text-right">
                              <CurrencyDisplay value={month.expOutsource} />
                            </td>
                            <td className="text-right">
                              <CurrencyDisplay value={month.expOther} />
                            </td>
                            <td className="text-right font-heading">
                              <CurrencyDisplay value={month.expTotal} />
                            </td>

                            <td className="text-right">
                              <CurrencyDisplay value={month.resWage} />
                            </td>
                            <td className="text-right">
                              <CurrencyDisplay value={month.resEquipment} />
                            </td>
                            <td className="text-right font-heading">
                              <CurrencyDisplay value={month.resTotal} />
                            </td>

                            <td className="text-right font-heading">
                              <CurrencyDisplay value={mSurplus} />
                            </td>
                          </tr>
                        );
                      })}
                  </Fragment>
                );
              })}

              {/* 全案件累計行 */}
              <tr className="font-heading row-bg-subtle">
                <td colSpan={2} style={{ fontWeight: 'var(--weight-heading)' }}>
                  {currentYear}年度累計
                </td>
                <td className="text-right font-heading">
                  <CurrencyDisplay value={totals.revSales} />
                </td>
                <td className="text-right font-heading">
                  <CurrencyDisplay value={totals.revTotal} />
                </td>

                <td className="text-right font-heading">
                  <CurrencyDisplay value={totals.expMaterial} />
                </td>
                <td className="text-right font-heading">
                  <CurrencyDisplay value={totals.expLaborMember} />
                </td>
                <td className="text-right font-heading">
                  <CurrencyDisplay value={totals.expLaborOther} />
                </td>
                <td className="text-right font-heading">
                  <CurrencyDisplay value={totals.expOutsource} />
                </td>
                <td className="text-right font-heading">
                  <CurrencyDisplay value={totals.expOther} />
                </td>
                <td className="text-right font-heading">
                  <CurrencyDisplay value={totals.expTotal} />
                </td>

                <td className="text-right font-heading">
                  <CurrencyDisplay value={totals.resWage} />
                </td>
                <td className="text-right font-heading">
                  <CurrencyDisplay value={totals.resEquipment} />
                </td>
                <td className="text-right font-heading">
                  <CurrencyDisplay value={totals.resTotal} />
                </td>

                <td className="text-right font-heading">
                  <CurrencyDisplay value={totals.revTotal - (totals.expTotal + totals.resTotal)} />
                </td>
              </tr>
            </tbody>
          )}
        </table>
      </div>

      <div className="action-bar">
        <div className="filter-controls">
          <div className="flex-row">
            <Button
              className="btn-circle"
              onClick={() => {
                setCurrentYear(String(parseInt(currentYear) - 1));
              }}
            >
              ＜
            </Button>
            <YearInput
              value={currentYear}
              onChange={setCurrentYear}
              className="date-filter-pill"
              style={{ width: 'auto', minWidth: '100px' }}
            />
            <Button
              className="btn-circle"
              onClick={() => {
                setCurrentYear(String(parseInt(currentYear) + 1));
              }}
            >
              ＞
            </Button>
            <Button
              variant="secondary"
              className="btn-compact"
              onClick={() => setCurrentYear(getCurrentFiscalYear())}
              disabled={currentYear === getCurrentFiscalYear()}
            >
              今年度
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
