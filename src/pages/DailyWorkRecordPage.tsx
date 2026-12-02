import { DataPage, Input, Select, DateInput, MultiSelectDropdown, type Column } from '../components';
import { useEffect, useMemo, useCallback, useState } from 'react';
import { supabase } from '../lib';
import { TABLE_COLUMNS, PAGE_NAMES, MESSAGES, PLACEHOLDERS, WORDS_WELFARE_SERVICE, BADGE_LABELS } from '../constants';
import { useAlert } from '../contexts';
import { useDailyWorkRecords, type DailyFlatRecord, computeActualWorkHours } from '../hooks';

export interface DailyWorkRecordPageProps {
  currentDate?: string;
  onDateChange?: (date: string) => void;
  isConfirmed?: boolean;
  onConfirm?: () => Promise<void> | void;
  onUnconfirm?: () => Promise<void> | void;
}

// 日報（利用者タブ）で都度入力する利用者個別加算（就労継続支援B型・令和6年度）
// 欠席時対応・食事提供・送迎・体験利用は専用列で管理するため対象外
const B_TYPE_SERVICE_TYPE_ID = '11111111-0000-0000-0000-000000000001';
export const DAILY_MEMBER_ADDITION_CODES = [
  '521201', // 初期加算
  '521211', // 訪問支援特別加算(所要時間1時間未満)
  '521212', // 訪問支援特別加算(所要時間1時間以上)
  '521241', // 在宅時生活支援サービス加算
  '521251', // 社会生活支援特別加算
  '521261', '521262', '521263', '521264', '521265', '521266', '521267', '521268', '521269', // 医療連携体制加算(I)〜(VII)
  '521271', // 喀痰吸引等実施加算
  '521281', // 就労移行連携加算
  '521291', // 地域協働加算
];

