import { useEffect, useMemo, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FirebaseProvider, useAuth } from './components/FirebaseProvider';
import { OverviewView } from './components/OverviewView';
import { DailyLedgerView } from './components/DailyLedgerView';
import { ExpenseModal } from './components/ExpenseModal';
import { MaterialsView } from './components/MaterialsView';
import { WorkersView } from './components/WorkersView';
import { VendorsFundsView } from './components/VendorsFundsView';
import { ProjectSettingsModal } from './components/ProjectSettingsModal';
import { FinancialReportModal } from './components/FinancialReportModal';
import {
  createExpense,
  createFund,
  createMaterial,
  createProject,
  createVendor,
  createWorker,
  deleteExpense,
  deleteFund,
  deleteMaterial,
  deleteVendor,
  deleteWorker,
  logMaterialUsage,
  quickUpdateVendorLedger,
  quickUpdateWorkerAttendanceOrPay,
  seedStarterMaterials,
  settleExpenseDue,
  subscribeSubcollection,
  subscribeUserProjects,
  updateExpense,
  updateMaterial,
  updateProject,
  updateVendor,
  updateWorker,
} from './services/ledgerService';
import {
  todayISO,
  type CurrencyCode,
  type Expense,
  type FundEntry,
  type Language,
  type MaterialItem,
  type Project,
  type VendorAccount,
  type WorkerAccount,
} from './types';
import { UI_TEXT } from './i18n';
import {
  Building2,
  FileText,
  HardHat,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Plus,
  ReceiptText,
  Settings,
  Store,
  X,
} from 'lucide-react';

type NavTab = 'overview' | 'ledger' | 'materials' | 'workers' | 'vendors';

