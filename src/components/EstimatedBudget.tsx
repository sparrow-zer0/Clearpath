import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { DollarSign, ShieldCheck, Zap, Heart, Info, AlertTriangle, CheckCircle2, TrendingUp, HelpCircle, Calculator, ChevronUp, ChevronDown } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { useAuth } from './AuthContext';
import { useDebt } from './DebtContext';
import { useTheme } from './ThemeContext';
import { calculateSnowballStats } from '../services/calculationEngine';
import { formatCurrency, cn } from '../lib/utils';
import { DEFAULT_BUDGET } from '../constants';

export default function EstimatedBudget() {
  const { user, updateBudget } = useAuth();
  const { debts, milestones } = useDebt();
  const { theme } = useTheme();
  const [budget, setBudget] = useState(user?.budget || DEFAULT_BUDGET);

  useEffect(() => {
    if (user?.budget) {
      setBudget(user.budget);
    }
  }, [user?.budget]);

  const handleInputChange = (field: keyof typeof DEFAULT_BUDGET, value: string) => {
    const numericValue = parseFloat(value) || 0;
    if (numericValue < 0) return;
    
    const newBudget = { ...budget, [field]: numericValue };
    setBudget(newBudget);
    updateBudget({ [field]: numericValue });
  };

  const totalEssentials = budget.housing + budget.utilities + budget.insurance + budget.transportation + budget.minimums;
  const totalLifestyle = budget.food + budget.subscriptions + budget.fun + budget.emergencyFund + budget.buffer;
  const totalExpenses = totalEssentials + totalLifestyle;
  const snowballPower = budget.monthlyIncome - totalExpenses;

  const chartData = [
    { 
      name: 'Essentials', 
      value: totalEssentials, 
      color: theme === 'dark' ? '#ffab05' : '#1e293b' 
      //color: theme === 'dark' ? '#cbd5e1' : '#1e293b' 
    },
    { 
      name: 'Lifestyle', 
      value: totalLifestyle, 
      color: theme === 'dark' ? '#60a5fa' : '#3b82f6' 
    }
  ].filter(item => item.value > 0);

  const getStatus = () => {
    if (budget.monthlyIncome === 0) return { color: 'gray', text: 'Enter your income to begin', icon: Info };
    if (totalEssentials > budget.monthlyIncome) return { color: 'red', text: 'Essentials exceed income. System at risk!', icon: AlertTriangle };
    if (totalExpenses > budget.monthlyIncome) return { color: 'yellow', text: 'Survival mode. No snowball power detected.', icon: TrendingUp };
    return { color: 'green', text: `System Optimal! You have ${formatCurrency(snowballPower)} available for your Snowball.`, icon: CheckCircle2 };
  };

  const getOptimizationTip = () => {
    if (budget.monthlyIncome === 0) return null;

    const lifestyleRatio = totalLifestyle / budget.monthlyIncome;
    const isLifestyleHigherThanEssentials = totalLifestyle > totalEssentials;
    const isLifestyleHighRatio = lifestyleRatio > 0.3;

    if (isLifestyleHighRatio || isLifestyleHigherThanEssentials) {
      // Level 2
      const lifestyleFields = [
        { name: 'Food', value: budget.food },
        { name: 'Subscriptions', value: budget.subscriptions },
        { name: 'Mental Health/Fun', value: budget.fun },
        { name: 'Emergency Fund', value: budget.emergencyFund },
        { name: 'The Buffer', value: budget.buffer },
      ];
      const highestField = lifestyleFields.reduce((prev, current) => (prev.value > current.value) ? prev : current);

      return {
        level: 2,
        title: 'System Check',
        message: `Your Lifestyle spending is currently higher than your Essentials. Would you like to 'Stress Test' your ${highestField.name} spending in the Decision Lab to see if we can accelerate your Freedom Date?`,
        icon: AlertTriangle,
        color: 'red'
      };
    } else if (lifestyleRatio >= 0.2) {
      // Level 1
      let daysSaved = 0;
      if (debts.length > 0) {
        const currentStats = calculateSnowballStats(debts, user?.settings.extraPayment || 0, milestones);
        const plus10Stats = calculateSnowballStats(debts, (user?.settings.extraPayment || 0) + 10, milestones);
        const monthsSaved = currentStats.estimatedMonthsLeft - plus10Stats.estimatedMonthsLeft;
        daysSaved = monthsSaved * 30;
      }

      return {
        level: 1,
        title: 'Optimization Tip',
        message: `Your Lifestyle bucket is looking healthy! Just a reminder: every $10 shifted from here to your Snowball saves you about ${daysSaved > 0 ? daysSaved : '3'} days of debt.`,
        icon: TrendingUp,
        color: 'blue'
      };
    }

    return null;
  };

  const status = getStatus();
  const tip = getOptimizationTip();

  const getFieldStatus = (value: number, yellowThreshold: number) => {
    if (budget.monthlyIncome === 0) return 'default';
    if (value > budget.monthlyIncome) return 'red';
    if (value > budget.monthlyIncome * yellowThreshold) return 'yellow';
    if (value > 0) return 'green';
    return 'default';
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-12 pb-32">
      <section className="space-y-4 text-center md:text-left">
        <h1 className="text-4xl font-sans font-medium tracking-tight text-black dark:text-white">Estimated Budget</h1>
        <div className="flex items-start gap-3 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-2xl border border-blue-100 dark:border-blue-800">
          <Info className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
          <p className="text-sm text-blue-700 dark:text-blue-300 italic">
            These amounts are meant to be averages and estimates, not exact amounts. Use them to map out your strategic "Snowball Power."
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Group 1: Essentials */}
        <section className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-black dark:bg-white rounded-lg">
              <ShieldCheck className="w-5 h-5 text-white dark:text-black" />
            </div>
            <h2 className="text-xl font-medium">The "Essentials"</h2>
          </div>
          <p className="text-sm text-gray-500 font-mono uppercase tracking-widest">Non-Negotiables</p>
          
          <div className="space-y-4">
            <BudgetInput 
              label="Monthly Income" 
              value={budget.monthlyIncome} 
              onChange={(v) => handleInputChange('monthlyIncome', v)} 
              icon={DollarSign}
              highlight
              tooltip="Your total take-home pay after taxes."
            />
            <BudgetInput 
              label="Housing" 
              value={budget.housing} 
              onChange={(v) => handleInputChange('housing', v)} 
              tooltip="Rent or Mortgage payment."
              status={getFieldStatus(budget.housing, 0.35)}
            />
            <BudgetInput 
              label="Utilities" 
              value={budget.utilities} 
              onChange={(v) => handleInputChange('utilities', v)} 
              tooltip="Water, Energy, Trash, etc."
              status={getFieldStatus(budget.utilities, 0.1)}
            />
            <BudgetInput 
              label="Insurance" 
              value={budget.insurance} 
              onChange={(v) => handleInputChange('insurance', v)} 
              tooltip="Health, Auto, Life, etc."
              status={getFieldStatus(budget.insurance, 0.15)}
            />
            <BudgetInput 
              label="Transportation" 
              value={budget.transportation} 
              onChange={(v) => handleInputChange('transportation', v)} 
              tooltip="Fuel, tolls, or public transit."
              status={getFieldStatus(budget.transportation, 0.15)}
            />
            <BudgetInput 
              label="Minimums" 
              value={budget.minimums} 
              onChange={(v) => handleInputChange('minimums', v)} 
              tooltip="The 'Floor' - total of all minimum debt payments."
              status={getFieldStatus(budget.minimums, 0.2)}
            />
          </div>
        </section>

        {/* Group 2: Lifestyle & Buffer */}
        <section className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gray-100 dark:bg-gray-800 rounded-lg">
              <Zap className="w-5 h-5 text-black dark:text-white" />
            </div>
            <h2 className="text-xl font-medium">Lifestyle & Buffer</h2>
          </div>
          <p className="text-sm text-gray-500 font-mono uppercase tracking-widest">The Strategy Zone</p>

          <div className="space-y-4">
            <BudgetInput 
              label="Food" 
              value={budget.food} 
              onChange={(v) => handleInputChange('food', v)} 
              tooltip="Groceries & Dining out."
              status={getFieldStatus(budget.food, 0.15)}
            />
            <BudgetInput 
              label="Subscriptions" 
              value={budget.subscriptions} 
              onChange={(v) => handleInputChange('subscriptions', v)} 
              tooltip="Streaming, apps, and memberships."
              status={getFieldStatus(budget.subscriptions, 0.05)}
            />
            <BudgetInput 
              label="Mental Health/Fun" 
              value={budget.fun} 
              onChange={(v) => handleInputChange('fun', v)} 
              tooltip="Self-Care and guilt-free allocation."
              status={getFieldStatus(budget.fun, 0.1)}
            />
            <BudgetInput 
              label="Emergency Fund" 
              value={budget.emergencyFund} 
              onChange={(v) => handleInputChange('emergencyFund', v)} 
              tooltip="Safety Net contribution ($50–$100 recommended)."
              status={budget.emergencyFund > 0 ? 'green' : 'default'}
            />
            <BudgetInput 
              label="The Buffer" 
              value={budget.buffer} 
              onChange={(v) => handleInputChange('buffer', v)} 
              tooltip="A 5% 'Oops' fund for unexpected small costs."
              status={getFieldStatus(budget.buffer, 0.05)}
            />
          </div>

          <div className="pt-6">
            <PayoffCalculator snowballPower={Math.max(0, snowballPower)} />
          </div>
        </section>
      </div>

      {/* Dynamic Summary Card */}
      <section className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-8 rounded-3xl shadow-xl space-y-8">
        <div className="flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="space-y-2 text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start gap-2">
              <h3 className="text-2xl font-medium">System Status</h3>
              <div className="relative group/status-tooltip">
                <HelpCircle className="w-5 h-5 text-gray-400 cursor-help" />
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 w-72 p-4 bg-black text-white text-xs rounded-2xl pointer-events-none opacity-0 group-hover/status-tooltip:opacity-100 transition-opacity z-50 shadow-2xl border border-white/10">
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <p className="font-bold text-red-400">Essentials exceed income</p>
                      <p className="text-gray-400 leading-relaxed">Your non-negotiable bills are higher than your income. This is a critical state that requires immediate attention to avoid debt accumulation.</p>
                    </div>
                    <div className="space-y-1 pt-2 border-t border-white/10">
                      <p className="font-bold text-yellow-400">Survival mode</p>
                      <p className="text-gray-400 leading-relaxed">Your income covers your essentials, but there's little to no room for lifestyle spending or debt snowballing.</p>
                    </div>
                    <div className="space-y-1 pt-2 border-t border-white/10">
                      <p className="font-bold text-green-400">System Optimal</p>
                      <p className="text-gray-400 leading-relaxed">Your income covers all expenses with a surplus. This surplus is your "Snowball Power" to accelerate debt freedom.</p>
                    </div>
                  </div>
                  <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 border-8 border-transparent border-t-black" />
                </div>
              </div>
            </div>
            <div className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-colors",
              status.color === 'red' ? "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300" :
              status.color === 'yellow' ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300" :
              status.color === 'green' ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300" :
              "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300"
            )}>
              <status.icon className="w-4 h-4" />
              {status.text}
            </div>
          </div>

          <div className="w-full md:w-64 space-y-2">
            <div className="flex justify-between text-xs font-mono text-gray-400 uppercase">
              <span>Risk</span>
              <span>Optimal</span>
            </div>
            <div className="h-4 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden flex">
              <motion.div 
                initial={false}
                animate={{ 
                  width: budget.monthlyIncome > 0 ? `${Math.min((totalExpenses / budget.monthlyIncome) * 100, 100)}%` : '0%' 
                }}
                className={cn(
                  "h-full transition-colors duration-500",
                  status.color === 'red' ? "bg-red-500" :
                  status.color === 'yellow' ? "bg-yellow-500" :
                  "bg-green-500"
                )}
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-8 border-t border-gray-100 dark:border-gray-800">
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4">
              <div className="space-y-1">
                <p className="text-xs font-mono text-gray-400 uppercase">Total Essentials</p>
                <p className="text-2xl font-medium">{formatCurrency(totalEssentials)}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-mono text-gray-400 uppercase">Total Lifestyle</p>
                <p className="text-2xl font-medium">{formatCurrency(totalLifestyle)}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-mono text-gray-400 uppercase">Total Expenses</p>
                <p className="text-2xl font-medium">{formatCurrency(totalExpenses)}</p>
              </div>
            </div>
          </div>

          <div className="h-64 w-full">
            {totalExpenses > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart key={theme}>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    formatter={(value: number) => formatCurrency(value)}
                    contentStyle={{ 
                      backgroundColor: theme === 'dark' ? '#1f2937' : '#ffffff', 
                      color: theme === 'dark' ? '#ffffff' : '#000000',
                      borderRadius: '12px', 
                      border: 'none', 
                      boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' 
                    }}
                    itemStyle={{
                      color: theme === 'dark' ? '#ffffff' : '#000000'
                    }}
                  />
                  <Legend verticalAlign="bottom" height={36}/>
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-gray-400 italic text-sm">
                Enter expenses to see breakdown
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Category Deep Dive Section */}
      <section className="space-y-8">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-gray-100 dark:bg-gray-800 rounded-lg">
            <TrendingUp className="w-5 h-5 text-black dark:text-white" />
          </div>
          <h2 className="text-xl font-medium">Category Deep Dive</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Essentials Breakdown */}
          <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-6 rounded-3xl space-y-6">
            <div className="flex justify-between items-end">
              <div className="space-y-1">
                <p className="text-xs font-mono text-gray-400 uppercase">Essentials Breakdown</p>
                <p className="text-xl font-medium">{formatCurrency(totalEssentials)}</p>
              </div>
              <p className="text-sm font-mono text-gray-400">
                {totalExpenses > 0 ? Math.round((totalEssentials / totalExpenses) * 100) : 0}% of Total
              </p>
            </div>
            
            <div className="h-2 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: totalExpenses > 0 ? `${(totalEssentials / totalExpenses) * 100}%` : 0 }}
                className="h-full bg-slate-800 dark:bg-slate-300"
              />
            </div>

            <div className="space-y-4 pt-2">
              {[
                { label: 'Housing', value: budget.housing },
                { label: 'Utilities', value: budget.utilities },
                { label: 'Insurance', value: budget.insurance },
                { label: 'Transportation', value: budget.transportation },
                { label: 'Minimums', value: budget.minimums },
              ].map((item) => (
                <div key={item.label} className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">{item.label}</span>
                    <span className="font-medium">{totalEssentials > 0 ? Math.round((item.value / totalEssentials) * 100) : 0}%</span>
                  </div>
                  <div className="h-1 bg-gray-50 dark:bg-gray-800 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: totalEssentials > 0 ? `${(item.value / totalEssentials) * 100}%` : 0 }}
                      className="h-full bg-gray-300 dark:bg-gray-600"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Lifestyle Breakdown */}
          <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-6 rounded-3xl space-y-6">
            <div className="flex justify-between items-end">
              <div className="space-y-1">
                <p className="text-xs font-mono text-gray-400 uppercase">Lifestyle Breakdown</p>
                <p className="text-xl font-medium">{formatCurrency(totalLifestyle)}</p>
              </div>
              <p className="text-sm font-mono text-gray-400">
                {totalExpenses > 0 ? Math.round((totalLifestyle / totalExpenses) * 100) : 0}% of Total
              </p>
            </div>

            <div className="h-2 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: totalExpenses > 0 ? `${(totalLifestyle / totalExpenses) * 100}%` : 0 }}
                className="h-full bg-blue-500 dark:bg-blue-400"
              />
            </div>

            <div className="space-y-4 pt-2">
              {[
                { label: 'Food', value: budget.food },
                { label: 'Subscriptions', value: budget.subscriptions },
                { label: 'Mental Health/Fun', value: budget.fun },
                { label: 'Emergency Fund', value: budget.emergencyFund },
                { label: 'The Buffer', value: budget.buffer },
              ].map((item) => (
                <div key={item.label} className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">{item.label}</span>
                    <span className="font-medium">{totalLifestyle > 0 ? Math.round((item.value / totalLifestyle) * 100) : 0}%</span>
                  </div>
                  <div className="h-1 bg-gray-50 dark:bg-gray-800 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: totalLifestyle > 0 ? `${(item.value / totalLifestyle) * 100}%` : 0 }}
                      className="h-full bg-gray-300 dark:bg-gray-600"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Optimization Tip Card */}
      {tip && (
        <motion.section 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className={cn(
            "p-6 rounded-3xl border flex gap-4 items-start shadow-sm",
            tip.color === 'red' ? "bg-red-50 dark:bg-red-900/20 border-red-100 dark:border-red-800" : "bg-blue-50 dark:bg-blue-900/20 border-blue-100 dark:border-blue-800"
          )}
        >
          <div className={cn(
            "p-2 rounded-xl shrink-0",
            tip.color === 'red' ? "bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-400" : "bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400"
          )}>
            <tip.icon className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h4 className={cn(
              "font-medium",
              tip.color === 'red' ? "text-red-900 dark:text-red-100" : "text-blue-900 dark:text-blue-100"
            )}>
              {tip.title}
            </h4>
            <p className={cn(
              "text-sm leading-relaxed",
              tip.color === 'red' ? "text-red-700 dark:text-red-300" : "text-blue-700 dark:text-blue-300"
            )}>
              {tip.message}
            </p>
          </div>
        </motion.section>
      )}

      {/* Live-Updating Footer */}
      <footer className="fixed bottom-0 left-0 right-0 bg-black dark:bg-white text-white dark:text-black p-6 z-30 shadow-2xl">
        <div className="max-w-4xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 dark:bg-black/10 rounded-lg">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] font-mono uppercase tracking-widest opacity-60">Potential Snowball Power</p>
              <p className="text-2xl font-bold">{formatCurrency(Math.max(0, snowballPower))}</p>
            </div>
          </div>
          <div className="text-right hidden md:block">
            <p className="text-[10px] font-mono uppercase tracking-widest opacity-60">Monthly Income</p>
            <p className="text-lg font-medium">{formatCurrency(budget.monthlyIncome)}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

function BudgetInput({ 
  label, 
  value, 
  onChange, 
  icon: Icon = DollarSign, 
  highlight = false,
  tooltip,
  status = 'default'
}: { 
  label: string; 
  value: number; 
  onChange: (v: string) => void; 
  icon?: any;
  highlight?: boolean;
  tooltip?: string;
  status?: 'default' | 'green' | 'yellow' | 'red';
}) {
  return (
    <div className="space-y-2 group">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-2">
          {label}
          {tooltip && (
            <div className="relative inline-block group/tooltip">
              <HelpCircle className="w-3.5 h-3.5 text-gray-400 cursor-help" />
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-1 bg-black text-white text-[10px] rounded pointer-events-none opacity-0 group-hover/tooltip:opacity-100 transition-opacity whitespace-nowrap z-50">
                {tooltip}
              </div>
            </div>
          )}
        </label>
      </div>
      <div className={cn(
        "relative flex items-center rounded-2xl border transition-all",
        highlight ? "bg-black dark:bg-white border-black dark:border-white" : 
        status === 'green' ? "bg-green-50 dark:bg-green-900/10 border-green-200 dark:border-green-800 focus-within:border-green-500" :
        status === 'yellow' ? "bg-yellow-50 dark:bg-yellow-900/10 border-yellow-200 dark:border-yellow-800 focus-within:border-yellow-500" :
        status === 'red' ? "bg-red-50 dark:bg-red-900/10 border-red-200 dark:border-red-800 focus-within:border-red-500" :
        "bg-gray-50 dark:bg-gray-800/50 border-gray-100 dark:border-gray-800 focus-within:border-black dark:focus-within:border-white"
      )}>
        <Icon className={cn(
          "absolute left-4 w-4 h-4",
          highlight ? "text-white dark:text-black" : 
          status === 'green' ? "text-green-500" :
          status === 'yellow' ? "text-yellow-500" :
          status === 'red' ? "text-red-500" :
          "text-gray-400"
        )} />
        <input 
          type="number" 
          value={value || ''} 
          onChange={(e) => onChange(e.target.value)}
          placeholder="0.00"
          className={cn(
            "w-full bg-transparent py-4 pl-11 pr-4 text-lg font-medium outline-none",
            highlight ? "text-white dark:text-black placeholder:text-white/40 dark:placeholder:text-black/40" : "text-black dark:text-white"
          )}
        />
      </div>
    </div>
  );
}

function PayoffCalculator({ snowballPower }: { snowballPower: number }) {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState({
    balance: '',
    apr: '',
    minPayment: ''
  });

  const calculate = () => {
    const balance = parseFloat(input.balance) || 0;
    const apr = parseFloat(input.apr) || 0;
    const minPayment = parseFloat(input.minPayment) || 0;

    if (balance <= 0 || apr < 0 || minPayment < 0) return null;

    let currentBalance = balance;
    let months = 0;
    let totalInterest = 0;
    const monthlyApr = apr / 100 / 12;
    const totalPayment = minPayment + snowballPower;

    if (totalPayment <= currentBalance * monthlyApr && currentBalance > 0) {
      return { months: Infinity, totalInterest: Infinity };
    }

    while (currentBalance > 0 && months < 600) {
      months++;
      const interest = currentBalance * monthlyApr;
      totalInterest += interest;
      
      if (totalPayment >= currentBalance + interest) {
        currentBalance = 0;
      } else {
        currentBalance = currentBalance + interest - totalPayment;
      }
    }

    return { months, totalInterest };
  };

  const result = calculate();

  return (
    <div className="border border-gray-100 dark:border-gray-800 rounded-2xl overflow-hidden">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-900 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
      >
        <div className="flex items-center gap-3">
          <Calculator className="w-5 h-5 text-gray-400" />
          <span className="font-medium text-sm">Payoff Strategy Calculator</span>
        </div>
        {isOpen ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="p-6 space-y-6 bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-mono text-gray-500 uppercase tracking-widest">Balance</label>
                <input 
                  type="number"
                  value={input.balance}
                  onChange={e => setInput({ ...input, balance: e.target.value })}
                  className="w-full bg-gray-50 dark:bg-black border border-gray-100 dark:border-gray-800 p-2 rounded-lg text-sm outline-none focus:border-black dark:focus:border-white"
                  placeholder="0.00"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-mono text-gray-500 uppercase tracking-widest">APR (%)</label>
                <input 
                  type="number"
                  value={input.apr}
                  onChange={e => setInput({ ...input, apr: e.target.value })}
                  className="w-full bg-gray-50 dark:bg-black border border-gray-100 dark:border-gray-800 p-2 rounded-lg text-sm outline-none focus:border-black dark:focus:border-white"
                  placeholder="0.00"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-mono text-gray-500 uppercase tracking-widest">Min Payment</label>
                <input 
                  type="number"
                  value={input.minPayment}
                  onChange={e => setInput({ ...input, minPayment: e.target.value })}
                  className="w-full bg-gray-50 dark:bg-black border border-gray-100 dark:border-gray-800 p-2 rounded-lg text-sm outline-none focus:border-black dark:focus:border-white"
                  placeholder="0.00"
                />
              </div>
            </div>

            <div className="p-4 bg-black dark:bg-white text-white dark:text-black rounded-xl space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-mono opacity-60 uppercase tracking-widest">Snowball Power Applied</span>
                <span className="font-medium text-sm">{formatCurrency(snowballPower)}</span>
              </div>
              
              {result ? (
                <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/10 dark:border-black/10">
                  <div className="space-y-1">
                    <p className="text-[10px] font-mono opacity-60 uppercase tracking-widest">Time to Freedom</p>
                    <p className="text-xl font-bold">
                      {result.months === Infinity ? 'Never' : `${result.months} months`}
                    </p>
                  </div>
                  <div className="space-y-1 text-right">
                    <p className="text-[10px] font-mono opacity-60 uppercase tracking-widest">Total Interest</p>
                    <p className="text-xl font-bold">
                      {result.totalInterest === Infinity ? '∞' : formatCurrency(result.totalInterest)}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-center text-xs opacity-40 italic py-2">Enter debt details to see impact</p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
