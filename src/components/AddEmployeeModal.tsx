import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { EmployeeInput } from '../types/payroll';
import { parseFlexibleNumber } from '../utils/excelHandler';

interface AddEmployeeModalProps {
  isOpen: boolean;
  defaultWorkDays: number;
  onClose: () => void;
  onAdd: (employee: EmployeeInput) => void;
}

export function AddEmployeeModal({
  isOpen,
  defaultWorkDays,
  onClose,
  onAdd,
}: AddEmployeeModalProps) {
  const [name, setName] = useState('');
  const [baseSalaryText, setBaseSalaryText] = useState('3,000,000');
  const [workDaysText, setWorkDaysText] = useState(String(defaultWorkDays));
  const [department, setDepartment] = useState('');
  const [position, setPosition] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setWorkDaysText(String(defaultWorkDays));
      setError(null);
    }
  }, [isOpen, defaultWorkDays]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('직원 이름을 입력해 주세요.');
      return;
    }

    const parsedSalary = parseFlexibleNumber(baseSalaryText);
    if (parsedSalary === null || parsedSalary < 0) {
      setError('올바른 기본급 금액을 입력해 주세요.');
      return;
    }

    const parsedDays = parseFlexibleNumber(workDaysText);
    if (parsedDays === null || parsedDays < 0 || parsedDays > 31) {
      setError('근무일수는 0~31 사이의 숫자로 입력해 주세요.');
      return;
    }

    onAdd({
      id: `manual-${Date.now()}`,
      name: trimmedName,
      baseSalary: parsedSalary,
      workDays: parsedDays,
      department: department.trim() || undefined,
      position: position.trim() || undefined,
    });

    setName('');
    setBaseSalaryText('3,000,000');
    setWorkDaysText(String(defaultWorkDays));
    setDepartment('');
    setPosition('');
    setError(null);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="직원 개별 추가"
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-base font-bold text-[#0F172A]">정산 대상 직원 추가</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="p-1 text-slate-400 hover:text-[#0F172A] rounded cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="space-y-1.5">
            <label htmlFor="emp-name" className="block text-xs font-medium text-slate-700">
              이름 <span className="text-red-600">*</span>
            </label>
            <input
              id="emp-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="예: 홍길동"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-[#0F172A] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label
                htmlFor="emp-salary"
                className="block text-xs font-medium text-slate-700"
              >
                월 기본급 (원) <span className="text-red-600">*</span>
              </label>
              <input
                id="emp-salary"
                type="text"
                required
                value={baseSalaryText}
                onChange={(e) => setBaseSalaryText(e.target.value)}
                placeholder="3,000,000"
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:border-[#0F172A] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="emp-days"
                className="block text-xs font-medium text-slate-700"
              >
                실근무일수 (일) <span className="text-red-600">*</span>
              </label>
              <input
                id="emp-days"
                type="number"
                min={0}
                max={31}
                step={0.5}
                required
                value={workDaysText}
                onChange={(e) => setWorkDaysText(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:border-[#0F172A] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="emp-dept" className="block text-xs font-medium text-slate-700">
                부서 (선택)
              </label>
              <input
                id="emp-dept"
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="예: 경영지원팀"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-[#0F172A] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="emp-pos" className="block text-xs font-medium text-slate-700">
                직급 (선택)
              </label>
              <input
                id="emp-pos"
                type="text"
                value={position}
                onChange={(e) => setPosition(e.target.value)}
                placeholder="예: 대리"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-[#0F172A] focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              취소
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold text-white bg-[#0F172A] hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              명단에 추가
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
