import { useEffect, useState, type FormEvent } from 'react';
import {
  CATEGORIES,
  PAYMENT_METHODS,
  PHASES,
  todayISO,
  type ConstructionPhase,
  type CurrencyCode,
  type Expense,
  type ExpenseCategory,
  type Language,
  type PaymentMethod,
  formatMoney,
} from '../types';
import { CATEGORY_LABELS, METHOD_LABELS, PHASE_LABELS, UI_TEXT } from '../i18n';
import { X } from 'lucide-react';

interface ExpenseModalProps {
  open: boolean;
  editing: Expense | null;
  currency: CurrencyCode;
  lang: Language;
  onClose: () => void;
  onSave: (
    payload: Omit<
      Expense,
      'id' | 'ownerId' | 'projectId' | 'createdAt' | 'updatedAt'
    >,
    editingId?: string
  ) => Promise<void>;
}

const QUICK_PRESETS: Array<{
  labelEn: string;
  labelBn: string;
  title: string;
  phase: ConstructionPhase;
  category: ExpenseCategory;
  unit: string;
}> = [
  {
    labelEn: 'Cement',
    labelBn: 'সিমেন্ট',
    title: 'Portland Cement',
    phase: 'structure',
    category: 'materials',
    unit: 'Bag',
  },
  {
    labelEn: 'MS Rod',
    labelBn: 'রড',
    title: 'MS Steel Rod',
    phase: 'structure',
    category: 'materials',
    unit: 'Kg',
  },
  {
    labelEn: 'Bricks',
    labelBn: 'ইট',
    title: '1st Class Bricks (Eet)',
    phase: 'brickwork',
    category: 'materials',
    unit: 'Pcs',
  },
  {
    labelEn: 'Sand / Khoa',
    labelBn: 'বালু / খোয়া',
    title: 'Sand / Stone Chips',
    phase: 'roof_slab',
    category: 'materials',
    unit: 'CFT',
  },
  {
    labelEn: 'Mistri Hajira',
    labelBn: 'মিস্ত্রি হাজিরা',
    title: 'Rajmistri & Jogali Daily Wages',
    phase: 'structure',
    category: 'labor',
    unit: 'Person-Day',
  },
  {
    labelEn: 'Transport',
    labelBn: 'গাড়ি ভাড়া',
    title: 'Truck / Van Delivery & Labor Carrying',
    phase: 'misc',
    category: 'transport',
    unit: 'Trip',
  },
  {
    labelEn: 'Tea & Nasta',
    labelBn: 'চা-নাস্তা',
    title: 'Site Tea & Nasta',
    phase: 'misc',
    category: 'food',
    unit: 'Day',
  },
];

