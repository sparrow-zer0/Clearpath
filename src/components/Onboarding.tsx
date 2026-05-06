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
  const totalSteps = 4;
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

    if (isNaN(startingBalance) || isNaN(currentBalance) || isNaN(apr) || isNaN(minimumPayment)) {
      setFormError('Please enter valid numeric values.');
      return;
    }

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
    <div className="fixed inset-0 z-[60] bg-background flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-xl mx-auto space-y-12">
        {/* Progress Bar */}
        <div className="space-y-4">
          <div className="flex justify-between items-center text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
            <span>Step {step} of 4</span>
            <span className="nums">{Math.round((step / totalSteps) * 100)}% Complete</span>
          </div>
          <div className="h-1 bg-secondary rounded-full overflow-hidden">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${(step / totalSteps) * 100}%` }}
              className="h-full bg-primary transition-all duration-700 ease-in-out"
            />
          </div>
        </div>

        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, scale: 0.98, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 1.02, y: -10 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="bg-card border border-border p-10 rounded-[3rem] shadow-card space-y-10"
            >
              <div className="space-y-4 text-center">
                <div className="inline-flex p-4 bg-primary/10 rounded-2xl text-primary mb-2">
                  <Trophy className="w-8 h-8" />
                </div>
                <h1 className="text-4xl font-serif font-medium tracking-tight text-foreground">Welcome to the Lab</h1>
                <p className="text-muted-foreground leading-relaxed max-w-md mx-auto">
                  Let's engineer your strategy for financial freedom. Your data stays private and secure.
                </p>
              </div>

              <div className="space-y-6">
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest text-center block">Pick Your Initial Methodology</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <button
                      onClick={() => updateSettings({ payoffMethod: 'snowball' })}
                      className={cn(
                        "p-8 rounded-3xl border-2 text-left transition-all ring-offset-background focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                        user?.settings.payoffMethod === 'snowball'
                          ? "border-primary bg-primary/5 shadow-inner"
                          : "border-border hover:border-primary/20 bg-secondary/30"
                      )}
                    >
                      <h3 className="font-serif font-medium text-xl mb-2 text-foreground">Snowball</h3>
                      <p className="text-xs text-muted-foreground leading-relaxed italic">
                        Smallest balance first. Built for dopamine hits and momentum.
                      </p>
                    </button>
                    <button
                      onClick={() => updateSettings({ payoffMethod: 'avalanche' })}
                      className={cn(
                        "p-8 rounded-3xl border-2 text-left transition-all ring-offset-background focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                        user?.settings.payoffMethod === 'avalanche'
                          ? "border-primary bg-primary/5 shadow-inner"
                          : "border-border hover:border-primary/20 bg-secondary/30"
                      )}
                    >
                      <h3 className="font-serif font-medium text-xl mb-2 text-foreground">Avalanche</h3>
                      <p className="text-xs text-muted-foreground leading-relaxed italic">
                        Highest APR first. The mathematically pure path to freedom.
                      </p>
                    </button>
                </div>
              </div>

              <div className="flex flex-col gap-6 pt-4">
                <button
                  onClick={() => setStep(2)}
                  className="w-full bg-primary text-primary-foreground py-5 rounded-[2rem] font-bold text-lg hover:opacity-90 transition-all shadow-float flex items-center justify-center gap-3 group"
                >
                  Step Into Strategy <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </button>
                <button
                  onClick={handleComplete}
                  className="text-muted-foreground hover:text-foreground text-xs font-bold uppercase tracking-widest transition-colors"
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
              className="bg-card border border-border p-10 rounded-[3rem] shadow-card space-y-10"
            >
              <div className="space-y-4 text-center">
                <div className="inline-flex p-4 bg-primary/10 rounded-2xl text-primary mb-2">
                  <Plus className="w-8 h-8" />
                </div>
                <h2 className="text-4xl font-serif font-medium tracking-tight text-foreground">Define Your Power</h2>
                <p className="text-muted-foreground leading-relaxed">
                  How much extra force can you realistically apply to your debt payoff each month?
                </p>
              </div>

              <div className="space-y-6">
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest block text-center">Extra Monthly Acceleration</label>
                <div className="relative group">
                  <span className="absolute left-6 top-1/2 -translate-y-1/2 text-primary font-bold text-2xl">$</span>
                  <input 
                    type="number"
                    min="0"
                    step="10"
                    autoFocus
                    value={extraPayment}
                    onChange={e => setExtraPayment(e.target.value)}
                    className="w-full bg-secondary/30 border-2 border-border p-8 pl-12 rounded-[2rem] text-4xl font-display font-medium nums focus:outline-none focus:border-primary transition-all text-foreground"
                    placeholder="0.00"
                  />
                </div>
                <div className="grid grid-cols-3 gap-4">
                  {[50, 100, 250].map(amount => (
                    <button
                      key={amount}
                      onClick={() => setExtraPayment(amount.toString())}
                      className="py-4 px-6 rounded-2xl border border-border bg-card hover:bg-secondary/50 font-bold nums transition-all shadow-sm"
                    >
                      +${amount}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-6 pt-4">
                <button
                  onClick={() => {
                    updateSettings({ extraPayment: parseFloat(extraPayment) || 0 });
                    setStep(3);
                  }}
                  className="w-full bg-primary text-primary-foreground py-5 rounded-[2rem] font-bold text-lg hover:opacity-90 transition-all shadow-float flex items-center justify-center gap-3 group"
                >
                  Configure Creditors <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </button>
                <div className="flex justify-between items-center px-4">
                  <button
                    onClick={() => setStep(1)}
                    className="text-muted-foreground hover:text-foreground text-xs font-bold uppercase tracking-widest transition-colors"
                  >
                    Back
                  </button>
                  <button
                    onClick={handleComplete}
                    className="text-muted-foreground hover:text-foreground text-xs font-bold uppercase tracking-widest transition-colors"
                  >
                    Skip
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
              className="bg-card border border-border p-10 rounded-[3rem] shadow-card space-y-8"
            >
              <div className="space-y-4 text-center">
                <h2 className="text-4xl font-serif font-medium tracking-tight text-foreground">Add Your Creditors</h2>
                <p className="text-muted-foreground leading-relaxed">
                  Enter your core debts to see the simulation in action.
                </p>
              </div>

              {formError && (
                <div className="bg-destructive/10 border border-destructive/20 p-4 rounded-2xl text-destructive text-xs font-bold text-center">
                  {formError}
                </div>
              )}

              <form onSubmit={handleAddDebt} className="grid grid-cols-1 sm:grid-cols-2 gap-6 bg-secondary/20 p-8 rounded-[2rem] border border-border/50">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Creditor</label>
                  <input 
                    required
                    value={newDebt.creditorName}
                    onChange={e => setNewDebt({ ...newDebt, creditorName: e.target.value })}
                    className="w-full bg-background border border-border p-4 rounded-xl focus:outline-none focus:border-primary text-sm font-medium"
                    placeholder="e.g. Chase"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Type</label>
                  <select 
                    required
                    value={newDebt.category}
                    onChange={e => setNewDebt({ ...newDebt, category: e.target.value as DebtCategory })}
                    className="w-full bg-background border border-border p-4 rounded-xl focus:outline-none focus:border-primary text-xs font-bold uppercase tracking-widest"
                  >
                    <option value="credit_card">Credit Card</option>
                    <option value="student_loan">Student Loan</option>
                    <option value="mortgage">Mortgage</option>
                    <option value="auto_loan">Auto Loan</option>
                    <option value="personal_loan">Personal</option>
                    <option value="medical">Medical</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Current Balance</label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground font-bold">$</span>
                    <input 
                      required
                      type="number"
                      step="0.01"
                      value={newDebt.currentBalance}
                      onChange={e => setNewDebt({ ...newDebt, currentBalance: e.target.value })}
                      className="w-full bg-background border border-border p-4 pl-10 rounded-xl focus:outline-none focus:border-primary text-sm font-bold nums"
                      placeholder="0"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">APR (%)</label>
                  <input 
                    required
                    type="number"
                    step="0.01"
                    value={newDebt.apr}
                    onChange={e => setNewDebt({ ...newDebt, apr: e.target.value })}
                    className="w-full bg-background border border-border p-4 rounded-xl focus:outline-none focus:border-primary text-sm font-bold nums"
                    placeholder="19.99"
                  />
                </div>
                <div className="sm:col-span-2">
                  <button 
                    type="submit"
                    className="w-full bg-foreground text-background py-4 rounded-2xl font-bold hover:bg-foreground/90 transition-all flex items-center justify-center gap-2 shadow-sm"
                  >
                    <Plus className="w-5 h-5" /> Add to Simulation
                  </button>
                </div>
              </form>

              {debts.length > 0 && (
                <div className="space-y-4 max-h-[160px] overflow-y-auto pr-2 custom-scrollbar">
                  <div className="grid gap-3">
                    {debts.map(debt => (
                      <div key={debt.id} className="flex justify-between items-center p-5 bg-background border border-border rounded-2xl animate-in fade-in slide-in-from-right-4">
                        <div className="space-y-1">
                          <p className="font-serif font-medium text-foreground">{debt.creditorName}</p>
                          <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-widest">{debt.category.replace('_', ' ')}</p>
                        </div>
                        <p className="font-display font-medium text-lg text-primary nums">{formatCurrency(debt.currentBalance)}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-6 pt-4">
                <button
                  onClick={() => setStep(4)}
                  className="w-full bg-primary text-primary-foreground py-5 rounded-[2rem] font-bold text-lg hover:opacity-90 transition-all shadow-float flex items-center justify-center gap-3 group"
                >
                  Finalize Review <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </button>
                <div className="flex justify-between items-center px-4">
                  <button
                    onClick={() => setStep(2)}
                    className="text-muted-foreground hover:text-foreground text-xs font-bold uppercase tracking-widest transition-colors"
                  >
                    Back
                  </button>
                  <button
                    onClick={handleComplete}
                    className="text-muted-foreground hover:text-foreground text-xs font-bold uppercase tracking-widest transition-colors"
                  >
                    Skip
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
              className="bg-card border border-border p-12 rounded-[3rem] shadow-card text-center space-y-10"
            >
              <div className="inline-flex p-6 bg-primary/10 rounded-full text-primary mb-2 shadow-inner">
                <CheckCircle2 className="w-16 h-16" />
              </div>
              <div className="space-y-4">
                <h2 className="text-4xl font-serif font-medium tracking-tight text-foreground">Welcome Aboard</h2>
                <p className="text-muted-foreground leading-relaxed max-w-sm mx-auto">
                  Your personalized strategy is primed. You're now entering the Debt Payoff Lab.
                </p>
              </div>

              <div className="grid gap-4 text-left">
                <OnboardingInfoCard 
                  icon={<Settings className="w-5 h-5" />} 
                  title="Strategy & Lab" 
                  desc="Tweak your methodology and variables anytime in the Decision Lab."
                />
                <OnboardingInfoCard 
                  icon={<CreditCard className="w-5 h-5" />} 
                  title="Manage Creditors" 
                  desc="Update balances or add new accounts in the Primary Menu."
                />
              </div>

              <button
                onClick={handleComplete}
                className="w-full bg-primary text-primary-foreground py-5 rounded-[2rem] font-bold text-lg hover:opacity-90 transition-all shadow-float"
              >
                Enter the Dashboard
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function OnboardingInfoCard({ icon, title, desc }: { icon: React.ReactNode, title: string, desc: string }) {
  return (
    <div className="p-6 bg-secondary/30 border border-border rounded-3xl flex gap-5 items-start">
      <div className="p-3 bg-card border border-border rounded-xl h-fit text-primary shadow-sm">
        {icon}
      </div>
      <div className="space-y-1">
        <h4 className="font-serif font-medium text-lg text-foreground">{title}</h4>
        <p className="text-sm text-muted-foreground leading-relaxed italic">{desc}</p>
      </div>
    </div>
  );
}
