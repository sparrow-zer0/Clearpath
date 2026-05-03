import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useDebt } from './DebtContext';
import { useAuth } from './AuthContext';
import { formatCurrency, cn } from '../lib/utils';
import { Debt } from '../types';
import { 
  CreditCard, 
  ChevronRight, 
  Zap, 
  Target, 
  Award, 
  Flame, 
  TrendingDown, 
  Clock, 
  Info,
  Calendar,
  DollarSign,
  ArrowRight
} from 'lucide-react';
import DailyPulse from './DailyPulse';

export default function DebtRoster({ onEditDebt }: { onEditDebt: (debt: Debt) => void }) {
  const { debts, stats } = useDebt();
  const { user } = useAuth();
  const [selectedDebtId, setSelectedDebtId] = useState<string | null>(null);

  const selectedDebt = debts.find(d => d.id === selectedDebtId);

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 md:py-12 flex flex-col lg:flex-row gap-8">
      {/* Main Content */}
      <div className="flex-1 space-y-8">
        <header className="space-y-2">
          <h2 className="text-3xl md:text-4xl font-display font-medium text-foreground tracking-tight">Debt Roster</h2>
          <p className="text-muted-foreground">Manage your creditors and track your path to absolute zero.</p>
        </header>

        {/* Debt Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
          {debts.map((debt, index) => {
            const progress = ((debt.startingBalance - debt.currentBalance) / debt.startingBalance) * 100;
            const payoffMonth = stats.debtPayoffMonths?.[debt.id] || 0;
            const payoffDate = new Date();
            payoffDate.setMonth(payoffDate.getMonth() + payoffMonth);

            return (
              <motion.div
                key={debt.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                onClick={() => setSelectedDebtId(debt.id)}
                className="group relative bg-card border border-border rounded-[2rem] p-6 hover:shadow-xl hover:shadow-primary/5 transition-all cursor-pointer overflow-hidden"
              >
                {/* Visual Accent */}
                <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                  <CreditCard className="w-24 h-24 rotate-12" />
                </div>

                <div className="relative z-10 space-y-6">
                  <div className="flex justify-between items-start">
                    <div className="space-y-1">
                      <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest italic">{(debt.category || 'other').replace('_', ' ')}</p>
                      <h3 className="text-xl font-display font-bold text-foreground truncate max-w-[150px]">
                        {debt.creditorName}
                      </h3>
                    </div>
                    <div className="bg-primary/10 text-primary px-3 py-1 rounded-full text-xs font-bold tabular-nums">
                      {debt.apr}% APR
                    </div>
                  </div>

                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Current Balance</p>
                    <p className="text-3xl font-display font-bold text-foreground tabular-nums">
                      {formatCurrency(debt.currentBalance, user?.settings.currency, user?.settings.locale)}
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div className="flex justify-between items-end">
                      <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Defeat Progress</p>
                      <span className="text-[10px] font-bold text-primary uppercase tracking-widest italic">{Math.round(progress)}%</span>
                    </div>
                    <div className="h-2 w-full bg-secondary rounded-full overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
                        className="h-full bg-primary rounded-full"
                      />
                    </div>
                  </div>

                  <div className="pt-4 flex justify-between items-center border-t border-border/50">
                    <div className="space-y-0.5">
                      <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-tighter">Est. Freedom</p>
                      <p className="text-xs font-bold text-foreground">
                        {payoffDate.toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}
                      </p>
                    </div>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        onEditDebt(debt);
                      }}
                      className="p-2 hover:bg-secondary rounded-xl transition-colors text-muted-foreground hover:text-foreground"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })}

          {/* Add New Placeholder */}
          <button 
            onClick={() => onEditDebt({} as Debt)}
            className="flex flex-col items-center justify-center gap-4 p-8 border-2 border-dashed border-border/60 rounded-[2rem] hover:border-primary/40 hover:bg-primary/5 transition-all group"
          >
            <div className="h-12 w-12 rounded-full bg-secondary flex items-center justify-center text-muted-foreground group-hover:scale-110 transition-transform">
              <CreditCard className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-muted-foreground uppercase tracking-widest">Add Creditor</p>
          </button>
        </div>
      </div>

      {/* Sidebar - Daily Pulse */}
      <aside className="w-full lg:w-80 space-y-8">
        <DailyPulse />
      </aside>

      {/* Drill-Down Slide-over / Modal */}
      <AnimatePresence>
        {selectedDebt && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedDebtId(null)}
              className="fixed inset-0 bg-background/80 backdrop-blur-sm z-[60]"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-card border-l border-border z-[70] shadow-2xl p-8 overflow-y-auto"
            >
              <div className="space-y-12">
                <header className="flex justify-between items-start">
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-primary uppercase tracking-[0.2em]">{(selectedDebt.category || 'other').replace('_', ' ')}</p>
                    <h3 className="text-4xl font-display font-medium text-foreground tracking-tight">{selectedDebt.creditorName}</h3>
                  </div>
                  <button 
                    onClick={() => setSelectedDebtId(null)}
                    className="p-2 hover:bg-secondary rounded-full transition-colors"
                  >
                    <ChevronRight className="w-6 h-6 rotate-180" />
                  </button>
                </header>

                <div className="grid grid-cols-2 gap-8">
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest italic">Current APR</p>
                    <p className="text-3xl font-display font-bold text-foreground tabular-nums">{selectedDebt.apr}%</p>
                  </div>
                  <div className="space-y-1 text-right">
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest italic">Min Payment</p>
                    <p className="text-3xl font-display font-bold text-foreground tabular-nums">
                      {formatCurrency(selectedDebt.minimumPayment, user?.settings.currency, user?.settings.locale)}
                    </p>
                  </div>
                </div>

                <div className="p-8 bg-primary/5 border border-primary/20 rounded-[2.5rem] space-y-8">
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-primary uppercase tracking-widest">Interest Paid to Date</p>
                    <p className="text-4xl font-display font-bold text-foreground tabular-nums">
                      {formatCurrency(selectedDebt.totalInterestPaid || 0, user?.settings.currency, user?.settings.locale)}
                    </p>
                    <div className="flex items-center gap-2 text-[10px] text-muted-foreground font-medium pt-2">
                        <Info className="w-3 h-3" />
                        Cumulative cost of capital for this account
                    </div>
                  </div>

                  <div className="h-px w-full bg-primary/10" />

                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Projected Payoff</p>
                        <Zap className="w-4 h-4 text-primary" />
                    </div>
                    <div className="flex items-baseline gap-2">
                        <p className="text-3xl font-display font-bold text-foreground">
                            {(() => {
                                const payoffMonth = stats.debtPayoffMonths?.[selectedDebt.id] || 0;
                                const payoffDate = new Date();
                                payoffDate.setMonth(payoffDate.getMonth() + payoffMonth);
                                return payoffDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
                            })()}
                        </p>
                    </div>
                  </div>
                </div>

                {/* Tactical Breakdowns */}
                <div className="space-y-6">
                  <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-widest italic border-b border-border pb-4">Strategy Outlook</h4>
                  <div className="space-y-4">
                    <div className="flex items-start gap-4">
                        <div className="h-10 w-10 rounded-xl bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center text-orange-600 shrink-0">
                            <Clock className="w-5 h-5" />
                        </div>
                        <div>
                            <p className="text-sm font-bold text-foreground">Time to freedom</p>
                            <p className="text-xs text-muted-foreground">Approximately {stats.debtPayoffMonths?.[selectedDebt.id]} months left in current portfolio trajectory.</p>
                        </div>
                    </div>
                    <div className="flex items-start gap-4">
                        <div className="h-10 w-10 rounded-xl bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center text-purple-600 shrink-0">
                            <Target className="w-5 h-5" />
                        </div>
                        <div>
                            <p className="text-sm font-bold text-foreground">Principal Reduction</p>
                            <p className="text-xs text-muted-foreground">You've successfully eliminated {formatCurrency(selectedDebt.startingBalance - selectedDebt.currentBalance, user?.settings.currency, user?.settings.locale)} of original debt.</p>
                        </div>
                    </div>
                  </div>
                </div>

                <div className="pt-8">
                    <button 
                        onClick={() => {
                            onEditDebt(selectedDebt);
                            setSelectedDebtId(null);
                        }}
                        className="w-full py-5 bg-foreground text-background font-bold rounded-2xl flex items-center justify-center gap-3 hover:opacity-90 transition-all"
                    >
                        <Award className="w-5 h-5" />
                        Edit Creditor Details
                    </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
