import React, { useState } from 'react';
import { AuthProvider, useAuth } from './components/AuthContext';
import { ThemeProvider } from './components/ThemeContext';
import { DebtProvider } from './components/DebtContext';
import Dashboard from './components/Dashboard';
import DecisionLab from './components/DecisionLab';
import Menu from './components/Menu';
import Login from './components/Login';
import { LayoutDashboard, Brain, Settings } from 'lucide-react';
import { cn } from './lib/utils';

function AppContent() {
  const { user, loading } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'decision-lab'>('dashboard');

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
      {/* Navigation */}
      <nav className="sticky top-0 z-40 bg-white/80 dark:bg-black/80 backdrop-blur-xl border-b border-gray-100 dark:border-gray-800">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <button 
              onClick={() => setActiveTab('dashboard')}
              className={cn(
                "flex items-center gap-2 text-sm font-mono uppercase tracking-widest transition-colors",
                activeTab === 'dashboard' ? "text-black dark:text-white font-bold" : "text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              )}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span className="hidden sm:inline">Dashboard</span>
            </button>
            <button 
              onClick={() => setActiveTab('decision-lab')}
              className={cn(
                "flex items-center gap-2 text-sm font-mono uppercase tracking-widest transition-colors",
                activeTab === 'decision-lab' ? "text-black dark:text-white font-bold" : "text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              )}
            >
              <Brain className="w-4 h-4" />
              <span className="hidden sm:inline">Decision Lab</span>
            </button>
          </div>
          <button 
            onClick={() => setIsMenuOpen(true)}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors"
          >
            <Settings className="w-5 h-5 text-black dark:text-white" />
          </button>
        </div>
      </nav>

      <main>
        {activeTab === 'dashboard' ? (
          <Dashboard onOpenMenu={() => setIsMenuOpen(true)} />
        ) : (
          <DecisionLab />
        )}
      </main>

      <Menu isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} />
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
