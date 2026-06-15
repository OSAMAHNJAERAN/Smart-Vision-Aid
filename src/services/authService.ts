import * as SecureStore from 'expo-secure-store';
import { Session } from '../types';

const SESSION_KEY = 'smart-vision-aid.session';
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function getStoredSession(): Promise<Session | null> {
  const value = await SecureStore.getItemAsync(SESSION_KEY);
  if (!value) return null;
  try {
    return JSON.parse(value) as Session;
  } catch {
    return null;
  }
}

export async function signInWithEmail(email: string, _password: string): Promise<Session> {
  await wait(700);
  const rawName = email.split('@')[0]?.split(/[._-]/)[0] || 'Alex';
  const session: Session = {
    name: rawName.charAt(0).toUpperCase() + rawName.slice(1),
    email,
    provider: 'email',
  };
  await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(session));
  return session;
}

export async function signInWithGoogle(): Promise<Session> {
  await wait(800);
  const session: Session = {
    name: 'Alex',
    email: 'alex.demo@gmail.com',
    provider: 'google-mock',
  };
  await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(session));
  return session;
}

export async function signUp(name: string, email: string, _password: string): Promise<Session> {
  await wait(800);
  const session: Session = { name, email, provider: 'email' };
  await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(session));
  return session;
}

export async function signOut() {
  await SecureStore.deleteItemAsync(SESSION_KEY);
}
