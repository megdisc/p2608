import { useState, useCallback } from 'react';
import { supabase } from '../lib';
import { recomputeHistoryPeriods, findDuplicatePeriodStartDates } from '../utils';
import type { MemberSupportPlanItem } from '../types';

export type MemberSupportPlanGridRow = {
  id: string; // member_id
  code: string;
  name: string;
  yomigana: string;
  plans: MemberSupportPlanItem[];
};

export function useSupportPlans() {
  const [items, setItems] = useState<MemberSupportPlanGridRow[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchSupportPlans = useCallback(async () => {
    try {
      setLoading(true);

      const memberRes = await supabase
        .from('members')
        .select('*')
        .or('is_deleted.eq.false,is_deleted.is.null')
        .order('code', { ascending: true });

      if (memberRes.error) {
        console.error('Error fetching members:', memberRes.error);
        throw memberRes.error;
      }

      const members = memberRes.data || [];

      let plans: any[] = [];
      try {
        const planRes = await supabase
          .from('member_support_plans')
          .select('*')
          .or('is_deleted.eq.false,is_deleted.is.null')
          .order('valid_from', { ascending: false });

        if (!planRes.error && planRes.data) {
          plans = planRes.data;
        } else if (planRes.error) {
          console.warn('Warning fetching member_support_plans:', planRes.error);
        }
      } catch (pErr) {
        console.warn('Exception fetching member_support_plans:', pErr);
      }

      const formatted: MemberSupportPlanGridRow[] = members.map((m: any) => {
        const memberPlans: MemberSupportPlanItem[] = plans
          .filter((p: any) => p.member_id === m.id && !p.is_deleted)
          .map((p: any) => ({
            id: p.id,
            memberId: p.member_id,
            validFrom: p.valid_from || '',
            validTo: p.valid_to || '',
            isDelivered: p.is_delivered ?? true,
            remarks: p.remarks || '',
          }));

        return {
          id: m.id,
          code: m.code || '',
          name: m.name || '',
          yomigana: m.yomigana || '',
          plans: memberPlans,
        };
      });

      setItems(formatted);
    } catch (err) {
      console.error('fetchSupportPlans failed:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const batchSaveSupportPlans = async (drafts: MemberSupportPlanGridRow[], deletedIds: string[]) => {
    try {
      const nowIso = new Date().toISOString();
      const deletedSet = new Set(deletedIds);

      // 0. 保存前バリデーション（削除実行前に未入力・同一開始日重複を検出）
      for (const draft of drafts) {
        const activePlans = (draft.plans || []).filter(p => !deletedSet.has(p.id));
        if (activePlans.length === 0) continue;

        if (activePlans.some(p => !String(p.validFrom || '').trim())) {
          throw new Error(`${draft.name}の適用開始日を入力してください`);
        }

        const duplicateDates = findDuplicatePeriodStartDates(activePlans, {
          fromKey: 'validFrom',
          deletedIds: deletedSet,
        });
        if (duplicateDates.length > 0) {
          throw new Error(`${draft.name}で同じ適用開始日（${duplicateDates.join(', ')}）が重複しています`);
        }
      }

      if (deletedIds.length > 0) {
        const planIdsToDelete = deletedIds.filter(id => !id.startsWith('PLN-') && id.includes('-'));
        if (planIdsToDelete.length > 0) {
          const { error: delErr } = await supabase
            .from('member_support_plans')
            .update({ deleted_at: nowIso })
            .in('id', planIdsToDelete);
          if (delErr) throw delErr;
        }
      }

      for (const draft of drafts) {
        const memberId = draft.id;
        const computedPlans = recomputeHistoryPeriods(draft.plans || [], {
          fromKey: 'validFrom',
          toKey: 'validTo',
          deletedIds,
        });

        for (const plan of computedPlans) {
          if (deletedIds.includes(plan.id)) continue;
          if (!plan.validFrom) {
            throw new Error(`${draft.name}の適用開始日を入力してください`);
          }

          const payload = {
            member_id: memberId,
            valid_from: plan.validFrom,
            valid_to: plan.validTo || null,
            is_delivered: plan.isDelivered ?? true,
            remarks: plan.remarks || null,
            deleted_at: null,
            updated_at: nowIso,
          };

          if (plan.id.startsWith('PLN-')) {
            const { error: insErr } = await supabase
              .from('member_support_plans')
              .insert(payload);
            if (insErr) throw insErr;
          } else {
            const { error: updErr } = await supabase
              .from('member_support_plans')
              .update(payload)
              .eq('id', plan.id);
            if (updErr) throw updErr;
          }
        }
      }

      await fetchSupportPlans();
    } catch (err) {
      console.error('batchSaveSupportPlans failed:', err);
      throw err;
    }
  };

  return {
    items,
    loading,
    fetchSupportPlans,
    batchSaveSupportPlans,
  };
}
