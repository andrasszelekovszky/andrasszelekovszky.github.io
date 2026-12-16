import { sb, q, ai, naturalVoice, SITE, BUCKET } from './db.js';
import { LANGS, BASE_LANGS, langByCode } from './langs.js';
import { CONTEXTS, packFor } from './packs.js';
import { schedule, isKnown, dayKey } from './srs.js';
import { sfx, confetti, kin, IC, prefs } from './fx.js';
import { play, buildLesson, buildReview, buildBlitz } from './game.js';

/* ---------- helpers ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const main = $('#main');
const tabs = $('#tabs');
const KIN_COLORS = ['#2e6e4e', '#d93a72', '#1f6fd1', '#e2682a', '#6a4fc9', '#0e8a8a'];
const PATH_COLORS = ['#2e6e4e', '#1f6fd1', '#c8102e', '#2b2b2b', '#b5651d', '#6a4fc9', '#0e8a8a', '#d93a72'];
const RELATIONS = { partner: 'Partner', friend: 'Friend', family: 'Family', colleague: 'Colleague' };
const LEVEL_LABELS = { beginner: 'Complete beginner', a2: 'I know the basics', b1: 'I can get by', b2: 'Fairly fluent' };
const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
const ymd = (off = 0) => { const d = new Date(); d.setDate(d.getDate() + off); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

const S = {
  user: null, profile: null, courses: [], courseId: localStorage.getItem('kl.course'), kin: [], cd: null,
  stats: null, days: {},
};
const me = () => S.user?.id;
const course = () => S.courses.find(c => c.id === S.courseId) || S.courses[0] || null;
const personById = id => (id === me() ? S.profile : S.kin.find(k => k.id === id)) || { display_name: 'Someone', color: '#8a8a8a' };
const firstName = p => (p?.display_name || 'Someone').split(' ')[0];
const goal = () => Number(localStorage.getItem('kl.goal') || 50);

function avatar(p, size = '') {
  return `<span class="av ${size}" style="background:${esc(p?.color || '#8a8a8a')}" aria-hidden="true">${esc((p?.display_name || '?').trim().charAt(0).toUpperCase())}</span>`;
}

let toastTimer;
function toast(msg, kind = '') {
  const t = $('#toast');
  t.textContent = msg;
  t.className = `toast show ${kind}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.className = 'toast'), 3400);
}
const fail = e => { console.error(e); toast(e?.message || String(e), 'bad'); };

async function fetchAll(build) {
  const out = [];
  for (let from = 0; ; from += 1000) {
    const rows = await q(build().range(from, from + 999));
    out.push(...rows);
    if (rows.length < 1000) return out;
  }
}

/* ---------- delegated events ---------- */
let actions = {};
let forms = {};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const fn = actions[el.dataset.act];
  if (fn) { e.preventDefault(); Promise.resolve(fn(el.dataset, el)).catch(fail); }
});
document.addEventListener('submit', e => {
  const fn = forms[e.target.dataset.form];
  if (!fn) return;
  e.preventDefault();
  const btn = e.submitter || $('button[type=submit]', e.target);
  let data;
  try { data = new FormData(e.target, e.submitter || undefined); } catch { data = new FormData(e.target); }
  if (btn) btn.disabled = true;
  Promise.resolve(fn(Object.fromEntries(data), e.target)).catch(fail).finally(() => { if (btn && btn.isConnected) btn.disabled = false; });
});

function view(html, tab) {
  actions = {};
  forms = {};
  document.body.classList.remove('playing');
  main.innerHTML = html;
  main.focus({ preventScroll: true });
  window.scrollTo(0, 0);
  tabs.hidden = !S.user || !tab;
  $$('a', tabs).forEach(a => a.classList.toggle('on', a.dataset.tab === tab));
}
const loading = () => { main.innerHTML = `<div class="wrap loading">${kin('idle')}<p>Loading…</p></div>`; };

/* ---------- sheet (bottom dialog) ---------- */
function sheet(html, onClose) {
  const ov = $('#ov');
  ov.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
  ov.hidden = false;
  const close = () => { ov.hidden = true; ov.innerHTML = ''; onClose?.(); };
  ov.onclick = e => { if (e.target === ov) close(); };
  $$('[data-close]', ov).forEach(b => (b.onclick = close));
  return { el: ov, close };
}

/* ---------- data ---------- */
async function loadProfile() {
  let p = await q(sb.from('kl_profiles').select('*').eq('id', me()).maybeSingle());
  if (!p) {
    const name = S.user.user_metadata?.name || S.user.email.split('@')[0];
    p = await q(sb.from('kl_profiles').insert({ id: me(), display_name: name, color: KIN_COLORS[Math.floor(Math.random() * KIN_COLORS.length)] }).select().single());
  }
  S.profile = p;
}
async function loadCourses() {
  S.courses = await q(sb.from('kl_courses').select('*').eq('owner', me()).order('created_at'));
  if (!S.courses.some(c => c.id === S.courseId)) S.courseId = S.courses[0]?.id || null;
}
async function loadKin() {
  const links = await q(sb.from('kl_kin').select('*'));
  const ids = links.map(l => (l.user_a === me() ? l.user_b : l.user_a));
  const profs = ids.length ? await q(sb.from('kl_profiles').select('*').in('id', ids)) : [];
  S.kin = links.map(l => {
    const other = l.user_a === me() ? l.user_b : l.user_a;
    const p = profs.find(x => x.id === other);
    return p && { ...p, relation: l.relation, linkId: l.id };
  }).filter(Boolean).sort((a, b) => (a.relation === 'partner' ? -1 : b.relation === 'partner' ? 1 : a.display_name.localeCompare(b.display_name)));
}
async function loadStats() {
  let st = await q(sb.from('kl_stats').select('*').eq('user_id', me()).maybeSingle());
  if (!st) st = await q(sb.from('kl_stats').insert({ user_id: me() }).select().single());
  S.stats = st;
  const rows = await q(sb.from('kl_days').select('day,xp').eq('user_id', me()).gte('day', ymd(-30)));
  S.days = Object.fromEntries(rows.map(r => [r.day, r.xp]));
}
async function loadCourseData(courseId = S.courseId) {
  if (!courseId) return (S.cd = null);
  const [scenarios, cards, recs] = await Promise.all([
    q(sb.from('kl_scenarios').select('*').eq('course_id', courseId).order('position').order('created_at')),
    fetchAll(() => sb.from('kl_cards').select('*').eq('course_id', courseId).order('created_at')),
    fetchAll(() => sb.from('kl_recordings').select('id,card_id,recorder,path,created_at,kl_cards!inner(course_id)').eq('kl_cards.course_id', courseId)),
  ]);
  const ids = new Set(cards.map(c => c.id));
  const states = new Map();
  (await fetchAll(() => sb.from('kl_card_state').select('*').eq('user_id', me()))).forEach(s => ids.has(s.card_id) && states.set(s.card_id, s));
  const recMap = new Map();
  recs.forEach(r => { if (!recMap.has(r.card_id)) recMap.set(r.card_id, []); recMap.get(r.card_id).push(r); });
  S.cd = { courseId, scenarios, cards, states, recs: recMap };
  return S.cd;
}
const ensureCourseData = async () => (S.cd && S.cd.courseId === S.courseId ? S.cd : loadCourseData());

// Social: stats and this week's XP for a set of people.
async function social(ids) {
  if (!ids.length) return {};
  const [stats, days] = await Promise.all([
    q(sb.from('kl_stats').select('*').in('user_id', ids)),
    q(sb.from('kl_days').select('user_id,day,xp').in('user_id', ids).gte('day', ymd(-6))),
  ]);
  const out = {};
  ids.forEach(id => {
    const st = stats.find(s => s.user_id === id) || { xp: 0, streak: 0, last_goal: null, shield: 0 };
    const mine = days.filter(d => d.user_id === id);
    out[id] = { ...st, streakNow: streakOf(st), week: mine.reduce((a, d) => a + d.xp, 0), today: mine.find(d => d.day === ymd())?.xp || 0 };
  });
  return out;
}

/* ---------- XP, streak, levels, badges ---------- */
const LV = [0, 60, 150, 300, 500, 800, 1200, 1700, 2400, 3200, 4200, 5500, 7000, 9000];
const TITLES = ['Newcomer', 'Listener', 'First words', 'Small talker', 'Regular', 'Local', 'Storyteller', 'Chatterbox', 'Fluent-ish', 'Native-ish', 'Legend'];
const need = l => (l < LV.length ? LV[l] : LV[LV.length - 1] + (l - LV.length + 1) * 2500);
function level(xp = S.stats?.xp || 0) {
  let l = 1;
  while (xp >= need(l)) l++;
  const a = need(l - 1), b = need(l);
  return { l, t: TITLES[Math.min(l - 1, TITLES.length - 1)], p: (xp - a) / (b - a), left: b - xp };
}
function streakOf(st) {
  if (!st?.last_goal) return 0;
  return st.last_goal === ymd() || st.last_goal === ymd(-1) || (st.last_goal === ymd(-2) && st.shield > 0) ? st.streak : 0;
}
const todayXp = () => S.days[ymd()] || 0;

function gain(n) {
  const st = S.stats, d = ymd();
  const before = todayXp();
  st.xp += n;
  S.days[d] = before + n;
  let reachedGoal = false;
  if (S.days[d] >= goal() && st.last_goal !== d) {
    if (st.last_goal === ymd(-1)) st.streak++;
    else if (st.last_goal === ymd(-2) && st.shield > 0) { st.shield--; st.streak++; }
    else st.streak = 1;
    st.last_goal = d;
    if (st.streak % 7 === 0) st.shield = Math.min(2, st.shield + 1);
    st.best_streak = Math.max(st.best_streak, st.streak);
    reachedGoal = true;
  }
  return reachedGoal;
}
async function saveStats() {
  const st = S.stats;
  await Promise.all([
    q(sb.from('kl_stats').update({
      xp: st.xp, streak: st.streak, best_streak: st.best_streak, last_goal: st.last_goal, shield: st.shield, chest_day: st.chest_day,
      blitz_best: st.blitz_best, best_combo: st.best_combo, rounds: st.rounds, perfect: st.perfect, badges: st.badges, updated_at: new Date().toISOString(),
    }).eq('user_id', me())),
    q(sb.from('kl_days').upsert({ user_id: me(), day: ymd(), xp: todayXp() })),
  ]);
}

