import * as XLSX from 'xlsx';
import {
  CalculatedPayrollRow,
  EmployeeInput,
  ExcelParseResult,
  PayrollSettings,
  PayrollSummaryTotals,
} from '../types/payroll';
import { SAMPLE_EMPLOYEES, formatPayrollMonthLabel } from './payrollCalculator';

const HEADER_ALIASES = {
  name: ['이름', '성명', '직원명', '사원명', '근로자명', 'name'],
  baseSalary: ['기본급', '월기본급', '월급', '급여', '기준급여', 'basesalary', 'salary'],
  workDays: ['근무일수', '실근무일수', '출근일수', '근로일수', '근무일', 'workdays', 'days'],
  department: ['부서', '부서명', '팀', '소속', 'department'],
  position: ['직급', '직위', '직책', 'position'],
} as const;

function normalizeHeader(raw: unknown): string {
  return String(raw ?? '')
    .trim()
    .replace(/\s+/g, '')
    .replace(/[()[\]_\-]/g, '')
    .toLowerCase();
}

function findHeaderKey(
  headers: string[],
  aliases: readonly string[]
): string | undefined {
  for (const header of headers) {
    const normalized = normalizeHeader(header);
    if (aliases.some((alias) => normalized === alias || normalized.includes(alias))) {
      return header;
    }
  }
  return undefined;
}

/**
 * 쉼표("3,000,000"), 통화 기호("₩", "원"), 단위("일"), 공백이 포함된 문자열도 안전하게 숫자로 파싱
 */
export function parseFlexibleNumber(raw: unknown): number | null {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : null;
  }
  if (raw === null || raw === undefined) {
    return null;
  }
  const cleaned = String(raw)
    .trim()
    .replace(/[,\s₩원일명]/g, '');

  if (cleaned === '') {
    return null;
  }

  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

export async function parseEmployeeExcelFile(file: File): Promise<ExcelParseResult> {
  const validExt = /\.(xlsx|xls|csv)$/i.test(file.name);
  if (!validExt) {
    throw new Error(
      '지원하지 않는 파일 형식입니다. 엑셀 파일(.xlsx, .xls) 또는 CSV 파일을 업로드해 주세요.'
    );
  }

  let workbook: XLSX.WorkBook;
  try {
    const arrayBuffer = await file.arrayBuffer();
    workbook = XLSX.read(arrayBuffer, { type: 'array' });
  } catch {
    throw new Error(
      '엑셀 파일을 읽는 중 오류가 발생했습니다. 파일이 손상되었거나 암호가 설정되어 있지 않은지 확인해 주세요.'
    );
  }

  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('엑셀 파일에 시트가 존재하지 않습니다.');
  }

  const sheet = workbook.Sheets[firstSheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
    raw: true,
  });

  if (rawRows.length === 0) {
    throw new Error(
      '업로드한 파일에 직원 데이터가 없습니다. 첫 번째 행에 [이름, 기본급, 근무일수] 열 헤더와 직원 정보를 입력해 주세요.'
    );
  }

  const detectedHeaders = Object.keys(rawRows[0]);
  const nameKey = findHeaderKey(detectedHeaders, HEADER_ALIASES.name);
  const salaryKey = findHeaderKey(detectedHeaders, HEADER_ALIASES.baseSalary);
  const daysKey = findHeaderKey(detectedHeaders, HEADER_ALIASES.workDays);
  const deptKey = findHeaderKey(detectedHeaders, HEADER_ALIASES.department);
  const posKey = findHeaderKey(detectedHeaders, HEADER_ALIASES.position);

  const missingColumns: string[] = [];
  if (!nameKey) missingColumns.push('이름');
  if (!salaryKey) missingColumns.push('기본급');
  if (!daysKey) missingColumns.push('근무일수');

  if (missingColumns.length > 0) {
    throw new Error(
      `필수 열(${missingColumns.join(', ')})을 찾을 수 없습니다. 엑셀 첫 번째 행에 '이름', '기본급', '근무일수' 컬럼명이 포함되어 있는지 확인하거나 상단의 '샘플 직원 명부(.xlsx) 다운로드' 양식을 활용해 주세요.`
    );
  }

  const employees: EmployeeInput[] = [];
  const warnings: string[] = [];

  rawRows.forEach((row, idx) => {
    const excelRowNumber = idx + 2; // 1-indexed + header row
    const rawName = String(row[nameKey!] ?? '').trim();
    const rawSalary = row[salaryKey!];
    const rawDays = row[daysKey!];

    // 완전히 비어 있는 행 또는 합계 행 자동 건너뛰기
    const isEmptyRow =
      rawName === '' &&
      String(rawSalary ?? '').trim() === '' &&
      String(rawDays ?? '').trim() === '';
    if (isEmptyRow) return;

    if (rawName === '합계' || rawName === '총계' || rawName === '전체 합계') {
      return;
    }

    if (!rawName) {
      warnings.push(`${excelRowNumber}행: 이름이 비어 있어 제외되었습니다.`);
      return;
    }

    const baseSalary = parseFlexibleNumber(rawSalary);
    const workDays = parseFlexibleNumber(rawDays);

    if (baseSalary === null || baseSalary < 0) {
      warnings.push(
        `${excelRowNumber}행(${rawName}): 기본급 값이 올바르지 않아 제외되었습니다.`
      );
      return;
    }

    if (workDays === null || workDays < 0 || workDays > 31) {
      warnings.push(
        `${excelRowNumber}행(${rawName}): 근무일수(${String(rawDays)})는 0~31 사이의 숫자여야 하여 제외되었습니다.`
      );
      return;
    }

    employees.push({
      id: `emp-${Date.now()}-${idx}`,
      name: rawName,
      baseSalary,
      workDays,
      department: deptKey ? String(row[deptKey] ?? '').trim() || undefined : undefined,
      position: posKey ? String(row[posKey] ?? '').trim() || undefined : undefined,
    });
  });

  if (employees.length === 0) {
    throw new Error(
      '정상적으로 파싱된 직원 데이터가 없습니다. 기본급과 근무일수 열에 올바른 숫자가 입력되어 있는지 확인해 주세요.'
    );
  }

  return {
    employees,
    warnings,
    fileName: file.name,
  };
}

