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
import { useFinancialSummary } from '../hooks';

export function FinancialSummaryPage({
  activityCategory = 'production',
}: {
  activityCategory?: 'production' | 'welfare';
}) {
  const { selectedOfficeId } = useOffice();
  const { data, loading, fetchSummary } = useFinancialSummary(activityCategory, selectedOfficeId);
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

  const isWelfare = activityCategory === 'welfare';

  const headerRows: HeaderCell[][] = isWelfare
    ? [
        [
          { label: TABLE_COLUMNS.PERIOD, rowSpan: 2, width: '160px' },
          { label: TABLE_COLUMNS.REVENUE, colSpan: 4 },
          { label: TABLE_COLUMNS.EXPENSE, colSpan: 2 },
          { label: TABLE_COLUMNS.CATEGORY_DIFFERENCE_AB, rowSpan: 2 },
        ],
        [
          { label: TABLE_COLUMNS.SUBJECT_WELFARE_BENEFIT },
          { label: TABLE_COLUMNS.SUBJECT_WELFARE_USAGE_FEE },
          { label: TABLE_COLUMNS.SUBJECT_WELFARE_EXPENSE_DEDUCTION },
          { label: TABLE_COLUMNS.TOTAL },
          { label: TABLE_COLUMNS.SUBJECT_WELFARE_EXPENSE_OTHER },
          { label: TABLE_COLUMNS.TOTAL },
        ],
      ]
    : [
        [
          { label: TABLE_COLUMNS.PERIOD, rowSpan: 2, width: '160px' },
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
    <div className="table-container">
      <table className="inventory-table">
        <MultiRowHeader rows={headerRows} />
        {data.length === 0 ? (
          <tbody>
            <tr>
              <td colSpan={isWelfare ? 8 : 13} className="empty-message">
                表示するデータがありません
              </td>
            </tr>
          </tbody>
        ) : (
          <tbody>
            {data.map((annualRow) => {
              const expanded = isExpanded(annualRow.year);

              if (isWelfare) {
                const annualSurplus = annualRow.revTotal - annualRow.expTotal;

                return (
                  <Fragment key={annualRow.year}>
                    {/* 福祉事業 年度親行 */}
                    <tr
                      onClick={() => toggleKey(annualRow.year)}
                      className="accordion-parent-row"
                    >
                      <td>
                        <AccordionToggleIcon isExpanded={expanded} />
                        {annualRow.yearLabel}
                      </td>
                      <td className="text-right">
                        <CurrencyDisplay value={annualRow.revBenefit} />
                      </td>
                      <td className="text-right">
                        <CurrencyDisplay value={annualRow.revServiceFee} />
                      </td>
                      <td className="text-right">
                        <CurrencyDisplay value={annualRow.revDeduction} />
                      </td>
                      <td className="text-right font-heading">
                        <CurrencyDisplay value={annualRow.revTotal} />
                      </td>
                      <td className="text-right">
                        <CurrencyDisplay value={annualRow.expWelfareOther} />
                      </td>
                      <td className="text-right font-heading">
                        <CurrencyDisplay value={annualRow.expTotal} />
                      </td>
                      <td className="text-right font-heading">
                        <CurrencyDisplay value={annualSurplus} />
                      </td>
                    </tr>

                    {/* 福祉事業 月別子行 */}
                    {expanded &&
                      annualRow.monthlyDetails.map((month) => {
                        const mSurplus = month.revTotal - month.expTotal;
                        return (
                          <tr key={month.id} className="accordion-child-row">
                            <AccordionChildCell label={month.monthLabel} />
                            <td className="text-right">
                              <CurrencyDisplay value={month.revBenefit} />
                            </td>
                            <td className="text-right">
                              <CurrencyDisplay value={month.revServiceFee} />
                            </td>
                            <td className="text-right">
                              <CurrencyDisplay value={month.revDeduction} />
                            </td>
                            <td className="text-right font-heading">
                              <CurrencyDisplay value={month.revTotal} />
                            </td>
                            <td className="text-right">
                              <CurrencyDisplay value={month.expWelfareOther} />
                            </td>
                            <td className="text-right font-heading">
                              <CurrencyDisplay value={month.expTotal} />
                            </td>
                            <td className="text-right font-heading">
                              <CurrencyDisplay value={mSurplus} />
                            </td>
                          </tr>
                        );
                      })}
                  </Fragment>
                );
              }

              // 就労支援事業（全体）
              const annualSurplus =
                annualRow.revTotal - (annualRow.expTotal + annualRow.resTotal);

              return (
                <Fragment key={annualRow.year}>
                  {/* 就労支援事業 年度親行 */}
                  <tr
                    onClick={() => toggleKey(annualRow.year)}
                    className="accordion-parent-row"
                  >
                    <td>
                      <AccordionToggleIcon isExpanded={expanded} />
                      {annualRow.yearLabel}
                    </td>
                    <td className="text-right">
                      <CurrencyDisplay value={annualRow.revSales} />
                    </td>
                    <td className="text-right font-heading">
                      <CurrencyDisplay value={annualRow.revTotal} />
                    </td>

                    <td className="text-right">
                      <CurrencyDisplay value={annualRow.expMaterial} />
                    </td>
                    <td className="text-right">
                      <CurrencyDisplay value={annualRow.expLaborMember} />
                    </td>
                    <td className="text-right">
                      <CurrencyDisplay value={annualRow.expLaborOther} />
                    </td>
                    <td className="text-right">
                      <CurrencyDisplay value={annualRow.expOutsource} />
                    </td>
                    <td className="text-right">
                      <CurrencyDisplay value={annualRow.expOther} />
                    </td>
                    <td className="text-right font-heading">
                      <CurrencyDisplay value={annualRow.expTotal} />
                    </td>

                    <td className="text-right">
                      <CurrencyDisplay value={annualRow.resWage} />
                    </td>
                    <td className="text-right">
                      <CurrencyDisplay value={annualRow.resEquipment} />
                    </td>
                    <td className="text-right font-heading">
                      <CurrencyDisplay value={annualRow.resTotal} />
                    </td>

                    <td className="text-right font-heading">
                      <CurrencyDisplay value={annualSurplus} />
                    </td>
                  </tr>

                  {/* 就労支援事業 月別子行 */}
                  {expanded &&
                    annualRow.monthlyDetails.map((month) => {
                      const mSurplus =
                        month.revTotal - (month.expTotal + month.resTotal);
                      return (
                        <tr key={month.id} className="accordion-child-row">
                          <AccordionChildCell label={month.monthLabel} />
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
          </tbody>
        )}
      </table>
    </div>
  );
}
