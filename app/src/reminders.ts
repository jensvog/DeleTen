import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { Settings } from './storage';

const ID = 'daily-reminder';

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
    await Notifications.setNotificationChannelAsync('reminders', {
      name: 'Daily reminder',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  const { granted } = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowSound: true, allowBadge: false },
  });
  return granted;
}

/** Replaces the one repeating reminder so it always matches the settings. */
export async function syncReminder(
  s: Pick<Settings, 'reminderOn' | 'hour' | 'minute' | 'amount'>,
): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(ID);
  if (!s.reminderOn) return;
  await Notifications.scheduleNotificationAsync({
    identifier: ID,
    content: {
      title: `Your ${s.amount} photos are ready`,
      body: 'Swipe left to delete, right to keep.',
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: s.hour,
      minute: s.minute,
      channelId: 'reminders',
    },
  });
}
