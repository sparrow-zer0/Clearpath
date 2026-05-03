import React from 'react';
import { motion } from 'motion/react';
import { useAuth } from './AuthContext';
import { cn } from '../lib/utils';
import { Flame, CheckCircle2, TrendingUp, Zap, Calendar } from 'lucide-react';

export default function DailyPulse() {
  const { user } = useAuth();
  
  if (!user) return null;

  const streak = user.streaks?.awareness?.current || 0;
  const longestStreak = user.streaks?.awareness?.longest || 0;

  return (
    <div className="space-y-6 sticky top-24">
      {/* Awareness Streak Component */}
      <div className="bg-card border border-border rounded-[2.5rem] p-8 space-y-8 overflow-hidden relative shadow-sm">
        {/* Background Sparkle */}
        <div className="absolute -top-12 -right-12 w-32 h-32 bg-primary/5 rounded-full blur-2xl" />
        
        <div className="space-y-2 relative z-10">
          <div className="flex items-center gap-2 text-[10px] font-bold text-primary uppercase tracking-[0.2em]">
            <Flame className="w-3 h-3" />
            Daily Pulse
          </div>
          <h3 className="text-2xl font-display font-medium text-foreground tracking-tight italic">Your Awareness Streak</h3>
        </div>

        <div className="flex items-center gap-6 relative z-10">
          <div className="h-20 w-20 rounded-3xl bg-secondary flex items-center justify-center relative">
            <span className="text-4xl font-display font-bold text-foreground tabular-nums">{streak}</span>
            {streak > 0 && (
                <motion.div 
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="absolute -top-2 -right-2 bg-primary text-primary-foreground p-1.5 rounded-lg shadow-lg"
                >
                    <Zap className="w-3 h-3 fill-current" />
                </motion.div>
            )}
          </div>
          <div className="space-y-1">
            <p className="text-sm font-bold text-foreground">Active Days</p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Consistently tracking your path for <span className="text-foreground font-bold">{streak}</span> days.
            </p>
          </div>
        </div>

        <div className="space-y-4 pt-4 border-t border-border relative z-10">
            <div className="flex justify-between items-center text-[10px] font-bold text-muted-foreground uppercase tracking-widest italic">
                <span>Personal Best</span>
                <span className="text-foreground">{longestStreak} Days</span>
            </div>
            <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden">
                <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(100, (streak / Math.max(1, longestStreak)) * 100)}%` }}
                    className="h-full bg-primary rounded-full"
                />
            </div>
        </div>
      </div>

      {/* Snapshot Stats */}
      <div className="bg-secondary/40 border border-border rounded-[2rem] p-6 space-y-6">
        <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-background flex items-center justify-center shadow-sm">
                <CheckCircle2 className="w-4 h-4 text-primary" />
            </div>
            <p className="text-xs font-bold text-foreground uppercase tracking-widest">Tracking Stats</p>
        </div>

        <div className="grid grid-cols-1 gap-4">
            <div className="flex justify-between items-center bg-background/50 p-3 rounded-xl border border-border/50">
                <div className="flex items-center gap-3">
                    <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground font-medium">Logged Payments</span>
                </div>
                <span className="text-xs font-bold text-foreground tabular-nums">{user.counters?.trackedExpenses || 0}</span>
            </div>
            <div className="flex justify-between items-center bg-background/50 p-3 rounded-xl border border-border/50">
                <div className="flex items-center gap-3">
                    <TrendingUp className="w-3.5 h-3.5 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground font-medium">Budget Reviews</span>
                </div>
                <span className="text-xs font-bold text-foreground tabular-nums">{user.counters?.reviewedBudget || 0}</span>
            </div>
        </div>
        
        <p className="text-[10px] text-muted-foreground italic text-center px-4 leading-relaxed">
            Passive tracking active. Every visit reinforces your financial foundation.
        </p>
      </div>
    </div>
  );
}
