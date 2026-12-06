// Kids version of the app. A parent turns it on in Me. Children then see a simpler, bigger,
// friendlier set of screens: Home, Pray, Verses (with highlighting), Family and Grown-ups.
// Grown-ups is locked with a parent passcode, and so is every regular screen.
import { $$, esc, icon, toast, openSheet, sha256, uid, todayKey, dayOfYear, fmtDate } from '../util.js';
import { state, saveProfile, tr, kvGet, kvSet, fs, withTimeout, listEntries } from '../store.js';
import { getPassage, displayRef, verseAudio, TR_NAMES } from '../bible.js';
import { playBtn, playTrack } from '../audio.js';
import { wireDictation, stopListening } from '../speech.js';
import { pinPad } from './pray.js';
import { KID_VERSES, HL_COLORS, KID_ACTS, KID_PRAYERS, KID_DAILY } from '../kids-content.js';
import { loadMyGroups, loadGroup, addPost, localGroups } from './groups.js';

// ---------------- mode + parent lock ----------------
export const kidsOn = () => !!state.profile?.kidsMode;
export const KIDS_TABS = ['kids', 'kpray', 'kverses', 'kfamily', 'kgrown'];
let parentUntil = 0;
const PARENT_MS = 10 * 60 * 1000;
export const parentUnlocked = () => Date.now() < parentUntil;
export const lockParent = () => { parentUntil = 0; };
const kidName = () => (state.profile.kidName || '').trim();
const hasKidsPin = () => !!kvGet('kidsPin');

export function setupKidsPin(then) {
  const s = openSheet('', { label: 'Parent passcode' });
  pinPad(s, {
    title: 'Parent passcode', sub: 'Choose 4 to 6 digits. You will need it to leave the kids version.',
    onDone: first => pinPad(s, {
      title: 'Enter it again', sub: 'Type the same passcode to confirm.',
      onDone: async (second, fail) => {
        if (second !== first) { fail('Those did not match. Please start again.'); setTimeout(() => { s.close(); setupKidsPin(then); }, 900); return; }
        const salt = uid(16);
        kvSet('kidsPin', { salt, hash: await sha256(salt + ':kids:' + first) });
        parentUntil = Date.now() + PARENT_MS;
        s.close(); then && then();
      }
    })
  });
}
export function askKidsPin(then) {
  const pin = kvGet('kidsPin');
  if (!pin) return setupKidsPin(then);
  const s = openSheet('', { label: 'Parent passcode' });
  pinPad(s, {
    title: 'Grown-ups only', sub: 'Enter the parent passcode.',
    onDone: async (p, fail) => {
      if (await sha256(pin.salt + ':kids:' + p) === pin.hash) { parentUntil = Date.now() + PARENT_MS; s.close(); then && then(); }
      else fail('That is not the right passcode. Please try again.');
    }
  });
}

// Turn the kids version on or off. Turning it on needs a parent passcode first.
export function turnKidsOn(then) {
  const go = () => { saveProfile({ kidsMode: true }); lockParent(); document.body.classList.add('kids'); then && then(); };
  if (!hasKidsPin()) setupKidsPin(go); else go();
}
export function turnKidsOff(then) {
  saveProfile({ kidsMode: false }); document.body.classList.remove('kids'); then && then();
}

// ---------------- small helpers ----------------
function speak(text) {
  try {
    if (!('speechSynthesis' in window)) return toast('Reading aloud is not available on this device.');
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text); u.rate = 0.9; speechSynthesis.speak(u);
  } catch {}
}
function addStar() {
  const d = todayKey(); const s = kvGet('kidStars', []);
  if (!s.includes(d)) kvSet('kidStars', [...s, d].slice(-400));
}
function starRow() {
  const stars = new Set(kvGet('kidStars', []));
  const days = [];
  for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); days.push(d); }
  return `<div class="k-stars" aria-label="Your prayer days this week">${days.map(d => {
    const on = stars.has(todayKey(d));
    return `<span class="k-star ${on ? 'on' : ''}"><span class="ic-wrap">${icon('star')}</span><small>${'SMTWTFS'[d.getDay()]}</small></span>`; }).join('')}</div>`;
}
const head = (eyebrow, title, sub) => `<header class="view-head k-head"><p class="eyebrow">${esc(eyebrow)}</p><h1>${esc(title)}</h1>${sub ? `<p class="purpose">${esc(sub)}</p>` : ''}</header>`;
const kidVerseRef = (offset = 0) => KID_VERSES[(dayOfYear(new Date()) + offset) % KID_VERSES.length];

