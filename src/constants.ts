export const FINANCIAL_AFFIRMATIONS = [
  // THE GROWTH MINDSET
  "I am the architect of my financial freedom.",
  "Every automated payment is a win for my future self.",
  "I prioritize my long-term peace over short-term impulses.",
  "My wealth grows as my knowledge of systems increases.",
  "I am transforming my 'debt' into 'data' for a better life.",
  
  // DATA & LOGIC FOCUSED
  "The numbers don't lie, and my numbers are improving.",
  "I trust my system because I built it for success.",
  "Interest saved is a direct paycheck I am giving myself.",
  "I am optimizing my life, one transaction at a time.",
  "My 'Days to Freedom' ticker is my favorite countdown.",

  // RESILIENCE & DISCIPLINE
  "I have the discipline of a senior analyst and the heart of a creator.",
  "One 'No' to a want is a 'Yes' to my ultimate goal.",
  "I am not my past spending; I am my current consistency.",
  "Challenges are just bugs in the system that I am equipped to fix.",
  "I am focused, fluid, and financially fearless.",

  // ABUNDANCE & FUTURE VISION
  "I am building a legacy that starts with this payoff.",
  "My income potential is limitless; my debt is finite.",
  "I attract opportunities that align with my financial goals.",
  "Financial independence is my natural state of being.",
  "I am worthy of the security I am currently building.",

  // SHORT & PUNCHY
  "Crush the debt. Build the dream.",
  "System: Optimized. Wealth: Incoming.",
  "Progress > Perfection.",
  "Eyes on the milestone, feet on the path.",
  "Invest in yourself. It pays the best interest.",
  "Freedom is a choice I make every morning.",
  "Small habits. Massive results.",
  "Data-driven. Goal-focused.",
  "My future self is already thanking me.",
  "I am the master of my own momentum."
];

export const SUPPORTED_CURRENCIES = [
  { code: 'USD', symbol: '$', locale: 'en-US', name: 'US Dollar' },
  { code: 'EUR', symbol: '€', locale: 'de-DE', name: 'Euro' },
  { code: 'GBP', symbol: '£', locale: 'en-GB', name: 'British Pound' },
  { code: 'CAD', symbol: 'CA$', locale: 'en-CA', name: 'Canadian Dollar' },
  { code: 'AUD', symbol: 'A$', locale: 'en-AU', name: 'Australian Dollar' },
  { code: 'JPY', symbol: '¥', locale: 'ja-JP', name: 'Japanese Yen' },
  { code: 'MXN', symbol: '$', locale: 'es-MX', name: 'Mexican Peso' },
  { code: 'BRL', symbol: 'R$', locale: 'pt-BR', name: 'Brazilian Real' },
];

export const INITIAL_APP_STATE = {
  settings: {
    locale: 'en-US',
    language: 'en',
    currency: 'USD',
    theme: 'dark' as const,
    extraPayment: 250, // Default overpayment for better visualization
    payoffMethod: 'snowball' as const,
    onboardingCompleted: false
  },
  budget: {
    monthlyIncome: 5000,
    housing: 1500,
    utilities: 250,
    insurance: 150,
    transportation: 300,
    minimums: 450,
    food: 600,
    subscriptions: 50,
    fun: 200,
    emergencyFund: 100,
    buffer: 100,
    customCategories: []
  },
  exampleDebts: [
    {
      id: "ex-cc-1",
      name: "High Interest Credit Card",
      currentBalance: 4500,
      startingBalance: 5000,
      apr: 24.99,
      minimumPayment: 150,
      category: "credit_card",
      color: "#EF4444"
    },
    {
      id: "ex-loan-1",
      name: "Personal Loan",
      currentBalance: 8200,
      startingBalance: 10000,
      apr: 12.5,
      minimumPayment: 220,
      category: "personal_loan",
      color: "#8B5CF6"
    },
    {
      id: "ex-car-1",
      name: "Auto Loan",
      currentBalance: 15000,
      startingBalance: 22000,
      apr: 4.5,
      minimumPayment: 450,
      category: "auto_loan",
      color: "#F59E0B"
    }
  ],
  exampleMilestones: [
    {
      id: "m-1",
      title: "First $1k Paid",
      type: "debt",
      targetValue: 1000,
      currentValue: 1000,
      completed: true,
      completedAt: "2026-03-01T12:00:00Z"
    },
    {
      id: "m-2",
      title: "Emergency Fund Starter",
      type: "savings",
      targetValue: 1000,
      currentValue: 500,
      completed: false,
      monthlyAllocation: 100
    },
    {
      id: "m-3",
      title: "Pay off Credit Card",
      type: "debt",
      targetValue: 4500,
      currentValue: 0,
      completed: false
    }
  ],
  lifetimeStats: {
    lifetimeInterceptSavings: 0,
    monthsSaved: 0
  }
};

// Legacy Support exports
export const DEFAULT_SETTINGS = INITIAL_APP_STATE.settings;
export const DEFAULT_BUDGET = INITIAL_APP_STATE.budget;
export const DEFAULT_LIFETIME_STATS = INITIAL_APP_STATE.lifetimeStats;
export const DEFAULT_HABITS = {
  lastChecked: new Date().toISOString().split('T')[0],
  didntSpend: false,
  reviewedBudget: false,
  trackedExpenses: false
};
export const DEFAULT_MONTHLY_HABITS = {
  lastChecked: new Date().toISOString().split('T')[0].slice(0, 7),
  addedToSavings: false,
  reviewedGoals: false,
  prioritizedMealPrep: false,
  cancelledSubscriptions: false,
  emergencyFundContribution: false,
  checkedBalanceTransfer: false
};
