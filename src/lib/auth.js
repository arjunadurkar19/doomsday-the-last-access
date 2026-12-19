// Demo authentication. Accounts live in localStorage only — NOT secure, not for production.
const KEY = 'doomsday.users.v1';
export const DEMO = { email: 'operator@doomsday.io', password: 'Emerald#2099', codename: 'OPERATOR-01' };

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function hash(s) {
  try {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('doomsday::' + s));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  } catch {
    return btoa(unescape(encodeURIComponent(s)));
  }
}

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
}
function save(db) {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    /* storage blocked: session-only demo */
  }
}

let memoryDemo;
async function demoUser() {
  memoryDemo ||= { codename: DEMO.codename, email: DEMO.email, hash: await hash(DEMO.password) };
  return memoryDemo;
}

export async function login(email, password) {
  await wait(1100);
  const e = email.trim().toLowerCase();
  const db = load();
  const demo = await demoUser();
  const rec = e === demo.email ? demo : db[e];
  if (!rec) return { ok: false, reason: 'UNKNOWN IDENTIFIER' };
  if (rec.hash !== (await hash(password))) return { ok: false, reason: 'PASSCODE REJECTED' };
  return { ok: true, user: { codename: rec.codename, email: e } };
}

export async function signup({ codename, email, password }) {
  await wait(1100);
  const e = email.trim().toLowerCase();
  const db = load();
  if (e === DEMO.email || db[e]) return { ok: false, reason: 'IDENTIFIER ALREADY ENLISTED' };
  db[e] = { codename: codename.trim().toUpperCase(), email: e, hash: await hash(password) };
  save(db);
  return { ok: true, user: { codename: db[e].codename, email: e } };
}

export const validators = {
  email: (v) => (!v.trim() ? 'Identifier required' : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Enter a valid email address'),
  password: (v) => (!v ? 'Passcode required' : v.length < 8 ? 'Minimum 8 characters' : ''),
  newPassword: (v) =>
    !v ? 'Passcode required' : v.length < 8 ? 'Minimum 8 characters' : !/[A-Za-z]/.test(v) || !/\d/.test(v) ? 'Use letters and numbers' : '',
  codename: (v) => (!v.trim() ? 'Codename required' : v.trim().length < 3 ? 'At least 3 characters' : !/^[\w -]{3,20}$/.test(v.trim()) ? 'Letters, numbers, - and _ only' : ''),
  confirm: (v, all) => (!v ? 'Confirm your passcode' : v !== all.password ? 'Passcodes do not match' : ''),
};

export function strength(pw) {
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw) && pw.length >= 10) s++;
  return s;
}
