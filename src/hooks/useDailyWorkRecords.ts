import { useState, useCallback, useMemo, useEffect } from 'react';
import { supabase } from '../lib';
import { useOffice } from '../contexts';
import type { MemberItem, ProjectItem, ClientItem, MemberBasicScheduleTableItem, MemberExceptionScheduleTableItem } from '../types';
import { getCurrentJSTDateOnly } from '../utils';
import { computeActualWorkHours } from './useStaffAttendanceRecords';

export type DailyRecord = {
  id: string;
  office_id?: string | null;
  target_period: string;
  member_id: string;
  task_id: string;
  work_time: number;
  work_location_id?: string | null;
};

export type DailyAttendanceRecord = {
  id?: string;
  office_id?: string | null;
  target_period: string;
  member_id: string;
  status: string;
  start_time?: string | null;
  end_time?: string | null;
  break_minutes?: number;
  service_hours?: number | null;
  contact_date?: string | null;
  is_absentee_supported: boolean;
  has_meal: boolean;
  has_pickup: boolean;
  has_dropoff: boolean;
  is_visit_supported?: boolean;
  is_trial_use?: boolean;
  is_offsite_work?: boolean;
  is_transport_same_site?: boolean;
  member_addition_codes?: string[] | null;
  remarks?: string | null;
};

export type DailyFlatRecord = {
  id: string;
  userId: string;
  userCode: string;
  userName: string;
  userYomigana: string;
  status: string;
  startTime: string;
  endTime: string;
  breakMinutes: number;
  serviceHours: number;
  contactDate: string;
  isAbsenteeSupported: boolean;
  hasMeal: boolean;
  hasPickup: boolean;
  hasDropoff: boolean;
  isVisitSupported: boolean;
  isTrialUse: boolean;
  isOffsiteWork: boolean;
  isTransportSameSite: boolean;
  memberAdditionCodes: string[];
  remarks: string;
  date: string;
  projectId: string;
  projectYomigana: string;
  projectType: string;
  taskId: string;
  workLocationId?: string;
  workTime: number;
  isSaved: boolean;
  isEmptyRow?: boolean;
  isFirstInUser?: boolean;
  isFirstInProject?: boolean;
  isLastInUser?: boolean;
  isLastInProject?: boolean;
};

