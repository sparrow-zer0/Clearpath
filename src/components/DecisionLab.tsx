import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence, Reorder } from 'motion/react';
import { Brain, ChevronRight, ChevronLeft, CheckCircle2, AlertCircle, ShoppingBag, Heart, ShieldCheck, Clock, TrendingUp, DollarSign as DollarIcon, ArrowRight, Zap, Target, List, GripVertical, BarChart3, Info } from 'lucide-react';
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
  const { debts, milestones, stats } = useDebt();
  const { user, updateLifetimeStats, updateSettings } = useAuth();
  const [activeLab, setActiveLab] = useState<'impulse' | 'strategy' | 'windfall'>('impulse');
  const [hybridOrder, setHybridOrder] = useState<string[]>(user?.settings.customPayoffOrder || debts.map(d => d.id));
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

    // Dynamic Chart Data with Step-Down Visualization
    const baselineTotal = debts.reduce((sum, d) => sum + d.currentBalance, 0);
    const windfallTotal = baselineTotal - windfall;
    
    const maxLength = Math.max(baselineStats.projection.length, windfallStats.projection.length);
    const chartData = [];
    
    // Add current point to show the drop
    chartData.push({
      month: -1,
      formattedDate: 'NOW',
      baseline: baselineTotal,
      windfall: baselineTotal // Both start at the same total before drop
    });

    chartData.push({
      month: 0,
      formattedDate: 'Drop',
      baseline: baselineTotal,
      windfall: windfallTotal // Windfall drops immediately
    });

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
    const hybrid = calculatePayoffStats(simulationDebts, simulatedExtraPayment, [], 'hybrid', hybridOrder);
    const baseline = calculatePayoffStats(simulationDebts, 0, [], 'snowball');

    const maxLength = Math.max(snowball.projection.length, avalanche.projection.length, hybrid.projection.length);
    const chartData = [];

    for (let i = 0; i < maxLength; i++) {
      const s = snowball.projection[i];
      const a = avalanche.projection[i];
      const h = hybrid.projection[i];
      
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
        hybrid: h?.remainingBalance ?? 0,
        interestSnowball: s?.totalInterestPaid ?? 0,
        interestAvalanche: a?.totalInterestPaid ?? 0,
        interestHybrid: h?.totalInterestPaid ?? 0,
      });
    }

    const activeMethod = user?.settings.payoffMethod || 'snowball';
    const chosenStats = activeMethod === 'avalanche' ? avalanche : (activeMethod === 'hybrid' ? hybrid : snowball);
    
    // Compare against the MOST efficient (Avalanche) or Snowball as secondary if preferred
    const secondaryMethod = activeMethod === 'avalanche' ? 'snowball' : 'avalanche';
    const secondaryStats = secondaryMethod === 'snowball' ? snowball : avalanche;

    const interestSaved = Math.max(0, secondaryStats.projection[secondaryStats.projection.length - 1].totalInterestPaid - 
                                   chosenStats.projection[chosenStats.projection.length - 1].totalInterestPaid);
    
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
      hybrid,
      baseline,
      chartData,
      timelineChartData,
      interestSaved,
      winner: activeMethod,
      savingsVsSecondary: interestSaved
    };
  }, [debts, simulatedExtraPayment, user?.settings.extraPayment, user?.settings.locale, activeLab, isApplyWindfall, windfallAmount, windfallData, windfallMethod, user?.settings.payoffMethod, hybridOrder]);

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
                  user?.settings.payoffMethod === 'avalanche' ? 'The Efficient Path' : 
                  user?.settings.payoffMethod === 'snowball' ? 'The Momentum Path' : 'The Custom Journey'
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
                    : user?.settings.payoffMethod === 'snowball'
                    ? 'Psychological wins through early payoffs. Stay motivated with frequent small victories.'
                    : 'A unique prioritization path tailored to your specific situational needs and personal goals.'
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
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
                  {activeLab === 'windfall' ? 'Lifetime Interest Avoided' : 'Total Interest Saved'}
                </p>
                <div className="flex items-baseline gap-1">
                  <motion.p 
                    animate={isSavingImpact ? { scale: [1, 1.2, 1], color: ['#6366f1', '#10b981', '#6366f1'] } : {}}
                    className="text-4xl font-display font-bold text-foreground tracking-tighter"
                  >
                    {formatCurrency(
                      activeLab === 'strategy' 
                        ? (user?.settings.payoffMethod === 'avalanche' ? strategyData.avalanche.totalInterestSaved : (user?.settings.payoffMethod === 'hybrid' ? strategyData.hybrid.totalInterestSaved : strategyData.snowball.totalInterestSaved))
                        : (activeLab === 'windfall' ? (windfallData?.interestSaved || 0) : (user?.lifetimeStats?.lifetimeInterceptSavings || 0))
                    )}
                  </motion.p>
                </div>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
                  {activeLab === 'windfall' ? 'Time Saved' : 'Months Saved'}
                </p>
                <div className="flex items-baseline gap-1">
                  <motion.p 
                    animate={isSavingImpact ? { scale: [1, 1.2, 1], color: ['#6366f1', '#10b981', '#6366f1'] } : {}}
                    className="text-4xl font-display font-bold text-foreground tracking-tighter"
                  >
                    {activeLab === 'strategy' 
                      ? (strategyData.baseline.estimatedMonthsLeft - (user?.settings.payoffMethod === 'avalanche' ? strategyData.avalanche.estimatedMonthsLeft : (user?.settings.payoffMethod === 'hybrid' ? strategyData.hybrid.estimatedMonthsLeft : strategyData.snowball.estimatedMonthsLeft)))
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
      ) : activeLab === 'windfall' ? (      <div className="max-w-4xl mx-auto space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
        <header className="space-y-4 text-center">
          <h2 className="text-4xl md:text-5xl font-display text-foreground tracking-tight">Windfall Catalyst</h2>
          <p className="text-muted-foreground text-pretty max-w-2xl mx-auto leading-relaxed text-lg">
            Model the impact of a lump sum payment. Whether it's a tax refund, bonus, or gift, see how one action changes everything.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
          <div className="space-y-8">
            <div className="bg-card border border-border rounded-[2.5rem] p-10 space-y-10 shadow-sm">
              <div className="space-y-2">
                <h3 className="text-xl font-display font-bold text-foreground">Lump Sum Injection</h3>
                <p className="text-sm text-muted-foreground">The exact amount you're considering applying to your debt today.</p>
              </div>

              <div className="space-y-10">
                <div className="relative group">
                  <div className="absolute -left-4 top-1/2 -translate-y-1/2 text-4xl font-display font-bold text-primary opacity-20 group-focus-within:opacity-100 transition-opacity">
                    {user?.settings.currency === 'GBP' ? '£' : user?.settings.currency === 'EUR' ? '€' : '$'}
                  </div>
                  <input 
                    type="number"
                    value={windfallAmount}
                    onChange={e => setWindfallAmount(e.target.value)}
                    className="bg-transparent border-none p-0 text-7xl font-display font-bold focus:ring-0 w-full placeholder:text-muted/10 tabular-nums text-foreground"
                    placeholder="0"
                  />
                  <div className="h-0.5 w-full bg-border group-focus-within:bg-primary transition-colors" />
                </div>

                <div className="space-y-4">
                  <div className="flex justify-between items-end">
                    <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest italic">Allocation Logic</label>
                    <span className="text-[10px] font-bold text-primary uppercase tracking-widest">
                      {windfallMethod === 'avalanche' ? 'Mathematical Edge' : 'Psychological Momentum'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 p-1.5 bg-secondary rounded-2xl border border-border/50">
                    <button
                      onClick={() => setWindfallMethod('snowball')}
                      className={cn(
                        "py-3 px-4 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all",
                        windfallMethod === 'snowball' 
                          ? "bg-background shadow-md text-primary ring-1 ring-border/50" 
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      Lowest Balance
                    </button>
                    <button
                      onClick={() => setWindfallMethod('avalanche')}
                      className={cn(
                        "py-3 px-4 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all",
                        windfallMethod === 'avalanche' 
                          ? "bg-background shadow-md text-primary ring-1 ring-border/50" 
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      Highest Interest
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  <Button 
                    onClick={() => setIsApplyWindfall(!isApplyWindfall)}
                    size="lg"
                    className={cn(
                      "w-full rounded-full py-7 font-bold text-base transition-all flex items-center justify-center gap-3",
                      isApplyWindfall 
                        ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20" 
                        : "bg-secondary text-foreground hover:bg-secondary/80"
                    )}
                  >
                    {isApplyWindfall ? <CheckCircle2 className="w-5 h-5" /> : <TrendingUp className="w-5 h-5" />}
                    {isApplyWindfall ? "Simulation Applied" : "Analyze Global Impact"}
                  </Button>
                  <p className="text-[10px] text-center text-muted-foreground uppercase tracking-widest">
                    {isApplyWindfall ? "Impact is currently active in your dashboard" : "One-time action, lifetime freedom"}
                  </p>
                </div>
              </div>
            </div>

            {windfallData && (
              <div className="p-8 bg-primary/5 border border-primary/20 rounded-[2rem] flex gap-6 items-start">
                <Brain className="w-6 h-6 text-primary shrink-0 mt-1" />
                <div className="space-y-3">
                  <span className="font-bold text-foreground uppercase tracking-widest block text-xs">Tactical Insights</span>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Targeting your <span className="font-extrabold text-foreground">{windfallData.targetDebt.creditorName}</span> {windfallMethod === 'avalanche' ? 'kills the highest interest bleed immediately.' : 'eliminates a monthly commitment and boosts your momentum.'} This one-time move effectively "buys back" months of your life.
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-8">
            <AnimatePresence mode="wait">
              {windfallData ? (
                <motion.div
                  key="results"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-8"
                >
                  <div className="bg-card border border-primary/30 rounded-[2.5rem] p-10 space-y-10 shadow-xl shadow-primary/5 relative overflow-hidden">
                    <div className="absolute -top-12 -right-12 w-48 h-48 bg-primary/5 rounded-full blur-3xl" />
                    
                    <div className="flex justify-between items-start relative z-10">
                      <div className="space-y-2">
                        <div className="p-3 w-fit rounded-2xl bg-primary text-primary-foreground shadow-md">
                          <Zap className="w-6 h-6" />
                        </div>
                        <h3 className="text-2xl font-display font-medium text-foreground tracking-tight pt-2">Impact Card</h3>
                      </div>
                      <div className="text-right tabular-nums">
                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Injection</p>
                        <p className="text-2xl font-display font-bold text-primary">{formatCurrency(parseFloat(windfallAmount), user?.settings.currency)}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-6 relative z-10">
                      <div className="bg-background/50 border border-border/50 p-6 rounded-3xl flex items-center gap-6">
                        <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
                          <DollarIcon className="w-6 h-6" />
                        </div>
                        <div>
                          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Interest Avoided</p>
                          <p className="text-xl font-display font-bold text-foreground">{formatCurrency(windfallData.interestSaved)}</p>
                        </div>
                      </div>

                      <div className="bg-background/50 border border-border/50 p-6 rounded-3xl flex items-center gap-6">
                        <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
                          <Clock className="w-6 h-6" />
                        </div>
                        <div>
                          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Time Saved</p>
                          <p className="text-xl font-display font-bold text-foreground">{windfallData.monthsSaved} Months</p>
                        </div>
                      </div>

                      <div className="bg-background/50 border border-border/50 p-6 rounded-3xl flex items-center gap-6">
                        <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
                          <CheckCircle2 className="w-6 h-6" />
                        </div>
                        <div>
                          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Payoff Velocity</p>
                          <p className="text-sm font-medium text-foreground leading-tight">
                            {windfallData.isFullyPaid 
                              ? `Settled TODAY.` 
                              : `Freedom by ${windfallData.freedomDate.toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}`}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="h-[200px] w-full relative z-10 mt-4">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={windfallData.chartData} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                          <defs>
                            <linearGradient id="windfallSlope" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.15} />
                              <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                          <Tooltip 
                            content={({ active, payload }) => {
                              if (active && payload && payload.length) {
                                return (
                                  <div className="bg-background border border-border p-3 rounded-xl shadow-xl text-[10px] font-bold uppercase tracking-widest tabular-nums">
                                    <p className="text-muted-foreground mb-1">Baseline: {formatCurrency(payload[0].value as number)}</p>
                                    <p className="text-primary">Windfall: {formatCurrency(payload[1].value as number)}</p>
                                  </div>
                                );
                              }
                              return null;
                            }}
                          />
                          <Area
                            type="monotone"
                            dataKey="baseline"
                            stroke="hsl(var(--muted-foreground))"
                            strokeWidth={1}
                            strokeDasharray="4 4"
                            fill="transparent"
                            dot={false}
                          />
                          <Area
                            type="monotone"
                            dataKey="windfall"
                            stroke="hsl(var(--primary))"
                            strokeWidth={3}
                            fill="url(#windfallSlope)"
                            dot={false}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="p-6 border border-border border-dashed rounded-[2rem] text-center">
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1 italic">Mathematical Integrity</p>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Every dollar injected today removes a permanent anchor of interest growth.
                    </p>
                  </div>
                </motion.div>
              ) : (
                <div className="h-full min-h-[400px] flex items-center justify-center p-12 border-2 border-dashed border-border rounded-[2.5rem] bg-secondary/10">
                  <div className="text-center space-y-6">
                    <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto opacity-20">
                      <DollarIcon className="w-8 h-8 text-foreground" />
                    </div>
                    <p className="text-sm text-muted-foreground font-medium italic max-w-[200px]">Enter a windfall amount to see your accelerated freedom path.</p>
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
              Compare the psychological momentum of the Snowball against the mathematical efficiency of the Avalanche, or craft your own Hybrid path.
            </p>
            <div className="flex justify-center pt-4">
              <nav className="flex bg-secondary p-1.5 rounded-[2rem] w-full max-w-md shadow-inner border border-border/50">
                {(['snowball', 'avalanche', 'hybrid'] as const).map((method) => (
                  <button
                    key={method}
                    onClick={() => updateSettings({ payoffMethod: method })}
                    className={cn(
                      "flex-1 px-4 py-3 text-[10px] sm:text-xs font-bold uppercase tracking-widest rounded-[1.5rem] transition-all outline-none",
                      user?.settings.payoffMethod === method 
                        ? "bg-background shadow-md text-primary ring-1 ring-border/50" 
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {method}
                  </button>
                ))}
              </nav>
            </div>
          </header>
          
          {strategyData && (
            <div className="space-y-12">
              {/* Hybrid Draggable List Integration */}
              <AnimatePresence>
                {user?.settings.payoffMethod === 'hybrid' && (
                  <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="bg-primary/5 border border-primary/20 rounded-[2.5rem] p-8 md:p-12 space-y-8 shadow-xl shadow-primary/5"
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                      <div className="space-y-2">
                        <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-primary mb-2">
                          <List className="w-3 h-3" /> Custom Ranking Active
                        </div>
                        <h3 className="text-2xl font-display font-medium text-foreground tracking-tight">Priority Reordering</h3>
                        <p className="text-sm text-muted-foreground max-w-sm">
                          Drag and drop your debts to set a custom payoff sequence. Your timeline updates in real-time.
                        </p>
                      </div>
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className="rounded-full border-primary/30 text-primary"
                        onClick={async () => {
                          await updateSettings({ customPayoffOrder: hybridOrder });
                        }}
                      >
                         <CheckCircle2 className="w-4 h-4 mr-2" />
                         Save Custom Order
                      </Button>
                    </div>

                    <Reorder.Group 
                      axis="y" 
                      values={hybridOrder} 
                      onReorder={setHybridOrder}
                      className="space-y-3"
                    >
                      {hybridOrder.map((debtId) => {
                        const debt = debts.find(d => d.id === debtId);
                        if (!debt) return null;
                        return (
                          <Reorder.Item
                            key={debtId}
                            value={debtId}
                            className="bg-background border border-border/60 p-4 rounded-2xl flex items-center justify-between gap-4 cursor-grab active:cursor-grabbing hover:border-primary/30 transition-colors shadow-sm group"
                          >
                            <div className="flex items-center gap-4">
                              <div className="text-muted-foreground group-hover:text-primary transition-colors">
                                <GripVertical className="w-4 h-4" />
                              </div>
                              <div>
                                <p className="text-sm font-bold text-foreground">{debt.creditorName}</p>
                                <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-widest">
                                  {formatCurrency(debt.currentBalance)} · {debt.apr}% APR
                                </p>
                              </div>
                            </div>
                            <div className="hidden sm:block text-right">
                              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Est. Interest</p>
                              <p className="text-xs font-bold text-foreground">
                                {formatCurrency((debt.currentBalance * (debt.apr / 100)) / 12)} /mo
                              </p>
                            </div>
                          </Reorder.Item>
                        );
                      })}
                    </Reorder.Group>
                  </motion.div>
                )}
              </AnimatePresence>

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
                {/* Active Strategy Card */}
                <div className={cn(
                  "bg-card p-10 rounded-[2.5rem] border transition-all relative overflow-hidden shadow-md ring-2 ring-primary/20 shadow-primary/5",
                  "border-primary/30"
                )}>
                  <div className="absolute top-6 right-6 bg-primary text-primary-foreground text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-widest flex items-center gap-1 shadow-sm">
                    <Target className="w-3 h-3" /> Selected Path
                  </div>
                  <div className="space-y-8">
                    <div className="flex items-center gap-4">
                      <div className="p-4 rounded-2xl bg-primary/10 text-primary">
                        {user?.settings.payoffMethod === 'avalanche' ? <TrendingUp className="w-6 h-6" /> : 
                         user?.settings.payoffMethod === 'snowball' ? <Brain className="w-6 h-6" /> : <List className="w-6 h-6" />}
                      </div>
                      <div>
                        <h3 className="text-2xl font-display font-medium text-foreground tracking-tight">
                          {user?.settings.payoffMethod === 'avalanche' ? 'Avalanche' : 
                           user?.settings.payoffMethod === 'snowball' ? 'Snowball' : 'Hybrid'}
                        </h3>
                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                          {user?.settings.payoffMethod === 'avalanche' ? 'Mathematical Focus' : 
                           user?.settings.payoffMethod === 'snowball' ? 'Psychological Focus' : 'Custom Personal Focus'}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-8 tabular-nums">
                      <div className="space-y-1">
                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Interest Paid</p>
                        <p className="text-2xl font-display font-bold text-foreground">
                          {formatCurrency(
                            user?.settings.payoffMethod === 'avalanche' ? strategyData.avalanche.projection[strategyData.avalanche.projection.length - 1].totalInterestPaid :
                            user?.settings.payoffMethod === 'hybrid' ? strategyData.hybrid.projection[strategyData.hybrid.projection.length - 1].totalInterestPaid :
                            strategyData.snowball.projection[strategyData.snowball.projection.length - 1].totalInterestPaid,
                            user?.settings.currency, user?.settings.locale
                          )}
                        </p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Debt Freedom</p>
                        <p className="text-2xl font-display font-bold text-foreground">
                          {user?.settings.payoffMethod === 'avalanche' ? strategyData.avalanche.estimatedMonthsLeft :
                           user?.settings.payoffMethod === 'hybrid' ? strategyData.hybrid.estimatedMonthsLeft :
                           strategyData.snowball.estimatedMonthsLeft} 
                          <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest ml-1">Months</span>
                        </p>
                      </div>
                    </div>

                    <div className="pt-6 border-t border-border flex items-start gap-3">
                      <Heart className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                      <p className="text-xs text-muted-foreground leading-relaxed italic">
                        {user?.settings.payoffMethod === 'avalanche' 
                          ? 'Optimized to kill interest first. Minimal waste.' 
                          : user?.settings.payoffMethod === 'snowball'
                          ? 'Psychological wins build momentum. Stick to the plan.'
                          : 'Tailored to your specific situational priorities. A path uniquely yours.'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Efficiency Benchmark (Avalanche or Snowball as secondary) */}
                <div className={cn(
                  "bg-card p-10 rounded-[2.5rem] border transition-all relative overflow-hidden shadow-sm hover:shadow-md border-border"
                )}>
                  <div className="absolute top-6 right-6 bg-muted text-muted-foreground text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-widest flex items-center gap-1 shadow-sm">
                    {user?.settings.payoffMethod === 'avalanche' ? 'Psychological Win' : 'Efficiency Win'}
                  </div>
                  <div className="space-y-8">
                    <div className="flex items-center gap-4">
                      <div className="p-4 rounded-2xl bg-secondary text-foreground">
                        {user?.settings.payoffMethod === 'avalanche' ? <Brain className="w-6 h-6" /> : <TrendingUp className="w-6 h-6" />}
                      </div>
                      <div>
                        <h3 className="text-2xl font-display font-medium text-foreground tracking-tight">
                          {user?.settings.payoffMethod === 'avalanche' ? 'Snowball' : 'Avalanche'}
                        </h3>
                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                          {user?.settings.payoffMethod === 'avalanche' ? 'Alternative: Mind' : 'Alternative: Math'}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-8 tabular-nums">
                      <div className="space-y-1">
                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Interest Paid</p>
                        <p className="text-2xl font-display font-bold text-foreground opacity-60">
                          {formatCurrency(
                             user?.settings.payoffMethod === 'avalanche' ? strategyData.snowball.projection[strategyData.snowball.projection.length - 1].totalInterestPaid :
                             strategyData.avalanche.projection[strategyData.avalanche.projection.length - 1].totalInterestPaid,
                             user?.settings.currency, user?.settings.locale
                          )}
                        </p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Debt Freedom</p>
                        <p className="text-2xl font-display font-bold text-foreground opacity-60">
                           {user?.settings.payoffMethod === 'avalanche' ? strategyData.snowball.estimatedMonthsLeft :
                            strategyData.avalanche.estimatedMonthsLeft}
                           <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest ml-1">Months</span>
                        </p>
                      </div>
                    </div>

                    <div className="pt-6 border-t border-border flex items-start gap-3">
                      <Zap className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
                      <p className="text-xs text-muted-foreground leading-relaxed italic">
                        Use this to benchmark your chosen strategy. Every choice has a mathematical or emotional trade-off.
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
                      Compared to the {user?.settings.payoffMethod === 'avalanche' ? 'Snowball' : 'Avalanche'} method, your selected strategy results in {formatCurrency(strategyData.interestSaved)} {strategyData.interestSaved >= 0 ? 'less' : 'more'} interest paid.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-12 tabular-nums">
                  <div className="text-center">
                    <p className="text-[10px] font-bold text-primary uppercase tracking-widest mb-2">Interest Delta</p>
                    <p className={cn("text-3xl font-display font-bold", strategyData.interestSaved >= 0 ? "text-primary" : "text-red-500")}>
                      {strategyData.interestSaved < 0 ? '+' : '-'}{formatCurrency(Math.abs(strategyData.interestSaved), user?.settings.currency, user?.settings.locale)}
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-[10px] font-bold text-primary uppercase tracking-widest mb-2">Time Difference</p>
                    <p className="text-3xl font-display font-bold text-primary">
                      {Math.abs(strategyData.avalanche.estimatedMonthsLeft - (user?.settings.payoffMethod === 'avalanche' ? strategyData.snowball.estimatedMonthsLeft : (user?.settings.payoffMethod === 'hybrid' ? strategyData.hybrid.estimatedMonthsLeft : strategyData.snowball.estimatedMonthsLeft)))} <span className="text-xs font-bold uppercase tracking-widest">Months</span>
                    </p>
                  </div>
                </div>
              </div>

              <StrategyComparison 
                debts={debts} 
                milestones={milestones}
                extraPayment={simulatedExtraPayment}
              />

              <div className="p-8 bg-secondary/30 border border-border/50 rounded-[2rem] flex gap-6 items-start">
                <Brain className="w-6 h-6 text-primary shrink-0 mt-1" />
                <div className="space-y-4">
                  <span className="font-bold text-foreground uppercase tracking-widest block mb-2">Architect's Note</span>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    While the Avalanche method is mathematically superior, and the Snowball method offers psychological momentum, the <span className="text-foreground font-bold">Hybrid Path</span> is designed for the strategist who knows their situation better than any algorithm. 
                  </p>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Whether you're prioritizing a high-stress creditor, a family loan, or a specific floating rate, this custom order acknowledges that financial freedom is as much about peace of mind as it is about pennies. The "best" strategy is the one you believe in.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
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
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700 delay-300">
      <div className="flex items-center gap-4">
        <div className="p-3 bg-primary/10 rounded-2xl border border-primary/20">
          <BarChart3 className="w-6 h-6 text-primary" />
        </div>
        <div className="space-y-1">
          <h2 className="text-2xl font-display font-medium text-foreground tracking-tight">Direct Method Comparison</h2>
          <p className="text-xs text-muted-foreground uppercase font-bold tracking-widest italic">Simulation Pulse</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Snowball Card */}
        <div className={cn(
          "bg-card border p-8 rounded-[2.5rem] space-y-6 shadow-sm transition-all",
          winner === 'Snowball' ? "border-primary/40 ring-1 ring-primary/20 bg-primary/5" : "border-border"
        )}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-xl">
                <TrendingUp className="w-5 h-5 text-primary" />
              </div>
              <h3 className="text-lg font-display font-medium">The Snowball</h3>
            </div>
            {winner === 'Snowball' && interestDifference > 0 && (
              <span className="text-[10px] bg-primary text-primary-foreground px-3 py-1 rounded-full font-bold uppercase tracking-widest shadow-sm">Cheaper</span>
            )}
          </div>
          <div className="grid grid-cols-1 gap-6">
            <div className="space-y-1">
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Projected Interest</p>
              <p className="text-3xl font-display font-bold tabular-nums text-foreground">{formatCurrency(snowballInterest)}</p>
            </div>
            <div className="space-y-1">
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Freedom Timeline</p>
              <p className="text-2xl font-display font-bold tabular-nums text-foreground">{snowballStats.estimatedMonthsLeft} <span className="text-sm font-bold text-muted-foreground uppercase">Months</span></p>
            </div>
          </div>
        </div>

        {/* Avalanche Card */}
        <div className={cn(
          "bg-card border p-8 rounded-[2.5rem] space-y-6 shadow-sm transition-all",
          winner === 'Avalanche' ? "border-primary/40 ring-1 ring-primary/20 bg-primary/5" : "border-border"
        )}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-xl">
                <Zap className="w-5 h-5 text-primary" />
              </div>
              <h3 className="text-lg font-display font-medium">The Avalanche</h3>
            </div>
            {winner === 'Avalanche' && interestDifference > 0 && (
              <span className="text-[10px] bg-primary text-primary-foreground px-3 py-1 rounded-full font-bold uppercase tracking-widest shadow-sm">Cheaper</span>
            )}
          </div>
          <div className="grid grid-cols-1 gap-6">
            <div className="space-y-1">
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Projected Interest</p>
              <p className="text-3xl font-display font-bold tabular-nums text-foreground">{formatCurrency(avalancheInterest)}</p>
            </div>
            <div className="space-y-1">
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Freedom Timeline</p>
              <p className="text-2xl font-display font-bold tabular-nums text-foreground">{avalancheStats.estimatedMonthsLeft} <span className="text-sm font-bold text-muted-foreground uppercase">Months</span></p>
            </div>
          </div>
        </div>

        {/* Comparison Insight */}
        <div className="md:col-span-2 p-8 bg-primary/5 rounded-[2.5rem] border border-primary/20 flex items-start gap-6 shadow-sm">
          <div className="p-3 bg-primary rounded-2xl shrink-0 text-primary-foreground shadow-md">
            <Info className="w-6 h-6" />
          </div>
          <div className="space-y-3">
            <h4 className="text-lg font-display font-bold text-primary">Strategy Insight</h4>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {interestDifference > 0 ? (
                <>The <span className="font-extrabold text-foreground">{winner}</span> method is your most efficient path, saving you <span className="font-extrabold text-primary">{formatCurrency(interestDifference)}</span> in total interest bleed over the life of your debt.</>
              ) : (
                <>Both methods result in the same total interest paid, giving you full flexibility to choose based on psychological preference.</>
              )}
              {monthsDifference > 0 ? (
                <> It also accelerates your freedom by <span className="font-extrabold text-foreground">{monthsDifference} months</span> compared to the alternative method.</>
              ) : (
                <> Both methods share identical payoff timelines of <span className="font-extrabold text-foreground">{snowballStats.estimatedMonthsLeft} months</span>.</>
              )}
            </p>
            <p className="text-xs text-muted-foreground italic leading-relaxed pt-2 opacity-80">
              Note: This simulation considers your current balances, APRs, and the extra payment intensity you've selected above.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
