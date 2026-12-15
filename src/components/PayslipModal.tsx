import { useEffect, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Printer,
  X,
} from 'lucide-react';
import { CalculatedPayrollRow, PayrollSettings } from '../types/payroll';
import { formatKRW, formatPayrollMonthLabel } from '../utils/payrollCalculator';

interface PayslipModalProps {
  row: CalculatedPayrollRow | null;
  allRows: CalculatedPayrollRow[];
  settings: PayrollSettings;
  onClose: () => void;
  onSelectRow: (row: CalculatedPayrollRow) => void;
  onUpdateCompanyName: (name: string) => void;
}

export function PayslipModal({
  row,
  allRows,
  settings,
  onClose,
  onSelectRow,
  onUpdateCompanyName,
}: PayslipModalProps) {
  const [copied, setCopied] = useState(false);

  const currentIndex = row ? allRows.findIndex((r) => r.id === row.id) : -1;
  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex >= 0 && currentIndex < allRows.length - 1;

  useEffect(() => {
    if (!row) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft' && hasPrev) {
        onSelectRow(allRows[currentIndex - 1]);
      } else if (e.key === 'ArrowRight' && hasNext) {
        onSelectRow(allRows[currentIndex + 1]);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [row, allRows, currentIndex, hasPrev, hasNext, onClose, onSelectRow]);

  useEffect(() => {
    setCopied(false);
  }, [row?.id]);

  if (!row) return null;

  const monthLabel = formatPayrollMonthLabel(settings.payrollMonth);
  const grossPay =
    settings.netPayBasis === 'prorated' ? row.proratedSalary : row.baseSalary;

  const buildPlainTextSummary = () => {
    const lines = [
      `[${settings.companyName || '급여명세서'}] ${monthLabel} 급여명세서`,
      `----------------------------------------`,
      `성명: ${row.name}${row.department ? ` (${row.department}${row.position ? ` / ${row.position}` : ''})` : ''}`,
      `근무일수: ${row.workDays}일 / 기준 ${row.standardWorkDays}일${row.isProrated ? ' (일할 계산 적용)' : ' (만근)'}`,
      ``,
      `[지급 내역]`,
      `- 월 기본급: ${formatKRW(row.baseSalary)}`,
      `- 일할 적용 급여: ${formatKRW(row.proratedSalary)}`,
      `=> 지급 합계(${settings.netPayBasis === 'prorated' ? '일할 기준' : '기본급 기준'}): ${formatKRW(grossPay)}`,
      ``,
      `[공제 내역] (${settings.insuranceBasis === 'base' ? '기본급' : '일할급여'} 기준 4대보험)`,
      `- 국민연금 (4.5%): ${formatKRW(row.nationalPension)}`,
      `- 건강보험 (3.545%): ${formatKRW(row.healthInsurance)}`,
      `- 고용보험 (0.9%): ${formatKRW(row.employmentInsurance)}`,
      `- 근로소득세 (${row.taxBracketLabel}): ${formatKRW(row.incomeTax)}`,
    ];

    if (settings.includeLocalTax) {
      lines.push(`- 지방소득세 (소득세 10%): ${formatKRW(row.localIncomeTax)}`);
    }

    lines.push(
      `=> 공제 합계: ${formatKRW(row.totalDeduction)}`,
      ``,
      `========================================`,
      `실수령액 (차인지급액): ${formatKRW(row.netPay)}`,
      row.isProrated
        ? `(참고: 기본급 만근 기준 실수령액 ${formatKRW(row.baseNetPay)})`
        : '',
      `========================================`
    );

    return lines.filter(Boolean).join('\n');
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildPlainTextSummary());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback copy via textarea
      const textarea = document.createElement('textarea');
      textarea.value = buildPlainTextSummary();
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${row.name} 급여명세서`}
      className="print-only-root fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 sm:p-6 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="print-payslip-sheet w-full max-w-2xl bg-white rounded-xl border border-slate-200 shadow-2xl overflow-hidden my-auto">
        {/* Modal Action Toolbar (hidden when printing) */}
        <div className="no-print px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={!hasPrev}
              onClick={() => hasPrev && onSelectRow(allRows[currentIndex - 1])}
              aria-label="이전 직원 명세서"
              className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2 text-xs font-medium text-slate-600 tabular-nums">
              {currentIndex + 1} / {allRows.length}
            </span>
            <button
              type="button"
              disabled={!hasNext}
              onClick={() => hasNext && onSelectRow(allRows[currentIndex + 1])}
              aria-label="다음 직원 명세서"
              className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                  <span className="text-emerald-700">복사 완료</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>텍스트 복사</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0F172A] hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>인쇄 / PDF 저장</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="명세서 모달 닫기"
              className="p-1.5 text-slate-500 hover:text-[#0F172A] hover:bg-slate-200/70 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Official Payslip Document Body */}
        <div className="p-6 sm:p-8 space-y-6">
          {/* Payslip Header */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b-2 border-[#0F172A]">
            <div>
              <p className="text-xs font-medium text-slate-500">
                {monthLabel} 귀속 근로소득
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-widest text-[#0F172A]">
                급 여 명 세 서
              </h2>
            </div>

            <div className="sm:text-right space-y-1">
              <div className="no-print flex items-center sm:justify-end gap-1.5">
                <label htmlFor="payslip-company-name" className="sr-only">
                  회사명
                </label>
                <input
                  id="payslip-company-name"
                  type="text"
                  value={settings.companyName}
                  onChange={(e) => onUpdateCompanyName(e.target.value)}
                  placeholder="회사명 입력"
                  className="text-sm font-semibold text-[#0F172A] sm:text-right bg-slate-50 border border-slate-200 rounded px-2 py-1 focus:bg-white focus:border-[#0F172A] focus:outline-none w-48"
                />
              </div>
              <p className="hidden print:block text-sm font-bold text-[#0F172A]">
                {settings.companyName}
              </p>
              <p className="text-xs text-slate-500 tabular-nums">
                산정 기준일수: {row.standardWorkDays}일 · 1원 미만{' '}
                {settings.roundingMode === 'floor' ? '절사' : '반올림'}
              </p>
            </div>
          </div>

          {/* Employee Metadata Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-y-3 gap-x-4 py-3.5 px-4 bg-slate-50 rounded-lg border border-slate-200/80 text-sm">
            <div>
              <p className="text-[11px] text-slate-500">성명</p>
              <p className="font-bold text-[#0F172A] mt-0.5">{row.name}</p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">소속 / 직급</p>
              <p className="font-medium text-slate-800 mt-0.5">
                {[row.department, row.position].filter(Boolean).join(' · ') || '-'}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">실근무일수</p>
              <p className="font-semibold text-[#0F172A] mt-0.5 tabular-nums">
                {row.workDays}일 / {row.standardWorkDays}일
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">정산 구분</p>
              <p className="font-medium text-slate-800 mt-0.5">
                {row.isProrated ? '일할 계산 적용' : '소정근로 만근'}
              </p>
            </div>
          </div>

          {/* Payment & Deduction Two-Column Ledger */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* 지급 내역 */}
            <div className="border border-slate-200 rounded-lg overflow-hidden flex flex-col justify-between">
              <div>
                <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                  <h3 className="text-xs font-bold text-[#0F172A]">지급 내역</h3>
                  <span className="text-[11px] text-slate-500">단위: 원</span>
                </div>
                <dl className="divide-y divide-slate-100 text-sm">
                  <div className="px-4 py-3 flex items-center justify-between gap-2">
                    <dt className="text-slate-600">월 기본급</dt>
                    <dd className="font-mono tabular-nums font-medium text-slate-900">
                      {formatKRW(row.baseSalary)}
                    </dd>
                  </div>
                  <div className="px-4 py-3 flex items-start justify-between gap-2">
                    <dt className="text-slate-600">
                      <div>일할 산정 급여</div>
                      <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                        기본급 ÷ {row.standardWorkDays}일 × {row.workDays}일
                      </div>
                    </dt>
                    <dd className="font-mono tabular-nums font-semibold text-[#0F172A]">
                      {formatKRW(row.proratedSalary)}
                    </dd>
                  </div>
                  {row.isProrated && (
                    <div className="px-4 py-2.5 flex items-center justify-between gap-2 bg-amber-50/40">
                      <dt className="text-xs text-amber-900">기본급 대비 일할 차액</dt>
                      <dd className="text-xs font-mono tabular-nums font-medium text-amber-900">
                        {row.proratedSalary - row.baseSalary > 0 ? '+' : ''}
                        {formatKRW(row.proratedSalary - row.baseSalary)}
                      </dd>
                    </div>
                  )}
                </dl>
              </div>

              <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
                <span className="text-xs font-bold text-[#0F172A]">
                  지급 합계 ({settings.netPayBasis === 'prorated' ? '일할' : '기본급'})
                </span>
                <span className="font-mono tabular-nums text-sm font-bold text-[#0F172A]">
                  {formatKRW(grossPay)}
                </span>
              </div>
            </div>

            {/* 공제 내역 */}
            <div className="border border-slate-200 rounded-lg overflow-hidden flex flex-col justify-between">
              <div>
                <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                  <h3 className="text-xs font-bold text-[#0F172A]">공제 내역</h3>
                  <span className="text-[11px] text-slate-500">
                    보험기준: {settings.insuranceBasis === 'base' ? '기본급' : '일할급여'}
                  </span>
                </div>
                <dl className="divide-y divide-slate-100 text-sm">
                  <div className="px-4 py-2.5 flex items-center justify-between gap-2">
                    <dt className="text-slate-600">국민연금 (4.5%)</dt>
                    <dd className="font-mono tabular-nums text-slate-900">
                      {formatKRW(row.nationalPension)}
                    </dd>
                  </div>
                  <div className="px-4 py-2.5 flex items-center justify-between gap-2">
                    <dt className="text-slate-600">건강보험 (3.545%)</dt>
                    <dd className="font-mono tabular-nums text-slate-900">
                      {formatKRW(row.healthInsurance)}
                    </dd>
                  </div>
                  <div className="px-4 py-2.5 flex items-center justify-between gap-2">
                    <dt className="text-slate-600">고용보험 (0.9%)</dt>
                    <dd className="font-mono tabular-nums text-slate-900">
                      {formatKRW(row.employmentInsurance)}
                    </dd>
                  </div>
                  <div className="px-4 py-2.5 flex items-start justify-between gap-2">
                    <dt className="text-slate-600">
                      <div>근로소득세</div>
                      <div className="text-[11px] text-slate-400">
                        {row.taxBracketLabel}
                      </div>
                    </dt>
                    <dd className="font-mono tabular-nums text-slate-900">
                      {formatKRW(row.incomeTax)}
                    </dd>
                  </div>
                  {settings.includeLocalTax && (
                    <div className="px-4 py-2.5 flex items-center justify-between gap-2">
                      <dt className="text-slate-600">지방소득세 (소득세 10%)</dt>
                      <dd className="font-mono tabular-nums text-slate-900">
                        {formatKRW(row.localIncomeTax)}
                      </dd>
                    </div>
                  )}
                </dl>
              </div>

              <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
                <span className="text-xs font-bold text-[#0F172A]">공제 합계</span>
                <span className="font-mono tabular-nums text-sm font-bold text-slate-900">
                  {formatKRW(row.totalDeduction)}
                </span>
              </div>
            </div>
          </div>

          {/* Net Pay Summary Box */}
          <div className="p-5 rounded-xl bg-[#0F172A] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs text-slate-300">
                차인지급액 (실수령액 ·{' '}
                {settings.netPayBasis === 'prorated' ? '일할 급여 기준' : '기본급 기준'})
              </p>
              {row.isProrated && (
                <p className="mt-1 text-xs text-slate-400 tabular-nums">
                  {settings.netPayBasis === 'prorated'
                    ? `참고: 기본급 기준 실수령액 ${formatKRW(row.baseNetPay)}`
                    : `참고: 일할 급여 기준 실수령액 ${formatKRW(row.proratedNetPay)}`}
                </p>
              )}
            </div>
            <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-emerald-400">
              {formatKRW(row.netPay)}
            </p>
          </div>

          {/* Legal / Formula Footnote */}
          <p className="text-[11px] text-slate-500 leading-relaxed pt-2 border-t border-slate-100">
            본 급여명세서는 입력된 기본급 및 근무일수, 법정 4대보험 요율(국민연금 4.5%, 건강보험 3.545%, 고용보험 0.9%) 및 국세청 근로소득 간이세액 근사 기준에 따라 산출되었습니다.
          </p>
        </div>
      </div>
    </div>
  );
}