export function DailyWorkRecordPage(props: DailyWorkRecordPageProps = {}) {
  const [additionOptions, setAdditionOptions] = useState<{ value: string; label: string }[]>([]);
  useEffect(() => {
    supabase
      .from('reward_items')
      .select('code, name')
      .eq('service_type_id', B_TYPE_SERVICE_TYPE_ID)
      .in('code', DAILY_MEMBER_ADDITION_CODES)
      .then(({ data }) => {
        const rows = (data || []) as { code: string; name: string }[];
        setAdditionOptions(
          DAILY_MEMBER_ADDITION_CODES
            .map(code => rows.find(r => (r.code || '').trim() === code))
            .filter((r): r is { code: string; name: string } => Boolean(r))
            .map(r => ({ value: r.code.trim(), label: r.name }))
        );
      });
  }, []);

  const { 
    dbMembers, 
    dbProjects, 
    dbPartners,
    loading, 
    currentDate: hookCurrentDate, 
    setCurrentDate: setHookCurrentDate, 
    displayData, 
    confirmedDates,
    confirmDate,
    unconfirmDate,
    fetchConfirmations,
    fetchMasters, 
    fetchRecords, 
    batchSaveDailyWorkRecords 
  } = useDailyWorkRecords(props.currentDate, props.isConfirmed);
  const { showAlert } = useAlert();

  const currentDate = props.currentDate || hookCurrentDate;
  const handleDateChange = useCallback((date: string) => {
    if (props.onDateChange) {
      props.onDateChange(date);
    } else {
      setHookCurrentDate(date);
    }
  }, [props, setHookCurrentDate]);

  useEffect(() => {
    fetchMasters().catch(() => {
      showAlert('データ取得に失敗しました', 'error');
    });
    fetchConfirmations();
  }, [fetchMasters, fetchConfirmations, showAlert]);

  useEffect(() => {
    fetchRecords(currentDate).catch(() => {
      showAlert('利用記録の取得に失敗しました', 'error');
    });
  }, [currentDate, fetchRecords, showAlert]);

  const isConfirmed = useMemo(() => {
    if (props.isConfirmed !== undefined) return props.isConfirmed;
    return confirmedDates.includes(currentDate);
  }, [props.isConfirmed, confirmedDates, currentDate]);

  const handleConfirm = useCallback(async () => {
    if (props.onConfirm) {
      await props.onConfirm();
      return;
    }
    if (displayData.length === 0) {
      showAlert('利用者が登録されていない日付は確定対象外です。', 'error');
      return;
    }
    await confirmDate(currentDate);
    showAlert(`${currentDate}の日報を確定しました。`, 'success');
  }, [props, displayData.length, confirmDate, currentDate, showAlert]);

  const handleUnconfirm = useCallback(async () => {
    if (props.onUnconfirm) {
      await props.onUnconfirm();
      return;
    }
    await unconfirmDate(currentDate);
    showAlert(`${currentDate}の確定を解除しました。`, 'success');
  }, [props, unconfirmDate, currentDate, showAlert]);

  const canEditRow = useCallback(() => !isConfirmed, [isConfirmed]);
  const canDeleteRow = useCallback(() => !isConfirmed, [isConfirmed]);

  const columns: Column<any>[] = [
    { 
      key: 'userCode', 
      header: TABLE_COLUMNS.MEMBER_CODE, 
      sortKey: 'userCode',
      sortable: true,
      editable: false, 
      render: (item: any) => item.isFirstInUser ? (item.userCode || item.userId?.slice(0, 8) || '-') : '',
      style: (item: any) => ({
        borderBottom: item.isLastInUser ? undefined : 'none',
        width: '100px',
        textAlign: 'center'
      })
    },
    { 
      key: 'userId', 
      header: TABLE_COLUMNS.NAME, 
      sortKey: 'userYomigana',
      editable: false, 
      inputType: 'select',
      options: [{ label: PLACEHOLDERS.SELECT, value: '' }, ...dbMembers.map(u => ({ label: u.name, value: u.id }))],
      render: (item: any) => item.isFirstInUser ? (dbMembers.find(u => u.id === item.userId)?.name || '') : '',
      style: (item: any) => ({
        borderBottom: item.isLastInUser ? undefined : 'none'
      })
    },
    {
      key: 'status',
      header: TABLE_COLUMNS.ATTENDANCE_STATUS,
      sortable: false,
      editable: () => !isConfirmed,
      inputType: 'select',
      render: (item: any, draftData: any[], updateData: (newData: any[]) => void) => {
        if (!item.isFirstInUser) return null;
        return (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', width: '100%' }}>
            <Select
              disabled={isConfirmed}
              value={item.status === WORDS_WELFARE_SERVICE.ATTENDANCE_ABSENT_VALUE ? WORDS_WELFARE_SERVICE.ATTENDANCE_ABSENT_VALUE : WORDS_WELFARE_SERVICE.ATTENDANCE_PRESENT_VALUE}
              onChange={(e) => {
                const nextVal = e.target.value;
                const newDrafts = draftData.map(d => {
                  if (d.userId !== item.userId) return d;
                  if (nextVal === WORDS_WELFARE_SERVICE.ATTENDANCE_PRESENT_VALUE && !d.startTime && !d.endTime) {
                    return {
                      ...d,
                      status: nextVal,
                      startTime: '09:30',
                      endTime: '15:30',
                      breakMinutes: 60,
                      serviceHours: 5.0,
                    };
                  } else if (nextVal === WORDS_WELFARE_SERVICE.ATTENDANCE_ABSENT_VALUE) {
                    return {
                      ...d,
                      status: nextVal,
                      startTime: '',
                      endTime: '',
                      breakMinutes: 0,
                      serviceHours: 0,
                    };
                  }
                  return { ...d, status: nextVal };
                });
                updateData(newDrafts);
              }}
              options={[
                { label: WORDS_WELFARE_SERVICE.ATTENDANCE_PRESENT, value: WORDS_WELFARE_SERVICE.ATTENDANCE_PRESENT_VALUE },
                { label: WORDS_WELFARE_SERVICE.ATTENDANCE_ABSENT, value: WORDS_WELFARE_SERVICE.ATTENDANCE_ABSENT_VALUE }
              ]}
              style={{ width: '85px' }}
            />
          </div>
        );
      },
      style: (item: any) => ({
        borderBottom: item.isLastInUser ? undefined : 'none',
        textAlign: 'center',
        width: '95px'
      })
    },
    {
      key: 'startTime',
      header: TABLE_COLUMNS.START_TIME,
      sortable: false,
      editable: () => !isConfirmed,
      inputType: 'text',
      render: (item: any, draftData: any[], updateData: (newData: any[]) => void) => {
        if (!item.isFirstInUser) return null;
        return (
          <div className="flex-center">
            <Input
              type="time"
              value={item.startTime || ''}
              disabled={isConfirmed}
              onChange={(e) => {
                const val = e.target.value;
                const actual = computeActualWorkHours(val, item.endTime, item.breakMinutes);
                const next = draftData.map(d =>
                  d.userId === item.userId ? { ...d, startTime: val, serviceHours: actual } : d
                );
                updateData(next);
              }}
              style={{ width: '105px', textAlign: 'center' }}
            />
          </div>
        );
      },
      style: (item: any) => ({
        borderBottom: item.isLastInUser ? undefined : 'none',
        textAlign: 'center',
        width: '115px'
      })
    },
    {
      key: 'endTime',
      header: TABLE_COLUMNS.END_TIME,
      sortable: false,
      editable: () => !isConfirmed,
      inputType: 'text',
      render: (item: any, draftData: any[], updateData: (newData: any[]) => void) => {
        if (!item.isFirstInUser) return null;
        return (
          <div className="flex-center">
            <Input
              type="time"
              value={item.endTime || ''}
              disabled={isConfirmed}
              onChange={(e) => {
                const val = e.target.value;
                const actual = computeActualWorkHours(item.startTime, val, item.breakMinutes);
                const next = draftData.map(d =>
                  d.userId === item.userId ? { ...d, endTime: val, serviceHours: actual } : d
                );
                updateData(next);
              }}
              style={{ width: '105px', textAlign: 'center' }}
            />
          </div>
        );
      },
      style: (item: any) => ({
        borderBottom: item.isLastInUser ? undefined : 'none',
        textAlign: 'center',
        width: '115px'
      })
    },
    {
      key: 'breakMinutes',
      header: TABLE_COLUMNS.BREAK_MINUTES,
      sortable: false,
      editable: () => !isConfirmed,
      inputType: 'number',
      render: (item: any, draftData: any[], updateData: (newData: any[]) => void) => {
        if (!item.isFirstInUser) return null;
        return (
          <div className="flex-center">
            <Input
              type="number"
              min={0}
              step={15}
              disabled={isConfirmed}
              value={item.breakMinutes !== undefined && item.breakMinutes !== null ? item.breakMinutes : 60}
              onChange={(e) => {
                const val = Number(e.target.value) || 0;
                const actual = computeActualWorkHours(item.startTime, item.endTime, val);
                const next = draftData.map(d =>
                  d.userId === item.userId ? { ...d, breakMinutes: val, serviceHours: actual } : d
                );
                updateData(next);
              }}
              style={{ width: '80px', textAlign: 'center' }}
            />
          </div>
        );
      },
      style: (item: any) => ({
        borderBottom: item.isLastInUser ? undefined : 'none',
        textAlign: 'center',
        width: '90px'
      })
    },
    {
      key: 'serviceHours',
      header: TABLE_COLUMNS.SERVICE_HOURS,
      sortable: true,
      editable: false,
      render: (item: any) => {
        if (!item.isFirstInUser) return null;
        if (!item.serviceHours || Number(item.serviceHours) <= 0) return '-';
        return Number(item.serviceHours).toFixed(1);
      },
      style: (item: any) => ({
        borderBottom: item.isLastInUser ? undefined : 'none',
        textAlign: 'center',
        width: '100px'
      })
    },
    {
      key: 'contactDate',
      header: TABLE_COLUMNS.CONTACT_DATE,
      sortable: false,
      editable: () => !isConfirmed,
      inputType: 'date',
      render: (item: any, draftData: any[], updateData: (newData: any[]) => void) => {
        if (!item.isFirstInUser) return null;
        return (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', width: '100%' }}>
            <DateInput
              disabled={isConfirmed}
              value={item.contactDate || ''}
              onChange={(newVal) => {
                // 公定規則：利用予定日の前々日・前日・当日（0〜2日前）の欠席連絡時に欠席時対応フラグを自動補助判定
                let autoAbsentee: boolean | undefined;
                if (item.attendanceStatus === 'absent' && newVal && currentDate) {
                  const targetMs = new Date(`${currentDate}T00:00:00Z`).getTime();
                  const contactMs = new Date(`${newVal}T00:00:00Z`).getTime();
                  const diffDays = Math.round((targetMs - contactMs) / (1000 * 60 * 60 * 24));
                  autoAbsentee = diffDays >= 0 && diffDays <= 2;
                } else if (!newVal) {
                  autoAbsentee = false;
                }
                const newDrafts = draftData.map(d =>
                  d.userId === item.userId
                    ? {
                        ...d,
                        contactDate: newVal,
                        ...(autoAbsentee !== undefined ? { isAbsenteeSupported: autoAbsentee } : {}),
                      }
                    : d
                );
                updateData(newDrafts);
              }}
              style={{ width: '125px' }}
            />
          </div>
        );
      },
      style: (item: any) => ({
        borderBottom: item.isLastInUser ? undefined : 'none',
        textAlign: 'center',
        width: '135px'
      })
    },
    {
      key: 'isAbsenteeSupported',
      header: TABLE_COLUMNS.IS_ABSENTEE_SUPPORTED,
      sortable: false,
      editable: () => !isConfirmed,
      inputType: 'checkbox',
      render: (item: any, draftData: any[], updateData: (newData: any[]) => void) => {
        if (!item.isFirstInUser) return null;
        const checked = Boolean(item.isAbsenteeSupported);
        return (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', width: '100%' }}>
            <Input
              type="checkbox"
              disabled={isConfirmed}
              checked={checked}
              onChange={(e) => {
                const nextVal = e.target.checked;
                const newDrafts = draftData.map(d => d.userId === item.userId ? { ...d, isAbsenteeSupported: nextVal } : d);
                updateData(newDrafts);
              }}
              style={{ cursor: isConfirmed ? 'not-allowed' : 'pointer' }}
            />
          </div>
        );
      },
      style: (item: any) => ({
        borderBottom: item.isLastInUser ? undefined : 'none',
        textAlign: 'center',
        width: '85px'
      })
    },
    {
      key: 'hasMeal',
      header: TABLE_COLUMNS.MEAL,
      sortable: false,
      editable: () => !isConfirmed,
      inputType: 'checkbox',
      render: (item: any, draftData: any[], updateData: (newData: any[]) => void) => {
        if (!item.isFirstInUser) return null;
        const checked = Boolean(item.hasMeal);
        return (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', width: '100%' }}>
            <Input
              type="checkbox"
              disabled={isConfirmed}
              checked={checked}
              onChange={(e) => {
                const nextVal = e.target.checked;
                const newDrafts = draftData.map(d => d.userId === item.userId ? { ...d, hasMeal: nextVal } : d);
                updateData(newDrafts);
              }}
              style={{ cursor: isConfirmed ? 'not-allowed' : 'pointer' }}
            />
          </div>
        );
      },
      style: (item: any) => ({
        borderBottom: item.isLastInUser ? undefined : 'none',
        textAlign: 'center',
        width: '65px'
      })
    },
    {
      key: 'hasPickup',
      header: TABLE_COLUMNS.PICKUP_OUTBOUND,
      sortable: false,
      editable: () => !isConfirmed,
      inputType: 'checkbox',
      render: (item: any, draftData: any[], updateData: (newData: any[]) => void) => {
        if (!item.isFirstInUser) return null;
        const checked = Boolean(item.hasPickup);
        return (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', width: '100%' }}>
            <Input
              type="checkbox"
              disabled={isConfirmed}
              checked={checked}
              onChange={(e) => {
                const nextVal = e.target.checked;
                const newDrafts = draftData.map(d => d.userId === item.userId ? { ...d, hasPickup: nextVal } : d);
                updateData(newDrafts);
              }}
              style={{ cursor: isConfirmed ? 'not-allowed' : 'pointer' }}
            />
          </div>
        );
      },
      style: (item: any) => ({
        borderBottom: item.isLastInUser ? undefined : 'none',
        textAlign: 'center',
        width: '75px'
      })
    },
    {
      key: 'hasDropoff',
      header: TABLE_COLUMNS.DROPOFF_INBOUND,
      sortable: false,
      editable: () => !isConfirmed,
      inputType: 'checkbox',
      render: (item: any, draftData: any[], updateData: (newData: any[]) => void) => {
        if (!item.isFirstInUser) return null;
        const checked = Boolean(item.hasDropoff);
        return (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', width: '100%' }}>
            <Input
              type="checkbox"
              disabled={isConfirmed}
              checked={checked}
              onChange={(e) => {
                const nextVal = e.target.checked;
                const newDrafts = draftData.map(d => d.userId === item.userId ? { ...d, hasDropoff: nextVal } : d);
                updateData(newDrafts);
              }}
              style={{ cursor: isConfirmed ? 'not-allowed' : 'pointer' }}
            />
          </div>
        );
      },
      style: (item: any) => ({
        borderBottom: item.isLastInUser ? undefined : 'none',
        textAlign: 'center',
        width: '75px'
      })
    },
    {
      key: 'isTransportSameSite',
      header: '送迎同一敷地内等',
      sortable: false,
      editable: () => !isConfirmed,
      inputType: 'checkbox',
      render: (item: any, draftData: any[], updateData: (newData: any[]) => void) => {
        if (!item.isFirstInUser) return null;
        const checked = Boolean(item.isTransportSameSite);
        const disabled = isConfirmed || !(item.hasPickup || item.hasDropoff);
        return (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', width: '100%' }}>
            <Input
              type="checkbox"
              disabled={disabled}
              checked={checked}
              onChange={(e) => {
                const nextVal = e.target.checked;
                const newDrafts = draftData.map(d => d.userId === item.userId ? { ...d, isTransportSameSite: nextVal } : d);
                updateData(newDrafts);
              }}
              style={{ cursor: disabled ? 'not-allowed' : 'pointer' }}
            />
          </div>
        );
      },
      style: (item: any) => ({
        borderBottom: item.isLastInUser ? undefined : 'none',
        textAlign: 'center',
        width: '85px'
      })
    },
    {
      key: 'isVisitSupported',
      header: TABLE_COLUMNS.ACTIVITY_ATTENDANCE,
      sortable: false,
      editable: () => !isConfirmed,
      inputType: 'checkbox',
      render: (item: any, draftData: any[], updateData: (newData: any[]) => void) => {
        if (!item.isFirstInUser) return null;
        const checked = Boolean(item.isVisitSupported);
        return (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', width: '100%' }}>
            <Input
              type="checkbox"
              disabled={isConfirmed}
              checked={checked}
              onChange={(e) => {
                const nextVal = e.target.checked;
                const newDrafts = draftData.map(d => d.userId === item.userId ? { ...d, isVisitSupported: nextVal } : d);
                updateData(newDrafts);
              }}
              style={{ cursor: isConfirmed ? 'not-allowed' : 'pointer' }}
            />
          </div>
        );
      },
      style: (item: any) => ({
        borderBottom: item.isLastInUser ? undefined : 'none',
        textAlign: 'center',
        width: '75px'
      })
    },
    {
      key: 'isTrialUse',
      header: TABLE_COLUMNS.TRIAL_ATTENDANCE,
      sortable: false,
      editable: () => !isConfirmed,
      inputType: 'checkbox',
      render: (item: any, draftData: any[], updateData: (newData: any[]) => void) => {
        if (!item.isFirstInUser) return null;
        const checked = Boolean(item.isTrialUse);
        return (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', width: '100%' }}>
            <Input
              type="checkbox"
              disabled={isConfirmed}
              checked={checked}
              onChange={(e) => {
                const nextVal = e.target.checked;
                const newDrafts = draftData.map(d => d.userId === item.userId ? { ...d, isTrialUse: nextVal } : d);
                updateData(newDrafts);
              }}
              style={{ cursor: isConfirmed ? 'not-allowed' : 'pointer' }}
            />
          </div>
        );
      },
      style: (item: any) => ({
        borderBottom: item.isLastInUser ? undefined : 'none',
        textAlign: 'center',
        width: '75px'
      })
    },
    {
      key: 'isOffsiteWork',
      header: TABLE_COLUMNS.OFFSITE_WORK,
      sortable: false,
      editable: () => !isConfirmed,
      inputType: 'checkbox',
      render: (item: any, draftData: any[], updateData: (newData: any[]) => void) => {
        if (!item.isFirstInUser) return null;
        const checked = Boolean(item.isOffsiteWork);
        return (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', width: '100%' }}>
            <Input
              type="checkbox"
              disabled={isConfirmed}
              checked={checked}
              onChange={(e) => {
                const nextVal = e.target.checked;
                const newDrafts = draftData.map(d => d.userId === item.userId ? { ...d, isOffsiteWork: nextVal } : d);
                updateData(newDrafts);
              }}
              style={{ cursor: isConfirmed ? 'not-allowed' : 'pointer' }}
            />
          </div>
        );
      },
      style: (item: any) => ({
        borderBottom: item.isLastInUser ? undefined : 'none',
        textAlign: 'center',
        width: '85px'
      })
    },
    {
      key: 'memberAdditionCodes',
      header: '個別加算',
      sortable: false,
      editable: () => !isConfirmed,
      render: (item: any, draftData: any[], updateData: (newData: any[]) => void) => {
        if (!item.isFirstInUser) return null;
        return (
          <div style={{ minWidth: '180px' }}>
            <MultiSelectDropdown
              options={additionOptions}
              value={Array.isArray(item.memberAdditionCodes) ? item.memberAdditionCodes : []}
              disabled={isConfirmed}
              placeholder="なし"
              onChange={(next) => {
                const newDrafts = draftData.map(d => d.userId === item.userId ? { ...d, memberAdditionCodes: next } : d);
                updateData(newDrafts);
              }}
            />
          </div>
        );
      },
      style: (item: any) => ({
        borderBottom: item.isLastInUser ? undefined : 'none',
        width: '200px'
      })
    },
    {
      key: 'remarks',
      header: TABLE_COLUMNS.SPECIAL_ACTIONS,
      sortable: false,
      editable: () => !isConfirmed,
      inputType: 'text',
      render: (item: any, draftData: any[], updateData: (newData: any[]) => void) => {
        if (!item.isFirstInUser) return null;
        return (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', width: '100%' }}>
            <Input
              type="text"
              disabled={isConfirmed}
              value={item.remarks || ''}
              placeholder="備考・欠席理由/対応内容"
              onChange={(e) => {
                const nextVal = e.target.value;
                const newDrafts = draftData.map(d => d.userId === item.userId ? { ...d, remarks: nextVal } : d);
                updateData(newDrafts);
              }}
              style={{ width: '140px' }}
            />
          </div>
        );
      },
      style: (item: any) => ({
        borderBottom: item.isLastInUser ? undefined : 'none',
        textAlign: 'center',
        width: '150px'
      })
    },
    { 
      key: 'projectId', 
      header: TABLE_COLUMNS.PROJECT_NAME, 
      sortKey: 'projectCode',
      sortable: false,
      editable: false, 
      inputType: 'select',
      options: [{ label: '選択してください', value: '' }, ...dbProjects.map(p => ({ label: p.name, value: p.id }))],
      render: (item: any) => {
        if (item.isEmptyRow) return '-';
        if (!item.isFirstInProject) return '';
        const project = dbProjects.find(p => p.id === item.projectId);
        if (!project) return '';
        return project.name;
      },
      style: (item: any) => ({
        borderBottom: item.isLastInProject ? undefined : 'none'
      })
    },
    { 
      key: 'taskId',  
      header: TABLE_COLUMNS.TASK, 
      sortable: false,
      editable: false, 
      inputType: 'select',
      options: (item: any) => {
        const project = dbProjects.find(p => p.id === item.projectId);
        const taskOptions = project ? project.tasks.map(t => ({ label: t.task, value: t.id })) : [];
        return [{ label: '選択してください', value: '' }, ...taskOptions];
      },
      render: (item: any) => {
        if (item.isEmptyRow) return '-';
        const project = dbProjects.find(p => p.id === item.projectId);
        const task = project?.tasks.find(t => t.id === item.taskId);
        return task?.task || '';
      }
    },
    { 
      key: 'workTime', 
      header: TABLE_COLUMNS.WORK_TIME, 
      sortable: false,
      editable: (item: any) => !isConfirmed && !item.isEmptyRow,
      inputType: 'number',
      render: (item: any, draftData: any[], updateData: (newData: any[]) => void) => {
        if (item.isEmptyRow) return '-';
        return (
          <div className="flex-center">
            <Input
              type="number"
              min={0}
              step={0.5}
              disabled={isConfirmed}
              value={item.workTime !== undefined && item.workTime !== null ? item.workTime : 0}
              onChange={(e) => {
                const val = Number(e.target.value) || 0;
                const next = draftData.map(d => d.id === item.id ? { ...d, workTime: val } : d);
                updateData(next);
              }}
              style={{ width: '80px', textAlign: 'center' }}
            />
          </div>
        );
      },
      style: { width: '110px' }
    },
    {
      key: 'workLocationId',
      header: TABLE_COLUMNS.WORK_LOCATION,
      sortable: false,
      editable: (item: any) => !isConfirmed && !item.isEmptyRow,
      inputType: 'select',
      options: [{ label: PLACEHOLDERS.SELECT, value: '' }, ...dbPartners.map(p => ({ label: p.is_deleted ? `${p.name} (削除済)` : p.name, value: p.id }))],
      render: (item: any, draftData: any[], updateData: (newData: any[]) => void) => {
        if (item.isEmptyRow) return '-';
        return (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', width: '100%' }}>
            <Select
              disabled={isConfirmed}
              value={item.workLocationId || ''}
              onChange={(e) => {
                const nextVal = e.target.value;
                const newDrafts = draftData.map(d => d.id === item.id ? { ...d, workLocationId: nextVal } : d);
                updateData(newDrafts);
              }}
              options={[
                { label: '選択してください', value: '' },
                ...dbPartners.map(p => ({ label: p.is_deleted ? `${p.name} (削除済)` : p.name, value: p.id }))
              ]}
              style={{ width: '100%', minWidth: '140px' }}
            />
          </div>
        );
      },
      style: { minWidth: '150px' }
    },
  ];

  const handleBatchSave = async (drafts: DailyFlatRecord[], deletedIds: string[]) => {
    try {
      await batchSaveDailyWorkRecords(drafts, deletedIds);
      showAlert(MESSAGES.SAVE_SUCCESS, 'success');
    } catch (err) {
      showAlert(err instanceof Error ? err.message : MESSAGES.SAVE_ERROR, 'error');
      throw err;
    }
  };

  const statusBadge = useMemo(() => {
    if (displayData.length === 0) {
      return (
        <span className="status-badge-neutral">
          {BADGE_LABELS.EXEMPT}
        </span>
      );
    }
    if (isConfirmed) {
      return (
        <span className="status-badge-confirmed">
          {BADGE_LABELS.CONFIRMED}
        </span>
      );
    }
    return (
      <span className="status-badge-unconfirmed">
        {BADGE_LABELS.UNCONFIRMED}
      </span>
    );
  }, [displayData.length, isConfirmed]);

  if (loading) return <div>Loading...</div>;

  return (
    <DataPage 
      title={PAGE_NAMES.DAILY_WORK_RECORD}
      data={displayData}
      columns={columns}
      initialSort={{ key: 'userCode', direction: 'asc' }}
      emptyMessage={MESSAGES.EMPTY_DAILY_WORK_RECORD}
      onBatchSave={handleBatchSave}
      showSingleDateFilter={true}
      singleDate={currentDate}
      onSingleDateChange={handleDateChange}
      hideDeleteColumn={true}
      highlightInputColumns={true}
      hideHeader={true}
      canEditRow={canEditRow}
      canDeleteRow={canDeleteRow}
      showRestrictionColumn={true}
      restrictionTooltipText={MESSAGES.CONFIRMED_CANNOT_EDIT}
      isConfirmed={isConfirmed}
      onConfirm={handleConfirm}
      onUnconfirm={handleUnconfirm}
      confirmDisabled={displayData.length === 0}
      statusBadge={statusBadge}
    />
  );
}
