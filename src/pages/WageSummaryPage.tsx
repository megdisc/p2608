import React, { useEffect, useMemo, useState } from 'react';
import { Select, Pagination, MultiRowHeader, Button, CurrencyDisplay, Tooltip, Input, type HeaderCell } from '../components/ui';
import { MESSAGES, TABLE_COLUMNS, WORDS_PROJECT, BUTTON_LABELS, BADGE_LABELS } from '../constants';

import { getCurrentJSTMonth, formatClosingMonthOption } from '../utils';
import { useAlert, useOffice } from '../contexts';
import { useWageSummary } from '../hooks';

function ServiceFeeAmountInput({
  value,
  onChange,
}: {
  value: number;
  onChange: (rawValue: string) => void;
}) {
  const [isFocused, setIsFocused] = useState(false);
  const [draft, setDraft] = useState(String(value));

  const handleFocus = () => {
    setDraft(String(value));
    setIsFocused(true);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = e.target.value;
    setDraft(next);
    if (next.trim() !== '') {
      onChange(next);
    }
  };

  const handleBlur = () => {
    setIsFocused(false);
    if (draft.trim() === '') {
      onChange('');
    }
  };

  return (
    <Input
      type={isFocused ? 'number' : 'text'}
      min={0}
      step={1}
      value={isFocused ? draft : `¥${Number(value).toLocaleString()}`}
      onFocus={handleFocus}
      onChange={handleChange}
      onBlur={handleBlur}
      style={{
        textAlign: 'right',
        fontVariantNumeric: 'tabular-nums',
      }}
    />
  );
}

