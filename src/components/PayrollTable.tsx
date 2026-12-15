import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  FileText,
  HelpCircle,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  CalculatedPayrollRow,
  PayrollSettings,
  PayrollSummaryTotals,
} from '../types/payroll';
import { formatKRW, formatPayrollMonthLabel } from '../utils/payrollCalculator';

type SortField =
  | 'name'
  | 'baseSalary'
  | 'workDays'
  | 'proratedSalary'
  | 'totalDeduction'
  | 'netPay';
type SortDirection = 'asc' | 'desc';
type AttendanceFilter = 'all' | 'prorated' | 'full';

interface PayrollTableProps {
  rows: CalculatedPayrollRow[];
  totals: PayrollSummaryTotals;
  settings: PayrollSettings;
  onSelectPayslip: (row: CalculatedPayrollRow) => void;
  onUpdateWorkDays: (id: string, workDays: number) => void;
  onDeleteEmployee: (id: string) => void;
  onOpenAddEmployee: () => void;
  onResetAll: () => void;
  onOpenCriteriaTab: () => void;
}

export function PayrollTable({
  rows,
  totals,
  settings,
  onSelectPayslip,
  onUpdateWorkDays,
  onDeleteEmployee,
  onOpenAddEmployee,
  onResetAll,
  onOpenCriteriaTab,
}: PayrollTableProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [attendanceFilter, setAttendanceFilter] = useState<AttendanceFilter>('all');
  const [sortField, setSortField] = useState<SortField | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [showTaxTooltip, setShowTaxTooltip] = useState(false);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      if (sortDirection === 'desc') {
        setSortDirection('asc');
      } else {
        setSortField(null);
      }
    } else {
      setSortField(field);
      setSortDirection(field === 'name' ? 'asc' : 'desc');
    }
  };

  const filteredAndSortedRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = rows.filter((row) => {
      const matchesFilter =
        attendanceFilter === 'all'
          ? true
          : attendanceFilter === 'prorated'
            ? row.isProrated
            : !row.isProrated;

      if (!matchesFilter) return false;
      if (!q) return true;
      return (
        row.name.toLowerCase().includes(q) ||
        (row.department ?? '').toLowerCase().includes(q) ||
        (row.position ?? '').toLowerCase().includes(q)
      );
    });

    if (!sortField) return filtered;

    return [...filtered].sort((a, b) => {
      if (sortField === 'name') {
        const cmp = a.name.localeCompare(b.name, 'ko-KR');
        return sortDirection === 'asc' ? cmp : -cmp;
      }
      const diff = a[sortField] - b[sortField];
      return sortDirection === 'asc' ? diff : -diff;
    });
  }, [rows, searchQuery, attendanceFilter, sortField, sortDirection]);

  const isFiltered = searchQuery.trim() !== '' || attendanceFilter !== 'all';

  const displayedTotals = useMemo(() => {
    if (!isFiltered) return totals;
    return filteredAndSortedRows.reduce<PayrollSummaryTotals>(
      (acc, row) => {
        acc.employeeCount += 1;
        if (row.isProrated) acc.proratedCount += 1;
        else acc.fullAttendanceCount += 1;
        acc.totalBaseSalary += row.baseSalary;
        acc.totalProratedSalary += row.proratedSalary;
        acc.totalNationalPension += row.nationalPension;
        acc.totalHealthInsurance += row.healthInsurance;
        acc.totalEmploymentInsurance += row.employmentInsurance;
        acc.totalInsurance += row.totalInsurance;
        acc.totalIncomeTax += row.incomeTax;
        acc.totalLocalIncomeTax += row.localIncomeTax;
        acc.totalTaxCombined += row.totalIncomeTax;
        acc.totalDeduction += row.totalDeduction;
        acc.totalProratedNetPay += row.proratedNetPay;
        acc.totalBaseNetPay += row.baseNetPay;
        acc.totalNetPay += row.netPay;
        return acc;
      },
      {
        employeeCount: 0,
        proratedCount: 0,
        fullAttendanceCount: 0,
        totalBaseSalary: 0,
        totalProratedSalary: 0,
        totalNationalPension: 0,
        totalHealthInsurance: 0,
        totalEmploymentInsurance: 0,
        totalInsurance: 0,
        totalIncomeTax: 0,
        totalLocalIncomeTax: 0,
        totalTaxCombined: 0,
        totalDeduction: 0,
        totalProratedNetPay: 0,
        totalBaseNetPay: 0,
        totalNetPay: 0,
      }
    );
  }, [filteredAndSortedRows, isFiltered, totals]);

  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />;
    }
    return sortDirection === 'asc' ? (
      <ArrowUp className="w-3.5 h-3.5 text-[#0F172A]" aria-hidden="true" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-[#0F172A]" aria-hidden="true" />
    );
  };

  return (
    <section
      aria-label="직원별 급여 정산 상세 표"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      {/* Table Header Toolbar */}
      <div className="p-4 sm:px-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <h2 className="text-base font-bold text-[#0F172A]">
            {formatPayrollMonthLabel(settings.payrollMonth)} 급여 정산 명세표
          </h2>
          <p className="text-xs text-slate-500">
            소정근로 {settings.standardWorkDays}일
            <span className="mx-1.5 text-slate-300" aria-hidden="true">
              ·
            </span>
            4대보험 {settings.insuranceBasis === 'base' ? '기본급' : '일할급여'} 기준
            <span className="mx-1.5 text-slate-300" aria-hidden="true">
              ·
            </span>
            1원 미만 {settings.roundingMode === 'floor' ? '절사' : '반올림'}
            <span className="mx-1.5 text-slate-300" aria-hidden="true">
              ·
            </span>
            근무일수는 표에서 바로 수정 가능
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Search Input */}
          <div className="relative flex-1 sm:flex-initial">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="이름·부서 검색"
              className="w-full sm:w-48 pl-9 pr-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#0F172A] focus:outline-none"
            />
          </div>

          {/* Segmented Attendance Filter */}
          <div className="flex items-center p-1 bg-slate-100 rounded-lg">
            {(
              [
                { id: 'all', label: `전체 ${totals.employeeCount}` },
                { id: 'prorated', label: `일할 ${totals.proratedCount}` },
                { id: 'full', label: `만근 ${totals.fullAttendanceCount}` },
              ] as { id: AttendanceFilter; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setAttendanceFilter(tab.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                  attendanceFilter === tab.id
                    ? 'bg-white text-[#0F172A] font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Add Employee Button */}
          <button
            type="button"
            onClick={onOpenAddEmployee}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0F172A] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            직원 추가
          </button>

          {/* Reset Table */}
          <button
            type="button"
            onClick={onResetAll}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            초기화
          </button>
        </div>
      </div>

      {/* Tax Approximation Info Popover Bar (toggleable) */}
      {showTaxTooltip && (
        <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600">
          <p className="leading-relaxed">
            <span className="font-semibold text-[#0F172A]">근로소득 간이세액 근사 기준:</span>{' '}
            월 과세급여 106만 원 이하는 0원이며, 106만~1,000만 원 초과 구간별 국세청 1인 가구 간이세액 근사 누진율을 적용합니다.
            {settings.includeLocalTax &&
              ' 현재 지방소득세(소득세의 10%)가 소득세 항목에 함께 합산되어 표시됩니다.'}
          </p>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenCriteriaTab}
              className="font-semibold text-emerald-700 hover:underline whitespace-nowrap cursor-pointer"
            >
              전체 구간표 보기
            </button>
            <button
              type="button"
              onClick={() => setShowTaxTooltip(false)}
              className="text-slate-500 hover:text-[#0F172A] whitespace-nowrap cursor-pointer"
            >
              닫기
            </button>
          </div>
        </div>
      )}

      {/* Horizontal Scroll Container */}
      <div className="overflow-x-auto payroll-scroll">
        <table className="w-full text-sm border-collapse min-w-[1160px]">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <th
                scope="col"
                className="sticky left-0 z-10 bg-slate-50 py-3 pl-5 pr-3 text-left whitespace-nowrap border-r border-slate-200/70"
              >
                <button
                  type="button"
                  onClick={() => handleSort('name')}
                  className="inline-flex items-center gap-1 hover:text-[#0F172A] cursor-pointer"
                >
                  <span>이름</span>
                  {renderSortIcon('name')}
                </button>
              </th>
              <th scope="col" className="py-3 px-3 text-right whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => handleSort('baseSalary')}
                  className="inline-flex items-center gap-1 hover:text-[#0F172A] cursor-pointer"
                >
                  <span>기본급</span>
                  {renderSortIcon('baseSalary')}
                </button>
              </th>
              <th scope="col" className="py-3 px-3 text-center whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => handleSort('workDays')}
                  className="inline-flex items-center gap-1 hover:text-[#0F172A] cursor-pointer"
                >
                  <span>근무일수</span>
                  {renderSortIcon('workDays')}
                </button>
              </th>
              <th scope="col" className="py-3 px-3 text-right whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => handleSort('proratedSalary')}
                  className="inline-flex items-center gap-1 hover:text-[#0F172A] cursor-pointer"
                >
                  <span>일할 급여</span>
                  {renderSortIcon('proratedSalary')}
                </button>
              </th>
              <th scope="col" className="py-3 px-3 text-right whitespace-nowrap">
                국민연금(4.5%)
              </th>
              <th scope="col" className="py-3 px-3 text-right whitespace-nowrap">
                건강보험(3.545%)
              </th>
              <th scope="col" className="py-3 px-3 text-right whitespace-nowrap">
                고용보험(0.9%)
              </th>
              <th scope="col" className="py-3 px-3 text-right whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => setShowTaxTooltip((prev) => !prev)}
                  className="inline-flex items-center gap-1 hover:text-[#0F172A] cursor-pointer"
                  title="소득세 간이세액 산출 기준 안내"
                >
                  <span>
                    {settings.includeLocalTax ? '소득세(지방세 포함)' : '소득세'}
                  </span>
                  <HelpCircle className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                </button>
              </th>
              <th scope="col" className="py-3 px-3 text-right whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => handleSort('totalDeduction')}
                  className="inline-flex items-center gap-1 hover:text-[#0F172A] cursor-pointer"
                >
                  <span>공제 합계</span>
                  {renderSortIcon('totalDeduction')}
                </button>
              </th>
              <th
                scope="col"
                className="py-3 px-3 text-right whitespace-nowrap text-[#0F172A]"
              >
                <button
                  type="button"
                  onClick={() => handleSort('netPay')}
                  className="inline-flex items-center gap-1 hover:text-emerald-700 cursor-pointer"
                >
                  <span>실수령액</span>
                  {renderSortIcon('netPay')}
                </button>
              </th>
              <th scope="col" className="py-3 pl-3 pr-5 text-center whitespace-nowrap">
                급여명세서
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {filteredAndSortedRows.length === 0 ? (
              <tr>
                <td colSpan={11} className="py-12 text-center text-sm text-slate-500">
                  검색 조건에 일치하는 직원이 없습니다.
                </td>
              </tr>
            ) : (
              filteredAndSortedRows.map((row) => (
                <tr
                  key={row.id}
                  className="group hover:bg-slate-50/90 transition-colors duration-100"
                >
                  {/* 이름 (sticky left) */}
                  <td className="sticky left-0 z-10 bg-white group-hover:bg-slate-50 py-3 pl-5 pr-3 border-r border-slate-100 whitespace-nowrap">
                    <div className="font-semibold text-[#0F172A]">{row.name}</div>
                    {(row.department || row.position) && (
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {[row.department, row.position].filter(Boolean).join(' · ')}
                      </div>
                    )}
                  </td>

                  {/* 기본급 */}
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                    {formatKRW(row.baseSalary)}
                  </td>

                  {/* 근무일수 (inline editable) */}
                  <td className="py-3 px-3 text-center whitespace-nowrap">
                    <div className="inline-flex items-center justify-center gap-1">
                      <input
                        type="number"
                        min={0}
                        max={31}
                        step={0.5}
                        aria-label={`${row.name} 근무일수`}
                        value={row.workDays}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value);
                          if (!Number.isNaN(val) && val >= 0 && val <= 31) {
                            onUpdateWorkDays(row.id, val);
                          }
                        }}
                        className={`w-14 text-center py-1 px-1.5 text-xs font-mono font-semibold tabular-nums rounded border transition-colors focus:outline-none focus:border-[#0F172A] ${
                          row.isProrated
                            ? 'bg-amber-50/70 border-amber-300 text-amber-900'
                            : 'bg-slate-50 border-slate-200 text-slate-800'
                        }`}
                      />
                      <span className="text-xs text-slate-400 tabular-nums">
                        /{row.standardWorkDays}일
                      </span>
                    </div>
                  </td>

                  {/* 일할 급여 */}
                  <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                    <div className="font-semibold text-[#0F172A]">
                      {formatKRW(row.proratedSalary)}
                    </div>
                    {row.isProrated && (
                      <div className="text-[11px] font-sans text-amber-700 mt-0.5">
                        일할 적용
                      </div>
                    )}
                  </td>

                  {/* 국민연금 */}
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                    {formatKRW(row.nationalPension)}
                  </td>

                  {/* 건강보험 */}
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                    {formatKRW(row.healthInsurance)}
                  </td>

                  {/* 고용보험 */}
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                    {formatKRW(row.employmentInsurance)}
                  </td>

                  {/* 소득세 */}
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                    <div>{formatKRW(row.totalIncomeTax)}</div>
                    {settings.includeLocalTax && row.localIncomeTax > 0 && (
                      <div className="text-[11px] font-sans text-slate-400 mt-0.5 tabular-nums">
                        소득 {row.incomeTax.toLocaleString('ko-KR')} + 지방{' '}
                        {row.localIncomeTax.toLocaleString('ko-KR')}
                      </div>
                    )}
                  </td>

                  {/* 공제 합계 */}
                  <td className="py-3 px-3 text-right font-mono tabular-nums font-medium text-slate-800 whitespace-nowrap">
                    {formatKRW(row.totalDeduction)}
                  </td>

                  {/* 실수령액 */}
                  <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                    <div className="font-bold text-emerald-700">
                      {formatKRW(row.netPay)}
                    </div>
                    {row.isProrated && (
                      <div className="text-[11px] font-sans text-slate-400 mt-0.5 tabular-nums">
                        {settings.netPayBasis === 'prorated'
                          ? `기본급 기준 ${formatKRW(row.baseNetPay)}`
                          : `일할 기준 ${formatKRW(row.proratedNetPay)}`}
                      </div>
                    )}
                  </td>

                  {/* 명세서 보기 + 삭제 */}
                  <td className="py-3 pl-3 pr-5 text-center whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onSelectPayslip(row)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0F172A] bg-slate-100 hover:bg-[#0F172A] hover:text-white rounded-md transition-colors duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]"
                      >
                        <FileText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        명세서 보기
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteEmployee(row.id)}
                        aria-label={`${row.name} 행 삭제`}
                        title="행 삭제"
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>

          {/* Fixed Summary Total Row */}
          <tfoot>
            <tr className="bg-[#0F172A] text-white font-semibold border-t-2 border-[#0F172A]">
              <td className="sticky left-0 z-10 bg-[#0F172A] py-3.5 pl-5 pr-3 text-left whitespace-nowrap border-r border-slate-800">
                <span>{isFiltered ? '조회 합계' : '전체 합계'}</span>
                <span className="ml-1.5 text-xs font-normal text-slate-300 tabular-nums">
                  ({displayedTotals.employeeCount}명)
                </span>
              </td>
              <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-200 whitespace-nowrap">
                {formatKRW(displayedTotals.totalBaseSalary)}
              </td>
              <td className="py-3.5 px-3 text-center text-xs font-normal text-slate-300 whitespace-nowrap tabular-nums">
                기준 {settings.standardWorkDays}일
              </td>
              <td className="py-3.5 px-3 text-right font-mono tabular-nums text-white whitespace-nowrap">
                {formatKRW(displayedTotals.totalProratedSalary)}
              </td>
              <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-300 whitespace-nowrap">
                {formatKRW(displayedTotals.totalNationalPension)}
              </td>
              <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-300 whitespace-nowrap">
                {formatKRW(displayedTotals.totalHealthInsurance)}
              </td>
              <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-300 whitespace-nowrap">
                {formatKRW(displayedTotals.totalEmploymentInsurance)}
              </td>
              <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-300 whitespace-nowrap">
                {formatKRW(displayedTotals.totalTaxCombined)}
              </td>
              <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-200 whitespace-nowrap">
                {formatKRW(displayedTotals.totalDeduction)}
              </td>
              <td className="py-3.5 px-3 text-right font-mono tabular-nums text-emerald-400 font-bold whitespace-nowrap">
                {formatKRW(displayedTotals.totalNetPay)}
              </td>
              <td className="py-3.5 pl-3 pr-5 text-center text-xs font-normal text-slate-400 whitespace-nowrap">
                정산 완료
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}
