import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  FileSpreadsheet,
  FileUp,
  FolderDown,
  Users,
  X,
} from 'lucide-react';

interface UploadPanelProps {
  hasData: boolean;
  sourceLabel: string | null;
  errorMessage: string | null;
  warnings: string[];
  isParsing: boolean;
  onFileSelected: (file: File) => void;
  onDownloadSample: () => void;
  onLoadSampleData: () => void;
  onDismissError: () => void;
  onDismissWarnings: () => void;
}

export function UploadPanel({
  hasData,
  sourceLabel,
  errorMessage,
  warnings,
  isParsing,
  onFileSelected,
  onDownloadSample,
  onLoadSampleData,
  onDismissError,
  onDismissWarnings,
}: UploadPanelProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onFileSelected(file);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileSelected(file);
    }
    e.target.value = '';
  };

  return (
    <section aria-label="직원 명부 엑셀 업로드" className="space-y-4">
      {/* Top Hero / Action Header */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#0F172A] text-balance">
            월간 급여 자동 정산 대장
          </h1>
          <p className="text-sm text-slate-600">
            직원 명부 엑셀(.xlsx) 파일을 올리면 일할 급여, 4대보험, 근로소득세, 실수령액을 브라우저에서 즉시 계산합니다.
          </p>
        </div>

        {/* Quick Test & Sample Actions */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onDownloadSample}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 hover:border-slate-400 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]"
          >
            <FolderDown className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
            샘플 직원 명부(.xlsx) 다운로드
          </button>

          <button
            type="button"
            onClick={onLoadSampleData}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0F172A] rounded-lg hover:bg-slate-800 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]"
          >
            <Users className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
            샘플 데이터 바로 불러오기
          </button>
        </div>
      </div>

      {/* Dropzone Container — compact bar when populated, generous dropzone when empty */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative rounded-xl border border-dashed transition-colors duration-150 ${
          isDragging
            ? 'border-emerald-600 bg-emerald-50/50'
            : hasData
              ? 'border-slate-300 bg-white hover:border-slate-400'
              : 'border-slate-300 bg-white hover:border-[#0F172A]'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          onChange={handleInputChange}
          className="sr-only"
          id="excel-file-upload"
        />

        {hasData ? (
          <div className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <FileSpreadsheet
                className="w-5 h-5 text-emerald-600 shrink-0"
                aria-hidden="true"
              />
              <div className="text-sm text-slate-700 truncate">
                <span className="font-semibold text-[#0F172A]">
                  {sourceLabel ?? '불러온 직원 명부'}
                </span>
                <span className="mx-2 text-slate-300" aria-hidden="true">
                  ·
                </span>
                <span className="text-slate-500">
                  다른 엑셀(.xlsx) 파일을 이곳에 드래그하거나 선택해 교체할 수 있습니다
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={isParsing}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0F172A] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              {isParsing ? '파일 분석 중...' : '엑셀 파일 다시 업로드'}
            </button>
          </div>
        ) : (
          <div className="px-6 py-10 sm:py-12 flex flex-col items-center justify-center text-center">
            <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center mb-4">
              <FileUp className="w-6 h-6 text-[#0F172A]" aria-hidden="true" />
            </div>
            <p className="text-base font-semibold text-[#0F172A]">
              직원 명부 엑셀(.xlsx) 파일을 여기에 끌어다 놓거나 선택하세요
            </p>
            <p className="mt-1.5 text-sm text-slate-500 max-w-xl">
              필수 열: <span className="font-medium text-slate-700">이름</span> ·{' '}
              <span className="font-medium text-slate-700">기본급</span> ·{' '}
              <span className="font-medium text-slate-700">근무일수</span>
              <span className="mx-1.5 text-slate-300">/</span>
              선택 열: 부서 · 직급 (쉼표 및 공백 포함 숫자 자동 인식)
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={isParsing}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
              >
                <FileSpreadsheet className="w-4 h-4 shrink-0" aria-hidden="true" />
                {isParsing ? '파일을 분석하고 있습니다...' : '엑셀 파일 선택 (.xlsx)'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Friendly Validation Error Banner */}
      {errorMessage && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 p-4 rounded-xl bg-red-50 border border-red-200 text-red-900"
        >
          <div className="flex items-start gap-2.5 text-sm leading-relaxed">
            <AlertCircle
              className="w-5 h-5 text-red-600 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold text-red-900">파일을 불러올 수 없습니다</p>
              <p className="mt-0.5 text-red-800">{errorMessage}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismissError}
            aria-label="오류 메시지 닫기"
            className="p-1 text-red-500 hover:text-red-700 rounded cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Non-fatal Row Parsing Warnings */}
      {warnings.length > 0 && (
        <div
          role="status"
          className="flex items-start justify-between gap-3 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-950"
        >
          <div className="flex items-start gap-2.5 text-sm leading-relaxed">
            <AlertTriangle
              className="w-5 h-5 text-amber-600 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold">
                일부 행({warnings.length}건)이 데이터 오류로 제외되었습니다
              </p>
              <ul className="mt-1 space-y-0.5 text-xs text-amber-900 list-disc list-inside">
                {warnings.slice(0, 5).map((warn, i) => (
                  <li key={i}>{warn}</li>
                ))}
                {warnings.length > 5 && (
                  <li>외 {warnings.length - 5}건의 경고가 더 있습니다.</li>
                )}
              </ul>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismissWarnings}
            aria-label="경고 메시지 닫기"
            className="p-1 text-amber-600 hover:text-amber-800 rounded cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </section>
  );
}
