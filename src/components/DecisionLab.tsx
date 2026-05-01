import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Brain, ChevronRight, ChevronLeft, CheckCircle2, AlertCircle, ShoppingBag, Heart, ShieldCheck, Clock, TrendingUp, DollarSign as DollarIcon, ArrowRight, Zap, Target } from 'lucide-react';
import { cn, formatCurrency } from '../lib/utils';
import { useDebt } from './DebtContext';
import { useAuth } from './AuthContext';
import { calculatePayoffStats } from '../services/calculationEngine';
import { Button } from './ui/button';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  Area,
  AreaChart,
  ReferenceLine,
  Label,
  BarChart,
  Bar,
  Cell
} from 'recharts';

interface Question {
  id: number;
  title: string;
  description: string;
  icon: React.ReactNode;
  options: {
    label: string;
    value: 'positive' | 'negative' | 'neutral';
    impact: string;
    weight?: number;
  }[];
}

const QUESTIONS: Question[] = [
  {
    id: 1,
    title: "Need vs. Want",
    description: "Is this a genuine necessity or a desired luxury?",
    icon: <ShoppingBag className="w-6 h-6 text-emerald-500" />,
    options: [
      { label: "This is a genuine need", value: 'positive', impact: "Genuine needs are essential for health, safety, or basic living." },
      { label: "This is a want", value: 'negative', impact: "Wants are desires that can often be delayed or reconsidered.", weight: -2 },
      { label: "It's a 'need' for a goal", value: 'neutral', impact: "Be honest: is it a need for survival or a need for a specific ambition?" }
    ]
  },
  {
    id: 2,
    title: "Utility & Redundancy",
    description: "Do you already own something that serves this exact purpose?",
    icon: <ShieldCheck className="w-6 h-6 text-blue-500" />,
    options: [
      { label: "Yes, I have something similar", value: 'negative', impact: "This might be a redundant purchase. Consider if your current item is truly failing." },
      { label: "No, this is a unique need", value: 'positive', impact: "Unique utility often justifies a purchase if the need is real." },
      { label: "It replaces a broken item", value: 'neutral', impact: "Replacement is necessary. Ensure the new item is durable to prevent future replacement costs." }
    ]
  },
  {
    id: 3,
    title: "Future Prevention",
    description: "Will this purchase prevent a more expensive problem later?",
    icon: <AlertCircle className="w-6 h-6 text-orange-500" />,
    options: [
      { label: "Yes, it's preventative maintenance", value: 'positive', impact: "Spending now to save later is a smart financial move." },
      { label: "No, it's purely for now", value: 'neutral', impact: "Purely current utility doesn't mean it's bad, just less 'strategic'." },
      { label: "It might actually cause more costs", value: 'negative', impact: "Be careful of 'lifestyle creep' or high-maintenance items." }
    ]
  },
  {
    id: 4,
    title: "Emotional Context",
    description: "Is this a one-time treat or a recurring impulse?",
    icon: <Heart className="w-6 h-6 text-pink-500" />,
    options: [
      { label: "A planned reward for a milestone", value: 'positive', impact: "Intentional treats are healthy for long-term motivation." },
      { label: "I'm feeling stressed/bored right now", value: 'negative', impact: "Retail therapy is a temporary fix for a deeper emotional need.", weight: -2 },
      { label: "It's a gift for someone else", value: 'neutral', impact: "Generosity is great, but ensure it fits your budget." }
    ]
  },
  {
    id: 5,
    title: "The 24-Hour Rule",
    description: "Can you wait 24 hours before clicking 'buy'?",
    icon: <Clock className="w-6 h-6 text-purple-500" />,
    options: [
      { label: "I can wait, no problem", value: 'positive', impact: "Waiting 24 hours kills 80% of impulse urges. Highly recommended." },
      { label: "It's a 'limited time' offer", value: 'neutral', impact: "Scarcity is a marketing tactic to bypass your logic. Don't fall for it.", weight: -0.5 },
      { label: "I've already waited a week", value: 'positive', impact: "Sustained desire over time indicates a genuine want or need." }
    ]
  }
];