const learnedCount = () => (S.cd ? [...S.cd.states.values()].filter(s => s.reps > 0 || s.last_reviewed_at).length : 0);
const knownCount = () => (S.cd ? [...S.cd.states.values()].filter(isKnown).length : 0);
const BADGES = [
  { id: 'first', n: 'First round', d: 'Finish a round', i: 'star', t: () => S.stats.rounds >= 1 },
  { id: 'perfect', n: 'Flawless', d: 'A perfect round', i: 'check', t: () => S.stats.perfect >= 1 },
  { id: 'combo10', n: 'On fire', d: '10 right in a row', i: 'fire', t: () => S.stats.best_combo >= 10 },
  { id: 'streak3', n: 'Three days', d: '3-day streak', i: 'fire', t: () => S.stats.best_streak >= 3 },
  { id: 'streak7', n: 'A whole week', d: '7-day streak', i: 'fire', t: () => S.stats.best_streak >= 7 },
  { id: 'streak30', n: 'Unstoppable', d: '30-day streak', i: 'fire', t: () => S.stats.best_streak >= 30 },
  { id: 'words50', n: '50 phrases', d: 'Learn 50 phrases', i: 'learn', t: () => learnedCount() >= 50 },
  { id: 'words200', n: '200 phrases', d: 'Learn 200 phrases', i: 'learn', t: () => learnedCount() >= 200 },
  { id: 'blitz20', n: 'Lightning', d: '20 right in one Blitz', i: 'bolt', t: () => S.stats.blitz_best >= 20 },
  { id: 'team', n: 'Better together', d: 'Connect with someone', i: 'people', t: () => S.kin.length > 0 },
  { id: 'voice', n: 'Your voice', d: 'Record a phrase for someone', i: 'mic', t: () => !!S.stats.badges.voice },
  { id: 'unlock', n: 'Situation mastered', d: 'Know every phrase of a situation', i: 'sparkle', t: () => S.cd && S.cd.scenarios.some(s => { const c = S.cd.cards.filter(x => x.scenario_id === s.id && x.status === 'active'); return c.length >= 3 && c.every(x => isKnown(S.cd.states.get(x.id))); }) },
];
function newBadges() {
  const got = [];
  for (const b of BADGES) if (!S.stats.badges[b.id] && b.t()) { S.stats.badges = { ...S.stats.badges, [b.id]: ymd() }; got.push(b); }
  return got;
}

/* ---------- voices ---------- */
const urlCache = new Map();
function voiceFor(card) {
  const recs = S.cd?.recs.get(card.id) || [];
  if (!recs.length) return null;
  const partner = recs.find(r => S.kin.find(k => k.id === r.recorder)?.relation === 'partner');
  return partner || recs[0];
}
const voiceName = card => { const r = voiceFor(card); return r ? firstName(personById(r.recorder)) : null; };
// One audio player, unlocked by the first tap (iPhone only lets sound play from a tap).
const player = new Audio();
player.preload = 'auto';
const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
let unlocked = false;
function unlockAudio() {
  if (unlocked) return;
  unlocked = true;
  try { player.src = SILENT; player.play().catch(() => {}); } catch { /* ignore */ }
  try { if ('speechSynthesis' in window) speechSynthesis.speak(new SpeechSynthesisUtterance('')); } catch { /* ignore */ }
}
document.addEventListener('touchend', unlockAudio, { passive: true });
document.addEventListener('click', unlockAudio);

