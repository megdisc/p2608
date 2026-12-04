import { useState, useCallback } from 'react';
import { supabase } from '../lib';

export type ActiveServiceType = {
  id: string;
  code: string;
  name: string;
};

export type OfficeItem = {
  id: string;
  code: string;
  name: string;
  short_name: string;
  office_number: string;
  standard_weekly_hours?: number;
  valid_from: string;
  valid_to: string | null;
  postal_code_prefix: string;
  postal_code_suffix: string;
  prefecture: string;
  city: string;
  town_street: string;
  building: string;
  phone: string;
  fax: string;
  email: string;
  service_type_ids?: string[];
  is_deleted?: boolean;
};

export function useOffices() {
  const [items, setItems] = useState<OfficeItem[]>([]);
  const [activeServiceTypes, setActiveServiceTypes] = useState<ActiveServiceType[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchOffices = useCallback(async () => {
    try {
      setLoading(true);
      const [officesRes, addressRes, phoneRes, emailRes, serviceTypesRes, officeRewardSummariesRes] = await Promise.all([
        supabase.from('offices').select('*').eq('is_deleted', false).order('code', { ascending: true }),
        supabase.from('entity_address_settings').select('owner_id, address_id, addresses(postal_code_prefix, postal_code_suffix, prefecture, city, town_street, building)').eq('owner_type', 'office'),
        supabase.from('entity_phone_settings').select('owner_id, phone_number_id, phone_numbers(phone_type, phone_number)').eq('owner_type', 'office'),
        supabase.from('entity_email_settings').select('owner_id, email_address_id, email_addresses(email)').eq('owner_type', 'office'),
        supabase.from('service_types').select('id, code, name').order('code', { ascending: true }),
        supabase.from('office_reward_setting_summaries').select('office_id, service_type_id'),
      ]);

      if (officesRes.error) throw officesRes.error;

      // 未マイグレーションDB向けフォールバック：offices.office_number 未存在時は旧ビューから補完
      const legacyOfficeNumberMap = new Map<string, string>();
      const hasOfficeNumberColumn = (officesRes.data || []).some((o: any) => 'office_number' in o);
      if (!hasOfficeNumberColumn) {
        const legacyRes = await supabase
          .from('office_service_type_settings')
          .select('office_id, office_number, valid_from')
          .order('valid_from', { ascending: false });
        if (!legacyRes.error && legacyRes.data) {
          (legacyRes.data || []).forEach((row: any) => {
            if (row.office_id && row.office_number && !legacyOfficeNumberMap.has(row.office_id)) {
              legacyOfficeNumberMap.set(row.office_id, String(row.office_number));
            }
          });
        }
      }

      const activeSTs: ActiveServiceType[] = (serviceTypesRes.data || []).map((st: any) => ({
        id: st.id,
        code: st.code || '',
        name: st.name || ''
      }));
      setActiveServiceTypes(activeSTs);

      const serviceTypeMap = new Map<string, string[]>();
      (officeRewardSummariesRes.data || []).forEach((setting: any) => {
        if (!setting.office_id || !setting.service_type_id) return;
        const existing = serviceTypeMap.get(setting.office_id) || [];
        if (!existing.includes(setting.service_type_id)) {
          existing.push(setting.service_type_id);
        }
        serviceTypeMap.set(setting.office_id, existing);
      });

      const addressMap = new Map<string, any>();
      (addressRes.data || []).forEach((item: any) => {
        if (item.addresses) {
          addressMap.set(item.owner_id, item.addresses);
        }
      });

      const phoneMap = new Map<string, string>();
      const faxMap = new Map<string, string>();
      (phoneRes.data || []).forEach((item: any) => {
        if (item.phone_numbers) {
          if (item.phone_numbers.phone_type === 'fax') {
            faxMap.set(item.owner_id, item.phone_numbers.phone_number);
          } else {
            phoneMap.set(item.owner_id, item.phone_numbers.phone_number);
          }
        }
      });

      const emailMap = new Map<string, string>();
      (emailRes.data || []).forEach((item: any) => {
        if (item.email_addresses?.email) {
          emailMap.set(item.owner_id, item.email_addresses.email);
        }
      });

      const formatted: OfficeItem[] = (officesRes.data || []).map((o: any) => {
        const addr = addressMap.get(o.id) || {};
        return {
          id: o.id,
          code: o.code || '',
          name: o.name,
          short_name: o.short_name || '',
          office_number: o.office_number || legacyOfficeNumberMap.get(o.id) || '',
          standard_weekly_hours: o.standard_weekly_hours !== undefined && o.standard_weekly_hours !== null ? Number(o.standard_weekly_hours) : 40.0,
          valid_from: o.valid_from || '2024-07-01',
          valid_to: o.valid_to || '',
          postal_code_prefix: addr.postal_code_prefix || '',
          postal_code_suffix: addr.postal_code_suffix || '',
          prefecture: addr.prefecture || '',
          city: addr.city || '',
          town_street: addr.town_street || '',
          building: addr.building || '',
          phone: phoneMap.get(o.id) || '',
          fax: faxMap.get(o.id) || '',
          email: emailMap.get(o.id) || '',
          service_type_ids: serviceTypeMap.get(o.id) || [],
          is_deleted: o.is_deleted
        };
      });

      setItems(formatted);
    } catch (err) {
      console.error('Error fetching offices:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const batchSaveOffices = async (drafts: OfficeItem[], deletedIds: string[]) => {
    try {
      if (deletedIds.length > 0) {
        const { error } = await supabase
          .from('offices')
          .update({ deleted_at: new Date().toISOString() })
          .in('id', deletedIds);
        if (error) throw error;
      }

      const activeItems = drafts.filter(i => !deletedIds.includes(i.id));
      let supportsOfficeNumber = true;
      for (const item of activeItems) {
        const baseUpsertData: any = {
          code: item.code?.trim() || null,
          name: item.name,
          short_name: item.short_name?.trim() || null,
          standard_weekly_hours: item.standard_weekly_hours !== undefined && item.standard_weekly_hours !== null && (item.standard_weekly_hours as any) !== '' ? Number(item.standard_weekly_hours) : 40.0,
          valid_from: item.valid_from || '2024-07-01',
          valid_to: item.valid_to || null,
        };
        if (!item.id.startsWith('OFF-')) {
          baseUpsertData.id = item.id;
        }

        let officeData: { id: string } | null = null;
        if (supportsOfficeNumber) {
          const res = await supabase
            .from('offices')
            .upsert({ ...baseUpsertData, office_number: item.office_number?.trim() || null })
            .select('id')
            .single();
          if (res.error) {
            if (res.error.code === '42703' || res.error.code === 'PGRST204' || String(res.error.message || '').includes('office_number')) {
              supportsOfficeNumber = false;
              const fallbackRes = await supabase.from('offices').upsert(baseUpsertData).select('id').single();
              if (fallbackRes.error) throw fallbackRes.error;
              officeData = fallbackRes.data;
            } else {
              throw res.error;
            }
          } else {
            officeData = res.data;
          }
        } else {
          const fallbackRes = await supabase.from('offices').upsert(baseUpsertData).select('id').single();
          if (fallbackRes.error) throw fallbackRes.error;
          officeData = fallbackRes.data;
        }

        if (!officeData) throw new Error('事業所の保存に失敗しました');
        const officeId = officeData.id;

        // 1. Save address
        const addrSettingRes = await supabase
          .from('entity_address_settings')
          .select('id, address_id')
          .eq('owner_type', 'office')
          .eq('owner_id', officeId)
          .maybeSingle();

        if (addrSettingRes.data?.address_id) {
          await supabase.from('addresses').update({
            postal_code_prefix: item.postal_code_prefix || null,
            postal_code_suffix: item.postal_code_suffix || null,
            prefecture: item.prefecture || null,
            city: item.city || null,
            town_street: item.town_street || null,
            building: item.building || null,
          }).eq('id', addrSettingRes.data.address_id);
        } else if (item.postal_code_prefix || item.postal_code_suffix || item.prefecture || item.city || item.town_street || item.building) {
          const { data: newAddr, error: addrErr } = await supabase.from('addresses').insert({
            postal_code_prefix: item.postal_code_prefix || null,
            postal_code_suffix: item.postal_code_suffix || null,
            prefecture: item.prefecture || null,
            city: item.city || null,
            town_street: item.town_street || null,
            building: item.building || null,
          }).select('id').single();

          if (!addrErr && newAddr) {
            await supabase.from('entity_address_settings').insert({
              owner_type: 'office',
              owner_id: officeId,
              address_id: newAddr.id,
            });
          }
        }

        // 2. Save phone & fax numbers
        const phoneSettingRes = await supabase
          .from('entity_phone_settings')
          .select('id, phone_number_id, phone_numbers(phone_type)')
          .eq('owner_type', 'office')
          .eq('owner_id', officeId);

        const phoneSettings = phoneSettingRes.data || [];
        const existingPhone = phoneSettings.find((p: any) => p.phone_numbers?.phone_type !== 'fax');
        const existingFax = phoneSettings.find((p: any) => p.phone_numbers?.phone_type === 'fax');

        // Phone
        if (existingPhone?.phone_number_id) {
          await supabase.from('phone_numbers').update({
            phone_number: item.phone,
          }).eq('id', existingPhone.phone_number_id);
        } else if (item.phone) {
          const { data: newPhone } = await supabase.from('phone_numbers').insert({
            phone_type: 'phone',
            phone_number: item.phone,
          }).select('id').single();
          if (newPhone) {
            await supabase.from('entity_phone_settings').insert({
              owner_type: 'office',
              owner_id: officeId,
              phone_number_id: newPhone.id,
            });
          }
        }

        // Fax
        if (existingFax?.phone_number_id) {
          await supabase.from('phone_numbers').update({
            phone_number: item.fax,
          }).eq('id', existingFax.phone_number_id);
        } else if (item.fax) {
          const { data: newFax } = await supabase.from('phone_numbers').insert({
            phone_type: 'fax',
            phone_number: item.fax,
          }).select('id').single();
          if (newFax) {
            await supabase.from('entity_phone_settings').insert({
              owner_type: 'office',
              owner_id: officeId,
              phone_number_id: newFax.id,
            });
          }
        }

        // 3. Save email
        const emailSettingRes = await supabase
          .from('entity_email_settings')
          .select('id, email_address_id')
          .eq('owner_type', 'office')
          .eq('owner_id', officeId)
          .maybeSingle();

        if (emailSettingRes.data?.email_address_id) {
          await supabase.from('email_addresses').update({
            email: item.email,
          }).eq('id', emailSettingRes.data.email_address_id);
        } else if (item.email) {
          const { data: newEmail } = await supabase.from('email_addresses').insert({
            email: item.email,
          }).select('id').single();
          if (newEmail) {
            await supabase.from('entity_email_settings').insert({
              owner_type: 'office',
              owner_id: officeId,
              email_address_id: newEmail.id,
            });
          }
        }
      }

      await fetchOffices();
    } catch (err) {
      console.error('Error saving offices:', err);
      throw err;
    }
  };

  return {
    items,
    activeServiceTypes,
    loading,
    fetchOffices,
    batchSaveOffices
  };
}
