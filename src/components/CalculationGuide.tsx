import { FolderDown, Users } from 'lucide-react';
import { PayrollSettings } from '../types/payroll';
import { INCOME_TAX_BRACKETS, SAMPLE_EMPLOYEES, formatKRW } from '../utils/payrollCalculator';

interface CalculationGuideProps {
  mode: 'criteria' | 'guide';
  settings: PayrollSettings;
  onDownloadSample: () => void;
  onLoadSampleAndGoLedger: () => void;
}

export function CalculationGuide({
  mode,
  settings,
  onDownloadSample,
  onLoadSampleAndGoLedger,
}: CalculationGuideProps) {
  if (mode === 'criteria') {
    return (
      <div className="space-y-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
            급여 및 4대보험·소득세 산출 기준표
          </h1>
          <p className="text-sm text-slate-600">
            급여정산 Pro에 적용된 모든 공제 산식과 근로소득 간이세액 근사 구간을 투명하게 확인할 수 있습니다.
          </p>
        </div>

        {/* Formula Matrix */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50">
            <h2 className="text-sm font-bold text-[#0F172A]">항목별 자동 계산 산식</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse min-w-[680px]">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 bg-white">
                  <th className="py-3 px-5 text-left w-44">정산 항목</th>
                  <th className="py-3 px-5 text-left">적용 산식</th>
                  <th className="py-3 px-5 text-left">현재 설정 상태</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="py-3.5 px-5 font-semibold text-[#0F172A]">일할 급여</td>
                  <td className="py-3.5 px-5 font-mono text-xs text-slate-700">
                    기본급 ÷ 해당월 기준 근무일수 × 실근무일수
                  </td>
                  <td className="py-3.5 px-5 text-slate-600 tabular-nums">
                    기준 {settings.standardWorkDays}일 · 1원 미만{' '}
                    {settings.roundingMode === 'floor' ? '절사' : '반올림'}
                  </td>
                </tr>
                <tr>
                  <td className="py-3.5 px-5 font-semibold text-[#0F172A]">국민연금</td>
                  <td className="py-3.5 px-5 font-mono text-xs text-slate-700">
                    산정 기준 급여 × 4.5%
                  </td>
                  <td className="py-3.5 px-5 text-slate-600">
                    {settings.insuranceBasis === 'base' ? '기본급 기준' : '일할 급여 기준'}
                  </td>
                </tr>
                <tr>
                  <td className="py-3.5 px-5 font-semibold text-[#0F172A]">건강보험</td>
                  <td className="py-3.5 px-5 font-mono text-xs text-slate-700">
                    산정 기준 급여 × 3.545%
                  </td>
                  <td className="py-3.5 px-5 text-slate-600">
                    {settings.insuranceBasis === 'base' ? '기본급 기준' : '일할 급여 기준'}
                  </td>
                </tr>
                <tr>
                  <td className="py-3.5 px-5 font-semibold text-[#0F172A]">고용보험</td>
                  <td className="py-3.5 px-5 font-mono text-xs text-slate-700">
                    산정 기준 급여 × 0.9%
                  </td>
                  <td className="py-3.5 px-5 text-slate-600">
                    {settings.insuranceBasis === 'base' ? '기본급 기준' : '일할 급여 기준'}
                  </td>
                </tr>
                <tr>
                  <td className="py-3.5 px-5 font-semibold text-[#0F172A]">
                    소득세 · 지방소득세
                  </td>
                  <td className="py-3.5 px-5 font-mono text-xs text-slate-700">
                    간이세액 구간별 누진 근사 + (선택 시 지방소득세 10%)
                  </td>
                  <td className="py-3.5 px-5 text-slate-600">
                    지방소득세 {settings.includeLocalTax ? '포함 (10%)' : '미포함'}
                  </td>
                </tr>
                <tr>
                  <td className="py-3.5 px-5 font-semibold text-[#0F172A]">실수령액</td>
                  <td className="py-3.5 px-5 font-mono text-xs text-slate-700">
                    지급 급여(일할 급여 또는 기본급) − 공제 합계
                  </td>
                  <td className="py-3.5 px-5 text-emerald-700 font-medium">
                    {settings.netPayBasis === 'prorated'
                      ? '일할 급여 반영 기준 (기본급 기준 병행 비교)'
                      : '기본급 기준 (일할 기준 병행 비교)'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Income Tax Bracket Table */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <h2 className="text-sm font-bold text-[#0F172A]">
              근로소득 간이세액 근사 구간표 (부양가족 1인 본인 기준)
            </h2>
            <span className="text-xs text-slate-500">
              월 과세급여 106만 원 이하 면세 적용
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse min-w-[600px]">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-3 px-5 text-left">월 과세 급여 구간</th>
                  <th className="py-3 px-5 text-right">구간 기본세액</th>
                  <th className="py-3 px-5 text-right">구간 초과 한계율</th>
                  <th className="py-3 px-5 text-left">산출 방식</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {INCOME_TAX_BRACKETS.map((bracket) => (
                  <tr key={bracket.label} className="hover:bg-slate-50">
                    <td className="py-3 px-5 font-medium text-[#0F172A] tabular-nums">
                      {bracket.label}
                    </td>
                    <td className="py-3 px-5 text-right font-mono tabular-nums text-slate-700">
                      {formatKRW(bracket.baseTax)}
                    </td>
                    <td className="py-3 px-5 text-right font-mono tabular-nums text-slate-700">
                      {(bracket.excessRate * 100).toFixed(1)}%
                    </td>
                    <td className="py-3 px-5 text-slate-600 text-xs">
                      {bracket.description}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
            직원 명부 엑셀(.xlsx) 업로드 가이드
          </h1>
          <p className="text-sm text-slate-600">
            사내 인사·근태 시스템에서 내려받은 엑셀 파일을 별도 가공 없이 그대로 업로드할 수 있습니다.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onDownloadSample}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <FolderDown className="w-4 h-4 text-slate-500" aria-hidden="true" />
            샘플 엑셀(.xlsx) 다운로드
          </button>
          <button
            type="button"
            onClick={onLoadSampleAndGoLedger}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0F172A] rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Users className="w-4 h-4 text-emerald-400" aria-hidden="true" />
            샘플 데이터로 바로 정산하기
          </button>
        </div>
      </div>

      {/* Excel Column Format Preview */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50">
          <h2 className="text-sm font-bold text-[#0F172A]">권장 엑셀 시트 구조 예시</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse min-w-[600px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-5 text-left">이름 (필수)</th>
                <th className="py-3 px-5 text-right">기본급 (필수)</th>
                <th className="py-3 px-5 text-center">근무일수 (필수)</th>
                <th className="py-3 px-5 text-left">부서 (선택)</th>
                <th className="py-3 px-5 text-left">직급 (선택)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {SAMPLE_EMPLOYEES.map((emp) => (
                <tr key={emp.id}>
                  <td className="py-3 px-5 font-medium text-[#0F172A]">{emp.name}</td>
                  <td className="py-3 px-5 text-right font-mono tabular-nums text-slate-700">
                    {emp.baseSalary.toLocaleString('ko-KR')}
                  </td>
                  <td className="py-3 px-5 text-center font-mono tabular-nums text-slate-700">
                    {emp.workDays}
                  </td>
                  <td className="py-3 px-5 text-slate-600">{emp.department}</td>
                  <td className="py-3 px-5 text-slate-600">{emp.position}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Automatic Cleaning Features */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
          <h3 className="text-sm font-bold text-[#0F172A]">01. 유연한 숫자 자동 정제</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            셀 값이 숫자가 아닌 텍스트(&ldquo;3,000,000&rdquo;, &ldquo;3,000,000원&rdquo;, &ldquo;22일&rdquo;, 앞뒤 공백 포함)여도 쉼표와 단위를 자동 제거하여 정확하게 계산합니다.
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
          <h3 className="text-sm font-bold text-[#0F172A]">02. 유사 컬럼명 자동 매칭</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            기본 열 이름(이름, 기본급, 근무일수) 외에도 &lsquo;성명&rsquo;, &lsquo;직원명&rsquo;, &lsquo;월 기본급&rsquo;, &lsquo;실근무일수&rsquo;, &lsquo;출근일수&rsquo; 등을 자동으로 인식합니다.
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
          <h3 className="text-sm font-bold text-[#0F172A]">03. 100% 브라우저 로컬 연산</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            업로드한 급여 엑셀 데이터는 외부 서버로 전송되지 않고 브라우저 메모리에서만 즉시 처리되어 민감한 급여 기밀이 안전하게 보호됩니다.
          </p>
        </div>
      </div>
    </div>
  );
}
