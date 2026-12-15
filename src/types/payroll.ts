export interface EmployeeInput {
  id: string;
  name: string;
  baseSalary: number;
  workDays: number;
  department?: string;
  position?: string;
}

export type InsuranceBasis = 'base' | 'prorated';
export type NetPayBasis = 'prorated' | 'base';
export type RoundingMode = 'floor' | 'round';

export interface PayrollSettings {
  payrollMonth: string; // Format: YYYY-MM
  standardWorkDays: number; // Default: 22
  insuranceBasis: InsuranceBasis; // Default: 'base'
  netPayBasis: NetPayBasis; // Default: 'prorated'
  includeLocalTax: boolean; // Default: true (10% of income tax)
  roundingMode: RoundingMode; // Default: 'floor' (1원 미만 절사)
  companyName: string;
}

export interface CalculatedPayrollRow {
  id: string;
  name: string;
  department?: string;
  position?: string;
  baseSalary: number;
  workDays: number;
  standardWorkDays: number;
  isProrated: boolean;
  proratedSalary: number;
  insuranceBase: number;
  taxableBase: number;
  nationalPension: number;
  healthInsurance: number;
  employmentInsurance: number;
  incomeTax: number;
  localIncomeTax: number;
  totalIncomeTax: number;
  taxBracketLabel: string;
  totalInsurance: number;
  totalDeduction: number;
  proratedNetPay: number;
  baseNetPay: number;
  netPay: number;
}

export interface PayrollSummaryTotals {
  employeeCount: number;
  proratedCount: number;
  fullAttendanceCount: number;
  totalBaseSalary: number;
  totalProratedSalary: number;
  totalNationalPension: number;
  totalHealthInsurance: number;
  totalEmploymentInsurance: number;
  totalInsurance: number;
  totalIncomeTax: number;
  totalLocalIncomeTax: number;
  totalTaxCombined: number;
  totalDeduction: number;
  totalProratedNetPay: number;
  totalBaseNetPay: number;
  totalNetPay: number;
}

export interface ExcelParseResult {
  employees: EmployeeInput[];
  warnings: string[];
  fileName: string;
}
