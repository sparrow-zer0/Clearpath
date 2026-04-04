import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Plus, Settings, CheckCircle2, Circle, TrendingDown, Calendar, Award, DollarSign, Clock, ChevronRight } from 'lucide-react';
import { useAuth } from './AuthContext';
import { useDebt } from './DebtContext';
import { formatCurrency, formatPercent, formatDate, cn } from '../lib/utils';
import { FINANCIAL_AFFIRMATIONS } from '../constants';
import DebtChart from './DebtChart';
import DebtDistributionChart from './DebtDistributionChart';

export default function Dashboard({ onOpenMenu }: { onOpenMenu: () => void }) {
  const { user, updateHabits } = useAuth();
  const { debts, stats } = useDebt();
  const [affirmation, setAffirmation] = useState('');

  const sortedDebts = [...debts].sort((a, b) => a.currentBalance - b.currentBalance);
  const currentSnowballId = sortedDebts.length > 0 ? sortedDebts[0].id : null;

  useEffect(() => {
    const randomAffirmation = FINANCIAL_AFFIRMATIONS[Math.floor(Math.random() * FINANCIAL_AFFIRMATIONS.length)];
    setAffirmation(randomAffirmation);
  }, []);

  const toggleHabit = (habit: 'didntSpend' | 'reviewedBudget' | 'trackedExpenses') => {
    if (!user) return;
    updateHabits({ [habit]: !user.habits[habit] });
  };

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
          <button 
            onClick={onOpenMenu}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors"
          >
            <Settings className="w-6 h-6 text-black dark:text-white" />
          </button>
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
        </div>

        <div className="bg-gray-50 dark:bg-gray-900 p-8 rounded-2xl space-y-6">
          <h3 className="text-sm font-mono text-gray-500 uppercase tracking-widest">Next Milestone</h3>
          {stats.nextMilestone ? (
            <div className="space-y-2">
              <p className="text-2xl font-medium text-black dark:text-white">{stats.nextMilestone.title}</p>
              <p className="text-gray-600 dark:text-gray-400">{stats.nextMilestone.description}</p>
              {stats.nextMilestone.targetDate && (
                <div className="flex items-center gap-2 text-sm text-gray-500 mt-4">
                  <Calendar className="w-4 h-4" />
                  <span>Target: {formatDate(stats.nextMilestone.targetDate, user?.settings.locale)}</span>
                </div>
              )}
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

      {/* Individual Information */}
      <section className="space-y-8">
        <h3 className="text-sm font-mono text-gray-500 uppercase tracking-widest">Your Debts</h3>
        <div className="space-y-4">
          {debts.length > 0 ? (
            debts.map((debt, index) => (
              <DebtRow 
                key={debt.id} 
                debt={debt} 
                index={index} 
                isCurrentSnowball={debt.id === currentSnowballId}
              />
            ))
          ) : (
            <div className="text-center py-12 border-2 border-dashed border-gray-200 dark:border-gray-800 rounded-2xl">
              <p className="text-gray-500">No debts tracked yet. Start your journey!</p>
            </div>
          )}
        </div>
      </section>

      {/* Daily Habit Checkboxes */}
      <section className="bg-black dark:bg-white text-white dark:text-black p-8 rounded-2xl flex flex-col md:flex-row justify-between items-center gap-8">
        <div className="space-y-1 text-center md:text-left">
          <h3 className="text-xl font-medium">Daily Habits</h3>
          <p className="text-gray-400 dark:text-gray-500 text-sm">Consistency is the key to financial freedom.</p>
        </div>
        <div className="flex flex-wrap justify-center gap-6">
          <HabitToggle 
            label="Didn't Spend" 
            checked={user?.habits.didntSpend || false} 
            onChange={() => toggleHabit('didntSpend')} 
          />
          <HabitToggle 
            label="Reviewed Budget" 
            checked={user?.habits.reviewedBudget || false} 
            onChange={() => toggleHabit('reviewedBudget')} 
          />
          <HabitToggle 
            label="Tracked Expenses" 
            checked={user?.habits.trackedExpenses || false} 
            onChange={() => toggleHabit('trackedExpenses')} 
          />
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

function DebtRow({ debt, index, isCurrentSnowball }: { debt: any, index: number, isCurrentSnowball?: boolean }) {
  const { user } = useAuth();
  const progress = (debt.startingBalance - debt.currentBalance) / debt.startingBalance * 100;
  
  // Colors for debt info as requested
  const colors = ['text-blue-500', 'text-purple-500', 'text-pink-500', 'text-orange-500', 'text-green-500'];
  const colorClass = colors[index % colors.length];

  return (
    <motion.div 
      initial={{ opacity: 0, x: -20 }}
      animate={{ 
        opacity: 1, 
        x: 0,
        borderColor: isCurrentSnowball ? ['rgba(59, 130, 246, 0.2)', 'rgba(59, 130, 246, 0.8)', 'rgba(59, 130, 246, 0.2)'] : undefined,
      }}
      transition={{ 
        delay: index * 0.1,
        borderColor: isCurrentSnowball ? { duration: 2, repeat: Infinity, ease: "easeInOut" } : undefined
      }}
      className={cn(
        "group p-6 bg-white dark:bg-gray-900 border rounded-2xl transition-all relative overflow-hidden",
        isCurrentSnowball 
          ? "border-blue-500/50 shadow-lg shadow-blue-500/5 ring-1 ring-blue-500/20" 
          : "border-gray-100 dark:border-gray-800 hover:border-black dark:hover:border-white"
      )}
    >
      {isCurrentSnowball && (
        <div className="absolute top-0 right-0 bg-blue-500 text-white text-[10px] font-mono px-3 py-1 rounded-bl-xl uppercase tracking-widest flex items-center gap-1">
          <TrendingDown className="w-3 h-3" />
          Current Snowball
        </div>
      )}
      <div className="flex flex-col md:flex-row justify-between gap-6">
        <div className="space-y-1">
          <h4 className="text-lg font-medium text-black dark:text-white">{debt.creditorName}</h4>
          <div className="flex gap-4 text-sm font-mono">
            <span className={colorClass}>{formatCurrency(debt.currentBalance, user?.settings.currency, user?.settings.locale)}</span>
            <span className="text-gray-400">/</span>
            <span className="text-gray-500">{formatCurrency(debt.startingBalance, user?.settings.currency, user?.settings.locale)}</span>
          </div>
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-3 gap-8 text-right">
          <div>
            <p className="text-xs font-mono text-gray-500 uppercase tracking-widest">APR</p>
            <p className="font-medium">{debt.apr}%</p>
          </div>
          <div>
            <p className="text-xs font-mono text-gray-500 uppercase tracking-widest">Min Pay</p>
            <p className="font-medium">{formatCurrency(debt.minimumPayment, user?.settings.currency, user?.settings.locale)}</p>
          </div>
          <div className="hidden md:block">
            <p className="text-xs font-mono text-gray-500 uppercase tracking-widest">Progress</p>
            <p className="font-medium">{formatPercent(progress)}</p>
          </div>
        </div>
      </div>
      
      <div className="mt-6 h-1 w-full bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          className={cn("h-full", colorClass.replace('text-', 'bg-'))}
        />
      </div>
    </motion.div>
  );
}

function HabitToggle({ label, checked, onChange }: { label: string, checked: boolean, onChange: () => void }) {
  return (
    <button 
      onClick={onChange}
      className="flex items-center gap-3 group cursor-pointer"
    >
      {checked ? (
        <CheckCircle2 className="w-6 h-6 text-green-500" />
      ) : (
        <Circle className="w-6 h-6 text-gray-600 dark:text-gray-400 group-hover:text-white dark:group-hover:text-black transition-colors" />
      )}
      <span className={cn("text-sm transition-colors", checked ? "text-white dark:text-black" : "text-gray-400 dark:text-gray-500")}>
        {label}
      </span>
    </button>
  );
}
