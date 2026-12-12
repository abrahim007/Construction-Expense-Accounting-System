import { useMemo, useState } from 'react';
import {
  CATEGORIES,
  PHASES,
  formatMoney,
  type ConstructionPhase,
  type CurrencyCode,
  type Expense,
  type ExpenseCategory,
  type Language,
} from '../types';
import { CATEGORY_LABELS, METHOD_LABELS, PHASE_LABELS, UI_TEXT } from '../i18n';
import { Download, Edit3, FileText, Plus, Search, Trash2, CheckCircle2 } from 'lucide-react';

interface DailyLedgerViewProps {
  expenses: Expense[];
  currency: CurrencyCode;
  lang: Language;
  loading: boolean;
  onAdd: () => void;
  onEdit: (exp: Expense) => void;
  onDelete: (id: string) => Promise<void>;
  onSettleDue: (exp: Expense) => Promise<void>;
  onOpenReport: () => void;
}

export function DailyLedgerView({
  expenses,
  currency,
  lang,
  loading,
  onAdd,
  onEdit,
  onDelete,
  onSettleDue,
  onOpenReport,
}: DailyLedgerViewProps) {
  const t = UI_TEXT[lang];
  const [search, setSearch] = useState('');
  const [phaseFilter, setPhaseFilter] = useState<'all' | ConstructionPhase>('all');
  const [catFilter, setCatFilter] = useState<'all' | ExpenseCategory>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'paid' | 'due'>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...expenses]
      .filter((e) => {
        if (phaseFilter !== 'all' && e.phase !== phaseFilter) return false;
        if (catFilter !== 'all' && e.category !== catFilter) return false;
        const due = Math.max(0, (e.totalAmount || 0) - (e.paidAmount || 0));
        if (statusFilter === 'paid' && due > 0) return false;
        if (statusFilter === 'due' && due <= 0) return false;
        if (dateFrom && e.date < dateFrom) return false;
        if (dateTo && e.date > dateTo) return false;
        if (q) {
          const hay = `${e.title} ${e.partyName} ${e.receiptNo} ${e.notes}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [expenses, search, phaseFilter, catFilter, statusFilter, dateFrom, dateTo]);

  const totals = useMemo(() => {
    const total = filtered.reduce((s, e) => s + (e.totalAmount || 0), 0);
    const paid = filtered.reduce((s, e) => s + (e.paidAmount || 0), 0);
    return { total, paid, due: Math.max(0, total - paid) };
  }, [filtered]);

  const exportCsv = () => {
    const headers = [
      'Date',
      'Phase',
      'Category',
      'Title',
      'Quantity',
      'Unit',
      'UnitRate',
      'TotalAmount',
      'PaidAmount',
      'DueBaki',
      'PaymentMethod',
      'PartyName',
      'ReceiptNo',
      'Notes',
    ];
    const rows = filtered.map((e) => {
      const due = Math.max(0, (e.totalAmount || 0) - (e.paidAmount || 0));
      const cells = [
        e.date,
        PHASE_LABELS[lang][e.phase],
        CATEGORY_LABELS[lang][e.category],
        e.title,
        e.quantity,
        e.unit,
        e.unitPrice,
        e.totalAmount,
        e.paidAmount,
        due,
        METHOD_LABELS[lang][e.paymentMethod],
        e.partyName,
        e.receiptNo,
        e.notes,
      ];
      return cells
        .map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`)
        .join(',');
    });
    const csv = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `4th-floor-expenses-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="h-10 bg-slate-100 rounded animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Filter Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <select
            value={phaseFilter}
            onChange={(e) =>
              setPhaseFilter(e.target.value as 'all' | ConstructionPhase)
            }
            className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
          >
            <option value="all">{t.allPhases}</option>
            {PHASES.map((p) => (
              <option key={p} value={p}>
                {PHASE_LABELS[lang][p]}
              </option>
            ))}
          </select>

          <select
            value={catFilter}
            onChange={(e) =>
              setCatFilter(e.target.value as 'all' | ExpenseCategory)
            }
            className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
          >
            <option value="all">{t.allCategories}</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_LABELS[lang][c]}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(['all', 'paid', 'due'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === st
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st === 'all'
                  ? t.allStatus
                  : st === 'paid'
                    ? t.paidOnly
                    : t.dueOnly}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
          <div className="flex flex-wrap items-center gap-2 text-slate-600">
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              aria-label="From date"
              className="px-2.5 py-1.5 border border-slate-200 rounded-md font-mono text-xs"
            />
            <span>—</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              aria-label="To date"
              className="px-2.5 py-1.5 border border-slate-200 rounded-md font-mono text-xs"
            />
            {(dateFrom || dateTo || search || phaseFilter !== 'all' || catFilter !== 'all' || statusFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setPhaseFilter('all');
                  setCatFilter('all');
                  setStatusFilter('all');
                  setDateFrom('');
                  setDateTo('');
                }}
                className="px-2 py-1 text-slate-700 underline underline-offset-2 cursor-pointer"
              >
                {lang === 'en' ? 'Clear filters' : 'ফিল্টার রিসেট'}
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-3 text-slate-600">
              <span>
                {filtered.length} {lang === 'en' ? 'rows' : 'টি এন্ট্রি'}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {t.total}:{' '}
                <strong className="font-mono tabular-nums text-slate-900">
                  {formatMoney(totals.total, currency)}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {t.dueBaki}:{' '}
                <strong
                  className={`font-mono tabular-nums ${
                    totals.due > 0 ? 'text-amber-700' : 'text-emerald-700'
                  }`}
                >
                  {formatMoney(totals.due, currency)}
                </strong>
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={exportCsv}
                disabled={filtered.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                {t.exportCsv}
              </button>
              <button
                type="button"
                onClick={onOpenReport}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>{lang === 'en' ? 'PDF Report' : 'PDF রিপোর্ট'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <p className="text-sm font-semibold text-slate-900">
              {t.noExpensesTitle}
            </p>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              {t.noExpensesDesc}
            </p>
            <button
              type="button"
              onClick={onAdd}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {t.logFirstExpense}
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[12px] font-semibold text-slate-600">
                  <th className="py-3 px-4 whitespace-nowrap">{t.date}</th>
                  <th className="py-3 px-4">{t.itemDetails}</th>
                  <th className="py-3 px-4 whitespace-nowrap">{t.phaseCategory}</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">{t.qtyUnit}</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">{t.total}</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">{t.paid}</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">{t.dueBaki}</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">{t.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((exp) => {
                  const due = Math.max(
                    0,
                    (exp.totalAmount || 0) - (exp.paidAmount || 0)
                  );
                  return (
                    <tr
                      key={exp.id}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                        {exp.date}
                      </td>
                      <td className="py-3 px-4 max-w-[280px]">
                        <div className="font-medium text-slate-900 truncate">
                          {exp.title}
                        </div>
                        <div className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5 truncate">
                          <span>{METHOD_LABELS[lang][exp.paymentMethod]}</span>
                          {exp.partyName ? (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="truncate">{exp.partyName}</span>
                            </>
                          ) : null}
                          {exp.receiptNo ? (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono">#{exp.receiptNo}</span>
                            </>
                          ) : null}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                        <div className="text-slate-800 font-medium">
                          {PHASE_LABELS[lang][exp.phase]}
                        </div>
                        <div className="text-slate-500">
                          {CATEGORY_LABELS[lang][exp.category]}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                        <div>
                          {exp.quantity} {exp.unit}
                        </div>
                        <div className="text-slate-400">
                          @ {formatMoney(exp.unitPrice, currency)}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                        {formatMoney(exp.totalAmount, currency)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {formatMoney(exp.paidAmount, currency)}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap ${
                          due > 0
                            ? 'text-amber-700 font-semibold'
                            : 'text-emerald-700'
                        }`}
                      >
                        {due > 0 ? formatMoney(due, currency) : '—'}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1">
                          {due > 0 && (
                            <button
                              type="button"
                              disabled={busyId === exp.id}
                              onClick={async () => {
                                setBusyId(exp.id);
                                try {
                                  await onSettleDue(exp);
                                } finally {
                                  setBusyId(null);
                                }
                              }}
                              title={t.settleDue}
                              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50 rounded-md transition-colors cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>{t.settleDue}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onEdit(exp)}
                            aria-label={t.edit}
                            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={busyId === exp.id}
                            onClick={async () => {
                              setBusyId(exp.id);
                              try {
                                await onDelete(exp.id);
                              } finally {
                                setBusyId(null);
                              }
                            }}
                            aria-label={t.delete}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
