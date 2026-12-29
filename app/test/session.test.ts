import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as S from '../src/session.ts';

const lib = (n: number): S.Photo[] =>
  Array.from({ length: n }, (_, i) => ({ id: `p${i}`, createdAt: i }));
const run = (s: S.Session, ds: S.Decision[]) => ds.reduce(S.decide, s);

test('picks the requested number of distinct photos', () => {
  const picked = S.pickPhotos(lib(500), 10, new Set());
  assert.equal(new Set(picked.map((p) => p.id)).size, 10);
});

test('every photo can be picked, roughly equally often', () => {
  const hits = new Map<string, number>();
  for (let i = 0; i < 5000; i++)
    for (const p of S.pickPhotos(lib(20), 10, new Set())) hits.set(p.id, (hits.get(p.id) ?? 0) + 1);
  assert.equal(hits.size, 20);
  for (const n of hits.values()) assert.ok(n > 2200 && n < 2800, `count ${n}`);
});

test('skips kept photos until only those are left', () => {
  const kept = new Set(['p0', 'p1', 'p2']);
  assert.ok(S.pickPhotos(lib(13), 10, kept).every((p) => !kept.has(p.id)));
  assert.equal(S.pickPhotos(lib(5), 5, kept).length, 5);
});

test('copes with a library smaller than the daily amount', () => {
  assert.equal(S.pickPhotos(lib(3), 10, new Set()).length, 3);
  assert.equal(S.phase(S.newSession('2026-12-24', [])), 'empty');
});

test('goes from swipe to review to done and deletes only swiped photos', () => {
  let s = S.newSession('2026-12-24', lib(3));
  assert.equal(S.phase(s), 'swipe');
  s = run(s, ['delete', 'keep', 'delete']);
  assert.equal(S.phase(s), 'review');
  assert.deepEqual(S.pendingDeletes(s).map((p) => p.id), ['p0', 'p2']);
  s = S.setDecision(s, 'p0', 'keep');
  assert.deepEqual(S.pendingDeletes(s).map((p) => p.id), ['p2']);
  s = S.settle(s);
  assert.equal(S.phase(s), 'done');
  assert.deepEqual(S.pendingDeletes(s), []);
});

test('undo steps back but never past settled photos', () => {
  let s = S.settle(run(S.newSession('2026-12-24', lib(2)), ['delete', 'keep']));
  assert.equal(S.undo(s), s);
  s = S.resize(s, 4, lib(10), new Set());
  s = S.decide(s, 'delete');
  assert.equal(S.undo(s).decisions.length, 2);
});

test('raising the amount after finishing adds new photos and does not re-delete', () => {
  let s = S.settle(run(S.newSession('2026-12-24', lib(2)), ['delete', 'keep']));
  s = S.resize(s, 5, lib(10), new Set());
  assert.equal(S.phase(s), 'swipe');
  assert.equal(new Set(s.photos.map((p) => p.id)).size, 5);
  s = run(s, ['keep', 'keep', 'delete']);
  assert.deepEqual(S.pendingDeletes(s).map((p) => p.id), [s.photos[4].id]);
});

test('lowering the amount keeps decided photos', () => {
  const s = run(S.newSession('2026-12-24', lib(20)), Array(12).fill('keep'));
  assert.equal(S.resize(s, 10, lib(20), new Set()).photos.length, 12);
});

test('drops undecided photos that vanished', () => {
  const s = S.decide(S.newSession('2026-12-24', lib(3)), 'keep');
  assert.deepEqual(S.dropMissing(s, [{ id: 'p2', createdAt: 0 }]).photos.map((p) => p.id), ['p0', 'p2']);
});

test('streak grows on consecutive days, holds on the same day, resets after a gap', () => {
  const on = (day: string) => S.decide(S.newSession(day, lib(1)), 'delete');
  let st = S.addToStats(S.emptyStats, on('2026-12-31'));
  assert.equal(st.streak, 1);
  st = S.addToStats(st, on('2027-01-01'));
  assert.equal(st.streak, 2);
  st = S.addToStats(st, on('2027-01-01'));
  assert.equal(st.streak, 2);
  st = S.addToStats(st, on('2027-01-03'));
  assert.equal(st.streak, 1);
  assert.equal(st.deleted, 4);
});
