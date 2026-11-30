import { useEffect, Fragment } from 'react';
import {
  MultiRowHeader,
  type HeaderCell,
  CurrencyDisplay,
  useAccordionTable,
  AccordionToggleIcon,
  AccordionChildCell,
} from '../components/ui';
import { MESSAGES, TABLE_COLUMNS } from '../constants';
import { useAlert, useOffice } from '../contexts';
import { useReserveSummary } from '../hooks';

export function ReserveSummaryPage() {
  const { selectedOfficeId } = useOffice();
  const { data, loading, fetchSummary } = useReserveSummary(selectedOfficeId);
  const { showAlert } = useAlert();
  const { isExpanded, toggleKey, setExpanded } = useAccordionTable();

  useEffect(() => {
    fetchSummary().catch(() => {
      showAlert(MESSAGES.FETCH_ERROR, 'error');
    });
  }, [fetchSummary, showAlert]);

  // 最新年度を初期状態で展開
  useEffect(() => {
    if (data.length > 0) {
      setExpanded(data[0].year, true);
    }
  }, [data, setExpanded]);

  const headerRows: HeaderCell[][] = [
    [
      { label: TABLE_COLUMNS.PERIOD, rowSpan: 2, width: '160px' },
      { label: TABLE_COLUMNS.RESERVE_WAGE, colSpan: 4 },
      { label: TABLE_COLUMNS.RESERVE_EQUIPMENT, colSpan: 4 },
    ],
    [
      { label: TABLE_COLUMNS.RESERVE_INFLOW },
      { label: TABLE_COLUMNS.RESERVE_WITHDRAWAL },
      { label: TABLE_COLUMNS.RESERVE_NET },
      { label: TABLE_COLUMNS.RESERVE_CUMULATIVE },
      { label: TABLE_COLUMNS.RESERVE_INFLOW },
      { label: TABLE_COLUMNS.RESERVE_WITHDRAWAL },
      { label: TABLE_COLUMNS.RESERVE_NET },
      { label: TABLE_COLUMNS.RESERVE_CUMULATIVE },
    ],
  ];

  if (loading) return <div>{MESSAGES.LOADING}</div>;

  return (
    <div className="table-container">
      <table className="inventory-table">
        <MultiRowHeader rows={headerRows} />
        <tbody>
          {data.length === 0 ? (
            <tr>
              <td colSpan={9} className="empty-message">
                表示するデータがありません
              </td>
            </tr>
          ) : (
            data.map((annualRow) => {
              const expanded = isExpanded(annualRow.year);

              return (
                <Fragment key={annualRow.year}>
                  {/* 年度親行（年間積立・取崩・期末残高） */}
                  <tr
                    onClick={() => toggleKey(annualRow.year)}
                    className="accordion-parent-row"
                  >
                    <td>
                      <AccordionToggleIcon isExpanded={expanded} />
                      {annualRow.yearLabel}
                    </td>
                    <td className="text-right">
                      <CurrencyDisplay value={annualRow.wageInflow} />
                    </td>
                    <td className="text-right">
                      <CurrencyDisplay value={annualRow.wageWithdrawal} />
                    </td>
                    <td className="text-right font-heading">
                      <CurrencyDisplay value={annualRow.wageNet} />
                    </td>
                    <td className="text-right font-heading">
                      <CurrencyDisplay value={annualRow.wageCumulative} />
                    </td>
                    <td className="text-right">
                      <CurrencyDisplay value={annualRow.equipmentInflow} />
                    </td>
                    <td className="text-right">
                      <CurrencyDisplay value={annualRow.equipmentWithdrawal} />
                    </td>
                    <td className="text-right font-heading">
                      <CurrencyDisplay value={annualRow.equipmentNet} />
                    </td>
                    <td className="text-right font-heading">
                      <CurrencyDisplay value={annualRow.equipmentCumulative} />
                    </td>
                  </tr>

                  {/* 月別明細子行（アコーディオン展開） */}
                  {expanded &&
                    annualRow.monthlyDetails.map((month) => (
                      <tr key={month.id} className="accordion-child-row">
                        <AccordionChildCell label={month.monthLabel} />
                        <td className="text-right">
                          <CurrencyDisplay value={month.wageInflow} />
                        </td>
                        <td className="text-right">
                          <CurrencyDisplay value={month.wageWithdrawal} />
                        </td>
                        <td className="text-right font-heading">
                          <CurrencyDisplay value={month.wageNet} />
                        </td>
                        <td className="text-right font-heading">
                          <CurrencyDisplay value={month.wageCumulative} />
                        </td>
                        <td className="text-right">
                          <CurrencyDisplay value={month.equipmentInflow} />
                        </td>
                        <td className="text-right">
                          <CurrencyDisplay value={month.equipmentWithdrawal} />
                        </td>
                        <td className="text-right font-heading">
                          <CurrencyDisplay value={month.equipmentNet} />
                        </td>
                        <td className="text-right font-heading">
                          <CurrencyDisplay value={month.equipmentCumulative} />
                        </td>
                      </tr>
                    ))}
                </Fragment>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