export function WageSummaryPage() {
  const { selectedOfficeId } = useOffice();
  const {
    loading,
    currentMonth,
    setCurrentMonth,
    currentPage,
    setCurrentPage,
    sortConfig,
    handleSort,
    fetchWageSummary,
    updateManualServiceFee,
    confirmWageSummary,
    cancelWageSummary,
    totalPages,
    paginatedRows,
    canConfirmWageSummary,
    isWageSummaryConfirmed,
    closingPeriod
  } = useWageSummary();
  const { showAlert } = useAlert();

  const monthOptions = useMemo(() => {
    const options: { value: string; label: string }[] = [];
    const startYear = 2024;
    const endYear = 2028;
    for (let year = startYear; year <= endYear; year++) {
      for (let month = 1; month <= 12; month++) {
        const ym = `${year}-${String(month).padStart(2, '0')}`;
        options.push({
          value: ym,
          label: formatClosingMonthOption(ym, closingPeriod.closingDay),
        });
      }
    }
    if (currentMonth && !options.some(o => o.value === currentMonth)) {
      options.push({
        value: currentMonth,
        label: formatClosingMonthOption(currentMonth, closingPeriod.closingDay),
      });
      options.sort((a, b) => a.value.localeCompare(b.value));
    }
    return options;
  }, [closingPeriod.closingDay, currentMonth]);


  useEffect(() => {
    fetchWageSummary(currentMonth, selectedOfficeId).catch(() => {
      showAlert(MESSAGES.FETCH_ERROR, 'error');
    });
  }, [currentMonth, selectedOfficeId, fetchWageSummary, showAlert]);

  const handleConfirm = async () => {
    if (!canConfirmWageSummary) {
      showAlert('当該月の作業記録および案件の月次インセンティブ分配が確定済になった後のみ確定できます。', 'error');
      return;
    }
    try {
      await confirmWageSummary(currentMonth, selectedOfficeId);
      showAlert(MESSAGES.CONFIRM_SUCCESS, 'success');
    } catch {
      showAlert(MESSAGES.CONFIRM_ERROR, 'error');
    }
  };

  const handleUnconfirm = async () => {
    try {
      await cancelWageSummary(currentMonth, selectedOfficeId);
      showAlert(MESSAGES.UNCONFIRM_SUCCESS, 'success');
    } catch {
      showAlert(MESSAGES.UNCONFIRM_ERROR, 'error');
    }
  };

  const headerRows: HeaderCell[][] = [
    [
      { label: TABLE_COLUMNS.MEMBER_CODE, width: '120px', sortKey: 'code' },
      { label: TABLE_COLUMNS.USER_NAME, width: '160px', sortKey: 'name' },
      { label: TABLE_COLUMNS.TRANSACTION_TYPE, width: '130px' },
      { label: TABLE_COLUMNS.ACCOUNT_SUBJECT, width: '150px' },
      { label: TABLE_COLUMNS.SUMMARY },
      { label: TABLE_COLUMNS.AMOUNT, width: '130px' },
      { label: TABLE_COLUMNS.REMARKS, width: '220px' }
    ]
  ];
  if (loading) return <div>{MESSAGES.LOADING}</div>;

  return (
    <>

      <div className="table-container">
        <table className="inventory-table">
          <MultiRowHeader rows={headerRows} sortConfig={sortConfig} onSort={handleSort} />
          <tbody>
            {paginatedRows.length === 0 ? (
              <tr>
                <td colSpan={7} className="empty-message">表示するデータがありません</td>
              </tr>
            ) : (
              paginatedRows.map(row => {
                type DetailItem = {
                  categoryGroup: string;
                  categoryLabel?: string;
                  subject?: string;
                  content?: string;
                  amount: number;
                  remarks?: string;
                  isBold?: boolean;
                  isHighlight?: boolean;
                  isTotalRow?: boolean;
                  isServiceFeeRow?: boolean;
                  autoTooltipText?: string;
                };

                const items: DetailItem[] = [];

                // 1. 工賃 A 親行
                items.push({
                  categoryGroup: WORDS_PROJECT.CATEGORY_WAGE_A,
                  categoryLabel: WORDS_PROJECT.CATEGORY_WAGE_A,
                  subject: '',
                  content: '',
                  amount: row.wageTotal ?? 0,
                  remarks: '',
                  isBold: true,
                  isTotalRow: true
                });

                // 2. 基本工賃行
                let effectiveWorkTime = row.workTime ?? 0;
                const effectiveBasicWage = row.basicWage ?? 0;
                let effectiveWageRate = row.wageRate ?? 0;

                if (effectiveBasicWage > 0) {
                  if (effectiveWageRate > 0 && effectiveWorkTime > 0 && effectiveWageRate * effectiveWorkTime === effectiveBasicWage) {
                    // 完全に整合している
                  } else if (effectiveWageRate > 0 && effectiveBasicWage % effectiveWageRate === 0) {
                    effectiveWorkTime = effectiveBasicWage / effectiveWageRate;
                  } else if (effectiveWorkTime > 0 && effectiveBasicWage % effectiveWorkTime === 0) {
                    effectiveWageRate = effectiveBasicWage / effectiveWorkTime;
                  } else if (effectiveWageRate > 0) {
                    effectiveWorkTime = Math.max(1, Math.round(effectiveBasicWage / effectiveWageRate));
                    if (effectiveWageRate * effectiveWorkTime !== effectiveBasicWage && effectiveWorkTime > 0) {
                      effectiveWageRate = Math.round(effectiveBasicWage / effectiveWorkTime);
                    }
                  } else if (effectiveWorkTime > 0) {
                    effectiveWageRate = Math.round(effectiveBasicWage / effectiveWorkTime);
                  }
                }

                const basicWageRemark = (effectiveWorkTime > 0 && effectiveWageRate > 0)
                  ? `工賃単価¥${effectiveWageRate.toLocaleString()}*作業時間${effectiveWorkTime}h`
                  : (effectiveWageRate > 0 ? `工賃単価¥${effectiveWageRate.toLocaleString()}` : '');

                items.push({
                  categoryGroup: WORDS_PROJECT.CATEGORY_WAGE_A,
                  categoryLabel: '',
                  subject: WORDS_PROJECT.SUBJECT_BASE_WAGE_ITEM,
                  content: '',
                  amount: effectiveBasicWage,
                  remarks: basicWageRemark,
                  isBold: false
                });

                // 3. インセンティブ合計行
                items.push({
                  categoryGroup: WORDS_PROJECT.CATEGORY_WAGE_A,
                  categoryLabel: '',
                  subject: WORDS_PROJECT.SUBJECT_INCENTIVE_ITEM,
                  content: '',
                  amount: row.incentiveTotal ?? 0,
                  remarks: '',
                  isBold: false
                });

                // 4. インセンティブ明細
                (row.taskIncentives || []).forEach(t => {
                  items.push({
                    categoryGroup: WORDS_PROJECT.CATEGORY_WAGE_A,
                    categoryLabel: '',
                    subject: '',
                    content: `案件：${t.projectName}、タスク：${t.taskName}`,
                    amount: t.amount ?? 0,
                    remarks: '',
                    isBold: false
                  });
                });

                // 5. 加算手当合計行
                items.push({
                  categoryGroup: WORDS_PROJECT.CATEGORY_WAGE_A,
                  categoryLabel: '',
                  subject: WORDS_PROJECT.SUBJECT_ALLOWANCE_ITEM,
                  content: '',
                  amount: row.allowanceTotal ?? 0,
                  remarks: '',
                  isBold: false
                });

                // 6. 加算手当明細
                (row.allowanceItems || []).forEach(item => {
                  items.push({
                    categoryGroup: WORDS_PROJECT.CATEGORY_WAGE_A,
                    categoryLabel: '',
                    subject: '',
                    content: item.name,
                    amount: item.amount ?? 0,
                    remarks: item.remarks || '',
                    isBold: false
                  });
                });

                // 7. 控除 B 親行
                items.push({
                  categoryGroup: WORDS_PROJECT.CATEGORY_DEDUCTION_B,
                  categoryLabel: WORDS_PROJECT.CATEGORY_DEDUCTION_B,
                  subject: '',
                  content: '',
                  amount: row.dedTotal ?? 0,
                  remarks: '',
                  isBold: true,
                  isTotalRow: true
                });

                // 8. サービス利用料行（最優先表示・未確定時は手動入力可・ホバーで自動算定値をチップ表示）
                const autoServiceFeeText = `自動算定値: ¥${(row.autoServiceFeeCopayment ?? 0).toLocaleString()}${row.autoServiceFeeRemarks ? `（${row.autoServiceFeeRemarks}）` : ''}`;
                items.push({
                  categoryGroup: WORDS_PROJECT.CATEGORY_DEDUCTION_B,
                  categoryLabel: '',
                  subject: WORDS_PROJECT.SUBJECT_WELFARE_USAGE_FEE,
                  content: '',
                  amount: row.serviceFeeCopayment ?? 0,
                  remarks: row.serviceFeeRemarks || (row.serviceFeeCopayment > 0 ? '上限月額管理適用' : '負担上限月額: ¥0（自己負担なし）'),
                  isBold: false,
                  isServiceFeeRow: true,
                  autoTooltipText: autoServiceFeeText,
                });

                // 9. 実費控除合計行（統括科目）
                items.push({
                  categoryGroup: WORDS_PROJECT.CATEGORY_DEDUCTION_B,
                  categoryLabel: '',
                  subject: WORDS_PROJECT.SUBJECT_WELFARE_EXPENSE_DEDUCTION,
                  content: '',
                  amount: row.actualExpenseTotal ?? 0,
                  remarks: '',
                  isBold: false
                });

                // 10. 実費控除明細（昼食代、飲料設備代等）
                (row.deductionItems || []).forEach(item => {
                  let remarks = item.remarks || '';
                  if (item.amount > 0) {
                    if (item.name.includes('昼食')) {
                      let unit = 200;
                      let count = Math.max(1, Math.round(item.amount / unit));
                      if (unit * count !== item.amount) {
                        if (item.amount % count === 0) {
                          unit = item.amount / count;
                        } else if (item.amount % unit === 0) {
                          count = item.amount / unit;
                        }
                      }
                      remarks = `単価¥${unit.toLocaleString()}*利用回数${count}回`;
                    } else if (item.name.includes('飲料')) {
                      let unit = 30;
                      let days = Math.max(1, Math.round(item.amount / unit));
                      if (unit * days !== item.amount) {
                        if (item.amount % days === 0) {
                          unit = item.amount / days;
                        } else if (item.amount % unit === 0) {
                          days = item.amount / unit;
                        }
                      }
                      remarks = `単価¥${unit.toLocaleString()}*利用日数${days}日`;
                    }
                  }
                  items.push({
                    categoryGroup: WORDS_PROJECT.CATEGORY_DEDUCTION_B,
                    categoryLabel: '',
                    subject: '',
                    content: item.name,
                    amount: item.amount ?? 0,
                    remarks: remarks || '',
                    isBold: false
                  });
                });

                // 9. 差額 A-B 行（支給額）
                items.push({
                  categoryGroup: WORDS_PROJECT.CATEGORY_DIFFERENCE_AB,
                  categoryLabel: WORDS_PROJECT.CATEGORY_DIFFERENCE_AB,
                  subject: WORDS_PROJECT.PAYMENT_AMOUNT,
                  content: '',
                  amount: row.payment ?? 0,
                  remarks: '',
                  isBold: true,
                  isHighlight: true,
                  isTotalRow: true
                });

                const totalRows = items.length;

                return (
                  <React.Fragment key={row.id}>
                    {items.map((item, idx) => {
                      const isFirstRow = idx === 0;
                      const isLastRow = idx === totalRows - 1;
                      const nextItem = idx < totalRows - 1 ? items[idx + 1] : null;

                      const isLastInCategory = !nextItem || nextItem.categoryGroup !== item.categoryGroup;

                      const rowBorderBottom = isLastRow ? undefined : 'none';
                      const rowBg = item.isTotalRow ? 'var(--color-bg-subtle)' : undefined;

                      return (
                        <tr
                          key={`${row.id}-item-${idx}`}
                          style={{ backgroundColor: rowBg }}
                        >
                          <td style={{ backgroundColor: 'var(--color-bg-main)', borderBottom: rowBorderBottom }}>
                            {isFirstRow ? row.code : ''}
                          </td>
                          <td style={{ backgroundColor: 'var(--color-bg-main)', borderBottom: rowBorderBottom }}>
                            {isFirstRow ? row.name : ''}
                          </td>
                          <td
                            style={{
                              fontWeight: item.isTotalRow ? 'var(--weight-heading)' : 'normal',
                              borderBottom: isLastInCategory ? undefined : 'none'
                            }}
                          >
                            {item.categoryLabel || ''}
                          </td>
                          <td
                            style={{
                              fontWeight: (item.isBold && item.subject) ? 'var(--weight-heading)' : 'normal',
                            }}
                          >
                            {item.subject || ''}
                          </td>
                          <td>
                            {item.content || ''}
                          </td>
                          {item.isServiceFeeRow ? (
                            <Tooltip
                              as="td"
                              text={item.autoTooltipText || ''}
                              className={!isWageSummaryConfirmed ? 'bg-input-highlight' : undefined}
                              style={{
                                textAlign: 'right',
                                fontWeight: item.isBold ? 'var(--weight-heading)' : 'normal',
                                color: item.isHighlight ? 'var(--color-primary)' : undefined
                              }}
                            >
                              {!isWageSummaryConfirmed ? (
                                <ServiceFeeAmountInput
                                  value={item.amount ?? 0}
                                  onChange={(val) => updateManualServiceFee(row.id, val)}
                                />
                              ) : (
                                <CurrencyDisplay value={item.amount ?? 0} />
                              )}
                            </Tooltip>
                          ) : (
                            <td
                              style={{
                                textAlign: 'right',
                                fontWeight: item.isBold ? 'var(--weight-heading)' : 'normal',
                                color: item.isHighlight ? 'var(--color-primary)' : undefined
                              }}
                            >
                              <CurrencyDisplay value={item.amount ?? 0} />
                            </td>
                          )}
                          <td>
                            {item.remarks || ''}
                          </td>
                        </tr>
                      );
                    })}
                  </React.Fragment>
                );
              })
            )}
          </tbody>

        </table>
      </div>

      <div className="action-bar">
        <div className="filter-controls">
          <div className="flex-row">
            <Button 
              className="btn-circle"
              onClick={() => {
                const [y, m] = currentMonth.split('-');
                const date = new Date(parseInt(y), parseInt(m) - 1, 1);
                date.setMonth(date.getMonth() - 1);
                const newY = date.getFullYear();
                const newM = (date.getMonth() + 1).toString().padStart(2, '0');
                setCurrentMonth(`${newY}-${newM}`);
              }}
              title="前月度へ"
            >
              ＜
            </Button>
            <Select
              value={currentMonth}
              onChange={(e) => setCurrentMonth(e.target.value)}
              options={monthOptions}
              className="date-filter-pill"
              style={{ minWidth: '320px', height: '36px', fontWeight: 'var(--weight-heading)' }}
            />
            <Button 
              className="btn-circle"
              onClick={() => {
                const [y, m] = currentMonth.split('-');
                const date = new Date(parseInt(y), parseInt(m) - 1, 1);
                date.setMonth(date.getMonth() + 1);
                const newY = date.getFullYear();
                const newM = (date.getMonth() + 1).toString().padStart(2, '0');
                setCurrentMonth(`${newY}-${newM}`);
              }}
              title="翌月度へ"
            >
              ＞
            </Button>
            <Button 
              variant="secondary"
              className="btn-compact"
              onClick={() => setCurrentMonth(getCurrentJSTMonth())}
              disabled={currentMonth === getCurrentJSTMonth()}
            >
              {BUTTON_LABELS.THIS_MONTH}
            </Button>
            {isWageSummaryConfirmed ? (
              <span className="status-badge-confirmed">
                {BADGE_LABELS.CONFIRMED}
              </span>
            ) : (
              <span className="status-badge-unconfirmed">
                {BADGE_LABELS.UNCONFIRMED}
              </span>
            )}
          </div>
        </div>
        <div className="action-buttons">
          {!isWageSummaryConfirmed ? (
            <Button
              variant="primary"
              onClick={handleConfirm}
              disabled={!canConfirmWageSummary}
              title={!canConfirmWageSummary ? '作業記録および月次インセンティブ分配が確定済になった後のみ確定できます' : undefined}
            >
              {BUTTON_LABELS.CONFIRM}
            </Button>
          ) : (
            <Button variant="secondary" onClick={handleUnconfirm}>
              {BUTTON_LABELS.UNCONFIRM}
            </Button>
          )}
        </div>
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
        />
      </div>
    </>
  );
}
