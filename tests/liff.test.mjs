import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const html = readFileSync(new URL('../web/liff/index.html', import.meta.url), 'utf8');

test('the LIFF page script parses (a syntax error would blank the page for every player)', () => {
  const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  assert.equal(inline.length, 1);
  assert.doesNotThrow(() => new vm.Script(inline[0], { filename: 'web/liff/index.html' }));
});

test('the LIFF page loads only the LINE SDK and its own config', () => {
  const external = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(external, ['https://static.line-scdn.net/liff/edge/2/sdk.js', 'config.js']);
});

test('every Rich Menu view opens a page the LIFF app routes to', async () => {
  const { richMenuDefinition, storeRichMenuDefinition } = await import('../supabase/functions/api/index.ts');
  const views = [...['new', 'member'].flatMap(k => richMenuDefinition(k, 'X').areas), ...storeRichMenuDefinition('X').areas]
    .map(a => a.action.uri)
    .filter(u => u.startsWith('https://liff.line.me/')).map(u => new URL(u).searchParams.get('view')).filter(Boolean);
  assert.ok(views.length >= 5);
  for (const v of new Set(views)) {
    assert.match(html, new RegExp(String.raw`const views = \[[^\n]*'${v}'[^\n]*\];\n\s*if \(views\.includes\(view\)\)`), `?view=${v} not moved into the hash`);
    assert.ok(html.includes(`h === '#/${v}'`), `#/${v} has no route`);
  }
});

