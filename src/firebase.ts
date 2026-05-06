import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { getFirestore, collection, doc, setDoc, getDoc, getDocs, updateDoc, deleteDoc, onSnapshot, query, where, orderBy, getDocFromServer, addDoc, limit, writeBatch } from 'firebase/firestore';

// Placeholder configuration - will be overwritten by set_up_firebase if successful
const firebaseConfig = {
  apiKey: "AI_STUDIO_PLACEHOLDER",
  authDomain: "AI_STUDIO_PLACEHOLDER",
  projectId: "AI_STUDIO_PLACEHOLDER",
  storageBucket: "AI_STUDIO_PLACEHOLDER",
  messagingSenderId: "AI_STUDIO_PLACEHOLDER",
  appId: "AI_STUDIO_PLACEHOLDER",
  firestoreDatabaseId: "(default)"
};

// Try to load the real config if it exists
let config = firebaseConfig;
try {
  // @ts-ignore
  const realConfig = await import('../firebase-applet-config.json');
  config = realConfig.default;
} catch (e) {
  console.warn("Firebase config not found, using placeholders.");
}

const app = initializeApp(config);
export const auth = getAuth(app);
export const db = getFirestore(app, config.firestoreDatabaseId);
export const googleProvider = new GoogleAuthProvider();

export { 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  updateProfile,
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  updateDoc, 
  deleteDoc, 
  onSnapshot, 
  query, 
  where, 
  orderBy, 
  getDocFromServer, 
  addDoc, 
  limit, 
  writeBatch 
};

// Connection test
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error("Please check your Firebase configuration. The client is offline.");
    }
  }
}
testConnection();
