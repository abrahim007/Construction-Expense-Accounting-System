import { useState, type FormEvent } from 'react';
import {
  WORKER_ROLES,
  formatMoney,
  type BillingType,
  type CurrencyCode,
  type Language,
  type WorkerAccount,
  type WorkerRole,
} from '../types';
import { ROLE_LABELS, UI_TEXT } from '../i18n';
import { Edit3, FileText, HardHat, Plus, Trash2, X } from 'lucide-react';

interface WorkersViewProps {
  workers: WorkerAccount[];
  currency: CurrencyCode;
  lang: Language;
  loading: boolean;
  onCreate: (
    payload: Omit<
      WorkerAccount,
      'id' | 'ownerId' | 'projectId' | 'createdAt' | 'updatedAt'
    >
  ) => Promise<void>;
  onUpdate: (
    id: string,
    payload: Omit<
      WorkerAccount,
      'id' | 'ownerId' | 'projectId' | 'createdAt' | 'updatedAt'
    >
  ) => Promise<void>;
  onQuickUpdate: (
    id: string,
    daysWorked: number,
    paidAmount: number
  ) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onOpenReport: () => void;
}

export function WorkersView({
  workers,
  currency,
  lang,
  loading,
  onCreate,
  onUpdate,
  onQuickUpdate,
  onDelete,
  onOpenReport,
}: WorkersViewProps) {
  const t = UI_TEXT[lang];
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<WorkerAccount | null>(null);
  const [payModalWorker, setPayModalWorker] = useState<WorkerAccount | null>(null);
  const [payDelta, setPayDelta] = useState('');

  const [name, setName] = useState('');
  const [role, setRole] = useState<WorkerRole>('rajmistri');
  const [phone, setPhone] = useState('');
  const [billingType, setBillingType] = useState<BillingType>('daily');
  const [dailyRate, setDailyRate] = useState('700');
  const [daysWorked, setDaysWorked] = useState('0');
  const [contractAmount, setContractAmount] = useState('0');
  const [paidAmount, setPaidAmount] = useState('0');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const openAdd = () => {
    setEditing(null);
    setName('');
    setRole('rajmistri');
    setPhone('');
    setBillingType('daily');
    setDailyRate('700');
    setDaysWorked('0');
    setContractAmount('0');
    setPaidAmount('0');
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (w: WorkerAccount) => {
    setEditing(w);
    setName(w.name);
    setRole(w.role);
    setPhone(w.phone);
    setBillingType(w.billingType);
    setDailyRate(String(w.dailyRate));
    setDaysWorked(String(w.daysWorked));
    setContractAmount(String(w.contractAmount));
    setPaidAmount(String(w.paidAmount));
    setNotes(w.notes);
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        role,
        phone: phone.trim(),
        billingType,
        dailyRate: Math.max(0, parseFloat(dailyRate) || 0),
        daysWorked: Math.max(0, parseFloat(daysWorked) || 0),
        contractAmount: Math.max(0, parseFloat(contractAmount) || 0),
        paidAmount: Math.max(0, parseFloat(paidAmount) || 0),
        notes: notes.trim(),
      };
      if (editing) {
        await onUpdate(editing.id, payload);
      } else {
        await onCreate(payload);
      }
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handlePaymentSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!payModalWorker) return;
    const addAmt = Math.max(0, parseFloat(payDelta) || 0);
    setSaving(true);
    try {
      await onQuickUpdate(
        payModalWorker.id,
        payModalWorker.daysWorked,
        (payModalWorker.paidAmount || 0) + addAmt
      );
      setPayModalWorker(null);
      setPayDelta('');
    } finally {
      setSaving(false);
    }
  };

  const summary = workers.reduce(
    (acc, w) => {
      const earned =
        w.billingType === 'contract'
          ? w.contractAmount || 0
          : (w.dailyRate || 0) * (w.daysWorked || 0);
      acc.earned += earned;
      acc.paid += w.paidAmount || 0;
      return acc;
    },
    { earned: 0, paid: 0 }
  );
  const totalDue = Math.max(0, summary.earned - summary.paid);

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-10 bg-slate-100 rounded animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900">
            {lang === 'en'
              ? 'Mistri, Labor & Contractor Ledger'
              : 'মিস্ত্রি, জোগালি ও ঠিকাদার হিসাব'}
          </h2>
          <p className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-2">
            <span>
              {lang === 'en' ? 'Total Earned' : 'মোট বিল'}:{' '}
              <strong className="font-mono tabular-nums text-slate-900">
                {formatMoney(summary.earned, currency)}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {lang === 'en' ? 'Paid / Advance' : 'পরিশোধ / অগ্রিম'}:{' '}
              <strong className="font-mono tabular-nums text-slate-900">
                {formatMoney(summary.paid, currency)}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {t.dueBaki}:{' '}
              <strong
                className={`font-mono tabular-nums ${
                  totalDue > 0 ? 'text-amber-700' : 'text-emerald-700'
                }`}
              >
                {formatMoney(totalDue, currency)}
              </strong>
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenReport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{lang === 'en' ? 'Export Report' : 'রিপোর্ট'}</span>
          </button>
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {t.addWorker}
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {workers.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <HardHat className="w-8 h-8 text-slate-300 mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-900">
              {lang === 'en'
                ? 'No workers or contractors added yet'
                : 'এখনো কোনো মিস্ত্রি বা ঠিকাদার যোগ করা হয়নি'}
            </p>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              {lang === 'en'
                ? 'Add your Rajmistri, Jogali, Electrician, Plumber, or Contractor to track daily hajira, advances (khoraki), and remaining dues.'
                : 'রাজমিস্ত্রি, জোগালি, ইলেকট্রিশিয়ান বা ঠিকাদার যোগ করে দৈনিক হাজিরা, খোরাকি ও বকেয়া হিসাব রাখুন।'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[12px] font-semibold text-slate-600">
                  <th className="py-3 px-4">{lang === 'en' ? 'Name & Role' : 'নাম ও পদবি'}</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">
                    {lang === 'en' ? 'Rate / Contract' : 'দর / চুক্তি'}
                  </th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">
                    {lang === 'en' ? 'Days (Hajira)' : 'কাজের দিন'}
                  </th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">
                    {lang === 'en' ? 'Earned' : 'মোট পাওনা'}
                  </th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">
                    {lang === 'en' ? 'Paid' : 'প্রদত্ত'}
                  </th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">{t.dueBaki}</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">{t.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {workers.map((w) => {
                  const earned =
                    w.billingType === 'contract'
                      ? w.contractAmount || 0
                      : (w.dailyRate || 0) * (w.daysWorked || 0);
                  const balance = earned - (w.paidAmount || 0);
                  return (
                    <tr
                      key={w.id}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">{w.name}</div>
                        <div className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                          <span>{ROLE_LABELS[lang][w.role]}</span>
                          {w.phone ? (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono">{w.phone}</span>
                            </>
                          ) : null}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                        {w.billingType === 'contract'
                          ? `${formatMoney(w.contractAmount, currency)} (${
                              lang === 'en' ? 'Contract' : 'চুক্তি'
                            })`
                          : `${formatMoney(w.dailyRate, currency)} / ${
                              lang === 'en' ? 'day' : 'দিন'
                            }`}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                        {w.billingType === 'daily' ? (
                          <div className="inline-flex items-center gap-1.5">
                            <span className="text-slate-900 font-medium">
                              {w.daysWorked}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                onQuickUpdate(
                                  w.id,
                                  (w.daysWorked || 0) + 1,
                                  w.paidAmount || 0
                                )
                              }
                              className="px-2 py-0.5 text-[11px] font-medium text-slate-700 border border-slate-200 rounded hover:bg-slate-100 cursor-pointer"
                            >
                              +1
                            </button>
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                        {formatMoney(earned, currency)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {formatMoney(w.paidAmount, currency)}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                          balance > 0
                            ? 'text-amber-700'
                            : balance < 0
                              ? 'text-blue-700'
                              : 'text-emerald-700'
                        }`}
                      >
                        {balance < 0
                          ? `${lang === 'en' ? 'Adv' : 'অগ্রিম'} ${formatMoney(
                              Math.abs(balance),
                              currency
                            )}`
                          : balance > 0
                            ? formatMoney(balance, currency)
                            : '—'}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setPayModalWorker(w);
                              setPayDelta(
                                balance > 0 ? String(Math.round(balance)) : ''
                              );
                            }}
                            className="px-2.5 py-1 text-xs font-medium text-slate-700 border border-slate-200 rounded-md hover:bg-slate-100 cursor-pointer"
                          >
                            {lang === 'en' ? 'Pay' : 'টাকা দিন'}
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(w)}
                            aria-label={t.edit}
                            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(w.id)}
                            aria-label={t.delete}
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

      {/* Add/Edit Worker Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-slate-900">
                {editing
                  ? lang === 'en'
                    ? 'Edit Worker / Contractor'
                    : 'তথ্য পরিবর্তন'
                  : t.addWorker}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'en' ? 'Full Name' : 'নাম'}
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Md. Rahim Mistri"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'en' ? 'Role / Trade' : 'কাজের ধরন'}
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as WorkerRole)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {WORKER_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {ROLE_LABELS[lang][r]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'en' ? 'Phone' : 'মোবাইল নম্বর'}
                  </label>
                  <input
                    type="text"
                    maxLength={30}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'en' ? 'Pay Structure' : 'হিসাবের ধরন'}
                  </label>
                  <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setBillingType('daily')}
                      className={`flex-1 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                        billingType === 'daily'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      {lang === 'en' ? 'Daily Hajira' : 'দৈনিক হাজিরা'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setBillingType('contract')}
                      className={`flex-1 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                        billingType === 'contract'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      {lang === 'en' ? 'Contract' : 'চুক্তি'}
                    </button>
                  </div>
                </div>
              </div>

              {billingType === 'daily' ? (
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {lang === 'en' ? 'Daily Rate' : 'দৈনিক মজুরি'}
                    </label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={dailyRate}
                      onChange={(e) => setDailyRate(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {lang === 'en' ? 'Days Worked' : 'কাজের দিন'}
                    </label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={daysWorked}
                      onChange={(e) => setDaysWorked(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {lang === 'en' ? 'Paid So Far' : 'প্রদত্ত টাকা'}
                    </label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={paidAmount}
                      onChange={(e) => setPaidAmount(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums"
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {lang === 'en' ? 'Contract Amount' : 'চুক্তির মোট টাকা'}
                    </label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={contractAmount}
                      onChange={(e) => setContractAmount(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {lang === 'en' ? 'Paid / Advance' : 'প্রদত্ত / অগ্রিম'}
                    </label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={paidAmount}
                      onChange={(e) => setPaidAmount(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {lang === 'en' ? 'Notes' : 'নোট'}
                </label>
                <input
                  type="text"
                  maxLength={300}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="pt-2 flex justify-end gap-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
                >
                  {saving ? '...' : t.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Payment Modal */}
      {payModalWorker && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-slate-900">
                {lang === 'en' ? 'Record Payment' : 'টাকা পরিশোধ লিখুন'}
              </h3>
              <button
                type="button"
                onClick={() => setPayModalWorker(null)}
                className="p-1 text-slate-500 hover:text-slate-900 rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handlePaymentSubmit} className="p-5 space-y-4">
              <p className="text-xs text-slate-600">
                {payModalWorker.name} ·{' '}
                {ROLE_LABELS[lang][payModalWorker.role]}
              </p>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {lang === 'en' ? 'Amount Paying Now' : 'আজকে প্রদত্ত টাকা'}
                </label>
                <input
                  type="number"
                  step="any"
                  min="1"
                  required
                  value={payDelta}
                  onChange={(e) => setPayDelta(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPayModalWorker(null)}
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
    </div>
  );
}
