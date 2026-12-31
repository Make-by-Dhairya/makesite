import { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth, finishRedirect } from './firebase';

const Ctx = createContext<{ user: User | null; loading: boolean }>({ user: null, loading: true });
export const useAuth = () => useContext(Ctx);
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, set] = useState<{ user: User | null; loading: boolean }>({ user: null, loading: true });
  useEffect(() => { finishRedirect(); return onAuthStateChanged(auth, user => set({ user, loading: false })); }, []);
  return <Ctx.Provider value={state}>{children}</Ctx.Provider>;
}
