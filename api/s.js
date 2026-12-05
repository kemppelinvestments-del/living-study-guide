import { sql, checkPassword, makeSession, isLoggedIn, splitNotes, cardsFrom, body } from './_lib.js';
// One endpoint, /api/s?a=<action>. Everything except login needs the owner session cookie.
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const a = req.query.a || '';
  const ok = (o) => res.status(200).json(o);
  try {
    if (a === 'login') {
      const { password } = body(req);
      await new Promise(r => setTimeout(r, 400)); // slow down guessing
      if (!checkPassword(password || '')) return res.status(401).json({ error: 'Wrong password' });
      res.setHeader('Set-Cookie', `sg=${encodeURIComponent(makeSession())}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${14 * 86400}`);
      return ok({ ok: true });
    }
    if (a === 'logout') { res.setHeader('Set-Cookie', 'sg=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0'); return ok({ ok: true }); }
    if (!isLoggedIn(req)) return res.status(401).json({ error: 'login required' });
    if (a === 'me') return ok({ ok: true });
    if (a === 'ingest') {
      const { title, text } = body(req);
      if (!text || text.trim().length < 40) return res.status(400).json({ error: 'Paste at least a few sentences of notes.' });
      const sents = splitNotes(String(text).slice(0, 30000));
      const { cards, unused } = cardsFrom(sents);
      const src = (await sql('INSERT INTO study.sources(title, body, sentences, unused) VALUES ($1,$2,$3,$4) RETURNING id', [String(title || 'Untitled notes').slice(0, 120), text, sents.length, JSON.stringify(unused)]))[0];
      if (cards.length) {
        await sql(`INSERT INTO study.cards(source_id, concept, kind, front, back, source_sentence, sent_index)
          SELECT $1, x->>'concept', x->>'kind', x->>'front', x->>'back', x->>'source', (x->>'i')::int FROM jsonb_array_elements($2::jsonb) x`, [src.id, JSON.stringify(cards)]);
      }
      return ok({ source_id: src.id, sentences: sents.length, cards: cards.length, unused: unused.length });
    }
    if (a === 'queue') {
      const rows = await sql("SELECT c.id, c.concept, c.kind, c.front, c.back, c.source_sentence, s.title FROM study.cards c JOIN study.sources s ON s.id=c.source_id WHERE c.status='pending' ORDER BY c.id");
      return ok({ cards: rows });
    }
    if (a === 'decide') {
      const { id, action, front, back } = body(req);
      if (action === 'approve') await sql("UPDATE study.cards SET status='approved', decided_at=now() WHERE id=$1", [id]);
      else if (action === 'discard') await sql("UPDATE study.cards SET status='discarded', decided_at=now() WHERE id=$1", [id]);
      else if (action === 'edit') await sql("UPDATE study.cards SET front=$2, back=$3, edited=true, status='approved', decided_at=now() WHERE id=$1", [id, String(front).slice(0, 400), String(back).slice(0, 600)]);
      else return res.status(400).json({ error: 'bad action' });
      return ok({ ok: true });
    }
    if (a === 'library') {
      const q = String(req.query.q || '').trim();
      const rows = q
        ? await sql("SELECT id, concept, kind, front, back, source_sentence, edited FROM study.cards WHERE status='approved' AND (front ILIKE $1 OR back ILIKE $1 OR concept ILIKE $1 OR source_sentence ILIKE $1) ORDER BY concept, id", ['%' + q + '%'])
        : await sql("SELECT id, concept, kind, front, back, source_sentence, edited FROM study.cards WHERE status='approved' ORDER BY concept, id");
      return ok({ cards: rows });
    }
    if (a === 'review') {
      const { id, correct, mode } = body(req);
      await sql('INSERT INTO study.reviews(card_id, correct, mode) VALUES ($1,$2,$3)', [id, !!correct, String(mode || 'flashcard').slice(0, 20)]);
      return ok({ ok: true });
    }
    if (a === 'stats') {
      const [counts] = await sql("SELECT count(*) FILTER (WHERE status='pending')::int pending, count(*) FILTER (WHERE status='approved')::int approved, count(*) FILTER (WHERE status='approved' AND edited)::int edited, count(*) FILTER (WHERE status='discarded')::int discarded FROM study.cards");
      const [rv] = await sql("SELECT count(*)::int total, count(*) FILTER (WHERE correct)::int right_, count(*) FILTER (WHERE at > now() - interval '1 day')::int today FROM study.reviews");
      const concepts = await sql(`SELECT c.concept, count(DISTINCT c.id)::int cards, count(r.id)::int tries, count(r.id) FILTER (WHERE r.correct)::int right_,
        (SELECT count(*) FROM study.reviews r2 JOIN study.cards c2 ON c2.id=r2.card_id WHERE c2.concept=c.concept AND r2.id IN (SELECT max(r3.id) FROM study.reviews r3 GROUP BY r3.card_id) AND r2.correct)::int last_right
        FROM study.cards c LEFT JOIN study.reviews r ON r.card_id=c.id WHERE c.status='approved' GROUP BY c.concept ORDER BY min(c.id)`);
      const sources = await sql("SELECT id, title, sentences, jsonb_array_length(coalesce(unused,'[]'::jsonb))::int unused, to_char(created_at AT TIME ZONE 'America/New_York','Mon DD, HH12:MI AM') || ' ET' added FROM study.sources ORDER BY id");
      return ok({ counts, reviews: rv, concepts, sources });
    }
    return res.status(404).json({ error: 'unknown action' });
  } catch (e) { return res.status(500).json({ error: String(e.message).slice(0, 200) }); }
}
