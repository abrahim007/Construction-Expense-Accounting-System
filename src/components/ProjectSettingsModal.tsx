import { useEffect, useState, type FormEvent } from 'react';
import {
  todayISO,
  type CurrencyCode,
  type Language,
  type Project,
} from '../types';
import { UI_TEXT } from '../i18n';
import { X } from 'lucide-react';

interface ProjectSettingsModalProps {
  open: boolean;
  project: Project | null;
  lang: Language;
  onClose?: () => void;
  onSave: (input: {
    name: string;
    location: string;
    totalBudget: number;
    startDate: string;
    currency: CurrencyCode;
    notes: string;
  }) => Promise<void>;
}

export function ProjectSettingsModal({
  open,
  project,
  lang,
  onClose,
  onSave,
}: ProjectSettingsModalProps) {
  const t = UI_TEXT[lang];
  const [name, setName] = useState('4th Floor Construction');
  const [location, setLocation] = useState('');
  const [totalBudget, setTotalBudget] = useState('1500000');
  const [startDate, setStartDate] = useState(todayISO());
  const [currency, setCurrency] = useState<CurrencyCode>('BDT');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (project) {
      setName(project.name);
      setLocation(project.location);
      setTotalBudget(String(project.totalBudget));
      setStartDate(project.startDate);
      setCurrency(project.currency);
      setNotes(project.notes);
    } else {
      setName(lang === 'bn' ? '৪র্থ তলা নির্মাণ কাজ' : '4th Floor Construction');
      setLocation('');
      setTotalBudget('1500000');
      setStartDate(todayISO());
      setCurrency('BDT');
      setNotes('');
    }
  }, [project, open, lang]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        name: name.trim() || '4th Floor Construction',
        location: location.trim(),
        totalBudget: Math.max(0, parseFloat(totalBudget) || 0),
        startDate,
        currency,
        notes: notes.trim(),
      });
      if (onClose) onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            {project
              ? t.budgetSettings
              : lang === 'en'
                ? 'Initialize Your 4th Floor Ledger'
                : 'আপনার ৪র্থ তলার হিসাব খাতা শুরু করুন'}
          </h2>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              {lang === 'en' ? 'Project Name' : 'প্রজেক্টের নাম'}
            </label>
            <input
              type="text"
              required
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {lang === 'en' ? 'Planned Total Budget' : 'আনুমানিক মোট বাজেট'}
              </label>
              <input
                type="number"
                step="any"
                min="0"
                required
                value={totalBudget}
                onChange={(e) => setTotalBudget(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {lang === 'en' ? 'Currency' : 'মুদ্রা'}
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="BDT">BDT (৳ Taka)</option>
                <option value="INR">INR (₹ Rupee)</option>
                <option value="USD">USD ($ Dollar)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {lang === 'en' ? 'Start Date' : 'শুরুর তারিখ'}
              </label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {lang === 'en' ? 'House Address / Area' : 'বাড়ির ঠিকানা'}
              </label>
              <input
                type="text"
                maxLength={160}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder={lang === 'en' ? 'e.g., Mirpur, Dhaka' : 'যেমন: মিরপুর, ঢাকা'}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              {lang === 'en' ? 'Project Scope / Notes' : 'কাজের বিবরণ / নোট'}
            </label>
            <textarea
              rows={2}
              maxLength={500}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={
                lang === 'en'
                  ? 'e.g., 1450 sq ft 4th floor unit with 3 bedrooms & roof casting'
                  : 'যেমন: ১৪৫০ বর্গফুট ৪র্থ তলার কাজ, ৩ রুম ও ছাদ ঢালাই'
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="pt-2 flex justify-end gap-3 border-t border-slate-200">
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                {t.cancel}
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
            >
              {saving
                ? '...'
                : project
                  ? t.save
                  : lang === 'en'
                    ? 'Create 4th Floor Ledger'
                    : 'হিসাব খাতা শুরু করুন'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
