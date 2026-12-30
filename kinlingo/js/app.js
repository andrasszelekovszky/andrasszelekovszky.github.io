import { NATIVE, PLATFORM, storeReady, storeLogin, storeLogout, storeOffers, storeBuy, storeRestore, storeManage } from './native.js?v=202612301036';
import { sb, q, ai, naturalVoice, textVoice, judgeSpeech, pushFn, deleteAccount, SITE, BUCKET } from './db.js?v=202612301036';
import { LANGS, BASE_LANGS, langByCode } from './langs.js?v=202612301036';
import { CONTEXTS, packFor, hasPacks } from './packs.js?v=202612301036';
import { schedule, isKnown, dayKey } from './srs.js?v=202612301036';
import { figure, dropFigures } from './figs.js?v=202612301036';
import { KIN_SCHEMES, applyKinScheme, setKinScheme, kinSchemeFor, cheer, sfx, confetti, kin, IC, sitIcon, prefs, countUp, leapStage, runLeap, climbTree, kinSound, perch, initEyes, cafeNoise, stopCafe, micMode, setKinWords, kinIdle } from './fx.js?v=202612301036';
import { leapMode } from './leap.js?v=202612301036';
import { rulePoints, sayable } from './rules.js?v=202612301036';
import { dressTree, treeHTML } from './jungle.js?v=202612301036';
import { WT, ORDER, shape, typeOf, GUIDE, topicOf, ROLE_Q, GEN, genderOf, colourOf, PERSON } from './shapes.js?v=202612301036';
import { buildEar, earPair, play, buildLesson, buildReview, buildBlitz, buildRush, buildKey, buildGrammar, gapQuestions, wordsHtml, hl } from './game.js?v=202612301036';

/* ---------- helpers ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const main = $('#main');
const tabs = $('#tabs');
const KIN_COLORS = ['#2fcf6b', '#1a7fe8', '#ff8a1f', '#8b5cf6', '#ff4fa0', '#12b886'];
const PATH_COLORS = ['var(--c-lagoon)', 'var(--c-mango)', 'var(--c-violet)', 'var(--c-teal)', 'var(--c-rose)', 'var(--c-ochre)'];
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
const goal = () => Number(S.stats?.goal || localStorage.getItem('kl.goal') || 50);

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
// Errors on people's phones are reported, so problems we cannot see can still be fixed.
const VERSION = new URL(import.meta.url).searchParams.get('v') || 'dev';
let reported = 0;
function report(message, stack) {
  try {
    if (!window.__klUser || reported++ > 5) return;
    sb.from('kl_client_errors').insert({ user_id: window.__klUser, message: String(message ?? '').slice(0, 500), stack: String(stack ?? '').slice(0, 2000), url: location.hash, version: VERSION, ua: navigator.userAgent.slice(0, 200) }).then(() => {});
  } catch { /* never let reporting break the app */ }
}
window.addEventListener('error', e => report(e.message, e.error?.stack));
window.addEventListener('unhandledrejection', e => report(e.reason?.message ?? e.reason, e.reason?.stack));
// A phone that kept an old copy of the app picks up the new one when it comes back.
async function checkUpdate() {
  if (VERSION === 'dev' || document.body.classList.contains('playing') || window.Capacitor?.isNativePlatform?.()) return;
  try {
    const html = await (await fetch(`index.html?check=${Date.now()}`, { cache: 'no-store' })).text();
    const v = /js\/app\.js\?v=(\d+)/.exec(html)?.[1];
    if (v && v !== VERSION && !JOBS.size) location.reload();
  } catch { /* offline */ }
}
// While the app is on screen the server knows it, so "ready" news comes here, not as a notification.
let beatT = null;
function heartbeat() {
  clearInterval(beatT);
  if (!window.__klUser) return;
  const beat = () => sb.from('kl_profiles').update({ active_at: document.hidden ? null : new Date().toISOString() }).eq('id', window.__klUser).then(() => {});
  beat();
  if (!document.hidden) beatT = setInterval(beat, 45000);
}

/* ---------- writing in the background: leave the page, hear when it is ready ---------- */
const JOBS = new Map();
function paintJobs() {
  let el = document.getElementById('jobs');
  if (!JOBS.size) { el?.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'jobs'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  const list = [...JOBS.values()];
  el.innerHTML = `<span class="jspin"></span><span>${list.length === 1 ? `Writing ${esc(list[0].label)}…` : `Writing ${list.length} things…`}</span>`;
}
// A banner at the top that opens something: ready writing, a game result.
function infoBanner(title, text, url, icon = IC.check, tone = 'ok') {
  document.getElementById('ready')?.remove();
  const el = document.createElement(url ? 'a' : 'div');
  el.id = 'ready';
  el.className = tone === 'ok' ? '' : tone;
  if (url) el.href = url;
  el.innerHTML = `${icon}<span><b>${esc(title)}</b><small>${esc(text)}</small></span>${url ? '<em>Open</em>' : ''}`;
  el.onclick = () => el.remove();
  document.body.appendChild(el);
  setTimeout(() => el.classList.add('show'), 10);
  setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 400); }, 9000);
}
function readyBanner(text, url, ok = true) {
  document.getElementById('ready')?.remove();
  const el = document.createElement(url ? 'a' : 'div');
  el.id = 'ready';
  el.className = ok ? '' : 'bad';
  if (url) el.href = url;
  el.innerHTML = `${ok ? IC.check : IC.x}<span><b>${ok ? 'Ready' : 'Not written'}</b><small>${esc(text)}</small></span>${url ? `<em>Open</em>` : ''}`;
  el.onclick = () => el.remove();
  document.body.appendChild(el);
  setTimeout(() => el.classList.add('show'), 10);
  setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 400); }, 9000);
}
// run(jobId) calls the writer; label says what is being written ("10 phrases for At the doctor");
// url(result) is where "Open" leads.
// Course data is never reloaded in the middle of a lesson: the lesson is writing progress and
// mistakes into it, and a reload would put back what was there before the lesson.
const whenIdle = async () => { while (document.body.classList.contains('playing')) await new Promise(r => setTimeout(r, 1500)); };
async function bgJob({ kind, label, run, url, after, course_id }) {
  let job = null;
  try { job = await q(sb.from('kl_jobs').insert({ user_id: me(), course_id: course_id || S.courseId, kind, label }).select().single()); } catch { /* the work still runs */ }
  const key = job?.id || `local-${Date.now()}`;
  JOBS.set(key, { label });
  paintJobs();
  toast("Keep going: I'll tell you when it's ready.");
  try {
    let r;
    try { r = await run(job?.id); }
    catch (e) {
      // the app went to the background or lost the network: the server may well be writing anyway
      if (!job || ['limit', 'month', 'plan'].includes(e?.code) || e?.status) throw e;
      r = { queued: true };
    }
    // the server writes on its own (the app may close meanwhile); kl_jobs says when it is done
    if (r?.queued && job) {
      r = await waitJob(job.id);
      if (r === WAITING) { JOBS.set(job.id, { label, remote: true }); JOBS.delete(key); paintJobs(); return; }
    }
    await whenIdle(); await loadCourseData().catch(() => {});
    const dest = typeof url === 'function' ? url(r) : url;
    await after?.(r);
    sfx('open');
    if (job) sb.from('kl_jobs').update({ seen_at: new Date().toISOString() }).eq('id', job.id).then(() => {});
    readyBanner(label, dest);
    if (onHome() && !document.body.classList.contains('playing')) renderHome(true);
  } catch (e) {
    if (['limit', 'month', 'plan'].includes(e?.code)) upgradeSheet(e);
    else readyBanner(`${label}: ${e?.message || 'try again'}`, null, false);
    if (job) sb.from('kl_jobs').update({ seen_at: new Date().toISOString() }).eq('id', job.id).then(() => {});
  } finally {
    JOBS.delete(key);
    paintJobs();
  }
}
const WAITING = Symbol('waiting');
async function waitJob(id, maxMs = 6 * 60e3) {
  const t0 = Date.now();
  for (;;) {
    await new Promise(r => setTimeout(r, Date.now() - t0 < 20e3 ? 1500 : 3000));
    const j = await q(sb.from('kl_jobs').select('status,result').eq('id', id).maybeSingle()).catch(() => null);
    if (j?.status === 'done') return j.result || {};
    if (j?.status === 'failed') throw Object.assign(new Error(j.result?.error || 'Something went wrong'), { code: j.result?.code });
    if (Date.now() - t0 > maxMs) return WAITING;
  }
}
// After the app was closed: what finished meanwhile is announced once; what is still running shows in the tray.
async function resumeJobs() {
  if (!window.__klUser) return;
  const { data } = await sb.from('kl_jobs').select('*').eq('user_id', me()).is('seen_at', null).gte('created_at', new Date(Date.now() - 2 * 864e5).toISOString()).order('created_at');
  for (const j of data || []) {
    if (j.status === 'running' && j.kind === 'localize') {
      // this one runs inside the app: if the app was closed, it stopped. Done already? Close it.
      // Otherwise start it again from here.
      if (dialectBusy.has(`loc-${j.course_id}`)) continue;
      const c = S.courses.find(x => x.id === j.course_id);
      sb.from('kl_jobs').update({ status: c && c.localized_for === fitKey(c) ? 'done' : 'error', done_at: new Date().toISOString(), seen_at: new Date().toISOString() }).eq('id', j.id).then(() => {});
      if (c && c.dialect && c.dialect_sheet?.words?.length && c.localized_for !== fitKey(c)) localizeCourse(c);
      continue;
    }
    if (j.status === 'running') {
      if (Date.now() - Date.parse(j.created_at) > 10 * 60e3) { sb.from('kl_jobs').update({ seen_at: new Date().toISOString() }).eq('id', j.id).then(() => {}); continue; }
      if (!JOBS.has(j.id)) { JOBS.set(j.id, { label: j.label, remote: true }); paintJobs(); }
      continue;
    }
    sb.from('kl_jobs').update({ seen_at: new Date().toISOString() }).eq('id', j.id).then(() => {});
    if (j.status === 'done') { await whenIdle(); await loadCourseData().catch(() => {}); readyBanner(j.label, j.url || '#/today'); }
    else readyBanner(`${j.label}: something went wrong. Try again.`, null, false);
  }
  if (sb.channel && !resumeJobs.ch) {
    resumeJobs.ch = sb.channel(`kl-jobs-${me()}`).on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'kl_jobs', filter: `user_id=eq.${me()}` }, ({ new: j }) => {
      const mine = JOBS.get(j.id);
      if (!mine?.remote || j.status === 'running') return;
      JOBS.delete(j.id); paintJobs();
      sb.from('kl_jobs').update({ seen_at: new Date().toISOString() }).eq('id', j.id).then(() => {});
      whenIdle().then(loadCourseData).then(() => { if (onHome()) renderHome(true); }).catch(() => {});
      j.status === 'done' ? readyBanner(j.label, j.url || '#/today') : readyBanner(`${j.label}: something went wrong. Try again.`, null, false);
    }).subscribe();
  }
}
const fail = e => { if (['limit', 'month', 'plan'].includes(e?.code)) return upgradeSheet(e); console.error(e); report(e?.message || e, e?.stack); toast(e?.message || String(e), 'bad'); };

/* ---------- plans: attractive, fair, profitable ---------- */
const CUR = 'CHF';
const PLANS = [
  { id: 'free', name: 'Free', m: 0, y: 0, line: 'Keep everything you learned', perks: ['Your phrases and progress, for good', 'One new situation a week, 3 natural voices a day', 'Voices recorded by your people', 'Unlimited practice, review and ear training'] },
  { id: 'plus', name: 'Plus', m: 7.9, y: 59, line: 'Everything, for one person', perks: ['New phrases written for your life, every day', 'Natural native voices', 'Grammar lessons made from your phrases', 'Ear training with real-life noise, every language'] },
  { id: 'duo', name: 'Duo', m: 11.9, y: 89, line: 'Plus for two people', tag: 'Made for couples', perks: ['Plus for both of you', 'Record phrases for each other', 'A shared streak and a weekly duel', 'Learn each other\'s language'] },
];
const PLAN_NAME = { free: 'Free', trial: 'Plus · free week', plus: 'Plus', duo: 'Duo', founder: 'Founder', owner: 'Owner', unlimited: 'Unlimited' };
const money = n => (n % 1 ? n.toFixed(2) : String(n));
async function loadPlan() { try { S.plan = await ai('plan'); } catch { /* offline */ } return S.plan; }
function upgradeSheet(e) {
  const p = S.plan?.plan;
  const { close } = sheet(`<div class="stack upsheet">
    <div class="greet small">${kin('think')}<div class="bub">${esc(e.message)}</div></div>
    ${p === 'plus' || p === 'duo' || p === 'founder' ? '<p class="mut">Your plan keeps Kinlingo fair for everyone. Your phrases, voices and lessons are all still here: repeat, listen and practise as much as you like.</p>'
      : `<p>With <b>Plus</b> Kinlingo writes 10 new phrase sets a day in any language, with natural native voices.</p>`}
    ${p === 'plus' || p === 'duo' || p === 'founder' ? '' : '<a class="btn big cta" href="#/plans" data-close>See the plans</a>'}
    <button class="btn alt" data-close>Practise what I have</button></div>`);
  return close;
}
const daysLeft = until => Math.max(0, Math.ceil((Date.parse(until) - Date.now()) / 864e5));
function planCard() {
  const P = S.plan;
  if (!P) return '';
  const L = P.limits, U = P.used;
  if (L.writes_day >= 10000) return `<a class="plan stack plancard" href="#/plans"><h3>${esc(PLAN_NAME[P.plan] || P.plan)}</h3><p class="mut small">No limits: write and voice as much as you like.</p></a>`;
  const bar = (n, max, label) => max ? `<div class="ubar"><span>${label}</span><b>${Math.max(0, max - n)} of ${max} left</b><i><em style="width:${Math.min(100, (n / max) * 100)}%"></em></i></div>` : '';
  return `<a class="plan stack plancard" href="#/plans"><h3>${esc(PLAN_NAME[P.plan] || P.plan)}${P.plan === 'trial' && P.until ? ` <small>${plural(daysLeft(P.until), 'day')} left</small>` : ''}</h3>
    ${bar(U.today.calls, L.writes_day, 'Phrase writes today')}${bar(U.today.tts, L.tts_day, 'New natural voices today')}
    ${P.plan === 'free' ? '<span class="link">Get Plus or Duo</span>' : P.plan === 'owner' || P.plan === 'unlimited' ? '' : '<span class="link">See the plans</span>'}</a>`;
}
const STORE_NAME = PLATFORM === 'ios' ? 'App Store' : 'Google Play';
const LEGAL = { privacy: SITE + 'privacy.html', terms: SITE + 'terms.html' };
async function renderPlans() {
  if (NATIVE) return renderStorePlans();
  let cycle = 'year';
  const [wl] = await Promise.all([q(sb.from('kl_waitlist').select('*').eq('user_id', me()).maybeSingle()).catch(() => null), S.plan ? null : loadPlan()]);
  const cur = S.plan?.plan;
  const paint = () => {
    view(`<div class="plans-top"><div class="wrap">${kin('happy')}<h1>Learn the language of your life</h1><p>Your phrases, your voices, your people. Cancel any time.</p></div></div>
    <div class="wrap pad">
      <div class="founder"><b>Founder offer · until 31 January</b><span>Duo for ${CUR} 59 a year, price locked for life. For the first 500 couples.</span>
        <button class="btn" data-act="reserve" data-plan="founder" data-cycle="year">${wl?.plan === 'founder' ? '✓ Reserved' : 'Reserve the founder price'}</button></div>
      <div class="seg" role="tablist">${[['year', 'Yearly · save 38%'], ['month', 'Monthly']].map(([v, l]) => `<button role="tab" aria-selected="${cycle === v}" data-act="cycle" data-v="${v}">${l}</button>`).join('')}</div>
      <div class="pcards">${PLANS.map(p => {
        const price = cycle === 'year' ? p.y : p.m;
        const per = cycle === 'year' && p.y ? `${CUR} ${money(p.y / 12)} / month` : '';
        const mine = cur === p.id || (cur === 'trial' && p.id === 'plus');
        return `<div class="pcard p-${p.id} ${p.tag ? 'hot' : ''}">${p.tag ? `<span class="ptag">${esc(p.tag)}</span>` : ''}
          <h2>${p.name}</h2><p class="mut">${esc(p.line)}</p>
          <p class="price">${price ? `<b>${CUR} ${money(price)}</b><small>/ ${cycle === 'year' ? 'year' : 'month'}</small>` : `<b>${CUR} 0</b><small>/ for good</small>`}</p>${per ? `<p class="per">${per}${p.id === 'duo' ? ` · ${CUR} ${money(p.y / 24)} per person` : ''}</p>` : ''}
          <ul>${p.perks.map(x => `<li>${IC.check}${esc(x)}</li>`).join('')}</ul>
          ${p.id === 'free' ? (cur === 'free' ? '<span class="pnow">Your plan</span>' : '') : mine ? `<span class="pnow">${cur === 'trial' ? `Your free week · ${plural(daysLeft(S.plan.until), 'day')} left` : 'Your plan'}</span>`
            : `<button class="btn ${p.tag ? 'cta' : 'alt'}" data-act="reserve" data-plan="${p.id}" data-cycle="${cycle}">${wl?.plan === p.id ? '✓ Reserved' : `Choose ${p.name}`}</button>`}
        </div>`;
      }).join('')}</div>
      <div class="pfaq">
        <p><b>Every new account starts with a free week of Plus.</b> No card needed.</p>
        <p><b>Fair use keeps it cheap.</b> Plus writes up to 10 phrase sets a day (150 a month) and 60 new natural voices a day. Repeating, listening and practising are always unlimited, on every plan.</p>
        <p><b>Invite a friend:</b> when they join, you both get a week of Plus (up to 10 a year).</p>
        <p class="mut">Payments open in January. Reserving keeps your price; nothing is charged now.</p>
      </div>
    </div>`, 'me');
    actions.cycle = d => { cycle = d.v; paint(); };
    actions.reserve = async d => {
      const row = { user_id: me(), plan: d.plan, cycle: d.cycle };
      await q(sb.from('kl_waitlist').upsert(row, { onConflict: 'user_id' }));
      Object.assign(wl || {}, row);
      sfx('coin');
      toast(d.plan === 'founder' ? 'Founder price reserved. Nothing to pay now.' : `${d.plan === 'duo' ? 'Duo' : 'Plus'} reserved. We'll write when payments open.`);
      if (!wl) { renderPlans(); return; }
      paint();
    };
  };
  paint();
}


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
  applyKinScheme(course()?.target_lang);
  dropFigures();
  stopCafe();
  actions = {};
  forms = {};
  document.body.classList.remove('playing');
  main.innerHTML = html;
  main.classList.remove('enter'); void main.offsetWidth; main.classList.add('enter');
  main.focus({ preventScroll: true });
  window.scrollTo(0, 0);
  tabs.hidden = !S.user || !tab;
  $$('a', tabs).forEach(a => a.classList.toggle('on', a.dataset.tab === tab));
}
const loading = () => { main.innerHTML = `<div class="wrap skel" aria-label="Loading"><i class="s1"></i><i class="s2"></i><i class="s3"></i><i class="s4"></i><i class="s4"></i></div>`; };

// In the iPhone and Android apps, plans are bought from the store (Apple and Google handle payment and tax).
async function renderStorePlans() {
  let cycle = 'year', offers = null, busy = false;
  if (!S.plan) await loadPlan();
  try { offers = await storeOffers(); } catch (e) { console.warn('offers', e); }
  const paint = () => {
    const cur = S.plan?.plan;
    view(`<div class="plans-top"><div class="wrap">${kin('happy')}<h1>Learn the language of your life</h1><p>Your phrases, your voices, your people. Cancel any time.</p></div></div>
    <div class="wrap pad">
      <div class="seg" role="tablist">${[['year', 'Yearly'], ['month', 'Monthly']].map(([v, l]) => `<button role="tab" aria-selected="${cycle === v}" data-act="cycle" data-v="${v}">${l}</button>`).join('')}</div>
      <div class="pcards">${PLANS.map(p => {
        const pkg = offers?.[p.id]?.[cycle], pr = pkg?.product;
        const mine = cur === p.id || (cur === 'trial' && p.id === 'plus');
        const price = p.id === 'free' ? `<b>0</b><small>/ for good</small>` : pr ? `<b>${esc(pr.priceString)}</b><small>/ ${cycle === 'year' ? 'year' : 'month'}</small>` : '<small>Price shown by the store</small>';
        const per = cycle === 'year' && pr?.pricePerMonthString ? `<p class="per">${esc(pr.pricePerMonthString)} / month</p>` : '';
        const btn = p.id === 'free' ? (cur === 'free' ? '<span class="pnow">Your plan</span>' : '')
          : mine && cur !== 'trial' ? '<span class="pnow">Your plan</span>'
          : pkg ? `<button class="btn ${p.tag ? 'cta' : 'alt'}" data-act="buy" data-plan="${p.id}" ${busy ? 'disabled' : ''}>${cur === 'trial' && p.id === 'plus' ? `Keep Plus after your free week` : `Choose ${p.name}`}</button>`
          : '<button class="btn alt" disabled>Not available yet</button>';
        return `<div class="pcard p-${p.id} ${p.tag ? 'hot' : ''}">${p.tag ? `<span class="ptag">${esc(p.tag)}</span>` : ''}
          <h2>${p.name}</h2><p class="mut">${esc(p.line)}</p><p class="price">${price}</p>${per}
          <ul>${p.perks.map(x => `<li>${IC.check}${esc(x)}</li>`).join('')}</ul>${btn}</div>`;
      }).join('')}</div>
      <div class="chips"><button class="pick" data-act="restore">Restore purchases</button>${['plus', 'duo'].includes(cur) ? '<button class="pick" data-act="manage">Manage or cancel</button>' : ''}</div>
      <div class="pfaq">
        <p><b>Every new account starts with a free week of Plus.</b> Nothing to pay.</p>
        <p class="mut small">Payment is charged to your ${PLATFORM === 'ios' ? 'Apple Account' : 'Google account'} when you confirm. The subscription renews automatically at the same price unless you cancel at least 24 hours before the end of the period. Manage or cancel it any time in your ${STORE_NAME} settings.</p>
        <p class="small"><a href="${LEGAL.terms}">Terms of use</a> · <a href="${LEGAL.privacy}">Privacy policy</a></p>
      </div>
    </div>`, 'me');
    bind();
  };
  const waitForPlan = async want => {
    for (let i = 0; i < 8; i++) { await loadPlan(); if (S.plan?.plan === want || S.plan?.plan === 'duo') return true; await new Promise(r => setTimeout(r, 1500)); }
    return false;
  };
  const bind = () => {
  actions.cycle = d => { cycle = d.v; paint(); };
  actions.buy = async d => {
    const pkg = offers?.[d.plan]?.[cycle];
    if (!pkg || busy) return;
    busy = true; paint();
    try {
      if (await storeBuy(pkg)) {
        const ok = await waitForPlan(d.plan);
        sfx('lvl');
        toast(ok ? `Welcome to ${d.plan === 'duo' ? 'Duo' : 'Plus'}.` : 'Thank you. Your plan will show in a minute.');
      }
    } catch (e) { toast(e?.message || 'The purchase did not go through.', 'bad'); }
    busy = false; paint();
  };
  actions.restore = async () => {
    try {
      const ent = await storeRestore();
      if (!ent.length) return toast(`No ${STORE_NAME} subscription found for this account.`);
      await waitForPlan(ent.includes('duo') ? 'duo' : 'plus');
      toast('Your plan is back.'); paint();
    } catch (e) { toast(e?.message || 'Restore did not work. Try again.', 'bad'); }
  };
  actions.manage = () => storeManage();
  };
  paint();
}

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
  const [scenarios, cards, recs, keys] = await Promise.all([
    q(sb.from('kl_scenarios').select('*').eq('course_id', courseId).order('position').order('created_at')),
    fetchAll(() => sb.from('kl_cards').select('*').eq('course_id', courseId).order('created_at')),
    fetchAll(() => sb.from('kl_recordings').select('id,card_id,recorder,path,created_at,kl_cards!inner(course_id)').eq('kl_cards.course_id', courseId)),
    q(sb.from('kl_keys').select('*').eq('course_id', courseId).order('position')).catch(() => []),
  ]);
  const keyStates = new Map();
  if (keys.length) (await q(sb.from('kl_key_state').select('*').eq('user_id', me()).in('key_id', keys.map(k => k.id))).catch(() => [])).forEach(k => keyStates.set(k.key_id, k));
  const ids = new Set(cards.map(c => c.id));
  const states = new Map();
  (await fetchAll(() => sb.from('kl_card_state').select('*').eq('user_id', me()))).forEach(s => ids.has(s.card_id) && states.set(s.card_id, s));
  const recMap = new Map();
  recs.forEach(r => { if (!recMap.has(r.card_id)) recMap.set(r.card_id, []); recMap.get(r.card_id).push(r); });
  const gTitle = new Map(keys.map(k => [k.id, k.title]));
  cards.forEach(c => { c.gtitle = c.grammar_key ? gTitle.get(c.grammar_key) || '' : ''; });
  S.cd = { courseId, scenarios, cards, states, recs: recMap, keys, keyStates };
  saveSnapshot();
  return S.cd;
}
// The course on the phone, so screens open at once; the server copy replaces it when it arrives.
function saveSnapshot() {
  const cd = S.cd;
  if (!cd) return;
  try {
    localStorage.setItem(`kl.cd.${cd.courseId}`, JSON.stringify({ at: Date.now(), user: me(), courseId: cd.courseId, scenarios: cd.scenarios, cards: cd.cards, keys: cd.keys,
      states: [...cd.states], recs: [...cd.recs], keyStates: [...cd.keyStates] }));
  } catch { /* storage full: skip */ }
}
function loadSnapshot(courseId) {
  try {
    const x = JSON.parse(localStorage.getItem(`kl.cd.${courseId}`) || 'null');
    if (!x || x.user !== me()) return null;
    return { courseId, scenarios: x.scenarios, cards: x.cards, keys: x.keys || [], states: new Map(x.states), recs: new Map(x.recs), keyStates: new Map(x.keyStates || []) };
  } catch { return null; }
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
const todayXp = () => (S.days || {})[ymd()] || 0;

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
      blitz_best: st.blitz_best, best_combo: st.best_combo, rounds: st.rounds, perfect: st.perfect, badges: st.badges, goal: st.goal, spent: st.spent, updated_at: new Date().toISOString(),
    }).eq('user_id', me())),
    q(sb.from('kl_days').upsert({ user_id: me(), day: ymd(), xp: todayXp() })),
  ]);
}

