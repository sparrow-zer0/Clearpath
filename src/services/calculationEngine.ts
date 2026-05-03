import { Debt, AggregateStats, Milestone, CategoryDistribution } from '../types';
import { sortMilestones } from '../lib/utils';

/**
 * Senior Analyst Constants: Visual tokens for charts
 */
const CATEGORY_COLORS: Record<string, string> = {
  credit_card: '#EF4444',
  student_loan: '#3B82F6',
  mortgage: '#10B981',
  auto_loan: '#F59E0B',
  personal_loan: '#8B5CF6',
  medical: '#EC4899',
  other: '#6B7280',
};

export interface ProjectionPoint {
  month: number;
  date: string;
  remainingBalance: number;
  totalInterestPaid: number;
}

/**
 * PHASE 1: Data Analytics - Categorical breakdown
 */
function getCategoryDistribution(debts: Debt[]): CategoryDistribution[] {
  const categoryMap = new Map<string, number>();
  debts.forEach((debt) => {
    const category = debt.category || 'other';
    const current = categoryMap.get(category) || 0;
    categoryMap.set(category, current + debt.currentBalance);
  });

  return Array.from(categoryMap.entries())
    .map(([category, value]) => ({
      category: category.replace('_', ' '),
      value,
      color: CATEGORY_COLORS[category] || CATEGORY_COLORS.other,
    }))
    .sort((a, b) => b.value - a.value);
}

/**
 * PHASE 2: Core Simulation Engine (DRY logic for Snowball/Avalanche)
 */
function runPayoffSimulation(
  sortedDebts: Debt[],
  extraMonthlyPayment: number,
  startDateStr: string
): { 
  projection: ProjectionPoint[]; 
  totalInterestPaid: number; 
  monthsToPayoff: number;
  debtPayoffMonths: Record<string, number>;
} {
  const simulatedDebts = sortedDebts.map((d) => ({ 
    ...d, 
    remainingTerm: 0, 
    isPaidOffInSim: false 
  }));
  
  const projection: ProjectionPoint[] = [];
  let totalInterestPaidAccrued = 0;
  let monthsElapsed = 0;
  let currentSystemBalance = simulatedDebts.reduce((sum, d) => sum + d.currentBalance, 0);

  // Reference Month 0
  projection.push({
    month: 0,
    date: startDateStr,
    remainingBalance: currentSystemBalance,
    totalInterestPaid: 0,
  });

  const SYSTEM_LIMIT_MONTHS = 600; // 50-year safety ceiling

  while (currentSystemBalance > 0 && monthsElapsed < SYSTEM_LIMIT_MONTHS) {
    monthsElapsed++;
    let leftoverSnowballPayment = extraMonthlyPayment;
    let newSnapshotBalance = 0;

    for (const debt of simulatedDebts) {
      if (debt.currentBalance <= 0) continue;

      const monthlyApr = (debt.apr || 0) / 100 / 12;
      const monthlyInterestCharge = debt.currentBalance * monthlyApr;
      
      totalInterestPaidAccrued += monthlyInterestCharge;
      
      // Apply payment logic: Minimum + Roll-over (Snowball)
      const plannedPayment = debt.minimumPayment + leftoverSnowballPayment;
      leftoverSnowballPayment = 0;

      const totalBalanceWithInterest = debt.currentBalance + monthlyInterestCharge;
      
      if (plannedPayment >= totalBalanceWithInterest) {
        leftoverSnowballPayment = plannedPayment - totalBalanceWithInterest;
        debt.currentBalance = 0;
      } else {
        debt.currentBalance = totalBalanceWithInterest - plannedPayment;
      }

      if (debt.currentBalance === 0 && !debt.isPaidOffInSim) {
        debt.remainingTerm = monthsElapsed;
        debt.isPaidOffInSim = true;
      }
      
      newSnapshotBalance += debt.currentBalance;
    }

    currentSystemBalance = newSnapshotBalance;
    const nextDate = new Date(startDateStr);
    nextDate.setMonth(nextDate.getMonth() + monthsElapsed);
    
    projection.push({
      month: monthsElapsed,
      date: nextDate.toISOString(),
      remainingBalance: currentSystemBalance,
      totalInterestPaid: totalInterestPaidAccrued,
    });
  }

  return {
    projection,
    totalInterestPaid: totalInterestPaidAccrued,
    monthsToPayoff: monthsElapsed,
    debtPayoffMonths: Object.fromEntries(simulatedDebts.map((d) => [d.id, d.remainingTerm])),
  };
}

