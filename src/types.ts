export interface UserSettings {
  locale: string;
  language: string;
  currency: string;
  theme: 'light' | 'dark';
  extraPayment: number;
}

export interface DailyHabits {
  lastChecked: string; // ISO date string
  didntSpend: boolean;
  reviewedBudget: boolean;
  trackedExpenses: boolean;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName?: string;
  settings: UserSettings;
  habits: DailyHabits;
}

export interface Debt {
  id: string;
  userId: string;
  creditorName: string;
  startingBalance: number;
  currentBalance: number;
  apr: number;
  minimumPayment: number;
  order: number;
  createdAt: string;
}

export type MilestoneType = 'user' | 'auto';

export interface Milestone {
  id: string;
  userId: string;
  title: string;
  description?: string;
  type: MilestoneType;
  targetDate?: string;
  completed: boolean;
  completedAt?: string;
}

export interface AggregateStats {
  totalDebt: number;
  totalPaid: number;
  estimatedMonthsLeft: number;
  totalInterestSaved: number;
  nextMilestone: Milestone | null;
  totalProgress: number;
}
