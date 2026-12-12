import { useMemo, useState } from 'react';
import {
  CATEGORIES,
  PHASES,
  formatMoney,
  type ConstructionPhase,
  type CurrencyCode,
  type Expense,
  type ExpenseCategory,
  type FundEntry,
  type Language,
  type Project,
  type VendorAccount,
  type WorkerAccount,
} from '../types';
import { CATEGORY_LABELS, PHASE_LABELS, UI_TEXT } from '../i18n';
import { ArrowUpRight, FileText, Plus } from 'lucide-react';

interface OverviewViewProps {
  project: Project;
  expenses: Expense[];
  workers: WorkerAccount[];
  vendors: VendorAccount[];
  funds: FundEntry[];
  lang: Language;
  loading: boolean;
  onOpenAddExpense: () => void;
  onOpenReport: () => void;
  onNavigateTab: (tab: 'ledger' | 'materials' | 'workers' | 'vendors') => void;
}

export function OverviewView({
  project,
  expenses,
  workers,
  vendors,
  funds,
  lang,
  loading,
  onOpenAddExpense,
  onOpenReport,
  onNavigateTab,
}: OverviewViewProps) {
  const t = UI_TEXT[lang];
  const currency: CurrencyCode = project.currency || 'BDT';
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);

  const metrics = useMemo(() => {
    const expenseBilled = expenses.reduce((s, e) => s + (e.totalAmount || 0), 0);
    const expensePaid = expenses.reduce((s, e) => s + (e.paidAmount || 0), 0);
    const expenseDue = Math.max(0, expenseBilled - expensePaid);

    const workerEarned = workers.reduce((s, w) => {
      const earned =
        w.billingType === 'contract'
          ? w.contractAmount || 0
          : (w.dailyRate || 0) * (w.daysWorked || 0);
      return s + earned;
    }, 0);
    const workerPaid = workers.reduce((s, w) => s + (w.paidAmount || 0), 0);
    const workerDue = Math.max(0, workerEarned - workerPaid);

    const vendorBilled = vendors.reduce((s, v) => s + (v.totalBilled || 0), 0);
    const vendorPaid = vendors.reduce((s, v) => s + (v.totalPaid || 0), 0);
    const vendorDue = Math.max(0, vendorBilled - vendorPaid);

    const totalFunds = funds.reduce((s, f) => s + (f.amount || 0), 0);

    // Note: Expenses represent the daily ledger spend.
    // Total Project Due combines open expense baki + worker due + vendor baki
    const totalDue = expenseDue + workerDue + vendorDue;
    const cashInHand = totalFunds - expensePaid;
    const remainingBudget = (project.totalBudget || 0) - expenseBilled;
    const budgetPct =
      project.totalBudget > 0
        ? Math.round((expenseBilled / project.totalBudget) * 100)
        : 0;

    return {
      expenseBilled,
      expensePaid,
      expenseDue,
      workerDue,
      vendorDue,
      totalDue,
      totalFunds,
      cashInHand,
      remainingBudget,
      budgetPct,
    };
  }, [expenses, workers, vendors, funds, project.totalBudget]);

  const phaseTotals = useMemo(() => {
    const map: Record<ConstructionPhase, number> = {
      structure: 0,
      brickwork: 0,
      roof_slab: 0,
      plaster: 0,
      electrical: 0,
      plumbing: 0,
      tiles: 0,
      paint: 0,
      grill_wood: 0,
      misc: 0,
    };
    for (const e of expenses) {
      if (e.phase in map) {
        map[e.phase] += e.totalAmount || 0;
      }
    }
    const maxVal = Math.max(...Object.values(map), 1);
    return PHASES.map((phase) => ({
      phase,
      label: PHASE_LABELS[lang][phase],
      amount: map[phase],
      pctOfSpend:
        metrics.expenseBilled > 0
          ? Math.round((map[phase] / metrics.expenseBilled) * 100)
          : 0,
      barWidth: Math.round((map[phase] / maxVal) * 100),
    })).sort((a, b) => b.amount - a.amount);
  }, [expenses, lang, metrics.expenseBilled]);

  const categoryTotals = useMemo(() => {
    const map: Record<ExpenseCategory, number> = {
      materials: 0,
      labor: 0,
      contractor: 0,
      transport: 0,
      food: 0,
      equipment: 0,
      utility: 0,
    };
    for (const e of expenses) {
      if (e.category in map) {
        map[e.category] += e.totalAmount || 0;
      }
    }
    return CATEGORIES.map((cat) => ({
      cat,
      label: CATEGORY_LABELS[lang][cat],
      amount: map[cat],
      pct:
        metrics.expenseBilled > 0
          ? Math.round((map[cat] / metrics.expenseBilled) * 100)
          : 0,
    })).sort((a, b) => b.amount - a.amount);
  }, [expenses, lang, metrics.expenseBilled]);

  const dailyBars = useMemo(() => {
    const byDate = new Map<string, number>();
    for (const e of expenses) {
      byDate.set(e.date, (byDate.get(e.date) || 0) + (e.totalAmount || 0));
    }
    const sortedDates = Array.from(byDate.keys()).sort();
    const last14 = sortedDates.slice(-14);
    const maxAmt = Math.max(...last14.map((d) => byDate.get(d) || 0), 1);
    return last14.map((d) => ({
      date: d,
      shortDate: d.slice(5),
      amount: byDate.get(d) || 0,
      heightPct: Math.max(6, Math.round(((byDate.get(d) || 0) / maxAmt) * 100)),
    }));
  }, [expenses]);

  const recentExpenses = useMemo(() => {
    return [...expenses]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 6);
  }, [expenses]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-28 bg-white border border-slate-200 rounded-xl p-5 animate-pulse"
            >
              <div className="h-3 w-24 bg-slate-200 rounded mb-4" />
              <div className="h-7 w-32 bg-slate-200 rounded" />
            </div>
          ))}
        </div>
        <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />
      </div>
    );
  }

  const activeHoverBar = dailyBars.find((b) => b.date === hoveredDay) || null;

  return (
    <div className="space-y-6">
      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>{t.totalBudget}</span>
            <span className="font-mono tabular-nums text-slate-700">
              {metrics.budgetPct}% {lang === 'en' ? 'used' : 'ব্যয়িত'}
            </span>
          </div>
          <div className="font-mono tabular-nums text-2xl font-semibold text-slate-900">
            {formatMoney(project.totalBudget || 0, currency)}
          </div>
          <div className="text-xs text-slate-500 flex items-center justify-between pt-2 border-t border-slate-100">
            <span>{t.remainingBudget}</span>
            <span
              className={`font-mono tabular-nums font-medium ${
                metrics.remainingBudget < 0 ? 'text-red-600' : 'text-emerald-700'
              }`}
            >
              {formatMoney(metrics.remainingBudget, currency)}
            </span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>{t.totalSpent}</span>
            <span className="font-mono tabular-nums text-slate-500">
              {expenses.length} {lang === 'en' ? 'entries' : 'এন্ট্রি'}
            </span>
          </div>
          <div className="font-mono tabular-nums text-2xl font-semibold text-slate-900">
            {formatMoney(metrics.expenseBilled, currency)}
          </div>
          <div className="text-xs text-slate-500 flex items-center justify-between pt-2 border-t border-slate-100">
            <span>{t.totalPaid}</span>
            <span className="font-mono tabular-nums font-medium text-slate-800">
              {formatMoney(metrics.expensePaid, currency)}
            </span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>{t.totalDue}</span>
            <span
              className={`font-medium ${
                metrics.totalDue > 0 ? 'text-amber-700' : 'text-emerald-700'
              }`}
            >
              {metrics.totalDue > 0
                ? lang === 'en'
                  ? 'Pending'
                  : 'বাকি রয়েছে'
                : lang === 'en'
                  ? 'All Clear'
                  : 'পরিশোধিত'}
            </span>
          </div>
          <div
            className={`font-mono tabular-nums text-2xl font-semibold ${
              metrics.totalDue > 0 ? 'text-amber-700' : 'text-slate-900'
            }`}
          >
            {formatMoney(metrics.totalDue, currency)}
          </div>
          <div className="text-xs text-slate-500 flex items-center gap-2 pt-2 border-t border-slate-100 truncate">
            <span>
              {lang === 'en' ? 'Bills' : 'বিল'}:{' '}
              <strong className="font-mono tabular-nums font-medium text-slate-700">
                {formatMoney(metrics.expenseDue, currency)}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {lang === 'en' ? 'Labor/Shop' : 'মিস্ত্রি/দোকান'}:{' '}
              <strong className="font-mono tabular-nums font-medium text-slate-700">
                {formatMoney(metrics.workerDue + metrics.vendorDue, currency)}
              </strong>
            </span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>{t.cashInHand}</span>
            <button
              type="button"
              onClick={() => onNavigateTab('vendors')}
              className="text-xs font-medium text-slate-700 hover:text-slate-900 underline underline-offset-2 cursor-pointer"
            >
              {lang === 'en' ? 'Manage Funds' : 'ফান্ড দেখুন'}
            </button>
          </div>
          <div
            className={`font-mono tabular-nums text-2xl font-semibold ${
              metrics.cashInHand < 0 ? 'text-red-600' : 'text-slate-900'
            }`}
          >
            {formatMoney(metrics.cashInHand, currency)}
          </div>
          <div className="text-xs text-slate-500 flex items-center justify-between pt-2 border-t border-slate-100">
            <span>{t.fundsAdded}</span>
            <span className="font-mono tabular-nums font-medium text-slate-800">
              {formatMoney(metrics.totalFunds, currency)}
            </span>
          </div>
        </div>
      </div>

      {/* Main Analytics Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Daily Spend Trend Chart */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-4 mb-6">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                {t.dailySpendTrend}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                {activeHoverBar
                  ? `${activeHoverBar.date} · ${formatMoney(activeHoverBar.amount, currency)}`
                  : lang === 'en'
                    ? 'Hover or tap a day bar to inspect exact daily spend'
                    : 'যেকোনো দিনের খরচের পরিমাণ দেখতে বারে কার্সর রাখুন'}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onOpenReport}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>{lang === 'en' ? 'Export Report' : 'রিপোর্ট'}</span>
              </button>
              <button
                type="button"
                onClick={onOpenAddExpense}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {t.logExpense}
              </button>
            </div>
          </div>

          {dailyBars.length === 0 ? (
            <div className="flex-1 min-h-[200px] flex flex-col items-center justify-center text-center border border-dashed border-slate-200 rounded-lg p-6">
              <p className="text-sm font-medium text-slate-700">
                {t.noExpensesTitle}
              </p>
              <p className="text-xs text-slate-500 mt-1 max-w-sm">
                {t.noExpensesDesc}
              </p>
              <button
                type="button"
                onClick={onOpenAddExpense}
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {t.logFirstExpense}
              </button>
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-end pt-4">
              <div className="h-48 flex items-end gap-2 sm:gap-3 border-b border-slate-200 pb-2">
                {dailyBars.map((bar) => (
                  <button
                    key={bar.date}
                    type="button"
                    onMouseEnter={() => setHoveredDay(bar.date)}
                    onMouseLeave={() => setHoveredDay(null)}
                    onFocus={() => setHoveredDay(bar.date)}
                    onClick={() => setHoveredDay(bar.date)}
                    aria-label={`${bar.date}: ${formatMoney(bar.amount, currency)}`}
                    className="flex-1 h-full flex flex-col items-center justify-end group focus:outline-none cursor-pointer"
                  >
                    <div
                      style={{ height: `${bar.heightPct}%` }}
                      className={`w-full max-w-[34px] rounded-t-md transition-colors ${
                        hoveredDay === bar.date
                          ? 'bg-slate-900'
                          : 'bg-slate-300 group-hover:bg-slate-700'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 sm:gap-3 pt-2">
                {dailyBars.map((bar) => (
                  <div
                    key={bar.date}
                    className="flex-1 text-center font-mono tabular-nums text-[10px] text-slate-500 truncate"
                  >
                    {bar.shortDate}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Category Breakdown */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="font-display text-base font-semibold text-slate-900 mb-4">
            {t.categoryBreakdown}
          </h2>
          <div className="divide-y divide-slate-100">
            {categoryTotals.map((item) => (
              <div
                key={item.cat}
                className="py-2.5 flex items-center justify-between gap-4 text-sm"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-slate-700 font-medium truncate">
                      {item.label}
                    </span>
                    <span className="font-mono tabular-nums text-slate-900 font-medium shrink-0">
                      {formatMoney(item.amount, currency)}
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-slate-800 rounded-full"
                      style={{ width: `${item.pct}%` }}
                    />
                  </div>
                </div>
                <span className="font-mono tabular-nums text-xs text-slate-500 w-9 text-right shrink-0">
                  {item.pct}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Phase Breakdown + Recent Entries */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="font-display text-base font-semibold text-slate-900 mb-4">
            {t.phaseBreakdown}
          </h2>
          <div className="space-y-3">
            {phaseTotals.map((p) => (
              <div key={p.phase} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">{p.label}</span>
                  <span className="font-mono tabular-nums text-slate-900">
                    {formatMoney(p.amount, currency)}{' '}
                    <span className="text-slate-400">({p.pctOfSpend}%)</span>
                  </span>
                </div>
                <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-slate-700 rounded-full"
                    style={{ width: `${p.barWidth}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-4 mb-4">
              <h2 className="font-display text-base font-semibold text-slate-900">
                {t.recentEntries}
              </h2>
              <button
                type="button"
                onClick={() => onNavigateTab('ledger')}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{t.viewAll}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {recentExpenses.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-500">
                {t.noExpensesDesc}
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {recentExpenses.map((exp) => {
                  const due = Math.max(0, (exp.totalAmount || 0) - (exp.paidAmount || 0));
                  return (
                    <div
                      key={exp.id}
                      className="py-3 flex items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 truncate">
                          {exp.title}
                        </div>
                        <div className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5 truncate">
                          <span className="font-mono tabular-nums">{exp.date}</span>
                          <span aria-hidden="true">·</span>
                          <span>{PHASE_LABELS[lang][exp.phase]}</span>
                          {exp.partyName ? (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="truncate">{exp.partyName}</span>
                            </>
                          ) : null}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono tabular-nums text-sm font-semibold text-slate-900">
                          {formatMoney(exp.totalAmount, currency)}
                        </div>
                        <div
                          className={`font-mono tabular-nums text-[11px] ${
                            due > 0 ? 'text-amber-700 font-medium' : 'text-emerald-700'
                          }`}
                        >
                          {due > 0
                            ? `${lang === 'en' ? 'Due' : 'বাকি'}: ${formatMoney(due, currency)}`
                            : lang === 'en'
                              ? 'Paid'
                              : 'পরিশোধিত'}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
