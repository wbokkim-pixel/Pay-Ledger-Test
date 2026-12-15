import { PayrollSettings, PayrollSummaryTotals } from '../types/payroll';
import { formatKRW } from '../utils/payrollCalculator';

interface SummaryCardsProps {
  totals: PayrollSummaryTotals;
  settings: PayrollSettings;
}

export function SummaryCards({ totals, settings }: SummaryCardsProps) {
  const activeGrossTotal =
    settings.netPayBasis === 'prorated'
      ? totals.totalProratedSalary
      : totals.totalBaseSalary;

  const netPayRatio =
    activeGrossTotal > 0 ? (totals.totalNetPay / activeGrossTotal) * 100 : 0;

  const proratedDiff = totals.totalProratedSalary - totals.totalBaseSalary;

  return (
    <section
      aria-label="급여 정산 요약 지표"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
    >
      {/* Card 1: 총 인원수 */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
        <p className="text-xs font-medium text-slate-500">총 정산 인원</p>
        <p className="mt-2.5 text-2xl sm:text-[26px] font-bold text-[#0F172A] tabular-nums tracking-tight">
          {totals.employeeCount.toLocaleString('ko-KR')}
          <span className="text-base font-semibold text-slate-500 ml-1">명</span>
        </p>
        <p className="mt-3 text-xs text-slate-500 tabular-nums">
          만근 {totals.fullAttendanceCount}명
          <span className="mx-1.5 text-slate-300" aria-hidden="true">
            ·
          </span>
          일할 정산 {totals.proratedCount}명
        </p>
      </div>

      {/* Card 2: 지급 총액 (일할 급여 합계) */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
        <p className="text-xs font-medium text-slate-500">
          지급 총액 (일할 급여 합계)
        </p>
        <p className="mt-2.5 text-2xl sm:text-[26px] font-bold text-[#0F172A] tabular-nums tracking-tight font-mono">
          {formatKRW(totals.totalProratedSalary)}
        </p>
        <p className="mt-3 text-xs text-slate-500 tabular-nums">
          기본급 총액 {formatKRW(totals.totalBaseSalary)}
          {proratedDiff !== 0 && (
            <>
              <span className="mx-1.5 text-slate-300" aria-hidden="true">
                ·
              </span>
              <span className={proratedDiff < 0 ? 'text-amber-700' : 'text-emerald-700'}>
                {proratedDiff > 0 ? '+' : ''}
                {formatKRW(proratedDiff)}
              </span>
            </>
          )}
        </p>
      </div>

      {/* Card 3: 공제 총액 합계 */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
        <p className="text-xs font-medium text-slate-500">공제 총액 합계</p>
        <p className="mt-2.5 text-2xl sm:text-[26px] font-bold text-slate-800 tabular-nums tracking-tight font-mono">
          {formatKRW(totals.totalDeduction)}
        </p>
        <p className="mt-3 text-xs text-slate-500 tabular-nums">
          4대보험 {formatKRW(totals.totalInsurance)}
          <span className="mx-1.5 text-slate-300" aria-hidden="true">
            ·
          </span>
          세금 {formatKRW(totals.totalTaxCombined)}
        </p>
      </div>

      {/* Card 4: 실수령액 총합계 */}
      <div className="bg-[#0F172A] border border-[#0F172A] rounded-xl p-5 flex flex-col justify-between text-white">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-slate-300">
            실수령액 총합계 ({settings.netPayBasis === 'prorated' ? '일할 기준' : '기본급 기준'})
          </p>
        </div>
        <p className="mt-2.5 text-2xl sm:text-[26px] font-bold text-emerald-400 tabular-nums tracking-tight font-mono">
          {formatKRW(totals.totalNetPay)}
        </p>
        <p className="mt-3 text-xs text-slate-300 tabular-nums">
          실수령률 {netPayRatio.toFixed(1)}%
          {totals.totalProratedNetPay !== totals.totalBaseNetPay && (
            <>
              <span className="mx-1.5 text-slate-600" aria-hidden="true">
                ·
              </span>
              {settings.netPayBasis === 'prorated'
                ? `기본급 기준 ${formatKRW(totals.totalBaseNetPay)}`
                : `일할 기준 ${formatKRW(totals.totalProratedNetPay)}`}
            </>
          )}
        </p>
      </div>
    </section>
  );
}
