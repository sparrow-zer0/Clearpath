import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, CreditCard, Plus, ChevronRight, CheckCircle2, ArrowRight, Trophy, Settings, Info } from 'lucide-react';
import { useAuth } from './AuthContext';
import { useDebt } from './DebtContext';
import { DebtCategory } from '../types';
import { formatCurrency, cn } from '../lib/utils';

export default function Onboarding() {
  const { user, updateSettings } = useAuth();
  const { debts, addDebt } = useDebt();
  const [step, setStep] = useState(1);
  const [extraPayment, setExtraPayment] = useState(user?.settings.extraPayment?.toString() || '0');
  const [newDebt, setNewDebt] = useState({
    creditorName: '',
    category: 'credit_card' as DebtCategory,
    startingBalance: '',
    currentBalance: '',
    apr: '',
    minimumPayment: ''
  });
  const [formError, setFormError] = useState<string | null>(null);

  const handleComplete = () => {
    updateSettings({ onboardingCompleted: true });
  };

  const handleAddDebt = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    
    const startingBalance = parseFloat(newDebt.startingBalance);
    const currentBalance = parseFloat(newDebt.currentBalance);
    const apr = parseFloat(newDebt.apr);
    const minimumPayment = parseFloat(newDebt.minimumPayment);

    if (startingBalance < 0 || currentBalance < 0 || apr < 0 || apr > 100 || minimumPayment < 0) {
      setFormError('Please ensure all numerical values are positive and APR is between 0-100.');
      return;
    }

    await addDebt({
      creditorName: newDebt.creditorName,
      category: newDebt.category,
      startingBalance,
      currentBalance,
      apr,
      minimumPayment,
      order: debts.length,
    });

    setNewDebt({ creditorName: '', category: 'credit_card', startingBalance: '', currentBalance: '', apr: '', minimumPayment: '' });
  };

  return (
    <div className="fixed inset-0 z-[60] bg-white dark:bg-black overflow-y-auto">
      <div className="max-w-2xl mx-auto px-4 py-12 md:py-24">
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <div className="space-y-4 text-center">
                <div className="inline-flex p-3 bg-blue-50 dark:bg-blue-900/20 rounded-2xl text-blue-500 mb-4">
                  <Trophy className="w-8 h-8" />
                </div>
                <h1 className="text-4xl font-bold tracking-tight">Welcome to Debt Payoff Tracker</h1>
                <p className="text-gray-500 dark:text-gray-400 text-lg">
                  Let's set up your strategy for financial freedom. You can change these settings at any time.
                </p>
              </div>

              <div className="grid gap-4">
                <label className="text-sm font-mono text-gray-500 uppercase tracking-widest">Select Your Payoff Strategy</label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <button
                      onClick={() => updateSettings({ payoffMethod: 'snowball' })}
                      aria-pressed={user?.settings.payoffMethod === 'snowball'}
                      aria-label="Select Snowball Method"
                      className={cn(
                        "p-6 rounded-2xl border-2 text-left transition-all focus-visible:ring-2 focus-visible:ring-black dark:focus-visible:ring-white focus-visible:outline-none",
                        user?.settings.payoffMethod === 'snowball'
                          ? "border-black dark:border-white bg-gray-50 dark:bg-gray-900"
                          : "border-gray-100 dark:border-gray-800 hover:border-gray-200 dark:hover:border-gray-700"
                      )}
                    >
                      <h3 className="font-bold text-lg mb-2">Snowball Method</h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Pay off smallest balances first for quick psychological wins.
                      </p>
                    </button>
                    <button
                      onClick={() => updateSettings({ payoffMethod: 'avalanche' })}
                      aria-pressed={user?.settings.payoffMethod === 'avalanche'}
                      aria-label="Select Avalanche Method"
                      className={cn(
                        "p-6 rounded-2xl border-2 text-left transition-all focus-visible:ring-2 focus-visible:ring-black dark:focus-visible:ring-white focus-visible:outline-none",
                        user?.settings.payoffMethod === 'avalanche'
                          ? "border-black dark:border-white bg-gray-50 dark:bg-gray-900"
                          : "border-gray-100 dark:border-gray-800 hover:border-gray-200 dark:hover:border-gray-700"
                      )}
                    >
                      <h3 className="font-bold text-lg mb-2">Avalanche Method</h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Pay off highest interest rates first to save the most money.
                      </p>
                    </button>
                </div>
              </div>

              <div className="flex flex-col gap-4 pt-4">
                <button
                  onClick={() => setStep(2)}
                  className="w-full bg-black dark:bg-white text-white dark:text-black py-4 rounded-2xl font-bold text-lg hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
                >
                  Next: Extra Payment <ArrowRight className="w-5 h-5" />
                </button>
                <button
                  onClick={handleComplete}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-sm font-medium"
                >
                  Skip Onboarding
                </button>
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-8"
            >
              <div className="space-y-4 text-center">
                <div className="inline-flex p-3 bg-green-50 dark:bg-green-900/20 rounded-2xl text-green-500 mb-4">
                  <Plus className="w-8 h-8" />
                </div>
                <h2 className="text-3xl font-bold tracking-tight">Boost Your Payoff</h2>
                <p className="text-gray-500 dark:text-gray-400 text-lg">
                  How much extra can you realistically put towards your debt each month? Even $50 makes a massive difference in interest saved.
                </p>
              </div>

              <div className="space-y-4">
                <label className="text-sm font-mono text-gray-500 uppercase tracking-widest">Extra Monthly Payment</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold">$</span>
                  <input 
                    type="number"
                    min="0"
                    step="10"
                    value={extraPayment}
                    onChange={e => setExtraPayment(e.target.value)}
                    className="w-full bg-gray-50 dark:bg-gray-900 border-2 border-gray-100 dark:border-gray-800 p-6 pl-8 rounded-2xl text-2xl font-bold focus:outline-none focus:border-black dark:focus:border-white transition-all"
                    placeholder="0.00"
                  />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  {[50, 100, 250].map(amount => (
                    <button
                      key={amount}
                      onClick={() => setExtraPayment(amount.toString())}
                      className="py-3 px-4 rounded-xl border border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-900 font-medium transition-colors"
                    >
                      +${amount}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-4 pt-4">
                <button
                  onClick={() => {
                    updateSettings({ extraPayment: parseFloat(extraPayment) || 0 });
                    setStep(3);
                  }}
                  className="w-full bg-black dark:bg-white text-white dark:text-black py-4 rounded-2xl font-bold text-lg hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
                >
                  Next: Add Creditors <ArrowRight className="w-5 h-5" />
                </button>
                <div className="flex justify-between items-center">
                  <button
                    onClick={() => setStep(1)}
                    className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-sm font-medium"
                  >
                    Back to Strategy
                  </button>
                  <button
                    onClick={handleComplete}
                    className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-sm font-medium"
                  >
                    Skip Onboarding
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-8"
            >
              <div className="space-y-4">
                <h2 className="text-3xl font-bold tracking-tight">Add Your First Creditors</h2>
                <p className="text-gray-500 dark:text-gray-400">
                  Enter a few debts to see your payoff plan in action. You can always add more later.
                </p>
              </div>

              {formError && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900/30 p-4 rounded-xl text-red-500 text-sm">
                  {formError}
                </div>
              )}

              <form onSubmit={handleAddDebt} className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-gray-50 dark:bg-gray-900 p-6 rounded-2xl">
                <div className="space-y-2">
                  <label className="text-xs font-mono text-gray-500 uppercase tracking-widest">Creditor Name</label>
                  <input 
                    required
                    value={newDebt.creditorName}
                    onChange={e => setNewDebt({ ...newDebt, creditorName: e.target.value })}
                    className="w-full bg-white dark:bg-black border border-gray-200 dark:border-gray-800 p-3 rounded-xl focus:outline-none focus:border-black dark:focus:border-white"
                    placeholder="e.g. Chase Card"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-mono text-gray-500 uppercase tracking-widest">Category</label>
                  <select 
                    required
                    value={newDebt.category}
                    onChange={e => setNewDebt({ ...newDebt, category: e.target.value as DebtCategory })}
                    className="w-full bg-white dark:bg-black border border-gray-200 dark:border-gray-800 p-3 rounded-xl focus:outline-none focus:border-black dark:focus:border-white"
                  >
                    <option value="credit_card">Credit Card</option>
                    <option value="student_loan">Student Loan</option>
                    <option value="mortgage">Mortgage</option>
                    <option value="auto_loan">Auto Loan</option>
                    <option value="personal_loan">Personal Loan</option>
                    <option value="medical">Medical</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-mono text-gray-500 uppercase tracking-widest">Current Balance</label>
                  <input 
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={newDebt.currentBalance}
                    onChange={e => setNewDebt({ ...newDebt, currentBalance: e.target.value })}
                    className="w-full bg-white dark:bg-black border border-gray-200 dark:border-gray-800 p-3 rounded-xl focus:outline-none focus:border-black dark:focus:border-white"
                    placeholder="0.00"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-mono text-gray-500 uppercase tracking-widest">APR (%)</label>
                  <input 
                    required
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={newDebt.apr}
                    onChange={e => setNewDebt({ ...newDebt, apr: e.target.value })}
                    className="w-full bg-white dark:bg-black border border-gray-200 dark:border-gray-800 p-3 rounded-xl focus:outline-none focus:border-black dark:focus:border-white"
                    placeholder="19.99"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-mono text-gray-500 uppercase tracking-widest">Min Payment</label>
                  <input 
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={newDebt.minimumPayment}
                    onChange={e => setNewDebt({ ...newDebt, minimumPayment: e.target.value })}
                    className="w-full bg-white dark:bg-black border border-gray-200 dark:border-gray-800 p-3 rounded-xl focus:outline-none focus:border-black dark:focus:border-white"
                    placeholder="0.00"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-mono text-gray-500 uppercase tracking-widest">Starting Balance</label>
                  <input 
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={newDebt.startingBalance}
                    onChange={e => setNewDebt({ ...newDebt, startingBalance: e.target.value })}
                    className="w-full bg-white dark:bg-black border border-gray-200 dark:border-gray-800 p-3 rounded-xl focus:outline-none focus:border-black dark:focus:border-white"
                    placeholder="0.00"
                  />
                </div>
                <div className="md:col-span-2">
                  <button 
                    type="submit"
                    className="w-full bg-black dark:bg-white text-white dark:text-black p-4 rounded-xl font-bold hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
                  >
                    <Plus className="w-5 h-5" /> Add Creditor
                  </button>
                </div>
              </form>

              {debts.length > 0 && (
                <div className="space-y-3">
                  <label className="text-sm font-mono text-gray-500 uppercase tracking-widest">Added Creditors ({debts.length})</label>
                  <div className="grid gap-2">
                    {debts.map(debt => (
                      <div key={debt.id} className="flex justify-between items-center p-4 bg-white dark:bg-black border border-gray-100 dark:border-gray-800 rounded-xl">
                        <div>
                          <p className="font-bold">{debt.creditorName}</p>
                          <p className="text-xs text-gray-400 uppercase font-mono">{debt.category.replace('_', ' ')}</p>
                        </div>
                        <p className="font-mono font-bold">{formatCurrency(debt.currentBalance)}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-4 pt-4">
                <button
                  onClick={() => setStep(4)}
                  className="w-full bg-black dark:bg-white text-white dark:text-black py-4 rounded-2xl font-bold text-lg hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
                >
                  Final Step <ArrowRight className="w-5 h-5" />
                </button>
                <div className="flex justify-between items-center">
                  <button
                    onClick={() => setStep(2)}
                    className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-sm font-medium"
                  >
                    Back to Extra Payment
                  </button>
                  <button
                    onClick={handleComplete}
                    className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-sm font-medium"
                  >
                    Skip Onboarding
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {step === 4 && (
            <motion.div
              key="step4"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              className="space-y-8 text-center"
            >
              <div className="inline-flex p-4 bg-green-50 dark:bg-green-900/20 rounded-full text-green-500 mb-4">
                <CheckCircle2 className="w-12 h-12" />
              </div>
              <div className="space-y-4">
                <h2 className="text-4xl font-bold tracking-tight">You're All Set!</h2>
                <p className="text-gray-500 dark:text-gray-400 text-lg">
                  Your personalized debt payoff plan is ready. Here's how to manage your account moving forward:
                </p>
              </div>

              <div className="grid gap-4 text-left">
                <div className="p-6 bg-gray-50 dark:bg-gray-900 rounded-2xl flex gap-4">
                  <div className="p-2 bg-white dark:bg-black rounded-lg h-fit">
                    <Settings className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold mb-1">Strategy & Settings</h4>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      Change your payoff method or extra monthly payment in <strong>Menu &gt; Settings</strong>.
                    </p>
                  </div>
                </div>
                <div className="p-6 bg-gray-50 dark:bg-gray-900 rounded-2xl flex gap-4">
                  <div className="p-2 bg-white dark:bg-black rounded-lg h-fit">
                    <CreditCard className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold mb-1">Manage Creditors</h4>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      Add, edit, or remove debts at any time in <strong>Menu &gt; Creditors</strong>.
                    </p>
                  </div>
                </div>
                <div className="p-6 bg-gray-50 dark:bg-gray-900 rounded-2xl flex gap-4">
                  <div className="p-2 bg-white dark:bg-black rounded-lg h-fit">
                    <Info className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold mb-1">Daily Habits</h4>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      Stay consistent by logging your daily financial habits on the <strong>Financial Habits</strong> tab.
                    </p>
                  </div>
                </div>
              </div>

              <button
                onClick={handleComplete}
                className="w-full bg-black dark:bg-white text-white dark:text-black py-4 rounded-2xl font-bold text-lg hover:opacity-90 transition-opacity"
              >
                Go to Dashboard
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
