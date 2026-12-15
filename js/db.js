// ============================================================
// db.js — Supabase client + helpers auth/profile
// ============================================================
import './config.js';

export const SUPABASE_URL = globalThis.SUPABASE_URL || '';
export const SUPABASE_ANON_KEY = globalThis.SUPABASE_ANON_KEY || '';
export const configured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY &&
  SUPABASE_URL.startsWith('http') && SUPABASE_ANON_KEY.length > 20);

export const sb = configured
  ? (globalThis.supabase?.createClient
      ? globalThis.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
      : window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY))
  : null;

export async function getSessionUser(){
  if(!sb) return null;
  const { data:{ session } } = await sb.auth.getSession();
  return session?.user ?? null;
}

export async function getProfile(userId){
  const { data, error } = await sb.from('profiles').select('*').eq('id', userId).maybeSingle();
  if(error) throw error;
  return data;
}

export function watchAuth(cb){
  if(!sb) return;
  sb.auth.onAuthStateChange((_ev, session)=> cb(session?.user ?? null));
}

export async function signIn(email, password){
  const { error } = await sb.auth.signInWithPassword({ email, password });
  if(error) throw error;
}

export async function signUp(email, password, fullName){
  const { data, error } = await sb.auth.signUp({
    email, password,
    options: { data: { full_name: fullName } }
  });
  if(error) throw error;
  return data;
}

export async function signOut(){
  await sb.auth.signOut();
}
