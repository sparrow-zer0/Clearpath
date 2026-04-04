import { Debt, AggregateStats, Milestone } from '../types';

export function calculateSnowballStats(
  debts: Debt[],
  extraPayment: number,
  milestones: Milestone[]
): AggregateStats {
  if (debts.length === 0) {
    return {
      totalDebt: 0,
      totalPaid: 0,
      estimatedMonthsLeft: 0,
      totalInterestSaved: 0,
      nextMilestone: null,
      totalProgress: 0,
    };
  }

  // Sort debts by balance (Snowball Method: smallest to largest)
  const sortedDebts = [...debts].sort((a, b) => a.currentBalance - b.currentBalance);

  let totalDebt = 0;
  let totalStartingBalance = 0;
  let totalPaid = 0;
  let currentExtraPayment = extraPayment;

  sortedDebts.forEach(debt => {
    totalDebt += debt.currentBalance;
    totalStartingBalance += debt.startingBalance;
    totalPaid += (debt.startingBalance - debt.currentBalance);
  });

  // Simplified calculation for months left and interest saved
  // In a real snowball method, as one debt is paid off, its minimum payment is added to the next debt.
  
  let months = 0;
  let simulatedDebts = sortedDebts.map(d => ({ ...d }));
  let totalInterest = 0;
  let totalInterestWithSnowball = 0;

  // Basic simulation of snowball method
  while (simulatedDebts.some(d => d.currentBalance > 0) && months < 600) { // Cap at 50 years
    months++;
    let availableSnowball = currentExtraPayment;

    for (let i = 0; i < simulatedDebts.length; i++) {
      const debt = simulatedDebts[i];
      if (debt.currentBalance <= 0) continue;

      const monthlyInterest = (debt.currentBalance * (debt.apr / 100)) / 12;
      totalInterestWithSnowball += monthlyInterest;
      
      let payment = debt.minimumPayment + availableSnowball;
      availableSnowball = 0; // Snowball used for the first active debt

      if (payment > debt.currentBalance + monthlyInterest) {
        availableSnowball = payment - (debt.currentBalance + monthlyInterest);
        debt.currentBalance = 0;
      } else {
        debt.currentBalance = debt.currentBalance + monthlyInterest - payment;
      }
    }
  }

  // Calculate interest without snowball for comparison (simplified)
  sortedDebts.forEach(debt => {
    let balance = debt.currentBalance;
    while (balance > 0) {
      const monthlyInterest = (balance * (debt.apr / 100)) / 12;
      totalInterest += monthlyInterest;
      balance = balance + monthlyInterest - debt.minimumPayment;
      if (debt.minimumPayment <= monthlyInterest) break; // Avoid infinite loop if min payment < interest
    }
  });

  const nextMilestone = milestones.find(m => !m.completed) || null;
  const totalProgress = totalStartingBalance > 0 ? (totalPaid / totalStartingBalance) * 100 : 0;

  return {
    totalDebt,
    totalPaid,
    estimatedMonthsLeft: months,
    totalInterestSaved: Math.max(0, totalInterest - totalInterestWithSnowball),
    nextMilestone,
    totalProgress,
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
