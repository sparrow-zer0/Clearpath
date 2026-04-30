import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, Circle, Calendar as CalendarIcon, ChevronLeft, ChevronRight, Info, BookOpen, Lightbulb, GraduationCap, ArrowRight, ChevronUp, ChevronDown, ShieldCheck } from 'lucide-react';
import { useAuth } from './AuthContext';
import { db, collection, onSnapshot, query, orderBy } from '../firebase';
import { HabitLog, MonthlyHabits } from '../types';
import { cn } from '../lib/utils';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrors';

export default function FinancialHabits() {
  const { user, updateHabits, updateMonthlyHabits } = useAuth();
  const [history, setHistory] = useState<HabitLog[]>([]);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;

    const historyRef = collection(db, 'users', user.uid, 'habitHistory');
    const q = query(historyRef, orderBy('date', 'desc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const logs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as HabitLog[];
      setHistory(logs);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `users/${user.uid}/habitHistory`);
    });

    return () => unsubscribe();
  }, [user]);

  const toggleHabit = (habit: 'didntSpend' | 'reviewedBudget' | 'trackedExpenses') => {
    if (!user) return;
    updateHabits({ [habit]: !user.habits[habit] });
  };

  const toggleMonthlyHabit = (habit: keyof Omit<MonthlyHabits, 'lastChecked'>) => {
    if (!user) return;
    updateMonthlyHabits({ [habit]: !user.monthlyHabits[habit] });
  };

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    return { firstDay, daysInMonth };
  };

  const { firstDay, daysInMonth } = getDaysInMonth(currentMonth);
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const padding = Array.from({ length: firstDay }, (_, i) => i);

  const getHabitForDate = (day: number) => {
    const dateStr = `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return history.find(h => h.date === dateStr);
  };

  const nextMonth = () => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1));
  const prevMonth = () => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1));

  const selectedLog = selectedDate ? history.find(h => h.date === selectedDate) : null;

  const monthlyHabitsList = [
    { key: 'addedToSavings' as const, label: 'Added money to savings' },
    { key: 'reviewedGoals' as const, label: 'Reviewed financial goals' },
    { key: 'prioritizedMealPrep' as const, label: 'Prioritized meal prep' },
    { key: 'cancelledSubscriptions' as const, label: 'Cancelled unused subscriptions' },
    { key: 'emergencyFundContribution' as const, label: 'Emergency fund contribution' },
    { key: 'checkedBalanceTransfer' as const, label: 'Checked balance transfer opportunities' },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-12">
      <section className="space-y-4 text-center md:text-left">
        <h1 className="text-4xl font-sans font-medium tracking-tight text-black dark:text-white">Financial Habits</h1>
        <p className="text-lg text-gray-600 dark:text-gray-400 font-serif italic">
          "Success is the sum of small efforts, repeated day in and day out."
        </p>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Daily Toggle Section */}
        <section className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-8 rounded-3xl shadow-sm space-y-8">
          <div className="space-y-1">
            <h3 className="text-2xl font-medium text-black dark:text-white">Daily Check-in</h3>
            <p className="text-gray-500 dark:text-gray-400 text-sm">Log your progress for today: {new Date().toLocaleDateString()}</p>
          </div>
          <div className="space-y-4">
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

        {/* Monthly Habits Section */}
        <section className="bg-gray-100 dark:bg-gray-900 p-8 rounded-3xl space-y-8">
          <div className="space-y-1">
            <h3 className="text-2xl font-medium">Monthly Goals</h3>
            <p className="text-gray-500 text-sm">Long-term habits for financial health.</p>
          </div>
          <div className="space-y-3">
            {monthlyHabitsList.map(({ key, label }) => (
              <HabitToggle 
                key={key}
                label={label} 
                checked={user?.monthlyHabits?.[key] || false} 
                onChange={() => toggleMonthlyHabit(key)}
                small
              />
            ))}
          </div>
        </section>
      </div>

      {/* Calendar Section */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-8 rounded-3xl shadow-sm space-y-6">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-mono text-gray-500 uppercase tracking-widest flex items-center gap-2">
              <CalendarIcon className="w-4 h-4" />
              Consistency Calendar
            </h3>
            <div className="flex items-center gap-4">
              <button 
                onClick={prevMonth} 
                aria-label="View previous month"
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-black dark:focus-visible:ring-white focus-visible:outline-none"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <span className="text-sm font-medium min-w-[120px] text-center" aria-live="polite">
                {currentMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}
              </span>
              <button 
                onClick={nextMonth} 
                aria-label="View next month"
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-black dark:focus-visible:ring-white focus-visible:outline-none"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
              <div key={day} className="text-center text-[10px] font-mono text-gray-400 uppercase py-2">
                {day}
              </div>
            ))}
            {padding.map(i => <div key={`pad-${i}`} />)}
            {days.map(day => {
              const log = getHabitForDate(day);
              const dailyCount = log ? [log.didntSpend, log.reviewedBudget, log.trackedExpenses].filter(Boolean).length : 0;
              const monthlyCount = log?.monthlyHabits ? Object.values(log.monthlyHabits).filter(v => v === true).length : 0;
              
              const dateStr = `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const isToday = new Date().toISOString().split('T')[0] === dateStr;

              return (
                <button
                  key={day}
                  onClick={() => setSelectedDate(dateStr)}
                  aria-label={`View details for ${dateStr}. Daily status: ${dailyCount === 3 ? 'Complete' : dailyCount + ' habits done'}.`}
                  aria-pressed={selectedDate === dateStr}
                  className={cn(
                    "aspect-square rounded-xl flex flex-col items-center justify-center gap-1 transition-all relative group focus-visible:ring-2 focus-visible:ring-black dark:focus-visible:ring-white focus-visible:outline-none",
                    dailyCount === 3 ? "bg-green-500 text-white" :
                    dailyCount === 2 ? "bg-green-400 text-white" :
                    dailyCount === 1 ? "bg-green-200 dark:bg-green-900/40 text-green-700 dark:text-green-300" :
                    "bg-gray-50 dark:bg-gray-800/50 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800",
                    isToday && "ring-2 ring-black dark:ring-white ring-offset-2 dark:ring-offset-black",
                    selectedDate === dateStr && "scale-110 z-10 shadow-lg"
                  )}
                >
                  <span className="text-xs font-medium">{day}</span>
                  <div className="flex flex-col gap-0.5 items-center">
                    {dailyCount > 0 && (
                      <div className="flex gap-0.5">
                        {Array.from({ length: dailyCount }).map((_, i) => (
                          <div key={i} className="w-1 h-1 rounded-full bg-current opacity-60" />
                        ))}
                      </div>
                    )}
                    {monthlyCount > 0 && (
                      <div className="w-1.5 h-0.5 rounded-full bg-blue-500 dark:bg-blue-400" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="bg-gray-50 dark:bg-gray-900 p-8 rounded-3xl space-y-6">
          <h3 className="text-sm font-mono text-gray-500 uppercase tracking-widest flex items-center gap-2">
            <Info className="w-4 h-4" />
            Day Details
          </h3>
          {selectedLog ? (
            <div className="space-y-6">
              <div className="space-y-1">
                <p className="text-2xl font-medium">{new Date(selectedLog.date + 'T00:00:00').toLocaleDateString(undefined, { dateStyle: 'long' })}</p>
                <p className="text-sm text-gray-500">
                  Daily: { [selectedLog.didntSpend, selectedLog.reviewedBudget, selectedLog.trackedExpenses].filter(Boolean).length } of 3
                </p>
              </div>
              
              <div className="space-y-4">
                <div className="space-y-2">
                  <p className="text-[10px] font-mono text-gray-400 uppercase tracking-widest">Daily Habits</p>
                  <div className="space-y-2">
                    <HabitStatus label="Didn't Spend" completed={selectedLog.didntSpend} />
                    <HabitStatus label="Reviewed Budget" completed={selectedLog.reviewedBudget} />
                    <HabitStatus label="Tracked Expenses" completed={selectedLog.trackedExpenses} />
                  </div>
                </div>

                {selectedLog.monthlyHabits && Object.values(selectedLog.monthlyHabits).some(v => v === true) && (
                  <div className="space-y-2">
                    <p className="text-[10px] font-mono text-gray-400 uppercase tracking-widest">Monthly Goals Progress</p>
                    <div className="space-y-2">
                      {monthlyHabitsList.map(({ key, label }) => (
                        selectedLog.monthlyHabits?.[key] && (
                          <HabitStatus key={key} label={label} completed={true} />
                        )
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center space-y-4 py-12">
              <CalendarIcon className="w-12 h-12 text-gray-200 dark:text-gray-800" />
              <p className="text-gray-500 italic text-sm">Select a day on the calendar to see your habit breakdown.</p>
            </div>
          )}
        </div>
      </section>

      {/* Educational Section */}
      <section className="space-y-8">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-100 dark:bg-blue-900/20 rounded-lg">
            <GraduationCap className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          </div>
          <h2 className="text-xl font-medium">Financial Literacy Lab</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <EducationalCard 
            icon={<BookOpen className="w-5 h-5" />}
            title="Debt Management 101"
            description="Master the strategies to eliminate debt faster and save on interest."
            content={[
              {
                subtitle: "Snowball vs. Avalanche",
                text: "The Snowball method focuses on psychological wins by paying off smallest balances first. The Avalanche method saves the most money by targeting the highest interest rates first."
              },
              {
                subtitle: "The 20% Rule",
                text: "Aim to keep your total debt payments (excluding mortgage) below 20% of your monthly take-home pay to maintain financial flexibility."
              },
              {
                subtitle: "Balance Transfers",
                text: "Moving high-interest debt to a 0% APR card can save hundreds in interest, but watch out for transfer fees (usually 3-5%) and the promotional period end date."
              }
            ]}
            color="blue"
          />
          <EducationalCard 
            icon={<ShieldCheck className="w-5 h-5" />}
            title="Building an Emergency Fund"
            description="Your financial safety net against life's unexpected surprises."
            content={[
              {
                subtitle: "Why It Matters",
                text: "An emergency fund prevents you from going back into debt when your car breaks down or an appliance fails. It's your 'insurance' for your debt payoff plan."
              },
              {
                subtitle: "The Starter Fund",
                text: "While paying off high-interest debt, aim for a $1,000 to $2,000 'starter' fund. This covers most minor emergencies without slowing down your momentum too much."
              },
              {
                subtitle: "The Full Fund",
                text: "Once your high-interest debts are gone, expand your fund to cover 3-6 months of essential living expenses. Keep this in a High-Yield Savings Account (HYSA) for easy access."
              }
            ]}
            color="emerald"
          />
          <EducationalCard 
            icon={<Lightbulb className="w-5 h-5" />}
            title="Wealth Building Habits"
            description="Small shifts in how you handle money that lead to long-term freedom."
            content={[
              {
                subtitle: "Pay Yourself First",
                text: "Treat your savings like a non-negotiable bill. Automate a transfer to your savings account the same day your paycheck hits."
              },
              {
                subtitle: "The 48-Hour Rule",
                text: "Before making a non-essential purchase over $50, wait 48 hours. If you still want it then, it's likely a conscious choice rather than an impulse."
              },
              {
                subtitle: "Emergency Fund Tiers",
                text: "Start with a $1,000 starter fund while paying off debt. Once debt-free, aim for 3-6 months of essential expenses."
              }
            ]}
            color="purple"
          />
        </div>
      </section>
    </div>
  );
}

function EducationalCard({ icon, title, description, content, color }: { 
  icon: React.ReactNode, 
  title: string, 
  description: string, 
  content: { subtitle: string, text: string }[],
  color: 'blue' | 'purple' | 'emerald'
}) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className={cn(
      "p-6 rounded-3xl border transition-all duration-300",
      color === 'blue' 
        ? "bg-blue-50/50 dark:bg-blue-900/10 border-blue-100 dark:border-blue-800/50" 
        : color === 'purple'
          ? "bg-purple-50/50 dark:bg-purple-900/10 border-purple-100 dark:border-purple-800/50"
          : "bg-emerald-50/50 dark:bg-emerald-900/10 border-emerald-100 dark:border-emerald-800/50"
    )}>
      <div className="space-y-4">
        <div className="flex items-start justify-between">
          <div className={cn(
            "p-2.5 rounded-xl",
            color === 'blue' ? "bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400" : 
            color === 'purple' ? "bg-purple-100 dark:bg-purple-900/40 text-purple-600 dark:text-purple-400" :
            "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400"
          )}>
            {icon}
          </div>
          <button 
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-2 hover:bg-white dark:hover:bg-black rounded-full transition-colors"
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
        
        <div className="space-y-1">
          <h3 className="text-lg font-medium">{title}</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
            {description}
          </p>
        </div>

        <AnimatePresence>
          {isExpanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="pt-4 space-y-6 border-t border-gray-200/50 dark:border-gray-700/50 mt-4">
                {content.map((item, i) => (
                  <div key={i} className="space-y-2">
                    <h4 className="text-xs font-mono uppercase tracking-widest text-gray-400 flex items-center gap-2">
                      <ArrowRight className="w-3 h-3" />
                      {item.subtitle}
                    </h4>
                    <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
                      {item.text}
                    </p>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {!isExpanded && (
          <button 
            onClick={() => setIsExpanded(true)}
            className="text-xs font-mono uppercase tracking-widest text-gray-400 hover:text-black dark:hover:text-white transition-colors flex items-center gap-1"
          >
            Learn More <ArrowRight className="w-3 h-3" />
          </button>
        )}
      </div>
    </div>
  );
}

function HabitToggle({ label, checked, onChange, small }: { label: string, checked: boolean, onChange: () => void, small?: boolean }) {
  return (
    <button 
      onClick={onChange}
      role="checkbox"
      aria-checked={checked}
      className={cn(
        "flex items-center gap-4 rounded-2xl transition-all text-left group w-full focus-visible:ring-2 focus-visible:ring-black dark:focus-visible:ring-white focus-visible:outline-none",
        small 
          ? "p-3 bg-white dark:bg-black border border-gray-100 dark:border-gray-800" 
          : "p-4 bg-gray-50 dark:bg-black/40 hover:bg-gray-100 dark:hover:bg-black/60 border border-gray-100 dark:border-gray-800"
      )}
    >
      {checked ? (
        <CheckCircle2 className={cn("text-green-500 shrink-0", small ? "w-5 h-5" : "w-8 h-8")} />
      ) : (
        <Circle className={cn("text-gray-300 dark:text-gray-700 group-hover:text-gray-400 dark:group-hover:text-gray-500 transition-colors shrink-0", small ? "w-5 h-5" : "w-8 h-8")} />
      )}
      <span className={cn(
        "font-medium transition-colors", 
        checked ? "text-black dark:text-white" : "text-gray-400 dark:text-gray-500",
        small ? "text-sm" : "text-lg"
      )}>
        {label}
      </span>
    </button>
  );
}

function HabitStatus({ label, completed }: { label: string, completed: boolean }) {
  return (
    <div className="flex items-center justify-between p-3 bg-white dark:bg-black rounded-xl border border-gray-100 dark:border-gray-800">
      <span className="text-sm font-medium">{label}</span>
      {completed ? (
        <CheckCircle2 className="w-5 h-5 text-green-500" />
      ) : (
        <Circle className="w-5 h-5 text-gray-200 dark:text-gray-800" />
      )}
    </div>
  );
}