const learnedCount = () => (S.cd ? [...S.cd.states.values()].filter(s => s.reps > 0 || s.last_reviewed_at).length : 0);
const knownCount = () => (S.cd ? [...S.cd.states.values()].filter(isKnown).length : 0);
const BADGES = [
  { id: 'keys3', n: 'Key holder', d: 'Practise 3 keys', i: 'key', t: () => (S.cd?.keyStates?.size || 0) >= 3 },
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
  { id: 'unlock', n: 'Situation mastered', d: 'Know every phrase of a situation', i: 'sparkle', t: () => S.cd && situations(S.cd).some(s => { const c = S.cd.cards.filter(x => x.scenario_id === s.id && x.status === 'active'); return c.length >= 3 && c.every(x => isKnown(S.cd.states.get(x.id))); }) },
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
      if (['no_key', 'plan', 'limit', 'month', 'provider'].includes(e.code) || voiceFails >= 2) voicesOff = true;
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
  for (const c of cards) { if (isKeyCard(c)) continue; if (voicesOff && !voiceFor(c) && !c.tts_path) continue; await voiceUrl(c).catch(() => {}); }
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
function phoneSay(card, rate = 1) {
  const tag = langByCode(course()?.target_lang).tts;
  if (!tag || !('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(card.front);
  const v = bestPhoneVoice(tag);
  if (v) u.voice = v;
  u.lang = v ? v.lang : tag;
  u.rate = 0.92 * rate;
  speechSynthesis.speak(u);
}
// Play right away, inside the tap: the ready voice if there is one, else the phone's voice
// while the natural voice is fetched for next time.
const isKeyCard = card => String(card?.id || '').startsWith('k:');
// o: { rate, noise } for ear training (slower, faster, or with real-life noise around).
// Grammar and key examples get a natural voice too, from their text (cached on the server and here).
const textUrls = new Map(), textPending = new Map();
const textKey = card => `${S.courseId}|${String(card.front || '').replace(/\s+/g, ' ').trim()}`;
function keyVoiceUrl(card) {
  const k = textKey(card);
  if (textUrls.has(k)) return Promise.resolve(textUrls.get(k));
  if (voicesOff || !S.courseId || !String(card.front || '').trim()) return Promise.resolve(null);
  if (!textPending.has(k)) {
    textPending.set(k, textVoice(S.courseId, String(card.front).trim()).then(d => { textUrls.set(k, d.url); setTimeout(() => textUrls.delete(k), 50 * 60e3); return d.url; })
      .catch(e => { if (['no_key', 'plan', 'limit', 'month', 'provider'].includes(e.code)) voicesOff = true; return null; })
      .finally(() => textPending.delete(k)));
  }
  return textPending.get(k);
}
function speak(card, o) {
  try { speechSynthesis.cancel(); } catch { /* none */ }
  try { player.pause(); } catch { /* none */ }
  const rate = o?.rate || 1;
  // the noisy room keeps running across the noise stage; any other sound ends it
  if (o?.noise) cafeNoise(); else stopCafe();
  const turn = ++speakTurn;
  const playUrl = url => {
    player.src = url;
    player.defaultPlaybackRate = rate; player.playbackRate = rate;
    try { player.preservesPitch = true; } catch { /* old browsers */ }
    player.play().catch(() => phoneSay(card, rate));
  };
  const url = isKeyCard(card) ? textUrls.get(textKey(card)) : readyUrl(card);
  if (url) return playUrl(url);
  if (voicesOff && !voiceFor(card)) { try { phoneSay(card, rate); } catch { /* none */ } return; }
  // the natural voice is usually ready in a second or two: wait for it rather than play a robot first
  Promise.race([isKeyCard(card) ? keyVoiceUrl(card) : voiceUrl(card), new Promise(ok => setTimeout(() => ok(null), 2500))]).then(u => {
    if (turn !== speakTurn) return; // another phrase was asked for meanwhile
    if (u) playUrl(u); else { try { phoneSay(card, rate); } catch { /* none */ } }
  }).catch(() => { if (turn === speakTurn) try { phoneSay(card, rate); } catch { /* none */ } });
}
let speakTurn = 0;

/* ---------- router ---------- */
const routes = [
  [/^#\/today$/, () => renderHome()],
  [/^#\/explore$/, renderExplore],
  [/^#\/s\/([\w-]+)$/, renderSituation],
  [/^#\/add(?:\/([\w-]+))?$/, renderAdd],
  [/^#\/log$/, renderLog],
  [/^#\/ask$/, renderAsk],
  [/^#\/people$/, renderPeople],
  [/^#\/p\/([\w-]+)$/, renderPerson],
  [/^#\/record$/, renderRecordInbox],
  [/^#\/progress$/, renderProgress],
  [/^#\/mistakes$/, renderMistakes],
  [/^#\/new$/, renderNewSituation],
  [/^#\/dialect$/, renderDialect],
  [/^#\/g\/([\w-]+)$/, showGame],
  [/^#\/me$/, renderMe],
  [/^#\/story\/([\w-]+)$/, renderStory],
  [/^#\/k\/([\w-]+)$/, renderKey],
  [/^#\/keys$/, renderKeys],
  [/^#\/grammar$/, renderGrammar],
  [/^#\/grammar\/(tree|all)$/, v => { localStorage.setItem('kl.gtab', v); location.replace('#/grammar'); }],
  [/^#\/start(?:\/replace\/([\w-]+))?$/, renderStart],
  [/^#\/course\/([\w-]+)$/, renderCourse],
  [/^#\/plans$/, renderPlans],
  [/^#\/join\/(\w+)$/, renderJoin],
  [/^#\/newpass$/, renderNewPassword],
];
async function route() {
  const hash = location.hash || '#/today';
  if (!S.user) {
    const j = hash.match(/^#\/join\/(\w+)$/);
    if (j) localStorage.setItem('kl.join', j[1].toUpperCase());
    if (j || hash === '#/signin') return renderAuth('in');
    if (hash === '#/signup') return renderAuth('up');
    if (hash === '#/save' && guest()) return renderGuestSave();
    return renderWelcome();
  }
  if (!S.courses.length && !/^#\/(start|join|me|people|p\/|record|newpass)/.test(hash)) return renderStart();
  for (const [re, fn] of routes) {
    const m = hash.match(re);
    if (m) { try { await fn(...m.slice(1)); } catch (e) { fail(e); } return; }
  }
  location.hash = '#/today';
}
window.addEventListener('hashchange', route);
initEyes();
// The 3D Kin tells us if it works on this phone, so a failure can be fixed without guessing.
addEventListener('kin3d', e => { try { if (S.user) Promise.resolve(sb.from('kl_client_log').insert({ kind: 'kin3d', detail: { ...e.detail, ua: navigator.userAgent.slice(0, 200) } })).catch(() => {}); } catch { /* logging is best effort */ } });
// Kin in 3D is kept aside (the graphic profile Kin is the one people preferred); 'kl.kin3d' = 'on' brings it back.
if (localStorage.getItem('kl.kin3d') === 'on') setTimeout(() => import('./kin3d.js?v=202612301036').catch(e => { localStorage.setItem('kl.k3', `off: import ${e?.message || e}`.slice(0, 120)); dispatchEvent(new CustomEvent('kin3d', { detail: { ok: false, reason: `import ${e?.message || e}`.slice(0, 200) } })); }), 400);
const go = h => (location.hash === h ? route() : (location.hash = h));

/* ---------- first lesson before an account ---------- */
const GUEST_LANGS = ['gsw', 'de', 'fr', 'hu', 'es', 'it'];
const guest = () => { try { return JSON.parse(localStorage.getItem('kl.guest') || 'null'); } catch { return null; } };
function guestSay(card, lang) {
  const tag = langByCode(lang).tts;
  if (!tag || !('speechSynthesis' in window)) return;
  try { speechSynthesis.cancel(); } catch { /* none */ }
  const u = new SpeechSynthesisUtterance(card.front);
  const v = bestPhoneVoice(tag);
  if (v) u.voice = v;
  u.lang = v ? v.lang : tag;
  u.rate = 0.92;
  speechSynthesis.speak(u);
}
function renderWelcome() {
  let lang = guest()?.lang || 'gsw', ctx = guest()?.ctx || 'daily';
  const paint = () => {
    view(`<header class="top auth"><div class="wrap">
        <div class="brand">${logo()} Kinlingo</div>
        <div class="authhero">${kin('wave')}<div class="bub">Hi! I'm Kin. Let's learn your first phrases right now: no account needed.</div></div>
      </div></header>
      <div class="wrap pad stack welcome">
        <h2 class="sec">I want to learn</h2>
        <div class="chips">${GUEST_LANGS.map(c => `<button class="pick ${c === lang ? 'on' : ''}" data-act="lang" data-c="${c}">${esc(langByCode(c).name)}${c === 'gsw' ? ' · Zürich' : ''}</button>`).join('')}
          <button class="pick" data-act="other">Another language</button></div>
        <h2 class="sec">Where will I use it?</h2>
        <div class="chips">${CONTEXTS.filter(x => packFor(lang, x.id).length).map(x => `<button class="pick ${x.id === ctx ? 'on' : ''}" data-act="ctx" data-c="${x.id}">${sitIcon(x)} ${esc(x.title)}</button>`).join('')}</div>
        <button class="btn big cta" data-act="go">Start my first lesson · 2 min</button>
        <a class="link center" href="#/signin">I already have an account</a>
      </div>`);
    actions.lang = d => { lang = d.c; if (!packFor(lang, ctx).length) ctx = CONTEXTS.find(x => packFor(lang, x.id).length)?.id || 'daily'; sfx('tap'); paint(); };
    actions.ctx = d => { ctx = d.c; sfx('tap'); paint(); };
    actions.other = () => go('#/signup');
    actions.go = () => startGuestLesson(lang, ctx);
  };
  paint();
}
function startGuestLesson(lang, ctx) {
  const all = packFor(lang, ctx).map(([front, back, note], i) => ({ id: `g:${i}`, front, back, note }));
  if (!all.length) return go('#/signup');
  const fresh = all.slice(0, 5);
  const x = CONTEXTS.find(c => c.id === ctx);
  play(main, {
    judge: (card, heard) => judgeSpeech(course()?.id, card.front, card.back, heard),
    mode: 'lesson', title: x?.title || 'First lesson', questions: buildLesson(fresh, [], all),
    speak: card => guestSay(card, lang), voiceName: () => null,
    srLang: langByCode(lang).tts,
    onAnswer: () => {},
    onQuit: () => renderWelcome(),
    onDone: res => {
      const g = { lang, ctx, xp: (guest()?.xp || 0) + res.xp, learned: fresh.map(c => c.front), at: Date.now() };
      localStorage.setItem('kl.guest', JSON.stringify(g));
      done('lesson', res, () => go('#/save'));
    },
  });
}
function renderGuestSave() {
  const g = guest();
  const l = langByCode(g.lang);
  const x = CONTEXTS.find(c => c.id === g.ctx);
  view(`<div class="wrap pad stack">
    <div class="greet">${kin('happy')}<div class="bub">${plural(g.learned.length, 'phrase')} in ${esc(l.name)} already, and ${g.xp} XP! Tell me about your life and I'll write a whole course for it.</div></div>
    <ul class="learned">${g.learned.map(f => `<li>${IC.check}<span>${esc(f)}</span></li>`).join('')}</ul>
    <form data-form="save" class="stack card">
      <label>What do you do, and who will you speak with?
        <textarea name="about" rows="4" required placeholder="Where you live, what you do, who you talk to: work, partner, friends, neighbours, the doctor, your hobbies."></textarea></label>
      <label>Your first name<input name="name" required autocomplete="given-name"></label>
      <label>Email<input name="email" type="email" required autocomplete="email"></label>
      <label>Password<input name="password" type="password" minlength="8" required autocomplete="new-password"></label>
      <button class="btn big" type="submit">Save my progress and write my course</button>
    </form>
    <a class="link center" href="#/signin">I already have an account</a>
  </div>`);
  forms.save = async f => {
    const pending = { lang: g.lang, dialect: g.lang === 'gsw' ? 'Zürich' : '', about: f.about.trim(), ctx: g.ctx, xp: g.xp, learned: g.learned };
    localStorage.setItem('kl.pending', JSON.stringify(pending));
    const { data, error } = await sb.auth.signUp({ email: f.email.trim(), password: f.password, options: { data: { name: f.name.trim() }, emailRedirectTo: SITE } });
    if (error) throw error;
    if (!data.session) {
      view(`<div class="wrap pad center">${kin('happy')}<h1>Check your inbox</h1>
        <p class="lede">We sent a link to <b>${esc(f.email)}</b>. Open it, and your ${esc(l.name)} course will be waiting, written for ${esc(x?.title.toLowerCase() || 'your life')}.</p>
        <a class="btn" href="#/signin">I confirmed, sign me in</a></div>`);
    }
  };
}
// After the first sign-in: the course from the first lesson, written for the life they described.
async function finishPending() {
  const p = JSON.parse(localStorage.getItem('kl.pending') || 'null');
  if (!p || S.courses.length) { localStorage.removeItem('kl.pending'); return false; }
  localStorage.removeItem('kl.pending');
  localStorage.removeItem('kl.guest');
  const l = langByCode(p.lang);
  const c = await q(sb.from('kl_courses').insert({
    owner: me(), target_lang: p.lang, target_name: l.name, base_lang: S.profile.native_lang || 'en', dialect: p.dialect || '',
    title: l.name, daily_goal: 10, level: 'beginner', context: p.about || '',
  }).select().single());
  S.courseId = c.id;
  localStorage.setItem('kl.course', c.id);
  await loadCourses();
  S.cd = null;
  if (p.xp && S.stats) { gain(p.xp); saveStats().catch(() => {}); }
  await writeCourse(c, CONTEXTS.filter(x => x.id === p.ctx));
  return true;
}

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
      ${joining ? '' : `<a class="link center" href="#/">New here? Try a first lesson without an account</a>`}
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
const logo = () => `<svg class="logo" viewBox="0 0 48 48" aria-hidden="true"><path d="M10 22Q24-6 38 22z" fill="#ffc531"/><path d="M24 14c11 1 18 9 18 20 0 9-8 13-18 13S6 43 6 34c0-11 7-19 18-20z" fill="#2fcf6b"/><circle cx="9" cy="29" r="8" fill="#2fcf6b"/><circle cx="39" cy="29" r="8" fill="#2fcf6b"/><circle cx="9" cy="29" r="5" fill="#fff"/><circle cx="39" cy="29" r="5" fill="#fff"/><circle cx="10" cy="29" r="2.6" fill="#161616"/><circle cx="38" cy="29" r="2.6" fill="#161616"/><path d="M18 38q6 5 12 0" fill="none" stroke="#161616" stroke-width="2.6" stroke-linecap="round"/></svg>`;

/* ---------- onboarding interview ---------- */
function renderStart(replaceId) {
  const first = !S.courses.length;
  const old = replaceId ? S.courses.find(x => x.id === replaceId) : null;
  const opts = LANGS.map(l => `<option value="${l.code}">${esc(l.name)}</option>`).join('');
  const base = BASE_LANGS.map(c => `<option value="${c}" ${c === (S.profile?.native_lang || 'en') ? 'selected' : ''}>${esc(langByCode(c).name)}</option>`).join('');
  view(`
    <div class="wrap pad">
      <div class="greet">${kin('happy')}<div class="bub">${old ? `Which language instead of ${esc(old.target_name)}? I keep your life story and write a new course. Your ${esc(old.target_name)} phrases and progress will be deleted.` : `${first ? `Hi ${esc(firstName(S.profile))}! ` : ''}Tell me about your life and I'll write your phrases: the words you'll need at work, at home and around town.`}</div></div>
      <form data-form="start" class="stack">
        <fieldset class="card stack">
          <label>I'm learning<select name="lang" required><option value="" disabled selected>Choose a language</option>${opts}</select></label>
          <label class="custom-lang" hidden>Name of the language<input name="custom" placeholder="e.g. Basque"></label>
          <label><span>Dialect or region <span class="mut">(optional)</span></span><input name="dialect" list="dialects" placeholder="e.g. Zürich, Québec, Andalusia"><datalist id="dialects"></datalist></label>
          <label>Meanings shown in<select name="base">${base}</select></label>
        </fieldset>
        <fieldset class="card stack"><legend>Your level</legend>
          <div class="chips">${Object.entries(LEVEL_LABELS).map(([v, l]) => `<label class="pick"><input type="radio" name="level" value="${v}" ${v === (old?.level || 'beginner') ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>
        </fieldset>
        <fieldset class="card stack"><legend>Your life</legend>
          <label>What do you do, and who will you speak with?
            <textarea name="about" rows="5" required placeholder="Where you live, what you do, who you talk to: work, partner, friends, neighbours, the doctor, your hobbies.">${old ? esc(old.context) : ''}</textarea></label>
          <p class="mut small">Where will you use it?</p>
          <div class="chips">${CONTEXTS.map(c => `<label class="pick"><input type="checkbox" name="ctx_${c.id}"><span>${sitIcon(c)} ${esc(c.title)}</span></label>`).join('')}</div>
        </fieldset>
        <button class="btn big" type="submit">${old ? `Replace ${esc(old.target_name)}` : 'Write my course'}</button>
        ${first ? '' : `<a class="btn alt" href="${old ? `#/course/${old.id}` : '#/me'}">Cancel</a>`}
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
    if (old) await dropCourse(old);
    S.courseId = c.id;
    localStorage.setItem('kl.course', c.id);
    await loadCourses();
    S.cd = null;
    await writeCourse(c, picked);
  };
}
function writingScreen(title, line) {
  view(`<div class="wrap writing">${kin('think')}<div class="typing" aria-hidden="true"><i></i><i></i><i></i></div>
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
    // ready-made phrases are basics: only for beginners. Above that, the situations wait for their
    // phrases, which are written as soon as writing works again.
    const basic = ['beginner', 'a2'].includes(c.level || 'beginner');
    const cards = [];
    if (basic) made.forEach(s => {
      const ctx = CONTEXTS.find(x => x.title === s.title);
      packFor(c.target_lang, ctx?.id).forEach(([front, back, note]) => cards.push({ course_id: c.id, scenario_id: s.id, front, back, note, source: 'pack', created_by: me() }));
    });
    if (cards.length) await q(sb.from('kl_cards').insert(cards));
    await loadCourseData();
    toast(basic ? (e.code === 'no_key' ? 'Automatic writing is not switched on yet, so you start with ready-made phrases.' : `Couldn't write your course (${e.message}). You start with ready-made phrases.`)
      : `Couldn't write your course right now (${e.message}). Your phrases will be written at your level as soon as it works again.`, 'bad');
    go('#/today');
  }
}

/* ---------- home: header, Kin, today's plan, situations, people ---------- */
const situations = cd => cd.scenarios.filter(x => x.kind !== 'story');
const weekKey = () => { const d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return ymd(Math.round((d - new Date()) / 864e5)); };

// Days in a row where both of you reached your daily goal.
async function duoStreak(otherId) {
  const rows = await q(sb.from('kl_days').select('user_id,day,xp').in('user_id', [me(), otherId]).gte('day', ymd(-90)));
  const other = await q(sb.from('kl_stats').select('goal').eq('user_id', otherId).maybeSingle());
  const g = { [me()]: goal(), [otherId]: other?.goal || 50 };
  const hit = (uid, d) => rows.some(r => r.user_id === uid && r.day === d && r.xp >= g[uid]);
  const both = d => hit(me(), d) && hit(otherId, d);
  let off = both(ymd()) ? 0 : -1, n = 0;
  while (both(ymd(off))) { n++; off--; }
  return { n, meToday: hit(me(), ymd()), themToday: hit(otherId, ymd()) };
}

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

function header(c, cd, greet = '') {
  const learned = learnedCount();
  const pct = Math.min(1, todayXp() / goal());
  const st = streakOf(S.stats);
  return `<header class="top home"><div class="wrap">
    <div class="hstats">
      <button class="langchip" data-act="switch" aria-label="Change language">${logo()}<span>${esc(c.target_name)}${S.courses.length > 1 ? ' ⇄' : ''}</span></button>
      <span class="hstat fire ${st ? 'on' : ''}" title="Day streak">${IC.fire}<b>${st}</b></span>
      <span class="hstat words" title="Phrases learned">${IC.book || IC.repeat}<b id="hcount" data-to="${learned}">${S.lastLearned ?? learned}</b></span>
      <span class="xp" title="${todayXp()} of ${goal()} XP today"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="15" fill="none" stroke="var(--soft)" stroke-width="6"/><circle cx="20" cy="20" r="15" fill="none" stroke="var(--c-lagoon)" stroke-width="6" stroke-linecap="round" stroke-dasharray="${(pct * 94.2).toFixed(1)} 94.2" transform="rotate(-90 20 20)"/></svg><b>${todayXp()}</b></span>
      <button class="ib" data-act="snd" aria-label="Sound">${prefs.fx ? IC.spk : IC.mute}</button>
    </div>
    ${greet}
  </div></header>`;
}

// The situation cards on Learn: one postcard per part of life, with a stamp for progress.
function postcards(cd, max = 4) {
  const list = situations(cd).map((s2, i) => ({ s: s2, i, ...situationStats(s2, cd) })).filter(x => x.cards.length);
  const order = list.filter(x => !x.mastered && x.seen).concat(list.filter(x => !x.seen), list.filter(x => x.mastered));
  return order.slice(0, max).map((x, n) => {
    const sample = x.next || x.cards[0];
    return `<a class="pcd" href="#/s/${x.s.id}" style="--c:${PATH_COLORS[x.i % PATH_COLORS.length]};--r:${[-1.6, 1.2, -.8, 1.6][n % 4]}deg">
      <span class="pci">${sitIcon(x.s)}</span><span class="stamp ${x.mastered ? 'ok' : ''}">${x.mastered ? IC.check : `${x.known}/${x.cards.length}`}</span>
      <b>${esc(x.s.title)}</b>${sample ? `<em>${esc(sample.front)}</em>` : ''}</a>`;
  }).join('');
}

// Learn: one session to start, the rest in Explore. Drawn at once from what is on the
// phone; people, nudges and challenges fill in when they arrive.
// "now", "5 min", "3 h", "yesterday", "12 Dec"
function ago(t) {
  const m = Math.round((Date.now() - Date.parse(t)) / 60000);
  if (m < 1) return 'now';
  if (m < 60) return `${m} min`;
  if (m < 24 * 60) return `${Math.round(m / 60)} h`;
  if (m < 48 * 60) return 'yesterday';
  return new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}
// The People tab shows how many cheers, nudges and notes are waiting.
async function refreshBadge() {
  if (!S.user) return;
  const [{ count: n1 }, { count: n2 }] = await Promise.all([
    sb.from('kl_nudges').select('id', { count: 'exact', head: true }).eq('to_user', me()).eq('seen', false),
    sb.from('kl_games').select('id', { count: 'exact', head: true }).eq('to_user', me()).eq('status', 'open').gt('deadline', new Date().toISOString()),
  ]);
  const count = (n1 || 0) + (n2 || 0);
  const tab = document.querySelector('[data-tab=people]');
  if (!tab) return;
  let b = tab.querySelector('.tbadge');
  if (!count) { b?.remove(); return; }
  if (!b) { b = document.createElement('i'); b.className = 'tbadge'; tab.appendChild(b); }
  b.textContent = count > 9 ? '9+' : String(count);
}
// New cheers, nudges and notes arrive live, while the app is open.
let liveCh = null;
function listenLive() {
  if (liveCh || !S.user || !sb.channel) return;
  liveCh = sb.channel(`kl-nudges-${me()}`)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'kl_nudges', filter: `to_user=eq.${me()}` }, ({ new: n }) => {
      const p = personById(n.from_user);
      Object.values(homeCache).forEach(hc => { hc.nudges = [n, ...(hc.nudges || [])].slice(0, 5); });
      window.dispatchEvent(new CustomEvent('kl:nudge', { detail: n }));
      if (location.hash === `#/p/${n.from_user}`) return;
      sfx('coin');
      toast(`${firstName(p)}: ${n.message || (n.kind === 'cheer' ? 'Proud of you.' : 'Time for your phrases?')}`);
      refreshBadge();
      if (onHome() && !document.body.classList.contains('playing')) renderHome(true);
    })
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'kl_games', filter: `to_user=eq.${me()}` }, ({ new: g }) => {
      const p = personById(g.from_user);
      sfx('coin'); toast(`${firstName(p)} started ${GAMES[g.kind]?.name || 'a game'} with you. Your turn.`);
      afterGame(g.from_user);
      if (onHome() && !document.body.classList.contains('playing')) renderHome();
    })
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'kl_games', filter: `from_user=eq.${me()}` }, ({ new: g }) => {
      if (g.status !== 'done' || g.from_seen) return;
      const p = personById(g.to_user);
      sfx(g.winner === me() ? 'lvl' : 'coin');
      const t = gameNews(g, p);
      if (!document.body.classList.contains('playing') && g.kind === 'voice' && g.result?.rating !== 'perfect' && location.hash !== `#/g/${g.id}`) go(`#/g/${g.id}`);
      else infoBanner(t.title, t.text, `#/g/${g.id}`, IC[GAMES[g.kind].icon], g.winner === me() ? 'ok' : 'neutral');
      afterGame(g.to_user);
      if (onHome() && !document.body.classList.contains('playing')) renderHome();
    })
    .subscribe();
}
const homeCache = {};
document.addEventListener('visibilitychange', () => { heartbeat(); if (document.hidden || !S.user) return; checkUpdate(); resumeJobs().catch(() => {}); refreshBadge(); if (onHome() && !document.body.classList.contains('playing') && S.cd) renderHome(); });
async function homeExtras(c) {
  const ids = [me(), ...S.kin.map(k => k.id)];
  const partner = S.kin.find(k => k.relation === 'partner') || S.kin[0];
  const [soc, nudges, requests, challenges, duo] = await Promise.all([
    social(ids),
    q(sb.from('kl_nudges').select('*').eq('to_user', me()).eq('seen', false).order('created_at', { ascending: false }).limit(5)),
    q(sb.from('kl_record_requests').select('id', { count: 'exact', head: true }).eq('recorder', me()).eq('status', 'open')),
    q(sb.from('kl_challenges').select('*').or(`to_user.eq.${me()},from_user.eq.${me()}`).gte('created_at', new Date(Date.now() - 3 * 864e5).toISOString()).order('created_at', { ascending: false })),
    partner ? duoStreak(partner.id) : null,
  ]);
  // voices recorded for you since the app opened: picked up here, so they show on Learn without a reload
  const cd0 = S.cd;
  if (cd0?.recs) {
    const fresh = await q(sb.from('kl_recordings').select('id,card_id,recorder,path,created_at,kl_cards!inner(course_id)').eq('kl_cards.course_id', cd0.courseId).neq('recorder', me()).order('created_at', { ascending: false }).limit(60)).catch(() => []);
    fresh.forEach(r => { const l = cd0.recs.get(r.card_id) || []; if (!l.some(x => x.id === r.id)) { l.push(r); cd0.recs.set(r.card_id, l); } });
  }
  const games = await q(sb.from('kl_games').select('*').or(`and(to_user.eq.${me()},status.eq.open),and(from_user.eq.${me()},status.eq.done,from_seen.eq.false)`).order('created_at', { ascending: false }).limit(8)).catch(() => []);
  return { soc, nudges, requests, challenges, duo, partner, games: games.filter(g => g.from_user === me() || gameOpen(g)) };
}
// The "today" card takes the colour and icon of the situation it brings new phrases from.
function todaySit(cd, pl) {
  const name = pl?.newFrom?.[0];
  const list = situations(cd);
  const i = name ? list.findIndex(x => x.title === name) : -1;
  return i < 0 ? null : { s: list[i], i };
}
const todayColor = (cd, pl) => { const t = todaySit(cd, pl); return t ? PATH_COLORS[t.i % PATH_COLORS.length] : 'var(--c-lagoon)'; };
const todayIcon = (cd, pl) => { const t = todaySit(cd, pl); return t ? sitIcon(t.s) : IC.repeat; };
function todayTitle(pl) {
  const fresh = pl.fresh.length, due = pl.due.length;
  if (fresh && pl.newFrom?.length) return `${plural(fresh, 'new phrase')} for ${pl.newFrom[0].replace(/^./, ch => ch.toLowerCase())}`;
  if (fresh) return `${plural(fresh, 'new phrase')} for today`;
  if (due) return `Repeat ${plural(due, 'phrase')} before they fade`;
  return 'A mixed review of everything you know';
}
const onHome = () => !location.hash || location.hash === '#/today';
const sessionsToday = () => Number(localStorage.getItem(`kl.sess.${ymd()}`) || 0);
/* ---------- one thing at a time ---------- */
// Tools open as you grow, so the app starts simple: only the next step, then more.
const UNLOCK = { rush: { n: 10, name: 'Speak up' }, keys: { n: 15, name: 'Keys' }, blitz: { n: 20, name: 'Blitz' }, story: { n: 25, name: 'Your weekly series' } };
const isOpen = k => learnedCount() >= UNLOCK[k].n;
const lockLine = k => `${IC.lock} Opens at ${UNLOCK[k].n} phrases learned · ${UNLOCK[k].n - learnedCount()} to go`;
function announceUnlocks() {
  for (const k of Object.keys(UNLOCK)) {
    if (isOpen(k) && !localStorage.getItem(`kl.unl.${k}`)) { localStorage.setItem(`kl.unl.${k}`, '1'); if (learnedCount() > UNLOCK[k].n + 3) continue; sfx('coin'); toast(`New: ${UNLOCK[k].name} is open in Explore.`); break; }
  }
}
// Shifts: a briefing before work, a debrief after it.
function shiftPhase() {
  const shifts = S.profile?.shifts || [];
  const d = new Date(), wd = ((d.getDay() + 6) % 7) + 1;
  const today = shifts.filter(x => x.day === wd).sort((a, b) => a.time.localeCompare(b.time));
  if (!today.length) return null;
  const mins = d.getHours() * 60 + d.getMinutes();
  const [h, m] = today[0].time.split(':').map(Number), st = h * 60 + m;
  if (mins < st + 15 && !localStorage.getItem(`kl.brief.${ymd()}`)) return { phase: 'before', time: today[0].time, inMin: st - mins };
  if (mins >= st + 180 && !localStorage.getItem(`kl.debrief.${ymd()}`)) return { phase: 'after', time: today[0].time };
  return null;
}
const WORK_RE = /café|cafe|coffee|kafi|work|counter|bar\b|order|pay|customer|shift|kasse|bestell|service|kitchen|restaurant|job|barista|till|menu/i;
function briefingCards(cd) {
  const work = new Set(cd.scenarios.filter(x => WORK_RE.test(x.title)).map(x => x.id));
  const pool = cd.cards.filter(x => x.status === 'active' && x.back && x.front.trim() && (!work.size || work.has(x.scenario_id)));
  const seen = pool.filter(x => cd.states.get(x.id)).sort((a, b) => String(cd.states.get(a.id).due_at || '').localeCompare(String(cd.states.get(b.id).due_at || '')));
  return { seen: seen.slice(0, 8), fresh: pool.filter(x => !cd.states.get(x.id)).slice(0, Math.max(0, 4 - seen.length)) };
}
function startBriefing() {
  const cd = S.cd;
  const { seen, fresh } = briefingCards(cd);
  if (seen.length + fresh.length < 2) return startSession();
  localStorage.setItem(`kl.brief.${ymd()}`, '1');
  const qs = [...(fresh.length ? buildLesson(fresh, [], cd.cards).filter(x => x.kind === 'intro') : []), ...buildEar([...seen, ...fresh], cd.cards).slice(0, 8)];
  runRound('brief', 'Before your shift', qs);
}
const earPool = cd => {
  const all = cd.cards.filter(x => x.status === 'active' && x.back && x.front.trim());
  const seen = all.filter(x => cd.states.get(x.id));
  return seen.length >= 4 ? seen : all;
};
function startEar() {
  const cd = S.cd, pool = earPool(cd);
  if (pool.length < 4) return toast('Learn a few phrases first.');
  runRound('ear', 'Ear training', buildEar(pool, cd.cards));
}

/* ---------- mistakes: every miss is logged, and a missed phrase stays "to fix" until it is right 3 rounds in a row ---------- */
const FIX_ROUNDS = 3;
function mistakeState(prev, ok) {
  if (ok) return { misses: prev?.misses || 0, fix_left: Math.max(0, (prev?.fix_left || 0) - 1), last_miss_at: prev?.last_miss_at ?? null };
  return { misses: (prev?.misses || 0) + 1, fix_left: FIX_ROUNDS, last_miss_at: new Date().toISOString() };
}
function logMistake(courseId, card, info) {
  if (S.cd) S.cd.mistakes = null; // reload the list next time it is shown
  sb.from('kl_mistakes').insert({ user_id: me(), course_id: courseId, card_id: card.id, kind: info.kind || null, given: (info.given || '').slice(0, 200) || null, expected: (info.expected || card.front || '').slice(0, 200) })
    .then(({ error }) => error && console.error(error));
}
// Phrases still to fix, the most recent miss first.
const toFix = cd => cd.cards.filter(x => x.status === 'active' && x.front.trim() && (cd.states.get(x.id)?.fix_left || 0) > 0)
  .sort((a, b) => Date.parse(cd.states.get(b.id).last_miss_at || 0) - Date.parse(cd.states.get(a.id).last_miss_at || 0));
async function loadMistakes(cd) {
  if (cd.mistakes) return cd.mistakes;
  const { data } = await sb.from('kl_mistakes').select('card_id,kind,given,expected,at').eq('course_id', cd.courseId).eq('user_id', me()).order('at', { ascending: false }).limit(300);
  cd.mistakes = data || [];
  return cd.mistakes;
}
// Where the misses gather: by grammar step when the phrase has one, else by situation.
function mistakeGroups(cd, cards) {
  const g = new Map();
  for (const x of cards) {
    const label = x.gtitle ? `Grammar · ${x.gtitle}` : situations(cd).find(s2 => s2.id === x.scenario_id)?.title || 'Other phrases';
    const e = g.get(label) || { label, n: 0, gram: !!x.gtitle };
    e.n += cd.states.get(x.id)?.misses || 1;
    g.set(label, e);
  }
  return [...g.values()].sort((a, b) => b.n - a.n);
}
function startFix() {
  const cd = S.cd;
  const list = toFix(cd).slice(0, 8);
  if (!list.length) return toast('Nothing to fix right now.');
  // Each phrase comes twice, in two different exercises.
  const qs = [...buildReview(list, cd.cards), ...buildReview(shuffle(list).slice(0, 5), cd.cards)];
  runRound('review', 'Fix your mistakes', qs);
}

function sessionPlan(cd) {
  const fix = toFix(cd).slice(0, 4);
  const due = [...fix, ...dueCards(cd).filter(x => !fix.includes(x))].slice(0, Math.max(6, fix.length + 3));
  const sits = situations(cd).map((s, i) => ({ s, i, ...situationStats(s, cd) }));
  // Every situation moves forward at the same pace: the two least advanced (then least recently practised) share the new phrases.
  const progress = x => x.seen / Math.max(1, x.cards.length);
  const lastTouch = x => Math.max(0, ...x.cards.map(c2 => Date.parse(cd.states.get(c2.id)?.last_reviewed_at || 0) || 0));
  const picks = sits.filter(x => x.next).sort((a, b) => progress(a) - progress(b) || lastTouch(a) - lastTouch(b) || a.i - b.i).slice(0, 2);
  const sit = picks[0] || null;
  // What you heard at work and did not understand comes first.
  const heard = cd.cards.filter(x => x.source === 'log' && x.status === 'active' && x.back && !cd.states.get(x.id)).slice(0, 3);
  const cap = due.length >= 5 ? 3 : 5;
  const queues = picks.map(x => x.cards.filter(c2 => c2.status === 'active' && c2.front.trim() && !cd.states.get(c2.id) && !heard.includes(c2)));
  const mixed = [];
  for (let k = 0; mixed.length < cap && queues.some(qq => qq.length); k++) { const qq = queues[k % queues.length]; if (qq.length) mixed.push(qq.shift()); }
  const fresh = [...heard, ...mixed].slice(0, cap);
  const newFrom = [...new Set(fresh.filter(c2 => !heard.includes(c2)).map(c2 => sits.find(x => x.s.id === c2.scenario_id)?.s.title).filter(Boolean))];
  const g = gCurrent(cd);
  const gram = g?.filled_at && (g.drills || []).length ? g : null;
  const keys = (cd.keys || []).filter(k => k.step == null && (k.pairs || []).length >= 3 && k.kind !== 'grammar');
  const key = keys.find(k => !cd.keyStates.has(k.id)) || keys.sort((a, b) => (cd.keyStates.get(a.id)?.best || 0) - (cd.keyStates.get(b.id)?.best || 0))[0] || null;
  const ear = learnedCount() >= 5;
  const n = due.length + fresh.length * 2 + (gram ? 2 : 0) + (key ? 2 : 0) + (ear ? 2 : 0);
  return { fix, due, fresh, heard, sit, newFrom, gram, key: isOpen('keys') ? key : null, ear, n, mins: Math.max(2, Math.round(n * 0.35)) };
}
function startSession() {
  const cd = S.cd;
  const pl = sessionPlan(cd);
  let qs = pl.fresh.length || pl.due.length ? buildLesson(pl.fresh, pl.due, cd.cards) : [];
  if (!qs.length) {
    const seen = cd.cards.filter(x => x.status === 'active' && x.back && cd.states.get(x.id));
    if (seen.length) qs = buildReview(shuffle(seen).slice(0, 8), cd.cards);
  }
  const extra = [];
  if (pl.gram) extra.push(...shuffle(gapQuestions(pl.gram)).slice(0, 2));
  if (pl.key) extra.push(...buildKey(pl.key).slice(0, 2));
  if (pl.ear) extra.push(...earPair(earPool(cd), cd.cards));
  // Grammar and keys come in after the first few phrases, so the session opens on words.
  const at = Math.min(qs.length, 4);
  qs = [...qs.slice(0, at), ...extra, ...qs.slice(at)];
  if (!qs.length) return toast('Your course is still being written. Try again in a moment.');
  runRound('session', "Today's session", qs, pl.sit?.s.id);
}

function planNudge() {
  const P = S.plan;
  if (!P) return '';
  const written = (S.cd?.cards || []).filter(x => x.source === 'ai').length;
  if (P.plan === 'trial' && P.until && daysLeft(P.until) <= 3) return `<a class="pnudge" href="#/plans">${IC.sparkle}<span><b>Your free week ends in ${plural(daysLeft(P.until), 'day')}</b><small>${written ? `Kin has already written ${plural(written, 'phrase')} about your life. ` : ''}Keep them coming every day, with natural voices.</small></span>${IC.arrow}</a>`;
  if (P.plan === 'free' && P.trialOver && !localStorage.getItem('kl.trialseen')) return `<a class="pnudge" href="#/plans" onclick="localStorage.setItem('kl.trialseen','1')">${IC.sparkle}<span><b>Your free week is over</b><small>Everything you learned stays, plus one new situation a week and 3 natural voices a day. Plus brings them every day.</small></span>${IC.arrow}</a>`;
  return '';
}
// After a good session, once a day: the moment people most want more.
function moreNudge(acc) {
  const P = S.plan;
  if (!P || !['trial', 'free'].includes(P.plan) || acc < 80) return '';
  const k = `kl.morenudge.${ymd()}`;
  try { if (localStorage.getItem(k)) return ''; localStorage.setItem(k, '1'); } catch { return ''; }
  return `<a class="pnudge done-n" href="#/plans">${IC.sparkle}<span><b>${acc}%: you're ready for more</b><small>Plus writes new phrases about your life every day, at your level.</small></span>${IC.arrow}</a>`;
}
function ritualCard(r) {
  if (r.phase === 'before') return `<section class="session ritual">
    <span class="lbl">Before your shift · ${esc(r.time)}${r.inMin > 0 ? ` · in ${r.inMin >= 60 ? `${Math.floor(r.inMin / 60)} h ${r.inMin % 60} min` : `${r.inMin} min`}` : ''}</span>
    <p>3 minutes to warm up your ear: the phrases of your work, slow, then at natural speed, then with real-life noise.</p>
    <button class="btn big cta" data-act="brief">${IC.spk} Start the briefing</button></section>`;
  return `<form data-form="debrief" class="session ritual stack">
    <span class="lbl">After your shift</span>
    <p>What did you hear and not understand? Write it the way it sounded, one per line. I'll correct it, translate it and put it first in your next session.</p>
    <textarea name="lines" rows="3" placeholder="e.g. Hend Sie no en Wunsch?" required></textarea>
    <button class="btn big cta" type="submit">Turn it into phrases</button>
    <button class="link" type="button" data-act="nodebrief">I understood everything today</button></form>`;
}
// Learn: the mistakes card. It stays until every missed phrase has been right 3 rounds in a row.
function fixCard(cd) {
  const list = toFix(cd);
  if (!list.length) return '';
  const top = list.slice(0, 2);
  return `<section class="fixc">
    <div class="fixh"><span class="fixn">${list.length}</span><div><b>${list.length === 1 ? 'Mistake to fix' : 'Mistakes to fix'}</b><small>Each one comes back until you get it right ${FIX_ROUNDS} times</small></div></div>
    <ul>${top.map(x => `<li><b>${esc(x.front)}</b><span>${esc(x.back || '')}</span></li>`).join('')}</ul>
    <div class="fixa"><button class="btn bad" data-act="fixnow">Fix them now</button><a href="#/mistakes">See all</a></div>
  </section>`;
}
async function renderHome(fresh) {
  const c = course();
  let cd = S.cd && S.cd.courseId === S.courseId ? S.cd : null;
  if (!cd) { loading(); cd = await ensureCourseData(); }
  const x = homeCache[c.id] || { soc: {}, nudges: [], requests: 0, challenges: [], duo: null, partner: S.kin.find(k => k.relation === 'partner') || S.kin[0] };
  const keepScroll = fresh ? window.scrollY : 0;
  const due = dueCards(cd);
  const stories = cd.scenarios.filter(s2 => s2.kind === 'story').sort((a, b) => a.story_no - b.story_no);
  const openCh = (x.challenges || []).filter(ch => ch.to_user === me() && ch.status === 'open' && Date.parse(ch.deadline) > Date.now());
  const recapDay = [0, 1].includes(new Date().getDay()) && !localStorage.getItem(`kl.recap.${weekKey()}`);
  const m = mission(cd);
  const empty = !cd.cards.length;
  const pl = empty ? null : sessionPlan(cd);
  const done = sessionsToday();
  const ritual = empty ? null : shiftPhase();
  const L = level();
  const hello = langByCode(c.target_lang).hello;
  const tip = empty ? "Tell me about your life and I'll write your first phrases."
    : ritual?.phase === 'before' ? (ritual.inMin > 0 ? `Your shift starts at ${ritual.time}. Warm up your ear first.` : 'Your shift starts now. A quick warm-up?')
    : ritual?.phase === 'after' ? 'How was your shift? Tell me what you did not understand.'
    : done ? 'Session done. Another one makes it stick.'
    : due.length ? `${plural(due.length, 'phrase')} want a quick repeat. One session and they stay.`
    : `${pl.mins} minutes today and you move forward.`;
  // goal reached today: Kin greets you in colour
  const mood = done || todayXp() >= goal() ? 'happy' : streakOf(S.stats) >= 3 ? 'fire' : 'idle';
  const partner = x.partner, duo = x.duo;
  const week = [me(), ...S.kin.map(k => k.id)].map(id => ({ p: personById(id), week: 0, ...(x.soc[id] || {}) })).sort((a, b) => b.week - a.week);
  const maxWeek = Math.max(1, ...week.map(w => w.week || 0));
  const row = (ic, t) => `<li>${ic}<span>${t}</span></li>`;

  view(`${header(c, cd, `<div class="hihead"><div><h1>${esc(hello)},<br>${esc(firstName(S.profile))}.</h1><p>${esc(tip)}</p></div>${kin(mood)}</div>`)}
  <div class="wrap" id="home">

    ${planNudge()}
    ${(x.nudges || []).map(n => { const p = personById(n.from_user); return `<div class="dlg">${avatar(p)}<div class="b2"><small>${esc(firstName(p))} ${n.kind === 'nudge' ? 'nudges you' : n.message ? 'writes' : 'cheers you on'} · ${ago(n.created_at)}</small><b class="msg">${esc(n.message || (n.kind === 'cheer' ? 'Proud of you.' : 'Time for your phrases?'))}</b><a class="reply" href="#/p/${n.from_user}">Reply</a><button class="ib" data-act="seen" data-id="${n.id}" aria-label="Dismiss">${IC.x}</button></div></div>`; }).join('')}

    ${empty ? `<form data-form="lifewrite" class="plan stack">
      <h3>Let's write your course</h3>
      <label>What do you do, and who will you speak with?
        <textarea name="context" rows="5" required placeholder="Where you live, what you do, who you talk to: work, partner, friends, neighbours, the doctor, your hobbies.">${esc(c.context)}</textarea></label>
      <label>Level<select name="level">${Object.entries(LEVEL_LABELS).map(([v, l]) => `<option value="${v}" ${v === c.level ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <button class="btn" type="submit">Write my course</button></form>` : `
    ${ritual ? ritualCard(ritual) : ''}
    ${done && !ritual ? `<section class="session did compact"><span class="donehead">${IC.check}<b>Today's session is done</b></span><p>${pl.due.length || pl.fresh.length ? `${plural(pl.due.length + pl.fresh.length, 'phrase')} ready if you want more.` : 'Everything is fresh in your memory.'}</p><button class="btn alt" data-act="session">One more session · ${pl.mins} min</button></section>` : `
    <section class="session today ${ritual ? 'second' : ''}" style="--c:${todayColor(cd, pl)}">
      <div class="tart" aria-hidden="true"><i class="sun"></i><span class="big">${todayIcon(cd, pl)}</span><i class="hill"></i></div>
      <div class="tbody">
      <span class="lbl">Today · about ${pl.mins} min</span>
      <h2>${esc(todayTitle(pl))}</h2>
      <ul>
        ${pl.fix.length ? row(IC.target || IC.repeat, `Fix ${plural(pl.fix.length, 'mistake')} first`) : ''}
        ${pl.due.length > pl.fix.length ? row(IC.repeat, `Repeat ${plural(pl.due.length - pl.fix.length, 'phrase')}`) : ''}
        ${pl.heard.length ? row(IC.pen, `${plural(pl.heard.length, 'phrase')} you heard at work`) : ''}
        ${pl.fresh.length > pl.heard.length ? row(IC.sparkle, `${pl.fresh.length - pl.heard.length} new · ${pl.newFrom.map(esc).join(' & ')}`) : ''}
        ${pl.gram ? row(IC.link, `Grammar · ${esc(pl.gram.title)}`) : ''}
        ${pl.key ? row(IC.key, `${pl.key.kind === 'bridge' ? 'Passage key' : 'Key'} · ${esc(pl.key.title)}`) : ''}
        ${pl.ear ? row(IC.spk, 'Ear · 2 listening challenges') : ''}
        ${!pl.due.length && !pl.fresh.length ? row(IC.check, 'Every phrase discovered: a mixed review') : ''}
      </ul>
      <button class="btn big ${ritual ? 'alt' : 'cta'}" data-act="session">${ritual ? "Today's session" : 'Start'}</button>
      </div>
    </section>`}`}

    ${fixCard(cd)}
    ${gamesHome(x.games)}
    ${voicesCard(cd)}
    ${openCh.map(ch => { const p = personById(ch.from_user); const h = Math.max(1, Math.round((Date.parse(ch.deadline) - Date.now()) / 36e5)); return `<div class="mission challenge"><span class="lbl">${esc(firstName(p))} challenges you · ${h} h left</span><p>Get <b>${ch.target}</b> right in one Blitz.</p><button class="did" data-act="blitz">Accept: start Blitz</button></div>`; }).join('')}

    ${x.requests ? `<a class="invite rec" href="#/record"><h3>${IC.mic} ${plural(x.requests, 'phrase')} waiting for your voice</h3><p>Someone asked you to record. It takes two seconds each.</p></a>` : ''}

    ${empty || !done ? '' : isOpen('story') ? storyCard(stories) : ''}

    ${m && !empty && done ? `<div class="mission"><span class="lbl">Today's mission</span><p>Say «${esc(m.card.front)}» to someone today, out loud.</p>
      <button class="did" data-act="mission" ${m.done ? 'disabled' : ''}>${m.done ? 'Done · +20 XP' : 'I did it · +20 XP'}</button></div>` : ''}

    ${recapDay && !empty && done ? `<div class="mission recap"><span class="lbl">Your week in Kinlingo</span><p>${plural(weekXp(), 'XP', 'XP')} this week, ${plural(learnedCount(), 'phrase')} learned so far.</p><div class="row2"><button class="did" data-act="recap">Share my week</button><button class="did ghost" data-act="norecap">Later</button></div></div>` : ''}

    ${empty ? '' : `<div class="sechead"><h2 class="sec">Your life, in postcards</h2><a href="#/explore">See all</a></div>
    <div class="pcards2">${postcards(cd)}</div>`}

    <h2 class="sec">This week</h2>
    ${duo ? `<div class="duo"><span class="flame ${duo.n ? 'on' : ''}">${IC.fire}<b>${duo.n}</b></span><span><b>${duo.n ? `${plural(duo.n, 'day')} in a row with ${esc(firstName(partner))}` : `Start a streak with ${esc(firstName(partner))}`}</b>
      <small>${duo.meToday && duo.themToday ? 'You both reached your goal today.' : duo.themToday ? `${esc(firstName(partner))} reached the goal today. Your turn.` : duo.meToday ? `You did your part. Waiting for ${esc(firstName(partner))}.` : 'The flame grows when you both reach your goal.'}</small></span></div>` : ''}
    ${S.kin.length ? `<div class="plan duel">${week.map(w => `<a class="du" href="${w.p.id === me() ? '#/progress' : `#/p/${w.p.id}`}">
        ${avatar(w.p, 'sm')}<span class="dn"><b>${w.p.id === me() ? 'You' : esc(firstName(w.p))}</b><small>${w.streakNow ? `${IC.fire} ${w.streakNow}` : ''} Level ${level(w.xp || 0).l}</small></span>
        <span class="dbar"><i style="width:${((w.week || 0) / maxWeek) * 100}%;background:${esc(w.p.color)}"></i></span><b class="dx">${w.week || 0} XP</b></a>`).join('')}</div>`
      : `<div class="invite"><h3>${IC.heart} Learn with your people</h3><p>Invite your partner or a friend: they record phrases in their voice, you follow each other's progress and race for the week's crown. You both get a week of Plus.</p><a class="btn white" href="#/people">Invite someone</a></div>`}
    <p class="foot">Level ${L.l} · ${L.t} · ${L.left} XP to the next level.</p>
  </div>`, 'today');
  if (keepScroll) window.scrollTo(0, keepScroll);
  { const hc = $('#hcount'); const to = Number(hc?.dataset.to || 0); if (hc && S.lastLearned != null && S.lastLearned !== to) countUp(hc, to, S.lastLearned, 900); S.lastLearned = to; }

  actions.switch = switchCourse;
  if (!empty && !fresh && !localStorage.getItem(`kl.welcome.${c.id}`)) welcome(c, situations(cd).map((s2, i) => ({ s: s2, i, ...situationStats(s2, cd) })));
  actions.session = () => startSession();
  actions.fixnow = () => startFix();
  actions.gplay = d => playGame(d.id);
  actions.gseen = async d => { x.games = (x.games || []).filter(g => g.id !== d.id); renderHome(true); await q(sb.from('kl_games').update({ from_seen: true }).eq('id', d.id)).catch(() => {}); };
  actions.vsay = d => speak(cd.cards.find(c2 => c2.id === d.id));
  actions.vpractise = () => practiseVoices();
  actions.brief = () => startBriefing();
  actions.nodebrief = () => { localStorage.setItem(`kl.debrief.${ymd()}`, '1'); renderHome(true); };
  forms.debrief = async f => {
    const lines = f.lines.split('\n').map(t => t.trim()).filter(Boolean);
    if (!lines.length) return;
    await q(sb.from('kl_cards').insert(lines.map(front => ({ course_id: c.id, front, status: 'inbox', source: 'log', created_by: me() }))));
    localStorage.setItem(`kl.debrief.${ymd()}`, '1');
    await loadCourseData(); renderHome(true);
    bgJob({ kind: 'fill', label: 'the phrases you heard', run: job_id => ai('fill', { course_id: c.id, job_id }), url: '#/today' });
  };
  if (!fresh) announceUnlocks();
  actions.snd = () => { prefs.fx = !prefs.fx; renderHome(true); };
  actions.seen = async d => { x.nudges = x.nudges.filter(n => n.id !== d.id); renderHome(true); await q(sb.from('kl_nudges').update({ seen: true }).eq('id', d.id)); refreshBadge(); };
  actions.blitz = () => startBlitz();
  actions.story = d => go(`#/story/${d.id}`);
  actions.unlock = (d, el) => unlockEpisode(c, el);
  actions.recap = () => shareWeek();
  actions.norecap = () => { localStorage.setItem(`kl.recap.${weekKey()}`, '1'); renderHome(true); };
  setBadge(due.length);
  actions.mission = async () => {
    const mm = mission(cd);
    localStorage.setItem(mm.key, JSON.stringify({ id: mm.id, done: true }));
    const reached = gain(20);
    sfx('coin');
    await saveStats();
    toast('+20 XP for what you heard today');
    if (reached) return chest(() => renderHome(true));
    renderHome(true);
  };
  forms.lifewrite = async f => {
    Object.assign(c, await q(sb.from('kl_courses').update({ context: f.context.trim(), level: f.level }).eq('id', c.id).select().single()));
    await writeCourse(c, []);
  };
  if (!fresh) {
    homeExtras(c).then(r => { homeCache[c.id] = r; if (onHome() && !document.body.classList.contains('playing')) renderHome(true); }).catch(e => console.warn('home', e));
    if (!empty) { autoKeys(c, cd); autoGrammar(c, cd); prepareAhead(c, cd); }
  }
}

// Explore: everything to browse, away from the daily session.
async function renderExplore() {
  const c = course();
  let cd = S.cd && S.cd.courseId === S.courseId ? S.cd : null;
  if (!cd) { loading(); cd = await ensureCourseData(); }
  const sits = situations(cd).map((s2, i) => ({ s: s2, i, ...situationStats(s2, cd) }));
  const loose = situationStats(null, cd);
  const path = gPath(cd), gnow = gCurrent(cd);
  const learnedSits = sits.filter(x2 => x2.cards.length && !x2.next).length;
  const keyCount = (cd.keys || []).filter(k => k.step == null).length;
  // Each part of Explore is its own zone: colour, icon, one line on what it is for.
  const zone = (id, colour, icon, title, line, badge, body) => `<section class="xsec" id="x-${id}" style="--xc:${colour}">
    <div class="xhead"><span class="xi">${icon}</span><div><h2>${title}${badge ? ` <small>${badge}</small>` : ''}</h2><p>${line}</p></div></div>
    <div class="xfig" data-fig="${{ sit: 'notebook', gram: 'train', keys: 'keyring', prac: 'belt' }[id]}"></div>
    <div class="xbody">${body}</div></section>`;
  const tool = (act, icon, title, line, open, lockKey) => open
    ? `<button class="ptool" data-act="${act}">${icon}<b>${title}</b><small>${line}</small></button>`
    : `<div class="ptool lockedt">${icon}<b>${title}</b><small>${lockKey ? lockLine(lockKey) : line}</small></div>`;
  view(`<header class="top slim"><div class="wrap"><h1>Explore</h1><p>${esc(c.target_name)}${c.dialect ? ` · ${esc(c.dialect)}` : ''}</p></div></header>
  <nav class="xnav" aria-label="Sections">${[['sit', 'var(--c-lagoon)', 'Situations'], ['gram', 'var(--c-teal)', 'Grammar'], ['keys', 'var(--c-ochre)', 'Keys'], ['prac', 'var(--c-mango)', 'Practice']].map(([id, col, t]) => `<a href="#x-${id}" data-act="xjump" data-to="x-${id}" style="--xc:${col}">${t}</a>`).join('')}</nav>
  <div class="wrap pad xwrap">
    ${dialectCard(c)}
    ${zone('sit', 'var(--c-lagoon)', IC.compass, 'Situations', 'Phrases for each part of your life. Tap one to learn it.', sits.length ? `${learnedSits}/${sits.length} discovered` : '', `<div class="paths">
      ${sits.map(x2 => tile(x2.s, x2, PATH_COLORS[x2.i % PATH_COLORS.length])).join('')}
      ${loose.cards.length ? tile({ id: 'none', title: 'From your people', emoji: '🎁' }, loose, 'var(--c-rose)') : ''}
      <button class="path add" data-act="newsit"><span class="pt">${IC.plus}</span><span><h3>New situation</h3><small>Name it, I write it</small></span></button>
    </div>`)}
    ${zone('gram', 'var(--c-teal)', IC.link, 'Grammar', 'How sentences are built, one small step at a time.', path.length ? `step ${gnow ? gIndex(cd, gnow) + 1 : path.length} of ${path.length}` : '', grammarSection(cd))}
    ${zone('keys', 'var(--c-ochre)', IC.key, 'Keys', 'Patterns that unlock many words at once.', isOpen('keys') && keyCount ? `${keyCount} keys` : '', isOpen('keys') ? keysSection(cd) : `<div class="locked">${IC.key}<span><b>Keys that open many words at once</b><small>${lockLine('keys')}</small></span></div>`)}
    ${zone('prac', 'var(--c-mango)', IC.bolt, 'Practice', 'Extra training whenever you want it.', '', `<div class="ptools">
      ${tool('ear', IC.spk, 'Ear training', 'Slow, fast, then with real-life noise', earPool(cd).length >= 4)}
      ${tool('review', IC.repeat, 'Repeat', dueCards(cd).length ? `${plural(dueCards(cd).length, 'phrase')} due` : 'Nothing due now', dueCards(cd).length > 0)}
      ${tool('blitz', IC.bolt, 'Blitz', `60 seconds, as many as you can${S.stats.blitz_best ? ` · best ${S.stats.blitz_best}` : ''}`, isOpen('blitz'), 'blitz')}
      ${tool('rush', IC.mic, 'Speak up', 'Repeat, then say it from memory', isOpen('rush'), 'rush')}
      <a class="ptool" href="#/log">${IC.pen}<b>Log</b><small>What you heard today</small></a>
    </div>`)}
  </div>`, 'explore');
  $$('[data-fig]').forEach(el => figure(el, el.dataset.fig));
  actions.xjump = d => document.getElementById(d.to)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  actions.blitz = () => startBlitz();
  actions.rush = () => startRush();
  actions.ear = () => startEar();
  actions.review = () => startReview();
  actions.newsit = () => go('#/new');
  actions.newkeys = (d, el) => findKeys(c, el);
  actions.bridgekeys = (d, el) => findKeys(c, el, 'bridge');
  actions.planpath = (d, el) => planGrammar(c, el);
  actions.dguide = () => dialectGuide(c);
  actions.dbuild = () => buildDialect(c);
}

// Write what the next sessions need before they are needed, one thing at a time.
const prepared = new Set();
let preparing = false;
const canWrite = () => !S.plan || (S.plan.plan !== 'free' && S.plan.limits?.writes_day > 0);
async function prepareAhead(c, cd) {
  if (!canWrite()) return;
  if (preparing || !navigator.onLine) return;
  preparing = true;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  try {
    await wait(1500);
    const pl = sessionPlan(cd);
    const jobs = [];
    // A region without its dialect guide yet: write it first, so phrases and voices follow its accent.
    if (c.dialect && (c.dialect_for !== c.dialect || !c.dialect_sheet?.words?.length) && !dialectBusy.has(c.id) && !prepared.has(`dia-${c.id}`)) jobs.push(async () => {
      prepared.add(`dia-${c.id}`);
      const row = await q(sb.from('kl_courses').select('dialect,dialect_for,dialect_sheet,localized_for').eq('id', c.id).single()).catch(() => null);
      if (row?.dialect_for === row?.dialect && row?.dialect_sheet?.words?.length) { Object.assign(c, row); if (row.localized_for !== fitKey({ ...c, ...row })) localizeCourse(c); return false; }
      const r = await ai('dialect', { course_id: c.id });
      if (r?.sheet) Object.assign(c, { dialect_sheet: r.sheet, dialect_for: c.dialect });
      if (r?.sheet?.words?.length) localizeCourse(c);
      return true;
    });
    else if (c.dialect && c.dialect_for === c.dialect && c.dialect_sheet?.words?.length && c.localized_for !== fitKey(c) && !prepared.has(`loc-${c.id}`)) { prepared.add(`loc-${c.id}`); localizeCourse(c); }
    // The words of the phrases coming up next.
    const upcoming = [...pl.fresh, ...pl.due].filter(needsWords);
    if (upcoming.length) jobs.push(() => explainLater(upcoming));
    // The grammar step being worked on, and the one after it.
    const path = gPath(cd), g = gCurrent(cd);
    [g, g && path[gIndex(cd, g) + 1]].filter(k => k && !k.filled_at && !prepared.has(k.id)).forEach(k => {
      jobs.push(async () => { prepared.add(k.id); await ai('gstep', { course_id: c.id, key_id: k.id }); return true; });
    });
    // More phrases before the current situation runs out.
    if (pl.sit && pl.sit.cards.length - pl.sit.seen <= 3 && pl.sit.cards.length < 40 && !prepared.has(pl.sit.s.id)) {
      jobs.push(async () => { prepared.add(pl.sit.s.id); await ai('more', { course_id: c.id, scenario_id: pl.sit.s.id }); return true; });
    }
    let changed = false;
    for (const job of jobs) { try { if (await job()) changed = true; } catch (e) { console.warn('prepare', e); } }
    if (changed) { await whenIdle(); await loadCourseData(); }
  } finally { preparing = false; }
}

function storyCard(stories) {
  const last = stories[stories.length - 1];
  const todayDone = stories.some(x => x.story_day === ymd());
  const canUnlock = !todayDone && todayXp() >= goal();
  const n = (last?.story_no || 0) + 1;
  return `<div class="story-card">
    <div class="sh"><span class="lbl">Your story · a mini-series about your life</span></div>
    ${last ? `<button class="ep" data-act="story" data-id="${last.id}"><span class="pt">${IC.book}</span><span><b>Episode ${last.story_no}: ${esc(last.title)}</b><small>${esc(last.scene)}</small></span>${IC.arrow}</button>` : ''}
    ${canUnlock ? `<button class="btn" data-act="unlock">${IC.sparkle} Unlock episode ${n}</button>`
      : todayDone ? `<p class="mut small">Episode ${n} unlocks tomorrow when you reach your goal.</p>`
      : `<p class="mut small">${last ? `Episode ${n}` : 'The first episode'} unlocks when you reach today's goal (${todayXp()}/${goal()} XP).</p>`}
    ${stories.length > 1 ? `<details class="eps"><summary>All episodes</summary>${stories.slice(0, -1).reverse().map(x => `<button class="ep small" data-act="story" data-id="${x.id}"><span class="pt">${IC.book}</span><span><b>${x.story_no}. ${esc(x.title)}</b></span></button>`).join('')}</details>` : ''}
  </div>`;
}
function unlockEpisode(c, el) {
  if (el) { el.disabled = true; el.textContent = 'Writing in the background…'; }
  bgJob({
    kind: 'episode', label: 'your new episode',
    run: job_id => ai('episode', { course_id: c.id, job_id }),
    url: r => `#/story/${r.scenario_id}`,
    after: () => confetti(50),
  }).finally(() => { if (el?.isConnected) { el.disabled = false; el.textContent = 'Unlock episode'; } });
}
function setBadge(n) {
  try { if ('setAppBadge' in navigator) (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {}); } catch { /* not supported */ }
}
const weekXp = () => { let t = 0; for (let i = 0; i < 7; i++) { const d = ymd(-i); t += S.days[d] || 0; if (new Date(d + 'T12:00').getDay() === 1) break; } return t; };

// The week as a picture to share.
async function shareWeek() {
  const c = course();
  const W = 1080, H = 1350, cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const x = cv.getContext('2d');
  x.fillStyle = '#1a7fe8'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#ffffff'; x.textBaseline = 'top';
  const font = (w, px) => `${w} ${px}px ${w >= 700 ? 'Bricolage' : 'Inter'}, system-ui, sans-serif`;
  x.font = font(800, 56); x.fillText('Kinlingo', 90, 90);
  x.font = font(400, 40); x.globalAlpha = .85; x.fillText(`${c.target_name}${c.dialect ? ' · ' + c.dialect : ''}`, 90, 170); x.globalAlpha = 1;
  x.font = font(800, 220); x.fillText(String(weekXp()), 90, 300);
  x.font = font(400, 48); x.fillText('XP this week', 96, 540);
  const rows = [[`${streakOf(S.stats)}`, 'day streak'], [`${learnedCount()}`, 'phrases learned'], [`${knownCount()}`, 'known for good'], [`Level ${level().l}`, level().t]];
  rows.forEach(([a, b], i) => { const y = 700 + i * 130; x.font = font(800, 72); x.fillText(a, 90, y); x.font = font(400, 40); x.globalAlpha = .85; x.fillText(b, 520, y + 18); x.globalAlpha = 1; });
  x.font = font(400, 36); x.globalAlpha = .8; x.fillText('Learn any language with your people', 90, H - 120);
  const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
  const file = new File([blob], 'kinlingo-week.png', { type: 'image/png' });
  localStorage.setItem(`kl.recap.${weekKey()}`, '1');
  if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text: `My week learning ${c.target_name} on Kinlingo` }).catch(() => {});
  else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'kinlingo-week.png'; a.click(); }
  renderHome();
}

function tile(s, st, color) {
  return `<a class="path ${st.mastered ? 'done' : ''}" href="#/s/${s.id}" style="--pc:${color}">
    <span class="pt">${s.id === 'none' ? IC.gift : sitIcon(s)}</span>
    <span><h3>${esc(s.title)}</h3><small><b>${st.mastered ? 'Mastered' : `${st.seen}/${st.cards.length} phrases`}</b></small>
    <span class="pb"><i style="width:${st.cards.length ? (st.seen / st.cards.length) * 100 : 0}%"></i></span>
    <small>${st.next ? `Next: ${esc(st.next.front)}` : st.cards.length ? 'All discovered' : 'Empty'}</small></span></a>`;
}

function welcome(c, sits) {
  localStorage.setItem(`kl.welcome.${c.id}`, '1');
  const hello = langByCode(c.target_lang).hello;
  sfx('open');
  sheet(`<div class="wel"><div class="bigi">${kin('happy')}</div>
    <h2>${esc(hello)} ${esc(firstName(S.profile))}!</h2>
    <p>This is <b>Kinlingo</b>, written for your life. I'm Kin, your chameleon coach: like me, you'll change colour with every language. Your ${esc(c.target_name)} has ${plural(sits.length, 'path')}:</p>
    ${sits.map(x => `<div class="wrow" style="--pc:${PATH_COLORS[x.i % PATH_COLORS.length]}"><span class="pt">${sitIcon(x.s)}</span><span><b>${esc(x.s.title)}</b><small>${plural(x.cards.length, 'phrase')}</small></span></div>`).join('')}
    <p class="mut">Each lesson takes three minutes. Reach your daily goal to grow your streak, and invite your people to record phrases in their voice.</p>
    <button class="btn big" data-close>Start</button></div>`);
}

/* ---------- the dialect guide: what Kinlingo understood, and how people there really speak ---------- */
function dialectCard(c) {
  if (!c?.dialect) return '';
  const sh = c.dialect_for === c.dialect && c.dialect_sheet?.words?.length ? c.dialect_sheet : null;
  if (!sh?.variety) return dialectBusy.has(c.id)
    ? `<div class="dcard">${IC.compass}<span><b>${esc(c.dialect)}</b><small>Writing your dialect guide: the words, sounds and accent of the region. About 30 seconds.</small></span></div>`
    : `<div class="dcard wrapc">${IC.compass}<span><b>${esc(c.dialect)}</b><small>Your dialect guide: the words, sounds and accent people really use there.</small></span><button class="btn alt small" data-act="dbuild">Write it now</button></div>`;
  return `<button class="dcard" data-act="dguide">${IC.compass}<span><b>${esc(sh.variety)}</b><small>${esc(sh.understood)}</small></span><em>Guide</em></button>`;
}
const dialectBusy = new Set();
// After the guide: every phrase already in the course goes into the dialect too (50 per call),
// grammar lessons are rewritten for it, and the voices come back in the region's accent.
const fitKey = c => `${c.dialect || ''}|${c.level || 'beginner'}`;
function localizeCourse(c) {
  if (!c || dialectBusy.has(`loc-${c.id}`)) return;
  dialectBusy.add(`loc-${c.id}`);
  bgJob({ kind: 'localize', course_id: c.id, label: c.dialect ? `Your phrases in the ${c.dialect} way, at your level` : 'Your phrases at your new level', url: '#/explore',
    run: async job_id => {
      let after = '', changed = 0;
      try {
        for (let i = 0; i < 20; i++) {
          const r = await ai('localize', { course_id: c.id, after });
          changed += r?.changed || 0;
          if (!r?.next) break;
          after = r.next;
        }
        c.localized_for = fitKey(c);
        if (job_id) await sb.from('kl_jobs').update({ status: 'done', done_at: new Date().toISOString() }).eq('id', job_id);
        return { changed };
      } finally { dialectBusy.delete(`loc-${c.id}`); }
    },
    after: r => toast(r?.changed ? `${plural(r.changed, 'phrase')} adjusted.` : 'Your phrases already fit.') });
}
function buildDialect(c) {
  if (dialectBusy.has(c.id)) return;
  dialectBusy.add(c.id);
  if (location.hash === '#/explore') route();
  bgJob({ kind: 'dialect', course_id: c.id, label: 'Your dialect guide', url: '#/explore',
    run: async job_id => { try { return await ai('dialect', { course_id: c.id, job_id }); } finally { dialectBusy.delete(c.id); } },
    after: r => { if (r?.sheet) Object.assign(c, { dialect_sheet: r.sheet, dialect_for: c.dialect }); if (location.hash === '#/explore') route(); if (r?.sheet?.words?.length) localizeCourse(c); } });
}
async function hearText(text, el) {
  try { el?.classList.add('busy'); const d = await textVoice(S.courseId, text); await new Audio(d.url).play(); }
  catch (e) { speak({ front: text }); } finally { el?.classList.remove('busy'); }
}
function dialectGuide() { go('#/dialect'); }
const whole = t => { t = String(t || ''); if (/[.!?»"]$/.test(t.trim())) return t; const i = Math.max(t.lastIndexOf('. '), t.lastIndexOf('! '), t.lastIndexOf('? ')); return i > 40 ? t.slice(0, i + 1) : t; };
// The dialect guide: a page of its own. What Kinlingo understood, then the words, expressions, sounds,
// grammar and pitfalls of the region, each in its own tab, every word tappable to hear it.
let dTab = 'words';
async function renderDialect() {
  await ensureCourseData();
  const c = course();
  const sh = c?.dialect_sheet;
  if (!c?.dialect || !sh?.words?.length) return go('#/explore');
  const KIND = { regional_variety: `${c.target_name} as spoken there`, separate_language: 'A language of its own', accent_mostly: 'Mostly an accent' };
  const tabs = [['words', 'Words', sh.words.length], ['expr', 'Expressions', sh.expressions?.length], ['sounds', 'Sounds', sh.sounds?.length], ['grammar', 'Grammar', sh.grammar?.length], ['avoid', 'Pitfalls', sh.avoid?.length]].filter(t => t[2]);
  if (!tabs.some(t => t[0] === dTab)) dTab = 'words';
  const row = (local, sub, meaning, use) => `<button class="drow" data-say="${esc(local)}"><span class="dl"><b lang="${esc(c.target_lang)}">${esc(local)}</b>${sub ? `<small>= ${esc(sub)}</small>` : ''}</span><span class="dm">${esc(meaning)}${use ? `<em>${esc(use)}</em>` : ''}</span><span class="dsp">${IC.spk}</span></button>`;
  const note = (icon, items) => `<ul class="dnotes">${items.map(x => `<li>${icon}<span>${esc(x)}</span></li>`).join('')}</ul>`;
  const body = {
    words: () => `<div class="dlist2">${sh.words.map(w => row(w.local, w.standard, w.meaning, w.use)).join('')}</div>`,
    expr: () => `<div class="dlist2">${sh.expressions.map(w => row(w.local, '', w.meaning, w.use)).join('')}</div>`,
    sounds: () => note(IC.spk, sh.sounds),
    grammar: () => note(IC.link, sh.grammar),
    avoid: () => note(IC.x, sh.avoid),
  };
  view(`<header class="top slim"><div class="wrap"><a class="link back" href="#/explore">${IC.back} Explore</a><h1>Your dialect</h1></div></header>
  <div class="wrap pad dpage">
    <section class="dhero">
      <span class="dico">${IC.compass}</span>
      <div><small>${esc(KIND[sh.kind] || KIND.regional_variety)}${sh.confidence === 'low' ? ' · little documented' : ''}</small>
      <h2>${esc(sh.variety)}</h2></div>
      <p class="dclamp" data-act="dmore">${esc(sh.understood)}</p>
    </section>
    <nav class="dtabs" role="tablist">${tabs.map(([k, l, n]) => `<button role="tab" aria-selected="${k === dTab}" data-act="dtab" data-k="${k}">${l}<small>${n}</small></button>`).join('')}</nav>
    <div class="dbody">${body[dTab]()}</div>
    ${sh.density || sh.writing ? `<details class="dalt2"><summary>How locals use it</summary>${sh.density ? `<p><b>How often.</b> ${esc(whole(sh.density))}</p>` : ''}${sh.writing ? `<p><b>How it's written.</b> ${esc(whole(sh.writing))}</p>` : ''}</details>` : ''}
    ${sh.alternatives?.length ? `<details class="dalt2"><summary>Not the variety you meant?</summary><p class="mut small">Pick the right one: the guide, your phrases and the voice follow it.</p>${sh.alternatives.map(a => `<button class="drow2" data-alt="${esc(a)}"><span>${esc(a)}</span>${IC.arrow}</button>`).join('')}</details>` : ''}
  </div>`, 'explore');
  const bindSay = () => $$('.dpage [data-say]').forEach(b => (b.onclick = () => hearText(b.dataset.say, b)));
  bindSay();
  $$('[data-alt]').forEach(b => (b.onclick = async () => {
    Object.assign(c, await q(sb.from('kl_courses').update({ dialect: b.dataset.alt }).eq('id', c.id).select().single()));
    go('#/explore');
    buildDialect(c);
  }));
  // switching tabs changes only the list: the page stays where it is
  actions.dtab = d => {
    dTab = d.k;
    $$('.dtabs [role=tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.k === dTab)));
    $('.dbody').innerHTML = body[dTab]();
    bindSay();
    const t = $('.dtabs');
    if (t.getBoundingClientRect().top < 0) t.scrollIntoView({ block: 'start' });
    sfx('tap');
  };
  actions.dmore = (d, el) => el.classList.toggle('open');
}

/* ---------- one language: edit, switch, change, delete ---------- */
async function dropCourse(c) {
  await q(sb.from('kl_courses').delete().eq('id', c.id));
  try { localStorage.removeItem(`kl.cd.${c.id}`); } catch { /* none */ }
  delete homeCache[c.id];
  if (S.cd?.courseId === c.id) S.cd = null;
  if (S.courseId === c.id) { S.courseId = null; localStorage.removeItem('kl.course'); }
}
async function renderCourse(id) {
  const c = S.courses.find(x => x.id === id);
  if (!c) return go('#/me');
  const L = langByCode(c.target_lang);
  const base = BASE_LANGS.map(b => `<option value="${b}" ${b === c.base_lang ? 'selected' : ''}>${esc(langByCode(b).name)}</option>`).join('');
  const now = c.id === S.courseId;
  view(`<header class="top slim"><div class="wrap"><a class="link back" href="#/me">${IC.back || '‹'} You</a><h1>${esc(c.target_name)}</h1><p>${now ? 'You are learning this one now.' : 'Not the language you are learning right now.'}</p></div></header>
  <div class="wrap pad">
    ${now ? '' : `<button class="btn big cta" data-act="use">Learn ${esc(c.target_name)} now</button>`}
    <form data-form="course" class="plan stack"><h3>Settings</h3>
      <label><span>Dialect or region <span class="mut">(optional)</span></span><input name="dialect" list="cdialects" value="${esc(c.dialect || '')}" placeholder="e.g. Zürich, Québec, Andalusia"><datalist id="cdialects">${(L.dialects || []).map(d => `<option value="${esc(d)}">`).join('')}</datalist></label>
      <label>Meanings shown in<select name="base">${base}</select></label>
      <label>Level<select name="level">${Object.entries(LEVEL_LABELS).map(([v, l]) => `<option value="${v}" ${v === c.level ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label>Your life<textarea name="context" rows="5">${esc(c.context || '')}</textarea></label>
      <p class="mut small">New phrases follow these settings. When you change the level or the region, the phrases you have are adjusted too (not the ones recorded by your people or written by you).</p>
      <button class="btn alt" type="submit">Save</button></form>
    ${dialectCard(c)}
    <div class="plan stack"><h3>Change the language</h3>
      <p class="mut small">Learn another language instead of ${esc(c.target_name)}. I keep your life story and level and write a new course.</p>
      <a class="btn alt" href="#/start/replace/${c.id}">${IC.swap || IC.arrow} Change to another language</a></div>
    <div class="plan stack danger-zone"><h3>Delete</h3>
      <p class="mut small">Removes ${esc(c.target_name)} with its phrases, progress and recordings.</p>
      <button class="btn danger" data-act="del">Delete ${esc(c.target_name)}</button></div>
  </div>`, 'me');
  forms.course = async f => {
    const was = c.dialect || '', wasLevel = c.level;
    Object.assign(c, await q(sb.from('kl_courses').update({ dialect: (f.dialect || '').trim(), base_lang: f.base, level: f.level, context: f.context.trim() }).eq('id', c.id).select().single()));
    sfx('coin');
    if (c.dialect && c.dialect !== was) buildDialect(c);
    else if (c.level !== wasLevel) localizeCourse(c);
    else toast('Saved. New phrases will follow it.');
    renderCourse(id);
  };
  actions.dguide = () => dialectGuide(c);
  actions.dbuild = () => buildDialect(c);
  actions.use = () => { S.courseId = c.id; localStorage.setItem('kl.course', c.id); S.cd = null; toast(`Now learning ${c.target_name}`); go('#/today'); };
  actions.del = () => {
    const n = S.cd?.courseId === c.id ? S.cd.cards.length : null;
    const { el, close } = sheet(`<div class="stack">
      <div class="greet small">${kin('sad')}<div class="bub">Delete ${esc(c.target_name)}? ${n ? `Your ${plural(n, 'phrase')}, ` : 'Its phrases, '}progress and recordings go with it. This can't be undone.</div></div>
      <button class="btn danger" id="delok">Delete ${esc(c.target_name)}</button>
      <button class="btn alt" data-close>Keep it</button></div>`);
    el.querySelector('#delok').onclick = async () => {
      const b = el.querySelector('#delok'); b.disabled = true; b.textContent = 'Deleting…';
      try {
        await dropCourse(c);
        await loadCourses();
        close();
        toast(`${c.target_name} deleted.`);
        go(S.courses.length ? '#/me' : '#/start');
      } catch (e) { b.disabled = false; b.textContent = `Delete ${c.target_name}`; fail(e); }
    };
  };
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

// New situation: pick or name it, say who you talk to and what you need there, and the phrases are written for exactly that.
const SIT_IDEAS = [
  ['At the doctor', 'Explain where it hurts, understand the advice, book the next appointment'],
  ['At the pharmacy', 'Ask for something for a cold, understand how to take it'],
  ['Calling the landlord', 'Report something broken, agree on a time for the repair'],
  ['Visiting a flat', 'Ask about the rent, the deposit and when it is free'],
  ['Dinner with friends', 'Order, talk about the week, split the bill'],
  ['Meeting the neighbours', 'Introduce myself, small talk on the stairs, ask a favour'],
  ['At the hairdresser', 'Say what cut I want, react to questions while they cut'],
  ['Job interview', 'Present myself, talk about my experience, ask about the team'],
  ['Small talk at a party', 'Introduce myself, ask what people do, keep the talk going'],
  ['At the train station', 'Buy a ticket, ask about the platform and delays'],
  ['Shopping for clothes', 'Ask for a size, try things on, return something'],
  ['At the bank or post office', 'Open an account, send a parcel, ask about fees'],
  ['At the gym', 'Sign up, ask how a machine works, chat in the changing room'],
  ["At my kid's school", 'Talk to the teacher, understand messages from the school'],
];
const SIT_WITH = [['staff', 'Staff or strangers', 'formal'], ['friends', 'Friends or colleagues', 'informal'], ['family', 'Family or partner', 'close'], ['mix', 'A bit of everything', '']];
async function renderNewSituation() {
  const c = course();
  const cd = await ensureCourseData();
  const have = new Set(situations(cd).map(x => x.title.toLowerCase()));
  const ideas = SIT_IDEAS.filter(([t]) => !have.has(t.toLowerCase()));
  const st = { title: '', goal: '', with: '' , hint: '' };
  const icon = t => sitIcon({ title: t });
  const step1 = () => {
    view(`<div class="wrap pad nsit"><a class="back" href="#/explore">${IC.back} Explore</a>
      <div class="nsteps"><i class="on"></i><i></i><i></i></div>
      <h1>Where do you need ${esc(c.target_name)}?</h1>
      <p class="mut">Pick one or name your own. Every phrase will be for that moment only.</p>
      <form data-form="nsname" class="nsown"><span class="nsico" id="nsico">${IC.pin}</span><input name="title" required maxlength="60" placeholder="Or name your own" aria-label="Your own situation" value="${esc(st.title)}"><button class="btn small" type="submit" aria-label="Next">${IC.arrow}</button></form>
      <div class="nsideas">${ideas.map(([t], k) => `<button class="nsidea" data-act="nspick" data-k="${SIT_IDEAS.findIndex(x => x[0] === t)}" style="--c:${PATH_COLORS[k % PATH_COLORS.length]}"><span>${icon(t)}</span><b>${esc(t)}</b></button>`).join('')}</div>
    </div>`, 'explore');
    const inp = $('input[name=title]');
    inp.oninput = () => { $('#nsico').innerHTML = icon(inp.value); };
    forms.nsname = f => { st.title = f.title.trim(); st.hint = ''; if (st.title) step2(); };
    actions.nspick = d => { const [t, h] = SIT_IDEAS[+d.k]; st.title = t; st.hint = h; sfx('tap'); step2(); };
  };
  const step2 = () => {
    view(`<div class="wrap pad nsit"><button class="back" data-act="nsback">${IC.back} Back</button>
      <div class="nsteps"><i class="on"></i><i class="on"></i><i></i></div>
      <div class="nshead"><span class="nsico big">${icon(st.title)}</span><h1>${esc(st.title)}</h1></div>
      <form data-form="nsbrief" class="stack">
        <fieldset class="nswith"><legend>Who will you talk to there?</legend>
          ${SIT_WITH.map(([v, l, r]) => `<label class="pick"><input type="radio" name="with" value="${v}" ${st.with === v ? 'checked' : ''}><span>${esc(l)}${r ? `<small>${r}</small>` : ''}</span></label>`).join('')}
        </fieldset>
        <label>What do you want to manage there? <small class="mut">optional</small>
          <textarea name="goal" rows="3" maxlength="240" placeholder="${esc(st.hint || 'e.g. what you need to ask, explain or understand')}">${esc(st.goal)}</textarea></label>
        <button class="btn big cta" type="submit">${IC.sparkle} Write my 10 phrases</button>
      </form>
    </div>`, 'explore');
    actions.nsback = () => step1();
    forms.nsbrief = f => { st.with = f.with || ''; st.goal = f.goal.trim(); write(); };
  };
  const write = () => {
    const w = SIT_WITH.find(x => x[0] === st.with);
    const brief = [w ? `They will talk to: ${w[1].toLowerCase()}${w[2] ? ` (${w[2]})` : ''}.` : '', st.goal ? `What they want to manage: ${st.goal}` : st.hint ? `Typical goals: ${st.hint}.` : ''].filter(Boolean).join(' ');
    const title = st.title;
    bgJob({
      kind: 'situation', label: `10 phrases for ${title}`,
      run: job_id => ai('situation', { course_id: c.id, title, brief, job_id }),
      url: r => `#/s/${r.scenario_id}`,
    });
    go('#/explore');
  };
  step1();
}

/* ---------- playing ---------- */
function startLesson(scenarioId) {
  const cd = S.cd;
  const inSit = cd.cards.filter(x => x.status === 'active' && x.front.trim() && (scenarioId === 'none' ? !x.scenario_id : x.scenario_id === scenarioId));
  const fresh = inSit.filter(x => !cd.states.get(x.id)).slice(0, 5);
  const dueHere = dueCards(cd).filter(x => inSit.includes(x));
  const due = [...dueHere, ...dueCards(cd).filter(x => !inSit.includes(x))].slice(0, fresh.length ? 3 : 8);
  const s = cd.scenarios.find(x => x.id === scenarioId);
  const title = s ? s.title : 'From your people';
  const g = gCurrent(cd);
  const drills = g?.filled_at ? gapQuestions(g).sort(() => Math.random() - 0.5).slice(0, 2) : [];
  if (!fresh.length && !due.length) return runRound('review', title, [...buildReview(shuffle(inSit).slice(0, 8), cd.cards), ...drills], scenarioId);
  runRound('lesson', title, [...buildLesson(fresh, due, cd.cards), ...drills], scenarioId);
}
function startReview() {
  const cd = S.cd;
  const due = dueCards(cd).slice(0, 15);
  if (!due.length) return toast('Nothing to repeat right now.');
  runRound('review', 'Memory', buildReview(due, cd.cards));
}
function startRush() {
  const cd = S.cd;
  const seen = cd.cards.filter(x => x.status === 'active' && x.back && cd.states.get(x.id));
  const mine = seen.filter(x => /^you say this/i.test(x.note));
  const pool = mine.length >= 5 ? mine : seen;
  if (pool.length < 3) return toast('Learn a few phrases first.');
  runRound('rush', 'Morning rush', buildRush(pool, id => cd.states.get(id)));
}
function startBlitz() {
  const cd = S.cd;
  const pool = cd.cards.filter(x => x.status === 'active' && x.back && cd.states.get(x.id));
  if (pool.length < 4) { S.duel = null; return toast('Learn a few phrases first.'); }
  runRound('blitz', S.duel ? 'Blitz duel' : 'Blitz', buildBlitz(pool, cd.cards));
}

let snapT = null;
function runRound(mode, title, questions, scenarioId, keyId) {
  const c = course();
  const cd = S.cd;
  const graded = new Set(), logged = new Set();
  const L0 = level();
  tabs.hidden = true;
  const idx = cd.scenarios.findIndex(x => x.id === scenarioId);
  prefetchVoices([...new Map(questions.map(x => [x.card.id, x.card])).values()]);
  // grammar and key examples: ask for their natural voices now, so they are ready when tapped
  const keyTexts = [...new Set([...questions.filter(x => x.card && isKeyCard(x.card)).map(x => x.card.front), ...questions.flatMap(x => [...String(x.html || '').matchAll(/data-text="([^"]+)"/g)].map(m => m[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&#39;/g, "'")))])].filter(Boolean).slice(0, 14);
  keyTexts.forEach((t, i) => setTimeout(() => keyVoiceUrl({ id: 'k:pre', front: t }), i * 150));
  play(main, {
    judge: (card, heard) => judgeSpeech(course()?.id, card.front, card.back, heard),
    mode, title, questions,
    color: idx >= 0 ? PATH_COLORS[idx % PATH_COLORS.length] : 'var(--brand)',
    speak, voiceName,
    peek: mode === 'key' && cd.keys.find(x => x.id === keyId)?.step != null ? () => { const k = cd.keys.find(x => x.id === keyId); bindSay(sheet(`<div class="stack gsheet" style="--tc:${TOPIC_C[topicOf(k)]}"><h2>${esc(k.title)}</h2>${pointsHTML(k.rule, k)}${gTable(k)}<button class="btn" data-close>Back to the exercise</button></div>`).el); } : null,
    srLang: (() => { const t = langByCode(c.target_lang).tts; return t === 'de-CH' ? 'de-CH' : t; })(),
    onAnswer: (card, ok, info = {}) => {
      if (mode === 'blitz' || isKeyCard(card)) return;
      if (!ok && !info.retry && !logged.has(card.id)) { logged.add(card.id); logMistake(c.id, card, info); }
      if (info.retry || graded.has(card.id)) return;
      graded.add(card.id);
      const prev = cd.states.get(card.id);
      const row = { card_id: card.id, user_id: me(), ...schedule(prev, ok ? 3 : 1), ...mistakeState(prev, ok) };
      cd.states.set(card.id, row);
      sb.from('kl_card_state').upsert(row).then(({ error }) => error && console.error(error));
      clearTimeout(snapT); snapT = setTimeout(saveSnapshot, 800);
      sb.from('kl_reviews').insert({ user_id: me(), course_id: c.id, card_id: card.id, grade: ok ? 3 : 1 }).then(({ error }) => error && console.error(error));
    },
    onQuit: () => { S.duel = null; go('#/today'); },
    onDone: async res => {
      const st = S.stats;
      st.rounds += 1;
      if (res.perfect) st.perfect += 1;
      st.best_combo = Math.max(st.best_combo, res.best);
      if (mode === 'blitz') st.blitz_best = Math.max(st.blitz_best, res.ok);
      if (mode === 'session') localStorage.setItem(`kl.sess.${ymd()}`, String(sessionsToday() + 1));
      if (mode === 'key' && keyId) {
        const prev = cd.keyStates.get(keyId);
        const kk = cd.keys.find(x => x.id === keyId);
        const pct = res.n ? Math.round((res.ok / res.n) * 100) : 0;
        // a grammar step: Kin gets to the next block when it is passed, and climbs the tree afterwards
        if (kk?.step != null) {
          const passed = pct >= 60, first = passed && (prev?.best || 0) < 60, i = gIndex(cd, kk);
          res.leap = { left: i + 1, right: i + 2, cl: TOPIC_C[topicOf(kk)], cr: TOPIC_C[topicOf(gPath(cd)[i + 1] || kk)], passed };
          if (first) S.climb = { from: kk.id, mode: leapMode(res), tugs: 2 + (res.n - res.ok) };
        }
        if (kk?.step != null && pct >= 60 && (prev?.best || 0) < 60) {
          const nx = gPath(cd).find(x => x.step > kk.step && !gDone(cd, x));
          setTimeout(() => toast(nx ? `Step done. Next: ${nx.title}. Your new phrases will practise it.` : 'Step done.'), 400);
        }
        if (!prev && kk?.kind === 'bridge') setTimeout(() => toast(`+${(kk.pairs || []).length} words decoded`), 400);
        const row = { user_id: me(), key_id: keyId, rounds: (prev?.rounds || 0) + 1, best: Math.max(prev?.best || 0, res.n ? Math.round((res.ok / res.n) * 100) : 0), updated_at: new Date().toISOString() };
        cd.keyStates.set(keyId, row);
        sb.from('kl_key_state').upsert(row).then(({ error }) => error && console.error(error));
      }
      let challengeWon = null, duelMsg = null;
      if (mode === 'blitz' && S.duel) duelMsg = await finishDuel(res).catch(e => { console.error(e); return null; });
      else if (mode === 'blitz') {
        const open = await q(sb.from('kl_challenges').select('*').eq('to_user', me()).eq('status', 'open').gte('deadline', new Date().toISOString())).catch(() => []);
        const ch = open.find(x => res.ok >= x.target);
        if (ch) {
          await q(sb.from('kl_challenges').update({ status: 'won', result: res.ok }).eq('id', ch.id)).catch(() => {});
          res.xp += 30;
          challengeWon = ch;
        }
      }
      const reached = gain(res.xp);
      const badges = newBadges();
      const L1 = level();
      if (challengeWon) toast(`Challenge won against ${firstName(personById(challengeWon.from_user))}: +30 XP`);
      if (duelMsg) setTimeout(() => toast(duelMsg), 600);
      done(mode, res, () => {
        const queue = [];
        if (L1.l > L0.l) queue.push(next => levelUp(L1, next));
        if (reached) queue.push(next => chest(next));
        badges.forEach(b => queue.push(next => badgeSheet(b, next)));
        const runQueue = () => { const f = queue.shift(); if (f) f(runQueue); else go(S.climb ? '#/grammar' : mode === 'key' && keyId ? `#/k/${keyId}` : '#/today'); };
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
  const fixN = [...(res.wrong || [])].filter(id => (S.cd?.states.get(id)?.fix_left || 0) > 0).length;
  const lp = res.leap || {}, how = leapMode(res, lp.passed !== false), slips = (res.n || res.ok) - res.ok;
  const cap = { fast: slips ? `${res.best} in a row. Kin flies across.` : 'Not one mistake. Kin flies across.', steady: 'Kin swings across.', slow: `${plural(slips, 'mistake')}. It takes Kin a few pulls.`, miss: 'The next branch opens at 60%. Kin tries again with you.' }[how];
  view(`<div class="wrap done">
    ${res.ok || lp.passed === false ? `${leapStage({ ...lp, shut: how === 'miss' })}<p class="leapcap">${cap}</p>` : `<div class="bigi">${kin('sad')}</div>`}
    <p class="kick">${mode === 'blitz' ? 'Time is up' : res.perfect ? 'Perfect round' : 'Round complete'}</p>
    <h1>+<span id="xpn">0</span> XP</h1>
    ${res.perfect ? '<p class="mut">+10 XP bonus for a flawless round</p>' : ''}
    <div class="stats">
      <div><b>${mode === 'blitz' ? res.ok : `${acc}%`}</b><span>${mode === 'blitz' ? 'right answers' : 'accuracy'}</span></div>
      <div><b>${res.best}</b><span>best combo</span></div>
      <div><b>${Math.max(1, Math.round(res.secs / 60))}′</b><span>minutes</span></div>
    </div>
    ${mode !== 'blitz' ? moreNudge(acc) : ''}
    ${fixN && mode !== 'blitz' ? `<p class="fixnote">${IC.target} ${plural(fixN, 'phrase')} to fix. ${fixN === 1 ? 'It comes' : 'They come'} back in your next sessions until you get ${fixN === 1 ? 'it' : 'them'} right ${FIX_ROUNDS} times.</p>` : ''}
    <div class="ringbar" ${S.user ? '' : 'hidden'}><span>Today</span><span class="pb"><i style="width:${Math.min(100, (todayXp() / goal()) * 100)}%"></i></span><span>${todayXp()}/${goal()} XP</span></div>
    <button class="btn big" id="cont">Continue</button>
  </div>`, null);
  countUp($('#xpn'), res.xp, 0, 900);
  $('#cont').onclick = cont;
  const stage = $('.leapstage');
  if (stage) runLeap(stage, how, 2 + slips, 380);
}
function levelUp(L, next) {
  sfx('lvl'); confetti(70);
  sheet(`<div class="cel"><div class="bigi">${kin('happy')}</div><p class="kick">Level up</p><h2>Level ${L.l} · ${esc(L.t)}</h2><p>${L.left} XP to the next level. Weiter so.</p><button class="btn" data-close>Super</button></div>`, next);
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
    const rare = Math.random() < 0.1;
    const b = rare ? 50 + 10 * Math.floor(Math.random() * 6) : [10, 10, 15, 15, 20, 25, 30][Math.floor(Math.random() * 7)];
    st.chest_day = ymd();
    gain(b);
    saveStats().catch(fail);
    const ch = $('#chestb', el);
    ch.classList.remove('shake'); ch.classList.add('open');
    sfx('open'); confetti(50);
    $('#chestr', el).textContent = rare ? `Rare chest! +${b} bonus XP` : `+${b} bonus XP`;
    if (rare) confetti(90);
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
  const color = idx >= 0 ? PATH_COLORS[idx % PATH_COLORS.length] : '#c2417a';
  view(`<div class="wrap pad">
    <a class="back" href="#/today">${IC.back} Back</a>
    <div class="uhead" style="--pc:${color}">
      <small>${st.mastered ? 'Mastered' : `${st.seen}/${st.cards.length} discovered · ${st.known} known`}</small>
      <h1>${esc(s ? s.title : 'From your people')}</h1>
      <span class="pt">${s ? sitIcon(s) : IC.gift}</span>
    </div>
    <button class="btn big cta" data-act="go" ${st.cards.length ? '' : 'disabled'}>${st.next ? 'Start lesson' : 'Practise this situation'}</button>
    <div class="row2">
      ${s ? `<button class="btn alt" data-act="more">${IC.sparkle} Write 8 more</button>` : ''}
      <a class="btn alt" href="#/ask">${IC.mic} Ask for voices</a>
    </div>
    <h2 class="sec">In this situation · tap to hear</h2>
    <div class="keys">${st.cards.map(x => phraseRow(x, cd)).join('') || '<p class="mut">No phrases yet.</p>'}</div>
    <div class="row2"><a class="btn alt" href="#/add/${id}">${IC.plus} Add your own</a>
    ${s ? `<button class="btn alt" data-act="editsit">${IC.pen} Edit situation</button>` : ''}</div>
    ${s ? '<button class="link danger" data-act="delscen">Delete this situation</button>' : ''}
  </div>`, 'today');
  actions.go = () => startLesson(id);
  explainLater(st.cards, () => location.hash === `#/s/${id}` && renderSituation(id));
  actions.say = d => speak(cd.cards.find(x => x.id === d.id));
  actions.edit = d => editSheet(d.id);
  actions.more = () => {
    const sit = cd.scenarios.find(x => x.id === id);
    bgJob({
      kind: 'more', label: `8 more phrases for ${sit?.title || 'this situation'}`,
      run: job_id => ai('more', { course_id: cd.courseId, scenario_id: id, job_id }),
      url: `#/s/${id}`,
      after: () => { if (location.hash === `#/s/${id}`) renderSituation(id); },
    });
  };
  actions.editsit = () => editSituation(s, cd);
  actions.delscen = async () => {
    if (!confirm(`Delete "${s.title}"? Its phrases stay in your course, under "From your people".`)) return;
    $('#ov').hidden = true;
    await q(sb.from('kl_scenarios').delete().eq('id', id));
    await loadCourseData();
    go('#/today');
  };
}
// Edit a situation: its name, who you talk to there, what you need. Phrases you haven't started can
// be rewritten to fit; phrases you learned, wrote yourself or got from your people always stay.
function editSituation(s, cd) {
  const scene = String(s.scene || '');
  const was = { title: s.title, with: (SIT_WITH.find(([, l]) => scene.toLowerCase().includes(`talk to: ${l.toLowerCase()}`)) || [''])[0], goal: (scene.match(/What they want to manage: (.*)$/) || ['', ''])[1].trim() };
  const fresh = cd.cards.filter(x => x.scenario_id === s.id && x.source === 'ai' && !cd.states.get(x.id));
  const { el, close } = sheet(`<form data-form="editsit" class="stack esit"><h2>Edit situation</h2>
    <label>Name<span class="nsown"><span class="nsico" id="esico">${sitIcon(s)}</span><input name="title" required maxlength="60" value="${esc(s.title)}"></span></label>
    <fieldset class="nswith"><legend>Who do you talk to there?</legend>
      ${SIT_WITH.map(([v, l, r]) => `<label class="pick"><input type="radio" name="with" value="${v}" ${was.with === v ? 'checked' : ''}><span>${esc(l)}${r ? `<small>${r}</small>` : ''}</span></label>`).join('')}
    </fieldset>
    <label>What do you want to manage there? <small class="mut">optional</small>
      <textarea name="goal" rows="3" maxlength="240" placeholder="e.g. what you need to ask, explain or understand">${esc(was.goal)}</textarea></label>
    ${fresh.length ? `<label class="pick esre"><input type="checkbox" name="rewrite"><span>Rewrite the ${plural(fresh.length, 'phrase')} you haven't started so they fit<small>Phrases you learned, wrote yourself or got from your people stay.</small></span></label>` : ''}
    <button class="btn cta" type="submit">Save</button>
    <button class="btn alt" type="button" data-close>Cancel</button>
    <button class="link danger" type="button" data-act="delscen">Delete this situation</button></form>`);
  const inp = $('input[name=title]', el), re = $('input[name=rewrite]', el);
  inp.oninput = () => { $('#esico', el).innerHTML = sitIcon({ title: inp.value }); };
  // changing what the situation is about suggests rewriting what hasn't been started
  if (re) $$('input[name=with], textarea[name=goal], input[name=title]', el).forEach(x => x.addEventListener('input', () => { re.checked = true; }));
  forms.editsit = async f => {
    const title = f.title.trim() || s.title, w = SIT_WITH.find(x => x[0] === f.with), goal = f.goal.trim();
    const brief = [w ? `They will talk to: ${w[1].toLowerCase()}${w[2] ? ` (${w[2]})` : ''}.` : '', goal ? `What they want to manage: ${goal}` : ''].filter(Boolean).join(' ');
    await q(sb.from('kl_scenarios').update({ title, scene: brief || null }).eq('id', s.id));
    close();
    if (f.rewrite && fresh.length) {
      await q(sb.from('kl_cards').delete().in('id', fresh.map(x => x.id)));
      await loadCourseData();
      renderSituation(s.id);
      bgJob({ kind: 'more', label: `New phrases for ${title}`,
        // as many new phrases as were replaced: 8 per writing
        run: async job_id => { if (fresh.length > 8) await ai('more', { course_id: cd.courseId, scenario_id: s.id }); return ai('more', { course_id: cd.courseId, scenario_id: s.id, job_id }); }, url: `#/s/${s.id}`,
        after: () => { if (location.hash === `#/s/${s.id}`) renderSituation(s.id); } });
    } else {
      sfx('coin'); toast('Saved. New phrases will follow it.');
      await loadCourseData(); renderSituation(s.id);
    }
  };
}
function phraseRow(x, cd) {
  const st = cd.states.get(x.id);
  const lv = !st ? 0 : isKnown(st) ? 3 : st.interval_days >= 1 ? 2 : 1;
  const recs = cd.recs.get(x.id) || [];
  const by = x.source === 'kin' && x.created_by !== me() ? personById(x.created_by) : null;
  return `<div class="key">
    <button class="kb" data-act="say" data-id="${x.id}"><span class="lv">${[1, 2, 3].map(i => `<i class="${i <= lv ? 'on' : ''}"></i>`).join('')}</span>
      <span class="kt"><b>${esc(x.front)}</b><span class="ex">${esc(x.back)}</span>${wordsHtml(x, true)}${x.gtitle ? `<span class="gchip sm">${IC.link}${esc(x.gtitle)}</span>` : ''}
      ${recs.length ? `<span class="cv">${IC.heart} ${recs.map(r => esc(firstName(personById(r.recorder)))).join(', ')}</span>` : ''}
      ${by ? `<span class="cv">from ${esc(firstName(by))}</span>` : ''}</span>${IC.spk}</button>
    <button class="ib edit" data-act="edit" data-id="${x.id}" aria-label="Edit">${IC.pen}</button></div>`;
}
const scenarioOptions = (cd, selected) => `<option value="">From your people / unsorted</option>` + situations(cd).map(s => `<option value="${s.id}" ${s.id === selected ? 'selected' : ''}>${esc(s.title)}</option>`).join('');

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
    ${window.SpeechRecognition || window.webkitSpeechRecognition ? `<button class="btn alt" data-act="listen">${IC.mic} Listen and write it down for me</button>` : ''}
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
  function fillLog() {
    go('#/today');
    bgJob({
      kind: 'fill', label: 'the phrases you heard',
      run: job_id => ai('fill', { course_id: cd.courseId, job_id }),
      url: '#/today',
      after: r => toast(`${plural(r.filled, 'phrase')} corrected, translated and added to your next lesson.`),
    });
  }
  actions.listen = (d, el) => {
    const SRx = window.SpeechRecognition || window.webkitSpeechRecognition;
    const r = new SRx();
    const t = langByCode(course().target_lang).tts;
    r.lang = t || 'en-GB';
    r.interimResults = false;
    el.innerHTML = `${IC.mic} Listening… say it the way you heard it`;
    el.classList.add('on');
    r.onresult = ev => {
      const said = ev.results[0][0].transcript;
      const ta = $('textarea[name=lines]');
      ta.value = (ta.value.trim() ? ta.value.trim() + '\n' : '') + said;
    };
    r.onend = () => { micMode(false); el.innerHTML = `${IC.mic} Listen and write it down for me`; el.classList.remove('on'); };
    r.onerror = () => toast('I could not hear anything. Try again closer to the phone.');
    micMode(true);
    r.start();
  };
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
    micMode(true);
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { micMode(false); throw new Error(e?.name === 'NotAllowedError' ? 'Allow the microphone for Kinlingo, then tap Record again.' : 'The microphone could not start. Tap Record again.'); }
    const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'].find(m => MediaRecorder.isTypeSupported(m)) || '';
    const mr = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    const chunks = [];
    mr.ondataavailable = e => e.data.size && chunks.push(e.data);
    mr.onstop = () => {
      stream.getTracks().forEach(t => t.stop());
      micMode(false);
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
    <div class="greet">${kin('happy')}<div class="bub">Read each phrase the way you'd say it at home. Two seconds is plenty. +3 XP each.</div></div>
    ${[...by.entries()].map(([pid, list]) => {
      const p = personById(pid);
      return `<h2 class="sec who">${avatar(p, 'sm')} For ${esc(firstName(p))}</h2>
        <div class="keys">${list.map(r => `<div class="mission" id="r-${r.card_id}"><b class="big">${esc(r.kl_cards.front)}</b><span class="lbl">${esc(r.kl_cards.back)}</span><div data-rec="${r.card_id}">${recorderHtml(r.card_id)}</div></div>`).join('')}</div>`;
    }).join('') || '<p class="mut">No requests right now.</p>'}
  </div>`, 'people');
  bindRecorder(id => $(`#r-${id}`)?.remove());
}

/* ---------- story episodes ---------- */
async function renderStory(id) {
  loading();
  const cd = await ensureCourseData();
  const ep = cd.scenarios.find(x => x.id === id);
  if (!ep) return go('#/today');
  const lines = cd.cards.filter(x => x.scenario_id === id).sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));
  const cast = {};
  const colors = ['#1f6fd1', '#c8102e', '#b5651d', '#6a4fc9', '#0e8a8a', '#d93a72'];
  lines.forEach(l => { const sp = l.speaker || '?'; if (!cast[sp]) cast[sp] = /^(you|du|vous|te|tu)$/i.test(sp) ? S.profile.color : (S.kin.find(k => firstName(k) === sp)?.color || colors[Object.keys(cast).length % colors.length]); });
  let showMeaning = false;
  function paint() {
    view(`<div class="wrap pad">
      <a class="back" href="#/today">${IC.back} Back</a>
      <div class="uhead" style="--pc:#2b2b2b"><small>Your story · episode ${ep.story_no}</small><h1>${esc(ep.title)}</h1><span class="pt">${IC.book}</span></div>
      <p class="scene">${esc(ep.scene)}</p>
      <button class="pick ${showMeaning ? 'on' : ''}" data-act="meaning">${showMeaning ? 'Hide' : 'Show'} the meaning</button>
      <div class="chat">${lines.map(l => {
        const you = /^(you|du|vous|te|tu)$/i.test(l.speaker);
        return `<button class="line ${you ? 'you' : ''}" data-act="say" data-id="${l.id}">
          ${you ? '' : `<span class="av sm" style="background:${esc(cast[l.speaker || '?'])}">${esc((l.speaker || '?').charAt(0))}</span>`}
          <span class="b3"><small>${esc(you ? 'You' : l.speaker)}</small><b>${esc(l.front)}</b>${showMeaning ? `<span class="ex">${esc(l.back)}</span>${wordsHtml(l, true)}` : ''}</span></button>`;
      }).join('')}</div>
      <p class="mut small center">Tap a line to hear it.</p>
      <button class="btn big" data-act="practise">Practise these lines</button>
    </div>`, 'today');
    actions.say = d => speak(lines.find(x => x.id === d.id));
    actions.meaning = () => { showMeaning = !showMeaning; paint(); };
    actions.practise = () => startLesson(id);
  }
  paint();
  prefetchVoices(lines);
  explainLater(lines, () => location.hash === `#/story/${id}` && paint());
}

/* ---------- keys: patterns that connect words, and grammar ---------- */
const explainTried = new Set();
// Break phrases into words, a situation at a time, without making anyone wait.
// Words without type, gender and picture (explained before) are explained again.
const needsWords = x => !x.words || x.words.v !== 2;
async function explainLater(cards, after) {
  if (!canWrite()) return;
  const todo = cards.filter(x => needsWords(x) && x.status !== 'inbox' && !explainTried.has(x.id)).slice(0, 15);
  if (!todo.length) return;
  todo.forEach(x => explainTried.add(x.id));
  try {
    const r = await ai('explain', { course_id: S.cd.courseId, card_ids: todo.map(x => x.id) });
    if (!r.explained) return;
    const rows = await q(sb.from('kl_cards').select('id,words').in('id', todo.map(x => x.id)));
    rows.forEach(r2 => { const c = S.cd.cards.find(x => x.id === r2.id); if (c) c.words = r2.words; });
    after?.();
  } catch (e) { console.warn('explain', e); }
}
function keyLevel(k, cd) {
  const st = cd.keyStates.get(k.id);
  return !st ? 0 : st.best >= 90 ? 3 : st.best >= 60 ? 2 : 1;
}
// Words decoded: every pair of a passage key you have practised.
const decoded = cd => (cd.keys || []).filter(k => k.kind === 'bridge' && cd.keyStates.has(k.id)).reduce((n, k) => n + (k.pairs || []).length, 0);
const KEY_LABEL = { bridge: 'Passage key', word: 'Word key', grammar: 'Grammar' };
const keyIcon = k => (k.kind === 'grammar' ? IC.link : IC.key);
const SPEAK_CHOICES = ['English', 'French', 'German', 'Hungarian', 'Spanish', 'Italian', 'Portuguese', 'Dutch', 'Romanian', 'Polish', 'Russian', 'Arabic', 'Turkish'];
function speaksPicker() {
  const mine = S.profile.speaks || [];
  return `<div class="plan stack speaks"><h3>Languages you already speak</h3>
    <p class="mut small">Passage keys start from these: the words you already know become ${esc(course()?.target_name || 'new')} words.</p>
    <div class="chips">${SPEAK_CHOICES.filter(l => l !== course()?.target_name).map(l => `<button class="pick ${mine.includes(l) ? 'on' : ''}" data-act="speak" data-l="${l}">${mine.includes(l) ? IC.check : ''}${l}</button>`).join('')}</div></div>`;
}
function bindSpeaks(again) {
  actions.speak = async d => {
    const mine = new Set(S.profile.speaks || []);
    mine.has(d.l) ? mine.delete(d.l) : mine.add(d.l);
    S.profile.speaks = [...mine];
    sfx('tap');
    again();
    await q(sb.from('kl_profiles').update({ speaks: S.profile.speaks }).eq('id', me()));
  };
}
const dots = n => `<span class="lv">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;
function keyTile(k, cd) {
  const first = (k.pairs || [])[0];
  return `<a class="ktile ${k.kind}" href="#/k/${k.id}">
    <span class="kk">${keyIcon(k)}<small>${KEY_LABEL[k.kind] || 'Key'}${k.lang ? ` · from ${esc(k.lang)}` : ''}${k.kind === 'bridge' ? ` · ${plural((k.pairs || []).length, 'word')}` : ''}</small></span>
    <b>${esc(k.title)}</b>
    ${first ? `<span class="kp">${hl(first.from)} <i>→</i> ${hl(first.to)}</span>` : ''}
    ${dots(keyLevel(k, cd))}</a>`;
}
function keysSection(cd) {
  const keys = (cd.keys || []).filter(k => k.step == null);
  const learned = cd.cards.filter(x => x.status === 'active').length;
  const dec = decoded(cd);
  return `${dec ? `<p class="xnote">${IC.key} ${dec} words decoded so far</p>` : ''}
    ${keys.length ? `<div class="keyrow">${keys.slice(-6).reverse().map(k => keyTile(k, cd)).join('')}</div>
      <div class="row2"><a class="btn alt" href="#/keys">All ${plural(keys.length, 'key')}</a><button class="btn alt" data-act="newkeys">${IC.sparkle} Find new keys</button></div>`
      : `<div class="ktile empty bridge"><span class="kk">${IC.key}<small>Passage keys</small></span><b>You already know hundreds of words</b>
        <p>One rule turns words you know into new ones: water → Wasser, curator → kurátor. Plus the endings and the grammar behind your phrases.</p>
        <button class="btn" data-act="${learned >= 5 ? 'newkeys' : 'bridgekeys'}">Find my first keys</button></div>`}`;
}
function findKeys(c, el, focus) {
  return bgJob({
    kind: 'keys', label: 'new keys',
    run: job_id => ai('keys', { course_id: c.id, focus, job_id }),
    url: '#/keys',
    after: r => { if (!r.keys) toast('No new keys this time. Learn a few more phrases.'); if (location.hash === '#/keys' || location.hash === '#/explore') route(); },
  });
}
// The first keys arrive on their own once there are enough phrases.
function autoKeys(c, cd) {
  if (!canWrite()) return;
  if ((cd.keys || []).length || cd.cards.filter(x => x.status === 'active').length < 10) return;
  const flag = `kl.keys.${c.id}`;
  if (localStorage.getItem(flag)) return;
  localStorage.setItem(flag, '1');
  ai('keys', { course_id: c.id }).then(async r => {
    if (!r.keys) return;
    await loadCourseData();
    if (location.hash === '#/today' || !location.hash) { toast(`${plural(r.keys, 'key')} found in your phrases.`); route(); }
  }).catch(() => localStorage.removeItem(flag));
}
async function renderKeys() {
  loading();
  const cd = await ensureCourseData();
  const paint = () => {
    const keys = (cd.keys || []).filter(k => k.step == null);
    const group = (kind, title, sub) => { const ks = keys.filter(k => k.kind === kind); return ks.length ? `<h2 class="sec">${title}</h2>${sub ? `<p class="mut small">${sub}</p>` : ''}<div class="keygrid">${ks.map(k => keyTile(k, cd)).join('')}</div>` : ''; };
    view(`<div class="wrap pad">
      <a class="back" href="#/today">${IC.back} Back</a>
      <div class="uhead" style="--pc:#6a4fc9"><small>${plural(keys.length, 'key')} · ${decoded(cd)} words decoded</small><h1>Your keys</h1><span class="pt">${IC.key}</span></div>
      ${speaksPicker()}
      <div class="row2"><button class="btn" data-act="bridgekeys">${IC.key} Find passage keys</button><button class="btn alt" data-act="newkeys">${IC.sparkle} Mixed keys</button></div>
      ${group('bridge', 'Passage keys', 'Éric Moreau’s «clés de passage»: one rule, and the words you know become new words.')}
      ${group('word', 'Word keys')}
      ${group('grammar', 'Grammar notes')}
      <a class="btn alt" href="#/grammar">${IC.link} Your grammar path</a>
    </div>`, 'today');
    actions.newkeys = (d, el) => findKeys(course(), el);
    actions.bridgekeys = (d, el) => findKeys(course(), el, 'bridge');
    bindSpeaks(paint);
  };
  paint();
}
/* ---------- grammar path: in step with the phrases ---------- */
// from the first steps to B2, and inside a level in the order they were written
const gRank = k => ['', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'].indexOf(k.level || '');
const gPath = cd => (cd.keys || []).filter(k => k.step != null).sort((a, b) => gRank(a) - gRank(b) || a.step - b.step);
const gBest = (cd, k) => cd.keyStates.get(k.id)?.best || 0;
const gDone = (cd, k) => gBest(cd, k) >= 60;
const gCurrent = cd => gPath(cd).find(k => !gDone(cd, k)) || null;
const gIndex = (cd, k) => gPath(cd).findIndex(x => x.id === k.id);
const gPhrases = (cd, k) => cd.cards.filter(x => x.status === 'active' && (x.grammar_key === k.id || (k.examples || []).includes(x.front)));
const gDoneToday = (cd) => { const k = gCurrent(cd); const st = k && cd.keyStates.get(k.id); return !!st && String(st.updated_at || '').slice(0, 10) === new Date().toISOString().slice(0, 10); };
function grammarSection(cd) {
  const path = gPath(cd);
  if (!path.length) {
    return `<div class="gcard empty"><span class="kk">${IC.link}<small>Your grammar tree</small></span>
      <b>Grammar that grows with your phrases</b><p>A tree of small steps, from your first sentences to B2. Kin climbs it with you, one branch at a time.</p>
      <button class="btn" data-act="planpath">Plant my grammar tree</button></div>`;
  }
  const now = gCurrent(cd);
  const done = path.filter(k => gDone(cd, k)).length;
  if (!now) return `<div class="gcard"><b>The whole tree is climbed</b><p>${done} steps mastered.</p><button class="btn" data-act="planpath">Grow the next branches</button></div>`;
  const i = gIndex(cd, now), ahead = path.slice(i + 1, i + 3).reverse();
  const uses = gPhrases(cd, now);
  return `<div class="gmini">
      ${ahead.map(k => `<a class="gm later" href="#/k/${k.id}" style="--tc:${TOPIC_C[topicOf(k)]}"><span class="tn">${gIndex(cd, k) + 1}</span><span><b>${esc(k.title)}</b><small>Next</small></span></a>`).join('')}
      <a class="gm now" href="#/k/${now.id}" style="--tc:${TOPIC_C[topicOf(now)]}"><span class="tn">${i + 1}</span><span><b>${esc(now.title)}</b><small>${esc(now.lesson?.goal ? `You'll be able to: ${now.lesson.goal}` : now.rule)}</small>${uses.length ? `<small class="guses">${IC.sparkle} Already in ${plural(uses.length, 'of your phrases', 'of your phrases')}</small>` : ''}</span><span class="tkin">${kin('happy')}</span></a>
    </div>
    <a class="btn cta" href="#/k/${now.id}">Continue step ${i + 1}</a>
    <div class="row2 gways"><a class="btn alt" href="#/grammar/tree">${IC.tree} Tree</a><a class="btn alt" href="#/grammar/all">${IC.book || IC.link} All grammar</a></div>`;
}
function planGrammar(c, el) {
  return bgJob({
    kind: 'grammar', label: 'your grammar path',
    run: job_id => ai('grammar', { course_id: c.id, job_id }),
    url: '#/grammar',
    after: () => { if (['#/grammar', '#/explore'].includes(location.hash)) route(); },
  });
}
function autoGrammar(c, cd) {
  if (!canWrite()) return;
  if (gPath(cd).length || cd.cards.filter(x => x.status === 'active').length < 5) return;
  const flag = `kl.grammar.${c.id}`;
  if (localStorage.getItem(flag)) return;
  localStorage.setItem(flag, '1');
  ai('grammar', { course_id: c.id }).then(async r => {
    if (!r.steps) return;
    await loadCourseData();
    if (location.hash === '#/today' || !location.hash) { toast('Your grammar path is ready.'); route(); }
  }).catch(() => localStorage.removeItem(flag));
}
// Grammar, the Babbel way (clear, short, in context, all in one guide) with Montessori tools
// (a shape and colour for every word type, sentence analysis around the verb, a grammar box to build with).
const gTopicName = t => (GUIDE.find(g => g[0] === t) || GUIDE[GUIDE.length - 1])[1];
const stepState = (cd, k, now) => (gDone(cd, k) ? 'done' : now && k.id === now.id ? 'now' : 'later');
function gStepRow(cd, k, i, now, open) {
  const st = stepState(cd, k, now), best = gBest(cd, k), on = open === k.id;
  return `<div class="gitem ${st}${on ? ' open' : ''}" data-k="${k.id}" style="--tc:${TOPIC_C[topicOf(k)]}"><button class="gstep ${st}" data-act="unfold" data-id="${k.id}" aria-expanded="${on}"><span class="gdot">${st === 'done' ? IC.check : i + 1}</span>
    <span class="gt"><b>${esc(k.title)}</b><small>${quoted(rulePoints(k.rule)[0]?.text || k.lesson?.goal || '')}</small></span>${st === 'now' ? '<em>Now</em>' : best ? `<em>${best}%</em>` : ''}<i class="gchev" aria-hidden="true"></i></button>${on ? gPeek(cd, k, st) : ''}</div>`;
}
/** The rule, opened in the list: what it says, its table, and the way to its lesson. */
function gPeek(cd, k, st) {
  const uses = gPhrases(cd, k).slice(0, 2);
  return `<div class="gpeek">${pointsHTML(k.rule, k)}${gTable(k)}${uses.length ? `<h3>In your phrases</h3><div class="gsee">${uses.map(noticeRow(k)).join('')}</div>` : ''}
    <a class="btn" href="#/k/${k.id}">${st === 'done' ? 'Practise it again' : st === 'now' ? 'Start this step' : 'See the full explanation'}</a></div>`;
}
function shapesLegend(cd) {
  const seen = {};
  (cd.cards || []).forEach(c => (c.words?.parts || []).forEach(p => { const t = typeOf(p); (seen[t] = seen[t] || new Map()).set(p.w.toLowerCase().replace(/^[¿¡]+|[.,!?;:]+$/gu, ''), p); }));
  return `<p class="mut small gintro">Every word type has its own shape and colour, as in Montessori classrooms. The verb is the red sun at the heart of the sentence; the other words turn around it. You will see these shapes on your words, in lessons and when you build sentences.</p>
  <div class="legend">${ORDER.map(t => `<div class="lg-row" style="--wc:${WT[t].c}">${shape(t, 26)}<span><b>${WT[t].name}</b><small>${esc(WT[t].what)}</small>${seen[t]?.size ? `<em>${[...seen[t].values()].slice(0, 5).map(p => `${esc(p.w.replace(/^[¿¡]+|[.,!?;:]+$/gu, ''))}`).join(' · ')}</em>` : ''}</span></div>`).join('')}</div>`;
}
// Nouns sorted by gender: each gender a colour, so the article sticks to the word.
function genderGarden(cd, lang) {
  const by = { m: new Map(), f: new Map(), n: new Map(), pl: new Map() };
  (cd.cards || []).forEach(c => (c.words?.parts || []).forEach(p => { if (typeOf(p) !== 'noun') return; const gn = genderOf(p); if (gn) by[gn].set(p.w.toLowerCase().replace(/^[¿¡]+|[.,!?;:]+$/gu, ''), p); }));
  const cols = (lang === 'fr' || lang === 'es' || lang === 'it' || lang === 'pt' ? ['m', 'f', 'pl'] : ['m', 'f', 'n', 'pl']).filter(g => g !== 'pl' || by.pl.size);
  if (!cols.some(g => by[g].size)) return '';
  return `<h3 class="glevel">Noun colours</h3>
  <p class="mut small gintro">A noun keeps its triangle, but the triangle takes the colour of its gender. See the colour, hear the article: ${cols.map(g => `<b style="color:${GEN[g].c}">${esc(GEN[g].art[lang] || GEN[g].name)}</b>`).join(' · ')}.</p>
  <div class="garden" style="grid-template-columns:repeat(${cols.length},minmax(0,1fr))">${cols.map(g => `<div class="gcol" style="--wc:${GEN[g].c}"><div class="gh">${shape('noun', 22, GEN[g].c)}<b>${esc(GEN[g].art[lang] || '')}</b><small>${GEN[g].name}</small></div>${[...by[g].values()].slice(0, 8).map(p => `<span>${esc(p.w.replace(/^[¿¡]+|[.,!?;:]+$/gu, ''))}</span>`).join('') || '<span class="mut">…</span>'}</div>`).join('')}</div>`;
}
function visualGuide(cd) {
  const c = course();
  const now = gCurrent(cd) || gPath(cd).find(k => k.lesson?.analysis?.length);
  const a = (gPath(cd).find(k => k.lesson?.analysis?.length)?.lesson.analysis || [])[0];
  const tabStep = gPath(cd).find(k => (k.forms || []).length >= 3 || k.lesson?.table?.rows?.length);
  const aStep = gPath(cd).find(k => k.lesson?.analysis?.length);
  return `${shapesLegend(cd)}
  ${genderGarden(cd, c?.target_lang)}
  ${a ? `<h3 class="glevel">Reading a sentence</h3><p class="mut small gintro">Find the action first. Then ask around it: who? what? when? where? how?</p>${gloss(a, aStep)}` : ''}
  ${tabStep ? `<h3 class="glevel">${esc(tabStep.title)}</h3><p class="mut small gintro">${esc(tabStep.rule)}</p>${gTable(tabStep)}` : ''}`;
}
// The grammar tree: Kin climbs from the roots (your first step) to the top (B2).
// Each branch is a step, coloured by its chapter, so the whole of grammar reads like a mind map.
const TOPIC_C = { verbs: '#e23b2e', order: '#f28c1b', nouns: '#2f6fe0', pronouns: '#8b5cf6', cases: '#22a35a', questions: '#ec5fa1', other: '#0e8a8a' };
const LEVEL_NAME = { A1: 'First steps', A2: 'Everyday life', B1: 'On your own', B2: 'At ease' };
const calmTree = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function gTree(cd) {
  const path = gPath(cd), now = gCurrent(cd);
  return treeHTML(path.map((k, i) => {
    const t = topicOf(k), st = gDone(cd, k) ? 'done' : now && k.id === now.id ? 'now' : 'later', lv = k.level || '';
    return { id: k.id, st, best: gBest(cd, k), color: TOPIC_C[t], title: esc(k.title), sub: `${esc(gTopicName(t))}${st === 'now' ? ' · you are here' : ''}`,
      aria: esc(`Step ${i + 1}: ${k.title}. ${{ done: 'Done', now: 'You are here', later: 'Not open yet' }[st]}`), sign: i && lv && lv !== (path[i - 1].level || '') ? [lv, LEVEL_NAME[lv] || ''] : null };
  }), kin('idle'), IC.check);
}
// Every rule on one page, in the order of the tree. A chapter or a search narrows it down.
function gList(cd, chapter, query, open) {
  const path = gPath(cd), now = gCurrent(cd), ql = query.trim().toLowerCase();
  const hit = k => (!chapter || topicOf(k) === chapter) && (!ql || `${k.title} ${k.rule || ''} ${k.how || ''} ${k.lesson?.goal || ''}`.toLowerCase().includes(ql));
  const levels = [...new Set(path.map(k => k.level || ''))];
  return levels.map(lv => {
    const all = path.filter(k => (k.level || '') === lv), ks = all.filter(hit); if (!ks.length) return '';
    return `<section class="glv"><h2><b>${esc(lv || 'More')}</b> ${esc(LEVEL_NAME[lv] || '')}<small>${all.filter(k => gDone(cd, k)).length} of ${all.length}</small></h2>${ks.map(k => gStepRow(cd, k, path.indexOf(k), now, open)).join('')}</section>`;
  }).join('') || `<p class="mut gnone">No rule found${ql ? ` for “${esc(query.trim())}”` : ''}.</p>`;
}
async function renderGrammar() {
  loading();
  const cd = await ensureCourseData();
  const path = gPath(cd), now = gCurrent(cd), nDone = path.filter(k => gDone(cd, k)).length;
  // the tree, the list with every rule, or the page about word shapes that opens from the list
  let tab = localStorage.getItem('kl.gtab') || 'tree', chapter = null, query = '';
  if (tab === 'guide') tab = 'all';
  if (S.climb || !['tree', 'all'].includes(tab)) tab = 'tree';
  let open = S.openRule || S.fromRule || null;
  const bar = () => `<div class="grbar"><div class="grbar-in">
      <a class="gback" href="#/explore" aria-label="Back to Explore">${IC.back}</a><h1 class="sr">Grammar</h1>
      <div class="seg" role="tablist">${[['tree', 'Tree'], ['all', 'All grammar']].map(([v, l]) => `<button role="tab" aria-selected="${tab === v}" data-act="gtab" data-v="${v}">${l}</button>`).join('')}</div>
      <span class="gcount" aria-label="${nDone} of ${path.length} steps done"><b>${nDone}</b>/${path.length}</span>
      <i class="gprog" aria-hidden="true"><i style="width:${path.length ? Math.max(2, nDone / path.length * 100) : 0}%"></i></i></div></div>`;
  const paint = () => {
    let body;
    if (!path.length) body = `<div class="wrap pad"><p class="mut">Your grammar grows on a tree of small steps, from your first sentences to B2.</p><button class="btn" data-act="planpath">Plant my grammar tree</button></div>`;
    else if (tab === 'tree') body = `<div class="wrap gtreewrap"><button class="ggrow" data-act="planpath">${IC.plus} Grow 6 more branches</button>${gTree(cd)}</div>${now ? `<button class="gfind" data-act="findkin" aria-label="Back to Kin" hidden>${kin('idle')}<i aria-hidden="true"></i></button>` : ''}`;
    else if (tab === 'all') {
      const count = t => path.filter(k => topicOf(k) === t).length, chips = GUIDE.filter(([t]) => count(t));
      body = `<div class="wrap pad gall">
        ${now ? `<a class="gnow" href="#/k/${now.id}" style="--tc:${TOPIC_C[topicOf(now)]}"><span class="gdot">${gIndex(cd, now) + 1}</span><span class="gt"><small>Continue</small><b>${esc(now.title)}</b></span><span class="gonow">${IC.arrow}</span></a>` : ''}
        <input class="gsearch" type="search" placeholder="Search a rule" value="${esc(query)}" aria-label="Search all grammar">
        <div class="tchips" role="group" aria-label="Chapters"><button class="tchip ${chapter ? '' : 'on'}" data-act="chap" data-t="" aria-pressed="${!chapter}">All</button>${chips.map(([t, name]) => `<button class="tchip ${chapter === t ? 'on' : ''}" data-act="chap" data-t="${t}" aria-pressed="${chapter === t}" style="--tc:${TOPIC_C[t]}"><i></i>${esc(name)}</button>`).join('')}</div>
        <div class="glist">${gList(cd, chapter, query, open)}</div>
        <div class="gmore"><button class="btn alt" data-act="gtab" data-v="shapes">${IC.sparkle} Word shapes and colours</button><button class="btn alt" data-act="planpath">${IC.plus} Add 6 more steps</button></div></div>`;
    } else {
      body = `<div class="wrap pad"><button class="back" data-act="gtab" data-v="all">${IC.back} All grammar</button><h2 class="gh2">Word shapes and colours</h2>${visualGuide(cd)}</div>`;
      explainLater(cd.cards.filter(x => x.status === 'active'), () => { if (tab === 'shapes' && location.hash === '#/grammar') paint(); });
    }
    view(`${bar()}${body}`, 'explore');
    actions.planpath = (d, el) => planGrammar(course(), el);
    actions.gtab = d => { tab = d.v; if (tab !== 'shapes') localStorage.setItem('kl.gtab', tab); paint(); };
    // only the list changes, so the search keeps its cursor and the page its place
    const relist = () => { $('.glist').innerHTML = gList(cd, chapter, query, open); bindSay($('.glist')); };
    // a rule opens under its title; the one that was open closes, and the title stays under the finger
    actions.unfold = d => {
      const y = $(`.gitem[data-k="${d.id}"]`).getBoundingClientRect().top;
      open = open === d.id ? null : d.id; relist();
      const el = $(`.gitem[data-k="${d.id}"]`); scrollBy(0, el.getBoundingClientRect().top - y); el.querySelector('.gstep').focus({ preventScroll: true });
      if (open) { const r = el.getBoundingClientRect(), low = r.bottom - (innerHeight - 96), room = r.top - ($('.grbar')?.offsetHeight || 60) - 12; if (low > 0) scrollBy({ top: Math.min(low, room), behavior: calmTree() ? 'auto' : 'smooth' }); }
    };
    actions.chap = d => { chapter = d.t || null; $$('.tchip').forEach(b => { const on = (b.dataset.t || null) === chapter; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); relist(); };
    const s = $('.gsearch'); if (s) s.oninput = () => { query = s.value; relist(); };
    if (tab === 'tree' && path.length) wakeTree();
    // back from a rule: the list is where you left it
    if (tab === 'all' && open) $(`.gitem[data-k="${open}"]`)?.scrollIntoView({ block: S.openRule ? 'start' : 'center' });
    S.fromRule = S.openRule = null; bindSay($('.gall'));
  };
  const wakeTree = () => {
    const n = $('.tb.now'), tree = $('.gtree'), cl = S.climb, was = cl && $(`.tb[href="#/k/${cl.from}"] .tbr`);
    S.climb = null;
    const going = !!was && !tree.contains($('.climb')), life = dressTree(tree, { fresh: going ? cl.from : null, still: calmTree(), chirp: () => kinSound('chirp'), read: id => { S.openRule = open = id; actions.gtab({ v: 'all' }); } });
    const dest = n ? n.querySelector('.tbr') : tree.querySelector('.ktop');
    (going ? was : dest)?.scrollIntoView({ block: 'center' });
    // he has just finished a step: its branch bursts into leaf, flower and fruit, then he climbs to the next
    // one, as fast as the round went
    if (going) setTimeout(() => life?.burst(), 350);
    if (going && dest) {
      tree.classList.add('climbing');
      const { done, start } = climbTree(tree, was, dest, cl.mode, cl.tugs);
      setTimeout(start, calmTree() ? 0 : 2000);
      done.finally(() => tree.classList.remove('climbing'));
    }
    // scrolled away from him: one tap brings you back
    const find = $('.gfind');
    if (find && n) {
      const kinAt = n.querySelector('.tbr'), io = new IntersectionObserver(([e]) => { if (!find.isConnected) return io.disconnect(); find.hidden = e.isIntersecting; find.classList.toggle('up', e.boundingClientRect.top < innerHeight / 2); }, { rootMargin: '-76px 0px -96px' });
      io.observe(kinAt); actions.findkin = () => kinAt.scrollIntoView({ block: 'center', behavior: calmTree() ? 'auto' : 'smooth' });
    }
  };
  paint();
}
const gUpgrading = new Set();
// A grammar step: its explanation in cards on the page (rule, forms, how, your phrases, the classic mistake,
// how a sentence is built, a tip), then the exercises in the lesson player, where the rule stays one tap away.

// ── Grammar, textbook style: one clean table, sentences glossed under their words, the changing part marked ──
const TOPIC_WT = { verbs: ['verb'], pronouns: ['pronoun', 'verb'], nouns: ['article', 'noun'], cases: ['article', 'noun', 'preposition'], order: ['verb'], questions: ['verb'], other: [] };
const ROLE_LABEL = { verb: 'action', subject: 'who', object: 'what', time: 'when', place: 'where', manner: 'how', other: '' };
const bare = w => String(w).toLowerCase().replace(/[\[\]]/g, '').replace(/[^\p{L}\p{N}'’-]+/gu, '');
/** The words this step is about, so examples can mark them: what its table marks, else its forms. */
function stepWords(k) {
  const cells = (k.lesson?.table?.rows || []).flatMap(r => r.cells || []), forms = (k.forms || []).map(f => f.form);
  const marked = [...cells, ...forms].flatMap(t => String(t || '').split(/\s+(?![^[]*\])/)).filter(w => /\[.+\]/.test(w));
  const from = marked.length ? marked : forms.length ? forms : (k.lesson?.table?.rows || []).map(r => r.cells?.[0]);
  return new Set(from.flatMap(t => String(t || '').split(/\s+/)).map(bare).filter(w => w.length > 1 || /\p{L}/u.test(w)));
}
// The language of the examples, so long words break with proper hyphens on a phone.
const bindSay = root => root && $$('[data-sayt]', root).forEach(b => (b.onclick = () => speak({ id: `k:t:${b.dataset.sayt}`, front: b.dataset.text })));
const quoted = t => esc(t).replace(/‹(.+?)›/g, '<b class="gq">$1</b>');
/** An example on its own line; a tap says it. */
const exLine = (t, k) => { const keep = stepWords(k); return `<button class="gxb" data-sayt="x" data-text="${esc(sayable(t))}"><span>${String(t).split(/\s+/).map(w => (keep.has(bare(w)) ? `<b>${esc(w)}</b>` : esc(w))).join(' ')}</span>${IC.spk}</button>`; };
/** A rule in points: one plain sentence, and under it the examples that show it. */
// "ich ha, du hesch" is not said twice: the table right under it shows the persons
const inTable = (x, k) => {
  const T = k.lesson?.table; if (T?.kind !== 'conj') return false;
  const set = l => new Set(l.join(' ').split(/[\s/]+/).map(bare)), who = set(T.rows.map(r => r.label || '')), form = set(T.rows.map(r => r.cells?.[0] || '')), w = String(x).split(/[\s/]+/).map(bare).filter(Boolean);
  return w.length > 1 && form.has(w[w.length - 1]) && w.slice(0, -1).every(p => who.has(p));
};
const pointsHTML = (t, k) => `<div class="gpts">${rulePoints(t).map(p => { const ex = p.ex.filter(x => !inTable(x, k)); return ex.length === p.ex.length ? p : { text: ex.length ? p.text : `${p.text}.`, ex }; }).map(p => `<div class="gpt"><p>${quoted(p.text)}</p>${p.ex.length ? `<div class="gxs" lang="${esc(hyLang())}">${p.ex.map(x => exLine(x, k)).join('')}</div>` : ''}</div>`).join('')}</div>`;
// "er / sie / es" + "het" is said "er het"
const formSay = (label, cell) => { const who = String(label).replace(/\(.*?\)/g, '').split('/')[0].trim(), f = sayable(cell); return course()?.target_lang === 'fr' && /^je$/i.test(who) && /^[aeéèêiouyh]/i.test(f) ? `j'${f}` : `${who} ${f}`; };
const formCell = (label, c, i) => (PERSON.test(String(label).trim()) ? `<button class="gform" data-sayt="f" data-text="${esc(i ? sayable(c) : formSay(label, c))}">${hl(c)}</button>` : hl(c));
const hyLang = () => ({ gsw: 'de' })[course()?.target_lang] || course()?.target_lang || 'en';
/** The step's table: structured rows when the lesson has them, else its forms as a two- or three-column table. */
function gTable(k) {
  const f0 = (k.forms || []).filter(x => x.form);
  // older lessons have only forms: six or seven persons still become a proper conjugation table
  const asConj = !k.lesson?.table && f0.length >= 6 && f0.length <= 7 && f0.every(x => PERSON.test(String(x.label).trim()))
    ? { kind: 'conj', cols: [], rows: f0.map(x => ({ label: x.label, cells: [x.form] })) } : null;
  const T = k.lesson?.table || asConj;
  if (T && Array.isArray(T.rows) && T.rows.some(r => (r.cells || []).length)) {
    // six persons read best as singular beside plural, like a grammar book; a seventh (formal) closes the table
    if (T.kind === 'conj' && T.rows.length >= 6 && T.rows.length <= 7 && T.rows.every(r => (r.cells || []).length === 1)) {
      const r = T.rows, cell = x => `<th>${esc(x.label)}</th><td>${formCell(x.label, x.cells[0], 0)}</td>`;
      return `<div class="gtab conj2" lang="${esc(hyLang())}"><table><thead><tr><th colspan="2">singular</th><th colspan="2">plural</th></tr></thead><tbody>${[0, 1, 2].map(i => `<tr>${cell(r[i])}${cell(r[i + 3])}</tr>`).join('')}${r[6] ? `<tr class="extra">${cell(r[6])}<td colspan="2"></td></tr>` : ''}</tbody></table>${T.note ? `<p class="gtnote">${esc(T.note)}</p>` : ''}</div>`;
    }
    // the places of a sentence stand side by side, so the eye sees what stays and what moves
    if (T.kind === 'slots' && T.cols?.length >= 2 && T.cols.length <= 4 && T.rows.every(r => r.cells.length === T.cols.length && r.cells.every(c => String(c).replace(/[[\]]/g, '').split(/\s+/).every(w => w.length <= (T.cols.length > 3 ? 9 : 13))))) {
      const on = i => (i === T.hi ? ' class="hi"' : '');
      return `<div class="gslots" style="--n:${T.cols.length}" lang="${esc(hyLang())}"><div class="sh">${T.cols.map((c, i) => `<span${on(i)}>${esc(c)}</span>`).join('')}</div>${T.rows.map(r => `${r.label ? `<small>${esc(r.label)}</small>` : ''}<button class="sb" data-sayt="s" data-text="${esc(sayable(r.cells.join(' ')))}">${r.cells.map((c, i) => `<b${on(i)}>${esc(String(c).replace(/[[\]]/g, ''))}</b>`).join('')}</button>`).join('')}${T.note ? `<p class="gtnote">${esc(T.note)}</p>` : ''}</div>`;
    }
    const cols = (T.cols || []).filter(Boolean), hi = Number.isInteger(T.hi) ? T.hi : -1;
    const head = cols.length ? `<thead><tr>${T.rows.some(r => r.label) ? '<th></th>' : ''}${cols.map((c, i) => `<th class="${i === hi ? 'hi' : ''}">${esc(c)}</th>`).join('')}</tr></thead>` : '';
    // three columns or more do not fit a phone side by side: there each row becomes a small card
    const stack = Math.max(cols.length, ...T.rows.map(r => (r.cells || []).length)) >= 3 ? ' stack' : '';
    return `<div class="gtab ${esc(T.kind || 'grid')}${stack}" lang="${esc(hyLang())}"><table>${head}<tbody>${T.rows.map(r => `<tr>${T.rows.some(x => x.label) ? `<th>${esc(r.label || '')}</th>` : ''}${(r.cells || []).map((c, i) => `<td class="${i === hi ? 'hi' : ''}"${cols[i] ? ` data-col="${esc(cols[i])}"` : ''}>${T.kind === 'conj' ? formCell(r.label, c, i) : hl(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>${T.note ? `<p class="gtnote">${esc(T.note)}</p>` : ''}</div>`;
  }
  const f = (k.forms || []).filter(x => x.form);
  if (!f.length) return '';
  const notes = f.some(x => x.note);
  return `<div class="gtab forms" lang="${esc(hyLang())}"><table><tbody>${f.map(x => `<tr><th>${esc(x.label)}</th><td><b>${hl(x.form)}</b></td>${notes ? `<td class="n">${esc(x.note)}</td>` : ''}</tr>`).join('')}</tbody></table></div>`;
}
/** A phrase with the words this step is about marked; the rest stays plain. */
function markedLine(words, k) {
  const keep = stepWords(k), types = TOPIC_WT[topicOf(k)] || [];
  const any = words.some(w => keep.has(bare(w.w)));
  return words.map(w => { const on = any ? keep.has(bare(w.w)) : types.includes(w.t); return on ? `<b class="gm-on" style="--wc:${WT[w.t]?.c || 'var(--c-lagoon)'}">${esc(w.w)}</b>` : esc(w.w); }).join(' ');
}
const partsOf = x => (x.words?.parts?.length ? x.words.parts.map(p => ({ w: p.w, t: typeOf(p) })) : String(x.front).split(/\s+/).map(w => ({ w, t: 'other' })));
const noticeRow = k => (x, j) => `<button class="gex" data-sayt="${j}" data-text="${esc(x.front)}"><span class="gx-s">${markedLine(partsOf(x), k)}</span>${IC.spk}<small>${esc(x.back)}</small></button>`;
const noticeA = k => (a, j) => `<button class="gex" data-sayt="a${j}" data-text="${esc(a.words.map(w => w.w).join(' '))}"><span class="gx-s">${markedLine(a.words, k)}</span>${IC.spk}<small>${esc(a.meaning)}</small></button>`;
/** A sentence glossed like a grammar book: each block of words over its role; the verb block marked. */
function gloss(a, k) {
  const blocks = [];
  a.words.forEach(w => { const r = ROLE_LABEL[w.role] !== undefined ? w.role : 'other'; const last = blocks[blocks.length - 1]; if (last && last.r === r && r !== 'verb' && r !== 'other') last.w.push(w.w); else blocks.push({ r, w: [w.w] }); });
  const num = ['order', 'questions'].includes(topicOf(k || {}));
  const v = blocks.findIndex(b => b.r === 'verb');
  return `<figure class="gloss"><div class="gl-row" lang="${esc(hyLang())}">${blocks.map((b, i) => `<div class="gl ${b.r}">${num ? `<small class="gl-n">${i + 1}</small>` : ''}<b>${esc(b.w.join(' '))}</b><span>${ROLE_LABEL[b.r] || '&nbsp;'}</span></div>`).join('')}</div>
    <figcaption>${esc(a.meaning)}${num && v >= 0 ? ` <em>Verb in position ${v + 1}.</em>` : ''}</figcaption></figure>`;
}
const mistakeBlock = L => (L.mistake ? `<div class="gmistake"><div class="no"><small>Not</small><p>${esc(L.mistake.wrong)}</p></div><div class="yes"><small>Say</small><p>${esc(L.mistake.right)}</p></div><p class="why">${esc(L.mistake.why)}</p></div>` : '');
// The explanation as cards, one idea each, from the rule to the sentence you will say.
const TABLE_NAME = { conj: 'The forms', slots: 'The places in the sentence', contrast: 'Side by side' };
function ruleCards(k, cd) {
  const L = k.lesson || {}, uses = gPhrases(cd, k), all = [];
  const card = (cl, title, html, sub) => all.push(`<section class="gc ${cl}"><h2>${title}</h2>${sub ? `<p class="gsub">${sub}</p>` : ''}${html}</section>`);
  card('rule', 'The rule', pointsHTML(k.rule, k));
  const table = gTable(k); if (table) card('', TABLE_NAME[L.table?.kind] || 'The forms', table, table.includes('class="gform"') ? 'Tap a form to hear it.' : table.includes('gslots') ? 'Tap a sentence to hear it.' : '');
  if (k.how) card('', 'How it works', pointsHTML(k.how, k));
  const own = uses.length ? uses.map(noticeRow(k)) : (L.analysis || []).slice(0, 2).map(noticeA(k));
  if (own.length) card('', uses.length ? 'In your phrases' : 'Look and listen', `<div class="gsee">${own.slice(0, 3).join('')}</div>${own.length > 3 ? `<details class="gall-uses"><summary>Show all ${own.length}</summary><div class="gsee">${own.slice(3, 12).join('')}</div></details>` : ''}`, own.slice(0, 3).join('').includes('gm-on') ? 'The marked words follow this rule.' : '');
  if ((k.pairs || []).length) card('', 'Change one thing', `<div class="gpairs">${k.pairs.slice(0, 4).map(p => { const [m1, m2] = String(p.meaning || '').split(/\s*(?:→|\/)\s*/); return `<button class="gpair" data-sayt="p" data-text="${esc(sayable(p.to))}"><span class="f">${hl(p.from)}</span><span class="t">${hl(p.to)}</span><small>${esc(m2 || m1 || '')}</small>${IC.spk}</button>`; }).join('')}</div>`);
  if (L.mistake) card('', 'The classic mistake', mistakeBlock(L));
  if ((L.analysis || [])[0]) card('', 'How a sentence is built', L.analysis.slice(0, 2).map(a => gloss(a, k)).join(''));
  if (k.tip) card('tip', 'Remember it', `<p>${quoted(rulePoints(k.tip).map(p => p.text + (p.ex.length ? `: ${p.ex.map(x => `‹${x}›`).join(', ')}.` : '')).join(' '))}</p>`);
  return all;
}
async function renderGrammarStep(k, cd) {
  const path = gPath(cd), i = gIndex(cd, k);
  const st = cd.keyStates.get(k.id);
  const L = k.lesson || {};
  const head = `<a class="back" href="#/grammar">${IC.back} ${localStorage.getItem('kl.gtab') === 'all' ? 'All grammar' : 'Grammar tree'}</a>
    <div class="khead grammar"><span class="kk">${IC.link}<small>Step ${i + 1} of ${path.length}${k.level ? ` · ${esc(k.level)}` : ''} · ${esc(gTopicName(topicOf(k)))}${st ? ` · best ${st.best}%` : ''}</small></span>
      <h1>${esc(k.title)}</h1>${L.goal ? `<p class="ggoal"><span>After this step you can</span>${esc(L.goal)}</p>` : ''}</div>`;
  const ready = k.filled_at && (k.drills || []).length >= 4 && (L.analysis || []).length && L.v >= 2;
  if (!ready && !canWrite()) {
    view(`<div class="wrap pad">${head}<div class="gprep">${kin('think')}<p><b>This lesson is written from your own phrases.</b><br>Grammar lessons come with Plus: goal, rule, the classic mistake, sentence analysis and exercises.</p>
      <a class="btn big cta" href="#/plans">See Plus</a><p class="mut small">Steps you already opened stay yours on every plan.</p></div></div>`, 'explore');
    return;
  }
  const paint = html => { view(`<div class="wrap pad gpage" style="--tc:${TOPIC_C[topicOf(k)]}">${head}${html}</div>`, 'explore'); bindSay($('.gpage')); };
  const prev = path[i - 1], next = path[i + 1];
  const nav = `<div class="row2 gnav">${prev ? `<a class="btn alt" href="#/k/${prev.id}">${IC.back} Step ${i}</a>` : '<span></span>'}${next ? `<a class="btn alt" href="#/k/${next.id}">Step ${i + 2} ${IC.arrow}</a>` : ''}</div>`;
  if (!ready) {
    // the rule can be read at once; the table, the classic mistake and the exercises follow
    const prep = (msg, retry) => paint(`<div class="gcards">${ruleCards(k, cd).join('')}<section class="gc wait">${kin(retry ? 'sad' : 'think')}<div><p>${msg}</p>${retry ? '<button class="btn" data-act="retry">Try again</button>' : '<div class="typing" aria-hidden="true"><i></i><i></i><i></i></div>'}</div></section></div>${nav}`);
    const run = () => {
      prep('Kin is writing the rest from your phrases: the table, the classic mistake and the exercises. About 20 seconds.');
      if (gUpgrading.has(k.id)) return;
      gUpgrading.add(k.id);
      ai('gstep', { course_id: cd.courseId, key_id: k.id })
        .then(async () => { await whenIdle(); await loadCourseData(); if (location.hash === `#/k/${k.id}`) { const y = scrollY; await renderKey(k.id); scrollTo(0, y); } })
        .catch(e => { if (location.hash === `#/k/${k.id}`) { prep(e.code === 'limit' ? e.message : 'The rest of the lesson could not be prepared this time.', true); actions.retry = run; } })
        .finally(() => gUpgrading.delete(k.id));
    };
    return run();
  }
  const uses = gPhrases(cd, k), qs = buildGrammar(k), done = (st?.best || 0) >= 60;
  paint(`<div class="gcards">${ruleCards(k, cd).join('')}</div>
    <p class="mut small center gafter">${done ? `Your best is ${st.best}%. ` : ''}${qs.length} short exercises.${done ? '' : ' Reach 60% and Kin climbs to the next branch.'}</p>
    ${nav}
    <button class="link small" data-act="refresh">${IC.repeat} Rewrite this lesson with my newest phrases</button>
    <div class="gcta"><button class="btn big cta" data-act="practise">${done ? 'Practise again' : 'Practise this rule'}<small>${Math.max(2, Math.round(qs.length * 0.3))} min</small></button></div>`);
  actions.practise = () => { scrollTo(0, 0); runRound('key', k.title, buildGrammar(k), null, k.id); };
  actions.refresh = () => bgJob({
    kind: 'gstep', label: `the lesson ${k.title}`,
    run: job_id => ai('gstep', { course_id: cd.courseId, key_id: k.id, job_id }),
    url: `#/k/${k.id}`,
    after: () => { if (location.hash === `#/k/${k.id}`) renderKey(k.id); },
  });
  explainLater(uses, () => location.hash === `#/k/${k.id}` && renderKey(k.id));
}

async function renderKey(id) {
  S.fromRule = id;
  loading();
  const cd = await ensureCourseData();
  const k = (cd.keys || []).find(x => x.id === id);
  if (!k) return go('#/keys');
  if (k.step != null) return renderGrammarStep(k, cd);
  const st = cd.keyStates.get(k.id);
  const ex = (k.examples || []).map(f => cd.cards.find(x => x.front === f)).filter(Boolean);
  view(`<div class="wrap pad">
    <a class="back" href="#/keys">${IC.back} Keys</a>
    <div class="khead ${k.kind}">
      <span class="kk">${keyIcon(k)}<small>${KEY_LABEL[k.kind] || 'Key'}${k.lang ? ` · from ${esc(k.lang)}` : ''}${k.kind === 'bridge' ? ` · opens ${plural((k.pairs || []).length, 'word')}` : ''}</small></span>
      <h1>${esc(k.title)}</h1>
      <p class="rule">${esc(k.rule)}</p>
    </div>
    <p class="khow">${esc(k.how)}</p>
    <div class="pairs">${(k.pairs || []).map((p, i) => `<button class="pairrow" data-act="sayk" data-i="${i}">
      <span class="pf">${hl(p.from)}${p.via ? `<small>${hl(p.via)}</small>` : ''}</span><span class="pa">${IC.arrow}</span><span class="pt2"><b>${hl(p.to)}</b><small>${esc(p.meaning)}</small></span>${IC.spk}</button>`).join('')}</div>
    ${k.tip ? `<div class="mission"><span class="lbl">Remember it</span><p>${esc(k.tip)}</p></div>` : ''}
    ${ex.length ? `<h2 class="sec">In your phrases</h2><div class="keys">${ex.map(x => phraseRow(x, cd)).join('')}</div>` : ''}
    <button class="btn big" data-act="practise">${st ? `Practise again · best ${st.best}%` : 'Practise this key'}</button>
    <button class="link danger" data-act="delkey">Remove this key</button>
  </div>`, 'today');
  actions.sayk = d => { const p = k.pairs[+d.i]; speak({ id: `k:${k.id}:${d.i}`, front: p.to.replace(/[[\]]/g, '') }); };
  actions.say = d => speak(cd.cards.find(x => x.id === d.id));
  actions.edit = d => editSheet(d.id);
  actions.practise = () => { scrollTo(0, 0); runRound('key', k.title, buildKey(k), null, k.id); };
  actions.delkey = async () => {
    if (!confirm(`Remove the key "${k.title}"?`)) return;
    await q(sb.from('kl_keys').delete().eq('id', k.id));
    await loadCourseData();
    go('#/keys');
  };
  explainLater(ex, () => location.hash === `#/k/${id}` && renderKey(id));
}

/* ---------- people ---------- */
async function renderPeople() {
  loading();
  const soc = await social(S.kin.map(k => k.id));
  const courses = S.kin.length ? await q(sb.from('kl_courses').select('id,owner,target_name').in('owner', S.kin.map(k => k.id))) : [];
  const link = `${SITE}#/join/${S.profile.invite_code}`;
  const league = await q(sb.rpc('kl_league')).catch(() => []);
  league.sort((a, b) => b.xp - a.xp);
  const myRank = league.findIndex(x => x.me) + 1;
  const daysLeft = 7 - ((new Date().getDay() + 6) % 7);
  view(`<header class="top slim"><div class="wrap"><h1>Your people</h1><p>Learn together, hear each other, race for the week's crown.</p></div></header>
  <div class="wrap pad">
    <div class="plan league"><h3>Weekly league · ${daysLeft === 1 ? 'last day' : `${daysLeft} days left`}${myRank ? ` · you're #${myRank}` : ''}</h3>
      ${league.slice(0, 15).map((x, i) => `<div class="lg ${x.me ? 'me' : ''}"><span class="rk">${i + 1}</span><span class="av xs" style="background:${esc(x.color)}">${esc((x.display_name || '?').charAt(0))}</span><b>${x.me ? 'You' : esc(x.display_name)}</b><span class="dx">${x.xp} XP</span></div>`).join('') || '<p class="mut small">Earn XP this week to enter the league.</p>'}
      ${myRank > 15 ? `<div class="lg me"><span class="rk">${myRank}</span><span class="av xs" style="background:${esc(S.profile.color)}">${esc(S.profile.display_name.charAt(0))}</span><b>You</b><span class="dx">${league[myRank - 1].xp} XP</span></div>` : ''}
      <p class="mut small">Everyone learning on Kinlingo, by first name. Resets every Monday. You can leave the league in You.</p>
    </div>
    <div class="keys">${S.kin.map(k => {
      const a = soc[k.id];
      const langs = courses.filter(c => c.owner === k.id).map(c => c.target_name).join(', ');
      return `<a class="person" href="#/p/${k.id}">${avatar(k)}<span><b>${esc(k.display_name)}</b><small>${esc(RELATIONS[k.relation])}${langs ? ` · learning ${esc(langs)}` : ''}</small>
        <small>${a.streakNow ? `${IC.fire} ${a.streakNow} days · ` : ''}Level ${level(a.xp).l} · ${a.week} XP this week</small></span>${IC.arrow}</a>`;
    }).join('') || '<p class="mut">Nobody yet. Share your code below.</p>'}</div>
    <div class="invite"><h3>${IC.heart} Invite someone</h3>
      <p>Your partner, a friend or a colleague. They can record phrases for you, send you new ones and cheer you on.</p>
      <p class="gift">${IC.sparkle} When they join, <b>you both get a week of Plus</b>.</p>
      <p class="code">${esc(S.profile.invite_code)}</p>
      <div class="row2"><button class="btn white" data-act="share">Share invite</button><button class="btn white" data-act="copy">Copy link</button></div></div>
    <form data-form="join" class="plan stack"><h3>Got a code?</h3>
      <div class="inline"><input name="code" placeholder="ABC123" maxlength="6" required autocapitalize="characters" aria-label="Invite code" class="code-in">
      <select name="relation" aria-label="They are your">${Object.entries(RELATIONS).map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></div>
      <button class="btn" type="submit">Connect</button></form>
  </div>`, 'people');
  const text = `Learn with me on Kinlingo: it writes phrases from your own life. Join with my code ${S.profile.invite_code} and we both get a week of Plus: ${link}`;
  actions.share = async () => { if (navigator.share) await navigator.share({ title: 'Kinlingo', text, url: link }).catch(() => {}); else { await navigator.clipboard.writeText(text); toast('Invite copied.'); } };
  actions.copy = async () => { await navigator.clipboard.writeText(link); toast('Link copied.'); };
  forms.join = f => joinWith(f.code, f.relation);
}
async function joinWith(code, relation) {
  const other = await q(sb.rpc('kl_join', { p_code: code.trim().toUpperCase(), p_relation: relation }));
  localStorage.removeItem('kl.join');
  await loadKin();
  sfx('open');
  if (other.gift) { await loadPlan(); confetti(); toast(`You and ${firstName(other)} are connected: a week of Plus for both of you`); }
  else toast(`You and ${firstName(other)} are connected.`);
  go(`#/p/${other.id}`);
}
function renderJoin(code) {
  code = code.toUpperCase();
  view(`<div class="wrap pad"><div class="greet">${kin('happy')}<div class="bub">Someone wants to learn with you! Code <b>${esc(code)}</b>. Connect and you both get a week of Plus.</div></div>
    <form data-form="join" class="plan stack"><label>They are your<select name="relation">${Object.entries(RELATIONS).map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></label>
    <button class="btn" type="submit">Connect</button></form></div>`, 'people');
  forms.join = f => joinWith(code, f.relation);
}
/* ---------- play together: Blitz duel, Say it to me, Mystery phrase ---------- */
// Every game is between two linked people, played one after the other within 24 hours.
// A won game is a point on your shared scoreboard.
const GAMES = {
  duel: { name: 'Blitz duel', icon: 'bolt', c: 'var(--c-mango)', line: k => `Play 60 seconds, then ${firstName(k)} tries to beat your score.` },
  voice: { name: 'Say it to me', icon: 'mic', c: 'var(--c-violet)', line: k => `Record one of your phrases. ${firstName(k)} tells you if it sounds right.` },
  guess: { name: 'Mystery phrase', icon: 'puzzle', c: 'var(--c-teal)', line: k => `Write a phrase in their language. ${firstName(k)} guesses what it means.` },
};
const gameOpen = g => g.status === 'open' && Date.parse(g.deadline) > Date.now();
async function pairGames(id) {
  return q(sb.from('kl_games').select('*').or(`and(from_user.eq.${me()},to_user.eq.${id}),and(from_user.eq.${id},to_user.eq.${me()})`).order('created_at', { ascending: false }).limit(60)).catch(() => []);
}
function scoreOf(list, id) {
  const done = list.filter(g => g.status === 'done');
  return { me: done.filter(g => g.winner === me()).length, them: done.filter(g => g.winner === id).length, played: done.length };
}
// One line that says what happened, from my side.
const VERDICT = { perfect: 'Perfect', almost: 'Almost', again: 'Say it again', skip: "Couldn't judge" };
// The words the listener marked as off, quoted: «Hunger» and «Durscht».
function flagged(g) {
  const w = String(g.payload?.front || '').split(/\s+/), idx = g.result?.words || [];
  const list = idx.map(i => w[i]).filter(Boolean).map(x => `«${x.replace(/[.,!?;:]+$/, '')}»`);
  return list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.slice(-1)}` : list[0] || '';
}
// What a finished game says, for a banner or a notification, from my side.
function gameNews(g, k) {
  const n = firstName(k), r = g.result || {}, p = g.payload || {}, mine = g.from_user === me();
  if (g.kind === 'voice' && mine) {
    const off = flagged(g);
    return { title: `${n}: ${VERDICT[r.rating] || 'listened'}`, text: [off ? `Work on ${off}.` : '', r.tip ? `“${r.tip}”` : '', r.path ? `Hear how ${n} says it.` : ''].filter(Boolean).join(' ') || `"${p.front}"` };
  }
  return { title: gameLine(g, k).split(': ')[0], text: gameLine(g, k).split(': ').slice(1).join(': ') };
}
function gameLine(g, k) {
  const n = firstName(k), mine = g.from_user === me(), r = g.result || {}, p = g.payload || {};
  if (g.status === 'open') return gameOpen(g) ? (mine ? `${GAMES[g.kind].name}: waiting for ${n}` : `${GAMES[g.kind].name}: your turn`) : `${GAMES[g.kind].name}: time ran out`;
  if (g.kind === 'duel') {
    const a = mine ? p.score : r.score, b = mine ? r.score : p.score;
    return a === b ? `Blitz duel: draw ${a}–${b}` : a > b ? `Blitz duel: you won ${a}–${b}` : `Blitz duel: ${n} won ${b}–${a}`;
  }
  if (g.kind === 'voice') {
    const verdict = { perfect: 'perfect', almost: 'almost', again: 'say it again', skip: 'could not judge' }[r.rating] || 'heard';
    const off = flagged(g);
    return mine ? `Say it to me: ${n} says "${verdict}"${off ? ` · work on ${off}` : ''}` : `Say it to me: you said "${verdict}"`;
  }
  return mine ? (r.ok ? `Mystery phrase: ${n} guessed it` : `Mystery phrase: ${n} was stumped`) : (r.ok ? 'Mystery phrase: you guessed it' : 'Mystery phrase: it stumped you');
}
function playHtml(k, list) {
  const sc = scoreOf(list, k.id);
  const waiting = list.filter(g => g.to_user === me() && gameOpen(g));
  const lead = sc.me === sc.them ? (sc.played ? 'Level' : 'No game yet') : sc.me > sc.them ? 'You lead' : `${firstName(k)} leads`;
  return `<h2 class="sec">Play together</h2>
    <div class="board">
      <div class="bside">${avatar(S.profile)}<b>${sc.me}</b><small>You</small></div>
      <div class="bmid"><span>${lead}</span><small>${plural(sc.played, 'game')} played</small></div>
      <div class="bside">${avatar(k)}<b>${sc.them}</b><small>${esc(firstName(k))}</small></div>
    </div>
    ${waiting.map(g => `<button class="gturn" data-act="gplay" data-id="${g.id}" style="--gc:${GAMES[g.kind].c}">${IC[GAMES[g.kind].icon]}<span><b>Your turn · ${GAMES[g.kind].name}</b><small>${g.kind === 'duel' ? `Beat ${esc(firstName(k))}'s ${g.payload.score}` : g.kind === 'voice' ? `Listen to ${esc(firstName(k))} and judge` : 'Guess what it means'} · ${Math.max(1, Math.round((Date.parse(g.deadline) - Date.now()) / 36e5))} h left</small></span><em>Play</em></button>`).join('')}
    <div class="gstart">${Object.entries(GAMES).map(([kind, G]) => `<button class="gtile" data-act="gstart" data-kind="${kind}" style="--gc:${G.c}"><span class="gi">${IC[G.icon]}</span><b>${G.name}</b><small>${esc(G.line(k))}</small></button>`).join('')}</div>
    ${list.length ? `<ul class="ghist">${list.slice(0, 6).map(g => `<li class="${g.winner === me() ? 'won' : g.winner ? 'lost' : ''}"><a href="#/g/${g.id}"><span>${esc(gameLine(g, k))}</span><time>${ago(g.done_at || g.created_at)}</time></a></li>`).join('')}</ul>` : ''}`;
}
// After a game changes, the person page and Learn show it straight away.
const afterGame = id => { Object.values(homeCache).forEach(hc => { hc.games = null; }); refreshBadge(); if (location.hash === `#/p/${id}`) renderPerson(id); };

// Blitz duel: the first player sets the score, the second tries to beat it.
function startDuel(k) {
  S.duel = { to: k.id };
  startBlitz();
}
async function finishDuel(res) {
  const d = S.duel; S.duel = null;
  if (!d) return null;
  if (d.to) {
    await q(sb.from('kl_games').insert({ kind: 'duel', from_user: me(), to_user: d.to, payload: { score: res.ok } }));
    return `Sent: ${firstName(personById(d.to))} has 24 hours to beat ${res.ok}.`;
  }
  const g = d.game, target = g.payload.score, mine = res.ok;
  const outcome = mine > target ? 'to' : mine < target ? 'from' : 'draw';
  await q(sb.from('kl_games').update({ status: 'done', done_at: new Date().toISOString(), result: { score: mine, outcome }, winner: outcome === 'to' ? me() : outcome === 'from' ? g.from_user : null }).eq('id', g.id));
  const n = firstName(personById(g.from_user));
  return outcome === 'to' ? `You beat ${n}: ${mine} against ${target}. One point for you.` : outcome === 'draw' ? `Draw with ${n}: ${mine} each.` : `${n} keeps it: ${target} against your ${mine}.`;
}

// A tiny recorder in a sheet: tap to start, tap to stop, listen, send.
function clipRecorder(el, onReady) {
  let mr = null, chunks = [], stream = null, blob = null;
  const btn = $('.crec', el), out = $('.cout', el);
  btn.onclick = async () => {
    if (mr) { mr.stop(); return; }
    try {
      micMode(true);
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch { micMode(false); return toast('Allow the microphone, then try again.', 'bad'); }
    const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find(m => window.MediaRecorder?.isTypeSupported(m)) || '';
    mr = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined); chunks = [];
    mr.ondataavailable = e => e.data.size && chunks.push(e.data);
    mr.onstop = () => {
      stream.getTracks().forEach(t => t.stop()); micMode(false);
      blob = new Blob(chunks, { type: (mr.mimeType || mime || 'audio/webm').split(';')[0] }); mr = null;
      btn.classList.remove('on'); btn.innerHTML = `${IC.mic} Record again`;
      out.innerHTML = `<audio controls src="${URL.createObjectURL(blob)}"></audio>`;
      onReady(blob);
    };
    mr.start(); sfx('tap');
    btn.classList.add('on'); btn.innerHTML = `${IC.stop || IC.x} Stop`;
  };
}
async function uploadClip(blob) {
  const type = blob.type || 'audio/webm';
  const path = `${me()}/game-${crypto.randomUUID()}.${type.includes('mp4') ? 'm4a' : 'webm'}`;
  await q(sb.storage.from(BUCKET).upload(path, blob, { contentType: type, upsert: false }));
  return path;
}

// Say it to me: pick a phrase you learned, record it, your person judges.
function startVoice(k, presetId) {
  const cd = S.cd;
  let pool = cd.cards.filter(x => x.status === 'active' && x.back && cd.states.get(x.id)).sort((a, b) => Date.parse(cd.states.get(b.id).last_reviewed_at || 0) - Date.parse(cd.states.get(a.id).last_reviewed_at || 0)).slice(0, 8);
  const preset = presetId && cd.cards.find(x => x.id === presetId);
  if (preset) pool = [preset, ...pool.filter(x => x.id !== preset.id)].slice(0, 8);
  if (!pool.length) return toast('Learn a few phrases first.');
  let pick = pool[0], blob = null;
  const { el, close } = sheet(`<div class="stack gsheet"><h2>Say it to ${esc(firstName(k))}</h2>
    <p class="mut">Pick a phrase, say it out loud, and ${esc(firstName(k))} tells you if it sounds right.</p>
    <div class="gpicks">${pool.map((x, i) => `<button class="gpick ${i ? '' : 'on'}" data-i="${i}"><b>${esc(x.front)}</b><small>${esc(x.back)}</small></button>`).join('')}</div>
    <button class="btn alt crec">${IC.mic} Tap and say it</button><div class="cout"></div>
    <button class="btn cta" id="gsend" disabled>Send to ${esc(firstName(k))}</button><button class="btn alt" data-close>Cancel</button></div>`);
  $$('.gpick', el).forEach(b => (b.onclick = () => { $$('.gpick', el).forEach(x => x.classList.remove('on')); b.classList.add('on'); pick = pool[+b.dataset.i]; }));
  clipRecorder(el, b => { blob = b; $('#gsend', el).disabled = false; });
  $('#gsend', el).onclick = async () => {
    $('#gsend', el).disabled = true; $('#gsend', el).textContent = 'Sending…';
    try {
      const path = await uploadClip(blob);
      await q(sb.from('kl_games').insert({ kind: 'voice', from_user: me(), to_user: k.id, payload: { card_id: pick.id, front: pick.front, back: pick.back, path } }));
      close(); sfx('coin'); toast(`Sent. ${firstName(k)} will tell you how it sounds.`); afterGame(k.id);
    } catch (e) { $('#gsend', el).disabled = false; $('#gsend', el).textContent = `Send to ${firstName(k)}`; fail(e); }
  };
}
async function answerVoice(g) {
  const p = personById(g.from_user), pl = g.payload, n = firstName(p);
  const url = await signed(pl.path).catch(() => null);
  const words = String(pl.front).split(/\s+/);
  let rating = null, blob = null;
  const marked = new Set();
  const { el, close } = sheet(`<div class="stack gsheet"><h2>${esc(n)} says</h2>
    <div class="gphrase"><b>${esc(pl.front)}</b><small>${esc(pl.back)}</small></div>
    ${url ? `<audio controls autoplay src="${url}"></audio>` : '<p class="mut">The recording could not be loaded.</p>'}
    <p class="glabel">How does it sound?</p>
    <div class="grate">${[['perfect', 'Perfect'], ['almost', 'Almost'], ['again', 'Say it again']].map(([v, l]) => `<button class="pick" data-r="${v}">${l}</button>`).join('')}</div>
    <div class="gfix" hidden>
      <p class="glabel">Show ${esc(n)} how</p>
      <p class="mut small">1. Tap the words that sounded off</p>
      <div class="gwords">${words.map((w, i) => `<button class="gw" data-w="${i}">${esc(w)}</button>`).join('')}</div>
      <p class="mut small">2. Say it the right way: your recording becomes ${esc(n)}'s voice for this phrase</p>
      <button class="btn alt crec">${IC.mic} Say it the right way</button><div class="cout"></div>
      <label class="small">3. A tip, if it helps<input name="tip" maxlength="140" placeholder="e.g. the ch comes from the back of the throat"></label>
    </div>
    <button class="btn cta" id="gdone" disabled>Send to ${esc(n)}</button>
    <button class="link" data-skip>I can't judge this one</button></div>`);
  const fix = $('.gfix', el), done = $('#gdone', el);
  const label = () => { done.textContent = rating === 'perfect' ? `Send "Perfect" to ${n}` : blob || marked.size || $('input[name=tip]', el).value.trim() ? `Send the correction to ${n}` : `Send to ${n}`; };
  $$('[data-r]', el).forEach(b => (b.onclick = () => {
    rating = b.dataset.r;
    $$('[data-r]', el).forEach(x => x.classList.toggle('on', x === b));
    fix.hidden = rating === 'perfect';
    done.disabled = false; label(); sfx('tap');
    if (!fix.hidden) fix.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));
  $$('.gw', el).forEach(b => (b.onclick = () => { const i = +b.dataset.w; marked.has(i) ? marked.delete(i) : marked.add(i); b.classList.toggle('on', marked.has(i)); label(); }));
  $('input[name=tip]', el).oninput = label;
  clipRecorder(el, b => { blob = b; label(); });
  const send = async r => {
    done.disabled = true; done.textContent = 'Sending…';
    try {
      let path = null;
      if (blob && r !== 'skip') {
        path = await uploadClip(blob);
        if (pl.card_id) await q(sb.from('kl_recordings').insert({ card_id: pl.card_id, recorder: me(), path, duration_ms: 0 })).catch(() => {});
      }
      const tip = r === 'skip' ? '' : $('input[name=tip]', el).value.trim();
      const result = { rating: r, ...(path ? { path } : {}), ...(tip ? { tip } : {}), ...(marked.size && r !== 'perfect' && r !== 'skip' ? { words: [...marked].sort((a, b) => a - b) } : {}) };
      await q(sb.from('kl_games').update({ status: 'done', done_at: new Date().toISOString(), result, winner: r === 'perfect' ? g.from_user : null }).eq('id', g.id));
      close(); sfx(r === 'perfect' ? 'lvl' : 'coin');
      toast(r === 'perfect' ? `One point for ${n}.` : r === 'skip' ? 'Thanks.' : path ? `${n} will hear your version.` : `${n} will see your correction.`);
      gain(5); afterGame(g.from_user);
    } catch (e) { done.disabled = false; label(); fail(e); }
  };
  done.onclick = () => rating && send(rating);
  $('[data-skip]', el).onclick = () => send('skip');
}

// A finished game, in full: for the voice game the correction, both recordings, and a way to try again.
async function showGame(id) {
  const g = await q(sb.from('kl_games').select('*').eq('id', id).single()).catch(() => null);
  if (!g) { toast('This game is gone.'); return go('#/people'); }
  const otherId = g.from_user === me() ? g.to_user : g.from_user;
  if (g.status === 'open' && g.to_user === me() && gameOpen(g)) { go(`#/p/${otherId}`); return setTimeout(() => playGame(id), 600); }
  if (location.hash !== `#/p/${otherId}`) { history.replaceState(null, '', `#/p/${otherId}`); await renderPerson(otherId); }
  if (g.from_user === me() && !g.from_seen && g.status === 'done') q(sb.from('kl_games').update({ from_seen: true }).eq('id', id)).catch(() => {});
  const k = personById(otherId), n = firstName(k), r = g.result || {}, pl = g.payload || {}, mine = g.from_user === me();
  let body = '';
  if (g.kind === 'voice') {
    const ws = String(pl.front).split(/\s+/), off = new Set(r.words || []);
    const [mineUrl, theirUrl] = await Promise.all([pl.path ? signed(pl.path).catch(() => null) : null, r.path ? signed(r.path).catch(() => null) : null]);
    body = `<p class="gverdict v-${esc(r.rating || 'open')}">${g.status === 'done' ? esc(VERDICT[r.rating] || 'Heard') : `Waiting for ${esc(n)}`}</p>
      <div class="gphrase"><b>${ws.map((w, i) => off.has(i) ? `<mark class="gflag">${esc(w)}</mark>` : esc(w)).join(' ')}</b><small>${esc(pl.back)}</small></div>
      ${off.size ? `<p class="mut small">${mine ? `${esc(n)} marked` : 'You marked'} the words to work on.</p>` : ''}
      ${r.tip ? `<blockquote class="gtip2">${esc(r.tip)}<cite>${mine ? esc(n) : 'You'}</cite></blockquote>` : ''}
      ${theirUrl ? `<p class="glabel">${mine ? `How ${esc(n)} says it` : 'How you said it'}</p><audio controls ${mine ? 'autoplay' : ''} src="${theirUrl}"></audio>` : ''}
      ${mineUrl ? `<p class="glabel">${mine ? 'How you said it' : `How ${esc(n)} said it`}</p><audio controls src="${mineUrl}"></audio>` : ''}
      ${mine && g.status === 'done' ? `<button class="btn cta" data-g="again">${IC.mic} Try it again for ${esc(n)}</button>${pl.card_id && S.cd?.cards.some(x => x.id === pl.card_id) ? `<button class="btn alt" data-g="practise">Practise this phrase</button>` : ''}` : ''}`;
  } else if (g.kind === 'duel') {
    const a = mine ? pl.score : r.score, b = mine ? r.score : pl.score;
    body = `<p class="gverdict ${g.winner === me() ? 'v-perfect' : g.winner ? 'v-again' : ''}">${g.status !== 'done' ? `Waiting for ${esc(n)}` : g.winner === me() ? 'You won' : g.winner ? `${esc(n)} won` : 'Draw'}</p>
      <div class="board"><div class="bside">${avatar(S.profile)}<b>${a ?? '–'}</b><small>You</small></div><div class="bmid"><span>Blitz duel</span><small>right answers in 60 s</small></div><div class="bside">${avatar(k)}<b>${b ?? '–'}</b><small>${esc(n)}</small></div></div>
      ${g.status === 'done' ? `<button class="btn cta" data-g="rematch">${IC.bolt} Rematch</button>` : ''}`;
  } else {
    body = `<p class="gverdict ${g.winner === me() ? 'v-perfect' : g.winner ? 'v-again' : ''}">${g.status !== 'done' ? `Waiting for ${esc(n)}` : r.ok ? (mine ? `${esc(n)} guessed it` : 'You guessed it') : (mine ? `${esc(n)} was stumped` : 'It stumped you')}</p>
      <div class="gphrase"><b>${esc(pl.front)}</b><small>${esc(pl.back)}</small></div>
      ${r.picked && !r.ok ? `<p class="mut">${mine ? esc(n) : 'You'} picked “${esc(r.picked)}”.</p>` : ''}`;
  }
  const { el, close } = sheet(`<div class="stack gsheet"><h2>${GAMES[g.kind].name} with ${esc(n)}</h2>${body}<button class="btn alt" data-close>Close</button></div>`);
  $('[data-g=again]', el)?.addEventListener('click', () => { close(); startVoice(k, pl.card_id); });
  $('[data-g=practise]', el)?.addEventListener('click', () => { close(); const c2 = S.cd.cards.find(x => x.id === pl.card_id); runRound('review', 'One phrase', [buildEar([c2], S.cd.cards)[0], ...buildReview([c2], S.cd.cards)].filter(Boolean)); });
  $('[data-g=rematch]', el)?.addEventListener('click', () => { close(); startDuel(k); });
}

// Mystery phrase: write a phrase in their language; they guess the meaning from four.
async function startGuess(k) {
  const courses = await q(sb.from('kl_courses').select('id,target_name,target_lang').eq('owner', k.id).order('created_at')).catch(() => []);
  if (!courses.length) return toast(`${firstName(k)} has no course yet.`);
  const tc = courses[0];
  const { el, close } = sheet(`<form class="stack gsheet" data-form="gguess"><h2>Mystery phrase for ${esc(firstName(k))}</h2>
    <p class="mut">Write something ${esc(firstName(k))} could hear from you, in ${esc(tc.target_name)}. If they guess the meaning, they score; if not, you do. Either way it joins their course.</p>
    <label>In ${esc(tc.target_name)}<input name="front" required maxlength="120" lang="${esc(tc.target_lang)}" placeholder="e.g. Ma este én főzök."></label>
    <label>What it means<input name="back" required maxlength="120" placeholder="e.g. Tonight I'm cooking."></label>
    <button class="btn cta" type="submit">Send the mystery</button><button class="btn alt" type="button" data-close>Cancel</button></form>`);
  forms.gguess = async f => {
    await q(sb.from('kl_games').insert({ kind: 'guess', from_user: me(), to_user: k.id, payload: { front: f.front.trim(), back: f.back.trim(), course_id: tc.id } }));
    close(); sfx('coin'); toast(`Sent. Let's see if ${firstName(k)} gets it.`); afterGame(k.id);
  };
}
function answerGuess(g) {
  const p = personById(g.from_user), pl = g.payload, cd = S.cd;
  const others = shuffle([...new Set(cd.cards.filter(x => x.back && x.back !== pl.back).map(x => x.back))]).slice(0, 3);
  const opts = shuffle([pl.back, ...others]);
  const { el, close } = sheet(`<div class="stack gsheet"><h2>${esc(firstName(p))}'s mystery phrase</h2>
    <div class="gphrase big"><b>${esc(pl.front)}</b><button class="ib" id="gsay" aria-label="Listen">${IC.spk}</button></div>
    <p class="glabel">What does it mean?</p>
    <div class="gopts">${opts.map((o, i) => `<button class="opt" data-i="${i}">${esc(o)}</button>`).join('')}</div></div>`);
  $('#gsay', el).onclick = () => speak({ id: `k:game:${g.id}`, front: pl.front });
  speak({ id: `k:game:${g.id}`, front: pl.front });
  $$('.opt', el).forEach(b => (b.onclick = async () => {
    const ok = opts[+b.dataset.i] === pl.back;
    $$('.opt', el).forEach((x, i) => { x.disabled = true; if (opts[i] === pl.back) x.classList.add('ok'); else if (x === b) x.classList.add('no'); });
    sfx(ok ? 'ok' : 'bad');
    try {
      await q(sb.from('kl_games').update({ status: 'done', done_at: new Date().toISOString(), result: { ok, picked: opts[+b.dataset.i] }, winner: ok ? me() : g.from_user }).eq('id', g.id));
      if (pl.course_id) await q(sb.from('kl_cards').insert({ course_id: pl.course_id, front: pl.front, back: pl.back, note: `From ${firstName(p)}`, source: 'kin', created_by: me() })).catch(() => {});
      if (ok) gain(5);
      setTimeout(() => { close(); toast(ok ? 'Right. One point for you, and the phrase is in your course.' : `One point for ${firstName(p)}. The phrase is in your course now.`); loadCourseData().catch(() => {}); afterGame(g.from_user); }, 1300);
    } catch (e) { fail(e); }
  }));
}
async function playGame(id) {
  const g = await q(sb.from('kl_games').select('*').eq('id', id).single()).catch(() => null);
  if (!g || !gameOpen(g) || g.to_user !== me()) { toast('This game is over.'); return afterGame(g?.from_user); }
  if (g.kind === 'duel') { S.duel = { game: g }; return startBlitz(); }
  if (g.kind === 'voice') return answerVoice(g);
  return answerGuess(g);
}
function startGame(kind, k) {
  if (kind === 'duel') return startDuel(k);
  if (kind === 'voice') return startVoice(k);
  return startGuess(k);
}

// Learn: games waiting for you, and results of the ones you started.
function gamesHome(list) {
  if (!list?.length) return '';
  return list.map(g => {
    const p = personById(g.from_user === me() ? g.to_user : g.from_user);
    if (g.to_user === me()) return `<button class="gturn" data-act="gplay" data-id="${g.id}" style="--gc:${GAMES[g.kind].c}">${IC[GAMES[g.kind].icon]}<span><b>${esc(firstName(p))} · ${GAMES[g.kind].name}</b><small>${g.kind === 'duel' ? `Scored ${g.payload.score}. Beat it.` : g.kind === 'voice' ? 'Listen and say if it sounds right' : 'Guess what it means'}</small></span><em>Play</em></button>`;
    return `<div class="gres ${g.winner === me() ? 'won' : g.winner ? 'lost' : ''}">${IC[GAMES[g.kind].icon]}<span>${esc(gameLine(g, p))}</span><a href="#/g/${g.id}">See</a><button class="ib" data-act="gseen" data-id="${g.id}" aria-label="Dismiss">${IC.x}</button></div>`;
  }).join('');
}

// Voices your people recorded for you: shown on Learn, with a round to practise them.
function newVoices(cd) {
  const seen = Number(localStorage.getItem(`kl.voices.${cd.courseId}`) || 0);
  const out = [];
  cd.recs.forEach((recs, cardId) => recs.forEach(r => { if (r.recorder !== me() && Date.parse(r.created_at) > seen) out.push({ r, card: cd.cards.find(x => x.id === cardId) }); }));
  return out.filter(x => x.card).sort((a, b) => Date.parse(b.r.created_at) - Date.parse(a.r.created_at));
}
function voicesCard(cd) {
  const list = newVoices(cd);
  if (!list.length) return '';
  const who = [...new Set(list.map(x => firstName(personById(x.r.recorder))))].join(' and ');
  return `<section class="vcard"><div class="vh">${IC.heart}<span><b>${esc(who)} recorded ${plural(list.length, 'phrase')} for you</b><small>Hear them in ${list.length === 1 ? 'that voice' : 'their voices'} and practise</small></span></div>
    <div class="vlist">${list.slice(0, 3).map(x => `<button class="vph" data-act="vsay" data-id="${x.card.id}">${IC.spk}<b>${esc(x.card.front)}</b></button>`).join('')}</div>
    <button class="btn" data-act="vpractise">Practise with ${list.length === 1 ? 'this voice' : 'these voices'}</button></section>`;
}
function practiseVoices() {
  const cd = S.cd, list = [...new Set(newVoices(cd).map(x => x.card))];
  if (!list.length) return;
  localStorage.setItem(`kl.voices.${cd.courseId}`, String(Date.now()));
  // listening first: the point is to hear the voice
  const qs = list.flatMap(c => [buildEar([c], cd.cards)[0], ...buildReview([c], cd.cards)]).filter(Boolean);
  runRound('review', 'Their voices', qs);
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
  let msgs = await q(sb.from('kl_nudges').select('*').or(`and(from_user.eq.${me()},to_user.eq.${id}),and(from_user.eq.${id},to_user.eq.${me()})`).order('created_at', { ascending: false }).limit(30)).catch(() => []);
  if (msgs.some(m => m.to_user === me() && !m.seen)) {
    sb.from('kl_nudges').update({ seen: true }).eq('from_user', id).eq('to_user', me()).eq('seen', false).then(() => refreshBadge());
    Object.values(homeCache).forEach(hc => { hc.nudges = (hc.nudges || []).filter(n => n.from_user !== id); });
  }
  const threadHtml = () => {
    const list = [...msgs].reverse();
    if (!list.length) return `<p class="mut small tempty">Cheers, nudges and notes you send each other show here.</p>`;
    const lastMine = [...list].reverse().find(m => m.from_user === me());
    return list.map(m => {
      const mineMsg = m.from_user === me();
      const t = m.message || (m.kind === 'cheer' ? 'Proud of you.' : 'Time for your phrases?');
      const tag = m.kind === 'nudge' ? `${IC.bolt} Nudge` : m.message ? '' : `${IC.heart} Cheer`;
      return `<div class="msgb ${mineMsg ? 'me' : 'them'}">${tag ? `<small>${tag}</small>` : ''}<span>${esc(t)}</span><time>${ago(m.created_at)}${mineMsg && m === lastMine ? ` · ${m.seen ? 'Seen' : 'Sent'}` : ''}</time></div>`;
    }).join('');
  };
  const paintThread = () => { const el = $('#thread'); if (el) { el.innerHTML = threadHtml(); el.scrollTop = el.scrollHeight; } };
  const onLive = e => { const n = e.detail; if (n.from_user !== id) return; msgs.unshift({ ...n, seen: true }); paintThread(); sb.from('kl_nudges').update({ seen: true }).eq('id', n.id).then(() => refreshBadge()); };
  window.addEventListener('kl:nudge', onLive);
  window.addEventListener('hashchange', () => window.removeEventListener('kl:nudge', onLive), { once: true });
  let games = await pairGames(id);
  const a = soc[id], mine = soc[me()];
  const duo = await duoStreak(id);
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
    const lead = a.week === mine.week ? 'Neck and neck this week' : a.week > mine.week ? `${firstName(k)} leads by ${a.week - mine.week} XP this week.` : `You lead by ${mine.week - a.week} XP this week.`;
    view(`<header class="top slim" style="--brand:${esc(k.color)}"><div class="wrap">
      <a class="back light" href="#/people">${IC.back} People</a>
      <div class="phead">${avatar(k, 'lg')}<div><h1>${esc(k.display_name)}</h1><p>${esc(RELATIONS[k.relation])} · Level ${level(a.xp).l} · ${level(a.xp).t}</p></div></div>
      <div class="chips"><span class="chip">${IC.fire} ${a.streakNow} day streak</span><span class="chip">${IC.bolt} ${a.today} XP today</span><span class="chip">${a.week} XP this week</span></div>
    </div></header>
    <div class="wrap pad">
      <div class="greet small">${kin(a.week > mine.week ? 'sad' : 'happy')}<div class="bub">${esc(lead)}</div></div>
      <div class="duo"><span class="flame ${duo.n ? 'on' : ''}">${IC.fire}<b>${duo.n}</b></span><span><b>${duo.n ? `${plural(duo.n, 'day')} in a row together` : 'Your shared flame is not lit yet'}</b><small>It grows on days when you both reach your goal.</small></span></div>
      <section class="chat"><h2 class="sec">You and ${esc(firstName(k))}</h2>
        <div class="thread" id="thread">${threadHtml()}</div>
        <form data-form="msg" class="inline"><input name="message" placeholder="Write to ${esc(firstName(k))}" maxlength="140" aria-label="Message"><button class="btn small" type="submit">Send</button></form>
        <div class="row2"><button class="btn alt" data-act="cheer">${IC.heart} Cheer</button><button class="btn alt" data-act="nudge">${IC.bolt} Nudge</button></div>
      </section>
      <section class="playtog" id="playtog">${playHtml(k, games)}</section>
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
      const row = await q(sb.from('kl_nudges').insert({ from_user: me(), to_user: id, kind, message }).select().single());
      msgs.unshift(row);
      paintThread();
      sfx('coin');
      toast(message ? `Sent to ${firstName(k)}.` : kind === 'cheer' ? `Cheer sent to ${firstName(k)}.` : `${firstName(k)} will see your nudge.`);
    };
    actions.gstart = d => startGame(d.kind, k);
    actions.gplay = d => playGame(d.id);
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
// Your mistakes: what is still to fix, what you answered, and where the mistakes gather.
const KIND_LABEL = { mean: 'Meaning', rev: 'Choose the phrase', listen: 'Listening', build: 'Word order', dict: 'Dictation', hear: 'Listening', say: 'Speaking', spot: 'Grammar' };
async function renderMistakes() {
  loading();
  const cd = await ensureCourseData();
  const log = await loadMistakes(cd).catch(() => []);
  const byCard = new Map();
  for (const m of log) { if (!byCard.has(m.card_id)) byCard.set(m.card_id, m); }
  const open = toFix(cd);
  const fixed = cd.cards.filter(x => (cd.states.get(x.id)?.misses || 0) > 0 && !(cd.states.get(x.id)?.fix_left > 0))
    .sort((a, b) => Date.parse(cd.states.get(b.id).last_reviewed_at || 0) - Date.parse(cd.states.get(a.id).last_reviewed_at || 0)).slice(0, 12);
  const groups = mistakeGroups(cd, open).slice(0, 3);
  const kinds = new Map();
  for (const m of log.slice(0, 60)) if (m.kind) kinds.set(m.kind, (kinds.get(m.kind) || 0) + 1);
  const weakKind = [...kinds.entries()].sort((a, b) => b[1] - a[1])[0];
  const item = (x, done) => {
    const st = cd.states.get(x.id) || {}, m = byCard.get(x.id);
    const left = st.fix_left || 0;
    return `<li class="mk ${done ? 'fixed' : ''}">
      <div class="mkt"><b>${esc(x.front)}</b><button class="ib" data-act="say" data-id="${x.id}" aria-label="Listen">${IC.spk}</button></div>
      <p class="mut">${esc(x.back || '')}</p>
      ${!done && m?.given ? `<p class="mkg"><span>You answered</span> <s>${esc(m.given)}</s></p>` : ''}
      <p class="mkm">${done ? `${IC.check} Fixed` : `<span class="dots">${Array.from({ length: FIX_ROUNDS }, (_, i) => `<i class="${i < FIX_ROUNDS - left ? 'on' : ''}"></i>`).join('')}</span> ${left} more right ${left === 1 ? 'answer' : 'answers'} to fix it`}${st.misses > 1 ? ` · missed ${st.misses} times` : ''}${m?.kind && !done ? ` · ${KIND_LABEL[m.kind] || ''}` : ''}</p>
    </li>`;
  };
  view(`<header class="top slim"><div class="wrap"><h1>Your mistakes</h1><p>Every phrase you miss comes back until you get it right ${FIX_ROUNDS} rounds in a row.</p></div></header>
  <div class="wrap pad">
    ${open.length ? `<button class="btn big bad" data-act="fixnow">${IC.target} Fix ${plural(Math.min(8, open.length), 'phrase')} now</button>` : `<div class="empty">${kin('happy')}<p>Nothing to fix. Every phrase you missed is now right.</p></div>`}
    ${groups.length && open.length > 1 ? `<h2 class="sec">Where your mistakes gather</h2><div class="mkgroups">${groups.map(g => `<div class="mkgr"><b>${g.n}</b><span>${esc(g.label)}</span></div>`).join('')}</div>
      ${weakKind && weakKind[1] >= 3 ? `<p class="mut small">Most misses happen in <b>${esc((KIND_LABEL[weakKind[0]] || weakKind[0]).toLowerCase())}</b> exercises.</p>` : ''}
      ${groups[0]?.gram ? `<a class="link" href="#/grammar">Review the grammar lesson</a>` : ''}` : ''}
    ${open.length ? `<h2 class="sec">To fix · ${open.length}</h2><ul class="mklist">${open.map(x => item(x, false)).join('')}</ul>` : ''}
    ${fixed.length ? `<h2 class="sec">Fixed lately</h2><ul class="mklist">${fixed.map(x => item(x, true)).join('')}</ul>` : ''}
  </div>`, 'progress');
  actions.fixnow = () => startFix();
  actions.say = d => { const x = cd.cards.find(c2 => c2.id === d.id); if (x) speak(x); };
}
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
    <a class="fixlink" href="#/mistakes">${IC.target}<span><b>Your mistakes</b><small>${toFix(S.cd).length ? `${plural(toFix(S.cd).length, 'phrase')} to fix` : 'Nothing to fix right now'}</small></span>${IC.arrow}</a>
    <h2 class="sec">Last 7 days</h2>
    <div class="week plan">${days.map(d => { const v = S.days[d] || 0; return `<div class="wd"><span class="wv">${v || ''}</span><span class="wb"><i class="${v >= goal() ? 'hit' : ''}" style="height:${(v / max) * 100}%"></i></span><span class="wl">${wk[new Date(d + 'T12:00').getDay()]}</span></div>`; }).join('')}
      <span class="goal" style="bottom:calc(28px + ${(goal() / max) * 110}px)">goal</span></div>
    <p class="mut small">Reach ${goal()} XP a day to keep your streak. Every 7 days in a row earns a shield that saves a missed day.</p>
    <h2 class="sec">What you can do</h2>
    <div class="plan">${situations(S.cd).map(s => { const x = situationStats(s, S.cd); const pct = x.cards.length ? Math.round((x.known / x.cards.length) * 100) : 0; return `<div class="pr0 ${x.mastered ? 'ok' : ''}"><span class="n">${x.mastered ? IC.check : sitIcon(s)}</span><span><b>I can handle: ${esc(s.title)}</b><small>${x.mastered ? 'Mastered' : `${pct}% known for good`}</small></span></div>`; }).join('')}</div>
    <h2 class="sec">Shop</h2>
    <div class="mission"><span class="lbl">Streak shield · ${100} XP · you have ${Math.max(0, st.xp - st.spent)} to spend</span>
      <p>Saves your streak on a day you miss. You can hold 2.</p>
      <button class="did" data-act="shield" ${st.shield >= 2 || st.xp - st.spent < 100 ? 'disabled' : ''}>${st.shield >= 2 ? 'You have 2 shields' : 'Buy a shield'}</button></div>
    <button class="btn alt" data-act="recap">Share my week</button>
    <h2 class="sec">Badges</h2>
    <div class="badges">${BADGES.map(b => `<div class="bdg ${st.badges[b.id] ? 'got' : ''}"><span class="bi">${IC[b.i]}</span><b>${esc(b.n)}</b><span>${esc(b.d)}</span></div>`).join('')}</div>
  </div>`, 'progress');
  actions.shield = async () => { st.spent += 100; st.shield = Math.min(2, st.shield + 1); await saveStats(); sfx('coin'); toast('Shield added. Your streak is safer.'); renderProgress(); };
  actions.recap = () => shareWeek();
  saveStats().catch(() => {});
}

/* ---------- you ---------- */
const swatch = k => `linear-gradient(160deg, ${k.kc} 0 36%, ${k.band} 36% 47%, ${k.kc} 47% 60%, ${k.band} 60% 68%, ${k.kc} 68% 80%, ${k.stripe} 80% 88%, ${k.belly} 88%)`;
function kinPalette(c) {
  const cur = kinSchemeFor(c?.target_lang);
  return `<div class="plan stack"><h3>Kin's colours${c ? ` in ${esc(c.target_name)}` : ''}</h3>
    <p class="mut small">Every language has its own Kin. Pick the colours you like.</p>
    <div class="kinpal">${KIN_SCHEMES.map(k => `<button type="button" data-act="kinpal" data-id="${k.id}" aria-pressed="${k.id === cur.id}"><i style="background:${swatch(k)}"></i>${esc(k.name)}</button>`).join('')}</div></div>`;
}
function renderMe() {
  const c = course();
  view(`<header class="top slim"><div class="wrap"><div class="phead">${avatar(S.profile, 'lg')}<div><h1>${esc(S.profile.display_name)}</h1><p>${esc(S.user.email)}</p></div></div></div></header>
  <div class="wrap pad">
    <div class="mehero">${kin(streakOf(S.stats) >= 3 ? 'fire' : 'wave')}<small>Tap Kin: he runs through his colours, keeps a new one, then catches one of your words</small>${(localStorage.getItem('kl.k3') || '').startsWith('off') ? `<small class="k3off">3D Kin is off on this phone (${esc(localStorage.getItem('kl.k3').slice(5, 80))})</small>` : ''}</div>
    ${planCard()}
    <form data-form="me" class="plan stack"><h3>You</h3>
      <label>Name<input name="display_name" value="${esc(S.profile.display_name)}" required></label>
      <fieldset><legend class="lbl">Your colour, on your voice and your progress</legend>
        <div class="swatches">${KIN_COLORS.map(col => `<label><input type="radio" name="color" value="${col}" ${col === S.profile.color ? 'checked' : ''}><span style="background:${col}"></span></label>`).join('')}</div></fieldset>
      <button class="btn alt" type="submit">Save</button></form>
    <div class="plan stack"><h3>Daily goal</h3>
      <div class="chips">${[[20, 'Relaxed'], [50, 'Regular'], [100, 'Serious'], [150, 'Intense']].map(([n, l]) => `<button class="pick ${goal() === n ? 'on' : ''}" data-act="goal" data-n="${n}">${l} · ${n} XP</button>`).join('')}</div>
      <button class="pick ${prefs.fx ? 'on' : ''}" data-act="snd">${prefs.fx ? IC.spk : IC.mute} Sounds and vibration ${prefs.fx ? 'on' : 'off'}</button>
      <button class="pick ${localStorage.getItem('kl.autonext') === 'off' ? '' : 'on'}" data-act="autonext">${IC.arrow} ${localStorage.getItem('kl.autonext') === 'off' ? 'Tap Continue after every answer' : 'Right answers move on by themselves'}</button></div>
    ${reminderBox()}
    ${speaksPicker()}
    ${c ? `<form data-form="life" class="plan stack"><h3>Your life in ${esc(c.target_name)}</h3>
      <p class="mut small">I write every phrase from this. Update it when something changes: a new job, a trip, new people.</p>
      <textarea name="context" rows="5">${esc(c.context)}</textarea>
      <label>Level<select name="level">${Object.entries(LEVEL_LABELS).map(([v, l]) => `<option value="${v}" ${v === c.level ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <button class="btn alt" type="submit">Save</button></form>` : ''}
    <div class="plan stack"><h3>Your languages</h3>
      ${S.courses.map(x => `<a class="pr0 ${x.id === S.courseId ? 'next' : ''}" href="#/course/${x.id}"><span class="n">${esc(langByCode(x.target_lang).hello.charAt(0))}</span><span><b>${esc(x.target_name)}${x.id === S.courseId ? ' <em class="nowtag">Learning now</em>' : ''}</b><small>${x.dialect ? esc(x.dialect) + ' · ' : ''}${esc(LEVEL_LABELS[x.level] || '')} · Edit or delete</small></span>${IC.arrow}</a>`).join('')}
      <a class="btn alt" href="#/start">${IC.plus} Learn another language</a></div>
    <button class="btn alt" data-act="out">Sign out</button>
    <p class="foot"><a href="${LEGAL.privacy}">Privacy policy</a> · <a href="${LEGAL.terms}">Terms of use</a> · <button class="link" data-act="delacct">Delete my account</button></p>
    ${NATIVE ? '' : '<p class="foot">Add Kinlingo to your home screen: in Safari, tap Share, then "Add to Home Screen".</p>'}
  </div>`, 'me');
  forms.me = async f => { S.profile = await q(sb.from('kl_profiles').update({ display_name: f.display_name.trim(), color: f.color }).eq('id', me()).select().single()); sfx('coin'); toast('Saved.'); renderMe(); };
  forms.life = async f => { Object.assign(c, await q(sb.from('kl_courses').update({ context: f.context.trim(), level: f.level }).eq('id', c.id).select().single())); toast('Saved. New phrases will follow it.'); };
  actions.goal = async d => { S.stats.goal = Number(d.n); localStorage.setItem('kl.goal', d.n); sfx('tap'); renderMe(); await saveStats(); };
  actions.kinpal = d => {
    setKinScheme(c?.target_lang, d.id);
    document.querySelectorAll('.kinpal button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.id === d.id)));
    sfx('tap'); cheer(document.querySelector('.mehero .kin'));
  };
  bindReminders();
  bindSpeaks(renderMe);
  actions.snd = () => { prefs.fx = !prefs.fx; sfx('tap'); renderMe(); };
  actions.autonext = () => { localStorage.setItem('kl.autonext', localStorage.getItem('kl.autonext') === 'off' ? 'on' : 'off'); sfx('tap'); renderMe(); };
  actions.pick = d => { S.courseId = d.id; localStorage.setItem('kl.course', d.id); S.cd = null; go('#/today'); };
  if (!renderMe.fresh) { renderMe.fresh = true; loadPlan().then(() => { if (location.hash === '#/me') renderMe(); }).finally(() => setTimeout(() => (renderMe.fresh = false), 1000)); }
  actions.out = async () => { await storeLogout(); await sb.auth.signOut(); };
  actions.delacct = () => {
    const sh = sheet(`<h2>Delete your account?</h2>
      <p>Your languages, phrases, progress and the voices you recorded are deleted for good. People you learn with keep their own courses.</p>
      ${['plus', 'duo'].includes(S.plan?.plan) && NATIVE ? `<p class="mut small">Deleting the account does not stop a ${STORE_NAME} subscription. Cancel it first in your ${STORE_NAME} settings.</p>` : ''}
      <form data-form="delacct" class="stack"><label>Type DELETE to confirm<input name="word" autocomplete="off" autocapitalize="characters" required></label>
      <button class="btn bad" type="submit">Delete my account</button><button class="btn alt" type="button" data-close>Keep it</button></form>`);
    forms.delacct = async f => {
      if (f.word.trim().toUpperCase() !== 'DELETE') return toast('Type DELETE to confirm.', 'bad');
      await deleteAccount();
      sh.close();
      await storeLogout();
      Object.keys(localStorage).filter(k => k.startsWith('kl.')).forEach(k => localStorage.removeItem(k));
      await sb.auth.signOut().catch(() => {});
      toast('Your account is deleted.');
    };
  };
}

/* ---------- reminders ---------- */
const WD = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const pushOK = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
function reminderBox() {
  const n = S.profile.notify || {};
  const shifts = S.profile.shifts || [];
  const on = pushOK() && Notification.permission === 'granted' && localStorage.getItem('kl.push') === '1';
  const iosHint = /iPhone|iPad/.test(navigator.userAgent) && !standalone();
  return `<div class="plan stack"><h3>Reminders</h3>
    ${iosHint ? `<p class="note small">On iPhone, reminders work once Kinlingo is on your home screen: tap Share, then "Add to Home Screen", and open it from there.</p>` : ''}
    ${!pushOK() ? '<p class="mut small">This browser cannot show notifications.</p>'
      : on ? `<p class="ok">Notifications are on.</p><button class="pick" data-act="ptest">Send me a test</button>`
      : `<button class="btn" data-act="pon">Turn on notifications</button>`}
    <label class="row-l"><input type="checkbox" data-n="streak" ${n.streak !== false ? 'checked' : ''}> At 20:00 if my streak is in danger</label>
    <label class="row-l"><input type="checkbox" data-n="people" ${n.people !== false ? 'checked' : ''}> When my people cheer me on or challenge me</label>
    <label class="row-l"><input type="checkbox" data-n="shift" ${n.shift !== false ? 'checked' : ''}> 30 minutes before my shifts</label>
    <p class="lbl">My shifts</p>
    <div class="shifts">${shifts.map((x, i) => `<span class="pick on">${WD[x.day - 1]} ${esc(x.time)} <button class="x" data-act="sdel" data-i="${i}" aria-label="Remove">${IC.x}</button></span>`).join('') || '<span class="mut small">None yet.</span>'}</div>
    <form data-form="shift" class="inline"><select name="day" aria-label="Day">${WD.map((d, i) => `<option value="${i + 1}">${d}</option>`).join('')}</select><input type="time" name="time" value="07:00" required aria-label="Start time"><button class="btn small" type="submit">Add</button></form>
    <label class="row-l"><input type="checkbox" data-league ${S.profile.league !== false ? 'checked' : ''}> Take part in the weekly league</label>
  </div>`;
}
function b64ToBytes(b64) {
  const s = atob((b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(s, ch => ch.charCodeAt(0));
}
async function saveProfile(patch) {
  S.profile = await q(sb.from('kl_profiles').update(patch).eq('id', me()).select().single());
}
function bindReminders() {
  actions.pon = async () => {
    if (await Notification.requestPermission() !== 'granted') return toast('Notifications are blocked. Allow them in your phone settings.', 'bad');
    const reg = await navigator.serviceWorker.register('sw.js');
    await navigator.serviceWorker.ready;
    const { publicKey } = await pushFn('vapid');
    const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(publicKey) });
    const j = sub.toJSON();
    await q(sb.from('kl_push_subs').upsert({ user_id: me(), endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth }, { onConflict: 'endpoint' }));
    await saveProfile({ tz: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Zurich' });
    localStorage.setItem('kl.push', '1');
    await pushFn('test');
    toast('Notifications are on.');
    renderMe();
  };
  actions.ptest = async () => { const r = await pushFn('test'); toast(r.sent ? 'Sent. Look at your notifications.' : 'No device found: turn notifications on again.'); };
  $$('[data-n]').forEach(cb => (cb.onchange = async () => { await saveProfile({ notify: { ...(S.profile.notify || {}), [cb.dataset.n]: cb.checked } }); toast('Saved.'); }));
  const lg = $('[data-league]');
  if (lg) lg.onchange = async () => { await saveProfile({ league: lg.checked }); toast(lg.checked ? 'You are in the league.' : 'You left the league.'); };
  forms.shift = async f => {
    const shifts = [...(S.profile.shifts || []), { day: Number(f.day), time: f.time }].sort((a, b) => a.day - b.day || a.time.localeCompare(b.time));
    await saveProfile({ shifts, tz: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Zurich' });
    renderMe();
  };
  actions.sdel = async d => { const shifts = [...(S.profile.shifts || [])]; shifts.splice(Number(d.i), 1); await saveProfile({ shifts }); renderMe(); };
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
    loadPlan().then(() => { if (onHome()) renderHome(true); });
  } catch (e) { fail(e); }
  if (/access_token|error_description|type=/.test(location.hash)) history.replaceState(null, '', location.pathname + '#/today');
  // Kin catches words from your own phrases, and says the one he caught
  setKinWords(() => (S.cd?.cards || []).filter(x => x.status === 'active' && x.front && x.front.length <= 22 && S.cd.states.get(x.id)).slice(-40), card => speak(card));
  kinIdle(true);
  window.__klUser = me(); listenLive(); refreshBadge(); heartbeat(); resumeJobs().catch(() => {}); setTimeout(checkUpdate, 4000);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  if (S.stats && !S.stats.goal) S.stats.goal = goal();
  const pending = localStorage.getItem('kl.join');
  if (pending) return go(`#/join/${pending}`);
  if (localStorage.getItem('kl.pending')) { try { if (await finishPending()) return; } catch (e) { fail(e); } }
  const snap = S.courseId && loadSnapshot(S.courseId);
  if (snap) {
    S.cd = snap;
    route();
    whenIdle().then(loadCourseData).then(() => { if (onHome() && !document.body.classList.contains('playing')) renderHome(true); }).catch(e => console.warn('refresh', e));
    return;
  }
  route();
}
// Coming back from an email link: a used or expired link lands here with an error, a good one with a session.
{
  const h = location.hash;
  const err = /error_code=([^&]+)/.exec(h)?.[1];
  if (err) {
    history.replaceState(null, '', location.pathname + '#/signin');
    setTimeout(() => toast(err === 'otp_expired'
      ? 'This link was already used or has expired. If you confirmed your email, just sign in.'
      : 'That link did not work. Sign in, or ask for a new link.'), 900);
  } else if (/access_token/.test(h) && /type=signup/.test(h)) {
    setTimeout(() => toast('Your email is confirmed. Welcome to Kinlingo.'), 1500);
  }
}
sb.auth.onAuthStateChange((event, session) => {
  if (event === 'PASSWORD_RECOVERY') { history.replaceState(null, '', location.pathname + '#/newpass'); booted = null; setTimeout(() => boot(session), 0); return; }
  if (session?.user && storeReady()) storeLogin(session.user.id)?.catch?.(e => console.warn('store', e));
  if (event === 'SIGNED_OUT' && liveCh) { sb.removeChannel(liveCh); liveCh = null; }
  if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'INITIAL_SESSION') setTimeout(() => boot(session), 0);
});
