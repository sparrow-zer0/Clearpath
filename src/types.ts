export interface UserSettings {
  locale: string;
  language: string;
  currency: string;
  theme: 'light' | 'dark' | 'system';
  extraPayment: number;
  payoffMethod: 'snowball' | 'avalanche' | 'hybrid';
  customPayoffOrder?: string[]; // Array of debt IDs in custom order
  onboardingCompleted?: boolean;
}

export interface DailyHabits {
  lastChecked: string; // YYYY-MM-DD
  didntSpend: boolean;
  reviewedBudget: boolean;
  trackedExpenses: boolean;
}

export interface MonthlyHabits {
  lastChecked: string; // YYYY-MM
  addedToSavings: boolean;
  reviewedGoals: boolean;
  prioritizedMealPrep: boolean;
  cancelledSubscriptions: boolean;
  emergencyFundContribution: boolean;
  checkedBalanceTransfer: boolean;
}

export interface HabitLog {
  id: string;
  date: string; // YYYY-MM-DD
  didntSpend: boolean;
  reviewedBudget: boolean;
  trackedExpenses: boolean;
  monthlyHabits?: Partial<MonthlyHabits>;
}

export interface CustomCategory {
  id: string;
  name: string;
  amount: number;
}

export interface BudgetData {
  monthlyIncome: number;
  housing: number;
  utilities: number;
  insurance: number;
  transportation: number;
  minimums: number;
  food: number;
  subscriptions: number;
  fun: number;
  emergencyFund: number;
  buffer: number;
  customCategories?: CustomCategory[];
}

export interface Streak {
  current: number;
  longest: number;
  lastUpdate: string; // YYYY-MM-DD
}

export interface Achievement {
  id: string;
  type: 'streak' | 'milestone' | 'habit';
  title: string;
  description: string;
  iconName: string;
  unlockedAt: string; // ISO String
}

export interface LifetimeStats {
  lifetimeInterceptSavings: number;
  monthsSaved: number;
}

export interface UserProfile {
  uid: string;
  settings: UserSettings;
  habits: DailyHabits;
  monthlyHabits: MonthlyHabits;
  budget?: BudgetData;
  achievements?: Achievement[];
  streaks?: {
    dailyHabits: Streak;
    budgetReview: Streak;
    awareness: Streak;
  };
  counters?: {
    reviewedBudget: number;
    didntSpend: number;
    trackedExpenses: number;
  };
  lifetimeStats?: LifetimeStats;
}

export type DebtCategory = 'credit_card' | 'student_loan' | 'mortgage' | 'auto_loan' | 'personal_loan' | 'medical' | 'other';

export interface Debt {
  id: string;
  userId: string;
  creditorName: string;
  category: DebtCategory;
  startingBalance: number;
  currentBalance: number;
  apr: number;
  minimumPayment: number;
  creditLimit?: number;
  loanTermMonths?: number;
  originalLoanAmount?: number;
  remainingTerm?: number;
  isPaidOffInSim?: boolean;
  order: number;
  totalInterestPaid?: number; // Total interest paid to date (tracked manually or calculated)
  createdAt: string;
}

export type MilestoneType = 'user' | 'auto' | 'savings';

export interface Milestone {
  id: string;
  userId: string;
  title: string;
  description?: string;
  notes?: string;
  type: MilestoneType;
  targetDate?: string;
  targetValue?: number;
  currentValue?: number;
  monthlyAllocation?: number;
  isRecurring?: boolean;
  frequency?: 'monthly' | 'quarterly' | 'yearly';
  completed: boolean;
  completedAt?: string;
  lastResetAt?: string;
}

export interface Payment {
  id: string;
  userId: string;
  debtId: string;
  creditorName: string;
  amount: number;
  date: string; // ISO string
}

export interface CategoryDistribution {
  category: string;
  value: number;
  color: string;
}

export interface AggregateStats {
  totalDebt: number;
  totalPaid: number;
  estimatedMonthsLeft: number;
  totalInterestSaved: number;
  nextMilestone: Milestone | null;
  totalProgress: number;
  projection: {
    month: number;
    date: string;
    remainingBalance: number;
    totalInterestPaid: number;
  }[];
  categoryDistribution: CategoryDistribution[];
  debtPayoffMonths?: Record<string, number>;
  savingsGoalsStats?: {
    id: string;
    monthsToTarget: number;
    estimatedTargetDate: string | null;
  }[];
}