/**
 * 샘플 직원 명부(.xlsx) 다운로드
 */
export function downloadSampleTemplateExcel(): void {
  const rows = SAMPLE_EMPLOYEES.map((emp) => ({
    이름: emp.name,
    기본급: emp.baseSalary,
    근무일수: emp.workDays,
    부서: emp.department ?? '',
    직급: emp.position ?? '',
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  worksheet['!cols'] = [
    { wch: 12 },
    { wch: 15 },
    { wch: 12 },
    { wch: 18 },
    { wch: 10 },
  ];

  // Apply comma format to 기본급 column (column B)
  for (let r = 2; r <= rows.length + 1; r++) {
    const cellRef = `B${r}`;
    if (worksheet[cellRef]) {
      worksheet[cellRef].z = '#,##0';
    }
  }

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, '직원명부');
  XLSX.writeFile(workbook, '샘플_직원명부.xlsx');
}

/**
 * 계산 완료된 급여정산결과_YYYYMM.xlsx 파일 생성 및 다운로드
 */
export function exportPayrollResultExcel(
  rows: CalculatedPayrollRow[],
  totals: PayrollSummaryTotals,
  settings: PayrollSettings
): void {
  const yyyymm = settings.payrollMonth.replace('-', '');
  const fileName = `급여정산결과_${yyyymm}.xlsx`;

  const headers = settings.includeLocalTax
    ? [
        '이름',
        '부서',
        '직급',
        '기본급',
        '근무일수',
        '일할 급여',
        '국민연금(4.5%)',
        '건강보험(3.545%)',
        '고용보험(0.9%)',
        '소득세',
        '지방소득세(10%)',
        '공제 합계',
        '실수령액(일할기준)',
        '실수령액(기본급기준)',
      ]
    : [
        '이름',
        '부서',
        '직급',
        '기본급',
        '근무일수',
        '일할 급여',
        '국민연금(4.5%)',
        '건강보험(3.545%)',
        '고용보험(0.9%)',
        '소득세',
        '공제 합계',
        '실수령액(일할기준)',
        '실수령액(기본급기준)',
      ];

  const dataRows = rows.map((row) =>
    settings.includeLocalTax
      ? [
          row.name,
          row.department ?? '-',
          row.position ?? '-',
          row.baseSalary,
          row.workDays,
          row.proratedSalary,
          row.nationalPension,
          row.healthInsurance,
          row.employmentInsurance,
          row.incomeTax,
          row.localIncomeTax,
          row.totalDeduction,
          row.proratedNetPay,
          row.baseNetPay,
        ]
      : [
          row.name,
          row.department ?? '-',
          row.position ?? '-',
          row.baseSalary,
          row.workDays,
          row.proratedSalary,
          row.nationalPension,
          row.healthInsurance,
          row.employmentInsurance,
          row.incomeTax,
          row.totalDeduction,
          row.proratedNetPay,
          row.baseNetPay,
        ]
  );

  const totalRow = settings.includeLocalTax
    ? [
        `전체 합계 (${totals.employeeCount}명)`,
        '',
        '',
        totals.totalBaseSalary,
        '',
        totals.totalProratedSalary,
        totals.totalNationalPension,
        totals.totalHealthInsurance,
        totals.totalEmploymentInsurance,
        totals.totalIncomeTax,
        totals.totalLocalIncomeTax,
        totals.totalDeduction,
        totals.totalProratedNetPay,
        totals.totalBaseNetPay,
      ]
    : [
        `전체 합계 (${totals.employeeCount}명)`,
        '',
        '',
        totals.totalBaseSalary,
        '',
        totals.totalProratedSalary,
        totals.totalNationalPension,
        totals.totalHealthInsurance,
        totals.totalEmploymentInsurance,
        totals.totalIncomeTax,
        totals.totalDeduction,
        totals.totalProratedNetPay,
        totals.totalBaseNetPay,
      ];

  const sheetData = [headers, ...dataRows, totalRow];
  const worksheet = XLSX.utils.aoa_to_sheet(sheetData);

  // Column widths
  worksheet['!cols'] = settings.includeLocalTax
    ? [
        { wch: 16 },
        { wch: 16 },
        { wch: 10 },
        { wch: 14 },
        { wch: 10 },
        { wch: 14 },
        { wch: 15 },
        { wch: 16 },
        { wch: 14 },
        { wch: 13 },
        { wch: 15 },
        { wch: 15 },
        { wch: 18 },
        { wch: 18 },
      ]
    : [
        { wch: 16 },
        { wch: 16 },
        { wch: 10 },
        { wch: 14 },
        { wch: 10 },
        { wch: 14 },
        { wch: 15 },
        { wch: 16 },
        { wch: 14 },
        { wch: 13 },
        { wch: 15 },
        { wch: 18 },
        { wch: 18 },
      ];

  // Format numeric currency cells with #,##0
  const numericColIndices = settings.includeLocalTax
    ? [3, 5, 6, 7, 8, 9, 10, 11, 12, 13]
    : [3, 5, 6, 7, 8, 9, 10, 11, 12];

  for (let r = 1; r < sheetData.length; r++) {
    for (const c of numericColIndices) {
      const cellAddress = XLSX.utils.encode_cell({ r, c });
      const cell = worksheet[cellAddress];
      if (cell && typeof cell.v === 'number') {
        cell.z = '#,##0';
      }
    }
  }

  // Second sheet: 정산 기준 요약
  const metaSheetData = [
    ['항목', '적용 기준'],
    ['귀속연월', formatPayrollMonthLabel(settings.payrollMonth)],
    ['회사명', settings.companyName || '-'],
    ['해당월 소정근로일수', `${settings.standardWorkDays}일`],
    [
      '4대보험 산정 기준',
      settings.insuranceBasis === 'base' ? '기본급 기준' : '일할 급여 기준',
    ],
    [
      '기본 실수령액 표시 기준',
      settings.netPayBasis === 'prorated' ? '일할 급여 반영 기준' : '기본급 기준',
    ],
    [
      '지방소득세(10%) 반영',
      settings.includeLocalTax ? '포함 (소득세의 10%)' : '미포함',
    ],
    [
      '원 단위 처리 기준',
      settings.roundingMode === 'floor' ? '1원 미만 절사' : '1원 미만 반올림',
    ],
    ['적용 요율', '국민연금 4.5% / 건강보험 3.545% / 고용보험 0.9%'],
    ['총 정산 인원', `${totals.employeeCount}명`],
    ['지급 총액 (일할 급여 합계)', totals.totalProratedSalary],
    ['공제 총액 합계', totals.totalDeduction],
    ['실수령액 총합계 (선택 기준)', totals.totalNetPay],
  ];
  const metaSheet = XLSX.utils.aoa_to_sheet(metaSheetData);
  metaSheet['!cols'] = [{ wch: 26 }, { wch: 42 }];
  for (const r of [10, 11, 12]) {
    const addr = XLSX.utils.encode_cell({ r, c: 1 });
    if (metaSheet[addr] && typeof metaSheet[addr].v === 'number') {
      metaSheet[addr].z = '#,##0';
    }
  }

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, '급여정산대장');
  XLSX.utils.book_append_sheet(workbook, metaSheet, '정산기준');

  XLSX.writeFile(workbook, fileName);
}
