import React, { createContext, useContext, useEffect, useState } from 'react';
import { auth, db, onAuthStateChanged, signInWithPopup, googleProvider, signOut, doc, getDoc, setDoc, onSnapshot, writeBatch, collection, getDocs, signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile } from '../firebase';
import { UserProfile, UserSettings, DailyHabits, MonthlyHabits, BudgetData, Streak, Achievement, LifetimeStats } from '../types';
import { DEFAULT_SETTINGS, DEFAULT_HABITS, DEFAULT_MONTHLY_HABITS, DEFAULT_BUDGET, DEFAULT_LIFETIME_STATS } from '../constants';
import { ACHIEVEMENTS } from '../achievements';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrors';

interface AuthContextType {
  user: (UserProfile & { email: string; displayName: string }) | null;
  loading: boolean;
  login: () => Promise<void>;
  emailLogin: (email: string, pass: string) => Promise<void>;
  signup: (email: string, pass: string, name: string) => Promise<void>;
  logout: () => Promise<void>;
  updateSettings: (settings: Partial<UserSettings>) => Promise<void>;
  updateHabits: (habits: Partial<DailyHabits>) => Promise<void>;
  updateMonthlyHabits: (habits: Partial<MonthlyHabits>) => Promise<void>;
  updateBudget: (budget: Partial<BudgetData>) => Promise<void>;
  unlockAchievement: (achievementId: string) => Promise<void>;
  updateLifetimeStats: (stats: Partial<LifetimeStats>) => Promise<void>;
  deleteAccount: () => Promise<void>;
  downloadUserData: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<(UserProfile & { email: string; displayName: string }) | null>(null);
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

            // Initialize streaks if missing
            if (!userData.streaks) {
              userData.streaks = {
                dailyHabits: { current: 0, longest: 0, lastUpdate: '' },
                budgetReview: { current: 0, longest: 0, lastUpdate: '' },
                awareness: { current: 0, longest: 0, lastUpdate: '' }
              };
              updatePayload.streaks = userData.streaks;
              needsUpdate = true;
            } else if (!userData.streaks.awareness) {
              userData.streaks.awareness = { current: 0, longest: 0, lastUpdate: '' };
              updatePayload.streaks = userData.streaks;
              needsUpdate = true;
            }

            // Update Awareness Streak Passively
            const awarenessStreak = userData.streaks.awareness;
            if (awarenessStreak.lastUpdate !== today) {
              const yesterday = new Date();
              yesterday.setDate(yesterday.getDate() - 1);
              const yesterdayStr = yesterday.toISOString().split('T')[0];

              if (awarenessStreak.lastUpdate === yesterdayStr) {
                awarenessStreak.current += 1;
              } else {
                awarenessStreak.current = 1;
              }
              awarenessStreak.lastUpdate = today;
              if (awarenessStreak.current > awarenessStreak.longest) {
                awarenessStreak.longest = awarenessStreak.current;
              }
              updatePayload.streaks = userData.streaks;
              needsUpdate = true;
            }

            // Initialize achievements if missing
            if (!userData.achievements) {
              userData.achievements = [];
              updatePayload.achievements = userData.achievements;
              needsUpdate = true;
            }

            // Initialize counters if missing
            if (!userData.counters) {
              userData.counters = {
                reviewedBudget: 0,
                didntSpend: 0,
                trackedExpenses: 0
              };
              updatePayload.counters = userData.counters;
              needsUpdate = true;
            }