// ---------------- Home ----------------
export async function renderKidsHome(app) {
  const n = kidName();
  const hr = new Date().getHours();
  const hello = hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';
  const ref = kidVerseRef(); const t = tr();
  app.innerHTML = `${head(fmtDate(Date.now()), `${hello}${n ? ', ' + n : ''}!`, 'God loves you and likes to hear from you.')}
    ${starRow()}
    <section class="card k-card k-big"><div class="card-label">${icon('sun')}Today’s verse</div>
      <div id="k-vod"><div class="skeleton"></div></div></section>
    <section class="card k-card"><div class="card-label">${icon('pray')}Today’s prayer idea</div>
      <p class="k-text">${esc(KID_DAILY[dayOfYear(new Date()) % KID_DAILY.length])}</p></section>
    <div class="k-tiles">
      <a class="k-tile k-t1" href="#/kpray">${icon('pray')}<strong>Let’s pray</strong><span>Prayers to say with God</span></a>
      <a class="k-tile k-t2" href="#/kverses">${icon('book')}<strong>Bible verses</strong><span>Read and highlight</span></a>
      <a class="k-tile k-t3" href="#/kfamily">${icon('family')}<strong>My family</strong><span>Pray for each other</span></a>
    </div>`;
  const vs = await getPassage(ref, t);
  const el = app.querySelector('#k-vod'); if (!el) return;
  const text = vs.map(x => x.t).join(' ');
  el.innerHTML = `<p class="k-verse">${esc(text)}</p><div class="ref">${esc(displayRef(ref))}</div>
    <div class="card-actions"><button class="btn btn-gold k-btn" id="k-read">${icon('volume')}Read to me</button>
    <a class="btn btn-outline k-btn" href="#/kverses/${encodeURIComponent(ref)}">${icon('edit')}Highlight it</a></div>`;
  el.querySelector('#k-read').onclick = () => speak(`${text}. ${displayRef(ref)}`);
}

