import React from 'react';
import { motion } from 'motion/react';
import { LogIn, TrendingDown, Award, Clock, DollarSign } from 'lucide-react';
import { useAuth } from './AuthContext';

export default function Login() {
  const { login } = useAuth();

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-white dark:bg-black p-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full space-y-12 text-center"
      >
        <div className="space-y-4">
          <div className="w-16 h-16 bg-black dark:bg-white rounded-2xl mx-auto flex items-center justify-center">
            <TrendingDown className="w-8 h-8 text-white dark:text-black" />
          </div>
          <h1 className="text-4xl font-medium tracking-tight text-black dark:text-white">Debt Payoff</h1>
          <p className="text-gray-500 dark:text-gray-400 text-lg">
            Master your debt, one step at a time.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <FeatureCard icon={<Award className="w-5 h-5" />} label="Milestones" />
          <FeatureCard icon={<Clock className="w-5 h-5" />} label="Payoff Strategy" />
          <FeatureCard icon={<DollarSign className="w-5 h-5" />} label="Interest Savings" />
          <FeatureCard icon={<TrendingDown className="w-5 h-5" />} label="Debt Tracking" />
        </div>

        <button 
          onClick={login}
          className="w-full flex items-center justify-center gap-3 bg-black dark:bg-white text-white dark:text-black p-4 rounded-2xl font-medium hover:opacity-90 transition-opacity"
        >
          <LogIn className="w-5 h-5" />
          Sign in with Google
        </button>

        <p className="text-xs text-gray-400 font-mono uppercase tracking-widest">
          Secure & Minimalist Financial Freedom
        </p>
      </motion.div>
    </div>
  );
}

function FeatureCard({ icon, label }: { icon: React.ReactNode, label: string }) {
  return (
    <div className="p-4 border border-gray-100 dark:border-gray-800 rounded-xl flex flex-col items-center gap-2">
      <div className="text-black dark:text-white">{icon}</div>
      <span className="text-xs font-mono text-gray-500 uppercase tracking-widest">{label}</span>
    </div>
  );
}