test('script filters are the website\'s 7 core tags, matched exactly (starfishlarp scripts-data.js FILTER_TYPES)', () => {
  const inline = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const list = /const TAG_FILTERS = (\[[^\]]*\]);/.exec(inline);
  assert.ok(list, 'TAG_FILTERS not found');
  assert.deepEqual(JSON.parse(list[1].replace(/'/g, '"')), ['情感', '推理', '陣營', '歡樂', '微恐', '新手', '繁體']);
  assert.match(inline, /const tagMatch = g => !state\.tag \|\| \(g\.genres \|\| \[\]\)\.includes\(state\.tag\);/);
});

// Runs the page script against a fake browser opened from a website 立即預約 link, with no saved session.
async function openLiff(search, { idToken = 'id-token', authStatus = 200 } = {}) {
  const inline = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const loc = new URL(`https://cj2vum4.github.io/starfish-booking-system/${search}`);
  const logins = [], storage = new Map();
  const el = () => ({ textContent: '', innerHTML: '', hidden: true, addEventListener() {}, style: {}, querySelectorAll: () => [] });
  const ctx = {
    window: { STARFISH_CONFIG: { LIFF_ID: 'X', API_BASE: 'https://api.example' }, addEventListener() {}, scrollTo() {} },
    document: { getElementById: el, addEventListener() {}, hidden: false, querySelector: () => null, querySelectorAll: () => [] },
    location: { get href() { return loc.href; }, get pathname() { return loc.pathname; }, get search() { return loc.search; },
      get hash() { return loc.hash; }, set hash(h) { loc.hash = h; }, replace() {} },
    history: { replaceState(_s, _t, url) { loc.href = new URL(url, loc.href).href; } },
    liff: { init: async () => {}, isLoggedIn: () => true, getIDToken: () => idToken, login: o => logins.push(o?.redirectUri),
      logout() {}, getFriendship: async () => ({ friendFlag: true }), isInClient: () => false },
    sessionStorage: { getItem: k => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v), removeItem: k => storage.delete(k) },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    fetch: async url => url.endsWith('/auth/line')
      ? Response.json(authStatus === 200 ? { sessionToken: 't', user: { displayName: 'x' } } : { error: 'INVALID_ID_TOKEN' }, { status: authStatus })
      : new Promise(() => {}),  // page data never arrives: only the sign-in path is under test
    URLSearchParams, URL, Intl, Date, Math, JSON, Promise, console, setTimeout, clearTimeout, Response, crypto,
    navigator: { userAgent: 'node' },
  };
  ctx.window.window = ctx.window;
  vm.createContext(ctx);
  vm.runInContext(inline, ctx);
  await new Promise(r => setTimeout(r, 50));
  return { logins, url: loc.href };
}

test('website 立即預約 links keep ?game= through a LINE login round trip', async () => {
  const link = '?view=create&game=wangzuo';
  for (const opts of [{ idToken: null }, { authStatus: 401 }]) {  // no ID token yet / a stale one
    const { logins } = await openLiff(link, opts);
    assert.equal(logins.length, 1, JSON.stringify(opts));
    assert.equal(new URL(logins[0]).search, link, `${JSON.stringify(opts)}: comes back with the script preselected`);
  }
  const signedIn = await openLiff(link);
  assert.equal(signedIn.logins.length, 0);
  assert.ok(signedIn.url.endsWith('/#/create') && !signedIn.url.includes('game='), 'the address bar is tidied once signed in');
});

test('every error the store-points functions (0039) raise has a message on the LIFF page', () => {
  const sql = readFileSync(new URL('../supabase/migrations/202610130039_store_points.sql', import.meta.url), 'utf8');
  const codes = new Set([...sql.matchAll(/raise exception '([A-Z_]+)'/g)].map(m => m[1]));
  assert.ok(codes.size > 10);
  for (const code of codes) assert.ok(new RegExp(String.raw`\b${code}: '`).test(html), `${code} has no message in ERRORS`);
});

test('榮譽牆 opened from LINE carries the player\'s name (?name=, starfishlarp 7efe356)', () => {
  const SITE = 'https://cj2vum4.github.io/starfishlarp/';
  const body = /const wallUrl = (.+);\n/.exec(html)[1];
  const wallUrl = new Function('SITE', `return ${body}`)(SITE);
  assert.equal(wallUrl('小 海星'), SITE + encodeURIComponent('榮譽牆.html') + '?name=' + encodeURIComponent('小 海星'));
  assert.equal(wallUrl(''), SITE + encodeURIComponent('榮譽牆.html'), 'no name known: the plain wall, as before');
  assert.match(html, /b\.dataset\.site !== '榮譽牆\.html'/, 'the in-app 看榮譽牆 buttons go through wallUrl');
  assert.ok(!html.includes('data-site="新增玩本記錄.html"'), 'the play-record form opens through #/survey, which fills the name');
});

// Evaluates the page's group and store-panel code (from VENUE_INFO to the invite landing) with stub elements and api.
function groupCode(api = async () => { throw new Error('reauth'); }) {
  const inline = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const block = inline.slice(inline.indexOf('const VENUE_INFO = {'), inline.indexOf('// ---- Invite landing'));
  const els = {};
  const el = id => els[id] ??= { text: '', get value() { return this.text; }, set value(v) { this.text = String(v); },
    textContent: '', innerHTML: '', hidden: false, focus() {}, addEventListener() {} };
  const scope = { document: { getElementById: el }, api, esc: String, message: code => code, busy() {}, tz: { timeZone: 'Asia/Taipei' },
    fmtTime: () => '19:00', hours: m => `${m / 60} 小時` };
  return { el, ...new Function(...Object.keys(scope), `${block}; return { quote, inviteText, renderStorePanel };`)(...Object.values(scope)) };
}

test('price = script length + venue fee, the same rule as the website script pages (starfishlarp tests/price.test.js)', () => {
  const { quote } = groupCode();
  for (const [minutes, base] of [[180, 400], [240, 400], [241, 450], [270, 450], [300, 450], [301, 500], [420, 500]]) {
    assert.deepEqual(quote(minutes, '南港'), { base, fee: 0, total: base }, `${minutes} minutes`);
    for (const venue of ['北車', '新竹交大']) assert.deepEqual(quote(minutes, venue), { base, fee: 50, total: base + 50 }, `${minutes} minutes, ${venue}`);
  }
  assert.deepEqual(quote(270, '某間咖啡廳'), { base: 450, fee: null, total: 450 }, 'a place the players chose has no fixed fee');
});

test('the invite text quotes that price, and the confirmed price once the store has set one', () => {
  const { inviteText } = groupCode();
  const group = { startsAt: '2026-12-26T11:00:00+00:00', endsAt: '2026-12-26T15:30:00+00:00', gameTitle: '王座', venue: '南港', capacity: 7 };
  const price = (extra, minutes) => inviteText({ ...group, ...extra }, 'https://example.test', minutes).split('\n').find(l => l.startsWith('價格：'));
  assert.equal(price({}), '價格：450$');
  assert.equal(price({ venue: '北車' }), '價格：500$（含場地費 50$）');
  assert.equal(price({ venue: '某間咖啡廳' }), '價格：450$（場地費請洽店家）');
  assert.equal(price({}, 330), '價格：500$', 'the script\'s current length wins over the time held when the group was opened');
  const open = { gameTitle: null, endsAt: '2026-12-26T15:00:00+00:00' };  // 請店家推薦 holds 4 hours
  assert.equal(price(open), '價格：400$ 起（依劇本時長）');
  assert.equal(price({ ...open, venue: '新竹交大' }), '價格：450$ 起（依劇本時長，含場地費 50$）');
  assert.equal(price({ event: { priceCents: 65000, venue: '北車' } }), '價格：650$');
});

test('the store panel fills in the price for the chosen script and venue, but never over a price the store typed', async () => {
  const sent = [];
  const { el, renderStorePanel } = groupCode(async (path, { body } = {}) => {
    if (path === '/games') return { games: [{ gameId: 'short', title: 'A', minPlayers: 6, maxPlayers: 6, durationMinutes: 240 },
      { gameId: 'long', title: 'B', minPlayers: 6, maxPlayers: 6, durationMinutes: 330 }] };
    if (path.endsWith('/played')) return { played: {} };
    if (path.endsWith('/confirm')) { sent.push(body); return { calendarSynced: true }; }
    throw new Error('reauth');  // the group page reload after confirming is not under test
  });
  const pick = (id, value) => { el(id).value = value; el(id).onchange(); };
  el('cVenue').value = '北車'; el('cDm').value = '海星';
  await renderStorePanel({ status: 'recruiting', capacity: 6, filled: 6, venue: '北車', gameId: null,
    startsAt: '2026-12-26T11:00:00+00:00', endsAt: '2026-12-26T15:00:00+00:00' }, 'g1');
  assert.equal(el('cPrice').value, '', 'no script yet: no price to suggest');
  pick('cGame', 'short'); assert.equal(el('cPrice').value, '450');
  assert.equal(el('cPriceNote').textContent, '定價：4 小時 400 元＋台北車站場地費 50 元。');
  pick('cGame', 'long'); assert.equal(el('cPrice').value, '550');
  pick('cVenue', '南港'); assert.equal(el('cPrice').value, '500');
  pick('cVenue', ''); assert.equal(el('cPrice').value, '500');
  assert.match(el('cPriceNote').textContent, /自選場地的場地費請自行加上/);
  el('cPrice').value = '480'; el('cPrice').oninput();
  pick('cVenue', '新竹交大'); pick('cGame', 'short'); assert.equal(el('cPrice').value, '480', 'typed price kept');
  await el('cGo').onclick({ target: {} });
  assert.deepEqual(sent, [{ gameId: 'short', priceTwd: 480, venue: '新竹交大', dmName: '海星' }]);
  el('cPrice').value = ''; el('cPrice').oninput();
  pick('cGame', 'long'); assert.equal(el('cPrice').value, '550', 'clearing the field brings the suggestion back');
});
