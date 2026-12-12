import { useState, type FormEvent } from 'react';
import {
  PAYMENT_METHODS,
  todayISO,
  formatMoney,
  type CurrencyCode,
  type FundEntry,
  type Language,
  type PaymentMethod,
  type VendorAccount,
} from '../types';
import { METHOD_LABELS, UI_TEXT } from '../i18n';
import { Edit3, Plus, Store, Trash2, Wallet, X } from 'lucide-react';

interface VendorsFundsViewProps {
  vendors: VendorAccount[];
  funds: FundEntry[];
  totalExpensesPaid: number;
  currency: CurrencyCode;
  lang: Language;
  loading: boolean;
  onCreateVendor: (
    payload: Omit<
      VendorAccount,
      'id' | 'ownerId' | 'projectId' | 'createdAt' | 'updatedAt'
    >
  ) => Promise<void>;
  onUpdateVendor: (
    id: string,
    payload: Omit<
      VendorAccount,
      'id' | 'ownerId' | 'projectId' | 'createdAt' | 'updatedAt'
    >
  ) => Promise<void>;
  onQuickUpdateVendor: (
    id: string,
    totalBilled: number,
    totalPaid: number
  ) => Promise<void>;
  onDeleteVendor: (id: string) => Promise<void>;
  onCreateFund: (
    payload: Omit<
      FundEntry,
      'id' | 'ownerId' | 'projectId' | 'createdAt' | 'updatedAt'
    >
  ) => Promise<void>;
  onDeleteFund: (id: string) => Promise<void>;
}

