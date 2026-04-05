import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, Circle, Calendar as CalendarIcon, ChevronLeft, ChevronRight, Info } from 'lucide-react';
import { useAuth } from './AuthContext';
import { db, collection, onSnapshot, query, orderBy } from '../firebase';
import { HabitLog } from '../types';
import { cn } from '../lib/utils';

export default function FinancialHabits() {
  const { user, updateHabits } = useAuth();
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
    });

    return () => unsubscribe();
  }, [user]);

  const toggleHabit = (habit: 'didntSpend' | 'reviewedBudget' | 'trackedExpenses') => {
    if (!user) return;
    updateHabits({ [habit]: !user.habits[habit] });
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

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-12">
      <section className="space-y-4 text-center md:text-left">
        <h1 className="text-4xl font-sans font-medium tracking-tight text-black dark:text-white">Financial Habits</h1>
        <p className="text-lg text-gray-600 dark:text-gray-400 font-serif italic">
          "Success is the sum of small efforts, repeated day in and day out."
        </p>
      </section>

      {/* Daily Toggle Section */}
      <section className="bg-black dark:bg-white text-white dark:text-black p-8 rounded-3xl shadow-2xl space-y-8">
        <div className="space-y-1">
          <h3 className="text-2xl font-medium">Daily Check-in</h3>
          <p className="text-gray-400 dark:text-gray-500 text-sm">Log your progress for today: {new Date().toLocaleDateString()}</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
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

      {/* Calendar Section */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-8 rounded-3xl shadow-sm space-y-6">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-mono text-gray-500 uppercase tracking-widest flex items-center gap-2">
              <CalendarIcon className="w-4 h-4" />
              Consistency Calendar
            </h3>
            <div className="flex items-center gap-4">
              <button onClick={prevMonth} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors">
                <ChevronLeft className="w-5 h-5" />
              </button>
              <span className="text-sm font-medium min-w-[120px] text-center">
                {currentMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}
              </span>
              <button onClick={nextMonth} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors">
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
              const completedCount = log ? [log.didntSpend, log.reviewedBudget, log.trackedExpenses].filter(Boolean).length : 0;
              const dateStr = `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const isToday = new Date().toISOString().split('T')[0] === dateStr;

              return (
                <button
                  key={day}
                  onClick={() => setSelectedDate(dateStr)}
                  className={cn(
                    "aspect-square rounded-xl flex flex-col items-center justify-center gap-1 transition-all relative group",
                    completedCount === 3 ? "bg-green-500 text-white" :
                    completedCount === 2 ? "bg-green-400 text-white" :
                    completedCount === 1 ? "bg-green-200 dark:bg-green-900/40 text-green-700 dark:text-green-300" :
                    "bg-gray-50 dark:bg-gray-800/50 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800",
                    isToday && "ring-2 ring-black dark:ring-white ring-offset-2 dark:ring-offset-black",
                    selectedDate === dateStr && "scale-110 z-10 shadow-lg"
                  )}
                >
                  <span className="text-xs font-medium">{day}</span>
                  {completedCount > 0 && (
                    <div className="flex gap-0.5">
                      {Array.from({ length: completedCount }).map((_, i) => (
                        <div key={i} className="w-1 h-1 rounded-full bg-current opacity-60" />
                      ))}
                    </div>
                  )}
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
                <p className="text-sm text-gray-500">You completed { [selectedLog.didntSpend, selectedLog.reviewedBudget, selectedLog.trackedExpenses].filter(Boolean).length } of 3 habits.</p>
              </div>
              <div className="space-y-3">
                <HabitStatus label="Didn't Spend" completed={selectedLog.didntSpend} />
                <HabitStatus label="Reviewed Budget" completed={selectedLog.reviewedBudget} />
                <HabitStatus label="Tracked Expenses" completed={selectedLog.trackedExpenses} />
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
    </div>
  );
}

function HabitToggle({ label, checked, onChange }: { label: string, checked: boolean, onChange: () => void }) {
  return (
    <button 
      onClick={onChange}
      className="flex items-center gap-4 p-4 rounded-2xl bg-white/5 dark:bg-black/5 hover:bg-white/10 dark:hover:bg-black/10 transition-colors text-left group"
    >
      {checked ? (
        <CheckCircle2 className="w-8 h-8 text-green-500" />
      ) : (
        <Circle className="w-8 h-8 text-gray-600 dark:text-gray-400 group-hover:text-white dark:group-hover:text-black transition-colors" />
      )}
      <span className={cn("text-lg font-medium transition-colors", checked ? "text-white dark:text-black" : "text-gray-400 dark:text-gray-500")}>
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
