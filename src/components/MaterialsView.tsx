import { useState, type FormEvent } from 'react';
import {
  formatMoney,
  type CurrencyCode,
  type Language,
  type MaterialItem,
} from '../types';
import { UI_TEXT } from '../i18n';
import { Edit3, Minus, Package, Plus, Trash2, X } from 'lucide-react';

interface MaterialsViewProps {
  materials: MaterialItem[];
  currency: CurrencyCode;
  lang: Language;
  loading: boolean;
  onCreate: (
    payload: Omit<
      MaterialItem,
      'id' | 'ownerId' | 'projectId' | 'createdAt' | 'updatedAt'
    >
  ) => Promise<void>;
  onUpdate: (
    id: string,
    payload: Omit<
      MaterialItem,
      'id' | 'ownerId' | 'projectId' | 'createdAt' | 'updatedAt'
    >
  ) => Promise<void>;
  onLogUsage: (id: string, nextUsedQty: number) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onSeedStarter: () => Promise<void>;
}

export function MaterialsView({
  materials,
  currency,
  lang,
  loading,
  onCreate,
  onUpdate,
  onLogUsage,
  onDelete,
  onSeedStarter,
}: MaterialsViewProps) {
  const t = UI_TEXT[lang];
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<MaterialItem | null>(null);
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('Bag');
  const [purchasedQty, setPurchasedQty] = useState('0');
  const [usedQty, setUsedQty] = useState('0');
  const [avgUnitCost, setAvgUnitCost] = useState('0');
  const [minAlertQty, setMinAlertQty] = useState('10');
  const [supplierName, setSupplierName] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const openAdd = () => {
    setEditing(null);
    setName('');
    setUnit('Bag');
    setPurchasedQty('0');
    setUsedQty('0');
    setAvgUnitCost('0');
    setMinAlertQty('10');
    setSupplierName('');
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (m: MaterialItem) => {
    setEditing(m);
    setName(m.name);
    setUnit(m.unit);
    setPurchasedQty(String(m.purchasedQty));
    setUsedQty(String(m.usedQty));
    setAvgUnitCost(String(m.avgUnitCost));
    setMinAlertQty(String(m.minAlertQty));
    setSupplierName(m.supplierName);
    setNotes(m.notes);
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        unit: unit.trim() || 'pcs',
        purchasedQty: Math.max(0, parseFloat(purchasedQty) || 0),
        usedQty: Math.max(0, parseFloat(usedQty) || 0),
        avgUnitCost: Math.max(0, parseFloat(avgUnitCost) || 0),
        minAlertQty: Math.max(0, parseFloat(minAlertQty) || 0),
        supplierName: supplierName.trim(),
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

  const totalInventoryValue = materials.reduce((s, m) => {
    const rem = Math.max(0, (m.purchasedQty || 0) - (m.usedQty || 0));
    return s + rem * (m.avgUnitCost || 0);
  }, 0);

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        {[0, 1, 2, 3].map((i) => (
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
              ? 'Site Material Stock & Consumption'
              : 'সাইট মালামালের স্টক ও ব্যবহার'}
          </h2>
          <p className="text-xs text-slate-500 mt-1 flex items-center gap-2">
            <span>
              {materials.length} {lang === 'en' ? 'items tracked' : 'টি আইটেম'}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {lang === 'en' ? 'Remaining Stock Value' : 'মজুদ মালামালের মূল্য'}:{' '}
              <strong className="font-mono tabular-nums text-slate-900">
                {formatMoney(totalInventoryValue, currency)}
              </strong>
            </span>
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          {materials.length === 0 && (
            <button
              type="button"
              disabled={seeding}
              onClick={async () => {
                setSeeding(true);
                try {
                  await onSeedStarter();
                } finally {
                  setSeeding(false);
                }
              }}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {seeding ? '...' : t.loadStarterMaterials}
            </button>
          )}
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {t.addMaterial}
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {materials.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <Package className="w-8 h-8 text-slate-300 mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-900">
              {lang === 'en'
                ? 'No materials tracked in stock yet'
                : 'এখনো কোনো মালামালের স্টক যোগ করা হয়নি'}
            </p>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              {lang === 'en'
                ? 'Track cement bags, rod tonnage, bricks, sand, and khoa delivered vs. used on site so nothing goes unaccounted for.'
                : 'সিমেন্ট, রড, ইট, বালু ও খোয়ার ক্রয় এবং প্রতিদিনের ব্যবহার ট্র্যাক করুন যেন কোনো অপচয় বা ঘাটতি না হয়।'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[12px] font-semibold text-slate-600">
                  <th className="py-3 px-4">{lang === 'en' ? 'Material' : 'মালামাল'}</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">
                    {lang === 'en' ? 'Purchased' : 'মোট ক্রয়'}
                  </th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">
                    {lang === 'en' ? 'Used' : 'ব্যবহৃত'}
                  </th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">
                    {lang === 'en' ? 'In Stock' : 'অবশিষ্ট মজুদ'}
                  </th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">
                    {lang === 'en' ? 'Est. Value' : 'আনুমানিক মূল্য'}
                  </th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">
                    {lang === 'en' ? 'Quick Usage' : 'ব্যবহার আপডেট'}
                  </th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">{t.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {materials.map((m) => {
                  const remaining = Math.max(0, (m.purchasedQty || 0) - (m.usedQty || 0));
                  const lowStock =
                    m.purchasedQty > 0 && remaining <= (m.minAlertQty || 0);
                  return (
                    <tr
                      key={m.id}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">{m.name}</div>
                        <div className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                          <span className="font-mono tabular-nums">
                            {formatMoney(m.avgUnitCost, currency)} / {m.unit}
                          </span>
                          {m.supplierName ? (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{m.supplierName}</span>
                            </>
                          ) : null}
                          {lowStock && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-red-600 font-medium">
                                {lang === 'en' ? 'Low stock' : 'স্টক কম'}
                              </span>
                            </>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {m.purchasedQty} {m.unit}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                        {m.usedQty} {m.unit}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                          lowStock ? 'text-red-600' : 'text-slate-900'
                        }`}
                      >
                        {remaining} {m.unit}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {formatMoney(remaining * (m.avgUnitCost || 0), currency)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              onLogUsage(m.id, Math.max(0, (m.usedQty || 0) - 1))
                            }
                            aria-label="Decrease used"
                            className="p-1 text-slate-600 border border-slate-200 rounded hover:bg-slate-100 cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onLogUsage(m.id, (m.usedQty || 0) + 1)}
                            aria-label="Increase used"
                            className="p-1 text-slate-600 border border-slate-200 rounded hover:bg-slate-100 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(m)}
                            aria-label={t.edit}
                            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(m.id)}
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
                    ? 'Edit Material'
                    : 'মালামাল এডিট'
                  : t.addMaterial}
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
              <div className="grid grid-cols-3 gap-4">
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'en' ? 'Material Name' : 'মালামালের নাম'}
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Shah Cement / 16mm Rod"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'en' ? 'Unit' : 'একক'}
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={32}
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    placeholder="Bag / Kg / CFT"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'en' ? 'Purchased' : 'মোট ক্রয়'}
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={purchasedQty}
                    onChange={(e) => setPurchasedQty(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'en' ? 'Used' : 'ব্যবহৃত'}
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={usedQty}
                    onChange={(e) => setUsedQty(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'en' ? 'Unit Cost' : 'দর'}
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={avgUnitCost}
                    onChange={(e) => setAvgUnitCost(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'en' ? 'Low Alert' : 'সতর্ক সীমা'}
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={minAlertQty}
                    onChange={(e) => setMinAlertQty(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {lang === 'en' ? 'Primary Supplier' : 'সাপ্লায়ার / দোকান'}
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={supplierName}
                  onChange={(e) => setSupplierName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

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
    </div>
  );
}