export function VendorsFundsView({
  vendors,
  funds,
  totalExpensesPaid,
  currency,
  lang,
  loading,
  onCreateVendor,
  onUpdateVendor,
  onQuickUpdateVendor,
  onDeleteVendor,
  onCreateFund,
  onDeleteFund,
}: VendorsFundsViewProps) {
  const t = UI_TEXT[lang];
  const [vendorModal, setVendorModal] = useState(false);
  const [editingVendor, setEditingVendor] = useState<VendorAccount | null>(null);
  const [shopName, setShopName] = useState('');
  const [category, setCategory] = useState('Cement & Rod');
  const [phone, setPhone] = useState('');
  const [totalBilled, setTotalBilled] = useState('0');
  const [totalPaid, setTotalPaid] = useState('0');
  const [vNotes, setVNotes] = useState('');

  const [payVendor, setPayVendor] = useState<VendorAccount | null>(null);
  const [vendorPayAmt, setVendorPayAmt] = useState('');

  const [fundModal, setFundModal] = useState(false);
  const [fDate, setFDate] = useState(todayISO());
  const [fSource, setFSource] = useState('');
  const [fAmount, setFAmount] = useState('');
  const [fMethod, setFMethod] = useState<PaymentMethod>('cash');
  const [fNotes, setFNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const openAddVendor = () => {
    setEditingVendor(null);
    setShopName('');
    setCategory('Cement & Rod');
    setPhone('');
    setTotalBilled('0');
    setTotalPaid('0');
    setVNotes('');
    setVendorModal(true);
  };

  const openEditVendor = (v: VendorAccount) => {
    setEditingVendor(v);
    setShopName(v.shopName);
    setCategory(v.category);
    setPhone(v.phone);
    setTotalBilled(String(v.totalBilled));
    setTotalPaid(String(v.totalPaid));
    setVNotes(v.notes);
    setVendorModal(true);
  };

  const handleVendorSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!shopName.trim()) return;
    setSaving(true);
    try {
      const payload = {
        shopName: shopName.trim(),
        category: category.trim(),
        phone: phone.trim(),
        totalBilled: Math.max(0, parseFloat(totalBilled) || 0),
        totalPaid: Math.max(0, parseFloat(totalPaid) || 0),
        notes: vNotes.trim(),
      };
      if (editingVendor) {
        await onUpdateVendor(editingVendor.id, payload);
      } else {
        await onCreateVendor(payload);
      }
      setVendorModal(false);
    } finally {
      setSaving(false);
    }
  };

  const handleVendorPay = async (e: FormEvent) => {
    e.preventDefault();
    if (!payVendor) return;
    const amt = Math.max(0, parseFloat(vendorPayAmt) || 0);
    setSaving(true);
    try {
      await onQuickUpdateVendor(
        payVendor.id,
        payVendor.totalBilled,
        (payVendor.totalPaid || 0) + amt
      );
      setPayVendor(null);
      setVendorPayAmt('');
    } finally {
      setSaving(false);
    }
  };

  const handleFundSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!fSource.trim()) return;
    setSaving(true);
    try {
      await onCreateFund({
        date: fDate,
        source: fSource.trim(),
        amount: Math.max(0, parseFloat(fAmount) || 0),
        method: fMethod,
        notes: fNotes.trim(),
      });
      setFundModal(false);
      setFSource('');
      setFAmount('');
      setFNotes('');
    } finally {
      setSaving(false);
    }
  };

  const totalFunds = funds.reduce((s, f) => s + (f.amount || 0), 0);
  const cashBalance = totalFunds - totalExpensesPaid;
  const vendorDueTotal = vendors.reduce(
    (s, v) => s + Math.max(0, (v.totalBilled || 0) - (v.totalPaid || 0)),
    0
  );

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-44 bg-white border border-slate-200 rounded-xl animate-pulse" />
        <div className="h-44 bg-white border border-slate-200 rounded-xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Section 1: Vendor & Shop Accounts */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              {lang === 'en'
                ? 'Vendor & Hardware Shop Accounts (Dokan Baki)'
                : 'দোকান ও সাপ্লায়ার বাকি হিসাব'}
            </h2>
            <p className="text-xs text-slate-500 mt-1 flex items-center gap-2">
              <span>{vendors.length} {lang === 'en' ? 'shops' : 'টি দোকান'}</span>
              <span aria-hidden="true">·</span>
              <span>
                {lang === 'en' ? 'Total Payable (Baki)' : 'মোট দোকান বাকি'}:{' '}
                <strong
                  className={`font-mono tabular-nums ${
                    vendorDueTotal > 0 ? 'text-amber-700' : 'text-emerald-700'
                  }`}
                >
                  {formatMoney(vendorDueTotal, currency)}
                </strong>
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={openAddVendor}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {t.addVendor}
          </button>
        </div>

        {vendors.length === 0 ? (
          <div className="py-12 px-6 text-center">
            <Store className="w-7 h-7 text-slate-300 mx-auto mb-2.5" />
            <p className="text-sm font-medium text-slate-900">
              {lang === 'en'
                ? 'No hardware shops or dealers added yet'
                : 'এখনো কোনো দোকান বা ডিলার যোগ করা হয়নি'}
            </p>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              {lang === 'en'
                ? 'Track credit purchases from cement dealers, brickfields, sanitary stores, and hardware shops.'
                : 'রড-সিমেন্ট ডিলার, ইটভাটা ও হার্ডওয়্যার দোকানের বাকি ও পরিশোধের হিসাব রাখুন।'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[12px] font-semibold text-slate-600">
                  <th className="py-3 px-4">{lang === 'en' ? 'Shop / Dealer' : 'দোকানের নাম'}</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">
                    {lang === 'en' ? 'Total Billed' : 'মোট বিল'}
                  </th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">
                    {lang === 'en' ? 'Paid' : 'পরিশোধ'}
                  </th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">{t.dueBaki}</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">{t.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {vendors.map((v) => {
                  const due = (v.totalBilled || 0) - (v.totalPaid || 0);
                  return (
                    <tr key={v.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">{v.shopName}</div>
                        <div className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                          {v.category && <span>{v.category}</span>}
                          {v.phone && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono">{v.phone}</span>
                            </>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                        {formatMoney(v.totalBilled, currency)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {formatMoney(v.totalPaid, currency)}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                          due > 0 ? 'text-amber-700' : 'text-emerald-700'
                        }`}
                      >
                        {due > 0 ? formatMoney(due, currency) : '—'}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setPayVendor(v);
                              setVendorPayAmt(due > 0 ? String(Math.round(due)) : '');
                            }}
                            className="px-2.5 py-1 text-xs font-medium text-slate-700 border border-slate-200 rounded-md hover:bg-slate-100 cursor-pointer"
                          >
                            {lang === 'en' ? 'Pay' : 'পরিশোধ'}
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditVendor(v)}
                            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteVendor(v.id)}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md cursor-pointer"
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

      {/* Section 2: Project Funds Inflow */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              {lang === 'en'
                ? 'Project Funds & Capital Inflow (Taka Joma)'
                : 'ফান্ড ও নগদ জমার হিসাব'}
            </h2>
            <p className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-2">
              <span>
                {t.fundsAdded}:{' '}
                <strong className="font-mono tabular-nums text-slate-900">
                  {formatMoney(totalFunds, currency)}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {t.totalPaid}:{' '}
                <strong className="font-mono tabular-nums text-slate-900">
                  {formatMoney(totalExpensesPaid, currency)}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {t.cashInHand}:{' '}
                <strong
                  className={`font-mono tabular-nums ${
                    cashBalance < 0 ? 'text-red-600' : 'text-emerald-700'
                  }`}
                >
                  {formatMoney(cashBalance, currency)}
                </strong>
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setFDate(todayISO());
              setFSource('');
              setFAmount('');
              setFMethod('cash');
              setFNotes('');
              setFundModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {t.addFund}
          </button>
        </div>

        {funds.length === 0 ? (
          <div className="py-12 px-6 text-center">
            <Wallet className="w-7 h-7 text-slate-300 mx-auto mb-2.5" />
            <p className="text-sm font-medium text-slate-900">
              {lang === 'en'
                ? 'No project funds recorded yet'
                : 'এখনো কোনো ফান্ড জমা লেখা হয়নি'}
            </p>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              {lang === 'en'
                ? 'Log funds allocated to your 4th floor construction (personal savings, bank withdrawal, loan) to monitor real-time cash balance.'
                : 'কাজের জন্য বরাদ্দকৃত টাকা (সঞ্চয়, ব্যাংক উত্তোলন, লোন) যোগ করুন যেন হাতে থাকা নগদ হিসাব ঠিক থাকে।'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[12px] font-semibold text-slate-600">
                  <th className="py-3 px-4 whitespace-nowrap">{t.date}</th>
                  <th className="py-3 px-4">{lang === 'en' ? 'Fund Source' : 'টাকার উৎস'}</th>
                  <th className="py-3 px-4 whitespace-nowrap">{lang === 'en' ? 'Method' : 'মাধ্যম'}</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">{lang === 'en' ? 'Amount' : 'পরিমাণ'}</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">{t.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {[...funds]
                  .sort((a, b) => b.date.localeCompare(a.date))
                  .map((f) => (
                    <tr key={f.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                        {f.date}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">{f.source}</div>
                        {f.notes && (
                          <div className="text-xs text-slate-500 mt-0.5">{f.notes}</div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {METHOD_LABELS[lang][f.method]}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-emerald-700 whitespace-nowrap">
                        +{formatMoney(f.amount, currency)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onDeleteFund(f.id)}
                          aria-label={t.delete}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Vendor Modal */}
      {vendorModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-slate-900">
                {editingVendor
                  ? lang === 'en'
                    ? 'Edit Shop / Vendor'
                    : 'দোকান এডিট'
                  : t.addVendor}
              </h3>
              <button
                type="button"
                onClick={() => setVendorModal(false)}
                className="p-1 text-slate-500 hover:text-slate-900 rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleVendorSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {lang === 'en' ? 'Shop / Dealer Name' : 'দোকানের নাম'}
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'en' ? 'Supply Type' : 'ধরন'}
                  </label>
                  <input
                    type="text"
                    maxLength={60}
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'en' ? 'Phone' : 'ফোন'}
                  </label>
                  <input
                    type="text"
                    maxLength={30}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'en' ? 'Total Billed' : 'মোট বিল'}
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={totalBilled}
                    onChange={(e) => setTotalBilled(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'en' ? 'Total Paid' : 'মোট পরিশোধ'}
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={totalPaid}
                    onChange={(e) => setTotalPaid(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {lang === 'en' ? 'Notes' : 'নোট'}
                </label>
                <input
                  type="text"
                  maxLength={300}
                  value={vNotes}
                  onChange={(e) => setVNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setVendorModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg cursor-pointer"
                >
                  {saving ? '...' : t.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Pay Vendor Modal */}
      {payVendor && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-slate-900">
                {lang === 'en' ? 'Pay Vendor Due' : 'দোকান বাকি পরিশোধ'}
              </h3>
              <button
                type="button"
                onClick={() => setPayVendor(null)}
                className="p-1 text-slate-500 hover:text-slate-900 rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleVendorPay} className="p-5 space-y-4">
              <p className="text-xs text-slate-600">{payVendor.shopName}</p>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {lang === 'en' ? 'Payment Amount' : 'পরিশোধের পরিমাণ'}
                </label>
                <input
                  type="number"
                  step="any"
                  min="1"
                  required
                  value={vendorPayAmt}
                  onChange={(e) => setVendorPayAmt(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPayVendor(null)}
                  className="px-3.5 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg cursor-pointer"
                >
                  {saving ? '...' : t.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Fund Inflow Modal */}
      {fundModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-slate-900">
                {t.addFund}
              </h3>
              <button
                type="button"
                onClick={() => setFundModal(false)}
                className="p-1 text-slate-500 hover:text-slate-900 rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleFundSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t.date}
                  </label>
                  <input
                    type="date"
                    required
                    value={fDate}
                    onChange={(e) => setFDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'en' ? 'Method' : 'মাধ্যম'}
                  </label>
                  <select
                    value={fMethod}
                    onChange={(e) => setFMethod(e.target.value as PaymentMethod)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m} value={m}>
                        {METHOD_LABELS[lang][m]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {lang === 'en' ? 'Source' : 'উৎস'}
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={fSource}
                  onChange={(e) => setFSource(e.target.value)}
                  placeholder={
                    lang === 'en'
                      ? 'e.g., Bank Withdrawal / Personal Savings'
                      : 'যেমন: ব্যাংক থেকে তোলা / ব্যক্তিগত সঞ্চয়'
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {lang === 'en' ? 'Amount' : 'টাকার পরিমাণ'}
                </label>
                <input
                  type="number"
                  step="any"
                  min="1"
                  required
                  value={fAmount}
                  onChange={(e) => setFAmount(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {lang === 'en' ? 'Notes' : 'নোট'}
                </label>
                <input
                  type="text"
                  maxLength={300}
                  value={fNotes}
                  onChange={(e) => setFNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setFundModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg cursor-pointer"
                >
                  {saving ? '...' : t.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
