import { useState, useCallback } from 'react';
import { supabase } from '../lib';
import {
  resolveRewardItemCategory,
  resolveRewardOccurrenceType,
  type RewardItemCategory,
  type RewardOccurrenceType,
} from '../constants';

export type RewardItem = {
  id: string;
  service_type_id: string;
  service_type_name?: string;
  code: string;
  name: string;
  item_category: RewardItemCategory;
  item_category_label?: string;
  occurrence_type: RewardOccurrenceType;
  occurrence_type_label?: string;
  unit_value: number;
  calc_rate: number;
  monthly_limit_count: number | null;
  valid_from?: string;
  valid_to?: string | null;
};

export function useRewardItems() {
  const [items, setItems] = useState<RewardItem[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchRewardItems = useCallback(async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('reward_items')
        .select('*, service_types(name)')
        .order('code', { ascending: true });

      if (error) throw error;

      const formatted: RewardItem[] = (data || [])
        .filter((ri: any) => (ri.code || '').trim() !== '521122')
        .map((ri: any) => {
          const code = (ri.code || '').trim();
          const name = code === '521121' ? '欠席時対応加算' : (ri.name || '');
          const resolvedCategory = resolveRewardItemCategory(ri.item_category, code, name);
          const resolvedOccurrence = resolveRewardOccurrenceType(ri.occurrence_type, code, name, resolvedCategory);
          const monthlyLimit =
            ri.monthly_limit_count !== null && ri.monthly_limit_count !== undefined
              ? ri.monthly_limit_count
              : (code === '531121' ? 1 : null);

          return {
            id: ri.id,
            service_type_id: ri.service_type_id || '',
            service_type_name: ri.service_types?.name || '就労継続支援B型',
            code,
            name,
            item_category: resolvedCategory,
            occurrence_type: resolvedOccurrence,
            unit_value: ri.unit_value ?? 0,
            calc_rate: ri.calc_rate ?? 0,
            monthly_limit_count: monthlyLimit,
            valid_from: ri.valid_from || '2024-04-01',
            valid_to: ri.valid_to || null
          };
        });

      setItems(formatted);
    } catch (err) {
      console.error('Error fetching reward items:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const batchSaveRewardItems = async (drafts: RewardItem[], deletedIds: string[]) => {
    try {
      if (deletedIds.length > 0) {
        const realDeletedIds = deletedIds.filter(id => !id.startsWith('REW-'));
        if (realDeletedIds.length > 0) {
          const { error } = await supabase
            .from('reward_items')
            .delete()
            .in('id', realDeletedIds);
          if (error) throw error;
        }
      }

      const activeItems = drafts.filter(i => !deletedIds.includes(i.id));
      for (const item of activeItems) {
        const upsertData: any = {
          service_type_id: item.service_type_id || '11111111-0000-0000-0000-000000000001',
          code: item.code.trim(),
          name: item.name,
          item_category: item.item_category || 'office_addition',
          occurrence_type: item.occurrence_type || 'daily',
          unit_value: Number(item.unit_value) || 0,
          calc_rate: Number(item.calc_rate) || 0,
          monthly_limit_count: item.monthly_limit_count ? Number(item.monthly_limit_count) : null,
        };
        if (!item.id.startsWith('REW-')) {
          upsertData.id = item.id;
        }

        const { error } = await supabase.from('reward_items').upsert(upsertData);
        if (error) throw error;
      }

      await fetchRewardItems();
    } catch (err) {
      console.error('Error saving reward items:', err);
      throw err;
    }
  };

  return {
    items,
    loading,
    fetchRewardItems,
    batchSaveRewardItems
  };
}
