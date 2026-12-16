import { sb, q, ai, SITE, BUCKET } from './db.js';
import { LANGS, BASE_LANGS, langByCode } from './langs.js';
import { CONTEXTS, packFor } from './packs.js';
import { schedule, isKnown, streak, isToday, dayKey } from './srs.js';

/* ---------- small helpers ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const main = $('#main');
const nav = $('#nav');
const KIN_COLORS = ['#2F4BFF', '#E0457B', '#12A07A', '#F29F05', '#7B5CFF', '#0E9FB8'];
const RELATIONS = { partner: 'Partner', friend: 'Friend', family: 'Family', colleague: 'Colleague' };
const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;

const S = {
  user: null,
  profile: null,
  courses: [],
  courseId: localStorage.getItem('kl.course'),
  kin: [],
  cd: null, // data of the current course
};
const me = () => S.user?.id;
const course = () => S.courses.find(c => c.id === S.courseId) || S.courses[0] || null;
const personById = id => (id === me() ? S.profile : S.kin.find(k => k.id === id)) || { display_name: 'Someone', color: '#8A93AD' };
const firstName = p => (p?.display_name || 'Someone').split(' ')[0];

function avatar(p, size = '') {
  const name = p?.display_name || '?';
  return `<span class="av ${size}" style="--c:${esc(p?.color || '#8A93AD')}" aria-hidden="true">${esc(name.trim().charAt(0).toUpperCase() || '?')}</span>`;
}

let toastTimer;
function toast(msg, kind = '') {
  const t = $('#toast');
  t.textContent = msg;
  t.className = `toast show ${kind}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.className = 'toast'), 3200);
}
const fail = e => { console.error(e); toast(e?.message || String(e), 'bad'); };

// Supabase returns at most 1000 rows per request: page through.
async function fetchAll(build) {
  const out = [];
  for (let from = 0; ; from += 1000) {
    const rows = await q(build().range(from, from + 999));
    out.push(...rows);
    if (rows.length < 1000) return out;
  }
}

/* ---------- actions: one delegated listener per event type ---------- */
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
  Promise.resolve(fn(Object.fromEntries(data), e.target))
    .catch(fail)
    .finally(() => { if (btn && btn.isConnected) btn.disabled = false; });
});

function view(html, tab) {
  actions = {};
  forms = {};
  main.innerHTML = html;
  main.focus({ preventScroll: true });
  window.scrollTo(0, 0);
  nav.hidden = !S.user || !tab;
  $$('a', nav).forEach(a => a.setAttribute('aria-current', a.dataset.tab === tab ? 'page' : 'false'));
}
const loading = () => { main.innerHTML = '<p class="quiet pad">Loading…</p>'; };

