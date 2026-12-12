import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  clampNonNeg,
  db,
  handleFirestoreError,
  OperationType,
  sanitizeStr,
  safeDateStr,
} from '../firebase';
import {
  todayISO,
  type CurrencyCode,
  type Expense,
  type FundEntry,
  type MaterialItem,
  type Project,
  type VendorAccount,
  type WorkerAccount,
} from '../types';

export function subscribeUserProjects(
  uid: string,
  onData: (projects: Project[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'projects';
  const q = query(
    collection(db, path),
    where('ownerId', '==', uid),
    limit(20)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Project, 'id'>),
      }));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError(e instanceof Error ? e : new Error(String(e)));
      }
    }
  );
}

export function subscribeSubcollection<T extends { id: string }>(
  projectId: string,
  subcollection: 'expenses' | 'materials' | 'workers' | 'vendors' | 'funds',
  uid: string,
  onData: (items: T[]) => void,
  onError: (err: Error) => void,
  maxDocs = 250
): Unsubscribe {
  const path = `projects/${projectId}/${subcollection}`;
  const q = query(
    collection(db, 'projects', projectId, subcollection),
    where('ownerId', '==', uid),
    limit(maxDocs)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<T, 'id'>),
      })) as T[];
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError(e instanceof Error ? e : new Error(String(e)));
      }
    }
  );
}