            // Initialize lifetimeStats if missing
            if (!userData.lifetimeStats) {
              userData.lifetimeStats = DEFAULT_LIFETIME_STATS;
              updatePayload.lifetimeStats = userData.lifetimeStats;
              needsUpdate = true;
            }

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
              setUser({
                ...userData,
                email: firebaseUser.email || '',
                displayName: firebaseUser.displayName || ''
              });
            }
          } else {
            // Initialize new user
            const today = new Date().toISOString().split('T')[0];
            const newUser: UserProfile = {
              uid: firebaseUser.uid,
              settings: DEFAULT_SETTINGS,
              habits: { ...DEFAULT_HABITS, lastChecked: today },
              monthlyHabits: { ...DEFAULT_MONTHLY_HABITS, lastChecked: today.slice(0, 7) },
              streaks: {
                dailyHabits: { current: 0, longest: 0, lastUpdate: '' },
                budgetReview: { current: 0, longest: 0, lastUpdate: '' },
                awareness: { current: 1, longest: 1, lastUpdate: today }
              },
              achievements: [],
              counters: {
                reviewedBudget: 0,
                didntSpend: 0,
                trackedExpenses: 0
              },
              lifetimeStats: DEFAULT_LIFETIME_STATS
            };
            await setDoc(userDocRef, newUser);
            setUser({
              ...newUser,
              email: firebaseUser.email || '',
              displayName: firebaseUser.displayName || ''
            });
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
      throw error;
    }
  };

  const emailLogin = async (email: string, pass: string) => {
    try {
      await signInWithEmailAndPassword(auth, email, pass);
    } catch (error) {
      console.error("Email login error:", error);
      throw error;
    }
  };

  const signup = async (email: string, pass: string, name: string) => {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, pass);
      await updateProfile(userCredential.user, { displayName: name });
    } catch (error) {
      console.error("Signup error:", error);
      throw error;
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

    setUser(prev => prev ? { 
      ...prev, 
      settings: updatedSettings,
      email: prev.email,
      displayName: prev.displayName
    } : null);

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
    
    // Gamification Logic: Track Streaks & Counters
    const updatedStreaks = { ...user.streaks };
    const updatedAchievements = [...(user.achievements || [])];
    const updatedCounters = { ...(user.counters || { reviewedBudget: 0, didntSpend: 0, trackedExpenses: 0 }) };
    
    // Check if at least one habit is completed today
    const isAnyHabitDoneToday = updatedHabits.didntSpend || updatedHabits.reviewedBudget || updatedHabits.trackedExpenses;
    
    if (isAnyHabitDoneToday && updatedStreaks?.dailyHabits) {
      const lastUpdate = updatedStreaks.dailyHabits.lastUpdate;
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split('T')[0];

      if (lastUpdate !== today) {
        if (lastUpdate === yesterdayStr) {
          updatedStreaks.dailyHabits.current += 1;
        } else {
          updatedStreaks.dailyHabits.current = 1;
        }
        updatedStreaks.dailyHabits.lastUpdate = today;
        if (updatedStreaks.dailyHabits.current > updatedStreaks.dailyHabits.longest) {
          updatedStreaks.dailyHabits.longest = updatedStreaks.dailyHabits.current;
        }

        // Check for streak achievements
        ACHIEVEMENTS.filter(a => a.type === 'streak' && a.criteria.field === 'dailyHabits').forEach(ach => {
          if (updatedStreaks.dailyHabits.current >= ach.criteria.target && !updatedAchievements.find(ua => ua.id === ach.id)) {
            updatedAchievements.push({
              id: ach.id,
              type: ach.type,
              title: ach.title,
              description: ach.description,
              iconName: ach.iconName,
              unlockedAt: new Date().toISOString()
            });
          }
        });
      }

      // Update counters for specific habits - Only increment if being checked for the first time today
      if (newHabits.reviewedBudget === true && user.habits.reviewedBudget === false) updatedCounters.reviewedBudget += 1;
      if (newHabits.didntSpend === true && user.habits.didntSpend === false) updatedCounters.didntSpend += 1;
      if (newHabits.trackedExpenses === true && user.habits.trackedExpenses === false) updatedCounters.trackedExpenses += 1;

      // Check for habit count achievements
      ACHIEVEMENTS.filter(a => a.type === 'habit' && a.criteria.type === 'habit_count').forEach(ach => {
        const count = updatedCounters[ach.criteria.field as keyof typeof updatedCounters] || 0;
        if (count >= ach.criteria.target && !updatedAchievements.find(ua => ua.id === ach.id)) {
          updatedAchievements.push({
            id: ach.id,
            type: ach.type,
            title: ach.title,
            description: ach.description,
            iconName: ach.iconName,
            unlockedAt: new Date().toISOString()
          });
        }
      });
    }

    // Update local state immediately for snappy UI
    setUser(prev => prev ? { 
      ...prev, 
      habits: updatedHabits, 
      streaks: updatedStreaks,
      achievements: updatedAchievements,
      counters: updatedCounters,
      email: prev.email,
      displayName: prev.displayName
    } : null);

    // Debounce the Firestore write
    if (habitTimerRef.current) clearTimeout(habitTimerRef.current);
    habitTimerRef.current = setTimeout(async () => {
      if (!user) return;
      const userDocRef = doc(db, 'users', user.uid);
      try {
        const batch = writeBatch(db);
        batch.set(userDocRef, { 
          habits: updatedHabits,
          streaks: updatedStreaks,
          achievements: updatedAchievements,
          counters: updatedCounters
        }, { merge: true });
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
    
    setUser(prev => prev ? { 
      ...prev, 
      monthlyHabits: updatedMonthlyHabits,
      email: prev.email,
      displayName: prev.displayName
    } : null);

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
    
    setUser(prev => prev ? { 
      ...prev, 
      budget: updatedBudget,
      email: prev.email,
      displayName: prev.displayName
    } : null);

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

  const unlockAchievement = async (achievementId: string) => {
    if (!user) return;
    const achievementDef = ACHIEVEMENTS.find(a => a.id === achievementId);
    if (!achievementDef) return;

    const alreadyUnlocked = user.achievements?.find(a => a.id === achievementId);
    if (alreadyUnlocked) return;

    const newAchievement: Achievement = {
      id: achievementDef.id,
      type: achievementDef.type,
      title: achievementDef.title,
      description: achievementDef.description,
      iconName: achievementDef.iconName,
      unlockedAt: new Date().toISOString()
    };

    const updatedAchievements = [...(user.achievements || []), newAchievement];
    setUser(prev => prev ? { 
      ...prev, 
      achievements: updatedAchievements,
      email: prev.email,
      displayName: prev.displayName
    } : null);

    const userDocRef = doc(db, 'users', user.uid);
    try {
      await setDoc(userDocRef, { achievements: updatedAchievements }, { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}/achievements`);
    }
  };

  const updateLifetimeStats = async (newStats: Partial<LifetimeStats>) => {
    if (!user) return;
    const updatedStats = { ...(user.lifetimeStats || DEFAULT_LIFETIME_STATS), ...newStats };
    
    setUser(prev => prev ? { 
      ...prev, 
      lifetimeStats: updatedStats,
      email: prev.email,
      displayName: prev.displayName
    } : null);

    const userDocRef = doc(db, 'users', user.uid);
    try {
      await setDoc(userDocRef, { lifetimeStats: updatedStats }, { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}/lifetimeStats`);
    }
  };

  const deleteAccount = async () => {
    if (!user) return;
    const uid = user.uid;
    const firebaseUser = auth.currentUser;

    try {
      // 1. Delete Firestore Data
      const batch = writeBatch(db);
      
      const subcollections = ['debts', 'milestones', 'payments', 'habitHistory', 'budgetHistory'];
      
      for (const sub of subcollections) {
        const colRef = collection(db, 'users', uid, sub);
        const snapshot = await getDocs(colRef);
        snapshot.docs.forEach(d => {
          batch.delete(doc(db, 'users', uid, sub, d.id));
        });
      }
      
      // Delete main user document
      batch.delete(doc(db, 'users', uid));
      
      await batch.commit();

      // 2. Delete Auth Account
      if (firebaseUser) {
        await firebaseUser.delete();
      }

      // 3. Cleanup local state
      setUser(null);
    } catch (error: any) {
      if (error.code === 'auth/requires-recent-login') {
        throw new Error('Please log out and log back in before deleting your account for security reasons.');
      }
      handleFirestoreError(error, OperationType.DELETE, `users/${uid}`);
      throw error;
    }
  };

  const downloadUserData = async () => {
    if (!user) return;
    const uid = user.uid;

    try {
      const data: any[] = [];
      
      // 1. Get User Profile info
      data.push({
        Type: 'Profile',
        ID: user.uid,
        Name: user.displayName,
        Email: user.email,
        DateOrMonth: '',
        Value: '',
        Details: JSON.stringify({
          settings: user.settings,
          habits: user.habits,
          monthlyHabits: user.monthlyHabits,
          streaks: user.streaks,
          achievements: user.achievements,
          counters: user.counters,
          budget: user.budget
        })
      });

      const subcollections = ['debts', 'milestones', 'payments', 'habitHistory', 'budgetHistory'];
      
      for (const sub of subcollections) {
        const colRef = collection(db, 'users', uid, sub);
        const snapshot = await getDocs(colRef);
        snapshot.docs.forEach(d => {
          const docData = d.data();
          data.push({
            Type: sub,
            ID: d.id,
            Name: docData.creditorName || docData.title || '',
            Email: '',
            DateOrMonth: docData.date || docData.month || docData.targetDate || docData.completedAt || '',
            Value: docData.currentBalance || docData.amount || docData.targetValue || docData.totalInterestPaid || '',
            Details: JSON.stringify(docData)
          });
        });
      }

      if (data.length === 0) return;
      
      const headers = Object.keys(data[0]);
      const csvContent = [
        headers.join(','),
        ...data.map(row => headers.map(header => {
          const val = row[header] === null || row[header] === undefined ? '' : row[header];
          return `"${String(val).replace(/"/g, '""')}"`;
        }).join(','))
      ].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      link.setAttribute('download', `debt_free_data_${timestamp}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error("Error downloading data:", error);
      alert("Failed to download data. Please try again.");
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, emailLogin, signup, logout, updateSettings, updateHabits, updateMonthlyHabits, updateBudget, unlockAchievement, updateLifetimeStats, deleteAccount, downloadUserData }}>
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
