// Pure reminder scheduling logic. No native imports, so it can be tested with plain Node.

export type Slot =
  | { type: 'daily' }
  /** 1 is Sunday, as in expo-notifications. */
  | { type: 'weekly'; weekday: number }
  | { type: 'once'; date: Date };

/**
 * When to remind. A daily reminder cannot skip a single day, so if today is done and its reminder
 * is still to come, this uses weekly reminders for the other six weekdays, plus a single one for
 * today's weekday next week. They keep working if the app is not opened tomorrow; once it is
 * opened on a later day, the plan goes back to daily.
 */
export function planReminders(now: Date, hour: number, minute: number, doneToday: boolean): Slot[] {
  const at = (days: number) =>
    new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, hour, minute);
  if (!doneToday || at(0) <= now) return [{ type: 'daily' }];
  const others = [1, 2, 3, 4, 5, 6].map(
    (i): Slot => ({ type: 'weekly', weekday: ((now.getDay() + i) % 7) + 1 }),
  );
  return [...others, { type: 'once', date: at(7) }];
}
