import React, { useState } from 'react';
import { AuthProvider, useAuth } from './components/AuthContext';
import { ThemeProvider } from './components/ThemeContext';
import { DebtProvider } from './components/DebtContext';
import Dashboard from './components/Dashboard';
import DecisionLab from './components/DecisionLab';
import DebtRoster from './components/DebtRoster';
import EstimatedBudget from './components/EstimatedBudget';
import Onboarding from './components/Onboarding';
import AboutPrivacy from './components/AboutPrivacy';
import Menu from './components/Menu';
import Login from './components/Login';
import { useTheme } from './components/ThemeContext';
import { ThemeToggle } from './components/ThemeToggle';
import { LayoutDashboard, Brain, Settings, CheckCircle2, Calculator, Flame, CreditCard } from 'lucide-react';
import { cn } from './lib/utils';

function AppContent() {
  const { user, loading } = useAuth();
  const { theme, setTheme } = useTheme();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'decision-lab' | 'debts' | 'budget' | 'about'>('dashboard');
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
    <div className="min-h-screen bg-background text-foreground transition-colors duration-300">
      {user.settings.onboardingCompleted === false && <Onboarding />}
      
      {/* Unified Header */}
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b border-border/60">
        <div className="max-w-7xl mx-auto px-4 md:px-8 h-18 flex items-center justify-between gap-4">
          <div className="flex items-center gap-8 lg:gap-12">
            {/* Logo */}
            <div 
              className="flex items-center gap-2.5 cursor-pointer hover:opacity-80 transition-opacity" 
              onClick={() => setActiveTab('dashboard')}
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
                <Flame className="h-5 w-5" aria-hidden="true" />
              </div>
              <span className="font-display text-xl font-bold tracking-tight text-foreground hidden sm:block">Clearpath</span>
            </div>

            {/* Navigation Links */}
            <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-1">
              {[
                { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
                { id: 'debts', label: 'Debts', icon: CreditCard },
                { id: 'decision-lab', label: 'Decision Lab', icon: Brain },
                { id: 'budget', label: 'Estimated Budget', icon: Calculator },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id as any)}
                    className={cn(
                      "flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all",
                      activeTab === item.id 
                        ? "bg-primary/10 text-primary shadow-sm" 
                        : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                    )}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-4">
            {/* Theme Toggle */}
            <div className="hidden sm:block">
              <ThemeToggle />
            </div>

            <div className="flex items-center gap-2">
              <button 
                onClick={() => setIsMenuOpen(true)}
                aria-label="Open Settings"
                className="p-2.5 hover:bg-secondary rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none border border-transparent hover:border-border/50"
              >
                <Settings className="w-5 h-5 text-foreground" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="pb-24">
        {activeTab === 'dashboard' ? (
          <Dashboard onOpenMenu={() => setIsMenuOpen(true)} onEditDebt={handleEditDebt} />
        ) : activeTab === 'debts' ? (
          <DebtRoster onEditDebt={handleEditDebt} />
        ) : activeTab === 'decision-lab' ? (
          <DecisionLab />
        ) : activeTab === 'budget' ? (
          <EstimatedBudget />
        ) : (
          <AboutPrivacy />
        )}
      </main>

      <Menu 
        isOpen={isMenuOpen} 
        onClose={handleCloseMenu} 
        initialDebtToEdit={debtToEdit} 
        onOpenAbout={() => { setActiveTab('about'); setIsMenuOpen(false); }}
        setActiveTab={setActiveTab}
        activeTab={activeTab}
      />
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
