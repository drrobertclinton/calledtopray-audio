// Called to Pray — app shell, router and boot.
import { $, icon, toast, closeAllSheets } from './util.js';
import { state, initAuth, onChange, syncPending, markActive } from './store.js';
import { mountPlayer } from './audio.js';
import { renderToday } from './views/today.js';
import { renderPray } from './views/pray.js';
import { renderGroups, handleJoinLink } from './views/groups.js';
import { renderListen, renderReader } from './views/listen.js';
import { renderMe } from './views/me.js';
import { renderOnboarding } from './views/onboarding.js';
import { kidsOn, parentUnlocked, KIDS_TABS, renderKidsHome, renderKidsPray, renderKidsVerses, renderKidsFamily, renderKidsGrown } from './views/kids.js';
import './install.js';

const TABS = [
  { k: 'today', n: 'Today', icon: 'sun' },
  { k: 'pray', n: 'Pray', icon: 'pray' },
  { k: 'groups', n: 'Groups', icon: 'users' },
  { k: 'listen', n: 'Listen & Read', icon: 'book' },
  { k: 'me', n: 'Me', icon: 'user' },
];
const KIDS_TAB_LIST = [
  { k: 'kids', n: 'Home', icon: 'sun' },
  { k: 'kpray', n: 'Pray', icon: 'pray' },
  { k: 'kverses', n: 'Verses', icon: 'book' },
  { k: 'kfamily', n: 'Family', icon: 'family' },
  { k: 'kgrown', n: 'Grown-ups', icon: 'lock' },
];
const lastRoute = {};
let barMode = null;

function mountTabbar() {
  const bar = $('#tabbar');
  const kids = kidsOn();
  document.body.classList.toggle('kids', kids);
  if (barMode === kids) return;
  barMode = kids;
  const list = kids ? KIDS_TAB_LIST : TABS;
  bar.innerHTML = `<nav class="tabs" aria-label="Main">${list.map(t => `<button data-tab="${t.k}" aria-label="${t.n}">${icon(t.icon)}<span>${t.n === 'Listen & Read' ? 'Listen' : t.n}</span></button>`).join('')}</nav>`;
  bar.onclick = e => {
    const b = e.target.closest('[data-tab]'); if (!b) return;
    const k = b.dataset.tab;
    const cur = currentTab();
    // Tapping the active tab returns to its top; otherwise restore where they were.
    go(k === cur ? '#/' + k : (lastRoute[k] || '#/' + k));
  };
}
function currentTab() {
  const p = location.hash.replace(/^#\/?/, '').split('/')[0] || (kidsOn() ? 'kids' : 'today');
  return p === 'read' ? 'listen' : p;
}
export function go(hash) { if (location.hash === hash) route(); else location.hash = hash; }
window.ctpGo = go;

let renderSeq = 0;
export async function route() {
  const app = $('#app');
  const seq = ++renderSeq;
  mountTabbar();
  // Kids version: children stay on the kids screens unless a parent has unlocked the grown-up area.
  const first = location.hash.replace(/^#\/?/, '').split('/')[0] || 'today';
  if (kidsOn() && !KIDS_TABS.includes(first) && !parentUnlocked()) { location.hash = '#/kids'; return; }
  if (!kidsOn() && KIDS_TABS.includes(first)) { location.hash = '#/today'; return; }
  if (needsOnboarding() && !kidsOn()) {
    $('#tabbar').hidden = true;
    document.body.classList.add('onboarding');
    await renderOnboarding(app, () => { document.body.classList.remove('onboarding'); go('#/today'); });
    return;
  }
  $('#tabbar').hidden = false;
  const parts = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  const tab = parts[0] || 'today';
  const t = tab === 'read' ? 'listen' : tab;
  lastRoute[t] = location.hash || '#/today';
  document.querySelectorAll('#tabbar [data-tab]').forEach(b => {
    const on = b.dataset.tab === t;
    b.classList.toggle('on', on);
    b.setAttribute('aria-current', on ? 'page' : 'false');
  });
  closeAllSheets();
  const keepScroll = app.dataset.route === location.hash;
  app.dataset.route = location.hash;
  try {
    if (tab === 'kids') await renderKidsHome(app);
    else if (tab === 'kpray') await renderKidsPray(app, parts.slice(1));
    else if (tab === 'kverses') await renderKidsVerses(app, parts.slice(1));
    else if (tab === 'kfamily') await renderKidsFamily(app);
    else if (tab === 'kgrown') await renderKidsGrown(app);
    else if (tab === 'today' || !tab) await renderToday(app, parts.slice(1));
    else if (tab === 'pray') await renderPray(app, parts.slice(1));
    else if (tab === 'groups') await renderGroups(app, parts.slice(1));
    else if (tab === 'listen') await renderListen(app, parts.slice(1));
    else if (tab === 'read') await renderReader(app, parts.slice(1));
    else if (tab === 'me') await renderMe(app, parts.slice(1));
    else return go('#/today');
  } catch (e) {
    console.error(e);
    if (seq === renderSeq) app.innerHTML = `<div class="view-head"><h1>Something went wrong</h1><p class="lead">Please check your connection and try again.</p><button class="btn btn-gold" onclick="location.reload()" style="margin-top:18px">Try again</button></div>`;
  }
  if (!keepScroll && seq === renderSeq) window.scrollTo(0, 0);
}
function needsOnboarding() {
  return !state.profile.onboarded;
}

async function boot() {
  mountTabbar();
  mountPlayer();
  window.addEventListener('hashchange', route);
  // Show the app right away from local data; account data refreshes it when ready.
  const params = new URLSearchParams(location.search);
  const joinCode = params.get('join');
  if (!location.hash) history.replaceState(null, '', location.pathname + location.search + '#/today');
  await route();
  initAuth().then(u => {
    if (u) { syncPending(); if (state.profile.onboarded) route(); }
  });
  onChange(what => {
    if (what === 'auth') route();
  });
  if (joinCode) {
    history.replaceState(null, '', location.pathname + location.hash);
    setTimeout(() => handleJoinLink(joinCode.toUpperCase()), 400);
  }
  if (state.profile.onboarded) markActive();
  window.addEventListener('online', () => { syncPending(); toast('Back online. Syncing your entries.'); });
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}
boot();
