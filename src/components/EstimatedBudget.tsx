import React, { useState, useEffect, useMemo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { DollarSign, ShieldCheck, Zap, Heart, Info, AlertTriangle, CheckCircle2, TrendingUp, HelpCircle, Calculator, ChevronUp, ChevronDown, RotateCcw, Loader2, BarChart3, Download, Plus, Trash2 } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { useAuth } from './AuthContext';
import { useDebt } from './DebtContext';
import { useTheme } from './ThemeContext';
import { BudgetData } from '../types';
import { db, collection, query, orderBy, limit, getDocs } from '../firebase';
import { calculatePayoffStats } from '../services/calculationEngine';
import { formatCurrency, cn, sanitizeInput } from '../lib/utils';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrors';
import { DEFAULT_BUDGET } from '../constants';
import BudgetRule503020 from './BudgetRule503020';

export default function EstimatedBudget() {
  const { user, updateBudget, updateSettings } = useAuth();
  const { debts, milestones, updateMilestone } = useDebt();
  const { isDark } = useTheme();
  const [budget, setBudget] = useState(user?.budget || DEFAULT_BUDGET);
  const [history, setHistory] = useState<any[]>([]);
  const saveTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);

  const debouncedUpdateBudget = (newBudget: Partial<BudgetData>) => {
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    
    saveTimeoutRef.current = setTimeout(() => {
      updateBudget(newBudget);
    }, 1500); // Wait 1.5 seconds before saving
  };

  useEffect(() => {
    const fetchHistory = async () => {
      if (!user) return;
      try {
        const historyRef = collection(db, 'users', user.uid, 'budgetHistory');
        const q = query(historyRef, orderBy('month', 'desc'), limit(6));
        const querySnapshot = await getDocs(q);
        
        if (querySnapshot.empty) {
          // Generate mock history for demonstration if none exists
          const mockData = [];
          const now = new Date();
          for (let i = 5; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const monthStr = d.toLocaleString('default', { month: 'short' });
            const variance = 1 + (Math.random() * 0.3 - 0.15);
            
            const data: any = {
              month: monthStr,
              Food: Math.round((budget.food || 400) * variance),
              Subscriptions: Math.round((budget.subscriptions || 50) * (1 + (Math.random() * 0.1 - 0.05))),
              Fun: Math.round((budget.fun || 200) * (1 + (Math.random() * 0.4 - 0.2))),
            };

            // Add custom categories to mock data
            (budget.customCategories || []).forEach(cat => {
              data[cat.name] = Math.round(cat.amount * (1 + (Math.random() * 0.2 - 0.1)));
            });

            mockData.push(data);
          }
          setHistory(mockData);
        } else {
          const historyData = querySnapshot.docs.map(doc => {
            const data = doc.data();
            const d = new Date(data.month + '-02'); // Add day to avoid timezone issues
            const result: any = {
              month: d.toLocaleString('default', { month: 'short' }),
              Food: data.food || 0,
              Subscriptions: data.subscriptions || 0,
              Fun: data.fun || 0,
            };

            // Dynamically add custom categories from the data
            if (data.customCategories) {
              data.customCategories.forEach((cat: any) => {
                result[cat.name] = cat.amount || 0;
              });
            }

            return result;
          }).reverse();
          setHistory(historyData);
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `users/${user.uid}/budgetHistory`);
      }
    };

    fetchHistory();
  }, [user, budget.food, budget.subscriptions, budget.fun]);

  const downloadCSV = () => {
    if (history.length === 0) return;

    // Get all unique keys from history to include custom categories
    const allKeys = Array.from(new Set(history.flatMap(row => Object.keys(row))));
    const headers = allKeys.filter(key => key !== 'month');
    const csvHeaders = ['Month', ...headers];

    const csvRows = [
      csvHeaders.join(','),
      ...history.map(row => [
        row.month,
        ...headers.map(header => row[header] || 0)
      ].join(','))
    ];

    const csvContent = csvRows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `budget_history_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  useEffect(() => {
    if (user?.budget) {
      setBudget(user.budget);
    }
  }, [user?.budget]);

  // Automatically sync minimums from debts
  useEffect(() => {
    const totalDebtMinimums = debts.reduce((acc, debt) => acc + (debt.minimumPayment || 0), 0);
    // Use a small tolerance for comparison to avoid floating point issues
    if (Math.abs((budget.minimums || 0) - totalDebtMinimums) > 0.01) {
      setBudget(prev => ({ ...prev, minimums: totalDebtMinimums }));
      debouncedUpdateBudget({ minimums: totalDebtMinimums });
    }
  }, [debts, budget.minimums]);

  const handleInputChange = (field: keyof typeof DEFAULT_BUDGET, value: string) => {
    const numericValue = parseFloat(value) || 0;
    if (numericValue < 0) return;
    
    const newBudget = { ...budget, [field]: numericValue };
    setBudget(newBudget);
    debouncedUpdateBudget({ [field]: numericValue });
  };

  const handleAddCustomCategory = () => {
    const newCategory = {
      id: crypto.randomUUID(),
      name: 'New Category',
      amount: 0
    };
    const updatedCategories = [...(budget.customCategories || []), newCategory];
    const newBudget = { ...budget, customCategories: updatedCategories };
    setBudget(newBudget);
    updateBudget({ customCategories: updatedCategories });
  };

  const handleRemoveCustomCategory = (id: string) => {
    const updatedCategories = (budget.customCategories || []).filter(cat => cat.id !== id);
    const newBudget = { ...budget, customCategories: updatedCategories };
    setBudget(newBudget);
    updateBudget({ customCategories: updatedCategories });
  };

  const handleCustomCategoryChange = (id: string, field: 'name' | 'amount', value: string) => {
    const updatedCategories = (budget.customCategories || []).map(cat => {
      if (cat.id === id) {
        return {
          ...cat,
          [field]: field === 'amount' ? (parseFloat(value) || 0) : sanitizeInput(value)
        };
      }
      return cat;
    });
    const newBudget = { ...budget, customCategories: updatedCategories };
    setBudget(newBudget);
    debouncedUpdateBudget({ customCategories: updatedCategories });
  };

  const totalEssentials = useMemo(() => budget.housing + budget.utilities + budget.insurance + budget.transportation + budget.minimums, [budget]);
  const totalCustomCategories = useMemo(() => (budget.customCategories || []).reduce((acc, cat) => acc + cat.amount, 0), [budget.customCategories]);
  
  const savingsMilestones = useMemo(() => milestones.filter(m => m.type === 'savings' && !m.completed), [milestones]);
  const totalSavingsAllocations = useMemo(() => savingsMilestones.reduce((acc, m) => acc + (m.monthlyAllocation || 0), 0), [savingsMilestones]);

  const totalLifestyle = useMemo(() => budget.food + budget.subscriptions + budget.fun + budget.emergencyFund + budget.buffer + totalCustomCategories + totalSavingsAllocations, [budget, totalCustomCategories, totalSavingsAllocations]);
  const totalExpenses = useMemo(() => totalEssentials + totalLifestyle, [totalEssentials, totalLifestyle]);
  const payoffPower = useMemo(() => budget.monthlyIncome - totalExpenses, [budget.monthlyIncome, totalExpenses]);

  // 50/30/20 Rule Calculations
  const needsFor503020 = totalEssentials;
  const wantsFor503020 = useMemo(() => budget.food + budget.subscriptions + budget.fun + totalCustomCategories, [budget, totalCustomCategories]);
  const savingsFor503020 = useMemo(() => budget.emergencyFund + budget.buffer + totalSavingsAllocations + Math.max(0, payoffPower), [budget, totalSavingsAllocations, payoffPower]);

  const chartData = useMemo(() => [
    { 
      name: 'Essentials', 
      value: totalEssentials, 
      color: isDark ? '#ffab05' : '#1e293b' 
    },
    { 
      name: 'Lifestyle', 
      value: totalLifestyle - totalSavingsAllocations, 
      color: isDark ? '#60a5fa' : '#3b82f6' 
    },
    { 
      name: 'Savings Goals', 
      value: totalSavingsAllocations, 
      color: isDark ? '#10b981' : '#059669' 
    }
  ].filter(item => item.value > 0), [totalEssentials, totalLifestyle, totalSavingsAllocations, isDark]);

  const status = useMemo(() => {
    if (budget.monthlyIncome === 0) return { color: 'gray', text: 'Enter your income to begin', icon: Info };
    if (totalEssentials > budget.monthlyIncome) return { color: 'red', text: 'Essentials exceed income. System at risk!', icon: AlertTriangle };
    if (totalExpenses > budget.monthlyIncome) return { color: 'yellow', text: 'Survival mode. No snowball power detected.', icon: TrendingUp };
    return { color: 'green', text: `System Optimal! You have ${formatCurrency(payoffPower)} available for your Debt Payoff.`, icon: CheckCircle2 };
  }, [budget.monthlyIncome, totalEssentials, totalExpenses, payoffPower]);

  const tip = useMemo(() => {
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
        const currentStats = calculatePayoffStats(debts, user?.settings.extraPayment || 0, milestones, user?.settings.payoffMethod);
        const plus10Stats = calculatePayoffStats(debts, (user?.settings.extraPayment || 0) + 10, milestones, user?.settings.payoffMethod);
        const monthsSaved = currentStats.estimatedMonthsLeft - plus10Stats.estimatedMonthsLeft;
        daysSaved = monthsSaved * 30;
      }

      return {
        level: 1,
        title: 'Optimization Tip',
        message: `Your Lifestyle bucket is looking healthy! Just a reminder: every $10 shifted from here to your Debt Payoff saves you about ${daysSaved > 0 ? daysSaved : '3'} days of debt.`,
        icon: TrendingUp,
        color: 'blue'
      };
    }

    return null;
  }, [budget, totalLifestyle, totalEssentials, debts, user?.settings.extraPayment, user?.settings.payoffMethod, milestones]);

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
            These amounts are meant to be averages and estimates, not exact amounts. Use them to map out your strategic "Debt Payoff Power."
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
              tooltip="Automatically synced from your Creditors list."
              status={getFieldStatus(budget.minimums, 0.2)}
              readOnly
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

            {/* Savings Goals */}
            {savingsMilestones.length > 0 && (
              <div className="pt-4 space-y-4">
                <p className="text-xs font-mono text-gray-500 uppercase tracking-widest flex items-center gap-2">
                  <TrendingUp className="w-3 h-3" />
                  Savings Goals Allocations
                </p>
                {savingsMilestones.map(m => (
                  <BudgetInput 
                    key={m.id}
                    label={m.title}
                    value={m.monthlyAllocation || 0}
                    onChange={(v) => updateMilestone(m.id, { monthlyAllocation: parseFloat(v) || 0 })}
                    tooltip={`Monthly contribution towards your "${m.title}" goal.`}
                    status="green"
                  />
                ))}
              </div>
            )}

            {/* Custom Categories */}
            {budget.customCategories?.map((cat) => (
              <CustomBudgetInput 
                key={cat.id}
                id={cat.id}
                name={cat.name}
                amount={cat.amount}
                onNameChange={(v) => handleCustomCategoryChange(cat.id, 'name', v)}
                onAmountChange={(v) => handleCustomCategoryChange(cat.id, 'amount', v)}
                onRemove={() => handleRemoveCustomCategory(cat.id)}
                status={getFieldStatus(cat.amount, 0.1)}
              />
            ))}

            <button
              onClick={handleAddCustomCategory}
              className="w-full py-4 border-2 border-dashed border-gray-200 dark:border-gray-800 rounded-2xl text-gray-400 hover:text-black dark:hover:text-white hover:border-black dark:hover:border-white transition-all flex items-center justify-center gap-2 font-medium"
            >
              <Plus className="w-4 h-4" />
              Add Custom Category
            </button>
          </div>
        </section>
      </div>

      {/* 50/30/20 Analysis Section */}
      <section>
        <BudgetRule503020 
          income={budget.monthlyIncome}
          needs={needsFor503020}
          wants={wantsFor503020}
          savings={savingsFor503020}
        />
      </section>

      {/* Payoff Strategy Calculator - Own Row */}
      <section className="space-y-6">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-purple-100 dark:bg-purple-900/20 rounded-lg">
            <Calculator className="w-5 h-5 text-purple-600 dark:text-purple-400" />
          </div>
          <h2 className="text-xl font-medium">Payoff Strategy Lab</h2>
        </div>
        <PayoffCalculator payoffPower={Math.max(0, payoffPower)} debts={debts} />
      </section>

      {/* Strategy Comparison Section */}
      <section>
        <StrategyComparison 
          debts={debts} 
          milestones={milestones} 
          extraPayment={user?.settings.extraPayment || 0} 
        />
      </section>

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
                      <p className="text-gray-400 leading-relaxed">Your income covers your essentials, but there's little to no room for lifestyle spending or debt payoff.</p>
                    </div>
                    <div className="space-y-1 pt-2 border-t border-white/10">
                      <p className="font-bold text-green-400">System Optimal</p>
                      <p className="text-gray-400 leading-relaxed">Your income covers all expenses with a surplus. This surplus is your "Debt Payoff Power" to accelerate debt freedom.</p>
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
                <p className="text-2xl font-medium">{formatCurrency(totalLifestyle - totalSavingsAllocations)}</p>
              </div>
              <div className="space-y-1 text-emerald-600 dark:text-emerald-400">
                <p className="text-xs font-mono opacity-60 uppercase">Savings Allocations</p>
                <p className="text-2xl font-medium">{formatCurrency(totalSavingsAllocations)}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-mono text-gray-400 uppercase">Total Expenses</p>
                <p className="text-2xl font-medium">{formatCurrency(totalExpenses)}</p>
              </div>

              <div className="pt-4 mt-4 border-t border-gray-100 dark:border-gray-800 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Zap className="w-4 h-4 text-purple-500" />
                    <p className="text-sm font-medium">Debt Payoff Boost</p>
                    <div className="group relative">
                      <HelpCircle className="w-3 h-3 text-gray-400 cursor-help" />
                      <div className="absolute bottom-full left-0 mb-2 w-64 p-3 bg-black text-white text-[10px] rounded-xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                        This is your "Extra Payment" set in your strategy. Any surplus you find in your budget can be directed here to speed up your debt payoff!
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-mono text-gray-400">Available Surplus: {formatCurrency(Math.max(0, payoffPower))}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <input 
                    type="range"
                    min="0"
                    max={Math.max(2000, (user?.settings.extraPayment || 0) + (payoffPower > 0 ? payoffPower : 500))}
                    step="10"
                    value={user?.settings.extraPayment || 0}
                    onChange={(e) => updateSettings({ extraPayment: parseFloat(e.target.value) || 0 })}
                    className="flex-1 accent-purple-500 h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full appearance-none cursor-pointer"
                  />
                  <div className="flex items-center gap-1 min-w-[100px] justify-end">
                    <span className="text-xs font-mono text-gray-400">$</span>
                    <input 
                      type="number"
                      value={user?.settings.extraPayment || 0}
                      onChange={(e) => updateSettings({ extraPayment: parseFloat(e.target.value) || 0 })}
                      className="w-16 bg-transparent text-sm font-medium border-b border-gray-200 focus:border-purple-500 outline-none p-1 text-right"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="h-64 w-full">
            {totalExpenses > 0 ? (
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                <PieChart key={isDark ? 'dark' : 'light'}>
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
                      backgroundColor: isDark ? '#1f2937' : '#ffffff', 
                      color: isDark ? '#ffffff' : '#000000',
                      borderRadius: '12px', 
                      border: 'none', 
                      boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' 
                    }}
                    itemStyle={{
                      color: isDark ? '#ffffff' : '#000000'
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

      {/* Spending Trends Section */}
      <section className="space-y-8">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-gray-100 dark:bg-gray-800 rounded-lg">
            <BarChart3 className="w-5 h-5 text-black dark:text-white" />
          </div>
          <h2 className="text-xl font-medium">Spending Trends</h2>
        </div>

        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-8 rounded-3xl shadow-sm space-y-6">
          <div className="flex justify-between items-center">
            <div className="space-y-1">
              <p className="text-xs font-mono text-gray-400 uppercase">Last 6 Months</p>
              <p className="text-sm text-gray-500">Tracking your estimated allocations for key lifestyle categories.</p>
            </div>
            <button
              onClick={downloadCSV}
              disabled={history.length === 0}
              className="flex items-center gap-2 px-4 py-2 bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400 rounded-xl transition-colors text-xs font-mono uppercase tracking-widest font-bold disabled:opacity-50 disabled:cursor-not-allowed border border-gray-100 dark:border-gray-800"
            >
              <Download className="w-3.5 h-3.5" />
              Download Data
            </button>
          </div>

          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
              <BarChart data={history} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#374151' : '#f3f4f6'} vertical={false} />
                <XAxis 
                  dataKey="month" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: isDark ? '#9ca3af' : '#6b7280', fontSize: 12 }}
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: isDark ? '#9ca3af' : '#6b7280', fontSize: 12 }}
                  tickFormatter={(value) => `$${value}`}
                />
                <Tooltip 
                  cursor={{ fill: isDark ? '#1f2937' : '#f9fafb' }}
                  contentStyle={{ 
                    backgroundColor: isDark ? '#111827' : '#ffffff',
                    border: 'none',
                    borderRadius: '12px',
                    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                    color: isDark ? '#ffffff' : '#000000'
                  }}
                  itemStyle={{ fontSize: '12px', fontWeight: '500' }}
                />
                <Legend 
                  verticalAlign="top" 
                  align="right" 
                  iconType="circle"
                  wrapperStyle={{ paddingBottom: '20px', fontSize: '12px' }}
                />
                <Bar dataKey="Food" fill="#3b82f6" radius={[4, 4, 0, 0]} barSize={20} />
                <Bar dataKey="Subscriptions" fill="#8b5cf6" radius={[4, 4, 0, 0]} barSize={20} />
                <Bar dataKey="Fun" fill="#ec4899" radius={[4, 4, 0, 0]} barSize={20} />
                
                {/* Dynamic bars for custom categories */}
                {history.length > 0 && Object.keys(history[0])
                  .filter(key => !['month', 'Food', 'Subscriptions', 'Fun'].includes(key))
                  .map((key, index) => (
                    <Bar 
                      key={key} 
                      dataKey={key} 
                      fill={['#10b981', '#f59e0b', '#6366f1', '#f43f5e'][index % 4]} 
                      radius={[4, 4, 0, 0]} 
                      barSize={20} 
                    />
                  ))
                }
              </BarChart>
            </ResponsiveContainer>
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
      <footer className="fixed bottom-0 left-0 right-0 bg-white dark:bg-black border-t border-gray-100 dark:border-gray-800 p-6 z-30 shadow-[0_-10px_40px_-15px_rgba(0,0,0,0.1)]">
        <div className="max-w-4xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gray-100 dark:bg-gray-800 rounded-lg text-black dark:text-white">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] font-mono uppercase tracking-widest opacity-60 text-gray-500">Potential Debt Payoff Power</p>
              <p className="text-2xl font-bold text-black dark:text-white">{formatCurrency(Math.max(0, payoffPower))}</p>
            </div>
          </div>
          <div className="text-right hidden md:block">
            <p className="text-[10px] font-mono uppercase tracking-widest opacity-60 text-gray-500">Monthly Income</p>
            <p className="text-lg font-medium text-black dark:text-white">{formatCurrency(budget.monthlyIncome)}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

function CustomBudgetInput({ 
  id,
  name, 
  amount, 
  onNameChange,
  onAmountChange,
  onRemove,
  status = 'default'
}: { 
  id: string;
  name: string; 
  amount: number; 
  onNameChange: (v: string) => void;
  onAmountChange: (v: string) => void;
  onRemove: () => void;
  status?: 'default' | 'green' | 'yellow' | 'red';
}) {
  return (
    <div className="space-y-2 group relative">
      <div className="flex items-center justify-between">
        <input 
          type="text"
          value={name}
          onChange={(e) => onNameChange(e.target.value)}
          className="text-sm font-medium text-gray-700 dark:text-gray-300 bg-transparent border-none outline-none focus:ring-1 focus:ring-blue-500 rounded px-1 -ml-1 w-full"
          placeholder="Category Name"
        />
        <button 
          onClick={onRemove}
          className="p-1 text-gray-400 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
      <div className={cn(
        "relative flex items-center rounded-2xl border transition-all",
        status === 'green' ? "bg-green-50 dark:bg-green-900/10 border-green-200 dark:border-green-800 focus-within:border-green-500" :
        status === 'yellow' ? "bg-yellow-50 dark:bg-yellow-900/10 border-yellow-200 dark:border-yellow-800 focus-within:border-yellow-500" :
        status === 'red' ? "bg-red-50 dark:bg-red-900/10 border-red-200 dark:border-red-800 focus-within:border-red-500" :
        "bg-gray-50 dark:bg-gray-800/50 border-gray-100 dark:border-gray-800 focus-within:border-black dark:focus-within:border-white"
      )}>
        <DollarSign className={cn(
          "absolute left-4 w-4 h-4",
          status === 'green' ? "text-green-500" :
          status === 'yellow' ? "text-yellow-500" :
          status === 'red' ? "text-red-500" :
          "text-gray-400"
        )} />
        <input 
          type="number" 
          value={amount || ''} 
          onChange={(e) => onAmountChange(e.target.value)}
          placeholder="0.00"
          className="w-full bg-transparent py-4 pl-11 pr-4 text-lg font-medium outline-none text-black dark:text-white"
        />
      </div>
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
  status = 'default',
  readOnly = false
}: { 
  label: string; 
  value: number; 
  onChange: (v: string) => void; 
  icon?: any;
  highlight?: boolean;
  tooltip?: string;
  status?: 'default' | 'green' | 'yellow' | 'red';
  readOnly?: boolean;
}) {
  return (
    <div className="space-y-2 group">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-2">
          {label}
          {readOnly && (
            <span className="text-[10px] bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 px-1.5 py-0.5 rounded font-mono uppercase tracking-tighter">Synced</span>
          )}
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
        highlight ? "bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800 focus-within:border-blue-500" : 
        status === 'green' ? "bg-green-50 dark:bg-green-900/10 border-green-200 dark:border-green-800 focus-within:border-green-500" :
        status === 'yellow' ? "bg-yellow-50 dark:bg-yellow-900/10 border-yellow-200 dark:border-yellow-800 focus-within:border-yellow-500" :
        status === 'red' ? "bg-red-50 dark:bg-red-900/10 border-red-200 dark:border-red-800 focus-within:border-red-500" :
        "bg-gray-50 dark:bg-gray-800/50 border-gray-100 dark:border-gray-800 focus-within:border-black dark:focus-within:border-white",
        readOnly && "opacity-80"
      )}>
        <Icon className={cn(
          "absolute left-4 w-4 h-4",
          highlight ? "text-blue-600 dark:text-blue-400" : 
          status === 'green' ? "text-green-500" :
          status === 'yellow' ? "text-yellow-500" :
          status === 'red' ? "text-red-500" :
          "text-gray-400"
        )} />
        <input 
          type="number" 
          value={value || ''} 
          onChange={(e) => !readOnly && onChange(e.target.value)}
          readOnly={readOnly}
          placeholder="0.00"
          className={cn(
            "w-full bg-transparent py-4 pl-11 pr-4 text-lg font-medium outline-none",
            highlight ? "text-blue-700 dark:text-blue-300 placeholder:text-blue-300 dark:placeholder:text-blue-700" : "text-black dark:text-white",
            readOnly && "cursor-default"
          )}
        />
      </div>
    </div>
  );
}

function StrategyComparison({ debts, milestones, extraPayment }: { debts: any[], milestones: any[], extraPayment: number }) {
  const snowballStats = calculatePayoffStats(debts, extraPayment, milestones, 'snowball');
  const avalancheStats = calculatePayoffStats(debts, extraPayment, milestones, 'avalanche');

  const snowballInterest = snowballStats.projection[snowballStats.projection.length - 1]?.totalInterestPaid || 0;
  const avalancheInterest = avalancheStats.projection[avalancheStats.projection.length - 1]?.totalInterestPaid || 0;

  const interestDifference = Math.abs(snowballInterest - avalancheInterest);
  const monthsDifference = Math.abs(snowballStats.estimatedMonthsLeft - avalancheStats.estimatedMonthsLeft);

  const winner = avalancheInterest < snowballInterest ? 'Avalanche' : 'Snowball';

  if (debts.length === 0) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2 bg-blue-100 dark:bg-blue-900/20 rounded-lg">
          <BarChart3 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
        </div>
        <h2 className="text-xl font-medium">Strategy Comparison</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Snowball Card */}
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-6 rounded-3xl space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-blue-100 dark:bg-blue-900/40 rounded-lg">
                <TrendingUp className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              </div>
              <h3 className="font-medium">Snowball</h3>
            </div>
            {winner === 'Snowball' && interestDifference > 0 && (
              <span className="text-[10px] bg-green-100 dark:bg-green-900/40 text-green-600 dark:text-green-400 px-2 py-0.5 rounded-full font-bold uppercase">Cheaper</span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <p className="text-[10px] font-mono text-gray-400 uppercase">Total Interest</p>
              <p className="text-lg font-bold">{formatCurrency(snowballInterest)}</p>
            </div>
            <div className="space-y-1">
              <p className="text-[10px] font-mono text-gray-400 uppercase">Payoff Time</p>
              <p className="text-lg font-bold">{snowballStats.estimatedMonthsLeft} months</p>
            </div>
          </div>
        </div>

        {/* Avalanche Card */}
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-6 rounded-3xl space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-purple-100 dark:bg-purple-900/40 rounded-lg">
                <Zap className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              </div>
              <h3 className="font-medium">Avalanche</h3>
            </div>
            {winner === 'Avalanche' && interestDifference > 0 && (
              <span className="text-[10px] bg-green-100 dark:bg-green-900/40 text-green-600 dark:text-green-400 px-2 py-0.5 rounded-full font-bold uppercase">Cheaper</span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <p className="text-[10px] font-mono text-gray-400 uppercase">Total Interest</p>
              <p className="text-lg font-bold">{formatCurrency(avalancheInterest)}</p>
            </div>
            <div className="space-y-1">
              <p className="text-[10px] font-mono text-gray-400 uppercase">Payoff Time</p>
              <p className="text-lg font-bold">{avalancheStats.estimatedMonthsLeft} months</p>
            </div>
          </div>
        </div>

        {/* Comparison Insight */}
        <div className="md:col-span-2 p-6 bg-blue-50 dark:bg-blue-900/10 rounded-3xl border border-blue-100 dark:border-blue-900/20 flex items-start gap-4">
          <div className="p-2 bg-blue-100 dark:bg-blue-900/40 rounded-xl shrink-0">
            <Info className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="space-y-1">
            <h4 className="font-medium text-blue-900 dark:text-blue-100">Strategy Insight</h4>
            <p className="text-sm text-blue-700 dark:text-blue-300 leading-relaxed">
              {interestDifference > 0 ? (
                <>The <span className="font-bold">{winner}</span> method is the most cost-effective, saving you <span className="font-bold text-emerald-600 dark:text-emerald-400">{formatCurrency(interestDifference)}</span> in total interest.</>
              ) : (
                <>Both methods result in the same total interest paid.</>
              )}
              {monthsDifference > 0 ? (
                <> It also finishes <span className="font-bold">{monthsDifference} months</span> {avalancheStats.estimatedMonthsLeft < snowballStats.estimatedMonthsLeft ? 'sooner' : 'later'} than the {winner === 'Avalanche' ? 'Snowball' : 'Avalanche'} method.</>
              ) : (
                <> Both methods result in the same payoff timeline of <span className="font-bold">{snowballStats.estimatedMonthsLeft} months</span>.</>
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function PayoffCalculator({ payoffPower, debts }: { payoffPower: number, debts: any[] }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isCalculating, setIsCalculating] = useState(false);
  const [selectedDebtId, setSelectedDebtId] = useState<string>('');
  const [input, setInput] = useState({
    balance: '',
    apr: '',
    minPayment: ''
  });

  const handleDebtSelect = (id: string) => {
    setSelectedDebtId(id);
    if (id === 'new' || id === '') {
      setInput({
        balance: '',
        apr: '',
        minPayment: ''
      });
    } else {
      const debt = debts.find(d => d.id === id);
      if (debt) {
        setInput({
          balance: debt.currentBalance.toString(),
          apr: debt.apr.toString(),
          minPayment: debt.minimumPayment.toString()
        });
      }
    }
  };

  const handleReset = () => {
    setSelectedDebtId('');
    setInput({
      balance: '',
      apr: '',
      minPayment: ''
    });
  };

  // Simulate calculation delay for visual feedback when inputs change
  useEffect(() => {
    if (input.balance || input.apr || input.minPayment) {
      setIsCalculating(true);
      const timer = setTimeout(() => setIsCalculating(false), 400);
      return () => clearTimeout(timer);
    }
  }, [input]);

  const calculate = () => {
    const balance = parseFloat(input.balance) || 0;
    const apr = parseFloat(input.apr) || 0;
    const minPayment = parseFloat(input.minPayment) || 0;

    if (balance <= 0 || apr < 0 || minPayment < 0) return null;

    let currentBalance = balance;
    let months = 0;
    let totalInterest = 0;
    const monthlyApr = apr / 100 / 12;
    const totalPayment = minPayment + payoffPower;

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
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-mono text-gray-500 uppercase tracking-widest">Select Existing Debt</label>
                <select 
                  value={selectedDebtId}
                  onChange={e => handleDebtSelect(e.target.value)}
                  className="w-full bg-gray-50 dark:bg-black border border-gray-100 dark:border-gray-800 p-2 rounded-lg text-sm outline-none focus:border-black dark:focus:border-white appearance-none cursor-pointer"
                >
                  <option value="">-- Select a Debt --</option>
                  <option value="new">Enter New Debt Manually</option>
                  {debts.map(debt => (
                    <option key={debt.id} value={debt.id}>{debt.creditorName}</option>
                  ))}
                </select>
              </div>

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
          </div>

          <div className="flex justify-end">
              <button 
                onClick={handleReset}
                className="flex items-center gap-1.5 text-[10px] font-mono text-gray-400 hover:text-black dark:hover:text-white uppercase tracking-widest transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                Reset Calculator
              </button>
            </div>

            <div className="p-4 bg-black dark:bg-white text-white dark:text-black rounded-xl space-y-4 relative overflow-hidden">
              {isCalculating && (
                <div className="absolute inset-0 bg-black/20 dark:bg-white/20 backdrop-blur-[1px] flex items-center justify-center z-10">
                  <Loader2 className="w-6 h-6 animate-spin opacity-60" />
                </div>
              )}
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-mono opacity-60 uppercase tracking-widest">Debt Payoff Power Applied</span>
                <span className="font-medium text-sm">{formatCurrency(payoffPower)}</span>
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
