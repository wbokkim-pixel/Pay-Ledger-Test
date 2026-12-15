import {
  CalculatedPayrollRow,
  EmployeeInput,
  PayrollSettings,
  PayrollSummaryTotals,
  RoundingMode,
} from '../types/payroll';

export const INSURANCE_RATES = {
  nationalPension: 0.045, // 4.5%
  healthInsurance: 0.03545, // 3.545%
  employmentInsurance: 0.009, // 0.9%
  localIncomeTaxRate: 0.1, // 소득세의 10%
} as const;

export interface TaxBracketDefinition {
  min: number;
  max: number | null;
  baseTax: number;
  excessRate: number;
  label: string;
  description: string;
}

/**
 * 국세청 근로소득 간이세액표(부양가족 1인 본인 기준) 근사 누진 구간표
 * 월 과세급여 106만 원 이하 면세(0원), 구간별 한계세율 적용
 */
export const INCOME_TAX_BRACKETS: TaxBracketDefinition[] = [
  {
    min: 0,
    max: 1_060_000,
    baseTax: 0,
    excessRate: 0,
    label: '106만 원 이하',
    description: '면세 구간 (0원)',
  },
  {
    min: 1_060_000,
    max: 1_500_000,
    baseTax: 0,
    excessRate: 0.025,
    label: '106만 ~ 150만 원',
    description: '초과액 × 2.5%',
  },
  {
    min: 1_500_000,
    max: 2_000_000,
    baseTax: 11_000,
    excessRate: 0.035,
    label: '150만 ~ 200만 원',
    description: '11,000원 + 초과액 × 3.5%',
  },
  {
    min: 2_000_000,
    max: 3_000_000,
    baseTax: 28_500,
    excessRate: 0.056,
    label: '200만 ~ 300만 원',
    description: '28,500원 + 초과액 × 5.6%',
  },
  {
    min: 3_000_000,
    max: 4_000_000,
    baseTax: 84_500,
    excessRate: 0.125,
    label: '300만 ~ 400만 원',
    description: '84,500원 + 초과액 × 12.5%',
  },
  {
    min: 4_000_000,
    max: 5_000_000,
    baseTax: 209_500,
    excessRate: 0.14,
    label: '400만 ~ 500만 원',
    description: '209,500원 + 초과액 × 14.0%',
  },
  {
    min: 5_000_000,
    max: 7_000_000,
    baseTax: 349_500,
    excessRate: 0.185,
    label: '500만 ~ 700만 원',
    description: '349,500원 + 초과액 × 18.5%',
  },
  {
    min: 7_000_000,
    max: 10_000_000,
    baseTax: 719_500,
    excessRate: 0.255,
    label: '700만 ~ 1,000만 원',
    description: '719,500원 + 초과액 × 25.5%',
  },
  {
    min: 10_000_000,
    max: null,
    baseTax: 1_484_500,
    excessRate: 0.35,
    label: '1,000만 원 초과',
    description: '1,484,500원 + 초과액 × 35.0%',
  },
];

export const SAMPLE_EMPLOYEES: EmployeeInput[] = [
  {
    id: 'sample-1',
    name: '김철수',
    baseSalary: 3_000_000,
    workDays: 22,
    department: '경영지원팀',
    position: '과장',
  },
  {
    id: 'sample-2',
    name: '이영희',
    baseSalary: 2_800_000,
    workDays: 20,
    department: '재무회계팀',
    position: '대리',
  },
  {
    id: 'sample-3',
    name: '박민수',
    baseSalary: 4_200_000,
    workDays: 22,
    department: '플랫폼개발팀',
    position: '팀장',
  },
  {
    id: 'sample-4',
    name: '정수진',
    baseSalary: 3_500_000,
    workDays: 18,
    department: '브랜드마케팅팀',
    position: '대리',
  },
  {
    id: 'sample-5',
    name: '최동현',
    baseSalary: 2_450_000,
    workDays: 22,
    department: '기업영업팀',
    position: '사원',
  },
];

export function getDefaultPayrollMonth(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export const DEFAULT_PAYROLL_SETTINGS: PayrollSettings = {
  payrollMonth: getDefaultPayrollMonth(),
  standardWorkDays: 22,
  insuranceBasis: 'base',
  netPayBasis: 'prorated',
  includeLocalTax: true,
  roundingMode: 'floor',
  companyName: '(주)한빛엔터프라이즈',
};

export function applyRounding(value: number, mode: RoundingMode): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return mode === 'floor' ? Math.floor(value) : Math.round(value);
}

