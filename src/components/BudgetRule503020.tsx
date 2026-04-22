import React from 'react';
import { motion } from 'motion/react';
import { HelpCircle, Info, TrendingUp, ShieldCheck, Heart } from 'lucide-react';
import { formatCurrency, cn } from '../lib/utils';

interface Props {
  income: number;
  needs: number;
  wants: number;
  savings: number;
}

export default function BudgetRule503020({ income, needs, wants, savings }: Props) {
  if (!income || income <= 0) return null;

  const needsPercent = Math.round((needs / income) * 100);
  const wantsPercent = Math.round((wants / income) * 100);
  const savingsPercent = Math.round((savings / income) * 100);

  const getStatus = (percent: number, target: number) => {
    const diff = percent - target;
    if (Math.abs(diff) <= 5) return 'optimal';
    if (diff > 0) return 'over';
    return 'under';
  };

  const needsStatus = getStatus(needsPercent, 50);
  const wantsStatus = getStatus(wantsPercent, 30);
  const savingsStatus = getStatus(savingsPercent, 20);

  const exampleAllocations = [
    { label: 'Essentials (50%)', value: income * 0.5, icon: <ShieldCheck className="w-4 h-4 text-slate-500" /> },
    { label: 'Lifestyle (30%)', value: income * 0.3, icon: <Heart className="w-4 h-4 text-emerald-500" /> },
    { label: 'Savings & Debt (20%)', value: income * 0.2, icon: <TrendingUp className="w-4 h-4 text-purple-500" /> },
  ];

  return (
    <div className="space-y-8 bg-gray-50 dark:bg-gray-900/50 p-8 rounded-3xl border border-gray-100 dark:border-gray-800">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h3 className="text-xl font-medium">50/30/20 Analysis</h3>
            <div className="group relative">
              <HelpCircle className="w-4 h-4 text-gray-400 cursor-help" />
              <div className="absolute bottom-full left-0 mb-2 w-64 p-3 bg-black text-white text-xs rounded-xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                A popular budgeting rule: 50% for Needs, 30% for Wants, and 20% for Savings & Debt Payoff.
              </div>
            </div>
          </div>
          <p className="text-sm text-gray-500 italic">How your current allocations compare to standard guidelines.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Needs Analysis */}
        <div className="space-y-4">
          <div className="flex justify-between items-end">
            <p className="text-[10px] font-mono text-gray-400 uppercase tracking-widest">Needs (Target: 50%)</p>
            <span className={cn(
              "text-lg font-bold",
              needsStatus === 'optimal' ? 'text-green-500' : needsStatus === 'over' ? 'text-red-500' : 'text-blue-500'
            )}>
              {needsPercent}%
            </span>
          </div>
          <div className="h-1.5 w-full bg-gray-200 dark:bg-gray-800 rounded-full overflow-hidden">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, needsPercent)}%` }}
              className={cn(
                "h-full rounded-full",
                needsStatus === 'optimal' ? 'bg-green-500' : needsStatus === 'over' ? 'bg-red-500' : 'bg-blue-500'
              )}
            />
          </div>
          <p className="text-[10px] text-gray-500 leading-tight">
            {needsStatus === 'optimal' ? 'Perfect balance for non-negotiables.' : 
             needsStatus === 'over' ? 'Try auditing your fixed costs like insurance or utilities.' : 
             'You have significant breathing room in your core expenses!'}
          </p>
        </div>

        {/* Wants Analysis */}
        <div className="space-y-4">
          <div className="flex justify-between items-end">
            <p className="text-[10px] font-mono text-gray-400 uppercase tracking-widest">Wants (Target: 30%)</p>
            <span className={cn(
              "text-lg font-bold",
              wantsStatus === 'optimal' ? 'text-green-500' : wantsStatus === 'over' ? 'text-orange-500' : 'text-emerald-500'
            )}>
              {wantsPercent}%
            </span>
          </div>
          <div className="h-1.5 w-full bg-gray-200 dark:bg-gray-800 rounded-full overflow-hidden">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, wantsPercent)}%` }}
              className={cn(
                "h-full rounded-full",
                wantsStatus === 'optimal' ? 'bg-green-500' : wantsStatus === 'over' ? 'bg-orange-500' : 'bg-emerald-500'
              )}
            />
          </div>
          <p className="text-[10px] text-gray-500 leading-tight">
            {wantsStatus === 'optimal' ? 'Great job enjoying life while staying disciplined.' : 
             wantsStatus === 'over' ? 'Lifestyle creep detected. Consider the "stress test" below.' : 
             'You might be being too frugal! Life is for living too.'}
          </p>
        </div>

        {/* Savings Analysis */}
        <div className="space-y-4">
          <div className="flex justify-between items-end">
            <p className="text-[10px] font-mono text-gray-400 uppercase tracking-widest">Savings/Debt (Target: 20%)</p>
            <span className={cn(
              "text-lg font-bold",
              savingsStatus === 'optimal' ? 'text-green-500' : savingsStatus === 'over' ? 'text-purple-500' : 'text-red-500'
            )}>
              {savingsPercent}%
            </span>
          </div>
          <div className="h-1.5 w-full bg-gray-200 dark:bg-gray-800 rounded-full overflow-hidden">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, savingsPercent)}%` }}
              className={cn(
                "h-full rounded-full",
                savingsStatus === 'optimal' ? 'bg-green-500' : savingsStatus === 'over' ? 'bg-purple-500' : 'bg-red-500'
              )}
            />
          </div>
          <p className="text-[10px] text-gray-500 leading-tight">
            {savingsStatus === 'optimal' ? 'Healthy trajectory for wealth and freedom.' : 
             savingsStatus === 'over' ? 'Aggressive payoff! You are speeding toward freedom.' : 
             'Priority found: We need to increase this % to accelerate your Freedom Date.'}
          </p>
        </div>
      </div>

      {/* Example Allocation Section */}
      <div className="pt-8 border-t border-gray-200 dark:border-gray-800">
        <div className="flex items-center gap-2 mb-6">
          <Info className="w-4 h-4 text-blue-500" />
          <h4 className="text-sm font-medium">Standard 50/30/20 Template</h4>
          <span className="text-[10px] font-mono text-gray-400 uppercase">(Based on your income)</span>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {exampleAllocations.map((item, idx) => (
            <div key={idx} className="p-4 bg-white dark:bg-black rounded-2xl border border-gray-100 dark:border-gray-800 flex items-center gap-3 shadow-sm group hover:border-blue-200 dark:hover:border-blue-800 transition-all">
              <div className="p-2 bg-gray-50 dark:bg-gray-900 rounded-lg group-hover:scale-110 transition-transform">
                {item.icon}
              </div>
              <div>
                <p className="text-[10px] font-mono text-gray-400 uppercase tracking-widest">{item.label}</p>
                <p className="text-lg font-bold">{formatCurrency(item.value)}</p>
              </div>
            </div>
          ))}
        </div>
        <p className="mt-4 text-[10px] text-gray-400 italic text-center">
          Note: This is a general guide. Your specific journey might require more aggressive savings (20%+) or higher housing costs (50%+) depending on your location and goals.
        </p>
      </div>
    </div>
  );
}
