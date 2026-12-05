import crypto from 'node:crypto';
// ---- database: Postgres over HTTPS (Neon), no npm packages ----
export async function sql(query, params = []) {
  const url = process.env.DATABASE_URL;
  const host = new URL(url).hostname;
  const r = await fetch(`https://${host}/sql`, { method: 'POST', headers: { 'Neon-Connection-String': url, 'Content-Type': 'application/json' }, body: JSON.stringify({ query, params }) });
  const t = await r.text();
  if (!r.ok) throw new Error('database error ' + r.status + ': ' + t.slice(0, 200));
  return JSON.parse(t).rows;
}
// ---- login: one owner account; password hash and session secret live in env vars ----
export function checkPassword(pw) {
  const [salt, hash] = (process.env.OWNER_PASS_HASH || ':').split(':');
  if (!salt || !hash) return false;
  const h = crypto.scryptSync(String(pw), salt, 32).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(h), Buffer.from(hash));
}
const sign = (v) => crypto.createHmac('sha256', process.env.SESSION_SECRET).update(v).digest('hex');
export function makeSession() {
  const exp = Date.now() + 14 * 864e5;
  return `${exp}.${sign(String(exp))}`;
}
export function isLoggedIn(req) {
  const m = (req.headers.cookie || '').match(/(?:^|;\s*)sg=([^;]+)/);
  if (!m) return false;
  const [exp, sig] = decodeURIComponent(m[1]).split('.');
  if (!exp || !sig || +exp < Date.now()) return false;
  const good = sign(exp);
  return sig.length === good.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good));
}
// ---- card extraction: plain rules, no AI model, so every card points at the sentence it came from ----
const NUM = /\b(\d+ of \d+|\$\d+(?:\.\d\d)?|\d+(?:\.\d+)?%?)\b/;
export function splitNotes(text) {
  const out = []; let concept = 'General';
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim(); if (!line) continue;
    const words = line.split(/\s+/).length;
    if (!/[.?!"]$/.test(line) && words <= 6) { concept = line.replace(/:$/, ''); continue; }
    for (const s of line.match(/[^.!?]+[.!?]+["')]*|[^.!?]+$/g) || []) { const t = s.trim(); if (t.split(/\s+/).length >= 4) out.push({ concept, sentence: t }); }
  }
  return out;
}
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export function cardsFrom(sentences) {
  const cards = [], unused = [];
  sentences.forEach((x, i) => {
    const s = x.sentence.replace(/\s+/g, ' ');
    let m;
    if ((m = s.match(/^(?:An?|The)?\s*([A-Za-z][\w\s'-]{1,40}?)\s+(is|are|means)\s+(.+?)[.!]$/)) && !/^(my|it|this|that|there)\b/i.test(m[1])) {
      cards.push({ i, concept: x.concept, kind: 'definition', front: `What ${m[2] === 'are' ? 'are' : 'is'} ${/^(an?|the)\s/i.test(s) ? s.split(/\s+/)[0].toLowerCase() + ' ' : ''}${m[1].trim()}?`.replace('What is means', 'What does'), back: cap(m[3]), source: s });
    } else if ((m = s.match(NUM))) {
      cards.push({ i, concept: x.concept, kind: 'fill-in', front: s.replace(m[0], '_____'), back: m[0], source: s });
    } else if ((m = s.match(/^(.+?)\s+should\s+(.+?)[.!]$/i))) {
      cards.push({ i, concept: x.concept, kind: 'rule', front: `What should ${m[1].charAt(0).toLowerCase() + m[1].slice(1)} do?`.replace(/ do\?$/, /^(live|say|be)/.test(m[2]) ? ' do?' : ' do?'), back: cap(m[2]), source: s });
    } else if ((m = s.match(/^((?:An?\s+)?[A-Za-z][\w-]*(?:\s[\w-]+){0,2})\s+(sends|tests|shows|checks|stops|runs|keeps|answers|turns)\s+(.+?)[.!]$/)) && !/^(my|it|this|that|there|code)\b/i.test(m[1])) {
      cards.push({ i, concept: x.concept, kind: 'what-it-does', front: `What does ${m[1].charAt(0).toLowerCase() + m[1].slice(1)} do?`, back: cap(m[2] + ' ' + m[3]), source: s });
    } else unused.push({ i, concept: x.concept, sentence: s });
  });
  return { cards, unused };
}
export function body(req) { return typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {}); }