export function calculateSimplifiedIncomeTax(
  monthlyTaxablePay: number,
  roundingMode: RoundingMode
): { tax: number; bracketLabel: string } {
  if (!Number.isFinite(monthlyTaxablePay) || monthlyTaxablePay <= 1_060_000) {
    return { tax: 0, bracketLabel: INCOME_TAX_BRACKETS[0].label };
  }

  for (const bracket of INCOME_TAX_BRACKETS) {
    const withinUpper = bracket.max === null || monthlyTaxablePay <= bracket.max;
    if (monthlyTaxablePay > bracket.min && withinUpper) {
      const rawTax =
        bracket.baseTax + (monthlyTaxablePay - bracket.min) * bracket.excessRate;
      return {
        tax: applyRounding(rawTax, roundingMode),
        bracketLabel: bracket.label,
      };
    }
  }

  return { tax: 0, bracketLabel: INCOME_TAX_BRACKETS[0].label };
}

export function calculateEmployeePayroll(
  employee: EmployeeInput,
  settings: PayrollSettings
): CalculatedPayrollRow {
  const safeStandardDays = Math.max(1, Math.min(31, Math.round(settings.standardWorkDays) || 22));
  const safeBaseSalary = Math.max(0, employee.baseSalary);
  const safeWorkDays = Math.max(0, employee.workDays);

  // 일할 급여 = 기본급 ÷ 해당월 기준 근무일수 × 실근무일수
  const proratedSalary =
    safeWorkDays === safeStandardDays
      ? applyRounding(safeBaseSalary, settings.roundingMode)
      : applyRounding((safeBaseSalary / safeStandardDays) * safeWorkDays, settings.roundingMode);

  // 4대보험 산정 기준 (기본: 기본급 기준 / 선택: 일할 급여 기준)
  const insuranceBase =
    settings.insuranceBasis === 'base' ? safeBaseSalary : proratedSalary;

  const nationalPension = applyRounding(
    insuranceBase * INSURANCE_RATES.nationalPension,
    settings.roundingMode
  );
  const healthInsurance = applyRounding(
    insuranceBase * INSURANCE_RATES.healthInsurance,
    settings.roundingMode
  );
  const employmentInsurance = applyRounding(
    insuranceBase * INSURANCE_RATES.employmentInsurance,
    settings.roundingMode
  );

  // 소득세 과세 기준 급여 (실수령액 기준과 연동)
  const taxableBase =
    settings.netPayBasis === 'prorated' ? proratedSalary : safeBaseSalary;

  const { tax: incomeTax, bracketLabel } = calculateSimplifiedIncomeTax(
    taxableBase,
    settings.roundingMode
  );
  const localIncomeTax = settings.includeLocalTax
    ? applyRounding(incomeTax * INSURANCE_RATES.localIncomeTaxRate, settings.roundingMode)
    : 0;

  const totalIncomeTax = incomeTax + localIncomeTax;
  const totalInsurance = nationalPension + healthInsurance + employmentInsurance;
  const totalDeduction = totalInsurance + totalIncomeTax;

  const proratedNetPay = Math.max(0, proratedSalary - totalDeduction);
  const baseNetPay = Math.max(0, safeBaseSalary - totalDeduction);
  const netPay = settings.netPayBasis === 'prorated' ? proratedNetPay : baseNetPay;

  return {
    id: employee.id,
    name: employee.name,
    department: employee.department,
    position: employee.position,
    baseSalary: safeBaseSalary,
    workDays: safeWorkDays,
    standardWorkDays: safeStandardDays,
    isProrated: safeWorkDays !== safeStandardDays,
    proratedSalary,
    insuranceBase,
    taxableBase,
    nationalPension,
    healthInsurance,
    employmentInsurance,
    incomeTax,
    localIncomeTax,
    totalIncomeTax,
    taxBracketLabel: bracketLabel,
    totalInsurance,
    totalDeduction,
    proratedNetPay,
    baseNetPay,
    netPay,
  };
}

export function calculateAllPayrolls(
  employees: EmployeeInput[],
  settings: PayrollSettings
): { rows: CalculatedPayrollRow[]; totals: PayrollSummaryTotals } {
  const rows = employees.map((emp) => calculateEmployeePayroll(emp, settings));

  const totals = rows.reduce<PayrollSummaryTotals>(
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

  return { rows, totals };
}

export function formatKRW(amount: number): string {
  return `${Math.round(amount).toLocaleString('ko-KR')}원`;
}

export function formatNumber(amount: number): string {
  return Math.round(amount).toLocaleString('ko-KR');
}

export function formatPayrollMonthLabel(yyyyMm: string): string {
  const [year, month] = yyyyMm.split('-');
  if (!year || !month) return yyyyMm;
  return `${year}년 ${Number(month)}월`;
}
