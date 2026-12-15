import { Calendar, SlidersHorizontal } from 'lucide-react';
import {
  InsuranceBasis,
  NetPayBasis,
  PayrollSettings,
  RoundingMode,
} from '../types/payroll';

interface ControlBarProps {
  settings: PayrollSettings;
  onUpdateSettings: (patch: Partial<PayrollSettings>) => void;
}

export function ControlBar({ settings, onUpdateSettings }: ControlBarProps) {
  const handleWorkDaysChange = (raw: string) => {
    const parsed = parseInt(raw, 10);
    if (Number.isNaN(parsed)) return;
    const clamped = Math.max(1, Math.min(31, parsed));
    onUpdateSettings({ standardWorkDays: clamped });
  };

  return (
    <section
      aria-label="급여 정산 기준 설정"
      className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5"
    >
      <div className="flex items-center justify-between gap-4 pb-3.5 mb-4 border-b border-slate-100">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
          <SlidersHorizontal className="w-4 h-4 text-slate-500" aria-hidden="true" />
          <span>정산 산식 및 근무일수 설정</span>
        </div>
        <p className="text-xs text-slate-500 hidden sm:block">
          설정 변경 시 전 직원의 급여·공제·실수령액이 실시간 재계산됩니다
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 items-end">
        {/* 귀속연월 */}
        <div className="space-y-1.5">
          <label
            htmlFor="payroll-month-input"
            className="block text-xs font-medium text-slate-600"
          >
            귀속연월
          </label>
          <div className="relative">
            <Calendar
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="payroll-month-input"
              type="month"
              value={settings.payrollMonth}
              onChange={(e) => onUpdateSettings({ payrollMonth: e.target.value })}
              className="w-full pl-9 pr-3 py-2 text-sm font-medium text-[#0F172A] bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0F172A] focus:outline-none tabular-nums"
            />
          </div>
        </div>

        {/* 해당월 기준 근무일수 (소정근로일수) */}
        <div className="space-y-1.5">
          <label
            htmlFor="standard-work-days"
            className="block text-xs font-medium text-slate-600"
          >
            해당월 기준 근무일수
          </label>
          <div className="flex items-center bg-slate-50 border border-slate-200 rounded-lg focus-within:bg-white focus-within:border-[#0F172A]">
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({
                  standardWorkDays: Math.max(1, settings.standardWorkDays - 1),
                })
              }
              aria-label="기준 근무일수 1일 감소"
              className="px-3 py-2 text-sm font-semibold text-slate-600 hover:text-[#0F172A] hover:bg-slate-100 rounded-l-lg cursor-pointer transition-colors"
            >
              −
            </button>
            <input
              id="standard-work-days"
              type="number"
              min={1}
              max={31}
              value={settings.standardWorkDays}
              onChange={(e) => handleWorkDaysChange(e.target.value)}
              className="w-full text-center py-2 text-sm font-semibold text-[#0F172A] bg-transparent focus:outline-none tabular-nums"
            />
            <span className="text-xs text-slate-500 pr-1 shrink-0">일</span>
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({
                  standardWorkDays: Math.min(31, settings.standardWorkDays + 1),
                })
              }
              aria-label="기준 근무일수 1일 증가"
              className="px-3 py-2 text-sm font-semibold text-slate-600 hover:text-[#0F172A] hover:bg-slate-100 rounded-r-lg cursor-pointer transition-colors"
            >
              +
            </button>
          </div>
        </div>

        {/* 4대보험 산정 기준 */}
        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-slate-600">
            4대보험 산정 기준
          </span>
          <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-lg">
            {(
              [
                { value: 'base', label: '기본급' },
                { value: 'prorated', label: '일할급여' },
              ] as { value: InsuranceBasis; label: string }[]
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onUpdateSettings({ insuranceBasis: opt.value })}
                className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  settings.insuranceBasis === opt.value
                    ? 'bg-white text-[#0F172A] font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* 실수령액 산정 기준 */}
        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-slate-600">
            실수령액 표시 기준
          </span>
          <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-lg">
            {(
              [
                { value: 'prorated', label: '일할기준' },
                { value: 'base', label: '기본급기준' },
              ] as { value: NetPayBasis; label: string }[]
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onUpdateSettings({ netPayBasis: opt.value })}
                className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  settings.netPayBasis === opt.value
                    ? 'bg-white text-[#0F172A] font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* 지방소득세(10%) 반영 */}
        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-slate-600">
            지방소득세 (소득세 10%)
          </span>
          <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => onUpdateSettings({ includeLocalTax: true })}
              className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                settings.includeLocalTax
                  ? 'bg-white text-[#0F172A] font-semibold shadow-xs'
                  : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              포함
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ includeLocalTax: false })}
              className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                !settings.includeLocalTax
                  ? 'bg-white text-[#0F172A] font-semibold shadow-xs'
                  : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              미포함
            </button>
          </div>
        </div>

        {/* 원 단위 처리 */}
        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-slate-600">
            1원 미만 처리
          </span>
          <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-lg">
            {(
              [
                { value: 'floor', label: '절사' },
                { value: 'round', label: '반올림' },
              ] as { value: RoundingMode; label: string }[]
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onUpdateSettings({ roundingMode: opt.value })}
                className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  settings.roundingMode === opt.value
                    ? 'bg-white text-[#0F172A] font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