export function useDailyWorkRecords(externalDate?: string, externalIsConfirmed?: boolean) {
  const { selectedOfficeId } = useOffice();
  const [dbMembers, setDbMembers] = useState<MemberItem[]>([]);
  const [dbProjects, setDbProjects] = useState<ProjectItem[]>([]);
  const [dbPartners, setDbPartners] = useState<ClientItem[]>([]);
  const [records, setRecords] = useState<DailyRecord[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<DailyAttendanceRecord[]>([]);
  const [memberExceptionSchedules, setMemberExceptionSchedules] = useState<MemberExceptionScheduleTableItem[]>([]);
  const [memberBasicSchedules, setMemberBasicSchedules] = useState<MemberBasicScheduleTableItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [internalDate, setInternalDate] = useState(() => getCurrentJSTDateOnly());
  const currentDate = externalDate || internalDate;
  const setCurrentDate = setInternalDate;

  const fetchMasters = useCallback(async (officeId?: string) => {
    const targetOfficeId = officeId !== undefined ? officeId : selectedOfficeId;
    try {
      setLoading(true);
      const [membersRes, projectsRes, partnersRes] = await Promise.all([
        supabase.from('members').select('*').order('yomigana', { ascending: true }),
        supabase.from('projects').select(`
          id, code, name, project_type, is_deleted, client_id,
          project_tasks (
            id, name, is_deleted,
            project_task_assignees ( member_id )
          )
        `).order('code', { ascending: true }),
        supabase.from('partners').select('*').order('code', { ascending: true }),
      ]);

      if (membersRes.error) throw membersRes.error;
      if (projectsRes.error) throw projectsRes.error;
      if (partnersRes.error) throw partnersRes.error;

      const partnersData: ClientItem[] = (partnersRes.data || []).map((p: any) => ({
        id: p.id,
        code: p.code || '',
        name: p.name || '',
        yomigana: p.yomigana || '',
        isCustomer: p.is_customer,
        isSubcontractor: p.is_subcontractor,
        isOther: p.is_other,
        is_deleted: p.is_deleted,
        deleted_at: p.deleted_at
      }));
      setDbPartners(partnersData);

      // 選択された事業所に割当のある利用者を抽出
      let memberIdsForOffice: Set<string> | null = null;
      if (targetOfficeId) {
        memberIdsForOffice = new Set<string>();
        const [settingsRes, certRes] = await Promise.all([
          supabase.from('office_member_settings').select('member_id').eq('office_id', targetOfficeId),
          supabase.from('member_recipient_certificates').select('member_id').eq('copayment_office_id', targetOfficeId)
        ]);
        (settingsRes.data || []).forEach(s => memberIdsForOffice!.add(s.member_id));
        (certRes.data || []).forEach(c => memberIdsForOffice!.add(c.member_id));
      }

      const membersData = (membersRes.data || [])
        .filter((m: any) => {
          if (!memberIdsForOffice || memberIdsForOffice.size === 0) return true;
          return memberIdsForOffice.has(m.id);
        })
        .map((m: any) => ({
          ...m,
          name: m.is_deleted ? `${m.name} (削除済)` : m.name
        }));

      setDbMembers(membersData);
      
      const formattedProjects = (projectsRes.data || []).map((p: any) => ({
        id: p.id,
        code: p.code || '',
        name: p.is_deleted ? `${p.name} (削除済)` : p.name,
        is_deleted: p.is_deleted,
        customerId: p.client_id,
        projectType: p.project_type || 'one-off',
        tasks: (p.project_tasks || [])
          .map((pt: any) => ({
            id: pt.id,
            code: pt.code || '',
            task: pt.is_deleted ? `${pt.name} (削除済)` : pt.name,
            is_deleted: pt.is_deleted,
            assigneeIds: (pt.project_task_assignees || [])
              .map((pta: any) => pta.member_id)
              .filter(Boolean)
          }))
      }));
      setDbProjects(formattedProjects as ProjectItem[]);

    } catch (error) {
      console.error('Error fetching masters:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  }, [selectedOfficeId]);

  const fetchRecords = useCallback(async (date: string, officeId?: string) => {
    const targetOfficeId = officeId !== undefined ? officeId : selectedOfficeId;
    try {
      setLoading(true);
      let workQuery = supabase.from('daily_work_records').select('*').eq('target_period', date);
      let attendanceQuery = supabase.from('member_attendance_records').select('*').eq('target_period', date);
      let exceptionQuery = supabase.from('member_exception_schedules').select('*').eq('target_date', date);
      let basicQuery = supabase.from('member_basic_schedules').select('*');

      if (targetOfficeId) {
        workQuery = workQuery.or(`office_id.eq.${targetOfficeId},office_id.is.null`);
        attendanceQuery = attendanceQuery.or(`office_id.eq.${targetOfficeId},office_id.is.null`);
        exceptionQuery = exceptionQuery.eq('office_id', targetOfficeId);
        basicQuery = basicQuery.eq('office_id', targetOfficeId);
      }

      const [workRes, attendanceRes, exceptionRes, basicRes] = await Promise.all([
        workQuery,
        attendanceQuery,
        exceptionQuery,
        basicQuery,
      ]);

      if (workRes.error) throw workRes.error;
      if (attendanceRes.error && attendanceRes.error.code !== 'PGRST116') {
        console.warn('Warning fetching attendance records:', attendanceRes.error);
      }
      if (exceptionRes.error) {
        console.warn('Warning fetching member exception schedules:', exceptionRes.error);
      }
      if (basicRes.error) {
        console.warn('Warning fetching member basic schedules:', basicRes.error);
      }

      setRecords(workRes.data || []);
      setAttendanceRecords(attendanceRes.data || []);
      setMemberExceptionSchedules(exceptionRes.data || []);
      setMemberBasicSchedules(basicRes.data || []);
    } catch (error) {
      console.error('Error fetching records:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  }, [selectedOfficeId]);

  useEffect(() => {
    fetchMasters(selectedOfficeId);
    fetchRecords(currentDate, selectedOfficeId);
  }, [selectedOfficeId, currentDate, fetchMasters, fetchRecords]);

  const [confirmedDates, setConfirmedDates] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('daily_work_confirmations');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      '2026-06-15', '2026-06-16', '2026-06-17', '2026-06-29', '2026-06-30',
      '2026-07-01', '2026-07-02', '2026-07-03', '2026-07-04', '2026-07-05',
      '2026-07-06', '2026-07-07', '2026-07-08', '2026-07-09', '2026-07-10',
      '2026-07-11', '2026-07-12', '2026-07-13', '2026-07-14', '2026-07-15',
      '2026-07-16', '2026-07-17', '2026-07-18', '2026-07-19', '2026-07-20',
      '2026-07-21', '2026-07-22', '2026-07-23', '2026-07-24', '2026-07-25',
      '2026-07-26', '2026-07-27', '2026-07-28', '2026-07-29', '2026-07-30',
      '2026-07-31',
      '2026-08-01', '2026-08-02', '2026-08-03', '2026-08-04', '2026-08-05',
      '2026-08-06', '2026-08-07', '2026-08-08', '2026-08-09', '2026-08-10',
      '2026-08-11', '2026-08-12', '2026-08-13', '2026-08-14', '2026-08-15',
      '2026-08-16',
      '2027-07-01', '2027-07-02', '2027-07-03', '2027-07-04', '2027-07-05',
      '2027-07-06', '2027-07-07', '2027-07-08', '2027-07-09', '2027-07-10',
      '2027-07-11', '2027-07-12', '2027-07-13', '2027-07-14', '2027-07-15',
      '2027-07-16', '2027-07-17', '2027-07-18', '2027-07-19', '2027-07-20',
      '2027-07-21', '2027-07-22', '2027-07-23', '2027-07-24', '2027-07-25',
      '2027-07-26', '2027-07-27', '2027-07-28', '2027-07-29', '2027-07-30',
      '2027-07-31'
    ];
  });

  const displayData = useMemo(() => {
    if (dbMembers.length === 0) return [];
    
    const isConfirmed = externalIsConfirmed !== undefined ? externalIsConfirmed : confirmedDates.includes(currentDate);
    const activeProjects = dbProjects;
    const flatRows: DailyFlatRecord[] = [];

    const OTHER_PROJECT_ID = '00000000-0000-0000-0000-000000000001';
    const OTHER_TASK_ID = '00000000-0000-0000-0000-000000000002';

    const normalizeStatus = (rawStatus?: string) => {
      if (!rawStatus || rawStatus === 'present' || rawStatus === '出席' || rawStatus === '通所利用') return 'present';
      if (rawStatus === 'absent' || rawStatus === '欠席' || rawStatus === '非利用／欠席') return 'absent';
      return 'present';
    };

    const [yStr, mStr, dStr] = currentDate.split('-');
    const dow = new Date(Number(yStr), Number(mStr) - 1, Number(dStr)).getDay();
    const isWeekday = dow >= 1 && dow <= 5;

    for (const member of dbMembers) {
      const userRecords = records.filter(r => r.member_id === member.id);
      if (member.is_deleted && userRecords.length === 0) continue;
      
      const userAttendance = attendanceRecords.find(a => a.member_id === member.id);

      let status: string;
      let startTime: string;
      let endTime: string;
      let breakMinutes: number;
      let serviceHours: number;
      let contactDate = '';
      let isAbsenteeSupported = false;
      let hasMeal = false;
      let hasPickup = false;
      let hasDropoff = false;
      let isVisitSupported = false;
      let isTrialUse = false;
      let isOffsiteWork = false;
      let isTransportSameSite = false;
      let memberAdditionCodes: string[] = [];
      let remarks = '';

      if (userAttendance) {
        status = normalizeStatus(userAttendance.status);
        const rawStart = userAttendance.start_time ? String(userAttendance.start_time).substring(0, 5) : '';
        const rawEnd = userAttendance.end_time ? String(userAttendance.end_time).substring(0, 5) : '';
        startTime = rawStart || (status === 'present' ? '09:30' : '');
        endTime = rawEnd || (status === 'present' ? '15:30' : '');
        breakMinutes = userAttendance.break_minutes !== undefined && userAttendance.break_minutes !== null
          ? Number(userAttendance.break_minutes)
          : (status === 'present' ? 60 : 0);
        serviceHours = userAttendance.service_hours !== undefined && userAttendance.service_hours !== null
          ? Number(userAttendance.service_hours)
          : (startTime && endTime ? computeActualWorkHours(startTime, endTime, breakMinutes) : 0);
        contactDate = userAttendance.contact_date || '';
        isAbsenteeSupported = Boolean(userAttendance.is_absentee_supported);
        hasMeal = Boolean(userAttendance.has_meal);
        hasPickup = Boolean(userAttendance.has_pickup);
        hasDropoff = Boolean(userAttendance.has_dropoff);
        isVisitSupported = Boolean(userAttendance.is_visit_supported);
        isTrialUse = Boolean(userAttendance.is_trial_use);
        isOffsiteWork = Boolean(userAttendance.is_offsite_work);
        isTransportSameSite = Boolean(userAttendance.is_transport_same_site);
        memberAdditionCodes = Array.isArray(userAttendance.member_addition_codes) ? [...userAttendance.member_addition_codes] : [];
        remarks = userAttendance.remarks || '';
      } else {
        // デフォルト入力状態: 例外予定優先、次に基本予定
        const exception = memberExceptionSchedules.find(e => e.member_id === member.id);
        const basic = memberBasicSchedules.find(b => b.member_id === member.id && Number(b.day_of_week) === dow);

        if (exception) {
          const isScheduled = exception.is_scheduled ?? true;
          status = isScheduled ? normalizeStatus(exception.status) : 'absent';
          const rawStart = exception.start_time ? String(exception.start_time).substring(0, 5) : '';
          const rawEnd = exception.end_time ? String(exception.end_time).substring(0, 5) : '';
          startTime = status === 'present' ? (rawStart || '09:30') : '';
          endTime = status === 'present' ? (rawEnd || '15:30') : '';
          breakMinutes = status === 'present'
            ? (exception.break_minutes !== undefined && exception.break_minutes !== null ? Number(exception.break_minutes) : 60)
            : 0;
          serviceHours = status === 'present'
            ? ((exception.service_hours !== undefined && exception.service_hours !== null && Number(exception.service_hours) > 0)
              ? Number(exception.service_hours)
              : (startTime && endTime ? computeActualWorkHours(startTime, endTime, breakMinutes) : 0))
            : 0;
          hasMeal = status === 'present' ? Boolean(exception.has_meal) : false;
          hasPickup = status === 'present' ? Boolean(exception.has_pickup) : false;
          hasDropoff = status === 'present' ? Boolean(exception.has_dropoff) : false;
          remarks = exception.remarks || '';
        } else if (basic) {
          const isScheduled = basic.is_scheduled ?? true;
          status = isScheduled ? normalizeStatus(basic.status) : 'absent';
          const rawStart = basic.start_time ? String(basic.start_time).substring(0, 5) : '';
          const rawEnd = basic.end_time ? String(basic.end_time).substring(0, 5) : '';
          startTime = status === 'present' ? (rawStart || '09:30') : '';
          endTime = status === 'present' ? (rawEnd || '15:30') : '';
          breakMinutes = status === 'present'
            ? (basic.break_minutes !== undefined && basic.break_minutes !== null ? Number(basic.break_minutes) : 60)
            : 0;
          serviceHours = status === 'present'
            ? ((basic.service_hours !== undefined && basic.service_hours !== null && Number(basic.service_hours) > 0)
              ? Number(basic.service_hours)
              : (startTime && endTime ? computeActualWorkHours(startTime, endTime, breakMinutes) : 0))
            : 0;
          hasMeal = status === 'present' ? Boolean(basic.has_meal) : false;
          hasPickup = status === 'present' ? Boolean(basic.has_pickup) : false;
          hasDropoff = status === 'present' ? Boolean(basic.has_dropoff) : false;
          remarks = basic.remarks || '';
        } else {
          status = isWeekday ? 'present' : 'absent';
          startTime = isWeekday ? '09:30' : '';
          endTime = isWeekday ? '15:30' : '';
          breakMinutes = isWeekday ? 60 : 0;
          serviceHours = isWeekday ? 5.0 : 0;
          hasMeal = false;
          hasPickup = false;
          hasDropoff = false;
          remarks = '';
        }
      }
      const userCode = (member as any).code || '';

      const taskMap = new Map<string, DailyFlatRecord>();

      // 1. 作業記録テーブル（daily_work_records）に記録されているデータ
      for (const r of userRecords) {
        if (r.task_id === OTHER_TASK_ID) {
          taskMap.set(r.task_id, {
            id: r.id,
            userId: member.id,
            userCode,
            userName: member.name,
            userYomigana: member.yomigana || '',
            status,
            startTime,
            endTime,
            breakMinutes,
            serviceHours,
            contactDate,
            isAbsenteeSupported,
            hasMeal,
            hasPickup,
            hasDropoff,
            isVisitSupported,
            isTrialUse,
            isOffsiteWork,
            isTransportSameSite,
            memberAdditionCodes,
            remarks,
            date: currentDate,
            projectId: OTHER_PROJECT_ID,
            projectYomigana: 'んんん',
            projectType: 'その他',
            taskId: r.task_id,
            workLocationId: r.work_location_id || '',
            workTime: Number(r.work_time),
            isSaved: true
          });
        } else {
          let projectId = '';
          for (const p of dbProjects) {
            if (p.tasks.some(t => t.id === r.task_id)) {
              projectId = p.id;
              break;
            }
          }
          const targetProject = dbProjects.find(p => p.id === projectId);
          taskMap.set(r.task_id, {
            id: r.id,
            userId: member.id,
            userCode,
            userName: member.name,
            userYomigana: member.yomigana || '',
            status,
            startTime,
            endTime,
            breakMinutes,
            serviceHours,
            contactDate,
            isAbsenteeSupported,
            hasMeal,
            hasPickup,
            hasDropoff,
            isVisitSupported,
            isTrialUse,
            isOffsiteWork,
            isTransportSameSite,
            memberAdditionCodes,
            remarks,
            date: currentDate,
            projectId,
            projectYomigana: targetProject?.yomigana || '',
            projectType: targetProject?.projectType || 'one-off',
            taskId: r.task_id,
            workLocationId: r.work_location_id || '',
            workTime: Number(r.work_time),
            isSaved: true
          });
        }
      }

      // 2. 案件タスク担当者テーブルで各利用者毎に割り当てられているタスク（未確定の日のみ表示）
      if (!isConfirmed) {
        for (const p of activeProjects) {
          if (p.is_deleted) continue;
          for (const t of p.tasks) {
            if (t.is_deleted) continue;
            if (t.assigneeIds?.includes(member.id) && !taskMap.has(t.id)) {
              taskMap.set(t.id, {
                id: `UNSAVED-${currentDate}-${member.id}-${t.id}`,
                userId: member.id,
                userCode,
                userName: member.name,
                userYomigana: member.yomigana || '',
                status,
                startTime,
                endTime,
                breakMinutes,
                serviceHours,
                contactDate,
                isAbsenteeSupported,
                hasMeal,
                hasPickup,
                hasDropoff,
                isVisitSupported,
                isTrialUse,
                isOffsiteWork,
                isTransportSameSite,
                memberAdditionCodes,
                remarks,
                date: currentDate,
                projectId: p.id,
                projectYomigana: p.yomigana || '',
                projectType: p.projectType || 'one-off',
                taskId: t.id,
                workLocationId: p.customerId || '',
                workTime: 0,
                isSaved: false
              });
            }
          }
        }

        // 3. その他（未確定の日のみ追加）
        if (!taskMap.has(OTHER_TASK_ID)) {
          taskMap.set(OTHER_TASK_ID, {
            id: `UNSAVED-${currentDate}-${member.id}-${OTHER_TASK_ID}`,
            userId: member.id,
            userCode,
            userName: member.name,
            userYomigana: member.yomigana || '',
            status,
            startTime,
            endTime,
            breakMinutes,
            serviceHours,
            contactDate,
            isAbsenteeSupported,
            hasMeal,
            hasPickup,
            hasDropoff,
            isVisitSupported,
            isTrialUse,
            isOffsiteWork,
            isTransportSameSite,
            memberAdditionCodes,
            remarks,
            date: currentDate,
            projectId: OTHER_PROJECT_ID,
            projectYomigana: 'んんん',
            projectType: 'その他',
            taskId: OTHER_TASK_ID,
            workLocationId: '',
            workTime: 0,
            isSaved: false
          });
        }
      } else {
        // 確定済の日：記録データが1つも無い利用者は、氏名以外のセルは「-」と表示
        if (taskMap.size === 0) {
          taskMap.set('EMPTY_RECORD', {
            id: `EMPTY-${currentDate}-${member.id}`,
            userId: member.id,
            userCode,
            userName: member.name,
            userYomigana: member.yomigana || '',
            status,
            startTime,
            endTime,
            breakMinutes,
            serviceHours,
            contactDate,
            isAbsenteeSupported,
            hasMeal,
            hasPickup,
            hasDropoff,
            isVisitSupported,
            isTrialUse,
            isOffsiteWork,
            isTransportSameSite,
            memberAdditionCodes,
            remarks,
            date: currentDate,
            projectId: '',
            projectYomigana: '',
            projectType: '',
            taskId: '',
            workLocationId: '',
            workTime: 0,
            isSaved: false,
            isEmptyRow: true
          });
        }
      }

      flatRows.push(...Array.from(taskMap.values()));
    }

    flatRows.sort((a, b) => {
      const codeA = a.userCode || '';
      const codeB = b.userCode || '';
      if (codeA !== codeB) return codeA.localeCompare(codeB, undefined, { numeric: true });

      const mA = dbMembers.find(m => m.id === a.userId)?.yomigana || '';
      const mB = dbMembers.find(m => m.id === b.userId)?.yomigana || '';
      if (mA !== mB) return mA.localeCompare(mB);

      const getPTypeOrder = (p: string) => p === 'ongoing' ? 0 : p === 'その他' ? 2 : 1;
      const pOrderA = getPTypeOrder(a.projectType);
      const pOrderB = getPTypeOrder(b.projectType);
      if (pOrderA !== pOrderB) return pOrderA - pOrderB;

      const pA = dbProjects.find(p => p.id === a.projectId)?.code || '';
      const pB = dbProjects.find(p => p.id === b.projectId)?.code || '';
      if (pA !== pB) return pA.localeCompare(pB);

      const tA = dbProjects.flatMap(p => p.tasks).find(t => t.id === a.taskId)?.task || '';
      const tB = dbProjects.flatMap(p => p.tasks).find(t => t.id === b.taskId)?.task || '';
      return tA.localeCompare(tB);
    });

    let prevUserId = '';
    let prevProjectId = '';

    const finalRows = flatRows.map((r, i) => {
      const isFirstInUser = r.userId !== prevUserId;
      const isFirstInProject = isFirstInUser || r.projectId !== prevProjectId;

      let isLastInUser = true;
      let isLastInProject = true;

      if (i < flatRows.length - 1) {
        const next = flatRows[i + 1];
        if (next.userId === r.userId) {
          isLastInUser = false;
          if (next.projectId === r.projectId) {
            isLastInProject = false;
          }
        }
      }

      prevUserId = r.userId;
      prevProjectId = r.projectId;

      return { ...r, isFirstInUser, isFirstInProject, isLastInUser, isLastInProject };
    });

    return finalRows;
  }, [currentDate, dbMembers, dbProjects, records, attendanceRecords, memberExceptionSchedules, memberBasicSchedules, confirmedDates, externalIsConfirmed]);

  const batchSaveDailyWorkRecords = async (drafts: DailyFlatRecord[], deletedIds: string[]) => {
    try {
      const upserts: any[] = [];
      const inserts: any[] = [];
      const deletes: string[] = [];

      // 1. 出欠・欠席連絡・サービス利用記録を member_attendance_records テーブルに保存
      const userAttendanceMap = new Map<string, { 
        status: string;
        startTime?: string;
        endTime?: string;
        breakMinutes?: number;
        serviceHours?: number;
        contactDate: string;
        isAbsenteeSupported: boolean;
        hasMeal: boolean;
        hasPickup: boolean;
        hasDropoff: boolean;
        isVisitSupported: boolean;
        isTrialUse: boolean;
        isOffsiteWork: boolean;
        isTransportSameSite?: boolean;
        memberAdditionCodes?: string[];
        remarks: string;
      }>();

      for (const r of drafts) {
        if (!userAttendanceMap.has(r.userId)) {
          userAttendanceMap.set(r.userId, {
            status: r.status || 'present',
            startTime: r.startTime,
            endTime: r.endTime,
            breakMinutes: r.breakMinutes,
            serviceHours: r.serviceHours,
            contactDate: r.contactDate || '',
            isAbsenteeSupported: Boolean(r.isAbsenteeSupported),
            hasMeal: Boolean(r.hasMeal),
            hasPickup: Boolean(r.hasPickup),
            hasDropoff: Boolean(r.hasDropoff),
            isVisitSupported: Boolean(r.isVisitSupported),
            isTrialUse: Boolean(r.isTrialUse),
            isOffsiteWork: Boolean(r.isOffsiteWork),
            isTransportSameSite: Boolean(r.isTransportSameSite),
            memberAdditionCodes: Array.isArray(r.memberAdditionCodes) ? r.memberAdditionCodes : [],
            remarks: r.remarks || ''
          });
        }
      }

      const attendanceUpserts = Array.from(userAttendanceMap.entries()).map(([memberId, s]) => {
        const existing = attendanceRecords.find(a => a.member_id === memberId && (a.office_id === selectedOfficeId || !a.office_id));

        const startTime = s.startTime && s.startTime.trim() !== '' ? `${s.startTime}:00` : null;
        const endTime = s.endTime && s.endTime.trim() !== '' ? `${s.endTime}:00` : null;
        const breakMin = Number(s.breakMinutes) || 0;
        const calcHours = (s.startTime && s.endTime) ? computeActualWorkHours(s.startTime, s.endTime, breakMin) : null;
        const serviceHours = (s.serviceHours !== undefined && s.serviceHours !== null && s.serviceHours > 0)
          ? Number(s.serviceHours)
          : calcHours;

        return {
          id: existing?.id,
          office_id: selectedOfficeId || null,
          target_period: currentDate,
          member_id: memberId,
          status: s.status,
          start_time: startTime,
          end_time: endTime,
          break_minutes: breakMin,
          service_hours: serviceHours,
          contact_date: s.contactDate ? s.contactDate : null,
          is_absentee_supported: s.isAbsenteeSupported,
          has_meal: s.hasMeal,
          has_pickup: s.hasPickup,
          has_dropoff: s.hasDropoff,
          is_visit_supported: s.isVisitSupported,
          is_trial_use: s.isTrialUse,
          is_offsite_work: s.isOffsiteWork,
          is_transport_same_site: s.status === 'present' ? Boolean(s.isTransportSameSite) : false,
          member_addition_codes: s.memberAdditionCodes || [],
          remarks: s.remarks || null
        };
      });

      if (attendanceUpserts.length > 0) {
        const { error: aErr } = await supabase
          .from('member_attendance_records')
          .upsert(attendanceUpserts, { onConflict: 'target_period,member_id' });
        if (aErr) throw aErr;
      }

      // 2. 作業時間記録の保存
      for (const r of drafts) {
        const isRealRecord = r.isSaved || (!r.id.startsWith('UNSAVED-') && !r.id.startsWith('EMPTY-'));
        if (deletedIds.includes(r.id)) {
          if (isRealRecord) deletes.push(r.id);
          continue;
        }

        const workTimeNum = Number(r.workTime) || 0;

        if (r.projectId && r.taskId && workTimeNum > 0) {
          if (isRealRecord) {
            upserts.push({
              id: r.id,
              office_id: selectedOfficeId || null,
              target_period: currentDate,
              member_id: r.userId,
              task_id: r.taskId,
              work_time: workTimeNum,
              work_location_id: r.workLocationId || null
            });
          } else {
            inserts.push({
              office_id: selectedOfficeId || null,
              target_period: currentDate,
              member_id: r.userId,
              task_id: r.taskId,
              work_time: workTimeNum,
              work_location_id: r.workLocationId || null
            });
          }
        } else if (isRealRecord && workTimeNum === 0) {
          deletes.push(r.id);
        }
      }

      if (deletes.length > 0) {
        if (confirmedDates.includes(currentDate)) {
          throw new Error('確定済みの日の作業記録は削除できません。');
        }
        const { error } = await supabase.from('daily_work_records').delete().in('id', deletes);
        if (error) throw error;
      }
      
      if (upserts.length > 0) {
        const { error } = await supabase.from('daily_work_records').upsert(upserts);
        if (error) throw error;
      }

      if (inserts.length > 0) {
        const { error } = await supabase.from('daily_work_records').insert(inserts);
        if (error) throw error;
      }

      await fetchRecords(currentDate, selectedOfficeId);
    } catch (err) {
      console.error(err);
      throw err;
    }
  };

  const fetchConfirmations = useCallback(async () => {
    try {
      const { data, error } = await supabase.from('daily_closings').select('target_period').eq('is_confirmed', true);
      if (!error && data && data.length > 0) {
        const dbDates = data.map((d: any) => d.target_period);
        setConfirmedDates(prev => {
          const merged = Array.from(new Set([...prev, ...dbDates]));
          localStorage.setItem('daily_work_confirmations', JSON.stringify(merged));
          return merged;
        });
      }
    } catch (err) {
      console.error('Error fetching daily work confirmations:', err);
    }
  }, []);

  const confirmDate = useCallback(async (date: string) => {
    try {
      setConfirmedDates(prev => {
        if (prev.includes(date)) return prev;
        const next = [...prev, date];
        localStorage.setItem('daily_work_confirmations', JSON.stringify(next));
        return next;
      });
      await supabase.from('daily_closings').upsert({ target_period: date, is_confirmed: true, confirmed_at: new Date().toISOString() }, { onConflict: 'target_period' });
    } catch (err) {
      console.error('Error confirming date:', err);
    }
  }, []);

  const unconfirmDate = useCallback(async (date: string) => {
    try {
      setConfirmedDates(prev => {
        const next = prev.filter(d => d !== date);
        localStorage.setItem('daily_work_confirmations', JSON.stringify(next));
        return next;
      });
      await supabase.from('daily_closings').delete().eq('target_period', date);
    } catch (err) {
      console.error('Error unconfirming date:', err);
    }
  }, []);

  return {
    dbMembers,
    dbProjects,
    dbPartners,
    records,
    attendanceRecords,
    loading,
    currentDate,
    setCurrentDate,
    displayData,
    confirmedDates,
    confirmDate,
    unconfirmDate,
    fetchConfirmations,
    fetchMasters,
    fetchRecords,
    batchSaveDailyWorkRecords
  };
}