/**
 * PHASE 3: Comparison logic (Calculates "The Cost of Doing Nothing")
 */
function calculateBaselineInterest(debts: Debt[]): number {
  let totalInterest = 0;
  for (const debt of debts) {
    let balance = debt.currentBalance;
    const monthlyApr = (debt.apr || 0) / 100 / 12;
    let iterations = 0;

    while (balance > 0 && iterations < 1200) {
      iterations++;
      const interest = balance * monthlyApr;
      if (debt.minimumPayment <= interest) {
        totalInterest += 999999; // Represents unsustainable debt
        break;
      }
      totalInterest += interest;
      balance = balance + interest - debt.minimumPayment;
    }
  }
  return totalInterest;
}

/**
 * MAIN ENTRY POINT: Orchestrates the calculation suite
 */
export function calculatePayoffStats(
  debts: Debt[],
  extraPayment: number,
  milestones: Milestone[],
  payoffMethod: 'snowball' | 'avalanche' | 'hybrid' = 'snowball',
  customOrder?: string[]
): AggregateStats & { projection: ProjectionPoint[] } {
  if (debts.length === 0) return createEmptyStats();

  const sortedDebts = [...debts].sort((a, b) => {
    if (payoffMethod === 'hybrid' && customOrder) {
      const indexA = customOrder.indexOf(a.id);
      const indexB = customOrder.indexOf(b.id);
      
      // If both exist in custom order, sort by their index
      if (indexA !== -1 && indexB !== -1) return indexA - indexB;
      // If one doesn't exist, push it to the end
      if (indexA !== -1) return -1;
      if (indexB !== -1) return 1;
      // Fallback to default sorting (snowball) if neither in custom order
      return a.currentBalance - b.currentBalance;
    }

    return payoffMethod === 'avalanche' 
      ? b.apr - a.apr 
      : a.currentBalance - b.currentBalance;
  });

  const stableStartDate = new Date();
  stableStartDate.setHours(0, 0, 0, 0);
  
  const simulation = runPayoffSimulation(sortedDebts, extraPayment, stableStartDate.toISOString());
  const baselineInterest = calculateBaselineInterest(debts);

  // Aggregate Metrics
  const totalDebt = debts.reduce((sum, d) => sum + d.currentBalance, 0);
  const totalStartingBalance = debts.reduce((sum, d) => sum + d.startingBalance, 0);
  const totalPaidSoFar = totalStartingBalance - totalDebt;
  const nextMilestone = sortMilestones(milestones).find(m => !m.completed) || null;
  const totalProgress = totalStartingBalance > 0 ? (totalPaidSoFar / totalStartingBalance) * 100 : 0;

  // Calculate Savings Goals Projections (Legacy support)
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
    totalPaid: totalPaidSoFar,
    estimatedMonthsLeft: simulation.monthsToPayoff,
    totalInterestSaved: Math.max(0, baselineInterest - simulation.totalInterestPaid),
    nextMilestone,
    totalProgress,
    projection: simulation.projection,
    categoryDistribution: getCategoryDistribution(debts),
    debtPayoffMonths: simulation.debtPayoffMonths,
    savingsGoalsStats,
  };
}

function createEmptyStats() {
  return {
    totalDebt: 0, 
    totalPaid: 0, 
    estimatedMonthsLeft: 0,
    totalInterestSaved: 0, 
    nextMilestone: null, 
    totalProgress: 0,
    projection: [], 
    categoryDistribution: [],
    debtPayoffMonths: {},
    savingsGoalsStats: [],
  };
}

export function calculateIndividualMonths(debt: Debt, extraPayment: number): number {
  let balance = debt.currentBalance;
  let months = 0;
  const monthlyApr = (debt.apr || 0) / 100 / 12;

  while (balance > 0 && months < 600) {
    months++;
    const interest = balance * monthlyApr;
    const payment = debt.minimumPayment + extraPayment;
    if (payment <= interest) return Infinity; // Will never be paid off
    balance = balance + interest - payment;
  }
  return months;
}