// ---------------- Pray ----------------
export async function renderKidsPray(app, parts) {
  const [sub, id] = parts;
  if (sub === 'acts') return actsView(app);
  if (sub === 'p' && id) return guided(app, id);
  app.innerHTML = `${head('Let’s pray', 'Pick a prayer', 'Tap one and God and you can talk together.')}
    <a class="k-row k-acts" href="#/kpray/acts"><span class="k-emoji">${icon('sparkle')}</span><span><strong>How do I pray?</strong><small>A.C.T.S. – four easy steps</small></span>${icon('chevR')}</a>
    ${KID_PRAYERS.map(p => `<a class="k-row" href="#/kpray/p/${p.id}"><span class="k-emoji">${icon(p.e === 'moon' ? 'clock' : p.e === 'bread' ? 'leaf' : p.e)}</span><span><strong>${esc(p.n)}</strong><small>${p.steps.length} short steps</small></span>${icon('chevR')}</a>`).join('')}
    <a class="k-row" href="#/kfamily"><span class="k-emoji">${icon('family')}</span><span><strong>Pray for my family</strong><small>See what our family is praying for</small></span>${icon('chevR')}</a>`;
}
function actsView(app) {
  app.innerHTML = `<a class="link-btn" href="#/kpray">${icon('chevL')} Pray</a>
    ${head('How do I pray?', 'A.C.T.S.', 'Four easy steps. You can use them any time.')}
    ${KID_ACTS.map(a => `<section class="card k-card"><div class="k-letter">${a.l}</div><div><h3>${esc(a.t)}</h3><p class="k-text">${esc(a.say)}</p><p class="k-example"><em>You could say:</em> ${esc(a.ex)}</p><button class="btn btn-ghost k-btn" data-say="${esc(a.t + '. ' + a.say + ' You could say. ' + a.ex)}">${icon('volume')}Read to me</button></div></section>`).join('')}
    <p class="hint" style="text-align:center">There is no wrong way to pray. God hears you.</p>`;
  $$('[data-say]', app).forEach(b => b.onclick = () => speak(b.dataset.say));
}
function guided(app, id) {
  const p = KID_PRAYERS.find(x => x.id === id); if (!p) { location.hash = '#/kpray'; return; }
  let i = 0;
  const draw = () => {
    const last = i === p.steps.length - 1;
    app.innerHTML = `<a class="link-btn" href="#/kpray">${icon('chevL')} Pray</a>
      <div class="k-guided"><p class="eyebrow">${esc(p.n)}</p>
      <div class="k-dots">${p.steps.map((_, j) => `<i class="${j <= i ? 'on' : ''}"></i>`).join('')}</div>
      <p class="k-step" data-testid="k-step">${esc(p.steps[i])}</p>
      <button class="btn btn-ghost k-btn" id="say">${icon('volume')}Read to me</button>
      <div class="btn-row" style="margin-top:22px">${i ? '<button class="btn btn-outline k-btn" id="prev">Back</button>' : ''}<button class="btn btn-gold k-btn" id="next">${last ? 'Amen!' : 'Next'}</button></div></div>`;
    app.querySelector('#say').onclick = () => speak(p.steps[i]);
    app.querySelector('#prev')?.addEventListener('click', () => { i--; draw(); });
    app.querySelector('#next').onclick = () => { if (last) { speechSynthesis?.cancel?.(); addStar(); done(); } else { i++; draw(); } };
  };
  const done = () => {
    app.innerHTML = `<div class="k-guided k-done"><div class="k-bigstar">${icon('star')}</div><h1>Great job!</h1>
      <p class="k-step">You prayed. God heard you. You earned a star today.</p>${starRow()}
      <div class="btn-row"><a class="btn btn-gold k-btn" href="#/kpray">Another prayer</a><a class="btn btn-outline k-btn" href="#/kids">Home</a></div></div>`;
  };
  draw();
}

