import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Settings, CheckCircle2, TrendingDown, Calendar, Award, DollarSign, Clock, ChevronRight, Pencil, HelpCircle, Flame, Trophy, PartyPopper, Sparkles, Star } from 'lucide-react';
import { useAuth } from './AuthContext';
import { useDebt } from './DebtContext';
import { formatCurrency, formatPercent, formatDate, cn, sortMilestones } from '../lib/utils';
import { FINANCIAL_AFFIRMATIONS } from '../constants';
import { db, collection, query, orderBy, onSnapshot } from '../firebase';
import DebtChart from './DebtChart';
import DebtDistributionChart from './DebtDistributionChart';
import AchievementsSection from './AchievementsSection';

export default function Dashboard({ onOpenMenu, onEditDebt }: { onOpenMenu: () => void, onEditDebt: (debt: any) => void }) {
  const { user, updateHabits } = useAuth();
  const { debts, milestones, stats, updateMilestone } = useDebt();
  const [affirmation, setAffirmation] = useState('');
  const [streaks, setStreaks] = useState({ current: 0, longest: 0 });
  const [celebratingMilestoneId, setCelebratingMilestoneId] = useState<string | null>(null);

  const handleCompleteMilestone = async (id: string) => {
    setCelebratingMilestoneId(id);
    // Wait for animation before actually updating (or update after)
    setTimeout(async () => {
      await updateMilestone(id, { completed: true, completedAt: new Date().toISOString() });
      setCelebratingMilestoneId(null);
    }, 1500);
  };

  useEffect(() => {
    if (!user) return;

    const historyRef = collection(db, 'users', user.uid, 'habitHistory');
    const q = query(historyRef, orderBy('date', 'desc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const logs = snapshot.docs.map(doc => doc.data());
      
      const logMap = new Map(logs.map(l => [l.date, l]));
      const sortedDates = logs.map(l => l.date).sort();

      // Current Streak Calculation
      let current = 0;
      const today = new Date();
      const todayStr = today.toISOString().split('T')[0];
      
      const isAnyDone = (log: any) => log && (log.didntSpend || log.reviewedBudget || log.trackedExpenses);

      let checkDate = new Date();
      let todayLog = logMap.get(todayStr);
      
      if (isAnyDone(todayLog)) {
        current = 1;
        while (true) {
          checkDate.setDate(checkDate.getDate() - 1);
          const dStr = checkDate.toISOString().split('T')[0];
          if (isAnyDone(logMap.get(dStr))) {
            current++;
          } else {
            break;
          }
        }
      } else {
        // Check if yesterday was the end of a streak
        let yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = yesterday.toISOString().split('T')[0];
        if (isAnyDone(logMap.get(yesterdayStr))) {
          current = 1;
          checkDate = new Date(yesterday);
          while (true) {
            checkDate.setDate(checkDate.getDate() - 1);
            const dStr = checkDate.toISOString().split('T')[0];
            if (isAnyDone(logMap.get(dStr))) {
              current++;
            } else {
              break;
            }
          }
        }
      }

      // Longest Streak Calculation
      let longest = 0;
      let tempLongest = 0;
      if (sortedDates.length > 0) {
        let d = new Date(sortedDates[0]);
        const end = new Date(sortedDates[sortedDates.length - 1]);
        
        while (d <= end) {
          const dStr = d.toISOString().split('T')[0];
          if (isAnyDone(logMap.get(dStr))) {
            tempLongest++;
            if (tempLongest > longest) longest = tempLongest;
          } else {
            tempLongest = 0;
          }
          d.setDate(d.getDate() + 1);
        }
      }

      setStreaks({ current, longest });
    });

    return () => unsubscribe();
  }, [user]);

  const sortedDebts = useMemo(() => [...debts]
    .filter(d => d.currentBalance > 0)
    .sort((a, b) => {
      if (user?.settings.payoffMethod === 'avalanche') {
        return b.apr - a.apr;
      }
      return a.currentBalance - b.currentBalance;
    }), [debts, user?.settings.payoffMethod]);

  const completedDebts = useMemo(() => debts.filter(d => d.currentBalance <= 0), [debts]);
  const currentPayoffId = useMemo(() => sortedDebts.length > 0 ? sortedDebts[0].id : null, [sortedDebts]);
  const isDebtFree = useMemo(() => debts.length > 0 && debts.every(d => d.currentBalance <= 0), [debts]);

  useEffect(() => {
    const randomAffirmation = FINANCIAL_AFFIRMATIONS[Math.floor(Math.random() * FINANCIAL_AFFIRMATIONS.length)];
    setAffirmation(randomAffirmation);
  }, []);

  const welcomeMessage = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-16">
      {/* Global Information */}
      <section className="space-y-4">
        <div className="flex justify-between items-start">
          <div className="space-y-1">
            <p className="text-sm font-mono text-gray-500 dark:text-gray-400 uppercase tracking-widest">
              {formatDate(new Date(), user?.settings.locale)}
            </p>
            <h1 className="text-4xl font-sans font-medium tracking-tight text-black dark:text-white">
              {welcomeMessage()}, {user?.displayName?.split(' ')[0] || 'Friend'}
            </h1>
          </div>
        </div>
        <motion.p 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-lg text-gray-600 dark:text-gray-300 italic font-serif"
        >
          "{affirmation}"
        </motion.p>
      </section>

      {/* Aggregate Information */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-8">
          <div className="grid grid-cols-2 gap-4">
            <StatCard 
              label="Total Debt" 
              value={formatCurrency(stats.totalDebt, user?.settings.currency, user?.settings.locale)} 
              icon={<TrendingDown className="w-4 h-4" />}
              color="text-red-500"
            />
            <StatCard 
              label="Total Paid" 
              value={formatCurrency(stats.totalPaid, user?.settings.currency, user?.settings.locale)} 
              icon={<DollarSign className="w-4 h-4" />}
              color="text-green-500"
            />
            <StatCard 
              label="Months Left" 
              value={stats.estimatedMonthsLeft.toString()} 
              icon={<Clock className="w-4 h-4" />}
              color="text-blue-500"
            />
            <StatCard 
              label="Interest Saved" 
              value={formatCurrency(stats.totalInterestSaved, user?.settings.currency, user?.settings.locale)} 
              icon={<Award className="w-4 h-4" />}
              color="text-purple-500"
            />
          </div>

          <div className="space-y-4">
            <div className="flex justify-between items-end">
              <h3 className="text-sm font-mono text-gray-500 uppercase tracking-widest">Overall Progress</h3>
              <span className="text-2xl font-medium">{formatPercent(stats.totalProgress)}</span>
            </div>
            <div className="h-2 w-full bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${stats.totalProgress}%` }}
                className="h-full bg-black dark:bg-white"
              />
            </div>
          </div>

          {/* Habit Streaks Section */}
          <div className="grid grid-cols-2 gap-4">
            <div className="p-6 bg-orange-50 dark:bg-orange-900/10 border border-orange-100 dark:border-orange-900/20 rounded-2xl space-y-2 relative overflow-hidden group">
              <div className="absolute -right-2 -bottom-2 opacity-10 group-hover:scale-110 transition-transform duration-500">
                <Flame className="w-24 h-24 text-orange-500" />
              </div>
              <div className="flex items-center gap-2 text-[10px] font-mono text-orange-600 dark:text-orange-400 uppercase font-bold tracking-widest">
                <Flame className="w-3 h-3" />
                Daily Habit Streak
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-bold text-orange-600 dark:text-orange-400">{streaks.current}</span>
                <span className="text-sm font-medium text-orange-600/60 dark:text-orange-400/60">Days</span>
              </div>
              <p className="text-[10px] text-orange-600/70 dark:text-orange-400/70 leading-tight">
                {streaks.current === 0 ? "Log your habits today to start!" : "Consecutive days of financial discipline."}
              </p>
            </div>

            <div className="p-6 bg-purple-50 dark:bg-purple-900/10 border border-purple-100 dark:border-purple-900/20 rounded-2xl space-y-2 relative overflow-hidden group">
              <div className="absolute -right-2 -bottom-2 opacity-10 group-hover:scale-110 transition-transform duration-500">
                <Trophy className="w-24 h-24 text-purple-500" />
              </div>
              <div className="flex items-center gap-2 text-[10px] font-mono text-purple-600 dark:text-purple-400 uppercase font-bold tracking-widest">
                <Trophy className="w-3 h-3" />
                Best Habit Streak
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-bold text-purple-600 dark:text-purple-400">{streaks.longest}</span>
                <span className="text-sm font-medium text-purple-600/60 dark:text-purple-400/60">Days</span>
              </div>
              <p className="text-[10px] text-purple-600/70 dark:text-purple-400/70 leading-tight">
                Your record for consistent daily check-ins.
              </p>
            </div>
          </div>

          {/* Debt Payoff Queue Section */}
          {!isDebtFree && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-mono text-gray-500 uppercase tracking-widest">Debt Payoff Queue</h3>
                  <div className="group relative">
                    <HelpCircle className="w-3.5 h-3.5 text-gray-400 cursor-help" />
                    <div className="absolute bottom-full left-0 mb-2 w-56 p-2.5 bg-gray-900 dark:bg-white text-white dark:text-black text-[10px] rounded-xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none shadow-2xl z-20 border border-gray-800 dark:border-gray-200">
                      <p className="leading-relaxed">
                        Your payoff order is currently determined by {user?.settings.payoffMethod === 'avalanche' ? 'interest rate (highest first)' : 'balance (smallest first)'}. 
                        <span className="block mt-1 text-blue-400 dark:text-blue-600 font-medium">Tip: You can switch strategies in Settings or manually reorder in the Creditors list.</span>
                      </p>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 px-2 py-0.5 bg-blue-50 dark:bg-blue-900/20 rounded-full border border-blue-100 dark:border-blue-800">
                  <TrendingDown className="w-3 h-3 text-blue-500" />
                  <span className="text-[10px] font-mono text-blue-600 dark:text-blue-400 uppercase font-bold tracking-tighter">Active Strategy</span>
                </div>
              </div>
              
              <div className="space-y-3">
                {sortedDebts.length > 0 ? (
                  <>
                    {/* Current Target */}
                    <div className="p-4 bg-white dark:bg-gray-900 border border-blue-200 dark:border-blue-800 rounded-2xl relative overflow-hidden group">
                      <div className="absolute top-0 left-0 w-1 h-full bg-blue-500" />
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <p className="text-[10px] font-mono text-blue-500 uppercase tracking-widest font-bold">Current Target</p>
                          <h4 className="text-lg font-medium text-black dark:text-white">{sortedDebts[0].creditorName}</h4>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-mono text-gray-400 uppercase">Paid Off</p>
                          <p className="text-lg font-bold text-green-500">
                            {formatPercent(((sortedDebts[0].startingBalance - sortedDebts[0].currentBalance) / sortedDebts[0].startingBalance) * 100)}
                          </p>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="h-1.5 w-full bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${((sortedDebts[0].startingBalance - sortedDebts[0].currentBalance) / sortedDebts[0].startingBalance) * 100}%` }}
                            className="h-full bg-blue-500"
                          />
                        </div>
                        <div className="flex justify-between text-[10px] font-mono text-gray-400 uppercase">
                          <span>{formatCurrency(sortedDebts[0].startingBalance - sortedDebts[0].currentBalance)} paid</span>
                          <span>{formatCurrency(sortedDebts[0].currentBalance)} left</span>
                        </div>
                      </div>
                    </div>

                    {/* Next in Queue */}
                    {sortedDebts.length > 1 && (
                      <div className="flex items-center gap-3 px-4 py-3 bg-gray-50/50 dark:bg-gray-900/50 border border-gray-100 dark:border-gray-800 rounded-xl">
                        <div className="p-2 bg-gray-100 dark:bg-gray-800 rounded-lg">
                          <ChevronRight className="w-4 h-4 text-gray-400" />
                        </div>
                        <div className="flex-1">
                          <p className="text-[10px] font-mono text-gray-400 uppercase tracking-widest">Next in Queue</p>
                          <p className="text-sm font-medium text-black dark:text-white">{sortedDebts[1].creditorName}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-mono text-gray-500">{formatCurrency(sortedDebts[1].currentBalance)}</p>
                        </div>
                      </div>
                    )}

                    {sortedDebts.length > 2 && (
                      <p className="text-[10px] font-mono text-gray-400 uppercase tracking-widest text-center">
                        + {sortedDebts.length - 2} more debts in queue
                      </p>
                    )}
                  </>
                ) : (
                  <div className="p-8 border-2 border-dashed border-gray-100 dark:border-gray-800 rounded-2xl text-center">
                    <p className="text-xs text-gray-400 italic">Add creditors to see your snowball queue</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="bg-gray-50 dark:bg-gray-900 p-8 rounded-2xl space-y-6 relative overflow-hidden">
          <AnimatePresence>
            {celebratingMilestoneId === stats.nextMilestone?.id && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-20 bg-white/40 dark:bg-black/40 backdrop-blur-[2px] flex flex-col items-center justify-center space-y-4"
              >
                <motion.div
                  initial={{ scale: 0, rotate: -45 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: "spring", damping: 12, stiffness: 200 }}
                  className="p-4 bg-green-500 rounded-full shadow-lg shadow-green-500/50"
                >
                  <CheckCircle2 className="w-12 h-12 text-white" />
                </motion.div>
                <motion.p 
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  className="text-lg font-bold text-green-600 dark:text-green-400 font-mono uppercase tracking-widest"
                >
                  Goal Achieved!
                </motion.p>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex justify-between items-center">
            <h3 className="text-sm font-mono text-gray-500 uppercase tracking-widest">Next Milestone</h3>
            {milestones.length > 0 && (
              <div className="text-[10px] font-mono text-gray-400 uppercase">
                {milestones.filter(m => m.completed).length}/{milestones.length} Complete
              </div>
            )}
          </div>

          {milestones.length > 0 && (
            <div className="h-1.5 w-full bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${(milestones.filter(m => m.completed).length / milestones.length) * 100}%` }}
                className="h-full bg-purple-500"
              />
            </div>
          )}

          {stats.nextMilestone ? (
            <div className={cn(
              "space-y-6 transition-all duration-500",
              celebratingMilestoneId === stats.nextMilestone.id ? "scale-95 opacity-50 grayscale" : ""
            )}>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-2xl font-medium text-black dark:text-white">{stats.nextMilestone.title}</p>
                  <div className="flex items-center gap-2">
                    {stats.nextMilestone.isRecurring && (
                      <span className="text-[10px] bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 px-2 py-0.5 rounded-full font-mono uppercase tracking-widest">
                        Recurring {stats.nextMilestone.frequency}
                      </span>
                    )}
                    <button 
                      onClick={() => stats.nextMilestone && handleCompleteMilestone(stats.nextMilestone.id)}
                      className="p-2 text-gray-300 hover:text-green-500 transition-colors"
                      title="Mark as Complete"
                    >
                      <CheckCircle2 className="w-6 h-6" />
                    </button>
                  </div>
                </div>
                
                {stats.nextMilestone.targetValue !== undefined && stats.nextMilestone.currentValue !== undefined && (
                  <div className="pt-2 space-y-2">
                    <div className="flex justify-between items-end">
                      <p className="text-[10px] font-mono text-gray-400 uppercase tracking-widest">Progress</p>
                      <p className="text-xl font-bold text-blue-500">
                        {Math.round((stats.nextMilestone.currentValue / stats.nextMilestone.targetValue) * 100)}%
                      </p>
                    </div>
                    <div className="h-2 w-full bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(100, (stats.nextMilestone.currentValue / stats.nextMilestone.targetValue) * 100)}%` }}
                        className={cn(
                          "h-full transition-all duration-1000",
                          stats.nextMilestone.type === 'savings' ? "bg-emerald-500" : "bg-blue-500"
                        )}
                      />
                    </div>
                    <div className="flex justify-between items-center text-[10px] font-mono text-gray-500">
                      <span>{formatCurrency(stats.nextMilestone.currentValue, user?.settings.currency, user?.settings.locale)} / {formatCurrency(stats.nextMilestone.targetValue, user?.settings.currency, user?.settings.locale)}</span>
                      <button 
                        onClick={() => {
                          const amount = prompt(`Enter ${stats.nextMilestone?.type === 'savings' ? 'amount added to savings' : 'progress toward this goal'}:`, stats.nextMilestone?.type === 'savings' ? "0" : stats.nextMilestone?.currentValue?.toString());
                          if (amount !== null && stats.nextMilestone) {
                            const numericAmount = parseFloat(amount) || 0;
                            const nextValue = stats.nextMilestone.type === 'savings' 
                              ? (stats.nextMilestone.currentValue || 0) + numericAmount
                              : numericAmount;
                            updateMilestone(stats.nextMilestone.id, { currentValue: nextValue });
                          }
                        }}
                        className="text-blue-500 hover:text-blue-600 font-bold uppercase tracking-tighter"
                      >
                        {stats.nextMilestone.type === 'savings' ? 'Log Contribution' : 'Log Progress'}
                      </button>
                    </div>
                  </div>
                )}

                <p className="text-gray-600 dark:text-gray-400 mt-2">{stats.nextMilestone.description}</p>
                
                {stats.nextMilestone.notes && (
                  <div className="mt-4 p-4 bg-white dark:bg-black rounded-xl border border-gray-100 dark:border-gray-800">
                    <p className="text-[10px] font-mono text-gray-400 uppercase mb-2 tracking-widest">Goal Notes</p>
                    <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">{stats.nextMilestone.notes}</p>
                  </div>
                )}
                
                {(() => {
                  const projectedGoal = stats.savingsGoalsStats?.find(s => s.id === stats.nextMilestone?.id);
                  const displayDate = projectedGoal?.estimatedTargetDate || stats.nextMilestone.targetDate;
                  
                  if (!displayDate) return null;

                  return (
                    <div className="flex items-center gap-2 text-sm text-gray-500 mt-4">
                      <Calendar className="w-4 h-4" />
                      <span>
                        {projectedGoal?.estimatedTargetDate ? 'Estimated: ' : 'Target: '}
                        {formatDate(displayDate, user?.settings.locale)}
                      </span>
                    </div>
                  );
                })()}
              </div>

              {(() => {
                const sorted = sortMilestones(milestones);
                const futureMilestones = sorted.filter(m => !m.completed && m.id !== stats.nextMilestone?.id);
                if (futureMilestones.length === 0) return null;

                const displayedMilestones = futureMilestones.slice(0, 3);

                return (
                  <div className="pt-6 border-t border-gray-100 dark:border-gray-800 space-y-3">
                    <p className="text-[10px] font-mono text-gray-400 uppercase tracking-widest">Future Milestones</p>
                    <div className="space-y-2">
                      {displayedMilestones.map(m => (
                        <div key={m.id} className="flex items-center justify-between gap-2 text-sm text-gray-500">
                          <div className="flex items-center gap-2">
                            <div className="w-1.5 h-1.5 rounded-full bg-gray-300 dark:bg-gray-700" />
                            <span className="line-clamp-1">{m.title}</span>
                          </div>
                          {m.targetDate && (
                            <span className="text-[10px] font-mono whitespace-nowrap">
                              {new Date(m.targetDate).toLocaleDateString(undefined, { month: 'short', year: '2-digit' })}
                            </span>
                          )}
                        </div>
                      ))}
                      {futureMilestones.length > 3 && (
                        <div className="flex items-center gap-2 text-[10px] text-gray-400 italic">
                          <div className="w-1.5 h-1.5" />
                          <span>+ {futureMilestones.length - 3} more upcoming</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
          ) : (
            <p className="text-gray-500 italic">No upcoming milestones. Add one in the menu!</p>
          )}
        </div>
      </section>

      {/* Charts Section */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <DebtChart />
        <DebtDistributionChart />
      </section>

      {/* Achievements Section */}
      <section>
        <AchievementsSection />
      </section>

      {/* Individual Information */}
      <section className="space-y-8">
        <h3 className="text-sm font-mono text-gray-500 uppercase tracking-widest">Your Debts</h3>
        <div className="space-y-4">
          {isDebtFree ? (
            <DebtFreeCelebration totalPaid={stats.totalPaid} creditorCount={debts.length} />
          ) : debts.length > 0 ? (
            debts.map((debt, index) => (
              <DebtRow 
                key={debt.id} 
                debt={debt} 
                index={index} 
                isCurrentTarget={debt.id === currentPayoffId}
                onEdit={() => onEditDebt(debt)}
              />
            ))
          ) : (
            <div className="text-center py-12 border-2 border-dashed border-gray-200 dark:border-gray-800 rounded-2xl">
              <p className="text-gray-500">No debts tracked yet. Start your journey!</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function StatCard({ label, value, icon, color }: { label: string, value: string, icon: React.ReactNode, color: string }) {
  return (
    <div className="p-4 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl space-y-1">
      <div className={cn("flex items-center gap-2 text-xs font-mono uppercase tracking-tighter", color)}>
        {icon}
        {label}
      </div>
      <p className="text-xl font-medium text-black dark:text-white">{value}</p>
    </div>
  );
}

function DebtRow({ debt, index, isCurrentTarget, onEdit }: { debt: any, index: number, isCurrentTarget?: boolean, onEdit: () => void }) {
  const { user } = useAuth();
  const { logPayment } = useDebt();
  const [isLoggingPayment, setIsLoggingPayment] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState(debt.minimumPayment.toString());
  const [isSuccess, setIsSuccess] = useState(false);

  const progress = (debt.startingBalance - debt.currentBalance) / debt.startingBalance * 100;
  
  const handleLogPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(paymentAmount);
    if (isNaN(amount) || amount <= 0) return;

    await logPayment(debt.id, amount);
    setIsSuccess(true);
    setTimeout(() => {
      setIsSuccess(false);
      setIsLoggingPayment(false);
    }, 2000);
  };
  
  // Colors for debt info as requested
  const colors = ['text-blue-500', 'text-purple-500', 'text-pink-500', 'text-orange-500', 'text-green-500'];
  const colorClass = colors[index % colors.length];

  return (
    <motion.div 
      initial={{ opacity: 0, x: -20 }}
      animate={{ 
        opacity: 1, 
        x: 0,
        borderColor: isCurrentTarget ? ['rgba(59, 130, 246, 0.2)', 'rgba(59, 130, 246, 0.8)', 'rgba(59, 130, 246, 0.2)'] : undefined,
      }}
      transition={{ 
        delay: index * 0.1,
        borderColor: isCurrentTarget ? { duration: 2, repeat: Infinity, ease: "easeInOut" } : undefined
      }}
      className={cn(
        "group p-4 bg-white dark:bg-gray-900 border rounded-xl transition-all relative overflow-hidden",
        isCurrentTarget 
          ? "border-blue-500/50 shadow-lg shadow-blue-500/5 ring-1 ring-blue-500/20" 
          : "border-gray-100 dark:border-gray-800 hover:border-black dark:hover:border-white"
      )}
    >
      {isCurrentTarget && (
        <div className="absolute top-0 right-0 bg-blue-500 text-white text-[10px] font-mono px-2 py-0.5 rounded-bl-lg uppercase tracking-widest flex items-center gap-1 z-10">
          <TrendingDown className="w-2.5 h-2.5" />
          Target
        </div>
      )}

      <div className="flex justify-between items-start mb-3">
        <div className="space-y-0.5">
          <h4 className="text-base font-medium text-black dark:text-white leading-tight">{debt.creditorName}</h4>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono text-gray-500 uppercase tracking-tight">
            <span>{debt.apr}% APR</span>
            <span className="opacity-30">•</span>
            <span>{formatCurrency(debt.minimumPayment, user?.settings.currency, user?.settings.locale)} Min</span>
            {debt.creditLimit && (
              <>
                <span className="opacity-30">•</span>
                <span>{formatCurrency(debt.creditLimit, user?.settings.currency, user?.settings.locale)} Limit</span>
              </>
            )}
            {debt.loanTermMonths && (
              <>
                <span className="opacity-30">•</span>
                <span>{debt.loanTermMonths} Mo Term</span>
              </>
            )}
            {debt.remainingTerm !== undefined && (
              <>
                <span className="opacity-30">•</span>
                <span className="text-blue-500 font-bold">{debt.remainingTerm} Mo Left</span>
              </>
            )}
          </div>
        </div>
        <div className="text-right">
          <p className={cn("text-base font-bold font-mono leading-tight", colorClass)}>
            {formatCurrency(debt.currentBalance, user?.settings.currency, user?.settings.locale)}
          </p>
          <p className="text-xs text-gray-400 font-mono uppercase tracking-tighter">
            of {formatCurrency(debt.startingBalance, user?.settings.currency, user?.settings.locale)}
          </p>
          {debt.originalLoanAmount && (
            <p className="text-[10px] text-gray-400 font-mono uppercase tracking-tighter opacity-70">
              Orig: {formatCurrency(debt.originalLoanAmount, user?.settings.currency, user?.settings.locale)}
            </p>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex justify-between items-center text-[10px] font-mono uppercase tracking-widest">
          <span className="text-gray-400">Progress</span>
          <span className={cn("font-bold", colorClass)}>{Math.round(progress)}%</span>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex-1 h-2 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
              className={cn("h-full rounded-full shadow-[0_0_10px_rgba(0,0,0,0.1)]", colorClass.replace('text-', 'bg-'))}
            />
          </div>
          
          <div className="flex-shrink-0 min-h-[32px] flex items-center">
          {isLoggingPayment ? (
            <form onSubmit={handleLogPayment} className="flex items-center gap-1.5 bg-gray-50 dark:bg-black px-2 py-1 rounded-lg border border-gray-100 dark:border-gray-800">
              <input 
                autoFocus
                type="number"
                step="0.01"
                value={paymentAmount}
                onChange={e => setPaymentAmount(e.target.value)}
                className="w-16 bg-transparent border-none p-0 text-xs focus:ring-0 font-mono"
                placeholder="0.00"
              />
              <div className="flex gap-1.5 border-l border-gray-200 dark:border-gray-800 pl-1.5">
                <button type="submit" className="text-[10px] font-mono text-blue-500 uppercase font-bold hover:text-blue-600">Pay</button>
                <button type="button" onClick={() => setIsLoggingPayment(false)} className="text-[10px] font-mono text-gray-400 uppercase hover:text-gray-500">Esc</button>
              </div>
            </form>
          ) : isSuccess ? (
            <motion.div 
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="flex items-center gap-1 text-green-500 text-xs font-mono uppercase font-bold"
            >
              <CheckCircle2 className="w-3 h-3" />
              Done
            </motion.div>
          ) : (
            <div className="flex items-center gap-1.5">
              <button 
                onClick={onEdit}
                className="px-3 py-1.5 bg-gray-50 dark:bg-gray-800 hover:bg-black dark:hover:bg-white text-black dark:text-white hover:text-white dark:hover:text-black rounded-lg transition-all duration-200 border border-gray-100 dark:border-gray-700 flex items-center gap-1.5"
              >
                <Pencil className="w-3 h-3" />
                <span className="text-[10px] font-mono uppercase font-bold">Edit</span>
              </button>
              <button 
                onClick={() => setIsLoggingPayment(true)}
                className="px-3 py-1.5 bg-gray-50 dark:bg-gray-800 hover:bg-black dark:hover:bg-white text-black dark:text-white hover:text-white dark:hover:text-black rounded-lg transition-all duration-200 border border-gray-100 dark:border-gray-700 flex items-center gap-1.5"
              >
                <DollarSign className="w-3 h-3" />
                <span className="text-[10px] font-mono uppercase font-bold">Log</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  </motion.div>
  );
}

function DebtFreeCelebration({ totalPaid, creditorCount }: { totalPaid: number, creditorCount: number }) {
  const { user } = useAuth();
  
  return (
    <motion.div 
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-12 bg-white dark:bg-gray-900 border border-emerald-100 dark:border-emerald-900/30 rounded-[2.5rem] text-center space-y-8 relative overflow-hidden shadow-xl"
    >
      <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-emerald-400 via-emerald-500 to-emerald-400" />
      
      {/* Decorative Elements */}
      <div className="absolute top-10 left-10 opacity-10 animate-pulse">
        <Sparkles className="w-12 h-12 text-emerald-500" />
      </div>
      <div className="absolute bottom-10 right-10 opacity-10 animate-bounce">
        <PartyPopper className="w-12 h-12 text-emerald-500" />
      </div>

      <div className="space-y-4 relative z-10">
        <motion.div 
          initial={{ scale: 0.5, rotate: -15 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", damping: 10, stiffness: 100, delay: 0.2 }}
          className="w-24 h-24 bg-emerald-500 rounded-2xl mx-auto flex items-center justify-center shadow-lg shadow-emerald-500/20"
        >
          <Trophy className="w-12 h-12 text-white" />
        </motion.div>
        
        <div className="space-y-2">
          <h2 className="text-3xl font-sans font-bold tracking-tight text-black dark:text-white">
            Absolute Financial Freedom
          </h2>
          <p className="text-gray-500 dark:text-gray-400 max-w-sm mx-auto">
            You've successfully cleared all <span className="font-bold text-black dark:text-white">{creditorCount}</span> creditors. This is a monumental achievement in your financial journey.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 max-w-md mx-auto relative z-10">
        <div className="p-6 bg-emerald-50 dark:bg-emerald-900/10 rounded-2xl border border-emerald-100 dark:border-emerald-900/20">
          <p className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 uppercase tracking-widest font-bold mb-1">Total Paid Off</p>
          <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">
            {formatCurrency(totalPaid, user?.settings.currency, user?.settings.locale)}
          </p>
        </div>
        <div className="p-6 bg-blue-50 dark:bg-blue-900/10 rounded-2xl border border-blue-100 dark:border-blue-900/20">
          <p className="text-[10px] font-mono text-blue-600 dark:text-blue-400 uppercase tracking-widest font-bold mb-1">Status</p>
          <div className="flex items-center justify-center gap-1.5">
            <Star className="w-4 h-4 text-blue-500 fill-current" />
            <p className="text-xl font-bold text-blue-700 dark:text-blue-300 uppercase">Debt Free</p>
          </div>
        </div>
      </div>

      <div className="pt-4 relative z-10">
        <p className="text-xs text-gray-400 italic font-serif">
          "The best time to start saving was yesterday. The second best time is today."
        </p>
      </div>

      {/* Confetti-like bits */}
      {[...Array(6)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-2 h-2 rounded-full bg-emerald-500/20"
          initial={{ x: Math.random() * 400 - 200, y: 300 }}
          animate={{ y: -100, x: Math.random() * 400 - 200, opacity: [0, 1, 0] }}
          transition={{ duration: 3 + Math.random() * 2, repeat: Infinity, delay: i * 0.5 }}
        />
      ))}
    </motion.div>
  );
}

