import React from 'react';
import { Shield, Lock, Eye, Heart, Info, CheckCircle2, ShieldCheck, Database, Key, ArrowRight, Cpu, Users } from 'lucide-react';
import { motion } from 'motion/react';

export default function AboutPrivacy() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-sans font-medium tracking-tight">About & Privacy</h1>
        <p className="text-gray-500 font-mono text-sm uppercase tracking-widest">Our commitment to you and your data</p>
      </div>

      <div className="grid grid-cols-1 gap-12">
        {/* Mission / About Card */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-8 md:p-12 rounded-[2.5rem] shadow-xl shadow-black/5 relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 p-8 opacity-5">
            <Heart className="w-32 h-32 text-red-500" />
          </div>
          <div className="relative z-10 space-y-6">
            <div className="flex items-center gap-3 text-red-500">
              <Heart className="w-6 h-6 fill-current" />
              <h2 className="text-xl font-bold uppercase tracking-widest font-mono text-xs">Our Mission</h2>
            </div>
            <h3 className="text-2xl md:text-3xl font-sans font-medium leading-tight">
              We build tools to help you reclaim your financial freedom through awareness, discipline, and better decisions.
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-6">
              <div className="space-y-3">
                <h4 className="font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  No Judgment
                </h4>
                <p className="text-gray-600 dark:text-gray-400 text-sm leading-relaxed">
                  Debt is a math problem, not a character flaw. We focus on solutions and momentum, not guilt.
                </p>
              </div>
              <div className="space-y-3">
                <h4 className="font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Radical Transparency
                </h4>
                <p className="text-gray-600 dark:text-gray-400 text-sm leading-relaxed">
                  You should always know exactly how your data is used and how your progress is calculated.
                </p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Data Transparency Report Card */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-8 md:p-12 rounded-[2.5rem] shadow-xl shadow-black/5"
        >
          <div className="flex items-center gap-3 mb-12">
            <div className="p-3 bg-blue-500/10 rounded-2xl text-blue-500">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight">Data Transparency Report</h2>
              <p className="text-sm text-gray-600 dark:text-gray-400">How we handle your sensitive financial information.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
            {/* What We Collect */}
            <div className="space-y-8">
              <h3 className="text-xs font-mono text-gray-400 uppercase tracking-[0.2em] border-b border-gray-100 dark:border-gray-800 pb-4">What We Collect</h3>
              
              <div className="space-y-6">
                <div className="flex gap-4">
                  <div className="mt-1 p-2 bg-gray-50 dark:bg-black rounded-xl">
                    <Eye className="w-4 h-4 text-gray-400" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm">Debt Profiles</h4>
                    <p className="text-xs text-gray-500 mt-1 leading-relaxed">Balances, interest rates, and creditor names to power your payoff simulations.</p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="mt-1 p-2 bg-gray-50 dark:bg-black rounded-xl">
                    <Database className="w-4 h-4 text-gray-400" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm">Financial Habits</h4>
                    <p className="text-xs text-gray-500 mt-1 leading-relaxed">Your daily check-ins and monthly habit responses to track behavioral change.</p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="mt-1 p-2 bg-gray-50 dark:bg-black rounded-xl">
                    <Info className="w-4 h-4 text-gray-400" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm">Payment History</h4>
                    <p className="text-xs text-gray-500 mt-1 leading-relaxed">A log of payments you've made to update your remaining balances and projections.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* How We Protect It */}
            <div className="space-y-8">
              <h3 className="text-xs font-mono text-gray-400 uppercase tracking-[0.2em] border-b border-gray-100 dark:border-gray-800 pb-4">How We Protect It</h3>
              
              <div className="space-y-6">
                <div className="flex gap-4">
                  <div className="mt-1 p-2 bg-emerald-500/10 rounded-xl">
                    <Lock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm">Encrypted Storage</h4>
                    <p className="text-xs text-gray-500 mt-1 leading-relaxed">All data is stored in secure, encrypted cloud databases with strict access controls.</p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="mt-1 p-2 bg-emerald-500/10 rounded-xl">
                    <Key className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm">You Own Your Data</h4>
                    <p className="text-xs text-gray-500 mt-1 leading-relaxed">You can download your entire history as a CSV or delete your account permanently at any time.</p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="mt-1 p-2 bg-emerald-500/10 rounded-xl">
                    <Shield className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm">Identity Separation</h4>
                    <p className="text-xs text-gray-500 mt-1 leading-relaxed">Your financial data is tied to your unique user ID and is never shared with third parties.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Data Anatomy Section */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="space-y-8"
        >
          <div className="text-center space-y-2">
            <h2 className="text-xl font-bold tracking-tight">Data Anatomy</h2>
            <p className="text-sm text-gray-500">Visualizing how your identity and finances are separated.</p>
          </div>

          <div className="flex flex-col md:flex-row items-center gap-8 md:gap-4 lg:gap-12 pb-8">
            {/* Identity Token Card */}
            <div className="flex-1 w-full bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-8 rounded-[2rem] shadow-sm">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 bg-blue-500/10 rounded-lg text-blue-500">
                  <Key className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-sm">Identity Token</h3>
              </div>
              <div className="space-y-4 font-mono text-[10px] sm:text-xs">
                <div className="p-3 bg-gray-50 dark:bg-black rounded-xl border border-gray-100 dark:border-gray-800">
                  <span className="text-gray-400">auth_uid:</span> <span className="text-blue-500">"user_8x2f...k9m7"</span>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-black rounded-xl border border-gray-100 dark:border-gray-800">
                  <span className="text-gray-400">email:</span> <span className="text-blue-500">"alex@example.com"</span>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-black rounded-xl border border-gray-100 dark:border-gray-800">
                  <span className="text-gray-400">display_name:</span> <span className="text-blue-500">"Alex"</span>
                </div>
              </div>
            </div>

            {/* Separator Arrow */}
            <div className="flex flex-col items-center gap-2 text-gray-300 dark:text-gray-700">
              <div className="p-2 bg-gray-50 dark:bg-gray-800 rounded-full border border-gray-100 dark:border-gray-700">
                <ArrowRight className="w-5 h-5 rotate-90 md:rotate-0" />
              </div>
              <span className="text-[10px] font-mono uppercase tracking-widest text-gray-400 font-bold whitespace-nowrap">
                Decoupled for security
              </span>
            </div>

            {/* Anonymous Financial Record Card */}
            <div className="flex-1 w-full bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-8 rounded-[2rem] shadow-sm">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-500">
                  <Database className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-sm">Financial Record</h3>
              </div>
              <div className="bg-gray-50 dark:bg-black p-4 rounded-xl border border-gray-100 dark:border-gray-800 font-mono text-[10px] sm:text-xs overflow-x-auto">
                <pre className="text-emerald-600 dark:text-emerald-400">
{`{
  "ownerId": "user_8x2f...k9m7",
  "debts": [
    {
      "balance": 14200.50,
      "apr": 18.5,
      "type": "credit_card"
    }
  ],
  "habits": { "checkIn": true }
}`}
                </pre>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Vibe Coding Disclaimer */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3 }}
          className="mt-12 p-8 bg-slate-900/50 dark:bg-slate-900/80 rounded-[2.5rem] border border-blue-500/30 backdrop-blur-sm"
        >
          <div className="flex items-center gap-3 mb-6">
            <Cpu className="text-blue-400 w-6 h-6" />
            <h2 className="text-2xl font-sans font-medium text-white">Built Through Human-AI Collaboration</h2>
          </div>

          <p className="text-slate-300 leading-relaxed mb-8">
            This application was developed using <strong>"Vibe Coding"</strong>—a direct, real-time partnership between 
            a Senior Technical Business Systems Analyst and Advanced AI (Gemini).
          </p>

          <div className="grid md:grid-cols-3 gap-6">
            {/* Point 1 */}
            <div className="space-y-3">
              <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-400">
                <ShieldCheck size={20} />
              </div>
              <h3 className="font-bold text-white text-sm">Iterative Precision</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Every calculation engine and security rule was stress-tested and refactored through conversational 
                iterations to ensure enterprise-grade accuracy.
              </p>
            </div>

            {/* Point 2 */}
            <div className="space-y-3">
              <div className="w-10 h-10 rounded-full bg-indigo-500/10 flex items-center justify-center text-indigo-400">
                <Cpu size={20} />
              </div>
              <h3 className="font-bold text-white text-sm">Clean-Room Logic</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                By leveraging AI Studio, we maintained a modular, strictly typed codebase that is easier to audit 
                and more resilient than traditional manual builds.
              </p>
            </div>

            {/* Point 3 */}
            <div className="space-y-3">
              <div className="w-10 h-10 rounded-full bg-purple-500/10 flex items-center justify-center text-purple-400">
                <Users size={20} />
              </div>
              <h3 className="font-bold text-white text-sm">Transparent Evolution</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                This app didn’t come from a corporate silo; it was built through an open dialogue focused 
                entirely on user freedom and data privacy.
              </p>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-slate-800 italic text-center text-slate-500 text-xs">
            "The future of software isn't just written in code, but in the quality of the collaboration between human intent and machine intelligence."
          </div>
        </motion.div>

        {/* Footer Note */}
        <p className="text-center text-xs text-gray-400 italic">
          Last Updated: {new Date().toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}. 
          We never sell your data to lenders or advertisers.
        </p>
      </div>
    </div>
  );
}