// ---------------- Verses + highlighting ----------------
export async function renderKidsVerses(app, parts) {
  const ref = parts[0] ? decodeURIComponent(parts[0]) : null;
  if (ref) return verseView(app, ref);
  const t = tr();
  app.innerHTML = `${head('Bible verses', 'Read and highlight', `Reading from the ${TR_NAMES[t]}.`)}
    <section class="card k-card"><div class="card-label">${icon('edit')}How to highlight</div>
      <p class="k-text">Highlighting means you color the words that matter to you. Open a verse, pick a color, then tap the words.</p>
      <div class="k-colors">${HL_COLORS.map(c => `<span class="k-swatch" style="--c:${c.css}"><i></i><strong>${esc(c.n)}</strong><small>${esc(c.hint)}</small></span>`).join('')}</div></section>
    <div id="k-list"><div class="skeleton"></div></div>`;
  const list = app.querySelector('#k-list');
  const hl = kvGet('kidHl', {});
  const items = await Promise.all(KID_VERSES.map(async r => ({ r, txt: (await getPassage(r, t)).map(x => x.t).join(' ') })));
  if (!list.isConnected) return;
  list.innerHTML = items.map(({ r, txt }) => `<a class="k-row k-verserow" href="#/kverses/${encodeURIComponent(r)}"><span><strong>${esc(displayRef(r))}</strong><small>${esc(txt.length > 90 ? txt.slice(0, 90) + '…' : txt)}</small></span>${hl[t + ':' + r] && Object.keys(hl[t + ':' + r]).length ? `<span class="k-hlbadge">${icon('check')}</span>` : ''}${icon('chevR')}</a>`).join('');
}
async function verseView(app, ref) {
  const t = tr();
  const vs = await getPassage(ref, t);
  if (!vs.length) { app.innerHTML = `${head('Bible verses', 'Not found')}<a class="btn btn-gold k-btn" href="#/kverses">Back</a>`; return; }
  const words = vs.map(x => x.t).join(' ').split(/\s+/).filter(Boolean);
  const key = t + ':' + ref;
  let marks = { ...(kvGet('kidHl', {})[key] || {}) };
  let color = 'y';
  const css = k => HL_COLORS.find(c => c.k === k).css;
  const save = () => { const all = kvGet('kidHl', {}); if (Object.keys(marks).length) all[key] = marks; else delete all[key]; kvSet('kidHl', all); };
  const audio = await verseAudio(ref, t).catch(() => null);
  const id = `v:${t}:${ref}`;
  const draw = () => {
    app.innerHTML = `<a class="link-btn" href="#/kverses">${icon('chevL')} Verses</a>
      ${head('Highlight', displayRef(ref), 'Pick a color. Then tap the words.')}
      <div class="k-colors k-pick" role="radiogroup" aria-label="Highlight color">${HL_COLORS.map(c => `<button class="k-swatch ${c.k === color ? 'on' : ''}" style="--c:${c.css}" data-c="${c.k}" role="radio" aria-checked="${c.k === color}"><i></i><strong>${esc(c.n)}</strong><small>${esc(c.hint)}</small></button>`).join('')}</div>
      <section class="card k-card"><p class="k-verse k-hl" data-testid="k-hl">${words.map((w, i) => `<button class="kw ${marks[i] ? 'on' : ''}" data-i="${i}" ${marks[i] ? `style="--c:${css(marks[i])}"` : ''}>${esc(w)}</button>`).join(' ')}</p>
        <div class="ref">${esc(displayRef(ref))} · ${esc(t)}</div></section>
      <div class="btn-row"><button class="btn btn-gold k-btn" id="read">${icon('volume')}Read to me</button>${audio ? playBtn(id, 'Listen') : ''}<button class="btn btn-outline k-btn" id="clear">Erase colors</button></div>`;
    $$('[data-c]', app).forEach(b => b.onclick = () => { color = b.dataset.c; draw(); });
    $$('.kw', app).forEach(b => b.onclick = () => {
      const i = b.dataset.i;
      if (marks[i] === color) delete marks[i]; else marks[i] = color;
      save(); b.classList.toggle('on', !!marks[i]); marks[i] ? b.style.setProperty('--c', css(color)) : b.style.removeProperty('--c');
    });
    app.querySelector('#read').onclick = () => speak(words.join(' ') + '. ' + displayRef(ref));
    app.querySelector('#clear').onclick = () => { marks = {}; save(); draw(); };
    app.querySelector('[data-play]')?.addEventListener('click', () => playTrack({ id, title: displayRef(ref), subtitle: `Bible verse · ${t}`, parts: audio }));
  };
  draw();
}

