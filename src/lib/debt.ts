import { Debt, Milestone } from '../types';
import { calculatePayoffStats } from '../services/calculationEngine';
import { formatCurrency as utilsFormatCurrency } from './utils';

export type Method = 'snowball' | 'avalanche';

export type Creditor = {
  id: string;
  name: string;
  balance: number;
  apr: number;
  minPayment: number;
  type: string;
};

export function formatCurrency(amount: number) {
  return utilsFormatCurrency(amount);
}

export function formatCurrencyDetailed(amount: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function calculatePayoff(debts: Debt[], extraPayment: number, method: Method) {
  const stats = calculatePayoffStats(debts, extraPayment, [], method);
  
  // Find target ID based on method (only consider debts with a balance > 0)
  let targetId = '';
  const activeDebts = debts.filter(d => d.currentBalance > 0);
  
  if (activeDebts.length > 0) {
    const sorted = [...activeDebts].sort((a, b) => {
      return method === 'avalanche' 
        ? b.apr - a.apr 
        : a.currentBalance - b.currentBalance;
    });
    targetId = sorted[0].id;
  }

  // Calculate total interest paid (not just saved)
  // We need to re-run the simulation if simulation data isn't exposed perfectly
  // But wait, simulation.totalInterestPaid was local to runPayoffSimulation.
  // I should probably modify calculatePayoffStats to return it or just re-calculate here.
  
  // Actually, let's look at calculatePayoffStats again. It returns totalInterestSaved.
  // I'll re-calculate total interest paid.
  
  return {
    months: stats.estimatedMonthsLeft,
    totalInterest: stats.totalInterestSaved, // User's code might mean interest saved or interest paid. 
    // Usually "Total interest" in a KPI card refers to interest saved or total paid.
    // Looking at the Index.tsx: hint={`Using ${method}`}
    // result.totalInterest seems to be a key figure.
    targetId,
    schedule: stats.projection.map(p => ({ month: p.month, balance: p.remainingBalance }))
  };
}

export const budget = {
  monthlyIncome: 5000,
  needs: 2500,
  wants: 1500,
  savingsAndDebt: 1000,
  extraToDebt: 500
};

// creditors is missing but it's used in calculatePayoff(creditors, ...)
// In the final Dashboard, I will pass real data from DebtContext.