let voicesOff = false; // the natural-voice service is off or failing: stop asking for now
let voiceFails = 0;
const ttsPending = new Map();
async function signed(path) {
  let url = urlCache.get(path);
  if (!url) { url = (await q(sb.storage.from(BUCKET).createSignedUrl(path, 3600))).signedUrl; urlCache.set(path, url); }
  return url;
}
// Get the best voice ready: someone you know, then a natural voice.
async function voiceUrl(card) {
  const r = voiceFor(card);
  if (r) return signed(r.path);
  if (card.tts_path) return signed(card.tts_path);
  if (voicesOff) return null;
  if (!ttsPending.has(card.id)) {
    ttsPending.set(card.id, naturalVoice(card.id).then(d => {
      voiceFails = 0;
      card.tts_path = d.path;
      const c = S.cd?.cards.find(x => x.id === card.id);
      if (c) c.tts_path = d.path;
      urlCache.set(d.path, d.url);
      return d.url;
    }).catch(e => {
      voiceFails += 1;
      if (e.code === 'no_key' || voiceFails >= 3) voicesOff = true;
      ttsPending.delete(card.id);
      return null;
    }));
  }
  return ttsPending.get(card.id);
}
const readyUrl = card => {
  const r = voiceFor(card);
  if (r) return urlCache.get(r.path) || null;
  return card.tts_path ? urlCache.get(card.tts_path) || null : null;
};
// Warm up the voices of a round so playback starts on the tap.
async function prefetchVoices(cards) {
  for (const c of cards) { if (voicesOff && !voiceFor(c) && !c.tts_path) continue; await voiceUrl(c).catch(() => {}); }
}
let phoneVoices = [];
const loadVoices = () => { try { phoneVoices = speechSynthesis.getVoices(); } catch { /* none */ } };
if ('speechSynthesis' in window) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
function bestPhoneVoice(tag) {
  const base = tag.split('-')[0].toLowerCase();
  const list = phoneVoices.filter(v => v.lang.toLowerCase().replace('_', '-').startsWith(base));
  const score = v => (/premium|enhanced|natural|neural|online/i.test(v.name) ? 4 : 0) + (/google|siri/i.test(v.name) ? 2 : 0)
    + (v.lang.toLowerCase().replace('_', '-') === tag.toLowerCase() ? 3 : 0) + (v.localService === false ? 1 : 0);
  return list.sort((a, b) => score(b) - score(a))[0] || null;
}
function phoneSay(card) {
  const tag = langByCode(course()?.target_lang).tts;
  if (!tag || !('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(card.front);
  const v = bestPhoneVoice(tag);
  if (v) u.voice = v;
  u.lang = v ? v.lang : tag;
  u.rate = 0.92;
  speechSynthesis.speak(u);
}
// Play right away, inside the tap: the ready voice if there is one, else the phone's voice
// while the natural voice is fetched for next time.
function speak(card) {
  try { speechSynthesis.cancel(); } catch { /* none */ }
  try { player.pause(); } catch { /* none */ }
  const url = readyUrl(card);
  if (url) {
    player.src = url;
    player.play().catch(() => phoneSay(card));
    return;
  }
  try { phoneSay(card); } catch { /* none */ }
  voiceUrl(card).catch(() => {});
}

/* ---------- router ---------- */
const routes = [
  [/^#\/today$/, renderHome],
  [/^#\/s\/([\w-]+)$/, renderSituation],
  [/^#\/add(?:\/([\w-]+))?$/, renderAdd],
  [/^#\/log$/, renderLog],
  [/^#\/ask$/, renderAsk],
  [/^#\/people$/, renderPeople],
  [/^#\/p\/([\w-]+)$/, renderPerson],
  [/^#\/record$/, renderRecordInbox],
  [/^#\/progress$/, renderProgress],
  [/^#\/me$/, renderMe],
  [/^#\/start$/, renderStart],
  [/^#\/join\/(\w+)$/, renderJoin],
  [/^#\/newpass$/, renderNewPassword],
];
async function route() {
  const hash = location.hash || '#/today';
  if (!S.user) {
    const j = hash.match(/^#\/join\/(\w+)$/);
    if (j) localStorage.setItem('kl.join', j[1].toUpperCase());
    return renderAuth();
  }
  if (!S.courses.length && !/^#\/(start|join|me|people|p\/|record|newpass)/.test(hash)) return renderStart();
  for (const [re, fn] of routes) {
    const m = hash.match(re);
    if (m) { try { await fn(...m.slice(1)); } catch (e) { fail(e); } return; }
  }
  location.hash = '#/today';
}
window.addEventListener('hashchange', route);
const go = h => (location.hash === h ? route() : (location.hash = h));

/* ---------- sign in ---------- */
function renderAuth(mode = 'in') {
  const joining = localStorage.getItem('kl.join');
  view(`
    <header class="top auth"><div class="wrap">
      <div class="brand">${logo()} Kinlingo</div>
      <div class="authhero">${kin('idle')}<div class="bub">Hi! I'm Kin. I'll teach you the language of <b>your</b> life, in the voices of your people.</div></div>
    </div></header>
    <div class="wrap pad">
      ${joining ? `<p class="note">You've been invited with code <b>${esc(joining)}</b>. Create an account or sign in to join.</p>` : ''}
      <div class="seg" role="tablist">
        <button role="tab" aria-selected="${mode === 'in'}" data-act="mode" data-m="in">Sign in</button>
        <button role="tab" aria-selected="${mode === 'up'}" data-act="mode" data-m="up">Create account</button>
      </div>
      <form data-form="auth" class="stack card">
        ${mode === 'up' ? `<label>Your first name<input name="name" required autocomplete="given-name"></label>` : ''}
        <label>Email<input name="email" type="email" required autocomplete="email"></label>
        <label>Password<input name="password" type="password" minlength="8" required autocomplete="${mode === 'up' ? 'new-password' : 'current-password'}"></label>
        <button class="btn" type="submit">${mode === 'up' ? 'Create account' : 'Sign in'}</button>
        ${mode === 'in' ? `<button class="link" type="button" data-act="forgot">Forgot your password?</button>` : ''}
      </form>
    </div>`);
  actions.mode = d => renderAuth(d.m);
  actions.forgot = async () => {
    const email = $('input[name=email]').value.trim();
    if (!email) return toast('Type your email first, then tap "Forgot your password?".');
    await q(sb.auth.resetPasswordForEmail(email, { redirectTo: SITE }));
    toast('Check your inbox for a link to set a new password.');
  };
  forms.auth = async f => {
    if (mode === 'up') {
      const { data, error } = await sb.auth.signUp({ email: f.email.trim(), password: f.password, options: { data: { name: f.name.trim() }, emailRedirectTo: SITE } });
      if (error) throw error;
      if (!data.session) {
        view(`<div class="wrap pad center">${kin('happy')}<h1>Check your inbox</h1>
          <p class="lede">We sent a link to <b>${esc(f.email)}</b>. Open it to confirm your email, then come back here and sign in.</p>
          <button class="btn" data-act="back">Back to sign in</button></div>`);
        actions.back = () => renderAuth('in');
      }
    } else {
      const { error } = await sb.auth.signInWithPassword({ email: f.email.trim(), password: f.password });
      if (error) throw new Error(error.message === 'Email not confirmed' ? 'Confirm your email first: open the link we sent you.' : error.message);
    }
  };
}
function renderNewPassword() {
  view(`<div class="wrap pad"><h1>Set a new password</h1>
    <form data-form="pw" class="stack card"><label>New password<input name="password" type="password" minlength="8" required autocomplete="new-password"></label>
    <button class="btn" type="submit">Save password</button></form></div>`);
  forms.pw = async f => { await q(sb.auth.updateUser({ password: f.password })); toast('Password saved.'); go('#/today'); };
}
const logo = () => `<svg class="logo" viewBox="0 0 32 32" aria-hidden="true"><path d="M6 6h18a4 4 0 0 1 4 4v9a4 4 0 0 1-4 4H14l-6 4 1-4H6a4 4 0 0 1-4-4v-9a4 4 0 0 1 4-4z" fill="currentColor"/><path d="M10 12v6M14 10v10M18 13v4M22 11v8" stroke="var(--brand)" stroke-width="2.4" stroke-linecap="round"/></svg>`;

/* ---------- onboarding interview ---------- */
function renderStart() {
  const first = !S.courses.length;
  const opts = LANGS.map(l => `<option value="${l.code}">${esc(l.name)}</option>`).join('');
  const base = BASE_LANGS.map(c => `<option value="${c}" ${c === (S.profile?.native_lang || 'en') ? 'selected' : ''}>${esc(langByCode(c).name)}</option>`).join('');
  view(`
    <div class="wrap pad">
      <div class="greet">${kin('happy')}<div class="bub">${first ? `Hi ${esc(firstName(S.profile))}! ` : ''}Tell me about your life and I'll write your phrases: the words you'll need at work, at home and around town.</div></div>
      <form data-form="start" class="stack">
        <fieldset class="card stack">
          <label>I'm learning<select name="lang" required><option value="" disabled selected>Choose a language</option>${opts}</select></label>
          <label class="custom-lang" hidden>Name of the language<input name="custom" placeholder="e.g. Basque"></label>
          <label><span>Dialect or region <span class="mut">(optional)</span></span><input name="dialect" list="dialects" placeholder="e.g. Zürich, Québec, Andalusia"><datalist id="dialects"></datalist></label>
          <label>Meanings shown in<select name="base">${base}</select></label>
        </fieldset>
        <fieldset class="card stack"><legend>Your level</legend>
          <div class="chips">${Object.entries(LEVEL_LABELS).map(([v, l]) => `<label class="pick"><input type="radio" name="level" value="${v}" ${v === 'beginner' ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>
        </fieldset>
        <fieldset class="card stack"><legend>Your life</legend>
          <label>What do you do, and who will you speak with?
            <textarea name="about" rows="5" required placeholder="I work three mornings a week in a café in Zurich. Most customers speak Swiss German. My partner Céline is French and works in a gallery. I want to understand customers quickly and chat with colleagues."></textarea></label>
          <p class="mut small">Where will you use it?</p>
          <div class="chips">${CONTEXTS.map(c => `<label class="pick"><input type="checkbox" name="ctx_${c.id}"><span>${c.emoji} ${esc(c.title)}</span></label>`).join('')}</div>
        </fieldset>
        <button class="btn big" type="submit">Write my course</button>
        ${first ? '' : '<a class="btn alt" href="#/me">Cancel</a>'}
      </form>
    </div>`, first ? null : 'me');
  const sel = $('select[name=lang]');
  sel.addEventListener('change', () => {
    const l = langByCode(sel.value);
    $('.custom-lang').hidden = sel.value !== 'other';
    $('#dialects').innerHTML = (l.dialects || []).map(d => `<option value="${esc(d)}">`).join('');
  });
  forms.start = async f => {
    const l = langByCode(f.lang);
    if (f.lang === 'other' && !f.custom?.trim()) throw new Error('Type the name of the language.');
    const target_name = f.lang === 'other' ? f.custom.trim() : l.name;
    const picked = CONTEXTS.filter(x => f[`ctx_${x.id}`]);
    const c = await q(sb.from('kl_courses').insert({
      owner: me(), target_lang: f.lang, target_name, base_lang: f.base, dialect: (f.dialect || '').trim(),
      title: target_name, daily_goal: 10, level: f.level || 'beginner', context: f.about.trim(),
    }).select().single());
    if (f.base !== S.profile.native_lang) { await q(sb.from('kl_profiles').update({ native_lang: f.base }).eq('id', me())); S.profile.native_lang = f.base; }
    S.courseId = c.id;
    localStorage.setItem('kl.course', c.id);
    await loadCourses();
    S.cd = null;
    await writeCourse(c, picked);
  };
}
function writingScreen(title, line) {
  view(`<div class="wrap writing">${kin('fire')}<div class="typing" aria-hidden="true"><i></i><i></i><i></i></div>
    <h1>${esc(title)}</h1><p class="lede">${esc(line)}</p></div>`, null);
}
async function writeCourse(c, picked) {
  writingScreen('Writing your course…', `I'm writing ${c.target_name} phrases for your life. About half a minute.`);
  try {
    const r = await ai('course', { course_id: c.id, places: picked.map(x => x.title) });
    await loadCourseData();
    sfx('open');
    toast(`Ready: ${plural(r.situations, 'situation')} and ${plural(r.phrases, 'phrase')}, written for you.`);
    go('#/today');
  } catch (e) {
    const scen = (picked.length ? picked : CONTEXTS.filter(x => x.id === 'daily')).map((x, i) => ({ course_id: c.id, title: x.title, emoji: x.emoji, position: i }));
    const made = await q(sb.from('kl_scenarios').insert(scen).select());
    const cards = [];
    made.forEach(s => {
      const ctx = CONTEXTS.find(x => x.title === s.title);
      packFor(c.target_lang, ctx?.id).forEach(([front, back, note]) => cards.push({ course_id: c.id, scenario_id: s.id, front, back, note, source: 'pack', created_by: me() }));
    });
    if (cards.length) await q(sb.from('kl_cards').insert(cards));
    await loadCourseData();
    toast(e.code === 'no_key' ? 'Automatic writing is not switched on yet, so you start with ready-made phrases.' : `Couldn't write your course (${e.message}). You start with ready-made phrases.`, 'bad');
    go('#/today');
  }
}

/* ---------- home: header, Kin, today's plan, situations, people ---------- */
function situationStats(s, cd) {
  const cards = cd.cards.filter(x => x.status === 'active' && (s ? x.scenario_id === s.id : !x.scenario_id));
  const seen = cards.filter(x => cd.states.get(x.id)).length;
  const known = cards.filter(x => isKnown(cd.states.get(x.id))).length;
  const next = cards.find(x => !cd.states.get(x.id));
  return { cards, seen, known, next, mastered: cards.length >= 3 && known === cards.length };
}
const dueCards = cd => cd.cards.filter(x => x.status === 'active' && x.front.trim() && cd.states.get(x.id) && Date.parse(cd.states.get(x.id).due_at) <= Date.now())
  .sort((a, b) => Date.parse(cd.states.get(a.id).due_at) - Date.parse(cd.states.get(b.id).due_at));

function mission(cd) {
  const key = `kl.mission.${ymd()}`;
  let m = null;
  try { m = JSON.parse(localStorage.getItem(key)); } catch { /* none */ }
  if (!m || !cd.cards.find(x => x.id === m.id)) {
    const pool = cd.cards.filter(x => x.status === 'active' && cd.states.get(x.id));
    const c = pool[Math.floor(Math.random() * pool.length)];
    if (!c) return null;
    m = { id: c.id, done: false };
    localStorage.setItem(key, JSON.stringify(m));
  }
  return { ...m, card: cd.cards.find(x => x.id === m.id), key };
}

function header(c, cd) {
  const learned = learnedCount(), total = cd.cards.filter(x => x.status === 'active').length;
  const pct = Math.min(1, todayXp() / goal());
  const L = level(), st = streakOf(S.stats), due = dueCards(cd).length;
  return `<header class="top"><div class="wrap">
    <div class="bar">
      <button class="brand" data-act="switch">${logo()} ${esc(c.target_name)}${c.dialect ? ` · ${esc(c.dialect)}` : ''}${S.courses.length > 1 ? ' ⇄' : ''}</button>
      <button class="ib" data-act="snd" aria-label="Sound">${prefs.fx ? IC.spk : IC.mute}</button>
    </div>
    <div class="hero">
      <div class="count">${learned}<small>phrases learned · ${Math.max(0, total - learned)} to discover</small></div>
      <div class="ring"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="10"/>
        <circle cx="50" cy="50" r="42" fill="none" stroke="var(--yel)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${(pct * 264).toFixed(1)} 264"/></svg>
        <b><span>${todayXp()}</span>/ ${goal()} XP</b></div>
    </div>
    <div class="chips">
      <span class="chip">${IC.fire} ${st} day streak${S.stats.shield ? ` · ${S.stats.shield} 🛡` : ''}</span>
      <span class="chip">${IC.bolt} Level ${L.l} · ${L.t}</span>
      <span class="chip">${IC.repeat} ${due} to repeat</span>
    </div>
  </div></header>`;
}

async function renderHome() {
  loading();
  const c = course();
  const [cd, soc, nudges, requests] = await Promise.all([
    ensureCourseData(),
    social([me(), ...S.kin.map(k => k.id)]),
    q(sb.from('kl_nudges').select('*').eq('to_user', me()).eq('seen', false).order('created_at', { ascending: false }).limit(5)),
    q(sb.from('kl_record_requests').select('id', { count: 'exact', head: true }).eq('recorder', me()).eq('status', 'open')),
  ]);
  const due = dueCards(cd);
  const sits = cd.scenarios.map((s, i) => ({ s, i, ...situationStats(s, cd) }));
  const loose = situationStats(null, cd);
  const nextSit = sits.find(x => x.next) || null;
  const m = mission(cd);
  const empty = !cd.cards.length;
  const L = level();
  const hello = langByCode(c.target_lang).hello;
  const tip = empty ? "Tell me about your life and I'll write your first phrases."
    : due.length ? `${plural(due.length, 'phrase')} want a quick repeat. Let's keep them fresh!`
    : nextSit ? `Next up: ${nextSit.s.title}. Three minutes and you'll own it.`
    : 'You learned everything here! Log what you heard today and I\'ll turn it into phrases.';
  const mood = streakOf(S.stats) >= 3 ? 'fire' : 'idle';
  const week = [me(), ...S.kin.map(k => k.id)].map(id => ({ p: personById(id), ...soc[id] })).sort((a, b) => b.week - a.week);
  const maxWeek = Math.max(1, ...week.map(w => w.week));

  view(`${header(c, cd)}
  <div class="wrap" id="home">
    <div class="greet">${kin(mood)}<div class="bub">${esc(hello)} ${esc(firstName(S.profile))}! ${esc(tip)}</div></div>

    ${nudges.map(n => { const p = personById(n.from_user); return `<div class="dlg">${avatar(p)}<div class="b2"><small>${esc(firstName(p))} ${n.kind === 'cheer' ? 'cheers you on' : 'nudges you'}</small><b class="msg">${esc(n.message || (n.kind === 'cheer' ? 'Proud of you.' : 'Time for your phrases?'))}</b><button class="ib" data-act="seen" data-id="${n.id}" aria-label="Dismiss">${IC.x}</button></div></div>`; }).join('')}

    ${empty ? `<form data-form="lifewrite" class="plan stack">
      <h3>Let's write your course</h3>
      <label>What do you do, and who will you speak with?
        <textarea name="context" rows="5" required placeholder="I work three mornings a week in a café in Zurich. Customers speak Swiss German. My partner Céline is French.">${esc(c.context)}</textarea></label>
      <label>Level<select name="level">${Object.entries(LEVEL_LABELS).map(([v, l]) => `<option value="${v}" ${v === c.level ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <button class="btn" type="submit">Write my course</button></form>` : `
    <div class="plan">
      <h3>Today's plan · ${[!due.length, !nextSit || todayXp() >= goal()].filter(Boolean).length}/2</h3>
      <button class="pr0 ${due.length ? 'next' : 'ok'}" data-act="review" ${due.length ? '' : 'disabled'}>
        <span class="n">${due.length ? '1' : IC.check}</span><span><b>${due.length ? `Repeat ${plural(due.length, 'phrase')}` : 'Memory is fresh'}</b><small>${due.length ? 'Before they slip away' : 'Nothing to repeat right now'}</small></span>${due.length ? IC.arrow : ''}</button>
      ${nextSit ? `<button class="pr0 ${due.length ? '' : 'next'}" data-act="lesson" data-id="${nextSit.s.id}">
        <span class="n">2</span><span><b>${esc(nextSit.s.emoji)} ${esc(nextSit.s.title)}</b><small>${nextSit.seen}/${nextSit.cards.length} phrases · next: ${esc(nextSit.next.front)}</small></span>${IC.arrow}</button>`
        : `<button class="pr0 ok" disabled><span class="n">${IC.check}</span><span><b>Every phrase discovered</b><small>Write a new situation below</small></span></button>`}
    </div>`}

    ${m && !empty ? `<div class="mission"><span class="lbl">Today's mission</span><p>Say «${esc(m.card.front)}» to someone today, out loud.</p>
      <button class="did" data-act="mission" ${m.done ? 'disabled' : ''}>${m.done ? 'Done · +20 XP' : 'I did it · +20 XP'}</button></div>` : ''}

    ${requests ? `<a class="invite rec" href="#/record"><h3>${IC.mic} ${plural(requests, 'phrase')} waiting for your voice</h3><p>Someone asked you to record. It takes two seconds each.</p></a>` : ''}

    ${empty ? '' : `<h2 class="sec">Your situations</h2>
    <div class="paths">
      ${sits.map(x => tile(x.s, x, PATH_COLORS[x.i % PATH_COLORS.length])).join('')}
      ${loose.cards.length ? tile({ id: 'none', title: 'From your people', emoji: '🎁' }, loose, '#d93a72') : ''}
      <button class="path add" data-act="newsit"><span class="pt">${IC.plus}</span><span><h3>New situation</h3><small>Name it, I write it</small></span></button>
    </div>
    <div class="go2">
      <button class="btn alt boss" data-act="blitz" ${learnedCount() >= 4 ? '' : 'disabled'}>${IC.bolt} Blitz · as many as you can in 60 seconds${S.stats.blitz_best ? ` · best ${S.stats.blitz_best}` : ''}</button>
      <a class="btn alt boss" href="#/log">${IC.pen} Log what you heard today</a>
    </div>`}

    <h2 class="sec">This week</h2>
    ${S.kin.length ? `<div class="plan duel">${week.map((w, i) => `<a class="du" href="${w.p.id === me() ? '#/progress' : `#/p/${w.p.id}`}">
        ${avatar(w.p, 'sm')}<span class="dn"><b>${w.p.id === me() ? 'You' : esc(firstName(w.p))}</b><small>${w.streakNow ? `${IC.fire} ${w.streakNow}` : ''} Level ${level(w.xp).l}</small></span>
        <span class="dbar"><i style="width:${(w.week / maxWeek) * 100}%;background:${esc(w.p.color)}"></i></span><b class="dx">${w.week} XP</b></a>`).join('')}</div>`
      : `<div class="invite"><h3>${IC.heart} Learn with your people</h3><p>Invite your partner or a friend: they record phrases in their voice, you follow each other's progress and race for the week's crown.</p><a class="btn white" href="#/people">Invite someone</a></div>`}
    <p class="foot">Level ${L.l} · ${L.t} · ${L.left} XP to the next level.</p>
  </div>`, 'today');

  actions.switch = switchCourse;
  if (!empty && !localStorage.getItem(`kl.welcome.${c.id}`)) welcome(c, sits);
  actions.snd = () => { prefs.fx = !prefs.fx; renderHome(); };
  actions.seen = async d => { await q(sb.from('kl_nudges').update({ seen: true }).eq('id', d.id)); renderHome(); };
  actions.review = () => startReview();
  actions.lesson = d => startLesson(d.id);
  actions.blitz = () => startBlitz();
  actions.mission = async () => {
    const mm = mission(cd);
    localStorage.setItem(mm.key, JSON.stringify({ id: mm.id, done: true }));
    const reached = gain(20);
    sfx('coin');
    await saveStats();
    toast('+20 XP. Real life is the best teacher!');
    if (reached) return chest(() => renderHome());
    renderHome();
  };
  actions.newsit = () => newSituation(c);
  forms.lifewrite = async f => {
    Object.assign(c, await q(sb.from('kl_courses').update({ context: f.context.trim(), level: f.level }).eq('id', c.id).select().single()));
    await writeCourse(c, []);
  };
}

function tile(s, st, color) {
  return `<a class="path ${st.mastered ? 'done' : ''}" href="#/s/${s.id}" style="--pc:${color}">
    <span class="pt">${esc(s.emoji || '📍')}</span>
    <span><h3>${esc(s.title)}</h3><small><b>${st.mastered ? 'Mastered!' : `${st.seen}/${st.cards.length} phrases`}</b></small>
    <span class="pb"><i style="width:${st.cards.length ? (st.seen / st.cards.length) * 100 : 0}%"></i></span>
    <small>${st.next ? `Next: ${esc(st.next.front)}` : st.cards.length ? 'All discovered' : 'Empty'}</small></span></a>`;
}

function welcome(c, sits) {
  localStorage.setItem(`kl.welcome.${c.id}`, '1');
  const hello = langByCode(c.target_lang).hello;
  sfx('open');
  sheet(`<div class="wel"><div class="bigi">${kin('happy')}</div>
    <h2>${esc(hello)} ${esc(firstName(S.profile))}!</h2>
    <p>This is <b>Kinlingo</b>, written for your life. I'm Kin, your little framed coach. Your ${esc(c.target_name)} has ${plural(sits.length, 'path')}:</p>
    ${sits.map(x => `<div class="wrow" style="--pc:${PATH_COLORS[x.i % PATH_COLORS.length]}"><span class="pt">${esc(x.s.emoji || '📍')}</span><span><b>${esc(x.s.title)}</b><small>${plural(x.cards.length, 'phrase')}</small></span></div>`).join('')}
    <p class="mut">Each lesson takes three minutes. Reach your daily goal to grow your streak, and invite your people to record phrases in their voice.</p>
    <button class="btn big" data-close>Let's go!</button></div>`);
}

function switchCourse() {
  if (S.courses.length < 2) return go('#/me');
  const i = S.courses.findIndex(c => c.id === S.courseId);
  S.courseId = S.courses[(i + 1) % S.courses.length].id;
  localStorage.setItem('kl.course', S.courseId);
  S.cd = null;
  toast(`Now learning ${course().target_name}`);
  route();
}

function newSituation(c) {
  const { el, close } = sheet(`<form data-form="sit" class="stack">
    <div class="greet small">${kin('happy')}<div class="bub">Where else do you need ${esc(c.target_name)}? Name it and I'll write 10 phrases.</div></div>
    <input name="title" required placeholder="e.g. Closing the café, Dinner with Céline's parents, At the doctor" aria-label="Situation">
    <button class="btn" type="submit">Write it</button><button class="btn alt" type="button" data-close>Cancel</button></form>`);
  $('input', el).focus();
  forms.sit = async (f, form) => {
    const btn = $('button[type=submit]', form);
    btn.textContent = 'Writing…';
    try {
      const r = await ai('situation', { course_id: c.id, title: f.title.trim() });
      close();
      await loadCourseData();
      sfx('open');
      toast(`${plural(r.phrases, 'phrase')} written for "${f.title.trim()}".`);
      go(`#/s/${r.scenario_id}`);
    } catch (e) {
      if (e.code !== 'no_key') { btn.textContent = 'Write it'; throw e; }
      await q(sb.from('kl_scenarios').insert({ course_id: c.id, title: f.title.trim(), emoji: '📍', position: S.cd.scenarios.length }));
      close();
      await loadCourseData();
      toast('Situation added. Automatic writing is not switched on yet, so add phrases yourself.');
      renderHome();
    }
  };
}

/* ---------- playing ---------- */
function startLesson(scenarioId) {
  const cd = S.cd;
  const inSit = cd.cards.filter(x => x.status === 'active' && x.front.trim() && (scenarioId === 'none' ? !x.scenario_id : x.scenario_id === scenarioId));
  const fresh = inSit.filter(x => !cd.states.get(x.id)).slice(0, 5);
  const dueHere = dueCards(cd).filter(x => inSit.includes(x));
  const due = [...dueHere, ...dueCards(cd).filter(x => !inSit.includes(x))].slice(0, fresh.length ? 3 : 8);
  const s = cd.scenarios.find(x => x.id === scenarioId);
  const title = s ? `${s.emoji} ${s.title}` : 'From your people';
  if (!fresh.length && !due.length) return runRound('review', title, buildReview(shuffle(inSit).slice(0, 8), cd.cards), scenarioId);
  runRound('lesson', title, buildLesson(fresh, due, cd.cards), scenarioId);
}
function startReview() {
  const cd = S.cd;
  const due = dueCards(cd).slice(0, 15);
  if (!due.length) return toast('Nothing to repeat right now.');
  runRound('review', 'Memory', buildReview(due, cd.cards));
}
function startBlitz() {
  const cd = S.cd;
  const pool = cd.cards.filter(x => x.status === 'active' && x.back && cd.states.get(x.id));
  if (pool.length < 4) return toast('Learn a few phrases first.');
  runRound('blitz', 'Blitz', buildBlitz(pool, cd.cards));
}

function runRound(mode, title, questions, scenarioId) {
  const c = course();
  const cd = S.cd;
  const graded = new Set();
  const L0 = level();
  tabs.hidden = true;
  const idx = cd.scenarios.findIndex(x => x.id === scenarioId);
  prefetchVoices([...new Map(questions.map(x => [x.card.id, x.card])).values()]);
  play(main, {
    mode, title, questions,
    color: idx >= 0 ? PATH_COLORS[idx % PATH_COLORS.length] : 'var(--brand)',
    speak, voiceName,
    onAnswer: (card, ok) => {
      if (graded.has(card.id) || mode === 'blitz') return;
      graded.add(card.id);
      const prev = cd.states.get(card.id);
      const row = { card_id: card.id, user_id: me(), ...schedule(prev, ok ? 3 : 1) };
      cd.states.set(card.id, row);
      sb.from('kl_card_state').upsert(row).then(({ error }) => error && console.error(error));
      sb.from('kl_reviews').insert({ user_id: me(), course_id: c.id, card_id: card.id, grade: ok ? 3 : 1 }).then(({ error }) => error && console.error(error));
    },
    onQuit: () => go('#/today'),
    onDone: async res => {
      const st = S.stats;
      st.rounds += 1;
      if (res.perfect) st.perfect += 1;
      st.best_combo = Math.max(st.best_combo, res.best);
      if (mode === 'blitz') st.blitz_best = Math.max(st.blitz_best, res.ok);
      const reached = gain(res.xp);
      const badges = newBadges();
      const L1 = level();
      done(mode, res, () => {
        const queue = [];
        if (L1.l > L0.l) queue.push(next => levelUp(L1, next));
        if (reached) queue.push(next => chest(next));
        badges.forEach(b => queue.push(next => badgeSheet(b, next)));
        const runQueue = () => { const f = queue.shift(); if (f) f(runQueue); else go('#/today'); };
        runQueue();
      });
      saveStats().catch(fail);
    },
  });
}

function done(mode, res, cont) {
  sfx(res.perfect ? 'lvl' : 'coin');
  if (res.perfect) confetti(60);
  const acc = res.n ? Math.round((res.ok / res.n) * 100) : 0;
  view(`<div class="wrap done">
    <div class="bigi">${kin(acc >= 60 ? 'happy' : 'sad')}</div>
    <p class="kick">${mode === 'blitz' ? 'TIME!' : res.perfect ? 'PERFECT ROUND' : 'ROUND COMPLETE'}</p>
    <h1>+${res.xp} XP</h1>
    ${res.perfect ? '<p class="mut">+10 XP bonus for a flawless round</p>' : ''}
    <div class="stats">
      <div><b>${mode === 'blitz' ? res.ok : `${acc}%`}</b><span>${mode === 'blitz' ? 'right answers' : 'accuracy'}</span></div>
      <div><b>${res.best}</b><span>best combo</span></div>
      <div><b>${Math.max(1, Math.round(res.secs / 60))}′</b><span>minutes</span></div>
    </div>
    <div class="ringbar"><span>Today</span><span class="pb"><i style="width:${Math.min(100, (todayXp() / goal()) * 100)}%"></i></span><span>${todayXp()}/${goal()} XP</span></div>
    <button class="btn big" id="cont">Continue</button>
  </div>`, null);
  $('#cont').onclick = cont;
}
function levelUp(L, next) {
  sfx('lvl'); confetti(70);
  sheet(`<div class="cel"><div class="bigi">${kin('happy')}</div><p class="kick">LEVEL UP</p><h2>Level ${L.l} · ${esc(L.t)}</h2><p>${L.left} XP to the next level. Weiter so!</p><button class="btn" data-close>Super</button></div>`, next);
}
function badgeSheet(b, next) {
  sfx('coin');
  sheet(`<div class="cel"><div class="bdg got big"><span class="bi">${IC[b.i]}</span></div><p class="kick">NEW BADGE</p><h2>${esc(b.n)}</h2><p>${esc(b.d)}</p><button class="btn" data-close>Nice</button></div>`, next);
}
function chest(next) {
  const st = S.stats;
  if (st.chest_day === ymd()) return next();
  sfx('coin');
  const { el } = sheet(`<div class="cel"><p class="kick">DAILY GOAL REACHED</p><h2>You earned a chest</h2><p>Tap it to open.</p>
    <button class="chest shake" id="chestb" aria-label="Open the chest"><svg viewBox="0 0 120 100"><rect x="14" y="44" width="92" height="48" rx="8" fill="#b5651d" stroke="#161616" stroke-width="4"/><rect x="14" y="60" width="92" height="8" fill="#ffd23f"/><g class="lid"><path d="M14 46V34a20 20 0 0 1 20-20h52a20 20 0 0 1 20 20v12z" fill="#c97a2b" stroke="#161616" stroke-width="4"/></g><rect x="52" y="52" width="16" height="20" rx="3" fill="#ffd23f" stroke="#161616" stroke-width="3"/></svg></button>
    <p class="chestr" id="chestr"></p><button class="btn" data-close hidden id="chestok">Collect</button></div>`, next);
  $('#chestb', el).onclick = () => {
    if (st.chest_day === ymd()) return;
    const b = [10, 10, 15, 15, 20, 25, 30][Math.floor(Math.random() * 7)];
    st.chest_day = ymd();
    gain(b);
    saveStats().catch(fail);
    const ch = $('#chestb', el);
    ch.classList.remove('shake'); ch.classList.add('open');
    sfx('open'); confetti(50);
    $('#chestr', el).textContent = `+${b} bonus XP${b >= 25 ? ' — jackpot!' : ''}`;
    $('#chestok', el).hidden = false;
  };
}

/* ---------- a situation ---------- */
async function renderSituation(id) {
  loading();
  const cd = await ensureCourseData();
  const s = cd.scenarios.find(x => x.id === id);
  const st = situationStats(s || null, cd);
  const idx = cd.scenarios.findIndex(x => x.id === id);
  const color = idx >= 0 ? PATH_COLORS[idx % PATH_COLORS.length] : '#d93a72';
  view(`<div class="wrap pad">
    <a class="back" href="#/today">${IC.back} Back</a>
    <div class="uhead" style="--pc:${color}">
      <small>${st.mastered ? 'Mastered' : `${st.seen}/${st.cards.length} discovered · ${st.known} known`}</small>
      <h1>${esc(s ? s.title : 'From your people')}</h1>
      <span class="pt">${esc(s?.emoji || '🎁')}</span>
    </div>
    <button class="btn big" data-act="go" ${st.cards.length ? '' : 'disabled'}>${st.next ? 'Start lesson' : 'Practise this situation'}</button>
    <div class="row2">
      ${s ? `<button class="btn alt" data-act="more">${IC.sparkle} Write 8 more</button>` : ''}
      <a class="btn alt" href="#/ask">${IC.mic} Ask for voices</a>
    </div>
    <h2 class="sec">In this situation · tap to hear</h2>
    <div class="keys">${st.cards.map(x => phraseRow(x, cd)).join('') || '<p class="mut">No phrases yet.</p>'}</div>
    <div class="row2"><a class="btn alt" href="#/add/${id}">${IC.plus} Add your own</a>
    ${s ? `<button class="btn alt" data-act="rename">${IC.pen} Rename</button>` : ''}</div>
    ${s ? '<button class="link danger" data-act="delscen">Delete this situation</button>' : ''}
  </div>`, 'today');
  actions.go = () => startLesson(id);
  actions.say = d => speak(cd.cards.find(x => x.id === d.id));
  actions.edit = d => editSheet(d.id);
  actions.more = async (d, el) => {
    el.disabled = true;
    el.textContent = 'Writing…';
    try {
      const r = await ai('more', { course_id: cd.courseId, scenario_id: id });
      await loadCourseData();
      sfx('open');
      toast(`${plural(r.phrases, 'new phrase')} added.`);
      renderSituation(id);
    } catch (e) { el.disabled = false; el.innerHTML = `${IC.sparkle} Write 8 more`; throw e; }
  };
  actions.rename = () => {
    const { close } = sheet(`<form data-form="rename" class="stack"><h2>Rename</h2>
      <div class="inline"><input name="emoji" value="${esc(s.emoji)}" maxlength="4" class="emoji-in" aria-label="Icon"><input name="title" value="${esc(s.title)}" aria-label="Name"></div>
      <button class="btn" type="submit">Save</button><button class="btn alt" type="button" data-close>Cancel</button></form>`);
    forms.rename = async f => { await q(sb.from('kl_scenarios').update({ title: f.title.trim() || s.title, emoji: f.emoji.trim() }).eq('id', id)); close(); await loadCourseData(); renderSituation(id); };
  };
  actions.delscen = async () => {
    if (!confirm(`Delete "${s.title}"? Its phrases stay in your course, under "From your people".`)) return;
    await q(sb.from('kl_scenarios').delete().eq('id', id));
    await loadCourseData();
    go('#/today');
  };
}
function phraseRow(x, cd) {
  const st = cd.states.get(x.id);
  const lv = !st ? 0 : isKnown(st) ? 3 : st.interval_days >= 1 ? 2 : 1;
  const recs = cd.recs.get(x.id) || [];
  const by = x.source === 'kin' && x.created_by !== me() ? personById(x.created_by) : null;
  return `<div class="key">
    <button class="kb" data-act="say" data-id="${x.id}"><span class="lv">${[1, 2, 3].map(i => `<i class="${i <= lv ? 'on' : ''}"></i>`).join('')}</span>
      <span class="kt"><b>${esc(x.front)}</b><span class="ex">${esc(x.back)}</span>
      ${recs.length ? `<span class="cv">${IC.heart} ${recs.map(r => esc(firstName(personById(r.recorder)))).join(', ')}</span>` : ''}
      ${by ? `<span class="cv">from ${esc(firstName(by))}</span>` : ''}</span>${IC.spk}</button>
    <button class="ib edit" data-act="edit" data-id="${x.id}" aria-label="Edit">${IC.pen}</button></div>`;
}
const scenarioOptions = (cd, selected) => `<option value="">From your people / unsorted</option>` + cd.scenarios.map(s => `<option value="${s.id}" ${s.id === selected ? 'selected' : ''}>${esc(s.emoji)} ${esc(s.title)}</option>`).join('');

function editSheet(id) {
  const cd = S.cd;
  const x = cd.cards.find(c => c.id === id);
  const { close } = sheet(`<form data-form="editcard" class="stack"><h2>Edit phrase</h2>
    <label>Phrase<textarea name="front" rows="2" required>${esc(x.front)}</textarea></label>
    <label>Meaning<textarea name="back" rows="2">${esc(x.back)}</textarea></label>
    <label>Note<input name="note" value="${esc(x.note)}"></label>
    <label>Situation<select name="scenario_id">${scenarioOptions(cd, x.scenario_id)}</select></label>
    <button class="btn" type="submit">Save</button><button class="btn alt" type="button" data-close>Cancel</button>
    <button class="link danger" type="button" data-act="delcard">Delete this phrase</button></form>`);
  forms.editcard = async f => {
    await q(sb.from('kl_cards').update({ front: f.front.trim(), back: f.back.trim(), note: f.note.trim(), scenario_id: f.scenario_id || null }).eq('id', id));
    close(); await loadCourseData(); route();
  };
  actions.delcard = async () => {
    if (!confirm('Delete this phrase and its recordings?')) return;
    await q(sb.from('kl_cards').delete().eq('id', id));
    close(); await loadCourseData(); route();
  };
}

async function renderAdd(scenarioId) {
  const cd = await ensureCourseData();
  const c = course();
  view(`<div class="wrap pad"><a class="back" href="${scenarioId ? `#/s/${scenarioId}` : '#/today'}">${IC.back} Back</a>
    <h1>Add your own</h1>
    <form data-form="add" class="stack card">
      <label>In ${esc(c.target_name)}<textarea name="front" rows="2" required lang="${esc(c.target_lang)}"></textarea></label>
      <label>Meaning<textarea name="back" rows="2"></textarea></label>
      <label>Note <input name="note"></label>
      <label>Situation<select name="scenario_id">${scenarioOptions(cd, scenarioId === 'none' ? '' : scenarioId)}</select></label>
      <button class="btn" type="submit" name="then" value="more">Save and add another</button>
      <button class="btn alt" type="submit" name="then" value="done">Save</button>
    </form></div>`, 'today');
  forms.add = async (f, form) => {
    await q(sb.from('kl_cards').insert({ course_id: c.id, scenario_id: f.scenario_id || null, front: f.front.trim(), back: f.back.trim(), note: f.note.trim(), created_by: me() }));
    await loadCourseData();
    toast('Phrase added.');
    if (f.then === 'more') { form.reset(); $('select[name=scenario_id]', form).value = f.scenario_id; $('textarea', form).focus(); }
    else go(f.scenario_id ? `#/s/${f.scenario_id}` : '#/today');
  };
}

/* ---------- log today ---------- */
async function renderLog() {
  loading();
  const cd = await ensureCourseData();
  const inbox = cd.cards.filter(x => x.status === 'inbox');
  view(`<div class="wrap pad"><a class="back" href="#/today">${IC.back} Back</a>
    <div class="greet">${kin('idle')}<div class="bub">What did you hear today and not catch? Write it the way it sounded. I'll correct it, translate it and put it in the right situation.</div></div>
    <form data-form="log" class="stack">
      <textarea name="lines" rows="4" placeholder="One phrase per line" required></textarea>
      <button class="btn" type="submit">Turn it into phrases</button>
    </form>
    ${inbox.length ? `<h2 class="sec">Waiting · ${inbox.length}</h2>
      <button class="btn alt" data-act="fill">${IC.sparkle} Correct, translate and sort</button>
      <div class="keys">${inbox.map(x => `<form data-form="sort" class="mission stack"><input type="hidden" name="id" value="${x.id}">
        <input name="front" value="${esc(x.front)}" aria-label="Phrase"><input name="back" value="${esc(x.back)}" placeholder="Meaning" aria-label="Meaning">
        <select name="scenario_id" aria-label="Situation">${scenarioOptions(cd, x.scenario_id)}</select>
        <div class="row2"><button class="btn small" type="submit">Add</button><button class="btn alt small" type="button" data-act="drop" data-id="${x.id}">Delete</button></div></form>`).join('')}</div>` : ''}
  </div>`, 'today');
  async function fillLog() {
    const btn = $('[data-act=fill]') || $('form[data-form=log] button');
    if (btn) { btn.disabled = true; btn.textContent = 'Correcting and translating…'; }
    try {
      const r = await ai('fill', { course_id: cd.courseId });
      await loadCourseData();
      sfx('open');
      toast(`${plural(r.filled, 'phrase')} corrected, translated and added. They're in your next lesson.`);
      go('#/today');
    } catch (e) {
      renderLog();
      toast(e.code === 'no_key' ? 'Saved. Automatic translation is not switched on yet: fill them in yourself.' : e.message, e.code === 'no_key' ? '' : 'bad');
    }
  }
  forms.log = async f => {
    const rows = f.lines.split('\n').map(s => s.trim()).filter(Boolean).map(front => ({ course_id: cd.courseId, front, status: 'inbox', source: 'log', created_by: me() }));
    await q(sb.from('kl_cards').insert(rows));
    await loadCourseData();
    await fillLog();
  };
  actions.fill = () => fillLog();
  forms.sort = async f => {
    await q(sb.from('kl_cards').update({ front: f.front.trim(), back: f.back.trim(), scenario_id: f.scenario_id || null, status: 'active' }).eq('id', f.id));
    await loadCourseData(); renderLog();
  };
  actions.drop = async d => { await q(sb.from('kl_cards').delete().eq('id', d.id)); await loadCourseData(); renderLog(); };
}

/* ---------- voices ---------- */
async function renderAsk() {
  loading();
  const cd = await ensureCourseData();
  if (!S.kin.length) {
    view(`<div class="wrap pad"><a class="back" href="#/today">${IC.back} Back</a>
      <div class="greet">${kin('idle')}<div class="bub">First invite someone who speaks the language: your partner, a colleague, a friend.</div></div>
      <a class="btn" href="#/people">Invite someone</a></div>`, 'today');
    return;
  }
  const open = await q(sb.from('kl_record_requests').select('*').eq('requester', me()).eq('status', 'open'));
  const active = cd.cards.filter(x => x.status === 'active' && x.front.trim());
  let who = S.kin[0].id;
  function paint() {
    const asked = new Set(open.filter(r => r.recorder === who).map(r => r.card_id));
    const cand = active.filter(x => !(cd.recs.get(x.id) || []).some(r => r.recorder === who));
    view(`<div class="wrap pad"><a class="back" href="#/today">${IC.back} Back</a>
      <h1>Ask for voices</h1><p class="lede">They get the list on their phone and record each phrase in seconds. Then you hear them in every lesson.</p>
      <div class="chips">${S.kin.map(k => `<button class="pick ${k.id === who ? 'on' : ''}" data-act="who" data-id="${k.id}">${avatar(k, 'xs')} ${esc(firstName(k))}</button>`).join('')}</div>
      <form data-form="ask" class="stack">
        <button class="link" type="button" data-act="all">Select all ${cand.length}</button>
        <div class="checks">${cand.map(x => `<label><input type="checkbox" name="c_${x.id}" ${asked.has(x.id) ? 'checked disabled' : ''}><span><b>${esc(x.front)}</b><small>${asked.has(x.id) ? 'Already asked' : esc(x.back)}</small></span></label>`).join('') || '<p class="mut">Every phrase already has their voice.</p>'}</div>
        ${cand.length ? '<button class="btn big" type="submit">Send requests</button>' : ''}
      </form></div>`, 'today');
    actions.who = d => { who = d.id; paint(); };
    actions.all = () => $$('.checks input:not(:disabled)').forEach(i => (i.checked = true));
    forms.ask = async f => {
      const ids = Object.keys(f).filter(k => k.startsWith('c_')).map(k => k.slice(2)).filter(id => !asked.has(id));
      if (!ids.length) throw new Error('Select at least one phrase.');
      const rows = ids.map(card_id => ({ card_id, requester: me(), recorder: who, status: 'open' }));
      await q(sb.from('kl_record_requests').upsert(rows, { onConflict: 'card_id,recorder' }));
      open.push(...rows);
      sfx('coin');
      toast(`Sent ${plural(ids.length, 'phrase')} to ${firstName(personById(who))}.`);
      paint();
    };
  }
  paint();
}

const rec = { key: null, mr: null, t0: 0, blob: null, ms: 0, url: null };
function recorderHtml(cardId) {
  if (rec.key === cardId && rec.mr) return `<button class="btn rec on small" data-act="stop" data-id="${cardId}">■ Stop</button>`;
  if (rec.key === cardId && rec.blob) return `<audio controls src="${rec.url}"></audio><div class="row2"><button class="btn small" data-act="save" data-id="${cardId}">Save</button><button class="btn alt small" data-act="redo" data-id="${cardId}">Again</button></div>`;
  return `<button class="btn alt rec small" data-act="rec" data-id="${cardId}">${IC.mic} Record</button>`;
}
const paintRec = id => { const el = $(`[data-rec="${id}"]`); if (el) el.innerHTML = recorderHtml(id); };
function bindRecorder(onSaved) {
  actions.rec = async d => {
    if (rec.mr) return toast('Finish the current recording first.');
    const old = rec.key;
    Object.assign(rec, { key: null, blob: null });
    if (old) paintRec(old);
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) throw new Error('This browser cannot record audio. Try Safari or Chrome.');
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'].find(m => MediaRecorder.isTypeSupported(m)) || '';
    const mr = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    const chunks = [];
    mr.ondataavailable = e => e.data.size && chunks.push(e.data);
    mr.onstop = () => {
      stream.getTracks().forEach(t => t.stop());
      rec.blob = new Blob(chunks, { type: (mr.mimeType || mime || 'audio/webm').split(';')[0] });
      rec.ms = Date.now() - rec.t0;
      if (rec.url) URL.revokeObjectURL(rec.url);
      rec.url = URL.createObjectURL(rec.blob);
      rec.mr = null;
      paintRec(d.id);
    };
    Object.assign(rec, { key: d.id, mr, t0: Date.now() });
    mr.start();
    sfx('tap');
    paintRec(d.id);
  };
  actions.stop = () => rec.mr?.stop();
  actions.redo = d => { Object.assign(rec, { key: null, blob: null }); actions.rec(d); };
  actions.save = async (d, el) => {
    el.disabled = true;
    const type = rec.blob.type || 'audio/webm';
    const ext = type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'webm';
    const path = `${me()}/${crypto.randomUUID()}.${ext}`;
    await q(sb.storage.from(BUCKET).upload(path, rec.blob, { contentType: type, upsert: false }));
    await q(sb.from('kl_recordings').insert({ card_id: d.id, recorder: me(), path, duration_ms: rec.ms }));
    await q(sb.from('kl_record_requests').update({ status: 'done' }).eq('card_id', d.id).eq('recorder', me()));
    Object.assign(rec, { key: null, blob: null });
    const reached = gain(3);
    let badge = null;
    if (!S.stats.badges.voice) { S.stats.badges = { ...S.stats.badges, voice: ymd() }; badge = BADGES.find(b => b.id === 'voice'); }
    saveStats().catch(fail);
    sfx('coin');
    toast('+3 XP. They will hear your voice in their next lesson.');
    if (badge) badgeSheet(badge, () => {});
    else if (reached) chest(() => {});
    onSaved(d.id);
  };
}
async function renderRecordInbox() {
  loading();
  const reqs = await q(sb.from('kl_record_requests').select('id,card_id,requester,created_at,kl_cards(front,back,note,course_id)').eq('recorder', me()).eq('status', 'open').order('created_at'));
  const by = new Map();
  reqs.filter(r => r.kl_cards).forEach(r => { if (!by.has(r.requester)) by.set(r.requester, []); by.get(r.requester).push(r); });
  view(`<div class="wrap pad"><a class="back" href="#/today">${IC.back} Back</a>
    <div class="greet">${kin('happy')}<div class="bub">Read each phrase the way you'd say it at home. Two seconds is plenty. +3 XP each!</div></div>
    ${[...by.entries()].map(([pid, list]) => {
      const p = personById(pid);
      return `<h2 class="sec who">${avatar(p, 'sm')} For ${esc(firstName(p))}</h2>
        <div class="keys">${list.map(r => `<div class="mission" id="r-${r.card_id}"><b class="big">${esc(r.kl_cards.front)}</b><span class="lbl">${esc(r.kl_cards.back)}</span><div data-rec="${r.card_id}">${recorderHtml(r.card_id)}</div></div>`).join('')}</div>`;
    }).join('') || '<p class="mut">No requests right now.</p>'}
  </div>`, 'people');
  bindRecorder(id => $(`#r-${id}`)?.remove());
}

/* ---------- people ---------- */
async function renderPeople() {
  loading();
  const soc = await social(S.kin.map(k => k.id));
  const courses = S.kin.length ? await q(sb.from('kl_courses').select('id,owner,target_name').in('owner', S.kin.map(k => k.id))) : [];
  const link = `${SITE}#/join/${S.profile.invite_code}`;
  view(`<header class="top slim"><div class="wrap"><h1>Your people</h1><p>Learn together, hear each other, race for the week's crown.</p></div></header>
  <div class="wrap pad">
    <div class="keys">${S.kin.map(k => {
      const a = soc[k.id];
      const langs = courses.filter(c => c.owner === k.id).map(c => c.target_name).join(', ');
      return `<a class="person" href="#/p/${k.id}">${avatar(k)}<span><b>${esc(k.display_name)}</b><small>${esc(RELATIONS[k.relation])}${langs ? ` · learning ${esc(langs)}` : ''}</small>
        <small>${a.streakNow ? `${IC.fire} ${a.streakNow} days · ` : ''}Level ${level(a.xp).l} · ${a.week} XP this week</small></span>${IC.arrow}</a>`;
    }).join('') || '<p class="mut">Nobody yet. Share your code below.</p>'}</div>
    <div class="invite"><h3>${IC.heart} Invite someone</h3>
      <p>Your partner, a friend or a colleague. They can record phrases for you, send you new ones and cheer you on.</p>
      <p class="code">${esc(S.profile.invite_code)}</p>
      <div class="row2"><button class="btn white" data-act="share">Share invite</button><button class="btn white" data-act="copy">Copy link</button></div></div>
    <form data-form="join" class="plan stack"><h3>Got a code?</h3>
      <div class="inline"><input name="code" placeholder="ABC123" maxlength="6" required autocapitalize="characters" aria-label="Invite code" class="code-in">
      <select name="relation" aria-label="They are your">${Object.entries(RELATIONS).map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></div>
      <button class="btn" type="submit">Connect</button></form>
  </div>`, 'people');
  const text = `Learn with me on Kinlingo! My code is ${S.profile.invite_code}: ${link}`;
  actions.share = async () => { if (navigator.share) await navigator.share({ title: 'Kinlingo', text, url: link }).catch(() => {}); else { await navigator.clipboard.writeText(text); toast('Invite copied.'); } };
  actions.copy = async () => { await navigator.clipboard.writeText(link); toast('Link copied.'); };
  forms.join = f => joinWith(f.code, f.relation);
}
async function joinWith(code, relation) {
  const other = await q(sb.rpc('kl_join', { p_code: code.trim().toUpperCase(), p_relation: relation }));
  localStorage.removeItem('kl.join');
  await loadKin();
  sfx('open');
  toast(`You and ${firstName(other)} are connected.`);
  go(`#/p/${other.id}`);
}
function renderJoin(code) {
  code = code.toUpperCase();
  view(`<div class="wrap pad"><div class="greet">${kin('happy')}<div class="bub">Someone wants to learn with you! Code <b>${esc(code)}</b>.</div></div>
    <form data-form="join" class="plan stack"><label>They are your<select name="relation">${Object.entries(RELATIONS).map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></label>
    <button class="btn" type="submit">Connect</button></form></div>`, 'people');
  forms.join = f => joinWith(code, f.relation);
}
async function renderPerson(id) {
  loading();
  const k = S.kin.find(x => x.id === id);
  if (!k) return go('#/people');
  const [soc, theirCourses, open] = await Promise.all([
    social([id, me()]),
    q(sb.from('kl_courses').select('*').eq('owner', id).order('created_at')),
    q(sb.from('kl_record_requests').select('card_id').eq('recorder', me()).eq('requester', id).eq('status', 'open')),
  ]);
  const a = soc[id], mine = soc[me()];
  let tc = theirCourses[0];
  let cards = [], recs = [];
  const load = async () => {
    if (!tc) return;
    cards = await fetchAll(() => sb.from('kl_cards').select('id,front,back,scenario_id,created_by,status').eq('course_id', tc.id).eq('status', 'active').order('created_at', { ascending: false }));
    recs = await fetchAll(() => sb.from('kl_recordings').select('card_id,recorder,kl_cards!inner(course_id)').eq('kl_cards.course_id', tc.id).eq('recorder', me()));
  };
  await load();
  const openSet = new Set(open.map(r => r.card_id));
  function paint() {
    const mineRec = new Set(recs.map(r => r.card_id));
    const list = [...cards].sort((x, y) => openSet.has(y.id) - openSet.has(x.id));
    const lead = a.week === mine.week ? 'Neck and neck this week!' : a.week > mine.week ? `${firstName(k)} leads by ${a.week - mine.week} XP this week.` : `You lead by ${mine.week - a.week} XP this week.`;
    view(`<header class="top slim" style="--brand:${esc(k.color)}"><div class="wrap">
      <a class="back light" href="#/people">${IC.back} People</a>
      <div class="phead">${avatar(k, 'lg')}<div><h1>${esc(k.display_name)}</h1><p>${esc(RELATIONS[k.relation])} · Level ${level(a.xp).l} · ${level(a.xp).t}</p></div></div>
      <div class="chips"><span class="chip">${IC.fire} ${a.streakNow} day streak</span><span class="chip">${IC.bolt} ${a.today} XP today</span><span class="chip">${a.week} XP this week</span></div>
    </div></header>
    <div class="wrap pad">
      <div class="greet small">${kin(a.week > mine.week ? 'sad' : 'happy')}<div class="bub">${esc(lead)}</div></div>
      <div class="row2"><button class="btn" data-act="cheer">Cheer</button><button class="btn alt" data-act="nudge">Nudge</button></div>
      <form data-form="msg" class="inline"><input name="message" placeholder="Or send a short note" maxlength="140" aria-label="Note"><button class="btn small" type="submit">Send</button></form>
      ${tc ? `
        ${theirCourses.length > 1 ? `<div class="chips">${theirCourses.map(c => `<button class="pick ${c.id === tc.id ? 'on' : ''}" data-act="tc" data-id="${c.id}">${esc(c.target_name)}</button>`).join('')}</div>` : ''}
        <form data-form="teach" class="plan stack"><h3>Teach ${esc(firstName(k))} a phrase</h3>
          <input name="front" required placeholder="In ${esc(tc.target_name)}" lang="${esc(tc.target_lang)}" aria-label="Phrase">
          <input name="back" placeholder="Meaning" aria-label="Meaning">
          <button class="btn" type="submit">Send it to their ${esc(tc.target_name)} course</button></form>
        <h2 class="sec">Lend your voice</h2>
        <p class="mut small">${openSet.size ? `${esc(firstName(k))} asked for ${plural(openSet.size, 'phrase')}. They're at the top. +3 XP each.` : `Record any of ${esc(firstName(k))}'s phrases. +3 XP each.`}</p>
        <div class="keys">${list.slice(0, 60).map(x => `<div class="mission ${openSet.has(x.id) ? 'asked' : ''}"><b class="big">${esc(x.front)}</b><span class="lbl">${esc(x.back)}${mineRec.has(x.id) ? ' · <span class="ok">recorded by you</span>' : ''}</span><div data-rec="${x.id}">${recorderHtml(x.id)}</div></div>`).join('')}</div>`
      : `<p class="mut">${esc(firstName(k))} hasn't started a course yet.</p>`}
      <button class="link danger" data-act="unlink">Disconnect from ${esc(firstName(k))}</button>
    </div>`, 'people');
    const send = async (kind, message = '') => {
      await q(sb.from('kl_nudges').insert({ from_user: me(), to_user: id, kind, message }));
      sfx('coin');
      toast(kind === 'cheer' ? `Cheer sent to ${firstName(k)}.` : `${firstName(k)} will see your nudge.`);
    };
    actions.cheer = () => send('cheer');
    actions.nudge = () => send('nudge');
    forms.msg = async (f, form) => { if (!f.message.trim()) return; await send('cheer', f.message.trim()); form.reset(); };
    actions.tc = async d => { tc = theirCourses.find(c => c.id === d.id); await load(); paint(); };
    forms.teach = async (f, form) => {
      await q(sb.from('kl_cards').insert({ course_id: tc.id, front: f.front.trim(), back: f.back.trim(), source: 'kin', created_by: me() }));
      form.reset(); sfx('coin'); toast(`Sent to ${firstName(k)}.`); await load(); paint();
    };
    actions.unlink = async () => {
      if (!confirm(`Disconnect from ${k.display_name}?`)) return;
      await q(sb.from('kl_kin').delete().eq('id', k.linkId));
      await loadKin(); go('#/people');
    };
    bindRecorder(async cid => { openSet.delete(cid); await load(); paint(); });
  }
  paint();
}

/* ---------- progress ---------- */
async function renderProgress() {
  loading();
  await ensureCourseData();
  newBadges();
  const L = level(), st = S.stats;
  const days = Array.from({ length: 7 }, (_, i) => ymd(i - 6));
  const max = Math.max(goal(), ...days.map(d => S.days[d] || 0));
  const wk = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  view(`<header class="top slim"><div class="wrap"><h1>Progress</h1>
    <div class="lvl"><b>Level ${L.l} · ${L.t}</b><span class="pb light"><i style="width:${L.p * 100}%"></i></span><small>${st.xp} XP · ${L.left} to level ${L.l + 1}</small></div></div></header>
  <div class="wrap pad">
    <div class="stats">
      <div><b>${streakOf(st)}</b><span>day streak</span></div><div><b>${st.best_streak}</b><span>best streak</span></div><div><b>${st.shield}</b><span>streak shields</span></div>
      <div><b>${learnedCount()}</b><span>phrases learned</span></div><div><b>${knownCount()}</b><span>known for good</span></div><div><b>${st.rounds}</b><span>rounds</span></div>
      <div><b>${st.best_combo}</b><span>best combo</span></div><div><b>${st.perfect}</b><span>perfect rounds</span></div><div><b>${st.blitz_best}</b><span>Blitz record</span></div>
    </div>
    <h2 class="sec">Last 7 days</h2>
    <div class="week plan">${days.map(d => { const v = S.days[d] || 0; return `<div class="wd"><span class="wv">${v || ''}</span><span class="wb"><i class="${v >= goal() ? 'hit' : ''}" style="height:${(v / max) * 100}%"></i></span><span class="wl">${wk[new Date(d + 'T12:00').getDay()]}</span></div>`; }).join('')}
      <span class="goal" style="bottom:calc(28px + ${(goal() / max) * 110}px)">goal</span></div>
    <p class="mut small">Reach ${goal()} XP a day to keep your streak. Every 7 days in a row earns a shield that saves a missed day.</p>
    <h2 class="sec">Badges</h2>
    <div class="badges">${BADGES.map(b => `<div class="bdg ${st.badges[b.id] ? 'got' : ''}"><span class="bi">${IC[b.i]}</span><b>${esc(b.n)}</b><span>${esc(b.d)}</span></div>`).join('')}</div>
  </div>`, 'progress');
  saveStats().catch(() => {});
}

/* ---------- you ---------- */
function renderMe() {
  const c = course();
  view(`<header class="top slim"><div class="wrap"><div class="phead">${avatar(S.profile, 'lg')}<div><h1>${esc(S.profile.display_name)}</h1><p>${esc(S.user.email)}</p></div></div></div></header>
  <div class="wrap pad">
    <form data-form="me" class="plan stack"><h3>You</h3>
      <label>Name<input name="display_name" value="${esc(S.profile.display_name)}" required></label>
      <fieldset><legend class="lbl">Your colour, on your voice and your progress</legend>
        <div class="swatches">${KIN_COLORS.map(col => `<label><input type="radio" name="color" value="${col}" ${col === S.profile.color ? 'checked' : ''}><span style="background:${col}"></span></label>`).join('')}</div></fieldset>
      <button class="btn" type="submit">Save</button></form>
    <div class="plan stack"><h3>Daily goal</h3>
      <div class="chips">${[[20, 'Relaxed'], [50, 'Regular'], [100, 'Serious'], [150, 'Intense']].map(([n, l]) => `<button class="pick ${goal() === n ? 'on' : ''}" data-act="goal" data-n="${n}">${l} · ${n} XP</button>`).join('')}</div>
      <button class="pick ${prefs.fx ? 'on' : ''}" data-act="snd">${prefs.fx ? IC.spk : IC.mute} Sounds and vibration ${prefs.fx ? 'on' : 'off'}</button></div>
    ${c ? `<form data-form="life" class="plan stack"><h3>Your life in ${esc(c.target_name)}</h3>
      <p class="mut small">I write every phrase from this. Update it when something changes: a new job, a trip, new people.</p>
      <textarea name="context" rows="5">${esc(c.context)}</textarea>
      <label>Level<select name="level">${Object.entries(LEVEL_LABELS).map(([v, l]) => `<option value="${v}" ${v === c.level ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <button class="btn" type="submit">Save</button></form>` : ''}
    <div class="plan stack"><h3>Your languages</h3>
      ${S.courses.map(x => `<button class="pr0 ${x.id === S.courseId ? 'next' : ''}" data-act="pick" data-id="${x.id}"><span class="n">${esc(langByCode(x.target_lang).hello.charAt(0))}</span><span><b>${esc(x.target_name)}</b><small>${x.dialect ? esc(x.dialect) + ' · ' : ''}${esc(LEVEL_LABELS[x.level] || '')}</small></span>${IC.arrow}</button>`).join('')}
      <a class="btn alt" href="#/start">${IC.plus} Learn another language</a></div>
    <button class="btn alt" data-act="out">Sign out</button>
    <p class="foot">Add Kinlingo to your home screen: in Safari, tap Share, then "Add to Home Screen".</p>
  </div>`, 'me');
  forms.me = async f => { S.profile = await q(sb.from('kl_profiles').update({ display_name: f.display_name.trim(), color: f.color }).eq('id', me()).select().single()); sfx('coin'); toast('Saved.'); renderMe(); };
  forms.life = async f => { Object.assign(c, await q(sb.from('kl_courses').update({ context: f.context.trim(), level: f.level }).eq('id', c.id).select().single())); toast('Saved. New phrases will follow it.'); };
  actions.goal = d => { localStorage.setItem('kl.goal', d.n); sfx('tap'); renderMe(); };
  actions.snd = () => { prefs.fx = !prefs.fx; sfx('tap'); renderMe(); };
  actions.pick = d => { S.courseId = d.id; localStorage.setItem('kl.course', d.id); S.cd = null; go('#/today'); };
  actions.out = async () => { await sb.auth.signOut(); };
}

/* ---------- boot ---------- */
let booted = null;
async function boot(session) {
  S.user = session?.user || null;
  if (!S.user) { Object.assign(S, { profile: null, courses: [], kin: [], cd: null, stats: null }); booted = null; return route(); }
  if (booted === S.user.id) return;
  booted = S.user.id;
  loading();
  try {
    await loadProfile();
    await Promise.all([loadCourses(), loadKin(), loadStats()]);
  } catch (e) { fail(e); }
  if (/access_token|error_description|type=/.test(location.hash)) history.replaceState(null, '', location.pathname + '#/today');
  const pending = localStorage.getItem('kl.join');
  if (pending) return go(`#/join/${pending}`);
  route();
}
sb.auth.onAuthStateChange((event, session) => {
  if (event === 'PASSWORD_RECOVERY') { history.replaceState(null, '', location.pathname + '#/newpass'); booted = null; setTimeout(() => boot(session), 0); return; }
  if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'INITIAL_SESSION') setTimeout(() => boot(session), 0);
});