// ---------------- Family ----------------
async function familyGroup() {
  const mine = await loadMyGroups().catch(() => ({ groups: [] }));
  const all = [...mine.groups.filter(g => g.status === 'active'), ...localGroups()].filter(g => g.type === 'family');
  const chosen = kvGet('kidsGroup', null);
  return all.find(g => g.id === chosen) || all[0] || null;
}
export async function renderKidsFamily(app) {
  app.innerHTML = `${head('My family', 'Pray together', 'See what our family is praying for, and tap “I prayed”.')}<div id="k-fam"><div class="skeleton"></div></div>`;
  const box = app.querySelector('#k-fam');
  const g = state.user || localGroups().length ? await familyGroup() : null;
  if (!box.isConnected) return;
  if (!g) {
    box.innerHTML = `<section class="card k-card" style="text-align:center"><div class="k-bigstar">${icon('family')}</div><h3>Ask a grown-up</h3>
      <p class="k-text">A grown-up can set up your family prayer group. Then everyone in your family can share what to pray for, and you can tap “I prayed” when you pray for them.</p>
      <a class="btn btn-gold k-btn" href="#/kgrown">Grown-ups</a></section>`;
    return;
  }
  const data = await loadGroup(g.id).catch(() => ({ posts: [] }));
  const localPosts = kvGet('groupPosts:' + g.id, []);
  const me = state.user?.uid || 'me';
  const posts = [...localPosts.filter(p => !(data.posts || []).some(x => x.id === p.id)), ...(data.posts || [])].filter(p => p.kind !== 'praise').sort((a, b) => b.createdAt - a.createdAt);
  const draw = () => {
    box.innerHTML = `<p class="k-famname">${icon('family')}${esc(g.name || 'Our family')}</p>
      <button class="btn btn-gold btn-block k-btn" id="add">${icon('plus')}Add something to pray for</button>
      ${posts.length ? posts.map(p => {
        const prayed = (p.prayedBy || []).includes(me);
        return `<div class="card k-card"><p class="k-meta"><strong>${esc(p.authorName || 'Family')}</strong> · ${fmtDate(p.createdAt)}${p.answered ? ' · <span class="tag tag-ok">God answered!</span>' : ''}</p>
          <p class="k-text">${esc(p.text)}</p>
          <button class="btn ${prayed ? 'btn-outline' : 'btn-gold'} k-btn" data-pray="${esc(p.id)}">${icon(prayed ? 'check' : 'pray')}${prayed ? 'I prayed' : 'I prayed for this'}${p.prayedCount ? ` · ${p.prayedCount}` : ''}</button></div>`; }).join('')
      : `<div class="empty"><strong>Nothing yet</strong>Add the first thing for our family to pray for.</div>`}`;
    box.querySelector('#add').onclick = () => composer(g, data, async post => { posts.unshift(post); draw(); });
    $$('[data-pray]', box).forEach(b => b.onclick = async () => {
      const p = posts.find(x => x.id === b.dataset.pray);
      if ((p.prayedBy || []).includes(me)) return;
      p.prayedBy = [...(p.prayedBy || []), me]; p.prayedCount = (p.prayedCount || 0) + 1; draw();
      if (!state.user || g.isDraft) return;
      try { const f = await fs(); await withTimeout(f.f.updateDoc(f.f.doc(f.db, 'groups', g.id, 'posts', p.id), { prayedBy: f.f.arrayUnion(me), prayedCount: f.f.increment(1) })); }
      catch { toast('Thank you for praying!'); }
    });
  };
  draw();
}
function composer(g, data, done) {
  const starts = ['Please help ', 'Thank You for ', 'Please keep safe '];
  const s = openSheet(`<h2 class="sheet-title">What should we pray for?</h2>
    <p class="lead">Your whole family will see this.</p>
    <div class="chips">${starts.map(x => `<button class="chip chip-sm" data-s="${esc(x)}">${esc(x.trim())}…</button>`).join('')}</div>
    <label class="field"><span>Type, or tap the microphone and speak</span><textarea id="k-text" data-dictate placeholder="Please help…"></textarea></label>
    <div class="btn-row"><button class="btn btn-gold k-btn" id="go">Share with my family</button></div>`, { label: 'Add a prayer' });
  wireDictation(s.el);
  $$('[data-s]', s.el).forEach(b => b.onclick = () => { const t = s.el.querySelector('#k-text'); t.value = b.dataset.s; t.focus(); });
  s.el.querySelector('#go').onclick = async () => {
    stopListening();
    const text = s.el.querySelector('#k-text').value.trim();
    if (!text) return toast('Please write or say something first.');
    const post = { id: uid(), kind: 'request', text, authorUid: state.user?.uid || 'me', authorName: kidName() || state.profile.name || 'Family', createdAt: Date.now(), prayedBy: [], prayedCount: 0, linkedId: null, answered: false };
    const ok = await addPost(g, post, !!(g.isDraft || data.offline));
    s.close(); toast(ok ? 'Shared with your family' : 'Saved on this device. It will be shared when your family group is online.', 3600);
    done(post);
  };
}

