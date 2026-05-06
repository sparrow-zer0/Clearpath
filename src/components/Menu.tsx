import React, { useState } from 'react';
import { motion, AnimatePresence, Reorder } from 'motion/react';
import { 
  X, CreditCard, Award, Settings, LogOut, Moon, Sun, Plus, Trash2, 
  ChevronRight, Pencil, Calculator, CheckCircle2, Monitor, 
  GripVertical, Info, History, Download, FileText, 
  LayoutDashboard, ChevronLeft, Flame, Brain 
} from 'lucide-react';
import { useAuth } from './AuthContext';
import { useDebt } from './DebtContext';
import { useTheme } from './ThemeContext';
import { formatCurrency, cn, sanitizeInput } from '../lib/utils';
import { DebtCategory } from '../types';
import { SUPPORTED_CURRENCIES } from '../constants';

export default function Menu({ 
  isOpen, 
  onClose, 
  initialDebtToEdit, 
  onOpenAbout,
  setActiveTab,
  activeTab
}: { 
  isOpen: boolean, 
  onClose: () => void, 
  initialDebtToEdit?: any, 
  onOpenAbout: () => void,
  setActiveTab: (tab: any) => void,
  activeTab: string
}) {
  const { user, logout, updateSettings, deleteAccount, downloadUserData } = useAuth();
  const { debts, milestones, payments, addDebt, updateDebt, deleteDebt, addMilestone, deleteMilestone, updateMilestone, reorderDebts } = useDebt();
  const { theme, setTheme } = useTheme();
  
  const [view, setView] = useState<'main' | 'creditors' | 'milestones' | 'history' | 'settings'>('main');
  const [editingMilestoneId, setEditingMilestoneId] = useState<string | null>(null);
  const [editingDebtId, setEditingDebtId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  React.useEffect(() => {
    if (initialDebtToEdit && isOpen) {
      setView('creditors');
      startEditingDebt(initialDebtToEdit);
    }
  }, [initialDebtToEdit, isOpen]);

  const [newDebt, setNewDebt] = useState({
    creditorName: '',
    category: 'credit_card' as DebtCategory,
    startingBalance: '',
    currentBalance: '',
    apr: '',
    minimumPayment: '',
    creditLimit: '',
    loanTermMonths: '',
    originalLoanAmount: '',
    totalInterestPaid: ''
  });

  const [newMilestone, setNewMilestone] = useState({
    id: '', title: '', description: '', notes: '', targetDate: '', targetValue: '', currentValue: '', monthlyAllocation: '', isRecurring: false, frequency: 'monthly' as 'monthly' | 'quarterly' | 'yearly', type: 'user' as 'user' | 'savings',
  });

  const handleDeleteAccount = async () => {
    if (!isDeletingAccount) {
      if (window.confirm("Are you sure you wish to delete your account? This action is not reversible.")) {
        setIsDeletingAccount(true);
        try {
          await deleteAccount();
          onClose();
        } catch (error: any) {
          setDeleteError(error.message);
          setIsDeletingAccount(false);
        }
      }
    }
  };

  const handleAddDebt = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const startingBalance = parseFloat(newDebt.startingBalance);
    const currentBalance = parseFloat(newDebt.currentBalance);
    const apr = parseFloat(newDebt.apr);
    const minimumPayment = parseFloat(newDebt.minimumPayment);
    if (startingBalance < 0 || currentBalance < 0 || apr < 0 || apr > 100 || minimumPayment < 0) {
      setFormError('Numerical values must be valid.'); return;
    }
    const debtData: any = {
      creditorName: sanitizeInput(newDebt.creditorName),
      category: newDebt.category || 'other',
      startingBalance, currentBalance, apr, minimumPayment,
      creditLimit: newDebt.category === 'credit_card' && newDebt.creditLimit ? parseFloat(newDebt.creditLimit) : undefined,
      loanTermMonths: newDebt.category !== 'credit_card' && newDebt.loanTermMonths ? parseInt(newDebt.loanTermMonths) : undefined,
      originalLoanAmount: newDebt.category !== 'credit_card' && newDebt.originalLoanAmount ? parseFloat(newDebt.originalLoanAmount) : undefined,
      totalInterestPaid: newDebt.totalInterestPaid ? parseFloat(newDebt.totalInterestPaid) : undefined,
    };
    if (editingDebtId) { await updateDebt(editingDebtId, debtData); setEditingDebtId(null); }
    else { await addDebt({ ...debtData, order: debts.length }); }
    setNewDebt({ creditorName: '', category: 'credit_card', startingBalance: '', currentBalance: '', apr: '', minimumPayment: '', creditLimit: '', loanTermMonths: '', originalLoanAmount: '', totalInterestPaid: '' });
  };

  const startEditingDebt = (debt: any) => {
    setEditingDebtId(debt.id); setFormError(null);
    setNewDebt({
      creditorName: debt.creditorName || '', category: (debt.category || 'credit_card') as DebtCategory, startingBalance: debt.startingBalance?.toString() || '', currentBalance: debt.currentBalance?.toString() || '', apr: debt.apr?.toString() || '', minimumPayment: debt.minimumPayment?.toString() || '', creditLimit: debt.creditLimit?.toString() || '', loanTermMonths: debt.loanTermMonths?.toString() || '', originalLoanAmount: debt.originalLoanAmount?.toString() || '', totalInterestPaid: debt.totalInterestPaid?.toString() || ''
    });
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'debts', label: 'Debts', icon: CreditCard },
    { id: 'decision-lab', label: 'Decision Lab', icon: Brain },
    { id: 'budget', label: 'Estimated Budget', icon: Calculator },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-background/40 backdrop-blur-sm"
          />

          {/* Slide-over */}
          <motion.div 
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed inset-y-0 right-0 z-50 w-full max-w-sm bg-card border-l border-border shadow-2xl flex flex-col"
          >
            {/* Header */}
            <div className="p-6 border-b border-border flex items-center justify-between">
              <div className="flex items-center gap-3 text-foreground">
                {view !== 'main' && (
                  <button onClick={() => setView('main')} className="p-2 -ml-2 text-muted-foreground hover:text-foreground">
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                )}
                <h2 className="text-xl font-serif font-medium">
                  {view === 'main' ? 'Menu' : view.charAt(0).toUpperCase() + view.slice(1)}
                </h2>
              </div>
              <button 
                onClick={onClose}
                className="p-2 hover:bg-secondary rounded-full transition-colors"
                aria-label="Close menu"
              >
                <X className="w-6 h-6 text-foreground" />
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto px-4 py-8 space-y-10 custom-scrollbar">
              <AnimatePresence mode="wait">
                {view === 'main' ? (
                  <motion.div 
                    key="main"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    className="space-y-10"
                  >
                    {/* Navigation Section */}
                    <section className="space-y-4">
                      <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest px-4">Navigation</label>
                      <div className="grid gap-1">
                        {navItems.map((item) => {
                          const Icon = item.icon;
                          const active = activeTab === item.id;
                          return (
                            <button
                              key={item.id}
                              onClick={() => {
                                setActiveTab(item.id);
                                onClose();
                              }}
                              className={cn(
                                "flex items-center gap-4 px-4 py-3 rounded-2xl transition-all",
                                active 
                                  ? "bg-primary text-primary-foreground shadow-md" 
                                  : "text-muted-foreground hover:bg-secondary/80 hover:text-foreground"
                              )}
                            >
                              <Icon className="w-5 h-5" />
                              <span className="font-medium text-sm">{item.label}</span>
                              {active && <ChevronRight className="w-4 h-4 ml-auto opacity-60" />}
                            </button>
                          );
                        })}
                      </div>
                    </section>

                    {/* Management Section */}
                    <section className="space-y-4">
                      <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest px-4">Workspace</label>
                      <div className="grid gap-1">
                        <MenuLink icon={<Plus className="w-5 h-5" />} label="Manage Creditors" onClick={() => setView('creditors')} count={debts.length} />
                        <MenuLink icon={<Award className="w-5 h-5" />} label="Milestones" onClick={() => setView('milestones')} count={milestones.length} />
                        <MenuLink icon={<History className="w-5 h-5" />} label="Payment History" onClick={() => setView('history')} />
                      </div>
                    </section>
                    
                    {/* System Settings Section */}
                    <section className="space-y-4">
                      <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest px-4 text-primary">System Settings</label>
                      <div className="grid gap-1">
                        <MenuLink icon={<Settings className="w-5 h-5" />} label="Preferences & Account" onClick={() => setView('settings')} />
                        <MenuLink icon={<FileText className="w-5 h-5" />} label="About & Privacy" onClick={onOpenAbout} />
                      </div>
                    </section>

                    <div className="pt-4 border-t border-border">
                      <button 
                        onClick={logout}
                        className="w-full flex items-center gap-4 px-4 py-4 text-destructive hover:bg-destructive/10 rounded-2xl transition-all font-bold group"
                      >
                        <LogOut className="w-5 h-5 transition-transform group-hover:translate-x-1" />
                        <span className="text-sm">Secure Sign Out</span>
                      </button>
                    </div>
                  </motion.div>
                ) : view === 'creditors' ? (
                  <motion.div 
                    key="creditors" 
                    initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }}
                    className="space-y-8"
                  >
                    <div className="bg-secondary/40 p-6 rounded-3xl border border-border/50">
                      <h4 className="text-sm font-bold text-muted-foreground uppercase tracking-widest mb-4">
                        {editingDebtId ? 'Update Entry' : 'Manual Entry'}
                      </h4>
                      <form onSubmit={handleAddDebt} className="space-y-4">
                         <input required value={newDebt.creditorName} onChange={e => setNewDebt({ ...newDebt, creditorName: e.target.value })} placeholder="Creditor Name" className="w-full bg-card border border-border p-3 rounded-xl text-sm" />
                         <div className="grid grid-cols-2 gap-3">
                           <input required type="number" step="0.01" value={newDebt.currentBalance} onChange={e => setNewDebt({ ...newDebt, currentBalance: e.target.value })} placeholder="Balance" className="w-full bg-card border border-border p-3 rounded-xl text-sm nums" />
                           <input required type="number" step="0.01" value={newDebt.apr} onChange={e => setNewDebt({ ...newDebt, apr: e.target.value })} placeholder="APR %" className="w-full bg-card border border-border p-3 rounded-xl text-sm nums" />
                         </div>
                         <button type="submit" className="w-full bg-primary text-primary-foreground p-3 rounded-xl font-bold flex items-center justify-center gap-2">
                           {editingDebtId ? <Pencil className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                           {editingDebtId ? 'Update' : 'Add Creditor'}
                         </button>
                         {editingDebtId && <button type="button" onClick={() => setEditingDebtId(null)} className="w-full text-xs text-muted-foreground uppercase font-bold tracking-widest">Cancel</button>}
                      </form>
                    </div>

                    <div className="space-y-3">
                      <h3 className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest px-1">Active Accounts</h3>
                      <Reorder.Group axis="y" values={debts} onReorder={reorderDebts} className="space-y-2">
                        {debts.map((debt) => (
                          <Reorder.Item key={debt.id} value={debt} className="flex justify-between items-center p-4 bg-card border border-border rounded-2xl shadow-sm cursor-default group transition-shadow hover:shadow-md">
                            <div className="flex items-center gap-3">
                              <GripVertical className="w-4 h-4 text-muted-foreground/30 group-hover:text-primary transition-colors shrink-0" />
                              <div>
                                <p className="font-serif font-medium text-sm">{debt.creditorName}</p>
                                <p className="text-[10px] text-muted-foreground uppercase font-bold">{formatCurrency(debt.currentBalance)}</p>
                              </div>
                            </div>
                            <div className="flex gap-1">
                               <button onClick={() => startEditingDebt(debt)} className="p-2 text-muted-foreground hover:text-primary transition-colors"><Pencil className="w-4 h-4" /></button>
                               <button onClick={() => deleteDebt(debt.id)} className="p-2 text-muted-foreground hover:text-destructive transition-colors"><Trash2 className="w-4 h-4" /></button>
                            </div>
                          </Reorder.Item>
                        ))}
                      </Reorder.Group>
                    </div>
                  </motion.div>
                ) : view === 'settings' ? (
                  <motion.div key="settings" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} className="space-y-10">
                     <section className="space-y-6">
                        <div className="space-y-2">
                          <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest italic">Appearance</label>
                          <div className="flex bg-secondary/50 p-1 rounded-2xl">
                             <ThemeBtn active={theme === 'light'} onClick={() => setTheme('light')} icon={<Sun className="w-4 h-4" />} label="Light" />
                             <ThemeBtn active={theme === 'system'} onClick={() => setTheme('system')} icon={<Monitor className="w-4 h-4" />} label="Auto" />
                             <ThemeBtn active={theme === 'dark'} onClick={() => setTheme('dark')} icon={<Moon className="w-4 h-4" />} label="Dark" />
                          </div>
                        </div>

                        <div className="space-y-4">
                           <div className="space-y-1">
                             <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest italic">Payoff Methodology</label>
                             <div className="grid grid-cols-2 gap-2">
                                <button onClick={() => updateSettings({ payoffMethod: 'snowball' })} className={cn("py-3 rounded-xl border text-xs font-bold transition-all", user?.settings.payoffMethod === 'snowball' ? "bg-primary text-primary-foreground border-primary" : "bg-card text-muted-foreground border-border")}>Snowball</button>
                                <button onClick={() => updateSettings({ payoffMethod: 'avalanche' })} className={cn("py-3 rounded-xl border text-xs font-bold transition-all", user?.settings.payoffMethod === 'avalanche' ? "bg-primary text-primary-foreground border-primary" : "bg-card text-muted-foreground border-border")}>Avalanche</button>
                             </div>
                           </div>

                           <div className="space-y-2">
                              <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest italic">Extra Power</label>
                              <input type="number" value={user?.settings.extraPayment} onChange={e => updateSettings({ extraPayment: parseFloat(e.target.value) || 0 })} className="w-full bg-secondary/30 border border-border p-4 rounded-xl font-bold nums text-lg focus:outline-none focus:border-primary" />
                           </div>
                        </div>

                        <section className="pt-6 border-t border-border space-y-4">
                           <div className="bg-secondary/20 p-5 rounded-[2rem] space-y-1">
                              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Authenticated</p>
                              <p className="text-sm font-medium text-foreground truncate">{user?.email}</p>
                           </div>
                           <button onClick={downloadUserData} className="w-full flex items-center justify-between p-4 px-6 bg-card border border-border rounded-2xl text-xs font-bold uppercase tracking-widest hover:bg-secondary/50 transition-all">
                              <span>Download Data</span>
                              <Download className="w-4 h-4" />
                           </button>
                           {deleteError && <p className="text-xs text-destructive text-center">{deleteError}</p>}
                           <button onClick={handleDeleteAccount} className="w-full p-4 text-xs font-bold text-destructive uppercase tracking-widest hover:underline decoration-2 underline-offset-4">
                              Archive & Delete Account
                           </button>
                        </section>
                     </section>
                  </motion.div>
                ) : (
                  <div className="text-center py-20 text-muted-foreground italic">Coming Soon</div>
                )}
              </AnimatePresence>
            </div>

            {/* Footer with Branding */}
            <div className="p-8 border-t border-border bg-secondary/10">
               <div className="flex items-center gap-3 opacity-30 grayscale hover:grayscale-0 transition-all">
                  <Flame className="w-5 h-5 text-primary" />
                  <span className="font-display font-bold uppercase tracking-[0.2em] text-[10px]">Clearpath Engine v1.0</span>
               </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

function MenuLink({ icon, label, onClick, count }: { icon: React.ReactNode, label: string, onClick: () => void, count?: number }) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-4 px-4 py-4 rounded-2xl text-muted-foreground hover:bg-secondary/80 hover:text-foreground transition-all group w-full text-left"
    >
      <div className="text-primary/60 group-hover:text-primary transition-colors shrink-0">{icon}</div>
      <span className="font-medium text-sm">{label}</span>
      {count !== undefined && (
        <span className="ml-auto text-[10px] bg-secondary text-muted-foreground px-2 py-0.5 rounded-full font-bold">{count}</span>
      )}
      <ChevronRight className="w-4 h-4 ml-auto opacity-0 group-hover:opacity-40 transition-all" />
    </button>
  );
}

function ThemeBtn({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex-1 flex items-center justify-center gap-2 py-2 text-xs font-bold rounded-xl transition-all",
        active ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
      )}
    >
      {icon}
      {label}
    </button>
  );
}
