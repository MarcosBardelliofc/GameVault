import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';
export const isSupabaseConfigured = Boolean(url && key);
export const supabase = createClient(url || 'https://placeholder.supabase.co', key || 'placeholder-anon-key', { auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false } });
let host = 'missing';
try { if (url) host = new URL(url).host; } catch { host = 'invalid-url'; }
console.info('[GameVault/Supabase] initialized', { configured: isSupabaseConfigured, host, keyType: key.startsWith('sb_publishable_') ? 'publishable' : key ? 'legacy-or-unknown' : 'missing', storage: 'AsyncStorage', persistSession: true });
