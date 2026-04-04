export const FINANCIAL_AFFIRMATIONS = [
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
];

export const DEFAULT_SETTINGS = {
  locale: 'en-US',
  language: 'en',
  currency: 'USD',
  theme: 'light' as const,
  extraPayment: 0
};

export const DEFAULT_HABITS = {
  lastChecked: new Date().toISOString().split('T')[0],
  didntSpend: false,
  reviewedBudget: false,
  trackedExpenses: false
};
