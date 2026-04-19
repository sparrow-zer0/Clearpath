import { Debt, AggregateStats, Milestone, CategoryDistribution } from '../types';
import { sortMilestones } from '../lib/utils';

const CATEGORY_COLORS: Record<string, string> = {
  credit_card: '#EF4444', // Red
  student_loan: '#3B82F6', // Blue
  mortgage: '#10B981', // Green
  auto_loan: '#F59E0B', // Amber
  personal_loan: '#8B5CF6', // Violet
  medical: '#EC4899', // Pink
  other: '#6B7280', // Gray
};

export interface ProjectionPoint {
  month: number;
  date: string;
  remainingBalance: number;
  totalInterestPaid: number;
}

export function calculatePayoffStats(
  debts: Debt[],
  extraPayment: number,
  milestones: Milestone[],
  payoffMethod: 'snowball' | 'avalanche' = 'snowball'
): AggregateStats & { projection: ProjectionPoint[] } {
  if (debts.length === 0) {
    return {
      totalDebt: 0,
      totalPaid: 0,
      estimatedMonthsLeft: 0,
      totalInterestSaved: 0,
      nextMilestone: null,
      totalProgress: 0,
      projection: [],
      categoryDistribution: [],
    };
  }

  // Calculate Category Distribution
  const categoryMap = new Map<string, number>();
  debts.forEach(debt => {
    const category = debt.category || 'other';
    const current = categoryMap.get(category) || 0;
    categoryMap.set(category, current + debt.currentBalance);
  });

  const categoryDistribution: CategoryDistribution[] = Array.from(categoryMap.entries()).map(([category, value]) => ({
    category: (category || 'other').replace('_', ' '),
    value,
    color: CATEGORY_COLORS[category] || CATEGORY_COLORS.other,
  })).sort((a, b) => b.value - a.value);

  // Sort debts by strategy
  // Snowball: Smallest balance first
  // Avalanche: Highest interest rate first
  const sortedDebts = [...debts].sort((a, b) => {
    if (payoffMethod === 'avalanche') {
      return b.apr - a.apr;
    }
    return a.currentBalance - b.currentBalance;
  });

  let totalDebt = 0;
  let totalStartingBalance = 0;
  let totalPaid = 0;
  let currentExtraPayment = extraPayment;

  sortedDebts.forEach(debt => {
    totalDebt += debt.currentBalance;
    totalStartingBalance += debt.startingBalance;
    totalPaid += (debt.startingBalance - debt.currentBalance);
  });

  // Simulation for projection
  let months = 0;
  let simulatedDebts = sortedDebts.map(d => ({ ...d }));
  let totalInterestWithStrategy = 0;
  const projection: ProjectionPoint[] = [];
  
  // Initial point - use a stable date (start of today) to prevent constant re-projections
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const stableStartDate = now.toISOString();

  projection.push({
    month: 0,
    date: stableStartDate,
    remainingBalance: totalDebt,
    totalInterestPaid: 0,
  });

  while (simulatedDebts.some(d => d.currentBalance > 0) && months < 600) {
    months++;
    let availablePayoff = currentExtraPayment;
    let currentMonthBalance = 0;

    for (let i = 0; i < simulatedDebts.length; i++) {
      const debt = simulatedDebts[i];
      if (debt.currentBalance <= 0) continue;

      // Track how many months it takes for this specific debt to be paid off
      if (!debt.remainingTerm) {
        debt.remainingTerm = 0;
      }

      const monthlyInterest = (debt.currentBalance * (debt.apr / 100)) / 12;
      totalInterestWithStrategy += monthlyInterest;
      
      let payment = debt.minimumPayment + availablePayoff;
      availablePayoff = 0;

      if (payment > debt.currentBalance + monthlyInterest) {
        availablePayoff = payment - (debt.currentBalance + monthlyInterest);
        debt.currentBalance = 0;
      } else {
        debt.currentBalance = debt.currentBalance + monthlyInterest - payment;
      }
      
      if (debt.currentBalance > 0 || (debt.currentBalance === 0 && !debt.isPaidOffInSim)) {
        debt.remainingTerm = months;
        if (debt.currentBalance === 0) debt.isPaidOffInSim = true;
      }

      currentMonthBalance += debt.currentBalance;
    }

    const date = new Date(stableStartDate);
    date.setMonth(date.getMonth() + months);
    
    projection.push({
      month: months,
      date: date.toISOString(),
      remainingBalance: currentMonthBalance,
      totalInterestPaid: totalInterestWithStrategy,
    });
  }

  // Calculate interest without strategy for comparison (simplified)
  let totalInterestWithoutStrategy = 0;
  sortedDebts.forEach(debt => {
    let balance = debt.currentBalance;
    while (balance > 0) {
      const monthlyInterest = (balance * (debt.apr / 100)) / 12;
      totalInterestWithoutStrategy += monthlyInterest;
      balance = balance + monthlyInterest - debt.minimumPayment;
      if (debt.minimumPayment <= monthlyInterest) break;
    }
  });

  const nextMilestone = sortMilestones(milestones).find(m => !m.completed) || null;
  const totalProgress = totalStartingBalance > 0 ? (totalPaid / totalStartingBalance) * 100 : 0;

  // Calculate Savings Goals Projections
  const savingsGoalsStats = milestones
    .filter(m => m.type === 'savings' && !m.completed)
    .map(goal => {
      const target = goal.targetValue || 0;
      const current = goal.currentValue || 0;
      const needed = Math.max(0, target - current);
      const monthly = goal.monthlyAllocation || 0;
      const monthsToTarget = monthly > 0 ? Math.ceil(needed / monthly) : Infinity;
      
      let estimatedTargetDate = null;
      if (monthsToTarget !== Infinity) {
        const date = new Date(stableStartDate);
        date.setMonth(date.getMonth() + monthsToTarget);
        estimatedTargetDate = date.toISOString();
      }
      
      return {
        id: goal.id,
        monthsToTarget,
        estimatedTargetDate
      };
    });

  return {
    totalDebt,
    totalPaid,
    estimatedMonthsLeft: months,
    totalInterestSaved: Math.max(0, totalInterestWithoutStrategy - totalInterestWithStrategy),
    nextMilestone,
    totalProgress,
    projection,
    categoryDistribution,
    debtPayoffMonths: Object.fromEntries(simulatedDebts.map(d => [d.id, d.remainingTerm || 0])),
    savingsGoalsStats
  };
}

export function calculateIndividualMonths(debt: Debt, extraPayment: number): number {
  let balance = debt.currentBalance;
  let months = 0;
  const monthlyApr = debt.apr / 100 / 12;

  while (balance > 0 && months < 600) {
    months++;
    const interest = balance * monthlyApr;
    const payment = debt.minimumPayment + extraPayment;
    if (payment <= interest) return Infinity; // Will never be paid off
    balance = balance + interest - payment;
  }
  return months;
}
