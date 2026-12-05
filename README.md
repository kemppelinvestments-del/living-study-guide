# Living Study Guide

A private, human-in-the-loop study guide. Paste notes, and it turns them into flashcards and fill-in questions. Every new card lands in a review queue next to the exact sentence it came from, so it can be approved, edited or discarded before it reaches the searchable library. Flashcards and a quick quiz save progress to a dashboard. Everything sits behind a login.

Live (login required): https://living-study-guide-ck.vercel.app

## How cards are made

Plain pattern rules, not an AI model (I don't have a paid AI plan for this):

- "X is / are / means Y" becomes a definition card
- "X should Y" becomes a rule card
- "X sends / tests / checks ..." becomes a "what does X do?" card
- A sentence with a number becomes a fill-in card with the number blanked

Because the rules are dumb on purpose, the review queue matters. On my first source it made 21 cards: 2 were junk (a title line and a broken "What is If a number?") and were discarded, and 3 were reworded before approval. Sentences that fit no pattern are counted on the dashboard instead of being forced into bad cards.

## Stack

- Page: one HTML file
- Server: Vercel Node function (`api/s.js`)
- Database: Postgres on Neon's free tier (sources, cards, reviews)
- Login: one owner password (scrypt hash in an env var) and an HMAC-signed, HttpOnly session cookie

Built with an AI coding agent on Vercel, not Replit.

## Source material

My own notes from my fall 2026 AI Skills Studio projects (grounding, guardrails, evals, self-checking agents, Playwright, shipping, data honesty, relational databases). `notes_carter.txt` is the exact text.
