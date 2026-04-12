import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Brain, ChevronRight, ChevronLeft, CheckCircle2, AlertCircle, ShoppingBag, Heart, ShieldCheck, Clock, TrendingUp, DollarSign as DollarIcon, ArrowRight } from 'lucide-react';
import { cn, formatCurrency } from '../lib/utils';
import { useDebt } from './DebtContext';
import { useAuth } from './AuthContext';
import { calculatePayoffStats } from '../services/calculationEngine';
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
  Label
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
  const { user } = useAuth();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [isFinished, setIsFinished] = useState(false);
  const [isSimulationMode, setIsSimulationMode] = useState(false);
  const [purchasePrice, setPurchasePrice] = useState('100');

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
    <div className="max-w-2xl mx-auto px-4 py-12 space-y-8">
      <div className="space-y-2 text-center">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-black dark:bg-white text-white dark:text-black mb-4">
          <Brain className="w-6 h-6" />
        </div>
        <h1 className="text-3xl font-sans font-medium tracking-tight">Decision Lab</h1>
        <p className="text-gray-500 dark:text-gray-400 font-mono text-sm uppercase tracking-widest">Impulse Interceptor</p>
      </div>

      {/* Purchase Price Input */}
      <div className="bg-gray-50 dark:bg-gray-900 p-6 rounded-3xl border border-gray-100 dark:border-gray-800 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="p-3 rounded-2xl bg-white dark:bg-black border border-gray-100 dark:border-gray-800">
            <DollarIcon className="w-5 h-5 text-emerald-500" />
          </div>
          <div>
            <h3 className="text-sm font-bold uppercase tracking-widest">Purchase Price</h3>
            <p className="text-xs text-gray-500">How much are you planning to spend?</p>
          </div>
        </div>
        <div className="flex items-center gap-3 bg-white dark:bg-black p-2 rounded-2xl border border-gray-100 dark:border-gray-800 w-full md:w-auto">
          <span className="text-gray-400 pl-2">$</span>
          <input 
            type="number"
            value={purchasePrice}
            onChange={e => setPurchasePrice(e.target.value)}
            className="bg-transparent border-none p-0 text-sm focus:ring-0 font-mono w-24"
            placeholder="0.00"
          />
        </div>
      </div>

      {/* Simulation Mode Toggle */}
      <div className="bg-gray-50 dark:bg-gray-900 p-6 rounded-3xl border border-gray-100 dark:border-gray-800 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className={cn(
            "w-12 h-6 rounded-full p-1 cursor-pointer transition-colors duration-300",
            isSimulationMode ? "bg-blue-500" : "bg-gray-300 dark:bg-gray-700"
          )} onClick={() => setIsSimulationMode(!isSimulationMode)}>
            <motion.div 
              animate={{ x: isSimulationMode ? 24 : 0 }}
              className="w-4 h-4 bg-white rounded-full shadow-sm"
            />
          </div>
          <div>
            <h3 className="text-sm font-bold uppercase tracking-widest">Simulation Mode</h3>
            <p className="text-xs text-gray-500">Visualize the true cost of this purchase</p>
          </div>
        </div>

        {isSimulationMode && (
          <div className="bg-blue-500/10 text-blue-500 px-3 py-1 rounded-xl text-[10px] font-mono uppercase font-bold">
            Simulating
          </div>
        )}
      </div>

      {isSimulationMode && simulationData && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl p-8 space-y-8 shadow-xl shadow-black/5"
        >
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div className="space-y-1">
              <h3 className="text-sm font-mono text-gray-400 uppercase tracking-widest">The Cost of Delay</h3>
              <p className="text-3xl font-bold tracking-tighter text-red-500">
                {formatCurrency(simulationData.totalCost, user?.settings.currency, user?.settings.locale)}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-8">
              <div>
                <p className="text-[10px] font-mono text-gray-400 uppercase tracking-widest mb-1">Extra Interest</p>
                <p className="text-lg font-medium">+{formatCurrency(simulationData.totalInterestDelay, user?.settings.currency, user?.settings.locale)}</p>
              </div>
              <div>
                <p className="text-[10px] font-mono text-gray-400 uppercase tracking-widest mb-1">Time Added</p>
                <p className="text-lg font-medium">+{simulationData.monthsDelay} Months</p>
              </div>
            </div>
          </div>

          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={simulationData.chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorBaseline" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#9ca3af" stopOpacity={0.1} />
                    <stop offset="95%" stopColor="#9ca3af" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorSimulated" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.1} />
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f1f1" />
                <XAxis 
                  dataKey="formattedDate" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fill: '#9ca3af' }}
                  minTickGap={40}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fill: '#9ca3af' }}
                  tickFormatter={(value) => `$${value >= 1000 ? (value / 1000).toFixed(0) + 'k' : value}`}
                />
                <Tooltip 
                  content={({ active, payload, label }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-4 rounded-xl shadow-xl space-y-2">
                          <p className="text-xs font-mono text-gray-500 uppercase tracking-widest">{label}</p>
                          <div className="space-y-1">
                            <p className="text-xs font-medium text-gray-400">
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
                  stroke="#9ca3af"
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
                <ReferenceLine 
                  x={simulationData.chartData[0].formattedDate} 
                  stroke="#ef4444" 
                  strokeDasharray="3 3"
                >
                  <Label 
                    value="Purchase" 
                    position="top" 
                    fill="#ef4444" 
                    fontSize={10} 
                    fontFamily="monospace"
                    offset={10}
                  />
                </ReferenceLine>
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-6 bg-gray-50 dark:bg-black rounded-2xl border border-gray-100 dark:border-gray-800 space-y-4">
              <h4 className="text-xs font-mono text-gray-400 uppercase tracking-widest">How it's calculated</h4>
              <div className="space-y-3">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-500">Purchase Price</span>
                  <span className="font-mono">{formatCurrency(parseFloat(purchasePrice) || 0, user?.settings.currency, user?.settings.locale)}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-500">Opportunity Cost (Interest)</span>
                  <span className="font-mono text-red-500">+{formatCurrency(simulationData.totalInterestDelay, user?.settings.currency, user?.settings.locale)}</span>
                </div>
                <div className="pt-3 border-t border-gray-200 dark:border-gray-800 flex justify-between items-center">
                  <span className="font-medium">Total Financial Impact</span>
                  <span className="font-bold text-red-500">{formatCurrency(simulationData.totalCost, user?.settings.currency, user?.settings.locale)}</span>
                </div>
              </div>
            </div>

            <div className="p-6 bg-gray-50 dark:bg-black rounded-2xl border border-gray-100 dark:border-gray-800 space-y-4">
              <h4 className="text-xs font-mono text-gray-400 uppercase tracking-widest">The Time Penalty</h4>
              <p className="text-sm text-gray-500 leading-relaxed">
                By spending this money now, you are choosing to keep your debt for an additional <span className="text-black dark:text-white font-bold">{simulationData.monthsDelay} months</span>. 
                This is because that principal remains in your accounts, accruing interest at your current APRs instead of being eliminated today.
              </p>
            </div>
          </div>

          <div className="p-4 bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-900/20 rounded-2xl flex gap-3 items-center">
            <AlertCircle className="w-4 h-4 text-blue-500 flex-shrink-0" />
            <p className="text-[10px] text-blue-600 dark:text-blue-400 uppercase font-mono tracking-wider">
              This purchase would shift your debt-free target by {simulationData.monthsDelay} {simulationData.monthsDelay === 1 ? 'month' : 'months'}. Consider if this trade-off aligns with your current needs and priorities.
            </p>
          </div>
        </motion.div>
      )}

      <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl overflow-hidden shadow-xl shadow-black/5">
        {!isFinished ? (
          <div className="p-8 space-y-8">
            {/* Progress Bar */}
            <div className="space-y-2">
              <div className="flex justify-between items-end text-[10px] font-mono text-gray-400 uppercase tracking-widest">
                <span>Step {step + 1} of {QUESTIONS.length}</span>
                <span>{Math.round(progress)}%</span>
              </div>
              <div className="h-1 w-full bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  className="h-full bg-black dark:bg-white"
                />
              </div>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={step}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-2xl bg-gray-50 dark:bg-black border border-gray-100 dark:border-gray-800">
                    {currentQuestion.icon}
                  </div>
                  <div>
                    <h2 className="text-xl font-medium">{currentQuestion.title}</h2>
                    <p className="text-gray-500 dark:text-gray-400 text-sm">{currentQuestion.description}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  {currentQuestion.options.map((option, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSelect(idx)}
                      className="group flex items-center justify-between p-4 rounded-2xl border border-gray-100 dark:border-gray-800 hover:border-black dark:hover:border-white hover:bg-gray-50 dark:hover:bg-black transition-all text-left"
                    >
                      <span className="text-sm font-medium">{option.label}</span>
                      <ChevronRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </button>
                  ))}
                </div>
              </motion.div>
            </AnimatePresence>

            {step > 0 && (
              <button 
                onClick={() => setStep(step - 1)}
                className="flex items-center gap-2 text-xs font-mono text-gray-400 uppercase tracking-widest hover:text-black dark:hover:text-white transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
                Previous Step
              </button>
            )}
          </div>
        ) : (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="p-8 text-center space-y-8"
          >
            <div className={cn("inline-flex items-center justify-center w-16 h-16 rounded-full", getFinalVerdict().bg)}>
              <CheckCircle2 className={cn("w-8 h-8", getFinalVerdict().color)} />
            </div>
            
            <div className="space-y-2">
              <h2 className={cn("text-2xl font-bold uppercase tracking-tighter", getFinalVerdict().color)}>
                {getFinalVerdict().title}
              </h2>
              <div className="flex items-center justify-center gap-2">
                <span className="text-xs font-mono text-gray-400 uppercase tracking-widest">Score:</span>
                <span className={cn("text-lg font-bold font-mono", getFinalVerdict().color)}>
                  {getFinalVerdict().score > 0 ? `+${getFinalVerdict().score}` : getFinalVerdict().score}
                </span>
              </div>
              <p className="text-gray-600 dark:text-gray-300 max-w-sm mx-auto">
                {getFinalVerdict().desc}
              </p>
              <div className="pt-2">
                <p className="text-xs font-mono text-gray-400 uppercase tracking-widest">Planned Purchase:</p>
                <p className="text-xl font-bold font-mono">
                  {formatCurrency(parseFloat(purchasePrice) || 0, user?.settings.currency, user?.settings.locale)}
                </p>
              </div>
            </div>

            <div className="bg-gray-50 dark:bg-black rounded-2xl p-6 text-left space-y-4 border border-gray-100 dark:border-gray-800">
              <h3 className="text-xs font-mono text-gray-400 uppercase tracking-widest">Score Breakdown</h3>
              <div className="space-y-2">
                <p className="text-[10px] text-gray-500 leading-relaxed mb-2">
                  Your score is calculated by weighting your answers. High-impact impulse indicators (like "Wants" or emotional triggers) carry more weight.
                </p>
                {getFinalVerdict().breakdown.map((item, i) => (
                  <div key={i} className="flex justify-between items-center text-xs">
                    <span className="text-gray-500">{item.title}</span>
                    <span className={cn("font-mono font-bold", item.score > 0 ? "text-green-500" : "text-red-500")}>
                      {item.score > 0 ? `+${item.score}` : item.score}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-gray-50 dark:bg-black rounded-2xl p-6 text-left space-y-4 border border-gray-100 dark:border-gray-800">
              <h3 className="text-xs font-mono text-gray-400 uppercase tracking-widest">Analysis Summary</h3>
              <div className="space-y-3">
                {QUESTIONS.map((q, i) => (
                  <div key={i} className="flex gap-3 text-xs">
                    <div className="mt-0.5">{q.icon}</div>
                    <p className="text-gray-500 dark:text-gray-400">
                      <span className="font-bold text-black dark:text-white">{q.title}:</span>{" "}
                      {q.options[answers[i]].impact}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <button
              onClick={reset}
              className="w-full bg-black dark:bg-white text-white dark:text-black p-4 rounded-2xl font-medium hover:opacity-90 transition-opacity"
            >
              Start New Analysis
            </button>
          </motion.div>
        )}
      </div>

      <div className="p-6 bg-blue-500/5 border border-blue-500/10 rounded-2xl flex gap-4 items-start">
        <ShoppingBag className="w-5 h-5 text-blue-500 flex-shrink-0 mt-1" />
        <p className="text-xs text-blue-600 dark:text-blue-400 leading-relaxed">
          <span className="font-bold uppercase tracking-widest block mb-1">Pro Tip</span>
          The goal isn't to stop you from spending, but to ensure your spending is a conscious choice, not a reaction. Every dollar saved is a month closer to freedom.
        </p>
      </div>
    </div>
  );
}
