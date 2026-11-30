import { useState, useCallback } from 'react';
import { supabase } from '../lib';
import { getPeriodForClosingMonth } from '../utils';

export type MonthlyAverageWageDetail = {
  month: string;              // '2026-04'
  monthLabel: string;         // '2026年04月'
  totalWage: number;          // 工賃支払総額
  operatingDays: number;      // 開所日数 (作業時間が0でない日数)
  totalUtilization: number;   // 延べ利用人数 (作業時間が0でない人日)
  avgMembersPerDay: number;   // 1日平均利用人数
  avgMonthlyWage: number;     // 平均工賃（月額）
  avgDailyWage: number;       // 平均工賃（日額）
};

export type AnnualAverageWageRow = {
  year: string;               // '2026'
  yearLabel: string;          // '2026年度'
  totalWage: number;          // 年間工賃支払総額
  operatingDays: number;      // 年間開所日数
  totalUtilization: number;   // 年間延べ利用人数
  avgMembersPerDay: number;   // 1日平均利用人数
  avgMonthlyWage: number;     // 平均工賃（月額）
  avgDailyWage: number;       // 平均工賃（日額）
  monthlyDetails: MonthlyAverageWageDetail[];
};

export function useAverageWageSummary(officeId?: string) {
  const [data, setData] = useState<AnnualAverageWageRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [closingSetting, setClosingSetting] = useState<{ closingDay: number; calcBasis: string }>({
    closingDay: 25,
    calcBasis: 'payment_date'
  });

  const fetchSummary = useCallback(async () => {
    try {
      setLoading(true);

      let workQuery = supabase
        .from('member_work_records')
        .select('target_period, member_id, work_time, office_id');
      let wageQuery = supabase
        .from('wage_snapshot')
        .select('target_period, payment, wage_total, member_id, office_id');
      let finSnapQuery = supabase
        .from('financial_snapshot')
        .select('target_period, type, subject, amount, office_id')
        .eq('type', 'expense');
      let finRecQuery = supabase
        .from('financial_records')
        .select('target_period, type, subject, amount, office_id')
        .eq('type', 'expense');
      let sysSnapQuery = supabase
        .from('service_provision_system_snapshot')
        .select(
          'target_period, operating_days, total_utilization, avg_members_per_day, status, office_id'
        );
      let closingQuery = supabase
        .from('wage_closing_settings')
        .select('*');

      if (officeId && officeId !== 'all') {
        workQuery = workQuery.eq('office_id', officeId);
        wageQuery = wageQuery.eq('office_id', officeId);
        finSnapQuery = finSnapQuery.eq('office_id', officeId);
        finRecQuery = finRecQuery.eq('office_id', officeId);
        sysSnapQuery = sysSnapQuery.eq('office_id', officeId);
        closingQuery = closingQuery.eq('office_id', officeId);
      }

      const [
        { data: workRecords, error: workError },
        { data: wageRecords, error: wageError },
        { data: finSnapRecords, error: finSnapError },
        { data: finRecRecords, error: finRecError },
        { data: sysSnapRecords, error: sysSnapError },
        { data: closingSettings, error: closingError },
      ] = await Promise.all([
        workQuery,
        wageQuery,
        finSnapQuery,
        finRecQuery,
        sysSnapQuery,
        closingQuery,
      ]);

      if (workError) throw workError;
      if (wageError) throw wageError;
      if (finSnapError) throw finSnapError;
      if (finRecError) throw finRecError;
      if (sysSnapError) console.warn('service_provision_system_snapshot fetch failed:', sysSnapError);
      if (closingError) console.warn('wage_closing_settings fetch failed:', closingError);

      const matchedSetting = (closingSettings || [])[0];
      const activeClosingDay = Number(matchedSetting?.closing_day) || 25;
      const activeCalcBasis = matchedSetting?.average_wage_calc_basis || 'payment_date';
      const activePaymentMonthType = matchedSetting?.payment_month_type || 'next';
      setClosingSetting({
        closingDay: activeClosingDay,
        calcBasis: activeCalcBasis
      });

      const sysSnapMap = new Map(
        (sysSnapRecords || [])
          .filter((s: any) => s.status === 'confirmed')
          .map((s: any) => [s.target_period, s])
      );

      // 確定スナップショットと未確定レコードをマージ（確定月優先）
      const snapMonths = new Set(
        (finSnapRecords || []).map((r) => (r.target_period ? r.target_period.slice(0, 7) : ''))
      );
      const finRecords = [
        ...(finSnapRecords || []),
        ...(finRecRecords || []).filter(
          (r) => !snapMonths.has(r.target_period ? r.target_period.slice(0, 7) : '')
        ),
      ];

      // 福祉年度（4月〜翌年3月基準）を抽出
      const yearsSet = new Set<string>();
      const checkPeriodForFiscalYear = (period?: string | null) => {
        if (!period) return;
        const parts = period.split('-');
        if (parts.length >= 2) {
          const y = parseInt(parts[0], 10);
          const m = parseInt(parts[1], 10);
          if (!isNaN(y) && !isNaN(m)) {
            const fiscalYear = m >= 4 ? y : y - 1;
            yearsSet.add(String(fiscalYear));
          }
        }
      };

      (workRecords || []).forEach((r) => checkPeriodForFiscalYear(r.target_period));
      (wageRecords || []).forEach((r) => checkPeriodForFiscalYear(r.target_period));
      (finRecords || []).forEach((r) => checkPeriodForFiscalYear(r.target_period));
      (sysSnapRecords || []).forEach((r: any) => checkPeriodForFiscalYear(r.target_period));

      const now = new Date();
      const currentFiscalYear = now.getMonth() + 1 >= 4 ? now.getFullYear() : now.getFullYear() - 1;
      yearsSet.add(String(currentFiscalYear));
      yearsSet.add(String(currentFiscalYear - 1));

      const sortedYears = Array.from(yearsSet).sort((a, b) => b.localeCompare(a)); // desc

      const monthIndices = [4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2, 3];

      const annualRows: AnnualAverageWageRow[] = sortedYears.map((year) => {
        const yearNum = Number(year);
        const monthlyDetails: MonthlyAverageWageDetail[] = [];

        for (const m of monthIndices) {
          const actualYear = m >= 4 ? yearNum : yearNum + 1;
          const monthStr = `${actualYear}-${m.toString().padStart(2, '0')}`;
          const monthLabel = `${actualYear}年${m.toString().padStart(2, '0')}月`;

          // 締め日設定に基づく集計期間（startDate〜endDate）
          const closingPeriod = getPeriodForClosingMonth(monthStr, activeClosingDay);

          // Filter work records for this month within closing period where work_time > 0
          const monthWork = (workRecords || []).filter(
            (r) =>
              r.target_period &&
              r.target_period >= closingPeriod.startDate &&
              r.target_period <= closingPeriod.endDate &&
              Number(r.work_time) > 0
          );

          const confirmedSysSnap = sysSnapMap.get(monthStr);

          // 開所日数 & 延べ人数 (確定スナップショット優先、未確定はリアルタイム集計)
          let operatingDays = 0;
          let totalUtilization = 0;
          let avgMembersPerDay = 0;

          if (confirmedSysSnap) {
            operatingDays = Number(confirmedSysSnap.operating_days) || 0;
            totalUtilization = Number(confirmedSysSnap.total_utilization) || 0;
            avgMembersPerDay = Number(confirmedSysSnap.avg_members_per_day) || 0;
          } else {
            // 開所日数: 作業記録の作業時間が0でない日数 (unique dates)
            const uniqueDates = new Set(monthWork.map((r) => r.target_period));
            operatingDays = uniqueDates.size;

            // 延べ利用者数: 日付ごとの作業時間が0でない利用者の数 (unique date_member pairs)
            const dateMemberPairs = new Set(
              monthWork.map((r) => `${r.target_period}_${r.member_id}`)
            );
            totalUtilization = dateMemberPairs.size;
            avgMembersPerDay = operatingDays > 0 ? totalUtilization / operatingDays : 0;
          }

          // Total wage paid (工賃締め日基準または工賃支給日基準)
          let wageSumFromRecord = 0;
          if (activeCalcBasis === 'closing_date') {
            // 工賃締め日基準：当該月度締めの工賃
            const monthWages = (wageRecords || []).filter((r) => r.target_period === monthStr);
            wageSumFromRecord = monthWages.reduce(
              (sum, r) => sum + (Number(r.wage_total ?? r.payment) || 0),
              0
            );
          } else {
            // 工賃支給日基準：当該月に支給された工賃
            let targetWageMonth = monthStr;
            if (activePaymentMonthType === 'next') {
              const pDate = new Date(actualYear, m - 2, 1);
              targetWageMonth = `${pDate.getFullYear()}-${String(pDate.getMonth() + 1).padStart(2, '0')}`;
            } else if (activePaymentMonthType === 'next_next') {
              const pDate = new Date(actualYear, m - 3, 1);
              targetWageMonth = `${pDate.getFullYear()}-${String(pDate.getMonth() + 1).padStart(2, '0')}`;
            }
            const monthWages = (wageRecords || []).filter((r) => r.target_period === targetWageMonth);
            wageSumFromRecord = monthWages.reduce(
              (sum, r) => sum + (Number(r.wage_total ?? r.payment) || 0),
              0
            );
          }

          const monthFins = (finRecords || []).filter(
            (r) => r.target_period && r.target_period.startsWith(monthStr)
          );
          const memberWageFin = monthFins.find(
            (r) => r.subject && r.subject.includes('利用者工賃')
          );
          const wageSumFromFin = memberWageFin ? Number(memberWageFin.amount) || 0 : 0;

          const totalWage = Math.max(wageSumFromRecord, wageSumFromFin);

          // Metrics per month
          const avgDailyWage = totalUtilization > 0 ? totalWage / totalUtilization : 0;
          const avgMonthlyWage = avgMembersPerDay > 0 ? totalWage / avgMembersPerDay : 0;

          monthlyDetails.push({
            month: monthStr,
            monthLabel,
            totalWage,
            operatingDays,
            totalUtilization,
            avgMembersPerDay,
            avgMonthlyWage,
            avgDailyWage,
          });
        }

        // Annual Aggregates (4月〜翌3月累計)
        const annualTotalWage = monthlyDetails.reduce((sum, d) => sum + d.totalWage, 0);
        const annualOperatingDays = monthlyDetails.reduce((sum, d) => sum + d.operatingDays, 0);
        const annualTotalUtilization = monthlyDetails.reduce(
          (sum, d) => sum + d.totalUtilization,
          0
        );

        const annualAvgMembersPerDay =
          annualOperatingDays > 0 ? annualTotalUtilization / annualOperatingDays : 0;

        // MHLW Standard B-Type Annual Average Monthly Wage formula:
        // (年間工賃支払総額) / (年間延べ利用人数) * (年間開所日数 / 12)
        const annualAvgMonthlyWage =
          annualTotalUtilization > 0 && annualOperatingDays > 0
            ? (annualTotalWage / annualTotalUtilization) * (annualOperatingDays / 12)
            : 0;

        const annualAvgDailyWage =
          annualTotalUtilization > 0 ? annualTotalWage / annualTotalUtilization : 0;

        return {
          year,
          yearLabel: `${year}年度`,
          totalWage: annualTotalWage,
          operatingDays: annualOperatingDays,
          totalUtilization: annualTotalUtilization,
          avgMembersPerDay: annualAvgMembersPerDay,
          avgMonthlyWage: annualAvgMonthlyWage,
          avgDailyWage: annualAvgDailyWage,
          monthlyDetails,
        };
      });

      setData(annualRows);
    } catch (err) {
      console.error('Error fetching average wage summary:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [officeId]);

  return {
    data,
    loading,
    fetchSummary,
    closingSetting,
  };
}
