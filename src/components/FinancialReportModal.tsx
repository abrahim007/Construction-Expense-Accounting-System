import { useMemo, useState } from 'react';
import {
  PHASES,
  formatMoney,
  todayISO,
  type CurrencyCode,
  type Expense,
  type FundEntry,
  type Language,
  type MaterialItem,
  type Project,
  type VendorAccount,
  type WorkerAccount,
} from '../types';
import {
  CATEGORY_LABELS,
  METHOD_LABELS,
  PHASE_LABELS,
  ROLE_LABELS,
} from '../i18n';
import { Download, Printer, X } from 'lucide-react';

interface FinancialReportModalProps {
  open: boolean;
  project: Project;
  expenses: Expense[];
  workers: WorkerAccount[];
  vendors: VendorAccount[];
  funds: FundEntry[];
  materials: MaterialItem[];
  lang: Language;
  onClose: () => void;
}

function csvCell(val: unknown): string {
  return `"${String(val ?? '').replace(/"/g, '""')}"`;
}

export function FinancialReportModal({
  open,
  project,
  expenses,
  workers,
  vendors,
  funds,
  materials,
  lang,
  onClose,
}: FinancialReportModalProps) {
  const currency: CurrencyCode = project.currency || 'BDT';
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [includeSummary, setIncludeSummary] = useState(true);
  const [includeExpenses, setIncludeExpenses] = useState(true);
  const [includeWorkers, setIncludeWorkers] = useState(true);
  const [includeVendorsFunds, setIncludeVendorsFunds] = useState(true);

  const filteredExpenses = useMemo(() => {
    return [...expenses]
      .filter((e) => {
        if (dateFrom && e.date < dateFrom) return false;
        if (dateTo && e.date > dateTo) return false;
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [expenses, dateFrom, dateTo]);

  const filteredFunds = useMemo(() => {
    return [...funds]
      .filter((f) => {
        if (dateFrom && f.date < dateFrom) return false;
        if (dateTo && f.date > dateTo) return false;
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [funds, dateFrom, dateTo]);

  const summary = useMemo(() => {
    const expTotal = filteredExpenses.reduce(
      (s, e) => s + (e.totalAmount || 0),
      0
    );
    const expPaid = filteredExpenses.reduce(
      (s, e) => s + (e.paidAmount || 0),
      0
    );
    const expDue = Math.max(0, expTotal - expPaid);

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

    const fundsTotal = filteredFunds.reduce((s, f) => s + (f.amount || 0), 0);
    const allExpensesPaid = expenses.reduce(
      (s, e) => s + (e.paidAmount || 0),
      0
    );
    const allFundsTotal = funds.reduce((s, f) => s + (f.amount || 0), 0);
    const cashInHand = allFundsTotal - allExpensesPaid;
    const remainingBudget = (project.totalBudget || 0) - expTotal;
    const totalDue = expDue + workerDue + vendorDue;

    const phaseBreakdown = PHASES.map((phase) => {
      const amount = filteredExpenses
        .filter((e) => e.phase === phase)
        .reduce((s, e) => s + (e.totalAmount || 0), 0);
      const pct = expTotal > 0 ? Math.round((amount / expTotal) * 100) : 0;
      return { phase, label: PHASE_LABELS[lang][phase], amount, pct };
    }).filter((p) => p.amount > 0);

    const stockValue = materials.reduce((s, m) => {
      const rem = Math.max(0, (m.purchasedQty || 0) - (m.usedQty || 0));
      return s + rem * (m.avgUnitCost || 0);
    }, 0);

    return {
      expTotal,
      expPaid,
      expDue,
      workerEarned,
      workerPaid,
      workerDue,
      vendorBilled,
      vendorPaid,
      vendorDue,
      fundsTotal,
      cashInHand,
      remainingBudget,
      totalDue,
      phaseBreakdown,
      stockValue,
    };
  }, [
    filteredExpenses,
    filteredFunds,
    expenses,
    funds,
    workers,
    vendors,
    materials,
    project.totalBudget,
    lang,
  ]);

  if (!open) return null;

  const periodLabel =
    dateFrom || dateTo
      ? `${dateFrom || '...'} → ${dateTo || '...'}`
      : lang === 'en'
        ? 'All Dates (Complete Project)'
        : 'সকল তারিখ (সম্পূর্ণ হিসাব)';

  const handleDownloadCompleteCsv = () => {
    const lines: string[] = [];

    lines.push([csvCell('4TH FLOOR CONSTRUCTION FINANCIAL REPORT')].join(','));
    lines.push([csvCell('Project'), csvCell(project.name)].join(','));
    lines.push([csvCell('Location'), csvCell(project.location || '-')].join(','));
    lines.push([csvCell('Report Period'), csvCell(periodLabel)].join(','));
    lines.push([csvCell('Generated Date'), csvCell(todayISO())].join(','));
    lines.push('');

    if (includeSummary) {
      lines.push([csvCell('SECTION 1: FINANCIAL SUMMARY'), csvCell(`Currency: ${currency}`)].join(','));
      lines.push([csvCell('Metric'), csvCell('Amount')].join(','));
      lines.push([csvCell('Planned Total Budget'), csvCell(project.totalBudget || 0)].join(','));
      lines.push([csvCell('Expenses Billed (Period)'), csvCell(summary.expTotal)].join(','));
      lines.push([csvCell('Expenses Paid (Period)'), csvCell(summary.expPaid)].join(','));
      lines.push([csvCell('Expenses Due / Baki (Period)'), csvCell(summary.expDue)].join(','));
      lines.push([csvCell('Remaining Budget'), csvCell(summary.remainingBudget)].join(','));
      lines.push([csvCell('Total Worker Wages Earned'), csvCell(summary.workerEarned)].join(','));
      lines.push([csvCell('Total Worker Wages Paid'), csvCell(summary.workerPaid)].join(','));
      lines.push([csvCell('Total Worker Due'), csvCell(summary.workerDue)].join(','));
      lines.push([csvCell('Total Vendor Due (Dokan Baki)'), csvCell(summary.vendorDue)].join(','));
      lines.push([csvCell('Total Combined Open Due'), csvCell(summary.totalDue)].join(','));
      lines.push([csvCell('Funds Added (Period)'), csvCell(summary.fundsTotal)].join(','));
      lines.push([csvCell('Overall Cash in Hand'), csvCell(summary.cashInHand)].join(','));
      lines.push([csvCell('Estimated Remaining Site Stock Value'), csvCell(summary.stockValue)].join(','));
      lines.push('');

      if (summary.phaseBreakdown.length > 0) {
        lines.push([csvCell('PHASE BREAKDOWN'), csvCell('Amount'), csvCell('Share %')].join(','));
        for (const p of summary.phaseBreakdown) {
          lines.push([csvCell(p.label), csvCell(p.amount), csvCell(`${p.pct}%`)].join(','));
        }
        lines.push('');
      }
    }

    if (includeExpenses) {
      lines.push([csvCell('SECTION 2: DAILY EXPENSES LEDGER')].join(','));
      lines.push(
        [
          'Date',
          'Description',
          'Work Phase',
          'Category',
          'Quantity',
          'Unit',
          'Unit Rate',
          'Total Amount',
          'Paid Amount',
          'Due (Baki)',
          'Payment Method',
          'Party / Shop',
          'Receipt No',
          'Notes',
        ]
          .map(csvCell)
          .join(',')
      );
      for (const e of filteredExpenses) {
        const due = Math.max(0, (e.totalAmount || 0) - (e.paidAmount || 0));
        lines.push(
          [
            e.date,
            e.title,
            PHASE_LABELS[lang][e.phase],
            CATEGORY_LABELS[lang][e.category],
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
          ]
            .map(csvCell)
            .join(',')
        );
      }
      lines.push(
        [
          'TOTAL',
          `${filteredExpenses.length} entries`,
          '',
          '',
          '',
          '',
          '',
          summary.expTotal,
          summary.expPaid,
          summary.expDue,
          '',
          '',
          '',
          '',
        ]
          .map(csvCell)
          .join(',')
      );
      lines.push('');
    }

    if (includeWorkers) {
      lines.push([csvCell('SECTION 3: WORKER & CONTRACTOR WAGES')].join(','));
      lines.push(
        [
          'Name',
          'Role',
          'Phone',
          'Pay Type',
          'Daily Rate',
          'Days Worked',
          'Contract Amount',
          'Total Earned',
          'Paid / Advance',
          'Balance Due',
          'Notes',
        ]
          .map(csvCell)
          .join(',')
      );
      for (const w of workers) {
        const earned =
          w.billingType === 'contract'
            ? w.contractAmount || 0
            : (w.dailyRate || 0) * (w.daysWorked || 0);
        const bal = earned - (w.paidAmount || 0);
        lines.push(
          [
            w.name,
            ROLE_LABELS[lang][w.role],
            w.phone,
            w.billingType,
            w.dailyRate,
            w.daysWorked,
            w.contractAmount,
            earned,
            w.paidAmount,
            bal,
            w.notes,
          ]
            .map(csvCell)
            .join(',')
        );
      }
      lines.push(
        [
          'TOTAL',
          `${workers.length} workers`,
          '',
          '',
          '',
          '',
          '',
          summary.workerEarned,
          summary.workerPaid,
          summary.workerDue,
          '',
        ]
          .map(csvCell)
          .join(',')
      );
      lines.push('');
    }

    if (includeVendorsFunds) {
      lines.push([csvCell('SECTION 4: VENDOR & SHOP ACCOUNTS')].join(','));
      lines.push(
        ['Shop Name', 'Category', 'Phone', 'Total Billed', 'Total Paid', 'Due (Baki)', 'Notes']
          .map(csvCell)
          .join(',')
      );
      for (const v of vendors) {
        lines.push(
          [
            v.shopName,
            v.category,
            v.phone,
            v.totalBilled,
            v.totalPaid,
            (v.totalBilled || 0) - (v.totalPaid || 0),
            v.notes,
          ]
            .map(csvCell)
            .join(',')
        );
      }
      lines.push('');

      lines.push([csvCell('SECTION 5: PROJECT FUNDS INFLOW')].join(','));
      lines.push(
        ['Date', 'Source', 'Method', 'Amount', 'Notes'].map(csvCell).join(',')
      );
      for (const f of filteredFunds) {
        lines.push(
          [
            f.date,
            f.source,
            METHOD_LABELS[lang][f.method],
            f.amount,
            f.notes,
          ]
            .map(csvCell)
            .join(',')
        );
      }
    }

    const csv = '\uFEFF' + lines.join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `4th-floor-financial-report-${todayISO()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrintPdf = () => {
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/55 flex items-start justify-center p-4 overflow-y-auto print:static print:inset-auto print:bg-white print:p-0 print:overflow-visible print:block"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-5xl my-4 overflow-hidden print:border-0 print:rounded-none print:my-0 print:max-w-none">
        {/* Controls Toolbar (hidden during print) */}
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-4 print:hidden">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              {lang === 'en'
                ? 'Financial Ledger & Wage Report'
                : 'সম্পূর্ণ আর্থিক হিসাব ও মজুরি রিপোর্ট'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {lang === 'en'
                ? 'Filter dates or sections, then print / save as PDF or download complete CSV.'
                : 'তারিখ ও অংশ নির্বাচন করে PDF হিসেবে প্রিন্ট বা সম্পূর্ণ CSV ডাউনলোড করুন।'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleDownloadCompleteCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>
                {lang === 'en' ? 'Download Complete CSV' : 'সম্পূর্ণ CSV ডাউনলোড'}
              </span>
            </button>
            <button
              type="button"
              onClick={handlePrintPdf}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>
                {lang === 'en' ? 'Print / Save PDF' : 'প্রিন্ট / PDF সেভ'}
              </span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-200/70 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Date & Section Filters (hidden during print) */}
        <div className="px-6 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4 text-xs print:hidden">
          <div className="flex flex-wrap items-center gap-2 text-slate-600">
            <span className="font-medium text-slate-700">
              {lang === 'en' ? 'Period:' : 'সময়কাল:'}
            </span>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="px-2.5 py-1 border border-slate-300 rounded-md font-mono text-xs"
            />
            <span>—</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="px-2.5 py-1 border border-slate-300 rounded-md font-mono text-xs"
            />
            {(dateFrom || dateTo) && (
              <button
                type="button"
                onClick={() => {
                  setDateFrom('');
                  setDateTo('');
                }}
                className="underline text-slate-700 ml-1 cursor-pointer"
              >
                {lang === 'en' ? 'Reset' : 'রিসেট'}
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4 text-slate-700">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={includeSummary}
                onChange={(e) => setIncludeSummary(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>{lang === 'en' ? 'Summary' : 'সারসংক্ষেপ'}</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={includeExpenses}
                onChange={(e) => setIncludeExpenses(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>{lang === 'en' ? 'Daily Expenses' : 'দৈনিক খরচ'}</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={includeWorkers}
                onChange={(e) => setIncludeWorkers(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>{lang === 'en' ? 'Worker Wages' : 'মিস্ত্রি মজুরি'}</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={includeVendorsFunds}
                onChange={(e) => setIncludeVendorsFunds(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>{lang === 'en' ? 'Vendors & Funds' : 'দোকান ও ফান্ড'}</span>
            </label>
          </div>
        </div>

        {/* Printable Document Content */}
        <div
          id="printable-financial-report"
          className="p-6 sm:p-10 space-y-8 text-slate-900 bg-white print:p-0"
        >
          {/* Report Header */}
          <div className="border-b-2 border-slate-900 pb-4 flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-xs font-medium text-slate-500">
                {lang === 'en'
                  ? 'Construction Financial Statement'
                  : 'নির্মাণ কাজের পূর্ণাঙ্গ আর্থিক বিবরণী'}
              </div>
              <h1 className="font-display text-2xl font-bold text-slate-900 mt-0.5">
                {project.name}
              </h1>
              <div className="text-xs text-slate-600 flex flex-wrap items-center gap-2 mt-1">
                {project.location && <span>{project.location}</span>}
                {project.location && <span aria-hidden="true">·</span>}
                <span>
                  {lang === 'en' ? 'Started' : 'শুরু'}:{' '}
                  <span className="font-mono">{project.startDate}</span>
                </span>
              </div>
            </div>
            <div className="text-right text-xs text-slate-600 space-y-0.5">
              <div>
                <span className="text-slate-500">
                  {lang === 'en' ? 'Period' : 'সময়কাল'}:{' '}
                </span>
                <span className="font-medium text-slate-900">{periodLabel}</span>
              </div>
              <div>
                <span className="text-slate-500">
                  {lang === 'en' ? 'Printed' : 'প্রিন্ট তারিখ'}:{' '}
                </span>
                <span className="font-mono text-slate-900">{todayISO()}</span>
              </div>
            </div>
          </div>

          {/* Section 1: Summary & Phase Breakdown */}
          {includeSummary && (
            <section className="space-y-5 break-inside-avoid">
              <h2 className="font-display text-sm font-bold text-slate-900 border-b border-slate-200 pb-1.5">
                {lang === 'en'
                  ? '01. Executive Financial Summary'
                  : '০১. আর্থিক সারসংক্ষেপ'}
              </h2>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 border border-slate-200 rounded-lg p-4">
                <div>
                  <div className="text-[11px] text-slate-500">
                    {lang === 'en' ? 'Planned Total Budget' : 'মোট বাজেট'}
                  </div>
                  <div className="font-mono tabular-nums text-base font-semibold text-slate-900 mt-0.5">
                    {formatMoney(project.totalBudget || 0, currency)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">
                    {lang === 'en' ? 'Total Expenses Billed' : 'মোট খরচ (বিল)'}
                  </div>
                  <div className="font-mono tabular-nums text-base font-semibold text-slate-900 mt-0.5">
                    {formatMoney(summary.expTotal, currency)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">
                    {lang === 'en' ? 'Remaining Budget' : 'অবশিষ্ট বাজেট'}
                  </div>
                  <div className="font-mono tabular-nums text-base font-semibold text-slate-900 mt-0.5">
                    {formatMoney(summary.remainingBudget, currency)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">
                    {lang === 'en' ? 'Expenses Paid' : 'খরচ পরিশোধ'}
                  </div>
                  <div className="font-mono tabular-nums text-base font-semibold text-slate-900 mt-0.5">
                    {formatMoney(summary.expPaid, currency)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">
                    {lang === 'en'
                      ? 'Total Open Due (Bills + Labor + Shop)'
                      : 'মোট বাকি (বিল + মিস্ত্রি + দোকান)'}
                  </div>
                  <div className="font-mono tabular-nums text-base font-semibold text-amber-700 mt-0.5">
                    {formatMoney(summary.totalDue, currency)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">
                    {lang === 'en' ? 'Overall Cash in Hand' : 'হাতে নগদ জমা'}
                  </div>
                  <div className="font-mono tabular-nums text-base font-semibold text-slate-900 mt-0.5">
                    {formatMoney(summary.cashInHand, currency)}
                  </div>
                </div>
              </div>

              {summary.phaseBreakdown.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-slate-700 mb-2">
                    {lang === 'en'
                      ? 'Cost Breakdown by Work Phase'
                      : 'কাজের ধাপ অনুযায়ী খরচ'}
                  </h3>
                  <table className="w-full text-left border-collapse text-xs border border-slate-200">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <th className="py-2 px-3">
                          {lang === 'en' ? 'Work Phase' : 'কাজের ধাপ'}
                        </th>
                        <th className="py-2 px-3 text-right">
                          {lang === 'en' ? 'Amount' : 'পরিমাণ'}
                        </th>
                        <th className="py-2 px-3 text-right">
                          {lang === 'en' ? 'Share' : 'শতাংশ'}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {summary.phaseBreakdown.map((p) => (
                        <tr key={p.phase}>
                          <td className="py-1.5 px-3 font-medium text-slate-800">
                            {p.label}
                          </td>
                          <td className="py-1.5 px-3 text-right font-mono tabular-nums">
                            {formatMoney(p.amount, currency)}
                          </td>
                          <td className="py-1.5 px-3 text-right font-mono tabular-nums text-slate-500">
                            {p.pct}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* Section 2: Daily Expenses Ledger */}
          {includeExpenses && (
            <section className="space-y-3">
              <div className="flex items-baseline justify-between border-b border-slate-200 pb-1.5">
                <h2 className="font-display text-sm font-bold text-slate-900">
                  {lang === 'en'
                    ? '02. Daily Expenses Ledger'
                    : '০২. প্রতিদিনের খরচের তালিকা'}
                </h2>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {filteredExpenses.length} {lang === 'en' ? 'entries' : 'এন্ট্রি'}
                </span>
              </div>

              {filteredExpenses.length === 0 ? (
                <p className="text-xs text-slate-500 py-3">
                  {lang === 'en'
                    ? 'No expenses recorded in this period.'
                    : 'এই সময়কালে কোনো খরচ পাওয়া যায়নি।'}
                </p>
              ) : (
                <table className="w-full text-left border-collapse text-xs border border-slate-200">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <th className="py-2 px-2.5 whitespace-nowrap">
                        {lang === 'en' ? 'Date' : 'তারিখ'}
                      </th>
                      <th className="py-2 px-2.5">
                        {lang === 'en' ? 'Item / Party' : 'বিবরণ ও দোকান'}
                      </th>
                      <th className="py-2 px-2.5 whitespace-nowrap">
                        {lang === 'en' ? 'Phase / Cat' : 'ধাপ ও খাত'}
                      </th>
                      <th className="py-2 px-2.5 text-right whitespace-nowrap">
                        {lang === 'en' ? 'Qty' : 'পরিমাণ'}
                      </th>
                      <th className="py-2 px-2.5 text-right whitespace-nowrap">
                        {lang === 'en' ? 'Total' : 'মোট'}
                      </th>
                      <th className="py-2 px-2.5 text-right whitespace-nowrap">
                        {lang === 'en' ? 'Paid' : 'পরিশোধ'}
                      </th>
                      <th className="py-2 px-2.5 text-right whitespace-nowrap">
                        {lang === 'en' ? 'Due' : 'বাকি'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredExpenses.map((e) => {
                      const due = Math.max(
                        0,
                        (e.totalAmount || 0) - (e.paidAmount || 0)
                      );
                      return (
                        <tr key={e.id} className="break-inside-avoid">
                          <td className="py-1.5 px-2.5 font-mono tabular-nums whitespace-nowrap text-slate-600">
                            {e.date}
                          </td>
                          <td className="py-1.5 px-2.5">
                            <div className="font-medium text-slate-900">
                              {e.title}
                            </div>
                            {(e.partyName || e.receiptNo) && (
                              <div className="text-[11px] text-slate-500">
                                {[e.partyName, e.receiptNo ? `#${e.receiptNo}` : '']
                                  .filter(Boolean)
                                  .join(' · ')}
                              </div>
                            )}
                          </td>
                          <td className="py-1.5 px-2.5 text-slate-600">
                            <div>{PHASE_LABELS[lang][e.phase]}</div>
                            <div className="text-[11px] text-slate-400">
                              {CATEGORY_LABELS[lang][e.category]}
                            </div>
                          </td>
                          <td className="py-1.5 px-2.5 text-right font-mono tabular-nums whitespace-nowrap text-slate-600">
                            {e.quantity} {e.unit}
                          </td>
                          <td className="py-1.5 px-2.5 text-right font-mono tabular-nums font-medium whitespace-nowrap">
                            {formatMoney(e.totalAmount, currency)}
                          </td>
                          <td className="py-1.5 px-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                            {formatMoney(e.paidAmount, currency)}
                          </td>
                          <td className="py-1.5 px-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                            {due > 0 ? formatMoney(due, currency) : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-50 border-t-2 border-slate-300 font-semibold">
                      <td colSpan={4} className="py-2 px-2.5 text-right">
                        {lang === 'en' ? 'Total Expenses' : 'সর্বমোট খরচ'}
                      </td>
                      <td className="py-2 px-2.5 text-right font-mono tabular-nums">
                        {formatMoney(summary.expTotal, currency)}
                      </td>
                      <td className="py-2 px-2.5 text-right font-mono tabular-nums">
                        {formatMoney(summary.expPaid, currency)}
                      </td>
                      <td className="py-2 px-2.5 text-right font-mono tabular-nums">
                        {formatMoney(summary.expDue, currency)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              )}
            </section>
          )}

          {/* Section 3: Worker & Contractor Wages */}
          {includeWorkers && (
            <section className="space-y-3 break-inside-avoid">
              <div className="flex items-baseline justify-between border-b border-slate-200 pb-1.5">
                <h2 className="font-display text-sm font-bold text-slate-900">
                  {lang === 'en'
                    ? '03. Worker & Contractor Wages'
                    : '০৩. মিস্ত্রি ও ঠিকাদার মজুরি'}
                </h2>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {workers.length} {lang === 'en' ? 'accounts' : 'জন'}
                </span>
              </div>

              {workers.length === 0 ? (
                <p className="text-xs text-slate-500 py-2">
                  {lang === 'en'
                    ? 'No worker or contractor accounts recorded.'
                    : 'কোনো মিস্ত্রি বা ঠিকাদার হিসাব নেই।'}
                </p>
              ) : (
                <table className="w-full text-left border-collapse text-xs border border-slate-200">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <th className="py-2 px-2.5">
                        {lang === 'en' ? 'Name & Role' : 'নাম ও পদবি'}
                      </th>
                      <th className="py-2 px-2.5 text-right">
                        {lang === 'en' ? 'Rate / Contract' : 'দর / চুক্তি'}
                      </th>
                      <th className="py-2 px-2.5 text-right">
                        {lang === 'en' ? 'Days' : 'দিন'}
                      </th>
                      <th className="py-2 px-2.5 text-right">
                        {lang === 'en' ? 'Earned' : 'মোট পাওনা'}
                      </th>
                      <th className="py-2 px-2.5 text-right">
                        {lang === 'en' ? 'Paid' : 'প্রদত্ত'}
                      </th>
                      <th className="py-2 px-2.5 text-right">
                        {lang === 'en' ? 'Balance' : 'বাকি / অগ্রিম'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {workers.map((w) => {
                      const earned =
                        w.billingType === 'contract'
                          ? w.contractAmount || 0
                          : (w.dailyRate || 0) * (w.daysWorked || 0);
                      const bal = earned - (w.paidAmount || 0);
                      return (
                        <tr key={w.id}>
                          <td className="py-1.5 px-2.5">
                            <span className="font-medium text-slate-900">
                              {w.name}
                            </span>{' '}
                            <span className="text-slate-500">
                              · {ROLE_LABELS[lang][w.role]}
                            </span>
                          </td>
                          <td className="py-1.5 px-2.5 text-right font-mono tabular-nums">
                            {w.billingType === 'contract'
                              ? formatMoney(w.contractAmount, currency)
                              : `${formatMoney(w.dailyRate, currency)}/d`}
                          </td>
                          <td className="py-1.5 px-2.5 text-right font-mono tabular-nums">
                            {w.billingType === 'daily' ? w.daysWorked : '—'}
                          </td>
                          <td className="py-1.5 px-2.5 text-right font-mono tabular-nums font-medium">
                            {formatMoney(earned, currency)}
                          </td>
                          <td className="py-1.5 px-2.5 text-right font-mono tabular-nums">
                            {formatMoney(w.paidAmount, currency)}
                          </td>
                          <td className="py-1.5 px-2.5 text-right font-mono tabular-nums">
                            {bal < 0
                              ? `${lang === 'en' ? 'Adv' : 'অগ্রিম'} ${formatMoney(
                                  Math.abs(bal),
                                  currency
                                )}`
                              : bal > 0
                                ? formatMoney(bal, currency)
                                : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-50 border-t-2 border-slate-300 font-semibold">
                      <td colSpan={3} className="py-2 px-2.5 text-right">
                        {lang === 'en' ? 'Total Wages' : 'সর্বমোট মজুরি'}
                      </td>
                      <td className="py-2 px-2.5 text-right font-mono tabular-nums">
                        {formatMoney(summary.workerEarned, currency)}
                      </td>
                      <td className="py-2 px-2.5 text-right font-mono tabular-nums">
                        {formatMoney(summary.workerPaid, currency)}
                      </td>
                      <td className="py-2 px-2.5 text-right font-mono tabular-nums">
                        {formatMoney(summary.workerDue, currency)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              )}
            </section>
          )}

          {/* Section 4: Vendors & Funds */}
          {includeVendorsFunds && (
            <section className="grid grid-cols-1 sm:grid-cols-2 gap-6 break-inside-avoid">
              <div className="space-y-2">
                <h2 className="font-display text-sm font-bold text-slate-900 border-b border-slate-200 pb-1.5">
                  {lang === 'en'
                    ? '04. Vendor & Shop Accounts'
                    : '০৪. দোকান বাকি হিসাব'}
                </h2>
                {vendors.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    {lang === 'en' ? 'No vendors recorded.' : 'কোনো দোকান নেই।'}
                  </p>
                ) : (
                  <table className="w-full text-left border-collapse text-xs border border-slate-200">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <th className="py-1.5 px-2.5">
                          {lang === 'en' ? 'Shop' : 'দোকান'}
                        </th>
                        <th className="py-1.5 px-2.5 text-right">
                          {lang === 'en' ? 'Billed' : 'বিল'}
                        </th>
                        <th className="py-1.5 px-2.5 text-right">
                          {lang === 'en' ? 'Due' : 'বাকি'}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {vendors.map((v) => {
                        const due = (v.totalBilled || 0) - (v.totalPaid || 0);
                        return (
                          <tr key={v.id}>
                            <td className="py-1.5 px-2.5 font-medium">
                              {v.shopName}
                            </td>
                            <td className="py-1.5 px-2.5 text-right font-mono tabular-nums">
                              {formatMoney(v.totalBilled, currency)}
                            </td>
                            <td className="py-1.5 px-2.5 text-right font-mono tabular-nums">
                              {due > 0 ? formatMoney(due, currency) : '—'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>

              <div className="space-y-2">
                <h2 className="font-display text-sm font-bold text-slate-900 border-b border-slate-200 pb-1.5">
                  {lang === 'en'
                    ? '05. Project Fund Inflows'
                    : '০৫. ফান্ড জমা'}
                </h2>
                {filteredFunds.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    {lang === 'en'
                      ? 'No funds recorded in this period.'
                      : 'কোনো ফান্ড জমা নেই।'}
                  </p>
                ) : (
                  <table className="w-full text-left border-collapse text-xs border border-slate-200">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <th className="py-1.5 px-2.5">
                          {lang === 'en' ? 'Date & Source' : 'তারিখ ও উৎস'}
                        </th>
                        <th className="py-1.5 px-2.5 text-right">
                          {lang === 'en' ? 'Amount' : 'পরিমাণ'}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredFunds.map((f) => (
                        <tr key={f.id}>
                          <td className="py-1.5 px-2.5">
                            <span className="font-mono text-slate-500">
                              {f.date}
                            </span>{' '}
                            · <span className="font-medium">{f.source}</span>
                          </td>
                          <td className="py-1.5 px-2.5 text-right font-mono tabular-nums">
                            {formatMoney(f.amount, currency)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-slate-50 border-t-2 border-slate-300 font-semibold">
                        <td className="py-1.5 px-2.5">
                          {lang === 'en' ? 'Total Funds' : 'মোট জমা'}
                        </td>
                        <td className="py-1.5 px-2.5 text-right font-mono tabular-nums">
                          {formatMoney(summary.fundsTotal, currency)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                )}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
