import { useState, useCallback } from 'react';
import { supabase } from '../lib';
import { WORDS_PROJECT } from '../constants';
import { getSubjectTransactionType } from '../utils';

export type ReserveSummaryRow = {
  id: string;
  period: string;       // '2026-04'
  monthLabel: string;   // '2026年04月'

  // 工賃変動積立金
  wageInflow: number;
  wageWithdrawal: number;
  wageNet: number;
  wageCumulative: number;

  // 設備等修繕維持積立金
  equipmentInflow: number;
  equipmentWithdrawal: number;
  equipmentNet: number;
  equipmentCumulative: number;
};

export type AnnualReserveSummaryRow = {
  year: string;         // '2026'
  yearLabel: string;    // '2026年度'

  // 工賃変動積立金（年間計・期末残高）
  wageInflow: number;
  wageWithdrawal: number;
  wageNet: number;
  wageCumulative: number;

  // 設備等修繕維持積立金（年間計・期末残高）
  equipmentInflow: number;
  equipmentWithdrawal: number;
  equipmentNet: number;
  equipmentCumulative: number;

  monthlyDetails: ReserveSummaryRow[];
};

export function useReserveSummary(officeId?: string) {
  const [data, setData] = useState<AnnualReserveSummaryRow[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchSummary = useCallback(async () => {
    try {
      setLoading(true);

      // 0. 初期残高 (reserve_items) を取得
      let itemsQuery = supabase
        .from('reserve_items')
        .select('name, initial_balance, office_id');

      // 1. 全期間の確定済み月一覧を取得
      let closingsQuery = supabase
        .from('monthly_closings')
        .select('target_period, is_financial_confirmed')
        .eq('is_financial_confirmed', true);

      // 2. 全期間スナップショットデータクエリ
      let snapQuery = supabase
        .from('financial_snapshot')
        .select('target_period, type, subject, amount, project_id, office_id, remarks')
        .or('type.eq.reserve,subject.ilike.%積立金%');

      // 3. 全期間未確定レコードデータクエリ
      let recQuery = supabase
        .from('financial_records')
        .select('target_period, type, subject, amount, project_id, office_id, remarks')
        .or('type.eq.reserve,subject.ilike.%積立金%');

      if (officeId && officeId !== 'all') {
        itemsQuery = itemsQuery.eq('office_id', officeId);
        closingsQuery = closingsQuery.eq('office_id', officeId);
        snapQuery = snapQuery.eq('office_id', officeId);
        recQuery = recQuery.eq('office_id', officeId);
      }

      const [itemsRes, closingsRes, snapRes, recRes] = await Promise.all([
        itemsQuery,
        closingsQuery,
        snapQuery,
        recQuery,
      ]);

      // --- 初期残高の集計 ---
      let currentWageBalance = 0;
      let currentEquipmentBalance = 0;

      (itemsRes.data || []).forEach((item: any) => {
        const initBal = Number(item.initial_balance) || 0;
        const subj = item.name || '';
        if (subj === WORDS_PROJECT.SUBJECT_RESERVE_WAGE || subj.includes('工賃変動積立金')) {
          currentWageBalance += initBal;
        } else if (
          subj === WORDS_PROJECT.SUBJECT_RESERVE_EQUIPMENT ||
          subj.includes('設備等修繕維持積立金')
        ) {
          currentEquipmentBalance += initBal;
        }
      });

      const confirmedMonths = new Set(
        (closingsRes.data || []).map((c: { target_period: string }) => c.target_period)
      );
      const snapRecords = snapRes.data || [];
      const actRecords = recRes.data || [];
      const snapMonthSet = new Set(
        snapRecords.map((r) => (r.target_period ? r.target_period.substring(0, 7) : ''))
      );

      // 全年度（4月〜翌3月基準）を特定
      const yearsSet = new Set<string>();
      const currentYear = new Date().getFullYear();
      yearsSet.add(String(currentYear));
      yearsSet.add(String(currentYear - 1));

      const checkPeriodForYear = (p?: string | null) => {
        if (!p) return;
        const parts = p.split('-');
        if (parts.length >= 2) {
          const y = parseInt(parts[0], 10);
          const m = parseInt(parts[1], 10);
          if (!isNaN(y) && !isNaN(m)) {
            const fiscalYear = m >= 4 ? y : y - 1;
            yearsSet.add(String(fiscalYear));
          }
        }
      };

      snapRecords.forEach((r) => checkPeriodForYear(r.target_period));
      actRecords.forEach((r) => checkPeriodForYear(r.target_period));

      // 過去年度から未来年度へ昇順ソートして残高を累積計算
      const ascendingYears = Array.from(yearsSet).sort((a, b) => Number(a) - Number(b));
      const monthIndices = [4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2, 3];

      const annualRows: AnnualReserveSummaryRow[] = [];

      for (const yearStr of ascendingYears) {
        const yearNum = Number(yearStr);
        const monthlyDetails: ReserveSummaryRow[] = [];

        let annualWageInflow = 0;
        let annualWageWithdrawal = 0;
        let annualEquipmentInflow = 0;
        let annualEquipmentWithdrawal = 0;

        for (const m of monthIndices) {
          const actualYear = m >= 4 ? yearNum : yearNum + 1;
          const monthStr = `${actualYear}-${m.toString().padStart(2, '0')}`;
          const monthLabel = `${actualYear}年${m.toString().padStart(2, '0')}月`;

          const isClosed = confirmedMonths.has(monthStr);
          const mRecords =
            isClosed && snapMonthSet.has(monthStr)
              ? snapRecords.filter(
                  (r) => r.target_period && r.target_period.startsWith(monthStr)
                )
              : actRecords.filter(
                  (r) => r.target_period && r.target_period.startsWith(monthStr)
                );

          let wageInflow = 0;
          let wageWithdrawal = 0;
          let equipmentInflow = 0;
          let equipmentWithdrawal = 0;

          mRecords.forEach((record) => {
            const amt = Math.abs(Number(record.amount) || 0);
            const subj = record.subject || '';
            const txType = getSubjectTransactionType(
              subj,
              record.project_id,
              record.type || undefined
            );
            const isWage =
              subj === WORDS_PROJECT.SUBJECT_RESERVE_WAGE || subj.includes('工賃変動積立金');
            const isEquipment =
              subj === WORDS_PROJECT.SUBJECT_RESERVE_EQUIPMENT ||
              subj.includes('設備等修繕維持積立金') ||
              subj.includes('設備等整備積立金') ||
              subj.includes('積立金');

            if (txType === 'reserve_inflow') {
              if (isWage) wageInflow += amt;
              else if (isEquipment) equipmentInflow += amt;
            } else {
              if (isWage) wageWithdrawal += amt;
              else if (isEquipment) equipmentWithdrawal += amt;
            }
          });

          const wageNet = wageInflow - wageWithdrawal;
          currentWageBalance += wageNet;

          const equipmentNet = equipmentInflow - equipmentWithdrawal;
          currentEquipmentBalance += equipmentNet;

          annualWageInflow += wageInflow;
          annualWageWithdrawal += wageWithdrawal;
          annualEquipmentInflow += equipmentInflow;
          annualEquipmentWithdrawal += equipmentWithdrawal;

          monthlyDetails.push({
            id: monthStr,
            period: monthStr,
            monthLabel,
            wageInflow,
            wageWithdrawal,
            wageNet,
            wageCumulative: currentWageBalance,
            equipmentInflow,
            equipmentWithdrawal,
            equipmentNet,
            equipmentCumulative: currentEquipmentBalance,
          });
        }

        annualRows.push({
          year: yearStr,
          yearLabel: `${yearStr}年度`,
          wageInflow: annualWageInflow,
          wageWithdrawal: annualWageWithdrawal,
          wageNet: annualWageInflow - annualWageWithdrawal,
          wageCumulative: currentWageBalance, // 年度末残高
          equipmentInflow: annualEquipmentInflow,
          equipmentWithdrawal: annualEquipmentWithdrawal,
          equipmentNet: annualEquipmentInflow - annualEquipmentWithdrawal,
          equipmentCumulative: currentEquipmentBalance, // 年度末残高
          monthlyDetails,
        });
      }

      // 表示用に降順（最新年度が先頭）に並び替え
      annualRows.sort((a, b) => Number(b.year) - Number(a.year));
      setData(annualRows);
    } catch (err) {
      console.error('Error fetching reserve summary:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [officeId]);

  return {
    data,
    loading,
    fetchSummary,
  };
}
