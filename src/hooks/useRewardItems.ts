import { useState, useCallback } from 'react';
import { supabase } from '../lib';
import { resolveRewardItemCategory, type RewardItemCategory } from '../constants';

export type RewardItem = {
  id: string;
  service_type_id: string;
  service_type_name?: string;
  code: string;
  name: string;
  item_category: RewardItemCategory;
  item_category_label?: string;
  occurrence_type: 'daily' | 'monthly';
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

      const formatted: RewardItem[] = (data || []).map((ri: any) => ({
        id: ri.id,
        service_type_id: ri.service_type_id || '',
        service_type_name: ri.service_types?.name || '就労継続支援B型',
        code: ri.code || '',
        name: ri.name || '',
        item_category: resolveRewardItemCategory(ri.item_category, ri.code, ri.name),
        occurrence_type: ri.occurrence_type || 'daily',
        unit_value: ri.unit_value ?? 0,
        calc_rate: ri.calc_rate ?? 0,
        monthly_limit_count: ri.monthly_limit_count ?? null,
        valid_from: ri.valid_from || '2024-04-01',
        valid_to: ri.valid_to || null
      }));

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