export default function DecisionLab() {
  const { debts, stats } = useDebt();
  const { user, updateLifetimeStats } = useAuth();
  const [activeLab, setActiveLab] = useState<'impulse' | 'strategy' | 'windfall'>('impulse');
  const [isSavingImpact, setIsSavingImpact] = useState(false);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [isFinished, setIsFinished] = useState(false);
  const [simulatedExtraPayment, setSimulatedExtraPayment] = useState(user?.settings.extraPayment || 0);
  const [isSimulationMode, setIsSimulationMode] = useState(false);
  const [purchasePrice, setPurchasePrice] = useState('100');
  const [windfallAmount, setWindfallAmount] = useState('500');
  const [windfallMethod, setWindfallMethod] = useState<'snowball' | 'avalanche'>('snowball');
  const [isApplyWindfall, setIsApplyWindfall] = useState(false);

  const windfallData = useMemo(() => {
    if (debts.length === 0) return null;
    const windfall = parseFloat(windfallAmount) || 0;
    if (windfall <= 0) return null;

    const sorted = debts
      .filter(d => d.currentBalance > 0)
      .sort((a, b) => {
        return windfallMethod === 'avalanche' ? b.apr - a.apr : a.currentBalance - b.currentBalance;
      });

    if (sorted.length === 0) return null;

    const targetDebt = sorted[0];
    const simulatedDebts = debts.map(d => 
      d.id === targetDebt.id 
        ? { ...d, currentBalance: Math.max(0, d.currentBalance - windfall) } 
        : { ...d }
    );

    const baselineStats = calculatePayoffStats(debts, user?.settings.extraPayment || 0, [], user?.settings.payoffMethod);
    const windfallStats = calculatePayoffStats(simulatedDebts, user?.settings.extraPayment || 0, [], user?.settings.payoffMethod);

    const interestSaved = baselineStats.projection[baselineStats.projection.length - 1].totalInterestPaid - 
                        windfallStats.projection[windfallStats.projection.length - 1].totalInterestPaid;
    const monthsSaved = baselineStats.estimatedMonthsLeft - windfallStats.estimatedMonthsLeft;
    
    // Calculate days saved roughly (30 days/month)
    const daysSavedTotal = (baselineStats.estimatedMonthsLeft - windfallStats.estimatedMonthsLeft) * 30;

    // Estimate freedom date for this specific debt
    const payoffMonth = windfallStats.debtPayoffMonths[targetDebt.id];
    const freedomDate = new Date();
    freedomDate.setMonth(freedomDate.getMonth() + payoffMonth);

    // Dynamic Chart Data
    const maxLength = Math.max(baselineStats.projection.length, windfallStats.projection.length);
    const chartData = [];
    for (let i = 0; i < maxLength; i++) {
        const b = baselineStats.projection[i];
        const w = windfallStats.projection[i];
        const date = new Date();
        date.setMonth(date.getMonth() + i);
        chartData.push({
            month: i,
            formattedDate: new Intl.DateTimeFormat(user?.settings.locale || 'en-US', { month: 'short', year: '2-digit' }).format(date),
            baseline: b?.remainingBalance ?? 0,
            windfall: w?.remainingBalance ?? 0
        });
    }

    return {
      targetDebt,
      interestSaved,
      monthsSaved,
      daysSavedTotal,
      freedomDate,
      chartData,
      isFullyPaid: targetDebt.currentBalance <= windfall,
      portfolioBaseline: baselineStats,
      portfolioWindfall: windfallStats
    };
  }, [debts, windfallAmount, windfallMethod, user?.settings.extraPayment, user?.settings.payoffMethod, user?.settings.locale]);

  const strategyData = useMemo(() => {
    if (debts.length === 0) return null;

    let simulationDebts = [...debts];
    if (activeLab === 'windfall' && isApplyWindfall && windfallData) {
      simulationDebts = debts.map(d => 
        d.id === windfallData.targetDebt.id 
          ? { ...d, currentBalance: Math.max(0, d.currentBalance - (parseFloat(windfallAmount) || 0)) } 
          : { ...d }
      );
    }

    const snowball = calculatePayoffStats(simulationDebts, simulatedExtraPayment, [], 'snowball');
    const avalanche = calculatePayoffStats(simulationDebts, simulatedExtraPayment, [], 'avalanche');
    const baseline = calculatePayoffStats(simulationDebts, 0, [], 'snowball');

    const maxLength = Math.max(snowball.projection.length, avalanche.projection.length);
    const chartData = [];

    for (let i = 0; i < maxLength; i++) {
      const s = snowball.projection[i];
      const a = avalanche.projection[i];
      
      const date = new Date();
      date.setMonth(date.getMonth() + i);
      
      chartData.push({
        month: i,
        formattedDate: new Intl.DateTimeFormat(user?.settings.locale || 'en-US', {
          month: 'short',
          year: '2-digit'
        }).format(date),
        snowball: s?.remainingBalance ?? 0,
        avalanche: a?.remainingBalance ?? 0,
        interestSnowball: s?.totalInterestPaid ?? 0,
        interestAvalanche: a?.totalInterestPaid ?? 0,
      });
    }

    const interestSaved = Math.max(0, snowball.projection[snowball.projection.length - 1].totalInterestPaid - 
                                   avalanche.projection[avalanche.projection.length - 1].totalInterestPaid);
    const monthsSaved = snowball.estimatedMonthsLeft - avalanche.estimatedMonthsLeft;

    // Chart data for comparing Baseline (0 extra) vs Chosen Method (with simulatedExtraPayment)
    const activeMethod = user?.settings.payoffMethod || 'snowball';
    const chosenStats = activeMethod === 'avalanche' ? avalanche : snowball;
    const timelineMaxLength = Math.max(baseline.projection.length, chosenStats.projection.length);
    const timelineChartData = [];

    for (let i = 0; i < timelineMaxLength; i++) {
        const b = baseline.projection[i];
        const c = chosenStats.projection[i];
        const date = new Date();
        date.setMonth(date.getMonth() + i);

        timelineChartData.push({
            month: i,
            formattedDate: new Intl.DateTimeFormat(user?.settings.locale || 'en-US', { month: 'short', year: '2-digit' }).format(date),
            oldPath: b?.remainingBalance ?? 0,
            newPath: c?.remainingBalance ?? 0
        });
    }

    return {
      snowball,
      avalanche,
      baseline,
      chartData,
      timelineChartData,
      interestSaved,
      monthsSaved,
      winner: avalanche.projection[avalanche.projection.length - 1].totalInterestPaid <= snowball.projection[snowball.projection.length - 1].totalInterestPaid ? 'avalanche' : 'snowball'
    };
  }, [debts, simulatedExtraPayment, user?.settings.extraPayment, user?.settings.locale, activeLab, isApplyWindfall, windfallAmount, windfallData, windfallMethod, user?.settings.payoffMethod]);

  const handleSkipPurchase = async () => {
    if (!simulationData || !user) return;
    
    setIsSavingImpact(true);
    
    const newInterceptSavings = (user.lifetimeStats?.lifetimeInterceptSavings || 0) + simulationData.totalInterestDelay;
    const newMonthsSaved = (user.lifetimeStats?.monthsSaved || 0) + simulationData.monthsDelay;
    
    await updateLifetimeStats({
      lifetimeInterceptSavings: newInterceptSavings,
      monthsSaved: newMonthsSaved
    });
    
    // Reset state after a delay to allow animation
    setTimeout(() => {
      setIsSavingImpact(false);
      setIsSimulationMode(false);
      setPurchasePrice('');
    }, 2000);
  };

  const simulationData = useMemo(() => {
    if (!isSimulationMode || debts.length === 0) return null;

    const price = parseFloat(purchasePrice) || 0;
    if (price <= 0) return null;

    // Clone debts and add price to the first one (payoff target)
    const simulatedDebts = debts.map((d, i) => i === 0 ? { ...d, currentBalance: d.currentBalance + price } : { ...d });
    const simulatedStats = calculatePayoffStats(simulatedDebts, user?.settings.extraPayment || 0, [], user?.settings.payoffMethod);

    // Combine projections for the chart
    const maxLength = Math.max(stats.projection.length, simulatedStats.projection.length);
    const combinedData = [];

    for (let i = 0; i < maxLength; i++) {
      const before = stats.projection[i];
      const after = simulatedStats.projection[i];
      
      const date = new Date();
      date.setMonth(date.getMonth() + i);
      
      combinedData.push({
        month: i,
        date: date.toISOString(),
        formattedDate: new Intl.DateTimeFormat(user?.settings.locale || 'en-US', {
          month: 'short',
          year: '2-digit'
        }).format(date),
        baseline: before?.remainingBalance ?? 0,
        simulated: after?.remainingBalance ?? 0,
        interestBaseline: before?.totalInterestPaid ?? 0,
        interestSimulated: after?.totalInterestPaid ?? 0,
      });
    }

    const totalInterestDelay = simulatedStats.projection[simulatedStats.projection.length - 1]?.totalInterestPaid - 
                             stats.projection[stats.projection.length - 1]?.totalInterestPaid;
    const monthsDelay = simulatedStats.estimatedMonthsLeft - stats.estimatedMonthsLeft;

    return {
      chartData: combinedData,
      totalInterestDelay,
      monthsDelay,
      totalCost: price + totalInterestDelay
    };
  }, [isSimulationMode, purchasePrice, debts, stats.projection, user?.settings.extraPayment, user?.settings.locale]);

  const currentQuestion = QUESTIONS[step];
  const progress = ((step + 1) / QUESTIONS.length) * 100;

  const handleSelect = (optionIndex: number) => {
    setAnswers({ ...answers, [step]: optionIndex });
    if (step < QUESTIONS.length - 1) {
      setStep(step + 1);
    } else {
      setIsFinished(true);
    }
  };

  const reset = () => {
    setStep(0);
    setAnswers({});
    setIsFinished(false);
  };

  const getFinalVerdict = () => {
    let totalScore = 0;
    const breakdown: { title: string; score: number }[] = [];
    
    Object.entries(answers).forEach(([qIdx, oIdx]) => {
      const question = QUESTIONS[parseInt(qIdx)];
      const option = question.options[oIdx];
      let score = 0;
      if (option.weight !== undefined) {
        score = option.weight;
      } else {
        if (option.value === 'positive') score = 1;
        if (option.value === 'negative') score = -1;
      }
      totalScore += score;
      if (score !== 0) {
        breakdown.push({ title: question.title, score });
      }
    });

    const baseVerdict = {
      score: totalScore,
      breakdown: breakdown.sort((a, b) => Math.abs(b.score) - Math.abs(a.score))
    };

    if (totalScore > 0) return {
      ...baseVerdict,
      title: "Green Light",
      desc: "This purchase seems intentional and justified. It aligns with your needs or long-term goals.",
      color: "text-green-500",
      bg: "bg-green-500/10",
    };
    if (totalScore < 0) return {
      ...baseVerdict,
      title: "Yellow Light",
      desc: "Caution advised. This might be an impulse or redundant purchase. Try waiting 48 hours.",
      color: "text-orange-500",
      bg: "bg-orange-500/10",
    };
    return {
      ...baseVerdict,
      title: "Neutral Ground",
      desc: "The decision is balanced. Consider if the money could be better used toward your debt payoff.",
      color: "text-blue-500",
      bg: "bg-blue-500/10",
    };
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-12">
      {/* Strategy Hero Card */}
      <section className="bg-card rounded-[2rem] border border-border shadow-card overflow-hidden animate-fade-in">
        <div className="p-8 md:p-12 space-y-10">
          <header className="flex flex-col md:flex-row md:items-center justify-between gap-8">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-primary">
                <Brain className="h-3.5 w-3.5" aria-hidden="true" />
                Decision Lab
              </div>
              <h1 className="font-display text-4xl md:text-5xl text-foreground tracking-tight">
                {activeLab === 'strategy' ? (
                  user?.settings.payoffMethod === 'avalanche' ? 'The Efficient Path' : 'The Momentum Path'
                ) : activeLab === 'impulse' ? (
                  'Impulse Interceptor'
                ) : (
                  'Windfall Catalyst'
                )}
              </h1>
              <p className="max-w-md text-muted-foreground leading-relaxed">
                {activeLab === 'strategy' ? (
                  user?.settings.payoffMethod === 'avalanche' 
                    ? 'Mathematically optimized to kill interest first. Minimal waste, maximum efficiency.' 
                    : 'Psychological wins through early payoffs. Stay motivated with frequent small victories.'
                ) : activeLab === 'impulse' ? (
                  'Visualize the true cost of that planned purchase before you pull the trigger.'
                ) : (
                  'Model the impact of a lump sum payment on your entire debt-free timeline.'
                )}
              </p>
            </div>

            <nav className="flex bg-secondary p-1 rounded-2xl w-full md:w-auto shrink-0 shadow-inner border border-border/50">
              {(['impulse', 'strategy', 'windfall'] as const).map((lab) => (
                <button
                  key={lab}
                  onClick={() => { setActiveLab(lab); setIsApplyWindfall(false); }}
                  aria-current={activeLab === lab}
                  className={cn(
                    "flex-1 md:px-6 py-2.5 text-[10px] md:text-xs font-bold uppercase tracking-widest rounded-xl transition-all outline-none focus-visible:ring-2 focus-visible:ring-primary",
                    activeLab === lab 
                      ? "bg-background shadow-sm text-foreground ring-1 ring-border/50" 
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {lab}
                </button>
              ))}
            </nav>
          </header>

          {/* Dynamic Data Hook Row */}
          {strategyData && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-8 border-t border-border/50">
              <div className="space-y-1">
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Total Interest Saved</p>
                <div className="flex items-baseline gap-1">
                  <motion.p 
                    animate={isSavingImpact ? { scale: [1, 1.2, 1], color: ['#6366f1', '#10b981', '#6366f1'] } : {}}
                    className="text-4xl font-display font-bold text-foreground tracking-tighter"
                  >
                    {formatCurrency(
                      activeLab === 'strategy' 
                        ? (user?.settings.payoffMethod === 'avalanche' ? strategyData.avalanche.totalInterestSaved : strategyData.snowball.totalInterestSaved)
                        : (activeLab === 'windfall' ? (windfallData?.interestSaved || 0) : (user?.lifetimeStats?.lifetimeInterceptSavings || 0))
                    )}
                  </motion.p>
                </div>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Months Saved</p>
                <div className="flex items-baseline gap-1">
                  <motion.p 
                    animate={isSavingImpact ? { scale: [1, 1.2, 1], color: ['#6366f1', '#10b981', '#6366f1'] } : {}}
                    className="text-4xl font-display font-bold text-foreground tracking-tighter"
                  >
                    {activeLab === 'strategy' 
                      ? (strategyData.baseline.estimatedMonthsLeft - (user?.settings.payoffMethod === 'avalanche' ? strategyData.avalanche.estimatedMonthsLeft : strategyData.snowball.estimatedMonthsLeft))
                      : (activeLab === 'windfall' ? (windfallData?.monthsSaved || 0) : (user?.lifetimeStats?.monthsSaved || 0))}
                  </motion.p>
                  <span className="text-sm font-bold text-muted-foreground uppercase">Mo</span>
                </div>
              </div>
              <div className="space-y-1">
                <p className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground">Status</p>
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                  <p className="text-sm font-bold text-foreground uppercase tracking-wider">
                    {activeLab === 'strategy' ? 'Active Path' : activeLab === 'windfall' ? 'Modeling' : 'Intercepting'}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {activeLab === 'impulse' ? (
        <div className="max-w-4xl mx-auto space-y-12">
          <div className="bg-muted/30 border border-border rounded-[2.5rem] p-8 md:p-12 space-y-12">
            <header className="space-y-4 text-center">
              <h2 className="text-4xl md:text-5xl font-display text-foreground tracking-tight">Spending with Intention</h2>
              <p className="text-muted-foreground text-pretty max-w-2xl mx-auto leading-relaxed text-lg">
                Before you pull the trigger on a new purchase, let's pause and visualize the true impact on your journey to financial freedom.
              </p>
            </header>

            {/* Input & Toggle Group */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Purchase Price Input */}
              <div className="bg-background/60 backdrop-blur-sm p-6 rounded-3xl border border-border/50 flex items-center justify-between gap-4 shadow-sm">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-2xl bg-primary/10 text-primary">
                    <DollarIcon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold uppercase tracking-widest text-foreground">Purchase Price</h3>
                    <p className="text-xs text-muted-foreground font-medium uppercase tracking-tighter">Amount intended to spend</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 bg-secondary/50 px-4 py-2 rounded-xl border border-border/50">
                  <span className="text-muted-foreground font-bold text-lg">$</span>
                  <input 
                    type="number"
                    value={purchasePrice}
                    onChange={e => setPurchasePrice(e.target.value)}
                    className="bg-transparent border-none p-0 text-xl focus:ring-0 font-display font-bold w-24 text-foreground"
                    placeholder="0.00"
                  />
                </div>
              </div>

              {/* Simulation Mode Toggle */}
              <div className="bg-background/60 backdrop-blur-sm p-6 rounded-3xl border border-border/50 flex items-center justify-between gap-4 shadow-sm">
                <div className="flex items-center gap-4">
                  <button 
                    type="button"
                    role="switch"
                    aria-checked={isSimulationMode}
                    aria-label="Toggle Simulation Mode"
                    className={cn(
                      "w-12 h-6 rounded-full p-1 cursor-pointer transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none shadow-inner",
                      isSimulationMode ? "bg-primary" : "bg-muted"
                    )} onClick={() => setIsSimulationMode(!isSimulationMode)}>
                    <motion.div 
                      animate={{ x: isSimulationMode ? 24 : 0 }}
                      className="w-4 h-4 bg-white rounded-full shadow-sm"
                    />
                  </button>
                  <div>
                    <h3 className="text-sm font-bold uppercase tracking-widest text-foreground">Simulation Mode</h3>
                    <p className="text-xs text-muted-foreground font-medium uppercase tracking-tighter">Visualize the true cost</p>
                  </div>
                </div>
                <AnimatePresence>
                  {isSimulationMode && (
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      className="bg-primary/10 text-primary px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest"
                    >
                      Active
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Progressive Disclosure: Simulation Graph */}
            <AnimatePresence>
              {isSimulationMode && simulationData && (
                <motion.div 
                  initial={{ height: 0, opacity: 0, scaleY: 0.95 }}
                  animate={{ height: "auto", opacity: 1, scaleY: 1 }}
                  exit={{ height: 0, opacity: 0, scaleY: 0.95 }}
                  className="overflow-hidden"
                >
                  <div className="bg-background border border-primary/20 rounded-3xl p-8 space-y-8 shadow-xl shadow-primary/5">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                      <div className="space-y-1">
                        <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-widest">The Real Cost of Delay</h3>
                        <p className="text-5xl font-display font-bold tracking-tight text-red-500">
                          {formatCurrency(simulationData.totalCost, user?.settings.currency, user?.settings.locale)}
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-8">
                        <div className="space-y-1">
                          <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Extra Interest</p>
                          <p className="text-2xl font-bold text-foreground">+{formatCurrency(simulationData.totalInterestDelay, user?.settings.currency, user?.settings.locale)}</p>
                        </div>
                        <div className="space-y-1">
                          <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Time Added</p>
                          <p className="text-2xl font-bold text-foreground">+{simulationData.monthsDelay} Months</p>
                        </div>
                      </div>
                    </div>

                    <div className="h-[300px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={simulationData.chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                          <defs>
                            <linearGradient id="colorBaseline" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#94a3b8" stopOpacity={0.1} />
                              <stop offset="95%" stopColor="#94a3b8" stopOpacity={0} />
                            </linearGradient>
                            <linearGradient id="colorSimulated" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#ef4444" stopOpacity={0.1} />
                              <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                          <XAxis 
                            dataKey="formattedDate" 
                            axisLine={false} 
                            tickLine={false} 
                            tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                            minTickGap={40}
                          />
                          <YAxis 
                            axisLine={false} 
                            tickLine={false} 
                            tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                            tickFormatter={(value) => `$${value >= 1000 ? (value / 1000).toFixed(0) + 'k' : value}`}
                          />
                          <Tooltip 
                            content={({ active, payload, label }) => {
                              if (active && payload && payload.length) {
                                return (
                                  <div className="bg-background/95 backdrop-blur-md border border-border p-4 rounded-xl shadow-xl space-y-2">
                                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">{label}</p>
                                    <div className="space-y-1">
                                      <p className="text-xs font-medium text-slate-500">
                                        Baseline: {formatCurrency(payload[0].value as number, user?.settings.currency, user?.settings.locale)}
                                      </p>
                                      <p className="text-xs font-bold text-red-500">
                                        Simulated: {formatCurrency(payload[1].value as number, user?.settings.currency, user?.settings.locale)}
                                      </p>
                                    </div>
                                  </div>
                                );
                              }
                              return null;
                            }}
                          />
                          <Area
                            name="Current Path"
                            type="monotone"
                            dataKey="baseline"
                            stroke="#94a3b8"
                            strokeWidth={2}
                            fillOpacity={1}
                            fill="url(#colorBaseline)"
                          />
                          <Area
                            name="With Purchase"
                            type="monotone"
                            dataKey="simulated"
                            stroke="#ef4444"
                            strokeWidth={2}
                            fillOpacity={1}
                            fill="url(#colorSimulated)"
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="p-4 bg-primary/5 rounded-2xl border border-primary/10">
                        <div className="flex gap-3">
                          <AlertCircle className="w-4 h-4 text-primary flex-shrink-0" aria-hidden="true" />
                          <p className="text-[10px] font-bold text-primary uppercase tracking-widest leading-loose">
                            Trade-off Analysis: By spending this now, you effectively choose to extend your debt journey by {simulationData.monthsDelay} months.
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-col sm:flex-row items-center justify-end gap-3 w-full md:w-auto">
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="rounded-full border-primary/20 text-primary hover:bg-primary/10 order-2 sm:order-1"
                          onClick={() => setIsSimulationMode(false)}
                        >
                          Reset
                        </Button>
                        <Button 
                          size="sm" 
                          className="rounded-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold shadow-sm order-1 sm:order-2 w-full sm:w-auto"
                          onClick={handleSkipPurchase}
                          disabled={isSavingImpact}
                        >
                          {isSavingImpact ? (
                            <motion.div 
                              animate={{ rotate: 360 }}
                              transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                            >
                              <Zap className="h-4 w-4" />
                            </motion.div>
                          ) : (
                            <>Skip Purchase & Apply to Debt</>
                          )}
                        </Button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Need vs. Want Quiz */}
            <div className="bg-background/40 backdrop-blur-sm border border-border/60 rounded-[2rem] overflow-hidden shadow-sm">
              {!isFinished ? (
                <div className="p-8 space-y-8">
                  {/* Progress Bar */}
                  <div className="space-y-3">
                    <div className="flex justify-between items-end text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                      <span>Reflecting Step {step + 1} of {QUESTIONS.length}</span>
                      <span>{Math.round(progress)}%</span>
                    </div>
                    <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${progress}%` }}
                        className="h-full bg-primary"
                      />
                    </div>
                  </div>

                  <AnimatePresence mode="wait">
                    <motion.div
                      key={step}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      className="space-y-8"
                    >
                      <div className="flex items-center gap-6">
                        <div className="p-4 rounded-[1.5rem] bg-primary/10 text-primary border border-primary/20">
                          {currentQuestion.icon}
                        </div>
                        <div>
                          <h2 className="text-3xl font-display font-medium text-foreground tracking-tight">{currentQuestion.title}</h2>
                          <p className="text-muted-foreground text-base leading-relaxed">{currentQuestion.description}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-3">
                        {currentQuestion.options.map((option, idx) => (
                          <button
                            key={idx}
                            onClick={() => handleSelect(idx)}
                            className="group flex items-center justify-between p-5 rounded-2xl border border-border bg-background/50 hover:border-primary/50 hover:bg-primary/5 transition-all text-left outline-none focus-visible:ring-2 focus-visible:ring-primary"
                          >
                            <span className="text-base font-medium text-foreground group-hover:text-primary transition-colors">{option.label}</span>
                            <div className="h-8 w-8 rounded-full bg-secondary flex items-center justify-center group-hover:bg-primary group-hover:text-primary-foreground transition-all">
                              <ChevronRight className="w-4 h-4" aria-hidden="true" />
                            </div>
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  </AnimatePresence>

                  {step > 0 && (
                    <button 
                      onClick={() => setStep(step - 1)}
                      className="flex items-center gap-2 text-[10px] font-bold text-muted-foreground uppercase tracking-widest hover:text-primary transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                      Revisit Previous Thought
                    </button>
                  )}
                </div>
              ) : (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="p-10 text-center space-y-10"
                >
                  <div className={cn("inline-flex items-center justify-center w-20 h-20 rounded-full border-4 border-background shadow-lg", getFinalVerdict().bg)}>
                    <CheckCircle2 className={cn("w-10 h-10", getFinalVerdict().color)} aria-hidden="true" />
                  </div>
                  
                  <div className="space-y-4">
                    <h2 className={cn("text-4xl font-display font-bold tracking-tight", getFinalVerdict().color)}>
                      {getFinalVerdict().title}
                    </h2>
                    <p className="text-muted-foreground text-lg max-w-md mx-auto leading-relaxed">
                      {getFinalVerdict().desc}
                    </p>
                    <div className="inline-flex items-center gap-3 bg-secondary/50 px-6 py-2 rounded-full border border-border">
                      <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Intention Score:</span>
                      <span className={cn("text-xl font-display font-bold", getFinalVerdict().color)}>
                        {getFinalVerdict().score > 0 ? `+${getFinalVerdict().score}` : getFinalVerdict().score}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-muted/10 rounded-2xl p-6 text-left space-y-4 border border-border/50">
                      <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Reflection Insights</h3>
                      <div className="space-y-3">
                        {getFinalVerdict().breakdown.slice(0, 3).map((item, i) => (
                          <div key={i} className="flex justify-between items-center text-sm">
                            <span className="text-muted-foreground font-medium">{item.title}</span>
                            <span className={cn("font-bold tracking-tight", item.score > 0 ? "text-primary" : "text-red-500")}>
                              {item.score > 0 ? 'Conscious' : 'Impulsive'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="bg-muted/10 rounded-2xl p-6 text-left space-y-4 border border-border/50 flex flex-col justify-center">
                      <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Financial Impact</p>
                      <p className="text-4xl font-display font-bold text-foreground">
                        {formatCurrency(parseFloat(purchasePrice) || 0, user?.settings.currency, user?.settings.locale)}
                      </p>
                      <p className="text-xs text-muted-foreground leading-relaxed mt-2 italic">
                        Every dollar spent is a deliberate choice. Ensure this aligns with your journey.
                      </p>
                    </div>
                  </div>

                  <Button
                    onClick={reset}
                    size="lg"
                    className="w-full rounded-full py-7 font-bold text-base shadow-lg shadow-primary/20"
                  >
                    Start New Reflection
                    <ArrowRight className="ml-2 h-5 w-5" aria-hidden="true" />
                  </Button>
                </motion.div>
              )}
            </div>

            <footer className="pt-4 border-t border-border/50 flex flex-col sm:flex-row items-center justify-between gap-6">
              <div className="flex gap-4 items-center max-w-md">
                <div className="h-10 w-10 shrink-0 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                  <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  The goal isn't to stop you from spending, but to ensure your spending is a conscious choice, not a reaction. 
                </p>
              </div>
              <p className="text-[10px] font-bold text-primary uppercase tracking-widest">
                Intentional Wealth · Clearpath
              </p>
            </footer>
          </div>
        </div>
      ) : activeLab === 'windfall' ? (
      <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <p className="text-gray-500 dark:text-gray-400 font-mono text-xs text-center uppercase tracking-widest">Windfall Catalyst</p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-6">
            <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-8 rounded-3xl space-y-8 shadow-xl shadow-black/5">
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400">
                    <Zap className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-medium">Lump Sum Injection</h3>
                </div>
                <p className="text-sm text-gray-500">How much extra can you put toward your debt right now?</p>
              </div>

              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-mono text-gray-400 uppercase tracking-widest">Windfall Amount</label>
                  <div className="flex items-center gap-3 bg-gray-50 dark:bg-black p-4 rounded-2xl border border-gray-100 dark:border-gray-800">
                    <span className="text-gray-400 font-mono">$</span>
                    <input 
                      type="number"
                      value={windfallAmount}
                      onChange={e => setWindfallAmount(e.target.value)}
                      className="bg-transparent border-none p-0 text-xl focus:ring-0 font-mono w-full"
                      placeholder="0.00"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-mono text-gray-400 uppercase tracking-widest">Prioritization Method</label>
                  <div className="grid grid-cols-2 gap-2 p-1 bg-gray-50 dark:bg-black rounded-2xl border border-gray-100 dark:border-gray-800">
                    <button
                      onClick={() => setWindfallMethod('snowball')}
                      className={cn(
                        "py-3 px-4 rounded-xl text-xs font-mono uppercase tracking-widest transition-all",
                        windfallMethod === 'snowball' 
                          ? "bg-white dark:bg-gray-800 shadow-sm text-blue-500 font-bold" 
                          : "text-gray-500 hover:text-black dark:hover:text-white"
                      )}
                    >
                      Momentum
                    </button>
                    <button
                      onClick={() => setWindfallMethod('avalanche')}
                      className={cn(
                        "py-3 px-4 rounded-xl text-xs font-mono uppercase tracking-widest transition-all",
                        windfallMethod === 'avalanche' 
                          ? "bg-white dark:bg-gray-800 shadow-sm text-emerald-500 font-bold" 
                          : "text-gray-500 hover:text-black dark:hover:text-white"
                      )}
                    >
                      Math
                    </button>
                  </div>
                </div>

                <button 
                  onClick={() => setIsApplyWindfall(!isApplyWindfall)}
                  className={cn(
                    "w-full py-4 rounded-2xl font-medium transition-all flex items-center justify-center gap-2 shadow-lg",
                    isApplyWindfall 
                      ? "bg-emerald-500 text-white shadow-emerald-500/20 active:scale-95" 
                      : "bg-black dark:bg-white text-white dark:text-black hover:opacity-90 active:scale-95 shadow-black/10"
                  )}
                >
                  {isApplyWindfall ? <CheckCircle2 className="w-4 h-4" /> : <TrendingUp className="w-4 h-4" />}
                  {isApplyWindfall ? "Simulation Active" : "Apply to Simulation"}
                </button>
              </div>
            </div>

            <AnimatePresence>
              {isApplyWindfall && windfallData && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="p-6 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl space-y-4">
                    <div className="flex items-center gap-2 text-[10px] font-mono text-emerald-600 dark:text-emerald-400 uppercase font-bold tracking-widest">
                      <Zap className="w-3 h-3" />
                      Global Portfolio Shift
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-[10px] font-mono text-gray-400 uppercase tracking-widest mb-1">Old Total Freedom</p>
                        <p className="text-sm font-bold text-gray-500 line-through decoration-red-500/40">
                          {windfallData.portfolioBaseline.estimatedMonthsLeft} Months
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-mono text-gray-400 uppercase tracking-widest mb-1">New Total Freedom</p>
                        <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400">
                          {windfallData.portfolioWindfall.estimatedMonthsLeft} Months
                        </p>
                      </div>
                    </div>
                    <p className="text-[10px] text-emerald-600/70 dark:text-emerald-400/70 italic border-t border-emerald-500/10 pt-3">
                      This injection ripple-effects your entire payoff snowball. Switch to the Strategy tab to see the updated method comparison.
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {windfallData && (
              <div className="p-6 bg-blue-500/5 border border-blue-500/10 rounded-2xl flex gap-4 items-start">
                <Brain className="w-5 h-5 text-blue-500 flex-shrink-0 mt-1" />
                <p className="text-xs text-blue-600 dark:text-blue-400 leading-relaxed">
                  <span className="font-bold uppercase tracking-widest block mb-1">Catalyst Insight</span>
                  By applying this windfall to your <span className="font-bold">{windfallData.targetDebt.creditorName}</span> ({windfallData.targetDebt.apr}% APR), you're bypassing the "slow burn" of interest on that specific principal.
                </p>
              </div>
            )}
          </div>

          <div className="space-y-6">
            <AnimatePresence mode="wait">
              {windfallData ? (
                <motion.div
                  key="results"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-6"
                >
                  <div className="bg-white dark:bg-gray-900 border border-amber-200 dark:border-amber-900/50 rounded-3xl p-8 space-y-8 shadow-xl shadow-amber-500/5 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:scale-110 transition-transform duration-700">
                      <Zap className="w-32 h-32 text-amber-500" />
                    </div>
                    
                    <div className="space-y-4 relative z-10">
                      <div className="p-2 w-fit rounded-xl bg-amber-500 text-white">
                        <ArrowRight className="w-5 h-5" />
                      </div>
                      <h3 className="text-xl font-bold tracking-tight">Impact Preview</h3>
                      <p className="text-sm text-gray-500 leading-relaxed">
                        If you apply this <span className="font-bold text-black dark:text-white font-mono">{formatCurrency(parseFloat(windfallAmount), user?.settings.currency)}</span> windfall to your <span className="font-bold text-black dark:text-white">{windfallData.targetDebt.creditorName}</span>:
                      </p>
                    </div>

                    <div className="space-y-4 relative z-10">
                      <div className="flex items-start gap-3">
                        <div className="mt-1 p-1 bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 rounded-full">
                          <DollarIcon className="w-3 h-3" />
                        </div>
                        <p className="text-sm">
                          You save <span className="font-bold text-green-600 dark:text-green-400 font-mono">{formatCurrency(windfallData.interestSaved, user?.settings.currency)}</span> in future interest.
                        </p>
                      </div>
                      
                      <div className="flex items-start gap-3">
                        <div className="mt-1 p-1 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-full">
                          <Clock className="w-3 h-3" />
                        </div>
                        <p className="text-sm">
                          You reach your Freedom Date <span className="font-bold text-blue-600 dark:text-blue-400 font-mono">{windfallData.daysSavedTotal > 0 ? `${windfallData.daysSavedTotal} days` : 'even'}</span> sooner.
                        </p>
                      </div>

                      <div className="flex items-start gap-3">
                        <div className="mt-1 p-1 bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 rounded-full">
                          <CheckCircle2 className="w-3 h-3" />
                        </div>
                        <p className="text-sm">
                          {windfallData.isFullyPaid 
                            ? `You'll be 100% DONE with this debt TODAY!` 
                            : `You'll be 100% done with this specific debt by ${windfallData.freedomDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}!`}
                        </p>
                      </div>
                    </div>

                    <div className="h-40 w-full relative z-10">
                      <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                        <AreaChart data={windfallData.chartData}>
                          <defs>
                            <linearGradient id="colorBaselineWindfall" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#9ca3af" stopOpacity={0.1} />
                              <stop offset="95%" stopColor="#9ca3af" stopOpacity={0} />
                            </linearGradient>
                            <linearGradient id="colorWindfall" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.1} />
                              <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f1f1" />
                          <Tooltip 
                            content={({ active, payload }) => {
                                if (active && payload && payload.length) {
                                    return (
                                        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-2 rounded shadow-lg text-[10px] font-mono">
                                            <p className="text-gray-400">Baseline: {formatCurrency(payload[0].value as number)}</p>
                                            <p className="text-amber-500 font-bold">Lump Sum: {formatCurrency(payload[1].value as number)}</p>
                                        </div>
                                    );
                                }
                                return null;
                            }}
                          />
                          <Area
                            type="monotone"
                            dataKey="baseline"
                            stroke="#9ca3af"
                            strokeWidth={1}
                            fill="url(#colorBaselineWindfall)"
                            dot={false}
                          />
                          <Area
                            type="monotone"
                            dataKey="windfall"
                            stroke="#f59e0b"
                            strokeWidth={2}
                            fill="url(#colorWindfall)"
                            dot={false}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="p-4 border-2 border-dashed border-gray-100 dark:border-gray-800 rounded-3xl text-center">
                    <p className="text-[10px] font-mono text-gray-400 uppercase tracking-widest">Mathematical Proof</p>
                    <p className="text-xs text-gray-500 mt-1 italic">
                      Every $1 applied today kills its ability to accrue interest forever.
                    </p>
                  </div>
                </motion.div>
              ) : (
                <div className="h-full flex items-center justify-center p-12 border-2 border-dashed border-gray-100 dark:border-gray-800 rounded-3xl">
                  <div className="text-center space-y-4">
                    <DollarIcon className="w-12 h-12 text-gray-200 mx-auto" />
                    <p className="text-sm text-gray-400 italic">Enter a windfall amount to see the impact card...</p>
                  </div>
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    ) : (
        <div className="max-w-4xl mx-auto space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
          <header className="space-y-4 text-center">
            <h2 className="text-4xl md:text-5xl font-display text-foreground tracking-tight">The Battle of the Methods</h2>
            <p className="text-muted-foreground text-pretty max-w-2xl mx-auto leading-relaxed text-lg">
              Compare the psychological momentum of the Snowball against the mathematical efficiency of the Avalanche.
            </p>
          </header>
          
          {strategyData && (
            <div className="space-y-12">
              {/* Extra Payment Slider */}
              <div className="bg-muted/30 border border-border rounded-[2.5rem] p-8 md:p-12 space-y-8">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div className="space-y-2">
                    <h3 className="text-xl font-display font-bold text-foreground">Interactive Intensity</h3>
                    <p className="text-sm text-muted-foreground max-w-sm">
                      Adjust your extra monthly payment to see the visual impact on your timeline.
                    </p>
                  </div>
                  <div className="bg-background/60 backdrop-blur-sm p-6 rounded-3xl border border-border/50 flex flex-col gap-4 shadow-sm w-full md:w-64">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Extra Amount</span>
                      <span className="text-lg font-display font-bold text-primary tabular-nums">
                        {formatCurrency(simulatedExtraPayment, user?.settings.currency, user?.settings.locale)}
                      </span>
                    </div>
                    <input 
                      type="range"
                      min="0"
                      max="5000"
                      step="50"
                      value={simulatedExtraPayment}
                      onChange={(e) => setSimulatedExtraPayment(parseInt(e.target.value))}
                      className="w-full h-2 bg-secondary rounded-lg appearance-none cursor-pointer accent-primary"
                    />
                    <div className="flex justify-between text-[8px] font-bold text-muted-foreground uppercase tracking-tighter">
                      <span>Reflective ($0)</span>
                      <span>Aggressive ($5k)</span>
                    </div>
                  </div>
                </div>

                {/* Main Timeline Chart */}
                <div className="bg-background border border-border rounded-3xl p-8 space-y-6 shadow-xl shadow-primary/5">
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <h3 className="text-sm font-bold uppercase tracking-widest text-foreground">Payoff Timeline Visualization</h3>
                    <div className="flex gap-4">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-1 bg-muted rounded-full" />
                        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Old Path</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-1 bg-primary rounded-full" />
                        <span className="text-[10px] font-bold text-primary uppercase tracking-widest">New Path</span>
                      </div>
                    </div>
                  </div>
                  <div className="h-[350px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={strategyData.timelineChartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                        <defs>
                          <linearGradient id="colorNewPath" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.1} />
                            <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                        <XAxis 
                          dataKey="formattedDate" 
                          axisLine={false} 
                          tickLine={false} 
                          tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                          minTickGap={60}
                        />
                        <YAxis 
                          axisLine={false} 
                          tickLine={false} 
                          tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))', className: 'tabular-nums' }}
                          tickFormatter={(value) => `$${value >= 1000 ? (value / 1000).toFixed(0) + 'k' : value}`}
                        />
                        <Tooltip 
                          content={({ active, payload, label }) => {
                            if (active && payload && payload.length) {
                              return (
                                <div className="bg-background/95 backdrop-blur-md border border-border p-4 rounded-xl shadow-xl space-y-2 tabular-nums">
                                  <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest font-mono">{label}</p>
                                  <div className="space-y-1">
                                    <p className="text-xs font-medium text-muted-foreground italic">
                                      Old Path: {formatCurrency(payload[0].value as number, user?.settings.currency, user?.settings.locale)}
                                    </p>
                                    <p className="text-xs font-bold text-primary">
                                      New Path: {formatCurrency(payload[1].value as number, user?.settings.currency, user?.settings.locale)}
                                    </p>
                                  </div>
                                </div>
                              );
                            }
                            return null;
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="oldPath"
                          stroke="hsl(var(--muted-foreground))"
                          strokeWidth={2}
                          strokeDasharray="5 5"
                          fill="transparent"
                          dot={false}
                        />
                        <Area
                          type="monotone"
                          dataKey="newPath"
                          stroke="hsl(var(--primary))"
                          strokeWidth={3}
                          fillOpacity={1}
                          fill="url(#colorNewPath)"
                          dot={false}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Strategy Comparison Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Avalanche Card */}
                <div className={cn(
                  "bg-card p-10 rounded-[2.5rem] border transition-all relative overflow-hidden shadow-sm hover:shadow-md",
                  strategyData.winner === 'avalanche' ? "border-primary/30 ring-1 ring-primary/10 shadow-primary/5" : "border-border"
                )}>
                  {strategyData.winner === 'avalanche' && (
                    <div className="absolute top-6 right-6 bg-primary text-primary-foreground text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-widest flex items-center gap-1 shadow-sm">
                      <TrendingUp className="w-3 h-3" /> Most Efficient
                    </div>
                  )}
                  <div className="space-y-8">
                    <div className="flex items-center gap-4">
                      <div className="p-4 rounded-2xl bg-primary/10 text-primary">
                        <TrendingUp className="w-6 h-6" aria-hidden="true" />
                      </div>
                      <div>
                        <h3 className="text-2xl font-display font-medium text-foreground tracking-tight">Avalanche</h3>
                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Mathematical Focus: Math</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-8 tabular-nums">
                      <div className="space-y-1">
                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Interest Paid</p>
                        <p className="text-2xl font-display font-bold text-foreground">
                          {formatCurrency(strategyData.avalanche.projection[strategyData.avalanche.projection.length - 1].totalInterestPaid, user?.settings.currency, user?.settings.locale)}
                        </p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Debt Freedom</p>
                        <p className="text-2xl font-display font-bold text-foreground">
                          {strategyData.avalanche.estimatedMonthsLeft} <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest ml-1">Months</span>
                        </p>
                      </div>
                    </div>

                    <div className="pt-6 border-t border-border flex items-start gap-3">
                      <Zap className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                      <p className="text-xs text-muted-foreground leading-relaxed italic">
                        By focusing on interest rates first, you minimize total loss to creditors. This is the shortest mathematical path to freedom.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Snowball Card */}
                <div className={cn(
                  "bg-card p-10 rounded-[2.5rem] border transition-all relative overflow-hidden shadow-sm hover:shadow-md",
                  strategyData.winner === 'snowball' ? "border-primary/30 ring-1 ring-primary/10 shadow-primary/5" : "border-border"
                )}>
                  {strategyData.winner === 'snowball' && (
                    <div className="absolute top-6 right-6 bg-primary text-primary-foreground text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-widest flex items-center gap-1 shadow-sm">
                      <Target className="w-3 h-3" /> Most Motivating
                    </div>
                  )}
                  <div className="space-y-8">
                    <div className="flex items-center gap-4">
                      <div className="p-4 rounded-2xl bg-secondary text-foreground">
                        <Brain className="w-6 h-6" aria-hidden="true" />
                      </div>
                      <div>
                        <h3 className="text-2xl font-display font-medium text-foreground tracking-tight">Snowball</h3>
                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Psychological Focus: Mind</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-8 tabular-nums">
                      <div className="space-y-1">
                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Interest Paid</p>
                        <p className="text-2xl font-display font-bold text-foreground">
                          {formatCurrency(strategyData.snowball.projection[strategyData.snowball.projection.length - 1].totalInterestPaid, user?.settings.currency, user?.settings.locale)}
                        </p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Debt Freedom</p>
                        <p className="text-2xl font-display font-bold text-foreground">
                          {strategyData.snowball.estimatedMonthsLeft} <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest ml-1">Months</span>
                        </p>
                      </div>
                    </div>

                    <div className="pt-6 border-t border-border flex items-start gap-3">
                      <Heart className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                      <p className="text-xs text-muted-foreground leading-relaxed italic">
                        Small wins generate the dopamine needed to stay consistent. By clearing balances early, you build unstoppable momentum.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Lab Sentiment / Final Comparison */}
              <div className="bg-primary/5 border border-primary/10 p-8 rounded-[2rem] flex flex-col md:flex-row justify-between items-center gap-8">
                <div className="flex items-center gap-6">
                  <div className="p-4 bg-primary rounded-full text-primary-foreground shadow-lg">
                    <Target className="w-8 h-8" />
                  </div>
                  <div>
                    <h4 className="text-lg font-display font-bold text-primary">Strategic Analysis Complete</h4>
                    <p className="text-sm text-muted-foreground leading-relaxed max-w-sm">
                      The {strategyData.winner} method results in {formatCurrency(strategyData.interestSaved)} less interest paid compared to the alternative.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-12 tabular-nums">
                  <div className="text-center">
                    <p className="text-[10px] font-bold text-primary uppercase tracking-widest mb-2">Interest Differential</p>
                    <p className="text-3xl font-display font-bold text-primary">
                      {formatCurrency(strategyData.interestSaved, user?.settings.currency, user?.settings.locale)}
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-[10px] font-bold text-primary uppercase tracking-widest mb-2">Time Impact</p>
                    <p className="text-3xl font-display font-bold text-primary">
                      {Math.abs(strategyData.snowball.estimatedMonthsLeft - strategyData.avalanche.estimatedMonthsLeft)} <span className="text-xs font-bold uppercase tracking-widest">Months</span>
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-8 bg-secondary/30 border border-border/50 rounded-[2rem] flex gap-6 items-start">
                <Brain className="w-6 h-6 text-primary shrink-0 mt-1" />
                <p className="text-sm text-muted-foreground leading-relaxed">
                  <span className="font-bold text-foreground uppercase tracking-widest block mb-2">Architect's Note</span>
                  While the Avalanche method is mathematically superior, the Snowball method offers psychological wins that keep many users motivated. The "best" strategy is the one you can stick to until the very end. Your journey is uniquely yours.
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
