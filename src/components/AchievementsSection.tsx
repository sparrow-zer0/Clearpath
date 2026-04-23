import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, Star, Zap, Award, Medal, ShieldCheck, Heart, Lock, CheckCircle2 } from 'lucide-react';
import { useAuth } from './AuthContext';
import { ACHIEVEMENTS } from '../achievements';
import { Achievement } from '../types';

const ICON_MAP: Record<string, any> = {
  Zap,
  Award,
  Trophy,
  Medal,
  Star,
  ShieldCheck,
  Heart
};

export default function AchievementsSection() {
  const { user } = useAuth();
  const unlockedAchievements = user?.achievements || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Achievements</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Track your progress and earn badges for consistent habits.
          </p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 rounded-full text-sm font-medium">
          <Trophy className="w-4 h-4" />
          <span>{unlockedAchievements.length} / {ACHIEVEMENTS.length} earned</span>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {ACHIEVEMENTS.map((ach) => {
          const isUnlocked = unlockedAchievements.some(ua => ua.id === ach.id);
          const unlockedData = unlockedAchievements.find(ua => ua.id === ach.id);
          const Icon = ICON_MAP[ach.iconName] || Award;

          return (
            <motion.div
              key={ach.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              whileHover={{ scale: 1.02 }}
              className={`relative overflow-hidden p-4 rounded-2xl border transition-all ${
                isUnlocked 
                  ? 'bg-white dark:bg-slate-800 border-amber-200 dark:border-amber-900/50 shadow-lg shadow-amber-500/5' 
                  : 'bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 opacity-60'
              }`}
            >
              <div className="flex flex-col items-center text-center gap-3">
                <div className={`p-3 rounded-full ${
                  isUnlocked 
                    ? 'bg-amber-100 dark:bg-amber-900/50 text-amber-600 dark:text-amber-400' 
                    : 'bg-slate-200 dark:bg-slate-800 text-slate-400'
                }`}>
                  {isUnlocked ? (
                    <Icon className="w-8 h-8" />
                  ) : (
                    <Lock className="w-8 h-8 opacity-40" />
                  )}
                </div>
                
                <div>
                  <h3 className={`font-bold text-sm ${
                    isUnlocked ? 'text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400'
                  }`}>
                    {ach.title}
                  </h3>
                  <p className="text-[10px] leading-tight text-slate-500 dark:text-slate-500 mt-1">
                    {ach.description}
                  </p>
                </div>

                {isUnlocked && unlockedData && (
                  <div className="flex items-center gap-1 mt-1 text-[10px] text-green-600 dark:text-green-500 font-medium">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>{new Date(unlockedData.unlockedAt).toLocaleDateString()}</span>
                  </div>
                )}
              </div>
              
              {/* Shine effect for unlocked badges */}
              {isUnlocked && (
                <motion.div 
                  initial={{ x: '-100%' }}
                  animate={{ x: '200%' }}
                  transition={{ duration: 2, repeat: Infinity, ease: 'linear', repeatDelay: 3 }}
                  className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-12"
                />
              )}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
