import type { Timestamp } from 'firebase/firestore';

export type Language = 'en' | 'bn';

export type CurrencyCode = 'BDT' | 'USD' | 'INR';

export type ConstructionPhase =
  | 'structure'
  | 'brickwork'
  | 'roof_slab'
  | 'plaster'
  | 'electrical'
  | 'plumbing'
  | 'tiles'
  | 'paint'
  | 'grill_wood'
  | 'misc';

export type ExpenseCategory =
  | 'materials'
  | 'labor'
  | 'contractor'
  | 'transport'
  | 'food'
  | 'equipment'
  | 'utility';

export type PaymentMethod = 'cash' | 'bkash' | 'nagad' | 'bank' | 'cheque';

export type WorkerRole =
  | 'rajmistri'
  | 'jogali'
  | 'electrician'
  | 'plumber'
  | 'painter'
  | 'grill_wood'
  | 'contractor'
  | 'supervisor';

export type BillingType = 'daily' | 'contract';

export interface Project {
  id: string;
  ownerId: string;
  name: string;
  location: string;
  totalBudget: number;
  startDate: string;
  currency: CurrencyCode;
  notes: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Expense {
  id: string;
  ownerId: string;
  projectId: string;
  date: string;
  phase: ConstructionPhase;
  category: ExpenseCategory;
  title: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  totalAmount: number;
  paidAmount: number;
  paymentMethod: PaymentMethod;
  partyName: string;
  receiptNo: string;
  notes: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface MaterialItem {
  id: string;
  ownerId: string;
  projectId: string;
  name: string;
  unit: string;
  purchasedQty: number;
  usedQty: number;
  avgUnitCost: number;
  minAlertQty: number;
  supplierName: string;
  notes: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface WorkerAccount {
  id: string;
  ownerId: string;
  projectId: string;
  name: string;
  role: WorkerRole;
  phone: string;
  billingType: BillingType;
  dailyRate: number;
  daysWorked: number;
  contractAmount: number;
  paidAmount: number;
  notes: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface VendorAccount {
  id: string;
  ownerId: string;
  projectId: string;
  shopName: string;
  category: string;
  phone: string;
  totalBilled: number;
  totalPaid: number;
  notes: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface FundEntry {
  id: string;
  ownerId: string;
  projectId: string;
  date: string;
  source: string;
  amount: number;
  method: PaymentMethod;
  notes: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export const PHASES: ConstructionPhase[] = [
  'structure',
  'brickwork',
  'roof_slab',
  'plaster',
  'electrical',
  'plumbing',
  'tiles',
  'paint',
  'grill_wood',
  'misc',
];

export const CATEGORIES: ExpenseCategory[] = [
  'materials',
  'labor',
  'contractor',
  'transport',
  'food',
  'equipment',
  'utility',
];

export const PAYMENT_METHODS: PaymentMethod[] = [
  'cash',
  'bkash',
  'nagad',
  'bank',
  'cheque',
];

export const WORKER_ROLES: WorkerRole[] = [
  'rajmistri',
  'jogali',
  'electrician',
  'plumber',
  'painter',
  'grill_wood',
  'contractor',
  'supervisor',
];

export function formatMoney(amount: number, currency: CurrencyCode = 'BDT'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const symbol = currency === 'BDT' ? '৳' : currency === 'INR' ? '₹' : '$';
  const locale = currency === 'BDT' ? 'en-IN' : currency === 'INR' ? 'en-IN' : 'en-US';
  const formatted = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 0,
  }).format(Math.round(safe));
  return `${symbol}${formatted}`;
}

export function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
