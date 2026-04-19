import React, { createContext, useContext, useEffect, useState } from 'react';
import { auth, db, onAuthStateChanged, signInWithPopup, googleProvider, signOut, doc, getDoc, setDoc, onSnapshot, writeBatch } from '../firebase';
import { UserProfile, UserSettings, DailyHabits, MonthlyHabits, BudgetData } from '../types';
import { DEFAULT_SETTINGS, DEFAULT_HABITS, DEFAULT_MONTHLY_HABITS, DEFAULT_BUDGET } from '../constants';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrors';

interface AuthContextType {
  user: UserProfile | null;
  loading: boolean;
  login: () => Promise<void>;
  logout: () => Promise<void>;
  updateSettings: (settings: Partial<UserSettings>) => Promise<void>;
  updateHabits: (habits: Partial<DailyHabits>) => Promise<void>;
  updateMonthlyHabits: (habits: Partial<MonthlyHabits>) => Promise<void>;
  updateBudget: (budget: Partial<BudgetData>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const userDocRef = doc(db, 'users', firebaseUser.uid);
        
        // Real-time listener for user profile
        const unsubUser = onSnapshot(userDocRef, async (docSnap) => {
          if (docSnap.exists()) {
            const userData = docSnap.data() as UserProfile;
            const today = new Date().toISOString().split('T')[0];
            const currentMonth = today.slice(0, 7);
            
            let needsUpdate = false;
            const updatePayload: any = {};

            // Check if we need to reset daily habits
            if (userData.habits.lastChecked !== today) {
              updatePayload.habits = {
                ...DEFAULT_HABITS,
                lastChecked: today
              };
              needsUpdate = true;
            }

            // Check if we need to reset monthly habits
            if (!userData.monthlyHabits || userData.monthlyHabits.lastChecked !== currentMonth) {
              updatePayload.monthlyHabits = {
                ...DEFAULT_MONTHLY_HABITS,
                lastChecked: currentMonth
              };
              needsUpdate = true;
            }

            if (needsUpdate) {
              await setDoc(userDocRef, updatePayload, { merge: true });
            } else {
              setUser(userData);
            }
          } else {
            // Initialize new user
            const today = new Date().toISOString().split('T')[0];
            const newUser: UserProfile = {
              uid: firebaseUser.uid,
              email: firebaseUser.email || '',
              displayName: firebaseUser.displayName || '',
              settings: DEFAULT_SETTINGS,
              habits: { ...DEFAULT_HABITS, lastChecked: today },
              monthlyHabits: { ...DEFAULT_MONTHLY_HABITS, lastChecked: today.slice(0, 7) },
            };
            await setDoc(userDocRef, newUser);
            setUser(newUser);
          }
          setLoading(false);
        }, (error) => {
          handleFirestoreError(error, OperationType.GET, `users/${firebaseUser.uid}`);
          setLoading(false);
        });

        return () => unsubUser();
      } else {
        setUser(null);
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const login = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Login error:", error);
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const settingsTimerRef = React.useRef<NodeJS.Timeout | null>(null);

  const updateSettings = async (newSettings: Partial<UserSettings>) => {
    if (!user) return;
    const cleanSettings = Object.fromEntries(Object.entries(newSettings).filter(([_, v]) => v !== undefined));
    const updatedSettings = { ...user.settings, ...cleanSettings };

    setUser(prev => prev ? { ...prev, settings: updatedSettings } : null);

    if (settingsTimerRef.current) clearTimeout(settingsTimerRef.current);
    settingsTimerRef.current = setTimeout(async () => {
      if (!user) return;
      const userDocRef = doc(db, 'users', user.uid);
      try {
        await setDoc(userDocRef, { settings: updatedSettings }, { merge: true });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
      }
    }, 1000);
  };

  const habitTimerRef = React.useRef<NodeJS.Timeout | null>(null);
  const monthlyHabitTimerRef = React.useRef<NodeJS.Timeout | null>(null);

  const updateHabits = async (newHabits: Partial<DailyHabits>) => {
    if (!user) return;
    const today = new Date().toISOString().split('T')[0];
    const updatedHabits = { ...user.habits, ...newHabits, lastChecked: today };
    
    // Update local state immediately for snappy UI
    setUser(prev => prev ? { ...prev, habits: updatedHabits } : null);

    // Debounce the Firestore write
    if (habitTimerRef.current) clearTimeout(habitTimerRef.current);
    habitTimerRef.current = setTimeout(async () => {
      if (!user) return;
      const userDocRef = doc(db, 'users', user.uid);
      try {
        const batch = writeBatch(db);
        batch.set(userDocRef, { habits: updatedHabits }, { merge: true });
        const historyDocRef = doc(db, 'users', user.uid, 'habitHistory', today);
        batch.set(historyDocRef, { date: today, ...updatedHabits, monthlyHabits: user.monthlyHabits }, { merge: true });
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}/habitHistory/${today}`);
      }
    }, 1500);
  };

  const updateMonthlyHabits = async (newHabits: Partial<MonthlyHabits>) => {
    if (!user) return;
    const today = new Date().toISOString().split('T')[0];
    const currentMonth = today.slice(0, 7);
    const updatedMonthlyHabits = { ...user.monthlyHabits, ...newHabits, lastChecked: currentMonth };
    
    setUser(prev => prev ? { ...prev, monthlyHabits: updatedMonthlyHabits } : null);

    if (monthlyHabitTimerRef.current) clearTimeout(monthlyHabitTimerRef.current);
    monthlyHabitTimerRef.current = setTimeout(async () => {
      if (!user) return;
      const userDocRef = doc(db, 'users', user.uid);
      try {
        const batch = writeBatch(db);
        batch.set(userDocRef, { monthlyHabits: updatedMonthlyHabits }, { merge: true });
        const historyDocRef = doc(db, 'users', user.uid, 'habitHistory', today);
        batch.set(historyDocRef, { date: today, ...user.habits, monthlyHabits: updatedMonthlyHabits }, { merge: true });
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}/habitHistory/${today}`);
      }
    }, 1500);
  };

  const updateBudget = async (newBudget: Partial<BudgetData>) => {
    if (!user) return;
    const userDocRef = doc(db, 'users', user.uid);
    const updatedBudget = { ...(user.budget || DEFAULT_BUDGET), ...newBudget };
    
    try {
      const batch = writeBatch(db);
      batch.set(userDocRef, { budget: updatedBudget }, { merge: true });

      // Save snapshot to history subcollection for trends
      const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM
      const historyDocRef = doc(db, 'users', user.uid, 'budgetHistory', currentMonth);
      batch.set(historyDocRef, {
        month: currentMonth,
        ...updatedBudget
      }, { merge: true });

      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}/budgetHistory`);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, updateSettings, updateHabits, updateMonthlyHabits, updateBudget }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
