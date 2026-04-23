export interface AchievementDefinition {
  id: string;
  type: 'streak' | 'milestone' | 'habit';
  title: string;
  description: string;
  iconName: string;
  criteria: {
    type: 'streak' | 'payoff_percentage' | 'first_payoff' | 'habit_count';
    target: number;
    field?: string;
  };
}

export const ACHIEVEMENTS: AchievementDefinition[] = [
  // Streak Achievements
  {
    id: 'habit-streak-5',
    type: 'streak',
    title: '5-Day Discipline',
    description: 'Tracked your daily habits for 5 days in a row.',
    iconName: 'Zap',
    criteria: { type: 'streak', target: 5, field: 'dailyHabits' }
  },
  {
    id: 'habit-streak-30',
    type: 'streak',
    title: 'Monthly Master',
    description: 'Maintained a 30-day habit tracking streak.',
    iconName: 'Award',
    criteria: { type: 'streak', target: 30, field: 'dailyHabits' }
  },
  
  // Payoff Achievements
  {
    id: 'first-debt-cleared',
    type: 'milestone',
    title: 'First Debt Cleared!',
    description: 'Successfully paid off your first entire debt balance.',
    iconName: 'Trophy',
    criteria: { type: 'first_payoff', target: 1 }
  },
  {
    id: 'payoff-50',
    type: 'milestone',
    title: 'Halfway Hero',
    description: 'Reduced your total starting debt by 50%.',
    iconName: 'Medal',
    criteria: { type: 'payoff_percentage', target: 50 }
  },
  {
    id: 'payoff-100',
    type: 'milestone',
    title: 'Debt Free Legend',
    description: 'Successfully paid off 100% of your starting debt!',
    iconName: 'Star',
    criteria: { type: 'payoff_percentage', target: 100 }
  },

  // Habit Pro Achievements
  {
    id: 'budget-pro',
    type: 'habit',
    title: 'Budget Review Pro',
    description: 'Reviewed your budget 10 times.',
    iconName: 'ShieldCheck',
    criteria: { type: 'habit_count', target: 10, field: 'reviewedBudget' }
  },
  {
    id: 'no-spend-novice',
    type: 'habit',
    title: 'No-Spend Novice',
    description: 'Logged 5 "No-Spend" days.',
    iconName: 'Heart',
    criteria: { type: 'habit_count', target: 5, field: 'didntSpend' }
  }
];
