import { Profile } from '../../types';

export type AuthError = { code: string; message: string };
export type AuthResult = { error: AuthError | null; profile: Profile | null; registered: boolean };

export interface AuthService {
  restoreSession(): Promise<Profile | null>;
  signIn(email: string, password: string): Promise<AuthResult>;
  signUp(username: string, email: string, password: string): Promise<AuthResult>;
  signOut(): Promise<void>;
  updateProfile(profile: Profile, values: Partial<Profile>): Promise<Profile>;
}
