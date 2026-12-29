import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

// Publishable key: safe in the browser, row-level security guards the data.
const URL = 'https://tllvgetutngweuwwdstt.supabase.co';
const KEY = 'sb_publishable_aUKROGbZmwCztzPPRExEAg_JfCgqhSU';

export const SITE = 'https://andrasszelekovszky.github.io/kinlingo/';
export const BUCKET = 'kl-voices';

export const sb = createClient(URL, KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'kinlingo-auth' },
});

// Throw on error so callers can use try/catch and show one message.
export async function q(promise) {
  const { data, error, count } = await promise;
  if (error) throw error;
  return count !== undefined && count !== null && data === null ? count : data;
}

// Ask the server to write phrases (see the kl-generate edge function).
export async function ai(mode, payload = {}) {
  const { data, error } = await sb.functions.invoke('kl-generate', { body: { mode, ...payload } });
  if (error) {
    let msg = error.message;
    let code;
    try { const j = await error.context.json(); msg = j.error || msg; code = j.code; } catch { /* not JSON */ }
    const e = new Error(msg);
    e.code = code;
    e.status = error.context?.status; // none when the network itself failed
    throw e;
  }
  return data;
}

// A natural voice for a phrase (see the kl-voice edge function). Returns a signed link.
export async function naturalVoice(cardId) {
  const { data, error } = await sb.functions.invoke('kl-voice', { body: { card_id: cardId } });
  if (error) {
    let code;
    try { code = (await error.context.json()).code; } catch { /* not JSON */ }
    const e = new Error(error.message);
    e.code = code;
    throw e;
  }
  return data;
}

// A natural voice for text that is not a saved phrase (grammar and key examples).
export async function textVoice(courseId, text) {
  const { data, error } = await sb.functions.invoke('kl-voice', { body: { course_id: courseId, text } });
  if (error) {
    let code;
    try { code = (await error.context.json()).code; } catch { /* not JSON */ }
    const e = new Error(error.message);
    e.code = code;
    throw e;
  }
  return data;
}

// Did they say it? A small model judges what speech recognition heard (see kl-judge).
export async function judgeSpeech(courseId, target, meaning, heard) {
  const { data, error } = await sb.functions.invoke('kl-judge', { body: { course_id: courseId, target, meaning, heard } });
  if (error) throw error;
  return data;
}

// Notifications: the public key to subscribe with, and a test message.
export async function pushFn(mode) {
  const { data, error } = await sb.functions.invoke('kl-push', { body: { mode } });
  if (error) {
    let msg = error.message;
    try { msg = (await error.context.json()).error || msg; } catch { /* not JSON */ }
    throw new Error(msg);
  }
  return data;
}

// Delete the account and everything in it (see the kl-account edge function).
export async function deleteAccount() {
  const { error } = await sb.functions.invoke('kl-account', { body: { confirm: 'DELETE' } });
  if (error) {
    let msg = error.message;
    try { msg = (await error.context.json()).error || msg; } catch { /* not JSON */ }
    throw new Error(msg);
  }
}
