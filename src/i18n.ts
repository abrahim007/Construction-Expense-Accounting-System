import type {
  ConstructionPhase,
  ExpenseCategory,
  Language,
  PaymentMethod,
  WorkerRole,
} from './types';

export const PHASE_LABELS: Record<Language, Record<ConstructionPhase, string>> = {
  en: {
    structure: 'Column & Beam',
    brickwork: 'Brickwork (Gathuni)',
    roof_slab: 'Roof Slab (Chhad)',
    plaster: 'Plastering',
    electrical: 'Electrical Wiring',
    plumbing: 'Plumbing & Sanitary',
    tiles: 'Tiles & Flooring',
    paint: 'Putty & Paint',
    grill_wood: 'Grill, Door & Window',
    misc: 'Misc & Site Prep',
  },
  bn: {
    structure: 'কলাম ও বিম',
    brickwork: 'ইটের গাঁথুনি',
    roof_slab: 'ছাদ ঢালাই',
    plaster: 'প্লাস্টার কাজ',
    electrical: 'ইলেকট্রিক্যাল কাজ',
    plumbing: 'প্লাম্বিং ও স্যানিটারি',
    tiles: 'টাইলস ও ফ্লোরিং',
    paint: 'রং ও পুটিং',
    grill_wood: 'গ্রিল, দরজা ও জানালা',
    misc: 'অন্যান্য ও সাইট প্রস্তুতি',
  },
};

export const CATEGORY_LABELS: Record<Language, Record<ExpenseCategory, string>> = {
  en: {
    materials: 'Materials',
    labor: 'Labor / Mistri',
    contractor: 'Contractor Bill',
    transport: 'Transport / Vara',
    food: 'Tea & Nasta',
    equipment: 'Tools & Shuttering',
    utility: 'Utility & Fees',
  },
  bn: {
    materials: 'মালামাল ক্রয়',
    labor: 'মিস্ত্রি ও লেবার',
    contractor: 'ঠিকাদার বিল',
    transport: 'গাড়ি ভাড়া ও বহন',
    food: 'চা-নাস্তা ও খাবার',
    equipment: 'যন্ত্রপাতি ও শাটারিং',
    utility: 'বিদ্যুৎ, পানি ও ফি',
  },
};

export const METHOD_LABELS: Record<Language, Record<PaymentMethod, string>> = {
  en: {
    cash: 'Cash',
    bkash: 'bKash',
    nagad: 'Nagad',
    bank: 'Bank Transfer',
    cheque: 'Cheque',
  },
  bn: {
    cash: 'নগদ (Cash)',
    bkash: 'বিকাশ',
    nagad: 'নগদ অ্যাপ',
    bank: 'ব্যাংক ট্রান্সফার',
    cheque: 'চেক',
  },
};

export const ROLE_LABELS: Record<Language, Record<WorkerRole, string>> = {
  en: {
    rajmistri: 'Rajmistri (Mason)',
    jogali: 'Jogali (Helper)',
    electrician: 'Electrician',
    plumber: 'Plumber',
    painter: 'Painter',
    grill_wood: 'Grill / Wood Mistri',
    contractor: 'Main Contractor',
    supervisor: 'Site Supervisor',
  },
  bn: {
    rajmistri: 'রাজমিস্ত্রি',
    jogali: 'জোগালি / হেল্পার',
    electrician: 'ইলেকট্রিশিয়ান',
    plumber: 'স্যানিটারি মিস্ত্রি',
    painter: 'রং মিস্ত্রি',
    grill_wood: 'গ্রিল ও কাঠমিস্ত্রি',
    contractor: 'মূল ঠিকাদার',
    supervisor: 'সাইট সুপারভাইজার',
  },
};

export const UI_TEXT: Record<
  Language,
  {
    appTitle: string;
    navOverview: string;
    navLedger: string;
    navMaterials: string;
    navWorkers: string;
    navVendors: string;
    logExpense: string;
    budgetSettings: string;
    signOut: string;
    signInTitle: string;
    signInSubtitle: string;
    signInButton: string;
    totalBudget: string;
    totalSpent: string;
    totalDue: string;
    cashInHand: string;
    remainingBudget: string;
    fundsAdded: string;
    totalPaid: string;
    phaseBreakdown: string;
    categoryBreakdown: string;
    dailySpendTrend: string;
    recentEntries: string;
    viewAll: string;
    searchPlaceholder: string;
    allPhases: string;
    allCategories: string;
    allStatus: string;
    paidOnly: string;
    dueOnly: string;
    exportCsv: string;
    date: string;
    itemDetails: string;
    phaseCategory: string;
    qtyUnit: string;
    total: string;
    paid: string;
    dueBaki: string;
    actions: string;
    settleDue: string;
    edit: string;
    delete: string;
    save: string;
    cancel: string;
    noExpensesTitle: string;
    noExpensesDesc: string;
    logFirstExpense: string;
    addMaterial: string;
    loadStarterMaterials: string;
    addWorker: string;
    addVendor: string;
    addFund: string;
  }
