import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from './api';
import { useAuth } from './auth';

export type Profile = { name: string; bio: string; photo: string };
const Ctx = createContext<{ profile: Profile; maxSites: number; save: (p: Profile) => Promise<void> }>({ profile: { name: '', bio: '', photo: '' }, maxSites: 20, save: async () => {} });
export const useProfile = () => useContext(Ctx);

/** Your MakeSite profile. Until one is saved, the name and photo come from your Google account. */
export function ProfileProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [own, setOwn] = useState<Profile | null>(null); const [maxSites, setMax] = useState(20);
  useEffect(() => {
    let gone = false; setOwn(null);
    if (user) api<{ profile: Profile | null; maxSites: number }>('/api/me').then(d => { if (!gone) { setOwn(d.profile); setMax(d.maxSites); } }).catch(() => {});
    return () => { gone = true; };
  }, [user]);
  const save = useCallback(async (p: Profile) => { setOwn((await api<{ profile: Profile }>('/api/me', { method: 'PUT', body: p })).profile); }, []);
  const profile = own ? { ...own, photo: own.photo || user?.photoURL || '' } : { name: user?.displayName || user?.email?.split('@')[0] || '', bio: '', photo: user?.photoURL || '' };
  return <Ctx.Provider value={{ profile, maxSites, save }}>{children}</Ctx.Provider>;
}

export function Avatar({ className = 'h-9 w-9' }: { className?: string }) {
  const { profile } = useProfile();
  return profile.photo
    ? <img src={profile.photo} alt="" referrerPolicy="no-referrer" className={`${className} rounded-full object-cover`} />
    : <span className={`${className} rounded-full make-gradient text-white grid place-items-center font-bold`}>{(profile.name || '?').slice(0, 1).toUpperCase()}</span>;
}
