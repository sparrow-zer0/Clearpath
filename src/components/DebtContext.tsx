import React, { createContext, useContext, useEffect, useState } from 'react';
import { db, collection, onSnapshot, query, where, orderBy, addDoc, updateDoc, deleteDoc, doc, writeBatch, limit } from '../firebase';
import { Debt, Milestone, AggregateStats, Payment } from '../types';
import { useAuth } from './AuthContext';
import { calculatePayoffStats } from '../services/calculationEngine';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrors';

interface DebtContextType {
  debts: Debt[];
  milestones: Milestone[];
  stats: AggregateStats;
  addDebt: (debt: Omit<Debt, 'id' | 'userId' | 'createdAt'>) => Promise<void>;
  updateDebt: (id: string, debt: Partial<Debt>) => Promise<void>;
  logPayment: (id: string, amount: number) => Promise<void>;
  payments: Payment[];
  moveDebt: (id: string, direction: 'up' | 'down') => Promise<void>;
  reorderDebts: (newDebts: Debt[]) => Promise<void>;
  deleteDebt: (id: string) => Promise<void>;
  addMilestone: (milestone: Omit<Milestone, 'id' | 'userId' | 'completed'> & { completed?: boolean }) => Promise<void>;
  updateMilestone: (id: string, milestone: Partial<Milestone>) => Promise<void>;
  deleteMilestone: (id: string) => Promise<void>;
}

const DebtContext = createContext<DebtContextType | undefined>(undefined);

const clean = (obj: any) => Object.fromEntries(Object.entries(obj).filter(([_, v]) => v !== undefined));

