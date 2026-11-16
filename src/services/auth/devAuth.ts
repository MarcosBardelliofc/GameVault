import { Profile } from '../../types';
import { AuthResult, AuthService } from './types';

type DevAccount = { email: string; password: string; profile: Profile };

// Temporary development-only auth. Accounts and sessions exist only in memory.
// This intentionally does not simulate database persistence.
const accounts = new Map<string, DevAccount>();
let activeProfile: Profile | null = null;

const normalizeEmail = (email: string) => email.trim().toLowerCase();
const errorResult = (code: string, message: string): AuthResult => ({ error: { code, message }, profile: null, registered: false });
const okResult = (profile: Profile, registered = false): AuthResult => ({ error: null, profile, registered });

export const devAuthService: AuthService = {
  async restoreSession() { return activeProfile; },
  async signIn(email, password) {
    const account = accounts.get(normalizeEmail(email));
    if (!account || account.password !== password) return errorResult('invalid_credentials', 'E-mail ou senha incorretos.');
    activeProfile = account.profile;
    return okResult(account.profile);
  },
  async signUp(username, email, password) {
    const normalizedEmail = normalizeEmail(email);
    if (accounts.has(normalizedEmail)) return errorResult('user_already_registered', 'Este e-mail já está cadastrado.');
    const profile: Profile = { id: `dev-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, email: normalizedEmail, username, bio: '', createdAt: new Date().toISOString() };
    accounts.set(normalizedEmail, { email: normalizedEmail, password, profile });
    return okResult(profile, true);
  },
  async signOut() { activeProfile = null; },
  async updateProfile(profile, values) {
    const nextProfile = { ...profile, ...values };
    const account = accounts.get(normalizeEmail(profile.email));
    if (account) accounts.set(account.email, { ...account, profile: nextProfile });
    activeProfile = nextProfile;
    return nextProfile;
  },
};