export async function createProject(
  uid: string,
  input: {
    name: string;
    location: string;
    totalBudget: number;
    startDate: string;
    currency: CurrencyCode;
    notes: string;
  }
): Promise<string> {
  const path = 'projects';
  try {
    const ref = await addDoc(collection(db, path), {
      ownerId: uid,
      name: sanitizeStr(input.name, 120) || '4th Floor Construction',
      location: sanitizeStr(input.location, 160),
      totalBudget: clampNonNeg(input.totalBudget),
      startDate: safeDateStr(input.startDate, todayISO()),
      currency: input.currency,
      notes: sanitizeStr(input.notes, 500),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProject(
  projectId: string,
  input: {
    name: string;
    location: string;
    totalBudget: number;
    startDate: string;
    currency: CurrencyCode;
    notes: string;
  }
): Promise<void> {
  const path = `projects/${projectId}`;
  try {
    await updateDoc(doc(db, 'projects', projectId), {
      name: sanitizeStr(input.name, 120) || '4th Floor Construction',
      location: sanitizeStr(input.location, 160),
      totalBudget: clampNonNeg(input.totalBudget),
      startDate: safeDateStr(input.startDate, todayISO()),
      currency: input.currency,
      notes: sanitizeStr(input.notes, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Expenses ---
export async function createExpense(
  uid: string,
  projectId: string,
  input: Omit<Expense, 'id' | 'ownerId' | 'projectId' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const path = `projects/${projectId}/expenses`;
  const totalAmount = clampNonNeg(input.totalAmount);
  const paidAmount = Math.min(clampNonNeg(input.paidAmount), totalAmount);
  try {
    await addDoc(collection(db, 'projects', projectId, 'expenses'), {
      ownerId: uid,
      projectId,
      date: safeDateStr(input.date, todayISO()),
      phase: input.phase,
      category: input.category,
      title: sanitizeStr(input.title, 160) || 'Expense',
      quantity: clampNonNeg(input.quantity),
      unit: sanitizeStr(input.unit, 32) || 'pcs',
      unitPrice: clampNonNeg(input.unitPrice),
      totalAmount,
      paidAmount,
      paymentMethod: input.paymentMethod,
      partyName: sanitizeStr(input.partyName, 120),
      receiptNo: sanitizeStr(input.receiptNo, 60),
      notes: sanitizeStr(input.notes, 400),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateExpense(
  projectId: string,
  expenseId: string,
  input: Omit<Expense, 'id' | 'ownerId' | 'projectId' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const path = `projects/${projectId}/expenses/${expenseId}`;
  const totalAmount = clampNonNeg(input.totalAmount);
  const paidAmount = Math.min(clampNonNeg(input.paidAmount), totalAmount);
  try {
    await updateDoc(doc(db, 'projects', projectId, 'expenses', expenseId), {
      date: safeDateStr(input.date, todayISO()),
      phase: input.phase,
      category: input.category,
      title: sanitizeStr(input.title, 160) || 'Expense',
      quantity: clampNonNeg(input.quantity),
      unit: sanitizeStr(input.unit, 32) || 'pcs',
      unitPrice: clampNonNeg(input.unitPrice),
      totalAmount,
      paidAmount,
      paymentMethod: input.paymentMethod,
      partyName: sanitizeStr(input.partyName, 120),
      receiptNo: sanitizeStr(input.receiptNo, 60),
      notes: sanitizeStr(input.notes, 400),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function settleExpenseDue(
  projectId: string,
  expenseId: string,
  paidAmount: number,
  paymentMethod: Expense['paymentMethod']
): Promise<void> {
  const path = `projects/${projectId}/expenses/${expenseId}`;
  try {
    await updateDoc(doc(db, 'projects', projectId, 'expenses', expenseId), {
      paidAmount: clampNonNeg(paidAmount),
      paymentMethod,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteExpense(
  projectId: string,
  expenseId: string
): Promise<void> {
  const path = `projects/${projectId}/expenses/${expenseId}`;
  try {
    await deleteDoc(doc(db, 'projects', projectId, 'expenses', expenseId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Materials ---
export async function createMaterial(
  uid: string,
  projectId: string,
  input: Omit<MaterialItem, 'id' | 'ownerId' | 'projectId' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const path = `projects/${projectId}/materials`;
  try {
    await addDoc(collection(db, 'projects', projectId, 'materials'), {
      ownerId: uid,
      projectId,
      name: sanitizeStr(input.name, 100) || 'Material',
      unit: sanitizeStr(input.unit, 32) || 'pcs',
      purchasedQty: clampNonNeg(input.purchasedQty),
      usedQty: clampNonNeg(input.usedQty),
      avgUnitCost: clampNonNeg(input.avgUnitCost),
      minAlertQty: clampNonNeg(input.minAlertQty),
      supplierName: sanitizeStr(input.supplierName, 120),
      notes: sanitizeStr(input.notes, 300),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateMaterial(
  projectId: string,
  materialId: string,
  input: Omit<MaterialItem, 'id' | 'ownerId' | 'projectId' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const path = `projects/${projectId}/materials/${materialId}`;
  try {
    await updateDoc(doc(db, 'projects', projectId, 'materials', materialId), {
      name: sanitizeStr(input.name, 100) || 'Material',
      unit: sanitizeStr(input.unit, 32) || 'pcs',
      purchasedQty: clampNonNeg(input.purchasedQty),
      usedQty: clampNonNeg(input.usedQty),
      avgUnitCost: clampNonNeg(input.avgUnitCost),
      minAlertQty: clampNonNeg(input.minAlertQty),
      supplierName: sanitizeStr(input.supplierName, 120),
      notes: sanitizeStr(input.notes, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function logMaterialUsage(
  projectId: string,
  materialId: string,
  nextUsedQty: number
): Promise<void> {
  const path = `projects/${projectId}/materials/${materialId}`;
  try {
    await updateDoc(doc(db, 'projects', projectId, 'materials', materialId), {
      usedQty: clampNonNeg(nextUsedQty),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMaterial(
  projectId: string,
  materialId: string
): Promise<void> {
  const path = `projects/${projectId}/materials/${materialId}`;
  try {
    await deleteDoc(doc(db, 'projects', projectId, 'materials', materialId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedStarterMaterials(
  uid: string,
  projectId: string
): Promise<void> {
  const path = `projects/${projectId}/materials`;
  const starter = [
    { name: 'Portland Cement', unit: 'Bag', avgUnitCost: 540, minAlertQty: 20 },
    { name: 'MS Rod / Steel (60/75 Grade)', unit: 'Kg', avgUnitCost: 92, minAlertQty: 200 },
    { name: '1st Class Bricks (Eet)', unit: 'Pcs', avgUnitCost: 13, minAlertQty: 500 },
    { name: 'Sylhet Coarse Sand', unit: 'CFT', avgUnitCost: 65, minAlertQty: 100 },
    { name: 'Local Fine Sand', unit: 'CFT', avgUnitCost: 35, minAlertQty: 100 },
    { name: 'Stone Chips / Khoa', unit: 'CFT', avgUnitCost: 145, minAlertQty: 100 },
  ];
  try {
    const batch = writeBatch(db);
    for (const item of starter) {
      const ref = doc(collection(db, 'projects', projectId, 'materials'));
      batch.set(ref, {
        ownerId: uid,
        projectId,
        name: item.name,
        unit: item.unit,
        purchasedQty: 0,
        usedQty: 0,
        avgUnitCost: item.avgUnitCost,
        minAlertQty: item.minAlertQty,
        supplierName: '',
        notes: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// --- Workers & Contractors ---
export async function createWorker(
  uid: string,
  projectId: string,
  input: Omit<WorkerAccount, 'id' | 'ownerId' | 'projectId' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const path = `projects/${projectId}/workers`;
  try {
    await addDoc(collection(db, 'projects', projectId, 'workers'), {
      ownerId: uid,
      projectId,
      name: sanitizeStr(input.name, 120) || 'Worker',
      role: input.role,
      phone: sanitizeStr(input.phone, 30),
      billingType: input.billingType,
      dailyRate: clampNonNeg(input.dailyRate),
      daysWorked: clampNonNeg(input.daysWorked),
      contractAmount: clampNonNeg(input.contractAmount),
      paidAmount: clampNonNeg(input.paidAmount),
      notes: sanitizeStr(input.notes, 300),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateWorker(
  projectId: string,
  workerId: string,
  input: Omit<WorkerAccount, 'id' | 'ownerId' | 'projectId' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const path = `projects/${projectId}/workers/${workerId}`;
  try {
    await updateDoc(doc(db, 'projects', projectId, 'workers', workerId), {
      name: sanitizeStr(input.name, 120) || 'Worker',
      role: input.role,
      phone: sanitizeStr(input.phone, 30),
      billingType: input.billingType,
      dailyRate: clampNonNeg(input.dailyRate),
      daysWorked: clampNonNeg(input.daysWorked),
      contractAmount: clampNonNeg(input.contractAmount),
      paidAmount: clampNonNeg(input.paidAmount),
      notes: sanitizeStr(input.notes, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function quickUpdateWorkerAttendanceOrPay(
  projectId: string,
  workerId: string,
  daysWorked: number,
  paidAmount: number
): Promise<void> {
  const path = `projects/${projectId}/workers/${workerId}`;
  try {
    await updateDoc(doc(db, 'projects', projectId, 'workers', workerId), {
      daysWorked: clampNonNeg(daysWorked),
      paidAmount: clampNonNeg(paidAmount),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteWorker(
  projectId: string,
  workerId: string
): Promise<void> {
  const path = `projects/${projectId}/workers/${workerId}`;
  try {
    await deleteDoc(doc(db, 'projects', projectId, 'workers', workerId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Vendors ---
export async function createVendor(
  uid: string,
  projectId: string,
  input: Omit<VendorAccount, 'id' | 'ownerId' | 'projectId' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const path = `projects/${projectId}/vendors`;
  try {
    await addDoc(collection(db, 'projects', projectId, 'vendors'), {
      ownerId: uid,
      projectId,
      shopName: sanitizeStr(input.shopName, 120) || 'Hardware Shop',
      category: sanitizeStr(input.category, 60),
      phone: sanitizeStr(input.phone, 30),
      totalBilled: clampNonNeg(input.totalBilled),
      totalPaid: clampNonNeg(input.totalPaid),
      notes: sanitizeStr(input.notes, 300),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateVendor(
  projectId: string,
  vendorId: string,
  input: Omit<VendorAccount, 'id' | 'ownerId' | 'projectId' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const path = `projects/${projectId}/vendors/${vendorId}`;
  try {
    await updateDoc(doc(db, 'projects', projectId, 'vendors', vendorId), {
      shopName: sanitizeStr(input.shopName, 120) || 'Hardware Shop',
      category: sanitizeStr(input.category, 60),
      phone: sanitizeStr(input.phone, 30),
      totalBilled: clampNonNeg(input.totalBilled),
      totalPaid: clampNonNeg(input.totalPaid),
      notes: sanitizeStr(input.notes, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function quickUpdateVendorLedger(
  projectId: string,
  vendorId: string,
  totalBilled: number,
  totalPaid: number
): Promise<void> {
  const path = `projects/${projectId}/vendors/${vendorId}`;
  try {
    await updateDoc(doc(db, 'projects', projectId, 'vendors', vendorId), {
      totalBilled: clampNonNeg(totalBilled),
      totalPaid: clampNonNeg(totalPaid),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteVendor(
  projectId: string,
  vendorId: string
): Promise<void> {
  const path = `projects/${projectId}/vendors/${vendorId}`;
  try {
    await deleteDoc(doc(db, 'projects', projectId, 'vendors', vendorId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Funds ---
export async function createFund(
  uid: string,
  projectId: string,
  input: Omit<FundEntry, 'id' | 'ownerId' | 'projectId' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const path = `projects/${projectId}/funds`;
  try {
    await addDoc(collection(db, 'projects', projectId, 'funds'), {
      ownerId: uid,
      projectId,
      date: safeDateStr(input.date, todayISO()),
      source: sanitizeStr(input.source, 120) || 'Personal Savings',
      amount: clampNonNeg(input.amount),
      method: input.method,
      notes: sanitizeStr(input.notes, 300),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateFund(
  projectId: string,
  fundId: string,
  input: Omit<FundEntry, 'id' | 'ownerId' | 'projectId' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const path = `projects/${projectId}/funds/${fundId}`;
  try {
    await updateDoc(doc(db, 'projects', projectId, 'funds', fundId), {
      date: safeDateStr(input.date, todayISO()),
      source: sanitizeStr(input.source, 120) || 'Personal Savings',
      amount: clampNonNeg(input.amount),
      method: input.method,
      notes: sanitizeStr(input.notes, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteFund(
  projectId: string,
  fundId: string
): Promise<void> {
  const path = `projects/${projectId}/funds/${fundId}`;
  try {
    await deleteDoc(doc(db, 'projects', projectId, 'funds', fundId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
