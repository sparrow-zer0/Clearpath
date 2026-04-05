import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, CreditCard, Award, Settings, LogOut, Moon, Sun, Plus, Trash2, ChevronRight, Pencil, ChevronUp, ChevronDown, Calculator, CheckCircle2, Circle } from 'lucide-react';
import { useAuth } from './AuthContext';
import { useDebt } from './DebtContext';
import { useTheme } from './ThemeContext';
import { formatCurrency, cn } from '../lib/utils';
import { DebtCategory, Debt } from '../types';
import { calculateIndividualMonths } from '../services/calculationEngine';

export default function Menu({ isOpen, onClose, initialDebtToEdit }: { isOpen: boolean, onClose: () => void, initialDebtToEdit?: any }) {
  const { user, logout, updateSettings } = useAuth();
  const { debts, milestones, addDebt, updateDebt, deleteDebt, addMilestone, deleteMilestone, updateMilestone, moveDebt } = useDebt();
  const { theme, toggleTheme } = useTheme();
  const [activeTab, setActiveTab] = useState<'creditors' | 'milestones' | 'settings' | 'calculator'>('creditors');
  const [editingMilestoneId, setEditingMilestoneId] = useState<string | null>(null);
  const [editingDebtId, setEditingDebtId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  React.useEffect(() => {
    if (initialDebtToEdit && isOpen) {
      setActiveTab('creditors');
      startEditingDebt(initialDebtToEdit);
    }
  }, [initialDebtToEdit, isOpen]);

  const [calculatorInput, setCalculatorInput] = useState({
    balance: '',
    apr: '',
    minPayment: ''
  });

  const [newDebt, setNewDebt] = useState({
    creditorName: '',
    category: 'credit_card' as DebtCategory,
    startingBalance: '',
    currentBalance: '',
    apr: '',
    minimumPayment: ''
  });

  const [newMilestone, setNewMilestone] = useState({
    title: '',
    description: '',
    targetDate: ''
  });

  const handleAddDebt = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    
    const startingBalance = parseFloat(newDebt.startingBalance);
    const currentBalance = parseFloat(newDebt.currentBalance);
    const apr = parseFloat(newDebt.apr);
    const minimumPayment = parseFloat(newDebt.minimumPayment);

    const allowedCategories: DebtCategory[] = ['credit_card', 'student_loan', 'mortgage', 'auto_loan', 'personal_loan', 'medical', 'other'];
    if (!allowedCategories.includes(newDebt.category)) {
      setFormError('Invalid category selected.');
      return;
    }

    if (startingBalance < 0 || currentBalance < 0 || apr < 0 || apr > 100 || minimumPayment < 0) {
      setFormError('Please ensure all numerical values are positive and APR is between 0-100.');
      return;
    }

    const debtData = {
      creditorName: newDebt.creditorName,
      category: newDebt.category || 'other',
      startingBalance,
      currentBalance,
      apr,
      minimumPayment,
    };

    if (editingDebtId) {
      await updateDebt(editingDebtId, debtData);
      setEditingDebtId(null);
    } else {
      await addDebt({
        ...debtData,
        order: debts.length,
      });
    }
    setNewDebt({ creditorName: '', category: 'credit_card', startingBalance: '', currentBalance: '', apr: '', minimumPayment: '' });
  };

  const startEditingDebt = (debt: any) => {
    setEditingDebtId(debt.id);
    setFormError(null);
    setNewDebt({
      creditorName: debt.creditorName,
      category: (debt.category || 'other') as DebtCategory,
      startingBalance: debt.startingBalance.toString(),
      currentBalance: debt.currentBalance.toString(),
      apr: debt.apr.toString(),
      minimumPayment: debt.minimumPayment.toString()
    });
    // Scroll to form
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEditingDebt = () => {
    setEditingDebtId(null);
    setFormError(null);
    setNewDebt({ creditorName: '', category: 'credit_card', startingBalance: '', currentBalance: '', apr: '', minimumPayment: '' });
  };

  const handleMilestoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingMilestoneId) {
      await updateMilestone(editingMilestoneId, {
        title: newMilestone.title,
        description: newMilestone.description,
        targetDate: newMilestone.targetDate || undefined,
      });
      setEditingMilestoneId(null);
    } else {
      await addMilestone({
        title: newMilestone.title,
        description: newMilestone.description,
        type: 'user',
        targetDate: newMilestone.targetDate || undefined,
      });
    }
    setNewMilestone({ title: '', description: '', targetDate: '' });
  };

  const startEditingMilestone = (m: any) => {
    setEditingMilestoneId(m.id);
    setNewMilestone({
      title: m.title,
      description: m.description || '',
      targetDate: m.targetDate || ''
    });
    // Scroll to form
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEditingMilestone = () => {
    setEditingMilestoneId(null);
    setNewMilestone({ title: '', description: '', targetDate: '' });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-white dark:bg-black overflow-y-auto"
        >
          <div className="max-w-4xl mx-auto px-4 py-12 space-y-12">
            <div className="flex justify-between items-center">
              <h2 className="text-3xl font-medium text-black dark:text-white">Menu</h2>
              <button 
                onClick={onClose}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors"
              >
                <X className="w-8 h-8 text-black dark:text-white" />
              </button>
            </div>

            <div className="flex gap-8 border-b border-gray-100 dark:border-gray-800">
              <TabButton 
                active={activeTab === 'creditors'} 
                onClick={() => setActiveTab('creditors')} 
                icon={<CreditCard className="w-4 h-4" />}
                label="Creditors" 
              />
              <TabButton 
                active={activeTab === 'milestones'} 
                onClick={() => setActiveTab('milestones')} 
                icon={<Award className="w-4 h-4" />}
                label="Milestones" 
              />
              <TabButton 
                active={activeTab === 'calculator'} 
                onClick={() => setActiveTab('calculator')} 
                icon={<Calculator className="w-4 h-4" />}
                label="Calculator" 
              />
              <TabButton 
                active={activeTab === 'settings'} 
                onClick={() => setActiveTab('settings')} 
                icon={<Settings className="w-4 h-4" />}
                label="Settings" 
              />
            </div>

            <div className="space-y-12">
              {activeTab === 'creditors' && (
                <div className="space-y-12">
                  <div className="space-y-6">
                    <div className="flex justify-between items-center">
                      <h3 className="text-sm font-mono text-gray-500 uppercase tracking-widest">
                        {editingDebtId ? 'Edit Creditor' : 'Add New Creditor'}
                      </h3>
                      {editingDebtId && (
                        <button 
                          onClick={cancelEditingDebt}
                          className="text-xs font-mono text-red-500 uppercase tracking-widest hover:underline"
                        >
                          Cancel Edit
                        </button>
                      )}
                    </div>
                    {formError && (
                      <div className="bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900/30 p-4 rounded-xl text-red-500 text-sm mb-6">
                        {formError}
                      </div>
                    )}
                    <form onSubmit={handleAddDebt} className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-gray-50 dark:bg-gray-900 p-8 rounded-2xl">
                    <div className="space-y-2">
                      <label className="text-xs font-mono text-gray-500 uppercase tracking-widest">Creditor Name</label>
                      <input 
                        required
                        value={newDebt.creditorName}
                        onChange={e => setNewDebt({ ...newDebt, creditorName: e.target.value })}
                        className="w-full bg-white dark:bg-black border border-gray-200 dark:border-gray-800 p-3 rounded-xl focus:outline-none focus:border-black dark:focus:border-white"
                        placeholder="e.g. Chase Sapphire"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-mono text-gray-500 uppercase tracking-widest">Category</label>
                      <select 
                        required
                        value={newDebt.category}
                        onChange={e => setNewDebt({ ...newDebt, category: e.target.value as DebtCategory })}
                        className="w-full bg-white dark:bg-black border border-gray-200 dark:border-gray-800 p-3 rounded-xl focus:outline-none focus:border-black dark:focus:border-white"
                      >
                        <option value="credit_card">Credit Card</option>
                        <option value="student_loan">Student Loan</option>
                        <option value="mortgage">Mortgage</option>
                        <option value="auto_loan">Auto Loan</option>
                        <option value="personal_loan">Personal Loan</option>
                        <option value="medical">Medical</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-mono text-gray-500 uppercase tracking-widest">Current Balance</label>
                      <input 
                        required
                        type="number"
                        min="0"
                        step="0.01"
                        value={newDebt.currentBalance}
                        onChange={e => setNewDebt({ ...newDebt, currentBalance: e.target.value })}
                        className="w-full bg-white dark:bg-black border border-gray-200 dark:border-gray-800 p-3 rounded-xl focus:outline-none focus:border-black dark:focus:border-white"
                        placeholder="0.00"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-mono text-gray-500 uppercase tracking-widest">APR (%)</label>
                      <input 
                        required
                        type="number"
                        min="0"
                        max="100"
                        step="0.01"
                        value={newDebt.apr}
                        onChange={e => setNewDebt({ ...newDebt, apr: e.target.value })}
                        className="w-full bg-white dark:bg-black border border-gray-200 dark:border-gray-800 p-3 rounded-xl focus:outline-none focus:border-black dark:focus:border-white"
                        placeholder="19.99"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-mono text-gray-500 uppercase tracking-widest">Min Payment</label>
                      <input 
                        required
                        type="number"
                        min="0"
                        step="0.01"
                        value={newDebt.minimumPayment}
                        onChange={e => setNewDebt({ ...newDebt, minimumPayment: e.target.value })}
                        className="w-full bg-white dark:bg-black border border-gray-200 dark:border-gray-800 p-3 rounded-xl focus:outline-none focus:border-black dark:focus:border-white"
                        placeholder="0.00"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-mono text-gray-500 uppercase tracking-widest">Starting Balance</label>
                      <input 
                        required
                        type="number"
                        min="0"
                        step="0.01"
                        value={newDebt.startingBalance}
                        onChange={e => setNewDebt({ ...newDebt, startingBalance: e.target.value })}
                        className="w-full bg-white dark:bg-black border border-gray-200 dark:border-gray-800 p-3 rounded-xl focus:outline-none focus:border-black dark:focus:border-white"
                        placeholder="0.00"
                      />
                    </div>
                    <div className="flex items-end">
                      <button 
                        type="submit"
                        className="w-full bg-black dark:bg-white text-white dark:text-black p-3 rounded-xl font-medium hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
                      >
                        {editingDebtId ? <Pencil className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                        {editingDebtId ? 'Update Creditor' : 'Add Creditor'}
                      </button>
                    </div>
                  </form>
                </div>

                <div className="space-y-4">
                    <h3 className="text-sm font-mono text-gray-500 uppercase tracking-widest">Manage Creditors</h3>
                    {debts.map((debt, index) => (
                      <div key={debt.id} className="flex justify-between items-center p-4 border border-gray-100 dark:border-gray-800 rounded-xl">
                        <div className="flex items-center gap-4">
                          <div className="flex flex-col gap-1">
                            <button 
                              onClick={() => moveDebt(debt.id, 'up')}
                              disabled={index === 0}
                              className="p-1 text-gray-400 hover:text-black dark:hover:text-white disabled:opacity-20 transition-colors"
                              title="Move Up"
                            >
                              <ChevronUp className="w-4 h-4" />
                            </button>
                            <button 
                              onClick={() => moveDebt(debt.id, 'down')}
                              disabled={index === debts.length - 1}
                              className="p-1 text-gray-400 hover:text-black dark:hover:text-white disabled:opacity-20 transition-colors"
                              title="Move Down"
                            >
                              <ChevronDown className="w-4 h-4" />
                            </button>
                          </div>
                          <div>
                            <p className="font-medium">{debt.creditorName}</p>
                            <p className="text-xs text-gray-400 uppercase tracking-widest font-mono">{(debt.category || 'other').replace('_', ' ')}</p>
                            <p className="text-sm text-gray-500">{formatCurrency(debt.currentBalance, user?.settings.currency, user?.settings.locale)}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button 
                            onClick={() => startEditingDebt(debt)}
                            className="p-2 text-gray-400 hover:text-black dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-900 rounded-full transition-colors"
                            title="Edit Creditor"
                          >
                            <Pencil className="w-5 h-5" />
                          </button>
                          <button 
                            onClick={() => deleteDebt(debt.id)}
                            className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full transition-colors"
                            title="Delete Creditor"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'milestones' && (
                <div className="space-y-12">
                  <form onSubmit={handleMilestoneSubmit} className="space-y-6 bg-gray-50 dark:bg-gray-900 p-8 rounded-2xl">
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="text-sm font-mono text-gray-500 uppercase tracking-widest">
                        {editingMilestoneId ? 'Edit Milestone' : 'Add New Milestone'}
                      </h3>
                      {editingMilestoneId && (
                        <button 
                          type="button"
                          onClick={cancelEditingMilestone}
                          className="text-xs font-mono text-red-500 uppercase tracking-widest hover:underline"
                        >
                          Cancel Edit
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="text-xs font-mono text-gray-500 uppercase tracking-widest">Milestone Title</label>
                        <input 
                          required
                          value={newMilestone.title}
                          onChange={e => setNewMilestone({ ...newMilestone, title: e.target.value })}
                          className="w-full bg-white dark:bg-black border border-gray-200 dark:border-gray-800 p-3 rounded-xl focus:outline-none focus:border-black dark:focus:border-white"
                          placeholder="e.g. Vacation Fund"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-mono text-gray-500 uppercase tracking-widest">Target Date (Optional)</label>
                        <input 
                          type="date"
                          value={newMilestone.targetDate}
                          onChange={e => setNewMilestone({ ...newMilestone, targetDate: e.target.value })}
                          className="w-full bg-white dark:bg-black border border-gray-200 dark:border-gray-800 p-3 rounded-xl focus:outline-none focus:border-black dark:focus:border-white"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-mono text-gray-500 uppercase tracking-widest">Description</label>
                      <textarea 
                        value={newMilestone.description}
                        onChange={e => setNewMilestone({ ...newMilestone, description: e.target.value })}
                        className="w-full bg-white dark:bg-black border border-gray-200 dark:border-gray-800 p-3 rounded-xl focus:outline-none focus:border-black dark:focus:border-white h-24"
                        placeholder="What does this milestone mean to you?"
                      />
                    </div>
                    <button 
                      type="submit"
                      className="w-full bg-black dark:bg-white text-white dark:text-black p-3 rounded-xl font-medium hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
                    >
                      {editingMilestoneId ? <Pencil className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                      {editingMilestoneId ? 'Update Milestone' : 'Add Milestone'}
                    </button>
                  </form>

                  <div className="space-y-4">
                    <h3 className="text-sm font-mono text-gray-500 uppercase tracking-widest">Manage Milestones</h3>
                    {milestones.map(m => (
                      <div key={m.id} className="flex justify-between items-center p-4 border border-gray-100 dark:border-gray-800 rounded-xl">
                        <div className="flex items-center gap-4 flex-1">
                          <button 
                            onClick={() => updateMilestone(m.id, { completed: !m.completed, completedAt: !m.completed ? new Date().toISOString() : undefined })}
                            className={cn(
                              "p-1 rounded-full transition-colors",
                              m.completed ? "text-green-500 hover:bg-green-50 dark:hover:bg-green-900/20" : "text-gray-300 hover:text-gray-400"
                            )}
                            title={m.completed ? "Mark as Incomplete" : "Mark as Complete"}
                          >
                            {m.completed ? <CheckCircle2 className="w-6 h-6" /> : <Circle className="w-6 h-6" />}
                          </button>
                          <div className="flex-1">
                            <p className={cn("font-medium", m.completed && "line-through text-gray-400")}>{m.title}</p>
                            <p className="text-sm text-gray-500">{m.type === 'auto' ? 'Automatic' : 'User Goal'}</p>
                            {m.description && <p className="text-xs text-gray-400 mt-1 line-clamp-1">{m.description}</p>}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {m.type === 'user' && (
                            <button 
                              onClick={() => startEditingMilestone(m)}
                              className="p-2 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-full transition-colors"
                              title="Edit Milestone"
                            >
                              <Pencil className="w-5 h-5" />
                            </button>
                          )}
                          <button 
                            onClick={() => deleteMilestone(m.id)}
                            className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full transition-colors"
                            title="Delete Milestone"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'calculator' && (
                <div className="space-y-12">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                    <div className="space-y-6">
                      <h3 className="text-sm font-mono text-gray-500 uppercase tracking-widest">Payoff Calculator</h3>
                      <div className="space-y-4 bg-gray-50 dark:bg-gray-900 p-8 rounded-2xl">
                        <div className="space-y-2">
                          <label className="text-xs font-mono text-gray-500 uppercase tracking-widest">Current Balance</label>
                          <input 
                            type="number"
                            value={calculatorInput.balance}
                            onChange={e => setCalculatorInput({ ...calculatorInput, balance: e.target.value })}
                            className="w-full bg-white dark:bg-black border border-gray-200 dark:border-gray-800 p-3 rounded-xl focus:outline-none focus:border-black dark:focus:border-white"
                            placeholder="0.00"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-mono text-gray-500 uppercase tracking-widest">APR (%)</label>
                          <input 
                            type="number"
                            value={calculatorInput.apr}
                            onChange={e => setCalculatorInput({ ...calculatorInput, apr: e.target.value })}
                            className="w-full bg-white dark:bg-black border border-gray-200 dark:border-gray-800 p-3 rounded-xl focus:outline-none focus:border-black dark:focus:border-white"
                            placeholder="0.00"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-mono text-gray-500 uppercase tracking-widest">Minimum Payment</label>
                          <input 
                            type="number"
                            value={calculatorInput.minPayment}
                            onChange={e => setCalculatorInput({ ...calculatorInput, minPayment: e.target.value })}
                            className="w-full bg-white dark:bg-black border border-gray-200 dark:border-gray-800 p-3 rounded-xl focus:outline-none focus:border-black dark:focus:border-white"
                            placeholder="0.00"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col justify-center items-center p-8 bg-black dark:bg-white text-white dark:text-black rounded-2xl space-y-4 text-center">
                      <h3 className="text-sm font-mono opacity-50 uppercase tracking-widest">Estimated Payoff</h3>
                      {calculatorInput.balance && calculatorInput.apr && calculatorInput.minPayment ? (
                        (() => {
                          const months = calculateIndividualMonths({
                            currentBalance: parseFloat(calculatorInput.balance),
                            apr: parseFloat(calculatorInput.apr),
                            minimumPayment: parseFloat(calculatorInput.minPayment),
                          } as Debt, user?.settings.extraPayment || 0);

                          if (months === Infinity) {
                            return (
                              <div className="space-y-2">
                                <p className="text-4xl font-medium">Never</p>
                                <p className="text-xs opacity-50">Minimum payment is too low to cover interest.</p>
                              </div>
                            );
                          }

                          const years = Math.floor(months / 12);
                          const remainingMonths = months % 12;

                          return (
                            <div className="space-y-2">
                              <p className="text-5xl font-medium">
                                {months} <span className="text-xl opacity-50">months</span>
                              </p>
                              <p className="text-sm opacity-70">
                                {years > 0 ? `${years} year${years > 1 ? 's' : ''}` : ''}
                                {years > 0 && remainingMonths > 0 ? ' and ' : ''}
                                {remainingMonths > 0 ? `${remainingMonths} month${remainingMonths > 1 ? 's' : ''}` : ''}
                              </p>
                              <p className="text-xs opacity-40 mt-4">
                                Includes your ${user?.settings.extraPayment || 0} extra monthly payment.
                              </p>
                            </div>
                          );
                        })()
                      ) : (
                        <p className="text-gray-500 italic">Enter details to see projection</p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'settings' && (
                <div className="space-y-12">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-6">
                      <h3 className="text-sm font-mono text-gray-500 uppercase tracking-widest">Preferences</h3>
                      <div className="space-y-4">
                        <SettingItem 
                          label="Theme" 
                          value={theme === 'light' ? 'Light Mode' : 'Dark Mode'} 
                          onClick={toggleTheme}
                          icon={theme === 'light' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                        />
                        <div className="space-y-2">
                          <label className="text-xs font-mono text-gray-500 uppercase tracking-widest">Extra Monthly Payment</label>
                          <input 
                            type="number"
                            value={user?.settings.extraPayment}
                            onChange={e => updateSettings({ extraPayment: parseFloat(e.target.value) || 0 })}
                            className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-3 rounded-xl focus:outline-none focus:border-black dark:focus:border-white"
                            placeholder="0.00"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-6">
                      <h3 className="text-sm font-mono text-gray-500 uppercase tracking-widest">Account</h3>
                      <div className="space-y-4">
                        <div className="p-4 bg-gray-50 dark:bg-gray-900 rounded-xl">
                          <p className="text-sm text-gray-500">Logged in as</p>
                          <p className="font-medium">{user?.email}</p>
                        </div>
                        <button 
                          onClick={logout}
                          className="w-full flex items-center justify-between p-4 border border-red-100 dark:border-red-900/20 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl transition-colors"
                        >
                          <span className="font-medium">Log Out</span>
                          <LogOut className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function TabButton({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "flex items-center gap-2 pb-4 px-2 text-sm font-medium transition-all relative",
        active ? "text-black dark:text-white" : "text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
      )}
    >
      {icon}
      {label}
      {active && (
        <motion.div 
          layoutId="activeTab"
          className="absolute bottom-0 left-0 right-0 h-0.5 bg-black dark:bg-white"
        />
      )}
    </button>
  );
}

function SettingItem({ label, value, onClick, icon }: { label: string, value: string, onClick: () => void, icon: React.ReactNode }) {
  return (
    <button 
      onClick={onClick}
      className="w-full flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-900 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-colors"
    >
      <div className="flex items-center gap-3">
        <div className="p-2 bg-white dark:bg-black rounded-lg text-black dark:text-white">
          {icon}
        </div>
        <div className="text-left">
          <p className="text-xs font-mono text-gray-500 uppercase tracking-widest">{label}</p>
          <p className="font-medium text-black dark:text-white">{value}</p>
        </div>
      </div>
      <ChevronRight className="w-5 h-5 text-gray-400" />
    </button>
  );
}