/* ---------- data ---------- */
async function loadProfile() {
  let p = await q(sb.from('kl_profiles').select('*').eq('id', me()).maybeSingle());
  if (!p) {
    const name = S.user.user_metadata?.name || S.user.email.split('@')[0];
    p = await q(sb.from('kl_profiles').insert({
      id: me(), display_name: name, color: KIN_COLORS[Math.floor(Math.random() * KIN_COLORS.length)],
    }).select().single());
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
  S.kin = links
    .map(l => {
      const other = l.user_a === me() ? l.user_b : l.user_a;
      const p = profs.find(x => x.id === other);
      return p && { ...p, relation: l.relation, linkId: l.id };
    })
    .filter(Boolean)
    .sort((a, b) => (a.relation === 'partner' ? -1 : b.relation === 'partner' ? 1 : a.display_name.localeCompare(b.display_name)));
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
  (await fetchAll(() => sb.from('kl_card_state').select('*').eq('user_id', me())))
    .forEach(s => ids.has(s.card_id) && states.set(s.card_id, s));
  const recMap = new Map();
  recs.forEach(r => { if (!recMap.has(r.card_id)) recMap.set(r.card_id, []); recMap.get(r.card_id).push(r); });
  S.cd = { courseId, scenarios, cards, states, recs: recMap };
  return S.cd;
}
const ensureCourseData = async () => (S.cd && S.cd.courseId === S.courseId ? S.cd : loadCourseData());

// Activity for a set of people: reviews over the last 60 days + phrases known.
async function activityFor(ids) {
  const since = new Date(Date.now() - 60 * 864e5).toISOString();
  const reviews = ids.length
    ? await fetchAll(() => sb.from('kl_reviews').select('user_id,reviewed_at').in('user_id', ids).gte('reviewed_at', since).order('reviewed_at', { ascending: false }))
    : [];
  const known = await Promise.all(ids.map(id =>
    q(sb.from('kl_card_state').select('card_id', { count: 'exact', head: true }).eq('user_id', id).gte('interval_days', 4))));
  const out = {};
  ids.forEach((id, i) => {
    const mine = reviews.filter(r => r.user_id === id).map(r => r.reviewed_at);
    out[id] = { streak: streak(mine), today: mine.filter(isToday).length, known: known[i] || 0, last: mine[0] || null };
  });
  return out;
}

function lastSeen(t) {
  if (!t) return 'no sessions yet';
  const mins = Math.round((Date.now() - Date.parse(t)) / 60e3);
  if (mins < 60) return 'active just now';
  if (isToday(t)) return 'active today';
  const days = Math.round(mins / 1440);
  return days <= 1 ? 'active yesterday' : `active ${days} days ago`;
}

/* ---------- router ---------- */
const routes = [
  [/^#\/today$/, renderToday],
  [/^#\/review$/, renderReview],
  [/^#\/learn$/, renderLearn],
  [/^#\/s\/([\w-]+)$/, renderScenario],
  [/^#\/add(?:\/([\w-]+))?$/, renderAdd],
  [/^#\/log$/, renderLog],
  [/^#\/ask$/, renderAsk],
  [/^#\/people$/, renderPeople],
  [/^#\/p\/([\w-]+)$/, renderPerson],
  [/^#\/record$/, renderRecordInbox],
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
  if (!S.courses.length && !/^#\/(start|join|me|people|p|record|newpass)/.test(hash)) return renderStart();
  for (const [re, fn] of routes) {
    const m = hash.match(re);
    if (m) {
      try { await fn(...m.slice(1)); } catch (e) { fail(e); }
      return;
    }
  }
  location.hash = '#/today';
}
window.addEventListener('hashchange', route);
const go = h => (location.hash === h ? route() : (location.hash = h));

/* ---------- auth ---------- */
function renderAuth(mode = 'in') {
  const joining = localStorage.getItem('kl.join');
  view(`
    <section class="hero">
      <h1 class="wordmark">Kinlingo</h1>
      <p class="lede">Learn any language from your own life, in the voices of the people you love.</p>
      ${joining ? `<p class="note">You've been invited with code <b>${esc(joining)}</b>. Create an account or sign in to join.</p>` : ''}
    </section>
    <div class="seg" role="tablist">
      <button role="tab" aria-selected="${mode === 'in'}" data-act="mode" data-m="in">Sign in</button>
      <button role="tab" aria-selected="${mode === 'up'}" data-act="mode" data-m="up">Create account</button>
    </div>
    <form data-form="auth" class="stack card">
      ${mode === 'up' ? `<label>Your first name<input name="name" required autocomplete="given-name"></label>` : ''}
      <label>Email<input name="email" type="email" required autocomplete="email"></label>
      <label>Password<input name="password" type="password" minlength="8" required autocomplete="${mode === 'up' ? 'new-password' : 'current-password'}"></label>
      <button class="btn primary" type="submit">${mode === 'up' ? 'Create account' : 'Sign in'}</button>
      ${mode === 'in' ? `<button class="link" type="button" data-act="forgot">Forgot your password?</button>` : ''}
    </form>
  `);
  actions.mode = d => renderAuth(d.m);
  actions.forgot = async () => {
    const email = $('input[name=email]').value.trim();
    if (!email) return toast('Type your email first, then tap "Forgot your password?".');
    await q(sb.auth.resetPasswordForEmail(email, { redirectTo: SITE }));
    toast('Check your inbox for a link to set a new password.');
  };
  forms.auth = async f => {
    if (mode === 'up') {
      const { data, error } = await sb.auth.signUp({
        email: f.email.trim(), password: f.password,
        options: { data: { name: f.name.trim() }, emailRedirectTo: SITE },
      });
      if (error) throw error;
      if (!data.session) {
        view(`<section class="hero"><h1 class="wordmark">Kinlingo</h1>
          <p class="lede">Check your inbox: we sent a link to <b>${esc(f.email)}</b>.</p>
          <p>Open it to confirm your email, then come back here and sign in.</p>
          <button class="btn" data-act="back">Back to sign in</button></section>`);
        actions.back = () => renderAuth('in');
      }
    } else {
      const { error } = await sb.auth.signInWithPassword({ email: f.email.trim(), password: f.password });
      if (error) throw new Error(error.message === 'Email not confirmed' ? 'Confirm your email first: open the link we sent you.' : error.message);
    }
  };
}

function renderNewPassword() {
  view(`<h1>Set a new password</h1>
    <form data-form="pw" class="stack card">
      <label>New password<input name="password" type="password" minlength="8" required autocomplete="new-password"></label>
      <button class="btn primary" type="submit">Save password</button>
    </form>`);
  forms.pw = async f => {
    await q(sb.auth.updateUser({ password: f.password }));
    toast('Password saved.');
    go('#/today');
  };
}

/* ---------- onboarding: a short interview, then the course is written for you ---------- */
const LEVEL_LABELS = { beginner: 'Complete beginner', a2: 'I know the basics', b1: 'I can get by', b2: 'Fairly fluent' };

function renderStart() {
  const first = !S.courses.length;
  const opts = LANGS.map(l => `<option value="${l.code}">${esc(l.name)}</option>`).join('');
  const base = BASE_LANGS.map(c => `<option value="${c}" ${c === (S.profile?.native_lang || 'en') ? 'selected' : ''}>${esc(langByCode(c).name)}</option>`).join('');
  view(`
    <h1>${first ? `Welcome, ${esc(firstName(S.profile))}` : 'A new language'}</h1>
    <p class="lede">Tell us about your life. Kinlingo writes your phrases from it: the words you'll need at work, at home and around town.</p>
    <form data-form="start" class="stack">
      <fieldset class="card stack">
        <label>I'm learning
          <select name="lang" required><option value="" disabled selected>Choose a language</option>${opts}</select></label>
        <label class="custom-lang" hidden>Name of the language<input name="custom" placeholder="e.g. Basque"></label>
        <label><span>Dialect or region <span class="quiet">(optional)</span></span>
          <input name="dialect" list="dialects" placeholder="e.g. Zürich, Québec, Andalusia"><datalist id="dialects"></datalist></label>
        <label>Meanings shown in<select name="base">${base}</select></label>
      </fieldset>
      <fieldset class="card stack">
        <legend>Your level</legend>
        <div class="chips">
          ${Object.entries(LEVEL_LABELS).map(([v, l]) => `<label class="chip"><input type="radio" name="level" value="${v}" ${v === 'beginner' ? 'checked' : ''}><span>${l}</span></label>`).join('')}
        </div>
      </fieldset>
      <fieldset class="card stack">
        <legend>Your life</legend>
        <label>What do you do, and who will you speak with?
          <textarea name="about" rows="5" required placeholder="I work three mornings a week in a café in Zurich. Most customers speak Swiss German. My partner Céline is French and works in a gallery. I want to understand customers quickly and chat with colleagues."></textarea></label>
        <p class="quiet small">Where will you use it? Pick any that apply.</p>
        <div class="chips">
          ${CONTEXTS.map(c => `<label class="chip"><input type="checkbox" name="ctx_${c.id}"><span>${c.emoji} ${esc(c.title)}</span></label>`).join('')}
        </div>
      </fieldset>
      <fieldset class="card stack">
        <legend>New phrases per day</legend>
        <div class="chips">
          ${[5, 10, 15, 25].map(n => `<label class="chip"><input type="radio" name="goal" value="${n}" ${n === 10 ? 'checked' : ''}><span>${n}</span></label>`).join('')}
        </div>
      </fieldset>
      <button class="btn primary big" type="submit">Write my course</button>
      ${first ? '' : '<a class="btn ghost" href="#/me">Cancel</a>'}
    </form>
  `, first ? null : 'me');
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
      title: target_name, daily_goal: Number(f.goal) || 10, level: f.level || 'beginner', context: f.about.trim(),
    }).select().single());
    if (f.base !== S.profile.native_lang) {
      await q(sb.from('kl_profiles').update({ native_lang: f.base }).eq('id', me()));
      S.profile.native_lang = f.base;
    }
    S.courseId = c.id;
    localStorage.setItem('kl.course', c.id);
    await loadCourses();
    S.cd = null;
    await writeCourse(c, picked);
  };
}

function writingScreen(title, line) {
  view(`<section class="hero center writing">
    <div class="typing" aria-hidden="true"><i></i><i></i><i></i></div>
    <h1>${esc(title)}</h1>
    <p class="lede">${esc(line)}</p></section>`, null);
}

async function writeCourse(c, picked) {
  writingScreen('Writing your course', `Kinlingo is writing ${c.target_name} phrases for your life. This takes about half a minute.`);
  try {
    const r = await ai('course', { course_id: c.id, places: picked.map(x => x.title) });
    await loadCourseData();
    toast(`Ready: ${plural(r.situations, 'situation')} and ${plural(r.phrases, 'phrase')}, written for you.`);
    go('#/today');
  } catch (e) {
    // No AI available: start from the ready-made packs so the course is never empty.
    const scen = (picked.length ? picked : CONTEXTS.filter(x => x.id === 'daily'))
      .map((x, i) => ({ course_id: c.id, title: x.title, emoji: x.emoji, position: i }));
    const made = await q(sb.from('kl_scenarios').insert(scen).select());
    const cards = [];
    made.forEach(s => {
      const ctx = CONTEXTS.find(x => x.title === s.title);
      packFor(c.target_lang, ctx?.id).forEach(([front, back, note]) =>
        cards.push({ course_id: c.id, scenario_id: s.id, front, back, note, source: 'pack', created_by: me() }));
    });
    if (cards.length) await q(sb.from('kl_cards').insert(cards));
    await loadCourseData();
    toast(e.code === 'no_key'
      ? 'Automatic writing is not switched on yet, so you start with ready-made phrases.'
      : `Couldn't write your course (${e.message}). You start with ready-made phrases.`, 'bad');
    go(cards.length ? '#/today' : '#/learn');
  }
}

/* ---------- Today ---------- */
async function renderToday() {
  loading();
  const c = course();
  const [cd, act, nudges, requests] = await Promise.all([
    ensureCourseData(),
    activityFor([me(), ...S.kin.map(k => k.id)]),
    q(sb.from('kl_nudges').select('*').eq('to_user', me()).eq('seen', false).order('created_at', { ascending: false }).limit(10)),
    q(sb.from('kl_record_requests').select('id', { count: 'exact', head: true }).eq('recorder', me()).eq('status', 'open')),
  ]);
  const { due, fresh } = queueCounts(cd, c);
  const mine = act[me()];
  const l = langByCode(c.target_lang);
  view(`
    <header class="top">
      <button class="course-pill" data-act="switch" aria-label="Switch course">${esc(c.target_name)}${c.dialect ? ` · ${esc(c.dialect)}` : ''}</button>
    </header>
    <h1 class="greet">${esc(l.hello)}, ${esc(firstName(S.profile))}</h1>

    ${nudges.map(n => {
      const p = personById(n.from_user);
      return `<div class="nudge" style="--c:${esc(p.color)}">${avatar(p, 'sm')}
        <p><b>${esc(firstName(p))}</b> ${n.kind === 'cheer' ? 'cheered you on' : 'nudged you'}${n.message ? `: “${esc(n.message)}”` : '.'}</p>
        <button class="icon" data-act="seen" data-id="${n.id}" aria-label="Dismiss">✕</button></div>`;
    }).join('')}

    ${!cd.cards.length ? `<form data-form="lifewrite" class="card stack"><h2>Let's write your course</h2>
      <label>What do you do, and who will you speak with?
        <textarea name="context" rows="5" required placeholder="I work three mornings a week in a café in Zurich. Most customers speak Swiss German. My partner Céline is French. I want to understand customers quickly and chat with colleagues.">${esc(c.context)}</textarea></label>
      <label>Level<select name="level">${Object.entries(LEVEL_LABELS).map(([v, l]) => `<option value="${v}" ${v === c.level ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <button class="btn primary big" type="submit">Write my course</button></form>` : ''}
    <section class="session card" ${cd.cards.length ? '' : 'hidden'}>
      ${due + fresh
        ? `<p class="big-num">${due + fresh}</p>
           <p>${due && fresh ? `${due} to review and ${fresh} new` : due ? `${due === 1 ? 'phrase' : 'phrases'} to review` : `new ${fresh === 1 ? 'phrase' : 'phrases'} for today`}</p>
           <a class="btn primary big" href="#/review">Start session</a>`
        : `<p class="big-num done">✓</p><p>Nothing due right now. Add phrases from today, or come back later.</p>
           <a class="btn" href="#/log">Log what you heard today</a>`}
    </section>

    <section class="stats">
      <div><b>${mine.streak}</b><span>${mine.streak === 1 ? 'day' : 'days'} in a row</span></div>
      <div><b>${mine.today}</b><span>reviewed today</span></div>
      <div><b>${mine.known}</b><span>phrases known</span></div>
    </section>

    ${requests ? `<a class="banner" href="#/record"><span class="mic" aria-hidden="true">●</span>
      <span>${plural(requests, 'phrase')} waiting for your voice</span></a>` : ''}

    <section>
      <h2>Your people today</h2>
      ${S.kin.length ? `<ul class="people">${S.kin.map(k => {
        const a = act[k.id] || {};
        return `<li><a href="#/p/${k.id}">${avatar(k)}<span><b>${esc(k.display_name)}</b>
          <small>${a.today ? `${plural(a.today, 'review')} today` : lastSeen(a.last)}${a.streak ? ` · ${a.streak}-day streak` : ''}</small></span></a></li>`;
      }).join('')}</ul>` : `<div class="empty card"><p>Learning is easier with someone. Invite your partner or a friend: they can record phrases for you and follow your progress.</p>
        <a class="btn" href="#/people">Invite someone</a></div>`}
    </section>
  `, 'today');
  forms.lifewrite = async f => {
    Object.assign(c, await q(sb.from('kl_courses').update({ context: f.context.trim(), level: f.level }).eq('id', c.id).select().single()));
    await writeCourse(c, []);
  };
  actions.seen = async d => { await q(sb.from('kl_nudges').update({ seen: true }).eq('id', d.id)); renderToday(); };
  actions.switch = switchCourse;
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

const newKey = c => `kl.new.${c.id}.${dayKey(new Date())}`;
function queueCounts(cd, c) {
  const now = Date.now();
  const active = cd.cards.filter(x => x.status === 'active' && x.front.trim());
  const due = active.filter(x => { const s = cd.states.get(x.id); return s && Date.parse(s.due_at) <= now; }).length;
  const left = Math.max(0, c.daily_goal - Number(localStorage.getItem(newKey(c)) || 0));
  const fresh = Math.min(left, active.filter(x => !cd.states.get(x.id)).length);
  return { due, fresh };
}

/* ---------- review session ---------- */
async function renderReview() {
  loading();
  const c = course();
  const cd = await loadCourseData();
  const now = Date.now();
  const active = cd.cards.filter(x => x.status === 'active' && x.front.trim());
  const due = active.filter(x => { const s = cd.states.get(x.id); return s && Date.parse(s.due_at) <= now; })
    .sort((a, b) => Date.parse(cd.states.get(a.id).due_at) - Date.parse(cd.states.get(b.id).due_at));
  const left = Math.max(0, c.daily_goal - Number(localStorage.getItem(newKey(c)) || 0));
  const fresh = active.filter(x => !cd.states.get(x.id)).slice(0, left);
  const queue = [...due, ...fresh];
  if (!queue.length) return go('#/today');

  // Signed links for every voice in this session.
  const paths = queue.flatMap(x => (cd.recs.get(x.id) || []).map(r => r.path));
  const urls = new Map();
  if (paths.length) {
    const signed = await q(sb.storage.from(BUCKET).createSignedUrls([...new Set(paths)], 3600));
    signed.forEach(s => s.signedUrl && urls.set(s.path, s.signedUrl));
  }
  const total = queue.length;
  let done = 0;
  let shown = false;
  const tts = langByCode(c.target_lang).tts;

  const card = () => queue[0];
  function paint() {
    const x = card();
    if (!x) return finish();
    const recs = (cd.recs.get(x.id) || []).filter(r => urls.has(r.path));
    const isNew = !cd.states.get(x.id);
    const scen = cd.scenarios.find(s => s.id === x.scenario_id);
    view(`
      <header class="top review-top">
        <a class="icon" href="#/today" aria-label="End session">✕</a>
        <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done}"><i style="width:${(done / total) * 100}%"></i></div>
        <span class="quiet small">${done}/${total}</span>
      </header>
      <article class="flash ${shown ? 'shown' : ''}">
        <p class="meta">${isNew ? '<span class="tag">New</span>' : ''}${scen ? `${esc(scen.emoji)} ${esc(scen.title)}` : ''}</p>
        <p class="phrase" lang="${esc(c.target_lang)}">${esc(x.front)}</p>
        <div class="voices">
          ${recs.map(r => {
            const p = personById(r.recorder);
            return `<button class="voice" style="--c:${esc(p.color)}" data-act="play" data-path="${esc(r.path)}">
              <span class="wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>${esc(firstName(p))}'s voice</button>`;
          }).join('')}
          ${tts && 'speechSynthesis' in window ? `<button class="voice robot" data-act="say">Computer voice</button>` : ''}
        </div>
        ${shown
          ? `<div class="answer"><p class="meaning">${esc(x.back || '(no meaning yet)')}</p>${x.note ? `<p class="quiet">${esc(x.note)}</p>` : ''}</div>`
          : ''}
      </article>
      <div class="grades">
        ${shown
          ? `<button class="g g1" data-act="grade" data-g="1">Again</button>
             <button class="g g2" data-act="grade" data-g="2">Hard</button>
             <button class="g g3" data-act="grade" data-g="3">Good</button>
             <button class="g g4" data-act="grade" data-g="4">Easy</button>`
          : `<button class="btn primary big wide" data-act="reveal">Show meaning</button>`}
      </div>
    `, null);
    actions.reveal = () => { shown = true; paint(); };
    actions.play = d => new Audio(urls.get(d.path)).play().catch(fail);
    actions.say = () => {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(x.front);
      u.lang = tts;
      speechSynthesis.speak(u);
    };
    actions.grade = d => grade(Number(d.g));
    // Play the first person's voice automatically for a new phrase.
    if (!shown && isNew && recs[0]) new Audio(urls.get(recs[0].path)).play().catch(() => {});
  }

  async function grade(g) {
    const x = card();
    const prev = cd.states.get(x.id);
    const next = schedule(prev, g);
    const row = { card_id: x.id, user_id: me(), ...next };
    cd.states.set(x.id, row);
    queue.shift();
    if (g === 1) queue.push(x); else done += 1;
    if (!prev) localStorage.setItem(newKey(c), String(Number(localStorage.getItem(newKey(c)) || 0) + 1));
    shown = false;
    paint();
    try {
      await q(sb.from('kl_card_state').upsert(row));
      await q(sb.from('kl_reviews').insert({ user_id: me(), course_id: c.id, card_id: x.id, grade: g }));
    } catch (e) { fail(e); }
  }

  function finish() {
    view(`<section class="hero center">
      <p class="big-num done">✓</p>
      <h1>Session done</h1>
      <p class="lede">${plural(total, 'phrase')} practised.</p>
      ${S.kin.length ? `<p>Tell ${esc(firstName(S.kin[0]))}? They'll see it on their Today screen.</p>` : ''}
      <div class="row">
        <a class="btn primary" href="#/today">Back to Today</a>
        ${S.kin.length ? `<a class="btn" href="#/people">See your people</a>` : ''}
      </div></section>`, 'today');
  }

  document.onkeydown = e => {
    if (!location.hash.startsWith('#/review') || e.target.matches('input,textarea,select')) return;
    if (!shown && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); shown = true; paint(); }
    else if (shown && ['1', '2', '3', '4'].includes(e.key)) grade(Number(e.key));
  };
  paint();
}

/* ---------- Learn: scenarios and phrases ---------- */
async function renderLearn() {
  loading();
  const c = course();
  const cd = await ensureCourseData();
  const active = cd.cards.filter(x => x.status === 'active');
  const inbox = cd.cards.filter(x => x.status === 'inbox').length;
  const groups = cd.scenarios.map(s => ({ s, cards: active.filter(x => x.scenario_id === s.id) }));
  const loose = active.filter(x => !x.scenario_id);
  const voiceless = active.filter(x => !cd.recs.get(x.id)?.length).length;
  view(`
    <header class="top"><button class="course-pill" data-act="switch">${esc(c.target_name)}${c.dialect ? ` · ${esc(c.dialect)}` : ''}</button></header>
    <h1>Your situations</h1>
    <p class="lede">${plural(active.length, 'phrase')} across ${plural(cd.scenarios.length, 'situation')}.</p>
    <div class="tools">
      <a class="tool" href="#/log"><b>Log today</b><small>${inbox ? `${inbox} waiting to sort` : 'What you heard but missed'}</small></a>
      <a class="tool" href="#/ask"><b>Ask for voices</b><small>${voiceless ? `${voiceless} without a real voice` : 'Every phrase has a voice'}</small></a>
      <a class="tool" href="#/add"><b>Add your own</b><small>A phrase you need</small></a>
    </div>
    <ul class="scenarios">
      ${groups.map(({ s, cards }) => scenarioRow(s.id, s.emoji, s.title, cards, cd)).join('')}
      ${loose.length ? scenarioRow('none', '🎁', 'From your people and unsorted', loose, cd) : ''}
    </ul>
    <form data-form="scen" class="card stack">
      <h2>A new situation</h2>
      <p class="quiet small">Name it and Kinlingo writes the phrases for it.</p>
      <div class="inline">
        <input name="title" placeholder="e.g. Closing the café, Dinner with Céline's parents" required aria-label="New situation">
        <button class="btn primary" type="submit">Write it</button>
      </div>
    </form>
    <form data-form="life" class="card stack">
      <h2>Your life</h2>
      <p class="quiet small">Kinlingo writes every phrase from this. Update it when something changes: a new job, a trip, new people.</p>
      <textarea name="context" rows="4" aria-label="About your life">${esc(c.context)}</textarea>
      <label>Level<select name="level">${Object.entries(LEVEL_LABELS).map(([v, l]) => `<option value="${v}" ${v === c.level ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <button class="btn" type="submit">Save</button>
    </form>
  `, 'learn');
  actions.switch = switchCourse;
  forms.scen = async (f, form) => {
    const btn = $('button[type=submit]', form);
    btn.textContent = 'Writing…';
    try {
      const r = await ai('situation', { course_id: c.id, title: f.title.trim() });
      await loadCourseData();
      toast(`${plural(r.phrases, 'phrase')} written for "${f.title.trim()}".`);
      go(`#/s/${r.scenario_id}`);
    } catch (e) {
      if (e.code !== 'no_key') throw e;
      await q(sb.from('kl_scenarios').insert({ course_id: c.id, title: f.title.trim(), emoji: '📍', position: cd.scenarios.length }));
      await loadCourseData();
      toast('Situation added. Automatic writing is not switched on yet, so add phrases yourself.');
      renderLearn();
    }
  };
  forms.life = async f => {
    const upd = await q(sb.from('kl_courses').update({ context: f.context.trim(), level: f.level }).eq('id', c.id).select().single());
    Object.assign(c, upd);
    toast('Saved. New phrases will follow it.');
  };
}

function scenarioRow(id, emoji, title, cards, cd) {
  const known = cards.filter(x => isKnown(cd.states.get(x.id))).length;
  const unlocked = cards.length >= 3 && known === cards.length;
  const pct = cards.length ? Math.round((known / cards.length) * 100) : 0;
  return `<li><a href="#/s/${id}" class="scen ${unlocked ? 'unlocked' : ''}">
    <span class="emoji" aria-hidden="true">${esc(emoji)}</span>
    <span class="grow"><b>${esc(title)}</b>
      <small>${unlocked ? 'Unlocked: you can handle this' : `${known} of ${cards.length} known`}</small>
      <span class="bar thin"><i style="width:${pct}%"></i></span></span></a></li>`;
}

async function renderScenario(id) {
  loading();
  const cd = await ensureCourseData();
  const s = cd.scenarios.find(x => x.id === id);
  const cards = cd.cards.filter(x => x.status === 'active' && (id === 'none' ? !x.scenario_id : x.scenario_id === id));
  view(`
    <header class="top"><a class="icon" href="#/learn" aria-label="Back">←</a></header>
    ${s ? `<form data-form="rename" class="title-edit">
        <input name="emoji" value="${esc(s.emoji)}" aria-label="Icon" maxlength="4" class="emoji-in">
        <input name="title" value="${esc(s.title)}" aria-label="Situation name" class="h1-in">
        <button class="btn small" type="submit">Save</button></form>`
      : '<h1>From your people and unsorted</h1>'}
    <div class="row">
      ${s ? '<button class="btn primary" data-act="more">Write 8 more phrases</button>' : ''}
      <a class="btn" href="#/add/${id}">Add your own</a>
    </div>
    <ul class="phrases">
      ${cards.map(x => phraseRow(x, cd)).join('') || '<li class="empty">No phrases yet.</li>'}
    </ul>
    ${s ? `<button class="link danger" data-act="delscen">Delete this situation</button>` : ''}
  `, 'learn');
  forms.rename = async f => {
    await q(sb.from('kl_scenarios').update({ title: f.title.trim() || s.title, emoji: f.emoji.trim() }).eq('id', id));
    await loadCourseData();
    toast('Saved.');
  };
  actions.edit = d => editSheet(d.id);
  actions.more = async (d, el) => {
    el.disabled = true;
    el.textContent = 'Writing…';
    try {
      const r = await ai('more', { course_id: cd.courseId, scenario_id: id });
      await loadCourseData();
      toast(`${plural(r.phrases, 'new phrase')} added.`);
      renderScenario(id);
    } catch (e) { el.disabled = false; el.textContent = 'Write 8 more phrases'; throw e; }
  };
  actions.delscen = async () => {
    if (!confirm(`Delete "${s.title}"? Its phrases stay in your course, unsorted.`)) return;
    await q(sb.from('kl_scenarios').delete().eq('id', id));
    await loadCourseData();
    go('#/learn');
  };
}

function phraseRow(x, cd) {
  const recs = cd.recs.get(x.id) || [];
  const st = cd.states.get(x.id);
  const by = x.source === 'kin' && x.created_by !== me() ? personById(x.created_by) : null;
  return `<li><button class="phrase-row" data-act="edit" data-id="${x.id}">
    <span class="grow"><b>${esc(x.front)}</b><small>${esc(x.back)}</small>
    ${by ? `<small class="from" style="--c:${esc(by.color)}">from ${esc(firstName(by))}</small>` : ''}</span>
    <span class="dots">${recs.map(r => `<i style="--c:${esc(personById(r.recorder).color)}" title="${esc(firstName(personById(r.recorder)))}'s voice"></i>`).join('')}</span>
    <span class="state ${isKnown(st) ? 'known' : st ? 'learning' : ''}" title="${isKnown(st) ? 'Known' : st ? 'Learning' : 'New'}"></span>
  </button></li>`;
}

function scenarioOptions(cd, selected) {
  return `<option value="">Unsorted</option>` + cd.scenarios.map(s =>
    `<option value="${s.id}" ${s.id === selected ? 'selected' : ''}>${esc(s.emoji)} ${esc(s.title)}</option>`).join('');
}

function editSheet(id) {
  const cd = S.cd;
  const x = cd.cards.find(c => c.id === id);
  const dlg = $('#sheet');
  dlg.innerHTML = `<form data-form="editcard" class="stack" method="dialog">
    <h2>Edit phrase</h2>
    <label>Phrase<textarea name="front" rows="2" required>${esc(x.front)}</textarea></label>
    <label>Meaning<textarea name="back" rows="2">${esc(x.back)}</textarea></label>
    <label>Note<input name="note" value="${esc(x.note)}" placeholder="When to use it, a memory hook…"></label>
    <label>Situation<select name="scenario_id">${scenarioOptions(cd, x.scenario_id)}</select></label>
    <div class="row"><button class="btn primary" type="submit">Save</button>
      <button class="btn ghost" type="button" data-act="close">Cancel</button>
      <button class="link danger" type="button" data-act="delcard">Delete</button></div>
  </form>`;
  dlg.showModal();
  forms.editcard = async f => {
    await q(sb.from('kl_cards').update({ front: f.front.trim(), back: f.back.trim(), note: f.note.trim(), scenario_id: f.scenario_id || null }).eq('id', id));
    dlg.close();
    await loadCourseData();
    route();
  };
  actions.close = () => dlg.close();
  actions.delcard = async () => {
    if (!confirm('Delete this phrase and its recordings?')) return;
    await q(sb.from('kl_cards').delete().eq('id', id));
    dlg.close();
    await loadCourseData();
    route();
  };
}

async function renderAdd(scenarioId) {
  const cd = await ensureCourseData();
  const c = course();
  view(`
    <header class="top"><a class="icon" href="${scenarioId ? `#/s/${scenarioId}` : '#/learn'}" aria-label="Back">←</a></header>
    <h1>Add a phrase</h1>
    <form data-form="add" class="stack card">
      <label>In ${esc(c.target_name)}<textarea name="front" rows="2" required lang="${esc(c.target_lang)}" placeholder="What you want to be able to say"></textarea></label>
      <label>Meaning<textarea name="back" rows="2" placeholder="In ${esc(langByCode(c.base_lang).name)}"></textarea></label>
      <label><span>Note <span class="quiet">(optional)</span></span><input name="note" placeholder="Who says it, when, a memory hook"></label>
      <label>Situation<select name="scenario_id">${scenarioOptions(cd, scenarioId === 'none' ? '' : scenarioId)}</select></label>
      <div class="row"><button class="btn primary" type="submit" name="then" value="more">Save and add another</button>
      <button class="btn" type="submit" name="then" value="done">Save</button></div>
      <p class="quiet small">Don't know how to say it yet? Write the meaning only and ask someone from your people to fill it in, or put it in today's log.</p>
    </form>
  `, 'learn');
  forms.add = async (f, form) => {
    const then = f.then || 'done';
    await q(sb.from('kl_cards').insert({
      course_id: c.id, scenario_id: f.scenario_id || null, front: f.front.trim(), back: f.back.trim(), note: f.note.trim(), created_by: me(),
    }));
    await loadCourseData();
    toast('Phrase added.');
    if (then === 'more') { form.reset(); $('select[name=scenario_id]', form).value = f.scenario_id; $('textarea', form).focus(); }
    else go(f.scenario_id ? `#/s/${f.scenario_id}` : '#/learn');
  };
}

/* ---------- the shift log: capture now, sort later ---------- */
async function renderLog() {
  loading();
  const cd = await ensureCourseData();
  const inbox = cd.cards.filter(x => x.status === 'inbox');
  view(`
    <header class="top"><a class="icon" href="#/learn" aria-label="Back">←</a></header>
    <h1>Log today</h1>
    <p class="lede">After a shift or a dinner, write down what you heard and didn't catch. One phrase per line, spelling doesn't matter: Kinlingo corrects it, translates it and puts it in the right situation.</p>
    <form data-form="log" class="stack card">
      <textarea name="lines" rows="4" placeholder="Hätten Sie noch gern…&#10;Chönd Sie mir…" required></textarea>
      <button class="btn primary" type="submit">Save to my inbox</button>
    </form>
    <h2>Inbox ${inbox.length ? `<span class="count">${inbox.length}</span>` : ''}</h2>
    ${inbox.length ? `<button class="btn primary" data-act="fill">Correct, translate and sort for me</button>
      <p class="quiet small">Or fill them in yourself below.</p>` : '<p class="quiet">Empty. Nice.</p>'}
    <ul class="inbox">
      ${inbox.map(x => `<li><form data-form="sort" class="stack card" data-id="${x.id}">
        <input type="hidden" name="id" value="${x.id}">
        <input name="front" value="${esc(x.front)}" aria-label="Phrase" class="strong">
        <input name="back" value="${esc(x.back)}" placeholder="Meaning" aria-label="Meaning">
        <select name="scenario_id" aria-label="Situation">${scenarioOptions(cd, x.scenario_id)}</select>
        <div class="row"><button class="btn primary small" type="submit">Move to deck</button>
        <button class="link danger" type="button" data-act="drop" data-id="${x.id}">Delete</button></div>
      </form></li>`).join('')}
    </ul>
  `, 'learn');
  forms.log = async f => {
    const rows = f.lines.split('\n').map(s => s.trim()).filter(Boolean)
      .map(front => ({ course_id: cd.courseId, front, status: 'inbox', source: 'log', created_by: me() }));
    await q(sb.from('kl_cards').insert(rows));
    await loadCourseData();
    renderLog();
    await fillLog();
  };
  actions.fill = () => fillLog();
  async function fillLog() {
    const btn = $('[data-act=fill]');
    if (btn) { btn.disabled = true; btn.textContent = 'Correcting and translating…'; }
    try {
      const r = await ai('fill', { course_id: cd.courseId });
      await loadCourseData();
      toast(`${plural(r.filled, 'phrase')} corrected, translated and added to your situations.`);
      renderLog();
    } catch (e) {
      if (btn) { btn.disabled = false; btn.textContent = 'Correct, translate and sort for me'; }
      toast(e.code === 'no_key' ? 'Saved. Automatic translation is not switched on yet: fill them in below.' : e.message, e.code === 'no_key' ? '' : 'bad');
    }
  }
  forms.sort = async f => {
    await q(sb.from('kl_cards').update({ front: f.front.trim(), back: f.back.trim(), scenario_id: f.scenario_id || null, status: 'active' }).eq('id', f.id));
    await loadCourseData();
    toast('Moved to your deck.');
    renderLog();
  };
  actions.drop = async d => {
    await q(sb.from('kl_cards').delete().eq('id', d.id));
    await loadCourseData();
    renderLog();
  };
}

/* ---------- ask people to record ---------- */
async function renderAsk() {
  loading();
  const cd = await ensureCourseData();
  if (!S.kin.length) {
    view(`<header class="top"><a class="icon" href="#/learn" aria-label="Back">←</a></header>
      <h1>Ask for voices</h1>
      <div class="empty card"><p>First invite someone who speaks the language: your partner, a colleague, a friend.</p>
      <a class="btn primary" href="#/people">Invite someone</a></div>`, 'learn');
    return;
  }
  const open = await q(sb.from('kl_record_requests').select('*').eq('requester', me()).eq('status', 'open'));
  const active = cd.cards.filter(x => x.status === 'active' && x.front.trim());
  let who = S.kin[0].id;
  function paint() {
    const asked = new Set(open.filter(r => r.recorder === who).map(r => r.card_id));
    const candidates = active.filter(x => !(cd.recs.get(x.id) || []).some(r => r.recorder === who));
    view(`
      <header class="top"><a class="icon" href="#/learn" aria-label="Back">←</a></header>
      <h1>Ask for voices</h1>
      <p class="lede">Pick who should record. They'll see the list on their phone and can record each phrase in a few seconds.</p>
      <div class="chips">${S.kin.map(k => `<button class="chip person ${k.id === who ? 'on' : ''}" style="--c:${esc(k.color)}" data-act="who" data-id="${k.id}">${avatar(k, 'sm')}${esc(firstName(k))}</button>`).join('')}</div>
      <form data-form="ask" class="stack">
        <div class="row between"><span class="quiet small">${plural(candidates.length, 'phrase')} without ${esc(firstName(personById(who)))}'s voice</span>
          <button class="link" type="button" data-act="all">Select all</button></div>
        <ul class="checks">
          ${candidates.map(x => `<li><label><input type="checkbox" name="c_${x.id}" ${asked.has(x.id) ? 'checked disabled' : ''}>
            <span><b>${esc(x.front)}</b><small>${asked.has(x.id) ? 'Already asked' : esc(x.back)}</small></span></label></li>`).join('') || '<li class="empty">Every phrase already has their voice.</li>'}
        </ul>
        ${candidates.length ? '<button class="btn primary big" type="submit">Send requests</button>' : ''}
      </form>
    `, 'learn');
    actions.who = d => { who = d.id; paint(); };
    actions.all = () => $$('ul.checks input:not(:disabled)').forEach(i => (i.checked = true));
    forms.ask = async f => {
      const ids = Object.keys(f).filter(k => k.startsWith('c_')).map(k => k.slice(2)).filter(id => !asked.has(id));
      if (!ids.length) throw new Error('Select at least one phrase.');
      const rows = ids.map(card_id => ({ card_id, requester: me(), recorder: who, status: 'open' }));
      await q(sb.from('kl_record_requests').upsert(rows, { onConflict: 'card_id,recorder' }));
      open.push(...rows);
      toast(`Sent ${plural(ids.length, 'phrase')} to ${firstName(personById(who))}.`);
      paint();
    };
  }
  paint();
}

/* ---------- recording ---------- */
const rec = { key: null, mr: null, t0: 0, blob: null, ms: 0, url: null };

function recorderHtml(cardId) {
  if (rec.key === cardId && rec.mr) return `<button class="btn rec on" data-act="stop" data-id="${cardId}">■ Stop</button>`;
  if (rec.key === cardId && rec.blob) return `<audio controls src="${rec.url}"></audio>
    <div class="row"><button class="btn primary small" data-act="save" data-id="${cardId}">Save</button>
    <button class="btn small" data-act="redo" data-id="${cardId}">Record again</button></div>`;
  return `<button class="btn rec" data-act="rec" data-id="${cardId}">● Record</button>`;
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
    toast('Saved. They will hear your voice in their next session.');
    onSaved(d.id);
  };
}

async function renderRecordInbox() {
  loading();
  const reqs = await q(sb.from('kl_record_requests').select('id,card_id,requester,created_at,kl_cards(front,back,note,course_id)').eq('recorder', me()).eq('status', 'open').order('created_at'));
  const by = new Map();
  reqs.filter(r => r.kl_cards).forEach(r => { if (!by.has(r.requester)) by.set(r.requester, []); by.get(r.requester).push(r); });
  view(`
    <header class="top"><a class="icon" href="#/today" aria-label="Back">←</a></header>
    <h1>Record for your people</h1>
    <p class="lede">Read each phrase naturally, as you would say it at home. Two seconds is enough.</p>
    ${[...by.entries()].map(([pid, list]) => {
      const p = personById(pid);
      return `<section><h2 class="who">${avatar(p, 'sm')} For ${esc(firstName(p))}</h2>
        <ul class="rec-list">${list.map(r => `<li class="card" id="r-${r.card_id}">
          <p class="phrase-sm">${esc(r.kl_cards.front)}</p><p class="quiet small">${esc(r.kl_cards.back)}${r.kl_cards.note ? ` · ${esc(r.kl_cards.note)}` : ''}</p>
          <div data-rec="${r.card_id}">${recorderHtml(r.card_id)}</div></li>`).join('')}</ul></section>`;
    }).join('') || '<div class="empty card"><p>No requests right now. When someone asks for your voice, the phrases appear here.</p></div>'}
  `, 'people');
  bindRecorder(id => { $(`#r-${id}`)?.remove(); });
}

/* ---------- people ---------- */
async function renderPeople() {
  loading();
  const act = await activityFor(S.kin.map(k => k.id));
  const courses = S.kin.length ? await q(sb.from('kl_courses').select('id,owner,target_name,dialect').in('owner', S.kin.map(k => k.id))) : [];
  const link = `${SITE}#/join/${S.profile.invite_code}`;
  view(`
    <h1>Your people</h1>
    <ul class="people big">
      ${S.kin.map(k => {
        const a = act[k.id];
        const langs = courses.filter(c => c.owner === k.id).map(c => c.target_name).join(', ');
        return `<li><a href="#/p/${k.id}">${avatar(k)}<span class="grow"><b>${esc(k.display_name)}</b>
          <small>${esc(RELATIONS[k.relation])}${langs ? ` · learning ${esc(langs)}` : ''}</small>
          <small>${a.streak ? `${a.streak}-day streak · ` : ''}${a.known} known · ${lastSeen(a.last)}</small></span></a></li>`;
      }).join('') || '<li class="empty">Nobody yet. Share your code with your partner, a friend or a colleague.</li>'}
    </ul>

    <section class="card stack invite">
      <h2>Invite someone</h2>
      <p>Your code</p>
      <p class="code">${esc(S.profile.invite_code)}</p>
      <div class="row"><button class="btn primary" data-act="share">Share invite link</button>
      <button class="btn" data-act="copy">Copy link</button></div>
    </section>

    <form data-form="join" class="card stack">
      <h2>Got a code?</h2>
      <div class="inline">
        <input name="code" placeholder="ABC123" maxlength="6" required autocapitalize="characters" aria-label="Invite code" class="code-in">
        <select name="relation" aria-label="They are your">${Object.entries(RELATIONS).map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select>
      </div>
      <button class="btn" type="submit">Connect</button>
    </form>
  `, 'people');
  const text = `Learn with me on Kinlingo. My code is ${S.profile.invite_code}: ${link}`;
  actions.share = async () => {
    if (navigator.share) await navigator.share({ title: 'Kinlingo', text, url: link }).catch(() => {});
    else { await navigator.clipboard.writeText(text); toast('Invite copied.'); }
  };
  actions.copy = async () => { await navigator.clipboard.writeText(link); toast('Link copied.'); };
  forms.join = async f => joinWith(f.code, f.relation);
}

async function joinWith(code, relation) {
  const other = await q(sb.rpc('kl_join', { p_code: code.trim().toUpperCase(), p_relation: relation }));
  localStorage.removeItem('kl.join');
  await loadKin();
  toast(`You and ${firstName(other)} are connected.`);
  go(`#/p/${other.id}`);
}

function renderJoin(code) {
  code = code.toUpperCase();
  view(`<h1>Connect with someone</h1>
    <form data-form="join" class="card stack">
      <p>Code <b class="code inline-code">${esc(code)}</b></p>
      <label>They are your<select name="relation">${Object.entries(RELATIONS).map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></label>
      <button class="btn primary" type="submit">Connect</button>
    </form>`, 'people');
  forms.join = f => joinWith(code, f.relation);
}

async function renderPerson(id) {
  loading();
  const k = S.kin.find(x => x.id === id);
  if (!k) return go('#/people');
  const [act, theirCourses, open] = await Promise.all([
    activityFor([id]),
    q(sb.from('kl_courses').select('*').eq('owner', id).order('created_at')),
    q(sb.from('kl_record_requests').select('card_id').eq('recorder', me()).eq('requester', id).eq('status', 'open')),
  ]);
  const a = act[id];
  let tc = theirCourses[0];
  let cards = [];
  let recs = [];
  const load = async () => {
    if (!tc) return;
    cards = await fetchAll(() => sb.from('kl_cards').select('id,front,back,scenario_id,created_by,status').eq('course_id', tc.id).eq('status', 'active').order('created_at', { ascending: false }));
    recs = await fetchAll(() => sb.from('kl_recordings').select('card_id,recorder,kl_cards!inner(course_id)').eq('kl_cards.course_id', tc.id).eq('recorder', me()));
  };
  await load();
  const openSet = new Set(open.map(r => r.card_id));

  function paint() {
    const mineRec = new Set(recs.map(r => r.card_id));
    const list = [...cards].sort((x, y) => (openSet.has(y.id) - openSet.has(x.id)));
    view(`
      <header class="top"><a class="icon" href="#/people" aria-label="Back">←</a></header>
      <section class="person-head" style="--c:${esc(k.color)}">${avatar(k, 'lg')}
        <div><h1>${esc(k.display_name)}</h1><p class="quiet">${esc(RELATIONS[k.relation])} · ${lastSeen(a.last)}</p></div></section>
      <section class="stats">
        <div><b>${a.streak}</b><span>${a.streak === 1 ? 'day' : 'days'} in a row</span></div>
        <div><b>${a.today}</b><span>reviewed today</span></div>
        <div><b>${a.known}</b><span>phrases known</span></div>
      </section>
      <div class="row">
        <button class="btn primary" data-act="cheer">Cheer</button>
        <button class="btn" data-act="nudge">Nudge</button>
      </div>
      <form data-form="msg" class="inline"><input name="message" placeholder="Or send a short note" maxlength="140" aria-label="Note"><button class="btn" type="submit">Send</button></form>

      ${theirCourses.length ? `
        ${theirCourses.length > 1 ? `<div class="chips">${theirCourses.map(c => `<button class="chip ${c.id === tc.id ? 'on' : ''}" data-act="tc" data-id="${c.id}">${esc(c.target_name)}</button>`).join('')}</div>` : ''}
        <form data-form="teach" class="card stack">
          <h2>Teach ${esc(firstName(k))} a phrase</h2>
          <p class="quiet small">It goes straight into their ${esc(tc.target_name)} course, marked as from you.</p>
          <input name="front" required placeholder="In ${esc(tc.target_name)}" lang="${esc(tc.target_lang)}" aria-label="Phrase">
          <input name="back" placeholder="Meaning" aria-label="Meaning">
          <button class="btn" type="submit">Send phrase</button>
        </form>
        <h2>Lend your voice</h2>
        <p class="quiet small">${openSet.size ? `${esc(firstName(k))} asked for ${plural(openSet.size, 'phrase')}. They're at the top.` : `Record any of ${esc(firstName(k))}'s phrases.`}</p>
        <ul class="rec-list">${list.slice(0, 60).map(x => `<li class="card ${openSet.has(x.id) ? 'asked' : ''}">
          <p class="phrase-sm">${esc(x.front)}</p><p class="quiet small">${esc(x.back)}${mineRec.has(x.id) ? ' · <span class="ok">recorded by you</span>' : ''}</p>
          <div data-rec="${x.id}">${recorderHtml(x.id)}</div></li>`).join('')}</ul>`
      : `<div class="empty card"><p>${esc(firstName(k))} hasn't started a course yet.</p></div>`}
      <button class="link danger" data-act="unlink">Disconnect from ${esc(firstName(k))}</button>
    `, 'people');
    const send = async (kind, message = '') => {
      await q(sb.from('kl_nudges').insert({ from_user: me(), to_user: id, kind, message }));
      toast(kind === 'cheer' ? `Cheer sent to ${firstName(k)}.` : `${firstName(k)} will see your nudge on their Today screen.`);
    };
    actions.cheer = () => send('cheer');
    actions.nudge = () => send('nudge');
    forms.msg = async (f, form) => { if (!f.message.trim()) return; await send('cheer', f.message.trim()); form.reset(); };
    actions.tc = async d => { tc = theirCourses.find(c => c.id === d.id); await load(); paint(); };
    forms.teach = async (f, form) => {
      await q(sb.from('kl_cards').insert({ course_id: tc.id, front: f.front.trim(), back: f.back.trim(), source: 'kin', created_by: me() }));
      form.reset();
      await load();
      paint();
      toast(`Sent to ${firstName(k)}.`);
    };
    actions.unlink = async () => {
      if (!confirm(`Disconnect from ${k.display_name}? You'll stop seeing each other's progress and voices.`)) return;
      await q(sb.from('kl_kin').delete().eq('id', k.linkId));
      await loadKin();
      go('#/people');
    };
    bindRecorder(async cid => { openSet.delete(cid); await load(); paint(); });
  }
  paint();
}

/* ---------- me ---------- */
function renderMe() {
  view(`
    <h1>You</h1>
    <form data-form="me" class="card stack">
      <label>Name<input name="display_name" value="${esc(S.profile.display_name)}" required></label>
      <fieldset><legend>Your colour</legend><p class="quiet small">Your people see it on your voice and your progress.</p>
        <div class="swatches">${KIN_COLORS.map(c => `<label><input type="radio" name="color" value="${c}" ${c === S.profile.color ? 'checked' : ''}><span style="--c:${c}" aria-label="${c}"></span></label>`).join('')}</div></fieldset>
      <button class="btn primary" type="submit">Save</button>
    </form>
    <section class="card stack">
      <h2>Your languages</h2>
      <ul class="courses">${S.courses.map(c => `<li><button class="course-row ${c.id === S.courseId ? 'on' : ''}" data-act="pick" data-id="${c.id}">
        <b>${esc(c.target_name)}</b><small>${c.dialect ? `${esc(c.dialect)} · ` : ''}${c.daily_goal} new phrases a day</small></button></li>`).join('')}</ul>
      <a class="btn" href="#/start">Learn another language</a>
    </section>
    <p class="quiet small">Signed in as ${esc(S.user.email)}</p>
    <button class="btn ghost" data-act="out">Sign out</button>
  `, 'me');
  forms.me = async f => {
    S.profile = await q(sb.from('kl_profiles').update({ display_name: f.display_name.trim(), color: f.color }).eq('id', me()).select().single());
    toast('Saved.');
  };
  actions.pick = d => {
    S.courseId = d.id;
    localStorage.setItem('kl.course', d.id);
    S.cd = null;
    go('#/today');
  };
  actions.out = async () => { await sb.auth.signOut(); };
}

/* ---------- boot ---------- */
let booted = null;
async function boot(session) {
  S.user = session?.user || null;
  if (!S.user) { S.profile = null; S.courses = []; S.kin = []; S.cd = null; booted = null; return route(); }
  if (booted === S.user.id) return;
  booted = S.user.id;
  loading();
  try {
    await loadProfile();
    await Promise.all([loadCourses(), loadKin()]);
  } catch (e) { fail(e); }
  if (/access_token|error_description|type=/.test(location.hash)) history.replaceState(null, '', location.pathname + '#/today');
  const pending = localStorage.getItem('kl.join');
  if (pending) return go(`#/join/${pending}`);
  route();
}

sb.auth.onAuthStateChange((event, session) => {
  if (event === 'PASSWORD_RECOVERY') { S.user = session?.user; history.replaceState(null, '', location.pathname + '#/newpass'); booted = null; boot(session).then(() => go('#/newpass')); return; }
  if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'INITIAL_SESSION') setTimeout(() => boot(session), 0);
});
