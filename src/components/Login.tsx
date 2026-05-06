import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LogIn, 
  TrendingDown, 
  Award, 
  ShieldCheck, 
  ArrowRight, 
  Mail, 
  Lock, 
  AtSign, 
  User, 
  Fingerprint, 
  Flame,
  ChevronRight,
  Sparkles
} from 'lucide-react';
import { useAuth } from './AuthContext';
import { cn } from '../lib/utils';

export default function Login() {
  const { login, emailLogin, signup } = useAuth();
  const [mode, setMode] = useState<'landing' | 'login' | 'signup'>('landing');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      if (mode === 'login') {
        await emailLogin(email, password);
      } else {
        await signup(email, password, name);
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const socialLogin = async () => {
    setError(null);
    try {
      await login();
    } catch (err: any) {
      setError(err.message || 'Social login failed');
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col font-sans selection:bg-primary/20">
      {/* Background Decor */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute -top-[10%] -left-[5%] w-[40%] h-[40%] bg-primary/5 rounded-full blur-3xl animate-pulse" />
        <div className="absolute top-[40%] -right-[10%] w-[50%] h-[50%] bg-accent/5 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }} />
      </div>

      {/* Nav */}
      <nav className="relative z-10 w-full max-w-7xl mx-auto px-6 py-8 flex items-center justify-between">
        <div className="flex items-center gap-3 group cursor-pointer" onClick={() => setMode('landing')}>
          <div className="p-2 bg-primary text-primary-foreground rounded-xl shadow-sm group-hover:scale-110 transition-transform">
            <Flame className="w-5 h-5" />
          </div>
          <span className="font-serif font-medium text-2xl tracking-tight">Clearpath</span>
        </div>
        
        <button 
          onClick={() => setMode('login')}
          className="text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-foreground transition-colors"
        >
          Sign In
        </button>
      </nav>

      {/* Main Content */}
      <main className="flex-1 relative z-10 flex flex-col items-center justify-center px-6">
        <AnimatePresence mode="wait">
          {mode === 'landing' ? (
            <motion.div 
              key="landing"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-4xl w-full text-center space-y-12 py-12"
            >
              <div className="space-y-6">
                <motion.div 
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.2 }}
                  className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-secondary text-primary text-[10px] font-bold uppercase tracking-[0.2em] border border-border"
                >
                  <Sparkles className="w-3 h-3" />
                  Now in early access
                </motion.div>
                <h1 className="text-6xl md:text-8xl font-serif font-medium leading-[0.9] tracking-tighter text-foreground text-balance">
                  Master your debt with <span className="italic text-primary">absolute</span> clarity.
                </h1>
                <p className="max-w-2xl mx-auto text-lg md:text-xl text-muted-foreground font-medium leading-relaxed text-pretty">
                  The data-driven lab for achieving financial freedom. Track payments, optimize strategies, and reach your milestones faster.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
                <button 
                  onClick={() => setMode('signup')}
                  className="w-full sm:w-auto px-10 py-5 bg-primary text-primary-foreground rounded-[2rem] font-bold text-lg shadow-float hover:scale-105 active:scale-95 transition-all flex items-center justify-center gap-3 group"
                >
                  Start Your Journey <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </button>
                <div className="flex -space-x-3 items-center px-4">
                   {[1, 2, 3, 4].map(i => (
                     <div key={i} className="w-10 h-10 rounded-full border-2 border-background bg-secondary flex items-center justify-center text-[10px] font-bold overflow-hidden ring-1 ring-border">
                        <img 
                          src={`https://i.pravatar.cc/100?u=user${i}`} 
                          alt="User" 
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                     </div>
                   ))}
                   <div className="pl-4 text-xs font-medium text-muted-foreground">
                      Join 2,400+ freedom seekers
                   </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-12">
                <Feature icon={<TrendingDown className="w-6 h-6" />} title="Optimization" desc="Algorithmic payoff strategies tailored to your psychology." />
                <Feature icon={<Award className="w-6 h-6" />} title="Milestones" desc="Visual markers that turn your struggle into a game." />
                <Feature icon={<ShieldCheck className="w-6 h-6" />} title="Privacy First" desc="Zero tracking. Your financial data stays truly yours." />
              </div>
            </motion.div>
          ) : (
            <motion.div 
              key="auth-card"
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 1.05, y: -10 }}
              className="w-full max-w-md"
            >
              <div className="bg-card border border-border p-10 rounded-[3rem] shadow-float space-y-10 relative overflow-hidden">
                {/* Visual Accent */}
                <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -mr-16 -mt-16 blur-xl" />

                <div className="space-y-4 text-center relative z-10">
                  <div className="inline-flex p-3 bg-secondary rounded-2xl text-primary mb-2">
                    <Fingerprint className="w-6 h-6" />
                  </div>
                  <h2 className="text-3xl font-serif font-medium tracking-tight">
                    {mode === 'login' ? 'Welcome Back' : 'Join the Lab'}
                  </h2>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {mode === 'login' 
                      ? 'Secure access to your financial optimization portal.' 
                      : 'Create your private instance and start your journey.'}
                  </p>
                </div>

                {error && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="bg-destructive/10 border border-destructive/20 p-4 rounded-2xl text-destructive text-xs font-bold text-center"
                  >
                    {error}
                  </motion.div>
                )}

                <form onSubmit={handleSubmit} className="space-y-5 relative z-10">
                  {mode === 'signup' && (
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest px-1">Full Name</label>
                      <div className="relative group">
                        <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                        <input 
                          required
                          type="text"
                          value={name}
                          onChange={e => setName(e.target.value)}
                          className="w-full bg-secondary/30 border border-border p-4 pl-12 rounded-2xl text-sm font-medium focus:outline-none focus:border-primary transition-all text-foreground"
                          placeholder="Kai Public"
                        />
                      </div>
                    </div>
                  )}

                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest px-1">Email Address</label>
                    <div className="relative group">
                      <AtSign className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                      <input 
                        required
                        type="email"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        className="w-full bg-secondary/30 border border-border p-4 pl-12 rounded-2xl text-sm font-medium focus:outline-none focus:border-primary transition-all text-foreground"
                        placeholder="user@example.com"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest px-1">Security Key</label>
                    <div className="relative group">
                      <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                      <input 
                        required
                        type="password"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        className="w-full bg-secondary/30 border border-border p-4 pl-12 rounded-2xl text-sm font-medium focus:outline-none focus:border-primary transition-all text-foreground"
                        placeholder="••••••••"
                      />
                    </div>
                  </div>

                  <button 
                    disabled={isSubmitting}
                    className="w-full bg-primary text-primary-foreground py-5 rounded-[2rem] font-bold text-lg hover:opacity-90 disabled:opacity-50 transition-all shadow-float flex items-center justify-center gap-3 mt-4 group"
                  >
                    {isSubmitting ? (
                      <div className="w-5 h-5 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        {mode === 'login' ? 'Secure Login' : 'Create Account'}
                        <LogIn className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                      </>
                    )}
                  </button>
                </form>

                <div className="space-y-6 relative z-10">
                  <div className="flex items-center gap-4 py-2">
                    <div className="h-px flex-1 bg-border" />
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Or access with</span>
                    <div className="h-px flex-1 bg-border" />
                  </div>

                  <button 
                    onClick={socialLogin}
                    className="w-full bg-card border border-border py-4 rounded-2xl font-bold text-sm hover:bg-secondary/50 transition-all flex items-center justify-center gap-3 shadow-sm group"
                  >
                    <svg className="w-5 h-5 group-hover:scale-110 transition-transform" viewBox="0 0 24 24">
                      <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                      <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                      <path fill="currentColor" d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.84z" />
                      <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                    </svg>
                    Continue with Google
                  </button>

                  <div className="text-center pt-2">
                    <button 
                      onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}
                      className="text-xs font-bold text-muted-foreground hover:text-primary transition-all uppercase tracking-widest px-4"
                    >
                      {mode === 'login' ? "Don't have an account? Sign Up" : "Already have an account? Login"}
                    </button>
                  </div>
                </div>
              </div>
              
              <button 
                onClick={() => setMode('landing')}
                className="w-full text-center mt-8 text-xs font-bold text-muted-foreground uppercase tracking-[0.2em] hover:text-foreground transition-colors"
              >
                Back to overview
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer info */}
      <footer className="relative z-10 w-full max-w-7xl mx-auto px-6 py-12 flex flex-col md:flex-row items-center justify-between gap-6 border-t border-border/10 mt-12">
        <div className="flex items-center gap-6">
          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">© 2026 Clearpath Systems</p>
          <div className="flex gap-4">
             <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
             <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Engine: Optimized</p>
          </div>
        </div>
        <div className="flex gap-8">
           <a href="#" className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest hover:text-foreground transition-colors">Privacy</a>
           <a href="#" className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest hover:text-foreground transition-colors">Terms</a>
           <a href="#" className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest hover:text-foreground transition-colors">Lab Status</a>
        </div>
      </footer>
    </div>
  );
}

function Feature({ icon, title, desc }: { icon: React.ReactNode, title: string, desc: string }) {
  return (
    <div className="p-8 bg-card border border-border rounded-3xl text-left space-y-4 hover:shadow-card transition-all group">
      <div className="p-3 bg-secondary rounded-xl text-primary w-fit group-hover:scale-110 transition-transform">
        <div className="w-6 h-6 flex items-center justify-center">
          {icon}
        </div>
      </div>
      <div>
        <h3 className="font-serif font-medium text-xl text-foreground mb-2">{title}</h3>
        <p className="text-sm text-muted-foreground leading-relaxed">{desc}</p>
      </div>
    </div>
  );
}
