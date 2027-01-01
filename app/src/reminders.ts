import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { planReminders, type Slot } from './reminderPlan';
import { dayKey } from './session';
import type { Settings } from './storage';

const CHANNEL = 'reminders';

type ReminderSettings = Pick<Settings, 'reminderOn' | 'hour' | 'minute' | 'amount'>;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: false,
    shouldShowList: false,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export async function askForReminders(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Daily reminder',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  const { granted } = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowSound: true, allowBadge: false },
  });
  return granted;
}

let queue: Promise<void> = Promise.resolve();

/**
 * Replaces all scheduled reminders so they match the settings, leaving out today's if `doneDay`
 * is today. Calls run one after another, so the last one always wins.
 */
export function syncReminder(s: ReminderSettings, doneDay: string | null): Promise<void> {
  const run = queue.then(() => replaceReminders(s, doneDay));
  queue = run.catch(() => {});
  return run;
}

async function replaceReminders(s: ReminderSettings, doneDay: string | null): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!s.reminderOn) return;
  const now = new Date();
  for (const slot of planReminders(now, s.hour, s.minute, doneDay === dayKey(now))) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: `Your ${s.amount} photos are ready`,
        body: 'Swipe left to delete, right to keep.',
        sound: true,
      },
      trigger: toTrigger(slot, s.hour, s.minute),
    });
  }
}

function toTrigger(slot: Slot, hour: number, minute: number): Notifications.SchedulableNotificationTriggerInput {
  const { DAILY, WEEKLY, DATE } = Notifications.SchedulableTriggerInputTypes;
  switch (slot.type) {
    case 'daily':
      return { type: DAILY, hour, minute, channelId: CHANNEL };
    case 'weekly':
      return { type: WEEKLY, weekday: slot.weekday, hour, minute, channelId: CHANNEL };
    case 'once':
      return { type: DATE, date: slot.date, channelId: CHANNEL };
  }
}