function LedgerWorkspace({
  lang,
  onLangChange,
}: {
  lang: Language;
  onLangChange: (lang: Language) => void;
}) {
  const { user, authReady, signOut } = useAuth();
  const uid = user?.uid;
  const t = UI_TEXT[lang];

  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [projects, setProjects] = useState<Project[]>([]);
  const [projectsLoaded, setProjectsLoaded] = useState(false);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [materials, setMaterials] = useState<MaterialItem[]>([]);
  const [workers, setWorkers] = useState<WorkerAccount[]>([]);
  const [vendors, setVendors] = useState<VendorAccount[]>([]);
  const [funds, setFunds] = useState<FundEntry[]>([]);
  const [subLoading, setSubLoading] = useState(true);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);

  // Onboarding state when no project exists
  const [initName, setInitName] = useState('4th Floor Construction');
  const [initBudget, setInitBudget] = useState('1500000');
  const [initLocation, setInitLocation] = useState('');
  const [initStartDate, setInitStartDate] = useState(todayISO());
  const [initCurrency, setInitCurrency] = useState<CurrencyCode>('BDT');
  const [creatingProject, setCreatingProject] = useState(false);

  if (fatalError) {
    throw fatalError;
  }

  useEffect(() => {
    if (!authReady || !uid) return;
    const unsub = subscribeUserProjects(
      uid,
      (list) => {
        setProjects(list);
        setProjectsLoaded(true);
        if (list.length > 0) {
          setActiveProjectId((prev) =>
            prev && list.some((p) => p.id === prev) ? prev : list[0].id
          );
        } else {
          setActiveProjectId(null);
          setSubLoading(false);
        }
      },
      (err) => setFatalError(err)
    );
    return unsub;
  }, [authReady, uid]);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) || null,
    [projects, activeProjectId]
  );

  useEffect(() => {
    if (!authReady || !uid || !activeProjectId) return;
    setSubLoading(true);
    let pending = 5;
    const markDone = () => {
      pending -= 1;
      if (pending <= 0) setSubLoading(false);
    };

    const u1 = subscribeSubcollection<Expense>(
      activeProjectId,
      'expenses',
      uid,
      (items) => {
        setExpenses(items);
        markDone();
      },
      (err) => setFatalError(err),
      300
    );
    const u2 = subscribeSubcollection<MaterialItem>(
      activeProjectId,
      'materials',
      uid,
      (items) => {
        setMaterials(items);
        markDone();
      },
      (err) => setFatalError(err),
      150
    );
    const u3 = subscribeSubcollection<WorkerAccount>(
      activeProjectId,
      'workers',
      uid,
      (items) => {
        setWorkers(items);
        markDone();
      },
      (err) => setFatalError(err),
      150
    );
    const u4 = subscribeSubcollection<VendorAccount>(
      activeProjectId,
      'vendors',
      uid,
      (items) => {
        setVendors(items);
        markDone();
      },
      (err) => setFatalError(err),
      150
    );
    const u5 = subscribeSubcollection<FundEntry>(
      activeProjectId,
      'funds',
      uid,
      (items) => {
        setFunds(items);
        markDone();
      },
      (err) => setFatalError(err),
      150
    );

    return () => {
      u1();
      u2();
      u3();
      u4();
      u5();
    };
  }, [authReady, uid, activeProjectId]);

  const totalExpensesPaid = useMemo(
    () => expenses.reduce((s, e) => s + (e.paidAmount || 0), 0),
    [expenses]
  );

  if (!projectsLoaded) {
    return (
      <div className="min-h-screen bg-[#F6F7F9] flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <div className="h-5 w-48 bg-slate-200 rounded animate-pulse" />
          <div className="h-4 w-full bg-slate-100 rounded animate-pulse" />
          <div className="h-10 w-36 bg-slate-200 rounded-lg animate-pulse" />
        </div>
      </div>
    );
  }

  if (!activeProject && uid) {
    return (
      <div className="min-h-screen bg-[#F6F7F9] flex flex-col justify-between p-6">
        <header className="max-w-3xl w-full mx-auto flex items-center justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <Building2 className="w-5 h-5 text-slate-900" />
            <span className="font-display text-lg font-bold text-slate-900 whitespace-nowrap">
              {t.appTitle}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
              <button
                type="button"
                onClick={() => onLangChange('en')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                  lang === 'en' ? 'bg-white text-slate-900' : 'text-slate-600'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => onLangChange('bn')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                  lang === 'bn' ? 'bg-white text-slate-900' : 'text-slate-600'
                }`}
              >
                বাংলা
              </button>
            </div>
            <button
              type="button"
              onClick={signOut}
              className="text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              {t.signOut}
            </button>
          </div>
        </header>

        <main className="max-w-xl w-full mx-auto my-auto bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          <h1 className="font-display text-2xl font-bold text-slate-900 [text-wrap:balance]">
            {lang === 'en'
              ? 'Set Up Your 4th Floor Construction Ledger'
              : 'আপনার ৪র্থ তলা কাজের হিসাব খাতা শুরু করুন'}
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 mb-6">
            {lang === 'en'
              ? 'Enter your planned budget and start date. You can adjust this anytime.'
              : 'আপনার আনুমানিক বাজেট ও শুরুর তারিখ লিখুন। পরে যেকোনো সময় পরিবর্তন করতে পারবেন।'}
          </p>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setCreatingProject(true);
              try {
                const newId = await createProject(uid, {
                  name: initName,
                  location: initLocation,
                  totalBudget: parseFloat(initBudget) || 0,
                  startDate: initStartDate,
                  currency: initCurrency,
                  notes: '',
                });
                setActiveProjectId(newId);
              } finally {
                setCreatingProject(false);
              }
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {lang === 'en' ? 'Project Title' : 'প্রজেক্টের নাম'}
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={initName}
                onChange={(e) => setInitName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {lang === 'en' ? 'Planned Total Budget' : 'মোট বাজেট'}
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  required
                  value={initBudget}
                  onChange={(e) => setInitBudget(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {lang === 'en' ? 'Currency' : 'মুদ্রা'}
                </label>
                <select
                  value={initCurrency}
                  onChange={(e) => setInitCurrency(e.target.value as CurrencyCode)}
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
                  value={initStartDate}
                  onChange={(e) => setInitStartDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {lang === 'en' ? 'House Location (Optional)' : 'বাড়ির ঠিকানা (ঐচ্ছিক)'}
                </label>
                <input
                  type="text"
                  maxLength={160}
                  value={initLocation}
                  onChange={(e) => setInitLocation(e.target.value)}
                  placeholder="e.g., Uttara, Dhaka"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <div className="pt-2">
              <button
                type="submit"
                disabled={creatingProject}
                className="w-full py-2.5 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
              >
                {creatingProject
                  ? '...'
                  : lang === 'en'
                    ? 'Create 4th Floor Ledger'
                    : 'হিসাব খাতা শুরু করুন'}
              </button>
            </div>
          </form>
        </main>

        <div className="max-w-3xl w-full mx-auto text-center text-xs text-slate-500">
          {user?.email}
        </div>
      </div>
    );
  }

  if (!activeProject || !uid) return null;

  const navItems: Array<{
    id: NavTab;
    label: string;
    icon: typeof LayoutDashboard;
  }> = [
    { id: 'overview', label: t.navOverview, icon: LayoutDashboard },
    { id: 'ledger', label: t.navLedger, icon: ReceiptText },
    { id: 'materials', label: t.navMaterials, icon: Package },
    { id: 'workers', label: t.navWorkers, icon: HardHat },
    { id: 'vendors', label: t.navVendors, icon: Store },
  ];

  const activeNavLabel =
    navItems.find((n) => n.id === activeTab)?.label || t.navOverview;

  const sidebarContent = (
    <div className="flex flex-col h-full justify-between p-4">
      <div className="space-y-6">
        <div className="px-2 py-1 flex items-center gap-2.5">
          <Building2 className="w-5 h-5 text-slate-900 shrink-0" />
          <span className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap truncate">
            {t.appTitle}
          </span>
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="pt-4 border-t border-slate-200 space-y-2">
        <div className="px-2 py-1">
          <div className="text-xs font-semibold text-slate-900 truncate">
            {activeProject.name}
          </div>
          <div className="text-[11px] text-slate-500 truncate mt-0.5">
            {user?.email}
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setReportModalOpen(true);
            setMobileMenuOpen(false);
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
        >
          <FileText className="w-3.5 h-3.5 shrink-0" />
          <span>{lang === 'en' ? 'Export Report (PDF / CSV)' : 'রিপোর্ট (PDF / CSV)'}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setSettingsOpen(true);
            setMobileMenuOpen(false);
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
        >
          <Settings className="w-3.5 h-3.5 shrink-0" />
          <span>{t.budgetSettings}</span>
        </button>
        <button
          type="button"
          onClick={signOut}
          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5 shrink-0" />
          <span>{t.signOut}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F6F7F9] flex print:block print:bg-white">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[252px] shrink-0 bg-white border-r border-slate-200 sticky top-0 h-screen print:hidden">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex print:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] bg-white h-full border-r border-slate-200 z-10">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation"
              className="absolute top-3 right-3 p-1.5 text-slate-500 hover:text-slate-900 rounded-lg"
            >
              <X className="w-4 h-4" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col print:hidden">
        {/* Top Bar Contract: Breadcrumb — Controls — Primary CTA */}
        <header className="bg-white border-b border-slate-200 px-4 sm:px-8 h-16 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-500 truncate max-w-[200px]">
                {activeProject.name}
              </span>
              <span className="hidden sm:inline text-slate-300">/</span>
              <h1 className="font-display font-semibold text-slate-900 whitespace-nowrap truncate">
                {activeNavLabel}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => onLangChange('en')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  lang === 'en'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => onLangChange('bn')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  lang === 'bn'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                বাংলা
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setEditingExpense(null);
                setExpenseModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t.logExpense}</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-[1280px] w-full mx-auto">
          {activeTab === 'overview' && (
            <OverviewView
              project={activeProject}
              expenses={expenses}
              workers={workers}
              vendors={vendors}
              funds={funds}
              lang={lang}
              loading={subLoading}
              onOpenAddExpense={() => {
                setEditingExpense(null);
                setExpenseModalOpen(true);
              }}
              onOpenReport={() => setReportModalOpen(true)}
              onNavigateTab={(tab) => setActiveTab(tab)}
            />
          )}

          {activeTab === 'ledger' && (
            <DailyLedgerView
              expenses={expenses}
              currency={activeProject.currency}
              lang={lang}
              loading={subLoading}
              onAdd={() => {
                setEditingExpense(null);
                setExpenseModalOpen(true);
              }}
              onEdit={(exp) => {
                setEditingExpense(exp);
                setExpenseModalOpen(true);
              }}
              onDelete={(id) => deleteExpense(activeProject.id, id)}
              onSettleDue={(exp) =>
                settleExpenseDue(
                  activeProject.id,
                  exp.id,
                  exp.totalAmount,
                  exp.paymentMethod
                )
              }
              onOpenReport={() => setReportModalOpen(true)}
            />
          )}

          {activeTab === 'materials' && (
            <MaterialsView
              materials={materials}
              currency={activeProject.currency}
              lang={lang}
              loading={subLoading}
              onCreate={(payload) =>
                createMaterial(uid, activeProject.id, payload)
              }
              onUpdate={(id, payload) =>
                updateMaterial(activeProject.id, id, payload)
              }
              onLogUsage={(id, nextUsed) =>
                logMaterialUsage(activeProject.id, id, nextUsed)
              }
              onDelete={(id) => deleteMaterial(activeProject.id, id)}
              onSeedStarter={() => seedStarterMaterials(uid, activeProject.id)}
            />
          )}

          {activeTab === 'workers' && (
            <WorkersView
              workers={workers}
              currency={activeProject.currency}
              lang={lang}
              loading={subLoading}
              onCreate={(payload) => createWorker(uid, activeProject.id, payload)}
              onUpdate={(id, payload) =>
                updateWorker(activeProject.id, id, payload)
              }
              onQuickUpdate={(id, daysWorked, paidAmount) =>
                quickUpdateWorkerAttendanceOrPay(
                  activeProject.id,
                  id,
                  daysWorked,
                  paidAmount
                )
              }
              onDelete={(id) => deleteWorker(activeProject.id, id)}
              onOpenReport={() => setReportModalOpen(true)}
            />
          )}

          {activeTab === 'vendors' && (
            <VendorsFundsView
              vendors={vendors}
              funds={funds}
              totalExpensesPaid={totalExpensesPaid}
              currency={activeProject.currency}
              lang={lang}
              loading={subLoading}
              onCreateVendor={(payload) =>
                createVendor(uid, activeProject.id, payload)
              }
              onUpdateVendor={(id, payload) =>
                updateVendor(activeProject.id, id, payload)
              }
              onQuickUpdateVendor={(id, billed, paid) =>
                quickUpdateVendorLedger(activeProject.id, id, billed, paid)
              }
              onDeleteVendor={(id) => deleteVendor(activeProject.id, id)}
              onCreateFund={(payload) =>
                createFund(uid, activeProject.id, payload)
              }
              onDeleteFund={(id) => deleteFund(activeProject.id, id)}
            />
          )}
        </main>
      </div>

      <ExpenseModal
        open={expenseModalOpen}
        editing={editingExpense}
        currency={activeProject.currency}
        lang={lang}
        onClose={() => {
          setExpenseModalOpen(false);
          setEditingExpense(null);
        }}
        onSave={async (payload, editingId) => {
          if (editingId) {
            await updateExpense(activeProject.id, editingId, payload);
          } else {
            await createExpense(uid, activeProject.id, payload);
          }
        }}
      />

      <ProjectSettingsModal
        open={settingsOpen}
        project={activeProject}
        lang={lang}
        onClose={() => setSettingsOpen(false)}
        onSave={(input) => updateProject(activeProject.id, input)}
      />

      <FinancialReportModal
        open={reportModalOpen}
        project={activeProject}
        expenses={expenses}
        workers={workers}
        vendors={vendors}
        funds={funds}
        materials={materials}
        lang={lang}
        onClose={() => setReportModalOpen(false)}
      />
    </div>
  );
}

export default function App() {
  const [lang, setLang] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem('ledger_lang');
      return saved === 'bn' ? 'bn' : 'en';
    } catch {
      return 'en';
    }
  });

  const handleLangChange = (next: Language) => {
    setLang(next);
    try {
      localStorage.setItem('ledger_lang', next);
    } catch {
      // ignore
    }
  };

  return (
    <ErrorBoundary>
      <FirebaseProvider lang={lang} onLangChange={handleLangChange}>
        <LedgerWorkspace lang={lang} onLangChange={handleLangChange} />
      </FirebaseProvider>
    </ErrorBoundary>
  );
}
