import { useEffect, Fragment } from 'react';
import { CurrencyDisplay, NumberDisplay, useAccordionTable, AccordionToggleIcon, AccordionChildCell } from '../components/ui';
import { useAverageWageSummary } from '../hooks';
import { MESSAGES, TABLE_COLUMNS } from '../constants';
import { useOffice } from '../contexts';

export function AverageWagePage() {
  const { selectedOfficeId } = useOffice();
  const { data, loading, fetchSummary, closingSetting } = useAverageWageSummary(selectedOfficeId);
  const { isExpanded, toggleKey, setExpanded } = useAccordionTable();

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  // Default expand latest year once data is loaded
  useEffect(() => {
    if (data.length > 0) {
      setExpanded(data[0].year, true);
    }
  }, [data, setExpanded]);

  if (loading) return <div>{MESSAGES.LOADING}</div>;

  const basisLabel = closingSetting?.calcBasis === 'closing_date' ? '工賃締め日基準' : '工賃支給日基準';
  const closingDayLabel = closingSetting?.closingDay === 99 ? '末日締め' : `${closingSetting?.closingDay || 25}日締め`;

  return (
    <div className="table-container">
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 'var(--space-2)',
        marginBottom: 'var(--space-2)',
        fontSize: 'var(--text-caption)',
        color: 'var(--color-text-subtle)'
      }}>
        <span style={{
          backgroundColor: 'var(--color-bg-subtle)',
          padding: '4px 10px',
          borderRadius: 'var(--radius-sm)',
          border: '1px solid var(--color-border)'
        }}>
          集計基準: <strong>{closingDayLabel}</strong> / 平均工賃算出基準: <strong>{basisLabel}</strong>
        </span>
      </div>
      <table className="inventory-table">
        <thead>
          <tr>
            <th style={{ width: '160px', textAlign: 'left' }}>{TABLE_COLUMNS.PERIOD}</th>
            <th className="text-right">{TABLE_COLUMNS.AVG_WAGE}</th>
            <th className="text-right">{TABLE_COLUMNS.TOTAL_WAGE}</th>
            <th className="text-right">{TABLE_COLUMNS.OPERATING_DAYS}</th>
            <th className="text-right">{TABLE_COLUMNS.TOTAL_UTILIZATION}</th>
            <th className="text-right">{TABLE_COLUMNS.AVG_MEMBERS_PER_DAY}</th>
          </tr>
        </thead>
        <tbody>
          {data.length === 0 ? (
            <tr>
              <td colSpan={6} className="empty-message">表示するデータがありません</td>
            </tr>
          ) : (
            data.map(annualRow => {
              const expanded = isExpanded(annualRow.year);

              return (
                <Fragment key={annualRow.year}>
                  {/* Annual Summary Row */}
                  <tr 
                    onClick={() => toggleKey(annualRow.year)}
                    className="accordion-parent-row"
                  >
                    <td className="text-left">
                      <AccordionToggleIcon isExpanded={expanded} />
                      {annualRow.yearLabel}
                    </td>
                    <td style={{ textAlign: 'right', fontWeight: 'var(--weight-heading)' }}>
                      <CurrencyDisplay value={annualRow.avgMonthlyWage} />
                    </td>
                    <td className="text-right">
                      <CurrencyDisplay value={annualRow.totalWage} />
                    </td>
                    <td className="text-right">
                      <NumberDisplay value={annualRow.operatingDays} />
                    </td>
                    <td className="text-right">
                      <NumberDisplay value={annualRow.totalUtilization} />
                    </td>
                    <td className="text-right">
                      <NumberDisplay value={annualRow.avgMembersPerDay.toFixed(1)} useGrouping={false} />
                    </td>
                  </tr>

                  {/* Monthly Detail Rows (Accordion Expansion) */}
                  {expanded && annualRow.monthlyDetails.map(monthDetail => (
                    <tr key={monthDetail.month} className="accordion-child-row">
                      <AccordionChildCell label={monthDetail.monthLabel} />
                      <td className="text-right">
                        <CurrencyDisplay value={monthDetail.avgMonthlyWage} />
                      </td>
                      <td className="text-right">
                        <CurrencyDisplay value={monthDetail.totalWage} />
                      </td>
                      <td className="text-right">
                        <NumberDisplay value={monthDetail.operatingDays} />
                      </td>
                      <td className="text-right">
                        <NumberDisplay value={monthDetail.totalUtilization} />
                      </td>
                      <td className="text-right">
                        <NumberDisplay value={monthDetail.avgMembersPerDay.toFixed(1)} useGrouping={false} />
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
