import React, { createContext, useContext, useEffect, useState } from 'react';
import { db, collection, onSnapshot, query, where, orderBy, addDoc, updateDoc, deleteDoc, doc } from '../firebase';
import { Debt, Milestone, AggregateStats } from '../types';
import { useAuth } from './AuthContext';
import { calculateSnowballStats } from '../services/calculationEngine';

interface DebtContextType {
  debts: Debt[];
  milestones: Milestone[];
  stats: AggregateStats;
  addDebt: (debt: Omit<Debt, 'id' | 'userId' | 'createdAt'>) => Promise<void>;
  updateDebt: (id: string, debt: Partial<Debt>) => Promise<void>;
  logPayment: (id: string, amount: number) => Promise<void>;
  moveDebt: (id: string, direction: 'up' | 'down') => Promise<void>;
  deleteDebt: (id: string) => Promise<void>;
  addMilestone: (milestone: Omit<Milestone, 'id' | 'userId' | 'completed' | 'completedAt'>) => Promise<void>;
  updateMilestone: (id: string, milestone: Partial<Milestone>) => Promise<void>;
  deleteMilestone: (id: string) => Promise<void>;
}

const DebtContext = createContext<DebtContextType | undefined>(undefined);

export function DebtProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [debts, setDebts] = useState<Debt[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [stats, setStats] = useState<AggregateStats>({
    totalDebt: 0,
    totalPaid: 0,
    estimatedMonthsLeft: 0,
    totalInterestSaved: 0,
    nextMilestone: null,
    totalProgress: 0,
    projection: [],
    categoryDistribution: [],
  });

  useEffect(() => {
    if (!user) {
      setDebts([]);
      setMilestones([]);
      return;
    }

    const debtsRef = collection(db, 'users', user.uid, 'debts');
    const qDebts = query(debtsRef, orderBy('order', 'asc'));
    const unsubDebts = onSnapshot(qDebts, (snapshot) => {
      const debtsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Debt));
      setDebts(debtsData);
    });

    const milestonesRef = collection(db, 'users', user.uid, 'milestones');
    const qMilestones = query(milestonesRef, orderBy('completed', 'asc'));
    const unsubMilestones = onSnapshot(qMilestones, (snapshot) => {
      const milestonesData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Milestone));
      setMilestones(milestonesData);
    });

    return () => {
      unsubDebts();
      unsubMilestones();
    };
  }, [user]);

  useEffect(() => {
    if (user) {
      const newStats = calculateSnowballStats(debts, user.settings.extraPayment, milestones);
      setStats(newStats);
    }
  }, [debts, milestones, user]);

  const addDebt = async (debt: Omit<Debt, 'id' | 'userId' | 'createdAt'>) => {
    if (!user) return;
    const debtsRef = collection(db, 'users', user.uid, 'debts');
    await addDoc(debtsRef, {
      ...debt,
      userId: user.uid,
      createdAt: new Date().toISOString(),
      order: debts.length,
    });
  };

  const updateDebt = async (id: string, debt: Partial<Debt>) => {
    if (!user) return;
    const debtRef = doc(db, 'users', user.uid, 'debts', id);
    await updateDoc(debtRef, debt);
  };

  const logPayment = async (id: string, amount: number) => {
    if (!user) return;
    const debt = debts.find(d => d.id === id);
    if (!debt) return;

    const newBalance = Math.max(0, debt.currentBalance - amount);
    const debtRef = doc(db, 'users', user.uid, 'debts', id);
    await updateDoc(debtRef, { currentBalance: newBalance });
  };

  const moveDebt = async (id: string, direction: 'up' | 'down') => {
    if (!user) return;
    const index = debts.findIndex(d => d.id === id);
    if (index === -1) return;
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === debts.length - 1) return;

    const newIndex = direction === 'up' ? index - 1 : index + 1;
    const otherDebt = debts[newIndex];
    const currentDebt = debts[index];

    const batch = [
      updateDoc(doc(db, 'users', user.uid, 'debts', currentDebt.id), { order: newIndex }),
      updateDoc(doc(db, 'users', user.uid, 'debts', otherDebt.id), { order: index })
    ];
    await Promise.all(batch);
  };

  const deleteDebt = async (id: string) => {
    if (!user) return;
    const debtRef = doc(db, 'users', user.uid, 'debts', id);
    await deleteDoc(debtRef);
  };

  const addMilestone = async (milestone: Omit<Milestone, 'id' | 'userId' | 'completed' | 'completedAt'>) => {
    if (!user) return;
    const milestonesRef = collection(db, 'users', user.uid, 'milestones');
    await addDoc(milestonesRef, {
      ...milestone,
      userId: user.uid,
      completed: false,
    });
  };

  const updateMilestone = async (id: string, milestone: Partial<Milestone>) => {
    if (!user) return;
    const milestoneRef = doc(db, 'users', user.uid, 'milestones', id);
    await updateDoc(milestoneRef, milestone);
  };

  const deleteMilestone = async (id: string) => {
    if (!user) return;
    const milestoneRef = doc(db, 'users', user.uid, 'milestones', id);
    await deleteDoc(milestoneRef);
  };

  return (
    <DebtContext.Provider value={{ debts, milestones, stats, addDebt, updateDebt, logPayment, moveDebt, deleteDebt, addMilestone, updateMilestone, deleteMilestone }}>
      {children}
    </DebtContext.Provider>
  );
}

export function useDebt() {
  const context = useContext(DebtContext);
  if (context === undefined) {
    throw new Error('useDebt must be used within a DebtProvider');
  }
  return context;
}
