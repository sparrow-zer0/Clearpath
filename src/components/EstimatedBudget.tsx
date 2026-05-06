import React, { useState, useEffect, useMemo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { DollarSign, ShieldCheck, Zap, Heart, Info, AlertTriangle, CheckCircle2, TrendingUp, HelpCircle, Calculator, ChevronUp, ChevronDown, RotateCcw, Loader2, BarChart3, Download, Plus, Trash2, Settings } from 'lucide-react';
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

  const [isModalOpen, setIsModalOpen] = useState(false);

  // 50/30/20 Rule Calculations
  const needsFor503020 = totalEssentials;
  const wantsFor503020 = useMemo(() => budget.food + budget.subscriptions + budget.fun + totalCustomCategories, [budget, totalCustomCategories]);
  const savingsFor503020 = useMemo(() => budget.emergencyFund + budget.buffer + totalSavingsAllocations + Math.max(0, payoffPower), [budget, totalSavingsAllocations, payoffPower]);

  const needsPercent = budget.monthlyIncome > 0 ? Math.round((needsFor503020 / budget.monthlyIncome) * 100) : 0;
  const wantsPercent = budget.monthlyIncome > 0 ? Math.round((wantsFor503020 / budget.monthlyIncome) * 100) : 0;
  const savingsPercent = budget.monthlyIncome > 0 ? Math.round((savingsFor503020 / budget.monthlyIncome) * 100) : 0;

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
    <div className="max-w-6xl mx-auto px-4 md:px-8 py-10 md:py-16 space-y-16 pb-32">
      {/* Header & Catalyst Action */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 border-b border-border pb-10">
        <div className="space-y-2">
          <h1 className="text-4xl md:text-5xl font-display font-medium text-foreground tracking-tight">Clearpath Sanctuary</h1>
          <p className="text-muted-foreground max-w-xl text-pretty leading-relaxed">
            Your budget isn't a restriction—it's your strategy for absolute freedom. Refine your allocations to accelerate your payoff velocity.
          </p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="group flex items-center gap-3 bg-primary text-primary-foreground px-8 py-4 rounded-full font-bold text-sm shadow-xl shadow-primary/20 hover:scale-105 active:scale-95 transition-all focus-ring"
        >
          <Settings className="w-4 h-4" />
          Manage Budget Inputs
        </button>
      </header>

      {/* 50/30/20 Pillar Dashboard */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-card border border-border rounded-[2.5rem] p-10 space-y-6 shadow-sm hover:shadow-md transition-all relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity">
            <ShieldCheck className="w-24 h-24 rotate-12" />
          </div>
          <div className="space-y-1 relative z-10">
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest italic">Pillar One</p>
            <h3 className="text-xl font-display font-medium text-foreground">Essentials (50%)</h3>
          </div>
          <div className="space-y-2 relative z-10">
            <p className="text-5xl font-display font-bold text-foreground tabular-nums tracking-tighter">
              {needsPercent}<span className="text-2xl text-primary">%</span>
            </p>
            <p className="text-xs font-medium text-muted-foreground">Target allocation for core survival.</p>
          </div>
          <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden relative z-10">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, needsPercent)}%` }}
              className="h-full bg-primary rounded-full shadow-[0_0_8px_rgba(var(--primary),0.3)]"
            />
          </div>
        </div>

        <div className="bg-card border border-border rounded-[2.5rem] p-10 space-y-6 shadow-sm hover:shadow-md transition-all relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity">
            <Heart className="w-24 h-24 rotate-12" />
          </div>
          <div className="space-y-1 relative z-10">
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest italic">Pillar Two</p>
            <h3 className="text-xl font-display font-medium text-foreground">Lifestyle (30%)</h3>
          </div>
          <div className="space-y-2 relative z-10">
            <p className="text-5xl font-display font-bold text-foreground tabular-nums tracking-tighter">
              {wantsPercent}<span className="text-2xl text-primary">%</span>
            </p>
            <p className="text-xs font-medium text-muted-foreground">Guilt-free joy and cultural fuel.</p>
          </div>
          <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden relative z-10">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, wantsPercent)}%` }}
              className="h-full bg-primary rounded-full shadow-[0_0_8px_rgba(var(--primary),0.3)]"
            />
          </div>
        </div>

        <div className="bg-card border border-border rounded-[2.5rem] p-10 space-y-6 shadow-sm hover:shadow-md transition-all relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity">
            <TrendingUp className="w-24 h-24 rotate-12" />
          </div>
          <div className="space-y-1 relative z-10">
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest italic">Pillar Three</p>
            <h3 className="text-xl font-display font-medium text-foreground">Savings (20%)</h3>
          </div>
          <div className="space-y-2 relative z-10">
            <p className="text-5xl font-display font-bold text-foreground tabular-nums tracking-tighter">
              {savingsPercent}<span className="text-2xl text-primary">%</span>
            </p>
            <p className="text-xs font-medium text-muted-foreground">The velocity of your future freedom.</p>
          </div>
          <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden relative z-10">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, savingsPercent)}%` }}
              className="h-full bg-primary rounded-full shadow-[0_0_8px_rgba(var(--primary),0.3)]"
            />
          </div>
        </div>
      </section>

      {/* Net Flow Hero */}
      <section className="bg-card border border-primary/30 rounded-[3rem] p-12 shadow-xl shadow-primary/5 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-1/3 h-full bg-primary/5 -skew-x-12 translate-x-12" />
        
        <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <div className="space-y-8">
            <div className="space-y-2">
              <h2 className="text-3xl font-display font-bold tracking-tight text-foreground">Monthly Net Flow</h2>
              <p className="text-sm text-muted-foreground">A snapshot of your current operating efficiency.</p>
            </div>
            
            <div className="grid grid-cols-2 gap-x-12 gap-y-8">
              <div className="space-y-1">
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest underline decoration-primary/30 underline-offset-4">Total Income</p>
                <p className="text-3xl font-display font-bold text-foreground tabular-nums tracking-tight">
                  {formatCurrency(budget.monthlyIncome)}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest underline decoration-destructive/30 underline-offset-4">Total Expenses</p>
                <p className="text-3xl font-display font-bold text-foreground tabular-nums tracking-tight">
                  {formatCurrency(totalExpenses)}
                </p>
              </div>
            </div>

            <div className={cn(
              "p-6 rounded-[2rem] border flex items-center justify-between transition-all",
              payoffPower > 0 
                ? "bg-primary/10 border-primary/20" 
                : "bg-destructive/10 border-destructive/20"
            )}>
              <div className="space-y-1">
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Surplus Power</p>
                <p className={cn("text-4xl font-display font-bold tabular-nums", payoffPower > 0 ? "text-primary" : "text-destructive")}>
                  {formatCurrency(Math.max(0, payoffPower))}
                </p>
              </div>
              <div className={cn("h-16 w-16 rounded-2xl flex items-center justify-center shrink-0", payoffPower > 0 ? "bg-primary text-primary-foreground shadow-lg" : "bg-destructive text-white shadow-lg")}>
                {payoffPower > 0 ? <Zap className="w-8 h-8" /> : <AlertTriangle className="w-8 h-8" />}
              </div>
            </div>
          </div>

          <div className="bg-secondary/30 rounded-[2.5rem] p-10 border border-border/50 relative overflow-hidden">
             <div className="h-[220px] w-full relative">
               <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-10">
                  <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest leading-none mb-1">Efficiency</p>
                  <p className="text-2xl font-display font-bold text-foreground leading-none">
                    {budget.monthlyIncome > 0 ? Math.round((totalExpenses / budget.monthlyIncome) * 100) : 0}%
                  </p>
               </div>
               <ResponsiveContainer width="100%" height="100%">
                  <PieChart md-role="Efficiency Chart">
                    <Pie
                      data={chartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={8}
                      dataKey="value"
                    >
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                      ))}
                    </Pie>
                    <Tooltip 
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          return (
                            <div className="bg-background border border-border p-3 rounded-xl shadow-xl text-[10px] font-bold uppercase tracking-widest tabular-nums">
                              <p className="text-foreground">{payload[0].name}: {formatCurrency(payload[0].value as number)}</p>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                  </PieChart>
               </ResponsiveContainer>
             </div>
             
             {/* Legend or sub-stats could go here if needed, but keeping it clean */}
             <div className="mt-4 flex justify-center gap-6">
                {chartData.map((item, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">{item.name}</span>
                  </div>
                ))}
             </div>
          </div>
        </div>
      </section>

      {/* Analysis Section Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        {/* Spending Trends Card */}
        <div className="bg-card border border-border rounded-[2.5rem] p-10 space-y-10 shadow-card">
          <div className="flex justify-between items-center">
            <div className="space-y-1">
              <h3 className="text-xl font-display font-medium text-foreground tracking-tight">Spending Trends</h3>
              <p className="text-xs text-muted-foreground uppercase font-bold tracking-widest">Historic Flux</p>
            </div>
            <button 
                onClick={downloadCSV}
                className="p-3 bg-secondary rounded-2xl text-foreground hover:bg-secondary/80 transition-all shadow-sm"
              >
              <Download className="w-5 h-5" />
            </button>
          </div>

          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={history}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis 
                  dataKey="month" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10, fontWeight: 700 }}
                  dy={10}
                />
                <YAxis hide />
                <Tooltip 
                  cursor={{ fill: 'hsl(var(--secondary))', opacity: 0.4 }}
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--background))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '16px',
                    boxShadow: 'var(--shadow-float)',
                  }}
                />
                <Bar dataKey="Food" fill="hsl(var(--chart-1))" radius={[5, 5, 0, 0]} />
                <Bar dataKey="Fun" fill="hsl(var(--chart-2))" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Deep Dive Card */}
        <div className="bg-card border border-border rounded-[2.5rem] p-10 space-y-10 shadow-card">
          <div className="space-y-1">
            <h3 className="text-xl font-display font-medium text-foreground tracking-tight">Operational Breakdown</h3>
            <p className="text-xs text-muted-foreground uppercase font-bold tracking-widest">Density Analysis</p>
          </div>

          <div className="space-y-8">
             <div className="space-y-4">
                <div className="flex justify-between items-end">
                   <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest italic">Essential Focus</p>
                   <span className="text-xs font-bold text-foreground tabular-nums">{formatCurrency(totalEssentials)}</span>
                </div>
                <div className="h-1 w-full bg-secondary rounded-full overflow-hidden">
                   <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${(totalEssentials/totalExpenses)*100}%` }}
                    className="h-full bg-primary rounded-full"
                   />
                </div>
             </div>

             <div className="space-y-4">
                <div className="flex justify-between items-end">
                   <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest italic">Lifestyle Focus</p>
                   <span className="text-xs font-bold text-foreground tabular-nums">{formatCurrency(totalLifestyle)}</span>
                </div>
                <div className="h-1 w-full bg-secondary rounded-full overflow-hidden">
                   <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${(totalLifestyle/totalExpenses)*100}%` }}
                    className="h-full bg-primary/40 rounded-full"
                   />
                </div>
             </div>

             <div className="grid grid-cols-1 gap-4 pt-4">
                {[
                  { label: 'Housing', val: budget.housing },
                  { label: 'Food', val: budget.food },
                  { label: 'Minimums', val: budget.minimums }
                ].map((item, i) => (
                  <div key={i} className="flex justify-between items-center bg-secondary/20 p-4 rounded-3xl border border-border/30">
                    <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest">{item.label}</span>
                    <span className="text-sm font-bold text-foreground tabular-nums">{formatCurrency(item.val)}</span>
                  </div>
                ))}
             </div>
          </div>
        </div>
      </section>

      {/* Payoff Strategy Lab Card */}
      <section className="grid grid-cols-1 gap-12">
        <div className="bg-card border border-border rounded-[3rem] p-12 shadow-card space-y-10">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
              <Calculator className="w-6 h-6" />
            </div>
            <h2 className="text-2xl font-display font-medium text-foreground tracking-tight">Payoff Strategy Engine</h2>
          </div>
          <PayoffCalculator payoffPower={Math.max(0, payoffPower)} debts={debts} />
        </div>
      </section>

      {/* Manage Inputs Modal Overlay */}
      <AnimatePresence>
        {isModalOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="fixed inset-0 bg-background/90 backdrop-blur-md z-[60]"
            />
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              className="fixed right-0 top-0 bottom-0 w-full max-w-xl bg-card border-l border-border z-[70] shadow-2xl p-12 overflow-y-auto"
            >
              <div className="space-y-12">
                <header className="flex justify-between items-start">
                  <div className="space-y-2">
                    <h2 className="text-4xl font-display font-medium text-foreground tracking-tight">Manage Ledger</h2>
                    <p className="text-muted-foreground">Adjust your baseline numbers to refine your strategy.</p>
                  </div>
                  <button 
                    onClick={() => setIsModalOpen(false)}
                    className="p-3 bg-secondary rounded-full hover:bg-secondary/80 transition-all"
                  >
                    <Plus className="w-6 h-6 rotate-45" />
                  </button>
                </header>

                <div className="space-y-12 pb-12">
                  {/* Group 1: Essentials */}
                  <section className="space-y-8">
                    <h3 className="text-xs font-bold text-primary uppercase tracking-[0.2em] italic border-b border-border pb-4">Essentials (50% Pillar)</h3>
                    <div className="space-y-6">
                      <BudgetInput label="Monthly Income" value={budget.monthlyIncome} onChange={(v) => handleInputChange('monthlyIncome', v)} icon={DollarSign} highlight />
                      <BudgetInput label="Housing" value={budget.housing} onChange={(v) => handleInputChange('housing', v)} />
                      <BudgetInput label="Utilities" value={budget.utilities} onChange={(v) => handleInputChange('utilities', v)} />
                      <BudgetInput label="Insurance" value={budget.insurance} onChange={(v) => handleInputChange('insurance', v)} />
                      <BudgetInput label="Transportation" value={budget.transportation} onChange={(v) => handleInputChange('transportation', v)} />
                      <BudgetInput label="Minimums" value={budget.minimums} onChange={(v) => handleInputChange('minimums', v)} readOnly />
                    </div>
                  </section>

                  {/* Group 2: Lifestyle */}
                  <section className="space-y-8">
                    <h3 className="text-xs font-bold text-primary uppercase tracking-[0.2em] italic border-b border-border pb-4">Lifestyle (30% Pillar)</h3>
                    <div className="space-y-6">
                      <BudgetInput label="Food" value={budget.food} onChange={(v) => handleInputChange('food', v)} />
                      <BudgetInput label="Subscriptions" value={budget.subscriptions} onChange={(v) => handleInputChange('subscriptions', v)} />
                      <BudgetInput label="Fun" value={budget.fun} onChange={(v) => handleInputChange('fun', v)} />
                      <BudgetInput label="Emergency Fund" value={budget.emergencyFund} onChange={(v) => handleInputChange('emergencyFund', v)} />
                      <BudgetInput label="The Buffer" value={budget.buffer} onChange={(v) => handleInputChange('buffer', v)} />
                      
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
                        />
                      ))}

                      <button
                        onClick={handleAddCustomCategory}
                        className="w-full py-5 border-2 border-dashed border-border rounded-[2rem] text-muted-foreground hover:text-foreground hover:border-primary/50 transition-all flex items-center justify-center gap-3 font-bold text-xs uppercase tracking-widest"
                      >
                        <Plus className="w-4 h-4" />
                        Add Custom Category
                      </button>
                    </div>
                  </section>
                </div>

                <div className="sticky bottom-0 bg-card pt-8 border-t border-border mt-auto">
                   <button 
                    onClick={() => setIsModalOpen(false)}
                    className="w-full py-6 bg-primary text-primary-foreground font-bold rounded-2xl shadow-xl shadow-primary/20"
                   >
                     Apply Ledger Settings
                   </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Persistence Tracker */}
      <footer className="fixed bottom-0 left-0 right-0 bg-background/80 backdrop-blur-xl border-t border-border p-8 z-30 flex justify-center translate-y-2">
        <div className="flex items-center gap-12 tabular-nums">
           <div className="flex flex-col items-center">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest italic mb-1">Income</span>
              <span className="text-xl font-display font-medium text-foreground">{formatCurrency(budget.monthlyIncome)}</span>
           </div>
           <div className="h-10 w-px bg-border group" />
           <div className="flex flex-col items-center">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest italic mb-1">Expenses</span>
              <span className="text-xl font-display font-medium text-foreground">{formatCurrency(totalExpenses)}</span>
           </div>
           <div className="h-10 w-px bg-border group" />
           <div className="flex flex-col items-center">
              <span className="text-[10px] font-bold text-primary uppercase tracking-widest italic mb-1">Net Surplus</span>
              <span className="text-xl font-display font-bold text-primary underline decoration-primary/30 underline-offset-8">
                {formatCurrency(Math.max(0, payoffPower))}
              </span>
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
    <div className="space-y-4 group relative">
      <div className="flex items-center justify-between">
        <input 
          type="text"
          value={name}
          onChange={(e) => onNameChange(e.target.value)}
          className="text-sm font-bold text-muted-foreground bg-transparent border-none outline-none focus:ring-1 focus:ring-primary rounded px-1 -ml-1 w-full uppercase tracking-widest"
          placeholder="Category Name"
        />
        <button 
          onClick={onRemove}
          className="p-1 text-muted-foreground hover:text-destructive transition-colors opacity-0 group-hover:opacity-100"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
      <div className={cn(
        "relative flex items-center rounded-2xl border transition-all focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background",
        status === 'green' ? "bg-green-50 dark:bg-green-900/10 border-green-200 dark:border-green-800" :
        status === 'yellow' ? "bg-yellow-50 dark:bg-yellow-900/10 border-yellow-200 dark:border-yellow-800" :
        status === 'red' ? "bg-red-50 dark:bg-red-900/10 border-red-200 dark:border-red-800" :
        "bg-secondary/50 border-border"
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
        "relative flex items-center rounded-2xl border transition-all focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background",
        highlight ? "bg-primary/5 border-primary/20" : 
        status === 'green' ? "bg-green-50 dark:bg-green-900/10 border-green-200 dark:border-green-800" :
        status === 'yellow' ? "bg-yellow-50 dark:bg-yellow-900/10 border-yellow-200 dark:border-yellow-800" :
        status === 'red' ? "bg-red-50 dark:bg-red-900/10 border-red-200 dark:border-red-800" :
        "bg-secondary/50 border-border",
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