export function ExpenseModal({
  open,
  editing,
  currency,
  lang,
  onClose,
  onSave,
}: ExpenseModalProps) {
  const t = UI_TEXT[lang];
  const [date, setDate] = useState(todayISO());
  const [phase, setPhase] = useState<ConstructionPhase>('structure');
  const [category, setCategory] = useState<ExpenseCategory>('materials');
  const [title, setTitle] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [unit, setUnit] = useState('Bag');
  const [unitPrice, setUnitPrice] = useState('0');
  const [totalAmount, setTotalAmount] = useState('0');
  const [manualTotal, setManualTotal] = useState(false);
  const [paidAmount, setPaidAmount] = useState('0');
  const [payFull, setPayFull] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [partyName, setPartyName] = useState('');
  const [receiptNo, setReceiptNo] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setErrMsg(null);
    if (editing) {
      setDate(editing.date);
      setPhase(editing.phase);
      setCategory(editing.category);
      setTitle(editing.title);
      setQuantity(String(editing.quantity));
      setUnit(editing.unit);
      setUnitPrice(String(editing.unitPrice));
      setTotalAmount(String(editing.totalAmount));
      setManualTotal(true);
      setPaidAmount(String(editing.paidAmount));
      setPayFull(editing.paidAmount >= editing.totalAmount);
      setPaymentMethod(editing.paymentMethod);
      setPartyName(editing.partyName);
      setReceiptNo(editing.receiptNo);
      setNotes(editing.notes);
    } else {
      setDate(todayISO());
      setPhase('structure');
      setCategory('materials');
      setTitle('');
      setQuantity('1');
      setUnit('Bag');
      setUnitPrice('');
      setTotalAmount('0');
      setManualTotal(false);
      setPaidAmount('0');
      setPayFull(true);
      setPaymentMethod('cash');
      setPartyName('');
      setReceiptNo('');
      setNotes('');
    }
  }, [open, editing]);

  useEffect(() => {
    if (manualTotal) return;
    const q = parseFloat(quantity) || 0;
    const p = parseFloat(unitPrice) || 0;
    const computed = Math.round(q * p * 100) / 100;
    setTotalAmount(String(computed));
    if (payFull) {
      setPaidAmount(String(computed));
    }
  }, [quantity, unitPrice, manualTotal, payFull]);

  useEffect(() => {
    if (payFull) {
      setPaidAmount(totalAmount);
    }
  }, [payFull, totalAmount]);

  if (!open) return null;

  const numTotal = Math.max(0, parseFloat(totalAmount) || 0);
  const numPaid = Math.min(numTotal, Math.max(0, parseFloat(paidAmount) || 0));
  const numDue = Math.max(0, numTotal - numPaid);

  const applyPreset = (p: (typeof QUICK_PRESETS)[number]) => {
    setTitle(p.title);
    setPhase(p.phase);
    setCategory(p.category);
    setUnit(p.unit);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrMsg(
        lang === 'en'
          ? 'Please enter an item or work description.'
          : 'অনুগ্রহ করে খরচের বিবরণ লিখুন।'
      );
      return;
    }
    setSaving(true);
    setErrMsg(null);
    try {
      await onSave(
        {
          date,
          phase,
          category,
          title: title.trim(),
          quantity: Math.max(0, parseFloat(quantity) || 0),
          unit: unit.trim() || 'pcs',
          unitPrice: Math.max(0, parseFloat(unitPrice) || 0),
          totalAmount: numTotal,
          paidAmount: numPaid,
          paymentMethod,
          partyName: partyName.trim(),
          receiptNo: receiptNo.trim(),
          notes: notes.trim(),
        },
        editing?.id
      );
      onClose();
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Failed to save entry.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl my-8 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            {editing
              ? lang === 'en'
                ? 'Edit Expense Entry'
                : 'খরচের হিসাব এডিট করুন'
              : t.logExpense}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {!editing && (
            <div>
              <div className="text-xs font-medium text-slate-500 mb-2">
                {lang === 'en' ? 'Quick Fill Common Items' : 'দ্রুত নির্বাচন'}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_PRESETS.map((p) => (
                  <button
                    key={p.labelEn}
                    type="button"
                    onClick={() => applyPreset(p)}
                    className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {lang === 'en' ? p.labelEn : p.labelBn}
                  </button>
                ))}
              </div>
            </div>
          )}

          {errMsg && (
            <div className="p-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg">
              {errMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t.date}
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {lang === 'en' ? 'Work Phase' : 'কাজের ধাপ'}
              </label>
              <select
                value={phase}
                onChange={(e) => setPhase(e.target.value as ConstructionPhase)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                {PHASES.map((ph) => (
                  <option key={ph} value={ph}>
                    {PHASE_LABELS[lang][ph]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {lang === 'en' ? 'Category' : 'খাত'}
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[lang][cat]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              {lang === 'en' ? 'Item / Work Description' : 'বিবরণ'}
            </label>
            <input
              type="text"
              maxLength={160}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                lang === 'en'
                  ? 'e.g., 50 Bags Shah Cement / 4 Rajmistri + 6 Jogali'
                  : 'যেমন: ৫০ বস্তা সিমেন্ট / ৪ জন রাজমিস্ত্রি + ৬ জন জোগালি'
              }
              required
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {lang === 'en' ? 'Quantity' : 'পরিমাণ'}
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={quantity}
                onChange={(e) => {
                  setManualTotal(false);
                  setQuantity(e.target.value);
                }}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {lang === 'en' ? 'Unit' : 'একক'}
              </label>
              <input
                type="text"
                maxLength={32}
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="Bag / CFT / Day"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {lang === 'en' ? 'Unit Rate' : 'একক দর'}
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={unitPrice}
                onChange={(e) => {
                  setManualTotal(false);
                  setUnitPrice(e.target.value);
                }}
                placeholder="0"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t.total}
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={totalAmount}
                onChange={(e) => {
                  setManualTotal(true);
                  setTotalAmount(e.target.value);
                }}
                required
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums font-semibold focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 bg-slate-50 border border-slate-200 rounded-lg">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-slate-700">
                  {t.paid}
                </label>
                <button
                  type="button"
                  onClick={() => setPayFull(!payFull)}
                  className="text-[11px] font-medium text-slate-700 underline underline-offset-2 cursor-pointer"
                >
                  {payFull
                    ? lang === 'en'
                      ? 'Partial Pay'
                      : 'আংশিক পেমেন্ট'
                    : lang === 'en'
                      ? 'Paid Full'
                      : 'পুরো পরিশোধ'}
                </button>
              </div>
              <input
                type="number"
                step="any"
                min="0"
                max={numTotal}
                value={paidAmount}
                onChange={(e) => {
                  setPayFull(false);
                  setPaidAmount(e.target.value);
                }}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t.dueBaki}
              </label>
              <div
                className={`px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white font-mono tabular-nums font-semibold ${
                  numDue > 0 ? 'text-amber-700' : 'text-emerald-700'
                }`}
              >
                {formatMoney(numDue, currency)}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {lang === 'en' ? 'Payment Method' : 'পেমেন্ট মাধ্যম'}
              </label>
              <select
                value={paymentMethod}
                onChange={(e) =>
                  setPaymentMethod(e.target.value as PaymentMethod)
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {METHOD_LABELS[lang][m]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {lang === 'en' ? 'Shop / Mistri / Person Name' : 'দোকান বা ব্যক্তির নাম'}
              </label>
              <input
                type="text"
                maxLength={120}
                value={partyName}
                onChange={(e) => setPartyName(e.target.value)}
                placeholder={
                  lang === 'en'
                    ? 'e.g., Bismillah Traders / Karim Mistri'
                    : 'যেমন: বিসমিল্লাহ ট্রেডার্স / করিম মিস্ত্রি'
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {lang === 'en' ? 'Memo / Voucher No.' : 'ভাউচার / মেমো নং'}
              </label>
              <input
                type="text"
                maxLength={60}
                value={receiptNo}
                onChange={(e) => setReceiptNo(e.target.value)}
                placeholder="e.g., INV-402"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              {lang === 'en' ? 'Notes (Optional)' : 'নোট (ঐচ্ছিক)'}
            </label>
            <input
              type="text"
              maxLength={400}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={
                lang === 'en'
                  ? 'e.g., Delivered to 4th floor roof via hoist'
                  : 'যেমন: ৪র্থ তলার ছাদে তোলা হয়েছে'
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {saving ? '...' : t.save}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