// ---------------- Grown-ups ----------------
export async function renderKidsGrown(app) {
  if (!parentUnlocked()) {
    app.innerHTML = `${head('Grown-ups', 'Parent area', 'This part is for parents. You will need the parent passcode.')}
      <section class="card k-card" style="text-align:center"><div class="k-bigstar">${icon('lock')}</div><button class="btn btn-gold k-btn" id="unlock">${icon('unlock')}Enter parent passcode</button></section>`;
    app.querySelector('#unlock').onclick = () => askKidsPin(() => renderKidsGrown(app));
    return;
  }
  const p = state.profile; const t = tr();
  app.innerHTML = `${head('Grown-ups', 'Parent area', 'Settings for the kids version. Everything here stays behind your passcode.')}
    <section class="card"><div class="card-label">${icon('edit')}Child’s name</div>
      <p class="card-purpose">Shown on the Home screen and next to family prayer requests.</p>
      <input type="text" id="kn" value="${esc(p.kidName || '')}" placeholder="First name" autocomplete="off"></section>
    <section class="card"><div class="card-label">${icon('book')}Bible text</div>
      <div class="seg">${['BSB', 'KJV'].map(k => `<button data-tr="${k}" class="${t === k ? 'on' : ''}">${k}</button>`).join('')}</div>
      <p class="hint">${esc(TR_NAMES[t])}. Both are public domain.</p></section>
    <section class="card"><div class="card-label">${icon('family')}Family prayer group</div>
      <p class="card-purpose">Create a Family group, or join one with a code, so everyone can pray together. Kids see only that group’s prayer requests.</p>
      <a class="btn btn-outline btn-block" href="#/groups">${icon('users')}Open Groups</a></section>
    <section class="card"><div class="card-label">${icon('lock')}Passcode</div>
      <button class="btn btn-ghost btn-block" id="newpin">Change parent passcode</button></section>
    <button class="btn btn-gold btn-block" id="lock" style="margin-top:14px">${icon('lock')}Lock grown-up area</button>
    <button class="btn btn-ghost btn-block" id="off" style="margin-top:12px">Switch back to the regular app</button>`;
  const kn = app.querySelector('#kn'); kn.addEventListener('input', () => saveProfile({ kidName: kn.value.trim() }, { remote: false }));
  $$('[data-tr]', app).forEach(b => b.onclick = () => { saveProfile({ translation: b.dataset.tr }); renderKidsGrown(app); });
  app.querySelector('#newpin').onclick = () => setupKidsPin(() => { toast('Passcode saved'); renderKidsGrown(app); });
  app.querySelector('#lock').onclick = () => { lockParent(); window.ctpGo('#/kids'); };
  app.querySelector('#off').onclick = () => turnKidsOff(() => { lockParent(); window.ctpGo('#/today'); });
}

// ---------------- Me: the switch ----------------
export function kidsSettingsCard() {
  const on = kidsOn();
  return `<section class="card" data-testid="kids-card">
    <div class="card-label">${icon('family')}Kids version</div>
    <p class="card-purpose">One switch turns the app into a kids version: bigger buttons, simple prayers, Bible verses to highlight and a family prayer list. A parent passcode keeps children in it.</p>
    <button class="btn ${on ? 'btn-ghost' : 'btn-gold'} btn-block" id="kids-toggle">${on ? 'Turn off the kids version' : 'Turn on the kids version'}</button></section>`;
}
export function wireKidsSettings(app, rerender) {
  app.querySelector('#kids-toggle')?.addEventListener('click', () => {
    if (kidsOn()) turnKidsOff(() => { toast('Kids version is off'); rerender(); });
    else turnKidsOn(() => { window.ctpGo('#/kids'); });
  });
}
