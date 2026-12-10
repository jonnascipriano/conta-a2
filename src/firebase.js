import { initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getIdToken,
  getAuth,
  onIdTokenChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut
} from 'firebase/auth';
import {
  doc,
  getFirestore,
  onSnapshot,
  runTransaction,
  serverTimestamp
} from 'firebase/firestore';
import { normalizeState } from './data';

const firebaseApp = initializeApp({
  apiKey: 'AIzaSyBh9SCSLPCiRdE4Gz96Dl9fAGFIH3LPhJA',
  authDomain: 'conta-a2.firebaseapp.com',
  projectId: 'conta-a2',
  storageBucket: 'conta-a2.firebasestorage.app',
  messagingSenderId: '383591903173',
  appId: '1:383591903173:web:6e312eeb91a350b38b25ac',
  measurementId: 'G-CVPCR1MGP6'
});

export const auth = getAuth(firebaseApp);
const db = getFirestore(firebaseApp);
const financeRef = doc(db, 'households', 'conta-a2');

export const ALLOWED_EMAILS = ['jonnascipriano@gmail.com', 'loiolalidia486@gmail.com'];

export function isAllowedEmail(email) {
  return ALLOWED_EMAILS.includes(String(email || '').trim().toLowerCase());
}

export function observeAuth(callback, onError) {
  return onIdTokenChanged(auth, callback, onError);
}

export async function registerWithEmail(email, password) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  if (!isAllowedEmail(normalizedEmail)) {
    throw new Error('Este e-mail não está autorizado para a Conta A2.');
  }
  const credential = await createUserWithEmailAndPassword(auth, normalizedEmail, password);
  await sendEmailVerification(credential.user);
  return credential.user;
}

export async function loginWithEmail(email, password) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  if (!isAllowedEmail(normalizedEmail)) {
    throw new Error('Este e-mail não está autorizado para a Conta A2.');
  }
  const credential = await signInWithEmailAndPassword(auth, normalizedEmail, password);
  return credential.user;
}

export function logout() {
  return signOut(auth);
}

export function resendVerification(user) {
  return sendEmailVerification(user);
}

export async function refreshUser(user) {
  await reload(user);
  await getIdToken(user, true);
  return auth.currentUser;
}

export function requestPasswordReset(email) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  if (!isAllowedEmail(normalizedEmail)) {
    throw new Error('Informe um dos e-mails autorizados para a Conta A2.');
  }
  return sendPasswordResetEmail(auth, normalizedEmail);
}

export function subscribeToFinance(onData, onError) {
  return onSnapshot(financeRef, snapshot => {
    try {
      onData(snapshot.exists() ? normalizeState(snapshot.data().data) : null);
    } catch (error) {
      onError(error);
    }
  }, onError);
}

export function initializeFinance(initialData) {
  const normalizedInitialData = normalizeState(initialData);
  return runTransaction(db, async transaction => {
    const snapshot = await transaction.get(financeRef);
    if (snapshot.exists()) return normalizeState(snapshot.data().data);
    transaction.set(financeRef, {
      data: normalizedInitialData,
      updatedAt: serverTimestamp()
    });
    return normalizedInitialData;
  });
}

export function updateFinance(updater) {
  return runTransaction(db, async transaction => {
    const snapshot = await transaction.get(financeRef);
    if (!snapshot.exists()) {
      throw new Error('Os dados compartilhados ainda não foram inicializados.');
    }
    const currentData = normalizeState(snapshot.data().data);
    const nextData = typeof updater === 'function' ? updater(currentData) : updater;
    const normalizedNextData = normalizeState(nextData);
    transaction.set(financeRef, {
      data: normalizedNextData,
      updatedAt: serverTimestamp()
    });
    return normalizedNextData;
  });
}
