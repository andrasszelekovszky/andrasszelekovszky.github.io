// Kinlingo inside the iPhone and Android apps (Capacitor). On the web this file does nothing.
// It must be imported before game.js: it gives the app the phone's own speech recognition under
// the browser's SpeechRecognition name, so the speaking exercises work unchanged.

const C = window.Capacitor;
export const NATIVE = !!C?.isNativePlatform?.();
export const PLATFORM = NATIVE ? C.getPlatform() : 'web';
const plugin = name => (NATIVE ? C.registerPlugin(name) : null);

// RevenueCat public SDK keys. They are meant to be in the app: they can only read offerings
// and start purchases. Fill them in from RevenueCat > Project > API keys.
const RC_KEYS = { ios: '', android: '' };

/* ---------- speech recognition: the phone's own engine ---------- */
if (NATIVE) {
  const Speech = plugin('SpeechRecognition');

  class NativeRecognition {
    constructor() {
      this.lang = 'en-GB'; this.interimResults = true; this.maxAlternatives = 3; this.continuous = false;
      this.onresult = null; this.onerror = null; this.onend = null; this._subs = []; this._live = false;
    }
    async start() {
      try {
        const p = await Speech.checkPermissions().catch(() => ({}));
        if (p.speechRecognition !== 'granted') {
          const r = await Speech.requestPermissions();
          if (r.speechRecognition !== 'granted') return this._fail('not-allowed');
        }
        const { available } = await Speech.available();
        if (!available) return this._fail('service-not-allowed');
        this._live = true;
        this._subs.push(await Speech.addListener('partialResults', d => this._emit(d?.matches ?? [], false)));
        this._subs.push(await Speech.addListener('listeningState', d => { if (d?.status === 'stopped') this._end(); }));
        const out = await Speech.start({ language: this.lang, maxResults: this.maxAlternatives, partialResults: true, popup: false });
        if (out?.matches?.length) this._emit(out.matches, true);
      } catch (e) {
        this._fail(/permission/i.test(String(e?.message)) ? 'not-allowed' : 'no-speech');
      }
    }
    stop() { if (this._live) Speech.stop().catch(() => {}).finally(() => this._end()); }
    abort() { this.stop(); }
    _emit(matches, isFinal) {
      if (!matches.length || !this.onresult) return;
      const res = Object.assign(matches.map(t => ({ transcript: t, confidence: 0 })), { isFinal });
      this.onresult({ resultIndex: 0, results: [res] });
    }
    _fail(error) { this.onerror?.({ error }); this._end(); }
    _end() {
      if (!this._live && !this._subs.length) return;
      this._live = false;
      this._subs.forEach(s => s.remove?.()); this._subs = [];
      this.onend?.();
    }
  }
  window.SpeechRecognition = NativeRecognition;
  window.webkitSpeechRecognition = NativeRecognition;
}

/* ---------- shell: status bar, back button, links that leave the app ---------- */
if (NATIVE) {
  document.documentElement.classList.add('native', `native-${PLATFORM}`);
  const App = plugin('App'), Browser = plugin('Browser');
  App.addListener('backButton', () => {
    const ov = document.querySelector('#ov');
    if (ov && !ov.hidden) { ov.hidden = true; ov.innerHTML = ''; return; }
    const quit = document.querySelector('#quit');
    if (quit) return quit.click();
    if (!location.hash || location.hash === '#/today') return App.exitApp();
    history.back();
  });
  document.addEventListener('click', e => {
    const a = e.target.closest?.('a[href^="http"]');
    if (!a || a.host === location.host) return;
    e.preventDefault();
    Browser.open({ url: a.href });
  }, true);
}
export const openLink = url => (NATIVE ? plugin('Browser').open({ url }) : window.open(url, '_blank', 'noopener'));

/* ---------- subscriptions: App Store and Google Play through RevenueCat ---------- */
const Purchases = plugin('Purchases');
let rcReady = null;

export const storeReady = () => NATIVE && !!RC_KEYS[PLATFORM];

// Call when someone signs in: purchases then belong to their Kinlingo account.
export function storeLogin(userId) {
  if (!storeReady() || !userId) return null;
  rcReady = rcReady
    ? rcReady.then(() => Purchases.logIn({ appUserID: userId })).catch(() => {})
    : Purchases.configure({ apiKey: RC_KEYS[PLATFORM], appUserID: userId }).catch(e => { rcReady = null; throw e; });
  return rcReady;
}
export async function storeLogout() { if (rcReady) await Purchases.logOut().catch(() => {}); }

// The store's own prices, per plan ('plus', 'duo') and cycle ('month', 'year').
// RevenueCat offerings are named after the plans, with a monthly and an annual package each.
export async function storeOffers() {
  if (!storeReady() || !rcReady) return null;
  await rcReady;
  const o = await Purchases.getOfferings();
  const out = {};
  for (const plan of ['plus', 'duo']) {
    const off = o?.all?.[plan];
    if (!off) continue;
    const pick = t => off.availablePackages?.find(p => p.packageType === t);
    out[plan] = { month: pick('MONTHLY'), year: pick('ANNUAL') };
  }
  return out;
}

// Returns true when the purchase went through, false when the person cancelled.
export async function storeBuy(pkg) {
  try {
    await Purchases.purchasePackage({ aPackage: pkg });
    return true;
  } catch (e) {
    if (e?.userCancelled || /cancel/i.test(String(e?.code ?? e?.message))) return false;
    throw e;
  }
}
export async function storeRestore() {
  const r = await Purchases.restorePurchases();
  return Object.keys(r?.customerInfo?.entitlements?.active ?? {});
}
export async function storeManage() {
  const r = await Purchases.getCustomerInfo().catch(() => null);
  const url = r?.customerInfo?.managementURL
    || (PLATFORM === 'ios' ? 'https://apps.apple.com/account/subscriptions' : 'https://play.google.com/store/account/subscriptions');
  return openLink(url);
}
