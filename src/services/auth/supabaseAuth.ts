import { User } from '@supabase/supabase-js';
import { Profile } from '../../types';
import { supabase } from '../supabase';
import { AuthResult, AuthService } from './types';

const normalizeEmail = (email: string) => email.trim().toLowerCase();
const errorResult = (code: string, message: string): AuthResult => ({ error: { code, message }, profile: null, registered: false });
const unexpectedError = 'Não foi possível concluir a operação. Tente novamente.';

const mapAuthError = (error: { code?: string; message?: string }) => {
  const message = error.message || '';
  const normalized = message.toLowerCase();
  if (normalized.includes('invalid login credentials') || normalized.includes('invalid credentials')) return { code: 'invalid_credentials', message: 'E-mail ou senha incorretos.' };
  if (normalized.includes('user already registered') || normalized.includes('already registered')) return { code: 'user_already_registered', message: 'Este e-mail já está cadastrado.' };
  if (normalized.includes('email not confirmed')) return { code: 'email_not_confirmed', message: 'Confirme seu e-mail antes de entrar.' };
  return { code: error.code || 'auth_error', message: message || unexpectedError };
};

const profileFromRow = (user: User, row: { id: string; username: string; bio?: string | null; avatar_url?: string | null; banner_url?: string | null; created_at?: string | null }): Profile => ({
  id: row.id,
  email: user.email || '',
  username: row.username,
  bio: row.bio || '',
  avatarUrl: row.avatar_url || undefined,
  bannerUrl: row.banner_url || undefined,
  createdAt: row.created_at || user.created_at,
});

export const loadProfileForUser = async (user: User): Promise<Profile> => {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, username, bio, avatar_url, banner_url, created_at')
    .eq('id', user.id)
    .single();
  if (error || !data) throw new Error(error?.message || 'Perfil não encontrado.');
  return profileFromRow(user, data);
};

export const supabaseAuthService: AuthService = {
  async restoreSession() {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    return data.session?.user ? loadProfileForUser(data.session.user) : null;
  },

  async signIn(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({ email: normalizeEmail(email), password });
    if (error) return { ...errorResult(mapAuthError(error).code, mapAuthError(error).message), registered: false };
    if (!data.user || !data.session) return errorResult('no_session', 'Não foi possível iniciar a sessão. Tente novamente.');
    try { return { error: null, profile: await loadProfileForUser(data.user), registered: false }; }
    catch (profileError) { return errorResult('profile_load_failed', profileError instanceof Error ? profileError.message : unexpectedError); }
  },

  async signUp(username, email, password) {
    const { data, error } = await supabase.auth.signUp({
      email: normalizeEmail(email),
      password,
      options: { data: { username: username.trim() } },
    });
    if (error) {
      const mapped = mapAuthError(error);
      return errorResult(mapped.code, mapped.message);
    }
    if (!data.user || !data.session) return errorResult('email_confirmation_required', 'A conta foi criada, mas nenhuma sessão foi iniciada. Verifique a configuração de confirmação de e-mail no Supabase.');
    try { return { error: null, profile: await loadProfileForUser(data.user), registered: true }; }
    catch (profileError) { return errorResult('profile_load_failed', profileError instanceof Error ? profileError.message : unexpectedError); }
  },

  async signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  },

  async updateProfile(profile, values) {
    const row: Record<string, string | null> = {};
    if (values.username !== undefined) row.username = values.username.trim();
    if (values.bio !== undefined) row.bio = values.bio;
    if (values.avatarUrl !== undefined) row.avatar_url = values.avatarUrl || null;
    if (values.bannerUrl !== undefined) row.banner_url = values.bannerUrl || null;
    if (Object.keys(row).length) {
      const { error } = await supabase.from('profiles').update(row).eq('id', profile.id);
      if (error) throw error;
    }
    return { ...profile, ...values };
  },
};
