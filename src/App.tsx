import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, FileSpreadsheet } from 'lucide-react';
import { AddEmployeeModal } from './components/AddEmployeeModal';
import { CalculationGuide } from './components/CalculationGuide';
import { ControlBar } from './components/ControlBar';
import { ActiveTab, Header } from './components/Header';
import { PayrollTable } from './components/PayrollTable';
import { PayslipModal } from './components/PayslipModal';
import { SummaryCards } from './components/SummaryCards';
import { UploadPanel } from './components/UploadPanel';
import { CalculatedPayrollRow, EmployeeInput, PayrollSettings } from './types/payroll';
import {
  downloadSampleTemplateExcel,
  exportPayrollResultExcel,
  parseEmployeeExcelFile,
} from './utils/excelHandler';
import {
  DEFAULT_PAYROLL_SETTINGS,
  SAMPLE_EMPLOYEES,
  calculateAllPayrolls,
} from './utils/payrollCalculator';

const SETTINGS_STORAGE_KEY = 'payroll_pro_settings_v1';

function loadInitialSettings(): PayrollSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_PAYROLL_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<PayrollSettings>;
    return {
      ...DEFAULT_PAYROLL_SETTINGS,
      ...parsed,
      standardWorkDays:
        typeof parsed.standardWorkDays === 'number' &&
        parsed.standardWorkDays >= 1 &&
        parsed.standardWorkDays <= 31
          ? parsed.standardWorkDays
          : DEFAULT_PAYROLL_SETTINGS.standardWorkDays,
    };
  } catch {
    return DEFAULT_PAYROLL_SETTINGS;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('ledger');
  const [settings, setSettings] = useState<PayrollSettings>(loadInitialSettings);
  const [employees, setEmployees] = useState<EmployeeInput[]>(SAMPLE_EMPLOYEES);
  const [sourceLabel, setSourceLabel] = useState<string | null>(
    '샘플 직원 명부 (5명)'
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [isParsing, setIsParsing] = useState(false);
  const [selectedPayslipId, setSelectedPayslipId] = useState<string | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const { rows, totals } = useMemo(
    () => calculateAllPayrolls(employees, settings),
    [employees, settings]
  );

  const selectedPayslipRow: CalculatedPayrollRow | null = useMemo(() => {
    if (!selectedPayslipId) return null;
    return rows.find((r) => r.id === selectedPayslipId) ?? null;
  }, [rows, selectedPayslipId]);

  const handleUpdateSettings = (patch: Partial<PayrollSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const handleFileSelected = async (file: File) => {
    setIsParsing(true);
    setErrorMessage(null);
    setWarnings([]);
    try {
      const result = await parseEmployeeExcelFile(file);
      setEmployees(result.employees);
      setSourceLabel(`${result.fileName} (${result.employees.length}명)`);
      setWarnings(result.warnings);
      setSelectedPayslipId(null);
      setActiveTab('ledger');
      showToast(
        `${result.fileName}에서 총 ${result.employees.length}명의 급여 정산을 완료했습니다.`
      );
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : '엑셀 파일을 처리하는 중 예기치 않은 오류가 발생했습니다.';
      setErrorMessage(message);
    } finally {
      setIsParsing(false);
    }
  };

  const handleDownloadSample = () => {
    downloadSampleTemplateExcel();
    showToast('샘플_직원명부.xlsx 파일을 다운로드했습니다.');
  };

  const handleLoadSampleData = () => {
    setEmployees(SAMPLE_EMPLOYEES.map((emp) => ({ ...emp })));
    setSourceLabel(`샘플 직원 명부 (${SAMPLE_EMPLOYEES.length}명)`);
    setErrorMessage(null);
    setWarnings([]);
    setSelectedPayslipId(null);
    setActiveTab('ledger');
    showToast('샘플 직원 5명의 급여 데이터를 불러왔습니다.');
  };

  const handleExportExcel = () => {
    if (rows.length === 0) return;
    exportPayrollResultExcel(rows, totals, settings);
    const yyyymm = settings.payrollMonth.replace('-', '');
    showToast(`급여정산결과_${yyyymm}.xlsx 파일을 다운로드했습니다.`);
  };

  const handleUpdateWorkDays = (id: string, workDays: number) => {
    setEmployees((prev) =>
      prev.map((emp) => (emp.id === id ? { ...emp, workDays } : emp))
    );
  };

  const handleDeleteEmployee = (id: string) => {
    setEmployees((prev) => prev.filter((emp) => emp.id !== id));
    if (selectedPayslipId === id) {
      setSelectedPayslipId(null);
    }
  };

  const handleAddEmployee = (newEmp: EmployeeInput) => {
    setEmployees((prev) => [...prev, newEmp]);
    if (!sourceLabel) {
      setSourceLabel('수동 입력 명부');
    }
    showToast(`${newEmp.name} 님이 정산 대장에 추가되었습니다.`);
  };

  const handleResetAll = () => {
    setEmployees([]);
    setSourceLabel(null);
    setErrorMessage(null);
    setWarnings([]);
    setSelectedPayslipId(null);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <Header
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        canExport={rows.length > 0}
        onExportExcel={handleExportExcel}
      />

      {/* Main Content Container */}
      <main className="no-print flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {activeTab === 'ledger' ? (
          <>
            <UploadPanel
              hasData={rows.length > 0}
              sourceLabel={sourceLabel}
              errorMessage={errorMessage}
              warnings={warnings}
              isParsing={isParsing}
              onFileSelected={handleFileSelected}
              onDownloadSample={handleDownloadSample}
              onLoadSampleData={handleLoadSampleData}
              onDismissError={() => setErrorMessage(null)}
              onDismissWarnings={() => setWarnings([])}
            />

            <ControlBar
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
            />

            {rows.length > 0 ? (
              <>
                <SummaryCards totals={totals} settings={settings} />
                <PayrollTable
                  rows={rows}
                  totals={totals}
                  settings={settings}
                  onSelectPayslip={(row) => setSelectedPayslipId(row.id)}
                  onUpdateWorkDays={handleUpdateWorkDays}
                  onDeleteEmployee={handleDeleteEmployee}
                  onOpenAddEmployee={() => setIsAddModalOpen(true)}
                  onResetAll={handleResetAll}
                  onOpenCriteriaTab={() => setActiveTab('criteria')}
                />
              </>
            ) : (
              <section className="bg-white border border-slate-200 rounded-xl py-16 px-6 text-center space-y-3">
                <div className="w-11 h-11 rounded-xl bg-slate-100 mx-auto flex items-center justify-center">
                  <FileSpreadsheet
                    className="w-5 h-5 text-slate-500"
                    aria-hidden="true"
                  />
                </div>
                <h2 className="text-base font-bold text-[#0F172A]">
                  정산할 직원 명부가 비어 있습니다
                </h2>
                <p className="text-sm text-slate-500 max-w-md mx-auto">
                  상단에 엑셀(.xlsx) 파일을 업로드하거나 &lsquo;샘플 데이터 바로 불러오기&rsquo; 버튼을 눌러 자동 급여 계산 결과를 확인해 보세요.
                </p>
                <div className="pt-2 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={handleLoadSampleData}
                    className="px-4 py-2 text-sm font-semibold text-white bg-[#0F172A] hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                  >
                    샘플 데이터 바로 불러오기
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsAddModalOpen(true)}
                    className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
                  >
                    직접 직원 추가
                  </button>
                </div>
              </section>
            )}
          </>
        ) : (
          <CalculationGuide
            mode={activeTab}
            settings={settings}
            onDownloadSample={handleDownloadSample}
            onLoadSampleAndGoLedger={handleLoadSampleData}
          />
        )}
      </main>

      {/* Quiet Enterprise Footer */}
      <footer className="no-print border-t border-slate-200 bg-white mt-auto">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <p>급여정산 Pro · 브라우저 내 로컬 연산 방식으로 급여 파일이 외부로 전송되지 않습니다.</p>
          <p>4대보험 및 근로소득 간이세액 근사 기준 적용</p>
        </div>
      </footer>

      {/* Individual Payslip Modal (Printable) */}
      <PayslipModal
        row={selectedPayslipRow}
        allRows={rows}
        settings={settings}
        onClose={() => setSelectedPayslipId(null)}
        onSelectRow={(row) => setSelectedPayslipId(row.id)}
        onUpdateCompanyName={(companyName) =>
          handleUpdateSettings({ companyName })
        }
      />

      {/* Manual Add Employee Modal */}
      <AddEmployeeModal
        isOpen={isAddModalOpen}
        defaultWorkDays={settings.standardWorkDays}
        onClose={() => setIsAddModalOpen(false)}
        onAdd={handleAddEmployee}
      />

      {/* Subtle Action Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-5 right-5 z-40 flex items-center gap-2.5 px-4 py-3 rounded-xl bg-[#0F172A] text-white text-sm font-medium shadow-lg border border-slate-700"
        >
          <CheckCircle2
            className="w-4 h-4 text-emerald-400 shrink-0"
            aria-hidden="true"
          />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