> = {
  en: {
    appTitle: '4th Floor Ledger',
    navOverview: 'Overview',
    navLedger: 'Daily Expenses',
    navMaterials: 'Materials & Stock',
    navWorkers: 'Labor & Mistri',
    navVendors: 'Vendors & Funds',
    logExpense: 'Log Expense',
    budgetSettings: 'Budget Settings',
    signOut: 'Sign Out',
    signInTitle: '4th Floor Construction Accounting',
    signInSubtitle:
      'Track every taka of your 4th floor build—daily expenses, cement & rod stock, mistri hajira, shop baki, and project funds in one secure ledger.',
    signInButton: 'Continue with Google',
    totalBudget: 'Total Budget',
    totalSpent: 'Total Billed / Spent',
    totalDue: 'Total Due (Baki)',
    cashInHand: 'Cash in Hand',
    remainingBudget: 'Remaining Budget',
    fundsAdded: 'Funds Added',
    totalPaid: 'Total Paid',
    phaseBreakdown: 'Spend by Construction Phase',
    categoryBreakdown: 'Spend by Expense Category',
    dailySpendTrend: 'Daily Expense Trend (Last 14 Days)',
    recentEntries: 'Recent Daily Entries',
    viewAll: 'View Full Ledger',
    searchPlaceholder: 'Search item, shop, receipt...',
    allPhases: 'All Phases',
    allCategories: 'All Categories',
    allStatus: 'All Status',
    paidOnly: 'Fully Paid',
    dueOnly: 'Has Due (Baki)',
    exportCsv: 'Download CSV',
    date: 'Date',
    itemDetails: 'Item & Party',
    phaseCategory: 'Phase / Category',
    qtyUnit: 'Qty & Rate',
    total: 'Total',
    paid: 'Paid',
    dueBaki: 'Due (Baki)',
    actions: 'Actions',
    settleDue: 'Pay Due',
    edit: 'Edit',
    delete: 'Delete',
    save: 'Save Entry',
    cancel: 'Cancel',
    noExpensesTitle: 'No daily expenses logged yet',
    noExpensesDesc:
      'Start recording your daily construction purchases, mistri wages, transport, and nasta to keep an A-to-Z ledger.',
    logFirstExpense: 'Log First Expense',
    addMaterial: 'Add Material',
    loadStarterMaterials: 'Load Common Materials',
    addWorker: 'Add Worker / Contractor',
    addVendor: 'Add Shop / Vendor',
    addFund: 'Add Project Fund',
  },
  bn: {
    appTitle: '৪র্থ তলা হিসাব খাতা',
    navOverview: 'সারসংক্ষেপ',
    navLedger: 'প্রতিদিনের খরচ',
    navMaterials: 'মালামাল ও স্টক',
    navWorkers: 'মিস্ত্রি ও লেবার',
    navVendors: 'দোকান বাকি ও ফান্ড',
    logExpense: 'খরচ যোগ করুন',
    budgetSettings: 'বাজেট সেটিংস',
    signOut: 'লগ আউট',
    signInTitle: '৪র্থ তলা নির্মাণের পূর্ণাঙ্গ হিসাব',
    signInSubtitle:
      'আপনার ৪র্থ তলার কাজের প্রতিদিনের খরচ, রড-সিমেন্ট স্টক, মিস্ত্রি হাজিরা, দোকান বাকি এবং জমার হিসাব এক জায়গায় সুরক্ষিত রাখুন।',
    signInButton: 'Google দিয়ে প্রবেশ করুন',
    totalBudget: 'মোট বাজেট',
    totalSpent: 'মোট খরচ (বিল)',
    totalDue: 'মোট বাকি (Due)',
    cashInHand: 'হাতে নগদ জমা',
    remainingBudget: 'বাজেট অবশিষ্ট',
    fundsAdded: 'মোট ফান্ড জমা',
    totalPaid: 'মোট পরিশোধিত',
    phaseBreakdown: 'কাজের ধাপ অনুযায়ী খরচ',
    categoryBreakdown: 'খাত অনুযায়ী খরচ',
    dailySpendTrend: 'দৈনিক খরচের ধারা (শেষ ১৪ দিন)',
    recentEntries: 'সাম্প্রতিক দৈনিক খরচ',
    viewAll: 'সম্পূর্ণ খাতা দেখুন',
    searchPlaceholder: 'আইটেম, দোকান বা ভাউচার খুঁজুন...',
    allPhases: 'সব ধাপ',
    allCategories: 'সব খাত',
    allStatus: 'সব অবস্থা',
    paidOnly: 'সম্পূর্ণ পরিশোধিত',
    dueOnly: 'বাকি আছে',
    exportCsv: 'CSV ডাউনলোড',
    date: 'তারিখ',
    itemDetails: 'বিবরণ ও দোকান/ব্যক্তি',
    phaseCategory: 'ধাপ ও খাত',
    qtyUnit: 'পরিমাণ ও দর',
    total: 'মোট বিল',
    paid: 'পরিশোধ',
    dueBaki: 'বাকি',
    actions: 'অ্যাকশন',
    settleDue: 'বাকি শোধ',
    edit: 'এডিট',
    delete: 'মুছুন',
    save: 'সংরক্ষণ করুন',
    cancel: 'বাতিল',
    noExpensesTitle: 'এখনো কোনো খরচ লেখা হয়নি',
    noExpensesDesc:
      'প্রতিদিনের মালামাল ক্রয়, মিস্ত্রি মজুরি, গাড়ি ভাড়া এবং চা-নাস্তার খরচ লিখে রাখা শুরু করুন।',
    logFirstExpense: 'প্রথম খরচ যোগ করুন',
    addMaterial: 'মালামাল যোগ করুন',
    loadStarterMaterials: 'সাধারণ মালামাল লোড করুন',
    addWorker: 'মিস্ত্রি / ঠিকাদার যোগ',
    addVendor: 'দোকান / সাপ্লায়ার যোগ',
    addFund: 'ফান্ড জমা যোগ করুন',
  },
};
