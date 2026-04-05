import React, { createContext, useContext, useEffect, useState } from 'react';
import { auth, db, onAuthStateChanged, signInWithPopup, googleProvider, signOut, doc, getDoc, setDoc, onSnapshot } from '../firebase';
import { UserProfile, UserSettings, DailyHabits } from '../types';
import { DEFAULT_SETTINGS, DEFAULT_HABITS } from '../constants';

interface AuthContextType {
  user: UserProfile | null;
  loading: boolean;
  login: () => Promise<void>;
  logout: () => Promise<void>;
  updateSettings: (settings: Partial<UserSettings>) => Promise<void>;
  updateHabits: (habits: Partial<DailyHabits>) => Promise<void>;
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
            
            // Check if we need to reset habits for a new day
            if (userData.habits.lastChecked !== today) {
              const resetHabits = {
                ...DEFAULT_HABITS,
                lastChecked: today
              };
              await setDoc(userDocRef, { habits: resetHabits }, { merge: true });
              // The snapshot listener will fire again with the reset data
            } else {
              setUser(userData);
            }
          } else {
            // Initialize new user
            const newUser: UserProfile = {
              uid: firebaseUser.uid,
              email: firebaseUser.email || '',
              displayName: firebaseUser.displayName || '',
              settings: DEFAULT_SETTINGS,
              habits: { ...DEFAULT_HABITS, lastChecked: new Date().toISOString().split('T')[0] },
            };
            await setDoc(userDocRef, newUser);
            setUser(newUser);
          }
          setLoading(false);
        }, (error) => {
          console.error("Error fetching user profile:", error);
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

  const updateSettings = async (newSettings: Partial<UserSettings>) => {
    if (!user) return;
    const userDocRef = doc(db, 'users', user.uid);
    await setDoc(userDocRef, { settings: { ...user.settings, ...newSettings } }, { merge: true });
  };

  const updateHabits = async (newHabits: Partial<DailyHabits>) => {
    if (!user) return;
    const userDocRef = doc(db, 'users', user.uid);
    const today = new Date().toISOString().split('T')[0];
    const updatedHabits = { ...user.habits, ...newHabits, lastChecked: today };
    
    // Update main user doc for today's state
    await setDoc(userDocRef, { habits: updatedHabits }, { merge: true });
    
    // Log to history subcollection
    const historyDocRef = doc(db, 'users', user.uid, 'habitHistory', today);
    await setDoc(historyDocRef, {
      date: today,
      ...updatedHabits
    });
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, updateSettings, updateHabits }}>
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