export function DebtProvider({ children }: { children: React.ReactNode }) {
  const { user, unlockAchievement } = useAuth();
  const [debts, setDebts] = useState<Debt[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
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
  const isSyncing = React.useRef(false);
  const lastSyncHash = React.useRef<string>('');

  // Helper to check if sync is needed
  const getSyncHash = () => {
    const debtBalances = debts.map(d => `${d.id}:${d.currentBalance}`).join('|');
    const milestoneStates = milestones.map(m => `${m.id}:${m.completed}`).join('|');
    return `${debtBalances}#${milestoneStates}#${user?.settings.payoffMethod}#${user?.settings.extraPayment}`;
  };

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
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `users/${user.uid}/debts`);
    });

    const milestonesRef = collection(db, 'users', user.uid, 'milestones');
    const qMilestones = query(milestonesRef, orderBy('completed', 'asc'));
    const unsubMilestones = onSnapshot(qMilestones, (snapshot) => {
      const milestonesData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Milestone));
      setMilestones(milestonesData);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `users/${user.uid}/milestones`);
    });

    const paymentsRef = collection(db, 'users', user.uid, 'payments');
    const qPayments = query(paymentsRef, orderBy('date', 'desc'), limit(50));
    const unsubPayments = onSnapshot(qPayments, (snapshot) => {
      const paymentsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Payment));
      setPayments(paymentsData);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `users/${user.uid}/payments`);
    });

    return () => {
      unsubDebts();
      unsubMilestones();
      unsubPayments();
    };
  }, [user]);

  useEffect(() => {
    if (user) {
      const newStats = calculatePayoffStats(
        debts, 
        user.settings.extraPayment, 
        milestones,
        user.settings.payoffMethod || 'snowball'
      );
      setStats(newStats);
    }
  }, [debts, milestones, user]);

  const addDebt = async (debt: Omit<Debt, 'id' | 'userId' | 'createdAt'>) => {
    if (!user) return;
    const debtsRef = collection(db, 'users', user.uid, 'debts');
    const newDebt = {
      ...debt,
      userId: user.uid,
      createdAt: new Date().toISOString(),
      order: debts.length,
    };
    try {
      await addDoc(debtsRef, clean(newDebt));
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users/${user.uid}/debts`);
    }
  };

  const updateDebt = async (id: string, debt: Partial<Debt>) => {
    if (!user) return;
    const debtRef = doc(db, 'users', user.uid, 'debts', id);
    try {
      await updateDoc(debtRef, clean(debt));
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}/debts/${id}`);
    }
  };

  const logPayment = async (id: string, amount: number) => {
    if (!user) return;
    const debt = debts.find(d => d.id === id);
    if (!debt) return;

    const newBalance = Math.max(0, debt.currentBalance - amount);
    const debtRef = doc(db, 'users', user.uid, 'debts', id);
    const paymentsRef = collection(db, 'users', user.uid, 'payments');

    // Estimate interest paid in this payment
    const monthlyApr = (debt.apr || 0) / 100 / 12;
    const estimatedInterest = debt.currentBalance * monthlyApr;
    const interestPaid = Math.min(amount, estimatedInterest);

    try {
      const batch = writeBatch(db);
      batch.update(debtRef, { 
        currentBalance: newBalance,
        totalInterestPaid: (debt.totalInterestPaid || 0) + interestPaid
      });
      
      const paymentRef = doc(paymentsRef);
      batch.set(paymentRef, clean({
        userId: user.uid,
        debtId: id,
        creditorName: debt.creditorName,
        amount: amount,
        interestPortion: interestPaid,
        date: new Date().toISOString()
      }));
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}/debts/${id}`);
    }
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

    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', user.uid, 'debts', currentDebt.id), { order: newIndex });
      batch.update(doc(db, 'users', user.uid, 'debts', otherDebt.id), { order: index });
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}/debts`);
    }
  };

  const reorderDebts = async (newDebts: Debt[]) => {
    if (!user) return;
    
    // Update local state immediately for snappy UI
    setDebts(newDebts);

    try {
      const batch = writeBatch(db);
      newDebts.forEach((debt, index) => {
        const debtRef = doc(db, 'users', user.uid, 'debts', debt.id);
        batch.update(debtRef, { order: index });
      });
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}/debts`);
    }
  };

  const deleteDebt = async (id: string) => {
    if (!user) return;
    const debtRef = doc(db, 'users', user.uid, 'debts', id);
    try {
      await deleteDoc(debtRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `users/${user.uid}/debts/${id}`);
    }
  };

  const addMilestone = async (milestone: Omit<Milestone, 'id' | 'userId' | 'completed'> & { completed?: boolean }) => {
    if (!user) return;
    const milestonesRef = collection(db, 'users', user.uid, 'milestones');
    const newMilestone = {
      completed: false,
      ...milestone,
      userId: user.uid,
    };
    try {
      await addDoc(milestonesRef, clean(newMilestone));
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users/${user.uid}/milestones`);
    }
  };

  const updateMilestone = async (id: string, milestone: Partial<Milestone>) => {
    if (!user) return;
    const milestoneRef = doc(db, 'users', user.uid, 'milestones', id);
    const existingMilestone = milestones.find(m => m.id === id);
    
    if (!existingMilestone) return;

    let updatedFields = { ...milestone };

    // Handle Recurring logic
    if (milestone.completed === true && existingMilestone.isRecurring) {
      // If completing a recurring milestone, we reset it for the next period
      updatedFields.completed = false;
      updatedFields.currentValue = 0;
      updatedFields.lastResetAt = new Date().toISOString();
      
      if (existingMilestone.targetDate) {
        const nextDate = new Date(existingMilestone.targetDate);
        if (existingMilestone.frequency === 'monthly') nextDate.setMonth(nextDate.getMonth() + 1);
        else if (existingMilestone.frequency === 'quarterly') nextDate.setMonth(nextDate.getMonth() + 3);
        else if (existingMilestone.frequency === 'yearly') nextDate.setFullYear(nextDate.getFullYear() + 1);
        updatedFields.targetDate = nextDate.toISOString().split('T')[0];
      }
    }

    try {
      await updateDoc(milestoneRef, clean(updatedFields));
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}/milestones/${id}`);
    }
  };

  const deleteMilestone = async (id: string) => {
    if (!user) return;
    const milestoneRef = doc(db, 'users', user.uid, 'milestones', id);
    try {
      await deleteDoc(milestoneRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `users/${user.uid}/milestones/${id}`);
    }
  };

  // Auto-generate milestones
  useEffect(() => {
    if (!user || debts.length === 0 || isSyncing.current) return;

    const currentHash = getSyncHash();
    if (currentHash === lastSyncHash.current) return;

    const syncAutoMilestones = async () => {
      if (!user || isSyncing.current) return;
      
      const newHash = getSyncHash();
      if (newHash === lastSyncHash.current) return;
      
      isSyncing.current = true;
      lastSyncHash.current = newHash;

      try {
        const PROGRESS_LEVELS = [10, 20, 25, 30, 40, 50, 60, 70, 75, 80, 90, 100];
        const autoMilestones = milestones.filter(m => m.type === 'auto');
        const batch = writeBatch(db);
        let hasChanges = false;
        const milestonesRef = collection(db, 'users', user.uid, 'milestones');
        const nowIso = new Date().toISOString();
        const todayIso = nowIso.split('T')[0];

        const milestoneExists = (title: string) => autoMilestones.some(m => m.title === title);

        const getEstimatedDate = (targetBalance: number) => {
          if (!stats.projection || stats.projection.length === 0) return null;
          const point = stats.projection.find(p => p.remainingBalance <= targetBalance);
          return point ? point.date : null;
        };

        // 1. Overall Progress
        const totalStarting = debts.reduce((acc, d) => acc + d.startingBalance, 0);
        const totalCurrent = debts.reduce((acc, d) => acc + d.currentBalance, 0);
        const overallProgress = totalStarting > 0 ? ((totalStarting - totalCurrent) / totalStarting) * 100 : 0;

        for (const level of PROGRESS_LEVELS) {
          const title = `Overall: ${level}% Paid`;
          const exists = autoMilestones.find(m => m.title === title);
          const targetBalance = totalStarting * (1 - level / 100);
          const estimatedDate = getEstimatedDate(targetBalance);
          const estimatedDateSplit = estimatedDate ? estimatedDate.split('T')[0] : null;
          
          if (!exists) {
            if (overallProgress >= level) {
              const newDocRef = doc(milestonesRef);
              batch.set(newDocRef, clean({
                title,
                description: `You've paid off ${level}% of your total starting debt!`,
                type: 'auto',
                completed: true,
                completedAt: nowIso,
                targetDate: todayIso,
                userId: user.uid
              }));
              hasChanges = true;
            } else {
              const firstUncompleted = PROGRESS_LEVELS.find(l => !milestoneExists(`Overall: ${l}% Paid`));
              if (level === firstUncompleted) {
                const newDocRef = doc(milestonesRef);
                batch.set(newDocRef, clean({
                  title,
                  description: `Targeting ${level}% total debt reduction. You can do it!`,
                  type: 'auto',
                  completed: false,
                  targetDate: estimatedDateSplit || undefined,
                  userId: user.uid
                }));
                hasChanges = true;
              }
              break;
            }
          } else {
            // Check if status changed
            if (!exists.completed && overallProgress >= level) {
              batch.update(doc(milestonesRef, exists.id), { completed: true, completedAt: nowIso });
              hasChanges = true;
            } 
            // Only update target date if it significantly changed (different month) to avoid micro-loops
            else if (!exists.completed && estimatedDateSplit) {
              const currentMonth = exists.targetDate ? exists.targetDate.slice(0, 7) : '';
              const nextMonth = estimatedDateSplit.slice(0, 7);
              if (currentMonth !== nextMonth) {
                batch.update(doc(milestonesRef, exists.id), { targetDate: estimatedDateSplit });
                hasChanges = true;
              }
            }
          }
        }

        // 2. Individual Debt Progress
        const sortedDebts = [...debts]
          .filter(d => d.currentBalance > 0)
          .sort((a, b) => {
            if (user.settings.payoffMethod === 'avalanche') return b.apr - a.apr;
            return a.currentBalance - b.currentBalance;
          });
        const currentTargetId = sortedDebts.length > 0 ? sortedDebts[0].id : null;

        for (const debt of debts) {
          const debtProgress = ((debt.startingBalance - debt.currentBalance) / debt.startingBalance) * 100;
          const payoffMonth = stats.debtPayoffMonths?.[debt.id] || 0;
          const payoffDate = new Date();
          payoffDate.setMonth(payoffDate.getMonth() + payoffMonth);
          const payoffDateIso = payoffDate.toISOString().split('T')[0];
          
          for (const level of PROGRESS_LEVELS) {
            const title = level === 100 ? `${debt.creditorName}: Fully Paid!` : `${debt.creditorName}: ${level}% Paid`;
            const exists = autoMilestones.find(m => m.title === title);
            const targetDate = level === 100 ? payoffDateIso : undefined;

            if (!exists) {
              if (debtProgress >= level) {
                const newDocRef = doc(milestonesRef);
                batch.set(newDocRef, clean({
                  title,
                  description: level === 100 
                    ? `Congratulations! You've completely eliminated your debt with ${debt.creditorName}.`
                    : `You've paid off ${level}% of your balance with ${debt.creditorName}!`,
                  type: 'auto',
                  completed: true,
                  completedAt: nowIso,
                  targetDate: todayIso,
                  userId: user.uid
                }));
                hasChanges = true;
              } else if (debt.id === currentTargetId) {
                const firstUncompleted = PROGRESS_LEVELS.find(l => {
                  const t = l === 100 ? `${debt.creditorName}: Fully Paid!` : `${debt.creditorName}: ${l}% Paid`;
                  return !milestoneExists(t);
                });
                if (level === firstUncompleted) {
                  const newDocRef = doc(milestonesRef);
                  batch.set(newDocRef, clean({
                    title,
                    description: `Next goal for ${debt.creditorName}: reach ${level}% payoff.`,
                    type: 'auto',
                    completed: false,
                    targetDate: targetDate,
                    userId: user.uid
                  }));
                  hasChanges = true;
                }
                break;
              } else {
                break;
              }
            } else {
              if (!exists.completed && debtProgress >= level) {
                batch.update(doc(milestonesRef, exists.id), { completed: true, completedAt: nowIso });
                hasChanges = true;
              } else if (!exists.completed && targetDate) {
                const currentMonth = exists.targetDate ? exists.targetDate.slice(0, 7) : '';
                const nextMonth = targetDate.slice(0, 7);
                if (currentMonth !== nextMonth) {
                  batch.update(doc(milestonesRef, exists.id), { targetDate });
                  hasChanges = true;
                }
              }
            }
          }
        }

        // 3. Debt-Free Intervals
        const fullyPaidMilestones = milestones.filter(m => m.completed && m.title.endsWith(': Fully Paid!'));
        for (const m of fullyPaidMilestones) {
          if (!m.completedAt) continue;
          const paidDate = new Date(m.completedAt);
          const monthsDiff = (new Date().getTime() - paidDate.getTime()) / (1000 * 60 * 60 * 24 * 30.44);
          
          const creditorName = m.title.split(':')[0];
          const intervals = [3, 6, 9, 12, 18, 24];
          for (const months of intervals) {
            const intervalTitle = `${creditorName}: ${months} Months Debt-Free!`;
            const exists = autoMilestones.find(am => am.title === intervalTitle);
            
            if (!exists) {
              if (monthsDiff >= months) {
                const newDocRef = doc(milestonesRef);
                batch.set(newDocRef, clean({
                  title: intervalTitle,
                  description: `Incredible! You've stayed debt-free with ${creditorName} for ${months} months.`,
                  type: 'auto',
                  completed: true,
                  completedAt: nowIso,
                  userId: user.uid
                }));
                hasChanges = true;
              } else {
                const firstUncompleted = intervals.find(i => !milestoneExists(`${creditorName}: ${i} Months Debt-Free!`));
                if (months === firstUncompleted) {
                  const newDocRef = doc(milestonesRef);
                  batch.set(newDocRef, clean({
                    title: intervalTitle,
                    description: `Stay consistent! You're on track for ${months} months debt-free with ${creditorName}.`,
                    type: 'auto',
                    completed: false,
                    userId: user.uid
                  }));
                  hasChanges = true;
                }
                break;
              }
            } else if (!exists.completed && monthsDiff >= months) {
              batch.update(doc(milestonesRef, exists.id), { completed: true, completedAt: nowIso });
              hasChanges = true;
            }
          }
        }

        if (hasChanges) {
          await batch.commit();
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${user?.uid}/milestones`);
      } finally {
        isSyncing.current = false;
      }
    };

    const timer = setTimeout(syncAutoMilestones, 5000);
    return () => clearTimeout(timer);

  }, [debts, milestones, user, stats]);

  // Handle Achievement Unlocking for Payoff Milestones
  useEffect(() => {
    if (!user) return;

    const checkPayoffAchievements = async () => {
      // 1. Check for First Debt Cleared
      const fullyPaidMilestones = milestones.filter(m => m.completed && m.title.endsWith(': Fully Paid!'));
      if (fullyPaidMilestones.length >= 1) {
        unlockAchievement('first-debt-cleared');
      }

      // 2. Check for 50% Reduction
      const totalStarting = debts.reduce((acc, d) => acc + d.startingBalance, 0);
      const totalCurrent = debts.reduce((acc, d) => acc + d.currentBalance, 0);
      const overallProgress = totalStarting > 0 ? ((totalStarting - totalCurrent) / totalStarting) * 100 : 0;

      if (overallProgress >= 50) {
        unlockAchievement('payoff-50');
      }

      // 3. Check for 100% Reduction
      if (overallProgress >= 100 && debts.length > 0) {
        unlockAchievement('payoff-100');
      }
    };

    checkPayoffAchievements();
  }, [milestones, debts, stats.totalProgress, user?.uid]);

  return (
    <DebtContext.Provider value={{ debts, milestones, payments, stats, addDebt, updateDebt, logPayment, moveDebt, reorderDebts, deleteDebt, addMilestone, updateMilestone, deleteMilestone }}>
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
