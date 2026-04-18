import React, { createContext, useContext, useEffect, useState } from 'react';
import { db, collection, onSnapshot, query, where, orderBy, addDoc, updateDoc, deleteDoc, doc } from '../firebase';
import { Debt, Milestone, AggregateStats } from '../types';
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
  moveDebt: (id: string, direction: 'up' | 'down') => Promise<void>;
  deleteDebt: (id: string) => Promise<void>;
  addMilestone: (milestone: Omit<Milestone, 'id' | 'userId' | 'completed'> & { completed?: boolean }) => Promise<void>;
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

    return () => {
      unsubDebts();
      unsubMilestones();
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
    try {
      await addDoc(debtsRef, {
        ...debt,
        userId: user.uid,
        createdAt: new Date().toISOString(),
        order: debts.length,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users/${user.uid}/debts`);
    }
  };

  const updateDebt = async (id: string, debt: Partial<Debt>) => {
    if (!user) return;
    const debtRef = doc(db, 'users', user.uid, 'debts', id);
    const cleanDebt = Object.fromEntries(Object.entries(debt).filter(([_, v]) => v !== undefined));
    try {
      await updateDoc(debtRef, cleanDebt);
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
    try {
      await updateDoc(debtRef, { currentBalance: newBalance });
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
      const batch = [
        updateDoc(doc(db, 'users', user.uid, 'debts', currentDebt.id), { order: newIndex }),
        updateDoc(doc(db, 'users', user.uid, 'debts', otherDebt.id), { order: index })
      ];
      await Promise.all(batch);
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
    try {
      await addDoc(milestonesRef, {
        completed: false,
        ...milestone,
        userId: user.uid,
      });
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

    const cleanMilestone = Object.fromEntries(Object.entries(updatedFields).filter(([_, v]) => v !== undefined));
    try {
      await updateDoc(milestoneRef, cleanMilestone);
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
    if (!user || debts.length === 0) return;

    const syncAutoMilestones = async () => {
      const PROGRESS_LEVELS = [10, 20, 25, 30, 40, 50, 60, 70, 75, 80, 90, 100];
      const autoMilestones = milestones.filter(m => m.type === 'auto');
      const toAdd: Omit<Milestone, 'id' | 'userId'>[] = [];

      const milestoneExists = (title: string) => autoMilestones.some(m => m.title === title);

      const getEstimatedDate = (targetBalance: number) => {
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
        
        if (!exists) {
          if (overallProgress >= level) {
            toAdd.push({
              title,
              description: `You've paid off ${level}% of your total starting debt!`,
              type: 'auto',
              completed: true,
              completedAt: new Date().toISOString(),
              targetDate: new Date().toISOString()
            });
          } else {
            const firstUncompleted = PROGRESS_LEVELS.find(l => !milestoneExists(`Overall: ${l}% Paid`));
            if (level === firstUncompleted) {
              toAdd.push({
                title,
                description: `Targeting ${level}% total debt reduction. You can do it!`,
                type: 'auto',
                completed: false,
                targetDate: estimatedDate || undefined
              });
            }
            break;
          }
        } else if (!exists.completed && overallProgress >= level) {
          await updateMilestone(exists.id, { completed: true, completedAt: new Date().toISOString() });
        } else if (!exists.completed && estimatedDate && exists.targetDate !== estimatedDate) {
          await updateMilestone(exists.id, { targetDate: estimatedDate });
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
        const payoffDateIso = payoffDate.toISOString();
        
        for (const level of PROGRESS_LEVELS) {
          const title = level === 100 ? `${debt.creditorName}: Fully Paid!` : `${debt.creditorName}: ${level}% Paid`;
          const exists = autoMilestones.find(m => m.title === title);
          // For individual debt levels, we use payoffDate as a proxy for 100%, 
          // and maybe interpolate for others, but for now payoffDate is most accurate for "Fully Paid"
          const targetDate = level === 100 ? payoffDateIso : undefined;

          if (!exists) {
            if (debtProgress >= level) {
              toAdd.push({
                title,
                description: level === 100 
                  ? `Congratulations! You've completely eliminated your debt with ${debt.creditorName}.`
                  : `You've paid off ${level}% of your balance with ${debt.creditorName}!`,
                type: 'auto',
                completed: true,
                completedAt: new Date().toISOString(),
                targetDate: new Date().toISOString()
              });
            } else if (debt.id === currentTargetId) {
              const firstUncompleted = PROGRESS_LEVELS.find(l => {
                const t = l === 100 ? `${debt.creditorName}: Fully Paid!` : `${debt.creditorName}: ${l}% Paid`;
                return !milestoneExists(t);
              });
              if (level === firstUncompleted) {
                toAdd.push({
                  title,
                  description: `Next goal for ${debt.creditorName}: reach ${level}% payoff.`,
                  type: 'auto',
                  completed: false,
                  targetDate: targetDate
                });
              }
              break;
            } else {
              break;
            }
          } else if (!exists.completed && debtProgress >= level) {
            await updateMilestone(exists.id, { completed: true, completedAt: new Date().toISOString() });
          } else if (!exists.completed && targetDate && exists.targetDate !== targetDate) {
            await updateMilestone(exists.id, { targetDate });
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
               toAdd.push({
                title: intervalTitle,
                description: `Incredible! You've stayed debt-free with ${creditorName} for ${months} months.`,
                type: 'auto',
                completed: true,
                completedAt: new Date().toISOString()
              });
            } else {
              const firstUncompleted = intervals.find(i => !milestoneExists(`${creditorName}: ${i} Months Debt-Free!`));
              if (months === firstUncompleted) {
                toAdd.push({
                  title: intervalTitle,
                  description: `Stay consistent! You're on track for ${months} months debt-free with ${creditorName}.`,
                  type: 'auto',
                  completed: false
                });
              }
              break;
            }
          } else if (!exists.completed && monthsDiff >= months) {
            await updateMilestone(exists.id, { completed: true, completedAt: new Date().toISOString() });
          }
        }
      }

      if (toAdd.length > 0) {
        const milestonesRef = collection(db, 'users', user.uid, 'milestones');
        for (const m of toAdd.slice(0, 5)) {
          await addDoc(milestonesRef, { ...m, userId: user.uid });
        }
      }
    };

    const timer = setTimeout(syncAutoMilestones, 1500);
    return () => clearTimeout(timer);
  }, [debts, milestones, user]);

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
