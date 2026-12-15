import { Download } from 'lucide-react';

export type ActiveTab = 'ledger' | 'criteria' | 'guide';

interface HeaderProps {
  activeTab: ActiveTab;
  onChangeTab: (tab: ActiveTab) => void;
  canExport: boolean;
  onExportExcel: () => void;
}

export function Header({
  activeTab,
  onChangeTab,
  canExport,
  onExportExcel,
}: HeaderProps) {
  return (
    <header className="no-print sticky top-0 z-30 bg-white border-b border-slate-200">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => onChangeTab('ledger')}
          className="text-lg font-bold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A] rounded"
        >
          급여정산 Pro
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="주요 메뉴"
          className="flex items-center gap-6 sm:gap-8 overflow-x-auto"
        >
          {(
            [
              { id: 'ledger', label: '급여 정산' },
              { id: 'criteria', label: '산출 기준표' },
              { id: 'guide', label: '엑셀 양식 안내' },
            ] as const
          ).map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeTab(item.id)}
                className={`relative h-16 flex items-center text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none ${
                  isActive
                    ? 'text-[#0F172A] font-semibold'
                    : 'text-slate-500 hover:text-[#0F172A]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#0F172A]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action button */}
        <div className="shrink-0">
          <button
            type="button"
            disabled={!canExport}
            onClick={onExportExcel}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-emerald-600 ${
              canExport
                ? 'bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer'
                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
            }`}
          >
            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">급여대장 엑셀 다운로드</span>
            <span className="sm:hidden">엑셀 저장</span>
          </button>
        </div>
      </div>
    </header>
  );
}
