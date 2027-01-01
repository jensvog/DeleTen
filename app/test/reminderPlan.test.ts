import assert from 'node:assert/strict';
import { test } from 'node:test';
import { planReminders } from '../src/reminderPlan.ts';

const friday = (h: number, m = 0) => new Date(2027, 0, 1, h, m);

test('reminds daily while today is not done', () => {
  assert.deepEqual(planReminders(friday(12), 19, 0, false), [{ type: 'daily' }]);
});

test('skips only today when done before the reminder', () => {
  const plan = planReminders(friday(12), 19, 30, true);
  const weekdays = plan.flatMap((s) => (s.type === 'weekly' ? [s.weekday] : []));
  assert.deepEqual(weekdays, [7, 1, 2, 3, 4, 5]); // Saturday to Thursday, not Friday (6)
  assert.deepEqual(plan.at(-1), { type: 'once', date: new Date(2027, 0, 8, 19, 30) });
});

test('stays daily when done after the reminder', () => {
  assert.deepEqual(planReminders(friday(19), 19, 0, true), [{ type: 'daily' }]);
  assert.deepEqual(planReminders(friday(21), 19, 0, true), [{ type: 'daily' }]);
});
