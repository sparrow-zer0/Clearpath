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

  // SHORT & PUNCHY (For Mobile UI)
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

export const DEFAULT_SETTINGS = {
  locale: 'en-US',
  language: 'en',
  currency: 'USD',
  theme: 'system' as const,
  extraPayment: 0,
  payoffMethod: 'snowball' as const,
  onboardingCompleted: false
};

export const DEFAULT_HABITS = {
  lastChecked: new Date().toISOString().split('T')[0],
  didntSpend: false,
  reviewedBudget: false,
  trackedExpenses: false
};

export const DEFAULT_MONTHLY_HABITS = {
  lastChecked: new Date().toISOString().split('T')[0].slice(0, 7), // YYYY-MM
  addedToSavings: false,
  reviewedGoals: false,
  prioritizedMealPrep: false,
  cancelledSubscriptions: false,
  emergencyFundContribution: false,
  checkedBalanceTransfer: false
};

export const DEFAULT_BUDGET = {
  monthlyIncome: 0,
  housing: 0,
  utilities: 0,
  insurance: 0,
  transportation: 0,
  minimums: 0,
  food: 0,
  subscriptions: 0,
  fun: 0,
  emergencyFund: 0,
  buffer: 0,
  customCategories: [] as any[]
};

/*export const FINANCIAL_AFFIRMATIONS = [
  "I am in control of my finances and my future.",
  "Every dollar I pay off is a step toward freedom.",
  "I am disciplined and focused on my financial goals.",
  "My debt does not define me; my progress does.",
  "I am capable of managing my money wisely.",
  "Financial freedom is within my reach.",
  "I choose to spend my money on things that matter.",
  "I am building a life of abundance and security.",
  "I am proud of the progress I am making.",
  "I am worthy of a debt-free life."
];*/