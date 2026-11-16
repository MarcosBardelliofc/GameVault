import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Profile } from '../types';
import { supabase } from '../services/supabase';
import { loadProfileForUser, supabaseAuthService } from '../services/auth/supabaseAuth';
import { AuthResult } from '../services/auth/types';

type AuthContextValue = {
  profile: Profile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signUp: (username: string, email: string, password: string) => Promise<AuthResult>;
  signOut: () => Promise<void>;
  updateProfile: (values: Partial<Profile>) => Promise<void>;
};

const AuthContext = createContext<AuthContextValue>({} as AuthContextValue);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const mountedRef = useRef(true);

  useEffect(() => {
    let cancelled = false;
    mountedRef.current = true;

    const restore = async () => {
      try {
        const restoredProfile = await supabaseAuthService.restoreSession();
        if (!cancelled && mountedRef.current) setProfile(restoredProfile);
      } catch (error) {
        console.error('[GameVault/Auth] session restore failed', error instanceof Error ? error.message : 'unknown error');
        if (!cancelled && mountedRef.current) setProfile(null);
      } finally {
        if (!cancelled && mountedRef.current) setLoading(false);
      }
    };

    void restore();
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (cancelled || !mountedRef.current) return;
      if (event === 'SIGNED_OUT' || !session) {
        setProfile(null);
        setLoading(false);
        return;
      }
      setTimeout(() => {
        void loadProfileForUser(session.user)
          .then(nextProfile => { if (!cancelled && mountedRef.current) setProfile(nextProfile); })
          .catch(error => console.error('[GameVault/Auth] auth event profile load failed', error instanceof Error ? error.message : 'unknown error'))
          .finally(() => { if (!cancelled && mountedRef.current) setLoading(false); });
      }, 0);
    });

    return () => {
      cancelled = true;
      mountedRef.current = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    try {
      const result = await supabaseAuthService.signIn(email, password);
      if (result.profile && mountedRef.current) setProfile(result.profile);
      return result;
    } catch (error) {
      console.error('[GameVault/Auth] sign-in failed', error instanceof Error ? error.message : 'unknown error');
      return { error: { code: 'unexpected_error', message: 'Não foi possível entrar. Tente novamente.' }, profile: null, registered: false };
    }
  };

  const signUp = async (username: string, email: string, password: string) => {
    try {
      const result = await supabaseAuthService.signUp(username, email, password);
      if (result.profile && mountedRef.current) setProfile(result.profile);
      return result;
    } catch (error) {
      console.error('[GameVault/Auth] sign-up failed', error instanceof Error ? error.message : 'unknown error');
      return { error: { code: 'unexpected_error', message: 'Não foi possível criar a conta. Tente novamente.' }, profile: null, registered: false };
    }
  };

  const signOut = async () => {
    try { await supabaseAuthService.signOut(); }
    catch (error) { console.error('[GameVault/Auth] sign-out failed', error instanceof Error ? error.message : 'unknown error'); throw error; }
    finally { if (mountedRef.current) setProfile(null); }
  };

  const updateProfile = async (values: Partial<Profile>) => {
    if (!profile) return;
    try {
      const nextProfile = await supabaseAuthService.updateProfile(profile, values);
      if (mountedRef.current) setProfile(nextProfile);
    } catch (error) {
      console.error('[GameVault/Auth] profile update failed', error instanceof Error ? error.message : 'unknown error');
      throw new Error('Não foi possível atualizar o perfil.');
    }
  };

  return <AuthContext.Provider value={{ profile, loading, signIn, signUp, signOut, updateProfile }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
