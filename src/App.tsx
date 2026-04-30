import React, { useState } from 'react';
import { AuthProvider, useAuth } from './components/AuthContext';
import { ThemeProvider } from './components/ThemeContext';
import { DebtProvider } from './components/DebtContext';
import Dashboard from './components/Dashboard';
import DecisionLab from './components/DecisionLab';
import FinancialHabits from './components/FinancialHabits';
import EstimatedBudget from './components/EstimatedBudget';
import Onboarding from './components/Onboarding';
import AboutPrivacy from './components/AboutPrivacy';
import Menu from './components/Menu';
import Login from './components/Login';
import { useTheme } from './components/ThemeContext';
import { LayoutDashboard, Brain, Settings, CheckCircle2, Calculator } from 'lucide-react';
import { cn } from './lib/utils';

function AppContent() {
  const { user, loading } = useAuth();
  const { setTheme } = useTheme();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'decision-lab' | 'habits' | 'budget' | 'about'>('dashboard');
  const [debtToEdit, setDebtToEdit] = useState<any>(null);

  React.useEffect(() => {
    if (user?.settings.theme) {
      setTheme(user.settings.theme);
    }
  }, [user?.settings.theme, setTheme]);

  const handleEditDebt = (debt: any) => {
    setDebtToEdit(debt);
    setIsMenuOpen(true);
  };

  const handleCloseMenu = () => {
    setIsMenuOpen(false);
    setDebtToEdit(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white dark:bg-black">
        <div className="w-8 h-8 border-4 border-black dark:border-white border-t-transparent dark:border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  return (
    <div className="min-h-screen bg-white dark:bg-black text-black dark:text-white transition-colors duration-300 pb-24">
      {user.settings.onboardingCompleted === false && <Onboarding />}
      {/* Navigation */}
      <nav className="sticky top-0 z-40 bg-white/80 dark:bg-black/80 backdrop-blur-xl border-b border-gray-100 dark:border-gray-800">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-6 md:gap-8 overflow-x-auto no-scrollbar py-2">
            <button 
              onClick={() => setActiveTab('dashboard')}
              aria-label="View Dashboard"
              aria-current={activeTab === 'dashboard' ? 'page' : undefined}
              className={cn(
                "flex items-center gap-2 text-xs md:text-sm font-mono uppercase tracking-widest transition-colors whitespace-nowrap focus-visible:ring-2 focus-visible:ring-black dark:focus-visible:ring-white focus-visible:outline-none rounded-sm",
                activeTab === 'dashboard' ? "text-black dark:text-white font-bold" : "text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              )}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span className="hidden sm:inline">Dashboard</span>
            </button>
            <button 
              onClick={() => setActiveTab('decision-lab')}
              aria-label="Open Decision Lab"
              aria-current={activeTab === 'decision-lab' ? 'page' : undefined}
              className={cn(
                "flex items-center gap-2 text-xs md:text-sm font-mono uppercase tracking-widest transition-colors whitespace-nowrap focus-visible:ring-2 focus-visible:ring-black dark:focus-visible:ring-white focus-visible:outline-none rounded-sm",
                activeTab === 'decision-lab' ? "text-black dark:text-white font-bold" : "text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              )}
            >
              <Brain className="w-4 h-4" />
              <span className="hidden sm:inline">Decision Lab</span>
            </button>
            <button 
              onClick={() => setActiveTab('habits')}
              aria-label="View Financial Habits"
              aria-current={activeTab === 'habits' ? 'page' : undefined}
              className={cn(
                "flex items-center gap-2 text-xs md:text-sm font-mono uppercase tracking-widest transition-colors whitespace-nowrap focus-visible:ring-2 focus-visible:ring-black dark:focus-visible:ring-white focus-visible:outline-none rounded-sm",
                activeTab === 'habits' ? "text-black dark:text-white font-bold" : "text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              )}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span className="hidden sm:inline">Financial Habits</span>
            </button>
            <button 
              onClick={() => setActiveTab('budget')}
              aria-label="View Estimated Budget"
              aria-current={activeTab === 'budget' ? 'page' : undefined}
              className={cn(
                "flex items-center gap-2 text-xs md:text-sm font-mono uppercase tracking-widest transition-colors whitespace-nowrap focus-visible:ring-2 focus-visible:ring-black dark:focus-visible:ring-white focus-visible:outline-none rounded-sm",
                activeTab === 'budget' ? "text-black dark:text-white font-bold" : "text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              )}
            >
              <Calculator className="w-4 h-4" />
              <span className="hidden sm:inline">Estimated Budget</span>
            </button>
            {activeTab === 'about' && (
              <button 
                onClick={() => setActiveTab('about')}
                aria-label="View About and Privacy information"
                aria-current="page"
                className={cn(
                  "flex items-center gap-2 text-xs md:text-sm font-mono uppercase tracking-widest transition-colors whitespace-nowrap focus-visible:ring-2 focus-visible:ring-black dark:focus-visible:ring-white focus-visible:outline-none rounded-sm",
                  "text-black dark:text-white font-bold"
                )}
              >
                <span className="hidden sm:inline">About & Privacy</span>
              </button>
            )}
          </div>
          <button 
            onClick={() => setIsMenuOpen(true)}
            aria-label="Open Settings Menu"
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors flex-shrink-0 focus-visible:ring-2 focus-visible:ring-black dark:focus-visible:ring-white focus-visible:outline-none"
          >
            <Settings className="w-5 h-5 text-black dark:text-white" />
          </button>
        </div>
      </nav>

      <main>
        {activeTab === 'dashboard' ? (
          <Dashboard onOpenMenu={() => setIsMenuOpen(true)} onEditDebt={handleEditDebt} />
        ) : activeTab === 'decision-lab' ? (
          <DecisionLab />
        ) : activeTab === 'habits' ? (
          <FinancialHabits />
        ) : activeTab === 'budget' ? (
          <EstimatedBudget />
        ) : (
          <AboutPrivacy />
        )}
      </main>

      <Menu isOpen={isMenuOpen} onClose={handleCloseMenu} initialDebtToEdit={debtToEdit} onOpenAbout={() => { setActiveTab('about'); setIsMenuOpen(false); }} />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <DebtProvider>
          <AppContent />
        </DebtProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
